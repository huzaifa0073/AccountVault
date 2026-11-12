/**
 * OAuth 2.1 authorization server for the AI connector (MCP authorization spec):
 * discovery metadata, client metadata documents (CIMD), dynamic client
 * registration, /oauth/authorize (hands off to the /connect consent page),
 * /oauth/token (PKCE S256, rotating refresh tokens) and /oauth/revoke.
 */
import {
  AUTHORIZE_STARTS_PER_HOUR,
  CONNECTOR_SCOPE,
  clientSecretOk,
  createAuthRequest,
  getClient,
  issueTokens,
  pkceMatches,
  redeemRefreshToken,
  redirectMatches,
  registerClient,
  revokeToken,
  takeAuthCode,
  withinRateLimit
} from './connector-store.js';
import { CORS_HEADERS } from './mcp-server.js';
import { clientAddress } from './pin-guard.js';

function oauthJson(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'content-type': 'application/json',
      'cache-control': 'no-store',
      pragma: 'no-cache',
      ...headers
    }
  });
}

function oauthError(error, description, status = 400, headers = {}) {
  return oauthJson({ error, error_description: description }, status, headers);
}

export function preflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * RFC 9728 metadata. The path-suffixed document describes the MCP endpoint; the bare
 * one describes the origin, because a document's resource must match the URL it was
 * found under (VS Code checks this on its fallback lookup).
 */
export function protectedResourceMetadata(origin, { forMcpPath = true } = {}) {
  return {
    resource: forMcpPath ? `${origin}/mcp` : origin,
    authorization_servers: [origin],
    scopes_supported: [CONNECTOR_SCOPE],
    bearer_methods_supported: ['header'],
    resource_name: 'LoginScout',
    resource_documentation: `${origin}/guides/connect-ai-apps`
  };
}

export function authorizationServerMetadata(origin) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    registration_endpoint: `${origin}/oauth/register`,
    revocation_endpoint: `${origin}/oauth/revoke`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
    revocation_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
    // Refresh tokens are always issued. offline_access is listed for clients that only ask for one when it is.
    scopes_supported: [CONNECTOR_SCOPE, 'offline_access'],
    client_id_metadata_document_supported: true,
    authorization_response_iss_parameter_supported: true,
    service_documentation: `${origin}/guides/connect-ai-apps`
  };
}

export function metadataResponse(body) {
  return new Response(JSON.stringify(body), {
    headers: { ...CORS_HEADERS, 'content-type': 'application/json', 'cache-control': 'public, max-age=300' }
  });
}

export async function handleRegister({ request, env }) {
  if (request.method === 'OPTIONS') return preflight();
  if (request.method !== 'POST') return oauthError('invalid_request', 'Use POST.', 405);
  let metadata;
  try {
    metadata = await request.json();
  } catch {
    return oauthError('invalid_client_metadata', 'Send the client metadata as JSON.');
  }
  const result = await registerClient(env, metadata);
  if (result.error) return oauthError(result.error, result.error_description);
  return oauthJson(result.client, 201);
}

/**
 * Problems with the request itself are shown on /connect, never sent to the app's
 * redirect: anyone can register a redirect, so bouncing errors there would make
 * /oauth/authorize an open redirect (RFC 9700 §4.11.2).
 */
function consentError(origin, code) {
  return Response.redirect(`${origin}/connect?error=${encodeURIComponent(code)}`, 302);
}

/** RFC 8707 resource: this server only has one, named by the MCP URL (or the bare origin). */
function resourceAllowed(value, origin) {
  if (!value) return true;
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/+$/, '');
    return url.origin === origin && !url.search && !url.hash && (path === '/mcp' || path === '');
  } catch {
    return false;
  }
}

/**
 * Rate-limit key: the IPv4 address, or the /64 network of an IPv6 one (a single connection gets
 * a whole /64). Addresses arrive compressed (2001:db8::5), so "::" is expanded first.
 */
