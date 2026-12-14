/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'battle-net-cant-log-in-error',
  title: "Battle.net can't log in error? Fix BLZBNTBNA codes in order",
  excerpt:
    'Battle.net throwing a BLZBNTBNA login error? Run this quick test, then the fixes Blizzard lists, in the order that saves you the most time.',
  keyword: "battle.net can't log in error",
  date: '2026-12-14',
  tag: 'Guides',
  imageAlt: 'A Battle.net login screen showing a BLZBNTBNA error next to a network checklist',
  body: [
    {
      type: 'p',
      text: "You hit Log In, the Battle.net app spins for a while, and then it spits out a code like BLZBNTBNA000003E8. No explanation you can use, just a can't log in error and a game you wanted to play ten minutes ago. The good news: most of these codes are about the connection between your PC and Blizzard, not about your account. That means you can usually fix them yourself."
    },
    {
      type: 'p',
      text: 'This guide starts with a quick test that tells you which kind of problem you have, then walks through what Blizzard Support says about the common BLZBNTBNA codes and the fixes it lists, from the fastest to the most involved.'
    },
    { type: 'h2', text: 'The 30 second test: app problem or account problem?' },
    {
      type: 'p',
      text: 'Open a browser and sign in to your Battle.net account management page on the Blizzard website. What happens next decides your path.'
    },
    {
      type: 'ul',
      items: [
        'The website lets you in, but the desktop app does not. Your account is fine. The problem is the app, its cached files or your network. Keep reading.',
        'The website also refuses you, or tells you the account is locked. That is an account issue, not a connection issue. Jump to our guide on a [locked Battle.net account](/blog/battle-net-account-locked) instead.',
        'Your password suddenly stopped working and you did not change it. Treat that as a possible break in and follow the steps to [recover a hacked Battle.net account](/how-to-recover-a-hacked-battle-net-account).'
      ]
    },
    {
      type: 'p',
      text: 'Blizzard has a support article for exactly the first case, where you can log in to the website but not the app. Its steps are short: check that you are typing the Battle.net email address and password correctly (and re-enter them if the app saved old details), try resetting your Battle.net password if it keeps failing, and delete the Battle.net cache folder, which Blizzard says can resolve problems with the logon module. More on the cache folder below.'
    },
    { type: 'h2', text: 'What the common BLZBNTBNA codes mean' },
    {
      type: 'p',
      text: 'Blizzard publishes a support article for each error code. Here is what it says about the ones people most often hit at the login screen.'
    },
    {
      type: 'h3',
      text: 'BLZBNTBNA000003E8'
    },
    {
      type: 'p',
      text: "Blizzard describes this one as the desktop app being unable to display content because of a connection issue or a temporary server issue. The fixes it lists are network fixes: renew your IP and flush DNS, restart your network devices, allow Blizzard applications through your security software, and turn off any proxies that could interfere with the login module."
    },
    {
      type: 'h3',
      text: 'BLZBNTBNA00000A98'
    },
    {
      type: 'p',
      text: 'This code shows up when you sign in to Battle.net with third party credentials, meaning another account you linked for login. Blizzard says it is most likely a timeout or a disruption in the communication with that third party site. Its first fix is the simplest one on this page: wait a few minutes and try again. If it keeps happening, move on to the network steps below.'
    },
    {
      type: 'h3',
      text: 'BLZBNTBNA00000A8F'
    },
    {
      type: 'p',
      text: 'Blizzard labels this as the login to the Battle.net service not being completed. It does not point at your account, so work through the connection checklist below before you assume anything worse.'
    },
    {
      type: 'tip',
      text: 'Before you change any settings, check whether Battle.net is down. Blizzard suggests looking at its BlizzardCS support account on social media for outage news. If there is an outage, no fix on your side will help, so wait it out.'
    },
    { type: 'h2', text: 'Fix the connection, fastest steps first' },
    {
      type: 'p',
      text: "Blizzard's article for when you can't connect to the Battle.net desktop app lists these basic steps. Exit the app fully and relaunch it first, then work down the list and try logging in after each one."
    },
    {
      type: 'ol',
      items: [
        'Reset your network devices (modem and router). Blizzard says this fixes most network problems.',
        'If you are on Wi-Fi or a slow connection, try a wired connection to rule out connection trouble.',
        'Update your drivers and your operating system.',
        'Release and renew your IP address and flush your DNS.',
        'Close other applications that may be using the connection or fighting with the app.',
        'Delete the Battle.net Tools folder so the app rebuilds outdated or corrupt files.',
        'Delete the Battle.net cache folder. On Windows, close Blizzard programs, end the Blizzard agent process in Task Manager if it is running, open %ProgramData% from the Run dialog and delete the Blizzard Entertainment folder. On a Mac, the folder lives in /Users/Shared/Blizzard, where you move the Battle.net folder to the Trash. Blizzard says this does not affect your game data.'
      ]
    },
    {
      type: 'p',
      text: 'Most login errors clear somewhere in that list. The cache folder step is worth doing even if your error code is not listed here, because Blizzard recommends it in several logon module articles.'
    },
    { type: 'h2', text: 'Still stuck? The advanced checks' },
    {
      type: 'p',
      text: 'If the basics did not do it, something on your PC or network is probably blocking the login module. These are the advanced steps Blizzard lists.'
    },
    {
      type: 'ul',
      items: [
        'Check your firewall, router and port settings so Blizzard services can connect.',
        'Remove any VPN, and disable proxies that may interfere with the login module.',
        'Add Blizzard applications to the exception list in your security software. Blizzard notes that security programs can mistake the login module for a threat, and suggests updating or temporarily uninstalling them if exceptions are not enough.',
        'Run a malware scan.',
        'Create a new administrator account on Windows to rule out permission problems.',
        'Check your Windows Hosts file for incorrect entries.',
        'Update the firmware on your modem and router through the manufacturer.',
        'As a last resort, uninstall and reinstall the Battle.net app.'
      ]
    },
    {
      type: 'p',
      text: 'On a school, office or hotel network, you may not control the proxy or firewall at all. Blizzard suggests contacting the network administrator in that case. Playing on a different network for a quick test also tells you fast whether the network is the culprit.'
    },
    { type: 'h2', text: 'Two login loops that are not network errors' },
    {
      type: 'p',
      text: 'A couple of login problems look like errors but have their own fixes.'
    },
    {
      type: 'ul',
      items: [
        'The app logs you out every time it starts. Blizzard says to tick "Keep me logged in" after entering your email. That keeps you signed in until you log out or log in somewhere else.',
        'The Authenticator prompt flashes up and then sends you back to the login screen. Blizzard suggests that using an incognito or InPrivate browser window may help.'
      ]
    },
    {
      type: 'p',
      text: 'If the Authenticator is the real blocker because the phone is gone, that is a different problem. Read what to do when your [Battle.net authenticator phone is lost](/blog/battle-net-authenticator-lost-phone), and once you are back in, [set up the Battle.net Authenticator](/guides/set-up-battle-net-authenticator) again on the new phone.'
    },
    { type: 'h2', text: 'When the error really is about your account' },
    {
      type: 'p',
      text: 'If the website refuses your password too, stop retrying in the app. Retrying will not fix a password the website also rejects, and resetting your password through Blizzard is the cleaner route. If you see a lock message, Blizzard usually emails the address on the account with the reason, so search that inbox (spam folder included) before anything else.'
    },
    {
      type: 'p',
      text: 'If something looks wrong, like a login email you do not recognize or a changed password, secure the email account first. Whoever controls your inbox can reset the Blizzard password right after you do. Then work through the [Battle.net recovery steps](/how-to-recover-a-hacked-battle-net-account) and contact Blizzard Support if you cannot get in.'
    },
    { type: 'h2', text: 'Keep your login details in one place' },
    {
      type: 'p',
      text: 'A surprising number of "errors" are just the wrong email. Plenty of players have two or three Battle.net accounts from different eras, plus a linked console or third party login, and they type the email for the wrong one. Writing down which email belongs to which account, and where the Authenticator lives, turns a frustrating evening into a two minute fix.'
    },
    {
      type: 'p',
      text: 'LoginScout keeps that on one card per account: the login email, password, linked sign-in, 2FA backup codes and a notes field, encrypted on your device. The free plan holds 5 accounts, and Premium holds 100. If you want a lighter start, our [gaming password manager](/gaming-password-manager) page shows how it works.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Test the website first. If the website works, the problem is the app or your network: check for an outage, restart the app, reset your router, flush DNS, clear the Tools and cache folders, then check your VPN, proxy and security software. If the website fails too, treat it as an account issue and follow the lock or recovery guides. When you are back in, [create a free LoginScout vault](/signup) and save the exact email and recovery details for every launcher, so the next login error is only ever about the network.'
    }
  ],
  faqs: [
    {
      question: 'What does BLZBNTBNA000003E8 mean?',
      answer:
        'Blizzard says it means the Battle.net desktop app cannot display content because of a connection issue or a temporary server issue. Its fixes include renewing your IP, flushing DNS, restarting network devices, allowing Blizzard apps in your security software and disabling proxies.'
    },
    {
      question: 'Why can I log in on the Battle.net website but not the app?',
      answer:
        'Your account is working, so the problem is the app or your connection. Blizzard suggests re-entering your email and password carefully, resetting your password if it keeps failing, and deleting the Battle.net cache folder.'
    },
    {
      question: 'Does deleting the Battle.net cache folder delete my games?',
      answer:
        'No. Blizzard says deleting the cache folder does not affect your game data. It removes outdated files the app rebuilds the next time it starts.'
    },
    {
      question: 'Can a VPN cause Battle.net login errors?',
      answer:
        'Yes, it can. Blizzard lists removing a VPN and disabling proxies that may interfere with the login module among its advanced connection fixes.'
    },
    {
      question: 'What is error BLZBNTBNA00000A98?',
      answer:
        'It appears when you log in to Battle.net with third party credentials. Blizzard says it is most likely a timeout or communication problem with the third party site, and suggests waiting a few minutes before trying again.'
    }
  ],
  related: [
    { href: '/blog/battle-net-account-locked', label: 'Battle.net account locked' },
    { href: '/how-to-recover-a-hacked-battle-net-account', label: 'Recover a hacked Battle.net account' },
    { href: '/guides/set-up-battle-net-authenticator', label: 'Set up the Battle.net Authenticator' },
    { href: '/blog/battle-net-authenticator-lost-phone', label: 'Battle.net authenticator lost phone' }
  ]
};
