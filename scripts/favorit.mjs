// Group numbers for "Kilas balik Sabtu" and "Rangkuman akhir kitab" (v155), without names.
// Reads progress/{uid}.fav and .checks (owner-only docs) with the admin key and writes ONLY counts to groups/favorit:
//   { at, chk, w: { "1": { top: [{ r: "KEJ 15:6", n: 3, t: "TB text" }], done: 5 } }, f: '{"KEJ 15:6":3}' }
// v163, for the month and year recap (rekap.js):
//   b: { "1": { hr: full reading days of the whole group, top: [favourites saved that month] } }
//   y: { mb: members reading, hr: full days, tm: members who finished, nw: weeks with a prayer for Indonesia, bd: { badgeId: members } }
//   tx: { "KEJ 15:6": "TB text" } for saved verses, so a recap can show the verse itself (at most 400, a few new ones per run)
// Notes, names and member ids are never written. Members who left the group are not counted.
// Same week rules as favIn() in index.html.
import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const grab = name => { const m = html.match(new RegExp("^const " + name + "=(.*);$", "m")); return Function("return " + m[1])(); };
const S = grab("S"), BKS = grab("BKS");
const EVERY = 50 * 60e3; // the workflow may run every few minutes; counting once an hour is enough
const pad = n => String(n).padStart(2, "0");

export function chaptersOf(raw) {
  const out = [];
  for (const q of String(raw || "").split(";")) {
    const i = q.indexOf(" "), b = q.slice(0, i), r = q.slice(i + 1);
    const m = /^(\d+):[\dab]+-(\d+):/.exec(r) || /^(\d+)-(\d+)$/.exec(r), a = m ? +m[1] : parseInt(r, 10), z = m ? +m[2] : a;
    for (let c = a; c <= z; c++) out.push([b, c]);
  }
  return out;
}
// checks saved before 1 January 2027 (midnight in Papua, the earliest zone in Indonesia) do not count
const Y27 = Date.parse("2026-12-31T15:00:00Z");
const WK27 = Math.floor((Date.UTC(2027, 0, 1) / 864e5 + 3) / 7); // same week numbers as the app (b2.nw)
const DAYS = []; // one entry per day of 2027: { k: "MMDD", mo, w, need, raw }
S.forEach((md, m) => md.forEach((r, i) => {
  const d = i + 1, len = md.length, end = m === 1 && d === 28;
  const raw = { pb: r[0], pl: r[1], am: "AMS " + (end ? "28-31" : len === 30 && d === 30 ? "30-31" : d) };
  if (d <= 30) raw.mz = "MZM " + (end ? "136-150" : `${5 * d - 4}-${5 * d}`);
  DAYS.push({ k: pad(m + 1) + pad(d), mo: m, w: Math.min(52, Math.floor(DAYS.length / 7) + 1), need: Object.keys(raw), raw });
}));
const has = (day, tracks, b, c) => tracks.some(t => chaptersOf(day.raw[t]).some(x => x[0] === b && x[1] === c));

