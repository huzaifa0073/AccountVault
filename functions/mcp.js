/** Remote MCP endpoint for AI apps: https://loginscout.com/mcp */
import { handleMcpRequest } from './_shared/mcp-server.js';

export const onRequest = handleMcpRequest;
