import fs from 'fs';import {PNG} from 'pngjs';
const L=f=>JSON.parse(fs.readFileSync('raw/'+f+'.json')).elements;
const lat0=41.19,lon0=28.2,KX=Math.cos(lat0*Math.PI/180)*111320,KZ=111050;
const P=(lat,lon)=>[(lon-lon0)*KX,-(lat-lat0)*KZ];
const [X0,Z0]=P(41.37,27.93),[X1,Z1]=P(41.022,28.468);
const C=40,W=Math.floor((X1-X0)/C)+1,H=Math.floor((Z1-Z0)/C)+1;const LC=20,LW=W*2,LH=H*2;
console.log('grid',W,H,'land',LW,LH);const T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(1)+'s',...a);
// ---- area mask
const segsOf=e=>{const s=[];const add=g=>{for(let i=0;i+1<g.length;i++)if(g[i]&&g[i+1])s.push([...P(g[i].lat,g[i].lon),...P(g[i+1].lat,g[i+1].lon)])};if(e.geometry)add(e.geometry);else if(e.members)e.members.forEach(m=>m.geometry&&m.type=='way'&&add(m.geometry));return s};
function raster(segs,cb,w=LW,h=LH,c=LC){let z0=1e9,z1=-1e9;for(const s of segs){z0=Math.min(z0,s[1],s[3]);z1=Math.max(z1,s[1],s[3])}
 for(let j=Math.max(0,Math.floor((z0-Z0)/c-.5));j<=Math.min(h-1,(z1-Z0)/c);j++){const z=Z0+(j+.5)*c,xs=[];for(const s of segs)if((s[1]<=z)!=(s[3]<=z))xs.push(s[0]+(z-s[1])/(s[3]-s[1])*(s[2]-s[0]));xs.sort((a,b)=>a-b);
 for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((xs[k]-X0)/c-.5));i<=Math.min(w-1,Math.floor((xs[k+1]-X0)/c-.5));i++)cb(j*w+i)}}
let mask=new Uint8Array(W*H);raster(segsOf(L('boundary')[0]),i=>mask[i]=1,W,H,C);
{ // dilate 1.6km + extra circles
 const D=40,INF=1e9;const d=new Float32Array(W*H).fill(INF);for(let i=0;i<W*H;i++)if(mask[i])d[i]=0;
 for(const[la,lo,r]of[[41.0517,28.4185,1800],[41.0461,28.4321,2000],[41.3204,28.1,1800],[41.3144,28.2857,2000]]){const[x,z]=P(la,lo);for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(Math.hypot(X0+i*C-x,Z0+j*C-z)<r)d[j*W+i]=0}
 const q=1.414;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(i)d[k]=Math.min(d[k],d[k-1]+1);if(j){d[k]=Math.min(d[k],d[k-W]+1);if(i)d[k]=Math.min(d[k],d[k-W-1]+q);if(i<W-1)d[k]=Math.min(d[k],d[k-W+1]+q)}}
 for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;if(i<W-1)d[k]=Math.min(d[k],d[k+1]+1);if(j<H-1){d[k]=Math.min(d[k],d[k+W]+1);if(i<W-1)d[k]=Math.min(d[k],d[k+W+1]+q);if(i)d[k]=Math.min(d[k],d[k+W-1]+q)}}
 for(let i=0;i<W*H;i++)mask[i]=d[i]*40<1600?1:0}
const inA=(x,z)=>{const i=Math.round((x-X0)/C),j=Math.round((z-Z0)/C);return i>=2&&j>=2&&i<W-2&&j<H-2&&mask[j*W+i]==1};
// ---- land classes: 0 farm 1 sea 2 water 3 forest 4 resid 5 indust 6 grass 7 beach 8 scrub 9 cemetery 10 quarry 11 orchard
const land=new Uint8Array(LW*LH);const cls=t=>{const l=t.landuse,n=t.natural;if(n=='water'||l=='reservoir')return 2;if(n=='wood'||l=='forest')return 3;if(l=='residential'||l=='village_green'||l=='education')return 4;if(/industrial|commercial|retail|farmyard|military|railway|garages/.test(l||''))return 5;if(/grass|meadow|recreation_ground|greenfield/.test(l||'')||t.leisure=='park')return 6;if(n=='beach')return 7;if(n=='scrub')return 8;if(l=='cemetery')return 9;if(/quarry|construction|landfill|brownfield/.test(l||''))return 10;if(/orchard|vineyard|plant_nursery|allotments/.test(l||''))return 11;return 0};
const ord={5:1,4:2,10:3,6:4,11:5,8:6,9:7,3:8,7:9,2:10};const LA=L('land');
const wat=[];LA.map(e=>[e,cls(e.tags||{})]).filter(x=>x[1]).sort((a,b)=>ord[a[1]]-ord[b[1]]).forEach(([e,c])=>{const s=segsOf(e);if(!s.length)return;if(c==2){const cells=[];raster(s,i=>cells.push(i));if(cells.length>3){wat.push(cells);cells.forEach(i=>land[i]=2)}}else raster(s,i=>land[i]=c)});
// sea: barrier+flood
{const bar=new Uint8Array(LW*LH);for(const e of LA)if(e.tags?.natural=='coastline')for(const s of segsOf(e)){const n=Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/8);for(let k=0;k<=n;k++){const i=Math.floor((s[0]+(s[2]-s[0])*k/n-X0)/LC),j=Math.floor((s[1]+(s[3]-s[1])*k/n-Z0)/LC);if(i>=0&&j>=0&&i<LW&&j<LH){bar[j*LW+i]=1;if(i+1<LW)bar[j*LW+i+1]=1}}}
 const st=[];for(let i=0;i<LW;i++){const k=(LH-1)*LW+i;if(!bar[k])st.push(k)} // south edge
 const [sx,sz]=P(41.03,28.25);const sk=Math.floor((sz-Z0)/LC)*LW+Math.floor((sx-X0)/LC);st.length=0;st.push(sk);let n=0;const seen=new Uint8Array(LW*LH);while(st.length){const k=st.pop();if(seen[k]||bar[k])continue;seen[k]=1;n++;const i=k%LW;if(i)st.push(k-1);if(i<LW-1)st.push(k+1);if(k>=LW)st.push(k-LW);if(k<LW*(LH-1))st.push(k+LW)}
 log('sea cells',n,(n/(LW*LH)*100).toFixed(1)+'%');for(let k=0;k<seen.length;k++)if(seen[k])land[k]=1}
// ---- DEM
const Zm=12,N=2**Zm,tc={};const tile=(x,y)=>tc[x+'_'+y]??=PNG.sync.read(fs.readFileSync(`raw/dem/${x}_${y}.png`));
const px=(gx,gy)=>{const t=tile(gx>>8,gy>>8),o=((gy&255)*256+(gx&255))*4;return t.data[o]*256+t.data[o+1]+t.data[o+2]/256-32768};
let hgt=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const lon=lon0+(X0+i*C)/KX,lat=lat0-(Z0+j*C)/KZ;const fx=(lon+180)/360*N*256-.5,fy=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*N*256-.5;const a=Math.floor(fx),b=Math.floor(fy),u=fx-a,v=fy-b;hgt[j*W+i]=(px(a,b)*(1-u)+px(a+1,b)*u)*(1-v)+(px(a,b+1)*(1-u)+px(a+1,b+1)*u)*v}
const blur=()=>{const o=new Float32Array(W*H);for(const s of[1,W]){for(let k=0;k<W*H;k++){const a=hgt[Math.max(0,k-s)],b=hgt[Math.min(W*H-1,k+s)];o[k]=(a+2*hgt[k]+b)/4}hgt.set(o)}};
blur();blur();blur();
const lc=(x,z)=>{const i=Math.floor((x-X0)/LC),j=Math.floor((z-Z0)/LC);return i<0||j<0||i>=LW||j>=LH?0:land[j*LW+i]};
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,c=lc(X0+i*C+1,Z0+j*C+1);if(c==1)hgt[k]=-4;else hgt[k]=Math.max(hgt[k],1.6)}
{const cp=hgt.slice();blur();for(let k=0;k<W*H;k++)if(cp[k]>0)hgt[k]=Math.max(hgt[k],Math.min(cp[k],1.2));}
for(const cells of wat){const ks=[...new Set(cells.map(i=>Math.round((Math.floor(i/LW)+.5)/2-.0)*W+Math.round((i%LW+.5)/2)))];let m=1e9;ks.forEach(k=>m=Math.min(m,hgt[k]));ks.forEach(k=>hgt[k]=m)}
log('dem',Math.max(...hgt.subarray(0,1)),'max',hgt.reduce((a,b)=>Math.max(a,b)));
// quadratic b-spline sample
const w3=t=>[.5*(.5-t)**2,.75-t*t,.5*(.5+t)**2];
function hAt(x,z){const fx=(x-X0)/C,fz=(z-Z0)/C;const i=Math.min(W-2,Math.max(1,Math.round(fx))),j=Math.min(H-2,Math.max(1,Math.round(fz)));const a=w3(fx-i),b=w3(fz-j);let s=0;for(let q=0;q<3;q++)for(let p=0;p<3;p++)s+=hgt[(j+q-1)*W+i+p-1]*a[p]*b[q];return s}
// ---- roads
const CL={motorway:0,trunk:1,primary:2,secondary:3,tertiary:4,unclassified:5,residential:6,living_street:7,service:8,track:9,road:5};
const names=[''],nIdx={'' :0};const nm=s=>{s=s||'';return nIdx[s]??=(names.push(s)-1)};
const R=L('roads').filter(e=>{const t=e.tags;if(t.area=='yes')return 0;if(t.highway=='service'&&(/parking_aisle|driveway|drive-through|emergency/.test(t.service||'')||t.access=='private'))return 0;return 1});
const nodeXY=new Map(),use=new Map();const ways=[];
for(const e of R){const t=e.tags;let run=[];const flush=()=>{if(run.length>1)ways.push({t,n:run});run=[]};e.nodes.forEach((id,i)=>{const g=e.geometry[i];const p=P(g.lat,g.lon);if(inA(...p)){nodeXY.set(id,p);run.push(id)}else flush()});flush()}
for(const w of ways)w.n.forEach((id,i)=>use.set(id,(use.get(id)||0)+(i==0||i==w.n.length-1?1:2)));
let E=[];const attr=t=>{const link=/_link$/.test(t.highway);const c=CL[t.highway.replace('_link','')];let ow=t.oneway=='yes'||t.oneway=='1'||c==0||t.junction=='roundabout'?1:t.oneway=='-1'?-1:0;if(link&&t.oneway!='no'&&!ow)ow=1;
 let ln=parseInt(t.lanes)||0;const def=ow?(link?1:[3,2,2,2,1,1,1,1,1,1][c]):(link?2:[4,4,2,2,2,2,2,1,1,1][c]);if(!ln||ln>5)ln=def;if(!ow&&ln<2&&c<7)ln=2;
 const unp=/ground|unpaved|grass|gravel|dirt|compacted|mud|sand|earth/.test(t.surface||'')||c==9&&!/asphalt|concrete|paved|paving/.test(t.surface||'');
 let ms=parseInt(t.maxspeed)||0;if(ms<20)ms=0;
 return{c,ov:t.overtaking=='no'?1:0,link:+link,ow,ln,unp:+unp,ms,nm:nm(t.name),rf:nm(t.ref&&/^(O-|D|E|\d\d-\d\d)/.test(t.ref)?t.ref.replace(/^D-?(\d)/,'D$1'):''),br:t.bridge&&t.bridge!='no'?1:0,tu:t.tunnel&&t.tunnel!='no'&&t.tunnel!='culvert'?1:0,ly:parseInt(t.layer)||0,ds:t.destination||t['destination:forward']||'',rb:+(t.junction=='roundabout')}};
