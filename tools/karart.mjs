// her kalite ve yük kademesinde ekran kararıyor mu: node tools/karart.mjs [q]
import P from 'puppeteer-core';const q=process.argv[2]||0;
const b=await P.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--no-first-run']});
const W=setTimeout(()=>{console.log('SÜRE DOLDU');try{b.process().kill()}catch{}process.exit(1)},80000);
let kod=0;try{const p=await b.newPage();await p.setViewport({width:844,height:390});p.on('console',m=>{if(/GORUNTU|HATA|shader/i.test(m.text()))console.log(m.text().slice(0,300))});p.on('pageerror',e=>{kod=1;console.log('HATA',e.message)});
await p.goto('http://127.0.0.1:8123/?touch=1&test=1&q='+q);await p.waitForFunction('window.READY',{timeout:70000});
const r=await p.evaluate(()=>{const gl=G.rn.getContext(),o=[],px=new Uint8Array(4);const S=n=>{G.draw();let s=0;for(const[a,b]of[[.5,.9],[.75,.6],[.3,.5],[.5,.15],[.8,.3]]){gl.readPixels(gl.drawingBufferWidth*a|0,gl.drawingBufferHeight*b|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);s+=(px[0]+px[1]+px[2])/15}o.push([n,s|0,gl.getError()])};
for(const e of[0,1,2,1,0,2,0]){G.post.eco=e;S('eco'+e)}for(const k of[[500,230],[320,150],[1100,500]]){G.post.size(...k);for(const e of[0,2]){G.post.eco=e;S(k[0]+'/eco'+e)}}return o});
for(const x of r)if(x[1]<30||x[2])kod=1;console.log('q'+q,kod?'KARARDI':'tamam',r.map(x=>x.join(':')).join(' '))}finally{clearTimeout(W);await b.close()}process.exit(kod)
