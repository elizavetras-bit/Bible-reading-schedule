// Push sender for Bible Reading 2027 (Firebase Cloud Functions v2 + FCM).
//  - pengingat: every minute, sends the daily reading reminder at each member's own time (≤1 minute late)
//  - kabarBerkat / kabarTanya: Firestore triggers, send friends' activity within seconds (and put it in the bell)
//  - kirimUji: "Kirim notifikasi uji" button in Settings › Reminder
// Data lives in progress/{uid}.push (written by the app): on, rd, t, tz, only, eve, lang, ka, kx, kb, rm, tokens, token, sent.
import { initializeApp } from "firebase-admin/app";
import { FieldValue } from "firebase-admin/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { setGlobalOptions, logger } from "firebase-functions/v2";
import { DAYS, TXT, db, mins, localNow, isRead, tokensOf, sendTo, langOf } from "./inti.js";
import { collectActivity, bundle, LANGSUNG } from "./kabar-kebun.js";

initializeApp();
// Jakarta region; small limits so a mistake can never run up a bill.
setGlobalOptions({ region: "asia-southeast2", maxInstances: 3, memory: "256MiB" });

/* ---------------- 1a. daily reminder ---------------- */
const WINDOW = 10; // minutes after the chosen time in which a late run may still send
const slotsOf = p => {
  const t = /^\d\d:\d\d$/.test(p.t || "") ? p.t : "06:00", s = [["a", t]];
  if (p.eve && mins(t) < mins("20:00")) s.push(["e", "20:00"]);
  return s;
};

// Claims one slot for one day in a transaction, so two runs can never both send it.
async function claim(ref, k, date) {
  return db().runTransaction(async tx => {
    const s = await tx.get(ref), p = (s.exists && s.data().push) || {};
    if ((p.sent || {})[k] === date) return null;
    tx.update(ref, { [`push.sent.${k}`]: date });
    return s.data();
  });
}

async function remindOne(doc, window) {
  const d = doc.data(), p = d.push || {};
  if (!p.rd || p.on === false || !tokensOf(p).length) return 0;
  const lang = langOf(p), now = localNow(p.tz);
  if (now.y !== "2027" || !DAYS.doy[now.mmdd]) return 0; // no reading that day: nothing to send
  let n = 0;
  for (const [k, t] of slotsOf(p)) {
    const a = mins(t), late = (now.min - a + 1440) % 1440;
    if (late >= window || (p.sent || {})[k] === now.date) continue;
    const fresh = await claim(doc.ref, k, now.date);
    if (!fresh) continue;
    const read = isRead(fresh.checks, now.mmdd);
    // "only if not read yet" for the main slot; the 20:00 evening slot is always only-if-not-read
    const want = k === "e" ? !read : !(p.only !== false) || !read;
    if (!want) continue;
    n += await sendTo(doc.ref, fresh.push || p, {
      title: TXT[lang].title,
      body: TXT[lang].body(DAYS.doy[now.mmdd], DAYS[lang][now.mmdd], DAYS[lang === "en" ? "len" : "lid"][now.mmdd]),
      tag: `alkitab-${now.date}-${k}`, url: "./", ttl: 5400,
    });
  }
  return n;
}

/* ---------------- My 2027 invitations (moved from scripts/send-reminders.mjs) ---------------- */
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
const visOf = d => { const v = d.vis && d.vis["2027"]; const h = v && Array.isArray(v.h) ? v.h.filter(x => x && x.t) : []; return { n: h.length, ms: h.some(x => Array.isArray(x.ms) && x.ms.length) }; };

