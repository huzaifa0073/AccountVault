export const PROVIDER_NAMES = { google: 'Google', apple: 'Apple', discord: 'Discord', microsoft: 'Microsoft' };

/** Turn an `auth_error` code such as `apple_cancelled` into a sentence for the sign-in screen. */
export function googleAuthErrorMessage(code) {
  const [provider, reason] = String(code || '').split('_');
  const name = PROVIDER_NAMES[provider] ?? 'Google';
  const messages = {
    config: `${name} sign-in is not available yet. You can still use your vault username.`,
    cancelled: `${name} sign-in was cancelled. Try again or use your vault username.`,
    request: `That ${name} sign-in request expired. Please try again.`,
    exchange: `${name} could not complete the sign-in. Please try again.`,
    identity: `${name} did not return a verified email address for this account.`
  };

  return messages[reason] ?? `${name} sign-in could not be completed. Please try again.`;
}

export function summarizeCloudBackup(status = '') {
  const value = String(status || '').toLowerCase();
  if (!value || value === 'ready') {
    return {
      tone: 'ready',
      label: 'Up to date',
      detail: 'Your vault backs up to the cloud when you save.'
    };
  }
  if (value.includes('saving') || value.includes('encrypting') || value.includes('combining')) {
    return {
      tone: 'busy',
      label: 'Syncing…',
      detail: 'Saving your latest changes to the cloud.'
    };
  }
  if (value.includes('offline') || value.includes('retry')) {
    return {
      tone: 'offline',
      label: 'Saved on this device',
      detail: 'Cloud backup will catch up when you reconnect.'
    };
  }
  if (value.includes('could not') || value.includes('error')) {
    return {
      tone: 'warning',
      label: 'Needs a retry',
      detail: 'Your entries are still safe here. Try saving again shortly.'
    };
  }
  if (value.includes('up to date') || value.includes('saved') || value.includes('updated') || value.includes('created')) {
    return {
      tone: 'ready',
      label: 'Up to date',
      detail: 'Your vault is backed up and ready on this device.'
    };
  }
  return {
    tone: 'ready',
    label: 'Up to date',
    detail: 'Your vault backs up to the cloud when you save.'
  };
}
