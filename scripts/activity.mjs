// Friends' garden activity → in-app inbox (progress/{uid}.akt) + bundled push.
// Reads berkat/* and resp/*; remembers what it has already seen in sys/notif {keys}.
// Also keeps the public copy of blessings (berkatUmum/*) and the public report counts (lapor/*) up to date.
// The first run only records a baseline, so old activity is never sent.
import { createHash } from "node:crypto";
const STAGES = [7, 30, 100, 240, 365];
const dnum = dt => Math.floor(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) / 864e5);
function todayJkt() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return dnum(new Date(+p.year, +p.month - 1, +p.day));
}
const Y0 = dnum(new Date(2027, 0, 1));
const LIVE = Date.parse("2026-12-11T06:35:00Z");
const MINTA0 = Date.parse("2026-12-11T12:00:00Z");
// new blessings and Tanya pemimpin answers are tracked from this moment (older ones are never sent)
const LIVE2 = Date.parse("2026-12-19T17:40:00Z");
// kinds sent at every run (not bundled); the rest is bundled max 2 a day
export const LANGSUNG = new Set(["minta", "doa", "smg", "berkat", "jawab"]);

export async function collectActivity(db) {
  const [bs, rs, ts, sh] = await Promise.all([db.collection("berkat").get(), db.collection("resp").get(), db.collection("tanya").get().catch(() => null),
    db.collection("bagi").where("at", ">", Date.now() - 7 * 864e5).get().catch(() => null)]);
  const M = {};
  bs.forEach(d => { M[d.id] = d.data() || {}; });
  const names = {};
  for (const u in M) names[u] = String(M[u].nama || "").trim().slice(0, 40);
  const today = todayJkt();
  const ev = new Map(), oldJ = []; // key -> {ty, f, to, x}
  const add = (k, ty, f, to, x, t) => { if (to && f !== to) ev.set(k, { ty, f, to, x: x || "", t: +t || 0 }); };
  for (const A in M) {
    const d = M[A];
    if (d.doaK && typeof d.doaK === "object") for (const t in d.doaK) add(`w:${A}:${t}:${d.doaK[t]}`, "siram", A, t);
    if (Array.isArray(d.petik)) for (const e of d.petik) if (e && e.f) add(`p:${A}:${e.f}:${e.a}`, "petik", A, e.f);
    if (Array.isArray(d.buah)) for (const e of d.buah) if (e && e.to) add(`b:${A}:${e.to}:${e.a}`, "buah", A, e.to, e.r);
    // new public prayer request (only ones shared after the bell went live, so old ones are not sent)
    if (Array.isArray(d.doaP)) for (const e of d.doaP) if (e && e.id && +e.t > MINTA0) add(`q:${A}:${e.id}`, "minta", A, "*", "", e.t);
    if (d.didoakan && typeof d.didoakan === "object") for (const k in d.didoakan) { const o = k.split("~")[0]; add(`d:${A}:${k}`, "doa", A, o); }
    if (Array.isArray(d.smgt)) for (const e of d.smgt) if (e && e.id) add(`s:${A}:${e.id}`, "smg", A, e.to && e.to !== "*" ? e.to : "*", String(e.x || "").slice(0, 80), e.at);
    // new blessing in the group (not when the writer hides blessings from the group)
    if (d.notes && typeof d.notes === "object" && !(d.hide && d.hide.b)) for (const k in d.notes) { const v = d.notes[k]; if (v && v.t && +v.at > LIVE2) add(`n:${A}:${k}`, "berkat", A, "*", "", v.at); }
    // answers kept in the older place berkat/{leader}.jawab {questionId: {a, at}}; the asker is looked up below
    if (d.jawab && typeof d.jawab === "object") for (const q in d.jawab) { const v = d.jawab[q]; if (v && v.a && +v.at > LIVE2) oldJ.push({ q, by: A, at: +v.at }); }
    if (d.setor && typeof d.setor === "object") for (const w in d.setor) add(`v:${A}:${w}`, "setor", A, "*", w);
    const k = d.kebun;
    if (k && typeof k === "object" && k.a >= Y0) {
      const n = +k.n || 0, start = k.a - n;
      for (const s of STAGES) if (n >= s) add(`t:${A}:${start}:${s}`, "tumbuh", A, "*", String(s));
      if (n >= 50) add(`n:${A}:${start}`, "sarang", A, "*");
      const lag = today - k.a, g = (+k.g || 0) + (k.t ? lag - 1 : lag);
      if (today >= Y0 && n > 0 && g >= 3 && g < 7) add(`l:${A}:${k.a}`, "layu", A, "*");
    }
  }
  rs.forEach(doc => {
    const r = doc.data() || {};
    if (!r.o || !r.u || r.o === r.u) return;
    if (r.pray) add(`rp:${doc.id}`, "pray", r.u, r.o);
    if (r.r && typeof r.r === "object") for (const ts in r.r) add(`rr:${doc.id}:${ts}`, "balas", r.u, r.o, "", (r.r[ts] && r.r[ts].at) || ts);
    if (!names[r.u] && r.nama) names[r.u] = String(r.nama).trim().slice(0, 40);
  });
  // blessing shared to a story (bagi/{o__nk__u}; u is "tamu" for someone not signed in)
  if (sh) sh.forEach(doc => { const s = doc.data() || {}, n = M[s.o] && M[s.o].notes; if (s.u && n && n[s.nk]) add(`bs:${doc.id}`, "bks", s.u, s.o, "", s.at); });
  // Tanya pemimpin answers (tanya/{id} {u, a, at, by})
  if (ts) ts.forEach(doc => { const t = doc.data() || {}; if (t.u && t.a && +t.at > LIVE2) add(`j:${doc.id}`, "jawab", t.by && t.by !== t.u ? t.by : "_", t.u, "", t.at); });
  if (oldJ.length) {
    const ps = await db.collection("progress").select("tanya").get();
    for (const j of oldJ) ps.forEach(d => { const l = d.data().tanya; if (Array.isArray(l) && l.some(x => x && x.id === j.q)) add(`j:${j.q}`, "jawab", j.by, d.id, "", j.at); });
  }
  // river: every active member (published in the last 14 days) finished today
  if (today >= Y0) {
    const act = Object.values(M).map(d => d.kebun).filter(k => k && today - k.a <= 14);
    if (act.length >= 2 && act.every(k => k.a === today && k.t)) add(`r:${today}`, "sungai", "_", "*");
  }

  const stRef = db.doc("sys/notif"), st = await stRef.get();
  const keys = [...ev.keys()];
  // first run: everything counts as already seen, except timestamped activity written after the feature went live
  const prev = st.exists ? new Set(st.data().keys || []) : new Set(keys.filter(k => !(ev.get(k).t > LIVE)));
  if (!st.exists) console.log(`activity baseline: ${prev.size} of ${keys.length} keys`);
  const fresh = keys.filter(k => !prev.has(k));
  const byUser = {}, now = Date.now(), all = Object.keys(M).filter(u => { const h = M[u].hide; return !(h && h.t && h.s && h.b); });
  for (const k of fresh) {
    const e = ev.get(k), to = e.to === "*" ? all.filter(u => u !== e.f) : [e.to];
    for (const u of to) (byUser[u] = byUser[u] || []).push({ k, ty: e.ty, f: e.f, x: e.x, at: now });
  }
  // inbox: keep the newest 50 per member, nothing older than 30 days
  for (const u in byUser) {
    const ref = db.doc("progress/" + u), snap = await ref.get();
    const old = snap.exists && Array.isArray(snap.data().akt) ? snap.data().akt : [];
    const akt = [...old, ...byUser[u]].filter(e => e && +e.at > now - 30 * 864e5).slice(-50);
    await ref.set({ akt }, { mergeFields: ["akt"] });
  }
  await stRef.set({ keys, at: now });
  console.log(`activity: ${fresh.length} new events for ${Object.keys(byUser).length} members`);
  await publishBlessings(db, M).catch(e => console.error("berkatUmum", e && e.message));
  return { members: all, names, byUser };
}

