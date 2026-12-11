/** @type {import('./format.js').BlogPostSource} */
export default {
  slug: 'xbox-account-hacked-email-changed',
  title: 'Xbox account hacked and the email changed? Check this first',
  excerpt:
    'Hacker changed the email on your Xbox account? Your old address may still work as an alias, and a pending security change can be stopped. Here is the order.',
  keyword: 'xbox account hacked email changed',
  date: '2026-12-11',
  tag: 'Security',
  imageAlt: 'An Xbox controller next to a Microsoft account page listing two email aliases, one marked primary',
  body: [
    {
      type: 'p',
      text: 'Your Xbox account got hacked and the email changed. You try to sign in, the address on the screen is not yours, and your gut says the account is gone. Slow down for two minutes. On a Microsoft account, "the email changed" usually does not mean what it means on other platforms. Your old address may still be attached to the account, and if the thief also swapped your security info, Microsoft may be holding that change for 30 days. Both of those give you a way back that most people never try.'
    },
    {
      type: 'p',
      text: 'This guide is specific to that situation: the email or sign-in details on the Microsoft account behind your Xbox were changed by someone else. Everything here comes from Microsoft Support and Xbox Support pages. For the general walkthrough of a hacked Xbox account, see our [hacked Xbox account guide](/how-to-recover-a-hacked-xbox-account).'
    },
    { type: 'h2', text: 'How an email "change" works on a Microsoft account' },
    {
      type: 'p',
      text: 'Your Xbox profile, Game Pass and purchases all sit on one Microsoft account. That account does not have just one email. It can have several, which Microsoft calls aliases. Here is what Microsoft Support says about them:'
    },
    {
      type: 'ul',
      items: [
        'All aliases on an account share one password, and any of them can be used to sign in.',
        'One alias is the primary alias. It is the one shown on your Windows and Xbox devices.',
        'Verification codes go only to the primary alias or to a verification email you have added.',
        'You cannot remove the primary alias until another address has been made primary.'
      ]
    },
    {
      type: 'p',
      text: 'So when a hijacker "changes the email", the usual move is to add their own address as an alias and make it primary. That is why your Xbox now shows an address you have never seen. Whether your old address still works depends on one thing: did they also remove it? If they skipped that step, your old email is still an alias, and it can still sign in.'
    },
    { type: 'h2', text: 'Step 1: check your old inbox before anything else' },
    {
      type: 'p',
      text: 'Before you touch any form, open the email account that used to be on your Xbox. You are looking for two things: proof of what changed, and any links that let you report it.'
    },
    {
      type: 'ol',
      items: [
        'Search the inbox, spam and junk for messages from the Microsoft account team. Microsoft says these come from an address ending in @accountprotection.microsoft.com. It uses that domain for security codes and account updates such as password changes.',
        'Check the sender, not just the display name. Microsoft suggests looking at the message headers if you are unsure. Anything from another domain is not the Microsoft account team.',
        'Do not reply to anyone who emails or messages you offering to fix it. Microsoft says its support agents are not allowed to send password reset links or access and change account details.',
        'Make sure that inbox itself is safe. If the thief got into your email first, change that password and turn on two-step verification there before you do anything on the Microsoft side.'
      ]
    },
    {
      type: 'tip',
      text: 'Do the next steps from a device and network you have signed in from before. Microsoft says filling in the recovery form from a familiar device in a place you normally use it can help, and it costs you nothing to do the same for a reset.'
    },
    { type: 'h2', text: 'Step 2: try signing in with the old address' },
    {
      type: 'p',
      text: 'Go to the Microsoft sign-in page in a browser and enter your old email, not the new one shown on the console. Then work through it in this order:'
    },
    {
      type: 'ol',
      items: [
        'If your old password still works, sign in and go straight to Step 4.',
        'If the password was changed, choose the forgot password option. Microsoft sends a code to the security info on the account, so this works if your phone number or backup email is still on file.',
        'If Microsoft says that account does not exist, the thief removed your old alias. Skip to Step 5.',
        'If none of the code options are yours anymore, look for the "I don\'t have any of these" route or the Sign-in Helper, which asks for your email or phone number and points you to the right recovery option.'
      ]
    },
    {
      type: 'p',
      text: 'One thing you cannot do: change the password from the console. Xbox Support says you cannot change your Microsoft account password on an Xbox Series X|S or Xbox One. Use a phone or PC browser for all of this.'
    },
    { type: 'h2', text: 'Step 3: catch a pending security info change' },
    {
      type: 'p',
      text: 'This is the part people miss. If someone removes all the security info on a Microsoft account and replaces it, the change does not take effect straight away. Microsoft says the replacement only finishes after 30 days, and during that window it sends alerts to the original phone number or email.'
    },
    {
      type: 'p',
      text: 'That means a thief who swapped your phone and backup email may not fully own the account yet. Here is what Microsoft says you can do during the wait:'
    },
    {
      type: 'ul',
      items: [
        'If you find your old security info, you can still use it to sign in, and doing so cancels the pending update.',
        'On the Security page there is a "Your security info change is still pending" window. If you did not make the change, use the "let us know" option there to report it, because it may mean someone has unauthorized access.',
        'While the change is pending, the account still works for most services, including Xbox, but the password and payment details cannot be changed.',
        'Microsoft says it cannot shorten the 30 day wait. The only ways out are waiting or cancelling the request.'
      ]
    },
    {
      type: 'p',
      text: 'In plain terms: if you still have the old phone or old backup inbox, use it now. Every day you wait is a day closer to the thief\'s details becoming permanent.'
    },
    { type: 'h2', text: 'Step 4: once you are in, undo what the thief did' },
    {
      type: 'p',
      text: 'Getting back in is half the job. A hijacker who changed the email usually changed more. Microsoft\'s hacked account guidance starts with a full antivirus scan on your PC before you change the password, since a password typed on an infected machine can be stolen again. After that, work through this list:'
    },
    {
      type: 'ol',
      items: [
        'Change the password to one you do not use anywhere else.',
        'Open the account aliases list. Make your own address primary again, then remove the address the thief added. Microsoft recommends adding the new address before removing the old one, which in this case means your address goes primary first.',
        'Review your security info. Remove any phone number or email that is not yours, and add your own.',
        'Check Recent activity. Microsoft says it shows the last 30 days and lists events like alias added, alias deleted, primary alias changed, and alternate email, phone number and recovery code changes. That tells you exactly what was touched.',
        'From the Recent activity page, remove all trusted devices.',
        'Use "Sign out everywhere" in the security options. Microsoft says it can take up to 24 hours and signs you out of browsers and apps, but not an Xbox console.',
        'Check connected accounts, mail forwarding and automatic replies in Outlook if you use it. Microsoft lists these as settings an intruder may have changed.',
        'If you sign in with Apple or Google, secure that account too, as Xbox Support recommends.'
      ]
    },
    {
      type: 'p',
      text: 'Because "Sign out everywhere" does not cover consoles, think about where else your profile might be signed in. Xbox Support recommends setting a PIN on your profile, which follows you to any Xbox console you use. Then turn on two-step verification with our [Xbox 2FA guide](/guides/enable-xbox-2fa), and generate a new recovery code. A recovery code is 25 characters long, and Microsoft says making a new one cancels the old one, so the thief cannot use any code they saw.'
    },
    {
      type: 'p',
      text: 'Finally, look at your Microsoft order history for purchases you did not make and raise them with Xbox Support from inside the recovered account. If a card was used, tell your bank as well.'
    },
    { type: 'h2', text: 'Step 5: when the old email is gone too, use the recovery form' },
    {
      type: 'p',
      text: 'If your old alias was deleted and none of your security info works, Microsoft\'s account recovery form is the official route. It is long on purpose, because it asks questions only the real owner can answer. Microsoft says to have this ready:'
    },
    {
      type: 'ul',
      items: [
        'A different email address you can check right now, where Microsoft will send the result.',
        'Old passwords you have used on the account, as many as you remember.',
        'Details about the account, including Xbox console IDs if you have them.',
        'If you use Outlook.com on that account, email subjects and contacts you have written to recently.'
      ]
    },
    {
      type: 'p',
      text: 'Microsoft says it reviews the answers and responds within 24 hours. If the form fails, its "Account recovery unsuccessful" page says you can try again as many times as you want, up to two times a day. Read the form guidance before each attempt instead of sending the same answers twice. The [Minecraft account recovery](/blog/minecraft-account-recovery) post goes through filling in that same form field by field.'
    },
    {
      type: 'p',
      text: 'One hard limit to know: Microsoft says that if you turned on two-step verification and cannot reach any of your verification methods or a recovery code, it cannot help, and support agents cannot change account details for you. That is why the recovery code matters so much.'
    },
    { type: 'h2', text: 'Make the next email swap a non-event' },
    {
      type: 'p',
      text: 'Almost every step above turned on a detail you either had or did not: which email was the original alias, an old password, the backup phone, the 25 character recovery code, your console ID. People who have those written down get their account back in an evening. People who do not end up retrying a form twice a day.'
    },
    {
      type: 'p',
      text: 'LoginScout keeps each account as one card with the login, password, recovery email, 2FA backup codes and notes together, encrypted on your device. Your Microsoft card can hold every alias you own, which one should be primary, the phone on file and the recovery code, with a note that it also runs your Xbox and Game Pass. It is a [gaming password manager](/gaming-password-manager) built for exactly this, and our guide to [backing up 2FA codes](/guides/back-up-2fa-codes) covers where every platform keeps them.'
    },
    { type: 'h2', text: 'The short version' },
    {
      type: 'p',
      text: 'An Xbox email change is usually a new alias made primary. Check your old inbox for mail from @accountprotection.microsoft.com, then try signing in with the old address, since it may still work. If your security info was replaced, use your old phone or email during the 30 day window to cancel it, or report it from the pending change notice. Once in, make your address primary again, remove theirs, clean up security info, sign out everywhere and set a profile PIN. If the old email is gone, use the recovery form. You can [create a free vault](/signup) for up to five accounts in about a minute.'
    }
  ],
  faqs: [
    {
      question: 'Can I still sign in to Xbox with my old email after a hacker changed it?',
      answer:
        'Often, yes. Microsoft accounts can have several email aliases that share one password, and any of them can sign in. If the hacker made their address primary without removing yours, your old email still works.'
    },
    {
      question: 'How do I get my Xbox account back if the hacker changed the email and password?',
      answer:
        'Try the forgot password option with your old email first, since the code may still reach your phone or backup email. If none of the security info is yours anymore, use the Sign-in Helper or the Microsoft account recovery form from a device you have used before.'
    },
    {
      question: 'What does "security info change is still pending" mean?',
      answer:
        'It means all the security info on the account was replaced and the change is waiting out a 30 day period. If you did not make it, use the "let us know" option to report it. Signing in with your old security info during the wait cancels the update.'
    },
    {
      question: 'How long does the Microsoft account recovery form take?',
      answer:
        'Microsoft says it reviews the answers and responds within 24 hours, at the email address you gave on the form. If it fails, you can submit again up to two times a day.'
    },
    {
      question: 'Will I lose my Xbox games if my account was hacked?',
      answer:
        'Games, Game Pass and purchases belong to the Microsoft account, so recovering the account brings them back with it. Check your order history for purchases you did not make and report them to Xbox Support.'
    }
  ],
  related: [
    { href: '/how-to-recover-a-hacked-xbox-account', label: 'Recover a hacked Xbox account' },
    { href: '/blog/microsoft-account-locked-unusual-activity', label: 'Microsoft account locked for unusual activity' },
    { href: '/blog/minecraft-account-recovery', label: 'Minecraft account recovery' },
    { href: '/guides/enable-xbox-2fa', label: 'Enable Xbox two-step verification' }
  ]
};
