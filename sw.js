const V='diario-do-corpo-v5';
const ASSETS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ASSETS.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    /* arquivos do app: sempre tenta a versão nova primeiro; sem internet, usa a guardada */
    e.respondWith((async()=>{
      const c=await caches.open(V);
      try{
        const res=await Promise.race([fetch(r,{cache:'no-cache'}),new Promise((_,j)=>setTimeout(()=>j(new Error('lento')),4000))]);
        if(res&&res.ok)c.put(r,res.clone());
        return res;
      }catch(err){
        const hit=(await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?((await c.match('index.html'))||(await c.match('./'))):null);
        if(hit)return hit;
        throw err;
      }
    })());
  }else if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(V).then(async c=>{
      const hit=await c.match(r);
      const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);
      return hit||net;
    }));
  }
});
