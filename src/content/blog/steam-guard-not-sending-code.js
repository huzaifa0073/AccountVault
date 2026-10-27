/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'steam-guard-not-sending-code',
  title: 'Steam Guard not sending a code? Check these things in order',
  excerpt:
    'Stuck on the Steam Guard screen with an empty inbox? Here is what Steam Support says to check, in the order that fixes it fastest.',
  keyword: 'steam guard not sending code',
  date: '2026-10-15',
  tag: 'Guides',
  imageAlt: 'A Steam Guard sign in screen waiting for a code next to an empty email inbox',
  body: [
    {
      type: 'p',
      text: 'You typed your password, Steam asked for a Steam Guard code, and your inbox is empty. You hit refresh five times. Still nothing. Steam Guard not sending a code is one of the most common sign in problems on Steam, and most of the time the code was sent. It just went somewhere you are not looking.'
    },
    {
      type: 'p',
      text: 'This guide walks through the checks in the order that solves it fastest, based on what Steam Support itself recommends. No sketchy tools, no "bypass" tricks. Those do not exist, and anyone selling one is after your account.'
    },
    { type: 'h2', text: 'First, figure out which kind of Steam Guard you have' },
    {
      type: 'p',
      text: 'Steam Guard comes in two flavors, and the fix depends on which one your account uses.'
    },
    {
      type: 'ul',
      items: [
        'Email Steam Guard. Steam emails you a code when you sign in on a new device. If you are waiting on an email, this is you.',
        'The Steam Guard Mobile Authenticator. The code lives in the Steam app on your phone. Steam does not email it. You can also approve a sign in with a tap in the app, or scan a QR code from the sign in screen.'
      ]
    },
    {
      type: 'p',
      text: 'This matters because a lot of people sit waiting for an email that is never coming. If you set up the mobile authenticator at some point (maybe years ago, maybe on an old phone), Steam wants the code from the app, not from your inbox. Read the wording on the sign in screen carefully. It tells you where the code is coming from.'
    },
    { type: 'h2', text: 'If you are waiting on a Steam Guard email' },
    {
      type: 'p',
      text: 'Work through these in order. Each step is quick, and most people are back in before step four.'
    },
    {
      type: 'ol',
      items: [
        'Check that you are looking at the right inbox. Steam Support says Steam Guard emails go to the last email address registered on your Steam account. If you changed it once, or made the account with an old school or family email, the code is going there.',
        'Check spam, junk, promotions and any other tabs or folders your email provider uses. Filters love automated messages with codes in them.',
        'Wait. Steam Support says some email providers add delays depending on their load, and suggests giving it up to 30 minutes.',
        'If 30 minutes pass with nothing, start the sign in again. Steam Support says to attempt to log in again to receive a new Steam Guard code.',
        'Add Steam to your trusted senders or contacts so the next one lands in your inbox. Steam Support lists support@steampowered.com and noreply@steampowered.com as the addresses to add.'
      ]
    },
    {
      type: 'tip',
      text: 'Resist the urge to spam the sign in button. Each attempt can send a fresh code, and with a slow inbox you end up with a pile of emails arriving out of order. Try once, wait properly, then try again and use the newest code.'
    },
    { type: 'h3', text: 'Not sure which email is on the account?' },
    {
      type: 'p',
      text: 'This is the real problem more often than people think. If you are still signed in to Steam somewhere else (your phone app, a laptop, a Steam Deck), the account details page there shows the email on file. If you are not signed in anywhere, think back to when you made the account and which addresses you used at the time. Searching each of your inboxes for "Steam" usually turns up the old welcome or purchase emails and tells you which one it is.'
    },
    {
      type: 'p',
      text: 'Once you are back in, write the login email down next to the account name and password. That one line saves you this whole hunt next time.'
    },
    { type: 'h2', text: 'If you use the Steam Guard Mobile Authenticator' },
    {
      type: 'p',
      text: 'With the mobile authenticator, nothing is "sent". The Steam app on your phone generates the code, and the sign in screen waits for it. If you are stuck here, check these things.'
    },
    {
      type: 'ol',
      items: [
        'Open the Steam app on the phone that has the authenticator and go to the Steam Guard section. The current code is shown there, or you may see a sign in request you can approve directly.',
        'Make sure you are signed in to the right account in the app. If you run more than one account, it is easy to be looking at the wrong one.',
        'If codes are being rejected, check that your phone date and time are set automatically. Codes like this are tied to the current time, so a phone clock that has drifted is a common reason a correct looking code fails.',
        'If the app on your phone does not show Steam Guard at all, the authenticator may be on a different or older phone. Check any old devices before going further.'
      ]
    },
    {
      type: 'p',
      text: 'If the authenticator was on a phone you lost, reset or traded in, that is a different problem with its own fix. Our guide on a [lost Steam Guard authenticator](/lost-steam-guard-authenticator) covers using your recovery code (the one that starts with R) and what to do without it.'
    },
    { type: 'h2', text: 'If you no longer have access to the email' },
    {
      type: 'p',
      text: 'Sometimes the code is arriving fine, just to an inbox you cannot open anymore. An old work address, a deleted Hotmail, an email someone else controls. Waiting will not fix that.'
    },
    {
      type: 'ul',
      items: [
        'Try to recover the email account first through the email provider. If you get that inbox back, the Steam code comes with it.',
        'If that fails, go to Steam Support at help.steampowered.com and use the sign in help options. Steam has a flow for changing the email on an account, and it asks for details that prove the account is yours, such as your account name and the previous email or phone number.',
        'Gather proof of ownership before you start. Things like the account name, old emails from Steam, and purchase details make the process smoother.'
      ]
    },
    {
      type: 'p',
      text: 'If you think someone else changed the email, treat it as a hijacked account, not a missing code. Steam Support advises securing your computer and your email account first, so the attacker cannot take the account back or interfere with support. Our step by step guide on [how to recover a hacked Steam account](/how-to-recover-a-hacked-steam-account) walks through it.'
    },
    { type: 'h2', text: 'What not to do while you wait' },
    {
      type: 'ul',
      items: [
        'Do not use websites or Discord bots that claim to generate or bypass Steam Guard codes. They do not work, and they are a classic way to steal accounts.',
        'Do not share a Steam Guard code with anyone, including people saying they are from Steam Support or a trading site. Nobody legit needs your code.',
        'Do not keep changing your password in a panic. Fix the code problem first. Changing security settings in a rush makes the mess harder to follow.',
        'Do not delete the authenticator from your phone to "reset" things. That turns a slow sign in into a full recovery job.'
      ]
    },
    { type: 'h2', text: 'Make sure this does not happen again' },
    {
      type: 'p',
      text: 'Almost every stuck Steam Guard story comes back to one missing detail: which email is on the account, which phone has the authenticator, or where the recovery code went. Fixing that takes five minutes once you are back in.'
    },
    {
      type: 'ol',
      items: [
        'Write down the exact Steam account name (the sign in name, not your profile name) and the email registered to it.',
        'Note which Steam Guard method you use, and if it is the mobile authenticator, which phone it is on.',
        'If you use the mobile authenticator, save your R recovery code somewhere you can reach without that phone.',
        'Add the Steam sender addresses to your contacts so codes skip the spam folder.',
        'Check once in a while that the registered email still works. Old inboxes get deleted for inactivity.'
      ]
    },
    {
      type: 'p',
      text: 'A spreadsheet works for this until it does not. This is the exact problem LoginScout was built for: each account is a card with the login, password, recovery email, notes and 2FA details together, encrypted on your device. It is a [gaming password manager](/gaming-password-manager) first, and its built in [authenticator codes](/authenticator) can sit in the same app as the login they protect. If you want to see how six digit codes are generated from a setup key, try the [2FA code generator](/2fa-code-generator).'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Check which type of Steam Guard you use. For email codes, check the right inbox and spam, wait up to 30 minutes, then sign in again for a fresh code. For the mobile app, open Steam Guard in the app and check your phone clock. If the email or phone is gone, go through Steam Support. Then save the details so future you is not stuck on this screen again. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'How long does a Steam Guard email take to arrive?',
      answer:
        'Usually it is quick, but Steam Support says some email providers add delays and suggests waiting up to 30 minutes. If nothing arrives by then, sign in again to get a new code.'
    },
    {
      question: 'Why is Steam Guard sending the code to an old email?',
      answer:
        'Steam Guard emails go to the last email address registered on your Steam account. If you never updated it, the code goes to the old address, and you need to sign in to that inbox or change the email through Steam Support.'
    },
    {
      question: 'Why am I not getting a Steam Guard email at all?',
      answer:
        'If your account uses the Steam Guard Mobile Authenticator, Steam does not email codes. The code is in the Steam app on your phone, where you can also approve the sign in directly.'
    },
    {
      question: 'Can Steam Support turn off Steam Guard for me?',
      answer:
        'Steam Support has recovery flows for lost authenticators and for accounts where you no longer have the email. They ask for proof that the account is yours, so have your account name and any old Steam emails or purchase details ready.'
    },
    {
      question: 'Is there a way to bypass Steam Guard?',
      answer:
        'No. Any site or bot that claims to bypass or generate Steam Guard codes is a scam aimed at stealing your account. The only real routes are your email, your authenticator, your recovery code or Steam Support.'
    }
  ],
  related: [
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' },
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
