import { defineGameHub } from '../define.js';

const MC_STOLEN =
  'https://help.minecraft.net/hc/en-us/articles/27202503868685-Troubleshooting-Locked-Compromised-or-Stolen-Microsoft-Accounts';
const MC_ACCOUNTS = 'https://help.minecraft.net/hc/en-us/articles/19615552270221-Accounts-Required-to-Play-Minecraft';
const MC_MIGRATION =
  'https://help.minecraft.net/hc/en-us/articles/19633473939981-Information-about-Mojang-Accounts-and-Microsoft-Account-Migration';
const MC_MIGRATION_NEWS = 'https://www.minecraft.net/en-us/article/account-migration-last-call';
const MC_PC_EDITIONS =
  'https://help.minecraft.net/hc/en-us/articles/6657208607501-Find-Out-Which-PC-Editions-of-Minecraft-You-Own';
const MC_SECURITY =
  'https://help.minecraft.net/hc/en-us/articles/360034754192-Account-Security-and-Passwords-for-Your-Microsoft-Account';
const MC_REALMS = 'https://www.minecraft.net/en-us/realms';
const MC_JAVA_REALM =
  'https://help.minecraft.net/hc/en-us/articles/4409253767821-Minecraft-Java-Edition-Realms-Creation-FAQ-';
const MC_PSN_LINK =
  'https://help.minecraft.net/hc/en-us/articles/360037725571-Link-Your-Microsoft-Account-to-Your-PlayStation-Network-Account-in-Minecraft-Bedrock-Edition';
const MC_PSN_UNLINK =
  'https://help.minecraft.net/hc/en-us/articles/29198935918477-How-to-Unlink-Your-PlayStation-Network-Account-from-your-Microsoft-Account-in-Minecraft';
const MC_PSN_ERRORS =
  'https://help.minecraft.net/hc/en-us/articles/4409145073165-Troubleshoot-Microsoft-Account-Sign-in-Errors-in-Minecraft-on-PlayStation';
const MC_FAMILY =
  'https://help.minecraft.net/hc/en-us/articles/4408968616077-Set-Up-Microsoft-Family-Groups-for-Parental-Controls-in-Minecraft';
const MC_CHILD_MULTIPLAYER =
  'https://help.minecraft.net/hc/en-us/articles/24302916594701-Managing-Multiplayer-Game-Access-for-a-Child-Account';
const MC_CHILD_CONSOLE = 'https://help.minecraft.net/hc/en-us/articles/36601638371469';
const MC_PARENTS_GUIDE = 'https://www.minecraft.net/en-us/article/parents--guide-minecraft';
const MC_STAY_SAFE = 'https://www.minecraft.net/en-us/article/minecraft-multiplayer-server-safety';
const MC_TRIAL = 'https://help.minecraft.net/hc/en-us/articles/37911565112717-Start-a-Minecraft-Bedrock-Edition-Free-Trial';
const MS_2SV =
  'https://support.microsoft.com/en-us/accounts-billing/security/how-to-use-two-step-verification-with-your-microsoft-account';
const MS_RECOVERY_CODE =
  'https://support.microsoft.com/en-us/accounts-billing/manage/how-to-get-a-microsoft-account-recovery-code';

