/* GeoTasvir Namuna — internetsiz ishlash.
   Ilova fayllari: avval tarmoq (yangilanish darrov keladi), 3 soniyada javob bo'lmasa — saqlangan nusxa.
   Xarita plitkalari: avval saqlangani, bo'lmasa tarmoq; ko'rilgan joylar o'zi saqlanib boradi. */
const APP='namuna-app-1',TILE='namuna-xarita',MAXT=4000;
const FILES=['./','app.js','style.css','manifest.webmanifest','icon-192.png','../libs/leaflet.js','../libs/leaflet.css','../libs/jszip.min.js','../css/inter.woff'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('namuna-app-')&&x!==APP).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
let n=0;
async function trim(){const c=await caches.open(TILE),k=await c.keys();if(k.length>MAXT)await Promise.all(k.slice(0,k.length-MAXT+200).map(r=>c.delete(r)));}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(/arcgisonline\.com$|tile\.openstreetmap\.org$/.test(u.hostname)){e.respondWith((async()=>{const c=await caches.open(TILE),h=await c.match(r.url);if(h)return h;
   const f=await fetch(r);if(f.ok){c.put(r.url,f.clone()).catch(()=>{});if(++n%100===0)trim();}return f;})());return;}
 if(u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(APP),key=r.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
  const net=fetch(r).then(f=>{if(f.ok)c.put(key,f.clone()).catch(()=>{});return f;});net.catch(()=>{});
  try{return await Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(0),3000))]);}catch(x){return (await c.match(key))||net;}})());});
