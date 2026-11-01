import { defineGameHub } from '../define.js';

const LOL_SERVERS = 'https://support.riotgames.com/en-us/league-of-legends/account/league-of-legends-regional-servers';
const LOL_TRANSFER = 'https://support.riotgames.com/en-us/league-of-legends/account/account-transfer-faq';
const LOL_CURRENCY = 'https://support.riotgames.com/en-us/league-of-legends/rewards/reward-bexp-system-breakdown';
const LOL_PHISHING = 'https://support.riotgames.com/en-us/league-of-legends/account/phishing-don-t-take-the-bait';
const LOL_EMAILS = 'https://support.riotgames.com/en-us/league-of-legends/account/emails-from-riot-games';
const LOL_EMAIL_VERIFY = 'https://support.riotgames.com/en-us/league-of-legends/account/email-verification-faq';
const LOL_PENALTY_FAQ = 'https://www.leagueoflegends.com/en-us/news/dev/account-penalties-and-enforcement-faq/';
const LOL_BOOSTING = 'https://support.riotgames.com/en-us/league-of-legends/penalties/mmr-elo-boosting-rank-manipulation';
const LOL_DELETION = 'https://support.riotgames.com/en-us/league-of-legends/account/account-deactivation-and-deletion-faq';
const RIOT_NAMES_FAQ = 'https://support.riotgames.com/en-us/league-of-legends/account/riot-account-names-faq';
const RIOT_ID_CHANGE = 'https://support.riotgames.com/en-us/riot/account/changing-your-riot-id';
const RIOT_MFA_FAQ = 'https://support.riotgames.com/en-us/riot/account/multi-factor-authentication-how-to-faq';
const RIOT_MFA_REWARDS =
  'https://support.riotgames.com/en-us/riot/rewards/multi-factor-authentication-in-game-rewards';
const RIOT_TOURNAMENT_SMS = 'https://support.riotgames.com/en-us/riot/events/riot-tournament-modes-sms-verification';
const RIOT_CHARGEBACKS = 'https://support.riotgames.com/en-us/riot/billing/chargebacks';
const RIOT_PREPAID = 'https://support.riotgames.com/en-us/riot/store/prepaid-cards-cash-codes-content-codes';
const RIOT_PROTECTING = 'https://support.riotgames.com/en-us/riot/account/protecting-your-account';
const RIOT_UNUSUAL = 'https://support.riotgames.com/en-us/riot/account/unusual-login-activity';
const RIOT_RECOVER = 'https://support.riotgames.com/en-us/riot/account/recover-your-account';
const RIOT_LOCKED_OUT = 'https://support.riotgames.com/en-us/riot/account/help-i-m-locked-out-of-my-account';
const RIOT_TERMS = 'https://www.riotgames.com/en/terms-of-service';

