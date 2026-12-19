/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'fortnite-you-havent-signed-in-on-this-account-before-console',
  title: 'Fortnite "never logged into this account before" on console: fix',
  excerpt:
    'Fortnite on console says you have never signed in on this account before? Your stuff is not gone. Here is what Epic says it means and how to find the right account.',
  keyword: 'fortnite you have never logged into this account before console',
  date: '2026-12-19',
  tag: 'Guides',
  imageAlt: 'A console sign in screen next to a list of linked Epic Games accounts',
  body: [
    {
      type: 'p',
      text: 'You boot up Fortnite on your console, try to sign in, and the game tells you that you have never logged into this account before. Epic words it as "You haven\'t signed in on this account before". Before you panic about your locker: this error is almost always about which Epic account your console is linked to, not about a deleted account.'
    },
    {
      type: 'p',
      text: 'Your skins, V-Bucks and progress live on your Epic Games account. The PlayStation, Xbox or Nintendo account is just the door. This error means the door and the room do not match up. The fix is figuring out which Epic account your console actually points at, and that takes a browser and a few minutes.'
    },
    { type: 'h2', text: 'What the error actually means' },
    {
      type: 'p',
      text: 'According to Epic\'s own help article on this error, it shows up when your external account (PlayStation, Xbox or Nintendo) is not properly linked to your Epic Games account. In practice that lands you in one of three situations:'
    },
    {
      type: 'ul',
      items: [
        'Your console account is not linked to any Epic account at all, so there is nothing for the game to sign you into.',
        'Your console is linked, but to a different Epic account than the one you are trying to use. This is the most common one for anyone with an alt, a sibling\'s account or an old account from years ago.',
        'Your console is linked to an Epic account that Epic created automatically the first time you played without registering. That account has no email or display name yet, so it needs to be completed.'
      ]
    },
    {
      type: 'p',
      text: 'Each one has a different fix, so the first job is working out which one you are in.'
    },
    { type: 'h2', text: 'Step 1: check your Linked accounts page' },
    {
      type: 'p',
      text: 'Do this on a phone or PC browser, not on the console. Epic\'s help article starts here too.'
    },
    {
      type: 'ol',
      items: [
        'Go to the Epic Games website and sign in with the Epic account you think has your progress. Use the email and password, not a console sign in, so you know exactly which account you are on.',
        'Open your account settings and go to Linked accounts (sometimes shown as Connections).',
        'Look for your console. Is your PlayStation, Xbox or Nintendo account listed?'
      ]
    },
    {
      type: 'p',
      text: 'If your console is not listed, it is not linked to this account. You need to link it from that same page. If it is listed and you still get the error, you are most likely signing in on the console with a different Epic account than the one the console is linked to. Keep reading.'
    },
    {
      type: 'tip',
      text: 'Write down the email of the Epic account that holds your Fortnite progress before you change anything. Most linking messes start with "I think it was this email" and end with two half full lockers.'
    },
    { type: 'h2', text: 'Step 2: find which Epic account your console is tied to' },
    {
      type: 'p',
      text: 'When you suspect the console is linked somewhere else, you can ask Epic directly. Epic\'s support pages suggest opening the Epic sign in page in a private or incognito browser window, choosing the icon for your console, and signing in with your console login (your PSN, Xbox or Nintendo details). The Epic account you land on is the one your console is tied to.'
    },
    {
      type: 'p',
      text: 'The incognito window matters. If you use a normal tab where you are already signed in, you will just see your usual account and learn nothing.'
    },
    {
      type: 'p',
      text: 'Now compare. If the account you land on has your progress, great: that is your main, and you just need to sign in to Fortnite with it. If it is an empty account, or one you do not recognize, the console is linked to the wrong place.'
    },
    { type: 'h2', text: 'Step 3: complete an auto created account' },
    {
      type: 'p',
      text: 'If the console account is linked to an Epic account with no email or display name, Epic explains that this account was created automatically when you first played without registering. To fix the error, you complete that account. Epic\'s steps for upgrading a console account to a full Epic Games account look like this:'
    },
    {
      type: 'ol',
      items: [
        'In a browser, sign out of the Epic Games website if you are signed in, then click Sign In.',
        'Choose the icon for your console or platform. You will be sent to that platform\'s site to sign in with your console account.',
        'After you sign in, you are returned to the Epic Games website and asked to fill in the missing details. Complete all required fields.',
        'Use an email that is not already registered to another Epic Games account and that only you can access. It does not have to match the email on your console account.',
        'Epic sends a code to that email. Enter it and verify the email.',
        'Read the terms of service, tick the box and save your changes.'
      ]
    },
    {
      type: 'p',
      text: 'One catch Epic calls out: a Nintendo child account needs its own sign in details. If a parent signs in with their own Nintendo login, the parent\'s account opens instead of the child\'s.'
    },
    {
      type: 'p',
      text: 'Once that account has an email and password, save it right away. It is now a real account, and if you lose that email you are back to square one. Our guide to [enabling Fortnite 2FA](/guides/enable-fortnite-2fa) is the next thing to do on it.'
    },
    { type: 'h2', text: 'Level 1 and default skins? You are on the wrong account' },
    {
      type: 'p',
      text: 'A lot of people hit this error, tap through the prompts, and end up at level 1 with nothing in the locker. Epic has a help article for exactly this. When a console has no Epic account to use, the game asks you to sign in or create one. Choosing not to sign in creates a new Epic account with no data so you can keep playing. That empty account is almost certainly where you are now. Your real progress is still sitting on your original Epic account.'
    },
    {
      type: 'p',
      text: 'Epic\'s fix, in short, is to register that new empty account (give it an email and verify it), unlink the console from the empty account, then link the console to your original account. The next time you play on the console, your progress and purchases should be back.'
    },
    {
      type: 'p',
      text: 'Be careful with the unlink step. Epic limits how often you can link a different console account of the same type to one Epic account, and some changes only become possible once a year. We cover that restriction in detail in [how to unlink your Epic account from a console](/blog/how-to-unlink-epic-account-from-console). Read it before you click Unlink.'
    },
    { type: 'h2', text: 'When none of this works' },
    {
      type: 'ul',
      items: [
        'You checked every email you own and none of them has your progress. Try signing in on the Epic website with an external account you know is linked (Xbox, PlayStation, Nintendo, Steam). Epic notes you may simply be on a different account than you expected.',
        'Your console shows up on an account you never made, or your email was changed. That is a security problem, not a linking problem. Follow [how to recover a hacked Epic Games account](/how-to-recover-a-hacked-epic-games-account) first.',
        'You get stuck in endless security prompts while trying to sign in on the website. See our fix for the [Epic Games 2FA loop](/blog/epic-games-2fa-loop).',
        'You still cannot find the right account. Contact Epic Player Support with the console account details and any emails you might have used. Do not send your password to anyone, including people claiming to be support in DMs.'
      ]
    },
    { type: 'h2', text: 'Stop this from happening again' },
    {
      type: 'p',
      text: 'This error is a memory problem more than a tech problem. Somebody made an account on a console years ago, someone else linked a different one, and nobody wrote down which email went where. A few habits fix that for good:'
    },
    {
      type: 'ul',
      items: [
        'Keep one record per Epic account: the email, the display name, and which console accounts are linked to it.',
        'When you link or unlink a console, update that record the same minute.',
        'Turn on 2FA and keep the backup codes next to the login. Our [guide to backing up 2FA codes](/guides/back-up-2fa-codes) shows where to find them.',
        'Label alts clearly. If you run more than one, see how to [organize gaming alt accounts](/guides/organize-gaming-alt-accounts).'
      ]
    },
    {
      type: 'p',
      text: 'This is what we built LoginScout for. It is a [gaming password manager](/gaming-password-manager) where each account is a card with the login, password, recovery email, 2FA backup codes and notes, encrypted on your device. A note like "linked to PSN and Switch" on your Epic card answers this whole error in two seconds next time.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'The "haven\'t signed in on this account before" error on console means your console account is not properly linked to the Epic account you are trying to use. Check Linked accounts in a browser, find the account your console is really tied to with an incognito sign in, and complete it if Epic created it automatically. If you landed on level 1, your progress is on your original account, not gone. Then write down which account is linked where. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Did I lose my Fortnite skins if I see this error?',
      answer:
        'Almost certainly not. Epic stores your progress and purchases on your Epic Games account, not on the console account. The error means the console is pointing at a different Epic account, so finding and linking the right one brings them back.'
    },
    {
      question: 'Why did Fortnite create a new account on my console?',
      answer:
        'When a console has no Epic account linked, the game asks you to sign in or create one. If you choose not to sign in, Epic creates a new account with no data so you can keep playing. Your original account still exists.'
    },
    {
      question: 'How do I see which Epic account my PlayStation or Xbox is linked to?',
      answer:
        'Open the Epic sign in page in a private or incognito browser window, choose your console icon and sign in with your console login. The Epic account that opens is the one your console is linked to.'
    },
    {
      question: 'Does my Epic email have to match my console email?',
      answer:
        'No. Epic says the email you add when completing a console account does not need to match the console account email. It must be a valid email only you can access and not already used by another Epic Games account.'
    }
  ],
  related: [
    { href: '/blog/how-to-unlink-epic-account-from-console', label: 'How to unlink your Epic account from a console' },
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic Games account' },
    { href: '/guides/enable-fortnite-2fa', label: 'Enable Fortnite 2FA' },
    { href: '/how-to-make-a-fortnite-account', label: 'How to make a Fortnite account' }
  ]
};
