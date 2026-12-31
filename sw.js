'use strict';
const VERSION='1.1.0', CACHE=`stopka-offline-v${VERSION}`;
const INDEX='./';
const appFiles=['style.css','recipes.js','app.js'].map(x=>`./${x}?v=${VERSION}`);
const assets=[INDEX,...appFiles,'./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable.png','./icons/touch.png','./icons/logo.svg','./fonts/alegreya.woff2','./fonts/golos.woff2',...['hero','maple','berry','apple','herb','cocoa','seeds'].map(x=>`./art/${x}.svg`)];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(key=>key.startsWith('stopka-offline-')&&key!==CACHE);
 await Promise.all(old.map(key=>caches.delete(key)));await self.clients.claim();
})()));
const scope=new URL(self.registration.scope);
const allowed=new Set(assets.map(path=>new URL(path,scope).href));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const path=u.pathname.slice(scope.pathname.length);
 if(path==='connection.json'){event.respondWith(fetch(r,{cache:'no-store'}));return;}
 const cache=caches.open(CACHE);
 if(r.mode==='navigate'&&(path===''||path==='index.html')){
  // Use only the fully-cached release shell; never pair fresh HTML with assets from another release.
  event.respondWith(cache.then(c=>c.match(INDEX)).then(x=>x||fetch(r)));return;
 }
 if(allowed.has(u.href))event.respondWith(cache.then(c=>c.match(r)).then(x=>x||fetch(r)));
});
