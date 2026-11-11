import { normalizeAccount, isValidEmail } from '../accounts.js';
import { fortniteTrackerUrl, isFortniteName } from '../catalog.js';

export function linkedAccountIsComplete(linked) {
  return Boolean(String(linked?.value ?? '').trim());
}

export function quickLinkIsComplete(link) {
  return Boolean(String(link?.url ?? '').trim());
}

export function filledLinkedAccounts(account) {
  return (account?.linkedAccounts ?? []).filter(linkedAccountIsComplete);
}

export function filledQuickLinks(account) {
  return (account?.links ?? []).filter(quickLinkIsComplete);
}

export function patchAccount(account, patch) {
  return { ...account, ...patch };
}

export function applyPendingEdits(accounts, edits, updatedAt = new Date().toISOString()) {
  return accounts.map((account) => {
    const patch = edits.get(account.id);
    return patch ? { ...account, ...patch, updatedAt } : account;
  });
}

export function buildNewAccountFromForm(form, { gameName, service }) {
  return normalizeAccount({
    gameName,
    iconUrl: form.iconUrl,
    service,
    username: form.username.trim(),
    loginEmail: form.loginEmail.trim(),
    email: form.loginEmail.trim(),
    password: form.password,
    category: form.category,
    linkedAccounts: form.linkedAccounts,
    links: form.links,
    websiteUrl: form.websiteUrl,
    logoManual: Boolean(form.logoManual),
    status: form.status,
    expiresAt: form.expiresAt,
    recovery: form.recovery,
    notes: form.notes,
    favorite: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    id: crypto.randomUUID()
  });
}

/**
 * Account mutations that persist via saveAccounts.
 * Editor-only pending-edit timers stay in App; this factory closes over save/getters.
 */
