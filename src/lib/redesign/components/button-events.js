/**
 * Shared Button click contract.
 *
 * The app still uses Svelte 4 `<Button on:click={...}>` almost everywhere.
 * Auth (Google) uses the Svelte 5 callback prop `<Button onclick={...}>`.
 * Svelte 5 forbids putting both `on:click` and `{onclick}` on the same DOM node,
 * so the inner <button> must use one syntax and this helper covers both parent APIs.
 *
 * Do not "simplify" Button.svelte back to `{onclick}` only — that silently
 * drops every `on:click` handler (Add Account, Save, Delete, Settings, …).
 *
 * @param {MouseEvent} event
 * @param {((event: MouseEvent) => void) | undefined} onclick
 * @param {(name: 'click', detail?: unknown) => void} dispatch
 */
export function handleButtonClick(event, onclick, dispatch) {
  if (typeof onclick === 'function') {
    onclick(event);
    return;
  }
  dispatch('click', event);
}