export default defineGameHub({
  path: '/games/league-of-legends',
  game: 'League of Legends',
  publisher: 'Riot Games',
  reviewed: '2026-11-01',
  kicker: 'League of Legends account security',
  title: 'League of Legends account security: regions, RP, ranked rules and Riot support',
  metaTitle: 'League of Legends Account Security: RP, Ranked & Recovery',
  description:
    'Keep your League account safe: region transfers and hijacks, free-RP scams, Riot’s sharing and boosting rules, Riot ID changes and the proof support asks for.',
  cardBlurb: 'Region transfers, free-RP scams, sharing and boosting rules, Riot ID changes and support proof.',
  lede:
    'Years of champions, skins and Honor sit on your League account, and the same Riot login opens Valorant and TFT. League adds risks of its own: a region your account is tied to, RP that scammers promise for free, and ranked rules that now punish shared accounts. Here is what Riot’s support pages and dev posts say, in plain words.',
  facts: {
    heading: 'League account facts at a glance',
    intro: 'Every row links to the Riot Games or League of Legends page behind it.',
    rows: [
      {
        label: 'Region',
        value: 'Each Riot Account is linked to one League region and cannot log in to another region’s website or client.',
        source: LOL_SERVERS
      },
      {
        label: 'Region transfer',
        value: '2600 RP one way, with a 90-day cooldown. Riot cannot reverse or refund an accidental transfer.',
        source: LOL_TRANSFER
      },
      {
        label: 'Hijacked transfer',
        value: 'If a thief moved your account, Riot puts it back in your original region and you do not pay.',
        source: LOL_TRANSFER
      },
      {
        label: 'RP and Blue Essence',
        value: 'RP only comes from a store purchase or a gift from a friend. Blue Essence is earned, mostly through the Battle Pass.',
        source: LOL_CURRENCY
      },
      {
        label: 'Account sharing',
        value: 'Penalized since Patch 25.18 (September 9, 2025). Sharing tied to boosting means a suspension, reverted gains and lost Ranked Rewards.',
        source: LOL_PENALTY_FAQ
      },
      {
        label: 'Penalty linking',
        value: 'Since Patch 25.23 (November 19, 2025), penalties apply across every account Riot is confident belongs to you.',
        source: LOL_PENALTY_FAQ
      },
      {
        label: 'Riot ID changes',
        value: 'Free once every 90 days. Riot offers no paid Riot ID changes.',
        source: RIOT_ID_CHANGE
      },
      {
        label: 'MFA reward',
        value: 'The Taliyah “Very Cool” emote, the first time you enable MFA with Riot Mobile.',
        source: RIOT_MFA_REWARDS
      },
      {
        label: 'Clash',
        value: 'SMS verification on a mobile number, one Riot account per number, and your highest-ranked account must be Honor level 2.',
        source: RIOT_TOURNAMENT_SMS
      },
      {
        label: 'Reversed RP payments',
        value: 'A chargeback suspends the Riot Account until it is repaid. Several on one account can lead to a permanent ban.',
        source: RIOT_CHARGEBACKS
      }
    ]
  },
  stepsHeading: 'Lock down your League account in one sitting',
  steps: [
    {
      title: 'Verify the account email',
      body: 'Riot says a verified email stops anyone changing your password or email without confirming it from that inbox, and MFA needs it. Mandatory email verification is rolling out by region, with instructions in the client.'
    },
    {
      title: 'Turn on MFA and add Riot Mobile',
      body: 'Enable email MFA on the Multi-Factor Authentication card at account.riotgames.com, then activate Riot Mobile. New sign-ins then need a code a thief does not have, and the first Riot Mobile setup unlocks the Taliyah emote.'
    },
    {
      title: 'Sign in through Riot, never through a link',
      body: 'Riot’s only sign-in site is authenticate.riotgames.com. Free RP pages, “account review” forms and DMs that want your login are phishing, however official they look.'
    },
    {
      title: 'Lock your PC when you walk away',
      body: 'Riot will not undo or refund a region transfer someone else clicked on your logged-in computer. Sign out or lock the screen at LAN events, internet cafes and shared PCs.'
    },
    {
      title: 'Keep your proof of ownership',
      body: 'Save a few RP receipts, your signup email, and roughly when and where you created the account. Riot transaction IDs typically start with L, A or B.'
    },
    {
      title: 'Keep the login to yourself',
      body: 'Sharing is penalized, and penalties now follow you across every account Riot links to you. A friend playing ranked on your account can cost you that season’s rewards.'
    }
  ],
  benefitsHeading: 'What sits on a League login',
  benefits: [
    {
      title: 'Champions, skins and loot',
      body: 'Champions, skins, emotes, Hextech Crafting inventory, Blue Essence and RP all travel with the account, which means they leave with a thief too.'
    },
    {
      title: 'Honor and Ranked Rewards',
      body: 'Both depend on how the account was played. Riot lowers Honor and withholds a season’s Ranked Rewards when boosting is involved.'
    },
    {
      title: 'Your other Riot games',
      body: 'Riot’s deletion FAQ warns that removing your League account can also take your Valorant, Wild Rift and Legends of Runeterra accounts with it.'
    },
    {
      title: 'Your Clash phone number',
      body: 'Clash and Premier share one phone number per Riot account. Put it on your main, because moving it to another account means a six-month wait.'
    }
  ],
  sections: [
    {
      id: 'regions',
      heading: 'Your League region, transfers and the hijack trap',
      paragraphs: [
        'League runs more than a dozen regional servers, from North America and Europe West to Japan, Taiwan and the Middle East, and your account belongs to one of them. Before a username or password recovery, Riot suggests confirming which server the account is on, since an account cannot sign in on another region’s site or client.',
        'Moving costs 2600 RP one way, bought from the account button next to Purchase RP in the store. Free transfer tokens only appear during Riot promotions and vanish when they end. Each transfer starts a 90-day cooldown, and Riot will not reverse or refund an accidental one, even when a friend pressed the button.',
        'Theft is the exception: if a hijacker moved your account, Riot restores it to your previous region at no cost. A transfer keeps champions, skins, Blue Essence, leftover RP, Honor level, Riot ID and a globally unique username, but you replay ranked placements on the new server. Accounts with a very large RP balance get a short manual review first, which Riot says protects them from malicious transfers.'
      ]
    },
    {
      id: 'rp-be',
      heading: 'RP, Blue Essence and the free-RP lie',
      paragraphs: [
        'RP is League’s paid currency: Riot says it only comes from buying it in the store or receiving it as a gift from a friend. Blue Essence is the earned one, mostly from Battle Pass progress, and you spend it crafting or buying champions.',
        'That makes every free RP offer a lie. Riot’s phishing page describes the script: someone claims to work at Riot, or promises RP to a “nice player”, then asks for your credentials. Riot also warns against sites selling low-cost RP packages. The official routes are the in-game store and prepaid cards from real shops, redeemed in the store under Account, then Redeem Codes.',
        'Cheap RP has a second trap. When a payment for RP is reversed, Riot suspends the Riot Account until it is repaid. A reversed gift suspends both the sender and the receiver, and several chargebacks give Riot the right to ban the account permanently.'
      ],
      links: [{ href: '/gaming-gift-card-scams', label: 'Gift card and free skin scams' }]
    },
    {
      id: 'ranked-sharing',
      heading: 'Account sharing, boosting and ranked integrity',
      paragraphs: [
        'Riot’s Terms of Service forbid sharing your account or login with anyone, and forbid selling or transferring it. Since Patch 25.18 on September 9, 2025, Riot actively penalizes account sharing, purchased and botted accounts, and boosting in League.',
        'Riot’s FAQ draws the line at ranked. Lending your account for one normal game or a game of TFT will likely go unpunished, though it still breaks the rules. Sharing Riot can tie to boosting or ranked manipulation brings a suspension, reverted gains and lost Ranked Rewards, however rarely it happened. Riot’s boosting page adds that any ranked game played by someone other than the account’s creator may count as boosting, that both players are punished, and that repeat offenders are banned permanently.',
        'Since Patch 25.23 on November 19, 2025, queue delays, suspensions, bans and chat restrictions apply across every account Riot is confident is yours. A second account is still allowed, Riot says, if you created and leveled it yourself, play placements honestly, never share it and never use it to manipulate ranked. Bought accounts are almost certain to be banned.'
      ],
      links: [{ href: '/guides/organize-gaming-alt-accounts', label: 'How to organize gaming alt accounts' }]
    },
    {
      id: 'riot-id',
      heading: 'Riot ID name changes in League',
      paragraphs: [
        'League now shows your Riot ID, which replaced Summoner Names: a game name of 3 to 16 characters plus a tagline of 3 to 5. In the client, open the Shop, click Account, choose the Riot ID Change offer and finish on account.riotgames.com. Changes are free every 90 days with no paid option, though Player Support can help sooner if a recent name is attracting harassment.',
        'For security, remember that your Riot ID is not your login: the username you sign in with stays private and cannot be changed. Once you swap away from a default region tagline such as NA1 or EUW, you cannot go back to a region code. A Riot ID change you did not make is a sign someone else is in the account. Riot also blocks the word Riot in player names and can rename accounts that impersonate esports pros, worth remembering when a “Riot” profile messages you.'
      ]
    },
    {
      id: 'phishing',
      heading: 'Phishing that pretends to be Riot or “account verification”',
      paragraphs: [
        'The classic League scam is a message from “Riot staff” saying they found a problem with your account and need your details to fix it. Riot says no staff member will ever request your information or contact you directly through the client, the game or a social network. When Riot needs you, it emails the address on your account.',
        'Riot lists its email domains, such as riotgames.com, leagueoflegends.com, email.leagueoflegends.com and mail.accounts.riotgames.com, and says not to open a Riot-looking email from any other domain. Unusual Login Activity alerts come from noreply@mail.accounts.riotgames.com or noreply@umail.accounts.riotgames.com, and their reset button only works for 24 hours.',
        '“Account verification” works as a hook because a real version exists: Riot’s mandatory email verification gives its instructions inside the League client and confirms your email address, not your password. A Discord DM, friend request or web form asking you to “verify” with your login is not Riot. The only page that should see your Riot password is authenticate.riotgames.com.'
      ],
      links: [{ href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }]
    },
    {
      id: 'support-proof',
      heading: 'What Riot Player Support asks you to prove',
      paragraphs: [
        'Riot points you to its Account Recovery Tool at recovery.riotgames.com first, and to a ticket if that fails. Recovery cannot restore a deleted account or a permanently banned one. A deletion request completes after 30 days, and Riot can only stop it if you reply to its email at least five days before.',
        'When Player Support needs to confirm the account is yours, Riot’s locked-out help lists the details it asks for:'
      ],
      items: [
        'A valid email address, plus the email on your social sign-in if you use one.',
        'Your date of birth.',
        'The social sign-in account, such as Google, Apple or Facebook, if you log in that way.',
        'The date the account was created, and the city, province and country it was created in.',
        'A transaction ID from a Riot receipt email or your Google or Apple purchase history.'
      ],
      links: [
        { href: '/how-to-recover-a-hacked-riot-account', label: 'Recover a hacked Riot account' },
        { href: '/blog/valorant-account-recovery', label: 'The Riot recovery path, step by step' }
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your League vault card',
      paragraphs: [
        'Every detail in that list is easy to save while you still have access and hard to dig up after a takeover. A LoginScout card keeps them next to the login, encrypted on your device:'
      ],
      items: [
        'Your sign-in username, your Riot ID and tagline, and your League region.',
        'The original signup email, your date of birth as entered, and when and where you made the account.',
        'Transaction IDs from a few RP receipts.',
        'Which MFA methods are on, which phone holds Riot Mobile, and which number is verified for Clash.',
        'The date of any region transfer, since the next one waits 90 days.'
      ]
    }
  ],
  hubLinksHeading: 'Every League and Riot guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-league-of-legends-account',
      label: 'How to make a League of Legends account',
      body: 'Create the Riot Account and pick your region with care.'
    },
    {
      href: '/guides/enable-riot-2fa',
      label: 'How to enable Riot 2FA',
      body: 'Turn on MFA with email, Riot Mobile or an authenticator app.'
    },
    {
      href: '/how-to-recover-a-hacked-riot-account',
      label: 'Recover a hacked Riot account',
      body: 'Steps for when the password or email was changed.'
    },
    {
      href: '/blog/valorant-account-recovery',
      label: 'Riot account recovery walkthrough',
      body: 'The same Riot recovery path League players use.'
    },
    {
      href: '/games/valorant',
      label: 'Valorant account security',
      body: 'Ranked verification and VP scams on the same Riot Account.'
    },
    {
      href: '/how-to-make-a-valorant-account',
      label: 'How to make a Valorant account',
      body: 'Play Valorant with the Riot Account you already use for League.'
    }
  ],
  faqs: [
    {
      question: 'How much does a League region transfer cost?',
      answer: '2600 RP for a one-way transfer, bought from the account button in the store. Free transfer tokens only appear during Riot promotions, and every transfer starts a 90-day cooldown.'
    },
    {
      question: 'Can I get banned for sharing my League account?',
      answer: 'Yes. Riot’s Terms forbid sharing, and since Patch 25.18 Riot penalizes it. One shared normal or TFT game probably will not be punished, Riot says, but sharing tied to boosting means a suspension and lost Ranked Rewards.'
    },
    {
      question: 'Am I allowed a second League account?',
      answer: 'Riot says yes, if you created and leveled it yourself, play placements honestly, never share it and do not use it to manipulate ranked. Purchased and botted accounts are banned.'
    },
    {
      question: 'How do I change my Riot ID in League?',
      answer: 'In the client, open the Shop, click Account, pick the Riot ID Change offer and finish at account.riotgames.com. It is free once every 90 days, and your sign-in username does not change.'
    },
    {
      question: 'Someone offered me free RP for my login. Is it real?',
      answer: 'No. Riot says RP only comes from a store purchase or a gift from a friend, and its staff never ask for your details through the client, the game or social media. Report the offer to Player Support.'
    },
    {
      question: 'Can LoginScout recover a hacked League account?',
      answer: 'No. Only Riot Player Support can. LoginScout holds the original email, creation date and transaction IDs Riot asks for, so you have them ready when you open the ticket.'
    }
  ],
  sources: [
    { label: 'League of Legends Support: Regional Servers', href: LOL_SERVERS },
    { label: 'League of Legends Support: Account Transfer FAQ', href: LOL_TRANSFER },
    { label: 'League of Legends Support: Reward (BE/XP) System Breakdown', href: LOL_CURRENCY },
    { label: 'League of Legends Support: Phishing, don’t take the bait', href: LOL_PHISHING },
    { label: 'League of Legends Support: Emails from Riot Games', href: LOL_EMAILS },
    { label: 'League of Legends Support: Email Verification FAQ', href: LOL_EMAIL_VERIFY },
    { label: 'League of Legends: Account Penalties and Enforcement FAQ', href: LOL_PENALTY_FAQ },
    { label: 'League of Legends Support: MMR / Elo Boosting and Rank Manipulation', href: LOL_BOOSTING },
    { label: 'League of Legends Support: Account Deactivation and Deletion FAQ', href: LOL_DELETION },
    { label: 'League of Legends Support: Riot Account Names FAQ', href: RIOT_NAMES_FAQ },
    { label: 'Riot Games Support: Changing Your Riot ID', href: RIOT_ID_CHANGE },
    { label: 'Riot Games Support: Multi-Factor Authentication How-to & FAQ', href: RIOT_MFA_FAQ },
    { label: 'Riot Games Support: Multi-Factor Authentication In-Game Rewards', href: RIOT_MFA_REWARDS },
    { label: 'Riot Games Support: Tournament Modes SMS Verification', href: RIOT_TOURNAMENT_SMS },
    { label: 'Riot Games Support: Chargebacks', href: RIOT_CHARGEBACKS },
    { label: 'Riot Games Support: Prepaid Cards, Cash Codes and Content Codes', href: RIOT_PREPAID },
    { label: 'Riot Games Support: Protecting Your Account', href: RIOT_PROTECTING },
    { label: 'Riot Games Support: Unusual Login Activity', href: RIOT_UNUSUAL },
    { label: 'Riot Games Support: Recover Your Account', href: RIOT_RECOVER },
    { label: 'Riot Games Support: Help! I’m Locked Out of My Account', href: RIOT_LOCKED_OUT },
    { label: 'Riot Games: Terms of Service', href: RIOT_TERMS }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/gaming-password-manager', label: 'Gaming password manager' },
    { href: '/password-strength-checker', label: 'Password strength checker' },
    { href: '/authenticator', label: 'Authenticator codes in LoginScout' }
  ]
});
