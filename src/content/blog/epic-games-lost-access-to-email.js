/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-lost-access-to-email',
  title: 'Lost access to the email on your Epic Games account? Fix it',
  excerpt:
    'You can still sign in to Epic, but the old inbox is dead. Here is the official way to move the account to a new email without losing a single skin.',
  keyword: 'epic games lost access to email on account',
  date: '2026-11-22',
  tag: 'Guides',
  imageAlt: 'An Epic Games account settings screen with an old email address being replaced',
  body: [
    {
      type: 'p',
      text: 'You are signed in to Epic Games, Fortnite loads fine, your locker is all there. Then you try to change your email and Epic sends a security code to an inbox you have not opened since middle school. Maybe the provider deleted it for inactivity. Maybe it was a school or work address that got shut off. Either way, you have lost access to the email on your Epic Games account, and right now that is the only email Epic trusts.'
    },
    {
      type: 'p',
      text: 'Good news first: you are in the easier version of this problem. You can still sign in, nobody has stolen anything, and Epic has an official route for exactly this case. Bad news: the normal email change will not work for you, so you need to know which path to take and in what order.'
    },
    { type: 'h2', text: 'Why Epic will not just let you type a new email' },
    {
      type: 'p',
      text: 'Epic calls your email the key to your Epic Games account. Password resets, email based 2FA codes and email change confirmations all go to the address on file. That is why changing it is deliberately hard. If anyone signed in could swap it, a single stolen session would be enough to take the whole account.'
    },
    {
      type: 'p',
      text: 'So the standard change works in two steps. According to Epic\'s help page on changing your email, the flow looks like this:'
    },
    {
      type: 'ol',
      items: [
        'Sign in to your Epic Games account on the website and open Account settings.',
        'Click Edit next to your email, type the new address in the pop-up and select Continue.',
        'Epic sends an automated email titled "Email Change Request - Security Code" to your current email. An Enter Security Code window appears.',
        'Enter that code. Epic then sends a verification link to the new address.',
        'Click the link in the new inbox, and the change is done.'
      ]
    },
    {
      type: 'p',
      text: 'Step 3 is where you get stuck. The code goes to the old address, not the new one. Being signed in is not enough on its own. Epic wants proof you control the current email too.'
    },
    { type: 'h2', text: 'Path 1: try to get the old inbox back first' },
    {
      type: 'p',
      text: 'Epic\'s own advice for this situation is to contact your email provider and try to restore access to the address. If that works, you just sign in to Epic and change the email the normal way. It sounds like a detour, but it is usually the fastest route, because once the old inbox is back you are five minutes from done.'
    },
    {
      type: 'ul',
      items: [
        'Use your email provider\'s own account recovery page, not a random "recover any email" site. Every big provider has one.',
        'Have the recovery phone number or backup email for that inbox ready, if you ever set one. Providers lean on those heavily.',
        'If it was a school or work address, ask that school or company\'s IT team. They control the mailbox, not you.',
        'If the provider says the address was deleted or recycled, stop here and go to Path 2. Do not keep hammering the recovery form.'
      ]
    },
    {
      type: 'tip',
      text: 'Before you do anything else, check whether you know the exact email on the Epic account. Signed in, it is shown in Account settings. Write it down now, along with the password. Support asks for it, and people mix up their old addresses constantly.'
    },
    { type: 'h2', text: 'Path 2: send Epic an account recovery request' },
    {
      type: 'p',
      text: 'If the old inbox is gone for good, Epic says to submit a recovery request instead. This is the same recovery flow used when someone loses access entirely, and Epic\'s team reviews it before changing anything. A couple of details make a real difference here:'
    },
    {
      type: 'ol',
      items: [
        'Open your browser in incognito or private mode first. Epic specifically says to do this so you are not signed in to any Epic Games account while you start the request.',
        'Go to the Epic sign-in page and choose "Trouble signing in?"',
        'When it asks about the email, choose "Lost access to this email address?" Epic will then ask for additional information to find and recover your account.',
        'Answer with what you actually know. Epic notes you may need to use a previous email and password combination, so dig out any old addresses and passwords you used on the account.',
        'Keep an eye on the new email you give Epic, including the spam folder, so you do not miss their reply.'
      ]
    },
    {
      type: 'p',
      text: 'Do not send several requests in a row hoping one moves faster. Epic does not publish a fixed review time, and spamming the flow mostly just adds noise. If you start hitting rate limit errors, our post on the [Epic Games "too many requests" error](/blog/epic-games-too-many-requests-error) explains why waiting is the only fix.'
    },
    { type: 'h3', text: 'What helps your case' },
    {
      type: 'p',
      text: 'Epic does not list every question it asks, and it can vary, so do not trust anyone who claims to know the "magic answers". In general, the more of your account history you can confirm, the better. Things worth gathering before you start:'
    },
    {
      type: 'ul',
      items: [
        'Every email address and password you remember using on this Epic account.',
        'Your Epic display name, plus any old display names.',
        'Which platforms are linked: Xbox, PlayStation, Nintendo, Steam or others.',
        'Purchase receipts for V-Bucks or games, if any landed in an inbox you still have.',
        'Roughly when you made the account and on which device.'
      ]
    },
    { type: 'h2', text: 'Errors you might hit along the way' },
    { type: 'h3', text: '"This email is already in use by another Epic Games account"' },
    {
      type: 'p',
      text: 'The new address cannot already belong to a different Epic account. If you once made a second account with that email (an alt, a test account, a sibling\'s account), pick a different new address or sort out that other account first.'
    },
    { type: 'h3', text: '"Limited to only one alternative email"' },
    {
      type: 'p',
      text: 'Epic says this usually means a new address was entered but never verified. Open the verification link in the same browser window where you started the change. If you open it on another device, you will be asked for the old email. If you no longer have the address you entered, or want a different one, click Cancel on the pending change and then Confirm to cancel it, then start again.'
    },
    { type: 'h3', text: 'The 90 day limit' },
    {
      type: 'p',
      text: 'Epic only lets you change the email once every 90 days. That is a good reason to pick the new address carefully. Use an inbox you plan to keep for years, with its own strong password and 2FA. A throwaway or work address is exactly how people end up here again.'
    },
    { type: 'h2', text: 'Will changing the email wipe your Fortnite stuff?' },
    {
      type: 'p',
      text: 'No. Epic\'s help center says changing the email has no effect on your game progress, cosmetic items or purchases. Your skins, V-Bucks, games in your library and linked console accounts stay with the account. The email is just the address the account answers to.'
    },
    {
      type: 'p',
      text: 'One thing is worth checking afterwards: if you used email codes for 2FA, those now go to the new address. If you use an authenticator app, nothing changes there, but make sure you still have your backup codes. Our guide to [backing up 2FA codes](/guides/back-up-2fa-codes) walks through it, and the [Epic Games 2FA loop](/blog/epic-games-2fa-loop) post covers what to do if codes stop working.'
    },
    { type: 'h2', text: 'Was it really just an old inbox, or was it someone else?' },
    {
      type: 'p',
      text: 'Most people in this spot simply outgrew an email. But take a quick look at the email shown in Account settings. If it is an address you do not recognize at all, that is not a lost inbox, that is a hijack. That case has its own playbook, starting with securing your own email first. Read [how to recover a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account), and if the strange address ends in rambler.ru, our [rambler.ru email change](/blog/fortnite-email-changed-to-rambler-ru) post is the one you want.'
    },
    { type: 'h2', text: 'Stop this from happening on your next account' },
    {
      type: 'p',
      text: 'Almost everyone who loses the email on a game account made the account years ago and never wrote down which address it used. Then the address quietly dies. The fix is boring but it works: keep a record of every gaming account, the exact login email, and whether you still control that inbox.'
    },
    {
      type: 'ul',
      items: [
        'Once a year, sign in to every email that is tied to a game account. Many providers close inboxes that sit unused.',
        'Give each game account a unique password. The free [password generator](/password-generator) makes one in your browser.',
        'Store the login email, password, 2FA method and backup codes for each account in one place you trust.',
        'Note which consoles and launchers are linked, so you can answer support questions without guessing.'
      ]
    },
    {
      type: 'p',
      text: 'That last part is what LoginScout is built for. It is a private vault for gaming logins (Steam, Epic, Riot, Roblox, Discord and more) with room for 2FA codes and recovery notes, encrypted on your device. Our [gaming password manager](/gaming-password-manager) page shows how it works.'
    },
    {
      type: 'p',
      text: 'Once your Epic email is fixed, save the new address and password straight away. The free plan holds 5 accounts, enough for your main launchers. [Create a free vault](/signup) and you will never have to guess which inbox an account lives on again.'
    }
  ],
  faqs: [
    {
      question: 'Can I change my Epic Games email without access to the old one?',
      answer:
        'Not through the normal settings flow, because Epic sends the security code to the current email. Epic suggests restoring the old inbox with your email provider first. If that fails, submit an account recovery request from an incognito window.'
    },
    {
      question: 'How often can I change the email on my Epic Games account?',
      answer:
        'Epic only allows the email to be changed once every 90 days. Pick a new address you plan to keep for a long time, with its own strong password and 2FA.'
    },
    {
      question: 'Will I lose my Fortnite skins if I change my Epic email?',
      answer:
        'No. Epic says changing the email has no effect on your game progress, cosmetic items or purchases. Everything stays on the same account.'
    },
    {
      question: 'Why does Epic say my new email is already in use?',
      answer:
        'The new address is already attached to a different Epic Games account, and two accounts cannot share one email. Use a different address, or deal with that other account first.'
    },
    {
      question: 'How do I find which email my Epic account uses?',
      answer:
        'If you can sign in, the email is shown in your Epic Account settings. Write it down somewhere safe along with the password, since support may ask for it later.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic Games account' },
    { href: '/blog/fortnite-email-changed-to-rambler-ru', label: 'Fortnite email changed to rambler.ru' },
    { href: '/blog/epic-games-2fa-loop', label: 'Get out of the Epic Games 2FA loop' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' }
  ]
};