for(const w of ways){const a=attr(w.t);let n=w.n;if(a.ow==-1){n=[...n].reverse();a.ow=1}let s=0;for(let i=1;i<n.length;i++)if(i==n.length-1||use.get(n[i])>2){E.push({...a,n:n.slice(s,i+1)});s=i}}
// merge degree-2 chains
const key=e=>[e.c,e.link,e.ow,e.ln,e.unp,e.ms,e.nm,e.rf,e.br,e.tu,e.rb,e.ds].join('|');
{const inc=new Map();const ad=(n,e)=>{(inc.get(n)||inc.set(n,new Set()).get(n)).add(e)};E.forEach(e=>{ad(e.n[0],e);ad(e.n.at(-1),e)});
 for(const[n,s]of inc){if(s.size!=2)continue;const[a,b]=[...s];if(key(a)!=key(b))continue;let A=a,B=b;if(a.n[0]==a.n.at(-1)||b.n[0]==b.n.at(-1))continue;
  if(A.n.at(-1)==n&&B.n[0]==n);else if(B.n.at(-1)==n&&A.n[0]==n)[A,B]=[B,A];else if(a.ow)continue;else if(A.n.at(-1)==n)B.n.reverse();else A.n.reverse();
  const end=B.n.at(-1);A.n=A.n.concat(B.n.slice(1));B.dead=1;inc.get(end).delete(B);inc.get(end).add(A);s.clear();}
 E=E.filter(e=>!e.dead)}
log('edges',E.length);
const wid=e=>{const c=e.c;if(e.link)return 4.2+(e.ln-1)*3.4+(c<2?1.2:.6);if(c==0)return e.ln*3.6+3.4;if(c==1)return e.ln*3.5+(e.ow?2.4:2);if(c==2)return e.ln*3.5+1.4;if(c==3)return e.ln*3.4+.8;if(c==4)return e.ow?5:Math.max(6.6,e.ln*3.3);return[0,0,0,0,0,5.8,e.ow?4.8:6,5,4.2,3.2][c]};
// geometry: smooth + resample
for(const e of E){let p=e.n.map(i=>nodeXY.get(i));p=p.filter((q,i)=>!i||Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1])>.3||i==p.length-1);if(p.length<2)p=e.n.slice(0,2).map(i=>nodeXY.get(i));
 const mx=e.c<2?40:e.c<5?22:e.c<8?9:7;const o=[p[0]];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1];const l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);const an=Math.abs(Math.atan2((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])));
  if(an<.03||l1<.5||l2<.5){o.push(b);continue}const d=Math.min(mx,l1*.48,l2*.48),s=[b[0]-(b[0]-a[0])/l1*d,b[1]-(b[1]-a[1])/l1*d],f=[b[0]+(c[0]-b[0])/l2*d,b[1]+(c[1]-b[1])/l2*d];const k=Math.min(6,Math.max(2,Math.ceil(an/.14)));for(let q=0;q<=k;q++){const t=q/k,u=1-t;o.push([u*u*s[0]+2*u*t*b[0]+t*t*f[0],u*u*s[1]+2*u*t*b[1]+t*t*f[1]])}}
 o.push(p.at(-1));const r=[o[0]];for(let i=1;i<o.length;i++){const a=o[i-1],b=o[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.15&&i<o.length-1)continue;const n=Math.ceil(l/16);for(let k=1;k<=n;k++)r.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
 e.p=r;e.w=wid(e);let l=0;e.s=[0];for(let i=1;i<r.length;i++)e.s.push(l+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]));e.len=l}
E=E.filter(e=>e.len>.5);
const V=new Map();const vid=n=>V.get(n)??(V.set(n,V.size),V.size-1);E.forEach(e=>{e.a=vid(e.n[0]);e.b=vid(e.n.at(-1))});const NV=V.size;const vXY=[];for(const[n,i]of V)vXY[i]=nodeXY.get(n);
log('km',(E.reduce((a,e)=>a+e.len,0)/1000).toFixed(0),'verts',NV,'pts',E.reduce((a,e)=>a+e.p.length,0));
// ---- segment grid
const G=60,gk=(x,z)=>Math.floor((x-X0)/G)+Math.floor((z-Z0)/G)*4096;const sg=new Map();
E.forEach((e,ei)=>{for(let i=0;i+1<e.p.length;i++){const a=e.p[i],b=e.p[i+1];const s=new Set([gk(...a),gk(...b),gk((a[0]+b[0])/2,(a[1]+b[1])/2)]);for(const k of s)(sg.get(k)||sg.set(k,[]).get(k)).push(ei,i)}});
function near(x,z,r,f=()=>1){let best=null,bd=r;const q=Math.ceil(r/G);for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++){const a=sg.get(gk(x+i*G,z+j*G));if(!a)continue;for(let k=0;k<a.length;k+=2){const e=E[a[k]];if(!f(e))continue;const p=e.p[a[k+1]],s=e.p[a[k+1]+1],dx=s[0]-p[0],dz=s[1]-p[1],l=dx*dx+dz*dz;let t=l?((x-p[0])*dx+(z-p[1])*dz)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t);if(d<bd){bd=d;const m=Math.sqrt(l)||1;best={e,ei:a[k],i:a[k+1],t,d,x:p[0]+dx*t,z:p[1]+dz*t,dx:dx/m,dz:dz/m,s:e.s[a[k+1]]+t*m}}}}return best}
// ---- heights
E.forEach(e=>{e.y=e.p.map(p=>Math.max(1.1,hAt(...p)));e.r=e.p.map(()=>0);e.f=e.p.map(()=>e.br)});
const X=L('extra');const rail=X.filter(e=>e.tags.railway=='rail'&&!/yard|siding|spur/.test(e.tags.service||'')).map(e=>({br:e.tags.bridge?1:0,p:e.geometry.map(g=>P(g.lat,g.lon))}));
const isect=(a,b,c,d)=>{const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],m=r[0]*s[1]-r[1]*s[0];if(Math.abs(m)<1e-6)return null;const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/m,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/m;return t>=0&&t<=1&&u>=0&&u<=1?[t,u]:null};
const cross=[];E.forEach((e,ei)=>{if(!e.br&&!e.tu)return;for(let i=0;i+1<e.p.length;i++){const seen=new Set();for(const q of[e.p[i],e.p[i+1]]){const a=sg.get(gk(...q))||[];for(let k=0;k<a.length;k+=2){const o=E[a[k]],id=a[k]*1000+a[k+1];if(o==e||seen.has(id))continue;seen.add(id);const le=e.br?Math.max(1,e.ly):Math.min(-1,e.ly),lo=o.br?Math.max(1,o.ly):o.tu?Math.min(-1,o.ly):0;if(le==lo)continue;const c=isect(e.p[i],e.p[i+1],o.p[a[k+1]],o.p[a[k+1]+1]);if(!c)continue;{const X=e.p[i][0]+(e.p[i+1][0]-e.p[i][0])*c[0],Z=e.p[i][1]+(e.p[i+1][1]-e.p[i][1])*c[0];let sh=0;for(const[v,q]of[[e.a,e.p[0]],[e.b,e.p.at(-1)]])if((v==o.a||v==o.b)&&Math.hypot(q[0]-X,q[1]-Z)<4)sh=1;if(sh)continue}
 if(le>lo)cross.push([e,i,o,a[k+1]]);else cross.push([o,a[k+1],e,i])}}
 if(e.br)for(const r of rail)for(let k=0;k+1<r.p.length;k++)if(Math.abs(r.p[k][0]-e.p[i][0])<600&&Math.abs(r.p[k][1]-e.p[i][1])<600&&isect(e.p[i],e.p[i+1],r.p[k],r.p[k+1]))cross.push([e,i,null,0])}});
