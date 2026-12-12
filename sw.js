/* Boot paspoort: altijd de nieuwste versie als er internet is, anders de bewaarde kopie (offline). */
const C='bootpaspoort-v2';
const CORE=['./','index.html','avatar.png','logo.png','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.pathname.includes('/sync/'))return;
  const lib=/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(r.url);
  /* Bibliotheken veranderen niet: eerst uit de bewaarde kopie */
  if(lib){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));return}
  if(u.origin!==location.origin)return;
  /* App zelf: eerst het netwerk (nieuwste versie), alleen offline de bewaarde kopie */
  const nav=r.mode==='navigate',key=nav?'index.html':r;
  e.respondWith(fetch(nav?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):new Request(r,{cache:'no-cache'})).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(key).then(m=>m||caches.match('index.html'))))});