// "KEJ 15:6" for a saved favourite, or null when it is not usable
export function refOf(f) {
  if (!f || typeof f !== "object" || !Object.hasOwn(BKS.id, f.b)) return null;
  const c = +f.c, v = String(f.v == null ? "" : f.v).replace(/[–—]/g, "-").replace(/\s/g, "");
  if (!Number.isInteger(c) || c < 1 || c > 150 || (v && !/^\d{1,3}(-\d{1,3})?$/.test(v))) return null;
  return `${f.b} ${c}${v ? ":" + v : ""}`;
}
// weeks (1-52) whose readings include this favourite
export function weeksOf(f) {
  if (/^\d{4}$/.test(f.d || "")) { const x = DAYS.find(y => y.k === f.d); return x ? [x.w] : []; }
  const t = f.b === "MZM" ? "mz" : f.b === "AMS" ? "am" : null, c = +f.c;
  if (!t) return [...new Set(DAYS.filter(x => has(x, ["pl", "pb"], f.b, c)).map(x => x.w))];
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date(+f.t || 0)).split("-");
  const mo = p[0] === "2027" ? +p[1] - 1 : 0;
  return [...new Set(DAYS.filter(x => x.mo === mo && has(x, [t], f.b, c)).map(x => x.w))];
}
// members: [{ fav, checks }] → counts; one member counts once per verse
const monthOf = t => { const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date(+t || 0)).split("-"); return p[0] === "2027" ? +p[1] : 0; };
export function tally(members) {
  const all = {}, wk = {}, done = {}, mo = {}, hr = {}, bd = {}, nw = new Set(); let mb = 0, tm = 0;
  for (const m of members) {
    const seen = new Set(), sw = new Set(), sm = new Set();
    for (const f of Array.isArray(m.fav) ? m.fav.slice(0, 2000) : []) {
      const r = refOf(f); if (!r) continue;
      if (!seen.has(r)) { seen.add(r); all[r] = (all[r] || 0) + 1; }
      const M = monthOf(f.t); if (M && r.includes(":") && !sm.has(M + r)) { sm.add(M + r); (mo[M] = mo[M] || {})[r] = (mo[M][r] || 0) + 1; }
      if (r.includes(":")) for (const w of weeksOf(f)) if (!sw.has(w + r)) { sw.add(w + r); (wk[w] = wk[w] || {})[r] = (wk[w][r] || 0) + 1; }
    }
    const ck = m.checks && typeof m.checks === "object" ? m.checks : {}, miss = new Set(); let full = 0;
    for (const x of DAYS) if (!x.need.every(k => String(ck[x.k] || "").includes(k))) miss.add(x.w); else { full++; if (!m.quiet) hr[x.mo + 1] = (hr[x.mo + 1] || 0) + 1; }
    if (!m.quiet && Object.keys(ck).length) { mb++; if (full === DAYS.length) tm++; }
    const b2 = m.b2 && m.b2.v === 27 ? m.b2 : {};
    if (!m.quiet && b2.e && typeof b2.e === "object") for (const k in b2.e) if (/^[a-z]{2,12}$/.test(k) && +b2.e[k] >= Y27) bd[k] = (bd[k] || 0) + 1;
    if (Array.isArray(b2.nw)) for (const w of b2.nw) if (Number.isInteger(w) && w >= WK27 && w <= WK27 + 52) nw.add(w);
    if (!m.quiet) for (let w = 1; w <= 52; w++) if (!miss.has(w)) done[w] = (done[w] || 0) + 1;
  }
  const order = {}; DAYS.forEach((x, i) => ["pl", "pb", "mz", "am"].forEach((t, j) => chaptersOf(x.raw[t]).forEach(([b, c]) => { const k = b + " " + c; if (!(k in order)) order[k] = i * 4 + j; })));
  const rankOf = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1] || order[a[0].split(":")[0]] - order[b[0].split(":")[0]] || a[0].localeCompare(b[0], "en", { numeric: true })).map(([r, n]) => ({ r, n }));
  const rank = w => rankOf(wk[w]);
  return { all, done, rank, rankM: m => rankOf(mo[m]), hr, year: { mb, hr: Object.values(hr).reduce((a, b) => a + b, 0), tm, nw: nw.size, bd }, weeks: [...new Set([...Object.keys(wk), ...Object.keys(done)])] };
}
// TB text of a verse (max 3 verses). Returns { ok, t }: ok=false → no such verse; t="" → show the reference only.
export function verseText(xml, v) {
  const [a, z = a] = v.split("-").map(Number), vs = {};
  for (const m of xml.matchAll(/<number>(\d+)<\/number>[\s\S]*?<text>([\s\S]*?)<\/text>/g)) vs[m[1]] = m[2].replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  if (!Object.keys(vs).length) return { ok: true, t: "" }; // SABDA did not answer as expected
  if (!vs[a] || !vs[z] || z < a) return { ok: false, t: "" };
  if (z - a > 2 || Object.values(vs).some(t => /\(\d+-\d+\)/.test(t))) return { ok: true, t: "" }; // long range, or a psalm whose TB numbering differs
  let t = ""; for (let i = a; i <= z; i++) t += (t ? " " : "") + vs[i];
  return { ok: true, t: t.slice(0, 700) };
}
async function lookup(r, cache) {
  const [, b, c, v] = /^(\S+) (\d+):(.+)$/.exec(r), k = b + c;
  if (!(k in cache)) {
    try {
      const x = await fetch("https://alkitab.sabda.org/api/passage.php?" + new URLSearchParams({ passage: `${BKS.id[b]} ${c}`, version: "tb" }), { signal: AbortSignal.timeout(10e3) });
      cache[k] = x.ok ? await x.text() : "";
    } catch { cache[k] = ""; }
  }
  return verseText(cache[k], v);
}
export async function updateFavorit(db, look = lookup) {
  const ref = db.doc("groups/favorit"), cur = await ref.get(), old = cur.exists ? cur.data() : {}, start = Date.now();
  if (start - (+old.chk || 0) < EVERY) return "skipped";
  const [ps, bs] = await Promise.all([db.collection("progress").select("fav", "checks", "at", "b2").get(), db.collection("berkat").select("hide").get()]);
  const out = new Set(), quiet = new Set(); // quiet = hides their reading status in Settings › Privacy
  bs.forEach(d => { const h = (d.data() || {}).hide || {}; if (h.t && h.s && h.b) out.add(d.id); if (h.s) quiet.add(d.id); });
  const members = []; ps.forEach(d => { const v = d.data(); if (!out.has(d.id)) members.push({ fav: v.fav, checks: +v.at >= Y27 ? v.checks : null, quiet: quiet.has(d.id), b2: v.b2 }); });
  const T = tally(members), w = {}, cache = {};
  for (const n of T.weeks) {
    const top = [];
    for (const e of T.rank(n).slice(0, 12)) {
      if (top.length === 4) break;
      const prev = ((old.w || {})[n] || {}).top, was = Array.isArray(prev) && prev.find(p => p.r === e.r);
      // the text is only needed for number 1; a known verse is not fetched again
      const q = was && (top.length || was.t) ? { ok: true, t: was.t || "" } : await look(e.r, cache);
      if (q.ok) top.push(top.length || !q.t ? e : { ...e, t: q.t });
    }
    w[n] = { top, done: T.done[n] || 0 };
  }
  // recap: texts of saved verses (kept once known), then the month lists
  const tx = {}, b = {}, was = old.tx && typeof old.tx === "object" ? old.tx : {}; let n = 0;
  const refs = Object.keys(T.all).filter(r => r.includes(":")).sort((a, b) => T.all[b] - T.all[a]), fresh = refs.filter(r => typeof was[r] !== "string");
  for (const r of refs) if (typeof was[r] === "string" && n < 400) { tx[r] = was[r]; n++; }
  // a different part of the unknown ones each hour, so references without a usable text never block the rest; "" = no such verse
  for (let i = 0, o = Math.floor(start / 36e5) * 20; i < Math.min(20, fresh.length) && n < 400; i++) {
    const r = fresh[(o + i) % fresh.length], q = await look(r, cache);
    if (!q.ok || q.t) { tx[r] = q.ok ? q.t : ""; n++; }
  }
  for (let m = 1; m <= 12; m++) { const top = T.rankM(m).filter(e => tx[e.r] !== "").slice(0, 3).map(e => tx[e.r] ? { ...e, t: tx[e.r] } : e); if (T.hr[m] || top.length) b[m] = { hr: T.hr[m] || 0, top }; }
  const f = JSON.stringify(Object.fromEntries(Object.entries(T.all).sort((a, b) => b[1] - a[1]).slice(0, 6000)));
  const stable = o => JSON.stringify(Object.keys(o || {}).sort((a, b) => a - b).map(k => [k, (o[k].top || []).map(e => [e.r, e.n, e.t || ""]), o[k].done || 0]));
  // `at` = the moment the favourites were read; the app uses it to know whether your own verse is already counted
  await ref.set({ at: start, chk: start, w, f, b, y: T.year, tx });
  return stable(old.w) === stable(w) && old.f === f ? "unchanged" : "updated";
}
