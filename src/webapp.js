/* Web app (stage 1 of the DM app, pick C, Rafa 05.12.2026) — pure logic, no DOM, no storage.
 *
 * Injected into index.html by build.mjs and tested on its own by tools/test-web-app.mjs.
 *
 * The Home Screen icon is «My DM» (manifest.webmanifest). It opens ?view=start, which
 * goes where the session starts: on the day of a session, that session's join screen
 * (the same address the QR on the beamer carries); on any other day, My DM.
 * Nothing here reads or shows names: it looks at the session list only.
 */
const WEBAPP = (() => {
  /* The session that is on today, or null. Drafts and rehearsal aliases (no own date)
     never count; two on one day: the first in the list wins. */
  function todaysSession(registry, today) {
    for (const [id, s] of Object.entries(registry || {})) {
      if (s && s.pack && !s.draft && s.date === today) return id;
    }
    return null;
  }

  /* Where ?view=start goes, as a relative address. */
  function startTarget(registry, today) {
    const id = todaysSession(registry, today);
    return id ? "?session=" + encodeURIComponent(id) : "?view=mydm";
  }

  /* Which Home Screen hint a phone gets on My DM:
       "none"    already opened from the icon, dismissed, or not a phone
       "android" the browser offered an install prompt: one «Add» button
       "ios"     iPhone/iPad Safari: Share, then «Add to Home Screen» (no prompt exists there) */
  function hintKind({ standalone, dismissed, ua, canPrompt, touch }) {
    if (standalone || dismissed) return "none";
    if (canPrompt) return "android";
    const iOS = /iPhone|iPad|iPod/.test(ua || "") || (/Macintosh/.test(ua || "") && touch > 1);
    // in-app browsers (Instagram, Facebook …) and Chrome on iOS cannot add to the Home Screen the same way
    const safari = /Safari\//.test(ua || "") && !/CriOS|FxiOS|EdgiOS|FBAN|FBAV|Instagram|Line\//.test(ua || "");
    return iOS && safari ? "ios" : "none";
  }

  /* True when this session is dated today and the phone has no network: the join screen then
     says so before offering solo play. Drafts and undated rehearsals never count. */
  function offlineOnSessionDay(registry, id, today, online) {
    const s = registry && registry[id];
    return !!(s && s.pack && !s.draft && s.date === today && online === false);
  }

  return { todaysSession, startTarget, hintKind, offlineOnSessionDay };
})();
