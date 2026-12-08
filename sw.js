const VERSION='1.0.3';
const CACHE='chronos-shell-v'+VERSION;
const SHELL=['./','./index.html','./styles.css','./manifest.webmanifest','./icons/icon.svg','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png','./src/app.js','./src/ForceEngine.js','./src/StopwatchEngine.js','./src/SettingsStorage.js','./src/PresetManager.js','./src/TimerEngine.js','./src/AlarmEngine.js','./src/WorldClockEngine.js','./src/SecretGestureController.js','./src/UIProfileManager.js','./src/PWAController.js','./src/SoundEngine.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL.map(path=>{
 const url=new URL(path,self.registration.scope);
 url.searchParams.set('__chronos',VERSION);
 return new Request(url,{cache:'reload'});
})))));
// Updates wait until explicitly accepted in the private panel. No mid-performance reload.
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')self.skipWaiting();});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('chronos-shell-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 const url=new URL(event.request.url);if(!url.href.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(event.request,{ignoreSearch:true});if(cached)return cached;try{return await fetch(event.request);}catch{if(event.request.mode==='navigate')return cache.match('./index.html');return Response.error();}})());
});
