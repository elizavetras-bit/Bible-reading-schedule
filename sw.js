const C="alkitab2027-v201";
const SHELL=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
/* v168: files in data/ that were opened before stay available offline after an update (the network copy still replaces them) */
/* v185: these data/ files were corrected, so their old copies are not carried over; a fresh copy is fetched instead */
const KOREKSI=/\/data\/sebelum-membaca-2027-(01|03|05|09)\.json$/;
const bawa=async k=>{const a=await caches.open(k),b=await caches.open(C);for(const r of await a.keys())if(KOREKSI.test(new URL(r.url).pathname)){const f=await fetch(r.url,{cache:"no-cache"}).catch(()=>null);if(f&&f.ok)await b.put(r,f)}else if(new URL(r.url).pathname.includes("/data/")&&!(await b.match(r)))await b.put(r,await a.match(r))};
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!=="alkitab-rem").map(k=>bawa(k).catch(()=>{}).then(()=>caches.delete(k))))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET")return;
  if(u.origin===location.origin){
    const rq=e.request.mode==="navigate"?new Request(e.request.url,{cache:"no-cache",credentials:"same-origin"}):e.request;
    /* fresh copy from the network first; on a slow signal, open the saved copy after 3 s (the fresh one is still saved for next time) */
    const net=fetch(rq).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r});
    e.waitUntil(net.catch(()=>{}));
    e.respondWith(new Promise(res=>{let done=false;const fin=r=>{if(!done&&r){done=true;res(r)}};
      const t=setTimeout(()=>caches.match(e.request).then(fin),3000);
      net.then(r=>{clearTimeout(t);fin(r)}).catch(()=>{clearTimeout(t);caches.match(e.request).then(r=>r||caches.match("./index.html")).then(r=>fin(r||Response.error()))})}));
  }else if(/gstatic\.com\/firebasejs|fonts\.(googleapis|gstatic)\.com/.test(u.href)){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));return res})));
  }
});
/* v90 daily reminder: tap opens the app; best-effort background check on installed Android (periodic sync); push handler ready for a future server */
self.addEventListener("notificationclick",e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||"./";e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(ws=>{for(const w of ws){if("focus" in w){if(u!=="./"&&"navigate" in w)return w.navigate(u).then(x=>(x||w).focus()).catch(()=>w.focus());return w.focus()}}return clients.openWindow(u)}))});
async function remCheck(){try{const c=await caches.open("alkitab-rem"),r=await c.match("./rem-state.json");if(!r)return;const s=await r.json();if(!s||!s.on)return;
 /* server push is slow (GitHub Actions), so the local copy stays as a backup; same tag = no second notification */
 const n=new Date(),p=v=>String(v).padStart(2,"0"),ds=n.getFullYear()+"-"+p(n.getMonth()+1)+"-"+p(n.getDate()),day=s.days&&s.days[ds];if(!day)return;
 const mins=t=>{const q=String(t).split(":");return(+q[0]||0)*60+(+q[1]||0)},nm=n.getHours()*60+n.getMinutes();
 const slots=[["a",s.t,!s.only||!day.r]];if(s.eve&&mins(s.t)<mins("20:00"))slots.push(["e","20:00",!day.r]);if(s.jr)slots.push(["j","20:00",day.r&&!day.j]);
 const sent=(await (await c.match("./rem-sent.json"))?.json().catch(()=>({})))||{};
 for(const [k,t,want] of slots){const a=mins(t);if(nm>=a&&nm<a+180&&sent[k]!==ds){sent[k]=ds;if(want)await self.registration.showNotification(s.title||"Bible Reading 2027",{body:k==="j"?s.jb||"":day.b,tag:"alkitab-"+ds+"-"+k,icon:"icon-192.png",badge:"icon-192.png",data:{url:k==="j"?"./?v=jurnal":"./"}})}}
 await c.put("./rem-sent.json",new Response(JSON.stringify(sent)))}catch(e){}}
self.addEventListener("periodicsync",e=>{if(e.tag==="alkitab-rem")e.waitUntil(remCheck())});
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data?e.data.text():""}}if(d&&d.data&&typeof d.data==="object")d=Object.assign({},d.notification||{},d.data);
 /* v198: d.k = the reply this news is about; the app opens it */
 let u=/^\.\/(\?v=[a-z0-9]+(&t=[a-z]+)?)?$/.test(d.url||"")?d.url:"./";if(/^\.\/\?v=nt&t=[a-z]+$/.test(u)&&/^(rr|sr):[\w:|~-]{3,300}$/.test(d.k||""))u+="&k="+encodeURIComponent(d.k);
 e.waitUntil(self.registration.showNotification(d.title||"Bible Reading 2027",{body:d.body||"",tag:d.tag||"alkitab-push",icon:"icon-192.png",badge:"icon-192.png",data:{url:u}}))});
