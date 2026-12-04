/*
 * One button on a session's take-away slide: «★ Stern vergeben» (Rafa, 04.12.2026:
 * «make it more simple so that the moderator can grant the star. there should be button
 * on the last slide after the theory. keep it super simple»).
 *
 *   <div class="award-wrap"><button class="award-star" data-award-session="bypassing"></button></div>   (in the slide's .foot)
 *   <script src="award-star.js"></script>
 *
 * One click does what the host view's ?host=1&award=1 «Award star» does: it appends a
 * dm_state row with phase «stars» for the session's current round, so every phone opens
 * the claim («Collect my star»). The button then reads «★ vergeben ✓» and counts the
 * stars collected in this sitting. No login: the room's controls use the public anon
 * key, like the host view (docs/dm-stars-spec.md, trust model). Reopening the deck while
 * the claim window is still open (≤ 2 h) shows the button as done.
 * Language: the deck's <html lang> (de/en/fr/it). Hidden in print and in the PDFs.
 * The URL and key are src/config.json's public anon values (also in the built index.html).
 */
(function(){
  // window.DM_AWARD_SUPA / DM_AWARD_KEY: tools/test-award-star.mjs points the button at the local mock
  var SUPA = window.DM_AWARD_SUPA || "https://bvglvdcndhqrvpnghrkp.supabase.co";
  var KEY  = window.DM_AWARD_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2Z2x2ZGNuZGhxcnZwbmdocmtwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2NzI1NTEsImV4cCI6MjEwMzI0ODU1MX0.KbfEhfxMpgpngP9iJQRqnmyF8hoiNo9vUJN3-c-k05Q";
  var SCHEMA = "dm", SITTING_MS = 2 * 60 * 60 * 1000, POLL_MS = 4000;
  var T = {
    de:{ award:"★ Stern vergeben", busy:"★ Einen Moment …", done:"★ vergeben ✓", fail:"Nicht geklappt. Nochmals tippen.",
         got:function(n){ return n === 1 ? "1 Stern abgeholt" : n + " Sterne abgeholt"; } },
    en:{ award:"★ Award the star", busy:"★ One moment …", done:"★ Awarded ✓", fail:"That didn’t work. Tap again.",
         got:function(n){ return n === 1 ? "1 star collected" : n + " stars collected"; } },
    fr:{ award:"★ Attribuer l’étoile", busy:"★ Un instant …", done:"★ Attribuée ✓", fail:"Ça n’a pas marché. Réessaie.",
         got:function(n){ return n === 1 ? "1 étoile récupérée" : n + " étoiles récupérées"; } },
    it:{ award:"★ Assegna la stella", busy:"★ Un momento …", done:"★ Assegnata ✓", fail:"Non ha funzionato. Riprova.",
         got:function(n){ return n === 1 ? "1 stella raccolta" : n + " stelle raccolte"; } }
  };
  var t = T.de;   // set in init(): the deck sets <html lang> from ?lang= further down the page

  var css = document.createElement("style");
  css.textContent =
    ".award-wrap{text-align:center;align-self:flex-end;margin:0 32px 0 24px}" +
    ".award-star{display:block;margin:0 auto;font:800 22px Poppins,system-ui,sans-serif;" +
      "background:var(--cream,#FDF2D0);color:var(--ink,#22313C);border:0;border-radius:16px;" +
      "padding:16px 26px;min-height:64px;min-width:250px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.28)}" +
    ".award-star:hover{filter:brightness(1.04)}" +
    ".award-star:focus-visible{outline:3px solid var(--green,#A8D272);outline-offset:3px}" +
    ".award-star[disabled]{cursor:default}" +
    ".award-star.done{background:var(--green,#A8D272)}" +
    ".award-star-n{display:block;margin-top:8px;font-weight:800;font-size:16px;min-height:1.3em}" +
    ".award-star-msg{display:block;margin-top:6px;font-size:14px;font-weight:700;min-height:1.2em}" +
    "@media print{.award-star,.award-star-n,.award-star-msg{display:none!important}}";
  document.head.appendChild(css);

  function hdr(write){
    var h = { apikey:KEY, Authorization:"Bearer " + KEY };
    h[write ? "Content-Profile" : "Accept-Profile"] = SCHEMA;
    if(write) h["Content-Type"] = "application/json";
    return h;
  }
  function latest(session){
    return fetch(SUPA + "/rest/v1/dm_state?session=eq." + encodeURIComponent(session) +
      "&select=phase,q_index,round,started_at&order=started_at.desc&limit=1", { headers:hdr(false), cache:"no-store" })
      .then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function(j){ return j[0] || null; });
  }
  function rpc(fn, body){
    return fetch(SUPA + "/rest/v1/rpc/" + fn, { method:"POST", headers:hdr(true), body:JSON.stringify(body), cache:"no-store" })
      .then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); });
  }
  function open(st){ return !!(st && st.phase === "stars" && Date.now() - Date.parse(st.started_at) <= SITTING_MS); }
  /* stars collected in this sitting: one per device, dated on or after the day the window opened */
  function count(session, since){
    return rpc("dm_session_stars", { p_session:session }).then(function(all){
      if(!all.length) return 0;
      return rpc("dm_stars_for_tokens", { p_tokens:all.map(function(x){ return x.token; }) }).then(function(rows){
        var fresh = {};
        rows.forEach(function(r){ if(r.session === session && String(r.awarded_on || "").slice(0, 10) >= since) fresh[r.token] = 1; });
        return Object.keys(fresh).length;
      });
    });
  }

  function init(){
  var lang = (document.documentElement.getAttribute("lang") || "de").slice(0, 2);
  t = T[lang] || T.en;
  [].forEach.call(document.querySelectorAll("button.award-star[data-award-session]"), function(b){
    var session = b.getAttribute("data-award-session");
    var n = document.createElement("span"); n.className = "award-star-n"; n.setAttribute("aria-live", "polite");
    var msg = document.createElement("span"); msg.className = "award-star-msg"; msg.setAttribute("role", "status");
    b.insertAdjacentElement("afterend", n); n.insertAdjacentElement("afterend", msg);
    b.type = "button"; b.textContent = t.award;
    var timer = 0;
    function done(st){
      b.textContent = t.done; b.classList.add("done"); b.disabled = true; msg.textContent = "";
      var since = String(st.started_at).slice(0, 10);
      var tick = function(){
        if(document.hidden) return;
        count(session, since).then(function(k){ n.textContent = t.got(k); }, function(){});
      };
      clearInterval(timer); tick(); timer = setInterval(tick, POLL_MS);
    }
    latest(session).then(function(st){ if(open(st)) done(st); }, function(){});
    b.addEventListener("click", function(e){
      e.stopPropagation();
      if(b.disabled) return;
      b.disabled = true; b.textContent = t.busy; msg.textContent = "";
      latest(session).then(function(st){
        if(open(st)) return st;
        return fetch(SUPA + "/rest/v1/dm_state", { method:"POST", headers:Object.assign(hdr(true), { Prefer:"return=minimal" }),
          body:JSON.stringify({ session:session, phase:"stars", q_index:st ? st.q_index : -1, round:st ? st.round : 0 }) })
          .then(function(r){ return r.ok ? { started_at:new Date().toISOString() } : Promise.reject(r.status); });
      }).then(done, function(){
        b.disabled = false; b.textContent = t.award; msg.textContent = t.fail;
      });
    });
  });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
