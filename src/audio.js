// Ses motoru: dört silindirli dizel, yol, rüzgâr, yağmur ve takırtı örnek örnek hesaplanır (AudioWorklet)
let A=null,N={};
const WK=`class M extends AudioWorkletProcessor{constructor(){super();this.p={rpm:0,load:0,on:0,crank:0,v:0,road:1,rain:0,skid:0,rough:0,gear:0,wip:0,sea:0};this.s={...this.p};this.port.onmessage=e=>{if(e.data.hit)this.hit=e.data.hit;Object.assign(this.p,e.data.p||{})};this.ph=0;this.c=0;this.hq=1-6.28*85/sampleRate;this.e1=0;this.e2=0;this.kn=0;this.D=new Float32Array(4096);this.d=0;this.lp=0;this.hp=0;this.px=0;this.R=[[92,.9975],[178,.996],[410,.988],[1240,.968],[2150,.955],[3350,.93]].map(([f,r])=>({a:2*r*Math.cos(6.28318*f/sampleRate),b:-r*r,g:(1-r)*2*Math.sin(6.28318*f/sampleRate),x:0,y:0}));this.B=[[62,.9985],[131,.997],[310,.99],[760,.985],[1480,.98]].map(([f,r])=>({a:2*r*Math.cos(6.28318*f/sampleRate),b:-r*r,g:(1-r)*2*Math.sin(6.28318*f/sampleRate),x:0,y:0}));this.V=[1,.93,1.05,.97];this.tu=0;this.tp=0;this.gp=0;this.n1=0;this.n2=0;this.n3=0;this.w1=0;this.w2=0;this.r1=0;this.sk=0;this.sk2=0;this.rt=0;this.jt=0;this.dr=0;this.q=1;this.br=0;this.se=0;this.hit=0}
process(_,o){const L=o[0][0],R=o[0][1]||L,P=this.p,S=this.s,sr=sampleRate,n=L.length;for(const k in S)S[k]+=(P[k]-S[k])*(k=='on'||k=='gear'?.3:.06);const rpm=S.rpm,ld=S.load,v=S.v,cyc=rpm/120/sr,D=this.D,lag=.0004*n;this.tu+=((ld*Math.min(1,Math.max(0,(rpm-1100)/1800)))*S.on-this.tu)*lag*.6;
 const lpk=Math.min(.9,.1+rpm/4500*.2+ld*.16),eg=.42*(1.25-rpm/9000)*(.8+ld*.22),dl=Math.floor(sr*.0094),dl2=Math.floor(sr*.0031);const rd=S.road,tv=Math.min(1,v/30);
 for(let i=0;i<n;i++){const w=Math.random()*2-1;
  // yanma darbeleri
  this.ph+=cyc;const c=Math.floor(this.ph*4);if(c!=this.c){this.c=c;if(this.ph>=1){this.ph-=1;this.c=0}const j=this.c&3,a=this.V[j]*(.94+Math.random()*.12);const f=S.on>.5?(.55+ld*.75)*a:.16*a;this.e1+=f;this.e2+=f;this.kn+=S.on>.5?(.55+ld*.35)*(1.25-rpm/6500)*a:.04}
  this.e1*=1-1/(sr*.0036);this.e2*=1-1/(sr*.0011);this.kn*=1-1/(sr*.0016);let x=this.e1-this.e2;x+=w*.05*this.e1;
  // egzoz borusu yansıması
  const y0=D[(this.d-dl)&4095]*-.52+D[(this.d-dl2)&4095]*.22;this.lp+=(x+y0-this.lp)*lpk;D[this.d&4095]=this.lp;this.d++;const ex=this.lp-this.px+this.hq*this.hp;this.px=this.lp;this.hp=ex;
  // blok tınlaması ve dizel vuruntusu
  const kx=w*this.kn;let bl=0;for(let q=0;q<6;q++){const r=this.R[q],z=r.a*r.x+r.b*r.y+(q<3?(x-.4*this.e1)*(4+q*5):kx*8)*r.g;r.y=r.x;r.x=z;bl+=z*(q<3?.9:1.15)}
  // turbo, dişli
  this.tp+=(1900+this.tu*5200+rpm*.35)/sr;if(this.tp>1)this.tp-=1;const tb=Math.sin(this.tp*6.28318)*this.tu*.011+w*this.tu*.012;
  this.gp+=(S.gear<-.5?v*92:v*31+rpm*.12)/sr;if(this.gp>1)this.gp-=1;const gw=(Math.sin(this.gp*6.28318)+.4*Math.sin(this.gp*12.566+1))*(S.gear<-.5?.06*Math.min(1,v):.0035*Math.min(1,v*.12)*(.4+ld));
  // marş motoru
  let st=0;if(S.crank>.05){this.sk2+=(310+Math.sin(this.ph*25.13)*70)/sr;if(this.sk2>1)this.sk2-=1;st=((this.sk2*2-1)*.1+w*.05)*S.crank*(.65+.35*Math.sin(this.ph*25.13))}
  // yol: pembe gürültü, lastik uğultusu, taş
  this.n1+=(w-this.n1)*.012;this.n2+=(w-this.n2)*.11;this.n3+=(w-this.n3)*.42;const tire=(this.n1*3.4*(.6+tv)+this.n2*.5*tv+(this.n3-this.n2)*.16*tv)*tv*(rd>.5?.75:1.5);const dir=rd<.5&&Math.random()<v*.0012?w*1.4:0;this.dr+=(dir-this.dr)*.35;
  this.w1+=(w-this.w1)*(.02+tv*.07);this.w2+=(this.w1-this.w2)*.01;const wd=(this.w1-this.w2)*tv*tv*1.25*(1+.3*Math.sin(this.jt*.7));this.jt+=1/sr*3.1;
  // kasa takırtısı
  let hx=0;if(this.hit){hx=this.hit*(.6+w*.4)*.4;this.hit=0}if(Math.random()<S.rough*.0014)hx+=S.rough*w*1.6;let bd=0;for(let q=0;q<5;q++){const r=this.B[q],z=r.a*r.x+r.b*r.y+hx*(q<2?40:26)*r.g+(q<2?ex*eg*2*r.g:0);r.y=r.x;r.x=z;bd+=z}
  // yağmur, cama ve tavana damla
  let rn=0;if(S.rain>.02){this.r1+=(w-this.r1)*.5;rn=(w-this.r1)*S.rain*.035;if(Math.random()<S.rain*.012)this.br+=Math.random()*S.rain;this.br*=.991;rn+=this.br*w*.16}
  // kayma
  let sk=0;if(S.skid>.02){this.sk+=(780+w*160+Math.sin(this.jt*11)*60)/sr;if(this.sk>1)this.sk-=1;sk=((this.sk*2-1)*.1+this.n3*.18)*S.skid}
  const eng=(ex*.42+bl*.8)*eg+tb+gw+st,out=eng*.62+tire*.5+this.dr*.2+wd*.42+bd*.55+rn+sk;L[i]=Math.tanh(out*1.05);if(R!==L)R[i]=Math.tanh((eng*.62+tire*.5+this.dr*.17+wd*.4*(1+.1*Math.sin(this.jt))+bd*.52+rn*.9+sk)*1.05)}
 return true}}registerProcessor('arac',M)`;