log('crossings',cross.length);
const adj=Array.from({length:NV},()=>[]);E.forEach((e,i)=>{adj[e.a].push([i,0]);if(e.a!=e.b)adj[e.b].push([i,1])});
const pin=new Set();for(const[u,i,l,k]of cross)if(l&&!l.br&&!cross.some(c=>c[0]==l&&Math.abs(c[1]-k)<2)){pin.add(l.i0=l.i0??E.indexOf(l));(l.pin??=new Set()).add(k).add(k+1)}
for(let it=0;it<4;it++){let ch=0;for(const[u,i,l,k]of cross){const ly=l?(l.pin?.has(k)?Math.max(l.y[k],l.y[k+1]):Math.max(l.y[k]+l.r[k],l.y[k+1]+l.r[k+1])):hAt(...u.p[i])+.5;for(const q of[i,i+1]){const need=ly+5.4-u.y[q];if(u.r[q]<need-.05){u.r[q]=need;ch++}u.f[q]=1}}
 if(!ch)break;// relax
 const pq=[];const push=(ei,i)=>pq.push([E[ei].r[i],ei,i]);E.forEach((e,ei)=>e.r.forEach((r,i)=>r>0&&push(ei,i)));
 const set=(ei,i,v)=>{const e=E[ei];if(e.r[i]>=v-.02||e.pin?.has(i)&&!e.f[i])return;e.r[i]=v;push(ei,i)};
 while(pq.length){pq.sort((a,b)=>a[0]-b[0]);const batch=pq.splice(Math.max(0,pq.length-4000));for(let b=batch.length-1;b>=0;b--){const[v,ei,i]=batch[b],e=E[ei];if(e.r[i]>v+.001)continue;const g=e.c<2?.055:e.c<5?.08:.11;
  if(i>0)set(ei,i-1,v-g*(e.s[i]-e.s[i-1]));if(i<e.p.length-1)set(ei,i+1,v-g*(e.s[i+1]-e.s[i]));
  const nd=i==0?e.a:i==e.p.length-1?e.b:-1;if(nd>=0)for(const[o,s]of adj[nd])set(o,s?E[o].p.length-1:0,v)}}}
{const q=[];const D0=E.map(e=>new Float32Array(e.p.length).fill(1e9));const set=(ei,i,v)=>{if(v<D0[ei][i]-.01&&v<90){D0[ei][i]=v;q.push([ei,i])}};E.forEach((e,ei)=>e.pin?.forEach(i=>!e.f[i]&&set(ei,i,0)));while(q.length){const b=q.splice(0);for(const[ei,i]of b){const e=E[ei],v=D0[ei][i];if(i>0)set(ei,i-1,v+e.s[i]-e.s[i-1]);if(i<e.p.length-1)set(ei,i+1,v+e.s[i+1]-e.s[i]);const nd=i==0?e.a:i==e.p.length-1?e.b:-1;if(nd>=0)for(const[o,s]of adj[nd])set(o,s?E[o].p.length-1:0,v)}}let cut=0;E.forEach((e,ei)=>e.r.forEach((r,i)=>{const m=D0[ei][i]*.13;if(!e.f[i]&&r>m){e.r[i]=m;cut++}}));log('ramp capped',cut)}
// keep junction y consistent
const vy=new Float32Array(NV).fill(-1e9);E.forEach(e=>{e.Y=e.y.map((y,i)=>y+Math.max(0,e.r[i]));vy[e.a]=Math.max(vy[e.a],e.Y[0]);vy[e.b]=Math.max(vy[e.b],e.Y.at(-1))});E.forEach(e=>{e.Y[0]=vy[e.a];e.Y[e.Y.length-1]=vy[e.b]});
log('heights done');
// ---- places
const PL=[['Silivri',41.0742,28.2482,'t'],['Selimpaşa',41.0547,28.3666,'t'],['Celaliye',41.0517,28.4185,'v'],['Kamiloba',41.0461,28.4321,'v'],['Kavaklı',41.0922,28.3326,'t'],['Ortaköy',41.1018,28.3751,'v'],['Kadıköy',41.1366,28.3637,'v'],['Gazitepe',41.1286,28.3234,'v'],['Akören',41.1962,28.3362,'v'],['Bekirli',41.2269,28.2993,'v'],['Kurfallı',41.2009,28.2613,'v'],['Fener',41.1505,28.2370,'v'],['Alipaşa',41.1111,28.2211,'v'],['Küçük Kılıçlı',41.1319,28.2053,'v'],['Büyük Kılıçlı',41.1632,28.1902,'v'],['Seymen',41.1565,28.1705,'v'],['Büyük Sinekli',41.2247,28.2108,'v'],['Küçük Sinekli',41.2292,28.1916,'v'],['Danamandıra',41.3079,28.2424,'v'],['Gümüşpınar',41.3144,28.2857,'v'],['Çayırdere',41.2819,28.1448,'v'],['Sayalar',41.3166,28.1742,'v'],['Hallaçlı',41.3204,28.1,'v'],['Beyciler',41.2359,28.1159,'v'],['Büyük Çavuşlu',41.2384,28.0605,'v'],['Çeltik',41.1101,28.1192,'v'],['Yolçatı',41.1325,28.1272,'v'],['Çanta',41.0807,28.0824,'t'],['Gümüşyaka',41.0454,28.0437,'t'],['Değirmenköy',41.0989,28.0080,'t'],['Semizkumlar',41.0750,28.1746,'v']].map(([n,a,b,k])=>{const[x,z]=P(a,b);return{n,x,z,k}});
const FAR=[['İstanbul','E',41.05,28.46],['Çatalca','E',41.145,28.46],['Edirne','W',41.17,27.96],['Çorlu','W',41.17,27.96],['Tekirdağ','W',41.04,27.96],['Çerkezköy','N',41.27,28.0]];
// ---- settlement label grid
const bl=L('buildings');const B=[];const ring=e=>{if(e.geometry)return e.geometry.map(g=>P(g.lat,g.lon));const o=(e.members||[]).filter(m=>m.role=='outer'&&m.geometry);return o.length?o.sort((a,b)=>b.geometry.length-a.geometry.length)[0].geometry.map(g=>P(g.lat,g.lon)):null};
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
for(const e of bl){let p=ring(e);if(!p||p.length<4)continue;if(Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.2)p=p.slice(0,-1);p=p.filter((q,i)=>{const r=p[(i+1)%p.length];return Math.hypot(q[0]-r[0],q[1]-r[1])>.35});if(p.length<3)continue;let A=area(p);if(A<0){p.reverse();A=-A}if(A<9)continue;const c=[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length];if(!inA(...c))continue;B.push({p,A,c,t:e.tags.building,lv:parseInt(e.tags['building:levels'])||0,nm:e.tags.name})}
log('buildings osm',B.length);
// Microsoft bina izleri (ODbL): OSM'de olmayan her gerçek bina
const HB=JSON.parse(fs.readFileSync('raw/gbh.json')),hg=new Map();const hk=(x,z)=>Math.floor(x/30)*100000+Math.floor(z/30);for(const[h,la,lo]of HB){const[x,z]=P(la,lo),k=hk(x,z);(hg.get(k)||hg.set(k,[]).get(k)).push([x,z,h])}
const hNear=(x,z,r)=>{let b=0,d=r;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const q of hg.get(hk(x+i*30,z+j*30))||[]){const e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;b=q[2]}}return b};
{const og=new Map(),ok=(x,z)=>Math.floor(x/40)*100000+Math.floor(z/40);const inQ=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!=(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
 const put=b=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of b.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1])}for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor(z1/40);j++){const k=i*100000+j;(og.get(k)||og.set(k,[]).get(k)).push(b)}};B.forEach(put);let add=0,dup=0;
 for(const[,r]of JSON.parse(fs.readFileSync('raw/msb.json'))){let p=r.map(q=>P(q[0],q[1]));if(!inA(...p[0]))continue;p=p.slice(0,-1);let A=area(p);if(A<0){p.reverse();A=-A}if(A<14||p.length<3)continue;const c=[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];if(!inA(...c))continue;
  let hit=0;const cand=new Set();for(const q of[c,...p])for(const o of og.get(ok(...q))||[])cand.add(o);for(const o of cand){if(inQ(o.p,...c)||inQ(p,...o.c)||p.some(q=>inQ(o.p,...q))||o.p.some(q=>inQ(p,...q))){hit=1;break}}if(hit){dup++;continue}
  const b={p,A,c,t:'yes',lv:0,ms:1};B.push(b);add++}log('ms bina',add,'cakisan',dup)}
{const R=[];for(const b of B)if(b.lv>0){const h=hNear(...b.c,14);if(h)R.push([h/b.lv,b.lv])}R.sort((a,b)=>a[0]-b[0]);log('kat kalibrasyon',R.length,'m/kat orta',R[R.length>>1]?.[0].toFixed(2),'10-90',R[R.length*.1|0]?.[0].toFixed(1),R[R.length*.9|0]?.[0].toFixed(1))}
log('buildings',B.length);
const dens=new Uint16Array(W*H);B.forEach(b=>{const i=Math.round((b.c[0]-X0)/C),j=Math.round((b.c[1]-Z0)/C);for(let q=-2;q<=2;q++)for(let p=-2;p<=2;p++){const k=(j+q)*W+i+p;if(k>=0&&k<W*H)dens[k]++}});
const lab=new Uint8Array(W*H);const nearPl=(x,z)=>{let b=-1,d=1e9;PL.forEach((p,i)=>{const s=Math.hypot(p.x-x,p.z-z)/(p.n=='Silivri'?1.9:p.k=='t'?1.5:1);if(s<d){d=s;b=i}});return d<2300?b+1:0};
for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i,x=X0+i*C,z=Z0+j*C;let r=dens[k]>=11;for(let q=-1;q<=1&&!r;q++)for(let p=-1;p<=1;p++)if(lc(x+p*40,z+q*40)==4){r=1;break}if(r)lab[k]=nearPl(x,z);else{const pi=PL.findIndex(p=>Math.hypot(p.x-x,p.z-z)<430);if(pi>=0&&near(x,z,48,e=>e.c>=3&&e.c<=7))lab[k]=pi+1}}
const lb=(x,z)=>{const i=Math.round((x-X0)/C),j=Math.round((z-Z0)/C);return i<0||j<0||i>=W||j>=H?0:lab[j*W+i]};
{const c={};lab.forEach(l=>l&&(c[PL[l-1].n]=(c[PL[l-1].n]||0)+1));log('labels',JSON.stringify(c))}
// urban ground class where dense
for(let j=0;j<LH;j++)for(let i=0;i<LW;i++){const k=j*LW+i;if((land[k]==0||land[k]==6)&&lab[Math.min(H-1,j>>1)*W+Math.min(W-1,i>>1)]&&dens[(j>>1)*W+(i>>1)]>=5)land[k]=4}
// speeds
E.forEach(e=>{if(!e.ms){const m=e.p[e.p.length>>1],u=lb(...m);e.ms=e.c==0?(e.link?60:120):e.link?50:u?(e.c<=1?70:e.c<=5?50:30):e.c<=1?(e.ow?110:90):e.c<=5?90:e.c==9?30:50;if(e.c>=6)e.ms=Math.min(e.ms,e.c==6?40:30)}});
// ---- buildings vs roads
const bg=new Map();const bkey=(x,z)=>Math.floor((x-X0)/50)+Math.floor((z-Z0)/50)*4096;const addB=b=>{b.R=Math.max(...b.p.map(q=>Math.hypot(q[0]-b.c[0],q[1]-b.c[1])));const k=bkey(...b.c);(bg.get(k)||bg.set(k,[]).get(k)).push(b)};
const inP=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!=(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const segD=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((x-a[0])*dx+(z-a[1])*dz)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
let rm=0,mv=0;for(const b of B){b.R=Math.max(...b.p.map(q=>Math.hypot(q[0]-b.c[0],q[1]-b.c[1])));let bad=0,pts;const org=b.p,oc=b.c;
 for(let it=0;it<7;it++){bad=0;pts=[...b.p];b.p.forEach((q,i)=>{const r=b.p[(i+1)%b.p.length],l=Math.hypot(r[0]-q[0],r[1]-q[1]);for(let s=4;s<l;s+=4)pts.push([q[0]+(r[0]-q[0])*s/l,q[1]+(r[1]-q[1])*s/l])});let W=null;
  for(const q of pts){const n=near(q[0],q[1],9);if(!n)continue;const m=n.d-.6;if(m<n.e.w/2&&(m<Math.min(1.9,n.e.w/2-.6)||n.e.c<5&&m<n.e.w/2-1)){const o=n.e.w/2-m;bad=1;if(!W||o>W.o)W={o,n,q}}}
  if(!bad){const n=near(b.c[0],b.c[1],b.R,e=>e.c<9);if(n&&b.A>40&&inP(b.p,n.x,n.z)){bad=1;W={o:n.e.w/2+1,n,q:[n.x,n.z]}}}
  if(!bad||it==6)break;const n=W.n;const s=Math.sign((b.c[0]-n.x)*-n.dz+(b.c[1]-n.z)*n.dx)||1;const pd=((W.q[0]-n.x)*-n.dz+(W.q[1]-n.z)*n.dx)*s;const d=Math.min(3,Math.max(.4,n.e.w/2+.7-pd));const mx=-n.dz*s*d,mz=n.dx*s*d;b.p=b.p.map(q=>[q[0]+mx,q[1]+mz]);b.c=[b.c[0]+mx,b.c[1]+mz];if(Math.hypot(b.c[0]-oc[0],b.c[1]-oc[1])>Math.min(9,3+b.R*.5))break}
 if(bad){b.dead=1;rm++;continue}if(b.c!=oc)mv++;
 for(const q of pts){const n=near(q[0],q[1],6);if(n&&n.d-.6<n.e.w/2)n.e.w=Math.max(3.4,2*(n.d-.6))}}log('kaydirilan',mv);
let BB=B.filter(b=>!b.dead);log('removed on road',rm);BB.forEach(addB);
// ---- POI
const O=L('poi').map(e=>{const la=e.lat??e.center?.lat,lo=e.lon??e.center?.lon;if(la==null)return null;const[x,z]=P(la,lo);return{x,z,t:e.tags||{},id:e.id}}).filter(o=>o&&inA(o.x,o.z));
const rnd=(()=>{let s=12345;return()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),(s^s>>>14)>>>0)/4294967296)})();
const nearB=(x,z,r)=>{let best=null,bd=r;const n=Math.ceil((r+40)/50);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)for(const b of bg.get(bkey(x+i*50,z+j*50))||[]){if(b.dead)continue;let d=1e9;if(inP(b.p,x,z))d=0;else for(let k=0;k<b.p.length;k++)d=Math.min(d,segD(x,z,b.p[k],b.p[(k+1)%b.p.length]));if(d<bd){bd=d;best=b}}return best};
// mosques
const mosques=[];for(const b of BB)if(b.t=='mosque'){b.dead=1;let ax=0,m=0;b.p.forEach((q,i)=>{const r=b.p[(i+1)%b.p.length],l=Math.hypot(r[0]-q[0],r[1]-q[1]);if(l>m){m=l;ax=Math.atan2(r[1]-q[1],r[0]-q[0])}});mosques.push([b.c[0],b.c[1],Math.min(26,Math.max(9,Math.sqrt(b.A))),ax,nm(b.nm)])}
for(const o of O)if(o.t.amenity=='place_of_worship'&&(o.t.religion||'muslim')=='muslim'&&!mosques.some(m=>Math.hypot(m[0]-o.x,m[1]-o.z)<45)){const b=nearB(o.x,o.z,8);const s=b&&b.A>60?Math.sqrt(b.A):12;if(b)b.dead=1;const n=near(o.x,o.z,14);if(!b&&n&&n.d<n.e.w/2+8)continue;mosques.push([o.x,o.z,Math.min(24,Math.max(9,s)),0.4,nm(o.t.name)])}
// every village must have one
for(const p of PL)if(!mosques.some(m=>Math.hypot(m[0]-p.x,m[1]-p.z)<700)){let ok=0;for(let r=30;r<300&&!ok;r+=12)for(let a=0;a<6.28;a+=.4){const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,n=near(x,z,40);if((!n||n.d>n.e.w/2+14)&&!nearB(x,z,14)&&lc(x,z)!=1){mosques.push([x,z,12,.3,nm(p.n+' Camii')]);ok=1;break}}log('mosque added',p.n,ok)}
// fuel
const conflicts=(cx,cz,dx,dz,hw,hd,self)=>{let c=0;for(let a=-1;a<=1;a+=.25)for(let b=-1;b<=1;b+=.4){const x=cx+dx*a*hw-dz*b*hd,z=cz+dz*a*hw+dx*b*hd;const n=near(x,z,14,e=>e!=self);if(n&&n.d<n.e.w/2+1)c+=n.e.c<8?4:1;if(lc(x,z)==1)c+=50}return c};
const fuel=[];for(const o of O)if(o.t.amenity=='fuel'){if(fuel.some(f=>Math.hypot(f.x-o.x,f.z-o.z)<60))continue;let n=near(o.x,o.z,110,e=>e.c<=5&&!e.br);if(!n)n=near(o.x,o.z,110,e=>e.c<=6);if(!n)continue;
 let best=null;for(const sh of[0,25,-25,50,-50,80,-80])for(const ex of[0,6,14]){const m=near(n.x+n.dx*sh,n.z+n.dz*sh,30,e=>e==n.e);if(!m)continue;let sd=Math.sign((o.x-m.x)*-m.dz+(o.z-m.z)*m.dx)||1;for(const s2 of m.e.ow?[sd]:[sd,-sd]){const d=m.e.w/2+13+ex,cx=m.x-m.dz*s2*d,cz=m.z+m.dx*s2*d;const pen=conflicts(cx,cz,m.dx,m.dz,20,11,n.e)*3+Math.abs(sh)*.05+ex*.2+(s2!=sd?3:0)+Math.max(0,m.e.r[m.i]||0)*20;if(!best||pen<best.pen)best={pen,x:cx,z:cz,dx:m.dx*s2,dz:m.dz*s2,y:Math.max(m.e.Y[m.i],1.2)}}}
 if(!best||best.pen>60)continue;let nme=o.t.name||o.t.brand||'Akaryakıt';fuel.push({x:best.x,z:best.z,dx:best.dx,dz:best.dz,n:nme});}
