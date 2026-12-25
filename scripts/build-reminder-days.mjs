// Builds reminder-days.json (day number, books and a playful line per day, ID + EN) from the schedule in index.html.
// Run: node scripts/build-reminder-days.mjs
import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = name => { const m = html.match(new RegExp("^const " + name + "=(.*);$", "m")); return Function("return " + m[1])(); };
const S = grab("S"), BKS = grab("BKS");
// [book, firstChapter, lastChapter, id, en]: used on days whose NT/OT reading includes that chapter
const THEME = [
  ["KEJ",3,3,"🍏 Ada ular dan buah terlarang hari ini. Yang boleh dipetik: bacaanmu! 😄","🍏 A snake and forbidden fruit today. The fruit you may pick: your reading! 😄"],
  ["KEJ",11,11,"🧱 Menara Babel dibangun tinggi-tinggi. Bangun kebiasaan bacamu saja yuk!","🧱 The tower of Babel goes up. Let's build your reading habit instead!"],
  ["KEJ",12,12,"🧳 Abram dipanggil pergi ke negeri baru. Bacaan hari ini juga mengajakmu melangkah!","🧳 Abram is called to a new land. Today's reading invites you to step out too!"],
  ["KEJ",15,15,"✨ Hitung bintang di langit kalau bisa! Janji Tuhan untuk Abram ada di bacaan hari ini.","✨ Count the stars if you can! God's promise to Abram is in today's reading."],
  ["KEJ",22,22,"🐏 Tuhan menyediakan domba jantan di semak. Bacaanmu juga sudah disediakan!","🐏 God provided a ram in the thicket. Your reading is provided too!"],
  ["KEJ",28,28,"🪜 Tangga Yakub sampai ke langit. Naik satu anak tangga hari ini: buka bacaan!","🪜 Jacob's ladder reaches heaven. Climb one step today: open the reading!"],
  ["KEJ",32,32,"🤼 Yakub bergulat sampai fajar. Kamu cukup bergulat dengan rasa malas 5 menit 😄","🤼 Jacob wrestled until dawn. You only need to wrestle laziness for 5 minutes 😄"],
  ["KEJ",41,41,"🐄 Tujuh sapi gemuk, tujuh sapi kurus… jangan biarkan hari ini jadi hari kurus Firman!","🐄 Seven fat cows, seven thin cows… don't let today be thin on the Word!"],
  ["KEJ",50,50,"🎁 Yang jahat diubah Tuhan jadi kebaikan. Tamat Kejadian hari ini, hore!","🎁 God turned evil into good. Genesis ends today, hooray!"],
  ["MAT",2,2,"⭐ Orang Majus mengikuti bintang. Ikuti notifikasi ini ke bacaanmu 😉","⭐ The wise men followed a star. Follow this notification to your reading 😉"],
  ["MAT",4,4,"🎣 Yesus memanggil para penjala ikan. Hari ini Dia memanggilmu membaca!","🎣 Jesus calls the fishermen. Today He calls you to read!"],
  ["MAT",8,8,"🌬 Angin dan danau taat kepada Yesus. Semoga hatimu tenang lewat bacaan hari ini.","🌬 Wind and waves obey Jesus. May today's reading calm your heart."],
  ["MAT",13,13,"🌾 Benih jatuh di tanah yang baik hari ini. Siapkan tanah hatimu!","🌾 Seed falls on good soil today. Get the soil of your heart ready!"],
  ["MAT",17,17,"🏔️ Yesus bercahaya di atas gunung. Naik sebentar, pemandangannya indah!","🏔️ Jesus shines on the mountain. Climb up for a moment, the view is beautiful!"],
  ["MAT",21,21,"🌿 Hosana! Yesus masuk Yerusalem naik keledai. Sambut Dia lewat bacaanmu!","🌿 Hosanna! Jesus rides into Jerusalem on a donkey. Welcome Him through your reading!"],
  ["MAT",28,28,"🌅 Ia sudah bangkit! Tamat Matius hari ini, hore!","🌅 He is risen! Matthew ends today, hooray!"],
  ["KEJ",1,1,"🌍 Hari ini Tuhan menciptakan langit dan bumi. Tugasmu cuma buka bacaan 😄","🌍 Today God makes the heavens and the earth. Your job is just to open the reading 😄"],
  ["KEJ",6,8,"🚢 Bahtera Nuh siap berlayar. Naik sebelum pintunya ditutup!","🚢 Noah's ark is ready to sail. Hop on before the door closes!"],
  ["KEJ",37,37,"🧥 Jubah warna-warni Yusuf sudah menunggu. Yuk, baca kisahnya!","🧥 Joseph's colourful robe is waiting. Come read his story!"],
  ["KEL",14,14,"🌊 Laut terbelah hari ini. Jalan kering sudah siap, tinggal kamu melangkah!","🌊 The sea parts today. The dry path is ready, you just need to step in!"],
  ["KEL",16,16,"🍞 Manna hari ini sudah turun. Ambil sebelum besok ya!","🍞 Today's manna has fallen. Collect it before tomorrow!"],
  ["KEL",20,20,"📜 Sepuluh Hukum turun hari ini. Jangan sampai alasan 'sibuk' jadi hukum kesebelas 😄","📜 The Ten Commandments arrive today. Don't let 'too busy' become the eleventh 😄"],
  ["BIL",22,22,"🫏 Keledai Bileam saja bisa bicara. Masa kamu diam saja hari ini? 😄","🫏 Even Balaam's donkey spoke up. Will you stay quiet today? 😄"],
  ["YOS",6,6,"🎺 Tembok Yerikho mau runtuh! Tiup terompetnya, buka bacaannya!","🎺 Jericho's walls are about to fall! Blow the trumpet, open the reading!"],
  ["HAK",16,16,"💪 Simson kuat karena Tuhan. Kamu juga dikuatkan lewat bacaan hari ini!","💪 Samson's strength came from God. Today's reading will strengthen you too!"],
  ["RUT",1,1,"🌾 Rut berkata: ke mana engkau pergi, ke situ aku pergi. Bacaan hari ini mengajakmu ikut!","🌾 Ruth said: where you go, I will go. Today's reading invites you to come along!"],
  ["1SAM",17,17,"🪨 Goliat besar, tapi lima batu licin cukup. Empat bacaan juga cukup!","🪨 Goliath was huge, but five smooth stones were enough. Four readings are enough too!"],
  ["1RAJ",17,17,"🐦 Burung gagak mengantar roti untuk Elia. Bacaanmu juga sudah diantar!","🐦 Ravens brought bread to Elijah. Your reading has been delivered too!"],
  ["1RAJ",18,18,"🔥 Api turun di Gunung Karmel. Jangan sampai semangatmu padam hari ini!","🔥 Fire falls on Mount Carmel. Don't let your spark go out today!"],
  ["EST",4,4,"👑 Ester berani menghadap raja. Kamu cukup berani buka bacaan 😄","👑 Esther bravely went to the king. You just need to bravely open the reading 😄"],
  ["AYB",1,1,"🧘 Ayub sabar sekali. Pohonmu juga sabar menunggumu, tapi jangan lama-lama ya!","🧘 Job was very patient. Your tree is patient too, but don't keep it waiting long!"],
  ["YES",40,40,"🦅 Hari ini tentang terbang seperti rajawali. Lepas landas dari bacaan dulu yuk!","🦅 Today is about soaring like an eagle. Take off with the reading first!"],
  ["YEH",37,37,"🦴 Tulang-tulang kering hidup lagi! Semangat bacamu juga bisa segar lagi.","🦴 Dry bones come alive! Your reading spirit can come alive again too."],
  ["DAN",3,3,"🔥 Tiga sahabat tidak terbakar di perapian. Semangatmu juga tetap menyala ya!","🔥 Three friends weren't burned in the furnace. Keep your fire burning too!"],
  ["DAN",6,6,"🦁 Daniel saja berani di gua singa, masa kamu takut buka Alkitab? 😄","🦁 Daniel was brave in the lions' den. Surely you can open your Bible! 😄"],
  ["YUN",1,1,"🐋 Jangan kabur kayak Yunus ya, bacaan hari ini menunggumu!","🐋 Don't run away like Jonah, today's reading is waiting for you!"],
  ["YUN",2,2,"🐟 Tiga hari di perut ikan… untung bacaanmu cuma beberapa pasal 😄","🐟 Three days inside a fish… lucky your reading is just a few chapters 😄"],
  ["MAT",5,5,"⛰️ Yesus mengajar di atas bukit. Duduk sebentar dan dengarkan yuk!","⛰️ Jesus is teaching on the mountain. Sit down and listen for a while!"],
  ["MAT",14,14,"🌊 Petrus berjalan di atas air. Kamu cukup berjalan ke bacaan hari ini 😄","🌊 Peter walked on water. You only need to walk over to today's reading 😄"],
  ["MRK",4,4,"⛵ Angin ribut? Yesus ada di perahu. Bacaan hari ini menenangkan!","⛵ Stormy day? Jesus is in the boat. Today's reading brings calm!"],
  ["LUK",2,2,"🌟 Para gembala bergegas ke Betlehem. Bergegas juga ke bacaanmu yuk!","🌟 The shepherds hurried to Bethlehem. Hurry over to your reading too!"],
  ["LUK",15,15,"🐑 Domba yang hilang dicari sampai ketemu. Bacaanmu juga sedang mencarimu 😉","🐑 The lost sheep is searched for until it's found. Your reading is looking for you 😉"],
  ["LUK",19,19,"🌳 Zakheus naik pohon untuk melihat Yesus. Pohonmu juga menunggumu!","🌳 Zacchaeus climbed a tree to see Jesus. Your tree is waiting for you too!"],
  ["YOH",2,2,"🍷 Air jadi anggur hari ini. Hari biasamu juga bisa jadi istimewa!","🍷 Water turns into wine today. Your ordinary day can become special too!"],
  ["YOH",6,6,"🍞 Lima roti dan dua ikan cukup untuk ribuan orang. Bacaan hari ini cukup untuk harimu!","🍞 Five loaves and two fish fed thousands. Today's reading is enough for your day!"],
  ["YOH",11,11,"🌄 Lazarus keluar dari kubur! Yuk, keluar sebentar dari kesibukan dan baca.","🌄 Lazarus walks out of the tomb! Step out of your busy day for a moment and read."],
  ["YOH",20,20,"🌅 Kubur kosong! Kabar terbaik hari ini sudah menunggumu.","🌅 The tomb is empty! The best news of the day is waiting for you."],
  ["KIS",2,2,"🔥 Lidah-lidah api turun hari ini. Nyalakan semangat bacamu!","🔥 Tongues of fire come down today. Light up your reading spirit!"],
  ["KIS",9,9,"⚡ Saulus melihat terang di jalan ke Damsyik. Semoga bacaanmu hari ini juga menerangi!","⚡ Saul saw a light on the road to Damascus. May today's reading light your way too!"],
  ["KIS",27,27,"🚢 Paulus karam tapi selamat. Jangan sampai bacaanmu yang karam ya 😄","🚢 Paul was shipwrecked but safe. Don't let your reading sink today 😄"],
  ["1KOR",13,13,"❤️ Kasih itu sabar… tapi pohonmu sudah menunggu dari tadi 😄","❤️ Love is patient… but your tree has been waiting a while 😄"],
  ["IBR",11,11,"🏃 Daftar pahlawan iman muncul hari ini. Ayo ikut berlari dalam perlombaan!","🏃 The heroes of faith line up today. Come and run the race too!"],
  ["WHY",21,22,"🏁 Garis finis sudah kelihatan! Sedikit lagi seluruh Alkitab selesai!","🏁 The finish line is in sight! The whole Bible is almost done!"],
];
const MZ23 = ["🐑 Domba-domba Mazmur sudah menunggu di padang. Gembalanya mana?","🐑 The Psalm sheep are waiting in the meadow. Where's their shepherd?"];
const GEN = [
  ["🌱 Pohonmu haus nih… siram pakai bacaan hari ini yuk!","🌱 Your tree is thirsty… water it with today's reading!"],
  ["🍎 Buahmu belum matang, kurang Firman sedikit lagi!","🍎 Your fruit isn't ripe yet, it just needs a little more Word!"],
  ["🦉 Amsal hari ini: orang bijak buka Alkitab sebelum buka medsos 😉","🦉 Today's proverb: the wise open the Bible before social media 😉"],
  ["🔥 Jaga streak-mu tetap menyala hari ini!","🔥 Keep your streak burning today!"],
  ["📖 Psst… {b} kangen kamu.","📖 Psst… {b} miss you."],
  ["🌧 Jangan biarkan daun pohonmu layu. Cuma kamu yang bisa menyiramnya!","🌧 Don't let your tree's leaves wilt. Only you can water it!"],
  ["☕ Kopi dulu lalu Firman, atau Firman dulu lalu kopi? Yang penting baca! 😄","☕ Coffee then the Word, or the Word then coffee? Just read! 😄"],
  ["📱 Scroll medsos bisa nanti. Scroll Alkitab dulu yuk!","📱 Social media can wait. Scroll through the Bible first!"],
  ["🌤 Pagi, siang, atau malam, Tuhan selalu siap bicara. Kamu siap mendengar?","🌤 Morning, noon or night, God is ready to speak. Are you ready to listen?"],
  ["🐝 Rajin seperti lebah: sedikit demi sedikit, satu Alkitab penuh!","🐝 Busy like a bee: little by little, the whole Bible!"],
];
const chs = raw => { const out = []; raw.split(";").forEach(q => { const i = q.indexOf(" "), b = q.slice(0, i), r = q.slice(i + 1); let m, a, z;
  if ((m = r.match(/^(\d+):[\dab]+-(\d+):/))) { a = +m[1]; z = +m[2]; } else if ((m = r.match(/^(\d+):/))) { a = z = +m[1]; } else if ((m = r.match(/^(\d+)-(\d+)$/))) { a = +m[1]; z = +m[2]; } else a = z = +r;
  for (let c = a; c <= z; c++) out.push([b, c]); }); return out; };
