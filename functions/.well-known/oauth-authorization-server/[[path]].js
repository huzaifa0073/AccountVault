/** RFC 8414 authorization server metadata for the AI connector. */
import { authorizationServerMetadata, metadataResponse, preflight } from '../../_shared/oauth-server.js';

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return preflight();
  return metadataResponse(authorizationServerMetadata(new URL(request.url).origin));
}