// Public copy of blessings, readable without signing in: only the display name and the blessings.
// berkat/{uid} itself also holds prayer requests, vision and garden data, so it stays members-only.
// The app writes its own copy at once; this fills in older blessings and members on an old app version.
const HIDE_AT = 3;
export async function publishBlessings(db, M) {
  const stRef = db.doc("sys/umum"), [st, reps] = await Promise.all([stRef.get(), db.collection("report").get()]);
  const was = (st.exists && st.data()) || {}, sig = {}, lap = {};
  reps.forEach(d => { const r = d.data() || {}; if (r.o && r.nk) { const id = `${r.o}__${r.nk}`; lap[id] = (lap[id] || 0) + 1; } });
  let n = 0;
  for (const u in M) {
    const d = M[u], notes = {};
    if (d.notes && typeof d.notes === "object" && !(d.hide && d.hide.b))
      for (const nk of Object.keys(d.notes).sort()) { const v = d.notes[nk]; if (v && typeof v.t === "string" && !(lap[`${u}__${nk}`] >= HIDE_AT)) notes[nk] = { t: v.t, at: +v.at || 0 }; }
    // no blessings to show: the name stays private too
    if (!Object.keys(notes).length) { sig[u] = "-"; if ((was.sig || {})[u] !== "-") { await db.doc("berkatUmum/" + u).delete(); n++; } continue; }
    const body = { nama: String(d.nama || "").slice(0, 40), notes };
    sig[u] = createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 12);
    if ((was.sig || {})[u] !== sig[u]) { await db.doc("berkatUmum/" + u).set(body); n++; }
  }
  for (const u in was.sig || {}) if (!M[u]) { await db.doc("berkatUmum/" + u).delete(); n++; }
  for (const id in lap) if ((was.lap || {})[id] !== lap[id]) await db.doc("lapor/" + id).set({ n: lap[id] });
  for (const id in was.lap || {}) if (!lap[id]) await db.doc("lapor/" + id).delete();
  await stRef.set({ sig, lap });
  if (n) console.log(`public blessings: ${n} members updated`);
}

