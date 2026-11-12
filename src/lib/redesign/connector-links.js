/**
 * Setup links for the LoginScout AI connector, shared by Settings → Connected AI apps
 * and the /guides/connect-ai-apps guide. Formats checked against each vendor's docs
 * on 2026-11-11.
 */

export const CONNECTOR_URL = 'https://loginscout.com/mcp';
export const CONNECTOR_NAME = 'loginscout';

/** Opens Claude's "Add custom connector" dialog with the name and URL filled in (claude.ai, any plan). */
export function claudeAddLink(url = CONNECTOR_URL) {
  return `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=LoginScout&connectorUrl=${encodeURIComponent(url)}`;
}

/** Cursor's web install link: base64 of the server's JSON config. */
export function cursorInstallLink(url = CONNECTOR_URL) {
  const config = btoa(JSON.stringify({ url }));
  return `https://cursor.com/en/install-mcp?name=${CONNECTOR_NAME}&config=${encodeURIComponent(config)}`;
}

/** VS Code's install link, wrapped in vscode.dev's redirect so it works from any web page. */
export function vscodeInstallLink(url = CONNECTOR_URL) {
  const install = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: CONNECTOR_NAME, type: 'http', url }))}`;
  return `https://vscode.dev/redirect?url=${encodeURIComponent(install)}`;
}

export function claudeCodeCommand(url = CONNECTOR_URL) {
  return `claude mcp add --transport http --scope user ${CONNECTOR_NAME} ${url}`;
}

export const CLAUDE_CODE_SIGN_IN = `claude mcp login ${CONNECTOR_NAME}`;

export function geminiCommand(url = CONNECTOR_URL) {
  return `gemini mcp add --scope user --transport http ${CONNECTOR_NAME} ${url}`;
}
