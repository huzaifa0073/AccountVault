/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'cant-sign-in-to-steam-client',
  title: "Can't sign in to the Steam client? Fix it in the right order",
  excerpt:
    'Steam client stuck on sign in, or the website will not log you in? Split account problems from PC and network problems, then work through the official fixes.',
  keyword: "can't sign in to steam client",
  date: '2026-12-10',
  tag: 'Guides',
  imageAlt: 'A Steam client sign-in window next to a checklist of network, firewall and browser fixes',
  body: [
    {
      type: 'p',
      text: "You can't sign in to the Steam client. The window spins, throws an error, or just closes, and your friends are already in the lobby. Here is a quick test before you touch anything: open the Steam website in a browser and sign in there. That one check tells you whether your account is the problem or your PC and network are, and it decides which half of this guide you need."
    },
    {
      type: 'p',
      text: 'Everything below comes from Steam Support pages. Steam does not publish things like exact wait times for outages or cooldowns, so where a detail is not official we say so instead of guessing.'
    },
    { type: 'h2', text: 'First, split the problem in two' },
    {
      type: 'p',
      text: 'Steam Support notes that the client reaches your account differently than a browser does. So the browser test sorts you into one of three camps:'
    },
    {
      type: 'ul',
      items: [
        'Browser works, client fails: your account is almost certainly fine. The problem is the client, your PC or your network. Jump to the client fixes below.',
        'Client works, browser fails: the problem is usually the browser itself, like an extension or cookie settings. Skip to the browser section.',
        'Both fail with the same password error: treat it as an account problem. Check your account name, the password and Steam Guard before you start reinstalling things.'
      ]
    },
    {
      type: 'tip',
      text: 'Screenshot or write down the exact error message before you try any fix. It is the fastest way to tell a login cooldown from a connection problem, and Steam Support will ask what you saw.'
    },
    { type: 'h2', text: 'Rule out the account side first' },
    {
      type: 'p',
      text: 'Most "the client is broken" moments turn out to be a login detail. Run through these before you blame your router:'
    },
    {
      type: 'ol',
      items: [
        'Use your account name, not your display name. Steam signs you in with the account name, and the name your friends see can be completely different.',
        'If Steam says there have been too many login failures from your network, stop trying. That message is a cooldown, and more attempts during it work against you. Steam does not publish how long it lasts.',
        'If the password is gone, do not guess your way into a cooldown. Use the "Help, I can\'t sign in" option on Steam Support and reset it through your email.',
        'If the password works but you are stuck on the code screen, the blocker is Steam Guard, not the client. Steam Guard email codes go to the last email address registered on your account, so check that inbox and its spam folder.'
      ]
    },
    {
      type: 'p',
      text: 'Codes not arriving is common enough that we wrote a full checklist on [Steam Guard not sending a code](/blog/steam-guard-not-sending-code). If your codes come from the Steam Mobile app and that phone is lost or reset, read [what to do after a lost Steam Guard authenticator](/lost-steam-guard-authenticator). And if the error talks about a lock, a Suspicious Content alert or an unlock code, that is a different problem covered in [Steam account locked out](/blog/steam-account-locked-out).'
    },
    { type: 'h2', text: "Client won't sign in: the official fixes, in order" },
    {
      type: 'p',
      text: 'If the browser lets you in but the client will not, work down this list. It goes from the free, two minute checks to the more involved ones, which is roughly how Steam Support orders them too.'
    },
    { type: 'h3', text: '1. Wait out an outage' },
    {
      type: 'p',
      text: 'Steam Support says that if you keep having trouble connecting, Steam may be undergoing maintenance, or there may be an issue with your local network or internet provider. In that case you may need to wait a few hours and try again. It sounds lazy, but it fixes more sign-in problems than any setting.'
    },
    { type: 'h3', text: '2. Restart Steam, then the PC, then the router' },
    {
      type: 'p',
      text: 'Fully exit Steam (not just close the window) and restart your computer. Steam explains that a restart flushes system caches and releases locks on files and other resources. Steam also points out that network hardware can get into a slow or broken state after running for a long time, which can make the login or update step fail silently. Turning your modem and router off and on again is on its official list for exactly that reason.'
    },
    { type: 'h3', text: '3. Try a different network' },
    {
      type: 'p',
      text: 'Steam suggests testing a different network, ideally from a different internet provider, to see whether your connection is the cause. A phone hotspot is the easy version. If the client signs in straight away on the hotspot, the problem lives in your home network, not your account.'
    },
    { type: 'h3', text: '4. Check your firewall' },
    {
      type: 'p',
      text: 'A firewall can block Steam from reaching its servers. Steam Support notes that firewall permissions may need to be reset each time the Steam client updates, so a client that worked yesterday can be blocked today. Its firewall guidance suggests removing the old Steam permissions so the firewall asks again, and warns against running more than one firewall at a time. You can disable the firewall briefly to test, but Steam says plainly that it does not recommend leaving it off.'
    },
    { type: 'h3', text: '5. Check antivirus, ad blockers and other programs' },
    {
      type: 'p',
      text: 'Steam lists antivirus software, ad blockers and similar tools as programs that can interfere with it. The official advice is to add exceptions for Steam, or disable the program temporarily to see if it is the cause. If Steam signs in the moment the program is off, add the exception and turn your protection back on. Do not leave your antivirus off as the "fix".'
    },
    { type: 'h3', text: '6. Check the router itself' },
    {
      type: 'p',
      text: 'If the router seems to be the problem, Steam suggests plugging your computer straight into the modem to test. Its router guidance also names features like UPnP and QoS that can cause trouble, and suggests disabling them if your router has them.'
    },
    { type: 'h3', text: '7. Update Windows and your drivers' },
    {
      type: 'p',
      text: 'Steam recommends keeping your operating system and drivers up to date. It is rarely the whole answer, but an outdated network driver is a classic cause of connections that fail for one app and not another.'
    },
    {
      type: 'p',
      text: 'If none of that works, Steam Support is the next step. Start from the "I can\'t sign in to the Steam Client" option in the Steam Support help wizard so your ticket lands in the right place, and include the exact error and the fixes you already tried.'
    },
    { type: 'h2', text: 'Website will not log you in? Check the browser' },
    {
      type: 'p',
      text: 'The flip side: the client works but the Steam website will not sign you in. Steam Support has a page for exactly this, and its advice is short:'
    },
    {
      type: 'ol',
      items: [
        'Disable your browser extensions and add-ons, since they may interfere with the login process.',
        'Try a different browser.',
        'If a different browser works, Steam suggests a clean install of your usual browser in case leftover extensions are still in the way.',
        'Still stuck? Contact Steam Support.'
      ]
    },
    {
      type: 'p',
      text: 'If the browser signs you in but asks for a Steam Guard code every single time, look at cookies. Steam says your browser must have cookies enabled for Steam Guard to work properly. Private or incognito windows, settings that auto-clear history, and cleanup tools that wipe cookies all stop Steam from remembering the device, so you get asked again on every visit.'
    },
    {
      type: 'p',
      text: 'One side effect worth knowing if you trade: Steam notes that clearing your browser cookies or switching browsers can make your device look new, which can trigger a temporary trading and Community Market restriction. That is normal security behaviour, not a sign you were hacked.'
    },
    { type: 'h2', text: 'When it is not a sign-in bug at all' },
    {
      type: 'p',
      text: 'Sometimes "I can\'t sign in" is the first sign that someone else got in. Watch for these:'
    },
    {
      type: 'ul',
      items: [
        'Your password stopped working and you did not change it.',
        'You got emails about a password, email or phone change you did not make.',
        'Steam Guard codes or login confirmations show up when you were not signing in.',
        'Someone in a DM claims to be from Steam and says they can fix your login.'
      ]
    },
    {
      type: 'p',
      text: 'Steam Support representatives will never ask for your password, so the last one is always a scam. For the others, secure your email first, then Steam, and follow our guide to [recover a hacked Steam account](/how-to-recover-a-hacked-steam-account). Changing the Steam password while a thief still has your inbox just gives them the reset link.'
    },
    { type: 'h2', text: 'Make the next sign-in problem a two minute job' },
    {
      type: 'p',
      text: 'Look at what slowed you down today. Not knowing whether the account name or display name was the login. Not knowing which inbox Steam Guard uses. Not knowing if you ever saved the Steam Guard recovery code. Every one of those turns a network hiccup into an evening.'
    },
    {
      type: 'p',
      text: 'LoginScout fixes that part. It is a [gaming password manager](/gaming-password-manager) where each account keeps its login, password, recovery email, 2FA codes and notes together, encrypted on your device. Your Steam entry can hold the account name, the email Steam Guard uses, the recovery code and a note like "client blocked after updates? reset firewall permission". If you need a fresh password after a reset, the [password generator](/password-generator) makes a strong one in a second.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: "Can't sign in to the Steam client? Test the website first. If the browser works, it is your PC or network: wait out maintenance, restart Steam, the PC and the router, try another network, then check the firewall, antivirus and router settings. If the browser fails, disable extensions, try another browser and keep cookies on. If both fail, check the account name, password and Steam Guard, and treat any change you did not make as a hack. Then save the details somewhere safe. You can [create a free vault](/signup) for up to five accounts in about a minute."
    }
  ],
  faqs: [
    {
      question: 'Why can I log in to Steam in the browser but not in the client?',
      answer:
        'Steam Support notes that the client reaches your account differently than a browser does. When the browser works and the client does not, the usual causes are Steam maintenance, your network or internet provider, a firewall, or another program on your PC interfering.'
    },
    {
      question: 'How long should I wait if Steam is not letting me sign in?',
      answer:
        'Steam does not publish an exact time. For maintenance or network trouble it says you may need to wait a few hours and try again. For a "too many login failures" message, stop retrying on every device until it clears.'
    },
    {
      question: 'Can my antivirus or firewall stop Steam from signing in?',
      answer:
        'Yes. Steam lists antivirus, ad blockers and firewalls as things that can interfere, and notes firewall permissions may need resetting after a client update. Add exceptions for Steam rather than leaving your protection switched off.'
    },
    {
      question: 'Why does Steam ask for a Steam Guard code every time I log in on the website?',
      answer:
        'Steam Guard relies on browser cookies to remember your device. If cookies are off, or you use incognito mode or a tool that auto-clears history, Steam treats each visit as a new device and asks for a code again.'
    },
    {
      question: 'Do I sign in to Steam with my display name?',
      answer:
        'No. Steam signs you in with your account name, which can be different from the profile name your friends see. Mixing the two up is one of the most common reasons a correct password seems to fail.'
    }
  ],
  related: [
    { href: '/blog/steam-account-locked-out', label: 'Steam account locked out? Find your lock and the way back in' },
    { href: '/blog/steam-guard-not-sending-code', label: 'Steam Guard not sending a code' },
    { href: '/how-to-recover-a-hacked-steam-account', label: 'How to recover a hacked Steam account' },
    { href: '/lost-steam-guard-authenticator', label: 'Lost Steam Guard authenticator' }
  ]
};
