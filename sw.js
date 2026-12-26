const CACHE='karrot-v1',APP=['./','index.html','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const read=id=>new Promise((ok,no)=>{const o=indexedDB.open('karrot',1);o.onupgradeneeded=()=>{o.result.createObjectStore('docs');o.result.createObjectStore('files')};
 o.onerror=()=>no(o.error);o.onsuccess=()=>{const d=o.result,r=d.transaction('files').objectStore('files').get(id);r.onsuccess=()=>{d.close();ok(r.result)};r.onerror=()=>{d.close();no(r.error)}}});
// Safari only plays audio and video when byte ranges are honoured
async function local(req,id){const f=await read(id);if(!f)return new Response('',{status:404});
 const size=f.data.byteLength,m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||''),head={'Content-Type':f.type||'application/octet-stream','Accept-Ranges':'bytes'};
 if(!m)return new Response(f.data,{headers:{...head,'Content-Length':size}});
 const start=m[1]?+m[1]:Math.max(0,size-+m[2]),end=m[1]&&m[2]?Math.min(+m[2],size-1):size-1;
 return new Response(f.data.slice(start,end+1),{status:206,headers:{...head,'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1}})}
self.addEventListener('fetch',e=>{const req=e.request,url=new URL(req.url);if(req.method!=='GET')return;
 const i=url.pathname.indexOf('/blob-store/');
 if(url.origin===location.origin&&i>=0){e.respondWith(local(req,url.pathname.slice(i+12)));return}
 const lib=/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname);
 if(!lib&&url.origin!==location.origin)return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(req,{ignoreSearch:!lib});
  if(lib&&hit)return hit;
  try{const res=await fetch(req);if(res.ok)cache.put(req,res.clone());return res}catch(err){if(hit)return hit;throw err}})())});