for(const f of fuel)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const b of bg.get(bkey(f.x+i*50,f.z+j*50))||[]){const rx=(b.c[0]-f.x)*f.dx+(b.c[1]-f.z)*f.dz,rz=-(b.c[0]-f.x)*f.dz+(b.c[1]-f.z)*f.dx;if(Math.abs(rx)<21+b.R*.7&&Math.abs(rz)<13+b.R*.7)b.dead=1}
log('fuel',fuel.length,fuel.map(f=>f.n).join(','));
// classify & synth
BB=BB.filter(b=>!b.dead);for(const b of BB){const l=lab[Math.round((b.c[1]-Z0)/C)*W+Math.round((b.c[0]-X0)/C)],pl=l?PL[l-1]:null,lu=lc(...b.c),t=b.t,A=b.A;const rs=rnd();
 const big=pl&&pl.k=='t';let T=0,h;
 if(t=='greenhouse')T=3;else if(/industrial|warehouse|factory/.test(t)||lu==5&&A>220&&t=='yes'||A>1400&&t=='yes')T=2;else if(/school|public|hospital|university|civic|government|train_station|dormitory|kindergarten/.test(t))T=6;else if(/commercial|retail|office|hotel|supermarket/.test(t))T=7;else if(t=='apartments')T=1;else if(A<38||/shed|garage|hut|roof|farm_aux|barn|stable/.test(t))T=5;else if(big&&A>130&&t!='house'&&pl.n=='Silivri'&&rs<.8)T=1;else if(big&&A>190&&t!='house')T=rs<.7?1:0;else T=0;
 const g=hNear(...b.c,Math.max(12,b.R*.6)),fl=b.lv||Math.max(1,Math.min(A<45?2:A<110?5:9,Math.round((g||(big?11:5.5))*.7/3)));
 if(T<2&&t!='house')T=fl>=4||fl==3&&A>150&&big?1:0;if(T==1&&fl<3&&!b.lv&&!big)T=0;
 if(T==5&&fl>1&&A>38)T=0;
 h=b.lv?b.lv*3+.6:T==0||T==1?fl*3+.6:T==2?Math.max(5,Math.min(13,g*.8||6.5)):T==3?3.6:T==5?2.8:T==6?Math.max(6.6,Math.min(15.6,fl*3+.6)):T==7?Math.max(4.2,Math.min(18.6,fl*3+.6)):fl*3;b.T=T;b.h=h}
