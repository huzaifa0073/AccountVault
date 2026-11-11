import { writable, get } from 'svelte/store';
import {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  SESSION_PIN_KEY,
  SESSION_AUTH_KEY,
  USERNAME_KEY,
  PENDING_SYNC_KEY,
  ACCOUNT_SAVE_DELAY
} from '../constants.js';
import { base64ToBytes, authHashFor, deriveVaultKey, encryptVault, decryptVault } from '../crypto.js';
import {
  blankProfile,
  normalizeProfile,
  normalizeAccount,
  normalizeDeleted,
  normalizeVaultPayload,
  mergeVaultPayloads
} from '../accounts.js';
import {
  vaultApi,
  readStoredVault,
  hasPendingCloudSync,
  markPendingCloudSync,
  clearPendingCloudSync,
  markRestorePending,
  readRestorePending,
  saveRestorePending,
  clearRestorePending,
  getLegacyAccounts
} from '../vault-service.ts';
import {
  displayNameFromIdentity,
  loadCachedProfile,
  saveCachedProfile,
  removeCachedProfilePicture,
  mergeCachedProfile
} from '../profile-cache.js';
import {
  encryptedBackupFilename,
  readEncryptedBackupText,
  parseEncryptedBackupText
} from '../sync.js';
import { identifyVaultUser, resetLogRocketSession } from '../../lib/logrocket.js';
import { readFirstTouch } from '../../lib/attribution.js';
import { clearReferral, readReferral } from '../../lib/referral.js';
import { forgetTrustedDevice } from '../../lib/trustedDevice.js';
import { cachedVaultForUser, mayOpenCachedVault } from './local-vault-owner.js';
import { clearVaultCreatedThisSession, markVaultCreatedThisSession } from './new-vault-greeting.js';
import { leaveLockNotice, wipeLocalAccountData } from './account-wipe.js';
import { isAccountLimitError } from './account-limit.js';
import { normalizeDeviceAccounts } from './device-accounts.js';

function createInitialSession() {
  return {
    vaultKey: null,
    /** The salt a PIN vault's key was derived from (null for signed-in vaults). */
    vaultSalt: null,
    vaultMode: 'setup',
    pinCode: '',
    confirmPinCode: '',
    authError: '',
    authBusy: false,
    googleLoginBusy: false,
    identityLoading: true,
    appBooting: true,
    forceCloudUnlock: false,
    isUnlocked: false,
    hasLegacyData: false,
    cloudUsername: '',
    accessEmail: '',
    /** Which provider signed this browser in: google, apple, discord, or microsoft. */
    accessProvider: '',
    accessProfileName: '',
    accessAvatarUrl: '',
    /** Accounts signed in on this device, for the account switcher (no secrets). */
    deviceAccounts: [],
    cloudAuthHash: '',
    cloudRevision: '',
    pendingGoogleMigration: null,
    googleVaultKeyPromise: null,
    cloudRefreshBusy: false,
    syncStatus: '',
    profileMessage: '',
    profileSaving: false,
    vaultWriteBusy: false
  };
}

/** A vault was registered: forget the invite code and mention the friend's gift. */
function createdMessage(base, registration) {
  clearReferral();
  return registration?.referred ? `${base} Your free Premium month from a friend is active.` : base;
}

/** Nested bindable store over a field on an object writable. */
export function bindableField(store, key) {
  return {
    subscribe(run) {
      return store.subscribe((value) => run(value[key]));
    },
    set(value) {
      store.update((current) => ({ ...current, [key]: value }));
    },
    update(fn) {
      store.update((current) => ({ ...current, [key]: fn(current[key]) }));
    }
  };
}

/**
 * Vault auth/sync orchestration.
 * @param {{ onUnlocked?: () => void, onResumeOnboarding?: () => void, onLocked?: () => void, hasPendingEdits?: () => boolean, onAccountLimit?: (error: Error) => void }} hooks
 */
/** How long sign-out waits for a save or merge that is still running. */
const SIGN_OUT_SAVE_WAIT_MS = 3000;
/** How long the sign-out request may take before the vault locks anyway. */
const SIGN_OUT_REQUEST_TIMEOUT_MS = 5000;

const CLOSED_ELSEWHERE = 'This vault was closed in another tab, so your last change was not saved. Open it again to continue.';
const VAULT_GONE = 'This vault no longer exists in the cloud, so your last change was not saved.';
const PIN_CHANGED = 'Your PIN was changed somewhere else, so your last change was not saved. Unlock with your current PIN.';
const NOT_SAVED_YET = "Couldn't save to the cloud. Keep this tab open: your next change tries again.";

