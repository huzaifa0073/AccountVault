/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'psn-account-locked',
  title: 'PSN account locked? How to tell why and get back in',
  excerpt:
    'PSN account locked and no idea why? Match the message to the cause (too many tries, a suspension, 2-step verification) and follow the official way back in.',
  keyword: 'psn account locked',
  date: '2026-10-29',
  tag: 'Security',
  imageAlt: 'A PlayStation sign-in screen showing an error code next to a checklist of lockout causes',
  body: [
    {
      type: 'p',
      text: 'You sit down to play, and your PSN account is locked. Maybe it is an error code, maybe a sign-in loop, maybe a 2-step verification screen you cannot get past. The word "locked" covers a few very different problems, and each one has a different fix. Pick the wrong one and you waste an evening resetting a password that was never the issue.'
    },
    {
      type: 'p',
      text: 'This guide sorts out which kind of lock you have and gives you the official way back in for each, using only what PlayStation Support says. Menu names vary a little by region, so match the wording to what you see on your screen.'
    },
    { type: 'h2', text: 'First, figure out which lock you have' },
    {
      type: 'p',
      text: 'Before you click anything, read the exact message or error code. It almost always tells you which of these you are dealing with:'
    },
    {
      type: 'ul',
      items: [
        'Too many attempts: you tried something (signing in, resetting, entering a code) too many times in a short period.',
        'A suspension: PlayStation restricted the account or console, and you see an error code when you try to sign in.',
        'A suspension for account debt: a charge on the account was reversed by your bank or card provider.',
        'A 2-step verification lockout: your password works, but you cannot get the code.',
        'A takeover: someone changed your sign-in ID, online ID or password without you.',
        'Not a lock at all: an unverified sign-in ID, or a PSN outage.'
      ]
    },
    {
      type: 'tip',
      text: 'Write down or screenshot the full error code before you do anything else. Support asks for it, and it is the fastest way to tell these cases apart.'
    },
    { type: 'h2', text: 'Too many attempts: wait it out' },
    {
      type: 'p',
      text: 'This is the most common "lock" and the least scary. On PS4, error WC-40378-2 means, in PlayStation\'s words, that you have attempted this action too many times in a short period. The official fix is simple: wait an hour before trying again.'
    },
    {
      type: 'p',
      text: 'The trap is that every extra attempt during that window keeps you stuck. Put the controller down. While you wait, find the right password so the next try is the only one you need. If you genuinely do not know it, plan to reset it (next section) instead of guessing.'
    },
    { type: 'h2', text: 'Forgot the password: recover it by email' },
    {
      type: 'p',
      text: 'If the account is fine and you just cannot remember the password, PlayStation\'s recovery flow handles it, as long as you can still open the email that is your sign-in ID:'
    },
    {
      type: 'ol',
      items: [
        'On the PlayStation sign-in page, select "Trouble Signing In?".',
        'Choose "Recover Your Account" and enter your sign-in ID (your email address).',
        'Open the email PlayStation sends you and use the secure link inside it. PlayStation says it can take a few minutes to arrive.',
        'Set a new password you have never used anywhere else.'
      ]
    },
    {
      type: 'p',
      text: 'Email not showing up? PlayStation suggests checking spam and searching for "PlayStation" across all your mail folders, including junk. Also double check that you typed the address correctly, because a misspelt sign-in ID sends the link nowhere. If you are on a child account, only the family manager can reset the password.'
    },
    {
      type: 'p',
      text: 'Need a new password that will not get guessed or reused? Our free [password generator](/password-generator) makes one in your browser.'
    },
    { type: 'h2', text: 'Signed in, but still locked out? Verify your sign-in ID' },
    {
      type: 'p',
      text: 'Sometimes the password is right and you still cannot get in. PlayStation\'s troubleshooting page asks a simple question first: have you verified your sign-in ID? Search your inbox for "PlayStation verify" and click the link in that email.'
    },
    {
      type: 'p',
      text: 'It is also worth ruling out the network. PlayStation suggests checking your internet connection and the PlayStation status page for outages, turning your console and router off and on again, and trying a wired connection instead of Wi-Fi. If PSN itself is down, nothing on your side will fix it, so check that before you start resetting things.'
    },
    { type: 'h2', text: 'Suspended account: read the email' },
    {
      type: 'p',
      text: 'A suspension is a different thing from a lockout. PlayStation says that if it suspends your account or console, you will see an error code when you try to sign in, and it usually emails you explaining why and how long it will last. That email goes to your sign-in ID, so check junk and spam too. You can also check your suspension details on My Support.'
    },
    {
      type: 'p',
      text: 'PlayStation decides the type and length of a suspension based on how serious the violation was and the player\'s history. If your suspension is temporary, you can use the account again once it ends. There is no shortcut here, and making a new account to get around a suspension breaks the rules too. Read the notice, and if you think it is a mistake, raise it with PlayStation Support.'
    },
    { type: 'h3', text: 'Suspended for account debt' },
    {
      type: 'p',
      text: 'One kind of suspension has a clear fix. If you see error code WS-37368-7 or WS-116367-4 at sign-in, PlayStation says your account was suspended because your financial institution reversed a charge. You can regain access by paying the balance that is due, and PlayStation\'s help page for account debt has a form for it.'
    },
    {
      type: 'p',
      text: 'Two things to know. PlayStation says that if a subscription payment comes up while you are suspended, it will not try to take payment, so the subscription and its benefits lapse. And if the reversed charge was a purchase you never made, that is a sign someone else had access. In that case, treat it as a takeover (below) and tell PlayStation Support.'
    },
    { type: 'h2', text: 'Stuck on 2-step verification' },
    {
      type: 'p',
      text: 'If your password works but the 2-step verification code does not reach you, a backup code is your way in. When you turned on 2-step verification, PlayStation gave you 10 backup codes, and each one works once.'
    },
    {
      type: 'ol',
      items: [
        'Sign in as usual until you reach the verification step.',
        'Select "Trouble Receiving Code?".',
        'Choose "Sign In Using a Backup Code" and enter one of your codes.'
      ]
    },
    {
      type: 'p',
      text: 'If you use a passkey and lost the phone, but the same verification method is registered on another device, PlayStation says you can sign in on that device and register a new passkey. With no backup codes and no access to your phone or number, PlayStation says you need to contact its support team through the Online Assistant.'
    },
    {
      type: 'p',
      text: 'Once you are back in with a backup code, reset 2-step verification on your current phone and save a fresh set of codes somewhere that does not live on that phone. Curious how authenticator codes work in the first place? Our [2FA code generator](/2fa-code-generator) shows how a setup key turns into six digit codes.'
    },
    { type: 'h2', text: 'Someone else locked you out' },
    {
      type: 'p',
      text: 'If you see a sign-in ID, online ID or password change you do not recognize, PlayStation says to contact PlayStation Support. The same goes if you no longer have access to the email on the account, or if you forgot your sign-in ID or verification details. The official route is the Online Assistant on the PlayStation support site.'
    },
    {
      type: 'p',
      text: 'Got a password change email you did not ask for? PlayStation says that if the email does not state the change was started by PlayStation, someone else might be trying to get into your account. Change the password on your email account first, then run the recovery steps above. Our full guide to [recover a hacked PlayStation account](/how-to-recover-a-hacked-playstation-account) covers signing out other devices and checking purchases once you are back in.'
    },
    {
      type: 'p',
      text: 'One rule for all of this: only deal with PlayStation through its official support site. Nobody in a DM, comment section or "recovery service" can unlock a PSN account for you, and handing them your details just creates a second problem.'
    },
    { type: 'h2', text: 'Make the next lock a five minute fix' },
    {
      type: 'p',
      text: 'Look at what every fix above depends on: the exact sign-in ID, a password you can find, access to that email, and backup codes you saved. Most long lockouts happen because one of those was missing on the day it mattered.'
    },
    {
      type: 'p',
      text: 'That is what LoginScout is for. In this [gaming password manager](/gaming-password-manager), every account is a card with the platform, login, password, recovery email, 2FA backup codes and notes, encrypted on your device. Your PlayStation card can hold the sign-in ID, online ID, the 10 backup codes and a note about which console is your primary one. If you want the six digit codes in the same place, the [LoginScout authenticator](/authenticator) keeps them next to your logins.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Read the error first. Too many attempts means wait an hour. A forgotten password means "Trouble Signing In?" and "Recover Your Account". A suspension means read the email or check My Support, and debt codes WS-37368-7 or WS-116367-4 mean paying the balance. A 2-step verification lockout means a backup code. A change you did not make means PlayStation Support through the Online Assistant. Then save every piece of it somewhere safe. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'How long is a PSN account locked after too many attempts?',
      answer:
        'For PS4 error WC-40378-2, PlayStation says you attempted the action too many times in a short period and should wait an hour before trying again. Trying again during that window does not help.'
    },
    {
      question: 'How do I know if my PSN account is suspended?',
      answer:
        'PlayStation says you will see an error code when you try to sign in, and it usually emails your sign-in ID explaining why and for how long. You can also check suspension details on My Support.'
    },
    {
      question: 'What do error codes WS-37368-7 and WS-116367-4 mean?',
      answer:
        'PlayStation says these mean the account was suspended because your bank or card provider reversed a charge. You can regain access by paying the balance that is due through PlayStation\'s account debt help page.'
    },
    {
      question: 'Can I get into PSN without my 2-step verification code?',
      answer:
        'Yes, with a backup code. Select "Trouble Receiving Code?" and then "Sign In Using a Backup Code". If you have no backup codes and no access to your phone, PlayStation says to contact its support team.'
    },
    {
      question: 'Why is my PSN password reset email not arriving?',
      answer:
        'PlayStation says it can take a few minutes. Check spam, search for "PlayStation" in all folders, and make sure the sign-in ID is spelled correctly. On a child account, only the family manager can reset the password.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-playstation-account', label: 'Recover a hacked PlayStation account' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/password-generator', label: 'Password generator' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
