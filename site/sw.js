const C='mj-c024f2e0',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mj-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(e.request.url.endsWith('weights.json')?fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put('weights.json',c))}return r}).catch(()=>caches.match('weights.json').then(r=>r||Response.error())):caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
