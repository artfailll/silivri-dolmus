import * as T from 'three';import {D,crop,FT} from './data.js';import {loadSurf,facades,img,noiseTex,glowTex,cv} from './tex.js';import {GB,hex} from './geo.js';
export const U={night:{value:0},time:{value:0},wet:{value:0},sun:{value:new T.Vector3(0,1,0)},sunC:{value:new T.Color(1,1,1)},skyT:{value:new T.Color()},skyH:{value:new T.Color()},cloud:{value:.35},eI:{value:1}};
export const M={};export let STD=true;
export const mat=(o={},r=.8,me=0)=>STD?new T.MeshStandardMaterial({roughness:r,metalness:me,...o}):new T.MeshLambertMaterial(o);
const NP=`vec3 pNrm(vec3 p,vec3 N,vec2 uv,vec2 n){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a);vec3 X=q*s.x+r*t.x,Y=q*s.y+r*t.y;float d=max(dot(X,X),dot(Y,Y));float k=d==0.?0.:inversesqrt(d);return normalize(X*(n.x*k)+Y*(n.y*k)+N);}`;
export const patch=(m,o)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,o.u);const R=(a,b)=>s.fragmentShader=s.fragmentShader.replace(a,b);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(o.vh||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.v||'')).replace('#include <project_vertex>','#include <project_vertex>\n'+(o.vp||''));
  R('#include <common>','#include <common>\n'+NP+(o.fh||''));R('#include <map_fragment>',o.f||'');R('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(o.e||''));if(o.nr)R('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');if(o.r)R('#include <roughnessmap_fragment>','float roughnessFactor=roughness;'+o.r);if(o.me)R('#include <metalnessmap_fragment>','float metalnessFactor=metalness;'+o.me);if(o.n&&STD)R('#include <normal_fragment_maps>',o.n);if(o.a)R('#include <alphatest_fragment>',o.a);if(o.o)R('#include <opaque_fragment>','#include <opaque_fragment>\n'+o.o)};m.customProgramCacheKey=()=>o.k+(STD?1:0);return m};
export const RIM=(k,p='3.')=>`{float rf=pow(1.-abs(dot(normal,normalize(vViewPosition))),${p});totalEmissiveRadiance+=(uSkyH*.75+uSunC*.12)*rf*${k};}`;export const RU={uSkyH:U.skyH,uSunC:U.sunC};
export const rim=(m,k,key)=>{const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);Object.assign(s.uniforms,RU);s.fragmentShader='uniform vec3 uSkyH,uSunC;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+RIM(k))};const c=m.customProgramCacheKey?.();m.customProgramCacheKey=()=>'kenar'+key+(STD?1:0);return m};
export const SKY={};
export async function initMats(Q,prog){STD=Q.std!==0;const an=Q.an||4,noise=M.noise=noiseTex();const[sc,sn]=await loadSurf(Q.tex,an,prog);const[fc,fn]=facades(Q.fac,an);M.sc=sc;M.sn=sn;
  const LO=Q.lo?'\n#define DUSUK\n':'';const J={parca:{hz:[.264,.291,.363],zn:[.289,.32,.425],u:.595,el:47.9},gun:{hz:[.60,.78,.98],zn:[.084,.173,.346],u:.6006,el:29.1},bulut:{hz:[.243,.231,.219],zn:[.562,.558,.563],u:.4666,el:34.7},aksam:{hz:[.792,.619,.447],zn:[.213,.228,.354],u:.6047,el:2.1},gece:{hz:[.011,.0115,.014],zn:[.02,.021,.026],u:.469,el:23.6,cr:.844}};
  await Promise.all(Object.keys(J).map(async k=>{const i=await img('tex/sky_'+k+'.jpg'),w=Q.tex>512?4096:2048,c=cv(w,w/4);c.getContext('2d').drawImage(i,0,0,i.width,i.height*(J[k].cr||1),0,0,w,w/4);const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.colorSpace=T.NoColorSpace;SKY[k]={...J[k],t};prog?.()}));
  const si=await img('data/sat.jpg'),sw=Q.tex>512?4096:2048,sh=Math.round(sw*si.height/si.width),c=cv(sw,sh);c.getContext('2d').drawImage(si,0,0,sw,sh);const sat=new T.CanvasTexture(c);sat.colorSpace=T.SRGBColorSpace;sat.flipY=false;sat.anisotropy=an;sat.wrapS=sat.wrapT=T.ClampToEdgeWrapping;{const q=cv(1024,Math.round(1024*si.height/si.width)),g=q.getContext('2d',{willReadFrequently:true});g.drawImage(si,0,0,q.width,q.height);D.sat={w:q.width,h:q.height,d:g.getImageData(0,0,q.width,q.height).data}}prog?.();
  const land=new T.DataTexture(D.land,D.LW,D.LH,T.RedFormat);land.minFilter=land.magFilter=T.NearestFilter;land.unpackAlignment=1;land.needsUpdate=true;
  const com={uSC:{value:sc},uSN:{value:sn},uNoise:{value:noise},uNight:U.night,uTime:U.time,uWet:U.wet,uSkyH:U.skyH};
  const W=D.W*D.C,H=D.H*D.C;
  const FH=LO+`precision highp sampler2DArray;uniform sampler2DArray uSC,uSN;uniform sampler2D uNoise;uniform float uNight,uTime,uWet;uniform vec3 uSkyH;varying highp vec3 vW;`;
  const GL=LO&&STD;M.ground=patch(GL?new T.MeshLambertMaterial():mat({},.95),{k:'ground'+(GL?'L':''),u:{...com,uLand:{value:land},uSat:{value:sat},uO:{value:new T.Vector4(D.X0,D.Z0,D.LW*D.LC,D.LH*D.LC)},uO2:{value:new T.Vector4(D.X0,D.Z0,W,H)},uSkyT:U.skyT},e:GL?'totalEmissiveRadiance+=diffuseColor.rgb*mix(uSkyT,uSkyH,.45);':'',
   vh:'varying highp vec3 vW;',vp:'vW=(modelMatrix*vec4(transformed,1.)).xyz;',
   fh:FH+`uniform vec3 uSkyT;uniform highp sampler2D uLand;uniform sampler2D uSat;uniform highp vec4 uO,uO2;const vec3 mG=vec3(.31,.227,.1),mS=vec3(.181,.105,.0137),mM=vec3(.162,.104,.054);`,
   f:`highp vec2 w=vW.xz;vec4 n1=texture2D(uNoise,w*.0021),n2=texture2D(uNoise,w*.019),n3=texture2D(uNoise,w*.13);
   highp vec2 lw=w+(n2.rg-.5)*22.;float cl=floor(texture2D(uLand,(lw-uO.xy)/uO.zw).r*255.+.5);float dist=length(vW-cameraPosition);
   vec3 s=texture2D(uSat,(w+(n3.rg-.5)*9.-uO2.xy)/uO2.zw).rgb;float lum=dot(s,vec3(.3,.6,.1));s=mix(vec3(lum),s,1.42)*2.2;s=mix(s,vec3(.23,.2,.13),.22);
   float gr=clamp((s.g-s.r)*9.+.42,0.,1.);if(cl>1.5&&cl<2.5)s=vec3(.03,.06,.07);
   if(cl>2.5&&cl<3.5)s=s*.3+vec3(.13,.115,.055);else s.b*=1.-.3*clamp((s.b-s.r)*8.,0.,1.);float la=15.,lb=2.;vec3 ma=mG,mb=mM;float bl=1.-gr;
   if(cl<.5)s=s*.8*mix(vec3(1.),vec3(.8,.95,.62),n2.r*.8);
   if(cl>2.5&&cl<3.5||cl>7.5&&cl<8.5){la=14.;ma=mS;bl=.35+.3*n2.r;}
   else if(cl>5.5&&cl<6.5){bl=.08;s=mix(s,vec3(.12,.19,.05),.55);}
   else if(cl>3.5&&cl<5.5||cl>9.5&&cl<10.5){lb=cl>4.5&&cl<5.5?5.:2.;mb=cl>4.5&&cl<5.5?vec3(.22,.217,.18):mM;if(cl<4.5||cl>9.5)s=mix(s*.62,mix(vec3(.13,.165,.06),vec3(.215,.175,.115),smoothstep(.3,.7,n2.g)),.66);else s=mix(s*.7,vec3(.2,.195,.17),.5);bl=smoothstep(.42,.72,n2.g*.75+n3.g*.25);}
   else if(cl>6.5&&cl<7.5||cl>.5&&cl<1.5){la=16.;ma=vec3(.07,.058,.025);bl=.0;s=mix(s,vec3(.62,.5,.33),.7);}
   else if(cl>8.5&&cl<9.5){bl=.5;}
   bl=smoothstep(.2,.8,bl+(n3.b-.5)*.9);
   highp vec2 u1=w/2.7,u2=vec2(w.x*.8-w.y*.6,w.x*.6+w.y*.8)/7.3;float nf=1.-smoothstep(30.,170.,dist);
   vec3 det=vec3(1.);vec4 gN=vec4(.5,.5,.95,1.);if(nf>.01){vec4 a1=texture(uSC,vec3(u1,la)),b1=texture(uSC,vec3(u1,lb));
#ifdef DUSUK
vec3 dA=a1.rgb/ma,dB=b1.rgb/mb;
#else
vec3 dA=mix(a1.rgb,texture(uSC,vec3(u2,la)).rgb,.4)/ma,dB=mix(b1.rgb,texture(uSC,vec3(u2,lb)).rgb,.4)/mb;
#endif
det=mix(dA,dB,bl);gN=mix(texture(uSN,vec3(u1,la)),texture(uSN,vec3(u1,lb)),bl);}
   float dl=dot(det,vec3(.3333));det=mix(vec3(dl),det,.55);vec3 c=s*mix(vec3(.82+.36*n3.r),det*(.8+.4*n2.b),nf*.92);c*=1.-.38*uWet;diffuseColor.rgb=min(c,vec3(.85));`,r:GL?'':'roughnessFactor=mix(.97,gN.b,.5)*(1.-.35*uWet);',n:'normal=pNrm(-vViewPosition,normal,w/2.7,(gN.rg*2.-1.)*vec2(1.,-1.)*1.25*nf);'});
  const VH='attribute float aL;varying highp vec2 vU;varying float vL;varying highp vec3 vW;varying vec3 vN;',V='vU=uv;vL=aL;vN=normal;',VP='vW=(modelMatrix*vec4(transformed,1.)).xyz;';
  // yol: 0 asfalt 1 parke 2 toprak 3 kaldırım 4 beton 5 banket 6 çizgi 7 metal
  const road=(k,o)=>patch(mat({vertexColors:true,...o},.9),{k,u:com,vh:VH,v:V,vp:VP,fh:FH+`varying highp vec2 vU;varying float vL;varying vec3 vN;vec2 rip(highp vec2 p){vec2 r=vec2(0.);for(int k=0;k<2;k++){highp vec2 q=p*(k==0?2.6:3.7)+float(k)*17.3;highp vec2 i=floor(q);vec2 f=fract(q)-.5;float h=fract(sin(dot(mod(i,97.),vec2(12.9898,78.233)))*43758.5453);float t=fract(uTime*1.3+h);f-=(vec2(h,fract(h*7.3))-.5)*.5;float l=length(f);r+=f/(l+.01)*sin((l-t*.42)*46.)*smoothstep(.09,0.,abs(l-t*.42))*(1.-t);}return r;}`,
   f:`float ly=floor(vL+.5);float flat_=step(.7,abs(vN.y));highp vec2 pu=flat_>.5?vW.xz/2.6:vU*1.6;if(ly==3.)pu=vW.xz/2.2;if(ly==1.)pu=vW.xz/1.9;float dist=length(vW-cameraPosition),nf=1.-smoothstep(45.,160.,dist);vec4 n2=texture2D(uNoise,vW.xz*.017),n3=texture2D(uNoise,vW.xz*.11);
   float sl=ly==6.?0.:ly==7.?7.:ly;vec4 tx=texture(uSC,vec3(pu,sl)),tn=texture(uSN,vec3(pu,sl));vec3 rc=tx.rgb;if(ly<.5||ly>5.5&&ly<6.5){highp vec2 p2=vec2(vW.x*.6-vW.z*.8,vW.x*.8+vW.z*.6)/5.9;float m=smoothstep(.42,.6,n2.r);if(nf>.01){vec4 t2=texture(uSC,vec3(p2,6.));
#ifdef DUSUK
rc=mix(rc*1.15,t2.rgb*.5,m*.6);
#else
rc=mix(mix(rc,texture(uSC,vec3(p2,0.)).rgb,.35)*1.15,t2.rgb*.5,m*.6);
#endif
}else rc*=1.;float tar=smoothstep(.66,.69,texture2D(uNoise,vW.xz*.031).b);rc*=1.-.33*tar;rc*=.78+.44*n3.r*n2.g*1.9;}
   if(ly>5.5&&ly<6.5){float wr=smoothstep(.2,.55,n3.b*.6+tx.g*2.2);rc=mix(rc,vec3(.74,.74,.70)*(.8+.3*n3.r),wr*.93);}
   if(ly>=1.&&ly<=5.)rc*=.8+.4*n2.g;float pd=smoothstep(.5,.62,texture2D(uNoise,vW.xz*.045).g)*uWet*flat_*step(ly,1.5);rc*=1.-.45*uWet;
   if(ly>2.5&&ly<3.5)rc*=vec3(.86,.93,1.);diffuseColor.rgb*=rc;if(!STD_){vec3 vd=normalize(vW-cameraPosition);diffuseColor.rgb=mix(diffuseColor.rgb,uSkyH,uWet*(.12+.75*pd)*pow(1.-abs(vd.y),4.));}`.replace('!STD_',STD?'false':'true'),
   r:'roughnessFactor=ly>6.5?.42:mix(tn.b,.93,.35);if(ly<6.5)roughnessFactor=mix(roughnessFactor,mix(.42,.05,pd),uWet);',me:'if(ly>6.5)metalnessFactor=.7;',n:'normal=pNrm(-vViewPosition,normal,pu,(tn.rg*2.-1.)*vec2(1.,-1.)*(ly>5.5&&ly<6.5?.4:1.)*nf*(1.-pd));if(uWet>.3&&flat_>.5&&dist<26.){vec2 rr=rip(vW.xz)*.22*uWet*(.25+.75*pd)*(1.-dist/26.);normal=normalize(normal+(viewMatrix*vec4(rr.x,0.,rr.y,0.)).xyz);}',o:'gl_FragColor.a=1.-(ly<6.5?uWet*flat_*(ly<1.5?.42+.55*pd:.3):0.);'});
  M.road=road('road',{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});M.mark=road('road',{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-16});M.wall=road('road',{side:T.DoubleSide});
  // bina: aL = cephe katmanı + 32*sıva türü (0..3); 8 kiremit 9 düz çatı
  M.bld=patch(mat({vertexColors:true},.9),{k:'bld',u:{...com,uDet:{value:Q.fd},uF:{value:fc},uFn:{value:fn}},vh:VH,v:V,vp:VP,fh:FH+'uniform float uDet;uniform sampler2DArray uF,uFn;varying highp vec2 vU;varying float vL;varying vec3 vN;',
   f:`float la=floor(vL+.5),bk=step(127.5,la);la-=128.*bk;float ly=mod(la,32.),pt=floor(la/32.);float dist=length(vW-cameraPosition),nf=1.-smoothstep(40.,150.,dist);vec3 wn=normalize(vN);bool gl=false;float glz=0.,wl=1.;vec4 tn;highp vec2 pu;vec4 fnn=vec4(.5,.5,.9,.6);
   if(ly>7.5&&ly<9.5){bool kt=ly<8.5;pu=kt?vU*2.2:vW.xz/3.1;float l2=kt?8.:4.;vec4 tx=texture(uSC,vec3(pu,l2));tn=texture(uSN,vec3(pu,l2));float n=texture2D(uNoise,vW.xz*.05).r;diffuseColor.rgb*=tx.rgb*(kt?1.5:1.1)*(.7+.6*n);}
   else{pu=vec2(dot(vW.xz,vec2(-wn.z,wn.x)),vW.y)/2.4;float l2=10.+pt;vec4 tx=texture(uSC,vec3(pu,l2));tn=texture(uSN,vec3(pu,l2));highp vec2 fu=vU,fx=dFdx(vU),fy=dFdy(vU);
   if(bk>.5&&dist<uDet){float py=mod(fract(vU.y)*256.,128.),px=fract(vU.x)*256.;bool ic=ly<2.5||ly>11.5&&ly<12.5?px>92.&&px<248.:ly>13.5?px>12.&&px<244.:px>18.&&px<90.||px>142.&&px<214.;if(ic&&py>72.&&py<123.)fu.y-=.17;}
   vec4 f=textureGrad(uF,vec3(fu,ly),fx,fy);float rv=0.;
#ifndef DUSUK
   if(dist<70.&&f.a<.72&&ly!=4.&&ly!=5.){vec3 vd=(vW-cameraPosition)/dist;vec3 of=vd/max(-dot(vd,wn),.3)*.17;highp vec2 su=fu+vec2(dot(of.xz,vec2(wn.z,-wn.x))/6.4,-of.y/6.);vec4 f1=textureGrad(uF,vec3(su,ly),fx,fy);if(f1.a<.8){f=f1;fu=su;}else rv=1.;}
#endif
   fnn=textureGrad(uFn,vec3(fu,ly),fx,fy);wl=smoothstep(.72,.95,f.a);glz=smoothstep(.3,.12,f.a);gl=glz>.4;float n=texture2D(uNoise,vec2(pu.x*.07,pu.y*.03)).g;vec3 pl=diffuseColor.rgb*mix(vec3(1.),tx.rgb*1.35,.8)*(.82+.32*n);diffuseColor.rgb=mix(f.rgb*(.9+.15*n),pl*f.rgb,wl);if(rv>.5){wl=1.;glz=0.;gl=false;diffuseColor.rgb=pl*.5;}}`,
   r:'roughnessFactor=mix(tn.b,fnn.b,1.-wl);roughnessFactor=mix(roughnessFactor,.045,glz);roughnessFactor*=1.-.25*uWet;',me:'metalnessFactor=glz*.55;if(glz>.4)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.36,.40),.55);',
   n:'normal=pNrm(-vViewPosition,normal,pu,(tn.rg*2.-1.)*vec2(1.,-1.)*nf*wl);if(ly<7.5||ly>9.5)normal=pNrm(-vViewPosition,normal,vU,(fnn.rg*2.-1.)*1.7*nf);',
   e:`if(gl){float rf=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);totalEmissiveRadiance+=uSkyH*rf*.35;highp vec2 id=floor(vU*2.)+floor(vW.xz*.02)*7.;float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);float on=step(ly>5.5&&ly<6.5?.25:.62,h)*uNight;totalEmissiveRadiance+=mix(vec3(1.,.62,.28),vec3(.8,.9,1.),step(.9,h))*on*(.35+.5*fract(h*17.))*(.35+3.*texture(uF,vec3(vU,ly)).rgb);}`});
  M.prop=rim(mat({vertexColors:true},.62),'.16','prop');M.bark=null;
  M.sign=t=>{const m=mat({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.02,alphaTest:.4},.38,.05);return m};M.signs=new Set();
  M.glow=new T.MeshBasicMaterial({map:glowTex(),color:0xffc27a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-20});
  M.line=new T.LineBasicMaterial({color:0x16181b,transparent:true,opacity:.8});
  // ağaçlar: 8 açıdan taranmış görüntü atlası (8x8 hücre); kameraya döner, açıya göre görüntü değişir
  const tS=Q.tex>512?4096:Q.tex>256?2048:1024,tl=async(f,srgb)=>{const i=await img('tex/'+f),c=cv(tS);c.getContext('2d').drawImage(i,0,0,tS,tS);const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=Math.min(4,an);t.minFilter=T.LinearMipmapLinearFilter;return t};const tc=await tl('tree_c.jpg',1),tm=await tl('tree_m.jpg',0);prog?.();
  const tU={uTc:{value:tc},uTm:{value:tm},uTime:U.time,uSunC:U.sunC,uSunV:U.sun},A2C=Q.post||(Q.std&&!Q.post);
  const TV={vh:'attribute vec4 aI;attribute vec4 aS;varying vec4 vC;varying float vB;varying vec3 vT;varying vec3 vR;varying vec3 vF;uniform float uTime;',
   v:`vec3 tO=(modelMatrix*vec4(aI.xyz,1.)).xyz;vec3 tF=cameraPosition-tO;tF.y=0.;tF=normalize(tF+vec3(1e-4,0.,0.));vec3 tR=vec3(tF.z,0.,-tF.x);float vw=aS.x<0.?mod(atan(tF.x,tF.z)/6.2831853*8.+aI.w,8.):aS.x;float v0=floor(vw);vB=aS.x<0.?smoothstep(.3,.7,vw-v0):0.;vC=vec4(v0+uv.x,aS.y+1.-uv.y,mod(v0+1.,8.)+uv.x,aS.y+1.-uv.y)/8.;vT=vec3(aS.z);vR=tR;vF=tF;float sw=sin(uTime*1.4+aI.x*.31+aI.z*.23)*.012+sin(uTime*3.1+aI.x)*.004;transformed=aI.xyz+tR*((uv.x-.5)*aS.w+sw*aS.w*uv.y*uv.y)+vec3(0.,uv.y*aS.w-aS.w*.012,0.);`};
  const TF=`uniform sampler2D uTc,uTm;uniform vec3 uSunC,uSunV;varying vec4 vC;varying float vB;varying vec3 vT;varying vec3 vR;varying vec3 vF;`,TA=`vec4 tm=mix(texture2D(uTm,vC.xy),texture2D(uTm,vC.zw),vB);highp vec2 tq=vC.xy*${tS}.;float lod=max(0.,.5*log2(max(dot(dFdx(tq),dFdx(tq)),dot(dFdy(tq),dFdy(tq)))));float ta=tm.b*(1.+lod*.3);`;
  M.tree=patch(mat({side:T.DoubleSide,alphaToCoverage:!!A2C},.92),{k:'tree2',u:tU,...TV,fh:TF,f:TA+`vec4 tx=mix(texture2D(uTc,vC.xy),texture2D(uTc,vC.zw),vB);diffuseColor=vec4(min(tx.rgb*vT*1.55,vec3(.9)),ta);`,a:A2C?'diffuseColor.a=clamp((diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.001)+.5,0.,1.);if(diffuseColor.a<.02)discard;':'if(diffuseColor.a<.42)discard;diffuseColor.a=1.;',
   nr:0,n:'{vec2 t2=tm.rg*2.-1.;vec3 q=vR*t2.x+vec3(0.,1.,0.)*t2.y+vF*sqrt(max(0.,1.-dot(t2,t2)));q=normalize(q+vec3(0.,.35,0.));normal=normalize((viewMatrix*vec4(q,0.)).xyz);}',e:'totalEmissiveRadiance+=diffuseColor.rgb*uSunC*.16*pow(max(0.,dot(-vF,uSunV)),1.5);'});
  M.treeD=patch(new T.MeshDepthMaterial({side:T.DoubleSide}),{k:'tree2d',u:tU,...TV,fh:TF,f:TA+'diffuseColor.a=ta;',a:'if(diffuseColor.a<.42)discard;'});
  const g=new T.PlaneGeometry(1,1);M.treeG=g;
  {const b=new GB(false),c=hex('#8b9094');b.cyl(0,0,0,.09,.055,7.2,c,10);b.cyl(0,0,0,.16,.14,.5,c,10);b.box(-.75,7.1,0,1.7,.07,.07,c);b.box(-1.5,7,0,.62,.1,.2,hex('#d9dcde'));M.lampG=b.geo()}
  {const b=new GB(false),c=hex('#a9a59b');b.cyl(0,0,0,.17,.1,8.2,c,10);b.box(0,7.6,0,.1,.1,1.7,c);for(const z of[-.75,0,.75])b.cyl(0,7.7,z,.05,.035,.16,hex('#5a3a2c'),6);b.box(-.5,6.6,0,1.1,.06,.06,hex('#777'));b.box(-1,6.5,0,.45,.1,.18,hex('#ddd'));M.poleG=b.geo()}
  M.glowG=new T.PlaneGeometry(13,13).rotateX(-Math.PI/2);
}
// ---------- gökyüzü: iki HDR arası geçiş + bulut katmanı; güneş konumu eşlenir
const SKF=`uniform sampler2D uA,uB,uCd;uniform float uM,uK,uCg;uniform vec2 uSa,uSb,uSc;uniform vec3 uS,uFog,uC;uniform float uF,uNg;float h31(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
const float PI=3.14159265;vec3 rd(sampler2D t,vec2 s,vec3 d){float az=atan(d.z,d.x)-atan(uS.z,uS.x);float el=asin(clamp(d.y,0.,1.)),se=max(asin(clamp(uS.y,0.,1.)),.02),te=s.y;float e=el<se?el*te/se:te+(el-se)*(PI*.5-te)/(PI*.5-se);vec2 q=vec2(fract(az/(2.*PI)+s.x),clamp(e/(PI*.5),.004,.996));vec3 c=textureLod(t,q,0.).rgb;return c*c*4.;}
vec3 sky(vec3 d){vec3 c=mix(rd(uA,uSa,d),rd(uB,uSb,d),uM);if(uNg>.01){vec3 n=min(c,vec3(.0095,.0125,.022)*(1.4-d.y*.7));vec3 g=floor(d*150.);float h=h31(g);if(h>.982){float a=length(normalize(g+.5)-d);n+=vec3(.85,.92,1.)*smoothstep(.0019,.0004,a)*pow(fract(h*917.),2.5)*1.3*smoothstep(.02,.3,d.y);}c=mix(c,n,uNg);}c=mix(c,rd(uCd,uSc,d)*uCg,uK);float s=max(dot(d,uS),0.);c+=uC*(pow(s,2600.)*14.+pow(s,60.)*.22+pow(s,7.)*.07)*(1.-uK);return mix(uFog,c,smoothstep(-.005,.04+uF*.8,d.y));}`;
export const SU={uA:{value:null},uB:{value:null},uCd:{value:null},uM:{value:0},uK:{value:0},uCg:{value:1},uSa:{value:new T.Vector2},uSb:{value:new T.Vector2},uSc:{value:new T.Vector2},uS:U.sun,uFog:U.skyH,uC:U.sunC,uF:{value:0},uNg:U.night};
export function makeSky(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:SU,vertexShader:'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:'varying vec3 v;'+SKF+`void main(){vec3 c=sky(normalize(v));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.006*(c+.02);gl_FragColor=vec4(max(c,0.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});const s=new T.Mesh(new T.SphereGeometry(100,32,20),m);s.frustumCulled=false;s.renderOrder=20;return s}
export function makeSea(){const m=new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...SU,uN:{value:M.noise},uTi:U.time},vertexShader:'varying highp vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:`varying highp vec3 vW;uniform sampler2D uN;uniform float uTi;`+SKF+`\n#include <fog_pars_fragment>\nvoid main(){highp vec2 p=vW.xz;float ds=length(vW-cameraPosition);vec2 a=(texture2D(uN,p*.011+uTi*vec2(.006,.004)).rg+texture2D(uN,p*.043-uTi*vec2(.011,.007)).ba-1.)*.7+(texture2D(uN,p*.17+uTi*vec2(.02,-.016)).rg-.5)*.7*exp(-ds*.01);vec3 vd=normalize(vW-cameraPosition);vec3 n=normalize(vec3(a.x*.42/(1.+ds*.004),1.,a.y*.42/(1.+ds*.004)));float f=.02+.98*pow(1.-max(dot(-vd,n),0.),5.);vec3 r=reflect(vd,n);r.y=abs(r.y);vec3 sk=sky(normalize(r));vec3 am=uFog*.6+.02*uC;vec3 c=mix(vec3(.016,.075,.09)*am*2.2,min(sk,vec3(6.)),f);float cr=smoothstep(.71,.8,texture2D(uN,p*.05+uTi*.02).r+a.x*.3)*.35;c+=cr*am;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`});const s=new T.Mesh(new T.PlaneGeometry(16000,16000,8,8).rotateX(-Math.PI/2),m);s.position.y=.05;s.renderOrder=15;return s}