const nb=s=>{const b=A.createBuffer(1,A.sampleRate*s,A.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=w*.35+l*2.2}return b};
const imp=(s,k)=>{const b=A.createBuffer(2,A.sampleRate*s,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,k)*(i<A.sampleRate*.002?.2:1)}return b};
// İstanbul FM kanalları (canlı yayın)
export const FM=[
{f:89,n:'Joy Türk',u:'https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK_SC'},
{f:89.2,n:'Alem FM',u:'https://turkmedya.radyotvonline.net/alemfmaac'},
{f:90.8,n:'Süper FM',u:'https://playerservices.streamtheworld.com/api/livestream-redirect/SUPER_FM_SC'},
{f:91.4,n:'TRT FM',u:'https://trt.radyotvonline.net/trtfm'},
{f:92,n:'Kral FM',u:'https://dygedge2.radyotvonline.net/kralfm/playlist.m3u8'},
{f:93.1,n:'TGRT FM',u:'https://icecasttgrt.ihlasdigitalassets.com/tgrtfm'},
{f:95.3,n:'SlowTürk',u:'https://stream.radyotvonline.net/hls/play/slowturk.m3u8'},
{f:95.6,n:'TRT Radyo 1',u:'https://trt.radyotvonline.net/trt1'},
{f:97.2,n:'Metro FM',u:'https://playerservices.streamtheworld.com/api/livestream-redirect/METRO_FM_SC'},
{f:98.4,n:'Best FM',u:'https://ssldyg.radyotvonline.com/best/bestfm.stream/playlist.m3u8'},
{f:99.4,n:'Virgin Radio',u:'https://playerservices.streamtheworld.com/api/livestream-redirect/VIRGIN_RADIO_ITUNES.mp3'},
{f:99.8,n:'PowerTürk',u:'https://live.powerapp.com.tr/powerturk/abr/playlist.m3u8'},
{f:100,n:'Power FM',u:'https://live.powerapp.com.tr/powerfmadver/mpeg/icecast.audio'},
{f:100.4,n:'Radyo Fenomen',u:'https://live.radyofenomen.com/fenomen/128/icecast.audio'},
{f:103.4,n:'TRT Türkü',u:'https://rd-trtturku.medya.trt.com.tr/master_128.m3u8'},
{f:104.6,n:'Radyo 7',u:'https://moondigitaledge.radyotvonline.net/radyo7/playlist.m3u8'}
];
export const Snd={vol:.8,rad:false,ch:0,rv:.75,cab:0,st:'',
 unlock(){if(A&&A.state!='running'&&!this.pz)A.resume();if(this.rad&&this.au?.paused&&this.au.getAttribute('src'))this.au.play().catch(()=>{})},init(){if(A){if(!this.pz&&A.state!='running')A.resume();return}try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}try{A=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})}catch{return}
  const m=N.m=A.createGain();m.gain.value=this.vol;const cp=A.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=3.5;m.connect(cp).connect(A.destination);N.noise=nb(3);
  // araç -> kabin süzgeci -> çıkış
  const cf=N.cf=A.createBiquadFilter();cf.type='lowpass';cf.frequency.value=9000;const cb=N.cb=A.createBiquadFilter();cb.type='peaking';cb.frequency.value=118;cb.Q.value=.9;cb.gain.value=0;const vg=N.vg=A.createGain();vg.gain.value=1;cf.connect(cb).connect(vg).connect(m);
  const rc=N.rc=A.createConvolver();rc.buffer=imp(.16,4.5);const rw=N.rw=A.createGain();rw.gain.value=.1;cb.connect(rc);rc.connect(rw).connect(m);
  // hoparlör: teyp ve sesler
  const sg=N.sg=A.createGain();sg.gain.value=this.rv;const h=A.createBiquadFilter();h.type='highpass';h.frequency.value=95;const l=N.sl=A.createBiquadFilter();l.type='lowpass';l.frequency.value=9500;const pk=A.createBiquadFilter();pk.type='peaking';pk.frequency.value=2300;pk.Q.value=.8;pk.gain.value=3;sg.connect(h).connect(pk).connect(l).connect(m);l.connect(rc);
  this.rg=A.createGain();this.rg.gain.value=.4;this.rg.connect(sg);
  if(A.audioWorklet){const u=URL.createObjectURL(new Blob([WK],{type:'text/javascript'}));A.audioWorklet.addModule(u).then(()=>{N.w=new AudioWorkletNode(A,'arac',{numberOfInputs:0,outputChannelCount:[2]});N.w.connect(cf)}).catch(e=>console.warn('ses',e.message))}
  // yakındaki araçlar
  N.cars=[0,1,2].map(()=>{const o=A.createOscillator();o.type='sawtooth';const o2=A.createOscillator();o2.type='triangle';const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=300;const s=A.createBufferSource();s.buffer=N.noise;s.loop=true;const sf=A.createBiquadFilter();sf.type='bandpass';sf.frequency.value=950;sf.Q.value=.5;const ng=A.createGain();ng.gain.value=.5;const og=A.createGain();og.gain.value=.3;o.connect(f);o2.connect(f);f.connect(og);s.connect(sf).connect(ng);const g=A.createGain();g.gain.value=0;og.connect(g);ng.connect(g);const p=A.createStereoPanner?A.createStereoPanner():A.createGain();g.connect(p).connect(cf);o.start();o2.start();s.start(0,Math.random()*2);return{o,o2,f,ng,g,p}});
  const loop=(type,f,q)=>{const s=A.createBufferSource();s.buffer=N.noise;s.loop=true;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(b).connect(g).connect(cf);s.start();return{g,b}};N.sea=loop('lowpass',480,.3);N.town=loop('bandpass',420,.4);this.amb=0;
  if(this.want)this.tune(this.ch)},
 setVol(v){this.vol=v;if(N.m)N.m.gain.value=v;if(this.au&&!this.wa)this.au.volume=v*this.rv},pause(p){this.pz=p;if(A)p?A.suspend():A.resume();if(this.au&&this.rad)p?this.au.pause():this.au.play().catch(()=>{})},
 frame(o){if(!A||A.state!='running')return;const t=A.currentTime,s=(p,x,k=.06)=>p.setTargetAtTime(x,t,k);if(N.w)N.w.port.postMessage({p:{rpm:o.rpm,load:o.load,on:o.on?1:0,crank:o.crank?1:0,v:o.v,road:o.road?1:0,rain:o.rain,skid:o.skid,rough:o.rough,gear:o.gear}});
  if(o.cab!=this.cab){this.cab=o.cab;s(N.cf.frequency,o.cab?1900:9500,.1);s(N.cb.gain,o.cab?6:0,.1);s(N.vg.gain,o.cab?.72:.95,.1);s(N.rw.gain,o.cab?.32:.05,.1);s(N.sl.frequency,o.cab?11000:o.door?5000:1500,.1);s(N.sg.gain,this.rv*(o.cab?1:.5),.1)}
  o.cars.forEach((c,i)=>{const q=N.cars[i];if(!c){s(q.g.gain,0,.1);return}const f=(c.k==3?26:34)+c.v*(c.k==3?2.4:4.2)%60;s(q.o.frequency,f*c.dop);s(q.o2.frequency,f*2.01*c.dop);s(q.f.frequency,220+c.v*22);s(q.ng.gain,Math.min(1.3,c.v*.06));s(q.g.gain,Math.min(.5,3.2/(6+c.d*c.d*.06)),.05);if(q.p.pan)s(q.p.pan,c.pan)});
  s(N.sea.g.gain,o.sea*.3*(.6+.4*Math.sin(t*.55)),.3);s(N.town.g.gain,o.town*.035,.4);
  if((this.amb-=o.dt)<0){this.amb=.5+Math.random()*2.6;if(o.v<9&&o.rain<.3){if(o.night>.6){if(!o.town)for(let i=0;i<6;i++)this.tone([4300+Math.random()*120],.03,'sine',.008,i*.055)}else if(Math.random()<.55)this.bird();else if(o.vil&&Math.random()<.12)this.dog()}}},
 out(){return N.cf||N.m},
 tone(fs,d,type='square',v=.12,at=0,to){if(!A)return;const t=A.currentTime+at;for(const f of fs){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+Math.max(.008,d-.04));g.gain.linearRampToValueAtTime(0,t+d);o.connect(g).connect(to||N.m);o.start(t);o.stop(t+d+.05)}},
 burst(d,f,v,type='lowpass',at=0,q=.7,f2){if(!A)return;const t=A.currentTime+at,s=A.createBufferSource();s.buffer=N.noise;s.loop=true;const b=A.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);const g=A.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(N.m);s.start(t,Math.random()*2);s.stop(t+d)},
 // metal/plastik çarpma: sönümlü modlar
 mod(L,v=.3,at=0){if(!A)return;const t=A.currentTime+at;for(const[f,d,a]of L){const o=A.createOscillator(),g=A.createGain();o.frequency.value=f*(1+(Math.random()-.5)*.02);g.gain.setValueAtTime(a*v,t);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g).connect(N.m);o.start(t);o.stop(t+d+.02)}},
 horn(k){if(!A)return;const H=(fs,d,at=0,v=.1)=>{const t=A.currentTime+at,sh=A.createWaveShaper(),c=new Float32Array(256);for(let i=0;i<256;i++)c[i]=Math.tanh((i/127.5-1)*3.2);sh.curve=c;const g=A.createGain(),b=A.createBiquadFilter();b.type='peaking';b.frequency.value=1900;b.gain.value=9;b.Q.value=.9;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.018);g.gain.setValueAtTime(v,t+d-.03);g.gain.linearRampToValueAtTime(0,t+d+.03);for(const f of fs){const o=A.createOscillator(),e=A.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*.96,t);o.frequency.linearRampToValueAtTime(f,t+.03);e.gain.value=.5;o.connect(e).connect(sh);o.start(t);o.stop(t+d+.06)}sh.connect(b).connect(g).connect(N.m)};if(k==1)[[523,.13],[659,.13],[784,.13],[1046,.34]].reduce((a,[f,d])=>{H([f,f*1.498],d,a,.08);return a+d},0);else if(k==2)[[392,.16],[440,.16],[466,.16],[587,.3],[466,.16],[440,.34]].reduce((a,[f,d])=>{H([f,f*1.25],d,a,.08);return a+d},0);else H([415,349],.42)},
 car(){this.tone([415,520],.45,'sawtooth',.03)},
 door(o=1){if(!A)return;this.burst(.34,5200,.16,'highpass');this.burst(.75,620,.22,'bandpass',.08,1.2,340);for(let i=0;i<7;i++)this.mod([[900+Math.random()*700,.03,.25]],.12,.12+i*.09);const at=o?.62:.6;this.burst(.12,190,1,'lowpass',at);this.mod([[86,.16,1],[172,.12,.6],[410,.08,.3],[1240,.05,.14]],o?.35:.62,at);if(!o)this.burst(.2,6200,.1,'highpass',at+.1)},
 shift(){this.mod([[190,.06,.7],[520,.05,.5],[1350,.03,.35]],.32);this.mod([[240,.05,.6],[870,.04,.45],[2100,.02,.25]],.3,.09);this.burst(.05,1500,.12)},
 grind(){for(let i=0;i<22;i++)this.mod([[640+Math.random()*90,.02,.6],[1720+Math.random()*200,.016,.5],[3100,.01,.3]],.16,i*.02);this.burst(.45,1500,.16,'bandpass',0,2)},
 ratchet(o){if(o)for(let i=0;i<6;i++)this.mod([[1500,.018,.6],[2900,.012,.5]],.2,i*.055);else this.mod([[700,.05,.6],[1700,.03,.4]],.3)},
 starter(){this.mod([[1200,.03,.5],[340,.05,.6]],.3)},stall(){this.mod([[48,.3,1],[96,.2,.7],[210,.12,.4]],.7);this.burst(.25,300,.4)},stop(){this.mod([[1300,.02,.4]],.2);this.mod([[52,.25,.8],[104,.18,.5]],.4,.12)},
 air(){this.burst(.38,6000,.13,'highpass')},step(h=0){this.burst(.07,h?900:1500,.09,'bandpass',0,1);this.mod([[95,.05,.5]],.12)},
 punch(v=1){this.burst(.09,420,1.1*v,'lowpass');this.mod([[72,.13,1],[140,.08,.7]],.8*v);this.burst(.04,2600,.35*v,'bandpass')},whoosh(){this.burst(.2,700,.14,'bandpass',0,1.4,1900)},fall(){this.burst(.2,260,1);this.mod([[58,.2,1]],.7)},
 ding(){this.mod([[2093,.9,.6],[4186,.5,.25],[6271,.3,.12]],.13);this.mod([[1568,1.1,.6],[3136,.6,.25]],.13,.2)},coin(){for(let i=0;i<3;i++)this.mod([[3900+Math.random()*900,.16,.5],[6200+Math.random()*900,.11,.4],[8900,.07,.2]],.1,i*.06+Math.random()*.02)},
 bad(){this.tone([220,233],.28,'square',.05)},crash(v){v=Math.min(1.4,v);this.burst(.5,900,v,'lowpass');this.burst(.18,3400,v*.6,'highpass');this.mod([[74,.3,1],[160,.25,.8],[390,.2,.5],[910,.18,.4],[2150,.14,.3]],v*.7);for(let i=0;i<9;i++)this.mod([[3200+Math.random()*4000,.08,.4]],v*.1,.05+Math.random()*.4);N.w?.port.postMessage({hit:v*3})},
 click(){this.mod([[1900,.012,.6],[3600,.008,.4]],.12)},blink(k){this.mod(k?[[2400,.012,.7],[1150,.016,.6],[5200,.006,.4]]:[[1750,.012,.7],[880,.016,.6]],.2)},pump(){this.burst(.16,480,.1);this.tone([118],.2,'triangle',.05)},bump(v){this.burst(.14,130,v);N.w?.port.postMessage({hit:v*4})},wipe(){this.burst(.42,1100,.045,'bandpass',0,1.6,700)},
 bird(){const f=2700+Math.random()*2200,n=2+Math.random()*5|0,p=N.m;for(let i=0;i<n;i++){const t=A.currentTime+i*(.09+Math.random()*.05),o=A.createOscillator(),g=A.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(.8+Math.random()*.5),t+.06);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+.012);g.gain.linearRampToValueAtTime(0,t+.07);o.connect(g).connect(N.cf);o.start(t);o.stop(t+.1)}},
 dog(){for(let i=0;i<3;i++){const t=A.currentTime+i*.32,o=A.createOscillator(),g=A.createGain(),b=A.createBiquadFilter();b.type='bandpass';b.frequency.value=900;b.Q.value=1.3;o.type='sawtooth';o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(420,t+.05);o.frequency.exponentialRampToValueAtTime(210,t+.16);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.02);g.gain.linearRampToValueAtTime(0,t+.17);o.connect(b).connect(g).connect(N.cf);o.start(t);o.stop(t+.2)}},
 // ---- teyp
 radio(on){this.rad=on;clearInterval(this.ri);this.ri=0;if(!on){this.want=0;this.stopFm();this.st='';this.on?.();return}this.want=1;if(A)this.tune(this.ch)},
 stopFm(){this.hls?.destroy();this.hls=null;if(this.au){this.au.pause();this.au.removeAttribute('src');this.au.load()}clearTimeout(this.to)},
 async tune(i){const n=FM.length;this.ch=(i%n+n)%n;if(!A)return;const c=FM[this.ch],id=this.tid=(this.tid||0)+1;this.stopFm();clearInterval(this.ri);this.ri=0;this.st='aranıyor';this.on?.();
  // kanal arası cızırtı
  const s=A.createBufferSource();s.buffer=N.noise;s.loop=true;const b=A.createBiquadFilter();b.type='bandpass';b.frequency.value=2600;b.Q.value=.4;const g=this.hiss=A.createGain();g.gain.value=.12;s.connect(b).connect(g).connect(this.rg);s.start();const quiet=(k=.25)=>{g.gain.setTargetAtTime(0,A.currentTime,k);try{s.stop(A.currentTime+k*6)}catch{}};
  const fail=()=>{if(this.tid!=id||!this.rad)return quiet(.05);quiet();this.stopFm();this.st='yayın yok, kaset çalıyor';this.on?.();this.tape()};if(!c||navigator.onLine===false){setTimeout(fail,700);return}
  try{if(!this.au){const a=this.au=new Audio;a.preload='none';a.playsInline=true;if(/iP(hone|ad|od)|^((?!chrome|android).)*safari/i.test(navigator.userAgent))a.volume=Math.min(1,this.vol*this.rv);else try{a.crossOrigin='anonymous';A.createMediaElementSource(a).connect(this.rg);this.wa=1}catch{}}const a=this.au;const ok=()=>{if(this.tid!=id)return;clearTimeout(this.to);quiet();this.st='canlı';this.on?.()};a.onplaying=ok;a.onerror=()=>{if(a.getAttribute('src'))fail()};this.to=setTimeout(fail,13000);
   if(c.u.includes('.m3u8')&&!a.canPlayType('application/vnd.apple.mpegurl')||c.u.includes('.m3u8')&&window.MediaSource){const H=(window.Hls||await new Promise((r,j)=>{const e=document.createElement('script');e.src='hls.js';e.onload=()=>r(window.Hls);e.onerror=j;document.head.append(e)}));if(this.tid!=id)return;const h=this.hls=new H({maxBufferLength:20,liveSyncDurationCount:2});h.on(H.Events.ERROR,(_,d)=>{if(d.fatal)fail()});h.loadSource(c.u);h.attachMedia(a)}else a.src=c.u;
   a.play().catch(e=>{if(e.name=='NotSupportedError')fail()})}catch{fail()}},
 setRv(v){this.rv=v;if(N.sg)N.sg.gain.value=v*(this.cab?1:.5)},
 // çevrimdışı kaset: hicaz makamında bağlama ve darbuka
 tape(){if(!A)return;const base=[293.66,220,261.63][Math.random()*3|0],sc=[0,1,4,5,7,8,10,12,13,16];let bt=A.currentTime+.1,step=0,n=3+Math.random()*3|0;const bpm=94+Math.random()*30,q=60/bpm/2;const mot=()=>Array.from({length:16},(_,i)=>{n=Math.max(0,Math.min(9,n+[-2,-1,-1,0,1,1,2][Math.random()*7|0]));if(i==15)n=0;return Math.random()<(i%2?.55:.88)?n:-1});let m=mot(),bar=0;
  const pl=(f,t,d,v)=>{const N0=Math.round(A.sampleRate/f),L=A.sampleRate*d|0,b=A.createBuffer(1,L,A.sampleRate),x=b.getChannelData(0);for(let i=0;i<N0;i++)x[i]=Math.random()*2-1;for(let i=N0;i<L;i++)x[i]=(x[i-N0]+x[Math.max(0,i-N0-1)])*.4965;const s=A.createBufferSource();s.buffer=b;const g=A.createGain();g.gain.value=v;s.connect(g).connect(this.rg);s.start(t)};
  const dr=(t,k)=>{const o=A.createOscillator(),g=A.createGain();o.frequency.setValueAtTime(k?380:120,t);o.frequency.exponentialRampToValueAtTime(k?260:62,t+.1);g.gain.setValueAtTime(k?.3:.95,t);g.gain.exponentialRampToValueAtTime(.001,t+(k?.07:.26));o.connect(g).connect(this.rg);o.start(t);o.stop(t+.3)};
  this.ri=setInterval(()=>{if(A.state!='running')return;if(bt<A.currentTime)bt=A.currentTime+.05;while(bt<A.currentTime+.5){const i=step%16;if(i==0){bar++;if(bar%2==0&&Math.random()<.6)m=mot()}const p='D.T.DDT.D.TTD.T.'[i];if(p=='D')dr(bt,0);if(p=='T')dr(bt,1);if(m[i]>=0){const f=base*2**(sc[m[i]]/12);pl(f,bt,.9,.55);if(i%4==0)pl(f/2,bt,1.1,.4);if(Math.random()<.2)pl(f,bt+q*.5,.5,.35)}if(i%8==0)pl(base/2,bt,1.4,.6);bt+=q;step++}},120)},
 dbg:()=>({A,N})
};
export function say(t,p=1){try{if(window.Android?.say2){window.Android.say2(t,p);return}if(window.Android?.say){window.Android.say(t);return}if(window.speechSynthesis&&!window.__nosay){const u=new SpeechSynthesisUtterance(t);u.lang='tr-TR';u.rate=1.05;u.pitch=p;u.volume=.9;speechSynthesis.cancel();speechSynthesis.speak(u)}}catch{}}
export const vib=ms=>{try{window.Android?.vibrate?window.Android.vibrate(ms):navigator.userActivation?.hasBeenActive!==false&&navigator.vibrate?.(ms)}catch{}};
