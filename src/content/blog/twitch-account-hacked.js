/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'twitch-account-hacked',
  title: 'Twitch account hacked? Take it back in this order',
  excerpt:
    'Strange purchases, a new email, payout details you never set. Here is the order to lock down a hacked Twitch account, from email to stream key.',
  keyword: 'twitch account hacked',
  date: '2026-11-11',
  tag: 'Security',
  imageAlt: 'A Twitch account checklist with password, email, 2FA and connections secured',
  body: [
    {
      type: 'p',
      text: 'You open Twitch and something is off. A gift sub you never sent, a bio you did not write, or a login that suddenly says your password is wrong. If your Twitch account was hacked, the order you fix things in matters more than how fast you click. Do it in the wrong order and the attacker just walks back in through a door you forgot about.'
    },
    {
      type: 'p',
      text: 'This guide follows the checklist in the Twitch Help Center, with the steps sorted by what actually stops the damage first. It works whether you are a viewer with a few subs or an affiliate with payouts on the line.'
    },
    { type: 'h2', text: 'Signs your Twitch account was hacked' },
    {
      type: 'p',
      text: 'Twitch lists a few common warning signs. If any of these sound familiar, treat the account as compromised until you have gone through every step below:'
    },
    {
      type: 'ul',
      items: [
        'Changes to your account settings or profile that you did not make.',
        'Purchases you do not recognize, like Bits, gift subs or subscriptions.',
        'Your normal password suddenly stops working.',
        'For affiliates and partners, payout details that changed without your permission.',
        'Login prompts you did not trigger, even though you have 2FA on. Twitch says that one usually means your password leaked.'
      ]
    },
    {
      type: 'p',
      text: 'That last one is worth pausing on. If 2FA stopped the login, it did its job. Twitch advises changing your password but leaving 2FA enabled. Do not turn it off out of panic.'
    },
    { type: 'h2', text: 'If you can still log in: lock it down in this order' },
    {
      type: 'p',
      text: 'Still signed in somewhere? Good. That is the easiest version of this problem. Work through these steps from your security settings without logging out:'
    },
    {
      type: 'ol',
      items: [
        'Change your password now. Twitch says it is very important to do this as soon as possible. Use one you have never used anywhere else. Our [password generator](/password-generator) makes a long random one in your browser.',
        'Check the email on the account. Confirm it is still yours, and change it back if it is not. Then verify the new address.',
        'Secure that email account too. Change its password and turn on 2FA there. Twitch points this out because a reused email password is a common way in, and whoever controls your inbox can reset your Twitch password whenever they want.',
        'Turn on two-factor authentication on Twitch if it was not already on.',
        'Remove saved payment methods if you see purchases you do not recognize. That stops further charges while you finish cleaning up.',
        'Disconnect third-party apps under the Other Connections section of your Connections settings. You may have given some of them limited access to your account, and you can reconnect the ones you trust later.',
        'Affiliates and partners: if your payout details changed, change your payout method back in your Affiliate or Partner settings.',
        'Review your payment history for unfamiliar Bits, gift subs or subscriptions, and contact Twitch Support right away if you find any.'
      ]
    },
    {
      type: 'tip',
      text: 'Fix the email before anything else feels "done". A new Twitch password does nothing if the attacker still reads the inbox that receives your reset links.'
    },
    { type: 'h2', text: 'What a password change does to your stream setup' },
    {
      type: 'p',
      text: 'Streamers often hesitate here, because they do not want to break a working OBS setup right before a stream. Here is what to expect so nothing surprises you.'
    },
    {
      type: 'p',
      text: 'According to the Twitch Help Center, changing your password invalidates your stream key and revokes third-party app connections. Your encoder will stop being able to go live until you paste in the new key, and bots or tools you connected will need to be relinked. That is a feature, not a bug. If the attacker copied your stream key, it stops working the moment the key changes.'
    },
    {
      type: 'ul',
      items: [
        'Find the new key in the Creator Dashboard, under Settings and then Stream.',
        'You can also reset the stream key yourself from that page at any time, even without a password change.',
        'Never show the key on stream and never share it. Twitch says sharing it could compromise your channel. If someone needs to co-stream with you, Twitch offers a guest key feature instead.',
        'Reconnect only the apps you actually use. Anything you do not recognize stays disconnected.'
      ]
    },
    { type: 'h2', text: 'If you are locked out' },
    {
      type: 'p',
      text: 'If the password no longer works, start with the password reset tool. The reset email goes to the verified email address on your Twitch account. If you added a phone number or another contact method, you can use that for recovery instead.'
    },
    {
      type: 'ol',
      items: [
        'Request a password reset from the Twitch login screen.',
        'Check spam and promotions folders. Twitch suggests adding no-reply@twitch.tv and account@twitch.tv to your safe senders.',
        'Not sure which account uses which email? The Forgot Username option on the account recovery page can list the accounts tied to an email or phone number.',
        'If the reset email never shows up, the attacker may have changed the email on the account. At that point, open a ticket with Twitch Support. For login problems, the Contact Support form has an Account/Login Issues category.',
        'If you see charges you did not make, report them through the Purchases category for unrecognized or unauthorized charges.'
      ]
    },
    {
      type: 'p',
      text: 'One honest warning. Twitch says that if an account was recycled due to inactivity, it is fully deleted and cannot be re-enabled or recovered. That rule is about long-unused accounts, not the one you were streaming on last week, but it is a good reason not to abandon an old channel you care about.'
    },
    { type: 'h2', text: 'Locked out by 2FA instead of a password' },
    {
      type: 'p',
      text: 'Sometimes the problem is the second step, not the password. You changed phones, the authenticator app is gone, and Twitch keeps asking for a code you cannot produce.'
    },
    {
      type: 'ul',
      items: [
        'Try your authenticator app on any other device where you set it up, and any backup codes you saved.',
        'If you can still log in somewhere, update your 2FA phone number from your security settings before you lose that session.',
        'If you cannot log in and the authenticator is gone, the Twitch Help Center points to the Authy phone change form, even if you never used the Authy app. Twitch explains that turning on 2FA creates an Authy account tied to your phone number no matter which method you chose. Twitch says these requests take 24 to 48 business hours, and that Twitch Support cannot speed them up. Check the current Twitch help page before you start, since this process has changed over the years.',
        'If none of that works, contact Twitch Support through the Account/Login Issues category.'
      ]
    },
    {
      type: 'p',
      text: 'The fix for next time is cheap. When you set up an authenticator, Twitch recommends scanning the QR code with more than one app or device so you have a backup. Our guide to [backing up 2FA codes](/guides/back-up-2fa-codes) walks through doing this on every platform at once.'
    },
    { type: 'h2', text: 'How Twitch accounts usually get taken' },
    {
      type: 'p',
      text: 'Most hacked Twitch accounts are not cracked. They are handed over. Two patterns come up again and again:'
    },
    {
      type: 'ul',
      items: [
        'Reused passwords. One old site leaks, and the same email and password combo gets tried everywhere. If you are unsure whether your favorite password holds up, try it in the [password strength checker](/password-strength-checker), which scores it in your browser.',
        'Fake Twitch messages. Twitch says it will never ask for your password or financial information unsolicited by email, SMS, chat or whispers. Real Twitch email comes from twitch.tv, justin.tv or amazon.com addresses. A whisper from "Twitch staff" asking you to log in through a link is a scam every time.'
      ]
    },
    {
      type: 'p',
      text: 'The same thing often happens to Discord on the same day, because streamers link the two. If your Discord also looks wrong, follow our guide on [how to recover a hacked Discord account](/how-to-recover-a-hacked-discord-account) right after this one.'
    },
    { type: 'h2', text: 'Keep the recovery details where you can find them' },
    {
      type: 'p',
      text: 'When something goes wrong, you need a handful of facts fast: the exact username, the email on the account, the 2FA method and phone, and any backup codes. Most people have those scattered across three apps and an old notebook.'
    },
    {
      type: 'p',
      text: 'LoginScout keeps each account as one card with the login, password, recovery email, 2FA codes and notes, encrypted on your device. It is a [gaming password manager](/gaming-password-manager) built for exactly this mess, and it can show your [authenticator codes](/authenticator) next to the login they belong to. It cannot recover a Twitch account for you. Only Twitch can do that. What it does is make sure you have the details support asks for.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Change the password, secure the email, turn on 2FA, kill old connections, then check money and payouts. Expect your stream key to change and reconnect your tools after. If you are locked out, use the reset tool first and Twitch Support second. Then save the whole login somewhere safe so next time is a five minute fix. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Can I recover a hacked Twitch account if the email was changed?',
      answer:
        'Try the password reset tool first, and use your phone number if you added one. If the reset email never arrives because the address was changed, open a ticket with Twitch Support under Account/Login Issues.'
    },
    {
      question: 'Why did my Twitch stream key stop working after I changed my password?',
      answer:
        'Twitch invalidates your stream key when you change your password. Copy the new key from the Creator Dashboard under Settings and Stream, and paste it into your streaming software.'
    },
    {
      question: 'Should I turn off 2FA if someone keeps trying to log in?',
      answer:
        'No. Twitch says unexpected login prompts with 2FA on usually mean your password leaked, so change the password and leave 2FA enabled. The 2FA step is what is stopping them.'
    },
    {
      question: 'Will Twitch refund purchases made by a hacker?',
      answer:
        'Twitch does not promise a refund in its hacked account guidance, but it does ask you to contact Twitch Support right away about any purchases you do not recognize. Use the Purchases category for unrecognized or unauthorized charges, and remove saved payment methods first.'
    },
    {
      question: 'Does Twitch ever message you asking for your password?',
      answer:
        'No. Twitch says it will never ask for your password or financial information unsolicited through email, SMS, chat or whispers. Treat any message like that as a phishing attempt.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-discord-account', label: 'Recover a hacked Discord account' },
    { href: '/guides/back-up-2fa-codes', label: 'Back up your 2FA codes' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/password-generator', label: 'Password generator' }
  ]
};
