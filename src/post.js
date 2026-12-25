import * as T from 'three';import {U,M} from './mats.js';
// HDR hedef → yarım çözünürlükte ortam gölgesi + hacimsel sis + ıslak zemin yansıması → parıltı → hareket bulanıklığı, ACES
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const REC='uniform highp sampler2D d;uniform highp mat4 ip;highp vec3 P(vec2 u){highp float z=textureLod(d,u,0.).r;highp vec4 q=ip*vec4(u*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
export class Post{constructor(rn,o){this.rn=rn;this.o=o;this.eco=0;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2),null);this.q.frustumCulled=false;this.sc=new T.Scene;this.sc.add(this.q);const H={type:T.HalfFloatType,depthBuffer:false};
  this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:o.msaa});this.rt.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);this.fx=new T.WebGLRenderTarget(4,4,{depthBuffer:false});this.sr=new T.WebGLRenderTarget(4,4,H);this.b=Array.from({length:o.bloom||6},()=>new T.WebGLRenderTarget(4,4,H));
  const V2=()=>({value:new T.Vector2}),V3=()=>({value:new T.Vector3}),M4=()=>({value:new T.Matrix4}),S=(f,u,df)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;'+f,uniforms:u,defines:df||{},depthTest:false,depthWrite:false});
  const D={value:this.rt.depthTexture};this.ip=M4();this.pm=M4();this.vi=M4();this.cp=V3();
  // r: ortam gölgesi, g: güneş ışını, b: far ışığı
  const fxU={d:D,ip:this.ip,pm:this.pm,vi:this.vi,cp:this.cp,px:V2(),gy:{value:0},ti:U.time,k:{value:0},ns:{value:null},hp:V3(),hd:V3(),hk:{value:0},sm:M4(),sh:{value:null}};
  const mk=(ao,vol,sh)=>S(REC+`uniform mat4 pm;uniform highp mat4 vi,sm;uniform highp vec3 cp;uniform vec2 px;uniform float gy,ti,k,hk;uniform sampler2D ns;uniform vec3 hp,hd;
   ${sh?'uniform highp sampler2DShadow sh;':''}
   void main(){highp vec3 p=P(v);float j0=ign(gl_FragCoord.xy),oc=0.;
   #if N_AO>0
   if(-p.z<110.){vec3 a=P(v+vec2(px.x,0.))-p,a2=p-P(v-vec2(px.x,0.)),b=P(v+vec2(0.,px.y))-p,b2=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
    float j=j0*6.283;const float R=.95;float sr=min(R*pm[1][1]/-p.z*.5,.16);for(int i=0;i<N_AO;i++){float f=(float(i)+.5)/float(N_AO),an=j+float(i)*2.4;vec2 o=vec2(cos(an),sin(an))*sr*f;o.x*=px.x/px.y;vec3 s=P(v+o)-p;float l=length(s);oc+=max(0.,dot(n,s)/(l+.001)-.09)*smoothstep(R*1.6,0.,l);}oc*=2.7/float(N_AO);oc*=smoothstep(110.,60.,-p.z);}
   #endif
   float gs=0.,hl=0.;
   #if N_VOL>0
   highp vec3 w=mat3(vi)*p;float L=min(length(w),95.);vec3 dr=normalize(w);float st=L/float(N_VOL),s=st*j0;
   for(int i=0;i<N_VOL;i++){highp vec3 q=dr*s,wp=cp+q;float h=max(0.,wp.y-gy);float dn=(.3+.8*exp(-h*.09))*(.45+1.1*texture2D(ns,wp.xz*.011+vec2(ti*.004,h*.02)).r);float lit=1.;
    ${sh?'highp vec3 c=(sm*vec4(q,1.)).xyz;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)lit=texture(sh,vec3(c.xy,c.z-.001));':''}
    gs+=lit*dn*st;if(hk>0.){vec3 e=q-hp;float l=length(e);hl+=smoothstep(.87,.985,dot(e,hd)/l)*dn*st/(1.+l*l*.006);}s+=st;}
   gs=1.-exp(-gs*k);hl=1.-exp(-hl*(.02+k)*hk);
   #endif
   gl_FragColor=vec4(clamp(1.-oc,0.,1.),gs,hl,1.);}`,fxU,{N_AO:ao,N_VOL:vol});
  this.mFx=[mk(o.ao,o.vol,!!o.sh),mk(o.ao,0,0)];
  // ıslak zeminde ekran uzayı yansıması; maske sahnenin alfa kanalında
  this.mSR=S(REC+`uniform mat4 pm;uniform highp mat4 vi;uniform highp vec3 cp;uniform sampler2D t,ns;uniform float ti;
   vec3 J(vec3 q){vec4 c=pm*vec4(q,1.);return vec3(c.xy/c.w*.5+.5,c.w);}
   void main(){float m=1.-texture2D(t,v).a;gl_FragColor=vec4(0.);if(m<.02)return;highp vec3 p=P(v);highp vec3 w=mat3(vi)*p+cp;vec3 vd=normalize(p);vec2 rp=(texture2D(ns,w.xz*.37+ti*.05).rg+texture2D(ns,w.xz*.23-ti*.04).gb-1.)*.05*(1.2-m);vec3 n=normalize((vec4(rp.x,1.,rp.y,0.)*vi).xyz);vec3 r=reflect(vd,n);
   float s=.35*(.6+.8*ign(gl_FragCoord.xy)),t0=0.;vec3 h=vec3(0.);float ok=0.;vec3 o=p+n*.06;for(int i=0;i<N_SR;i++){float t1=t0+s;vec3 q=o+r*t1;if(q.z>-.2)break;h=J(q);if(h.x<0.||h.x>1.||h.y<0.||h.y>1.)break;float df=P(h.xy).z-q.z;if(df>0.){if(df<s*1.5+.35){float a=t0,b=t1;for(int k=0;k<4;k++){float c=(a+b)*.5;vec3 q2=o+r*c;vec3 g=J(q2);if(P(g.xy).z>q2.z){b=c;h=g;}else a=c;}ok=1.;break;}}t0=t1;s*=GR;}
   if(ok>0.){vec2 e=smoothstep(vec2(0.),vec2(.08),h.xy)*smoothstep(vec2(1.),vec2(.92),h.xy);float F=.04+.96*pow(1.-max(dot(-vd,n),0.),4.);gl_FragColor=vec4(min(textureLod(t,h.xy,0.).rgb,vec3(6.)),e.x*e.y*clamp(F*1.7,0.,.92));}}`,{d:D,ip:this.ip,pm:this.pm,vi:this.vi,cp:this.cp,t:{value:this.rt.texture},ns:fxU.ns,ti:U.time},{N_SR:o.ssr||1,GR:o.ssr>20?'1.2':'1.3'});
  this.mDn=S(`uniform sampler2D t;uniform vec2 px;uniform float th;vec3 g(vec2 o){return min(textureLod(t,v+o*px,0.).rgb,vec3(24.));}void main(){vec3 c=g(vec2(0.))*4.+g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.));c/=8.;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:V2(),th:{value:0}});
  this.mUp=S(`uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){return textureLod(t,v+o*px,0.).rgb;}void main(){vec3 c=(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.))+2.*(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.))))/12.;gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:V2()});this.mUp.blending=T.AdditiveBlending;this.mUp.transparent=true;
  const fU=this.fU={t:{value:this.rt.texture},b:{value:this.b[0].texture},a:{value:this.fx.texture},r:{value:this.sr.texture},d:D,ir:M4(),pr:M4(),bi:M4(),px:V2(),pa:V2(),ti:{value:0},bl:{value:.07},mk:{value:0},sd:U.sun,sc:U.sunC,vg:{value:0}};
  const fin=(ao,mb,sr)=>S(`uniform sampler2D t,b,a,r;uniform highp sampler2D d;uniform highp mat4 ir,pr,bi;uniform vec2 px,pa;uniform float ti,bl,mk,vg;uniform vec3 sd,sc;
   void main(){vec4 c4=texture2D(t,v);vec3 c=c4.rgb;vec3 e=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp(c-e,-.12,.12)*.45,0.);
   highp float z=textureLod(d,v,0.).r;highp vec4 w=ir*vec4(v*2.-1.,z*2.-1.,1.);w/=w.w;
   #if MB>0
   if(mk>0.){vec3 bp=abs((bi*w).xyz-vec3(0.,1.4,0.));if(bp.x>3.9||bp.y>1.75||bp.z>1.35){highp vec4 q=pr*w;if(q.w>.1){vec2 vl=(v-(q.xy/q.w*.5+.5))*mk;float l=length(vl);vl*=min(1.,0.022/max(l,1e-5));if(l>px.y*1.2){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;float n=1.;for(int i=1;i<=MB;i++){vec2 u=v-vl*((float(i)+j)/float(MB));highp float z2=textureLod(d,u,0.).r;float k=step(z-.002,z2);c+=textureLod(t,u,0.).rgb*k;n+=k;}c/=n;}}}}
   #endif
   #if SR>0
   {float m=clamp(1.-c4.a,0.,1.);if(m>.02){vec4 s=(texture2D(r,v+pa)+texture2D(r,v-pa)+texture2D(r,v+vec2(pa.x,-pa.y))+texture2D(r,v+vec2(-pa.x,pa.y)))*.25;c=mix(c,s.rgb/max(s.a,.02)*min(1.,s.a*4.),s.a*m);}}
   #endif
   #if FX>0
   vec3 f=(texture2D(a,v+pa).rgb+texture2D(a,v-pa).rgb+texture2D(a,v+vec2(pa.x,-pa.y)).rgb+texture2D(a,v+vec2(-pa.x,pa.y)).rgb)*.25;c*=mix(1.,f.r,.88);float sp=max(dot(normalize(w.xyz),sd),0.);c+=sc*f.g*(.055+.5*pow(sp,5.))+vec3(1.,.86,.6)*f.b*.55;
   #else
   if(vg>0.){float sp=max(dot(normalize(w.xyz),sd),0.);c+=sc*vg*(1.-exp(-min(length(w.xyz),95.)*.02))*(.055+.5*pow(sp,5.));}
   #endif
   c+=texture2D(b,v).rgb*bl;vec2 q=v-.5;c*=1.-dot(q,q)*.4;gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   float l=dot(gl_FragColor.rgb,vec3(.3,.6,.1));gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,1.19);gl_FragColor.rgb*=mix(vec3(.95,.99,1.06),vec3(1.045,1.005,.94),smoothstep(.02,.5,l));
   #include <colorspace_fragment>
   {vec3 g=clamp(gl_FragColor.rgb,0.,1.);gl_FragColor.rgb=mix(g,g*g*(3.-2.*g),.2);}
   gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.9898,78.233)))*43758.5)-.5)*.01;}`,fU,{FX:ao,MB:mb,SR:sr});
  const fx=o.ao||o.vol?1:0;this.F={};for(const f of fx?[1,0]:[0])for(const m of[o.mb,0])for(const s of o.ssr?[1,0]:[0])this.F[`${f}${m?1:0}${s}`]=fin(f,m,s);this.fxU=fxU;this.has=!!fx;this.lp=new T.Matrix4;this.A=new T.Matrix4;this.first=1}
 // hedefe bilinen renk ve derinlik çizip geri okur; bozuksa önce kenar yumuşatmasız, o da olmazsa düz çizim
 test(){const r=this.rn,g=r.getContext(),px=new Uint8Array(4),K=new T.ShaderMaterial({vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(.6,.6,.6,1.);}',depthFunc:T.AlwaysDepth}),C=new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;uniform sampler2D t;uniform highp sampler2D d;void main(){gl_FragColor=vec4(texture2D(t,v).r,textureLod(d,v,0.).r,0.,1.);}',uniforms:{t:{value:this.rt.texture},d:{value:this.rt.depthTexture}},depthTest:false,depthWrite:false}),L=this.log=[];
  const out=new T.WebGLRenderTarget(4,4,{depthBuffer:false});this.off=1;for(const n of new Set([this.o.msaa,0])){try{while(g.getError());if(this.rt.samples!=n){this.rt.samples=n;this.rt.dispose()}r.setRenderTarget(this.rt);r.clear();this.p(K,this.rt);this.p(K,this.rt);this.p(C,out);r.readRenderTargetPixels(out,1,1,1,1,px);const e=g.getError();L.push([n,px[0],px[1],e].join('/'));if(Math.abs(px[0]-153)<12&&Math.abs(px[1]-128)<12&&!e){this.off=0;break}}catch(e){L.push(n+' '+e.message)}}
  r.setRenderTarget(null);out.dispose();K.dispose();C.dispose();return!this.off}
 warm(){for(const m of this.mats()){this.p(m,m===this.mUp||m===this.mDn?this.b.at(-1):m===this.mSR?this.sr:m===this.mFx[0]||m===this.mFx[1]?this.fx:null)}this.rn.setRenderTarget(null)}
 mats(){return[...this.mFx,this.mSR,this.mDn,this.mUp,...Object.values(this.F)]}
 size(w,h){w=Math.max(4,w|0);h=Math.max(4,h|0);if(this.w==w&&this.h==h)return;this.w=w;this.h=h;this.rt.setSize(w,h);this.fx.setSize(w>>1,h>>1);this.sr.setSize(w>>1,h>>1);let a=w,c=h;for(const r of this.b){a=Math.max(2,a>>1);c=Math.max(2,c>>1);r.setSize(a,c)}}
 p(m,t){this.q.material=m;this.rn.setRenderTarget(t);this.rn.render(this.sc,this.cam)}
 // e: {sun, fog, wet, dt, bus:gövde matrisi, gy, hp, hd, hk}
 render(sc,cam,t,e){const r=this.rn;if(this.off){r.setRenderTarget(null);r.render(sc,cam);return}const o=this.o,ac=r.autoClear;r.setRenderTarget(this.rt);r.clear();r.render(sc,cam);const sm=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;const u=this.fxU,f=this.fU,A=this.A;
  this.ip.value.copy(cam.projectionMatrixInverse);this.pm.value.copy(cam.projectionMatrix);this.vi.value.copy(cam.matrixWorld);this.cp.value.setFromMatrixPosition(cam.matrixWorld);const c=this.cp.value;
  const day=1-U.night.value,k=(.0016+e.fog*4.5)*(.25+.75*day),eco=this.eco,shm=e.sun?.shadow?.map?.depthTexture;
  const fx=this.has&&eco<2;if(fx){u.px.value.set(2/this.w,2/this.h);u.ns.value=M.noise;u.gy.value=e.gy;u.k.value=k;if(shm){u.sh.value=shm;u.sm.value.copy(e.sun.shadow.matrix).multiply(A.makeTranslation(c.x,c.y,c.z))}u.hp.value.copy(e.hp).sub(c);u.hd.value.copy(e.hd);u.hk.value=e.hk;this.p(this.mFx[eco<1&&o.vol&&(!o.sh||shm)?0:1],this.fx)}
  const sr=o.ssr&&eco<1&&e.wet>.05;if(sr){u.ns.value=M.noise;this.p(this.mSR,this.sr)}
  // bulanıklık: önceki kareye göre kamera hareketi; dolmuşun içi net kalır
  f.ir.value.copy(cam.matrixWorld).setPosition(0,0,0).multiply(cam.projectionMatrixInverse);f.bi.value.copy(e.bus).invert().multiply(A.makeTranslation(c.x,c.y,c.z));f.pr.value.copy(this.lp).multiply(A.makeTranslation(c.x,c.y,c.z));this.lp.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse);const mb=o.mb&&eco<2&&e.mb>0;f.mk.value=this.first?0:Math.min(1,.017/Math.max(.008,e.dt))*e.mb*.5;this.first=0;
  f.vg.value=k*14;f.pa.value.set(2/this.w,2/this.h);
  let s=this.rt;this.b.forEach((b,i)=>{const u=this.mDn.uniforms;u.t.value=s.texture;u.px.value.set(1/s.width,1/s.height);u.th.value=i?0:.9;this.p(this.mDn,b);s=b});r.autoClear=false;for(let i=this.b.length-1;i>0;i--){const u=this.mUp.uniforms;u.t.value=this.b[i].texture;u.px.value.set(1/this.b[i].width,1/this.b[i].height);this.p(this.mUp,this.b[i-1])}r.autoClear=ac;f.px.value.set(1/this.w,1/this.h);f.ti.value=t%10;this.p(this.F[`${fx?1:0}${mb?1:0}${sr?1:0}`],null);r.shadowMap.autoUpdate=sm}}
