/**
 * User-facing Account Assistant copy. Keep this file free of em dashes.
 */

export const ASSISTANT_NAME = 'Account Assistant';

export const COPY = Object.freeze({
  title: ASSISTANT_NAME,
  subtitle: 'Prepare a login, then finish signup on the official site.',
  greeting:
    'Tell me which platform you need a login for, like Roblox or Discord. I will suggest a name, generate a password here on your device, and save a vault card when you confirm.',
  placeholder: 'I need a new Roblox account',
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

/** Draft notes stored on the vault card. */
export function assistantNotes(platform) {
  const name = String(platform || 'this service').trim() || 'this service';
  return `Prepared by Account Assistant for ${name}. Complete signup on the official site. Suggested usernames are ideas only; availability is not guaranteed.`;
}
