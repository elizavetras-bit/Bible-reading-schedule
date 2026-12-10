// Daily reading reminders via Firebase Cloud Messaging.
// Reads progress/{uid}.push (written by the app when a member turns the reminder on)
// and only writes push.sent / push.on / push.testSent back to the same doc. Checks and other data are never changed.
import fs from "node:fs";
import admin from "firebase-admin";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.log("No FIREBASE_SERVICE_ACCOUNT; skipping."); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
const db = admin.firestore();
const DAYS = JSON.parse(fs.readFileSync(new URL("../reminder-days.json", import.meta.url), "utf8"));
const WINDOW = 90; // minutes after the chosen time in which a late run may still send
const mins = t => { const [h, m] = String(t || "").split(":"); return (+h || 0) * 60 + (+m || 0); };
const TXT = {
  id: { title: "Baca Alkitab 2027", body: (n, b, l) => `${l}\nHari ${n} · ${b}.`, test: "Ini notifikasi percobaan. Pengingat sudah siap, walaupun aplikasinya tertutup 🌱" },
  en: { title: "Bible Reading 2027", body: (n, b, l) => `${l}\nDay ${n} · ${b}.`, test: "This is a test notification. Your reminder works even when the app is closed 🌱" },
};
function localNow(tz) {
  let f;
  try { f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  catch { f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { y: p.year, mmdd: p.month + p.day, date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + (+p.minute) };
}
const isRead = (checks, mmdd) => {
  const v = (checks && checks[mmdd]) || "";
  const need = +mmdd.slice(2) <= 30 ? ["pb", "pl", "mz", "am"] : ["pb", "pl", "am"];
  return need.every(k => v.includes(k));
};
async function send(token, lang, body, tag) {
  await admin.messaging().send({
    token,
    data: { title: TXT[lang].title, body, tag, url: "./" },
    webpush: { headers: { Urgency: "high", TTL: "5400" } },
  });
}
const DEAD = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);
const snap = await db.collection("progress").where("push.on", "==", true).get();
let sent = 0, skipped = 0, off = 0;
for (const doc of snap.docs) {
  const d = doc.data(), p = d.push || {};
  if (!p.token) continue;
  const lang = p.lang === "en" ? "en" : "id", now = localNow(p.tz || "Asia/Jakarta"), upd = {};
  try {
    if (p.test && Date.now() - p.test < 45 * 60e3 && p.testSent !== p.test) {
      await send(p.token, lang, TXT[lang].test, "alkitab-test"); upd["push.testSent"] = p.test; sent++;
    }
    if (now.y === "2027" && DAYS.doy[now.mmdd]) {
      const read = isRead(d.checks, now.mmdd), s = p.sent || {};
      const slots = [["a", p.t || "06:00", !(p.only !== false) || !read]];
      if (p.eve && mins(p.t || "06:00") < mins("20:00")) slots.push(["e", "20:00", !read]);
      for (const [k, t, want] of slots) {
        const a = mins(t);
        if (now.min >= a && now.min < a + WINDOW && s[k] !== now.date) {
          if (want) { await send(p.token, lang, TXT[lang].body(DAYS.doy[now.mmdd], DAYS[lang][now.mmdd], DAYS[lang === "en" ? "len" : "lid"][now.mmdd]), `alkitab-${now.date}-${k}`); sent++; } else skipped++;
          upd[`push.sent.${k}`] = now.date;
        }
      }
    }
  } catch (e) {
    if (DEAD.has(e && e.code)) { upd["push.on"] = false; off++; }
    else console.error(doc.id.slice(0, 6), e && e.code, e && e.message);
  }
  if (Object.keys(upd).length) await doc.ref.update(upd).catch(e => console.error("update", e.message));
}
console.log(`members with push: ${snap.size}, sent: ${sent}, skipped (already read): ${skipped}, turned off (expired token): ${off}`);
