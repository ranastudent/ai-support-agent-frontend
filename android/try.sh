#!/bin/sh
# Installs the signed app on the emulator, opens it, and takes pictures. Fails when the app crashes
# or does not show the website.
app=io.github.ranastudent.aisupportagent
mkdir -p out
# Skips the welcome pages of Chrome.
adb shell "echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line"
adb shell am set-debug-app --persistent com.android.chrome
adb install public/download/ai-support-agent.apk || exit 1
adb shell pm grant $app android.permission.POST_NOTIFICATIONS
adb shell dumpsys package com.android.chrome | grep -m1 versionName | tee out/log.txt
sleep 10
adb shell pm get-app-links $app | tee -a out/log.txt
adb shell monkey -p $app -c android.intent.category.LAUNCHER 1 >> out/log.txt 2>&1
for second in 03 10 45; do
  sleep "$((${second#0} - ${before:-0}))"
  before=${second#0}
  adb exec-out screencap -p > "out/$second.png"
done
adb shell uiautomator dump /sdcard/window.xml && adb pull -q /sdcard/window.xml out/window.xml
adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity" | tee -a out/log.txt
node android/use.mjs > out/use.txt 2>&1
used=$?
cat out/use.txt
adb shell am start -a android.intent.action.VIEW -d https://ai-support-agent-web.onrender.com/dashboard/tickets
sleep 8
adb exec-out screencap -p > out/link.png
adb logcat -d | grep -iE "twa|digitalasset|OriginVerifier|AndroidRuntime" | tail -60 > out/logcat.txt
if adb logcat -d | grep -A1 'FATAL EXCEPTION' | grep -q "$app"; then
  echo 'The app crashed.'
  exit 1
fi
grep 'ResumedActivity' out/log.txt | grep -q com.android.chrome || {
  echo 'The app does not show the website.'
  exit 1
}
exit $used
