#!/bin/sh
# iPhone benzetimi (iOS Safari): oyunu aç, sefere çık, sür; durum satırları günlükten doğrulanır
mkdir -p ekran
node -e '
const h=require("http"),f=require("fs"),p=require("path");const T={html:"text/html",js:"text/javascript",css:"text/css",json:"application/json",webmanifest:"application/manifest+json",jpg:"image/jpeg",png:"image/png",webp:"image/webp",ttf:"font/ttf"};
h.createServer((q,r)=>{if(q.method=="POST"){let b="";q.on("data",d=>b+=d).on("end",()=>{f.appendFileSync("ekran/log.txt",b+"\n");r.end()});return}
const u=p.join("web",decodeURIComponent(q.url.split("?")[0]).replace(/\/$/,"/index.html"));f.readFile(u,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":T[u.split(".").pop()]||"application/octet-stream"});r.end(d)})}).listen(8200)' &
S=$!
touch ekran/log.txt
ID=$(xcrun simctl list devices available -j | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const L=Object.entries(JSON.parse(s).devices).filter(e=>/iOS/.test(e[0])).sort((a,b)=>b[0].localeCompare(a[0],"en",{numeric:true})).flatMap(e=>e[1].map(d=>[d.udid,d.name,e[0]])).filter(d=>/iPhone/.test(d[1]));console.error(L[0]);console.log(L[0][0])})')
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b | tail -1
ss() { xcrun simctl io "$ID" screenshot "ekran/$1.png" >/dev/null 2>&1; }
bekle() { i=0; while [ $i -lt $2 ]; do grep -q "$1" ekran/log.txt && { echo "tamam: $1 ($i sn)"; return 0; }; sleep 5; i=$((i+5)); done; echo "OLMADI: $1"; ss hata; cat ekran/log.txt | tail -40; kill $S; return 1; }
xcrun simctl openurl "$ID" "http://localhost:8200/?test=1&log=1&oto=1&touch=1&q=${1:-1}"
bekle "^ACILDI" 120 || exit 1
bekle "^HAZIR" 300 || exit 1
sleep 2; ss 1-menu
bekle '"m":"drive","par":[0-9]*,"v":[1-9]' 180 || exit 1
sleep 20; ss 2-surus
cat ekran/log.txt | tail -30; kill $S
grep -oE '"m":"drive","par":[0-9]+' ekran/log.txt | tail -1 | grep -qE ':([3-9][0-9]|[1-9][0-9][0-9])$' || { echo "OLMADI: ekran karanlık"; exit 1; }
if grep -q "^HATA" ekran/log.txt; then exit 1; fi
