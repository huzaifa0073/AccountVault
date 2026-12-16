/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'epic-games-external-login-system-error',
  title: 'Epic Games external login system error? The Xbox profile fix',
  excerpt:
    'Seeing "error processing the credentials from the external login system" on Epic? It usually means a missing Xbox profile. Here is the fix Epic lists.',
  keyword: 'there was an error processing the credentials from the external login system',
  date: '2026-12-16',
  tag: 'Guides',
  imageAlt: 'An Epic Games sign in screen showing an external login system error next to an Xbox profile checklist',
  body: [
    {
      type: 'p',
      text: 'You clicked Sign in with Xbox on Epic Games, typed your Microsoft password, and got hit with "There was an error processing the credentials from the external login system. Please contact support." It sounds like your account is broken. It almost never is. Epic’s own help page says this error appears when you try to log in to Epic Games using a Microsoft account that does not have an Xbox profile. Fix the profile, and the login goes through. This guide walks through that fix, the two other causes Epic lists, and how to stop it happening again.'
    },
    { type: 'h2', text: 'What the error actually means' },
    {
      type: 'p',
      text: 'When you pick the Xbox button on the Epic sign in page, Epic does not check your password itself. It hands you over to Microsoft, Microsoft signs you in, and then passes your Xbox identity back to Epic. That is the "external login system" in the message.'
    },
    {
      type: 'p',
      text: 'The catch is that a Microsoft account and an Xbox profile are not the same thing. A Microsoft account is the email and password. An Xbox profile (the one with your gamertag) is created on top of it, and only once you sign in to Xbox for the first time. If the Microsoft account you used never got that profile, Microsoft has no Xbox identity to hand to Epic, and Epic shows the credentials error.'
    },
    {
      type: 'p',
      text: 'That is why the error often hits people who sign in with a Microsoft account they normally use for other things, or who grabbed the wrong account from a list of saved logins. The password was right. The account just is not an Xbox account yet.'
    },
    { type: 'h2', text: 'Fix 1: create the missing Xbox profile' },
    {
      type: 'p',
      text: 'Epic’s fix is simple: create an Xbox profile at xbox.com, then try the Epic login again. Before you do, make sure you really do not have a profile already, because making a second one splits your gamertag, games and achievements across two accounts. Xbox Support says that if you already have a profile, you should sign in with that account instead of making a new one.'
    },
    {
      type: 'ol',
      items: [
        'Work out which Microsoft account you signed in with on the Epic page. Check the email address carefully, especially if your browser offered to fill it in.',
        'Sign in to xbox.com with that same Microsoft account. Xbox Support says you are prompted to create a profile the first time you sign in with a Microsoft account, on an Xbox console, a Windows PC or a mobile device.',
        'If you get the prompt, pick a gamertag, then accept the service agreement and privacy statement to finish creating the profile.',
        'If you do not get the prompt and you land on a dashboard with a gamertag, the profile already exists. Skip to Fix 2.',
        'Go back to the Epic sign in page, choose the Xbox option again, and sign in with the same Microsoft account.'
      ]
    },
    {
      type: 'p',
      text: 'One trap to watch for: Xbox Support notes that if you sign in to Microsoft with Continue with Google or Continue with Apple, it only reaches an existing profile when that email matches your Microsoft account’s primary email exactly. If it does not match, you can end up with a separate, brand new account. If your gamertag seems to have vanished, that is the first thing to check.'
    },
    {
      type: 'tip',
      text: 'Before you create anything, write down the exact email of the Microsoft account that owns your gamertag. Half of these errors are just the wrong Microsoft account.'
    },
    { type: 'h2', text: 'Fix 2: you have a profile, but the wrong one is signing in' },
    {
      type: 'p',
      text: 'If you know your Xbox profile exists and you still get the error, Epic says to make sure you are logged in to the correct Xbox profile. It suggests using a private or incognito browser window, because that bypasses autofill and lets you type in the right Microsoft login by hand.'
    },
    {
      type: 'p',
      text: 'This matters more than it sounds. Your browser may still be signed in to a different Microsoft account (a work account, a sibling’s account, an old Minecraft login), and the Epic handoff quietly uses that one. Epic has a separate help article about the Epic Games Launcher signing you in to the wrong Epic account through an external login, and the cause it gives is the same: you are already signed in to another external account in your default browser.'
    },
    {
      type: 'ul',
      items: [
        'Open a private or incognito window and sign in on the Epic site from there, typing the Microsoft email yourself.',
        'In your normal browser, sign out of the Microsoft account that keeps getting picked, then clear the browser data and try again. That is the order Epic suggests for the Launcher version of this problem.',
        'Still landing in the wrong place from the Launcher? Epic says clearing the Launcher’s web cache (the webcache folders inside the EpicGamesLauncher Saved folder on Windows) and letting it rebuild can fix it.'
      ]
    },
    {
      type: 'p',
      text: 'If the Epic login now works but says the Xbox account is already linked to another Epic Games account, that is a different message with a different meaning. Our guide on [how to unlink an Epic account from a console](/blog/how-to-unlink-epic-account-from-console) explains how Epic suggests finding out which Epic account it is tied to.'
    },
    { type: 'h2', text: 'Fix 3: the Xbox account is banned' },
    {
      type: 'p',
      text: 'Epic states plainly that banned Xbox accounts cannot be linked to an Epic Games account. If the Microsoft account you are using has an Xbox enforcement on it, no amount of incognito windows will make the link work, and there is no workaround worth trying. That is a matter between you and Xbox.'
    },
    {
      type: 'p',
      text: 'If you did not expect a ban at all, take it seriously: it can be a sign someone else was using your account. Check the Microsoft account’s recent activity, change the password, and read our guide on [recovering a hacked Xbox account](/how-to-recover-a-hacked-xbox-account). If Microsoft has locked the account rather than banned it, the steps in [Microsoft account locked for unusual activity](/blog/microsoft-account-locked-unusual-activity) apply instead.'
    },
    { type: 'h2', text: 'Still stuck: who to contact' },
    {
      type: 'p',
      text: 'Here is the part that surprises people. Even though the error shows up on an Epic page and says "contact support", Epic’s article points you to Xbox Support if the steps above do not solve it. The problem lives on the Microsoft side of the handoff, so that is who can actually look at it.'
    },
    {
      type: 'p',
      text: 'If you can sign in to Epic another way, such as with your Epic email and password, do that in the meantime. Your Epic account and everything in it is still there. Only the Xbox sign in route is failing. If the Epic password is not working either, our post on the [Epic Games invalid credentials error](/blog/epic-games-invalid-credentials-error) covers autofill, keyboard language and the reset route.'
    },
    {
      type: 'p',
      text: 'And as always: real Epic or Xbox staff will never ask for your password or a security code in a DM, a Discord server or a comment thread. Anyone offering to "fix the external login error" for you in exchange for your login is after the account.'
    },
    { type: 'h2', text: 'Stop it happening again' },
    {
      type: 'p',
      text: 'This error is a bookkeeping problem more than a technical one. You have several Microsoft accounts, several ways into Epic, and no single place that says which one owns what. Five minutes now saves the next headache:'
    },
    {
      type: 'ol',
      items: [
        'Note which Microsoft account owns your gamertag, and its exact primary email.',
        'Note which sign in methods your Epic account uses: Epic email and password, Xbox, PlayStation, Google, Apple or others.',
        'Turn on two-factor authentication for the Microsoft account (our [Xbox 2FA guide](/guides/enable-xbox-2fa) shows where) and save the recovery details somewhere that is not your phone.',
        'Check the connections page on your Epic account once and confirm every linked account is one you recognize.'
      ]
    },
    {
      type: 'p',
      text: 'That list is exactly the sort of thing that ends up scattered across sticky notes and old emails. LoginScout keeps each login with its email, password, 2FA codes and recovery notes together, encrypted on your device, so "which Microsoft account was it?" has an answer. Our [Fortnite account security hub](/games/fortnite) covers the rest of the Epic settings worth checking.'
    },
    {
      type: 'p',
      text: 'Next time a login error tells you to contact support, you will already know which account it is talking about. [Create a free LoginScout vault](/signup) for up to five accounts and start with your Epic and Microsoft logins.'
    }
  ],
  faqs: [
    {
      question: 'What does "error processing the credentials from the external login system" mean on Epic Games?',
      answer:
        'Epic says it appears when you log in to Epic Games with a Microsoft account that has no Xbox profile. Creating an Xbox profile at xbox.com and trying again is the fix Epic lists.'
    },
    {
      question: 'I already have an Xbox profile. Why do I still get the error?',
      answer:
        'You are probably being signed in to a different Microsoft account, often through browser autofill. Epic suggests using a private or incognito window so you can type in the correct Xbox login by hand.'
    },
    {
      question: 'Can a banned Xbox account be linked to Epic Games?',
      answer:
        'No. Epic states that banned Xbox accounts cannot be linked to an Epic Games account, so the external login error will keep appearing for that account.'
    },
    {
      question: 'Should I contact Epic or Xbox about this error?',
      answer:
        'Epic’s help article recommends contacting Xbox Support if creating a profile and signing in to the correct one do not fix it. The failure happens on the Microsoft side of the sign in.'
    },
    {
      question: 'Will creating a new Xbox profile delete my Epic progress?',
      answer:
        'No, your Epic account and its items stay where they are. Just avoid making a second Xbox profile if you already have one, because Xbox Support says to sign in with your existing account to keep your gamertag, games and achievements.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-epic-games-account', label: 'Recover a hacked Epic Games account' },
    { href: '/blog/epic-games-invalid-credentials-error', label: 'Epic Games invalid credentials error' },
    { href: '/blog/how-to-unlink-epic-account-from-console', label: 'How to unlink an Epic account from a console' },
    { href: '/how-to-recover-a-hacked-xbox-account', label: 'Recover a hacked Xbox account' }
  ]
};