const out = { v: 2, doy: {}, id: {}, en: {}, lid: {}, len: {} };
let n = 0, g = 0, lastTheme = "";
S.forEach((md, m) => md.forEach((r, i) => {
  n++; const d = i + 1, k = String(m + 1).padStart(2, "0") + String(d).padStart(2, "0"); out.doy[k] = n;
  for (const l of ["id", "en"]) { const b = x => BKS[l][x.split(";")[0].split(" ")[0]]; const L = [b(r[0]), b(r[1])]; if (d <= 30) L.push(BKS[l].MZM); L.push(BKS[l].AMS); out[l][k] = L.join(", "); }
  const day = [...chs(r[0]), ...chs(r[1])];
  let t = THEME.find(([bk, a, z]) => day.some(([b, c]) => b === bk && c >= a && c <= z));
  const key = t ? t[0] + t[1] : "";
  if (t && key === lastTheme) t = null; // same story two days in a row: second day gets a general line
  lastTheme = key;
  let line = t ? [t[3], t[4]] : null;
  if (!line && d >= 21 && d <= 25 && (d * 5 - 4 <= 23 && d * 5 >= 23)) line = MZ23; // Psalm 23 day (day 5 reads Ps 21-25)
  if (!line && d === 5) line = MZ23;
  if (n === 1) line = ["🎉 Hari pertama! Perjalanan setahun bersama Firman dimulai hari ini.","🎉 Day one! Your year-long journey through the Word starts today."];
  if (n === 365) line = ["🎉 Hari terakhir 2027! Satu Alkitab penuh menunggumu di garis finis.","🎉 Last day of 2027! The whole Bible is waiting for you at the finish line."];
  if (!line) { line = GEN[g % GEN.length]; g++; }
  out.lid[k] = line[0].replace("{b}", out.id[k].replace(/, ([^,]*)$/, " dan $1"));
  out.len[k] = line[1].replace("{b}", out.en[k].replace(/, ([^,]*)$/, " and $1"));
}));
fs.writeFileSync(new URL("../reminder-days.json", import.meta.url), JSON.stringify(out));
console.log("days:", n, "themed:", Object.keys(out.lid).filter(k => !GEN.some(x => out.lid[k] === x[0])).length);
