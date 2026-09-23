export function googleAuthErrorMessage(code) {
  const messages = {
    google_config: 'Google sign-in is not available yet. You can still use your vault username.',
    google_cancelled: 'Google sign-in was cancelled. Try again or use your vault username.',
    google_request: 'That Google sign-in request expired. Please try again.',
    google_exchange: 'Google could not complete the sign-in. Please try again.',
    google_identity: 'Google did not return a verified email address for this account.',
    discord_config: 'Discord sign-in is not available yet. You can still use Google or your vault username.',
    discord_cancelled: 'Discord sign-in was cancelled. Try again, or use Google or your vault username.',
    discord_request: 'That Discord sign-in request expired. Please try again.',
    discord_exchange: 'Discord could not complete the sign-in. Please try again.',
    discord_identity: 'Discord did not return a verified email address for this account.'
  };

  if (messages[code]) return messages[code];
  if (String(code || '').startsWith('discord_')) {
    return 'Discord sign-in could not be completed. Please try again.';
  }
  return 'Google sign-in could not be completed. Please try again.';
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
