import * as T from 'three';
export const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rnd=(()=>{let s=77;return()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),(s^s>>>14)>>>0)/4294967296)})();
export {rnd};
const N=256;
function speck(g,n,cols,a,b,al=.5){for(let i=0;i<n;i++){g.globalAlpha=al*rnd();g.fillStyle=cols[rnd()*cols.length|0];const r=a+rnd()*(b-a),x=rnd()*N,y=rnd()*N;g.fillRect(x,y,r,r);if(x+r>N)g.fillRect(x-N,y,r,r);if(y+r>N)g.fillRect(x,y-N,r,r)}g.globalAlpha=1}
const layer=f=>{const c=cv(N),g=c.getContext('2d',{willReadFrequently:true});f(g);return g.getImageData(0,0,N,N).data};
export function texArray(fs){const d=new Uint8Array(N*N*4*fs.length);fs.forEach((f,i)=>d.set(layer(f),i*N*N*4));const t=new T.DataArrayTexture(d,N,N,fs.length);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
const fill=(g,c)=>{g.fillStyle=c;g.fillRect(0,0,N,N)};
// ---- yol katmanları: 0 asfalt 1 parke 2 toprak 3 kaldırım 4 beton 5 çakıl banket 6 beyaz 7 metal
export const roadLayers=[
 g=>{fill(g,'#55565a');speck(g,5200,['#3c3d41','#6f7074','#828387','#47484c'],1,2.6,.75);speck(g,26,['#4a4b4f','#5e5f63'],16,44,.25);g.strokeStyle='#37383b';g.lineWidth=1.1;g.globalAlpha=.55;for(let k=0;k<3;k++){let x=rnd()*N,y=rnd()*N;g.beginPath();g.moveTo(x,y);for(let i=0;i<9;i++){x+=rnd()*26-13;y+=rnd()*20;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1},
 g=>{fill(g,'#8a8580');const w=32,h=16;for(let j=0;j<16;j++)for(let i=-1;i<8;i++){const v=118+rnd()*34|0;g.fillStyle=`rgb(${v+6},${v},${v-6})`;g.fillRect(i*w+(j%2)*16+1,j*h+1,w-2,h-2)}speck(g,1500,['#6b655f','#a59f98'],1,2.5,.4)},
 g=>{fill(g,'#8d7657');speck(g,1700,['#6f5a40','#a98f6c','#7e694c','#b7a07c'],2,8,.5);speck(g,900,['#c0ad8e','#5b4a35'],1,3,.7)},
 g=>{fill(g,'#a8a49c');for(let j=0;j<8;j++)for(let i=0;i<8;i++){const v=156+rnd()*24|0;g.fillStyle=`rgb(${v},${v-3},${v-9})`;g.fillRect(i*32+1,j*32+1,30,30)}speck(g,900,['#8a867e','#c2beb5'],1,3,.35)},
 g=>{fill(g,'#a7a59f');speck(g,1500,['#8d8b85','#bdbbb5'],1,5,.4);g.globalAlpha=.25;g.fillStyle='#5f5d58';for(let i=0;i<10;i++)g.fillRect(rnd()*N,0,2+rnd()*5,60+rnd()*190);g.globalAlpha=1},
 g=>{fill(g,'#8b8474');speck(g,4200,['#6d6758','#a59d8b','#b8b09d','#5d5748'],1,4,.8)},
 g=>{fill(g,'#e9e8e2');speck(g,700,['#cfcdc6','#bcbab3'],1,4,.5)},
 g=>{fill(g,'#a9adb0');for(let y=0;y<N;y+=64){const r=g.createLinearGradient(0,y,0,y+64);r.addColorStop(0,'#7f8386');r.addColorStop(.3,'#d2d5d7');r.addColorStop(.5,'#8d9194');r.addColorStop(.75,'#d2d5d7');r.addColorStop(1,'#7a7e81');g.fillStyle=r;g.fillRect(0,y,N,64)}}];
// ---- cepheler (6.4m x 6m, 2x2 pencere). alfa<1 => gece yanan cam
const win=(g,x,y,w,h,o={})=>{g.fillStyle=o.fr||'#f1efe9';g.fillRect(x-4,y-4,w+8,h+8);g.clearRect(x,y,w,h);const r=g.createLinearGradient(x,y,x+w*.5,y+h);r.addColorStop(0,'rgba(120,143,160,.55)');r.addColorStop(.5,'rgba(62,78,92,.55)');r.addColorStop(1,'rgba(38,48,58,.55)');g.fillStyle=r;g.fillRect(x,y,w,h);g.fillStyle=o.fr||'#f1efe9';if(o.v!==0)g.fillRect(x+w/2-1.5,y,3,h);if(o.h)g.fillRect(x,y+h*.3,w,2.5);if(o.cur){g.fillStyle='rgba(236,230,214,.62)';g.fillRect(x+2,y,w*.22,h);g.fillRect(x+w-2-w*.22,y,w*.22,h)}g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x-4,y+h+4,w+8,3)};
const plaster=(g,c='#e6e3dc')=>{fill(g,c);speck(g,900,['#d8d5cd','#f0eee8'],2,9,.22)};
export const facLayers=[
 g=>{plaster(g);for(const[x,y]of[[34,36],[162,36],[34,164],[162,164]])win(g,x,y,58,58,{cur:rnd()<.6})},
 g=>{plaster(g);for(const[x,y]of[[40,30],[168,30],[40,158],[168,158]]){win(g,x,y,46,68,{h:1,cur:1});g.fillStyle='#7b5a3c';g.fillRect(x-17,y-3,12,74);g.fillRect(x+51,y-3,12,74)}},
 g=>{plaster(g,'#e2dfd8');for(const y of[0,128]){win(g,20,y+34,44,56,{cur:1});g.fillStyle='rgba(60,58,55,1)';g.fillRect(100,y+22,140,88);win(g,112,y+28,50,82,{});win(g,180,y+28,46,82,{cur:1});g.fillStyle='#d6d3cc';g.fillRect(94,y+112,152,14);g.fillStyle='#8d9296';for(let x=96;x<244;x+=9)g.fillRect(x,y+80,2.5,32);g.fillRect(94,y+78,152,4);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(94,y+126,152,2)}},
 g=>{plaster(g,'#dedbd4');for(const y of[0,128]){win(g,24,y+30,84,62,{h:1});win(g,152,y+30,84,62,{h:1,cur:1});g.fillStyle='rgba(150,95,70,1)';g.fillRect(0,y+108,N,12)}},
 g=>{fill(g,'#c9ced2');for(let x=0;x<N;x+=16){g.fillStyle='#aeb4b9';g.fillRect(x,0,5,N);g.fillStyle='#dfe3e6';g.fillRect(x+8,0,3,N)}win(g,20,24,214,26,{v:0,fr:'#8d9398'});speck(g,240,['#a77b5e','#9aa0a5'],2,7,.25)},
 g=>{fill(g,'#dfe9e6');g.fillStyle='#b9cfc9';for(let x=0;x<N;x+=32)g.fillRect(x,0,3,N);for(let y=0;y<N;y+=64)g.fillRect(0,y,N,3)},
 g=>{plaster(g,'#cfcbc3');g.fillStyle='#3a3d41';g.fillRect(8,62,240,194);for(const[x,w]of[[14,104],[124,56],[186,56]]){g.clearRect(x,72,w,180);const r=g.createLinearGradient(x,72,x+w,252);r.addColorStop(0,'rgba(150,172,184,.6)');r.addColorStop(.55,'rgba(70,84,94,.6)');r.addColorStop(1,'rgba(48,56,62,.6)');g.fillStyle=r;g.fillRect(x,72,w,180)}g.fillStyle='#c6452e';g.fillRect(150,72,3,180)},
 g=>{plaster(g,'#ead9b4');for(const y of[0,128]){win(g,16,y+28,98,66,{h:1});win(g,142,y+28,98,66,{h:1});g.fillStyle='rgba(176,72,56,1)';g.fillRect(0,y+112,N,9)}},
 g=>{fill(g,'#a4553a');for(let j=0;j<16;j++)for(let i=0;i<16;i++){const v=rnd()*34-17;g.fillStyle=`rgb(${172+v},${88+v*.8},${60+v*.6})`;g.beginPath();g.roundRect(i*16+(j%2)*8-4,j*16,15,17,[0,0,7,7]);g.fill();g.fillStyle='rgba(50,18,10,.35)';g.fillRect(i*16+(j%2)*8-4,j*16,15,2.5)}},
 g=>{fill(g,'#9c9a94');speck(g,2200,['#85837d','#b3b1aa','#75736d'],1,6,.5);g.strokeStyle='#7c7a74';g.strokeRect(0,0,N,N)},
 g=>{fill(g,'#37505f');for(let j=0;j<4;j++)for(let i=0;i<4;i++){g.clearRect(i*64+2,j*64+2,60,60);g.fillStyle=`rgba(${80+rnd()*30|0},${120+rnd()*30|0},${142+rnd()*30|0},.6)`;g.fillRect(i*64+2,j*64+2,60,60)}},
 g=>{plaster(g,'#ddd8ce')}];
export function noiseTex(){const S=256,d=new Uint8Array(S*S*4);const lat=[8,16,32,64];const gr=[0,1,2,3].map(()=>lat.map(n=>Float32Array.from({length:n*n},()=>rnd())));for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(let c=0;c<4;c++){let v=0,a=.5;lat.forEach((n,q)=>{const G=gr[c][q],fx=x/S*n,fy=y/S*n,i=fx|0,j=fy|0;let u=fx-i,w=fy-j;u=u*u*(3-2*u);w=w*w*(3-2*w);const I=(i+1)%n,J=(j+1)%n;v+=a*((G[j*n+i]*(1-u)+G[j*n+I]*u)*(1-w)+(G[J*n+i]*(1-u)+G[J*n+I]*u)*w);a*=.5});d[(y*S+x)*4+c]=v/.9375*255}
 const t=new T.DataTexture(d,S,S,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
// ---- ağaç atlası 4 kolon: çınar, çam, kavak, çalı ; alt satır: ayçiçeği, ot, asma, kuru ot
export function treeTex(){const c=cv(1024,512),g=c.getContext('2d');
 const blob=(ox,cx,cy,rx,ry,n,cols,sz)=>{const L=[];for(let i=0;i<n;i++){const a=rnd()*6.283,r=Math.sqrt(rnd());L.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r])}L.sort((a,b)=>b[1]-a[1]);for(const[x,y]of L){const li=((cy-y)/ry*.5+.5)*.65+((cx-x)/rx*.5+.5)*.2+rnd()*.25;const q=cols[Math.min(cols.length-1,li*cols.length|0)];g.fillStyle=q;g.save();g.translate(ox+x,y);g.rotate(rnd()*6.3);g.beginPath();g.ellipse(0,0,sz*(.6+rnd()*.7),sz*.55*(.6+rnd()*.6),0,0,6.3);g.fill();g.restore()}};
 const tr=(ox,x,w,y0,y1)=>{const r=g.createLinearGradient(ox+x-w,0,ox+x+w,0);r.addColorStop(0,'#6b563f');r.addColorStop(1,'#33271b');g.fillStyle=r;g.beginPath();g.moveTo(ox+x-w,y1);g.lineTo(ox+x-w*.45,y0);g.lineTo(ox+x+w*.45,y0);g.lineTo(ox+x+w,y1);g.fill()};
 const gr=['#1d2f12','#28401a','#365424','#476a2c','#5d8136','#789a45'];
 tr(0,128,9,120,256);for(const[x,y,rx,ry,n]of[[128,110,92,72,900],[78,130,56,42,420],[182,126,56,44,420],[126,64,62,44,480]])blob(0,x,y,rx,ry,n,gr,7);
 const pn=['#12241a','#1a3222','#24432b','#315636','#416a40'];tr(256,128,7,150,256);for(let k=0;k<9;k++){const y=226-k*24,r=74-k*7.6;blob(256,128,y-6,r,17,230,pn,6)}
 tr(512,128,6,170,256);blob(512,128,128,30,112,1150,['#26401c','#35562a','#486f34','#5f8a40','#7ba04f'],6);
 blob(768,128,212,86,42,1100,['#2a3a17','#3c5120','#53692b','#6e8339'],7);
 // 2. satır
 for(let i=0;i<13;i++){const x=16+i*18.5+rnd()*8,h=130+rnd()*60;g.strokeStyle='#4c6b25';g.lineWidth=4;g.beginPath();g.moveTo(x,512);g.lineTo(x+rnd()*8-4,512-h);g.stroke();for(let k=0;k<5;k++){g.fillStyle=['#48692a','#587c31','#3a5722'][k%3];g.beginPath();g.ellipse(x+(k%2?12:-12),512-h*(.2+k*.15),15,8,k%2?.5:-.5,0,6.3);g.fill()}for(let k=0;k<14;k++){g.fillStyle=k%2?'#f0b70f':'#e39c0b';g.save();g.translate(x,512-h);g.rotate(k/14*6.283);g.beginPath();g.ellipse(13,0,9,4,0,0,6.3);g.fill();g.restore()}g.fillStyle='#40250f';g.beginPath();g.arc(x,512-h,9.5,0,6.3);g.fill()}
 const blades=(ox,cols,n,h0,h1)=>{for(let i=0;i<n;i++){const x=ox+14+rnd()*228,h=h0+rnd()*(h1-h0);g.strokeStyle=cols[rnd()*cols.length|0];g.lineWidth=2+rnd()*2;g.beginPath();g.moveTo(x,512);g.quadraticCurveTo(x+rnd()*10-5,512-h*.6,x+rnd()*36-18,512-h);g.stroke()}};
 blades(256,['#5d7a33','#7d964a','#48652a','#93a65c'],150,40,130);blades(512,['#c9a95a','#b8954a','#d9bd74','#a58443'],240,110,190);blades(768,['#9a8b57','#b3a269','#7d7142'],120,40,110);
 // premult kenar rengi: şeffaf piksellere yeşil doldur
 const im=g.getImageData(0,0,1024,512),d=im.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8){const col=(i/4%1024)>>8,row=(i/4/1024|0)>255;d[i]=row?120:50;d[i+1]=row?115:76;d[i+2]=row?60:34;d[i+3]=0}
 const t=new T.DataTexture(new Uint8Array(d.buffer.slice(0)),1024,512,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}
export const glowTex=()=>{const c=cv(64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)};
