self.addEventListener('install',e=>e.waitUntil(caches.open('yaf-menu-v1').then(c=>c.addAll(['/favicon.svg','/mar/limon.webp']))))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||!/^\/mar\/(plato-[0-8]|limon)\.webp$/.test(u.pathname))return
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok)await (await caches.open('yaf-menu-v1')).put(e.request,r.clone());return r}).catch(()=>caches.match(e.request)))
})