export function createAccountsManager({
  getAccounts,
  setAccounts,
  getSelectedId,
  setSelectedId,
  saveAccounts,
  getAccountPanelEditing,
  getPendingAccountEdits,
  onEditorCredentialError,
  onLinkedSectionError,
  onLinksSectionError,
  onMarkEditorSaveStatus,
  scheduleFlushPendingEdits,
  flushPendingAccountEdits,
  /** Called with the id of a login someone deletes, so the deletion is saved with the vault. */
  onAccountDeleted
}) {
  function updateAccount(id, key, value) {
    if (key === 'loginEmail') {
      const trimmed = String(value ?? '').trim();
      value = getAccountPanelEditing() ? trimmed : trimmed && isValidEmail(trimmed) ? trimmed : '';
    }
    onEditorCredentialError?.('');

    const patch = {
      [key]: value,
      ...(key === 'loginEmail' ? { email: value } : {})
    };

    const pendingAccountEdits = getPendingAccountEdits();
    if (getAccountPanelEditing() && getSelectedId() === id) {
      const edits = pendingAccountEdits.get(id) ?? {};
      pendingAccountEdits.set(id, { ...edits, ...patch });
      setAccounts(getAccounts().map((account) => (account.id === id ? { ...account, ...patch } : account)));
      return;
    }

    const edits = pendingAccountEdits.get(id) ?? {};
    pendingAccountEdits.set(id, { ...edits, ...patch });

    onMarkEditorSaveStatus?.('saving');
    scheduleFlushPendingEdits?.();
  }

  function updateAccountStatus(id, value) {
    const accounts = getAccounts();
    const account = accounts.find((item) => item.id === id);
    const patch = {
      status: value,
      expiresAt: value === 'Expired' ? account?.expiresAt || '' : ''
    };

    if (getAccountPanelEditing() && getSelectedId() === id) {
      const pendingAccountEdits = getPendingAccountEdits();
      const edits = pendingAccountEdits.get(id) ?? {};
      pendingAccountEdits.set(id, { ...edits, ...patch });
      setAccounts(accounts.map((item) => (item.id === id ? { ...item, ...patch } : item)));
      return;
    }

    flushPendingAccountEdits?.();
    saveAccounts(
      accounts.map((item) =>
        item.id === id
          ? {
              ...item,
              status: value,
              expiresAt: value === 'Expired' ? item.expiresAt : '',
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
  }

  function updateLinkedAccount(accountId, linkedId, key, value) {
    if (key === 'value' && String(value ?? '').trim()) {
      onLinkedSectionError?.('');
    }
    saveAccounts(
      getAccounts().map((account) =>
        account.id === accountId
          ? {
              ...account,
              linkedAccounts: account.linkedAccounts.map((linked) =>
                linked.id === linkedId ? { ...linked, [key]: value } : linked
              ),
              updatedAt: new Date().toISOString()
            }
          : account
      ),
      { deferred: true }
    );
  }

  function addLinkedAccount(accountId) {
    const account = getAccounts().find((item) => item.id === accountId);
    if (!account) return;
    if (account.linkedAccounts.some((linked) => !linkedAccountIsComplete(linked))) {
      onLinkedSectionError?.('Enter an email, username, or ID before adding another linked account.');
      return;
    }
    onLinkedSectionError?.('');
    saveAccounts(
      getAccounts().map((item) =>
        item.id === accountId
          ? {
              ...item,
              linkedAccounts: [
                ...item.linkedAccounts,
                { id: crypto.randomUUID(), type: 'Discord', label: '', value: '' }
              ],
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
  }

  function removeLinkedAccount(accountId, linkedId) {
    onLinkedSectionError?.('');
    saveAccounts(
      getAccounts().map((account) =>
        account.id === accountId
          ? {
              ...account,
              linkedAccounts: account.linkedAccounts.filter((linked) => linked.id !== linkedId),
              updatedAt: new Date().toISOString()
            }
          : account
      )
    );
  }

  function updateAccountLink(accountId, linkId, key, value) {
    if (key === 'url' && String(value ?? '').trim()) {
      onLinksSectionError?.('');
    }
    saveAccounts(
      getAccounts().map((account) =>
        account.id === accountId
          ? {
              ...account,
              links: account.links.map((link) => (link.id === linkId ? { ...link, [key]: value } : link)),
              updatedAt: new Date().toISOString()
            }
          : account
      ),
      { deferred: true }
    );
  }

  function addAccountLink(accountId, link = null) {
    const account = getAccounts().find((item) => item.id === accountId);
    if (!account) return;
    if (!link && account.links.some((item) => !quickLinkIsComplete(item))) {
      onLinksSectionError?.('Add a website address before adding another quick link.');
      return;
    }
    onLinksSectionError?.('');
    saveAccounts(
      getAccounts().map((item) =>
        item.id === accountId
          ? {
              ...item,
              links: [...item.links, link ?? { id: crypto.randomUUID(), label: '', url: '' }],
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
  }

  function addFortniteTrackerLink(accountId) {
    const account = getAccounts().find((item) => item.id === accountId);
    if (!account) return;
    if (!isFortniteName(account.gameName)) return;

    addAccountLink(accountId, {
      id: crypto.randomUUID(),
      label: 'Fortnite Tracker',
      url: fortniteTrackerUrl(account.username || account.service)
    });
  }

  function removeAccountLink(accountId, linkId) {
    onLinksSectionError?.('');
    saveAccounts(
      getAccounts().map((account) =>
        account.id === accountId
          ? {
              ...account,
              links: account.links.filter((link) => link.id !== linkId),
              updatedAt: new Date().toISOString()
            }
          : account
      )
    );
  }

  function pruneIncompleteLinkedAccounts(accountId) {
    const account = getAccounts().find((item) => item.id === accountId);
    if (!account) return;
    const nextLinked = account.linkedAccounts.filter(linkedAccountIsComplete);
    if (nextLinked.length === account.linkedAccounts.length) return;
    saveAccounts(
      getAccounts().map((item) =>
        item.id === accountId
          ? { ...item, linkedAccounts: nextLinked, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }

  function pruneIncompleteQuickLinks(accountId) {
    const account = getAccounts().find((item) => item.id === accountId);
    if (!account) return;
    const nextLinks = account.links.filter(quickLinkIsComplete);
    if (nextLinks.length === account.links.length) return;
    saveAccounts(
      getAccounts().map((item) =>
        item.id === accountId
          ? { ...item, links: nextLinks, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }

  function deleteAccount(id, { confirmDelete = true } = {}) {
    const accounts = getAccounts();
    const account = accounts.find((item) => item.id === id);
    if (
      confirmDelete &&
      account &&
      !confirm(`Delete "${account.service || account.gameName}" from your vault? This cannot be undone.`)
    ) {
      return false;
    }
    const nextAccounts = accounts.filter((item) => item.id !== id);
    onAccountDeleted?.(id);
    saveAccounts(nextAccounts);
    setSelectedId(nextAccounts[0]?.id ?? null);
    return true;
  }

  function toggleFavorite(id) {
    const accounts = getAccounts();
    const account = accounts.find((item) => item.id === id);
    if (!account) return null;
    const toFavorite = !account.favorite;
    const updatedAt = new Date().toISOString();
    saveAccounts(
      accounts.map((item) => (item.id === id ? { ...item, favorite: toFavorite, updatedAt } : item))
    );
    return toFavorite;
  }

  function applyEditorPlatformPatch(id, patch) {
    if (getAccountPanelEditing() && getSelectedId() === id) {
      const pendingAccountEdits = getPendingAccountEdits();
      const edits = pendingAccountEdits.get(id) ?? {};
      pendingAccountEdits.set(id, { ...edits, ...patch });
      setAccounts(getAccounts().map((account) => (account.id === id ? { ...account, ...patch } : account)));
      return;
    }

    const pendingAccountEdits = getPendingAccountEdits();
    const edits = pendingAccountEdits.get(id) ?? {};
    pendingAccountEdits.set(id, { ...edits, ...patch });
    onMarkEditorSaveStatus?.('saving');
    flushPendingAccountEdits?.({ saveImmediately: true });
  }

  return {
    linkedAccountIsComplete,
    quickLinkIsComplete,
    filledLinkedAccounts,
    filledQuickLinks,
    updateAccount,
    updateAccountStatus,
    updateLinkedAccount,
    addLinkedAccount,
    removeLinkedAccount,
    updateAccountLink,
    addAccountLink,
    addFortniteTrackerLink,
    removeAccountLink,
    pruneIncompleteLinkedAccounts,
    pruneIncompleteQuickLinks,
    deleteAccount,
    toggleFavorite,
    applyEditorPlatformPatch,
    applyPendingEdits,
    buildNewAccountFromForm
  };
}
