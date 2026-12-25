// ağır dosyalar bir kez iner; kod her açılışta tazelenir, internet yoksa eldekiyle açılır
const V='sd-3';self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;
 const put=r=>{if(r.status==200){const c=r.clone();e.waitUntil(caches.open(V).then(k=>k.put(e.request,c)).catch(()=>{}))}return r};
 if(/\/(tex|av|font|data)\//.test(u.pathname))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(put)));
 else e.respondWith(fetch(e.request).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
