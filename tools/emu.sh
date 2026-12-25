#!/bin/sh
# emülatörde kur, aç, sefere çık, sür; her adım günlükten doğrulanır
mkdir -p ekran
P=com.silivridolmus.oyun
adb install -r SilivriDolmus.apk
adb shell settings put secure immersive_mode_confirmations confirmed
# sanal telefonun kendi uygulamaları donunca çıkan uyarı dokunuşu yutmasın (oyunun donması aşağıda ayrıca aranır)
adb shell settings put global hide_error_dialogs 1
adb logcat -c
adb shell am start -W -n $P/.MainActivity --ei q 0
G() { adb logcat -d -s SilivriDolmus:* chromium:* AndroidRuntime:* > ekran/log.txt; }
ss() { timeout 60 adb exec-out screencap -p > ekran/$1.png; }
# neden durdu: tam günlük, donma ve kapanma kayıtları
tani() { adb logcat -d -b main,system,crash,events > ekran/tam.txt; grep -E "am_anr|am_kill|am_proc_died|am_crash|ANR in|lowmemorykiller|FATAL|Renderer|bad color" ekran/tam.txt | tail -25; echo "süreç: $(adb shell pidof $P)"; }
bekle() { # desen, saniye
  i=0; while [ $i -lt $2 ]; do G; grep -q "$1" ekran/log.txt && { echo "tamam: $1 ($i sn)"; return 0; }; sleep 5; i=$((i+5)); done
  echo "OLMADI: $1"; ss hata; tail -40 ekran/log.txt; tani; return 1; }
bekle "HAZIR" 420 || exit 1
# yükleme ekranı kalkıp menü çizilene kadar dokunma
bekle '"m":"menu"' 180 || exit 1
sleep 3; ss 1-menu
set -- $(adb shell dumpsys window displays | grep -o 'cur=[0-9]*x[0-9]*' | head -1 | tr -c '0-9' ' ')
W=$1; H=$2; echo "ekran $W x $H"
adb shell input tap $((W*20/100)) $((H*40/100))
bekle '"m":"drive"' 120 || exit 1
sleep 5; ss 2-sefer
adb shell input swipe $((W*93/100)) $((H*82/100)) $((W*93/100)) $((H*82/100)) 25000
G; ss 3-surus
grep DURUM ekran/log.txt | tail -12
grep -qE '"m":"drive","par":[0-9]+,"v":[1-9]' ekran/log.txt || { echo "OLMADI: araç yürümedi"; exit 1; }
grep -oE '"m":"drive","par":[0-9]+' ekran/log.txt | tail -1 | grep -qE ':([3-9][0-9]|[1-9][0-9][0-9])$' || { echo "OLMADI: ekran karanlık"; grep GORUNTU ekran/log.txt; exit 1; }
grep GORUNTU ekran/log.txt
adb shell input keyevent BACK
bekle '"m":"pause"' 90 || exit 1
ss 4-mola
if grep -q "FATAL EXCEPTION" ekran/log.txt; then exit 1; fi
if adb logcat -d -s ActivityManager:E | grep -q "ANR in $P"; then echo "OLMADI: oyun dondu"; exit 1; fi
test -n "$(adb shell pidof $P)"
