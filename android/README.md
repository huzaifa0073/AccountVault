# LoginScout Android app

A Trusted Web Activity (made with Bubblewrap): the app opens
`https://loginscout.com/onboarding?source=android` full screen. Website deploys
update the app; only rebuild for icon, name, colour or version changes.

- App id: `com.loginscout.app`
- Settings: `twa-manifest.json`
- Domain check: `static/.well-known/assetlinks.json` must list the SHA-256 of
  the upload key **and** the Play App Signing key (Play Console → Test and
  release → App integrity).
- Signing key lives outside the repo in `Documents\LoginScout-Android-Keys`.
  Never commit it.

## Build

Needs JDK 17 and the Android SDK (platform 36, build-tools 36.1.0).

```powershell
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.20.101-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
.\gradlew.bat bundleRelease assembleRelease
```

Then sign `app/build/outputs/bundle/release/app-release.aab` with `jarsigner`
(alias `upload`) and upload it to Play Console. Bump `versionCode` and
`versionName` in `app/build.gradle` and `twa-manifest.json` for each release.
