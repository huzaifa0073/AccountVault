/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-too-many-requests-error',
  title: 'Epic Games "too many requests" error: why waiting is the fix',
  excerpt:
    'Seeing "too many requests, please try again later" while recovering your Epic account? Here is what it means, what Epic says to do, and what makes it worse.',
  keyword: 'epic games too many requests please try again later',
  date: '2026-11-06',
  tag: 'Guides',
  imageAlt: 'An Epic Games account recovery screen showing a too many requests error',
  body: [
    {
      type: 'p',
      text: 'Your Epic account got taken, or you just forgot which email it is on. You fill in the recovery form, hit submit, and Epic Games throws back "too many requests, please try again later". So you try again. And again. Same message. Here is the part nobody wants to hear: every one of those extra attempts is working against you. This error is a timer, and the only thing that reliably clears it is time.'
    },
    {
      type: 'p',
      text: 'This guide explains what the error actually is, the few things Epic says are worth trying, and how to use the wait so your recovery goes through on the first real attempt.'
    },
    { type: 'h2', text: 'What "too many requests" actually means' },
    {
      type: 'p',
      text: 'Epic has a help article for exactly this message. It shows up when you try to recover your account or change your email address and too many attempts have been made in a short period of time. Epic describes it as a security measure to protect your account.'
    },
    {
      type: 'p',
      text: 'Think about why that exists. Someone who steals an account wants to change the email fast and lock you out. Someone trying to steal it back from you would love to hammer the recovery form until something sticks. A rate limit slows both of them down. Annoying when you are the real owner, but it is the same wall that stops a stranger from spamming requests on your account.'
    },
    {
      type: 'ul',
      items: [
        'It is not a ban. Nothing on your account has been suspended because of this message.',
        'It is not a verdict on your recovery. It says nothing about whether Epic will believe you own the account.',
        'It is temporary. Epic says it clears on its own.',
        'It is not something Epic Support can remove for you. Their own article says the support team cannot lift it.'
      ]
    },
    { type: 'h2', text: 'What Epic says to try' },
    {
      type: 'p',
      text: 'Epic lists a short set of options for this error. Go through them in this order, and do not repeat any of them more than once or twice.'
    },
    {
      type: 'ol',
      items: [
        'Open a private or incognito window and try the form or the email change once more.',
        'If that fails, try once from a different browser or a different device.',
        'If it still fails, stop. Epic suggests waiting about 24 hours before you retry.',
        'If you have sent several recovery requests recently, Epic says you may need to wait a few days before the form lets you through.'
      ]
    },
    {
      type: 'tip',
      text: 'Set a reminder for 24 hours from now and close the tab. Every retry during the wait is another request on the counter, which is the opposite of what you want.'
    },
    {
      type: 'p',
      text: 'If the problem is a sign in that keeps bouncing you back after the 2FA code, that is a different issue with a different fix. Our guide to the [Epic Games 2FA loop](/blog/epic-games-2fa-loop) covers cookies, cache and the Launcher.'
    },
    { type: 'h2', text: 'Things that make it worse' },
    {
      type: 'p',
      text: 'Most people who are stuck on this error for days are stuck because of what they did in the first hour. Avoid these.'
    },
    {
      type: 'ul',
      items: [
        'Submitting the recovery form over and over. Each one is a request, and recent recovery requests are exactly what Epic says can stretch the wait to a few days.',
        'Opening support tickets to chase it. Epic says support cannot lift this limit, so a ticket will not clear it.',
        'Using a "recovery service" or anyone on Discord who says they can skip the wait. Nobody outside Epic can, and handing your details to a stranger is how a second person ends up with your account.',
        'Switching between ten browsers and devices in a row. One incognito try and one different device is what Epic suggests. Past that you are just adding attempts.'
      ]
    },
    { type: 'h2', text: 'Use the wait to secure your email' },
    {
      type: 'p',
      text: 'The waiting period is not dead time. Epic\'s guidance for a compromised account starts with your email, not the Epic form. If someone got into your Epic account, there is a real chance they got in through your email, or that they will try to.'
    },
    {
      type: 'ol',
      items: [
        'Sign in to the email you think is on the Epic account and change its password to a new one you have never used anywhere. Our [password generator](/password-generator) makes one in your browser.',
        'Turn on two step verification for that email account.',
        'Check the email\'s forwarding rules and recovery details. Remove anything you did not add.',
        'Search the inbox for messages from Epic about password or email changes, and note the dates. Recovery forms go a lot better when you know what happened and when.'
      ]
    },
    {
      type: 'p',
      text: 'Epic also suggests trying the simple routes first if they still apply: a normal password reset if you still have the email on the account, or signing in with a console or other account you linked earlier. If one of those works, you may not need the recovery form at all. Our full walkthrough on [how to recover a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account) covers each route.'
    },
    { type: 'h2', text: 'When the form finally goes through' },
    {
      type: 'p',
      text: 'Once the limit clears, you want one clean submission. Get your details together before you open the page so you are not guessing and resubmitting.'
    },
    {
      type: 'ul',
      items: [
        'Use a new email address you control and check. Epic sends its response to the new email you give on the form, not to the old address on the account.',
        'Write down your recovery ID when you get it. Epic has a status page where you can look up the request with that ID.',
        'Give Epic up to 48 hours. Its help pages say you will hear back within 48 hours of the request, or be told if they need more time.',
        'Check spam before you assume nothing came.',
        'Do not send a second request or a ticket asking for an update. Epic says neither speeds things up.'
      ]
    },
    {
      type: 'p',
      text: 'If you instead see "It seems you have already started an account recovery request", that is a different message. It means an earlier request is still being reviewed. Epic\'s answer is the same as for the rate limit: wait for that one to finish instead of starting another.'
    },
    {
      type: 'p',
      text: 'If a request is denied, Epic lets you appeal through the status page. Its help page says that once 14 days or more have passed since the denial, you need to start a new recovery request instead.'
    },
    { type: 'h2', text: 'What Epic can and cannot give back' },
    {
      type: 'p',
      text: 'Set your expectations before you start. Getting control of the account back is what the recovery process is for. Compensation is not part of it: Epic says its support team cannot grant in game currency, cosmetics or similar items to players whose accounts were compromised. If you are worried about what happened to your locker, our post on a [Fortnite account hacked with skins gone](/blog/fortnite-account-hacked-skins-gone) goes through what to expect.'
    },
    { type: 'h2', text: 'Make sure you never need the form again' },
    {
      type: 'p',
      text: 'Once you are back in, lock it down so the next problem is a two minute fix instead of a week of waiting.'
    },
    {
      type: 'ol',
      items: [
        'Change the Epic password to a unique one.',
        'Turn on two factor authentication. Our guide to [enabling Fortnite 2FA](/guides/enable-fortnite-2fa) walks through the Epic settings.',
        'Save your 2FA backup codes somewhere you can find on a bad day.',
        'Write down the exact email on the account, any linked consoles, and the dates you made big changes.'
      ]
    },
    {
      type: 'p',
      text: 'That last step is the one people skip, and it is why recovery forms fail. LoginScout keeps each account as one card with the login, password, recovery email, backup codes and notes together, encrypted on your device. It is a [gaming password manager](/gaming-password-manager) built for exactly this kind of mess.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: '"Too many requests, please try again later" is a rate limit, not a ban. Try one incognito window and one other device, then stop and wait about 24 hours, or a few days if you sent several recovery requests. Support cannot lift it. Use the time to secure your email, then send one careful request to a new email you check, keep the recovery ID, and give it 48 hours. When you are back in, save every detail. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'How long does the Epic Games "too many requests" error last?',
      answer:
        'Epic suggests waiting about 24 hours before you try again. If you have sent several recovery requests recently, its help article says you may need to wait a few days. Retrying during the wait does not help.'
    },
    {
      question: 'Can Epic Games Support remove the too many requests limit?',
      answer:
        'No. Epic says its support team cannot lift this error and that it clears on its own. Sending tickets about it will not make it go away faster.'
    },
    {
      question: 'Does "too many requests" mean my Epic account is banned?',
      answer:
        'No. Epic describes it as a security measure that appears when too many attempts happen in a short period. It limits recovery and email change attempts for a while and says nothing about a ban.'
    },
    {
      question: 'Should I submit another Epic recovery request while I wait?',
      answer:
        'No. Extra recovery requests are what stretch the wait out, and Epic says new requests or status tickets do not speed anything up. Send one complete request once the limit clears and track it with your recovery ID.'
    },
    {
      question: 'Where does Epic send the answer to my recovery request?',
      answer:
        'To the new email address you entered on the recovery form, not the old email on the account. Epic says to expect a reply within 48 hours, so check that inbox and its spam folder.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic Games account' },
    { href: '/blog/epic-games-2fa-loop', label: 'Epic Games 2FA loop' },
    { href: '/guides/enable-fortnite-2fa', label: 'Enable Fortnite 2FA' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
