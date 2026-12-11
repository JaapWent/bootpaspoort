/* Boot paspoort: werkt offline. App-bestanden en geladen bibliotheken worden bewaard. */
const C='bootpaspoort-v1';
const CORE=['./','index.html','avatar.png','logo.png','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  const lib=/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(r.url);
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{caches.open(C).then(c=>c.put('index.html',res.clone()));return res}).catch(()=>caches.match('index.html')));return}
  if(lib||new URL(r.url).origin===location.origin)e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})))});
