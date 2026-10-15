import assert from 'node:assert/strict';
import test from 'node:test';
import { blankForm } from '../src/app/accounts.js';
import { createAddAccountFormController } from '../src/app/ui/add-account-form.js';

function installWindowStub() {
  const location = { hash: '', pathname: '/app', search: '' };
  globalThis.HTMLElement ??= class HTMLElement {};
  globalThis.window = {
    location,
    history: {
      replaceState(_state, _title, url) {
        const next = new URL(url, 'https://loginscout.com');
        location.pathname = next.pathname;
        location.search = next.search;
        location.hash = next.hash;
      }
    }
  };
  return location;
}

function createController(overrides = {}) {
  installWindowStub();
  let form = {
    ...blankForm(),
    gameChoice: 'Steam',
    loginEmail: 'player@example.com',
    password: 'correct-horse-battery'
  };
  let accounts = overrides.accounts ?? [];
  let selectedId = '';
  let showAddPanel = false;
  let atLimit = Boolean(overrides.atLimit);
  let createBusy = false;
  const savedSnapshots = [];
  const controller = createAddAccountFormController({
    getForm: () => form,
    setForm: (next) => {
      form = next;
    },
    getFormSections: () => ({ linked: false, links: false, recovery: false }),
    setFormSections: () => {},
    getAddAccountMode: () => 'simple',
    setAddAccountModeValue: () => {},
    getPlatformQuery: () => '',
    setPlatformQuery: () => {},
    getGamePickerOpen: () => false,
    setGamePickerOpen: () => {},
    getPlatformSuggestIndex: () => 0,
    setPlatformSuggestIndex: () => {},
    setPlatformFieldError: () => {},
    setAccountCredentialError: () => {},
    getPlatformMatches: () => [],
    getCustomGameCatalog: () => ({}),
    getAccounts: () => accounts,
    saveAccounts: async (next) => {
      savedSnapshots.push(next);
      accounts = next;
      return { ok: true };
    },
    setAccounts: (next) => {
      accounts = next;
    },
    setSelectedId: (id) => {
      selectedId = id;
    },
    setSyncStatus: () => {},
    getAtAccountLimit: () => atLimit,
    openUpgrade: (reason) => {
      overrides.upgraded = true;
      overrides.upgradeReason = reason;
      return true;
    },
    tick: async () => {},
    getAddPanelElement: () => undefined,
    getShowAddPanel: () => showAddPanel,
    onAccountCreated: () => {
      overrides.created = true;
    },
    onOpenAddPanel: () => {
      showAddPanel = true;
      overrides.opened = true;
    },
    onCloseAddPanel: () => {
      showAddPanel = false;
    },
    getAccountCreateBusy: () => createBusy,
    setAccountCreateBusy: (busy) => {
      createBusy = busy;
    },
    setShowFormPassword: () => {},
    beginPanelOpen: () => {},
    beginPanelClose: (onClosed) => onClosed?.(),
    getAddPanelTrigger: () => undefined,
    setAddPanelTrigger: () => {},
    setMobileSidebarOpen: () => {},
    ...overrides.deps
  });
  return {
    controller,
    get accounts() {
      return accounts;
    },
    get selectedId() {
      return selectedId;
    },
    get showAddPanel() {
      return showAddPanel;
    },
    get savedSnapshots() {
      return savedSnapshots;
    },
    overrides
  };
}

test('openAddAccountPanel opens the add-account UI and does not save yet', async () => {
  const harness = createController();
  await harness.controller.openAddAccountPanel();
  assert.equal(harness.overrides.opened, true);
  assert.equal(harness.showAddPanel, true);
  assert.ok(String(window.location.hash).includes('add-entry'));
  assert.equal(harness.accounts.length, 0);
});

test('openAddAccountPanel at the plan limit opens upgrade instead of the form', async () => {
  const harness = createController({ atLimit: true });
  await harness.controller.openAddAccountPanel();
  assert.equal(harness.overrides.upgraded, true);
  assert.equal(harness.overrides.upgradeReason, 'account_limit');
  assert.notEqual(harness.overrides.opened, true);
  assert.equal(harness.showAddPanel, false);
});

test('addAccount at the plan limit opens upgrade and does not save', async () => {
  const harness = createController({ atLimit: true });
  const ok = await harness.controller.addAccount();
  assert.equal(ok, false);
  assert.equal(harness.overrides.upgraded, true);
  assert.equal(harness.overrides.upgradeReason, 'account_limit');
  assert.equal(harness.accounts.length, 0);
  assert.equal(harness.savedSnapshots.length, 0);
});

test('addAccount persists a new account and it remains in the in-memory vault', async () => {
  const harness = createController();
  const ok = await harness.controller.addAccount();
  assert.equal(ok, true);
  assert.equal(harness.overrides.created, true);
  assert.equal(harness.accounts.length, 1);
  assert.equal(harness.accounts[0].gameName, 'Steam');
  assert.equal(harness.accounts[0].loginEmail, 'player@example.com');
  assert.equal(harness.selectedId, harness.accounts[0].id);
  assert.equal(harness.savedSnapshots.length, 1);
  const afterReload = harness.accounts.slice();
  assert.equal(afterReload[0].id, harness.accounts[0].id);
});

test('addAccount leaves existing accounts in place', async () => {
  const existing = {
    id: 'acct-1',
    gameName: 'Roblox',
    loginEmail: 'old@example.com',
    password: 'secret'
  };
  const harness = createController({ accounts: [existing] });
  await harness.controller.addAccount();
  assert.equal(harness.accounts.length, 2);
  assert.equal(harness.accounts[1].id, 'acct-1');
  assert.equal(harness.accounts[0].gameName, 'Steam');
});

