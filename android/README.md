# Android app

The dashboard as an APK. It is a Trusted Web Activity: Chrome shows the live website on the full screen, without an address bar. The app has no code of its own, so a deploy of the website also updates the app. A new APK is needed only when something in this folder changes.

- Download: https://ai-support-agent-web.onrender.com/download/ai-support-agent.apk
- Package: `io.github.ranastudent.aisupportagent`, Android 7 or newer.
- `/.well-known/assetlinks.json` on the website lists the fingerprint of the signing key. Without it, Chrome shows its address bar.

## A new version

1. Raise `versionCode` and `versionName` in `app/build.gradle.kts` and open a pull request.
2. The Android workflow builds the APK and puts it on the branch `android-build`, without a signature.
3. Sign it with the same key as before. Android refuses an update with another key. The key is kept outside this repository:

   ```sh
   zipalign -p -f 4 unsigned.apk aligned.apk
   apksigner sign --ks android-signing.p12 --ks-key-alias app --out ai-support-agent.apk aligned.apk
   ```

4. Commit it as `public/download/ai-support-agent.apk`. The workflow then installs it on an emulator and puts pictures on the branch `android-try`.
