// mahalle kurucu iş parçacığı
import {D,buildData} from './data.js';import {Gen,setQ} from './chunkgen.js';
onmessage=e=>{const m=e.data;if(m.raw)buildData(m.raw);else if(m.q){setQ(m.q);D.sat=m.sat}else{const g=new Gen(m.k),it=m.det==2?g.cephe():m.det?g.detail():g.base();while(!it.next().done);const tr=[];for(const o of g.out)for(const k in o){const v=o[k];if(v&&v.buffer)tr.push(v.buffer)}postMessage({key:m.k*4+m.det,out:g.out},tr)}};
