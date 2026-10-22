import { blankForm, isValidEmail } from '../accounts.js';
import { generateStrongPassword } from '../credentials.js';
import { defaultGameIcon, fortniteTrackerUrl, isFortniteName, normalizeUrl } from '../catalog.js';
import {
  buildNewAccountFromForm,
  linkedAccountIsComplete,
  quickLinkIsComplete
} from '../session/accounts-manager.js';
import {
  platformSuggestionDescription as platformSuggestionDescriptionFor,
  applyPlatformSelection,
  applyPlatformSuggestion,
  commitPlatformQuery as commitPlatformQueryFor,
  clearPlatformSelectionForm
} from '../platform-form.js';
import { parseAccountTags, serializeAccountTags } from '../tags.js';
import { ACCOUNT_LIMIT_UPGRADE_REASON, isAccountLimitError } from '../session/account-limit.js';

const EMPTY_FORM_SECTIONS = Object.freeze({ linked: false, links: false, recovery: false });

/**
 * Platform picker + add-account form orchestration.
 * @param {{
 *   getForm: () => any,
 *   setForm: (form: any) => void,
 *   getFormSections: () => Record<string, boolean>,
 *   setFormSections: (sections: Record<string, boolean>) => void,
 *   getAddAccountMode: () => string,
 *   setAddAccountModeValue: (mode: string) => void,
 *   getPlatformQuery: () => string,
 *   setPlatformQuery: (q: string) => void,
 *   getGamePickerOpen: () => boolean,
 *   setGamePickerOpen: (open: boolean) => void,
 *   getPlatformSuggestIndex: () => number,
 *   setPlatformSuggestIndex: (i: number) => void,
 *   setPlatformFieldError: (msg: string) => void,
 *   setAccountCredentialError: (msg: string) => void,
 *   getPlatformMatches: () => any[],
 *   getCustomGameCatalog: () => any,
 *   getAccounts: () => any[],
 *   saveAccounts: (accounts: any[]) => Promise<any>,
 *   setAccounts: (accounts: any[]) => void,
 *   setSelectedId: (id: string) => void,
 *   setSyncStatus: (status: string) => void,
 *   getAtAccountLimit: () => boolean,
 *   openUpgrade: (reason?: string) => void,
 *   tick: () => Promise<void>,
 *   getAddPanelElement: () => HTMLElement | undefined,
 *   getShowAddPanel: () => boolean,
 *   onAccountCreated?: () => void,
 *   onOpenAddPanel?: () => void,
 *   onCloseAddPanel?: () => void,
 *   onTempMailKeep?: (address: string, label?: string) => Promise<void> | void,
 *   getAccountCreateBusy: () => boolean,
 *   setAccountCreateBusy: (busy: boolean) => void,
 *   setShowFormPassword: (show: boolean) => void,
 *   beginPanelOpen: () => void,
 *   beginPanelClose: (onClosed?: () => void) => void,
 *   getAddPanelTrigger: () => HTMLElement | undefined,
 *   setAddPanelTrigger: (el: HTMLElement | undefined) => void,
 *   setMobileSidebarOpen: (open: boolean) => void
 * }} deps
 */
