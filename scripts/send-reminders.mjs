// Sends the daily reading reminder to everyone who turned it on in the app.
// Runs every hour from GitHub Actions; each person gets it once a day at the hour they picked (their own time zone).
import { readFileSync } from "node:fs";
import admin from "firebase-admin";

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}");
if (!sa.project_id) { console.log("FIREBASE_SERVICE_ACCOUNT secret is missing; nothing sent."); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const plan = JSON.parse(readFileSync(new URL("./plan.json", import.meta.url)));
const SITE = "https://elizavetras-bit.github.io/Bible-reading-schedule/";

function localParts(tz) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz || "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, md: `${p.month}-${p.day}`, year: +p.year, hour: +p.hour };
}

const snap = await db.collection("progress").where("push.on", "==", true).get();
let sent = 0, skipped = 0, removed = 0;
for (const doc of snap.docs) {
  const p = doc.get("push") || {};
  if (!p.token) { skipped++; continue; }
  let lp; try { lp = localParts(p.tz); } catch { lp = localParts("Asia/Jakarta"); }
  if (lp.hour !== Number(p.hour) || p.last === lp.date) { skipped++; continue; }
  const en = p.lang === "en";
  const today = lp.year === 2027 ? plan[lp.md] : null;
  const title = en ? "Time to read the Bible" : "Waktunya baca Alkitab";
  const body = today ? (today[en ? "en" : "id"]) : (en ? "Your 2027 reading plan starts on January 1." : "Jadwal baca 2027 dimulai 1 Januari.");
  try {
    await admin.messaging().send({
      token: p.token,
      data: { title, body, url: SITE },
      webpush: { headers: { Urgency: "high", TTL: "21600" } },
    });
    await doc.ref.set({ push: { last: lp.date } }, { merge: true });
    sent++;
  } catch (e) {
    const code = e?.errorInfo?.code || e?.code || "";
    if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(code)) {
      await doc.ref.set({ push: { on: false, token: admin.firestore.FieldValue.delete() } }, { merge: true });
      removed++;
    } else console.log("send failed:", code || e.message);
  }
}
console.log(`sent ${sent}, skipped ${skipped}, turned off ${removed}`);
