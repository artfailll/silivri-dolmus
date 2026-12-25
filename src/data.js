// Harita verisi: © OpenStreetMap katkıda bulunanları (ODbL)
export const D={};
export const CH=400;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export async function loadData(prog){
  const get=async(f,b)=>{const r=await fetch('data/'+f);if(!r.ok)throw new Error(f+' '+r.status);const v=b?await r.arrayBuffer():await r.text();prog();return v};
  const raw=await Promise.all([get('map.json'),get('h.bin',1),get('land.bin',1),get('lab.bin',1),get('road.bin',1),get('bld.bin',1)]);return raw}
export function buildData([mt,h,land,lab,road,bld]){const m=JSON.parse(mt);
  Object.assign(D,m);D.h=new Int16Array(h);D.land=new Uint8Array(land);D.lab=new Uint8Array(lab);
  D.rp=new Float32Array(road,0,m.np*3);D.rf=new Uint8Array(road,m.np*12,m.np);
  D.bh=new Float32Array(bld,0,m.nb*3);D.bm=new Uint8Array(bld,m.nb*12,m.nb*4);D.bv=new Int16Array(bld,m.nb*16,m.nbv);
  const E=D.E=[];let o=0;const S=D.rs=new Float32Array(m.np),rp=D.rp;
  D.adj=Array.from({length:m.NV},()=>[]);
  m.ed.forEach((s,i)=>{const v=s.split(',').map(Number);const e={i,a:v[0],b:v[1],o,n:v[2],c:v[3],link:v[4],ow:v[5],ln:v[6],unp:v[7],ms:v[8],nm:v[9],rf:v[10],br:v[11],ok:v[12],w:v[13]/10,len:0};
    let l=0;for(let k=1;k<e.n;k++){const p=(o+k)*3;l+=Math.hypot(rp[p]-rp[p-3],rp[p+2]-rp[p-1]);S[o+k]=l}e.len=l;o+=e.n;E.push(e);D.adj[e.a].push(i*2);if(e.a!=e.b)D.adj[e.b].push(i*2+1);else D.adj[e.b].push(i*2+1)});
  delete D.ed;
  // segment -> 50m grid (CSR)
  const G=50;D.gw=Math.ceil(D.W*D.C/G)+1;D.gh=Math.ceil(D.H*D.C/G)+1;const N=D.gw*D.gh;const cnt=new Uint32Array(N+1);
  const segE=D.segE=new Uint32Array(m.np);E.forEach(e=>{for(let k=0;k<e.n;k++)segE[e.o+k]=e.i});
  const cell=(x,z)=>Math.floor((z-D.Z0)/G)*D.gw+Math.floor((x-D.X0)/G);
  const each=f=>{for(const e of E)for(let k=0;k<e.n-1;k++){const p=(e.o+k)*3,a=cell(rp[p],rp[p+2]),b=cell(rp[p+3],rp[p+5]),c=cell((rp[p]+rp[p+3])/2,(rp[p+2]+rp[p+5])/2);f(a,e.o+k);if(b!=a)f(b,e.o+k);if(c!=a&&c!=b)f(c,e.o+k)}};
  each(c=>cnt[c+1]++);for(let i=0;i<N;i++)cnt[i+1]+=cnt[i];const pos=cnt.slice(),it=new Uint32Array(cnt[N]);each((c,s)=>it[pos[c]++]=s);D.gs=cnt;D.gi=it;
  // chunk index
  D.cw=Math.ceil(D.W*D.C/CH);D.ch=Math.ceil(D.H*D.C/CH);const mk=()=>Array(D.cw*D.ch);const ck=(x,z)=>clamp(Math.floor((z-D.Z0)/CH),0,D.ch-1)*D.cw+clamp(Math.floor((x-D.X0)/CH),0,D.cw-1);D.ck=ck;
  const add=(A,k,v)=>(A[k]||(A[k]=[])).push(v);
  D.cSeg=mk();for(const e of E)for(let k=0;k<e.n-1;k++){const p=(e.o+k)*3;add(D.cSeg,ck((rp[p]+rp[p+3])/2,(rp[p+2]+rp[p+5])/2),e.o+k)}
  D.bo=new Uint32Array(m.nb);D.cB=mk();let q=0;D.bg=new Map();for(let i=0;i<m.nb;i++){D.bo[i]=q;const n=D.bm[i*4+1];q+=n*2;const x=D.bh[i*3],z=D.bh[i*3+1];add(D.cB,ck(x,z),i);let R=0;for(let k=0;k<n;k++)R=Math.max(R,Math.hypot(D.bv[D.bo[i]+k*2],D.bv[D.bo[i]+k*2+1])/20);const r=Math.min(R,120);for(let a=Math.floor((x-r)/60);a<=Math.floor((x+r)/60);a++)for(let b=Math.floor((z-r)/60);b<=Math.floor((z+r)/60);b++){const key=a*4096+b;let l=D.bg.get(key);if(!l)D.bg.set(key,l=[]);l.push(i)}}
  const idx=(arr,fx)=>{const A=mk();arr.forEach((v,i)=>{const[x,z]=fx(v);add(A,ck(x,z),i)});return A};
  D.cSign=idx(D.signs,s=>[s.x,s.z]);D.cZeb=idx(D.zeb||[],s=>s);D.cStop=idx(D.stops,s=>s);D.cFuel=idx(D.fuel,s=>s);D.cMos=idx(D.mosques,s=>s);D.cBoard=idx(D.boards,s=>s);D.cWind=idx(D.wind,s=>s);D.cCam=idx(D.cams,s=>s);D.cLight=idx(D.lights,s=>s);D.cMast=idx(D.masts,s=>s);D.cToll=idx(D.tolls,s=>s);D.cMon=idx(D.mon,s=>s);
  const rs=[];D.rail.forEach(r=>{for(let i=0;i+1<r.length;i++){const l=Math.hypot(r[i+1][0]-r[i][0],r[i+1][1]-r[i][1]),n=Math.ceil(l/20);for(let k=0;k<n;k++){const f=t=>[r[i][0]+(r[i+1][0]-r[i][0])*t,r[i][1]+(r[i+1][1]-r[i][1])*t];rs.push([...f(k/n),...f((k+1)/n)])}}});D.railS=rs;D.cRail=idx(rs,s=>s);
  D.powS=[];D.pow.forEach(l=>{for(let i=0;i<l.length;i+=2)D.powS.push([l[i],l[i+1],l[i+2],l[i+3],l[i-2],l[i-1]])});D.cPow=idx(D.powS,s=>s);
  // traffic light groups
  D.lights=D.lights.map(l=>({x:l[0],z:l[1],dx:l[2],dz:l[3],w:l[4],y:l[5],g:-1}));let id=0;for(const l of D.lights){if(l.g>=0)continue;const c=D.lights.filter(o=>o.g<0&&Math.hypot(o.x-l.x,o.z-l.z)<55);id++;for(const o of c){o.g=id;o.ph=Math.abs(o.dx*l.dx+o.dz*l.dz)>.7?0:1;if(c.every(q=>Math.abs(q.dx*l.dx+q.dz*l.dz)>.7))o.solo=1}}
  // haritada köprü işareti olmayan ama altından yol geçen yüksek parçalar da köprü (yoksa dolgu duvarı alttaki yolu keser)
  const fix=[];for(const e of E)for(let k=0;k<e.n-1;k++){const s=e.o+k;if(raise(s)<2&&raise(s+1)<2||isBr(s)&&isBr(s+1))continue;const p=s*3,dx=rp[p+3]-rp[p],dz=rp[p+5]-rp[p+2],L=Math.hypot(dx,dz)||1;let u=false;for(const t of[0,.5,1])for(const o of[-.5,0,.5]){if(u)break;const y=rp[p+1]+(rp[p+4]-rp[p+1])*t;scan(rp[p]+dx*t-dz/L*o*e.w,rp[p+2]+dz*t+dx/L*o*e.w,9,(q,v,d)=>{const E2=E[segE[q]];if(!u&&E2!=e&&d<E2.w/2+.6&&y-(rp[q*3+1]+(rp[q*3+4]-rp[q*3+1])*v)>3)u=true})}if(u)fix.push(s)}
  for(const s of fix){D.rf[s]|=1;D.rf[s+1]|=1}D.brFix=fix.length;
}
export const lightState=(l,t)=>{const c=(t+l.g*7.3+(l.ph?21:0))%42;return c<17?2:c<20?1:0}; // 2 yeşil 1 sarı 0 kırmızı
const w0=t=>.5*(.5-t)*(.5-t),w1=t=>.75-t*t,w2=t=>.5*(.5+t)*(.5+t);
export function hAt(x,z){const fx=(x-D.X0)/D.C,fz=(z-D.Z0)/D.C,W=D.W,h=D.h;const i=clamp(Math.round(fx),1,W-2),j=clamp(Math.round(fz),1,D.H-2);const u=clamp(fx-i,-.5,.5),v=clamp(fz-j,-.5,.5);const a=w0(u),b=w1(u),c=w2(u);const k=j*W+i,k0=k-W,k2=k+W;
  return (w0(v)*(h[k0-1]*a+h[k0]*b+h[k0+1]*c)+w1(v)*(h[k-1]*a+h[k]*b+h[k+1]*c)+w2(v)*(h[k2-1]*a+h[k2]*b+h[k2+1]*c))/50}
