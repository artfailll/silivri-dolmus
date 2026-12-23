// Poly Haven ağaç modelleri (CC0) ve Microsoft Rocketbox karakterleri (MIT)
import fs from 'fs';import path from 'path';const H={'user-agent':'asset-lookup/1.0'};
const get=async(u,f)=>{if(fs.existsSync(f))return;fs.mkdirSync(path.dirname(f),{recursive:true});const r=await fetch(u,{headers:H});if(!r.ok)throw new Error(u+' '+r.status);fs.writeFileSync(f+'.p',Buffer.from(await r.arrayBuffer()));fs.renameSync(f+'.p',f)};
const J=u=>fetch(u,{headers:H}).then(r=>r.json());const pool=async(L,n)=>{let i=0,bad=0;await Promise.all(Array.from({length:n},async()=>{while(i<L.length){const[u,f]=L[i++];try{await get(u,f)}catch(e){bad++;console.log('HATA',e.message)}}}));console.log('tamam',L.length-bad+'/'+L.length)};
const[,,m,...a]=process.argv;const RB='https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/';const L=[];
if(m=='tree')for(const n of a){const g=(await J('https://api.polyhaven.com/files/'+n)).gltf['1k'].gltf;L.push([g.url,`raw/models/${n}/${n}.gltf`]);for(const[k,v]of Object.entries(g.include))L.push([v.url,`raw/models/${n}/${k}`])}
if(m=='prev')for(const n of a)L.push([RB+`Avatars/${n}/${n.split('/')[1]}.png`,`raw/rb/prev/${n.split('/')[1]}.png`]);
if(m=='anim')for(const n of a)L.push([RB+`Animations/all_animations_max_motextr_static/${n}.max.fbx`,`raw/rb/anim/${n}.fbx`]);
await pool(L,8);
