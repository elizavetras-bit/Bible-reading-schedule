/* Membuat data/pasal-ringkas-2027.json dari semua data/pasal-2027-MM.json.
   Isinya hanya teks untuk baris 💡 yang tertutup (nama bacaan, judul pasal, 4 nama tokoh pertama), supaya file pasal yang besar baru dimuat saat baris itu dibuka.
   Jalankan setiap kali file pasal ditambah atau diubah: node scripts/build-pasal-ringkas.mjs */
import fs from "node:fs";
const dir=new URL("../data/",import.meta.url),hari={};
for(let b=1;b<=12;b++){
  const f=new URL(`pasal-2027-${String(b).padStart(2,"0")}.json`,dir);
  if(!fs.existsSync(f))continue;
  const j=JSON.parse(fs.readFileSync(f,"utf8"));
  for(const [k,list] of Object.entries(j.hari)){
    hari[k]={};
    for(const x of list){
      const nama=new Map();
      for(const p of x.pasal)for(const t of p.tokoh)if(nama.size<4&&!nama.has(t.n.id))nama.set(t.n.id,t.n.en);
      hari[k][x.jenis]={b:x.bacaan,j:{id:x.pasal.map(p=>p.judul.id).join(" · "),en:x.pasal.map(p=>p.judul.en).join(" · ")},t:{id:[...nama.keys()].join(", "),en:[...nama.values()].join(", ")}};
    }
  }
}
fs.writeFileSync(new URL("pasal-ringkas-2027.json",dir),JSON.stringify({v:1,hari}));
console.log(Object.keys(hari).length+" hari");
