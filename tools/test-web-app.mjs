#!/usr/bin/env node
// Tests for the web app (stage 1 of the DM app): src/webapp.js, sw.js, manifest, icons. No deps.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...a) => readFileSync(join(root, ...a), "utf8");
const W = new Function(read("src", "webapp.js") + "\nreturn WEBAPP;")();
// sw.js only wires its listeners when `self` exists; here it does not, so route() can be read alone
const SW = new Function(read("sw.js") + "\nreturn { route, PRECACHE, CACHE, packsOf };")();

let n = 0;
const test = (name, fn) => { fn(); n++; console.log("ok  " + name); };

const reg = {
  "gewaltenteilung-ch": { pack: "g.json", date: null, materials: true },
  probe: { pack: "g.json", date: null },
  bypassing: { pack: "b.json", date: "2026-12-04", materials: true },
  draftday: { pack: "d.json", date: "2026-12-11", draft: true },
  elections: { pack: "e.json", date: "2027-01-08", materials: true },
};

test("start: session day opens that session's join screen", () => {
  assert.equal(W.startTarget(reg, "2026-12-04"), "?session=bypassing");
  assert.equal(W.startTarget(reg, "2027-01-08"), "?session=elections");
});
test("start: any other day opens My DM", () => {
  assert.equal(W.startTarget(reg, "2026-12-05"), "?view=mydm");
  assert.equal(W.startTarget({}, "2026-12-05"), "?view=mydm");
  assert.equal(W.startTarget(null, "2026-12-05"), "?view=mydm");
});
test("start: drafts and undated rehearsals never count", () => {
  assert.equal(W.startTarget(reg, "2026-12-11"), "?view=mydm");
});
test("start: the id is escaped", () => {
  assert.equal(W.startTarget({ "a b&c": { pack: "x.json", date: "2026-01-01" } }, "2026-01-01"), "?session=a%20b%26c");
});