// Every 15 minutes: My 2027 invitations, bundled garden news, and reminders for members whose app
// has not saved the new push.rm field yet (they still get it, at most 15 minutes late).
async function sweep(ACT) {
  const snap = await db().collection("progress").where("push.on", "==", true).get();
  let sent = 0;
  for (const doc of snap.docs) {
    const d = doc.data(), p = d.push || {};
    if (!tokensOf(p).length) continue;
    const lang = langOf(p), now = localNow(p.tz), upd = {};
    try {
      if (p.vi !== false && (p.sent || {}).v !== now.date) {
        const vs = visOf(d), inv = VIS[now.date], first = now.y === "2027" && now.mmdd.slice(2) === "01" && now.mmdd !== "0101";
        let line = null;
        if (inv && !vs.n) line = inv[lang];
        else if (inv && MISI_DAYS.has(now.date) && vs.n && !vs.ms) line = MISI[lang];
        else if (first && vs.n) line = CHECKIN[lang];
        const from = (inv && inv.from) || 19 * 60;
        if (line && now.min >= from && now.min < 21 * 60) {
          upd["push.sent.v"] = now.date;
          sent += await sendTo(doc.ref, p, { title: "My 2027", body: line, tag: `alkitab-vis-${now.date}`, url: "./?v=my27" });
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
          upd["push.kDay"] = now.date; upd["push.kN"] = n + 1; upd["push.kLast"] = Math.max(...all.map(e => e.at));
          sent += await sendTo(doc.ref, p, { title: b.title, body: b.body, tag: `alkitab-kebun-${now.date}-${n}`, url: "./?v=kebun" });
        }
      }
      if (!Array.isArray(p.rm)) sent += await remindOne(doc, 90);
    } catch (e) { logger.error("sweep", doc.id.slice(0, 6), e && e.message); }
    if (Object.keys(upd).length) await doc.ref.update(upd).catch(e => logger.error("update", e.message));
  }
  return sent;
}

export const pengingat = onSchedule({ schedule: "every 1 minutes", timeZone: "Asia/Makassar", retryCount: 0, timeoutSeconds: 120 }, async () => {
  const t = new Date(), mu = t.getUTCHours() * 60 + t.getUTCMinutes();
  // push.rm = the member's reminder minutes in UTC (minute of day). The last 3 minutes are asked too, in case a run was skipped.
  const want = [0, 1, 2].map(i => (mu - i + 1440) % 1440);
  const snap = await db().collection("progress").where("push.rm", "array-contains-any", want).get();
  let sent = 0;
  for (const doc of snap.docs) {
    try { sent += await remindOne(doc, WINDOW); } catch (e) { logger.error("remind", doc.id.slice(0, 6), e && e.message); }
  }
  if (mu % 15 === 0) {
    let ACT = { byUser: {}, names: {} };
    try { ACT = await collectActivity(db()); } catch (e) { logger.error("activity", e && e.message); }
    sent += await sweep(ACT);
  }
  // heartbeat: while this is fresh, the old GitHub Actions sender (scripts/send-reminders.mjs) stays quiet
  if (mu % 5 === 0) await db().doc("sys/fn").set({ at: Date.now() });
  if (snap.size || sent) logger.info(`reminder minute ${mu}: ${snap.size} member(s) due, ${sent} sent`);
});

/* ---------------- 1b. friends' activity, right away ---------------- */
const QUIET = (m) => m >= 21 * 60 || m < 6 * 60; // 21:00–06:00 local: bell only, no sound on the phone
const LINE = {
  id: {
    friend: "Seorang teman",
    minta: w => `🙏 ${w} membagikan permintaan doa. Yuk doakan bersama.`,
    doa: w => `🤲 ${w} mendoakan pokok doamu`,
    smg: (w, x) => x ? `📣 ${w} menyemangatimu: "${x}"` : `📣 ${w} menulis kata penyemangat`,
    berkat: w => `💗 ${w} menulis berkat baru`,
    jawab: w => `📮 ${w} menjawab pertanyaanmu di Tanya pemimpin`,
  },
  en: {
    friend: "A friend",
    minta: w => `🙏 ${w} shared a prayer request. Let's pray together.`,
    doa: w => `🤲 ${w} prayed for your prayer request`,
    smg: (w, x) => x ? `📣 ${w} encouraged you: "${x}"` : `📣 ${w} wrote an encouragement`,
    berkat: w => `💗 ${w} wrote a new blessing`,
    jawab: w => `📮 ${w} answered your question in Ask a leader`,
  },
};
// where a tap on the push opens (same place the bell opens)
const URL_OF = { minta: "./?v=nt&t=minta", doa: "./?v=nt&t=doa", smg: "./?v=nt&t=smg", berkat: "./?v=nt&t=berkat", jawab: "./?v=nt&t=jawab" };
// which chip in Settings › Reminder › News from friends switches each kind off
const CHIP = { minta: "doa", doa: "doa", smg: "smg", jawab: null, berkat: null };
const RECENT = 2 * 864e5;
const leftGroup = b => { const h = b && b.hide; return !!(h && h.t && h.s && h.b); };

