#!/bin/bash
# donma arama: günlük canlı akar, her adb çağrısı süreli
mkdir -p ekran; P=com.silivridolmus.oyun; A="timeout 20 adb"
timeout 120 adb install -r oyun.apk; $A shell settings put secure immersive_mode_confirmations confirmed; $A shell settings put global hide_error_dialogs 1
# yeni açılan telefon güncellemelerini bitirsin
sleep 60; $A logcat -c
adb logcat -v time -b main,system,crash > ekran/tam.txt 2>&1 & LC=$!
( while sleep 5; do echo "$(date +%T) $(free -m | awk '/Mem/{print "bos",$7}') $(ps -eo pcpu,rss,comm --sort=-pcpu | sed -n 2,3p | tr '\n' '|')"; done ) > ekran/makine.txt & MK=$!
$A shell am start -W -n $P/.MainActivity --ei q 0
bek() { for i in $(seq $(($2/3))); do grep -q "$1" ekran/tam.txt && { echo "tamam $1 $((i*3))sn"; return 0; }; sleep 3; done; echo "OLMADI $1"; return 1; }
bek HAZIR 200 && bek '"m":"menu"' 60; sleep 4
EP=$(pgrep qemu-system | head -1); echo "öykünücü süreci $EP"
case "$AD" in gdb*) sudo gdb -p $EP -batch -ex 'set pagination off' -ex 'handle all nostop noprint pass' -ex 'handle SIGSEGV SIGABRT SIGILL SIGBUS SIGFPE SIGTRAP stop print' -ex continue -ex 'bt 30' -ex 'info registers rip' -ex 'x/6i $rip' -ex 'thread apply all bt 8' > ekran/cokme.txt 2>&1 </dev/null & sleep 12;; esac
echo "DOKUN $(date +%T)"; $A shell input tap 480 430 || echo "adb donuk"
bek '"m":"drive"' 60; S=$?
# kilitlenmenin yerini öykünücünün kendi iş parçacıklarından oku
ps -p $EP >/dev/null && echo "öykünücü yaşıyor" || { echo "ÖYKÜNÜCÜ ÇÖKTÜ"; sudo dmesg | tail -4; }
[ $S = 0 ] && { timeout 40 adb shell input swipe 2230 885 2230 885 20000; sleep 25; }
$A exec-out screencap -p > ekran/son.png || echo "ekran alınamadı"
echo "süreç: $($A shell pidof $P)"
grep DURUM ekran/tam.txt | tail -6 | cut -c1-200
grep -E "ANR|FATAL|lowmemorykiller|has died|Killing|GPU|gralloc|WATCHDOG" ekran/tam.txt | tail -12 | cut -c1-220
tail -4 ekran/makine.txt; kill $LC $MK; echo "SONUC $S sürüş satırı $(grep -c 'DURUM.*"m":"drive"' ekran/tam.txt) adb $($A shell echo canli)"
