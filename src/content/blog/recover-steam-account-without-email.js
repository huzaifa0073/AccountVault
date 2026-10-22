/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'recover-steam-account-without-email',
  title: 'How to recover a Steam account without access to the email',
  excerpt:
    'Lost the email on your Steam account? You can still get back in. Here is the proof Steam Support asks for, and how to gather it before you open a ticket.',
  keyword: 'how to recover steam account without email',
  date: '2026-10-20',
  tag: 'Guides',
  imageAlt: 'A Steam sign in screen next to a stack of old purchase receipts used as proof of ownership',
  body: [
    {
      type: 'p',
      text: 'You want to recover your Steam account, but the email on it is gone. Maybe it was a school address that got shut down, a Hotmail you made at 12, or an inbox someone else took over. Every reset link and Steam Guard code goes to that dead address, so it feels like the account is lost for good. It usually is not. Doing it without the email just means you have to prove the account is yours another way.'
    },
    {
      type: 'p',
      text: 'This guide covers what Steam Support actually asks for, the order to try things in, and how to make sure you never end up here again. Everything below comes from Steam Support pages. No shortcuts, because there are none, and anyone offering one wants your account.'
    },
    { type: 'h2', text: 'First, try the routes that do not need the email' },
    {
      type: 'p',
      text: 'Before you open a ticket, spend two minutes on the self-service options. Steam Support says to try self recovery first, and some people get back in right here.'
    },
    {
      type: 'ol',
      items: [
        'Go to help.steampowered.com and choose "Help, I can\'t sign in". Type the address yourself. Never use a link from a DM, a Discord server or a search ad.',
        'Pick "I forgot my Steam Account name or password". Steam lets you search for the account by account name, email address or phone number.',
        'If you added a phone number to the account at some point, search with that. It can give you a way in that skips the dead inbox entirely.',
        'If you are still signed in anywhere (the Steam app on your phone, a laptop, a Steam Deck), check the account details page there. It shows the email on file, and it might not be the one you think.',
        'If you get stuck on a Steam Guard code instead of the password, check whether your account uses email codes or the mobile authenticator. Our guide on [Steam Guard not sending a code](/blog/steam-guard-not-sending-code) walks through that part.'
      ]
    },
    {
      type: 'tip',
      text: 'Before giving up on the old email, try to get back into it. Many email providers have their own recovery process for abandoned or locked inboxes. If you can revive the address, Steam recovery becomes a normal password reset.'
    },
    { type: 'h2', text: 'When self recovery fails: proving ownership to Steam Support' },
    {
      type: 'p',
      text: 'If none of that works, the self-service flow will offer to contact Steam Support. Steam Support says that if you cannot complete self recovery, they will verify the account is yours and recover it for you. Verification means proof. The stronger your proof, the smoother the ticket.'
    },
    {
      type: 'p',
      text: 'Steam Support\'s own recovery article lists the kinds of proof it accepts. The main ones are tied to how money or keys went into the account:'
    },
    {
      type: 'ul',
      items: [
        'A credit or debit card used on the account. Steam asks for the card type, the name on the card, the billing address and only the last four digits of the card number. Never send the full card number.',
        'PayPal. Steam asks for the full name and billing address on the PayPal account, plus the Invoice ID and Transaction ID for a Steam purchase. Both live in your PayPal activity.',
        'Your billing address, city and postal code from purchases on the account.',
        'Other payment methods, like paysafecard, iDEAL or Alipay, each have their own requirements, which can include screenshots or account statements.',
        'Retail activation keys, including physical retail CD keys and Culture Vouchers.'
      ]
    },
    { type: 'h3', text: 'If you used a physical CD key' },
    {
      type: 'p',
      text: 'Old boxed PC games are surprisingly good proof. For a game registered with a physical retail key, Steam Support asks you to write your support ticket number on the key card or sticker in permanent ink, then attach a photo or scan of it to the ticket. That proves you have the real key in your hand right now, not just a screenshot from somewhere.'
    },
    {
      type: 'p',
      text: 'One catch: Steam Support says it cannot help recover a damaged key and cannot issue a replacement. If the code is unreadable, lean on payment proof instead.'
    },
    { type: 'h3', text: 'Details that help even without receipts' },
    {
      type: 'p',
      text: 'Steam\'s support forms also ask for things only the real owner tends to know. Expect to be asked for the account username and the earliest email you remember using on it. If you cannot remember the account name, Steam\'s form suggests trying to remember the persona name (your display name) instead. Write down every old email address you have ever used. One of them is probably the original.'
    },
    { type: 'h2', text: 'How to gather your proof before opening the ticket' },
    {
      type: 'p',
      text: 'The ticket goes better when you have everything ready in one go. Spend 15 minutes digging first:'
    },
    {
      type: 'ol',
      items: [
        'Search every inbox you still own for "Steam", "Valve" and "steampowered". Old receipts, wallet top ups and "thank you for your purchase" emails tell you which address was used and give you purchase details.',
        'Open your bank or card statements and look for Steam charges. Note which card it was and the billing address you had then.',
        'If you ever paid with PayPal, open your PayPal activity, find a Steam purchase and copy the Invoice ID and Transaction ID.',
        'Check your shelves for boxed PC games with Steam keys. Even a single old key card can be enough.',
        'List the account name (the one you type to sign in, not your display name), any display names you have used, and the rough year you made the account.',
        'Note any phone number that might have been on the account.'
      ]
    },
    {
      type: 'p',
      text: 'Then submit one clear ticket with all of it. Reply inside the same ticket if Steam asks for more, rather than opening new ones.'
    },
    { type: 'h2', text: 'If someone else changed the email' },
    {
      type: 'p',
      text: 'There is a big difference between "I lost my old email" and "someone changed my email". If your account was taken over, use the stolen account option in Steam Support instead, and follow our full guide on [how to recover a hacked Steam account](/how-to-recover-a-hacked-steam-account).'
    },
    {
      type: 'p',
      text: 'Steam Support points out that Steam accounts are commonly compromised after the email tied to them is compromised. So before you recover Steam, secure your own email first: change its password, turn on two-step verification, and scan your PC for malware. Otherwise the attacker can walk straight back in.'
    },
    {
      type: 'ul',
      items: [
        'Steam Support staff will never ask for your password. Anyone who does is not Steam.',
        'Nobody on Discord, Telegram or YouTube can recover a Steam account for you. "Recovery services" are a second scam aimed at people who just got scammed.',
        'Only enter your login on steampowered.com or steamcommunity.com, and check the address bar every time.'
      ]
    },
    { type: 'h2', text: 'What to do the moment you are back in' },
    {
      type: 'p',
      text: 'Getting back in is half the job. The other half is making sure a dead inbox can never lock you out again.'
    },
    {
      type: 'ol',
      items: [
        'Change the email on the account to an address you actually check and fully control.',
        'Set a new, unique password. Our free [password generator](/password-generator) makes one in your browser.',
        'Add the Steam Guard Mobile Authenticator in the Steam app on your phone, then save the recovery code it shows you somewhere safe. If you ever lose that phone, read our guide to a [lost Steam Guard authenticator](/lost-steam-guard-authenticator).',
        'Add a phone number to the account if you have not, so you have a second way to prove it is you.',
        'Write down the account name, the email on file, and the proof you used this time. Future you will need it.'
      ]
    },
    { type: 'h2', text: 'Never get locked out like this again' },
    {
      type: 'p',
      text: 'Almost every "lost my email" story starts the same way: the account was made years ago, the details lived in someone\'s head, and nobody wrote down which email or which card was used. The fix is boring and it works. Keep one record per account with the login name, email, password, 2FA method, recovery codes and a short note about how you would prove ownership.'
    },
    {
      type: 'p',
      text: 'That is what LoginScout is built for. Each account is a card with the platform, login, password, recovery email, authenticator code and notes, encrypted on your device. It is a [gaming password manager](/gaming-password-manager), so your Steam card sits next to your Epic, Riot and Discord logins instead of buried in a browser list.'
    },
    {
      type: 'p',
      text: 'If you just survived a Steam recovery, now is the best time to set that up. You can [create a free vault](/signup) for up to five accounts and put your Steam login and recovery code in it before you forget where you wrote them.'
    }
  ],
  faqs: [
    {
      question: 'Can I recover my Steam account without my email?',
      answer:
        'Yes, in most cases. If self recovery fails, Steam Support verifies ownership in other ways, such as details of a card or PayPal payment used on the account, billing address, or a photo of a retail CD key registered to it.'
    },
    {
      question: 'Can I recover my Steam account with just my phone number?',
      answer:
        'Steam lets you search for your account by phone number in the "I forgot my Steam Account name or password" flow. If a phone number is on the account, that can be a way back in without the old email.'
    },
    {
      question: 'What if I never bought anything on my Steam account?',
      answer:
        'Without purchases or keys, proof is harder. Give Steam Support everything else you know, like the account name, display names and the earliest email you remember, and be honest that there are no purchases. Support decides each case.'
    },
    {
      question: 'Should I send my full card number to Steam Support?',
      answer:
        'No. Steam Support asks only for the last four digits of the card number, along with the card type, name on the card and billing address. Anyone asking for the full number or your password is not Steam.'
    },
    {
      question: 'How do I change the email on my Steam account once I am back in?',
      answer:
        'Steam Support has a "Change my email address" option in its help site. Move the account to an email you control, then save the new address with your login so you know which one is on file.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-steam-account', label: 'Recover a hacked Steam account' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' },
    { href: '/blog/steam-guard-not-sending-code', label: 'Steam Guard not sending a code?' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' }
  ]
};