async function groupMembers(except) {
  const bs = await db().collection("berkat").get(), names = {}, ids = [];
  bs.forEach(d => { const b = d.data() || {}; names[d.id] = String(b.nama || "").trim().slice(0, 40); if (d.id !== except && !leftGroup(b)) ids.push(d.id); });
  return { ids, names };
}

// Puts the item in the member's bell (progress/{uid}.akt) and, if their settings allow, sends the same text as push.
async function deliver(to, it, fromName) {
  const ref = db().doc("progress/" + to);
  const d = await db().runTransaction(async tx => {
    const s = await tx.get(ref);
    if (!s.exists) return null;
    const data = s.data(), old = Array.isArray(data.akt) ? data.akt : [], now = Date.now();
    if (old.some(e => e && e.k === it.k)) return null; // already delivered (trigger retried)
    const akt = [...old, { k: it.k, ty: it.ty, f: it.f, x: it.x || "", at: now }].filter(e => e && +e.at > now - 30 * 864e5).slice(-50);
    tx.update(ref, { akt });
    return data;
  });
  if (!d) return 0;
  const p = d.push || {};
  if (p.on === false || p.ka === false || !tokensOf(p).length) return 0;
  if (it.ty === "berkat" && p.kb !== true) return 0; // new blessings: only for members who switched it on
  const kx = Array.isArray(p.kx) ? p.kx : [];
  if (CHIP[it.ty] && kx.includes(CHIP[it.ty])) return 0;
  if (QUIET(localNow(p.tz).min)) return 0;
  const lang = langOf(p), L = LINE[lang];
  return sendTo(ref, p, { title: TXT[lang].title, body: L[it.ty](fromName || L.friend, it.x), tag: `alkitab-${it.ty}-${it.k}`.slice(0, 120), url: URL_OF[it.ty] });
}

const arr = x => (Array.isArray(x) ? x : []);
const obj = x => (x && typeof x === "object" ? x : {});

