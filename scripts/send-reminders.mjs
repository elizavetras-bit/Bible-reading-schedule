// Daily reading reminders and My 2027 invitations via Firebase Cloud Messaging.
// Reads progress/{uid}.push (written by the app when a member turns the reminder on)
// and only writes push.sent / push.on / push.testSent back to the same doc. Checks and other data are never changed.
import fs from "node:fs";
import admin from "firebase-admin";
import { collectActivity, bundle, LANGSUNG } from "./activity.mjs";
import { updateFavorit } from "./favorit.mjs";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.log("No FIREBASE_SERVICE_ACCOUNT; skipping."); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
const db = admin.firestore();
const DAYS = JSON.parse(fs.readFileSync(new URL("../reminder-days.json", import.meta.url), "utf8"));
const WINDOW = 90; // minutes after the chosen time in which a late run may still send
const mins = t => { const [h, m] = String(t || "").split(":"); return (+h || 0) * 60 + (+m || 0); };
const TXT = {
  id: { jurnal: "Bacaan hari ini sudah selesai 🌿 Tulis satu hal yang Tuhan ajarkan di Jurnal Alkitab.", title: "Baca Alkitab 2027", body: (n, b, l) => `${l}\nHari ${n} · ${b}.`, test: "Ini notifikasi percobaan. Pengingat sudah siap, walaupun aplikasinya tertutup 🌱" },
  en: { jurnal: "Today's reading is done 🌿 Write one thing God taught you in your Bible journal.", title: "Bible Reading 2027", body: (n, b, l) => `${l}\nDay ${n} · ${b}.`, test: "This is a test notification. Your reminder works even when the app is closed 🌱" },
};
// My 2027 invitations (Liz, 11 Dec 2026). Sent 19:00–21:00 local (the first one from 14:00), only to members who have not written a vision yet.
const VIS = {
  "2026-12-11": { from: 14 * 60, id: "✍️ 3 minggu lagi 2027! Yuk duduk sebentar bersama Tuhan dan tulis visimu di My 2027.", en: "✍️ 3 weeks until 2027! Sit with God for a moment and write your vision in My 2027." },
  "2026-12-13": { id: "🙏 Sebelum menulis, tanya Tuhan dulu: apa yang Dia mau untuk tahunmu? Lalu tuliskan di My 2027.", en: "🙏 Before you write, ask God first: what does He want for your year? Then write it in My 2027." },
  "2026-12-20": { id: "📜 \"Tuliskanlah penglihatan itu\" (Hab 2:2). Satu visi saja sudah cukup untuk mulai.", en: "📜 \"Write down the revelation\" (Hab 2:2). One vision is enough to start." },
  "2026-12-27": { id: "⏳ Tinggal 5 hari lagi menuju 2027. Sudah tulis visimu bersama Tuhan?", en: "⏳ Only 5 days until 2027. Have you written your vision with God?" },
  "2026-12-31": { id: "🎆 Malam terakhir 2026! Tutup tahun dengan menuliskan visi 2027 bersama Tuhan.", en: "🎆 Last night of 2026! Close the year by writing your 2027 vision with God." },
};
const MISI = { id: "🌱 Visimu sudah ada. Mau tambahkan satu misi kecil supaya lebih mudah dijalani?", en: "🌱 Your vision is written. Add one small mission to make it easier to live out?" };
const MISI_DAYS = new Set(["2026-12-20", "2026-12-27"]);
const CHECKIN = { id: "🧭 Bulan baru! Lihat lagi visimu di My 2027. Apa yang sudah Tuhan kerjakan bulan lalu?", en: "🧭 New month! Look at your vision in My 2027 again. What has God done in the past month?" };
const VTITLE = { id: "My 2027", en: "My 2027" };
const visOf = d => { const v = d.vis && d.vis["2027"]; const h = v && Array.isArray(v.h) ? v.h.filter(x => x && x.t) : []; return { n: h.length, ms: h.some(x => Array.isArray(x.ms) && x.ms.length) }; };
function localNow(tz) {
  let f;
  try { f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  catch { f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { y: p.year, mmdd: p.month + p.day, date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + (+p.minute) };
}
// checks saved before 1 January 2027 (midnight in Papua, the earliest zone in Indonesia) do not count
const Y27 = Date.parse("2026-12-31T15:00:00Z");
const isRead = (checks, mmdd) => {
  const v = (checks && checks[mmdd]) || "";
  const need = +mmdd.slice(2) <= 30 ? ["pb", "pl", "mz", "am"] : ["pb", "pl", "am"];
  return need.every(k => v.includes(k));
};
// All devices of one member: push.tokens {hash: {t, at}} (one per phone/laptop) plus the older single push.token.
// Devices that have not opened the app for 60 days are skipped.
function tokensOf(p) {
  const out = new Map(), old = Date.now() - 60 * 864e5;
  if (p.tokens && typeof p.tokens === "object") for (const h in p.tokens) { const e = p.tokens[h]; if (e && typeof e.t === "string" && e.t && !(+e.at && +e.at < old)) out.set(e.t, h); }
  if (typeof p.token === "string" && p.token && !out.has(p.token)) out.set(p.token, null);
  return [...out].map(([t, h]) => ({ t, h }));
}
const DEAD = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);
// v198 news about a reply opens that reply: the newest one, when everything in the notification is of one kind
const repKey = l => { const e = l[l.length - 1]; return l.every(x => x.ty === e.ty) && /^(rr|sr):/.test(e.k) ? e.k : ""; };
// Sends to every device of the member; devices FCM refuses are removed from the doc (upd).
async function sendAll(p, upd, lang, body, tag, title, url, k) {
  const list = tokensOf(p);
  if (!list.length) return 0;
  const res = await admin.messaging().sendEachForMulticast({
    tokens: list.map(x => x.t),
    data: { title: title || TXT[lang].title, body, tag, url: url || "./", ...(k ? { k } : {}) },
    webpush: { headers: { Urgency: "high", TTL: "5400" } },
  });
  let ok = 0, dead = 0;
  res.responses.forEach((r, i) => {
    if (r.success) { ok++; return; }
    const code = r.error && r.error.code;
    if (!DEAD.has(code)) { console.error("fcm", code, r.error && r.error.message); return; }
    dead++; const x = list[i];
    if (x.h) upd[`push.tokens.${x.h}`] = admin.firestore.FieldValue.delete();
    if (p.token === x.t) upd["push.token"] = admin.firestore.FieldValue.delete();
  });
  if (dead) { off += dead; if (dead >= list.length) upd["push.on"] = false; }
  return ok;
}
// which chip in Settings › Reminder switches each kind off ("berkat" is opt-in: push.kb)
const CHIP = { minta: "doa", doa: "doa", smg: "smg" };
const LIVE3 = Date.parse("2026-12-19T17:40:00Z");
let ACT = { byUser: {}, names: {} };
try { ACT = await collectActivity(db); } catch (e) { console.error("activity", e && e.message); }
const snap = await db.collection("progress").where("push.on", "==", true).get();
let sent = 0, skipped = 0, off = 0, imm = 0;
for (const doc of snap.docs) {
  const d = doc.data(), p = d.push || {};
  if (!tokensOf(p).length) continue;
  const lang = p.lang === "en" ? "en" : "id", now = localNow(p.tz || "Asia/Jakarta"), upd = {};
  try {
    if (p.test && Date.now() - p.test < 45 * 60e3 && p.testSent !== p.test) {
      await sendAll(p, upd, lang, TXT[lang].test, "alkitab-test-" + p.test); upd["push.testSent"] = p.test; sent++;
    }
    // My 2027 invitations and monthly check-in
    if (p.vi !== false && (p.sent || {}).v !== now.date) {
      const vs = visOf(d), inv = VIS[now.date], first = now.y === "2027" && now.mmdd.slice(2) === "01" && now.mmdd !== "0101";
      let line = null;
      if (inv && !vs.n) line = inv[lang];
      else if (inv && MISI_DAYS.has(now.date) && vs.n && !vs.ms) line = MISI[lang];
      else if (first && vs.n) line = CHECKIN[lang];
      const from = (inv && inv.from) || 19 * 60;
      if (line && now.min >= from && now.min < 21 * 60) {
        await sendAll(p, upd, lang, line, `alkitab-vis-${now.date}`, VTITLE[lang], "./?v=my27"); sent++;
        upd["push.sent.v"] = now.date;
      }
    }
    // prayer requests, prayed for you, encouragement, new blessings (opt-in), Tanya pemimpin answers: at every run, never 21:00–06:00
    if (p.ka !== false && now.min >= 6 * 60 && now.min < 21 * 60) {
      const kx = Array.isArray(p.kx) ? p.kx : [], last = +p.kLastI || LIVE3;
      const cand = [...new Map([...(Array.isArray(d.akt) ? d.akt : []), ...(ACT.byUser[doc.id] || [])].filter(e => e && e.k && LANGSUNG.has(e.ty) && e.at > last).map(e => [e.k, e])).values()];
      const items = cand.filter(e => !(CHIP[e.ty] && kx.includes(CHIP[e.ty])) && (e.ty !== "berkat" || p.kb === true));
      if (cand.length) upd["push.kLastI"] = Math.max(...cand.map(e => e.at));
      if (items.length) {
        const b = bundle(items, lang, ACT.names), first = items[items.length - 1].ty;
        await sendAll(p, upd, lang, b.body, `alkitab-kabar-${Math.max(...items.map(e => e.at))}`, TXT[lang].title, items.every(e => e.ty === first) ? `./?v=nt&t=${first}` : "./?v=nt", repKey(items)); sent++; imm++;
      }
    }
    // friends' garden activity: bundled, at most 2 a day (first one soon, second from 18:00), never 21:00–06:00
    if (p.ka !== false) {
      const kx = Array.isArray(p.kx) ? p.kx : [], last = +p.kLast || 0;
      const all = [...new Map([...(Array.isArray(d.akt) ? d.akt : []), ...(ACT.byUser[doc.id] || [])].filter(e => e && e.k && e.at > last).map(e => [e.k, e])).values()];
      const items = all.filter(e => !kx.includes(e.ty) && !LANGSUNG.has(e.ty));
      const n = p.kDay === now.date ? +p.kN || 0 : 0;
      if (items.length && now.min >= 6 * 60 && now.min < 21 * 60 && (n === 0 || (n === 1 && now.min >= 18 * 60))) {
        const b = bundle(items, lang, ACT.names);
        await sendAll(p, upd, lang, b.body, `alkitab-kebun-${now.date}-${n}`, b.title, repKey(items) ? "./?v=nt&t=balas" : "./?v=kebun", repKey(items)); sent++;
        upd["push.kDay"] = now.date; upd["push.kN"] = n + 1; upd["push.kLast"] = Math.max(...all.map(e => e.at));
      }
    }
    if (now.y === "2027" && DAYS.doy[now.mmdd] && p.rd !== false) {
      const read = isRead(+d.at >= Y27 ? d.checks : null, now.mmdd), s = p.sent || {};
      const slots = [["a", p.t || "06:00", !(p.only !== false) || !read]];
      if (p.eve && mins(p.t || "06:00") < mins("20:00")) slots.push(["e", "20:00", !read]);
      // Bible journal at 20:00: reading checked, no journal yet. push.jd is only the date of the last journal page; its content is never read here.
      if (p.jr) slots.push(["j", "20:00", read && p.jd !== now.date]);
      for (const [k, t, want] of slots) {
        const a = mins(t);
        if (now.min >= a && now.min < a + WINDOW && s[k] !== now.date) {
          if (want && k === "j") { await sendAll(p, upd, lang, TXT[lang].jurnal, `alkitab-${now.date}-j`, TXT[lang].title, "./?v=jurnal"); sent++; }
          else if (want) { await sendAll(p, upd, lang, TXT[lang].body(DAYS.doy[now.mmdd], DAYS[lang][now.mmdd], DAYS[lang === "en" ? "len" : "lid"][now.mmdd]), `alkitab-${now.date}-${k}`); sent++; } else skipped++;
          upd[`push.sent.${k}`] = now.date;
        }
      }
    }
  } catch (e) {
    console.error(doc.id.slice(0, 6), e && e.code, e && e.message);
  }
  if (Object.keys(upd).length) await doc.ref.update(upd).catch(e => console.error("update", e.message));
}
console.log(`members with push: ${snap.size}, sent: ${sent}, skipped (already read): ${skipped}, friends' news sent at once: ${imm}, expired devices removed: ${off}`);
// anonymous group numbers for Kilas balik Sabtu; after the reminders, so a problem here never delays them
try { console.log("favorit:", await updateFavorit(db)); } catch (e) { console.error("favorit", e && e.message); }
