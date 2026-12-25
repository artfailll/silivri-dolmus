// grafik işlemci maliyeti: her öğeyi kapatıp kare süresine bakar. node tools/gpu.mjs [q]
import P from 'puppeteer-core';const[q='1']=process.argv.slice(2);
const b=await P.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_low_power_gpu','--mute-audio','--no-first-run']});
const W=setTimeout(()=>{console.log('SÜRE DOLDU');try{b.process().kill()}catch{}process.exit(1)},55000);
try{const p=await b.newPage();await p.setViewport({width:844,height:390,deviceScaleFactor:3,isMobile:true,hasTouch:true});p.on('pageerror',e=>console.log('HATA',e.message));p.on('console',m=>{if(m.type()=='error'&&!/404/.test(m.text()))console.log('HATA',m.text().slice(0,300))});await p.goto('http://127.0.0.1:8123/?touch=1&test=1&q='+q);await p.waitForFunction('window.READY',{timeout:60000});await p.addScriptTag({url:'http://127.0.0.1:8123/dbg.js'});
const r=await p.evaluate(async()=>{G.S.set.wx=0;G.S.set.tts=0;G.S.set.gb=0;G.ft.driver=()=>{};const w=ms=>new Promise(r=>setTimeout(r,ms));view('Silivri',11,{wx:0,cam:0,dx:0,dz:1});await w(2500);window.__nr=1;await w(100);const gl=G.rn.getContext(),px=new Uint8Array(4);
 const fr=()=>{const a=performance.now();G.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-a};
 // taban ile dönüşümlü: oynak yükte bile oran doğru çıkar
 const t=async(n,on,off)=>{const A=[],B=[];for(let k=0;k<7;k++){fr();A.push(Math.min(fr(),fr(),fr()));on?.();fr();B.push(Math.min(fr(),fr(),fr()));off?.();await w(0)}const m=a=>a.sort((x,y)=>x-y)[a.length>>1];const x=m(A),y=m(B);return n+': '+x.toFixed(1)+' -> '+y.toFixed(1)+'  ('+((y/x-1)*100).toFixed(0)+'%)'};
 const hide=f=>{const L=[];G.sc.traverse(o=>{if(o.visible&&f(o)){L.push(o);o.visible=false}});return()=>L.forEach(o=>o.visible=true)};let u;const M=G.M,R=[];const P=G.post;
 R.push(await t('tam'));R.push(await t('eco1 (sis yok)',()=>P.eco=1,()=>P.eco=0));R.push(await t('eco2 (ao,mb yok)',()=>P.eco=2,()=>P.eco=0));
 R.push(await t('golge yok',()=>G.rn.shadowMap.autoUpdate=false,()=>G.rn.shadowMap.autoUpdate=true));
 for(const k of['ground','road','bld','tree','prop','mark'])R.push(await t(k+' yok',()=>u=hide(o=>o.material===M[k]),()=>u()));
 R.push(await t('dolmus yok',()=>u=hide(o=>o===G.bus.g),()=>u()));
 R.push(await t('gok/deniz yok',()=>u=hide(o=>o.material?.type=='ShaderMaterial'),()=>u()));
 R.push(await t('sahne bos',()=>u=hide(o=>o!==G.sc&&(o.isMesh||o.isLine)),()=>u()));
 R.push(await t('far+ic lamba acik',()=>{G.bus.sp.visible=G.bus.il.visible=true},()=>{G.bus.sp.visible=G.bus.il.visible=false}));R.push(await t('msaa 0',()=>{P.o.msaa=0},()=>{P.o.msaa=4}));
 return[P.w+'x'+P.h,...R].join('\n')});console.log(r)}finally{clearTimeout(W);await b.close()}
