/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'how-to-unlink-ubisoft-account',
  title: 'How to unlink a Ubisoft account (and what you lose)',
  excerpt:
    'Unlinking Steam, PlayStation or Xbox from Ubisoft takes one click. Getting your games back can take a support ticket. Read this before you press Unlink.',
  keyword: 'how to unlink ubisoft account',
  date: '2026-11-21',
  tag: 'Guides',
  imageAlt: 'A Ubisoft account with Steam, PlayStation and Xbox tiles, one marked for unlinking',
  body: [
    {
      type: 'p',
      text: 'Want to know how to unlink a Ubisoft account from Steam, PlayStation, Xbox or Epic? The button itself is easy to find. The part nobody reads is the warning next to it: Ubisoft says unlinking can have a permanent impact on your games and subscriptions, and you can only ever link the same platform account back. Hit Unlink on the wrong tile and your Rainbow Six progress or your console purchases can end up out of reach.'
    },
    {
      type: 'p',
      text: 'This guide walks through the official steps, the platforms that work differently, and the checks to do first so unlinking fixes your problem instead of creating a new one.'
    },
    { type: 'h2', text: 'What unlinking actually does' },
    {
      type: 'p',
      text: 'A linked platform account is how Ubisoft knows that the PlayStation, Xbox or Steam profile you play on belongs to your Ubisoft account. That link is what powers crossplay, cross-progression and access to games you bought on that platform. When you remove it, Ubisoft is clear about the result:'
    },
    {
      type: 'ul',
      items: [
        'You lose access on your Ubisoft account to content you bought from that platform store, until you link it again.',
        'Linking and unlinking can have a permanent impact on your games because of crossplay and cross-progression, and on your subscriptions.',
        'To get that content back, you have to re-link the same platform account you had connected before.',
        'You cannot simply link a different PlayStation, Xbox or Steam account instead. Ubisoft asks you to contact support for that.'
      ]
    },
    {
      type: 'p',
      text: 'So think of the link as a one to one pairing. You can break it whenever you like, but the only thing you can pair back on your own is the original partner.'
    },
    {
      type: 'tip',
      text: 'Before you unlink anything, write down which platform account is linked right now: the exact PSN Online ID, Xbox gamertag, Steam account name or Epic display name. If you ever need to re-link or ask support for help, that is the first thing they will want.'
    },
    { type: 'h2', text: 'How to unlink a Ubisoft account, step by step' },
    {
      type: 'p',
      text: 'For most platforms, Ubisoft uses the same flow on its account website. Do this in a browser, not from inside a game.'
    },
    {
      type: 'ol',
      items: [
        'Sign in to your Ubisoft account and open the Account Information page.',
        'Go to the Linked accounts section.',
        'Find the tile for the platform you want to remove.',
        'Select Unlink on that tile.',
        'Read the pop up carefully, then follow its instructions to finish.'
      ]
    },
    {
      type: 'p',
      text: 'If you cannot sign in at all, unlinking is the wrong first move. Sort out access first. Our guides on a [Ubisoft account that was hacked and had its email changed](/blog/ubisoft-account-hacked-email-changed) and a [locked Ubisoft account](/blog/ubisoft-account-locked) cover that.'
    },
    { type: 'h2', text: 'Platforms that work differently' },
    {
      type: 'p',
      text: 'A few connections do not follow the standard Unlink button. Ubisoft lists these exceptions:'
    },
    {
      type: 'ul',
      items: [
        'Epic Games: you cannot do it yourself. Ubisoft asks you to contact its support to unlink an Epic Games account.',
        'Wii U: also handled by contacting Ubisoft, and Ubisoft warns that once you unlink a Wii U account you will not be able to link it back later.',
        'Twitch: you also need to disconnect the account on the Twitch side. If you unlink less than an hour after claiming Twitch Drops, Ubisoft says those drops may not show up on your Ubisoft account, so wait at least an hour after claiming.',
        'GeForce NOW and Blacknut: these are not in Linked accounts. You find them under Authorised applications and services, choose Manage, then Revoke access. For Blacknut, you also disconnect it from inside the Blacknut app.'
      ]
    },
    {
      type: 'p',
      text: 'The Wii U one is the trap. It is old hardware, so people clean it up without thinking, and that unlink is final.'
    },
    {
      type: 'p',
      text: 'If you are untangling Epic on the console side too, that is a separate system with its own rules. See [how to unlink an Epic account from a console](/blog/how-to-unlink-epic-account-from-console).'
    },
    { type: 'h2', text: 'Good reasons to unlink, and bad ones' },
    {
      type: 'p',
      text: 'Unlinking is the right tool for a small set of jobs. It is the wrong tool for most of the problems people try to fix with it.'
    },
    { type: 'h3', text: 'Usually a good reason' },
    {
      type: 'ul',
      items: [
        'You see a platform account on your Ubisoft account that you do not recognize. Treat that as a security problem: change your password, turn on 2-Step verification, then remove the link.',
        'A shared family console linked the wrong person, and the account that got linked is not yours.',
        'You no longer use a service like GeForce NOW and want to revoke its access.'
      ]
    },
    { type: 'h3', text: 'Usually a bad reason' },
    {
      type: 'ul',
      items: [
        'You want to swap to a different PSN, Xbox or Steam account. Unlinking will not let you link a new one yourself. You still need Ubisoft support, so contact them first and unlink only if they tell you to.',
        'Your progress is missing on one platform. Unlinking will not merge anything. It can make the missing content harder to reach, because purchases from that store drop off your Ubisoft account.',
        'A game says the profile is already linked to another user. That usually means your platform account is connected to a different Ubisoft account, often an old one you forgot about.'
      ]
    },
    { type: 'h2', text: 'If the platform is already linked to a different Ubisoft account' },
    {
      type: 'p',
      text: 'This is the most common reason people search for this. You try to link your console and get an error. According to Ubisoft, an error when linking often means that platform account is already linked to a different Ubisoft account.'
    },
    {
      type: 'ol',
      items: [
        'Think back to any older Ubisoft account: a school email, an old Uplay login, an account a sibling made on the console.',
        'Try signing in to it. If the password is gone, use the normal password reset on that email.',
        'Once you are in, check its Linked accounts section. If your platform is there, that explains the error.',
        'For Ubisoft games on PC Game Pass, Ubisoft says to unlink the Xbox account from the Ubisoft account it is on, then link the Ubisoft account you want to use.',
        'For any other case where you want the platform on a different Ubisoft account, contact Ubisoft support before you change anything.'
      ]
    },
    {
      type: 'p',
      text: 'This is where forgotten logins hurt. Plenty of players have two or three Ubisoft accounts from different eras and no idea which email each one uses. Our guide to [organizing gaming alt accounts](/guides/organize-gaming-alt-accounts) shows a simple way to keep them straight.'
    },
    { type: 'h2', text: 'Check this before you press Unlink' },
    {
      type: 'p',
      text: 'Two minutes here can save you a support ticket.'
    },
    {
      type: 'ol',
      items: [
        'Screenshot your Linked accounts section so you have a record of every platform and name.',
        'Note which games you bought on which store, especially anything with cross-progression.',
        'Check whether a subscription is tied to that platform, since Ubisoft says linking changes can affect subscriptions.',
        'Make sure you still have the password and 2FA for the platform account. If you ever need to re-link, you will have to sign in to it.',
        'If the platform is Epic or Wii U, stop and contact Ubisoft support instead.'
      ]
    },
    {
      type: 'p',
      text: 'Most of that list comes down to one thing: knowing exactly which account is linked to which. A spreadsheet works until the day you need it. LoginScout is a [password manager built for gaming accounts](/gaming-password-manager), where each login can carry its 2FA codes and a note like "linked to PSN, bought on PS5". If you use an authenticator app, it is also worth backing up those codes now with our guide to [backing up 2FA codes](/guides/back-up-2fa-codes).'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'To unlink a Ubisoft account, sign in on the Ubisoft website, go to Account Information, open Linked accounts and choose Unlink on the platform tile. Epic Games and Wii U need Ubisoft support, Twitch needs disconnecting on both sides, and GeForce NOW lives under Authorised applications and services. Remember that you can only re-link the same platform account later, and that store purchases drop off until you do. Keep a record of what is linked to what, and if you want that record encrypted and in one place, [create a free vault](/signup) for up to five accounts.'
    }
  ],
  faqs: [
    {
      question: 'Will I lose my games if I unlink my Ubisoft account?',
      answer:
        'Ubisoft says you will not be able to access content bought from that platform store while it is unlinked. To get it back, you re-link the same platform account. Ubisoft also warns that unlinking can permanently affect cross-progression and subscriptions, so check before you do it.'
    },
    {
      question: 'Can I link a different PSN or Xbox account after unlinking?',
      answer:
        'Not on your own. Ubisoft only lets you re-link the same platform account you had connected originally. To link a different one, you need to contact Ubisoft support.'
    },
    {
      question: 'How do I unlink my Epic Games account from Ubisoft?',
      answer:
        'There is no Unlink button for Epic Games. Ubisoft asks you to contact its support team to remove an Epic Games link.'
    },
    {
      question: 'Why does Ubisoft say my account is already linked?',
      answer:
        'Usually your platform account is linked to a different Ubisoft account, often an older one. Sign in to that account, check its Linked accounts section, and contact Ubisoft support if you need the platform moved.'
    },
    {
      question: 'Can I relink my Wii U after unlinking it?',
      answer:
        'No. Ubisoft says that once you unlink a Wii U account from your Ubisoft account, you will not be able to link it back later. Unlinking it also goes through Ubisoft support.'
    }
  ],
  related: [
    { href: '/blog/ubisoft-account-hacked-email-changed', label: 'Ubisoft account hacked and email changed' },
    { href: '/blog/ubisoft-account-locked', label: 'Ubisoft account locked' },
    { href: '/blog/how-to-unlink-epic-account-from-console', label: 'How to unlink an Epic account from a console' },
    { href: '/guides/organize-gaming-alt-accounts', label: 'Organize gaming alt accounts' }
  ]
};
