// Tăng VERSION mỗi khi sửa bất kỳ file nào trong FILES, và sửa APP trong app.js và data-ban trong index.html cho giống. deals.json thì không cần.
const VERSION='v7',SHELL='vi-sale-'+VERSION,DATA='vi-sale-data';
const FILES=['./','index.html','style.css','app.js','gate.js','kho.js','skins.js','cai.css','cai.js',...['goc','thong','den','meo'].map(k=>`cai-${k}.html`),'manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/thong-180.png','icons/den-180.png','icons/meo-180.png','icons/thong-192.png','icons/den-192.png','icons/meo-192.png',
 'fonts/plus-jakarta-sans-vietnamese-wght-normal.woff2','fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2','fonts/plus-jakarta-sans-latin-wght-normal.woff2','fonts/nunito-latin-wght-normal.woff2','fonts/nunito-vietnamese-wght-normal.woff2',
 ...[500,700,800].flatMap(w=>['latin','vietnamese'].map(l=>`fonts/be-vietnam-pro-${l}-${w}-normal.woff2`))];
self.addEventListener('install',e=>e.waitUntil(Promise.all([
 caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))),
 caches.open(DATA).then(c=>c.add(new Request('deals.json',{cache:'reload'}))).catch(()=>{})]).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('vi-sale-')&&k!==SHELL&&k!==DATA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Trang bản v1 đến v3 gửi 'update' khi bấm Tải lại rồi chờ đổi worker. Worker này đã chạy sẵn, nên tự tải lại trang đó.
self.addEventListener('message',e=>{if(e.data==='update')e.waitUntil(self.clients.claim().then(()=>e.source.navigate(e.source.url)).catch(()=>{}))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.endsWith('/deals.json')){
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(DATA).then(x=>x.put('deals.json',c)))}return r})
   .catch(()=>caches.open(DATA).then(c=>c.match('deals.json')).then(r=>r||Response.error())));
  return;
 }
 e.respondWith(caches.open(SHELL).then(c=>c.match(e.request.mode==='navigate'&&!/\/cai-\w+\.html$/.test(u.pathname)?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
