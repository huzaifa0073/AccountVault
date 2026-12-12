/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'riot-account-email-changed-without-permission',
  title: 'Hacker swapped your Riot email? How to get League and Valorant back',
  excerpt:
    'Someone swapped the email on your Riot account and your login stopped working. Here is the order that actually gets League and Valorant back to you.',
  keyword: 'riot account email changed without permission',
  date: '2026-12-12',
  tag: 'Security',
  imageAlt: 'A Riot account details screen showing an unfamiliar email address next to a recovery checklist',
  body: [
    {
      type: 'p',
      text: 'Your password stops working. You hit reset, and the reset email never shows up, because Riot is now sending it somewhere else. You open your Riot account page on a device that is still signed in and see an email address you have never seen before. If your Riot account email was changed without permission, someone else is holding the key to your League, Valorant and TFT progress, and every minute you spend guessing makes the cleanup harder.'
    },
    {
      type: 'p',
      text: 'This is fixable, and Riot has an official route for exactly this case. Riot Support lists "your account details were changed without your permission" as one of the reasons to recover an account. Below is the order that matters, what Riot can ask you to prove, and the scams that show up right when you are most stressed. Everything factual here comes from Riot Support pages. Where Riot does not publish a detail, we say so.'
    },
    { type: 'h2', text: 'First, check whether Riot already stepped in' },
    {
      type: 'p',
      text: 'Before you open a ticket, search every inbox you own for recent mail from Riot. Riot sometimes detects a break in and secures the account on its own. When that happens, Riot says it may reset your password, undo changes or purchases tied to the compromise, and restore account information that appears to have been changed by the unauthorized user.'
    },
    {
      type: 'p',
      text: 'If you find a "Riot secured your account" email, follow the recovery option in that email first. Riot says you generally do not need to contact Player Support just because it took those actions. Our post on the [Riot secured your account email](/blog/riot-secured-your-account-email) explains that message in detail.'
    },
    {
      type: 'p',
      text: 'Only trust mail that comes from a domain on Riot\'s published list, such as riotgames.com, leagueoflegends.com or subdomains like em.riotgames.com. Riot says that if an email looks like it is from Riot but comes from anywhere else, do not open it. And the only site where you should ever type your Riot password is authenticate.riotgames.com.'
    },
    { type: 'h2', text: 'Lock down your own email before anything else' },
    {
      type: 'p',
      text: 'It sounds backwards, but the Riot account is not the first thing to fix. Your email is. Riot treats the email as the key to the account: password resets, MFA codes and change confirmations all lean on it. If the attacker got your Riot password by first getting into your inbox, they can do it again the moment you recover.'
    },
    {
      type: 'ol',
      items: [
        'Sign in to your email provider and change that password to one you do not use anywhere else. Riot gives this exact advice when someone may have access to your email.',
        'Turn on two-step verification or MFA with your email provider. Riot recommends this too.',
        'Look through the inbox, the sent folder and the trash for anything you did not do, including forwarding rules that quietly send copies of your mail elsewhere.',
        'Sign out of other sessions in your email settings if your provider offers it.'
      ]
    },
    {
      type: 'tip',
      text: 'Do this from a device you trust. If you suspect malware on your PC (a fake cheat, a cracked tool, a "free skins" download), use your phone or another computer for every password change today.'
    },
    { type: 'h2', text: 'Still signed in somewhere? Use it' },
    {
      type: 'p',
      text: 'Sometimes the attacker changes the email but you are still signed in on a browser or the Riot client. Riot says that some big changes, like updating your email, changing your password or switching a linked social sign in, automatically require MFA. So whether you can undo things from inside depends on what the attacker changed and which MFA method is now on the account. Try it anyway, carefully:'
    },
    {
      type: 'ol',
      items: [
        'Open your Riot account page and check the email, the Riot ID and any linked social sign ins under account details.',
        'If Riot lets you, change the password to a fresh one you have never used.',
        'Find the Login Management card and select LOG OUT EVERYWHERE. Riot says this signs out all devices and removes their trusted device status, which is exactly what you want after a break in.',
        'If the email change or password change asks for a code sent to the attacker\'s address, stop. Do not keep retrying. Go to the recovery route below instead.'
      ]
    },
    { type: 'h2', text: 'Locked out completely? Send a recovery request' },
    {
      type: 'p',
      text: 'If you cannot get in at all, or the email on the account now belongs to someone else, the fix is Riot\'s account recovery. Riot describes the Account Recovery Tool as the quickest route and a support ticket as the fallback if the tool does not work for you. Start from Riot Support by typing the address yourself, not from a link someone sent you.'
    },
    {
      type: 'ol',
      items: [
        'Go to Riot Support and choose the option to recover your account.',
        'If you are not signed in, Riot first asks you to verify an email address. Riot says this helps stop spam. Use an address you control and can check right now, because that is where replies go.',
        'Fill in the Recover my Account form with as much as you remember. Say clearly that the account email was changed without your permission and roughly when you noticed.',
        'Send one request and watch that inbox, including spam. Riot does not publish a fixed response time, so do not guess one and do not flood the form with duplicates.'
      ]
    },
    {
      type: 'p',
      text: 'Our full walkthrough on how to [recover a hacked Riot account](/how-to-recover-a-hacked-riot-account) covers the cleanup after you are back in, and the [Valorant account recovery](/blog/valorant-account-recovery) post goes deeper on username versus Riot ID mix ups.'
    },
    { type: 'h2', text: 'What Riot may ask you to prove' },
    {
      type: 'p',
      text: 'When the email has been swapped, the email itself is no longer proof that the account is yours. So Riot leans on other details only the original owner is likely to know. Riot\'s locked out help lists the kinds of things it may ask for, and adds that it may request more if needed:'
    },
    {
      type: 'ul',
      items: [
        'A valid email address where Riot can reach you.',
        'Your date of birth.',
        'The social sign in account, if you ever used one to log in.',
        'Roughly when the account was created.',
        'Where the account was created.',
        'A transaction ID from a Riot purchase receipt.'
      ]
    },
    {
      type: 'p',
      text: 'The transaction ID is often the strongest piece. Search your original inbox (the one that used to be on the account) for "Riot" and look for receipts and the welcome email. Those emails stayed in your mailbox even after the attacker changed the address on the account, so they are still yours to use. If you only know something roughly, say it is approximate. A clear honest answer beats a confident wrong one.'
    },
    { type: 'h2', text: 'Purchases you did not make' },
    {
      type: 'p',
      text: 'Attackers who change the email often spend the balance or buy skins fast. Riot\'s guidance for unauthorized purchases runs in two steps: first make sure you have sole access to your email account and change the password, then submit a ticket. Riot says it will reverse purchases it can tell were not made by you.'
    },
    {
      type: 'p',
      text: 'Thinking about asking your bank for a chargeback instead? Riot has a separate support page on chargebacks. Read it before you go that route, so you know how Riot handles them on your account, and give the ticket a chance first.'
    },
    { type: 'h2', text: 'The "Riot staff" who DMs you is a scammer' },
    {
      type: 'p',
      text: 'A swapped email is often followed by a second attack: someone in Discord, a social app or your game chat offering to "fix" the account. Riot is blunt about this. It says it will never ask you to send your password or authentication codes, and that no Riot staff member will ever contact you directly through the client, the game or a social network to ask for your information.'
    },
    {
      type: 'ul',
      items: [
        'Ignore anyone who offers to recover the account for a fee or a skin.',
        'Never type your Riot login on any site except authenticate.riotgames.com.',
        'Never share an MFA code, even with someone who says they are from Riot.',
        'If an email looks off, go to Riot Support directly instead of clicking the link in the message.'
      ]
    },
    {
      type: 'p',
      text: 'Recovery scams are common across every launcher. Our post on [fake Steam Support scams on Discord](/blog/fake-steam-support-discord-scam) shows the same playbook from another angle.'
    },
    { type: 'h2', text: 'Make sure the email never moves again' },
    {
      type: 'p',
      text: 'Once you are back in, close the doors the attacker used. Riot says verifying your email on the account page means changes to your password or email need to be confirmed through that email. Then add multi-factor authentication. Riot MFA can confirm a new sign in through the Riot Mobile app, an authenticator app or your email. Our guide to [enable Riot 2FA](/guides/enable-riot-2fa) walks through the setup.'
    },
    {
      type: 'p',
      text: 'Riot also notes that sharing an account makes recovery harder, so keep the login to yourself. And write down the details a future recovery would need, while you still remember them:'
    },
    {
      type: 'ul',
      items: [
        'Your exact Riot username (the private login, not your public Riot ID) and the email on the account.',
        'Which MFA method you use, and on which phone.',
        'Roughly when and where you made the account.',
        'A transaction ID from at least one purchase receipt.',
        'A short note of what happened today and when you fixed it.'
      ]
    },
    {
      type: 'p',
      text: 'That list is what LoginScout is built to hold. Each account gets one card with the platform, login, password, recovery email, 2FA backup codes and notes, encrypted on your device, next to your Steam, Epic and Discord logins in one [gaming password manager](/gaming-password-manager).'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'If your Riot account email was changed without permission, check your inboxes for a real "Riot secured your account" email first. Then secure your own email with a new password and MFA. If you are still signed in, change the password and log out everywhere. If you are locked out, use Riot\'s Account Recovery Tool or the Recover my Account form, and back it up with your birth date, creation details and a purchase transaction ID. Ignore anyone who DMs you offering help. Then save those recovery details somewhere safe: you can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Can I get my Riot account back if the hacker changed the email?',
      answer:
        'Yes, this is a case Riot Support handles. Riot lists account details changed without your permission as a reason to recover an account, and you can use the Account Recovery Tool or submit a Recover my Account request with details that prove you are the original owner.'
    },
    {
      question: 'Do I need to be logged in to send a Riot recovery ticket?',
      answer:
        'No. Riot says you should not need to be logged in for an account recovery request. If you submit without signing in, Riot first asks you to verify an email address, so use one you can check right away.'
    },
    {
      question: 'What information does Riot ask for to prove I own the account?',
      answer:
        'Riot may ask for a valid email, your date of birth, any social sign in you used, roughly when and where the account was created, and a transaction ID from a purchase receipt. Riot says it may ask for more if needed, so give everything you can as accurately as you can.'
    },
    {
      question: 'Will Riot refund skins the hacker bought?',
      answer:
        'Riot says it will reverse purchases it can tell were not made by you. Secure your email and change your password first, then submit a ticket about the purchases you do not recognize.'
    },
    {
      question: 'Is someone messaging me from Riot Support real?',
      answer:
        'No. Riot says no staff member will ever contact you directly through the client, the game or a social network to ask for your information, and Riot never asks for your password or authentication codes. Go to Riot Support yourself instead.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' },
    { href: '/blog/riot-secured-your-account-email', label: 'Riot secured your account email' },
    { href: '/guides/enable-riot-2fa', label: 'Enable Riot 2FA' },
    { href: '/blog/valorant-account-recovery', label: 'Valorant account recovery' }
  ]
};