test("offline: a session's own day with no network gets the offline line", () => {
  assert.equal(W.offlineOnSessionDay(reg, "bypassing", "2026-12-04", false), true);
  assert.equal(W.offlineOnSessionDay(reg, "bypassing", "2026-12-04", true), false);
  assert.equal(W.offlineOnSessionDay(reg, "bypassing", "2026-12-05", false), false);   // not its day
  assert.equal(W.offlineOnSessionDay(reg, "probe", "2026-12-04", false), false);      // undated rehearsal
  assert.equal(W.offlineOnSessionDay(reg, "draftday", "2026-12-11", false), false);   // draft
  assert.equal(W.offlineOnSessionDay(reg, "nope", "2026-12-04", false), false);
  assert.equal(W.offlineOnSessionDay(null, "x", "2026-12-04", false), false);
});
test("offline: the join screen and My DM carry the offline lines in all four languages", () => {
  const html = read("src", "template.html");
  assert.equal((html.match(/offlineLive:"/g) || []).length, 4);
  assert.equal((html.match(/offlineSign:"/g) || []).length, 4);
  assert.ok(html.includes("WEBAPP.offlineOnSessionDay(registry, SESSION"));
  assert.ok(html.includes("navigator.onLine === false"));
  assert.ok(read("index.html").includes("You're offline. Connect to play along with the room."));
});

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const IG = IPHONE.replace("Safari/604.1", "Instagram 300.0");
const CRIOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
const MAC = IPAD_DESKTOP;
const h = o => W.hintKind({ standalone: false, dismissed: false, ua: "", canPrompt: false, touch: 0, ...o });
test("hint: iPhone Safari gets the Share line", () => {
  assert.equal(h({ ua: IPHONE, touch: 5 }), "ios");
  assert.equal(h({ ua: IPAD_DESKTOP, touch: 5 }), "ios");
});
test("hint: none when opened from the icon, dismissed, or on a Mac", () => {
  assert.equal(h({ ua: IPHONE, touch: 5, standalone: true }), "none");
  assert.equal(h({ ua: IPHONE, touch: 5, dismissed: true }), "none");
  assert.equal(h({ ua: MAC, touch: 0 }), "none");
  assert.equal(h({ canPrompt: true, standalone: true }), "none");
});
test("hint: in-app browsers and Chrome on iPhone get nothing", () => {
  assert.equal(h({ ua: IG, touch: 5 }), "none");
  assert.equal(h({ ua: CRIOS, touch: 5 }), "none");
});
test("hint: a browser that offers install gets the Add button", () => {
  assert.equal(h({ canPrompt: true, ua: "Mozilla/5.0 (Linux; Android 14) Chrome/131.0 Mobile Safari/537.36" }), "android");
});

const S = "https://dmatters.org/", GH = "https://tigerraph.github.io/dm-quiz/";
test("offline cache: the page, install file, icons and packs only", () => {
  assert.equal(SW.route(S, S, "navigate", "GET"), "shell");
  assert.equal(SW.route(S + "?session=bypassing", S, "navigate", "GET"), "shell");
  assert.equal(SW.route(S + "index.html?view=mydm", S, "navigate", "GET"), "shell");
  assert.equal(SW.route(GH + "?view=start", GH, "navigate", "GET"), "shell");
  assert.equal(SW.route(S + "manifest.webmanifest", S, "cors", "GET"), "asset");
  assert.equal(SW.route(S + "assets/app/icon-192.png", S, "no-cors", "GET"), "asset");
  assert.equal(SW.route(S + "packs/sessions.json", S, "cors", "GET"), "asset");
  assert.equal(SW.route(S + "packs/bypassing.json?x=1", S, "cors", "GET"), "asset");
});
test("offline cache: never the database, never another site, never other files", () => {
  const db = "https://bvglvdcndhqrvpnghrkp.supabase.co/";
  for (const u of [db + "rest/v1/dm_state?select=*", db + "auth/v1/token", db + "functions/v1/delete-account"])
    assert.equal(SW.route(u, S, "cors", "GET"), null, u);
  // the local mock serves the database on the same origin: still never cached
  const L = "http://localhost:4173/";
  for (const u of ["rest/v1/dm_players", "rest/v1/rpc/dm_roster", "auth/v1/user"])
    assert.equal(SW.route(L + u, L, "cors", "GET"), null, u);
  assert.equal(SW.route(S + "packs/sessions.json", S, "cors", "POST"), null);
  assert.equal(SW.route(S + "content/admin.html", S, "navigate", "GET"), null);
  assert.equal(SW.route(S + "slides/bypassing.html", S, "navigate", "GET"), null);
  assert.equal(SW.route(S + "slides/bypassing-de.pdf", S, "no-cors", "GET"), null);
  assert.equal(SW.route(S + "assets/thumbs/x-1.jpg", S, "no-cors", "GET"), null);
  assert.equal(SW.route("https://tigerraph.github.io/other/", GH, "navigate", "GET"), null);
});
test("offline cache: every listed pack is kept, drafts and odd names are not", () => {
  assert.deepEqual(SW.packsOf(reg), ["packs/g.json", "packs/b.json", "packs/e.json"]);
  assert.deepEqual(SW.packsOf({ x: { pack: "../secret.json" }, y: { pack: "a/b.json" } }), []);
  const real = SW.packsOf(JSON.parse(read("packs", "sessions.json")));
  assert.ok(real.length > 0);
  for (const p of real) assert.ok(existsSync(join(root, p)), p);
});
test("offline cache: the planned dates are precached, cache name bumped", () => {
  assert.ok(SW.PRECACHE.includes("packs/dates.json"));
  assert.equal(SW.CACHE, "dm-shell-v2");
  assert.equal(SW.route(S + "packs/dates.json", S, "cors", "GET"), "asset");
});
test("offline cache: every precached file exists", () => {
  for (const p of SW.PRECACHE) if (p !== "./") assert.ok(existsSync(join(root, p)), p);
});

const pngSize = f => { const b = readFileSync(join(root, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test("install file: name, start, icons at their stated sizes", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.name, "Democracy Matters");
  assert.equal(m.short_name, "My DM");
  assert.equal(m.start_url, "./?view=start");
  assert.equal(m.display, "standalone");
  assert.ok(m.icons.some(i => i.purpose === "maskable"));
  for (const i of m.icons) {
    const [w, hh] = pngSize(i.src);
    assert.equal(`${w}x${hh}`, i.sizes, i.src);
  }
  assert.deepEqual(pngSize("assets/app/apple-touch-icon.png"), [180, 180]);
});
test("built page links the install file and carries the start logic", () => {
  const html = read("index.html");
  assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest">'));
  assert.ok(html.includes('rel="apple-touch-icon"'));
  assert.ok(html.includes("const WEBAPP"));
  assert.ok(html.includes('VIEW === "start"'));
  // the head stays small for link-preview scrapers: install tags sit above the inlined fonts
  assert.ok(html.indexOf('rel="manifest"') < html.indexOf("@font-face"));
});

console.log(`\n${n} tests passed`);
