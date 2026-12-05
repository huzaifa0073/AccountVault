/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'riot-secured-your-account-email',
  title: 'Riot secured your account email: what it means and what to do',
  excerpt:
    'Got a "Riot secured your account" email? Riot already acted on a likely break in. Here is what it may have changed, and the steps that actually matter now.',
  keyword: 'riot secured your account email',
  date: '2026-12-05',
  tag: 'Security',
  imageAlt: 'A Riot account security notice next to a checklist of email, linked accounts, MFA and purchases to review',
  body: [
    {
      type: 'p',
      text: 'You open your inbox and there it is: a Riot secured your account email. Your password might not work anymore. A skin you never bought might be gone from your purchase history. It feels like something broke, but this email usually means the opposite. Riot spotted what looked like someone else in your account and stepped in before you even noticed.'
    },
    {
      type: 'p',
      text: 'This guide explains what that email means, what Riot may have changed on your account, why you usually do not need to open a ticket, and the short checklist that keeps it from happening again. Everything here comes from Riot Support pages. Where Riot does not give a detail, we say so instead of guessing.'
    },
    { type: 'h2', text: 'What the "Riot secured your account" email actually means' },
    {
      type: 'p',
      text: 'Riot says it sends this when it detects activity that strongly suggests somebody else may have gained access to your account. Instead of waiting for you to report a compromise, Riot acts automatically to limit what that person can change or buy. Riot\'s stated reason is simple: securing the account faster limits the damage.'
    },
    {
      type: 'p',
      text: 'So the email is not a ban, not a penalty and not a sign that you did something wrong. It is Riot hitting the brakes on someone who should not be driving. The exact actions depend on what Riot detected, which is why two players can get the same email and see different things afterwards.'
    },
    { type: 'h3', text: 'It is not the same as an Unusual Login Activity email' },
    {
      type: 'p',
      text: 'Riot sends a different message called Unusual Login Activity. That one is generally sent when it looks like you are logging in from an unusual device or location, and it asks you to confirm it was you. If it was you, Riot says you can ignore it. If it was not, the email has a reset button that only lasts 24 hours, and after that you reset the password through the Riot Support site.'
    },
    {
      type: 'p',
      text: 'A secured account email is a step further. It means Riot had stronger evidence of a compromise and has already taken action, rather than asking you to check.'
    },
    { type: 'h2', text: 'What Riot may have changed on your account' },
    {
      type: 'p',
      text: 'Riot lists the kinds of actions it may take when it secures an account. Not every account gets all of them:'
    },
    {
      type: 'ul',
      items: [
        'Reset your password, so whoever had it can no longer sign in with it. This is why your old password may suddenly stop working.',
        'Reverse certain account changes or purchases associated with the compromise. If a stranger changed details or spent money, some of that may already be rolled back.',
        'Restore account information that was changed.',
        'Require additional recovery steps before you can log in again.'
      ]
    },
    {
      type: 'p',
      text: 'Riot does not publish exactly which changes or purchases qualify for reversal, or how its detection works. So do not assume everything was undone. That is what the review step below is for.'
    },
    { type: 'h2', text: 'Do you need to contact Riot Player Support?' },
    {
      type: 'p',
      text: 'Usually not. Riot says you do not need to contact Player Support just because Riot took these actions. The fix is already in motion. Opening a ticket only to say "I got this email" adds nothing.'
    },
    {
      type: 'p',
      text: 'You do need Player Support in two cases:'
    },
    {
      type: 'ul',
      items: [
        'The recovery link in the email does not work. Riot says to use the Account Recovery Tool or submit an account recovery request to Player Support instead. You may be asked to verify that you own the account.',
        'You are back in, you have checked everything, and something still looks wrong, like a purchase or a linked account you do not recognize.'
      ]
    },
    {
      type: 'p',
      text: 'If you end up writing a ticket, the details Riot can ask for (roughly when and where you made the account, a purchase transaction ID, your date of birth) are listed in our [Valorant account recovery guide](/blog/valorant-account-recovery). The same Riot account covers League of Legends, Valorant and the rest of Riot\'s games, so the process is the same whichever game you play.'
    },
    { type: 'h2', text: 'Step by step: what to do after the email' },
    {
      type: 'ol',
      items: [
        'Check the email is really from Riot before you click anything. Riot publishes a list of the domains it sends from, including riotgames.com and leagueoflegends.com and their subdomains. If a "Riot" email comes from anywhere else, Riot says not to open its links and to contact Player Support directly.',
        'Use the Recover and Secure Account option in the email. If you are unsure about the email, go to Riot Support by typing the address yourself instead.',
        'If your password was reset, pick a new one you have never used anywhere else. Our [password generator](/password-generator) makes one in your browser and sends nothing anywhere.',
        'Once you are in, review the account email address, linked accounts, multi-factor authentication settings and purchases. Anything you do not recognize after this check is a reason to contact Player Support.',
        'Turn on multi-factor authentication if it is not on already.',
        'Secure the email account itself. If you think someone also has access to your inbox, Riot says to change your email password, because whoever controls the inbox can trigger more resets.',
        'If you are not sure how the account got compromised, Riot recommends a full malware scan with your device\'s security software or another trusted antivirus program.'
      ]
    },
    {
      type: 'tip',
      text: 'Do the email account first if you are short on time. A new Riot password does not help much if the attacker can still read the inbox that resets it.'
    },
    { type: 'h2', text: 'How the attacker probably got in' },
    {
      type: 'p',
      text: 'Riot\'s email does not tell you how the break in happened, and we will not pretend to know your case. But Riot\'s own security advice points at the usual suspects, and it is worth checking each one honestly:'
    },
    {
      type: 'ul',
      items: [
        'A reused password. If your Riot password matched one from another site that leaked, someone can just try it. A unique password per account closes this door.',
        'A fake login page. Riot says you should never enter your Riot credentials on any website other than authenticate.riotgames.com. Free skin, boosting and "account verification" pages love to copy Riot\'s login screen.',
        'Someone asking for your codes. Riot will never ask you to send your password or authentication codes. Anyone who does, in a DM, an email or a Discord server, is not Riot.',
        'Malware on your PC. This is why Riot suggests a malware scan. A new password typed into an infected machine can be stolen again.',
        'A shared login. Riot warns that sharing an account makes it far harder to prove it is yours later. Keep your login to yourself.'
      ]
    },
    {
      type: 'p',
      text: 'If the account was used to do damage beyond what Riot rolled back, our full guide to [recovering a hacked Riot account](/how-to-recover-a-hacked-riot-account) walks through the rest of the cleanup.'
    },
    { type: 'h2', text: 'Lock it down so you never get this email again' },
    {
      type: 'p',
      text: 'Riot multi-factor authentication can verify a new sign in through the Riot Mobile app, an authenticator app like Google Authenticator, Microsoft Authenticator or Duo, or your account email. Riot recommends Riot Mobile, and setting it up starts with email MFA being turned on first. Our step by step guide to [enable Riot 2FA](/guides/enable-riot-2fa) covers the setup, and if codes ever stop arriving, see [Riot verification code not received](/blog/riot-verification-code-not-received).'
    },
    {
      type: 'p',
      text: 'Then write down the things a future recovery would need, while you still remember them:'
    },
    {
      type: 'ul',
      items: [
        'Your exact Riot username (the private login, not your public Riot ID) and the email on the account.',
        'Which MFA method you use, and on which phone.',
        'Roughly when and where you created the account, plus a transaction ID from at least one purchase receipt.',
        'A note of what you changed today and when, in case something looks off later.'
      ]
    },
    {
      type: 'p',
      text: 'This is the kind of record LoginScout is built for. Each account is one card with the platform, login, password, recovery email, 2FA backup codes and notes, encrypted on your device. It sits next to your other launchers in one [gaming password manager](/gaming-password-manager), so your League and Valorant logins are not scattered across sticky notes and old inboxes.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'A Riot secured your account email means Riot saw strong signs of a break in and acted for you, possibly resetting your password and rolling back some changes or purchases. Use the recovery option in the real email, set a fresh unique password, check your email, linked accounts, MFA and purchases, and secure your inbox. You only need Player Support if the link fails or something still looks wrong. Then save the details somewhere safe. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Is the "Riot secured your account" email real?',
      answer:
        'Riot does send this email when it detects activity that strongly suggests someone else accessed your account. Fake versions exist too, so check that it comes from a domain on Riot\'s published list, and if in doubt go to Riot Support by typing the address yourself.'
    },
    {
      question: 'Why was my Riot password reset without me asking?',
      answer:
        'Resetting the password is one of the actions Riot may take when it secures an account, so that whoever had the old password can no longer use it. Use the recovery option in the email to set a new password you have not used anywhere else.'
    },
    {
      question: 'Do I need to open a ticket after Riot secured my account?',
      answer:
        'Riot says you do not need to contact Player Support just because it took these actions. Contact them only if the recovery link does not work or if something still looks wrong after you review your email, linked accounts, MFA settings and purchases.'
    },
    {
      question: 'Will Riot refund purchases the hacker made?',
      answer:
        'Riot says it may reverse certain purchases associated with the compromise when it secures an account. It does not promise that every purchase is reversed, so check your purchase history and contact Player Support about anything you still do not recognize.'
    },
    {
      question: 'What is the difference between Riot secured your account and Unusual Login Activity?',
      answer:
        'Unusual Login Activity asks you to confirm a login from an unfamiliar device or location, and you can ignore it if it was you. A secured account email means Riot had stronger evidence of a compromise and has already acted on the account.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' },
    { href: '/guides/enable-riot-2fa', label: 'Enable Riot 2FA' },
    { href: '/blog/valorant-account-recovery', label: 'Valorant account recovery' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
