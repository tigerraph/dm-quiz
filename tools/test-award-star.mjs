#!/usr/bin/env node
/*
 * The take-away slide's «★ Stern vergeben» button (slides/award-star.js), against the
 * local mock in headless Chrome: one click opens the claim window (a «stars» row in
 * dm_state, same round), the button turns «★ vergeben ✓» and counts only this sitting's
 * stars, a reload while the window is open shows it as done, and the deck still wires it.
 * Run: node tools/test-award-star.mjs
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
const ok = (c, what, got) => { console.log(`${c ? "✓" : "✗"} ${what}${c || got === undefined ? "" : "  (got " + JSON.stringify(got) + ")"}`); if (!c) bad++; };
const PORT = 4195, BASE = `http://localhost:${PORT}`, S = "bypassing";
const TMP = process.env.RUNNER_TEMP || process.env.TMPDIR || "/tmp";
const srv = spawn(process.execPath, [join(ROOT, "tools/mock-supabase.mjs"), String(PORT), "--self"], { stdio: ["ignore", "pipe", "inherit"] });
await new Promise((res, rej) => { srv.stdout.on("data", d => { if (String(d).includes("mock supabase")) res(); }); srv.on("exit", c => rej(new Error("mock exited " + c))); });
let n = 0;
const run = opts => new Promise(r => execFile(chrome, ["--headless", "--disable-gpu",
  `--user-data-dir=${join(TMP, `dmq-award-${PORT}-${Date.now()}-${n++}`)}`, "--virtual-time-budget=20000", "--dump-dom",
  `${BASE}/tools/test-award-star.html?${new URLSearchParams({ session: S, ...opts })}`],
  { maxBuffer: 64 << 20, timeout: 90000 }, (e, out) => {
    const m = (out || "").match(/<pre id="out">([\s\S]*?)<\/pre>/);
    try { r(JSON.parse(m[1].replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">"))); } catch { r({}); }
  }));
const db = async () => (await fetch(`${BASE}/__dump`)).json();
const post = (table, row) => fetch(`${BASE}/rest/v1/${table}`, { method: "POST",
  headers: { apikey: "mock", Authorization: "Bearer mock", "Content-Type": "application/json", "Content-Profile": "dm" }, body: JSON.stringify(row) });

try {
  const deck = readFileSync(join(ROOT, "slides/bypassing.html"), "utf8");
  ok(/class="award-star" data-award-session="bypassing"/.test(deck) && /<script src="award-star.js"><\/script>/.test(deck), "Bypassing take-away slide has the button and the script");

  for (const [l, label, done] of [["de", "★ Stern vergeben", "★ vergeben ✓"], ["en", "★ Award the star", "★ Awarded ✓"],
                                   ["fr", "★ Attribuer l’étoile", "★ Attribuée ✓"], ["it", "★ Assegna la stella", "★ Assegnata ✓"]]) {
    await fetch(`${BASE}/__reset`);
    await post("dm_state", { session: S, phase: "done", q_index: 2, round: 5 });
    // a star from an earlier run of the same session must not count today
    await post("dm_stars", { session: S, token: "old-phone", name: "Karime", pillar: "communication", topic: "x", awarded_on: "2026-10-01" });
    const r = await run({ lang: l, click: "1", claim: "1" });
    ok(r.first && r.first.text === label && !r.first.disabled, `${l}: button reads «${label}»`, r.first);
    ok(r.afterClick && r.afterClick.text === done && r.afterClick.done, `${l}: one click → «${done}»`, r.afterClick);
    const st = (await db()).dm_state.filter(x => x.session === S).sort((a, b) => a._seq - b._seq).pop();
    ok(st && st.phase === "stars" && st.round === 5 && st.q_index === 2, `${l}: claim window open for the same round`, st);
    ok(r.afterClaim && /^1 /.test(r.afterClaim.n), `${l}: counts this sitting only (1, not last time's)`, r.afterClaim);
  }
  // reopening the deck while the window is open: already done, no second row
  const before = (await db()).dm_state.length;
  const r = await run({ lang: "de" });
  ok(r.first && r.first.done && r.first.disabled, "reopened while the window is open → shows «vergeben ✓»", r.first);
  ok((await db()).dm_state.length === before, "no extra state row from opening the deck");
} finally { srv.kill(); }
console.log(bad ? `\n${bad} failed` : "\nall passed");
process.exit(bad ? 1 : 0);
