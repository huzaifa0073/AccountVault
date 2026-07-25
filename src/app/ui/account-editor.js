import { writable, get } from 'svelte/store';
import { ACCOUNT_EDIT_DELAY } from '../constants.js';
import { normalizeAccount, isValidEmail } from '../accounts.js';
import {
  applyPendingEdits,
  linkedAccountIsComplete,
  quickLinkIsComplete
} from '../session/accounts-manager.js';

const EMPTY_DETAIL_SECTIONS = Object.freeze({ linked: false, links: false, recovery: false });

function scrollEditorPanelToTop(tick) {
  return tick().then(() => {
    document
      .querySelector('.details.library-editor.library-side-panel .panel-scroll')
      ?.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/**
 * Account detail panel editing orchestration (pending edits, sections, save status).
 * @param {{
 *   getSelectedAccount: () => any,
 *   getAccounts: () => any[],
 *   setAccounts: (accounts: any[]) => void,
 *   saveAccounts: (accounts: any[], opts?: { deferred?: boolean }) => any,
 *   getSelectedId: () => string | null,
 *   tick: () => Promise<void>,
 *   getAccountEditDirty?: () => boolean,
 *   getAddLinkedAccount?: () => ((id: string) => void) | undefined,
 *   getAddAccountLink?: () => ((id: string) => void) | undefined
 * }} deps
 */
export function createAccountEditorController({
  getSelectedAccount,
  getAccounts,
  setAccounts,
  saveAccounts,
  getSelectedId,
  tick,
  getAccountEditDirty = () => false,
  getAddLinkedAccount = () => undefined,
  getAddAccountLink = () => undefined
}) {
  const accountPanelEditing = writable(false);
  const accountEditBaseline = writable(null);
  const editorCredentialError = writable('');
  const editorSaveStatus = writable('');
  const linkedSectionError = writable('');
  const linksSectionError = writable('');
  const detailSections = writable({ ...EMPTY_DETAIL_SECTIONS });
  const showSelectedPassword = writable(false);
  const copiedEditorField = writable('');

  let pendingAccountEdits = new Map();
  let accountEditTimer = null;
  let editorSaveStatusTimer = null;
  let copyFeedbackTimer = null;

  function getPendingEdits() {
    return pendingAccountEdits;
  }

  function setPendingEdits(next) {
    pendingAccountEdits = next;
  }

  function markEditorSaveStatus(status) {
    if (editorSaveStatusTimer) {
      window.clearTimeout(editorSaveStatusTimer);
      editorSaveStatusTimer = null;
    }
    editorSaveStatus.set(status);
    if (status === 'saved') {
      editorSaveStatusTimer = window.setTimeout(() => {
        editorSaveStatus.set('');
        editorSaveStatusTimer = null;
      }, 2200);
    }
  }

  function flushPendingAccountEdits({ saveImmediately = false } = {}) {
    if (accountEditTimer) {
      window.clearTimeout(accountEditTimer);
      accountEditTimer = null;
    }
    if (!pendingAccountEdits.size) return;

    const edits = pendingAccountEdits;
    pendingAccountEdits = new Map();
    const nextAccounts = applyPendingEdits(getAccounts(), edits);
    saveAccounts(nextAccounts, { deferred: !saveImmediately });
    markEditorSaveStatus(saveImmediately ? 'saved' : 'saving');
  }

  function scheduleFlushPendingEdits() {
    if (accountEditTimer) window.clearTimeout(accountEditTimer);
    accountEditTimer = window.setTimeout(
      () => flushPendingAccountEdits({ saveImmediately: true }),
      ACCOUNT_EDIT_DELAY
    );
  }

  function collapseDetailSections() {
    detailSections.set({ ...EMPTY_DETAIL_SECTIONS });
  }

  function toggleDetailSection(section) {
    const current = get(detailSections);
    detailSections.set({ ...current, [section]: !current[section] });
  }

  function setAccountPanelEditing(editing, { saveChanges = true } = {}) {
    if (!editing) {
      if (accountEditTimer) {
        window.clearTimeout(accountEditTimer);
        accountEditTimer = null;
      }
      const selectedId = getSelectedId();
      if (saveChanges) {
        flushPendingAccountEdits({ saveImmediately: true });
      } else if (get(accountEditBaseline) && selectedId) {
        const restored = normalizeAccount({ ...get(accountEditBaseline) });
        setAccounts(getAccounts().map((account) => (account.id === selectedId ? restored : account)));
        pendingAccountEdits.delete(selectedId);
      } else if (selectedId) {
        pendingAccountEdits.delete(selectedId);
      }
      accountEditBaseline.set(null);
      editorCredentialError.set('');
      collapseDetailSections();
      showSelectedPassword.set(false);
      accountPanelEditing.set(false);
      scrollEditorPanelToTop(tick);
      return;
    }

    const selectedAccount = getSelectedAccount();
    if (!selectedAccount) return;
    flushPendingAccountEdits({ saveImmediately: true });
    accountEditBaseline.set(normalizeAccount({ ...selectedAccount }));
    editorCredentialError.set('');
    accountPanelEditing.set(true);
    scrollEditorPanelToTop(tick);
  }

  function saveAccountPanelEdits() {
    const selectedAccount = getSelectedAccount();
    if (!selectedAccount) return;
    const email = String(selectedAccount.loginEmail ?? '').trim();
    if (!email) {
      editorCredentialError.set('Email is required.');
      return;
    }
    if (!isValidEmail(email)) {
      editorCredentialError.set('Enter a valid email address.');
      return;
    }
    if (!selectedAccount.password) {
      editorCredentialError.set('Password is required.');
      return;
    }
    editorCredentialError.set('');
    flushPendingAccountEdits({ saveImmediately: true });
    setAccountPanelEditing(false, { saveChanges: true });
  }

  function cancelAccountPanelEdits() {
    setAccountPanelEditing(false, { saveChanges: false });
  }

  function handleCredentialKeydown(event) {
    if (!get(accountPanelEditing)) return;
    if (event.key === 'Enter' && getAccountEditDirty()) {
      event.preventDefault();
      saveAccountPanelEdits();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelAccountPanelEdits();
    }
  }

  function fallbackCopyText(value) {
    const copyArea = document.createElement('textarea');
    copyArea.value = value;
    copyArea.setAttribute('readonly', '');
    copyArea.style.position = 'fixed';
    copyArea.style.opacity = '0';
    document.body.appendChild(copyArea);
    copyArea.select();
    const copied = document.execCommand('copy');
    copyArea.remove();
    if (!copied) throw new Error('Copy command was not available.');
  }

  async function copyEditorValue(event, fieldName, fallbackValue = '') {
    const field = event.currentTarget.closest('.copy-field-row, .password-row')?.querySelector('input');
    const value = `${field?.value ?? fallbackValue}`;
    if (!value) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        fallbackCopyText(value);
      }
      copiedEditorField.set(fieldName);
      if (copyFeedbackTimer) window.clearTimeout(copyFeedbackTimer);
      copyFeedbackTimer = window.setTimeout(() => {
        copiedEditorField.set('');
        copyFeedbackTimer = null;
      }, 1600);
    } catch {
      copiedEditorField.set('');
    }
  }

  function manageLinkedAccounts(accountId, hasLinkedAccounts) {
    const sections = get(detailSections);
    if (sections.linked) {
      const account = getAccounts().find((item) => item.id === accountId);
      const incomplete = (account?.linkedAccounts ?? []).some(
        (linked) => !linkedAccountIsComplete(linked)
      );
      if (incomplete) {
        linkedSectionError.set(
          'Enter an email, username, or ID for each linked account, or remove the empty ones.'
        );
        return;
      }
      linkedSectionError.set('');
      detailSections.set({ ...sections, linked: false });
      return;
    }

    linkedSectionError.set('');
    detailSections.set({ ...sections, linked: true });
    if (!hasLinkedAccounts) getAddLinkedAccount()?.(accountId);
  }

  function manageQuickLinks(accountId, hasLinks) {
    const sections = get(detailSections);
    if (sections.links) {
      const account = getAccounts().find((item) => item.id === accountId);
      const incomplete = (account?.links ?? []).some((link) => !quickLinkIsComplete(link));
      if (incomplete) {
        linksSectionError.set('Add a website address for each quick link, or remove the empty ones.');
        return;
      }
      linksSectionError.set('');
      detailSections.set({ ...sections, links: false });
      return;
    }

    linksSectionError.set('');
    detailSections.set({ ...sections, links: true });
    if (!hasLinks) getAddAccountLink()?.(accountId);
  }

  /** Reset editor UI state when opening a different account. */
  function resetForAccountOpen() {
    accountPanelEditing.set(false);
    accountEditBaseline.set(null);
    collapseDetailSections();
    editorCredentialError.set('');
    linkedSectionError.set('');
    linksSectionError.set('');
  }

  function scrollToTop() {
    return scrollEditorPanelToTop(tick);
  }

  /**
   * Open (or toggle-close) the account detail panel for an id.
   * @param {string} id
   * @param {{
   *   getShowAccountEditor: () => boolean,
   *   closeAccountEditor: () => void,
   *   isValidEmail: (email: string) => boolean,
   *   beginPanelOpen: () => void,
   *   pruneIncompleteLinkedAccounts: (id: string) => void,
   *   pruneIncompleteQuickLinks: (id: string) => void,
   *   setSelectedId: (id: string) => void,
   *   setShowAccountEditor: (v: boolean) => void,
   *   setShowAddPanel: (v: boolean) => void,
   *   setMobileSidebarOpen: (v: boolean) => void
   * }} ui
   */
  function openAccountEditor(id, ui) {
    if (ui.getShowAccountEditor() && getSelectedId() === id) {
      ui.closeAccountEditor();
      return;
    }
    const account = getAccounts().find((item) => item.id === id);
    if (account?.loginEmail && !ui.isValidEmail(account.loginEmail)) {
      saveAccounts(
        getAccounts().map((item) =>
          item.id === id
            ? { ...item, loginEmail: '', email: '', updatedAt: new Date().toISOString() }
            : item
        )
      );
    }
    ui.setSelectedId(id);
    ui.setShowAccountEditor(true);
    ui.setShowAddPanel(false);
    ui.setMobileSidebarOpen(false);
    resetForAccountOpen();
    ui.pruneIncompleteLinkedAccounts(id);
    ui.pruneIncompleteQuickLinks(id);
    ui.beginPanelOpen();
    scrollToTop();
  }

  return {
    accountPanelEditing,
    accountEditBaseline,
    editorCredentialError,
    editorSaveStatus,
    linkedSectionError,
    linksSectionError,
    detailSections,
    showSelectedPassword,
    copiedEditorField,
    getPendingEdits,
    setPendingEdits,
    flushPendingAccountEdits,
    scheduleFlushPendingEdits,
    markEditorSaveStatus,
    saveAccountPanelEdits,
    cancelAccountPanelEdits,
    setAccountPanelEditing,
    handleCredentialKeydown,
    copyEditorValue,
    manageLinkedAccounts,
    manageQuickLinks,
    toggleDetailSection,
    collapseDetailSections,
    resetForAccountOpen,
    scrollToTop,
    openAccountEditor
  };
}