let syn=0;for(const e of []){if(e.c<3||e.c>7||e.br||e.link||e.unp&&e.c>6)continue;for(let s=14;s<e.len-12;s+=17){let i=0;while(e.s[i+1]<s)i++;const a=e.p[i],b=e.p[i+1],l=e.s[i+1]-e.s[i],t=(s-e.s[i])/l,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;const L0=lb(x,z);if(!L0||e.r[i]>1)continue;const gi=Math.round((x-X0)/C),gj=Math.round((z-Z0)/C);if(dens[gj*W+gi]>14)continue;
 for(const sd of[1,-1]){if(rnd()<.42)continue;const w=4.2+rnd()*2,d=3.8+rnd()*1.6,off=e.w/2+3.5+rnd()*4+d,cx=x-dz*sd*off,cz=z+dx*sd*off;const lu=lc(cx,cz);if(lu==1||lu==2||lu==9||lu==7)continue;const R=Math.hypot(w,d);if(nearB(cx,cz,R+2))continue;const n=near(cx,cz,R+8);if(n&&n.d<n.e.w/2+R*.85)continue;if(fuel.some(f=>Math.hypot(f.x-cx,f.z-cz)<38)||mosques.some(m=>Math.hypot(m[0]-cx,m[1]-cz)<m[2]*.8+12))continue;
  const p=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[cx+dx*u-dz*v,cz+dz*u+dx*v]);const nb={p,A:4*w*d,c:[cx,cz],T:0,h:rnd()<.5?3.5:6.4};if(area(p)<0)p.reverse();BB.push(nb);addB(nb);syn++}}}
log('synth houses',syn);
// shop boards on walls
const cat=t=>t.amenity=='pharmacy'?1:t.shop=='supermarket'||t.shop=='convenience'?2:/bakery|pastry|confectionery/.test(t.shop||'')?3:/restaurant|cafe|fast_food/.test(t.amenity||'')?4:t.amenity=='bank'?5:/school|kindergarten|hospital|clinic|police|townhall|post_office|library|community_centre/.test(t.amenity||'')?6:t.shop?7:0;
const boards=[];const usedW=new Map();for(const o of O){const c=cat(o.t);if(!c||!o.t.name||o.t.name.length>34)continue;const b=nearB(o.x,o.z,22);if(!b||b.T==3||b.T==5)continue;let best=null;b.p.forEach((q,i)=>{const r=b.p[(i+1)%b.p.length],l=Math.hypot(r[0]-q[0],r[1]-q[1]);if(l<3.2)return;const mx=(q[0]+r[0])/2,mz=(q[1]+r[1])/2,nx=(r[1]-q[1])/l,nz=-(r[0]-q[0])/l;const n=near(mx+nx*3,mz+nz*3,45,e=>e.c<9);if(!n)return;const f=((n.x-mx)*nx+(n.z-mz)*nz)/(Math.hypot(n.x-mx,n.z-mz)||1);const sc=n.d+(f<.2?40:0)-Math.min(l,12)*.5+segD(o.x,o.z,q,r)*.6;if(!best||sc<best.sc)best={sc,q,r,l,nx,nz,k:i}});if(!best)continue;
 const ow=usedW.get(b)||usedW.set(b,{}).get(b);const cap=Math.floor(best.l/4.4)||1,u=ow[best.k]=(ow[best.k]||0)+1;if(u>cap)continue;const w=Math.min(best.l/cap*.92,6.5),t=(u-.5)/cap;boards.push([best.q[0]+(best.r[0]-best.q[0])*t+best.nx*.12,best.q[1]+(best.r[1]-best.q[1])*t+best.nz*.12,best.nx,best.nz,w,nm(o.t.name),c])}
log('boards',boards.length);
// ---- routing
const spd=e=>[110,85,65,70,60,38,26,14,12,8][e.c]*(e.link?.6:1)*(e.unp?.4:1)/3.6;
const out=Array.from({length:NV},()=>[]),inn=Array.from({length:NV},()=>[]);E.forEach((e,i)=>{out[e.a].push([i,e.b,0]);inn[e.b].push([i,e.a,0]);if(!e.ow){out[e.b].push([i,e.a,1]);inn[e.a].push([i,e.b,1])}});
class PQ{constructor(){this.a=[]}push(k,v){const a=this.a;let i=a.push([k,v])-1;while(i){const p=i-1>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}}pop(){const a=this.a,r=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[i][0]<=a[c][0])break;[a[c],a[i]]=[a[i],a[c]];i=c}}return r}get n(){return this.a.length}}
function dij(src,g,costf){const d=new Float64Array(NV).fill(Infinity),pe=new Int32Array(NV).fill(-1);const q=new PQ;for(const s of src){d[s]=0;q.push(0,s)}while(q.n){const[k,v]=q.pop();if(k>d[v])continue;for(const[ei,o,r]of g[v]){const c=k+costf(E[ei],r);if(c<d[o]){d[o]=c;pe[o]=ei*2+r;q.push(c,o)}}}return{d,pe}}
const cost=e=>e.len/spd(e)+(e.c>=6?2:.6);
// main component from Otogar
const otg=P(41.0731,28.2642);const on=near(...otg,150,e=>e.c<=6&&e.c>0);const sv=on.e.b;log('otogar road',names[on.e.nm],on.e.c,on.d.toFixed(0));
const fw=dij([sv],out,cost),bw=dij([sv],inn,cost);let scc=0;E.forEach(e=>{e.ok=isFinite(fw.d[e.a])&&isFinite(bw.d[e.b])?1:0;scc+=e.ok});log('reachable edges',scc,'/',E.length);
const snap=(x,z,f=e=>e.c<=6&&e.c>0)=>{const n=near(x,z,900,e=>e.ok&&!e.link&&!e.br&&f(e));if(!n)throw 'snap '+x+' '+z;return n};
PL.forEach(p=>{const n=near(p.x,p.z,250,e=>e.ok&&e.c>=2&&e.c<=5&&!e.link)||snap(p.x,p.z);p.v=n.t<.5&&!n.e.ow?n.e.a:n.e.b});
// ---- direction signs
const dest=PL.map(p=>({n:p.n,k:p.k=='t'?1:0,big:p.n=='Silivri'?2:p.k=='t'?1:0,vs:[p.v]}));
for(const[n,,la,lo]of FAR){const[x,z]=P(la,lo);let c=[];for(let v=0;v<NV;v++)c.push([Math.hypot(vXY[v][0]-x,vXY[v][1]-z),v]);const maj=new Set();E.forEach(e=>{if(e.ok&&e.c<=3){maj.add(e.a);maj.add(e.b)}});c=c.filter(q=>maj.has(q[1])).sort((a,b)=>a[0]-b[0]).slice(0,3);dest.push({n,big:3,vs:c.map(q=>q[1])})}
const farKm={'İstanbul':38,'Çatalca':2,'Edirne':155,'Çorlu':28,'Tekirdağ':55,'Çerkezköy':1};
for(const d of dest){const r=dij(d.vs,inn,cost);d.nx=r.pe;d.t=r.d;const kd=new Float64Array(NV).fill(-1);d.vs.forEach(v=>kd[v]=0);const km=v=>{const st=[];while(kd[v]<0&&r.pe[v]>=0){st.push(v);const pe=r.pe[v],e=E[pe>>1];v=(pe&1)?e.a:e.b}if(kd[v]<0)return 1e9;let k=kd[v];while(st.length){const u=st.pop();k+=E[r.pe[u]>>1].len;kd[u]=k}return k};d.km=km}
const dirAt=(e,end,out)=>{const n=e.p.length,k=Math.min(n-1,3);const a=end?e.p[n-1]:e.p[0],b=end?e.p[n-1-k]:e.p[k];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]};
const signs=[];const sgrid=[];const tooClose=(x,z,dx,dz,r)=>sgrid.some(s=>Math.hypot(s[0]-x,s[1]-z)<r&&s[2]*dx+s[3]*dz>.3);
const posOn=(e,s)=>{s=Math.max(.01,Math.min(e.len-.01,s));let i=0;while(e.s[i+1]<s)i++;const t=(s-e.s[i])/(e.s[i+1]-e.s[i]),a=e.p[i],b=e.p[i+1],l=e.s[i+1]-e.s[i];return{x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,y:e.Y[i]+(e.Y[i+1]-e.Y[i])*t,i}};
function back(ei,rev,dist){ // walk back from the end of directed edge
 let e=E[ei],r=rev,rem=dist;for(let k=0;k<12;k++){if(e.len>=rem||0){const p=posOn(e,r?rem:e.len-rem);return{...p,dx:r?-p.dx:p.dx,dz:r?-p.dz:p.dz,e}}rem-=e.len;const v=r?e.b:e.a;const c=inn[v].filter(q=>E[q[0]]!=e&&E[q[0]].c<=e.c+1);if(!c.length)break;const nx=c.sort((a,b)=>E[a[0]].c-E[b[0]].c)[0];e=E[nx[0]];r=nx[2]}const p=posOn(e,r?e.len-1:1);return{...p,dx:r?-p.dx:p.dx,dz:r?-p.dz:p.dz,e}}
