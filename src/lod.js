import * as T from 'three';import {GB,hex} from './geo.js';
const N=70;const M4=new T.Matrix4,A=new T.Matrix4,Bm=new T.Matrix4,C=new T.Color;
export class Lod{constructor(scene){this.l=[];const mk=f=>{const b=new GB(false);f(b);const m=new T.InstancedMesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true}),N*2);m.frustumCulled=false;m.castShadow=true;m.count=0;m.setColorAt(0,C);scene.add(m);return m};const w=[1,1,1];
  this.torso=mk(b=>{b.cyl(0,0,0,.15,.2,.34,w,8,false);b.cyl(0,.34,0,.2,.13,.2,w,8);b.cyl(0,.52,0,.06,.055,.08,[.9,.72,.6],6)});this.head=mk(b=>{b.dome(0,.0,0,.105,w,10,5,1.25);b.cyl(0,-.1,0,.07,.105,.1,w,10,false);b.box(.1,-.02,0,.04,.04,.03,w)});this.hair=mk(b=>{b.dome(-.018,.015,0,.115,w,10,5,1.22);b.box(-.07,-.07,0,.07,.13,.19,w)});this.leg=mk(b=>{b.cyl(0,-.42,0,.055,.085,.42,w,6);b.cyl(0,-.82,0,.045,.055,.42,w,6);b.box(.05,-.86,0,.23,.07,.09,[.15,.14,.14])});this.arm=mk(b=>{b.cyl(0,-.5,0,.036,.055,.5,w,6);b.dome(0,-.55,0,.045,[.9,.72,.6],6,3)});this.P=[this.torso,this.head,this.hair,this.leg,this.arm]}

 begin(){this.n=0;this.nl=0}
 // x,y,z ayak; yaw: ileri +x; pose: 0 dur 1 yürü 2 otur 3 el kaldır ; parent: Matrix4
 add(o,x,y,z,yaw,pose,ph,par){if(this.n>=N)return;const s=o.h||1;M4.makeRotationY(yaw);M4.scale(new T.Vector3(s,s,s));M4.setPosition(x,y,z);if(par)M4.premultiply(par);const i=this.n++;const hip=pose==2?.0:.86;const set=(m,k,px,py,pz,rz,rx,col)=>{A.makeRotationZ(rz||0);if(rx){Bm.makeRotationX(rx);A.premultiply(Bm)}A.setPosition(px,py,pz);A.premultiply(M4);m.setMatrixAt(k,A);C.set(col);m.setColorAt(k,C)};
  const br=Math.sin(ph*1.7)*.02;set(this.torso,i,0,hip,0,pose==1?-.06:br*.5,0,o.top);set(this.head,i,.02,hip+.7,0,br,0,o.skin);set(this.hair,i,.02,hip+.715,0,br,0,o.hair);
  const sw=pose==1?Math.sin(ph*7)*.55:0;const L=this.nl;this.nl+=2;if(pose==2){set(this.leg,L,.0,hip+.05,.09,1.45,0,o.bot);set(this.leg,L+1,.0,hip+.05,-.09,1.45,0,o.bot)}else{set(this.leg,L,0,hip+.03,.09,sw,0,o.bot);set(this.leg,L+1,0,hip+.03,-.09,-sw,0,o.bot)}
  const w=pose==3?2.5+Math.sin(ph*6)*.25:0;set(this.arm,L,0,hip+.48,.225,pose==3?w:pose==2?.7:-sw*.8,.08,o.top);set(this.arm,L+1,0,hip+.48,-.225,pose==2?.7:sw*.8,-.08,o.top)}
 end(){this.P.forEach((m,k)=>{m.count=k<3?this.n:this.nl;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true})}}
