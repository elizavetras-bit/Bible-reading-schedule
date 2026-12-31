/* Link lama: app sudah pindah ke https://bacaalkitab2027.github.io/. Service worker ini menghapus salinan app lama di HP supaya halaman pengalihan yang tampil.
   Pengingat dari server tetap diterima sampai pengingat dinyalakan di alamat baru. */
const B="https://bacaalkitab2027.github.io/";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{if(e.request.mode==="navigate")e.respondWith(fetch(new Request(e.request.url,{cache:"no-cache",credentials:"same-origin"})).catch(()=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:17px system-ui;padding:24px">App pindah ke <a href="'+B+'">bacaalkitab2027.github.io</a></p>',{headers:{"Content-Type":"text/html"}})))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||"./";e.waitUntil(clients.openWindow(u))});
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data?e.data.text():""}}if(d&&d.data&&typeof d.data==="object")d=Object.assign({},d.notification||{},d.data);
 let u=/^\.\/(\?v=[a-z0-9]+(&t=[a-z]+)?)?$/.test(d.url||"")?d.url:"./";if(/^\.\/\?v=nt&t=[a-z]+$/.test(u)&&/^(rr|sr):[\w:|~-]{3,300}$/.test(d.k||""))u+="&k="+encodeURIComponent(d.k);
 e.waitUntil(self.registration.showNotification(d.title||"Bible Reading 2027",{body:d.body||"",tag:d.tag||"alkitab-push",icon:"icon-192.png",badge:"icon-192.png",data:{url:u}}))});
