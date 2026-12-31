'use strict';
const CACHE='stopka-offline-v1.0.0';
const assets=['./index.html','./style.css','./app.js','./recipes.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable.png','./icons/touch.png','./icons/logo.svg','./fonts/alegreya.woff2','./fonts/golos.woff2',...['hero','maple','berry','apple','herb','cocoa','seeds'].map(x=>`./art/${x}.svg`)];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('stopka-offline-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 if(r.mode==='navigate'){event.respondWith(fetch(r).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;}
 event.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(x=>x||fetch(r)));
});
