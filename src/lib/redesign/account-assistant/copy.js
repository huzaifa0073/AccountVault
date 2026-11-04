/**
 * User-facing Account Assistant copy. Keep this file free of em dashes.
 */

export const ASSISTANT_NAME = 'Account Assistant';

export const COPY = Object.freeze({
  title: ASSISTANT_NAME,
  subtitle: 'Save logins you already have, or set up new ones.',
  greeting: 'Hi! Paste a login and I will save it. Or ask me for a new account, like a Roblox login.',
  greetingHint: 'Any format works. Several at once is fine.',
  quickSaveNote: 'Paste it in any shape. For example: Discord, NightOwl7, you@example.com, password.',
  quickBatchNote: 'Paste them one per line, or leave a blank line between accounts. I will make a card for each.',
  quickCreateAsk: 'Which app or game is the new account for? Tap one, or type it.',
  composerKeys: 'Enter sends. Shift+Enter for a new line.',
  placeholder: 'Paste a login, or ask for a new Roblox account',
  quickSaveLabel: 'Save a login I have',
  quickCreateLabel: 'Set up a new account',
  quickBatchLabel: 'Add several at once',
  quickSaveTemplate: 'Platform: \nUsername: \nEmail: \nPassword: \nNotes: ',
  quickCreatePrompt: 'I need a new account for ',
  quickBatchTemplate: 'Account 1\nPlatform: \nUsername: \nPassword: \n\nAccount 2\nPlatform: \nUsername: \nPassword: ',
  newChatLabel: 'New chat',
  sendLabel: 'Send',
  typingLabel: 'Account Assistant is typing',
  privacyFootnote: 'Read on this device. Passwords are encrypted before they are saved.',
  fromMessageKicker: 'From your message',
  newLoginKicker: 'New login',
  askPlatformForDetails: 'Which app or game is this login for? Type its name, like Steam or Discord.',
  platformPlaceholder: 'Which app or game?',
  needPlatformLabel: 'Name the app to save',
  passwordTyped: 'Read on this device only. It is encrypted before it is saved to your vault.',
  needPassword: 'Type the password, or make a strong one here.',
  addPasswordLabel: 'Add a password to save',
  emailInvalid: 'That email does not look right.',
  fixEmailLabel: 'Fix the email to save',
  guessedNote: 'I guessed which part is the username and which is the password. Check them before saving.',
  saveAnywayLabel: 'Save anyway',
  clearedNote: 'Cleared. Paste another login whenever you are ready.',
  newPasswordNote: 'Made a new strong password on this device.',
  discardedLabel: 'Not saved',
  showPasswordLabel: 'Show password',
  hidePasswordLabel: 'Hide password',
  generatePasswordLabel: 'Make a strong password',
  saveHint: 'Say "save", or tap Save to vault.',
  whichCardNote: 'Use the buttons on the card you want to change.',
  openLabel: 'Open Account Assistant',
  closeLabel: 'Close Account Assistant',
  suggestionsNote: 'These names are suggestions. Availability is not guaranteed.',
  saveLabel: 'Save to vault',
  savingLabel: 'Saving…',
  savedLabel: 'Saved',
  editLabel: 'Edit',
  cancelLabel: 'Cancel',
  openEntryLabel: 'Open entry',
  officialSignupLabel: 'Open official signup',
  officialSignupNote:
    'LoginScout does not create the account for you. Open the official signup page and enter these details yourself.',
  savedNote: 'Saved to your vault. Copy what you need, then finish signup on the official site.',
  refusal:
    'I cannot help with extra accounts used to dodge a ban, split play, or farm logins. LoginScout only stores logins you are allowed to use.',
  askPlatform: 'Which platform is this for? For example Roblox, Discord, or Steam.',
  unknownPlatform: 'I could not tell which platform you meant. Name the game or service.',
  checkingPlan: 'Checking your plan…',
  billingRetry: 'Could not confirm your plan. Retry, then I can offer a private inbox or burner number.',
  unknownPlan: 'Unknown plan',
  retryLabel: 'Retry',
  freeInboxLock: 'A LoginScout inbox and burner number are included with Premium.',
  trialCta: 'Start 3-day free trial',
  trialFinePrint: 'Yearly plan only ($49/yr). Checkout asks for a card. Cancel before the trial ends and you are not charged.',
  /** Android app (Google Play): no trial, price, checkout, or burner number. */
  appInboxLock: 'A LoginScout inbox is part of LoginScout Premium.',
  appWatchLocked: 'Watching this inbox for a confirmation code is part of LoginScout Premium.',
  appBillingRetry: 'Could not confirm your plan. Retry, then I can offer a private inbox.',
  appLimitPrompt: 'Your vault is at its account limit.',
  mintInboxLabel: 'Use a LoginScout inbox',
  keepInboxLabel: 'Keep this inbox',
  mintBurnerLabel: 'Add a burner number',
  mintingInbox: 'Issuing a private inbox…',
  mintingBurner: 'Requesting a burner number…',
  inboxReady: 'Private inbox ready for the signup form.',
  burnerReady: 'Burner number ready if the site asks for SMS.',
  burnerQuota: 'Monthly burner limit reached for this plan.',
  passwordLocal: 'Password was generated on this device. It is never sent to LoginScout or the language model.',
  recentlyAdded: 'Recently added',
  recentlyAddedEmpty: 'New cards show up here as soon as you save them.',
  limitPrompt: 'Your vault is at its account limit. Upgrade to add more room.',
  lockedControl: 'Locked: Premium feature',
  sampleInbox: 'inbox@example.com',
  samplePhone: '+1 555 0100',
  sampleLabel: 'Example',
  composerHelp: 'Press Enter to send. Shift and Enter starts a new line.',
  needEmail: 'Add the email you will use on the official signup, then save.',
  youCompleteSignup: 'You complete signup on the official site. LoginScout never submits that form.',
  watchOfferLabel: "I've signed up, watch for my code",
  watchOfferNote:
    'After you finish signup on the official site, I can watch this LoginScout inbox for a confirmation code or link.',
  watchLocked:
    'Watching this inbox for a confirmation code is included with Premium. Free can preview the step, then start a yearly 3-day trial.',
  watchingInbox: 'Watching your LoginScout inbox for a confirmation code…',
  watchingSms: 'Also watching the burner number for an SMS code…',
  watchTimeout: 'Stopped watching after 10 minutes. Open the inbox if you still need the code, or retry.',
  watchError: 'Could not reach your inbox. Watching stops after 10 minutes. Retry when you are back online.',
  watchFoundEmail: 'Confirmation code from email',
  watchFoundSms: 'Confirmation code from SMS',
  watchFoundLink: 'Confirmation link',
  watchFoundSaved:
    'Saved to this card\'s notes. Card notes are encrypted on this device with your vault and sync with it.',
  verifyForMe: 'Verify for me',
  copyCodeLabel: 'Copy code',
  copyLinkLabel: 'Copy link',
  verifiedBadge: 'Verified',
  sampleCode: '483291'
});

