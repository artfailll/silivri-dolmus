// simge: tek çizimden Android vektörü + PNG
import fs from 'fs';
const rr=(x,y,w,h,r)=>`M${x+r},${y}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}v${h-2*r}a${r},${r} 0 0 1 ${-r},${r}h${-(w-2*r)}a${r},${r} 0 0 1 ${-r},${-r}v${-(h-2*r)}a${r},${r} 0 0 1 ${r},${-r}z`;
const c=(x,y,r)=>`M${x-r},${y}a${r},${r} 0 1 0 ${2*r},0a${r},${r} 0 1 0 ${-2*r},0z`;
const S=[
 ['#0B0C0D',rr(33,72,9,10,2)],['#0B0C0D',rr(66,72,9,10,2)],
 ['#17191B',rr(24.5,44,5,11,1.5)],['#17191B',rr(78.5,44,5,11,1.5)],
 ['#1F6FC4','M37,27h34a5,5 0 0 1 5,4.4l3,27.6v14a3,3 0 0 1 -3,3h-44a3,3 0 0 1 -3,-3v-14l3,-27.6a5,5 0 0 1 5,-4.4z'],
 ['#0B0C0D',rr(38,29,32,7.5,1.5)],['#FFB000',rr(40.5,31.2,27,3.1,.8)],
 ['#BFE0F2','M36.6,39h34.8l2.2,18h-39.2z'],['#E9F6FC','M41,39h9l-5,18h-9.2z'],
 ['#174F8E','M29,59.5h50v3h-50z'],['#F5F2E8','M29,62.5h50v2.2h-50z'],
 ['#FFF3C4',c(35.5,69,3.6)],['#FFF3C4',c(72.5,69,3.6)],['#17191B',rr(43,66.6,22,4.8,1.2)],
 ['#23272A',rr(28,73,52,4.6,1.6)],['#F5F2E8',rr(47,73.7,14,3.2,.6)]];
fs.writeFileSync('android/app/src/main/res/drawable/ic_on.xml',`<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
${S.map(([f,d])=>`    <path android:fillColor="${f}" android:pathData="${d}" />`).join('\n')}
</vector>
`);
// PNG: yolu çokgene çevir, 6x örnekle
import{PNG}from'pngjs';
const flat=d=>{const k=d.match(/[a-zA-Z]|-?[\d.]+/g);let i=0,x=0,y=0,c='';const P=[];const n=()=>+k[i++];while(i<k.length){if(/[a-z]/i.test(k[i]))c=k[i++];if(c=='M'){x=n();y=n();c='l'}else if(c=='h')x+=n();else if(c=='v')y+=n();else if(c=='l'){x+=n();y+=n()}else if(c=='a'){const r0=n();n();n();const la=n(),sw=n(),dx=n(),dy=n();const h=Math.hypot(dx,dy)/2,r=Math.max(r0,h),q=Math.sqrt(Math.max(0,r*r-h*h))*(la!=sw?1:-1);const mx=x+dx/2-dy/(2*h)*q,my=y+dy/2+dx/(2*h)*q;let a=Math.atan2(y-my,x-mx),b=Math.atan2(y+dy-my,x+dx-mx);if(sw&&b<a)b+=2*Math.PI;if(!sw&&b>a)b-=2*Math.PI;for(let s=1;s<16;s++){const w=a+(b-a)*s/16;P.push([mx+Math.cos(w)*r,my+Math.sin(w)*r])}x+=dx;y+=dy}else continue;P.push([x,y])}return P};
const inP=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const L=[['#14243A',rr(18,18,72,72,14)],...S].map(([f,d])=>[[1,3,5].map(q=>parseInt(f.slice(q,q+2),16)),flat(d)]);
for(const[p,s]of[['web/icon.png',192],['android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png',144]]){const im=new PNG({width:s,height:s}),N=6;for(let j=0;j<s;j++)for(let i=0;i<s;i++){let a=[0,0,0,0];for(let v=0;v<N;v++)for(let u=0;u<N;u++){const x=18+(i+(u+.5)/N)*72/s,y=18+(j+(v+.5)/N)*72/s;let c=null;for(const[f,q]of L)if(inP(q,x,y))c=f;if(c){a[0]+=c[0];a[1]+=c[1];a[2]+=c[2];a[3]++}}const o=(j*s+i)*4;for(let k=0;k<3;k++)im.data[o+k]=a[3]?a[k]/a[3]:0;im.data[o+3]=a[3]/N/N*255}fs.writeFileSync(p,PNG.sync.write(im))}