export function createVaultSession(hooks = {}) {
  const accounts = writable([]);
  const profile = writable(blankProfile());
  const selectedId = writable(null);
  const session = writable(createInitialSession());

  let vaultWriteQueue = Promise.resolve();
  /**
   * Deletion records saved with the vault, so a merge with another device (or an AI app's save)
   * can't bring a deleted login back. One is added only when someone deletes a login here.
   */
  let deletedRecords = [];
  /** Logins as last loaded from or saved to the cloud (id → login): the base for merging edits made on both sides. */
  let syncedAccounts = new Map();
  /** An imported backup's restore until it reaches the cloud: { ids, importedAt }. */
  let restoring = null;
  /** Goes up on every lock, so a merge or save still running from before can tell and stop. */
  let lockGeneration = 0;
  let pendingAccountSnapshot = null;
  let accountSaveTimer = null;

  function patch(partial) {
    session.update((current) => ({ ...current, ...partial }));
  }

  function snapshot() {
    return get(session);
  }

  function normalizedCloudUsername() {
    const { accessEmail, cloudUsername } = snapshot();
    return (accessEmail || cloudUsername).trim().toLowerCase();
  }

  function cachedProfileKey() {
    return normalizedCloudUsername() || snapshot().cloudUsername || 'local';
  }

  function cacheProfile(nextProfile) {
    saveCachedProfile(cachedProfileKey(), nextProfile);
  }

  function mergeProfileWithCache(nextProfile) {
    const key = cachedProfileKey();
    return mergeCachedProfile(nextProfile, {
      accessProfileName: snapshot().accessProfileName,
      usernameForDisplay: normalizedCloudUsername(),
      cachedProfile: loadCachedProfile(key)
    });
  }

  async function getGoogleVaultKey() {
    const { accessEmail, googleVaultKeyPromise } = snapshot();
    if (!accessEmail) throw new Error('Sign in with Google to open this vault.');
    if (!googleVaultKeyPromise) {
      const promise = vaultApi('googleKey')
        .then(({ key }) =>
          crypto.subtle.importKey('raw', base64ToBytes(key), { name: 'AES-GCM' }, false, [
            'encrypt',
            'decrypt'
          ])
        )
        .catch((error) => {
          patch({ googleVaultKeyPromise: null });
          throw error;
        });
      patch({ googleVaultKeyPromise: promise });
      return promise;
    }
    return googleVaultKeyPromise;
  }

  function rememberSyncedVault(payload) {
    syncedAccounts = new Map((payload?.accounts ?? []).map((account) => [account.id, normalizeAccount(account)]));
  }

  function rememberLoadedVault(payload) {
    const present = new Set((payload?.accounts ?? []).map((account) => account.id));
    // A record for a login that is present (edited after the delete) has done its job.
    deletedRecords = normalizeDeleted(payload?.deleted).filter((item) => !present.has(item.id));
    rememberSyncedVault(payload);
  }

  /**
   * Picks up an imported backup's restore when that copy (localStored, decrypted as localVault)
   * is the one being opened. A marker left for any other copy is stale and dropped.
   */
  function loadRestore(username, localStored, localVault) {
    const marker = readRestorePending(username);
    restoring = null;
    if (!marker) return;
    if (!Number.isFinite(marker.importedAt)) {
      clearRestorePending();
      return;
    }
    if (!marker.ids) {
      if (!localVault || localStored?.iv !== marker.iv) {
        clearRestorePending();
        return;
      }
      marker.ids = localVault.accounts.map((account) => account.id);
      saveRestorePending(marker);
    }
    restoring = { ids: new Set(marker.ids), importedAt: marker.importedAt };
  }

  function forgetRestore() {
    restoring = null;
    clearRestorePending();
  }

  /**
   * Restoring a backup brings back logins deleted after it was made: drop the cloud's deletion
   * records for them, but only ones from before the import (a later delete is a new decision).
   * Returns the ids brought back.
   */
  function withRestoredLogins(cloudPayload) {
    const revived = new Set();
    if (!restoring) return { payload: cloudPayload, revived };
    const deleted = cloudPayload.deleted.filter((item) => {
      const restored = restoring.ids.has(item.id) && Date.parse(item.at) <= restoring.importedAt;
      if (restored) revived.add(item.id);
      return !restored;
    });
    return { payload: { ...cloudPayload, deleted }, revived };
  }

  /**
   * A login the restore brought back is marked restored at the import, so a device or tab that still
   * holds its old deletion record keeps it too. Its updatedAt stays, so a real edit made elsewhere
   * still wins over the backup's older copy.
   */
  function markRevived(merged, revived) {
    if (!revived.size) return merged;
    const restoredAt = new Date(restoring.importedAt).toISOString();
    return {
      ...merged,
      accounts: merged.accounts.map((account) =>
        revived.has(account.id) && !(Date.parse(account.restoredAt || '') >= restoring.importedAt)
          ? { ...account, restoredAt }
          : account
      )
    };
  }

  /** A save from this session reached the cloud, carrying the restore with it. */
  function finishRestore() {
    if (restoring) forgetRestore();
  }

  /** Whether this browser's device copy is this session's (another tab may have wiped it or opened another vault). */
  function deviceCopyIsMine() {
    const owner = (localStorage.getItem(USERNAME_KEY) ?? '').trim().toLowerCase();
    return Boolean(localStorage.getItem(STORAGE_KEY)) && owner === normalizedCloudUsername();
  }

  /**
   * Without the device copy, a PIN vault still saves to its own cloud vault: its requests carry its
   * own username and PIN check. A signed-in vault can't, since the sign-in cookie may now belong to
   * the other account, and neither can a PIN vault once an email account holds this browser, since
   * the server then goes by that account's cookie.
   */
  function canSaveWithoutDeviceCopy() {
    return !snapshot().accessEmail && !(localStorage.getItem(USERNAME_KEY) ?? '').includes('@');
  }

  /** Locks this tab and tells the sign-in page why (the app opens /login with a new session). */
  function lockWithNotice(message) {
    lockVault();
    leaveLockNotice(sessionStorage, message);
    patch({ authError: message });
  }

  /**
   * The cloud refused this session's save for good: its vault is gone, or it no longer takes this
   * PIN (changed somewhere else). Staying open would only pile up edits that can't be saved.
   */
  function refusedForGood(error, device) {
    const { accessEmail, cloudRevision } = snapshot();
    if (error?.status === 404 && (!device || cloudRevision)) return VAULT_GONE;
    if (error?.status === 401 && !accessEmail && (!device || cloudRevision)) return PIN_CHANGED;
    return '';
  }

  /** Someone deleted this login here: remember when, so no merge brings it back. */
  function recordDeletion(id) {
    if (!id) return;
    deletedRecords = normalizeDeleted([
      ...deletedRecords.filter((item) => item.id !== id),
      { id, at: new Date().toISOString() }
    ]);
  }

  function finishVaultUnlock(decryptedVault, stored, revision, status) {
    rememberLoadedVault(decryptedVault);
    const nextAccounts = decryptedVault.accounts.map(normalizeAccount);
    let nextProfile = mergeProfileWithCache(decryptedVault.profile);
    accounts.set(nextAccounts);
    profile.set(nextProfile);
    if (nextProfile.avatarUrl || nextProfile.displayName) cacheProfile(nextProfile);
    selectedId.set(nextAccounts[0]?.id ?? null);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    localStorage.setItem(USERNAME_KEY, normalizedCloudUsername());
    clearPendingCloudSync();
    patch({
      cloudUsername: normalizedCloudUsername(),
      cloudRevision: revision ?? '',
      cloudAuthHash: '',
      isUnlocked: true,
      vaultMode: 'unlock',
      forceCloudUnlock: false,
      syncStatus: status
    });
    hooks.onUnlocked?.();
  }

  function currentVaultPayload(nextAccounts = get(accounts), nextProfile = get(profile)) {
    const present = new Set(nextAccounts.map((account) => account.id));
    // A login that is back (undo, or edited on another device after the delete) is no longer deleted.
    deletedRecords = deletedRecords.filter((item) => !present.has(item.id));
    return normalizeVaultPayload({
      accounts: nextAccounts,
      profile: nextProfile,
      deleted: deletedRecords
    });
  }

  function currentSessionPin() {
    return sessionStorage.getItem(SESSION_PIN_KEY) ?? '';
  }

  async function setupGoogleVault() {
    patch({ authError: '', authBusy: true });
    try {
      const username = normalizedCloudUsername();
      const { accessEmail, accessProfileName } = snapshot();
      if (!username || !accessEmail) throw new Error('Sign in with Google first.');
      const vaultKey = await getGoogleVaultKey();
      patch({ vaultKey });
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const initialAccounts = getLegacyAccounts(normalizeAccount) ?? [];
      const initialProfile = normalizeProfile({
        displayName: accessProfileName || displayNameFromIdentity(username)
      });
      const encryptedVault = await encryptVault(
        currentVaultPayload(initialAccounts, initialProfile),
        vaultKey,
        salt,
        'google'
      );
      const registration = await vaultApi('register', {
        vault: encryptedVault,
        accountCount: initialAccounts.length,
        attribution: readFirstTouch(),
        referral: readReferral()
      });
      profile.set(initialProfile);
      cacheProfile(initialProfile);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      markVaultCreatedThisSession();
      finishVaultUnlock(
        currentVaultPayload(initialAccounts, initialProfile),
        encryptedVault,
        registration.revision,
        createdMessage('Google vault created.', registration)
      );
      hooks.onResumeOnboarding?.();
    } catch (error) {
      patch({ vaultKey: null });
      if (error.status === 409) {
        patch({ vaultMode: 'unlock', authBusy: false });
        await openGoogleVault();
      } else {
        patch({
          authError: error.status
            ? error.message
            : 'Your Google vault was not created. Check your connection and try again.'
        });
      }
    } finally {
      patch({ authBusy: false });
    }
  }

  async function openGoogleVault() {
    const { accessEmail, authBusy } = snapshot();
    if (authBusy) return;
    if (!accessEmail) {
      patch({ authError: 'Sign in with Google first.' });
      return;
    }
    patch({ authError: '', authBusy: true });
    try {
      const cloudVault = await vaultApi('login');
      patch({ cloudRevision: cloudVault.revision ?? '' });
      if (cloudVault.vault?.keyMode !== 'google') {
        patch({
          pendingGoogleMigration: cloudVault,
          vaultMode: 'migrate',
          authError: 'This Google account still uses a PIN vault. Enter that 4-digit PIN once to open it.'
        });
        return;
      }

      const vaultKey = await getGoogleVaultKey();
      patch({ vaultKey });
      const decryptedVault = await decryptVault(cloudVault.vault, vaultKey);
      patch({ pendingGoogleMigration: null });
      finishVaultUnlock(decryptedVault, cloudVault.vault, cloudVault.revision, 'Up to date with cloud.');
    } catch (error) {
      patch({ vaultKey: null });
      if (error.status === 404) {
        patch({ vaultMode: 'setup', authBusy: false });
        await setupGoogleVault();
        return;
      }
      patch({
        authError: error.status
          ? error.message
          : 'Could not open your Google vault. Nothing was created or reset.'
      });
    } finally {
      patch({ authBusy: false });
    }
  }

  async function migrateGoogleVault() {
    const { pendingGoogleMigration, pinCode, accessEmail } = snapshot();
    patch({ authError: '' });
    if (!pendingGoogleMigration?.vault || !/^\d{4}$/.test(pinCode)) {
      patch({ authError: 'Enter the old 4-digit PIN once to migrate this vault.' });
      return;
    }

    patch({ authBusy: true });
    try {
      const oldVault = pendingGoogleMigration.vault;
      const oldKey = await deriveVaultKey(pinCode, base64ToBytes(oldVault.salt));
      const decryptedVault = await decryptVault(oldVault, oldKey);
      const managedKey = await getGoogleVaultKey();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const migratedVault = await encryptVault(decryptedVault, managedKey, salt, 'google');
      const migration = await vaultApi('migrateGoogle', {
        vault: migratedVault,
        accountCount: decryptedVault.accounts.length,
        expectedRevision: pendingGoogleMigration.revision
      });

      patch({
        vaultKey: managedKey,
        pinCode: '',
        pendingGoogleMigration: null
      });
      sessionStorage.removeItem(SESSION_PIN_KEY);
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      await forgetTrustedDevice(accessEmail).catch(() => undefined);
      finishVaultUnlock(
        decryptedVault,
        migratedVault,
        migration.revision,
        'Migration complete. Future Google sign-ins unlock automatically.'
      );
    } catch (error) {
      patch({ vaultKey: null });
      if (error.status === 409) {
        patch({
          pendingGoogleMigration: null,
          authError: 'The vault changed during migration. Reload and try again.'
        });
      } else {
        patch({
          authError: error.status
            ? error.message
            : 'That old PIN could not decrypt this vault. No cloud data was changed.'
        });
      }
    } finally {
      patch({ authBusy: false });
    }
  }

  async function setupVault() {
    if (snapshot().accessEmail) {
      await setupGoogleVault();
      return;
    }
    patch({ authError: '' });
    const username = normalizedCloudUsername();
    const { pinCode, confirmPinCode, accessProfileName } = snapshot();
    if (!username) {
      patch({ authError: 'Enter a username or sign in with Google first.' });
      return;
    }
    if (!/^\d{4}$/.test(pinCode)) {
      patch({ authError: 'Enter a 4-digit PIN.' });
      return;
    }
    if (pinCode !== confirmPinCode) {
      patch({ authError: 'The two PIN codes do not match.' });
      return;
    }

    patch({ authBusy: true });
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const vaultKey = await deriveVaultKey(pinCode, salt);
      patch({ vaultKey, vaultSalt: salt });
      const initialAccounts = getLegacyAccounts(normalizeAccount) ?? [];
      const initialProfile = normalizeProfile({
        displayName: accessProfileName || displayNameFromIdentity(username)
      });
      const encryptedVault = await encryptVault(
        currentVaultPayload(initialAccounts, initialProfile),
        vaultKey,
        salt
      );
      const authHash = await authHashFor(username, pinCode);
      const registration = await vaultApi('register', {
        username,
        authHash,
        vault: encryptedVault,
        accountCount: initialAccounts.length,
        attribution: readFirstTouch(),
        referral: readReferral()
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(encryptedVault));
      clearPendingCloudSync();
      profile.set(initialProfile);
      cacheProfile(initialProfile);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      sessionStorage.setItem(SESSION_PIN_KEY, pinCode);
      sessionStorage.setItem(SESSION_AUTH_KEY, authHash);
      localStorage.setItem(USERNAME_KEY, username);
      markVaultCreatedThisSession();
      rememberLoadedVault({ accounts: initialAccounts });
      accounts.set(initialAccounts);
      selectedId.set(initialAccounts[0]?.id ?? null);
      patch({
        cloudUsername: username,
        cloudAuthHash: authHash,
        cloudRevision: registration.revision ?? '',
        syncStatus: createdMessage('Cloud vault created.', registration),
        isUnlocked: true,
        vaultMode: 'unlock',
        pinCode: '',
        confirmPinCode: ''
      });
      hooks.onUnlocked?.();
      hooks.onResumeOnboarding?.();
    } catch (error) {
      patch({ vaultKey: null });
      if (error.status === 409) {
        patch({
          forceCloudUnlock: true,
          vaultMode: 'unlock',
          authError:
            'That username already has an account. Enter the 4-digit PIN you used when you created it.'
        });
      } else if (error.status === 500) {
        patch({
          authError:
            'Cloud storage is temporarily unavailable. Your account was not created. Please try again shortly.'
        });
      } else {
        patch({
          authError: error.status
            ? error.message
            : 'We could not connect to cloud storage. Your account was not created. Check your connection and try again.'
        });
      }
    } finally {
      patch({ authBusy: false });
    }
  }

  async function unlockVault(pinOverride = null) {
    if (snapshot().accessEmail) {
      await openGoogleVault();
      return;
    }
    patch({ authError: '', authBusy: true });
    try {
      const pinToUse = typeof pinOverride === 'string' ? pinOverride : snapshot().pinCode;
      const username = normalizedCloudUsername();
      if (!username) {
        patch({ authError: 'Enter your username or sign in with Google first.' });
        return;
      }
      const authHash = await authHashFor(username, pinToUse);
      const localOwner = localStorage.getItem(USERNAME_KEY) ?? '';
      const localStored = cachedVaultForUser(readStoredVault(), localOwner, username);
      const pendingLocalSave = hasPendingCloudSync(username) ? localStored : null;
      let stored = null;
      let decryptedVault = null;
      let cloudPayload = null;
      let loadedFromCloud = false;
      let localNeedsCloudMerge = false;
      let localCopyUnreadable = false;
      let cloudLoginError = null;
      let vaultKey = null;
      let cloudRevision = '';

      try {
        const cloudVault = await vaultApi('login', { username, authHash });
        cloudRevision = cloudVault.revision ?? '';
        stored = cloudVault.vault;
        const cloudSalt = base64ToBytes(stored.salt);
        vaultKey = await deriveVaultKey(pinToUse, cloudSalt);
        decryptedVault = await decryptVault(stored, vaultKey);
        loadedFromCloud = true;

        const localUpdatedAt = new Date(localStored?.updatedAt ?? 0).getTime();
        const cloudUpdatedAt = new Date(stored.updatedAt ?? 0).getTime();
        localNeedsCloudMerge = Boolean(
          localStored && (pendingLocalSave || (Number.isFinite(localUpdatedAt) && localUpdatedAt > cloudUpdatedAt))
        );

        cloudPayload = decryptedVault;
        let localVault = null;
        if (localNeedsCloudMerge) {
          try {
            const localKey = await deriveVaultKey(pinToUse, base64ToBytes(localStored.salt));
            localVault = await decryptVault(localStored, localKey);
          } catch {
            // This PIN can't open the copy on this device (say, a backup made with an earlier PIN).
            // Merging or keeping it would mix two keys and lock the vault for good, so the cloud
            // copy opens and replaces it.
            localNeedsCloudMerge = false;
            localCopyUnreadable = true;
          }
        }
        if (localVault) {
          loadRestore(username, localStored, localVault);
          const { payload: cloudForMerge, revived } = withRestoredLogins(decryptedVault);
          decryptedVault = markRevived(mergeVaultPayloads(cloudForMerge, localVault), revived);
          stored = await encryptVault(decryptedVault, vaultKey, cloudSalt);
        } else {
          forgetRestore();
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        if (localCopyUnreadable) clearPendingCloudSync();
      } catch (error) {
        cloudLoginError = error;
      }

      if (!decryptedVault) {
        if (!localStored) throw cloudLoginError ?? new Error('No saved vault was found.');
        if (!mayOpenCachedVault(cloudLoginError, localOwner)) throw cloudLoginError;
        stored = localStored;
        const localSalt = base64ToBytes(stored.salt);
        try {
          vaultKey = await deriveVaultKey(pinToUse, localSalt);
          decryptedVault = await decryptVault(stored, vaultKey);
        } catch (localError) {
          // 401 = wrong PIN, 429 = too many attempts: show the server's message.
          throw cloudLoginError?.status === 401 || cloudLoginError?.status === 429 ? cloudLoginError : localError;
        }
        cloudRevision = '';
        if (pendingLocalSave) loadRestore(username, stored, decryptedVault);
        else forgetRestore();
      }

      rememberLoadedVault(decryptedVault);
      // Merge later saves against what the cloud really holds. A cached copy with unsynced edits
      // is not that: without a base, the newer login wins, so those edits are kept.
      if (loadedFromCloud) rememberSyncedVault(cloudPayload);
      else if (pendingLocalSave) rememberSyncedVault(null);
      const nextAccounts = decryptedVault.accounts.map(normalizeAccount);
      let nextProfile = mergeProfileWithCache(decryptedVault.profile);
      accounts.set(nextAccounts);
      profile.set(nextProfile);
      if (nextProfile.avatarUrl || nextProfile.displayName) {
        cacheProfile(nextProfile);
      }
      selectedId.set(nextAccounts[0]?.id ?? null);
      sessionStorage.setItem(SESSION_PIN_KEY, pinToUse);
      sessionStorage.setItem(SESSION_AUTH_KEY, authHash);
      localStorage.setItem(USERNAME_KEY, username);
      patch({
        vaultKey,
        vaultSalt: base64ToBytes(stored.salt),
        cloudUsername: username,
        cloudAuthHash: authHash,
        cloudRevision,
        isUnlocked: true,
        syncStatus: loadedFromCloud
          ? localNeedsCloudMerge
            ? 'Restoring unsynced changes...'
            : localCopyUnreadable
              ? 'The copy saved on this device uses a different PIN, so it was left out. Your vault opened unchanged.'
              : 'Up to date with cloud.'
          : cloudLoginError?.status === 401
            ? 'Local copy opened. Cloud sign-in needs attention.'
            : 'Offline copy opened. Changes will sync when you reconnect.',
        forceCloudUnlock: false,
        pinCode: ''
      });
      hooks.onUnlocked?.();
      if (loadedFromCloud && localNeedsCloudMerge) {
        // Through the write queue, so a save made right after unlocking waits for this one. A full
        // plan is reported by syncCloudVault itself: the vault stays open and the copy stays pending.
        await enqueueVaultWork(() => syncCloudVault(stored, nextAccounts.length, decryptedVault)).catch((error) => {
          if (!isAccountLimitError(error)) throw error;
        });
      }
    } catch (error) {
      patch({
        authError:
          error.status === 401
            ? 'That PIN does not match this account. Check the username and try your original 4-digit PIN.'
            : error.status === 404
              ? "We couldn't find a vault with that username. Check the spelling, or create a free vault."
              : error.status
              ? error.message
              : 'Could not open your account library. Check your 4-digit PIN and internet connection, then try again.',
        vaultKey: null
      });
    } finally {
      patch({ authBusy: false });
    }
  }

  function lockVault() {
    sessionStorage.removeItem(SESSION_PIN_KEY);
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    clearVaultCreatedThisSession();
    rememberLoadedVault(null);
    lockGeneration += 1;
    // Nothing queued may save the emptied screen.
    if (accountSaveTimer) window.clearTimeout(accountSaveTimer);
    accountSaveTimer = null;
    pendingAccountSnapshot = null;
    // The stored restore marker stays: it applies again only to that backup's unsynced copy.
    restoring = null;
    accounts.set([]);
    profile.set(blankProfile());
    selectedId.set(null);
    patch({
      cloudAuthHash: '',
      cloudRevision: '',
      googleVaultKeyPromise: null,
      pendingGoogleMigration: null,
      vaultKey: null,
      vaultSalt: null,
      isUnlocked: false
    });
    hooks.onLocked?.();
  }

  function exportEncryptedBackup() {
    const stored = readEncryptedBackupText();
    if (!stored) return;

    const blob = new Blob([stored], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = encryptedBackupFilename();
    anchor.click();
    URL.revokeObjectURL(url);
  }

  /**
   * @param {File | Event & { currentTarget?: HTMLInputElement }} input
   */
  async function importEncryptedBackup(input) {
    const file =
      input instanceof File
        ? input
        : input?.currentTarget?.files?.[0] || input?.target?.files?.[0] || null;
    if (!file) return { ok: false, error: 'Choose a backup file to import.' };

    try {
      const result = parseEncryptedBackupText(await file.text());
      if (!result.ok) {
        patch({ authError: result.error });
        return result;
      }

      lockVault();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(result.vault));
      markPendingCloudSync(result.vault, normalizedCloudUsername());
      markRestorePending(normalizedCloudUsername(), result.vault.iv);
      patch({
        vaultMode: 'unlock',
        authError: 'Backup imported. Enter the PIN used for that backup to unlock it.'
      });
      return { ok: true };
    } catch {
      const error = 'Could not import that backup file.';
      patch({ authError: error });
      return { ok: false, error };
    } finally {
      if (input?.currentTarget) input.currentTarget.value = '';
    }
  }

  async function loadCloudIdentity() {
    patch({ identityLoading: true });
    try {
      const response = await fetch('/api/auth/session');
      if (!response.ok) return;
      const identity = await response.json();
      patch({ deviceAccounts: normalizeDeviceAccounts(identity.accounts) });
      if (identity.authenticated && identity.email) {
        const normalizedEmail = identity.email.trim().toLowerCase();
        const previousIdentity = (localStorage.getItem(USERNAME_KEY) ?? '').trim().toLowerCase();

        if (previousIdentity && previousIdentity !== normalizedEmail) {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(PENDING_SYNC_KEY);
          sessionStorage.removeItem(SESSION_PIN_KEY);
          sessionStorage.removeItem(SESSION_AUTH_KEY);
          patch({ cloudAuthHash: '', cloudRevision: '' });
        }

        const accessProfileName = String(identity.name ?? '').trim();
        const accessAvatarUrl = String(identity.picture ?? '').trim();
        patch({
          accessEmail: identity.email,
          accessProvider: String(identity.provider || 'google'),
          accessProfileName,
          accessAvatarUrl,
          cloudUsername: identity.email
        });
        localStorage.setItem(USERNAME_KEY, identity.email);
        identifyVaultUser(identity.email, {
          name: accessProfileName || displayNameFromIdentity(identity.email),
          email: identity.email,
          accountType: 'google',
          stage: 'auth'
        });

        if (typeof identity.hasVault === 'boolean') {
          patch({
            vaultMode: identity.hasVault ? 'unlock' : 'setup',
            forceCloudUnlock: identity.hasVault
          });
        }
      }
    } catch {
      // Local development without Pages Functions is allowed.
    } finally {
      patch({ identityLoading: false });
    }
  }

  /**
   * Leave for the provider's sign-in page. Afterwards the visitor lands in the vault (/app),
   * which creates a new vault on first visit, instead of on the marketing homepage.
   * @param {'google' | 'apple' | 'discord' | 'microsoft'} provider
   */
  function signInWith(provider = 'google') {
    patch({ authError: '', googleLoginBusy: true });
    window.location.assign(`/api/auth/${encodeURIComponent(provider)}/start?next=${encodeURIComponent('/app')}`);
  }

  function signInWithGoogle() {
    signInWith('google');
  }

  /**
   * Finish saving before the signed-in account changes. Opening another account
   * clears this device's copy of the vault, so changes that have not reached the
   * cloud yet would be lost.
   */
  async function settleBeforeAccountChange() {
    try {
      await flushPendingAccountSave();
    } catch {
      /* checked just below */
    }
    const username = normalizedCloudUsername();
    if (username && hasPendingCloudSync(username)) {
      throw new Error('Your latest changes have not reached the cloud yet. Check your connection, then try again.');
    }
  }

  /**
   * Switch to another account that is signed in on this device. Locks this vault;
   * the caller reloads the app so it opens the other account's vault.
   * @returns {Promise<{ ok: true, same?: boolean }>}
   */
  async function switchAccount(email) {
    const target = String(email ?? '').trim().toLowerCase();
    if (!target) throw new Error('Pick an account to switch to.');
    if (target === String(snapshot().accessEmail ?? '').trim().toLowerCase()) return { ok: true, same: true };
    await settleBeforeAccountChange();
    const response = await fetch('/api/auth/switch', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: target })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = /** @type {Error & { code?: string, status?: number }} */ (
        new Error(data.error || 'Could not switch accounts. Try again.')
      );
      error.code = data.code || '';
      error.status = response.status;
      if (error.code === 'not_on_device') {
        patch({ deviceAccounts: snapshot().deviceAccounts.filter((item) => item.email !== target) });
      }
      throw error;
    }
    resetLogRocketSession();
    lockVault();
    return { ok: true };
  }

  async function passwordAuth(action, payload) {
    const response = await fetch('/api/auth/password', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = /** @type {Error & { code?: string, status?: number }} */ (
        new Error(data.error || 'Email sign-in failed. Try again.')
      );
      error.code = data.code || '';
      error.status = response.status;
      throw error;
    }
    return data;
  }

  /** Email a 6-digit code that proves this address is yours (new login or password reset). */
  function requestEmailCode(email) {
    return passwordAuth('code', { email: String(email ?? '').trim() });
  }

  /**
   * Sign in with email and password. Locks this vault; the caller reloads the app
   * so it opens that account's vault.
   */
  async function signInWithEmail({ email, password }) {
    await settleBeforeAccountChange();
    await passwordAuth('login', { email: String(email ?? '').trim(), password });
    resetLogRocketSession();
    lockVault();
    return { ok: true };
  }

  /** Enter the emailed code and choose a password (creates the login, or resets it), then sign in. */
  async function finishEmailSignIn({ email, code, password }) {
    await settleBeforeAccountChange();
    await passwordAuth('verify', { email: String(email ?? '').trim(), code, password });
    resetLogRocketSession();
    lockVault();
    return { ok: true };
  }

  /** Forget another account on this device. The current account stays signed in. */
  async function forgetDeviceAccount(email) {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: String(email ?? '').trim().toLowerCase() })
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) patch({ deviceAccounts: normalizeDeviceAccounts(data.accounts) });
    return response.ok;
  }

  /**
   * Sign out of this account, or with { all: true } of every account on this device.
   * @param {{ all?: boolean }} [options]
   */
  async function signOutGoogle({ all = false } = {}) {
    const signedOutEmail = snapshot().accessEmail;
    const logout = (extra = {}) =>
      fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(all ? { scope: 'all' } : {}),
        ...extra
      });
    // A save or merge still running finishes while the session is valid (at most a few seconds).
    // If the page closes meanwhile, the sign-out still goes out.
    const signOutOnLeave = () => logout({ keepalive: true }).catch(() => {});
    window.addEventListener?.('pagehide', signOutOnLeave);
    try {
      await Promise.race([
        flushPendingAccountSave().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, SIGN_OUT_SAVE_WAIT_MS))
      ]);
    } finally {
      window.removeEventListener?.('pagehide', signOutOnLeave);
    }
    try {
      // A request that never answers must not keep the vault open.
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), SIGN_OUT_REQUEST_TIMEOUT_MS);
      const response = await logout({ signal: controller.signal }).finally(() => clearTimeout(timer));
      const data = await response.json().catch(() => ({}));
      patch({ deviceAccounts: response.ok ? normalizeDeviceAccounts(data.accounts) : all ? [] : snapshot().deviceAccounts });
    } catch {
      // The local lock still protects the vault if the sign-out request fails.
    }
    patch({
      accessEmail: '',
      accessProvider: '',
      accessProfileName: '',
      accessAvatarUrl: ''
    });
    if (snapshot().cloudUsername.trim().toLowerCase() === signedOutEmail.trim().toLowerCase()) {
      patch({ cloudUsername: '' });
      localStorage.removeItem(USERNAME_KEY);
    }
    resetLogRocketSession();
    lockVault();
  }

  async function writeEncryptedVault(
    nextAccounts = get(accounts),
    saltOverride = null,
    syncCloud = true,
    nextProfile = get(profile)
  ) {
    const { vaultKey, vaultSalt, accessEmail, isUnlocked } = snapshot();
    if (!vaultKey || !isUnlocked) return;
    // Another tab may have wiped this browser's copy (account deleted, signed out) or opened another
    // vault. This tab never writes its copy back over that; it saves to the cloud alone, or locks.
    let device = deviceCopyIsMine();
    if (!device && !canSaveWithoutDeviceCopy()) {
      lockWithNotice(CLOSED_ELSEWHERE);
      return false;
    }
    // A PIN vault's key belongs to one salt: use that one, never whatever another tab left in the
    // device copy (an imported backup made with another PIN would lock the vault for good).
    const salt =
      saltOverride ??
      (!accessEmail && vaultSalt
        ? vaultSalt
        : device
          ? base64ToBytes(JSON.parse(localStorage.getItem(STORAGE_KEY)).salt)
          : null);
    if (!salt) {
      lockWithNotice(CLOSED_ELSEWHERE);
      return false;
    }
    const payload = currentVaultPayload(nextAccounts, nextProfile);
    const encrypted = await encryptVault(payload, vaultKey, salt, accessEmail ? 'google' : 'pin');
    // Checked again: another tab may have changed the device copy during the encrypt.
    device = deviceCopyIsMine();
    if (!device && !canSaveWithoutDeviceCopy()) {
      lockWithNotice(CLOSED_ELSEWHERE);
      return false;
    }
    if (device) localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
    if (syncCloud) {
      return syncCloudVault(encrypted, payload.accounts.length, payload, { device });
    }
    return true;
  }

  /**
   * Save the vault as it is on screen when the write runs, not as it was when it was queued:
   * a merge from another device (or an AI app) may have landed in between, and an older
   * snapshot would undo it. Every caller updates the stores before queueing.
   */
  function queueVaultWrite() {
    return enqueueVaultWork(() => writeEncryptedVault(get(accounts), null, true, get(profile)));
  }

  /** Saves and merges run one at a time. */
  function enqueueVaultWork(task) {
    vaultWriteQueue = vaultWriteQueue
      .catch(() => {})
      .then(async () => {
        patch({ vaultWriteBusy: true });
        try {
          return await task();
        } finally {
          patch({ vaultWriteBusy: false });
        }
      });
    return vaultWriteQueue;
  }

  function flushPendingAccountSave() {
    if (accountSaveTimer) {
      window.clearTimeout(accountSaveTimer);
      accountSaveTimer = null;
    }
    if (!pendingAccountSnapshot) return vaultWriteQueue;
    pendingAccountSnapshot = null;
    return queueVaultWrite();
  }

  function saveAccounts(nextAccounts, { deferred = false } = {}) {
    const normalized = nextAccounts.map(normalizeAccount);
    accounts.set(normalized);
    pendingAccountSnapshot = normalized;

    if (!deferred) {
      return flushPendingAccountSave();
    }

    if (accountSaveTimer) window.clearTimeout(accountSaveTimer);
    accountSaveTimer = window.setTimeout(() => {
      const write = flushPendingAccountSave();
      if (write && typeof write.catch === 'function') write.catch(() => {});
    }, ACCOUNT_SAVE_DELAY);
    return Promise.resolve(true);
  }

  async function saveProfile(nextProfile, successMessage = 'Profile saved.') {
    let normalized = normalizeProfile(nextProfile);
    // Keep vault payloads small enough for encrypt + D1 sync across browsers.
    if (typeof normalized.avatarUrl === 'string' && normalized.avatarUrl.startsWith('data:image/')) {
      try {
        const { compressAvatarDataUrl } = await import('../ui/profile-image.js');
        normalized = normalizeProfile({
          ...normalized,
          avatarUrl: await compressAvatarDataUrl(normalized.avatarUrl)
        });
      } catch {
        /* keep original avatar if compression fails */
      }
    }
    profile.set(normalized);
    cacheProfile(normalized);
    patch({ profileSaving: true, profileMessage: 'Saving profile...' });

    try {
      const synced = await queueVaultWrite();
      patch({
        profileMessage: synced
          ? successMessage
          : 'Profile saved here. Cloud sync will retry automatically.'
      });
      return synced;
    } catch {
      patch({ profileMessage: 'Could not save profile. Try again.' });
      return false;
    } finally {
      patch({ profileSaving: false });
    }
  }

  function clearProfilePicture() {
    removeCachedProfilePicture(cachedProfileKey());
    return saveProfile({ ...get(profile), avatarUrl: '' }, 'Profile picture removed.');
  }

  /**
   * @param {{ currentPinCode: string, newPinCode: string, confirmNewPinCode: string }} pins
   * @returns {Promise<{ message: string, ok: boolean }>}
   */
  /**
   * Permanently deletes the account on the server (cancelling billing), then
   * wipes it from this browser and locks.
   * @returns {Promise<{ ok: boolean, message: string }>}
   */
  async function deleteUserAccount({ pinCode = '', confirmation = '' } = {}) {
    const { accessEmail } = snapshot();
    const username = normalizedCloudUsername();
    if (String(confirmation).trim() !== 'DELETE') return { ok: false, message: 'Type DELETE to confirm.' };
    const payload = { confirm: 'DELETE' };
    if (!accessEmail) {
      if (!username) return { ok: false, message: 'Sign in again before deleting your account.' };
      if (!/^\d{4}$/.test(String(pinCode))) return { ok: false, message: 'Enter your 4-digit PIN.' };
      payload.username = username;
      payload.authHash = await authHashFor(username, String(pinCode));
    }

    // Nothing queued may write the vault back after it is gone.
    clearTimeout(accountSaveTimer);
    accountSaveTimer = null;
    pendingAccountSnapshot = null;
    await vaultWriteQueue.catch(() => undefined);

    let data = {};
    try {
      const response = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return { ok: false, message: data.error || 'Account deletion failed. Nothing was deleted.' };
      }
    } catch {
      return { ok: false, message: "We couldn't reach LoginScout, so nothing was deleted. Check your connection." };
    }

    clearPendingCloudSync();
    wipeLocalAccountData({
      local: localStorage,
      session: sessionStorage,
      usernames: [username, accessEmail, cachedProfileKey()]
    });
    if (accessEmail) await forgetTrustedDevice(accessEmail).catch(() => undefined);
    resetLogRocketSession();
    patch({
      cloudUsername: '',
      accessEmail: '',
      accessProvider: '',
      accessProfileName: '',
      accessAvatarUrl: '',
      vaultMode: 'setup',
      forceCloudUnlock: false,
      syncStatus: ''
    });
    lockVault();
    return { ok: true, message: 'Your account was deleted.' };
  }

  async function changePin({ currentPinCode, newPinCode, confirmNewPinCode }) {
    const username = normalizedCloudUsername();

    if (!username) {
      return { ok: false, message: 'Sign in or enter your username before changing the PIN.' };
    }

    if (!/^\d{4}$/.test(currentPinCode) || !/^\d{4}$/.test(newPinCode)) {
      return { ok: false, message: 'Enter your current PIN and a new 4-digit PIN.' };
    }

    if (newPinCode !== confirmNewPinCode) {
      return { ok: false, message: 'The new PIN codes do not match.' };
    }

    if (currentPinCode === newPinCode) {
      return { ok: false, message: 'Choose a different new PIN.' };
    }

    // In the write queue: a save still encrypting with the old key lands first, and saves queued
    // meanwhile use the new key. Otherwise an old-PIN copy could land under the new PIN for good.
    // The lock count is taken now, so a lock while it waits its turn also stops it.
    const generation = lockGeneration;
    return enqueueVaultWork(() => changePinNow(username, currentPinCode, newPinCode, generation));
  }

  async function changePinNow(username, currentPinCode, newPinCode, generation) {
    // A lock while it waits or while the keys are derived empties the screen; saving that under the
    // new PIN would wipe the vault, so the change stops instead.
    const locked = { ok: false, message: 'The vault locked before the PIN changed, so nothing changed.' };
    if (generation !== lockGeneration) return locked;
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const oldSalt = base64ToBytes(stored.salt);
      const oldKey = await deriveVaultKey(currentPinCode, oldSalt);
      await decryptVault(stored, oldKey);

      const newSalt = crypto.getRandomValues(new Uint8Array(16));
      const nextVaultKey = await deriveVaultKey(newPinCode, newSalt);
      if (generation !== lockGeneration) return locked;
      const encrypted = await encryptVault(currentVaultPayload(), nextVaultKey, newSalt);
      const { cloudAuthHash } = snapshot();
      const oldAuthHash =
        cloudAuthHash ||
        sessionStorage.getItem(SESSION_AUTH_KEY) ||
        (await authHashFor(username, currentPinCode));
      const newAuthHash = await authHashFor(username, newPinCode);
      if (generation !== lockGeneration) return locked;

      const pinChange = await vaultApi('changePin', {
        username,
        authHash: oldAuthHash,
        newAuthHash,
        vault: encrypted
      });

      localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
      clearPendingCloudSync();
      // Locked while the change was saving: it is done. If the vault was opened again meanwhile with
      // the old PIN, that key no longer matches the cloud, so it locks for the new PIN.
      if (generation !== lockGeneration) {
        if (snapshot().isUnlocked) lockWithNotice('Your PIN was changed. Unlock with the new PIN.');
        return { ok: true, message: 'PIN changed and vault re-encrypted.' };
      }
      patch({
        vaultKey: nextVaultKey,
        vaultSalt: newSalt,
        cloudAuthHash: newAuthHash,
        cloudRevision: pinChange.revision ?? '',
        syncStatus: 'PIN updated.'
      });
      finishRestore();
      sessionStorage.setItem(SESSION_PIN_KEY, newPinCode);
      sessionStorage.setItem(SESSION_AUTH_KEY, newAuthHash);
      return { ok: true, message: 'PIN changed and vault re-encrypted.' };
    } catch {
      return { ok: false, message: 'Could not change the PIN. Check your current PIN and try again.' };
    }
  }

  async function resolveVaultConflict(localEncryptedVault, latestVault, latestRevision, { device = true } = {}) {
    const username = normalizedCloudUsername();
    const { accessEmail, vaultKey, cloudAuthHash } = snapshot();
    const authHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY);
    const pin = currentSessionPin();
    if (!username || !latestVault || (accessEmail ? !vaultKey : !authHash || !pin)) return false;
    const generation = lockGeneration;

    try {
      patch({ syncStatus: 'Combining changes from another browser...' });
      const latestKey = accessEmail
        ? vaultKey
        : await deriveVaultKey(pin, base64ToBytes(latestVault.salt));
      const latestPayload = await decryptVault(latestVault, latestKey);
      // Locked meanwhile: the screen and key are gone and must stay gone.
      if (generation !== lockGeneration) return false;
      // Merge into what is on screen now (every edit made here so far), not into the save that
      // failed: a queued save can already be newer. Logins changed on both sides keep each side's
      // changes, compared with the copy last synced.
      const { payload: latestForMerge, revived } = withRestoredLogins(latestPayload);
      const mergedPayload = markRevived(
        mergeVaultPayloads(latestForMerge, currentVaultPayload(), syncedAccounts),
        revived
      );
      // Show the merge before encrypting it: an edit made meanwhile then builds on it, and its
      // queued save runs after this one.
      rememberLoadedVault(mergedPayload);
      // Until the save below lands, the cloud still holds the latest copy.
      rememberSyncedVault(latestPayload);
      const nextAccounts = mergedPayload.accounts.map(normalizeAccount);
      const nextProfile = mergeProfileWithCache(mergedPayload.profile);
      const currentSelected = get(selectedId);
      accounts.set(nextAccounts);
      profile.set(nextProfile);
      selectedId.set(
        nextAccounts.some((account) => account.id === currentSelected)
          ? currentSelected
          : (nextAccounts[0]?.id ?? null)
      );
      const mergedEncrypted = await encryptVault(
        mergedPayload,
        latestKey,
        base64ToBytes(latestVault.salt),
        accessEmail ? 'google' : 'pin'
      );
      if (generation !== lockGeneration) {
        // Locked meanwhile. The merge was made from the screen before the lock, so it is still
        // saved, but nothing in this session or on this device changes.
        await vaultApi('save', {
          username,
          authHash,
          vault: mergedEncrypted,
          accountCount: nextAccounts.length,
          baseRevision: latestRevision ?? ''
        }).catch(() => {});
        return false;
      }

      const writeDevice = device && deviceCopyIsMine();
      if (writeDevice) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedEncrypted));
        markPendingCloudSync(mergedEncrypted, username);
      }
      patch({
        vaultKey: latestKey,
        vaultSalt: accessEmail ? null : base64ToBytes(latestVault.salt),
        cloudRevision: latestRevision ?? ''
      });

      const result = await vaultApi('save', {
        username,
        authHash,
        vault: mergedEncrypted,
        accountCount: nextAccounts.length,
        baseRevision: snapshot().cloudRevision
      });
      if (writeDevice) clearPendingCloudSync(mergedEncrypted);
      if (generation !== lockGeneration) return true;
      rememberSyncedVault(mergedPayload);
      patch({
        cloudRevision: result.revision ?? snapshot().cloudRevision,
        syncStatus: 'Saved and synced across browsers.'
      });
      finishRestore();
      return true;
    } catch (error) {
      if (isAccountLimitError(error)) {
        patch({ syncStatus: 'Your Free plan is full. Upgrade to add another account.' });
        hooks.onAccountLimit?.(error);
        return false;
      }
      const refusal = refusedForGood(error, device);
      if (refusal) {
        if (generation === lockGeneration) lockWithNotice(refusal);
        return false;
      }
      patch({ syncStatus: device ? 'Changes are safe on this device. Cloud sync will retry.' : NOT_SAVED_YET });
      return false;
    }
  }

  /**
   * Saves an encrypted copy to the cloud. `device` is false when this browser's device copy belongs
   * to another tab's vault: then the pending marker, which describes that copy, is left alone.
   */
  async function syncCloudVault(encryptedVault, accountCount = get(accounts).length, payload = null, { device = true } = {}) {
    const username = normalizedCloudUsername();
    const { accessEmail, cloudAuthHash, cloudRevision } = snapshot();
    const authHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY);
    if (!username || (!accessEmail && !authHash) || !encryptedVault) return false;
    const generation = lockGeneration;

    if (device) markPendingCloudSync(encryptedVault, username);
    try {
      patch({ syncStatus: 'Saving to cloud...' });
      if (!cloudRevision) {
        try {
          const existingCloudVault = await vaultApi('login', { username, authHash });
          return resolveVaultConflict(encryptedVault, existingCloudVault.vault, existingCloudVault.revision, { device });
        } catch (loginError) {
          if (loginError.status !== 401 && loginError.status !== 404) throw loginError;
        }
      }

      const result = await vaultApi('save', {
        username,
        authHash,
        vault: encryptedVault,
        accountCount,
        baseRevision: snapshot().cloudRevision
      });
      if (device) clearPendingCloudSync(encryptedVault);
      if (generation !== lockGeneration) return true;
      if (payload) rememberSyncedVault(payload);
      patch({
        cloudRevision: result.revision ?? snapshot().cloudRevision,
        syncStatus: 'Saved to cloud.'
      });
      finishRestore();
      return true;
    } catch (error) {
      if (error.status === 409 && error.code === 'vault_conflict' && error.data?.vault) {
        return resolveVaultConflict(encryptedVault, error.data.vault, error.data.revision, { device });
      }

      if (isAccountLimitError(error)) {
        patch({ syncStatus: 'Your Free plan is full. Upgrade to add another account.' });
        hooks.onAccountLimit?.(error);
        throw error;
      }

      const refusal = refusedForGood(error, device);
      if (refusal) {
        if (generation === lockGeneration) lockWithNotice(refusal);
        return false;
      }

      if (device && !accessEmail && (error.status === 401 || error.status === 404) && !snapshot().cloudRevision) {
        try {
          const registration = await vaultApi('register', {
            username,
            authHash,
            vault: encryptedVault,
            accountCount,
            attribution: readFirstTouch(),
            referral: readReferral()
          });
          clearPendingCloudSync(encryptedVault);
          if (generation !== lockGeneration) return true;
          if (payload) rememberSyncedVault(payload);
          patch({
            cloudRevision: registration.revision ?? '',
            syncStatus: createdMessage('Cloud vault created.', registration)
          });
          finishRestore();
          return true;
        } catch (registerError) {
          if (isAccountLimitError(registerError)) {
            patch({ syncStatus: 'Your Free plan is full. Upgrade to add another account.' });
            hooks.onAccountLimit?.(registerError);
            throw registerError;
          }
          // Keep the pending marker so this exact encrypted copy can be retried later.
        }
      }
      patch({ syncStatus: device ? 'Changes are safe on this device. Cloud sync will retry.' : NOT_SAVED_YET });
      return false;
    }
  }

  async function refreshVaultFromCloud() {
    const username = normalizedCloudUsername();
    const {
      isUnlocked,
      cloudRefreshBusy,
      vaultWriteBusy,
      accessEmail,
      vaultKey,
      cloudAuthHash,
      cloudRevision
    } = snapshot();

    if (
      !isUnlocked ||
      cloudRefreshBusy ||
      vaultWriteBusy ||
      pendingAccountSnapshot ||
      hooks.hasPendingEdits?.() ||
      hasPendingCloudSync(username)
    ) {
      return;
    }

    const authHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY);
    const pin = currentSessionPin();
    if (!username || (accessEmail ? !vaultKey : !authHash || !pin)) return;

    patch({ cloudRefreshBusy: true });
    const generation = lockGeneration;
    try {
      const cloudVault = await vaultApi('login', { username, authHash });
      if (cloudVault.revision && cloudVault.revision === cloudRevision) return;

      const refreshedKey = accessEmail
        ? vaultKey
        : await deriveVaultKey(pin, base64ToBytes(cloudVault.vault.salt));
      const refreshedVault = await decryptVault(cloudVault.vault, refreshedKey);
      // Something was edited or saved while the cloud copy loaded: replacing the screen now would
      // drop it. The save in flight merges instead, and the next refresh catches up. A lock
      // meanwhile must not refill the screen either.
      if (
        generation !== lockGeneration ||
        pendingAccountSnapshot ||
        snapshot().vaultWriteBusy ||
        hooks.hasPendingEdits?.() ||
        hasPendingCloudSync(username)
      ) {
        return;
      }
      rememberLoadedVault(refreshedVault);
      const nextAccounts = refreshedVault.accounts.map(normalizeAccount);
      const nextProfile = mergeProfileWithCache(refreshedVault.profile);
      const currentSelected = get(selectedId);
      accounts.set(nextAccounts);
      profile.set(nextProfile);
      cacheProfile(nextProfile);
      selectedId.set(
        nextAccounts.some((account) => account.id === currentSelected)
          ? currentSelected
          : (nextAccounts[0]?.id ?? null)
      );
      if (deviceCopyIsMine()) localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudVault.vault));
      patch({
        vaultKey: refreshedKey,
        vaultSalt: accessEmail ? null : base64ToBytes(cloudVault.vault.salt),
        cloudRevision: cloudVault.revision ?? '',
        syncStatus: 'Updated from cloud.'
      });
    } catch (error) {
      if (!error.status) patch({ syncStatus: 'Offline. Your saved copy is still available.' });
    } finally {
      patch({ cloudRefreshBusy: false });
    }
  }

  function syncAuthLogRocketUser() {
    const username = snapshot().cloudUsername.trim().toLowerCase();
    if (username.length >= 3) {
      identifyVaultUser(username, {
        name: displayNameFromIdentity(username),
        stage: 'auth'
      });
    }
  }

  function initFromStorage() {
    patch({
      cloudUsername: localStorage.getItem(USERNAME_KEY) ?? '',
      cloudAuthHash: sessionStorage.getItem(SESSION_AUTH_KEY) ?? '',
      vaultMode: localStorage.getItem(STORAGE_KEY) ? 'unlock' : 'setup',
      hasLegacyData: Boolean(localStorage.getItem(LEGACY_STORAGE_KEY))
    });
  }

  function setAppBooting(value) {
    patch({ appBooting: value });
  }

  function setAuthError(value) {
    patch({ authError: value });
  }

  function setSyncStatus(value) {
    patch({ syncStatus: value });
  }

  function setVaultMode(value) {
    patch({ vaultMode: value });
  }

  function setForceCloudUnlock(value) {
    patch({ forceCloudUnlock: value });
  }

  function setCloudUsername(value) {
    patch({ cloudUsername: value });
  }

  function setProfileMessage(value) {
    patch({ profileMessage: value });
  }

  return {
    accounts,
    profile,
    selectedId,
    session,
    // Bindable fields for AuthScreen two-way binds
    vaultMode: bindableField(session, 'vaultMode'),
    pinCode: bindableField(session, 'pinCode'),
    confirmPinCode: bindableField(session, 'confirmPinCode'),
    authError: bindableField(session, 'authError'),
    cloudUsername: bindableField(session, 'cloudUsername'),

    normalizedCloudUsername,
    getGoogleVaultKey,
    finishVaultUnlock,
    setupGoogleVault,
    openGoogleVault,
    migrateGoogleVault,
    setupVault,
    unlockVault,
    lockVault,
    loadCloudIdentity,
    signInWith,
    signInWithGoogle,
    signOutGoogle,
    settleBeforeAccountChange,
    switchAccount,
    forgetDeviceAccount,
    requestEmailCode,
    signInWithEmail,
    finishEmailSignIn,
    currentSessionPin,
    currentVaultPayload,
    recordDeletion,
    writeEncryptedVault,
    queueVaultWrite,
    flushPendingAccountSave,
    saveAccounts,
    saveProfile,
    clearProfilePicture,
    changePin,
    deleteUserAccount,
    resolveVaultConflict,
    syncCloudVault,
    refreshVaultFromCloud,
    exportEncryptedBackup,
    importEncryptedBackup,
    cacheProfile,
    mergeProfileWithCache,
    cachedProfileKey,
    syncAuthLogRocketUser,
    initFromStorage,
    setAppBooting,
    setAuthError,
    setSyncStatus,
    setVaultMode,
    setForceCloudUnlock,
    setCloudUsername,
    setProfileMessage,
    patchSession: patch
  };
}