export default defineGameHub({
  path: '/games/minecraft',
  game: 'Minecraft',
  publisher: 'Mojang Studios',
  reviewed: '2026-11-01',
  kicker: 'Minecraft account security',
  title: 'Minecraft account security: Microsoft sign-in, Java vs Bedrock, Realms and scams',
  metaTitle: 'Minecraft Account Security: Microsoft Login, 2FA & Scams',
  description:
    'Minecraft runs on your Microsoft account. How Java and Bedrock sign in, where 2FA fits, Realms, PlayStation links, child accounts and the scams worth ignoring.',
  cardBlurb: 'Microsoft sign-in, Java vs Bedrock, Realms, child accounts and Minecraft scams.',
  lede:
    'Minecraft doesn’t have a login of its own anymore. Java and Bedrock both sign in with a Microsoft account, and Minecraft Help puts it plainly: lose access to that account and you lose access to Minecraft. This page pulls together what Minecraft’s and Microsoft’s own help pages say about keeping it yours, from how each edition signs in to Realms, PlayStation links, kids’ accounts and the scams worth ignoring.',
  facts: {
    heading: 'Minecraft account facts at a glance',
    intro: 'Each row links to the Minecraft or Microsoft page it comes from.',
    rows: [
      {
        label: 'Account you sign in with',
        value: 'A Microsoft account. Minecraft Help says your Minecraft entitlements are stored under it, so losing the account means losing access to Minecraft.',
        source: MC_STOLEN
      },
      {
        label: 'Java Edition',
        value: 'Microsoft account required on Windows, macOS and Linux.',
        source: MC_ACCOUNTS
      },
      {
        label: 'Bedrock on consoles and phones',
        value: 'PlayStation, Switch, Android and iOS list a Microsoft account plus the platform’s own account: PSN, Nintendo, Google or Apple ID.',
        source: MC_ACCOUNTS
      },
      {
        label: 'PC editions',
        value: 'Java and Bedrock have been sold as one PC bundle since June 7, 2022. Accounts migrated from Mojang should have both.',
        source: MC_PC_EDITIONS
      },
      {
        label: 'Old Mojang accounts',
        value: 'Migration is closed. Minecraft Help says the grace period ended December 18, 2023, and support no longer helps with migration questions.',
        source: MC_MIGRATION
      },
      {
        label: 'Two-step verification',
        value: 'Set on the Microsoft account. Minecraft Help links straight to Microsoft’s pages for two-step verification and passwordless sign-in.',
        source: MC_SECURITY
      },
      {
        label: 'Realms',
        value: 'Cross-platform within one edition only: Java Realms with Java players, Bedrock Realms with Bedrock players.',
        source: MC_REALMS
      },
      {
        label: 'PlayStation link',
        value: 'One Microsoft account per PSN account. You need it for cross-platform play and Realms on PlayStation.',
        source: MC_PSN_LINK
      },
      {
        label: 'Child accounts',
        value: 'Java and Bedrock both have multiplayer turned off by default on child accounts.',
        source: MC_PARENTS_GUIDE
      },
      {
        label: 'Bought accounts',
        value: 'Against Minecraft’s Terms of Service. Minecraft Support can’t help with a bought account, even one bought from a friend.',
        source: MC_STOLEN
      }
    ]
  },
  stepsHeading: 'Secure your Minecraft login, step by step',
  steps: [
    {
      title: 'Confirm which Microsoft account owns the game',
      body: 'Sign in to the Minecraft Launcher and select Java Edition or Bedrock Edition on the left. Play or Install means this account owns it; Buy Now means it doesn’t. Protect the account that actually holds your copy.'
    },
    {
      title: 'Give it a password you use nowhere else',
      body: 'Minecraft Help tells players to pick a good password, change it after any unauthorized use, and never share it online. If you reuse a password, one leak on another site can open this account too.'
    },
    {
      title: 'Turn on two-step verification at Microsoft',
      body: 'In a browser, open account.microsoft.com/security, select Manage how I sign in and turn on Two-step verification. Add Microsoft Authenticator or a passkey plus a backup email, so one lost phone doesn’t cost you your worlds.'
    },
    {
      title: 'Print a recovery code',
      body: 'On the same Microsoft page, generate a code under Recovery code. Microsoft says to print it and keep it off devices you sign in with. Every new code cancels the previous one.'
    },
    {
      title: 'Check your console links',
      body: 'On PlayStation, Minecraft links one Microsoft account to your PSN account. Make sure it is the account with your purchases and Realms, because unlinking later costs you that content on the console.'
    },
    {
      title: 'Get the game only from official places',
      body: 'Download Minecraft from minecraft.net or your platform’s store. Treat cracked launchers, “free account” downloads and mods from strangers as a risk to the Microsoft login you just secured.'
    }
  ],
  benefitsHeading: 'What rides on one Minecraft login',
  benefits: [
    {
      title: 'Both PC editions',
      body: 'Java and Bedrock for PC come as one bundle on one Microsoft account, so a single stolen login costs you both.'
    },
    {
      title: 'Marketplace content across platforms',
      body: 'Linking the account on PlayStation unlocks non-exclusive Marketplace items you bought elsewhere. Those purchases follow the Microsoft account, not the console.'
    },
    {
      title: 'Your Realms',
      body: 'Realms sync across your devices through the Microsoft account. If a subscription lapses, Minecraft says you have 18 months to download the worlds.'
    },
    {
      title: 'Friends, cross-play and family settings',
      body: 'Minecraft Help lists cross-platform play, parental controls, social features and multiplayer servers among what a linked Microsoft account unlocks.'
    }
  ],
  sections: [
    {
      id: 'java-bedrock',
      heading: 'Java vs Bedrock: how each edition signs in',
      paragraphs: [
        'Java Edition runs through the Minecraft Launcher on Windows, macOS and Linux, and all three need a Microsoft account. The launcher is also the quickest way to check which editions an account owns.',
        'Bedrock is the edition on Windows, Xbox, PlayStation, Switch, Android and iOS. On Windows and Xbox, the Microsoft account is the sign-in. On the others you also need the platform’s own account, and the Microsoft account links on top for cross-play, Realms and Marketplace purchases.',
        'On PlayStation, select Sign in with a Microsoft account on the title screen, then scan the QR code or enter the on-screen code at microsoft.com/link on another device. That other device is where Microsoft’s two-step prompt appears, so keep your authenticator nearby.'
      ]
    },
    {
      id: 'migration',
      heading: 'Old Mojang accounts: the migration is over',
      paragraphs: [
        'Minecraft’s own pages don’t agree on the exact end date. The minecraft.net announcement says unmigrated Mojang accounts could no longer sign in to migrate from September 19, 2023, and that support stopped taking migration tickets that day. Minecraft Help says the migration grace period concluded on December 18, 2023. Either way, the door is shut.',
        'Minecraft Help also spells out what was lost: capes and skins on unmigrated Java accounts can’t be recovered, a new account needs a new username (the old one may or may not be free), and old single-player worlds only open again once you buy Java on a Microsoft account.',
        'So treat any email, Discord DM or comment offering to “migrate” or “restore” an old Mojang account as a scam. Minecraft has closed that process, and its support no longer handles it.'
      ],
      links: [{ href: '/blog/minecraft-account-recovery', label: 'Minecraft account recovery through Microsoft' }]
    },
    {
      id: 'realms',
      heading: 'Realms: guard the account that pays',
      paragraphs: [
        'Friends you invite to your Realm play for free, and Minecraft says they don’t need their own subscription. That makes the subscriber’s Microsoft account the one to guard. A Java Realm is bought on minecraft.net with a Microsoft account and then managed on the Microsoft subscriptions page.',
        'Realms only connect players on the same edition. Bedrock Realms cross-play across consoles, phones and Windows; Java Realms cross-play between Windows, macOS and Linux. If a friend can’t find your Realm, check their edition before you suspect their account.'
      ]
    },
    {
      id: 'playstation',
      heading: 'Minecraft on PlayStation: the link that matters',
      paragraphs: [
        'PlayStation players run two accounts: the PSN account on the console and a linked Microsoft account for cross-platform play and Realms. Minecraft allows one Microsoft account per PSN account, and switching means unlinking first under Settings, then the Account tab, in Minecraft.',
        'Unlinking has costs. Store purchases and unspent Tokens bought on PlayStation stay with the PSN account, but Marketplace items bought through the Microsoft account stop showing, other Minecraft games on the console unlink too, and Realms and cross-play end until you sign in with another Microsoft account.',
        'Seeing “This account is already connected”? Minecraft Help says your PSN account is already linked to a different Microsoft account; sign in with the one named in the message, or unlink it. Then secure both sides with 2-step verification.'
      ],
      links: [
        { href: '/guides/enable-psn-2fa', label: 'How to enable 2FA on PS5 and PSN' },
        { href: '/guides/enable-xbox-2fa', label: 'How to turn on Microsoft two-step verification' }
      ]
    },
    {
      id: 'scams',
      heading: 'Minecraft scams that go after your login',
      paragraphs: [
        'Minecraft’s own pages flag these traps. The real free option is the official trial: Minecraft Help says the Bedrock trial gives 90 minutes of single-player Survival with no multiplayer or Realms, and the PC demo appears in the launcher when an account doesn’t own the game.'
      ],
      items: [
        {
          title: 'Accounts for sale',
          body: 'Minecraft Help says not to buy accounts from sellers, resellers, social media or friends. It breaks the Terms of Service and support won’t help with it later. “Free account” offers deserve the same suspicion.'
        },
        {
          title: 'Free Minecoins or Marketplace content',
          body: 'Minecraft says there is no way to get Coins or Marketplace content except through the game. Anyone offering them for your account details is after the account.'
        },
        {
          title: 'Requests for your password',
          body: 'Minecraft says its team and server moderators will never ask for your password, or for personal details like your address or phone number.'
        },
        {
          title: 'Sellers you spot',
          body: 'If you see accounts or capes for sale, Minecraft Help asks you to take screenshots and tell Minecraft Support. It says it investigates every claim.'
        }
      ],
      links: [
        { href: '/gaming-gift-card-scams', label: 'Gift card and free item scams' },
        { href: '/ai-scams-targeting-gamers', label: 'AI scams targeting gamers' }
      ]
    },
    {
      id: 'kids',
      heading: 'Child accounts and family settings',
      paragraphs: [
        'Minecraft uses Microsoft and Xbox family settings for parental controls, even if your family never touches an Xbox. A parent creates a family group on the Microsoft Family Safety website or in the Xbox Family Settings app, then adds the child. Only the parent account can change settings, and the age that counts as a child depends on where you live.',
        'Multiplayer starts off on child accounts in both editions. From the parent account, Xbox privacy and online safety settings decide whether the child can join multiplayer games and Realms, play cross-network with PlayStation and Nintendo players, add friends and chat.',
        'On a console or phone, the platform’s parental controls apply too. Minecraft Help says the game follows whichever setting is more restrictive, so a block on either side wins.'
      ]
    },
    {
      id: 'vault-card',
      heading: 'What to keep on your Minecraft vault card',
      paragraphs: [
        'A good card answers the questions you get on a new PC, a new console or Microsoft’s recovery form. In LoginScout, that is one encrypted card holding the login and notes:'
      ],
      items: [
        'The Microsoft account email, your gamertag and your Java player name.',
        'Which editions the account owns, plus the purchase receipt or rough purchase date.',
        'Which PSN, Nintendo or phone account your Microsoft account is linked to.',
        'Who owns each Realm you play on, and on which edition.',
        'Your two-step methods and the date of your current printed recovery code.',
        'For a child’s account: which parent account runs the family group.'
      ],
      links: [{ href: '/gaming-password-manager', label: 'Gaming password manager' }]
    }
  ],
  hubLinksHeading: 'Every Minecraft and Microsoft account guide on LoginScout',
  hubLinks: [
    {
      href: '/how-to-make-a-minecraft-account',
      label: 'How to make a Minecraft account',
      body: 'The official Microsoft signup for Java and Bedrock.'
    },
    {
      href: '/guides/enable-xbox-2fa',
      label: 'Turn on Microsoft two-step verification',
      body: 'The 2FA that protects Minecraft and your Xbox gamertag together.'
    },
    {
      href: '/how-to-recover-a-hacked-minecraft-account',
      label: 'Recover a hacked Minecraft account',
      body: 'What to do when someone else changed the password.'
    },
    {
      href: '/blog/minecraft-account-recovery',
      label: 'Minecraft account recovery',
      body: 'Find the right Microsoft login and fill in the recovery form properly.'
    },
    {
      href: '/how-to-recover-a-hacked-xbox-account',
      label: 'Recover a hacked Xbox account',
      body: 'The same Microsoft account, seen from the Xbox side.'
    },
    {
      href: '/minecraft-username-generator',
      label: 'Minecraft username generator',
      body: 'Java name ideas that fit Minecraft’s rules.'
    },
    {
      href: '/guides/enable-psn-2fa',
      label: 'Enable 2FA on PS5 and PSN',
      body: 'For Bedrock players on PlayStation.'
    }
  ],
  faqs: [
    {
      question: 'Do I need a Microsoft account to play Minecraft?',
      answer: 'For Java Edition, yes, on Windows, macOS and Linux. Minecraft Help’s list marks one as required for Bedrock on every platform too, while noting some platforms let you play without it and need it for extras like Realms and cross-play.'
    },
    {
      question: 'Can I still migrate my old Mojang account?',
      answer: 'No. Minecraft’s pages give September 19, 2023 (minecraft.net) and December 18, 2023 (Minecraft Help) as the end of migration, and support no longer handles migration questions. Capes and skins on unmigrated accounts can’t be recovered.'
    },
    {
      question: 'Does Microsoft two-step verification protect Minecraft?',
      answer: 'Yes. Minecraft signs in with your Microsoft account, so turning on two-step verification at account.microsoft.com/security covers Java, Bedrock and your Realms at once. There is no separate switch inside the game.'
    },
    {
      question: 'Is there a legit way to play Minecraft for free?',
      answer: 'The official free trial. Minecraft Help says the Bedrock trial allows 90 minutes of single-player Survival without multiplayer or Realms, and PC players get a demo in the launcher. Treat anything promising a free full account as a scam.'
    },
    {
      question: 'Why does Minecraft on PS5 say my account is already connected?',
      answer: 'Your PSN account is already linked to a different Microsoft account. Sign in with the account named in the message, or choose Unlink Microsoft account and use another one. Unlinking removes that account’s Marketplace purchases from your PSN account.'
    },
    {
      question: 'Can my child join a friend’s Realm?',
      answer: 'Only after a parent allows it. Multiplayer is off by default on child accounts, and the parent has to allow joining multiplayer games in the Xbox privacy and online safety settings or the Xbox Family Settings app.'
    },
    {
      question: 'Can LoginScout recover a hacked Minecraft account?',
      answer: 'No. Only Microsoft can restore a Microsoft account, and Minecraft Help sends hacked-account cases to Microsoft. LoginScout keeps the details Microsoft will ask about, like your email, gamertag, purchase date and linked consoles, on one encrypted card.'
    }
  ],
  sources: [
    { label: 'Minecraft Help: Locked, compromised or stolen Microsoft accounts', href: MC_STOLEN },
    { label: 'Minecraft Help: Accounts required to play Minecraft', href: MC_ACCOUNTS },
    { label: 'Minecraft Help: Mojang accounts and Microsoft account migration', href: MC_MIGRATION },
    { label: 'Minecraft: Mojang account migration completed', href: MC_MIGRATION_NEWS },
    { label: 'Minecraft Help: Find out which PC editions you own', href: MC_PC_EDITIONS },
    { label: 'Minecraft Help: Account security and passwords for your Microsoft account', href: MC_SECURITY },
    { label: 'Minecraft: Realms and Realms Plus', href: MC_REALMS },
    { label: 'Minecraft Help: Create a Java Edition Realm', href: MC_JAVA_REALM },
    { label: 'Minecraft Help: Link your Microsoft account to PSN in Bedrock Edition', href: MC_PSN_LINK },
    { label: 'Minecraft Help: Unlink a Microsoft account from a PSN account', href: MC_PSN_UNLINK },
    { label: 'Minecraft Help: Microsoft account sign-in errors on PlayStation', href: MC_PSN_ERRORS },
    { label: 'Minecraft Help: Set up Microsoft family groups for parental controls', href: MC_FAMILY },
    { label: 'Minecraft Help: Multiplayer access for a child account', href: MC_CHILD_MULTIPLAYER },
    { label: 'Minecraft Help: Buying Minecraft for a child account on a console or mobile device', href: MC_CHILD_CONSOLE },
    { label: 'Minecraft: Parents’ guide', href: MC_PARENTS_GUIDE },
    { label: 'Minecraft: How to stay safe online', href: MC_STAY_SAFE },
    { label: 'Minecraft Help: Start a Bedrock Edition free trial', href: MC_TRIAL },
    { label: 'Microsoft: How to use two-step verification with your Microsoft account', href: MS_2SV },
    { label: 'Microsoft: How to get a Microsoft account recovery code', href: MS_RECOVERY_CODE }
  ],
  related: [
    { href: '/games', label: 'Account security for every game' },
    { href: '/games/fortnite', label: 'Fortnite account security' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }
  ]
});