export const landAt=(x,z)=>{const i=Math.floor((x-D.X0)/D.LC),j=Math.floor((z-D.Z0)/D.LC);return i<0||j<0||i>=D.LW||j>=D.LH?0:D.land[j*D.LW+i]};
export const labAt=(x,z)=>{const i=Math.round((x-D.X0)/D.C),j=Math.round((z-D.Z0)/D.C);return i<0||j<0||i>=D.W||j>=D.H?0:D.lab[j*D.W+i]};
export const raise=i=>(D.rf[i]>>1)/8;export const isBr=i=>D.rf[i]&1;
const sm=t=>{t=clamp((t-.15)/.45,0,1);return t*t*(3-2*t)};
export const RY=.16;
// yükseklik: yol kesitinde (nokta i, konum x,z)
export const roadY=(yc,r,x,z)=>{const w=sm(r);return (w>=1?yc:hAt(x,z)*(1-w)+yc*w)+RY};
function scan(x,z,r,cb){const G=50,i0=Math.max(0,Math.floor((x-r-D.X0)/G)),i1=Math.min(D.gw-1,Math.floor((x+r-D.X0)/G)),j0=Math.max(0,Math.floor((z-r-D.Z0)/G)),j1=Math.min(D.gh-1,Math.floor((z+r-D.Z0)/G));const rp=D.rp;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=j*D.gw+i;for(let k=D.gs[c];k<D.gs[c+1];k++){const s=D.gi[k],p=s*3,ax=rp[p],az=rp[p+2],dx=rp[p+3]-ax,dz=rp[p+5]-az,l=dx*dx+dz*dz;let t=l?((x-ax)*dx+(z-az)*dz)/l:0;t=t<0?0:t>1?1:t;const ex=x-ax-dx*t,ez=z-az-dz*t;cb(s,t,Math.sqrt(ex*ex+ez*ez),dx,dz,l)}}}
export function nearRoad(x,z,r,f){let b=null,bd=r;scan(x,z,r,(s,t,d,dx,dz,l)=>{if(d>=bd)return;const e=D.E[D.segE[s]];if(f&&!f(e))return;bd=d;const m=Math.sqrt(l)||1;b={e,s,t,d,x:D.rp[s*3]+dx*t,z:D.rp[s*3+2]+dz*t,dx:dx/m,dz:dz/m,S:D.rs[s]+m*t,y:D.rp[s*3+1]+(D.rp[s*3+4]-D.rp[s*3+1])*t}});return b}
export function roadClear(x,z,m){let ok=true;scan(x,z,m+9,(s,t,d)=>{if(ok&&d<D.E[D.segE[s]].w/2+m)ok=false});return ok}
const SF={y:0,e:null,d:0,b:0};
export function surface(x,z,yr){let by=hAt(x,z),be=null,bd=99,bb=0;const ty=by;scan(x,z,9.5,(s,t,d)=>{const e=D.E[D.segE[s]];if(d>e.w/2+(isBr(s)?.9:.5))return;const r=raise(s)*(1-t)+raise(s+1)*t,yc=D.rp[s*3+1]*(1-t)+D.rp[s*3+4]*t,y=roadY(yc,r,x,z);if(y>yr+1.3)return;if(!be||y>by+.05||(Math.abs(y-by)<=.05&&d/e.w<bd)){by=y;be=e;bd=d/e.w;bb=isBr(s)}});SF.y=be?by:ty;SF.e=be;SF.d=bd;SF.b=bb;return SF}
export function posOn(e,s,out={}){s=clamp(s,0,e.len);const S=D.rs,rp=D.rp;let lo=0,hi=e.n-1;while(hi-lo>1){const m=lo+hi>>1;if(S[e.o+m]<=s)lo=m;else hi=m}const k=e.o+lo,l=S[k+1]-S[k]||1e-3,t=(s-S[k])/l,p=k*3;const dx=rp[p+3]-rp[p],dz=rp[p+5]-rp[p+2],m=Math.hypot(dx,dz)||1;out.x=rp[p]+dx*t;out.z=rp[p+2]+dz*t;out.dx=dx/m;out.dz=dz/m;out.yc=rp[p+1]+(rp[p+4]-rp[p+1])*t;out.r=raise(k)*(1-t)+raise(k+1)*t;out.k=k;return out}
export const hash=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export {clamp};
// şerit bilgisi: travel yönünün sağına doğru ofset (i=0 en sağ)
export function lanes(e){if(e._l)return e._l;let l,r,n,w;if(e.ow){l=e.c==0?.8:e.c==1?.6:.3;r=e.c==0?2.5:e.c==1?1.7:.3;n=Math.max(1,e.ln);w=(e.w-l-r)/n}else{r=e.c<=2?.6:.2;n=Math.max(1,e.ln>>1);w=(e.w/2-r)/n}return e._l={l,r,n,w}}
export const laneOff=(e,i)=>{const q=lanes(e);return e.w/2-q.r-q.w*(Math.min(i,q.n-1)+.5)};
// tarla deseni (GPU ile aynı)
export const FT=128;export const crop=(()=>{const a=new Uint8Array(FT*FT*4);let s=9973;const r=()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),(s^s>>>14)>>>0)/4294967296);const P=[0,0,0,1,1,2,2,3,3,4,5];for(let i=0;i<FT*FT;i++){a[i*4]=P[r()*P.length|0]*40;a[i*4+1]=r()*255;a[i*4+2]=r()*255;a[i*4+3]=255}return a})();
export function cropAt(x,z){const mx=Math.floor(x/1500),mz=Math.floor(z/1500);const k=((mz&127)*FT+(mx&127))*4+2,an=Math.floor(crop[k]/32)*.3927,c=Math.cos(an),s=Math.sin(an);const u=Math.floor((x*c-z*s)/72),v=Math.floor((x*s+z*c)/210);return crop[((v&127)*FT+(u&127))*4]/40}
