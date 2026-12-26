/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'league-of-legends-email-verification-required',
  title: 'League of Legends email verification required? Clear the pop-up',
  excerpt:
    'The League client will not let you past the verify email pop-up? Here is how to send the link, fix a wrong address, and what to do if that inbox is gone.',
  keyword: 'league of legends email verification required',
  date: '2026-12-26',
  tag: 'Guides',
  imageAlt: 'A League of Legends client pop-up asking the player to verify their email address, next to a short checklist',
  body: [
    {
      type: 'p',
      text: 'You open the League client to play a few games after work, and instead of the home screen you get a pop-up telling you to verify your email. On some accounts there is no X to close it. You cannot queue, you cannot browse the shop, you are just stuck looking at an email address you may not have opened since you made the account. Good news: this is one of the easier Riot prompts to clear, and the fix depends on one question. Is the email in that pop-up one you can still read?'
    },
    { type: 'h2', text: 'Why the client suddenly wants your email verified' },
    {
      type: 'p',
      text: 'Riot treats a verified email as a security step, not a formality. According to Riot Support, verifying lets you recover a forgotten password or username and helps block unauthorized changes to your email or password. Once it is verified, Riot also sends your account notifications and confirmations to that address.'
    },
    {
      type: 'p',
      text: 'Riot says email verification is becoming mandatory, rolling out region by region. On older versions of the pop-up you could dismiss it with the X and carry on. Where verification is mandatory, Riot says you will not be able to close the window until you click the link sent to your email. So if a friend in another region never saw the prompt and you are locked behind it, that is the rollout, not a bug on your account.'
    },
    {
      type: 'p',
      text: 'One thing it does not mean: that you were hacked. This is a general requirement. If you are also seeing password changes or emails you did not trigger, that is a different problem, covered further down.'
    },
    { type: 'h2', text: 'If the email in the pop-up is yours' },
    {
      type: 'p',
      text: 'Read the address at the top of the pop-up carefully. If it is an inbox you can open right now, this takes about a minute. These are the steps Riot Support lists for the in-client prompt:'
    },
    {
      type: 'ol',
      items: [
        'Click Send Email in the pop-up.',
        'Open your inbox and look for a message from Leagueoflegends@email.accounts.riotgames.com.',
        'Click the Verify email button inside that message.',
        'Go back to the client. After a few seconds the pop-up should show a green checkmark.',
        'Click Finish at the bottom of the pop-up. You are through.'
      ]
    },
    {
      type: 'p',
      text: 'If nothing shows up, check spam and junk first. Riot\'s own help pages point there when an account email goes missing, and tabs like Promotions or Updates are worth a look too. Then use Resend at the bottom of the pop-up. Send it once and give it a little time rather than spamming the button, so you know which email is the newest.'
    },
    {
      type: 'p',
      text: 'Riot\'s support articles on this flow are a few years old, so the exact button names in your client may read slightly differently. The shape is the same: send, open the email, click verify, come back for the checkmark.'
    },
    {
      type: 'tip',
      text: 'Before you click anything in an email, check the sender. Riot lists the domains it sends from, including riotgames.com and leagueoflegends.com and subdomains like email.accounts.riotgames.com. Riot also says it will never ask you to send your password or authentication codes.'
    },
    { type: 'h2', text: 'If the email in the pop-up is wrong' },
    {
      type: 'p',
      text: 'Maybe it has a typo from when you were twelve. Maybe it is an old school address that got shut off. If the address is wrong but you still know your password, Riot gives you a way to change it right in the pop-up:'
    },
    {
      type: 'ol',
      items: [
        'Click the Change your email link in the pop-up.',
        'Type the new email address into the top two boxes. They have to match.',
        'Type your account password into the bottom box, then submit.',
        'Check the new inbox for the verification email and click Verify email.',
        'Back in the client, wait for the green checkmark and click Finish. If nothing arrived, use Resend at the bottom of the pop-up.'
      ]
    },
    {
      type: 'p',
      text: 'Pick an address you plan to keep for years. This is the email Riot will use for password resets and security notices from now on, so a throwaway inbox here just sets up the next lockout.'
    },
    { type: 'h2', text: 'Verifying from the website instead' },
    {
      type: 'p',
      text: 'You do not have to do it inside the client. Riot\'s Email Verification FAQ describes a website route too. Sign in to your Riot account settings, find the Account Protection section, confirm the email address listed there is correct, and click Verify Now. Riot sends a link to that address, and clicking it completes the verification.'
    },
    {
      type: 'p',
      text: 'This route is handy if the client keeps glitching on the pop-up, or if you want to check which email is on the account before you launch the game. Account Protection is also where Riot shows the address its other security emails go to, so it is worth a look even if you never saw the prompt.'
    },
    {
      type: 'p',
      text: 'What Riot does not publish is how long a verification link stays valid. If an old link does nothing, do not keep clicking it. Request a fresh one from the pop-up or with Verify Now, and use the newest email.'
    },
    { type: 'h2', text: 'If you no longer have that email at all' },
    {
      type: 'p',
      text: 'This is the hard case. The pop-up wants you to click a link in an inbox you cannot open, and you are not sure you remember the password either. Riot Support lists "you no longer have access to your account\'s email address" as one of the situations its account recovery process covers, so the route is a support ticket, not the client.'
    },
    {
      type: 'ul',
      items: [
        'If you know your password, try the Change your email link first. Riot\'s steps only ask for the new address and your password.',
        'If that does not work, open a ticket with Riot Player Support and choose the account recovery option.',
        'When you submit without signing in, Riot says you must verify the email address on the ticket form first. Skip that and the reply can be delayed or lost.',
        'Use an email you will keep checking. Riot ties tickets to the address you submitted with, so replies will not show up anywhere else.'
      ]
    },
    {
      type: 'p',
      text: 'Riot also says account sharing is not permitted, and this prompt is one reason why. If someone else had your login, they could verify their own email on your account without asking you. If the address in the pop-up belongs to a person you never gave access to, or your password suddenly stopped working, treat it as a takeover and follow our guide to [recovering a hacked Riot account](/how-to-recover-a-hacked-riot-account). Our post on a [Riot account email changed without permission](/blog/riot-account-email-changed-without-permission) walks through that exact case.'
    },
    { type: 'h2', text: 'Stop this from happening on your next account' },
    {
      type: 'p',
      text: 'Almost every version of this lockout comes from the same thing: nobody remembers which email went on which account. Plenty of players have a main, an old account from years ago, and one on another region or for another Riot game. Each one can be tied to a different inbox.'
    },
    {
      type: 'ul',
      items: [
        'Write down which email is on each Riot account the day you make it. If you are starting fresh, our [League of Legends account guide](/how-to-make-a-league-of-legends-account) covers setup.',
        'Use a strong, unique password for each one. A [password generator](/password-generator) takes ten seconds.',
        'Turn on multi-factor authentication once your email is verified. If you hit trouble with those codes later, see [Riot verification code not received](/blog/riot-verification-code-not-received).',
        'Keep a short recovery note next to each login: the email, when you made the account, and anything Riot might ask about later.'
      ]
    },
    {
      type: 'p',
      text: 'That last part is what LoginScout is built for. It is a private vault for gaming logins that keeps your Riot, Steam, Epic, Discord and other accounts in one place, with 2FA codes and recovery notes, encrypted on your device. The next time a client asks which email you used, the answer is one search away. The Free plan holds 5 accounts, which covers most people\'s Riot accounts plus a few more. [Create a free vault](/signup) and add your League account while the right email is still fresh in your mind.'
    }
  ],
  faqs: [
    {
      question: 'Why does League of Legends say email verification is required?',
      answer:
        'Riot is making email verification mandatory, rolling out by region. A verified email lets you recover a forgotten password or username and helps block unauthorized email or password changes.'
    },
    {
      question: 'Can I close the League email verification pop-up and play anyway?',
      answer:
        'On older versions of the prompt you could close it with the X. Where verification is mandatory, Riot says the window will not close until you click the link in the verification email.'
    },
    {
      question: 'What email does the Riot verification link come from?',
      answer:
        'Riot Support says the in-client verification email comes from Leagueoflegends@email.accounts.riotgames.com. Check spam and junk if it is not in your inbox, then use Resend in the pop-up.'
    },
    {
      question: 'How do I change the email on my League account before verifying?',
      answer:
        'Click the Change your email link in the pop-up, type the new address in the top two boxes and your password in the bottom box, then submit. Verify the new address from the email Riot sends.'
    },
    {
      question: 'What if I cannot access the email on my Riot account?',
      answer:
        'Riot lists losing access to your account email as a case for its account recovery process, so open a ticket with Riot Player Support. If you submit without signing in, verify the email on the ticket form first so the reply reaches you.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' },
    { href: '/blog/riot-verification-code-not-received', label: 'Riot verification code not received' },
    { href: '/blog/riot-account-email-changed-without-permission', label: 'Riot email changed without permission' },
    { href: '/how-to-make-a-league-of-legends-account', label: 'Make a League of Legends account' }
  ]
};
