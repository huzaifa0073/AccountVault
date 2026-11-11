/**
 * One-line descriptions for existing resource links.
 * Unknown paths get a plain fallback so cards never invent a destination.
 * @param {{ href?: string, label?: string, title?: string, body?: string }} link
 */
export function describeGuide(link) {
  if (link?.body) return link.body;
  const href = link?.href || '';
  if (blurbs[href]) return blurbs[href];
  if (href.startsWith('/how-to-make-')) {
    return 'Create the account on the real platform, then store the login in LoginScout.';
  }
  if (href.startsWith('/games/upcoming/')) return 'Confirmed launch facts and account prep, from the publisher’s own pages.';
  if (href.startsWith('/games/')) return 'This game’s 2FA, backup codes, recovery path and scams in one place.';
  if (href.startsWith('/guides/enable-') || href.startsWith('/guides/set-up-')) {
    return 'Step-by-step 2FA setup, checked against the platform’s help pages.';
  }
  if (href.startsWith('/guides/')) return 'A practical LoginScout guide for signups you own.';
  if (href.startsWith('/compare/')) return 'An honest look at what LoginScout does and does not replace.';
  if (href.startsWith('/blog/')) return 'A LoginScout article you can read in the browser.';
  return 'Related LoginScout page.';
}

/** @type {Record<string, string>} */
const blurbs = {
  '/temporary-email': 'A private inbox that stays with the login, not a public temp-mail dump.',
  '/burner-numbers': 'Short-lived SMS lines for verification, with a monthly Premium quota.',
  '/account-generator': 'Password, private email, optional SMS, and a vault card — not a shop for accounts.',
  '/account-storage': 'How LoginScout files the logins you already created.',
  '/authenticator': 'Authenticator codes saved beside the login they belong to.',
  '/gaming-password-manager': 'A vault built for game and service logins you own.',
  '/what-is-loginscout': 'What LoginScout is, and what the name is not.',
  '/guides/temp-email-for-game-signups': 'When a private inbox helps a game signup, and when it does not.',
  '/guides/burner-sms-for-game-signups': 'How burner SMS fits verification, including sites that reject virtual numbers.',
  '/guides/organize-gaming-alt-accounts': 'One card per alt so usernames, mail, and notes stay together.',
  '/guides/connect-ai-apps': 'Let Claude, ChatGPT and other AI apps find, read and save your logins, safely.',
  '/compare/loginscout-vs-temp-mail': 'Private vault inbox versus a public temporary-email site.',
  '/compare/loginscout-vs-1password': 'How a gaming vault differs from a general password manager.',
  '/compare/loginscout-vs-bitwarden': 'How a gaming vault differs from a general password manager.',
  '/compare/loginscout-vs-proton-pass': 'Vault inbox versus a forwarding alias.',
  '/how-to-make-a-fortnite-account': 'Create the Epic account yourself, then keep the login in the vault.',
  '/how-to-make-a-roblox-account': 'Sign up on Roblox, then store the username and recovery details.',
  '/how-to-make-a-minecraft-account': 'Create the Microsoft account yourself, then file it in LoginScout.',
  '/how-to-make-a-gta-5-account': 'Create the Rockstar login yourself, then save it in the vault.',
  '/how-to-make-a-gta-6-account': 'What to prepare for a Rockstar login, and what LoginScout will not do.',
  '/blog/organize-gaming-logins': 'A walkthrough for filing game logins you already own.',
  '/games': 'Account security hubs for Fortnite, Roblox, Minecraft, Valorant and more.',
  '/guides': 'Every LoginScout guide, from game signups to 2FA setup.',
  '/guides/back-up-2fa-codes': 'Where each gaming platform keeps its backup codes, and how to store them.',
  '/guides/steam-guard-backup-codes': 'Steam Guard backup codes versus the R-code, and how to use them.',
  '/2fa-code-generator': 'Generate TOTP codes from a setup key, right in the browser.',
  '/help': 'Short answers from the LoginScout help center.',
  '/pricing': 'Free vault limits, and what Premium adds.',
  '/security': 'How encryption, the PIN, and backups work.'
};
