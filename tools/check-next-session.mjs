#!/usr/bin/env node
/*
 * Does dmatters.org say the same as the Impact Hub event page? (Rafa, 22.12.2026: «currently it's
 * wrong date. is there an automated check?»)
 *
 *   node tools/check-next-session.mjs              the live site against the live Impact Hub page
 *   node tools/check-next-session.mjs --self-test  one right case and the wrong ones, no network
 *
 * Reads the next session and its `url` from packs/sessions.json (or a confirmed date in
 * packs/dates.json), takes date, time and room from that page, opens dmatters.org in a real browser
 * and compares what a visitor sees, the sign-up link and the «Save the date» file.
 * Red also when the Impact Hub page is gone, when the next session has no Impact Hub link, and when
 * nothing is entered 14 days before the usual first Friday. It only reads; it never changes anything.
 * Runs in .github/workflows/next-session.yml. Needs playwright-core (or PLAYWRIGHT=/path/to/playwright)
 * and an installed Chrome.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { ROOT, chromePath, readJSON } from "./topic-lib.mjs";

const SITE = "https://dmatters.org/";
const DAY = 864e5;
const zurichDay = d => d.toLocaleDateString("en-CA", { timeZone: "Europe/Zurich" });
const noon = iso => new Date(iso + "T12:00:00Z");
const words = iso => noon(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const clean = s => String(s || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/* the next session a visitor should see: the same rule as posterDates() in src/site.js */
export function nextEntry(sessions, planned, today) {
  return Object.values(sessions).filter(s => s.pack && !s.draft && s.date)
    .concat(planned.filter(p => p.url))
    .filter(s => s.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}
export function usualDate(today) {            // the next first Friday of a month, today or later
  for (let d = noon(today); ; d = new Date(+d + DAY))
    if (d.getUTCDay() === 5 && d.getUTCDate() <= 7) return d.toISOString().slice(0, 10);
}
/* date, start, end and room from the event page's info box */
export function readHub(html) {
  const box = html.slice(Math.max(0, html.indexOf("event-post__info-box")));
  const field = name => clean((new RegExp(`>\\s*${name}\\s*</div>\\s*<div[^>]*event-post__info"[^>]*>([\\s\\S]*?)</div>`).exec(box) || [])[1]);
  const date = (/<time[^>]*datetime="(\d{4}-\d{2}-\d{2})/.exec(box) || [])[1] || "";
  const [, start = "", end = ""] = /date__hour"[^>]*>\s*(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/.exec(box) || [];
  const space = field("Space").replace(/^meeting room\s+/i, "");
  return { date, start: start.padStart(5, "0"), end: end.padStart(5, "0"), room: [space, field("Location")].filter(Boolean).join(", ") };
}
async function fetchHub(url) {
  let last = "no answer";
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise(r => setTimeout(r, 10000));
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; event date check)" }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return { html: await r.text() };
      last = "HTTP " + r.status;
      if (r.status === 404 || r.status === 410) return { gone: true, last };
    } catch (e) { last = e.name === "TimeoutError" ? "timeout" : "no connection"; }
  }
  return { last };
}

/* what a visitor sees, in English, with Zurich time */
async function readSite(browser, site, { now, packs } = {}) {
  const ctx = await browser.newContext({ timezoneId: "Europe/Zurich", locale: "en-GB", serviceWorkers: "block", acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  try {
    await ctx.addInitScript(() => { localStorage.setItem("dmq_lang", '"en"'); localStorage.setItem("dmq_sound", "false"); });
    if (packs) {                                 // self-test: our own server and our own session list only
      await ctx.route(u => !u.href.startsWith(site), r => r.abort());
      for (const [file, body] of Object.entries(packs)) await ctx.route("**/packs/" + file + "*", r => r.fulfill({ json: body }));
    }
    const page = await ctx.newPage();
    if (now) await page.clock.setFixedTime(now);
    await page.goto(site + "?check=" + Date.now(), { waitUntil: "load", timeout: 60000 });
    await page.waitForSelector(".c-date .d", { timeout: 30000 });
    const text = async sel => clean(await page.locator(sel).first().textContent({ timeout: 1000 }).catch(() => ""));
    const out = { day: await text(".c-date .d"), timeRoom: await text(".c-date .tr"),
      links: await page.$$eval(".c-band a[href]", as => as.map(a => a.href)), ics: null };
    if (await page.locator("#csave").count()) {
      const [file] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.click("#csave")]);
      const ics = readFileSync(await file.path(), "utf8").replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT")[1] || "";   // the event, not the time-zone rules above it
      const get = k => (new RegExp(`^${k}[^:\\r\\n]*:(.*)$`, "m").exec(ics) || [])[1]?.trim() || "";
      const stamp = v => [v.replace(/^(\d{4})(\d{2})(\d{2}).*/, "$1-$2-$3"), v.replace(/^\d{8}T?(\d{2})?(\d{2})?.*/, (_, h, m) => h ? `${h}:${m}` : "")];
      out.ics = { start: stamp(get("DTSTART")), end: stamp(get("DTEND")), zone: /DTSTART;TZID=Europe\/Zurich:/.test(ics), room: get("LOCATION").replace(/\\,/g, ",") };
    }
    return out;
  } finally { await ctx.close(); }
}
const clock24 = s => {
  const m = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/.exec(s);
  return m ? `${String(+m[1] % 12 + (m[3] === "PM" ? 12 : 0)).padStart(2, "0")}:${m[2] || "00"}` : "";
};

