#!/bin/sh
# emülatörde kur, aç, dokun, ekran görüntüsü al
mkdir -p ekran
P=com.silivridolmus.oyun
adb install -r SilivriDolmus.apk
adb logcat -c
adb shell am start -W -n $P/.MainActivity
sleep 45
adb exec-out screencap -p > ekran/1-menu.png
set -- $(adb shell dumpsys window displays | grep -o 'cur=[0-9]*x[0-9]*' | head -1 | tr -c '0-9' ' ')
W=$1; H=$2; echo "ekran $W x $H"
adb shell input tap $((W*20/100)) $((H*40/100))
sleep 30
adb exec-out screencap -p > ekran/2-sefer.png
adb shell input swipe $((W*94/100)) $((H*80/100)) $((W*94/100)) $((H*80/100)) 12000
adb exec-out screencap -p > ekran/3-surus.png
adb shell input keyevent BACK
sleep 4
adb exec-out screencap -p > ekran/4-mola.png
adb logcat -d -s SilivriDolmus:* chromium:* AndroidRuntime:* > ekran/log.txt
tail -40 ekran/log.txt
PID=$(adb shell pidof $P)
echo "pid $PID"
if grep -q "FATAL EXCEPTION" ekran/log.txt; then exit 1; fi
test -n "$PID"
