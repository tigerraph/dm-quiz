#!/usr/bin/env node
/*
 * The take-away slide's star QR (?session=<id>&view=mydm), end to end against the
 * local mock (tools/mock-supabase.mjs --self) in headless Chrome. No real database,
 * no real mail. Rafa, 04.12.2026: «claiming our star is broken. it lead to login …
 * for dave the login worked but he didn't get the star».
 *
 *   1. award not pressed -> passport (scanning alone never gives a star), never the game;
 *      the moderator presses «★ Stern vergeben» -> the passport switches to the claim
 *   2. award window open -> one-tap claim; collecting writes one dm_stars row, passport shows ★
 *   3. an award window from an earlier sitting -> passport
 *   4. already collected at this sitting -> passport; 5. collected at an earlier sitting -> again today
 *   6. after collecting, «Email me a sign-in link» works for a new address (creates the account)
 *      and the link brings the person back to the passport of this session, signed in, star kept
 *
 * Run: node tools/test-star-qr.mjs
 */
import { spawn, execFile } from "node:child_process";
import { join, dirname } from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromePath } from "./topic-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const chrome = chromePath();
if (!chrome) { console.error("✗ no Chrome found (set CHROME)"); process.exit(1); }

let bad = 0;
const ok = (cond, what, extra) => { console.log(`${cond ? "✓" : "✗"} ${what}${cond || !extra ? "" : "  (got " + JSON.stringify(extra) + ")"}`); if (!cond) bad++; };
const PORT = 4194, BASE = `http://localhost:${PORT}`;
const TMP = process.env.RUNNER_TEMP || process.env.TMPDIR || "/tmp";
const registry = JSON.parse(readFileSync(join(ROOT, "packs/sessions.json"), "utf8"));
const S = ["bypassing", ...Object.keys(registry)].find(k => registry[k] && registry[k].pillar && !registry[k].draft);

