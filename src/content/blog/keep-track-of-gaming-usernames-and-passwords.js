/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'keep-track-of-gaming-usernames-and-passwords',
  title: 'How to keep track of all your gaming usernames and passwords',
  excerpt:
    'Steam, Epic, Riot, Roblox, three alts and a 2019 account you forgot about. Here is a system that keeps every login findable.',
  keyword: 'how to keep track of passwords and usernames',
  date: '2026-10-15',
  tag: 'Guides',
  imageAlt: 'A tidy list of gaming accounts with usernames and 2FA codes',
  body: [
    {
      type: 'p',
      text: 'Quick test. Which email is your oldest Fortnite account on? If you had to think about it, you are not alone. Most players end up with a login on every launcher, a couple of alts, and at least one account tied to an email they barely open anymore.'
    },
    {
      type: 'p',
      text: 'The problem is rarely the password itself. It is everything around it: the username that is different from your display name, the recovery email, the 2FA app on an old phone, the backup codes you saved "somewhere". When one of those goes missing, you are locked out.'
    },
    {
      type: 'p',
      text: 'This guide is a simple system for keeping all of it findable, without a spreadsheet that falls apart by month two.'
    },
    { type: 'h2', text: 'Why gaming accounts get messy so fast' },
    {
      type: 'p',
      text: 'A normal person has a bank, an email and a few shopping sites. A gamer has Steam, Epic, Riot, Battle.net, EA, Ubisoft, Xbox, PlayStation, Nintendo, Discord and Roblox before even counting alts. Each one has its own rules for usernames, its own 2FA flavor and its own recovery process.'
    },
    {
      type: 'ul',
      items: [
        'The login name and the display name are often different. Steam is the classic example: you sign in with an account name nobody ever sees.',
        'Accounts get linked to each other. Your Epic account might be connected to Xbox, PlayStation and Discord, and losing one can make the others harder to recover.',
        'Alts and old accounts pile up: a second Roblox account for building, an old Minecraft account from school, a test account for a tournament.',
        'Recovery details go stale. The email you used at 14 or the phone number you changed two years ago are exactly what support asks for.'
      ]
    },
    { type: 'h2', text: 'What you actually need to save for each account' },
    {
      type: 'p',
      text: 'Saving only a password is how people end up stuck. For every account, write down the full set of things you would need to get back in on a bad day:'
    },
    {
      type: 'ol',
      items: [
        'The platform and the exact login name or email. Not your display name.',
        'The password. Use a unique one per account, ideally generated. Our free [password generator](/password-generator) runs in your browser.',
        'The recovery email and whether you still have access to it.',
        'How 2FA works on that account: an authenticator app, Steam Guard, email codes or SMS. If it is an app, note which phone.',
        'Backup or recovery codes, if the platform gave you any.',
        'Linked accounts, like which console or Discord is connected.',
        'A short note: when you made it, what it is for, anything support might ask.'
      ]
    },
    {
      type: 'tip',
      text: 'If you only fix one thing today, find your backup codes for any account that uses an authenticator app. Losing the phone without them is the most common way people lose a Steam or Epic account for good.'
    },
    { type: 'h2', text: 'The options, honestly compared' },
    { type: 'h3', text: 'Your memory' },
    {
      type: 'p',
      text: 'Works until you reuse a password, and reused passwords are how one leaked site turns into a stolen Steam inventory. If you are curious how weak an old favorite is, try it in the [password strength checker](/password-strength-checker). It scores in your browser and never sends the password anywhere.'
    },
    { type: 'h3', text: 'A notes app or spreadsheet' },
    {
      type: 'p',
      text: 'Better than nothing, and great for a first inventory. The downsides show up later: it is usually not encrypted, it does not show 2FA codes, and it gets out of date the moment you change one password and forget to update the sheet.'
    },
    { type: 'h3', text: 'Your browser password manager' },
    {
      type: 'p',
      text: 'Good at filling passwords on websites. Not built for launchers, consoles, Steam Guard, recovery notes or "which alt is this". Many players also share a gaming PC, which makes a browser vault on that machine a risky place for everything.'
    },
    { type: 'h3', text: 'A general password manager' },
    {
      type: 'p',
      text: 'Solid choice if you already use one. The catch for gamers is that everything lives in one long list next to your bank, and there is no real concept of platforms, alts or linked accounts.'
    },
    { type: 'h3', text: 'A vault made for gaming logins' },
    {
      type: 'p',
      text: 'This is why we built LoginScout. Every account is a card with the platform, login, password, recovery email, 2FA backup codes and notes in one place, encrypted on your device. It is a [gaming password manager](/gaming-password-manager) first, so filtering by platform or finding "the Roblox alt from 2021" takes a second instead of a scroll.'
    },
    { type: 'h2', text: 'A 20 minute setup that actually sticks' },
    {
      type: 'ol',
      items: [
        'List every platform you have ever made an account on. Search your email for "verify your email" and "welcome to" to find the forgotten ones.',
        'Start with the five accounts you would be most upset to lose. Usually your main Steam, Epic, Riot, Discord and email.',
        'For each one, sign in, confirm the recovery email is current, and save everything from the list above in one place.',
        'Turn on app-based 2FA where it is offered, and save the backup codes right next to the login. If you already have a setup key, our [2FA code generator](/2fa-code-generator) shows how those six digit codes work.',
        'Add alts last, and give each a note so future you knows what it was for.'
      ]
    },
    {
      type: 'p',
      text: 'For a deeper walkthrough on alts specifically, read our guide to [organizing gaming alt accounts](/guides/organize-gaming-alt-accounts).'
    },
    { type: 'h2', text: 'Keep it current without thinking about it' },
    {
      type: 'p',
      text: 'The system only works if it stays up to date. Two small habits do most of the work. First, whenever you change a password or phone number, update the record before you close the tab. Second, once every few months, open your list and check that every recovery email still works.'
    },
    {
      type: 'p',
      text: 'If something has already gone wrong, start with the platform guide, like [how to recover a hacked Steam account](/how-to-recover-a-hacked-steam-account) or what to do after a [lost Steam Guard authenticator](/lost-steam-guard-authenticator).'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Save the whole login, not just the password. Keep 2FA backup codes next to the account they unlock. Use one place for everything so nothing goes stale. If you want that place to be built for gamers, you can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Is it safe to write my gaming passwords down?',
      answer:
        'On paper at home, it is safer than reusing one password everywhere. In a plain notes app or spreadsheet synced to the cloud, it is risky because anyone who gets into that account sees everything. An encrypted vault is the safer middle ground.'
    },
    {
      question: 'Should I save my 2FA backup codes with my password?',
      answer:
        'Yes, as long as they are stored somewhere encrypted. Backup codes are what get you back in when you lose your phone, so they need to be findable on the day you need them.'
    },
    {
      question: 'What is the difference between a username and a display name?',
      answer:
        'The username or account name is what you type to sign in. The display name is what other players see. On Steam and some other platforms they are different, which is why saving the exact login name matters.'
    },
    {
      question: 'How many accounts does the free LoginScout plan hold?',
      answer:
        'Five accounts, with local encryption, encrypted sync, notes and authenticator codes. Premium raises that to 100 and adds a private temp mailbox and burner SMS.'
    }
  ],
  related: [
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' },
    { href: '/password-strength-checker', label: 'Password strength checker' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' }
  ]
};