const place=(p,sideOff=1.6)=>[p.x-p.dz*(p.e.w/2+sideOff),p.z+p.dx*(p.e.w/2+sideOff)]; // right side (x east,z south): right of dir (dx,dz) = (-dz,dx)
const jobs=[];for(let v=0;v<NV;v++){if(out[v].length<2)continue;for(const[ei,u,r]of inn[v]){const e=E[ei];if(!e.ok||e.c>5||e.unp||e.rb)continue;const ex=out[v].filter(q=>q[0]!=ei);if(!ex.length)continue;
 const groups=new Map();for(const d of dest){const pe=d.nx[v];if(pe<0||(pe>>1)==ei)continue;const o=E[pe>>1];if(o.c>5&&!(o.c==6&&d.km(v)<2500))continue;let km=d.km(v);if(d.big==3)km+=farKm[d.n]*1000;if(d.big<3&&km>(d.big==2?45000:d.big==1?26000:17000)||km<500)continue;if(d.big==3&&e.c>3)continue;
  // must be reached via this edge: not a detour
  if(d.t[u]<d.t[v]-1)continue;(groups.get(pe)||groups.set(pe,[]).get(pe)).push({n:d.n,km,b:d.big})}
 if(!groups.size)continue;const majorEx=ex.filter(q=>E[q[0]].c<=5);if(majorEx.length<2&&groups.size<2)continue;jobs.push({v,ei,r,e,groups})}}
jobs.sort((a,b)=>b.groups.size-a.groups.size||a.e.c-b.e.c);
for(const j of jobs){const{e,ei,r,v}=j;const inD=dirAt(e,!r);const h=[-inD[0],-inD[1]];const rows=[];for(const[pe,l]of j.groups){const o=E[pe>>1];const od=dirAt(o,pe&1);const an=Math.atan2(h[0]*od[1]-h[1]*od[0],h[0]*od[0]+h[1]*od[1]);const ar=an<-1.95?5:an<-.75?0:an<-.22?1:an<=.22?2:an<=.75?3:4;l.sort((a,b)=>b.b-a.b||a.km-b.km);const vil=l.filter(q=>q.b<2).sort((a,b)=>a.km-b.km);const pick=[];if(vil[0])pick.push(vil[0]);const bg=l.find(q=>q.b>=2);if(bg)pick.push(bg);if(vil[1]&&pick.length<2)pick.push(vil[1]);pick.forEach(q=>rows.push([ar,q.n,Math.max(1,Math.round(q.km/1000))]))}
 const uq=new Set(rows.map(q=>q[0]));if(rows.length<1||uq.size<2&&rows[0][0]==2)continue;rows.sort((a,b)=>[2,1,3,0,4,5].indexOf(a[0])-[2,1,3,0,4,5].indexOf(b[0]));const p=back(ei,r,e.c<=1?110:e.c<=3?48:28);const[x,z]=place(p,e.c<=1?2.6:1.8);if(tooClose(x,z,p.dx,p.dz,e.c<=1?260:150))continue;sgrid.push([x,z,p.dx,p.dz]);signs.push({t:0,s:e.c==0?0:e.c<=2?1:2,x,z,dx:p.dx,dz:p.dz,y:p.y,r:rows.slice(0,5)})}
log('dir signs',signs.length);
// gantry/exit signs from destination tags
let ga=0;const seenD=new Set();E.forEach((e,ei)=>{if(!e.ds||e.c>3)return;const p=posOn(e,Math.min(12,e.len/3));const k=e.ds+Math.round(p.x/300)+','+Math.round(p.z/300);if(seenD.has(k))return;seenD.add(k);const x=p.x-p.dz*(e.w/2+2),z=p.z+p.dx*(e.w/2+2);signs.push({t:1,s:e.c==0?0:1,x,z,dx:p.dx,dz:p.dz,y:p.y,r:e.ds.split(';').slice(0,4).map(s=>s=='Silvri'?'Silivri':s),rf:e.rf});ga++});
// settlement signs, speed signs
let ns=0;const done=new Set();for(const e of E){if(e.c>5||e.c==0||e.link||e.unp||!e.ok)continue;for(let s=8;s<e.len;s+=20){const a=posOn(e,s-8),b=posOn(e,Math.min(e.len,s+12));const la=lb(a.x,a.z),l2=lb(b.x,b.z);if(la==l2)continue;
  const ent=(p,l,dir)=>{const dd=[p.dx*dir,p.dz*dir];const run=(q)=>{let c=0;for(let k=1;k<=6;k++)if(lb(p.x+dd[0]*q*k*50,p.z+dd[1]*q*k*50)==l)c++;return c};if(run(1)<4||run(-1)>1)return;const key=l+','+Math.round(p.x/350)+','+Math.round(p.z/350)+','+Math.round(Math.atan2(dd[1],dd[0]));if(done.has(key)||signs.some(q=>q.t==2&&q.n==PL[l-1].n&&Math.hypot(q.x-p.x,q.z-p.z)<350&&q.dx*dd[0]+q.dz*dd[1]>.3))return;done.add(key);
   const o=e.w/2+1.7;signs.push({t:2,x:p.x-dd[1]*o,z:p.z+dd[0]*o,dx:dd[0],dz:dd[1],y:p.y,n:PL[l-1].n});ns++;if(!e.ow)signs.push({t:3,x:p.x+dd[1]*o,z:p.z-dd[0]*o,dx:-dd[0],dz:-dd[1],y:p.y,n:PL[l-1].n})};
  if(l2)ent(b,l2,1);if(la&&!e.ow)ent(a,la,-1);if(la&&!l2&&e.ow&&!signs.some(q=>q.t==3&&Math.hypot(q.x-b.x,q.z-b.z)<350)){const o=e.w/2+1.7;signs.push({t:3,x:b.x-b.dz*o,z:b.z+b.dx*o,dx:b.dx,dz:b.dz,y:b.y,n:PL[la-1].n})}}}
{const h=new Set(signs.filter(s=>s.t==2).map(s=>s.n));log('settlement signs',ns,'missing:',PL.filter(p=>!h.has(p.n)).map(p=>p.n).join(','))}
const spS=[];for(let v=0;v<NV;v++)for(const[ei,,r]of out[v]){const e=E[ei];if(e.c>5||e.link||e.len<60||e.unp)continue;const pv=inn[v].filter(q=>q[0]!=ei&&E[q[0]].c<=5);if(!pv.length||pv.every(q=>E[q[0]].ms==e.ms))continue;const q=posOn(e,r?e.len-20:20);const d=r?-1:1,dx=q.dx*d,dz=q.dz*d;if(spS.some(s=>Math.hypot(s.x-q.x,s.z-q.z)<220&&s.dx*dx+s.dz*dz>.3))continue;const o=e.w/2+1.3;const s={t:4,x:q.x-dz*o,z:q.z+dx*o,dx,dz,y:q.y,v:e.ms};spS.push(s);signs.push(s)}
// ref shields / km along majors
for(const e of E){if(!e.rf||e.c>3||e.link||e.len<500)continue;for(let s=350;s<e.len;s+=3500){const q=posOn(e,s),o=e.w/2+1.6;signs.push({t:5,x:q.x-q.dz*o,z:q.z+q.dx*o,dx:q.dx,dz:q.dz,y:q.y,n:names[e.rf].split(/[;,]/)[0],s:e.c==0?0:1})}}
// street names in towns
const strS=new Set();for(let v=0;v<NV;v++){if(out[v].length<3)continue;const[x,z]=vXY[v];if(!lb(x,z))continue;for(const[ei,,r]of out[v]){const e=E[ei];if(!e.nm||e.c>7||e.c<2)continue;const k=e.nm+','+Math.round(x/260)+','+Math.round(z/260);if(strS.has(k))continue;strS.add(k);const q=posOn(e,r?e.len-Math.min(9,e.len/2):Math.min(9,e.len/2)),o=e.w/2+.9;signs.push({t:6,x:q.x-q.dz*o,z:q.z+q.dx*o,dx:q.dx,dz:q.dz,y:q.y,n:names[e.nm]});break}}
// gerçek dur levhaları, yaya geçitleri, okullar, kasisler (OSM düğümleri) ; keskin viraj uyarıları ve oklu paneller
const zeb=[];{const cnt={};const add=(t,q,d,o,x={},gap=60)=>{const dx=q.dx*d,dz=q.dz*d;const X=q.x-dz*(q.e.w/2+o),Z=q.z+dx*(q.e.w/2+o);if(signs.some(s=>s.t>=11&&(s.t==t)&&Math.hypot(s.x-X,s.z-Z)<gap&&s.dx*dx+s.dz*dz>.3)||signs.some(s=>Math.hypot(s.x-X,s.z-Z)<3.5&&s.dx*dx+s.dz*dz>.3))return;cnt[t]=(cnt[t]||0)+1;signs.push({t,x:X,z:Z,dx,dz,y:q.y??q.e.Y[q.i],...x})};
 for(const o of O){const h=o.t.highway;if(h=='stop'){const n=near(o.x,o.z,10,e=>e.c<=8&&!e.unp);if(!n)continue;const d=n.e.ow?1:n.s>n.e.len/2?1:-1;add(11,n,d,.9,{},12)}
  if(h=='crossing'){const n=near(o.x,o.z,9,e=>e.c<=7&&!e.unp&&!e.rb);if(!n||zeb.some(z=>Math.hypot(z[0]-n.x,z[1]-n.z)<9))continue;zeb.push([n.x,n.z,n.dx,n.dz,n.e.w,n.e.Y[n.i]]);const u=o.t.crossing;if(u!='traffic_signals')for(const d of n.e.ow?[1]:[1,-1])add(14,{...posOn(n.e,n.s-d*3),e:n.e},d,.9,{},14)}
  if(o.t.traffic_calming=='bump'){const n=near(o.x,o.z,10,e=>e.c<=8);if(n)for(const d of n.e.ow?[1]:[1,-1])add(13,{...posOn(n.e,n.s-d*20),e:n.e},d,.9,{k:'bump'})}
  if(o.t.amenity=='school'){const n=near(o.x,o.z,90,e=>e.c<=6&&e.c>=2&&!e.unp&&!e.link);if(n)for(const d of n.e.ow?[1]:[1,-1])add(13,{...posOn(n.e,n.s-d*45),e:n.e},d,.9,{k:'okul'},120)}}
 for(const e of E){if(e.c<2||e.c>5||e.link||e.unp||e.rb||!e.ok||e.len<70)continue;
  if(e.ov)for(const d of e.ow?[1]:[1,-1])add(15,{...posOn(e,d>0?30:e.len-30),e},d,1,{},400);
  let ls=-999;for(let s=26;s<e.len-26;s+=8){const a=posOn(e,s-24),b=posOn(e,s+24),x=a.dx*b.dz-a.dz*b.dx,an=Math.atan2(x,a.dx*b.dx+a.dz*b.dz);if(Math.abs(an)<.62||s-ls<110)continue;const m=posOn(e,s);if(lb(m.x,m.z)&&e.c>3)continue;ls=s;for(const d of e.ow?[1]:[1,-1]){const sg=Math.sign(an)*d,ap=d>0?s-95:e.len-(s+95);add(13,{...posOn(e,ap<4?(d>0?4:e.len-4):s-d*95),e},d,1.1,{k:sg>0?'sag':'sol'},70);
    if(Math.abs(an)>.85)for(const k of[-14,-5,4,13]){const q=posOn(e,s+k*d),o=e.w/2+1.4,sd=sg>0?-1:1;const X=q.x-q.dz*o*sd*d,Z=q.z+q.dx*o*sd*d;signs.push({t:16,x:X,z:Z,dx:q.dx*d,dz:q.dz*d,y:q.y,k:sg>0?1:0});cnt[16]=(cnt[16]||0)+1}}}}
 // tali yoldan ana yola: yol ver
 for(let v=0;v<NV;v++){const mn=out[v].reduce((m,q)=>Math.min(m,E[q[0]].c),9);if(mn>4||mn<1)continue;for(const[ei,,r]of inn[v]){const e=E[ei];if(e.c<mn+2||e.c>(mn<=2?7:5)||e.unp||e.len<25)continue;const q={...posOn(e,r?4:e.len-4),e},d=r?-1:1;if(signs.some(s=>s.t==11&&Math.hypot(s.x-q.x,s.z-q.z)<18))continue;add(12,q,d,.9,{},14)}}
 log('levhalar',JSON.stringify(cnt),'yaya geçidi',zeb.length)}
