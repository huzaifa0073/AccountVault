import { getContext, setContext } from 'svelte';

export const VAULT_CONTEXT_KEY = Symbol('account-vault');

/** @param {Record<string, any>} app */
export function setVaultContext(app) {
  setContext(VAULT_CONTEXT_KEY, app);
}

/** @returns {Record<string, any>} */
export function getVaultContext() {
  const app = getContext(VAULT_CONTEXT_KEY);
  if (!app) {
    throw new Error('Vault context is not available. Mount VaultAppProvider in the root layout.');
  }
  return app;
}
