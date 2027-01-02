/**
 * Data-driven blog posts, newest first. To add a post: create <slug>.js next to
 * this file (see format.js and docs/blog-autopilot.md), render its hero image
 * with `node scripts/render-blog-image.mjs <slug>`, import it here, and run
 * `npm test` (the quality gate) and `npm run build`.
 */
import robloxEnhancedProtection from './roblox-enhanced-protection.js';
import robloxForgotUsername from './roblox-forgot-username.js';
import robloxEmailChangedWithoutPermission from './roblox-email-changed-without-permission.js';
import discordNewLoginLocationVerifyEmail from './discord-new-login-location-verify-email.js';
import robloxAccountBannedAfterBeingHacked from './roblox-account-banned-after-being-hacked.js';
import leagueOfLegendsAccountSuspendedSuspiciousActivity from './league-of-legends-account-suspended-suspicious-activity.js';
import riotSecuredYourAccountEmail from './riot-secured-your-account-email.js';
import robloxAccountRecoveryScam from './roblox-account-recovery-scam.js';
import steamFamilyRecoverChildAccount from './steam-family-recover-child-account.js';
import fakeSteamSupportDiscordScam from './fake-steam-support-discord-scam.js';
import discordAccountDisabledAfterHacked from './discord-account-disabled-after-hacked.js';
import steamSuspiciousContentAlert from './steam-suspicious-content-alert.js';
import battleNetAccountLocked from './battle-net-account-locked.js';
import nintendoAccountSignInIdForgot from './nintendo-account-sign-in-id-forgot.js';
import epicGamesAccountTemporarilyLocked from './epic-games-account-temporarily-locked.js';
import ubisoftConnectCantLogIn from './ubisoft-connect-cant-log-in.js';
import epicGamesLostAccessToEmail from './epic-games-lost-access-to-email.js';
import { toBlogPost } from './format.js';
import howToUnlinkUbisoftAccount from './how-to-unlink-ubisoft-account.js';
import ubisoftAccountLocked from './ubisoft-account-locked.js';
import ubisoft2StepVerificationNotWorking from './ubisoft-2-step-verification-not-working.js';
import twitch2faCodeNotReceived from './twitch-2fa-code-not-received.js';
import ubisoftAccountHackedEmailChanged from './ubisoft-account-hacked-email-changed.js';
import discordAccountRecoveryWithoutEmail from './discord-account-recovery-without-email.js';
import activision2faCodeNotWorking from './activision-2fa-code-not-working.js';
import twitchAccountHacked from './twitch-account-hacked.js';
import steamAccountHackedWithMobileAuthenticator from './steam-account-hacked-with-mobile-authenticator.js';
import microsoftAccountLockedUnusualActivity from './microsoft-account-locked-unusual-activity.js';
import epicGamesTooManyRequestsError from './epic-games-too-many-requests-error.js';
import discordLost2faAndBackupCodes from './discord-lost-2fa-and-backup-codes.js';
import riotVerificationCodeNotReceived from './riot-verification-code-not-received.js';
import eaVerificationCodeNotSending from './ea-verification-code-not-sending.js';
import roblox2StepVerificationCodeNotSending from './roblox-2-step-verification-code-not-sending.js';
import steamAccountLockedOut from './steam-account-locked-out.js';
import howToUnlinkEpicAccountFromConsole from './how-to-unlink-epic-account-from-console.js';
import psnAccountLocked from './psn-account-locked.js';
import nintendoAccount2StepVerificationLostPhone from './nintendo-account-2-step-verification-lost-phone.js';
import keepTrackOfGamingUsernamesAndPasswords from './keep-track-of-gaming-usernames-and-passwords.js';
import epicGames2faLoop from './epic-games-2fa-loop.js';
import fortniteEmailChangedToRamblerRu from './fortnite-email-changed-to-rambler-ru.js';
import steamGuardNotSendingCode from './steam-guard-not-sending-code.js';
import discordAccountHackedWith2faEnabled from './discord-account-hacked-with-2fa-enabled.js';
import robloxAccountHackedRobuxSpent from './roblox-account-hacked-robux-spent.js';
import recoverSteamAccountWithoutEmail from './recover-steam-account-without-email.js';
import valorantAccountRecovery from './valorant-account-recovery.js';
import minecraftAccountRecovery from './minecraft-account-recovery.js';
import epicGames2faEmailNotSending from './epic-games-2fa-email-not-sending.js';
import discordAltAccountSameEmail from './discord-alt-account-same-email.js';
import fortniteAccountHackedSkinsGone from './fortnite-account-hacked-skins-gone.js';
import battleNetAuthenticatorLostPhone from './battle-net-authenticator-lost-phone.js';
import eaAccountHackedEmailChanged from './ea-account-hacked-email-changed.js';
import epicGamesInvalidCredentialsError from './epic-games-invalid-credentials-error.js';
import blockedFromMakingPurchasesEpicGames from './blocked-from-making-purchases-epic-games.js';
import cantSignInToSteamClient from './cant-sign-in-to-steam-client.js';
import xboxAccountHackedEmailChanged from './xbox-account-hacked-email-changed.js';
import riotAccountEmailChangedWithoutPermission from './riot-account-email-changed-without-permission.js';
import eaAppCantLogIn from './ea-app-cant-log-in.js';
import battleNetCantLogInError from './battle-net-cant-log-in-error.js';
import discordVerificationRequiredPhoneNumber from './discord-verification-required-phone-number.js';
import epicGamesExternalLoginSystemError from './epic-games-external-login-system-error.js';
import eaAccountLinkedToSteamNotMine from './ea-account-linked-to-steam-not-mine.js';
import cannotLogIntoBattleNetMobileApp from './cannot-log-into-battle-net-mobile-app.js';
import fortniteYouHaventSignedInOnThisAccountBeforeConsole from './fortnite-you-havent-signed-in-on-this-account-before-console.js';
import epicGamesCantAccessPasswordAndSecurity from './epic-games-cant-access-password-and-security.js';
import epicGamesSmsTwoFaNotAvailable from './epic-games-sms-2fa-not-available.js';
import psn2StepVerificationCodeNotReceived from './psn-2-step-verification-code-not-received.js';
import robloxCaptchaNotLoading from './roblox-captcha-not-loading.js';
import robloxQuickLoginCode from './roblox-quick-login-code.js';
import nintendoAccountGoogleSignInNotWorking from './nintendo-account-google-sign-in-not-working.js';
import leagueOfLegendsEmailVerificationRequired from './league-of-legends-email-verification-required.js';
import nintendoAccountVerificationEmailNotArriving from './nintendo-account-verification-email-not-arriving.js';
import discordPasskeyNotWorking from './discord-passkey-not-working.js';
import robloxEmailVerificationNotSending from './roblox-email-verification-not-sending.js';
import robloxOneTimeCodeLogin from './roblox-one-time-code-login.js';
import robloxLogInWithPhoneNumberNotWorking from './roblox-log-in-with-phone-number-not-working.js';

