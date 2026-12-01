/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'blocked-from-making-purchases-epic-games',
  title: 'Blocked from making purchases on Epic Games? What to do',
  excerpt:
    'Epic says most purchase blocks clear on their own in about 24 hours. Here is what triggers them, what to check while you wait, and when to contact support.',
  keyword: 'blocked from making purchases on epic games',
  date: '2026-12-01',
  tag: 'Guides',
  imageAlt: 'An Epic Games checkout screen showing that purchases are blocked on the account',
  body: [
    {
      type: 'p',
      text: 'You hit buy on a skin bundle, the card gets rejected, you try again, then again with a different card. Suddenly Epic tells you that you are blocked from making purchases on Epic Games. It feels like a ban. In most cases it is not. It is a short security hold, and the fix Epic gives is mostly patience.'
    },
    {
      type: 'p',
      text: 'This guide covers what Epic says causes the block, the one official fix, what to check while you wait, and the few things that make it worse.'
    },
    { type: 'h2', text: 'Why Epic blocks purchases on an account' },
    {
      type: 'p',
      text: 'Epic describes purchase blocks as a security measure. According to its billing help pages, they are triggered by things like multiple failed purchase attempts or unusual purchasing activity on the account. Blocks can also follow chargebacks or other fraud related activity Epic detects.'
    },
    {
      type: 'p',
      text: 'The most common real world version is the first one. A card gets declined (wrong billing address, not enough funds, the bank flags it), the player retries a few times in a row, maybe swaps cards, and the pattern starts looking like someone testing stolen cards. The system does not know it is you. It just sees a burst of failed payments and pauses checkout.'
    },
    {
      type: 'ul',
      items: [
        'Several declined payments in a short time, often from retrying the same card.',
        'Unusual purchasing activity, like a sudden change in what or how the account buys.',
        'Chargebacks or other fraud signals Epic detects on the account.',
        'Parental controls with a spending limit, which block anything over that limit.'
      ]
    },
    { type: 'h2', text: 'The official fix: wait 24 hours' },
    {
      type: 'p',
      text: 'This is the part nobody wants to hear. Epic says that in most cases waiting 24 hours resolves the block. Temporary blocks expire automatically, and Epic Games Support cannot remove a purchase block early. Opening a ticket in the first hour will not speed anything up.'
    },
    {
      type: 'p',
      text: 'What actually helps is not touching checkout during that window. Every new failed attempt is more of the exact activity that caused the block in the first place.'
    },
    {
      type: 'tip',
      text: 'Stop retrying the purchase right now. Set a reminder for 24 hours from your last attempt, fix your payment details in the meantime, and try once when the reminder goes off.'
    },
    { type: 'h2', text: 'What to check while you wait' },
    {
      type: 'p',
      text: 'Epic lists a few things to confirm so the next attempt actually goes through. Use the waiting time to work through them:'
    },
    {
      type: 'ol',
      items: [
        'Check that the billing address and payment details on the account are correct, letter for letter.',
        'Make sure the payment method is active and has enough funds for the purchase.',
        'Check that your Epic account country matches where you are and the country of your payment method.',
        'Contact your bank or payment provider and ask whether they have placed any restriction on the card or account. Banks sometimes block game store charges on their side.',
        'Look in your email for a message from Epic Games. For blocks tied to chargebacks or fraud related activity, Epic says it sends an email with the details.'
      ]
    },
    {
      type: 'p',
      text: 'If the message you saw says the transaction was declined rather than blocked, that is a slightly different problem. A decline is usually the payment method or the bank saying no. A block is Epic pausing purchases on the account. Fixing the decline cause still matters, because it is what leads to a block if you keep retrying.'
    },
    { type: 'h2', text: 'Other reasons you cannot buy on Epic' },
    { type: 'h3', text: 'Parental controls and spending limits' },
    {
      type: 'p',
      text: 'If parental controls are set on the account with a spending limit, Epic blocks purchases that go over that limit. This one will not clear after 24 hours, because it is working as intended. The parent or guardian who set up the controls has to change the limit.'
    },
    { type: 'h3', text: 'Cabined accounts for younger players' },
    {
      type: 'p',
      text: 'Players under 13, or under the age of digital consent in their country, may have what Epic calls a Cabined Account. Cabined Accounts cannot buy or download new games in the Epic Games Store until a parent or guardian gives permission. Epic sends the parent an email titled "Your Child Created an Epic Games Account" to finish setup.'
    },
    { type: 'h3', text: 'Restricted regions' },
    {
      type: 'p',
      text: 'Epic does not allow purchases in regions where export control laws and sanctions prohibit it. Epic keeps a help article listing those regions. Do not try to work around this with a different country setting. A mismatch between account country and payment method is one of the things that causes failed payments to begin with.'
    },
    { type: 'h2', text: 'If you did not make those purchase attempts' },
    {
      type: 'p',
      text: 'Here is the case worth taking seriously. If you were not the one trying to buy things, a block might be the first sign someone else is in your account. Failed purchases from a stranger trying cards, or charges you do not recognize, point that way.'
    },
    {
      type: 'ul',
      items: [
        'Change your Epic password right away, and make it unique. A fresh one from the [password generator](/password-generator) is the easy route.',
        'Turn on two-factor authentication. Epic recommends it as one of the main ways to avoid being flagged for suspicious purchasing.',
        'Check the email address on the account. If it was changed, follow our guide to [recover a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account).',
        'Secure the email inbox itself, since whoever controls it can reset the Epic password.'
      ]
    },
    { type: 'h2', text: 'What not to do while you are blocked' },
    {
      type: 'ul',
      items: [
        'Do not keep retrying the purchase with card after card. It feeds the same pattern that caused the block.',
        'Do not buy V-Bucks or items from third party sellers or websites. Epic tells players to avoid them, and they are a common path to scams and fraud flags.',
        'Do not hand your login to anyone who claims they can lift the block for you. Epic Support itself cannot remove a temporary block early, so nobody else can either.',
        'Do not use a card that is not yours. Epic says to only use payment methods that belong to you and that you are allowed to use.'
      ]
    },
    { type: 'h2', text: 'When to contact Epic Games Support' },
    {
      type: 'p',
      text: 'If you have waited the full 24 hours, fixed your payment details, and you are still blocked, Epic says to contact Epic Games Support. Do it from the official Epic help site, signed in to the right account. Have the account email and the details of the failed purchases ready.'
    },
    {
      type: 'p',
      text: 'This is where a lot of players get stuck on a basic question: which email is this account even on? If you have an old Fortnite account, an alt, and a main, support will ask about the specific one. Knowing the exact login email, which payment method is attached, and how 2FA is set up makes that conversation much shorter.'
    },
    { type: 'h2', text: 'How to avoid getting flagged again' },
    {
      type: 'p',
      text: 'Epic has a short list of things that keep an account from being flagged for suspicious purchasing activity. None of them are complicated:'
    },
    {
      type: 'ol',
      items: [
        'Turn on two-factor authentication on the Epic account.',
        'Keep your billing address and payment details accurate.',
        'Use only payment methods that belong to you.',
        'Buy V-Bucks and content only through Epic or official stores, never third party sellers.',
        'If a payment fails, stop and fix the cause before trying again instead of hammering the buy button.'
      ]
    },
    {
      type: 'p',
      text: 'The 2FA step is where people later lock themselves out, so save your backup codes the moment you turn it on. Our guide on how to [back up your 2FA codes](/guides/back-up-2fa-codes) walks through it.'
    },
    {
      type: 'p',
      text: 'If you want one place for every Epic login, alt and recovery note, that is what LoginScout does. It is a [gaming password manager](/gaming-password-manager) that keeps your logins, 2FA codes and recovery notes encrypted on your device. The free plan holds 5 accounts, which covers most players. [Create your free vault](/signup) and the next time support asks which email an account is on, you will have the answer in seconds.'
    }
  ],
  faqs: [
    {
      question: 'How long does an Epic Games purchase block last?',
      answer:
        'Epic says that in most cases waiting 24 hours resolves a purchase block, and temporary blocks expire automatically. If you are still blocked after 24 hours, Epic says to contact Epic Games Support.'
    },
    {
      question: 'Can Epic Games Support remove a purchase block early?',
      answer:
        'No. Epic states that temporary blocks expire on their own and that Epic Games Support cannot remove purchase blocks early. Use the waiting time to fix your billing details instead.'
    },
    {
      question: 'Why was I blocked from making purchases on Epic Games?',
      answer:
        'Epic says blocks are a security measure triggered by things like multiple failed purchase attempts or unusual purchasing activity. Chargebacks, fraud related activity and parental spending limits can also stop purchases.'
    },
    {
      question: 'Will retrying with another card get me unblocked faster?',
      answer:
        'No, and it can make things worse. Repeated failed attempts are one of the triggers Epic lists, so stop trying, fix the payment details, and try once after the 24 hour wait.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic Games account' },
    { href: '/blog/epic-games-account-temporarily-locked', label: 'Epic Games account temporarily locked' },
    { href: '/blog/epic-games-too-many-requests-error', label: 'Epic Games too many requests error' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
