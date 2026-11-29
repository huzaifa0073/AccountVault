/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'fake-steam-support-discord-scam',
  title: 'Fake Steam Support message on Discord? It is a scam',
  excerpt:
    'Someone on Discord says they are Steam Support and your account is about to be banned. It is a scam. Here is how it works and what to do if you replied.',
  keyword: 'fake steam support message on discord',
  date: '2026-11-29',
  tag: 'Security',
  imageAlt: 'A fake Steam Support chat message next to a checklist for securing a Steam account',
  body: [
    {
      type: 'p',
      text: 'A stranger, or worse, a friend, messages you: "Bro, I accidentally reported your Steam account, it is going to get banned. Add this Steam Support guy on Discord, he can fix it." A minute later a fake Steam Support message on Discord lands in your DMs, with a Valve logo, an official sounding name and a countdown. Here is the quick test: did that message reach you through chat? Then it is not Steam Support. That one rule kills the whole scam.'
    },
    {
      type: 'p',
      text: 'This guide covers what Steam Support actually says about these messages, the moves the scammer makes next, and what to do in order if you already clicked, typed or scanned something.'
    },
    { type: 'h2', text: 'Valve does not talk to you in chat. Ever.' },
    {
      type: 'p',
      text: 'Steam Support is blunt about this. Valve employees will never communicate with you about your account using any chat system, and Steam names Steam Chat and Discord specifically. Real support only happens through the Help Site at help.steampowered.com. Steam goes further: any alert telling you to speak with an agent through Steam Chat, Discord, email or anywhere other than help.steampowered.com is fake.'
    },
    {
      type: 'p',
      text: 'Discord says the same about its own team. Discord Staff will never contact users directly through the Discord app for support related matters. So a Discord DM from "Steam Support" is fake twice over: wrong company, wrong channel.'
    },
    {
      type: 'p',
      text: 'The "I accidentally reported you" opener is also covered. Steam has a support page titled "Scam: I Have Been Reported and Will Be Banned", and it says any claim that you have been accidentally or falsely reported for fraud or any other infraction is a scam. Steam also says it disregards false reports. There is nothing for you to fix, and nobody you need to contact.'
    },
    { type: 'h2', text: 'How the scam usually plays out' },
    {
      type: 'p',
      text: 'The details change, but the shape stays the same. Knowing the script makes it easy to spot at step one instead of step five.'
    },
    {
      type: 'ol',
      items: [
        'The hook. Someone says they reported you by mistake, or that your account was flagged for fraud. Often it comes from a friend whose account was already stolen, which is why it feels believable.',
        'The handoff. You are told to add a "Steam Support agent", "Valve admin" or "moderator" on Discord, sometimes with a server that looks official.',
        'The pressure. The fake agent says your account will be banned within minutes or hours unless you verify it right now.',
        'The ask. They want your login, a Steam Guard code, a QR code scan, a purchase, a gift card code or your items moved somewhere "for checking".',
        'The kill. Once they have any of that, they sign in, change the details and empty the inventory. Then they use your account to send the same message to your friends.'
      ]
    },
    {
      type: 'p',
      text: 'Steam lists the red flags plainly. Requests for your credentials, requests for an authentication code, and demands for a purchase or a Steam Gift Card code all mean you are dealing with a scammer. Steam Support says its staff will never ask for your password or your mobile authenticator code, and neither will any Valve employee.'
    },
    {
      type: 'p',
      text: 'Steam also warns about trades to "check" an item. In its scam FAQ, someone asking you to trade an item over so they can see it is not duplicated or bugged is running a scam. If you trade CS2 skins, our [Counter-Strike 2 account security page](/games/counter-strike-2) covers the trade scams Steam describes in more detail.'
    },
    { type: 'h3', text: 'The QR code trick' },
    {
      type: 'p',
      text: 'Some fake agents skip the password and send a QR code "to verify your account". Steam\'s QR sign in works like this: you scan the code with the Steam Mobile App, and the app shows a confirmation with details about the sign in, including a map and the approximate location of the device. Approve it and that device is signed in to your account. If you did not start the sign in yourself, on your own screen, deny it.'
    },
    { type: 'h3', text: 'Fake bans on your screen' },
    {
      type: 'p',
      text: 'Steam notes that some versions of this scam use malware to show fake restrictions and instructions over Steam. If something ran on your PC after a "support" chat, a scary ban banner is not proof of a real ban. Steam says malware interfering with Steam has to be removed to get normal access to your account and library back.'
    },
    { type: 'h2', text: 'How to check if your account really has a problem' },
    {
      type: 'p',
      text: 'You do not need the chat at all. Close it and check things yourself, from places you typed in:'
    },
    {
      type: 'ul',
      items: [
        'Open the Steam client or the Steam Mobile App and look at your account there. Real restrictions and alerts show up inside Steam.',
        'Go to help.steampowered.com by typing it, not by clicking a link someone sent. Steam says support is handled only through that site.',
        'Check the address bar before you sign in anywhere. Steam lists its official sign in domains as www.steampowered.com, store.steampowered.com, steamcommunity.com and help.steampowered.com, and warns that scammers use clever misspellings to make links look like Valve.',
        'If a page asking for your Steam login is not on one of those domains, Steam says not to enter anything and to ignore it.'
      ]
    },
    {
      type: 'p',
      text: 'If there is a real issue, such as a [Steam suspicious content alert](/blog/steam-suspicious-content-alert), you will find it there. If there is nothing, the "ban" only existed in the chat.'
    },
    { type: 'h2', text: 'If you already gave them something' },
    {
      type: 'p',
      text: 'Move fast, but in the right order. Steam Support recommends securing your computer and email before you touch the Steam password, because a keylogger or a hijacked inbox can undo a password change in minutes.'
    },
    {
      type: 'ol',
      items: [
        'Scan your PC. Steam says viruses, key loggers and spyware can steal your account name and password, and tells you to run virus and spyware scans before resetting your Steam password. Do this first if the "agent" had you download or run anything.',
        'Secure the email on your Steam account. Steam notes accounts are commonly compromised after the email is compromised. Change that email password and turn on its own two factor.',
        'Change your Steam password from a clean device, using a long password you have never used anywhere else. The [password generator](/password-generator) makes one in a second.',
        'Kick out other sessions. Go to Manage Steam Guard in your account details, deauthorize other devices, and use the option to sign out everywhere.',
        'Check that the Steam Mobile App still shows codes for your account. If the authenticator was moved or removed, go to Steam Support right away.',
        'If you cannot sign in anymore, use the "Help, I can\'t sign in" option on help.steampowered.com. Our guide to [recover a hacked Steam account](/how-to-recover-a-hacked-steam-account) walks through the proof Steam Support usually asks for.'
      ]
    },
    {
      type: 'p',
      text: 'Do not believe the scammer if they say the account is gone for good. Steam Support says you can always recover your account through Steam Support, even if the scammer changed the password, email and phone number. Claiming otherwise is part of the scam.'
    },
    {
      type: 'p',
      text: 'If the account was taken even though Steam Guard was on, read [why Steam accounts get hacked with the mobile authenticator](/blog/steam-account-hacked-with-mobile-authenticator). It covers session theft, phishing and what to lock down after.'
    },
    { type: 'h2', text: 'Report it on both platforms' },
    {
      type: 'p',
      text: 'Reporting does two things: it gets the scam account looked at, and if a friend was hijacked, it helps them get their account back.'
    },
    {
      type: 'ul',
      items: [
        'On Steam: open the profile that messaged you, click the "..." menu at the top right, choose Report Player, pick the category, write a short statement about what happened and submit. You can block them in the same step.',
        'If the message came from a friend: report their profile as hijacked. Steam says that if the hijack can be confirmed, its moderation team locks the account until the real owner recovers it. Tell your friend through some other channel too.',
        'On Discord: Steam says scams that happened off Steam should be reported with that app\'s own tools. In Discord, right click the message on desktop or long press it on mobile, choose Report Message, and pick the type of abuse. Then block the user.'
      ]
    },
    {
      type: 'p',
      text: 'If your Discord account was the one that got taken and is now sending these messages, our guide to [recover a hacked Discord account](/how-to-recover-a-hacked-discord-account) covers Discord\'s side.'
    },
    { type: 'tip', text: 'Do this today: turn on the Steam Mobile Authenticator if you have not already, and write down your recovery code somewhere you will find it. The [Steam Guard setup guide](/guides/enable-steam-guard) walks through it step by step.' },
    { type: 'h2', text: 'Make the next attempt boring' },
    {
      type: 'p',
      text: 'These scams win on panic. The less you have to think on the day, the less likely you are to type a code into the wrong window. A few habits help:'
    },
    {
      type: 'ul',
      items: [
        'Treat any chat about bans, reports or verification as a scam by default, no matter who sends it.',
        'Never send codes, QR scans, gift cards or items to anyone who says they work for Valve.',
        'Use a unique password for Steam and a different one for the email behind it.',
        'Know your recovery details before you need them: which email is on the account, your Steam Guard recovery code, and your first purchase if you can find it.'
      ]
    },
    {
      type: 'p',
      text: 'That last one is where LoginScout helps. Each account gets its own card with the login, password, recovery email, 2FA backup codes and notes, encrypted on your device. If a scammer ever does get in, you are not digging through ten years of inboxes while Steam Support waits on you. It works as a [gaming password manager](/gaming-password-manager) for Steam, Discord, Epic, Riot and the rest.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'A Steam Support message on Discord is always fake. Valve never contacts you through chat, false reports are ignored, and real support lives only at help.steampowered.com. If you already shared something, clean your PC, secure your email, change your Steam password, sign out everywhere and recover through Steam Support. Then report the scammer on Steam and Discord. You can [create a free vault](/signup) for up to five accounts and keep your Steam login and recovery code where you can actually find them.'
    }
  ],
  faqs: [
    {
      question: 'Does Steam Support contact you on Discord?',
      answer:
        'No. Steam Support says Valve employees will never communicate with you about your account through any chat system, including Steam Chat and Discord. Real support only happens on help.steampowered.com.'
    },
    {
      question: 'Someone said they accidentally reported my Steam account. Will I be banned?',
      answer:
        'No. Steam says any claim that you were accidentally or falsely reported is a scam, and that false reports are disregarded. You do not need to contact anyone or verify anything.'
    },
    {
      question: 'I gave the fake Steam Support my login. What do I do?',
      answer:
        'Scan your PC for malware, secure the email on your Steam account, then change your Steam password from a clean device and sign out everywhere. If you are locked out, use the sign in help on help.steampowered.com to recover the account.'
    },
    {
      question: 'Can I get my Steam account back if the scammer changed the email and phone?',
      answer:
        'Yes. Steam Support says you can always recover your account through Steam Support, even when a scammer has changed the password, email and phone number. Anyone telling you it cannot be recovered is still running the scam.'
    },
    {
      question: 'How do I report a fake Steam Support account?',
      answer:
        'On Steam, open the profile, use the "..." menu and choose Report Player. For a Discord DM, use Report Message in Discord, then block the user on both platforms.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/blog/steam-account-hacked-with-mobile-authenticator', label: 'Steam hacked with mobile authenticator' },
    { href: '/blog/steam-suspicious-content-alert', label: 'Steam suspicious content alert' },
    { href: '/gaming-gift-card-scams', label: 'Gaming gift card scams' }
  ]
};
