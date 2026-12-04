/* Cache solo per Sudoku, non per gli altri siti dello stesso dominio. */
const PREFIX='giorgiosacchi-sudoku-pwa-';
const CACHE=PREFIX+'v2-20261204b';
const BASE=new URL('./',self.location.href);
const INDEX=new URL('index.html',BASE).href;
const ASSETS=new Set([INDEX,...['manifest.webmanifest','icon-192.png','icon-512.png'].map(x=>new URL(x,BASE).href)]);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll([...ASSETS].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(PREFIX)&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=='GET'||u.origin!==BASE.origin) return;
  if(request.mode==='navigate'&&(u.pathname===BASE.pathname||u.pathname===new URL(INDEX).pathname)){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response.ok){const cache=await caches.open(CACHE);await cache.put(INDEX,response.clone());return response}
      }catch{}
      const cache=await caches.open(CACHE);
      return (await cache.match(INDEX))||Response.error();
    })());return;
  }
  if(ASSETS.has(u.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return (await cache.match(request))||fetch(request);
    })());
  }
});