const T = {
  id: {
    title: "Kebun komsel", friend: "Seorang teman", friends: n => `${n} teman`, more: n => `dan ${n} kabar lain`,
    siram: (w, n) => `💧 ${w} menyiram pohonmu dengan doa`,
    petik: w => `🍇 ${w} memetik buah dari pohonmu`,
    buah: (w, n, x) => `🎁 ${w} mengirim buah untukmu${n === 1 && x ? ": " + x : ""}`,
    doa: w => `🤲 ${w} mendoakan pokok doamu`,
    pray: w => `🙏 ${w} mendoakan berkatmu`,
    balas: w => `💬 ${w} membalas berkatmu`,
    someone: "Seseorang", bks: w => `💗 ${w} membagikan berkatmu ke story`,
    minta: w => `🙏 ${w} membagikan permintaan doa`,
    berkat: w => `💗 ${w} menulis berkat baru`,
    jawab: w => `📮 ${w} menjawab pertanyaanmu di Tanya pemimpin`,
    smg: (w, n, x) => n === 1 && x ? `📣 ${w} di Papan semangat: "${x}"` : `📣 ${w} menulis di Papan semangat`,
    tumbuh: (w, n, x) => n === 1 ? `🌳 Pohon ${w} sudah ${x} hari!` : `🌳 Pohon ${w} naik tingkat`,
    sarang: w => `🪺 Ada sarang burung di pohon ${w}`,
    setor: w => `🎥 ${w} sudah setor hafalan`,
    sungai: () => `🌊 Sungai mengalir! Semua sudah selesai bacaan hari ini`,
    layu: w => `🥀 Pohon ${w} mulai layu. Siram dengan doa?`,
  },
  en: {
    title: "Group garden", friend: "A friend", friends: n => `${n} friends`, more: n => `and ${n} more`,
    siram: w => `💧 ${w} watered your tree with prayer`,
    petik: w => `🍇 ${w} picked fruit from your tree`,
    buah: (w, n, x) => `🎁 ${w} sent you fruit${n === 1 && x ? ": " + x : ""}`,
    doa: w => `🤲 ${w} prayed for your prayer request`,
    pray: w => `🙏 ${w} prayed for your blessing`,
    balas: w => `💬 ${w} replied to your blessing`,
    someone: "Someone", bks: w => `💗 ${w} shared your blessing to a story`,
    minta: w => `🙏 ${w} shared a prayer request`,
    berkat: w => `💗 ${w} wrote a new blessing`,
    jawab: w => `📮 ${w} answered your question in Ask a leader`,
    smg: (w, n, x) => n === 1 && x ? `📣 ${w} on the Encouragement board: "${x}"` : `📣 ${w} wrote on the Encouragement board`,
    tumbuh: (w, n, x) => n === 1 ? `🌳 ${w}'s tree is ${x} days old!` : `🌳 ${w}'s tree grew`,
    sarang: w => `🪺 A bird's nest appeared in ${w}'s tree`,
    setor: w => `🎥 ${w} recited their memory verse`,
    sungai: () => `🌊 The river flows! Everyone finished today's reading`,
    layu: w => `🥀 ${w}'s tree is wilting. Water it with prayer?`,
  },
};
const ORDER = ["minta", "jawab", "berkat", "siram", "petik", "buah", "doa", "pray", "balas", "bks", "smg", "sungai", "tumbuh", "sarang", "setor", "layu"];
export function bundle(items, lang, names) {
  const t = T[lang] || T.id, g = {};
  for (const e of items) (g[e.ty] = g[e.ty] || []).push(e);
  const lines = [];
  for (const ty of ORDER) {
    const l = g[ty]; if (!l || !t[ty]) continue;
    if (["tumbuh", "sarang", "layu"].includes(ty)) {
      // one line per friend, newest stage only
      const per = {};
      for (const e of l) per[e.f] = !per[e.f] || +e.x > +per[e.f].x ? e : per[e.f];
      for (const f in per) lines.push(t[ty](names[f] || t.friend, 1, per[f].x));
      continue;
    }
    const who = [...new Set(l.map(e => e.f))];
    const w = who.length === 1 ? (who[0] === "tamu" ? t.someone : names[who[0]] || t.friend) : t.friends(who.length);
    lines.push(t[ty](w, l.length, l[l.length - 1].x));
  }
  const body = lines.slice(0, 3).join("\n") + (lines.length > 3 ? "\n" + t.more(lines.length - 3) : "");
  return { title: t.title, body };
}