test('addAccount stores recovery notes without requiring a Premium mailbox', async () => {
  installWindowStub();
  let form = {
    ...blankForm(),
    gameChoice: 'Steam',
    loginEmail: 'recovery@example.com',
    password: 'correct-horse-battery',
    recovery: 'backup@example.com · authenticator in vault MFA',
    notes: 'Keep this alt even on Free'
  };
  let accounts = [];
  const savedSnapshots = [];
  const controller = createAddAccountFormController({
    getForm: () => form,
    setForm: (next) => {
      form = next;
    },
    getFormSections: () => ({ linked: false, links: false, recovery: true }),
    setFormSections: () => {},
    getAddAccountMode: () => 'simple',
    setAddAccountModeValue: () => {},
    getPlatformQuery: () => '',
    setPlatformQuery: () => {},
    getGamePickerOpen: () => false,
    setGamePickerOpen: () => {},
    getPlatformSuggestIndex: () => 0,
    setPlatformSuggestIndex: () => {},
    setPlatformFieldError: () => {},
    setAccountCredentialError: () => {},
    getPlatformMatches: () => [],
    getCustomGameCatalog: () => ({}),
    getAccounts: () => accounts,
    saveAccounts: async (next) => {
      savedSnapshots.push(next);
      accounts = next;
      return { ok: true };
    },
    setAccounts: (next) => {
      accounts = next;
    },
    setSelectedId: () => {},
    setSyncStatus: () => {},
    getAtAccountLimit: () => false,
    openUpgrade: () => {
      throw new Error('Free vault card fields must not open the Premium paywall');
    },
    tick: async () => {},
    getAddPanelElement: () => undefined,
    getShowAddPanel: () => true,
    onAccountCreated: () => {},
    onOpenAddPanel: () => {},
    onCloseAddPanel: () => {},
    getAccountCreateBusy: () => false,
    setAccountCreateBusy: () => {},
    setShowFormPassword: () => {},
    beginPanelOpen: () => {},
    beginPanelClose: (onClosed) => onClosed?.(),
    getAddPanelTrigger: () => undefined,
    setAddPanelTrigger: () => {},
    setMobileSidebarOpen: () => {}
  });

  const ok = await controller.addAccount();
  assert.equal(ok, true);
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].loginEmail, 'recovery@example.com');
  assert.equal(accounts[0].recovery, 'backup@example.com · authenticator in vault MFA');
  assert.equal(accounts[0].notes, 'Keep this alt even on Free');
  assert.equal(savedSnapshots.length, 1);
});

test('addAccount opens the upgrade prompt when the API rejects with account_limit', async () => {
  const limitError = Object.assign(new Error('Your free plan allows 5 accounts. Upgrade to add another account.'), {
    code: 'account_limit',
    status: 402
  });
  let credentialError = 'stale';
  let saveCalls = 0;
  const harness = createController({
    deps: {
      saveAccounts: async () => {
        saveCalls += 1;
        if (saveCalls === 1) throw limitError;
        return { ok: true };
      },
      setAccountCredentialError: (value) => {
        credentialError = value;
      }
    }
  });
  const ok = await harness.controller.addAccount();
  assert.equal(ok, false);
  assert.equal(harness.accounts.length, 0);
  assert.equal(harness.overrides.upgraded, true);
  assert.equal(harness.overrides.upgradeReason, 'account_limit');
  assert.equal(credentialError, '', 'bare save error is not shown; the upgrade prompt is');
  assert.equal(saveCalls, 2, 'rewinds the local vault after the rejected extra account');
});

test('account_limit rewind keeps concurrent edits to other accounts', async () => {
  const existing = {
    id: 'acct-1',
    gameName: 'Roblox',
    loginEmail: 'old@example.com',
    password: 'secret'
  };
  let accounts = [existing];
  const snapshots = [];
  const limitError = Object.assign(new Error('Your free plan allows 5 accounts.'), {
    code: 'account_limit'
  });
  let saveCalls = 0;
  let upgraded = false;
  const harness = createController({
    accounts: [existing],
    deps: {
      getAccounts: () => accounts,
      setAccounts: (next) => {
        accounts = next;
      },
      saveAccounts: async (next) => {
        saveCalls += 1;
        if (saveCalls === 1) {
          accounts = next.map((account) =>
            account.id === 'acct-1' ? { ...account, notes: 'edited while saving' } : account
          );
          throw limitError;
        }
        snapshots.push(next);
        accounts = next;
        return { ok: true };
      },
      openUpgrade: (reason) => {
        upgraded = true;
        return reason === 'account_limit';
      }
    }
  });
  const ok = await harness.controller.addAccount();
  assert.equal(ok, false);
  assert.equal(upgraded, true);
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].id, 'acct-1');
  assert.equal(accounts[0].notes, 'edited while saving');
  assert.equal(snapshots.length, 1);
  assert.equal(snapshots[0].length, 1);
  assert.equal(snapshots[0][0].notes, 'edited while saving');
  assert.equal(
    snapshots[0].some((account) => account.gameName === 'Steam'),
    false
  );
});

test('addAccount keeps the form open and reports failure when save throws', async () => {
  let credentialError = '';
  const harness = createController({
    deps: {
      saveAccounts: async () => {
        throw new Error('encrypt failed');
      },
      setAccountCredentialError: (value) => {
        credentialError = value;
      }
    }
  });
  const ok = await harness.controller.addAccount();
  assert.equal(ok, false);
  assert.equal(harness.accounts.length, 0);
  assert.match(credentialError, /could not save/i);
});