log('signs total',signs.length);
// ---- signals, cams
const lights=[],cams=[];for(const o of O){if(o.t.highway=='traffic_signals'){const n=near(o.x,o.z,14,e=>e.c<=6);if(!n)continue;const push=(d)=>{const dx=n.dx*d,dz=n.dz*d;if(lights.some(l=>Math.hypot(l[0]-n.x,l[1]-n.z)<16&&l[2]*dx+l[3]*dz>.5))return;lights.push([n.x,n.z,dx,dz,n.e.w,n.e.Y[n.i]])};push(1);if(!n.e.ow)push(-1)}
 if(o.t.highway=='speed_camera'){const n=near(o.x,o.z,40,e=>e.c<=4);if(n)cams.push([n.x,n.z,n.dx,n.dz,n.e.w,n.e.Y[n.i],n.e.ms,n.e.ow])}}
log('lights',lights.length,'cams',cams.length);
// ---- lines
const osmStops=[];for(const o of O)if(o.t.highway=='bus_stop'||o.t.public_transport=='platform'){const n=near(o.x,o.z,28,e=>e.ok&&e.c>0&&e.c<=6&&!e.link);if(!n)continue;const sd=n.e.ow?1:Math.sign((o.x-n.x)*-n.dz+(o.z-n.z)*n.dx)||1;osmStops.push({x:n.x,z:n.z,dx:n.dx*sd,dz:n.dz*sd,ei:n.ei,s:n.s,rev:sd<0?1:0,n:o.t.name||''})}
log('osm stops',osmStops.length);
const pt=n=>n=='otogar'?{...on,v:sv}:null;const cPrison=P(41.0838,28.1465);
const extraPt={otogar:otg,cezaevi:cPrison,mimarsinan:P(41.0851,28.2406),yenimah:P(41.1039,28.2756)};
const LN=[['BL300','Silivri – Selimpaşa – Celaliye – Kamiloba',73.5,['otogar','Silivri','Selimpaşa','Celaliye','Kamiloba']],['BL302','Silivri – Mimar Sinan Mahallesi',28,['otogar','Silivri','mimarsinan']],['BL303','Silivri – Yeni Mahalle',28,['Silivri','otogar','yenimah']],['BL306','Silivri – Akören – Bekirli',98.5,['otogar','Silivri','Akören','Bekirli']],['BL307','Silivri – Büyük Çavuşlu – Beyciler',171,['otogar','Silivri','Büyük Çavuşlu','Beyciler']],['BL309','Silivri – Büyük Sinekli – Danamandıra – Gümüşpınar',165,['otogar','Silivri','Alipaşa','Küçük Kılıçlı','Büyük Kılıçlı','Büyük Sinekli','Küçük Sinekli','Danamandıra','Gümüşpınar']],['BL311','Silivri – Alipaşa – Fener – Kurfallı',77,['otogar','Silivri','Alipaşa','Fener','Kurfallı']],['BL313','Silivri – Çayırdere – Hallaçlı',132,['otogar','Silivri','Alipaşa','Büyük Kılıçlı','Çayırdere','Hallaçlı']],['BL313S','Silivri – Çayırdere – Sayalar',119,['otogar','Silivri','Alipaşa','Büyük Kılıçlı','Çayırdere','Sayalar']],['BL314','Silivri – Büyük Kılıçlı – Seymen',69,['otogar','Silivri','Alipaşa','Büyük Kılıçlı','Seymen']],['BL318','Silivri – Semizkumlar – Çanta',73.5,['otogar','Silivri','Semizkumlar','Çanta']],['BL320','Silivri – Çeltik – Yolçatı',83.5,['otogar','Silivri','Semizkumlar','Çeltik','Yolçatı']],['BL322','Silivri – Kavaklı – Ortaköy',69,['otogar','Silivri','Kavaklı','Ortaköy']],['BL322S','Selimpaşa – Ortaköy – Kadıköy',55.5,['Selimpaşa','Ortaköy','Kadıköy']],['BL323','Silivri – Semizkumlar – Gümüşyaka',72.5,['otogar','Silivri','Semizkumlar','Gümüşyaka']],['BL324','Silivri – Kadıköy',83.5,['otogar','Silivri','Kavaklı','Ortaköy','Kadıköy']],['BL325','Silivri – Semizkumlar – Değirmenköy',82,['otogar','Silivri','Semizkumlar','Değirmenköy']],['BL326','Silivri – Gazitepe',63.5,['otogar','Silivri','Gazitepe']],['BL329','Otogar – Şehir İçi – Silivri Cezaevi',69,['otogar','Silivri','Semizkumlar','cezaevi']]];
const vOf=n=>{if(extraPt[n]){if(n=='otogar')return sv;const q=snap(...extraPt[n]);return q.t<.5&&!q.e.ow?q.e.a:q.e.b}return PL.find(p=>p.n==n).v};
const lcost=e=>e.len/spd(e)+(e.c>=6?6:1)+(e.c==0?e.len/8:0)+(e.unp?e.len/2:0);
const cardinal=(x,z)=>{const l=lb(x,z);return l?PL[l-1].n:null};
function path(wps){let res=[];const marks=[];for(let k=0;k+1<wps.length;k++){const s=vOf(wps[k]),t=vOf(wps[k+1]);const r=dij([s],out,lcost);const seq=[];let v=t;while(v!=s){const pe=r.pe[v];if(pe<0)throw 'no path '+wps[k]+'>'+wps[k+1];seq.push(pe);const e=E[pe>>1];v=(pe&1)?e.b:e.a}res=res.concat(seq.reverse());marks.push([res.length,wps[k+1]])}
 // drop immediate U-turn spurs
 const keep=new Set(marks.filter(m=>PL.find(p=>p.n==m[1])?.k=='v').map(m=>res[m[0]-1]));for(let i=0;i+1<res.length;)if((res[i]^1)==res[i+1]&&!E[res[i]>>1].ow&&!keep.has(res[i])){res.splice(i,2);i=Math.max(0,i-1)}else i++;return res}
