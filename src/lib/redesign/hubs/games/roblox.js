import { defineGameHub } from '../define.js';

const ROBLOX_2SV = 'https://en.help.roblox.com/hc/en-us/articles/212459863-Add-2-Step-Verification-to-Your-Account';
const ROBLOX_2SV_TROUBLE =
  'https://en.help.roblox.com/hc/en-us/articles/360000350706-Troubleshooting-2-Step-Verification';
const ROBLOX_PASSKEY = 'https://en.help.roblox.com/hc/en-us/articles/20669991483156-Logging-in-with-a-Passkey';
const ROBLOX_ENHANCED =
  'https://en.help.roblox.com/hc/en-us/articles/46893852740500-Enhanced-Protection-Phishing-Resistant-Account-Security';
const ROBLOX_SAFE = 'https://en.help.roblox.com/hc/en-us/articles/203313380-Keep-Your-Account-Safe';
const ROBLOX_HACKED = 'https://en.help.roblox.com/hc/en-us/articles/203313390-My-account-was-hacked-What-do-I-do';
const ROBLOX_FORGOT = 'https://en.help.roblox.com/hc/en-us/articles/203313070-I-Forgot-My-Password';
const ROBLOX_CONTACT = 'https://en.help.roblox.com/hc/en-us/articles/208448546-Contact-Us';
const ROBLOX_PARENT_LINK =
  'https://en.help.roblox.com/hc/en-us/articles/30428321333140-Parents-How-to-Link-Your-Account';
const ROBLOX_PARENTAL = 'https://en.help.roblox.com/hc/en-us/articles/30428310121620-Parental-Controls-Overview';
const ROBLOX_PARENTAL_FAQ = 'https://en.help.roblox.com/hc/en-us/articles/30428248050068-Parental-Controls-FAQ';
const ROBLOX_FREE_ROBUX =
  'https://en.help.roblox.com/hc/en-us/articles/204262550-Free-Robux-or-Subscription-Generators';
const ROBLOX_TRADING = 'https://en.help.roblox.com/hc/en-us/articles/203313310-Trading-on-Roblox';
const ROBLOX_TRADE_SCAMS = 'https://en.help.roblox.com/hc/en-us/articles/203312390-How-to-avoid-trading-scams';
const ROBLOX_SEND_ROBUX = 'https://en.help.roblox.com/hc/en-us/articles/48510707796756-Sending-and-Receiving-Robux';
const ROBLOX_DELAYED = 'https://en.help.roblox.com/hc/en-us/articles/48384547466772-Delayed-Actions';
const ROBLOX_QUICK_LOGIN = 'https://en.help.roblox.com/hc/en-us/articles/360056582012-Quick-Login';