export function networkOf(address) {
  if (!address.includes(':')) return address;
  let value = address.toLowerCase();
  // A dotted tail (::ffff:1.2.3.4, 64:ff9b::1.2.3.4) is the last 32 bits written another way.
  const dotted = value.match(/^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (dotted) {
    const [a, b, c, d] = dotted.slice(2).map(Number);
    value = `${dotted[1]}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  // An IPv4-mapped address is that IPv4 client.
  const mapped = value.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mapped) {
    const high = parseInt(mapped[1], 16);
    const low = parseInt(mapped[2], 16);
    return [high >> 8, high & 255, low >> 8, low & 255].join('.');
  }
  const [head, tail] = value.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const missing = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array(missing).fill('0'), ...right]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':');
}

export async function handleAuthorize({ request, env }) {
  const url = new URL(request.url);
  const origin = url.origin;
  const params = url.searchParams;
  if (!(await withinRateLimit(env, `authorize:${networkOf(clientAddress(request))}`, AUTHORIZE_STARTS_PER_HOUR))) {
    return consentError(origin, 'slow_down');
  }
  const client = await getClient(env, params.get('client_id'));
  if (client?.unreachable) return consentError(origin, 'app_unreachable');
  if (!client) return consentError(origin, 'unknown_app');

  const redirectUri = params.get('redirect_uri') || (client.redirectUris.length === 1 ? client.redirectUris[0] : '');
  if (!redirectUri || !redirectMatches(client.redirectUris, redirectUri)) return consentError(origin, 'bad_redirect');

  const state = params.get('state') || '';
  if (state.length > 1000) return consentError(origin, 'bad_request');
  if (params.get('response_type') !== 'code') return consentError(origin, 'bad_request');
  const challenge = params.get('code_challenge') || '';
  if (params.get('code_challenge_method') !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
    return consentError(origin, 'bad_request');
  }
  if (!resourceAllowed(params.get('resource'), origin)) return consentError(origin, 'bad_request');
  // Only one scope exists. Extra ones (offline_access, openid…) are ignored rather than refused.

  const id = await createAuthRequest(env, {
    client,
    redirectUri,
    state,
    codeChallenge: challenge,
    scope: CONNECTOR_SCOPE
  });
  return Response.redirect(`${origin}/connect?request=${id}`, 302);
}

async function readTokenParams(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    const body = await request.json().catch(() => ({}));
    return new URLSearchParams(Object.entries(body || {}).map(([key, value]) => [key, String(value)]));
  }
  return new URLSearchParams(await request.text());
}

function clientCredentials(request, params) {
  const header = request.headers.get('authorization') || '';
  const basic = header.match(/^Basic\s+(.+)$/i);
  if (basic) {
    try {
      const decoded = atob(basic[1]);
      const split = decoded.indexOf(':');
      const id = split === -1 ? decoded : decoded.slice(0, split);
      const secret = split === -1 ? '' : decoded.slice(split + 1);
      return { clientId: decodeURIComponent(id), clientSecret: decodeURIComponent(secret), basic: true };
    } catch {
      return { clientId: '', clientSecret: '', basic: true };
    }
  }
  return { clientId: params.get('client_id') || '', clientSecret: params.get('client_secret') || '', basic: false };
}

function invalidClient(basic) {
  // RFC 6749 §5.2: a failed HTTP Basic login answers with a WWW-Authenticate challenge.
  return oauthError(
    'invalid_client',
    'Unknown app or wrong client secret. Remove the connector in your AI app and add it again.',
    401,
    basic ? { 'www-authenticate': 'Basic realm="LoginScout"' } : {}
  );
}

export async function handleToken({ request, env }) {
  if (request.method === 'OPTIONS') return preflight();
  if (request.method !== 'POST') return oauthError('invalid_request', 'Use POST.', 405);
  const params = await readTokenParams(request);
  const { clientId, clientSecret, basic } = clientCredentials(request, params);
  // No document fetch here: codes and grants are already tied to the client_id.
  const client = await getClient(env, clientId, { fetchDocument: false });
  if (!client || !(await clientSecretOk(env, client, clientSecret))) return invalidClient(basic);
  if (!resourceAllowed(params.get('resource'), new URL(request.url).origin)) {
    return oauthError('invalid_target', 'This server only issues tokens for its /mcp endpoint.');
  }

  const grantType = params.get('grant_type');
  if (grantType === 'authorization_code') {
    const code = await takeAuthCode(env, params.get('code') || '');
    if (!code || code.client_id !== client.client_id) return oauthError('invalid_grant', 'The sign-in code is wrong or expired.');
    const redirectUri = params.get('redirect_uri');
    if (redirectUri && redirectUri !== code.redirect_uri) return oauthError('invalid_grant', 'redirect_uri does not match.');
    if (!(await pkceMatches(params.get('code_verifier'), code.code_challenge))) {
      return oauthError('invalid_grant', 'code_verifier does not match the code challenge.');
    }
    return oauthJson(await issueTokens(env, { grantId: code.grant_id, userId: code.user_id }));
  }

  if (grantType === 'refresh_token') {
    const tokens = await redeemRefreshToken(env, params.get('refresh_token') || '', client.client_id);
    if (!tokens) return oauthError('invalid_grant', 'Sign in to LoginScout again.');
    return oauthJson(tokens);
  }

  return oauthError('unsupported_grant_type', 'Use authorization_code or refresh_token.');
}

export async function handleRevoke({ request, env }) {
  if (request.method === 'OPTIONS') return preflight();
  if (request.method !== 'POST') return oauthError('invalid_request', 'Use POST.', 405);
  const params = await readTokenParams(request);
  const { clientId, clientSecret, basic } = clientCredentials(request, params);
  let ownerId = null;
  if (clientId) {
    const client = await getClient(env, clientId, { fetchDocument: false });
    if (!client || !(await clientSecretOk(env, client, clientSecret))) return invalidClient(basic);
    ownerId = client.client_id;
  }
  const token = params.get('token');
  // RFC 7009: answer 200 even for unknown tokens so callers learn nothing.
  if (token) await revokeToken(env, token, ownerId);
  return new Response(null, { status: 200, headers: CORS_HEADERS });
}
