/** RFC 9728 metadata for /mcp. Served at the bare path and at the /mcp suffix MCP clients also try. */
import { metadataResponse, preflight, protectedResourceMetadata } from '../../_shared/oauth-server.js';

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return preflight();
  return metadataResponse(protectedResourceMetadata(new URL(request.url).origin));
}
