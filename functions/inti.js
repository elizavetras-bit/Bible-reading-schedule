// Shared helpers for the push sender: tokens per device, sending through FCM, local time per member.
import crypto from "node:crypto";
import fs from "node:fs";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

export const DAYS = JSON.parse(fs.readFileSync(new URL("./reminder-days.json", import.meta.url), "utf8"));
export const db = () => getFirestore();
export const mins = t => { const [h, m] = String(t || "").split(":"); return (+h || 0) * 60 + (+m || 0); };
export const hashTok = t => crypto.createHash("sha256").update(String(t)).digest("hex").slice(0, 16);

export const TXT = {
  id: { title: "Baca Alkitab 2027", body: (n, b, l) => `${l}\nHari ${n} · ${b}.`, test: "Ini notifikasi uji dari server. Pengingat sudah siap, walaupun aplikasinya tertutup 🌱" },
  en: { title: "Bible Reading 2027", body: (n, b, l) => `${l}\nDay ${n} · ${b}.`, test: "This is a test notification from the server. Your reminder works even when the app is closed 🌱" },
};
export const langOf = p => (p && p.lang === "en" ? "en" : "id");

export function localNow(tz, at) {
  const opt = { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  let f;
  try { f = new Intl.DateTimeFormat("en-CA", { ...opt, timeZone: tz || "Asia/Makassar" }); }
  catch { f = new Intl.DateTimeFormat("en-CA", { ...opt, timeZone: "Asia/Makassar" }); }
  const p = Object.fromEntries(f.formatToParts(at || new Date()).map(x => [x.type, x.value]));
  return { y: p.year, mmdd: p.month + p.day, date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + (+p.minute) };
}

// "read" = every part of that day is ticked (Mazmur has no reading on the 31st)
export const isRead = (checks, mmdd) => {
  const v = (checks && checks[mmdd]) || "";
  const need = +mmdd.slice(2) <= 30 ? ["pb", "pl", "mz", "am"] : ["pb", "pl", "am"];
  return need.every(k => v.includes(k));
};

// All devices of one member: push.tokens {hash: {t, at}} plus the older single push.token.
// Devices not refreshed for 60 days are left out (the app refreshes its token every time it opens).
export function tokensOf(p) {
  const out = new Map(), old = Date.now() - 60 * 864e5;
  if (p && p.tokens && typeof p.tokens === "object")
    for (const h in p.tokens) { const e = p.tokens[h]; if (e && typeof e.t === "string" && e.t && !(+e.at && +e.at < old)) out.set(e.t, h); }
  if (p && typeof p.token === "string" && p.token && !out.has(p.token)) out.set(p.token, null);
  return [...out].map(([t, h]) => ({ t, h }));
}

// Local emulator only: nothing goes to FCM, each "push" is written to _uji/push so a test can read it;
// a token that starts with "mati" behaves like an expired device.
const EMU = process.env.FUNCTIONS_EMULATOR === "true";
async function fakeSend(list, data) {
  const responses = [];
  for (const x of list) {
    if (x.t.startsWith("mati")) { responses.push({ success: false, error: { code: "messaging/registration-token-not-registered" } }); continue; }
    await getFirestore().collection("_uji").add({ token: x.t, ...data, at: Date.now() });
    responses.push({ success: true });
  }
  return { responses };
}
const DEAD = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);

// Sends one notification to the given devices of a member and removes the devices FCM refuses.
// msg = {title, body, tag, url}. Returns the number of devices it reached.
export async function sendTo(ref, p, msg, only) {
  const list = only || tokensOf(p);
  if (!list.length) return 0;
  const data = { title: String(msg.title || TXT.id.title), body: String(msg.body || ""), tag: String(msg.tag || "alkitab-push"), url: String(msg.url || "./") };
  const res = EMU ? await fakeSend(list, data) : await getMessaging().sendEachForMulticast({
    tokens: list.map(x => x.t),
    data,
    webpush: { headers: { Urgency: "high", TTL: String(msg.ttl || 3600) } },
  });
  const upd = {};
  let ok = 0, dead = 0;
  res.responses.forEach((r, i) => {
    if (r.success) { ok++; return; }
    const code = r.error && r.error.code;
    if (DEAD.has(code)) {
      dead++;
      const x = list[i];
      if (x.h) upd[`push.tokens.${x.h}`] = FieldValue.delete();
      if (p.token === x.t) upd["push.token"] = FieldValue.delete();
    } else console.error("fcm", ref.id.slice(0, 6), code, r.error && r.error.message);
  });
  if (dead) {
    if (dead >= tokensOf(p).length) upd["push.on"] = false;
    await ref.update(upd).catch(e => console.error("token cleanup", e.message));
    console.log(`removed ${dead} expired device(s) of ${ref.id.slice(0, 6)}`);
  }
  return ok;
}