export function createAddAccountFormController(deps) {
  function openPlatformPicker() {
    deps.setGamePickerOpen(true);
    deps.setPlatformSuggestIndex(0);
  }

  function closePlatformPicker() {
    deps.setGamePickerOpen(false);
    deps.setPlatformSuggestIndex(0);
  }

  function platformSuggestionDescription(suggestion) {
    return platformSuggestionDescriptionFor(suggestion, {
      platformQuery: deps.getPlatformQuery(),
      accounts: deps.getAccounts()
    });
  }

  function selectPlatform(platform) {
    const next = applyPlatformSelection(deps.getForm(), platform);
    deps.setForm(next.form);
    deps.setPlatformQuery(next.platformQuery);
    deps.setPlatformFieldError(next.platformFieldError);
    closePlatformPicker();
  }

  function choosePlatformSuggestion(suggestion) {
    const result = applyPlatformSuggestion(deps.getForm(), suggestion);
    if (!result) return;
    if (result.kind === 'builtin') {
      selectPlatform(result.platform);
      return;
    }
    deps.setForm(result.form);
    deps.setPlatformQuery(result.platformQuery);
    deps.setPlatformFieldError(result.platformFieldError);
    closePlatformPicker();
  }

  function commitPlatformQuery() {
    const result = commitPlatformQueryFor(
      deps.getForm(),
      deps.getPlatformQuery(),
      deps.getCustomGameCatalog()
    );
    if (result.kind === 'clear') {
      clearPlatformSelection({ keepPickerOpen: false });
      return;
    }
    if (result.kind === 'builtin') {
      selectPlatform(result.platform);
      return;
    }
    choosePlatformSuggestion(result.suggestion);
  }

  function clearPlatformSelection({ keepPickerOpen = true } = {}) {
    const cleared = clearPlatformSelectionForm(deps.getForm());
    deps.setForm(cleared.form);
    deps.setPlatformQuery(cleared.platformQuery);
    deps.setPlatformFieldError(cleared.platformFieldError);
    deps.setPlatformSuggestIndex(cleared.platformSuggestIndex);
    if (keepPickerOpen) openPlatformPicker();
    else closePlatformPicker();
  }

  function onPlatformQueryInput() {
    deps.setPlatformFieldError('');
    openPlatformPicker();
  }

  function onPlatformQueryKeydown(event) {
    const platformMatches = deps.getPlatformMatches();
    let platformSuggestIndex = deps.getPlatformSuggestIndex();
    const form = deps.getForm();

    if (!deps.getGamePickerOpen() && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      openPlatformPicker();
    }

    if (event.key === 'ArrowDown' && platformMatches.length) {
      event.preventDefault();
      deps.setPlatformSuggestIndex((platformSuggestIndex + 1) % platformMatches.length);
      return;
    }

    if (event.key === 'ArrowUp' && platformMatches.length) {
      event.preventDefault();
      deps.setPlatformSuggestIndex(
        (platformSuggestIndex - 1 + platformMatches.length) % platformMatches.length
      );
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (deps.getGamePickerOpen() && platformMatches[deps.getPlatformSuggestIndex()]) {
        choosePlatformSuggestion(platformMatches[deps.getPlatformSuggestIndex()]);
      } else {
        commitPlatformQuery();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      deps.setPlatformQuery(
        form.gameChoice === 'Other / Custom' ? form.customGameName || '' : form.gameChoice
      );
      closePlatformPicker();
    }
  }

  function onPlatformQueryBlur() {
    const form = deps.getForm();
    const platformQuery = deps.getPlatformQuery();
    if (
      !platformQuery.trim() &&
      !(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)
    ) {
      closePlatformPicker();
      return;
    }
    commitPlatformQuery();
  }

  async function addAccount() {
    if (deps.getAccountCreateBusy()) return false;
    if (deps.getAtAccountLimit()) {
      deps.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON);
      return false;
    }

    const form = deps.getForm();
    const gameName =
      form.gameChoice === 'Other / Custom' ? form.customGameName.trim() : form.gameChoice.trim();
    const service = serializeAccountTags(parseAccountTags(form.service));
    deps.setAccountCredentialError('');

    if (!gameName) {
      deps.setPlatformFieldError('Pick a game or platform first.');
      openPlatformPicker();
      await deps.tick();
      deps.getAddPanelElement()?.querySelector('.platform-search-input')?.focus();
      return false;
    }
    if (!form.loginEmail.trim()) {
      if (!form.allowEmptyEmail) {
        deps.setAccountCredentialError('Email is required.');
        await deps.tick();
        deps.getAddPanelElement()?.querySelector('.email-field input')?.focus();
        return false;
      }
    } else if (!isValidEmail(form.loginEmail)) {
      deps.setAccountCredentialError('Enter a valid email address.');
      await deps.tick();
      deps.getAddPanelElement()?.querySelector('.email-field input')?.focus();
      return false;
    }
    if (!form.password) {
      deps.setAccountCredentialError('Password is required.');
      await deps.tick();
      deps.getAddPanelElement()?.querySelector('.password-field input')?.focus();
      return false;
    }

    const newAccount = buildNewAccountFromForm(
      {
        ...form,
        iconUrl: form.iconUrl.trim() || defaultGameIcon(gameName),
        recovery: form.recovery,
        notes: form.notes
      },
      { gameName, service }
    );

    const previousAccounts = deps.getAccounts();
    deps.setAccountCreateBusy(true);
    deps.setSyncStatus('Encrypting account...');
    try {
      await deps.saveAccounts([newAccount, ...previousAccounts]);
      deps.setSelectedId(newAccount.id);
      const createdEmail = String(newAccount.loginEmail || '').trim().toLowerCase();
      if (createdEmail) {
        await deps.onTempMailKeep?.(createdEmail, newAccount.gameName || 'Saved account');
      }
      deps.onAccountCreated?.();
      if (window.location.hash === '#add-entry') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
      deps.setForm(blankForm());
      deps.setPlatformQuery('');
      deps.setPlatformFieldError('');
      deps.setAccountCredentialError('');
      deps.setShowFormPassword(false);
      return true;
    } catch (error) {
      if (isAccountLimitError(error)) {
        const withoutNew = deps.getAccounts().filter((account) => account?.id !== newAccount.id);
        deps.setAccounts(withoutNew);
        const prompted = deps.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON);
        deps.setSyncStatus(
          prompted
            ? 'Your Free plan is full. Upgrade to add another account.'
            : 'Could not encrypt this account. Your form is still open. Please try again.'
        );
        deps.setAccountCredentialError(prompted ? '' : 'Could not save this account. Please try again.');
        try {
          await deps.saveAccounts(withoutNew);
        } catch {
          /* best-effort rewind of the extra account only */
        }
        return false;
      }
      deps.setAccounts(previousAccounts);
      deps.setSyncStatus('Could not encrypt this account. Your form is still open. Please try again.');
      deps.setAccountCredentialError('Could not save this account. Please try again.');
      return false;
    } finally {
      deps.setAccountCreateBusy(false);
    }
  }

  function updateFormStatus(value) {
    const form = deps.getForm();
    deps.setForm({
      ...form,
      status: value,
      expiresAt: value === 'Expired' ? form.expiresAt : ''
    });
  }

  function toggleFormSection(section) {
    const formSections = deps.getFormSections();
    deps.setFormSections({ ...formSections, [section]: !formSections[section] });
  }

  function collapseFormSections() {
    deps.setFormSections({ ...EMPTY_FORM_SECTIONS });
  }

  function setAddAccountMode(mode) {
    deps.setAddAccountModeValue(mode);
    if (mode === 'simple') collapseFormSections();
  }

  function formSectionActionLabel(section) {
    const formSections = deps.getFormSections();
    const form = deps.getForm();
    if (formSections[section]) return 'Done';
    if (section === 'linked' && form.linkedAccounts?.some(linkedAccountIsComplete)) return 'Show';
    if (section === 'links' && form.links?.some(quickLinkIsComplete)) return 'Show';
    if (section === 'recovery' && form.recovery?.trim()) return 'Show';
    return 'Add';
  }

  function addLinkedToForm() {
    const form = deps.getForm();
    if (!form.newLinkedValue.trim()) {
      deps.setAccountCredentialError('Linked account email, username, or ID is required.');
      return;
    }

    deps.setForm({
      ...form,
      linkedAccounts: [
        ...form.linkedAccounts,
        {
          id: crypto.randomUUID(),
          type: form.newLinkedType,
          label: form.newLinkedLabel.trim(),
          value: form.newLinkedValue.trim()
        }
      ],
      newLinkedType: 'Discord',
      newLinkedLabel: '',
      newLinkedValue: ''
    });
    deps.setAccountCredentialError('');
  }

  function addLinkToForm() {
    const form = deps.getForm();
    const selectedFormGameName =
      form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice;
    const isTracker = form.newLinkType === 'Fortnite Tracker' && isFortniteName(selectedFormGameName);
    if (!isTracker && !form.newLinkUrl.trim()) {
      deps.setAccountCredentialError('Quick link website address is required.');
      return;
    }

    deps.setForm({
      ...form,
      links: [
        ...form.links,
        {
          id: crypto.randomUUID(),
          label: isTracker ? 'Fortnite Tracker' : form.newLinkLabel.trim() || 'Custom link',
          url: isTracker
            ? fortniteTrackerUrl(form.username || form.service || form.customGameName || form.gameChoice)
            : normalizeUrl(form.newLinkUrl)
        }
      ],
      newLinkType: 'Custom link',
      newLinkLabel: '',
      newLinkUrl: ''
    });
    deps.setAccountCredentialError('');
  }

  function removeLinkFromForm(id) {
    const form = deps.getForm();
    deps.setForm({
      ...form,
      links: form.links.filter((link) => link.id !== id)
    });
  }

  function removeLinkedFromForm(id) {
    const form = deps.getForm();
    deps.setForm({
      ...form,
      linkedAccounts: form.linkedAccounts.filter((linked) => linked.id !== id)
    });
  }

  async function openAddAccountPanel(event) {
    if (deps.getAtAccountLimit()) {
      deps.openUpgrade(ACCOUNT_LIMIT_UPGRADE_REASON);
      return;
    }
    if (event?.currentTarget instanceof HTMLElement) deps.setAddPanelTrigger(event.currentTarget);
    const form = deps.getForm();
    if (!form.password) {
      deps.setForm({ ...form, password: generateStrongPassword() });
    }
    deps.onOpenAddPanel?.();
    deps.setMobileSidebarOpen(false);
    deps.setGamePickerOpen(false);
    setAddAccountMode('simple');
    collapseFormSections();
    window.location.hash = 'add-entry';
    deps.beginPanelOpen();
    await deps.tick();
    deps.getAddPanelElement()?.querySelector('.platform-search-input')?.focus({ preventScroll: true });
  }

  async function closeAddAccountPanel() {
    deps.beginPanelClose(() => {
      deps.onCloseAddPanel?.();
      closePlatformPicker();
      if (window.location.hash === '#add-entry') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
      deps.getAddPanelTrigger()?.focus?.();
    });
  }

  function handleAddPanelKeydown(event) {
    if (!deps.getShowAddPanel()) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (deps.getGamePickerOpen()) {
        const form = deps.getForm();
        deps.setPlatformQuery(
          form.gameChoice === 'Other / Custom' ? form.customGameName || '' : form.gameChoice
        );
        closePlatformPicker();
      } else {
        closeAddAccountPanel();
      }
      return;
    }

    const addPanelElement = deps.getAddPanelElement();
    if (event.key !== 'Tab' || !addPanelElement) return;
    const focusable = [
      ...addPanelElement.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      )
    ].filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return {
    openPlatformPicker,
    closePlatformPicker,
    platformSuggestionDescription,
    choosePlatformSuggestion,
    commitPlatformQuery,
    clearPlatformSelection,
    onPlatformQueryInput,
    onPlatformQueryKeydown,
    onPlatformQueryBlur,
    selectPlatform,
    addAccount,
    updateFormStatus,
    toggleFormSection,
    collapseFormSections,
    setAddAccountMode,
    formSectionActionLabel,
    addLinkedToForm,
    addLinkToForm,
    removeLinkFromForm,
    removeLinkedFromForm,
    openAddAccountPanel,
    closeAddAccountPanel,
    handleAddPanelKeydown
  };
}
