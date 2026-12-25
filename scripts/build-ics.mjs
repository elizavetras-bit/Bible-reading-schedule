// Rebuilds jadwal-2027-id.ics and jadwal-2027-en.ics (the calendar people subscribe to from Settings).
// Months Feb–Dec 2027 show their chapters only from the 1st of that month (Indonesia time, UTC+7).
// Before that, each day keeps its event but the description says when the reading opens.
// Run: node scripts/build-ics.mjs [YYYY-MM-DD]   (date optional, for testing)
import fs from "node:fs";
const root = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("index.html", root), "utf8");
const grab = name => { const m = html.match(new RegExp("^const " + name + "=(.*);$", "m")); return Function("return " + m[1])(); };
const S = grab("S"), BKS = grab("BKS");
const APPURL = html.match(/const APPURL="([^"]+)"/)[1], BASE = "https://" + APPURL + "/";
const MON = { id: ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],
  en: ["January","February","March","April","May","June","July","August","September","October","November","December"] };
// today's date in Jakarta (WIB)
const arg = process.argv[2];
const today = arg || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const [ty, tm] = today.split("-").map(Number);
const openTo = ty > 2027 ? 11 : ty < 2027 ? 0 : tm - 1; // last open month index
const pad = n => String(n).padStart(2, "0");
const stamp = openTo === 0 ? "20261210T000000Z" : "2027" + pad(openTo + 1) + "01T000000Z";
for (const lang of ["id", "en"]) {
  const I = lang === "id", bk = BKS[lang];
  const rf = s => s.split(";").map(p => { const i = p.indexOf(" "); return bk[p.slice(0, i)] + " " + p.slice(i + 1); }).join(" & ");
  const esc2 = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const fold = s => { let o = "", l = s; while (l.length > 73) { o += l.slice(0, 73) + "\r\n "; l = l.slice(73); } return o + l; };
  const out = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Baca Alkitab 2027//ID","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:" + (I ? "Baca Alkitab 2027" : "Bible Reading 2027"),"X-WR-TIMEZONE:Asia/Jakarta"];
  let n = 0;
  S.forEach((md, m) => md.forEach((r, i) => {
    const d = i + 1, dd = "2027" + pad(m + 1) + pad(d); n++;
    const len = md.length, feb28 = m === 1 && d === 28;
    let ls;
    if (m <= openTo) {
      ls = [rf(r[0]), rf(r[1])];
      if (d <= 30) ls.push(rf("MZM " + (feb28 ? "136-150" : (5 * d - 4) + "-" + 5 * d)));
      ls.push(rf("AMS " + (feb28 ? "28-31" : len === 30 && d === 30 ? "30-31" : d)));
    } else ls = ["🔒 " + (I ? "Bacaan dibuka 1 " + MON.id[m] + " 2027" : "Reading opens " + MON.en[m] + " 1, 2027")];
    let nm = m, nd = d + 1; if (nd > len) { nm++; nd = 1; }
    const e2 = nm > 11 ? "20280101" : "2027" + pad(nm + 1) + pad(nd);
    const ev = ["BEGIN:VEVENT","UID:alkitab2027-" + lang + "-" + dd + "@" + APPURL.split("/")[0],"DTSTAMP:" + stamp,"SEQUENCE:" + openTo,
      "DTSTART;VALUE=DATE:" + dd,"DTEND;VALUE=DATE:" + e2,"TRANSP:TRANSPARENT",
      "SUMMARY:" + esc2("📖 " + (I ? "Baca Alkitab hari " : "Bible reading day ") + n),"DESCRIPTION:" + esc2(ls.join("\n") + "\n\n" + BASE),"URL:" + BASE,"END:VEVENT"];
    ev.forEach(x => out.push(fold(x)));
  }));
  out.push("END:VCALENDAR");
  fs.writeFileSync(new URL("jadwal-2027-" + lang + ".ics", root), out.join("\r\n") + "\r\n");
}
console.log("ics built for " + today + ", open through month " + (openTo + 1));