/* every difference as a part of one sentence; [] = all the same */
export function compare(hub, site, url) {
  const bad = [], differ = (what, h, s) => { if (h !== s) bad.push(`${what}: Impact Hub says ${h || "nothing"}, dmatters.org says ${s || "nothing"}`); };
  const short = noon(hub.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");
  differ("date", short, site.day.replace(",", ""));
  differ("start time", hub.start, clock24(site.timeRoom));
  differ("room", hub.room, (/\broom (.+)$/.exec(site.timeRoom) || [])[1] || "");
  if (!site.links.includes(url)) bad.push("the sign-up link on dmatters.org does not go to the Impact Hub page");
  if (!site.ics) bad.push("dmatters.org offers no calendar file");
  else {
    differ("date in the calendar file", hub.date, site.ics.start[0]);
    differ("time in the calendar file", `${hub.start}-${hub.end}`, `${site.ics.start[1]}-${site.ics.end[1]}`);
    if (!site.ics.zone) bad.push("the calendar file does not use Zurich time");
    differ("room in the calendar file", hub.room, site.ics.room.replace(/^Room /, "").replace(/, Impact Hub Zürich$/, ""));
  }
  return bad;
}

/* -> { ok, say } */
async function check(browser, { sessions, planned, now = new Date(), site = SITE, getHub = fetchHub, fixed }) {
  const today = zurichDay(now), next = nextEntry(sessions, planned, today);
  const read = () => readSite(browser, site, fixed && { now, packs: { "sessions.json": sessions, "dates.json": { planned } } });
  if (!next) {
    const usual = usualDate(today), days = Math.round((noon(usual) - noon(today)) / DAY);
    if (days <= 14) return { ok: false, say: `No next session is entered, and the usual date, ${words(usual)}, is only ${days} days away.` };
    const s = await read();
    return s.day === "Date to follow" ? { ok: true, say: `No next session is entered yet; dmatters.org says «Date to follow». The usual date, ${words(usual)}, is ${days} days away.` }
      : { ok: false, say: `No next session is entered, but dmatters.org shows «${s.day}».` };
  }
  if (!next.url) return { ok: false, say: `The next session, ${words(next.date)}, has no Impact Hub page entered, so nothing can be compared.` };
  const got = await getHub(next.url);
  if (got.gone) return { ok: false, say: `The Impact Hub page for ${words(next.date)} is gone (${got.last}): ${next.url}` };
  if (!got.html) return { ok: false, say: `The Impact Hub page for ${words(next.date)} could not be read (${got.last}), so nothing was compared: ${next.url}` };
  const hub = readHub(got.html);
  if (!hub.date || !/^\d/.test(hub.start) || !hub.room) return { ok: false, say: `The Impact Hub page no longer shows date, time and room where this check looks: ${next.url}` };
  const bad = compare(hub, await read(), next.url);
  return bad.length ? { ok: false, say: `dmatters.org and Impact Hub differ: ${bad.join("; ")}.` }
    : { ok: true, say: `dmatters.org and Impact Hub say the same: ${words(hub.date)}, ${hub.start}-${hub.end}, ${hub.room}; the calendar file too.` };
}

async function launch() {
  const req = createRequire(import.meta.url);
  const pw = req(process.env.PLAYWRIGHT ? process.env.PLAYWRIGHT.replace(/^~/, process.env.HOME) : "playwright-core");
  return pw.chromium.launch({ executablePath: chromePath() || undefined, headless: true });
}

async function selfTest(browser) {
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
  const srv = createServer((q, r) => {
    const path = normalize(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html");
    try { const b = readFileSync(join(ROOT, path)); r.writeHead(200, { "Content-Type": TYPES[extname(path)] || "application/octet-stream" }); r.end(b); }
    catch { r.writeHead(404); r.end(); }
  });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  const site = `http://127.0.0.1:${srv.address().port}/`, url = "https://zurich.impacthub.ch/en/event/test/";
  const T = { en: "Test topic" };
  const sessions = { bypassing: { pack: "bypassing.json", pillar: "comm", materials: true, title: T, date: "2027-01-07", time: "15:00", room: "C2, Colab", minutes: 60, url } };
  // the info box as on the real page (22.12.2026)
  const hubPage = ({ date = "2027-01-07", time = "15:00 - 16:00", space = "Meeting room C2 " } = {}) => ({ html: `<div class="event-post__info-box"> <time datetime="${date}" class="event__date date"><div class="event-post__info-text"> Date</div><div class="event-post__info"><div class="date__month">x</div></div><div class="event-post__info-text"> Time</div><div class="event-post__info"><div class="date__hour"> ${time}</div></div> </time><div class="event-post__info-text"> Location</div><div class="event-post__info"> <span>Colab</span></div><div class="event-post__info-text"> Space</div><div class="event-post__info"> <span>${space}</span></div></div>` });
  const dec = "2026-12-22T10:00:00+01:00", none = { old: { ...sessions.bypassing, date: "2026-12-04" } };
  const cases = [
    ["everything the same", true, {}, /say the same/],
    ["wrong date", false, { hub: hubPage({ date: "2027-01-08" }) }, /date: Impact Hub says Fri 8 Jan, dmatters\.org says Thu 7 Jan; date in the calendar file: Impact Hub says 2027-01-08, dmatters\.org says 2027-01-07\.$/],
    ["wrong time", false, { hub: hubPage({ time: "16:00 - 17:00" }) }, /start time: Impact Hub says 16:00, dmatters\.org says 15:00; time in the calendar file: Impact Hub says 16:00-17:00, dmatters\.org says 15:00-16:00\.$/],
    ["wrong room", false, { hub: hubPage({ space: "Meeting room C3" }) }, /room: Impact Hub says C3, Colab, dmatters\.org says C2, Colab; room in the calendar file: Impact Hub says C3, Colab, dmatters\.org says C2, Colab\.$/],
    ["only the end time differs", false, { hub: hubPage({ time: "15:00 - 17:00" }) }, /differ: time in the calendar file: Impact Hub says 15:00-17:00, dmatters\.org says 15:00-16:00\.$/],
    ["Impact Hub page gone", false, { hub: { gone: true, last: "HTTP 404" } }, /is gone/],
    ["session without an Impact Hub link", false, { sessions: { bypassing: { ...sessions.bypassing, url: undefined } } }, /has no Impact Hub page/],
    ["nothing entered, 15 days before the usual date", true, { sessions: none, now: "2027-01-21T10:00:00+01:00" }, /Date to follow/],
    ["nothing entered, 14 days before the usual date", false, { sessions: none, now: "2027-01-22T10:00:00+01:00" }, /5 February 2027, is only 14 days away/],
  ];
  let wrong = 0;
  try {
    for (const [name, ok, o, say] of cases) {
      const r = await check(browser, { sessions: o.sessions || sessions, planned: [], now: new Date(o.now || dec), site, getHub: async () => o.hub || hubPage(), fixed: true });
      const good = r.ok === ok && say.test(r.say);
      if (!good) wrong++;
      console.log(`${good ? "✓" : "✗"} ${name} → ${r.ok ? "green" : "red"}: ${r.say}`);
    }
  } finally { srv.close(); }
  return wrong;
}

const browser = await launch();
let code = 0;
try {
  if (process.argv.includes("--self-test")) {
    const wrong = await selfTest(browser);
    console.log(wrong ? `${wrong} self-test case(s) failed` : "self-test passed"); code = wrong ? 1 : 0;
  } else {
    // right after a publish the old page can still be served for a few minutes: look again before saying red
    let r;
    for (let i = 0, tries = +process.env.TRIES || 1; i < tries; i++) {
      if (i) { console.log(`not the same yet, looking again in 3 minutes: ${r.say}`); await new Promise(x => setTimeout(x, 180000)); }
      try { r = await check(browser, { sessions: readJSON("packs/sessions.json"), planned: readJSON("packs/dates.json").planned || [] }); }
      catch (e) { r = { ok: false, say: `dmatters.org could not be opened or read: ${String(e.message).split("\n")[0]}` }; }
      if (r.ok) break;
    }
    console.log(r.ok ? "✓ " + r.say : process.env.GITHUB_ACTIONS ? "::error title=Next session::" + r.say : "✗ " + r.say);
    code = r.ok ? 0 : 1;
  }
} finally { await browser.close(); }
process.exit(code);
