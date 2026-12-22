// Works with no signal: the page is fetched fresh when online and served from the phone when not. Fonts are kept after first use.
const V='bodylog-3',FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bodylog-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.host.startsWith('fonts.')){e.respondWith(caches.open(V).then(async c=>await c.match(r)||fetch(r).then(x=>{c.put(r,x.clone());return x})));return}
  if(u.origin!==location.origin)return;
  const key=r.mode==='navigate'?'./':r;
  e.respondWith((r.mode==='navigate'?fetch(r.url,{cache:'no-cache'}):fetch(r)).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(V).then(c=>c.put(key,y)))}return x}).catch(()=>caches.open(V).then(c=>c.match(key))))});