export function verifyDomainNote(domain) {
  const host = String(domain || '').trim() || 'the official site';
  return `This opens ${host} in a new tab in your browser. LoginScout does not visit that page for you.`;
}

export const REFUSAL_COPY = COPY.refusal;

function platformLabel(platform) {
  return String(platform || '').trim() || 'this';
}

export function askPasswordNote(platform) {
  return `What is the password for this ${platformLabel(platform)} account? It stays on this device until it is encrypted into your vault.`;
}

export function readySaveNote(platform) {
  return `Here is your ${platformLabel(platform)} login, filled in from your message. Check it, then save.`;
}

export function readyManyNote(count) {
  return `I found ${count} logins in your message. Check each card, then save them all at once or one by one.`;
}

export function readyCreateNote(platform) {
  return `I prepared a ${platformLabel(platform)} card. ${COPY.suggestionsNote} ${COPY.youCompleteSignup}`;
}

export function updatedNote(fields = []) {
  const names = fields.map((field) => (field === 'website' ? 'website' : field)).filter(Boolean);
  if (!names.length) return 'Updated the card.';
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Updated the ${list}.`;
}

export function savedOneNote(platform, username = '') {
  const who = String(username || '').trim();
  return `Saved. Your ${platformLabel(platform)} login${who ? ` (${who})` : ''} is in your vault.`;
}

export function savedManyNote(count) {
  return `Saved ${count} logins to your vault.`;
}

export function saveAllLabel(count) {
  return `Save all ${count}`;
}

export function duplicateNote(platform) {
  return `You already have a ${platformLabel(platform)} login with these details in your vault.`;
}

export function truncatedNote(max) {
  return `I can read up to ${max} logins at a time, so I took the first ${max}.`;
}

export function openSignupLabel(platform) {
  return `Open ${platformLabel(platform)} signup`;
}

/** Draft notes stored on the vault card. */
export function assistantNotes(platform) {
  const name = String(platform || 'this service').trim() || 'this service';
  return `Prepared by Account Assistant for ${name}. Complete signup on the official site. Suggested usernames are ideas only; availability is not guaranteed.`;
}
