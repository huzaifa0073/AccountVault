/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'psn-2-step-verification-code-not-received',
  title: 'PSN 2-step verification code not received? What to try',
  excerpt:
    'PSN 2-step verification code not received? Work through the official fixes in order, from Resend Code to a backup code, before you contact PlayStation Support.',
  keyword: 'psn 2 step verification code not received',
  date: '2026-12-22',
  tag: 'Security',
  imageAlt: 'A PlayStation sign-in screen waiting on a 2-step verification code next to a phone with no new messages',
  body: [
    {
      type: 'p',
      text: 'Your password is right, the PSN sign-in screen asks for a 2-step verification code, and your phone just sits there. No text. Nothing. You hit the button again, wait, and start wondering if you are about to lose the account. Breathe. A PSN 2-step verification code not received is almost always one of a handful of fixable things, and PlayStation gives you a way in even if the phone never cooperates.'
    },
    {
      type: 'p',
      text: 'This guide goes through the fixes in the order that makes sense, using only what PlayStation Support says. Menu names can differ a little by region and console, so match the wording to what is on your screen.'
    },
    { type: 'h2', text: 'First, check which kind of code you are waiting for' },
    {
      type: 'p',
      text: 'PlayStation offers 2-step verification through two methods: a text message to your mobile number, or an authenticator app on your phone. The fix depends on which one you picked when you set it up, so figure that out before anything else.'
    },
    {
      type: 'ul',
      items: [
        'Text message: PlayStation sends a code to your phone number each time you sign in. If nothing arrives, the problem is delivery (signal, phone settings, the number on the account).',
        'Authenticator app: nothing is ever sent. The code is generated inside the app on your phone. If you are "waiting" for a text while your account uses an app, it will never come. Open the app instead.',
        'Not sure which one you use? If you have an authenticator app with a PlayStation entry in it, that is your method. If not, it is almost certainly text message.'
      ]
    },
    {
      type: 'tip',
      text: 'If you saved your 10 PlayStation backup codes, skip ahead to the backup code section. It is the fastest way in, and you can fix the phone side once you are signed in.'
    },
    { type: 'h2', text: 'Text message code not arriving: the official checks' },
    {
      type: 'p',
      text: 'PlayStation\'s help page for 2-step verification issues lists a short set of checks. Do them in this order, because the first ones take seconds:'
    },
    {
      type: 'ol',
      items: [
        'On the sign-in screen, select Resend Code. PlayStation says it can take a few minutes for the code to arrive, so give it a real chance before pressing it again.',
        'Check that airplane mode is off on your phone. It sounds obvious, but it catches a lot of people, especially on a phone that also sits on Wi-Fi all day.',
        'Restart your phone and try again.',
        'Check your mobile signal. A text needs a cell connection, not just Wi-Fi.',
        'If texts from other services also are not coming through, contact your mobile carrier. A blocked short code or a problem on the carrier side is not something PlayStation can fix from its end.'
      ]
    },
    {
      type: 'p',
      text: 'Two habits make this worse. Spamming Resend Code means several codes are in flight and you may type an older one. And trying again and again in a short window can trigger PlayStation\'s "too many attempts" lock on top of the code problem. One resend, a few minutes of patience, then move on to the next check.'
    },
    { type: 'h3', text: 'Did you change your phone number?' },
    {
      type: 'p',
      text: 'This one gets people after a carrier switch or a new SIM. The code goes to the number saved on the account, not to whatever phone you are holding. If the account still has your old number, the codes are going there. In that case, use a backup code to get in, then update 2-step verification with your current number. If you have no backup codes, this is a job for PlayStation Support (more on that below).'
    },
    { type: 'h2', text: 'Authenticator app code not working' },
    {
      type: 'p',
      text: 'If your account uses an authenticator app, there is no code to "receive". The app makes a new six digit code every 30 seconds or so, and PlayStation checks it against the time. A few things to check:'
    },
    {
      type: 'ul',
      items: [
        'Make sure you are looking at the PlayStation entry in the app, not one for another account. People with several gaming accounts mix these up all the time.',
        'Type the code while it is still showing. If the timer is about to run out, wait for the next one.',
        'Authenticator codes are time-based, so a phone clock that is off can produce codes the server rejects. Setting your phone to update the date and time automatically is the usual fix. This is how time-based codes work in general, not a PlayStation specific rule.',
        'If you replaced or reset the phone, the PlayStation entry may not have come with you. A new phone does not magically know your old authenticator secrets.'
      ]
    },
    {
      type: 'p',
      text: 'Want to see why the clock matters? Our free [2FA code generator](/2fa-code-generator) shows how a setup key and the current time turn into those six digit codes.'
    },
    { type: 'h2', text: 'Sign in with a backup code instead' },
    {
      type: 'p',
      text: 'When you turned on 2-step verification, PlayStation gave you 10 backup codes. Each one works once, and they exist for exactly this moment. PlayStation\'s steps:'
    },
    {
      type: 'ol',
      items: [
        'Sign in as usual until you reach the verification code screen.',
        'Select "Trouble Receiving Code?".',
        'Choose "Sign In Using a Backup Code" and enter one of your codes.'
      ]
    },
    {
      type: 'p',
      text: 'Once you are in, fix the root cause right away. Update the phone number, move the authenticator to your current phone, or switch methods. Then cross off the code you just used so you know how many are left.'
    },
    { type: 'h3', text: 'Running low on backup codes' },
    {
      type: 'p',
      text: 'If you have used most of your 10 codes, PlayStation says you can get a fresh set by turning 2-step verification off and then turning it back on. You can manage it in Account Management on the web (Security, then Edit next to 2-step Verification Status) or on the console under Settings, Users and Accounts, Security, 2-Step Verification. When you turn it back on, you will be shown new backup codes. Save them before you close that screen.'
    },
    {
      type: 'p',
      text: 'Do not leave 2-step verification switched off longer than it takes to turn it back on. The point is to refresh the codes, not to run the account on a password alone.'
    },
    { type: 'h2', text: 'No phone and no backup codes: contact PlayStation Support' },
    {
      type: 'p',
      text: 'If the code will not come, you cannot get to the phone or number, and you never saved backup codes, PlayStation says you need to contact its support team to restore access. The official route is the Online Assistant on the PlayStation support site.'
    },
    {
      type: 'p',
      text: 'Expect to prove the account is yours. Have the details you used on the account ready, like the sign-in ID (your email), your online ID and anything else you set up, so the conversation goes quickly. This is exactly where a written record of your account details pays off.'
    },
    {
      type: 'p',
      text: 'One warning. Only deal with PlayStation through its official support site. Anyone in a DM, a comment section or a "recovery service" who offers to bypass 2-step verification for you is after your account, not helping you save it. Never share a verification code or backup code with anyone.'
    },
    { type: 'h2', text: 'Got a code you did not ask for?' },
    {
      type: 'p',
      text: 'Flip side of this problem: a PlayStation verification code shows up on your phone when you were not signing in. That usually means someone has your password and got stopped at the 2-step step. Do not share the code with anyone, change your PSN password right away, and change the password on the email that is your sign-in ID too. Our guide to [recover a hacked PlayStation account](/how-to-recover-a-hacked-playstation-account) walks through what to check once you are back in control.'
    },
    {
      type: 'p',
      text: 'If the problem is bigger than a missing code, like an error code at sign-in or a suspension, our post on a [PSN account locked](/blog/psn-account-locked) helps you work out which kind of lock you have.'
    },
    { type: 'h2', text: 'Make the next missing code a non-event' },
    {
      type: 'p',
      text: 'Look at what saved you in every case above: knowing which 2-step method you use, knowing which number is on the account, and having backup codes you can actually find. The players who get stuck for days are the ones who saved the codes as a screenshot on the same phone they just lost.'
    },
    {
      type: 'p',
      text: 'That is the job LoginScout does. In this [gaming password manager](/gaming-password-manager), each account is a card with the platform, login, password, recovery email, 2FA backup codes and notes, encrypted on your device. Your PlayStation card can hold your sign-in ID, online ID, all 10 backup codes, which 2-step method you use and which phone number it goes to. If you prefer an authenticator, the [LoginScout authenticator](/authenticator) keeps the six digit codes next to your logins.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'Work out whether you use texts or an authenticator app. For texts: Resend Code once, wait a few minutes, check airplane mode, restart the phone, check your signal and your carrier. For an app: check you are on the right entry and that the phone clock is set automatically. If none of that works, use "Trouble Receiving Code?" and a backup code. No codes and no phone means PlayStation Support through the Online Assistant. Then save everything where it will not vanish with your phone. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Why am I not getting my PlayStation verification code?',
      answer:
        'For text message codes, PlayStation suggests selecting Resend Code and waiting a few minutes, checking airplane mode, restarting your phone and checking your mobile signal. If your account uses an authenticator app, no text is sent at all, so open the app instead.'
    },
    {
      question: 'How do I sign in to PSN without my 2-step verification code?',
      answer:
        'Use one of your 10 backup codes. On the verification screen, select "Trouble Receiving Code?" and then "Sign In Using a Backup Code". Each backup code works once.'
    },
    {
      question: 'How do I get new PlayStation backup codes?',
      answer:
        'PlayStation says you can get a new set by turning 2-step verification off and then on again, in Account Management on the web or in the Security settings on your console. Save the new codes before you leave that screen.'
    },
    {
      question: 'What if I lost my phone and have no backup codes?',
      answer:
        'PlayStation says you need to contact its support team to restore access, through the Online Assistant on the official support site. Have your sign-in ID and other account details ready so you can show the account is yours.'
    },
    {
      question: 'I got a PSN verification code I did not request. What now?',
      answer:
        'It usually means someone tried to sign in with your password and was stopped at 2-step verification. Never share the code, change your PSN password and the password on your sign-in email, then review the account for changes.'
    }
  ],
  related: [
    { href: '/blog/psn-account-locked', label: 'PSN account locked' },
    { href: '/how-to-recover-a-hacked-playstation-account', label: 'Recover a hacked PlayStation account' },
    { href: '/2fa-code-generator', label: '2FA code generator' },
    { href: '/authenticator', label: 'LoginScout authenticator' }
  ]
};
