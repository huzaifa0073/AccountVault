/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'steam-account-hacked-with-mobile-authenticator',
  title: 'Steam account hacked even with the mobile authenticator on?',
  excerpt:
    'Steam Guard was on and someone still got in. Here is how that happens, what to lock down first, and the habits that make it much harder next time.',
  keyword: 'steam account hacked even with mobile authenticator',
  date: '2026-11-08',
  tag: 'Security',
  imageAlt: 'A phone running the Steam Mobile authenticator next to a gaming PC with a security warning',
  body: [
    {
      type: 'p',
      text: 'You did everything right. The Steam Mobile authenticator was on, the codes lived on your phone, and your Steam account got hacked anyway. Even with the mobile authenticator, someone signed in, changed things or emptied your inventory. It feels like the lock was fake. It was not. Most of the time the attacker did not break Steam Guard. They got you to open the door for them, or they came in through a door Steam Guard does not guard.'
    },
    {
      type: 'p',
      text: 'This post covers the usual ways that happens, what to do right now in the order that actually stops the damage, and how to make your account a much worse target from here on.'
    },
    { type: 'h2', text: 'What the mobile authenticator actually protects' },
    {
      type: 'p',
      text: 'Steam calls the Steam Guard Mobile Authenticator the highest level of security for a Steam account. When you sign in somewhere new, you either type a code from the app, tap to approve the sign-in in the Steam Mobile app, or scan a Steam QR code with the app. Steam also uses it for trade and Market confirmations, which is why Steam built trade holds around it: in its own announcements, Steam explained that hijackers rely on trading to move stolen items, so accounts without the authenticator get held trades that give the owner time to notice.'
    },
    {
      type: 'p',
      text: 'So the authenticator is very good at one job: stopping someone who only has your password from signing in on a new device. That is the job it does. The trouble starts when the attacker does not need a new sign-in, or when you hand them the second factor yourself.'
    },
    { type: 'h2', text: 'How accounts get taken despite Steam Guard' },
    { type: 'h3', text: '1. A fake sign-in page that passes your code along' },
    {
      type: 'p',
      text: 'This is the big one. You click a link for a "tournament vote", a cheap skin deal or a "free gift", and a page asks you to sign in with Steam. It looks right. You type your name, password and the code from the app. The page forwards all three to the real Steam in seconds, and now the attacker has a live session. A six digit code works just as well for a thief as it does for you, as long as they use it quickly.'
    },
    {
      type: 'p',
      text: 'Steam Support is clear on the rule that beats this: only enter your Steam password on official Steam sites. Check the address bar every single time, and be extra careful with small sign-in windows that pop up inside another site, since those are easy to fake.'
    },
    { type: 'h3', text: '2. Approving a sign-in or scanning a QR code you did not start' },
    {
      type: 'p',
      text: 'When someone signs in to your account, the Steam Mobile app can show a confirmation with details about the attempt, including a map with the approximate location of the device. Steam lets you approve or deny it from the app. If a prompt shows up and you did not just try to sign in, deny it. Same goes for QR codes. Scanning a Steam QR code with your app signs in whoever is showing that code. If a stranger on Discord sends you a QR code "to verify your trade" or "to claim a reward", scanning it gives them your account.'
    },
    { type: 'h3', text: '3. Malware on the PC you already trust' },
    {
      type: 'p',
      text: 'Steam Support warns that viruses, key loggers, spyware and other malicious programs can steal your Steam account name and password. Think about what that means with an authenticator on. If the bad program is running on a PC that is already signed in to Steam, the attacker is acting from a device you approved, so you might never see a new sign-in prompt at all. That is why Steam tells hijack victims to scan their computer before anything else. Common sources are cracked games, "free" cheat tools, fake game betas sent by friends whose accounts were already stolen, and random downloads from Discord.'
    },
    { type: 'h3', text: '4. Your email was the real target' },
    {
      type: 'p',
      text: 'Steam notes that accounts are commonly compromised after the email address on them is compromised. Someone in your inbox can read Steam emails, reset passwords and see what support sends you. If your email uses an old reused password and no two-factor of its own, it is the weakest link, no matter how good your Steam Guard is.'
    },
    { type: 'h3', text: '5. Someone pretending to be Steam Support' },
    {
      type: 'p',
      text: 'Steam Support says its staff will never ask for your password. Anyone who messages you claiming your account will be banned unless you "verify" it, or who asks for a code, a QR scan or your login, is running a scam. Real Steam Support does not start conversations in your friends list.'
    },
    {
      type: 'tip',
      text: 'If you remember typing your Steam password and a code on a page that was not steampowered.com or steamcommunity.com, or scanning a QR code someone sent you, that is almost certainly how it happened. Stop reading and start the steps below.'
    },
    { type: 'h2', text: 'What to do right now, in this order' },
    {
      type: 'p',
      text: 'Order matters. If you change your Steam password on an infected PC, or while the attacker still controls your email, you can lose the account again within minutes. Steam Support lays out this sequence for stolen accounts:'
    },
    {
      type: 'ol',
      items: [
        'Clean the computer first. Run a full scan with a reputable antivirus and anti-spyware tool, and uninstall anything sketchy you recently ran. If you can, do the next steps from a different device you trust.',
        'Secure your email. Change the email password to a new unique one and turn on two-factor for the email account. Check its forwarding rules and recovery options for anything you did not set.',
        'Change your Steam password. Use a long, unique one. Our free [password generator](/password-generator) makes one in your browser.',
        'Review signed-in devices. The Steam Mobile app has an Authorized Devices list that shows where your account is signed in and lets you revoke access. Remove anything you do not recognize.',
        'Check the authenticator is still yours. Open the Steam Mobile app and make sure it still shows codes for your account. If it was removed or moved to another phone, go to Steam Support straight away.',
        'If you cannot sign in at all, use Steam Support at help.steampowered.com and pick the option for a stolen or hijacked account. Our step by step guide to [recover a hacked Steam account](/how-to-recover-a-hacked-steam-account) covers the proof Steam usually asks for.'
      ]
    },
    {
      type: 'p',
      text: 'If Steam put a lock on the account after spam links went out from it, our post on being [locked out of a Steam account](/blog/steam-account-locked-out) explains the different lock types and what each one needs.'
    },
    { type: 'h2', text: 'What about the items that were taken?' },
    {
      type: 'p',
      text: 'Be realistic here. Steam Support reviews stolen item cases individually, and there is no guarantee anything comes back. Report it through your Steam Support ticket and nowhere else. Anyone who DMs you offering to "restore your skins" or "get your account back" for a fee is running a second scam on someone who just got scammed. Do not pay them, do not give them your login, and do not scan anything they send.'
    },
    { type: 'h2', text: 'Make the next attempt fail' },
    {
      type: 'p',
      text: 'The authenticator is still worth having. These habits close the gaps around it:'
    },
    {
      type: 'ul',
      items: [
        'Treat every Steam sign-in request as suspicious unless you started it a few seconds ago. Deny first, ask questions later.',
        'Never scan a Steam QR code that someone else sent you. The only QR code you should scan is the one on your own screen, on the official Steam client or site.',
        'Type steampowered.com or steamcommunity.com yourself, or use the Steam client, instead of clicking sign-in links in chats.',
        'Use a unique password for Steam and a different unique password for the email behind it. Reuse is how one leaked site turns into a stolen inventory.',
        'Give your email account its own two-factor. Protect the inbox like it is the master key, because it is.',
        'Do not run cracked games, cheat tools or "beta builds" a friend suddenly sends you. If a friend asks you to test their game, check with them some other way first.',
        'Save your Steam Guard recovery code somewhere you can reach without the phone. Our guide to [Steam Guard backup codes](/guides/steam-guard-backup-codes) explains how it differs from backup codes.'
      ]
    },
    {
      type: 'p',
      text: 'If you are setting things up again after a hijack, our walkthrough to [enable Steam Guard](/guides/enable-steam-guard) goes through the mobile authenticator from scratch. And if the phone with the authenticator is the thing you lost, read [what to do after a lost Steam Guard authenticator](/lost-steam-guard-authenticator) before you contact support.'
    },
    { type: 'h2', text: 'Keep the recovery details where you can find them' },
    {
      type: 'p',
      text: 'The worst part of a hijack is often the scramble afterwards. Which email is on the account? What was the recovery code? Which card did you use for that first purchase? Steam Support asks for proof like this, and most people have to dig through old inboxes to find it.'
    },
    {
      type: 'p',
      text: 'This is the problem LoginScout was built for. Each account gets a card with the login, password, recovery email, Steam Guard recovery code and notes in one place, encrypted on your device. It is a [gaming password manager](/gaming-password-manager) first, so your Steam main and your old alts are easy to tell apart.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'A Steam account hacked even with the mobile authenticator was almost always phished, approved by mistake, taken through malware on a trusted PC, or reached through the email. Clean the PC, secure the email, then change the Steam password and revoke unknown devices. Never type a code or scan a QR code you did not start. And so the recovery details are ready next time, you can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Can a Steam account be hacked with Steam Guard on?',
      answer:
        'Yes. Steam Guard stops someone who only has your password, but it cannot stop you from typing a code into a fake sign-in page, approving a sign-in you did not start, or running malware on a PC that is already signed in. Those are the usual ways it happens.'
    },
    {
      question: 'How do I see which devices are signed in to my Steam account?',
      answer:
        'The Steam Mobile app has an Authorized Devices list that shows where your account is signed in and how recently each device was seen. You can revoke access to any device you do not recognize from there.'
    },
    {
      question: 'Should I scan a Steam QR code someone sent me?',
      answer:
        'No. Scanning a Steam QR code with your app signs in whoever is showing that code. Only scan the QR code on your own screen, on the official Steam client or website, when you are the one signing in.'
    },
    {
      question: 'Will Steam Support ask for my password or Steam Guard code?',
      answer:
        'No. Steam Support says its staff will never ask for your password. Anyone messaging you on Steam or Discord and asking for your login, a code or a QR scan is trying to steal the account.'
    },
    {
      question: 'Will Steam return items stolen from my account?',
      answer:
        'Steam Support reviews each case and there is no guarantee. Report the theft through your official Steam Support ticket, and ignore anyone who offers to restore items for a fee.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/guides/enable-steam-guard', label: 'Enable Steam Guard' },
    { href: '/guides/steam-guard-backup-codes', label: 'Steam Guard backup codes' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' }
  ]
};