const stops=[];const stopKey=new Map();
function mkStops(seq,wps){const got=new Set();const list=[];let S=0;const cand=[];for(const pe of seq){const e=E[pe>>1],r=pe&1;for(const o of osmStops)if(o.ei==pe>>1&&(e.ow||o.rev==r))cand.push([S+(r?e.len-o.s:o.s),o.n,1]);S+=e.len;const ev=r?e.a:e.b;for(const w of wps.slice(1,-1)){if(got.has(w))continue;const pl=PL.find(p=>p.n==w);if(pl&&ev==pl.v&&S>200){got.add(w);cand.push([S-22,w=='Silivri'?'Silivri Merkez':w+' Meydan',2])}}}cand.sort((a,b)=>a[0]-b[0]);
 const at=s=>{let q=0;for(const pe of seq){const e=E[pe>>1];if(q+e.len>=s){const r=pe&1,p=posOn(e,r?e.len-(s-q):s-q);return{...p,dx:r?-p.dx:p.dx,dz:r?-p.dz:p.dz,e,pe}}q+=e.len}return at(S-.5)};
 const use=[[25,'',2]];for(const c of cand){if(c[0]>=S-150)continue;const l=use.at(-1);if(c[0]-l[0]>330)use.push(c);else if(c[2]==2&&l[2]!=2)use[use.length-1]=c}use.push([S-15,'',2]);
 for(let i=0;i+1<use.length;i++){const gap=use[i+1][0]-use[i][0];const m=at(use[i][0]+gap/2);const town=cardinal(m.x,m.z);const lim=town?900:2600;if(gap>lim){const n=Math.min(40,Math.round(gap/(town?600:1900)));const a=[];for(let k=1;k<=n-0&&n>1;k++)if(k<n)a.push([use[i][0]+gap*k/n,'',0]);use.splice(i+1,0,...a);i+=a.length}}
 const nmC={};use.forEach(([s,n,f],i)=>{let p=at(s);for(let k=0;k<14&&f<2&&(p.e.c<=1&&p.e.link||p.e.br||(p.e.r[p.i]||0)>.8||p.e.rb);k++){s+=20;p=at(Math.min(S-5,s))}const pl=cardinal(p.x,p.z);const st=p.e.nm?names[p.e.nm]:'';let name=n;if(i==0||i==use.length-1){const w=i?wps.at(-1):wps[0];name={otogar:'Silivri Otogarı',cezaevi:'Marmara Cezaevi',mimarsinan:'Mimar Sinan Mah.',yenimah:'Yeni Mahalle',belkonut:'Belediye Konutları',sahil:'Silivri Sahil'}[w]||(w=='Silivri'?'Silivri Merkez':w+' Meydan')}
  if(!name){if(pl){name=st&&st.length<24&&st!=pl?st:pl}else{let b=null,d=1e9;PL.forEach(q=>{const u=Math.hypot(q.x-p.x,q.z-p.z);if(u<d){d=u;b=q}});name=b.n+' Sapağı'}}
  name=name.replace(/ (Otobüs )?Durağı$/,'').replace('Caddesi','Cd.').replace('Sokağı','Sk.').replace('Sokak','Sk.').replace('Bulvarı','Blv.').replace('Mahallesi','Mah.');nmC[name]=(nmC[name]||0)+1;if(nmC[name]>1)name+=' '+nmC[name];
  const k=Math.round(p.x/30)+','+Math.round(p.z/30)+','+Math.round(Math.atan2(p.dz,p.dx)/1.5);let id=stopKey.get(k);if(id==null){id=stops.length;stops.push([+p.x.toFixed(1),+p.z.toFixed(1),+p.dx.toFixed(3),+p.dz.toFixed(3),+p.e.w.toFixed(1),+p.y.toFixed(2),name,pl||'']);stopKey.set(k,id)}
  if(!list.some(q=>q[0]==id))list.push([id,Math.round(s)])});return{list,len:Math.round(S)}}
const lines=[];for(const[c,n,f,w]of LN){try{const go=path(w),bk=path([...w].reverse());const a=mkStops(go,w),b=mkStops(bk,[...w].reverse());lines.push({c:c.replace(/S$/,''),n,f,w,go,bk,gs:a.list,bs:b.list,gl:a.len,bl:b.len});log(c,n,'|',(a.len/1000).toFixed(1)+'km',(b.len/1000).toFixed(1)+'km','stops',a.list.length,b.list.length,'maxunp',go.filter(q=>E[q>>1].unp).length)}catch(x){log('LINE FAIL',c,x)}}
// hat güzergâhında dönüşe taşan binaları kaldır
{let k=0;const done=new Set();for(const l of lines)for(const sq of[l.go,l.bk]){let P0=[];for(const pe of sq){const e=E[pe>>1],r=pe&1;const o=e.ow?0:e.w/4;for(let s=1;s<e.len;s+=2){const p=posOn(e,r?e.len-s:s),dx=r?-p.dx:p.dx,dz=r?-p.dz:p.dz;P0.push([p.x-dz*o,p.z+dx*o])}}
 for(let j=0;j<P0.length;j++){let x=0,z=0,n=0;for(let q=Math.max(0,j-3);q<=Math.min(P0.length-1,j+3);q++){x+=P0[q][0];z+=P0[q][1];n++}x/=n;z/=n;const key=Math.round(x)+','+Math.round(z);if(done.has(key))continue;done.add(key);const b=nearB(x,z,2.7);if(b){b.dead=1;k++}}}
 BB=BB.filter(b=>!b.dead);log('route clear',k,BB.length)}
// reindex kept; power, wind
const wind=X.filter(e=>e.tags['generator:source']=='wind').map(e=>P(e.lat,e.lon)).filter(p=>inA(...p));
const pow=X.filter(e=>e.tags.power=='line').map(e=>e.geometry.map(g=>P(g.lat,g.lon)));const powO=[];for(const l of pow){let r=[];for(const p of l){if(inA(...p))r.push(+p[0].toFixed(1),+p[1].toFixed(1));else{if(r.length>2)powO.push(r);r=[]}}if(r.length>2)powO.push(r)}
const masts=X.filter(e=>/mast|water_tower/.test(e.tags.man_made||'')).map(e=>[...P(e.lat,e.lon),e.tags.man_made=='mast'?0:1]).filter(p=>inA(p[0],p[1]));
const tolls=X.filter(e=>e.tags.barrier=='toll_booth').map(e=>P(e.lat??e.bounds.minlat,e.lon??e.bounds.minlon)).filter(p=>inA(...p));
const railO=[];for(const r of rail){let q=[];for(const p of r.p){if(inA(...p))q.push(p);else{if(q.length>1)railO.push(q);q=[]}}if(q.length>1)railO.push(q)}
const mon=O.filter(o=>o.t.historic&&/heykel|büst|anıt|kale|sur|tank/i.test(o.t.name||'')).map(o=>[o.x,o.z,nm(o.t.name)]);
// ---- write
fs.mkdirSync('web/data',{recursive:true});const f1=a=>a.map(v=>+v.toFixed(1)),r2=v=>+v.toFixed(2);
fs.writeFileSync('web/data/h.bin',Buffer.from(Int16Array.from(hgt,v=>Math.round(v*50)).buffer));fs.writeFileSync('web/data/land.bin',Buffer.from(land.buffer));fs.writeFileSync('web/data/lab.bin',Buffer.from(lab.buffer));
let np=E.reduce((a,e)=>a+e.p.length,0);const rp=new Float32Array(np*3),rf=new Uint8Array(np);let o=0;const ed=[];E.forEach(e=>{const s=o;e.p.forEach((p,i)=>{rp[o*3]=p[0];rp[o*3+1]=e.Y[i];rp[o*3+2]=p[1];rf[o]=(e.f[i]?1:0)|(Math.min(100,Math.round(Math.max(0,e.Y[i]-hAt(...p))*8))<<1);o++});ed.push([e.a,e.b,e.p.length,e.c,e.link,e.ow,e.ln,e.unp,e.ms,e.nm,e.rf,e.br,e.ok,Math.round(e.w*10)].join(','))});
fs.writeFileSync('web/data/road.bin',Buffer.concat([Buffer.from(rp.buffer),Buffer.from(rf.buffer)]));
let bn=BB.reduce((a,b)=>a+b.p.length,0);const bh=new Float32Array(BB.length*3),bm=new Uint8Array(BB.length*4),bv=new Int16Array(bn*2);let q=0;BB.forEach((b,i)=>{bh[i*3]=b.c[0];bh[i*3+1]=b.c[1];bh[i*3+2]=b.h;const n=Math.min(255,b.p.length);bm[i*4]=b.T;bm[i*4+1]=n;bm[i*4+2]=rnd()*256;b.p.slice(0,n).forEach(p=>{bv[q++]=Math.round((p[0]-b.c[0])*20);bv[q++]=Math.round((p[1]-b.c[1])*20)})});
fs.writeFileSync('web/data/bld.bin',Buffer.concat([Buffer.from(bh.buffer),Buffer.from(bm.buffer),Buffer.from(bv.buffer,0,q*2)]));
fs.writeFileSync('web/data/map.json',JSON.stringify({X0,Z0,C,W,H,LC,LW,LH,NV,np,nb:BB.length,nbv:q,names,ed,pl:PL.map(p=>({n:p.n,x:r2(p.x),z:r2(p.z),k:p.k,v:p.v})),signs:signs.map(s=>({...s,x:r2(s.x),z:r2(s.z),dx:+s.dx.toFixed(3),dz:+s.dz.toFixed(3),y:r2(s.y)})),fuel:fuel.map(f=>[r2(f.x),r2(f.z),+f.dx.toFixed(3),+f.dz.toFixed(3),f.n]),stops,lines,lights:lights.map(l=>l.map(r2)),cams:cams.map(l=>l.map(r2)),zeb:zeb.map(l=>l.map(r2)),mosques:mosques.map(m=>m.map(r2)),boards:boards.map(m=>m.map(r2)),wind:wind.map(f1),pow:powO,masts:masts.map(f1),tolls:tolls.map(f1),rail:railO.map(r=>r.map(f1)),mon,otogar:[...f1(otg)],prison:f1(cPrison)}));
for(const f of fs.readdirSync('web/data'))console.log(f,(fs.statSync('web/data/'+f).size/1e6).toFixed(2)+'MB');
fs.writeFileSync('raw/dbg.json',JSON.stringify(signs.filter(s=>s.t==0).slice(0,40).map(s=>s.r.map(r=>'←↖↑↗→↩'[r[0]]+r[1]+' '+r[2]).join(' | '))));
