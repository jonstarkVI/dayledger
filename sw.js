const V='dl-v40';
const FILES=['./','index.html','css/styles.css','css/gamma.css','css/insights.css','js/insights.js','js/gamma.js','js/store.js','js/summary.js','js/time-picker.js','js/views.js','js/entries.js','js/sync.js','js/voice.js','js/app.js','privacy.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','fonts/fonts.css','fonts/plus-jakarta-sans-latin-400-normal.woff2','fonts/plus-jakarta-sans-latin-500-normal.woff2','fonts/plus-jakarta-sans-latin-600-normal.woff2','fonts/plus-jakarta-sans-latin-700-normal.woff2','fonts/plus-jakarta-sans-latin-800-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dl-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
/* cache first: every file in one release stays together. Bump V on each release. */
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>(await c.match(q,{ignoreSearch:true}))||fetch(q).catch(async()=>(q.mode==='navigate'&&await c.match('index.html'))||Response.error())))});
