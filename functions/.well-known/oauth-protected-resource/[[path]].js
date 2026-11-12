/** RFC 9728 metadata: the origin at the bare URL, the MCP endpoint at the /mcp suffix MCP clients use. */
import { metadataResponse, preflight, protectedResourceMetadata } from '../../_shared/oauth-server.js';

export function onRequest({ request, params }) {
  if (request.method === 'OPTIONS') return preflight();
  const suffix = [].concat(params?.path ?? []).filter(Boolean).join('/');
  if (suffix && suffix !== 'mcp') return new Response('Not found', { status: 404 });
  return metadataResponse(protectedResourceMetadata(new URL(request.url).origin, { forMcpPath: suffix === 'mcp' }));
}