const srv = spawn(process.execPath, [join(ROOT, "tools/mock-supabase.mjs"), String(PORT), "--self"],
  { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((res, rej) => {
  srv.stdout.on("data", d => { if (String(d).includes("mock supabase")) res(); });
  srv.on("exit", c => rej(new Error("mock exited " + c)));
});

let n = 0;
const dump = (url, budget = 25000) => new Promise(r => execFile(chrome, ["--headless", "--disable-gpu", "--window-size=380,800",
  `--user-data-dir=${join(TMP, `dmq-star-${PORT}-${Date.now()}-${n++}`)}`, `--virtual-time-budget=${budget}`, "--dump-dom", url],
  { maxBuffer: 64 << 20, timeout: 90000 }, (e, out) => r(out || "")));
async function phone(appUrl, opts = {}) {
  const dom = await dump(`${BASE}/tools/test-star-qr.html?${new URLSearchParams({ u: appUrl, ...opts })}`);
  const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
  try { return JSON.parse(m[1].replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">")); }
  catch { return {}; }
}
const db = async () => (await fetch(`${BASE}/__dump`)).json();
const reset = () => fetch(`${BASE}/__reset`);
const seed = row => fetch(`${BASE}/rest/v1/dm_state`, { method: "POST",
  headers: { apikey: "mock", Authorization: "Bearer mock", "Content-Type": "application/json", "Content-Profile": "dm" },
  body: JSON.stringify({ session: S, q_index: 2, round: 5, ...row }) });
const ago = ms => new Date(Date.now() - ms).toISOString();
const QR = `/?session=${S}&view=mydm`;
const isClaim = s => s && s.phase === "claim" && s.claimBtn && !s.password && !s.joinBtn;

try {
  console.log(`session: ${S}`);
  const today = new Date().toISOString().slice(0, 10);
  // 1. Scanning alone never gives a star (Rafa, 04.12.2026): game over, award not pressed → passport, not the game
  await reset(); await seed({ phase: "done", started_at: ago(40 * 60e3) });
  for (const l of ["de", "en", "fr", "it"]) {
    const r = await phone(QR, { lang: l });
    ok(r.first && r.first.phase === "passport" && !r.first.claimBtn && !r.first.joinBtn, `${l}: award not pressed yet → passport, no claim, not the game`, r.first);
  }
  // … and the moderator presses «★ Stern vergeben» → the open passport switches to the claim by itself
  let r = await phone(QR, { lang: "de", award: "1" });
  ok(isClaim(r.afterAward), "moderator awards → the passport switches to the one-tap claim", r.afterAward);

  // 2. award window open → claim at once; collect → one row, star on the passport, no sign-in needed
  await reset(); await seed({ phase: "stars", started_at: ago(5 * 60e3) });
  for (const l of ["de", "en", "fr", "it"]) {
    const x = await phone(QR, { lang: l });
    ok(isClaim(x.first), `${l}: award window open → one-tap claim, no sign-in form`, x.first);
  }
  r = await phone(QR, { lang: "de", name: "Dave" });
  ok(r.afterClaim && r.afterClaim.phase === "passport" && r.afterClaim.stars === 1, "collect → passport shows the star", r.afterClaim);
  let d = await db();
  let rows = d.dm_stars.filter(x => x.session === S);
  ok(rows.length === 1 && rows[0].token === r.device && (rows[0].source || "claim") === "claim", "one dm_stars row for this device (source claim)", rows);

  // 3. an award window from an earlier sitting (> 2 h) does not open the claim
  await reset(); await seed({ phase: "stars", started_at: ago(30 * 24 * 3600e3) });
  r = await phone(QR, { lang: "en" });
  ok(r.first && r.first.phase === "passport" && !r.first.claimBtn, "old award window → passport, no claim", r.first);

  // 4. already collected at this sitting → passport, no second claim
  await reset(); await seed({ phase: "stars", started_at: ago(60e3) });
  r = await phone(QR, { lang: "en", claimed: today });
  ok(r.first && r.first.phase === "passport" && !r.first.claimBtn, "already collected at this sitting → passport", r.first);

  // 5. collected the same session at an earlier sitting (01.10.) → collects again today, a second row
  await reset(); await seed({ phase: "stars", started_at: ago(60e3) });
  await fetch(`${BASE}/rest/v1/dm_stars`, { method: "POST", headers: { apikey: "mock", Authorization: "Bearer mock",
    "Content-Type": "application/json", "Content-Profile": "dm" },
    body: JSON.stringify({ session: S, token: "dev-rafa", name: "rafa", pillar: "comm", topic: "x", awarded_on: "2026-10-01" }) });
  r = await phone(QR, { lang: "en", claimed: "2026-10-01", device: "dev-rafa", name: "Rafa" });
  ok(isClaim(r.first), "star from the 01.10. sitting → today's claim is offered", r.first);
  ok(r.afterClaim && r.afterClaim.phase === "passport" && r.afterClaim.stars === 2, "collects today's star; the passport shows both (01.10. and today)", r.afterClaim);
  rows = (await db()).dm_stars.filter(x => x.session === S && x.token === "dev-rafa").map(x => x.awarded_on).sort();
  ok(rows.length === 2 && rows[0] === "2026-10-01" && rows[1] === today, "two rows for this device: 01.10. and today", rows);

  // 6. collect, then the sign-in link for an address with no account yet
  await reset(); await seed({ phase: "stars", started_at: ago(10 * 60e3) });
  r = await phone(QR, { lang: "en", name: "Nina", magic: "nina.new@example.org" });
  ok(r.afterClaim && r.afterClaim.stars === 1 && r.afterClaim.magicBtn, "after collecting: star shown, sign-in link offered", r.afterClaim);
  ok(r.afterMagic && /sign-in link/i.test(r.afterMagic.sent) && /creates one/i.test(r.afterMagic.sent), "unknown email → «link is on its way, it creates the account»", r.afterMagic);
  const mail = (await (await fetch(`${BASE}/__mail`)).json()).filter(m => m.to === "nina.new@example.org").pop();
  ok(!!mail, "one sign-in mail in the mock outbox");
  if (mail) {
    const back = new URL(mail.link).searchParams.get("redirect_to") || "";
    ok(back.includes("view=login") && back.includes(`next=${encodeURIComponent(`?session=${S}&view=mydm`)}`), "the link returns to this session's passport", back);
  }
  d = await db();
  ok(d.dm_stars.filter(x => x.session === S).length === 1, "still exactly one star row");
} finally {
  srv.kill();
}
console.log(bad ? `\n${bad} failed` : "\nall passed");
process.exit(bad ? 1 : 0);