export const kabarBerkat = onDocumentWritten({ document: "berkat/{uid}", retry: false }, async ev => {
  const A = ev.params.uid, before = (ev.data.before && ev.data.before.data()) || {}, after = (ev.data.after && ev.data.after.data()) || null;
  if (!after) return;
  const now = Date.now(), items = []; // {k, ty, to: uid|"*", x}
  // new public prayer request
  const had = new Set(arr(before.doaP).map(e => e && e.id));
  // (a prayer can be old and only now made public, so no age check; more than 3 at once = a bulk sync, not news)
  const nq = arr(after.doaP).filter(e => e && e.id && !had.has(e.id) && !e.a);
  if (nq.length <= 3) for (const e of nq) items.push({ k: `q:${A}:${e.id}`, ty: "minta", to: "*" });
  // a friend prayed for my prayer request ("owner~id": time)
  const bd = obj(before.didoakan);
  for (const k in obj(after.didoakan)) if (!(k in bd)) { const o = k.split("~")[0]; if (o && o !== A) items.push({ k: `d:${A}:${k}`, ty: "doa", to: o }); }
  // encouragement (to one friend or to everyone)
  const hs = new Set(arr(before.smgt).map(e => e && e.id));
  for (const e of arr(after.smgt)) if (e && e.id && !hs.has(e.id) && now - (+e.at || 0) < RECENT) items.push({ k: `s:${A}:${e.id}`, ty: "smg", to: e.to && e.to !== "*" ? e.to : "*", x: String(e.x || "").slice(0, 80) });
  // new blessing in the group (not when the writer hides blessings from the group)
  if (!(after.hide && after.hide.b)) {
    const bn = obj(before.notes);
    for (const k in obj(after.notes)) { const v = after.notes[k]; if (!(k in bn) && v && v.t && now - (+v.at || now) < RECENT) items.push({ k: `n:${A}:${k}`, ty: "berkat", to: "*" }); }
  }
  // answer to "Tanya pemimpin" kept in the older place berkat/{leader}.jawab {questionId: {a, at}}
  const bj = obj(before.jawab), jw = [];
  for (const q in obj(after.jawab)) if (!(q in bj) && after.jawab[q] && after.jawab[q].a) jw.push(q);
  if (!items.length && !jw.length) return;

  const { ids, names } = await groupMembers(A);
  let n = 0;
  for (const q of jw) {
    let asker = null;
    const t = await db().doc("tanya/" + q).get().catch(() => null);
    if (t && t.exists) asker = t.data().u;
    else {
      const ps = await db().collection("progress").select("tanya").get();
      ps.forEach(d => { if (arr(d.data().tanya).some(x => x && x.id === q)) asker = d.id; });
    }
    if (asker && asker !== A) items.push({ k: `j:${q}`, ty: "jawab", to: asker });
  }
  for (const it of items) {
    const to = it.to === "*" ? ids : [it.to];
    for (const u of to) if (u !== A) { try { n += await deliver(u, { ...it, f: A }, names[A]); } catch (e) { logger.error("deliver", it.ty, e && e.message); } }
  }
  logger.info(`berkat/${A.slice(0, 6)}: ${items.length} new item(s), ${n} push(es)`);
});

export const kabarTanya = onDocumentWritten({ document: "tanya/{id}", retry: false }, async ev => {
  const b = (ev.data.before && ev.data.before.data()) || {}, a = (ev.data.after && ev.data.after.data()) || null;
  if (!a || !a.u || !a.a || b.a) return; // only the moment an answer is first written
  const by = a.by && a.by !== a.u ? a.by : "_";
  const name = a.byNm || (by !== "_" ? ((await db().doc("berkat/" + by).get()).data() || {}).nama : "") || "";
  const n = await deliver(a.u, { k: `j:${ev.params.id}`, ty: "jawab", f: by }, String(name).slice(0, 40) || null);
  logger.info(`tanya answered, ${n} push(es)`);
});

/* ---------------- 5. "Kirim notifikasi uji" ---------------- */
export const kirimUji = onCall({ cors: true, maxInstances: 2 }, async req => {
  if (!req.auth) throw new HttpsError("unauthenticated", "login");
  const ref = db().doc("progress/" + req.auth.uid), s = await ref.get(), p = (s.exists && s.data().push) || {};
  const h = req.data && typeof req.data.h === "string" ? req.data.h : "";
  const all = tokensOf(p), only = h ? all.filter(x => x.h === h) : all;
  if (!only.length) throw new HttpsError("failed-precondition", "no-device");
  const lang = langOf(p);
  const ok = await sendTo(ref, p, { title: TXT[lang].title, body: TXT[lang].test, tag: "alkitab-test-" + Date.now(), url: "./?v=rem", ttl: 600 }, only);
  if (!ok) throw new HttpsError("unavailable", "fcm");
  await ref.update({ "push.testSent": Date.now() }).catch(() => {});
  return { ok };
});