export default defineGameHub({
  path: '/games/roblox',
  game: 'Roblox',
  publisher: 'Roblox Corporation',
  reviewed: '2026-11-01',
  kicker: 'Roblox account security',
  title: 'Roblox account security: 2-Step Verification, recovery codes, parent accounts and Robux scams',
  metaTitle: 'Roblox Account Security: 2-Step Verification & Recovery',
  description:
    'Keep your Roblox account and Robux safe: which 2-Step Verification method to use, one-time recovery codes, the two-method recovery rule, parent accounts and scams.',
  cardBlurb: 'Roblox 2-Step Verification, recovery codes, parent accounts and Robux scams.',
  lede:
    'Everything you own on Roblox, from your Robux balance to the Limiteds you traded up for, sits behind one username and password. Roblox’s help center has solid tools to protect it, spread across a lot of separate articles. This page pulls them together in the order a player, or a parent, should set them up.',
  facts: {
    heading: 'Roblox security settings at a glance',
    intro: 'Every row links to the Roblox help article it comes from.',
    rows: [
      {
        label: '2-Step Verification methods',
        value: 'Authenticator app, email, or security keys. You need a verified email on the account before you can switch any of them on.',
        source: ROBLOX_2SV
      },
      {
        label: 'Method Roblox recommends',
        value: 'The authenticator app. Roblox staff will never ask for your password, browser cookies, 2SV codes or backup codes.',
        source: ROBLOX_SAFE
      },
      {
        label: 'Recovery codes',
        value: 'Made under Settings, Security, Generate. You see them once, each code works once, and a new set switches the old set off.',
        source: ROBLOX_2SV
      },
      {
        label: 'If you lose your 2SV method',
        value: 'Roblox needs two different verification methods in your account details to let you back in, such as a phone number (13 and over), a passkey, or backup codes.',
        source: ROBLOX_2SV
      },
      {
        label: 'Passkeys',
        value: 'A passkey login skips the 2-Step Verification challenge, so Roblox says to add passkeys only on devices you personally own.',
        source: ROBLOX_PASSKEY
      },
      {
        label: 'Enhanced Protection',
        value: 'An optional stricter mode: email and authenticator codes stop working for 2SV, and a passkey or hardware security key is required instead.',
        source: ROBLOX_ENHANCED
      },
      {
        label: 'Robux transfer limits',
        value: 'Sending needs Roblox Plus. Up to 500 Robux a day, or 5,000 with 2-Step Verification on and the account in good standing; Roblox says limits can change. Transfers are final.',
        source: ROBLOX_SEND_ROBUX
      },
      {
        label: 'Parent tools',
        value: 'A linked, age-checked parent account, or Parent mode on the child’s device with a 6-digit PIN.',
        source: ROBLOX_PARENT_LINK
      },
      {
        label: 'Lost Robux and items',
        value: 'Roblox does not guarantee a hacked account, its items or its Robux come back. In very limited cases it may restore inventory, and only if you contact it within 30 days.',
        source: ROBLOX_HACKED
      }
    ]
  },
  stepsHeading: 'Set up Roblox security in the right order',
  steps: [
    {
      title: 'Verify an email that belongs to you',
      body: 'Roblox will not turn on 2-Step Verification without a verified email, and that inbox is where password resets land. Use your own address or a parent’s; Roblox warns that someone else’s email on your account gets your reset link.'
    },
    {
      title: 'Switch on the authenticator app method',
      body: 'Open Settings, go to the Security tab, turn on the toggle for the authenticator app and follow the on-screen setup. Roblox names Google Authenticator, Microsoft Authenticator, Duo and Twilio Authy. From then on, password and email-code logins also ask for the app’s code.'
    },
    {
      title: 'Generate recovery codes and keep them off your phone',
      body: 'In the same tab, click Generate under recovery codes and enter your password. Roblox shows the codes one time only, so store them away from the phone that runs your authenticator.'
    },
    {
      title: 'Add a second way to prove it’s you',
      body: 'Add a phone number in Account Info if you are 13 or older, or a passkey on a device you own. If the authenticator goes missing, Roblox wants two different verification methods before it lets you back in.'
    },
    {
      title: 'Log out of shared and school computers',
      body: 'Anyone who sits down at a computer where you stayed logged in has your account. Log out when you play on a device that is not yours, and never type your login into a form inside an experience.'
    },
    {
      title: 'Write down what support will ask for',
      body: 'If you ever lose the account, Roblox asks for the first email added to it or the billing email from its very first payment. Note both now, while you can still look them up.'
    }
  ],
  benefitsHeading: 'What these settings protect on Roblox',
  benefits: [
    {
      title: 'A stolen password stops being enough',
      body: 'Someone who phished your password still needs a code. If a second-device approval prompt appears when you were not logging in, Roblox says to deny it and change your password.'
    },
    {
      title: 'Higher Robux transfer limits',
      body: 'Accounts in good standing with 2SV on can send ten times more Robux a day. Every transfer is final, so that room only makes sense on an account nobody else can get into.'
    },
    {
      title: 'Time to react to a takeover',
      body: 'Roblox can hold sensitive actions, like moving Robux, for several hours when they come from an unfamiliar session, and emails you. Answering “No, it’s not me” logs that session out.'
    },
    {
      title: 'Spending a parent can see',
      body: 'A linked parent account can view a child’s Robux balance, set a monthly spending limit and get spending notifications by email. Parent mode covers most settings, but not those real-time alerts.'
    }
  ],
  sections: [
    {
      id: 'which-2sv',
      heading: 'Which Roblox 2-Step Verification method to use',
      paragraphs: [
        'Roblox offers an authenticator app, email, and security keys. Its help page says you use one method at a time, with one exception it spells out: security keys need the authenticator app switched on too, as a way in if the key goes missing. Roblox recommends the authenticator app, and so do we, because the code lives on your phone instead of an inbox that can be phished. Email codes expire after 15 minutes.',
        'Passkeys work differently. A passkey replaces the password, and Roblox skips the 2SV challenge when you use one, because it already proves you hold the device. Great on your own phone, risky on a family tablet, since anyone who can unlock the device can get into the account.',
        'Enhanced Protection is the strict setting. It accepts only passkeys or hardware security keys for 2SV. To turn it on you need at least one passkey, a verified email, and either a verified phone number or backup codes. It makes the most sense on accounts holding valuable items.'
      ],
      links: [{ href: '/authenticator', label: 'Authenticator codes in LoginScout' }]
    },
    {
      id: 'lost-2sv',
      heading: 'Lost your phone? Roblox’s two-method recovery rule',
      paragraphs: [
        'This is the part most players skip. If 2-Step Verification is on and you lose your main method, Roblox needs two different verification methods in your account details before it lets you back in. Without enough backup methods, its help page says, you may be unable to regain access.',
        'Three options count: a phone number in Account Info (13 and over), a passkey in Account Info (any age), and backup codes from the Security tab (any age). Adding one takes a couple of minutes now. After you are locked out, it is too late.',
        'When Roblox asks you to approve a login from a second device, you can pick another way in: Email Me a Code if the account has a verified email, or a saved backup code. If neither works, contact Customer Support. Lost the codes but still logged in? Generate a fresh set, which also cancels any copy someone else has.'
      ],
      links: [{ href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }]
    },
    {
      id: 'no-email',
      heading: 'Getting back in with no email or phone on the account',
      paragraphs: [
        'Roblox’s password reset sends a link to your email or a 6-digit code to your phone. If the account has neither, Roblox says plainly that the reset feature cannot help. Your route is the support form at roblox.com/support, describing the login problem in detail. Every player has to verify ownership before Roblox resets anything.',
        'Two details carry the most weight: the first email address ever added to the account, and the billing email from its very first payment. They still count if a thief has changed the email since. If the account never had either, Roblox says it can explore other ways to verify you, and that no detail promises recovery.',
        'If the account was taken rather than forgotten, our recovery guide covers the full process, and the Robux side has its own post.'
      ],
      links: [
        { href: '/how-to-recover-a-hacked-roblox-account', label: 'How to recover a hacked Roblox account' },
        { href: '/blog/roblox-account-hacked-robux-spent', label: 'Roblox account hacked and Robux spent?' }
      ]
    },
    {
      id: 'parents',
      heading: 'Parent accounts, Parent mode, and the old account PIN',
      paragraphs: [
        'A linked parent account is the parent’s own Roblox account, connected from the child’s Settings, Parental Controls, Add parent. The parent must pass an age check showing they are 18 or older, by government ID, credit card or facial age estimate. Once linked, you manage settings from your own device and get emails about screen time, friends and spending.',
        'Parent mode needs no parent account. Your child taps Ask in Person and hands you the device, you verify you are an adult, and you create a 6-digit PIN for approving later requests. Roblox says it is still rolling out, so you may not see it yet.',
        'Control shifts as the child grows. From 13, they manage their own screen time limits and blocking, and spending limits stop applying. From 16, a linked parent only manages notifications, spending notifications and activity updates.',
        'Older guides tell parents to lock settings with an account PIN. Roblox’s current help center no longer has an article on that PIN, so do not plan around it. The PIN it documents today is the Parent mode one.'
      ],
      links: [{ href: '/how-to-make-a-roblox-account', label: 'How to make a Roblox account' }]
    },
    {
      id: 'scams',
      heading: 'Robux and Limited scams Roblox warns about',
      paragraphs: [
        'Roblox’s position is short: any offer of free Robux, subscriptions or valuable items is a scam, whether it comes from a player, a video, a website or a game. Making false purchase claims to get free Robux breaks the rules too, and can get the account deleted.'
      ],
      items: [
        {
          title: 'Deals outside Trade',
          body: 'Roblox says the only safe ways to swap items or Robux are the Trade feature and the Sell features. Lending your account, “you go first” deals and handing items to someone to sell for you are not, and Roblox cannot reverse them.'
        },
        {
          title: 'Trades you regret',
          body: 'Roblox will not reverse, refund or dispute a completed trade. Check every Limited and Limited U on both sides, and set the Trade Quality Filter (Privacy & content restrictions, Trading & inventory) to hide one-sided offers.'
        },
        {
          title: '“Send Robux to verify your account”',
          body: 'Robux transfers cannot be cancelled, and Roblox says it will never ask you to send Robux to another user to verify your account, or for any other reason.'
        },
        {
          title: 'Quick Login codes from strangers',
          body: 'Quick Login lets a signed-in device approve a new one with a one-time code. Only enter codes you requested. Entering someone else’s code gives their device full access to your account.'
        },
        {
          title: 'Login boxes inside games, and browser extensions',
          body: 'Only type your login on roblox.com or the official apps. Roblox makes no browser extensions, and after a hack it tells players to remove the ones they have.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free item scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Roblox vault card',
      paragraphs: [
        'A LoginScout card keeps the details Roblox support asks for, and the codes you need on a new device, in one place, encrypted on your device before it syncs.'
      ],
      items: [
        'Your username, the email on the account, and whether a phone number is verified.',
        'Which 2SV method is on, and which authenticator app holds it.',
        'The recovery codes from your last Generate. Replace the whole list whenever you make a new set.',
        'The first email ever used on the account and the billing email from its first payment.',
        'For a child’s account: whether a parent account is linked, and which parent email it uses.',
        'Your most valuable Limiteds, with serial numbers for any Limited U, so you can say exactly what went missing.'
      ]
    }
  ],
  hubLinksHeading: 'Every Roblox guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-roblox-account',
      label: 'How to make a Roblox account',
      body: 'Signing up on roblox.com or the app, with a parent email for younger players.'
    },
    {
      href: '/how-to-recover-a-hacked-roblox-account',
      label: 'Recover a hacked Roblox account',
      body: 'Password resets, support tickets and locking the account back down.'
    },
    {
      href: '/blog/roblox-account-hacked-robux-spent',
      label: 'Roblox account hacked and Robux spent',
      body: 'What support may restore, and the 30-day window to report.'
    },
    {
      href: '/roblox-username-generator',
      label: 'Roblox username generator',
      body: 'Name ideas to try before Roblox tells you one is taken.'
    },
    {
      href: '/guides/back-up-2fa-codes',
      label: 'Back up your 2FA codes',
      body: 'Where Roblox and other platforms keep backup codes, side by side.'
    }
  ],
  faqs: [
    {
      question: 'How do I turn on 2-Step Verification on Roblox?',
      answer: 'Verify an email on the account first. Then open Settings, go to the Security tab, turn on the toggle for the method you want and follow the on-screen steps. Roblox recommends the authenticator app.'
    },
    {
      question: 'Where do I find my Roblox backup codes?',
      answer: 'Roblox calls them recovery codes. Go to Settings, Security, click Generate under recovery codes and enter your password. They are shown once, each one works once, and a new set switches the old set off.'
    },
    {
      question: 'Why didn’t Roblox ask for my 2SV code when I used a passkey?',
      answer: 'A passkey login skips the 2-Step Verification challenge because it already proves you have your device. Logging in any other way still gets the usual 2SV check.'
    },
    {
      question: 'Will Roblox give back stolen Robux or Limiteds?',
      answer: 'Maybe, but Roblox does not guarantee it. In very limited cases it may restore lost inventory or its approximate value, and only if you contact it within 30 days of the compromise. Deals made outside the official trade and selling features cannot be reversed.'
    },
    {
      question: 'Can I recover my Roblox account without an email or phone number?',
      answer: 'Not with the password reset. Contact Customer Support through roblox.com/support. The first email added to the account, or the billing email from its first payment, helps prove it is yours.'
    },
    {
      question: 'Does Roblox still have an account PIN?',
      answer: 'Roblox’s current help center no longer documents the old settings PIN. The PIN it does document is the 6-digit code a parent creates in Parent mode to approve a child’s requests.'
    },
    {
      question: 'Can LoginScout recover a hacked Roblox account?',
      answer: 'No. Only Roblox Support can restore a Roblox account or its items. LoginScout keeps your recovery codes, first email and purchase details in one encrypted place, so they are ready when you fill in the support form.'
    }
  ],
  sources: [
    { label: 'Roblox Support: Add 2-Step Verification to your account', href: ROBLOX_2SV },
    { label: 'Roblox Support: Troubleshooting 2-Step Verification', href: ROBLOX_2SV_TROUBLE },
    { label: 'Roblox Support: Logging in with a passkey', href: ROBLOX_PASSKEY },
    { label: 'Roblox Support: Enhanced Protection', href: ROBLOX_ENHANCED },
    { label: 'Roblox Support: Keep your account safe', href: ROBLOX_SAFE },
    { label: 'Roblox Support: My account was hacked, what do I do?', href: ROBLOX_HACKED },
    { label: 'Roblox Support: I forgot my password', href: ROBLOX_FORGOT },
    { label: 'Roblox Support: Contact us', href: ROBLOX_CONTACT },
    { label: 'Roblox Support: Parents, how to link your account', href: ROBLOX_PARENT_LINK },
    { label: 'Roblox Support: Parental controls overview', href: ROBLOX_PARENTAL },
    { label: 'Roblox Support: Parental controls FAQ', href: ROBLOX_PARENTAL_FAQ },
    { label: 'Roblox Support: Free Robux or subscription generators', href: ROBLOX_FREE_ROBUX },
    { label: 'Roblox Support: Trading on Roblox', href: ROBLOX_TRADING },
    { label: 'Roblox Support: How to avoid trading scams', href: ROBLOX_TRADE_SCAMS },
    { label: 'Roblox Support: Sending and receiving Robux', href: ROBLOX_SEND_ROBUX },
    { label: 'Roblox Support: Delayed Actions', href: ROBLOX_DELAYED },
    { label: 'Roblox Support: Quick Login', href: ROBLOX_QUICK_LOGIN }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
  ]
});
