/* Democracy Matters — offline shell (stage 1 of the DM app, Rafa 05.12.2026).
 *
 * What it keeps on the phone: the page itself (index.html), the install file, the icons
 * and the question packs. That is enough to open the app from the Home Screen on a
 * flaky room Wi-Fi, and to replay a quiz or do the daily lesson with no network.
 *
 * What it never touches: the database (Supabase REST, auth, functions), any other
 * site, and every other file here (slides, content pages, PDFs) — those requests go
 * to the network exactly as without this file. So no name, answer or star is ever
 * stored by the cache.
 *
 * Always network first: online, the phone gets the current build; the cached copy is
 * only used when the network fails or takes longer than NAV_TIMEOUT_MS for the page.
 * Logic in route() is tested by tools/test-web-app.mjs.
 */
"use strict";
const CACHE = "dm-shell-v2";
const NAV_TIMEOUT_MS = 4000;
const PRECACHE = ["./", "manifest.webmanifest", "packs/sessions.json", "packs/dates.json",
  "assets/app/icon-192.png", "assets/app/icon-512.png", "assets/app/apple-touch-icon.png"];

/* "shell" = the page, "asset" = install file, icons, packs; null = not ours, leave it alone */
function route(url, scope, mode, method) {
  if (method !== "GET") return null;
  const u = new URL(url), s = new URL(scope);
  if (u.origin !== s.origin || !u.pathname.startsWith(s.pathname)) return null;
  const rel = u.pathname.slice(s.pathname.length);
  if (mode === "navigate") return rel === "" || rel === "index.html" ? "shell" : null;
  if (rel === "manifest.webmanifest" || rel === "favicon.ico") return "asset";
  if (/^assets\/app\/[\w.-]+\.png$/.test(rel)) return "asset";
  if (/^packs\/[\w.-]+\.json$/.test(rel)) return "asset";
  return null;
}

/* the pack files of every listed (non-draft) session, as relative paths */
function packsOf(registry) {
  const files = Object.values(registry || {}).filter(s => s && s.pack && !s.draft).map(s => s.pack);
  return [...new Set(files)].filter(f => /^[\w.-]+\.json$/.test(f)).map(f => "packs/" + f);
}

async function fromNetwork(req, key) {
  const res = await fetch(req);
  if (res && res.ok && res.type === "basic" && !res.redirected) {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
  }
  return res;
}

async function networkFirst(req, key, timeoutMs) {
  const net = fromNetwork(req, key);
  net.catch(() => {});                 // answered from the cache already: a late failure is not an error
  const cached = () => caches.match(key, { ignoreSearch: true });
  try {
    if (!timeoutMs) return await net;
    const slow = new Promise(r => setTimeout(r, timeoutMs, "slow"));
    const first = await Promise.race([net, slow]);
    if (first !== "slow") return first;
    return (await cached()) || (await net);
  } catch (e) {
    const hit = await cached();
    if (hit) return hit;
    throw e;
  }
}

if (typeof self !== "undefined" && self.addEventListener) {
  self.addEventListener("install", e => {
    e.waitUntil(caches.open(CACHE)
      .then(c => Promise.all(PRECACHE.map(p => c.add(new Request(p, { cache: "reload" })).catch(() => {})))
        // every listed pack too, so replays and the daily lesson (which draws from all packs) work offline
        .then(() => c.match("packs/sessions.json")).then(r => r ? r.json() : {})
        .then(reg => Promise.all(packsOf(reg).map(p => c.add(new Request(p, { cache: "reload" })).catch(() => {})))))
      .catch(() => {})
      .then(() => self.skipWaiting()));
  });
  self.addEventListener("activate", e => {
    e.waitUntil(caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("dm-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()));
  });
  self.addEventListener("fetch", e => {
    const kind = route(e.request.url, self.registration.scope, e.request.mode, e.request.method);
    if (!kind) return;
    if (kind === "shell") {
      // one cached page for every ?view=… / ?session=… address: the app reads the address itself
      e.respondWith(networkFirst(e.request, new URL("./", self.registration.scope).href, NAV_TIMEOUT_MS));
    } else {
      const u = new URL(e.request.url); u.search = "";
      e.respondWith(networkFirst(e.request, u.href, 0));
    }
  });
}
