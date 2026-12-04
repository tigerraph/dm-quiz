#!/usr/bin/env node
/*
 * The take-away slide's star QR (?session=<id>&view=mydm), end to end against the
 * local mock (tools/mock-supabase.mjs --self) in headless Chrome. No real database,
 * no real mail. Rafa, 04.12.2026: «claiming our star is broken. it lead to login …
 * for dave the login worked but he didn't get the star».
 *
 *   1. sitting running, host never pressed «Award star» -> one-tap claim, no sign-in form
 *   2. claim window open -> claim; collecting writes one dm_stars row and the passport shows ★
 *   3. no sitting today -> passport, never the game; the host opens the window -> claim by itself
 *   4. already collected on this device -> passport, no second claim
 *   5. after collecting, «Email me a sign-in link» works for a new address (creates the account)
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
  // 1. Today's case: the game ran 40 min ago and ended («done»); nobody pressed «Award star»
  await reset(); await seed({ phase: "done", started_at: ago(40 * 60e3) });
  for (const l of ["de", "en", "fr", "it"]) {
    const r = await phone(QR, { lang: l });
    ok(isClaim(r.first), `${l}: star QR after the game, no award pressed → one-tap claim, no sign-in form`, r.first);
  }

  // 2. claim window open → collect → one row, star on the passport, account form only below it
  await reset(); await seed({ phase: "stars", started_at: ago(5 * 60e3) });
  let r = await phone(QR, { lang: "de", name: "Dave" });
  ok(isClaim(r.first), "claim window open → claim screen", r.first);
  ok(r.afterClaim && r.afterClaim.phase === "passport" && r.afterClaim.stars === 1, "collect → passport shows the star", r.afterClaim);
  let d = await db();
  const rows = d.dm_stars.filter(x => x.session === S);
  ok(rows.length === 1 && rows[0].token === r.device && (rows[0].source || "claim") === "claim", "one dm_stars row for this device (source claim)", rows);

  // 3. no sitting today: passport, never the game; host opens the window → claim by itself
  await reset(); await seed({ phase: "done", started_at: ago(30 * 24 * 3600e3) });
  r = await phone(QR, { lang: "en", award: "1" }, 30000);
  ok(r.first && r.first.phase === "passport" && !r.first.joinBtn, "no session running → passport, not the game", r.first);
  ok(isClaim(r.afterAward), "host presses «Award star» → the open passport switches to the claim", r.afterAward);

  // 4. already collected on this device → passport
  await reset(); await seed({ phase: "stars", started_at: ago(60e3) });
  r = await phone(QR, { lang: "en", claimed: "1" });
  ok(r.first && r.first.phase === "passport" && !r.first.claimBtn, "already collected → passport, no second claim", r.first);

  // 5. collect, then the sign-in link for an address with no account yet
  await reset(); await seed({ phase: "done", started_at: ago(10 * 60e3) });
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