export const contentPostSources = [robloxLogInWithPhoneNumberNotWorking, robloxOneTimeCodeLogin, robloxEnhancedProtection, robloxForgotUsername, robloxEmailVerificationNotSending, discordPasskeyNotWorking, nintendoAccountVerificationEmailNotArriving, leagueOfLegendsEmailVerificationRequired, nintendoAccountGoogleSignInNotWorking, robloxQuickLoginCode, robloxCaptchaNotLoading, psn2StepVerificationCodeNotReceived, epicGamesSmsTwoFaNotAvailable, epicGamesCantAccessPasswordAndSecurity, fortniteYouHaventSignedInOnThisAccountBeforeConsole, cannotLogIntoBattleNetMobileApp, eaAccountLinkedToSteamNotMine, epicGamesExternalLoginSystemError, discordVerificationRequiredPhoneNumber, battleNetCantLogInError, eaAppCantLogIn, riotAccountEmailChangedWithoutPermission, xboxAccountHackedEmailChanged, cantSignInToSteamClient, robloxEmailChangedWithoutPermission, discordNewLoginLocationVerifyEmail, robloxAccountBannedAfterBeingHacked, leagueOfLegendsAccountSuspendedSuspiciousActivity, riotSecuredYourAccountEmail, robloxAccountRecoveryScam, steamFamilyRecoverChildAccount, blockedFromMakingPurchasesEpicGames, epicGamesInvalidCredentialsError, fakeSteamSupportDiscordScam, discordAccountDisabledAfterHacked, steamSuspiciousContentAlert, battleNetAccountLocked, nintendoAccountSignInIdForgot, epicGamesAccountTemporarilyLocked, ubisoftConnectCantLogIn, epicGamesLostAccessToEmail, howToUnlinkUbisoftAccount, ubisoftAccountLocked, ubisoft2StepVerificationNotWorking, twitch2faCodeNotReceived, ubisoftAccountHackedEmailChanged, discordAccountRecoveryWithoutEmail, activision2faCodeNotWorking, twitchAccountHacked, steamAccountHackedWithMobileAuthenticator, microsoftAccountLockedUnusualActivity, epicGamesTooManyRequestsError, discordLost2faAndBackupCodes, riotVerificationCodeNotReceived, eaVerificationCodeNotSending, roblox2StepVerificationCodeNotSending, steamAccountLockedOut, howToUnlinkEpicAccountFromConsole, psnAccountLocked, nintendoAccount2StepVerificationLostPhone, eaAccountHackedEmailChanged, battleNetAuthenticatorLostPhone, fortniteAccountHackedSkinsGone, discordAltAccountSameEmail, epicGames2faEmailNotSending, minecraftAccountRecovery, valorantAccountRecovery, recoverSteamAccountWithoutEmail, robloxAccountHackedRobuxSpent, discordAccountHackedWith2faEnabled, fortniteEmailChangedToRamblerRu, epicGames2faLoop, steamGuardNotSendingCode, keepTrackOfGamingUsernamesAndPasswords];

export const contentPosts = contentPostSources.map(toBlogPost);
