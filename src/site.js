/* ==================================================================
   Site pages — concept A «One bar, three places» (Rafa, 04.12.2026, picked from
   «DM site concept» v3), built on concept B «Session first» (03.11.2026) and the
   Poster (05.11.2026): one bar on every page, the passport inside My DM, one page
   per session with the moderator's «Run this session» card.

     ./                      visitors: the Poster; signed in: My DM (next session, stars, daily, earlier)
     ?view=session&id=<id>   one session: bottom line, replay, links, «Read on» (the take-home page),
                             and for moderators (dm_admins) the «Run this session» card
     ?view=login&next=…      the account form on its own page (unchanged until the one sign-in)
     ?view=mydm              My DM (the QR on the slides lands there)

   Injected by build.mjs into the app's script, so it shares the app's state:
   registry, lang, AUTH, adminStatus(), acctHtml()/bindAcct() (src/account.js), stars helpers.
   ================================================================== */
const SITE_T = {
 en:{ nextSession:"Next session", latestSession:"Latest session", openSession:"Open the session",
  yourStars:"Your stars", earlier:"Earlier sessions", more:"More sessions",
  noDate:"Date not on record", noneYet:"No sessions yet.", backHome:"My DM", backSite:"Democracy Matters",
  bottomLine:"The bottom line", forEveryone:"For everyone",
  joinQuiz:"Join the quiz", joinWhat:"On the day: scan the QR code on the slides",
  replay:"Replay the quiz", replayWhat:"On your own, at your own pace.",
  slides:"Slides", slidesWhat:"The whole deck as a PDF.", topicCard:"Topic card", topicCardWhat:"The session on one page.",
  readOn:"Read on: the idea and the video", readOnWhat:"Everything from the session, to revisit and pass on.",
  notFound:"This session is not on the list.",
  signIn:"Sign in", myDmSign:"Sign in to see your stars on every device.",
  acctLbl:(n,k)=>`Account: ${n}, ${k} ${k === 1 ? "star" : "stars"}`, close:"Close",
  signedAs:"You are signed in with this address.", changeName:"Change my name",
  people:"People", peopleWhat:"Who is a moderator, who has which stars.", signOut:"Sign out", deleteMine:"Delete my account",
  runLbl:"For you as moderator · only you see this", runH:"Run this session", runHT:x=>`Run this session: ${x}`, draft:"Draft",
  before:"Before", during:"During", after:"After",
  beforeCard:"Print the topic card: the session on one page, also the fallback without slides.",
  guide:"Step-by-step guide", guideWhat:"How to run this topic, minute by minute (German).",
  duringT:"The slides carry everything: the QR code to join, the quiz on the big screen, and the «★ Award star» button on the take-away slide.",
  duringNoAward:"The slides carry the QR code to join and the quiz on the big screen. At the end, open «Award the star» so every phone can collect it.",
  present:"Present ▶",
  afterT:"See who collected a star. Someone missed it? Add it by hand in the big-screen quiz.", seeWho:"Stars & people",
  allMat:n=>`All material (${n})`, slidesPdf:"Slides as PDF", slidesPdfWhat:"Offline backup of the deck.",
  runSheet:"Run sheet", runSheetWhat:"Scan it with your phone.",
  bigScreen:"Big-screen quiz", bigScreenWhat:"Lobby with the join QR, drives the game.",
  award:"Award the star ★", awardWhat:"Opens «Collect my star» on every phone.",
  player:"Quiz as player", playerWhat:"The link behind the QR on the slides.",
  rehearsal:"Rehearsal quiz", rehearsalWhat:k=>`Scratch run «${k}», keeps test names off the real session.`,
  copy:"Copy the slides link", copyWhat:"For another moderator.", copied:"Copied", copyFail:"Copy failed: long-press Present" },
 de:{ nextSession:"Nächste Session", latestSession:"Letzte Session", openSession:"Zur Session",
  yourStars:"Deine Sterne", earlier:"Frühere Sessions", more:"Weitere Sessions",
  noDate:"Datum nicht erfasst", noneYet:"Noch keine Sessions.", backHome:"My DM", backSite:"Democracy Matters",
  bottomLine:"Der Merksatz", forEveryone:"Für alle",
  joinQuiz:"Beim Quiz mitmachen", joinWhat:"Am Tag selbst: QR-Code auf den Folien scannen",
  replay:"Quiz nochmals spielen", replayWhat:"Allein, im eigenen Tempo.",
  slides:"Folien", slidesWhat:"Die ganze Präsentation als PDF.", topicCard:"Themenkarte", topicCardWhat:"Die Session auf einer Seite.",
  readOn:"Weiterlesen: die Idee und das Video", readOnWhat:"Alles aus der Session zum Nachschauen und Weitergeben.",
  notFound:"Diese Session ist nicht auf der Liste.",
  signIn:"Anmelden", myDmSign:"Melde dich an, um deine Sterne auf jedem Gerät zu sehen.",
  acctLbl:(n,k)=>`Account: ${n}, ${k} ${k === 1 ? "Stern" : "Sterne"}`, close:"Schliessen",
  signedAs:"Mit dieser Adresse bist du angemeldet.", changeName:"Meinen Namen ändern",
  people:"Personen", peopleWhat:"Wer moderiert, wer welche Sterne hat.", signOut:"Abmelden", deleteMine:"Meinen Account löschen",
  runLbl:"Für dich als Moderator:in · nur du siehst das", runH:"Diese Session leiten", runHT:x=>`Diese Session leiten: ${x}`, draft:"Entwurf",
  before:"Vorher", during:"Während", after:"Danach",
  beforeCard:"Drucke die Themenkarte: die Session auf einer Seite, auch für den Fall ohne Folien.",
  guide:"Schritt-für-Schritt-Anleitung", guideWhat:"So läuft das Thema, Minute für Minute.",
  duringT:"Auf den Folien ist alles drauf: der QR-Code zum Mitmachen, das Quiz auf der Leinwand und der Knopf «★ Stern vergeben» auf der Take-away-Folie.",
  duringNoAward:"Auf den Folien sind der QR-Code zum Mitmachen und das Quiz auf der Leinwand. Am Schluss öffnest du «Stern vergeben», dann können alle Handys ihn abholen.",
  present:"Präsentieren ▶",
  afterT:"Sieh nach, wer einen Stern abgeholt hat. Hat ihn jemand verpasst? Vergib ihn von Hand im Leinwand-Quiz.", seeWho:"Sterne & Personen",
  allMat:n=>`Alles Material (${n})`, slidesPdf:"Folien als PDF", slidesPdfWhat:"Offline-Kopie der Präsentation.",
  runSheet:"Ablauf", runSheetWhat:"Mit dem Handy scannen.",
  bigScreen:"Leinwand-Quiz", bigScreenWhat:"Lobby mit dem QR-Code, steuert das Spiel.",
  award:"Stern vergeben ★", awardWhat:"Öffnet «Stern abholen» auf jedem Handy.",
  player:"Quiz als Mitspieler:in", playerWhat:"Der Link hinter dem QR-Code auf den Folien.",
  rehearsal:"Probe-Quiz", rehearsalWhat:k=>`Testlauf «${k}», ohne Testnamen in der echten Session.`,
  copy:"Folien-Link kopieren", copyWhat:"Für eine andere Moderation.", copied:"Kopiert", copyFail:"Kopieren fehlgeschlagen: «Präsentieren» lange drücken" },
 fr:{ nextSession:"Prochaine session", latestSession:"Dernière session", openSession:"Ouvrir la session",
  yourStars:"Tes étoiles", earlier:"Sessions précédentes", more:"Autres sessions",
  noDate:"Date non enregistrée", noneYet:"Pas encore de session.", backHome:"My DM", backSite:"Democracy Matters",
  bottomLine:"La phrase à retenir", forEveryone:"Pour tout le monde",
  joinQuiz:"Participer au quiz", joinWhat:"Le jour même : scanne le code QR sur les diapositives",
  replay:"Rejouer le quiz", replayWhat:"Seul·e, à ton rythme.",
  slides:"Diapositives", slidesWhat:"Toute la présentation en PDF.", topicCard:"Fiche thème", topicCardWhat:"La session sur une page.",
  readOn:"Lire la suite : l’idée et la vidéo", readOnWhat:"Tout de la session, à revoir et à transmettre.",
  notFound:"Cette session n’est pas dans la liste.",
  signIn:"Se connecter", myDmSign:"Connecte-toi pour voir tes étoiles sur chaque appareil.",
  acctLbl:(n,k)=>`Compte : ${n}, ${k} ${k === 1 ? "étoile" : "étoiles"}`, close:"Fermer",
  signedAs:"Tu es connecté·e avec cette adresse.", changeName:"Changer mon nom",
  people:"Personnes", peopleWhat:"Qui modère, qui a quelles étoiles.", signOut:"Se déconnecter", deleteMine:"Supprimer mon compte",
  runLbl:"Pour toi qui modères · toi seul·e vois ceci", runH:"Animer cette session", runHT:x=>`Animer cette session : ${x}`, draft:"Brouillon",
  before:"Avant", during:"Pendant", after:"Après",
  beforeCard:"Imprime la fiche thème : la session sur une page, aussi comme solution de repli sans diapositives.",
  guide:"Guide pas à pas", guideWhat:"Comment animer ce thème, minute par minute (en allemand).",
  duringT:"Les diapositives portent tout : le code QR pour participer, le quiz sur le grand écran et le bouton «★ Attribuer l’étoile» sur la diapositive finale.",
  duringNoAward:"Les diapositives portent le code QR pour participer et le quiz sur le grand écran. À la fin, ouvre «Attribuer l’étoile» pour que chaque téléphone puisse la récupérer.",
  present:"Présenter ▶",
  afterT:"Vois qui a récupéré une étoile. Quelqu’un l’a manquée ? Ajoute-la à la main dans le quiz grand écran.", seeWho:"Étoiles & personnes",
  allMat:n=>`Tout le matériel (${n})`, slidesPdf:"Diapositives en PDF", slidesPdfWhat:"Copie hors ligne de la présentation.",
  runSheet:"Déroulé", runSheetWhat:"À scanner avec ton téléphone.",
  bigScreen:"Quiz grand écran", bigScreenWhat:"Salle d’attente avec le code QR, pilote le jeu.",
  award:"Attribuer l’étoile ★", awardWhat:"Ouvre «Récupérer mon étoile» sur chaque téléphone.",
  player:"Quiz côté joueur", playerWhat:"Le lien derrière le code QR des diapositives.",
  rehearsal:"Quiz d’essai", rehearsalWhat:k=>`Essai «${k}», sans noms de test dans la vraie session.`,
  copy:"Copier le lien des diapositives", copyWhat:"Pour une autre personne qui anime.", copied:"Copié", copyFail:"Échec de la copie : appui long sur «Présenter»" },
 it:{ nextSession:"Prossima sessione", latestSession:"Ultima sessione", openSession:"Apri la sessione",
  yourStars:"Le tue stelle", earlier:"Sessioni precedenti", more:"Altre sessioni",
  noDate:"Data non registrata", noneYet:"Ancora nessuna sessione.", backHome:"My DM", backSite:"Democracy Matters",
  bottomLine:"La frase da ricordare", forEveryone:"Per tutti",
  joinQuiz:"Partecipa al quiz", joinWhat:"Il giorno stesso: scansiona il codice QR sulle slide",
  replay:"Rigioca il quiz", replayWhat:"Da solo, al tuo ritmo.",
  slides:"Slide", slidesWhat:"Tutta la presentazione in PDF.", topicCard:"Scheda tema", topicCardWhat:"La sessione in una pagina.",
  readOn:"Continua a leggere: l’idea e il video", readOnWhat:"Tutto della sessione, da rivedere e condividere.",
  notFound:"Questa sessione non è nell’elenco.",
  signIn:"Accedi", myDmSign:"Accedi per vedere le tue stelle su ogni dispositivo.",
  acctLbl:(n,k)=>`Account: ${n}, ${k} ${k === 1 ? "stella" : "stelle"}`, close:"Chiudi",
  signedAs:"Hai effettuato l’accesso con questo indirizzo.", changeName:"Cambia il mio nome",
  people:"Persone", peopleWhat:"Chi modera, chi ha quali stelle.", signOut:"Esci", deleteMine:"Elimina il mio account",
  runLbl:"Per te che moderi · lo vedi solo tu", runH:"Condurre questa sessione", runHT:x=>`Condurre questa sessione: ${x}`, draft:"Bozza",
  before:"Prima", during:"Durante", after:"Dopo",
  beforeCard:"Stampa la scheda tema: la sessione in una pagina, utile anche senza slide.",
  guide:"Guida passo passo", guideWhat:"Come condurre questo tema, minuto per minuto (in tedesco).",
  duringT:"Le slide contengono tutto: il codice QR per partecipare, il quiz sullo schermo grande e il pulsante «★ Assegna la stella» sulla slide finale.",
  duringNoAward:"Le slide contengono il codice QR per partecipare e il quiz sullo schermo grande. Alla fine apri «Assegna la stella», così ogni telefono può prenderla.",
  present:"Presenta ▶",
  afterT:"Guarda chi ha preso una stella. Qualcuno l’ha persa? Aggiungila a mano nel quiz su schermo grande.", seeWho:"Stelle & persone",
  allMat:n=>`Tutto il materiale (${n})`, slidesPdf:"Slide in PDF", slidesPdfWhat:"Copia offline della presentazione.",
  runSheet:"Scaletta", runSheetWhat:"Da scansionare con il telefono.",
  bigScreen:"Quiz su schermo grande", bigScreenWhat:"Sala d’attesa con il codice QR, guida il gioco.",
  award:"Assegna la stella ★", awardWhat:"Apre «Prendi la tua stella» su ogni telefono.",
  player:"Quiz come giocatore", playerWhat:"Il link dietro il codice QR delle slide.",
  rehearsal:"Quiz di prova", rehearsalWhat:k=>`Prova «${k}», senza nomi di prova nella sessione vera.`,
  copy:"Copia il link delle slide", copyWhat:"Per un’altra persona che modera.", copied:"Copiato", copyFail:"Copia non riuscita: tieni premuto «Presenta»" }
};
function st(){ return SITE_T[lang] || SITE_T.en; }
const SITE_PHASES = ["site-home","site-session","login","reset"];
const LOCALES = { en:"en-GB", de:"de-CH", fr:"fr-CH", it:"it-CH" };
/* QR codes and «copy link» must point at the public site, also from a local preview */
const SITE_BASE = (location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))
  ? "https://dmatters.org/" : new URL("./", location.href).href;

let siteRole = "guest";          // guest | participant | moderator
let siteId = "";                 // the session on a session page
async function resolveRole(){
  if(!AUTH) return siteRole = "guest";
  if(adminState === null) await adminStatus();   // once per page load
  return siteRole = adminState === "admin" ? "moderator" : "participant";
}

/* ---------- registry helpers ---------- */
function siteSessions(){
  const reg = registry || {}, ids = Object.keys(reg);
  return ids.filter(id=>{
    const s = reg[id];
    if(!s || !s.pack) return false;
    if(s.draft && siteRole !== "moderator") return false;
    // a rehearsal alias (e.g. «probe»): same pack as a session that has its own page
    return s.materials || !ids.some(k=>k!==id && reg[k] && reg[k].pack===s.pack && reg[k].materials);
  });
}
function aliasesOf(id){
  const p = registry[id].pack;
  return Object.keys(registry).filter(k=>k!==id && registry[k].pack===p && !registry[k].materials);
}
function isUpcoming(id){ const d = registry[id].date; return !!d && d >= todayISO(); }
function splitSessions(){
  const ids = siteSessions();
  const up = ids.filter(isUpcoming).sort((a,b)=>registry[a].date.localeCompare(registry[b].date));
  const byDateDesc = (a,b)=>String(registry[b].date||"").localeCompare(String(registry[a].date||""));
  let hero = up[0] || null, heroNext = !!hero;
  if(!hero) hero = ids.slice().sort(byDateDesc)[0] || null;   // nothing planned: show the latest
  const rest = ids.filter(id=>id!==hero).sort((a,b)=>{
    const ua = isUpcoming(a), ub = isUpcoming(b);
    return (ub - ua) || byDateDesc(a,b);
  }).map(id=>({ id, date:registry[id].date }));
  const runs = heldRuns(ids);
  // a repeated session: its earlier dates sit among the past ones, newest first
  for(const r of runs){
    const at = rest.findIndex(x=>!(x.date && x.date >= todayISO()) && String(x.date||"") < r.date);
    rest.splice(at < 0 ? rest.length : at, 0, r);
  }
  return { hero, heroNext, rest };
}
/* A session that runs again keeps one id (one quiz, one star QR): «date» is the next or latest
   run, «held» lists the earlier ones. Each earlier run is its own entry among the past sessions
   and opens the session page as it was on that day (&run=<date>). */
function heldRuns(ids){
  return ids.flatMap(id=>(registry[id].held || []).filter(d=>d < todayISO() && d !== registry[id].date).map(date=>({ id, date, run:date })));
}
const sessionHref = r => "?view=session&amp;id=" + encodeURIComponent(r.id) + (r.run ? "&amp;run=" + encodeURIComponent(r.run) : "");
function longDate(iso){
  if(!iso) return st().noDate;
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString(LOCALES[lang] || "en-GB", { weekday:"short", day:"numeric", month:"long", year:"numeric" });
}
function thumb(id, n, cls){
  // no thumbnail yet (npm run thumbs not run): the hero drops to one column, a list keeps its slot
  return `<img${cls ? ` class="${cls}"` : ""} src="assets/thumbs/${encodeURIComponent(id)}-${n}.jpg" alt="" loading="lazy" onerror="var h=this.closest('.hero');if(h){h.classList.add('noimg');this.remove();}else this.style.visibility='hidden'">`;
}
function pillarLine(id){
  const p = registry[id].pillar;
  return p && PILLARS[p] ? `${PILLAR_EMOJI[p] || ""} ${L(PILLARS[p])}` : "";
}
const PILLAR_EMOJI = { civics:"🏛️", comm:"📣", action:"✊" };
const qsLang = l => l === "de" ? "" : "?lang=" + l;          // DE is each page's own default
const pdfPath = (base, l) => "slides/" + base + (l === "de" ? "" : "." + l) + ".pdf";

/* the tagline and the bottom line come from the session's own take-home page,
   so nothing is written twice (content/<id>.html: .sub and the first .postit) */
const takeCache = {};
async function takeHome(id){
  if(!registry[id] || !registry[id].materials) return null;
  if(!takeCache[id]) takeCache[id] = fetch("content/" + encodeURIComponent(id) + ".html", { cache:"no-cache" })
    .then(r=>r.ok ? r.text() : "").then(h=>h ? new DOMParser().parseFromString(h, "text/html") : null).catch(()=>null);
  const doc = await takeCache[id];
  if(!doc) return null;
  const pick = sel => doc.querySelector(`${sel}[lang-${lang}]`) || doc.querySelector(`${sel}[lang-de]`) || doc.querySelector(sel);
  const sub = pick(".sub"), post = pick(".postit");
  let tag = sub ? sub.textContent.replace(/\s+/g, " ").trim() : "";
  const cut = tag.search(/[.!?](\s|$)/);
  if(cut > 0) tag = tag.slice(0, cut + 1);
  return { tag, bottom: post ? safeInline(post).trim() : "" };
}
function safeInline(node){
  let out = "";
  node.childNodes.forEach(n=>{
    if(n.nodeType === 3) out += esc(n.textContent.replace(/\s+/g, " "));
    else if(n.nodeType === 1){
      const tg = n.tagName.toLowerCase();
      if(tg === "br") out += "<br>";
      else if(tg === "b" || tg === "strong") out += `<strong>${safeInline(n)}</strong>`;
      else if(tg === "i" || tg === "em") out += `<em>${safeInline(n)}</em>`;
      else out += safeInline(n);
    }
  });
  return out;
}

/* ---------- the one bar (concept A «One bar, three places», Rafa 04.12.2026) ----------
   The same bar on every page except the game's full screen: «Democracy Matters» (home),
   the one language switch, and either «Sign in» or the account button «Name · n ★»,
   which opens the account sheet (name, password, People for admins, sign out, delete).
   The star passport is no longer a page of its own: My DM holds it. */
function loginHref(){
  const here = location.search.replace(/^\?/, "");
  const back = /(^|&)view=login(&|$)/.test(here) ? "" : here + (location.hash || "");
  return "?view=login" + (back ? "&next=" + encodeURIComponent("?" + back) : "");
}
let remoteStars = null;          // the account's stars from the database, once loaded
function starCount(){ return mergeStars(localStars(), remoteStars).length; }
function acctName(){ return myName || ((AUTH && AUTH.email) || "").split("@")[0] || "My DM"; }
function oneBar(onLogin){
  const right = AUTH
    ? `<button class="acctbtn" id="acctbtn" type="button" aria-haspopup="dialog" aria-expanded="false"
         aria-label="${esc(st().acctLbl(acctName(), starCount()))}"><span class="nm">${esc(acctName())}</span> · <span id="barstars">${starCount()}</span> ★</button>`
    : onLogin ? "" : `<a class="btn ghost small" href="${esc(loginHref())}">${esc(st().signIn)}</a>`;
  return `<header class="sbar">
    <a class="wordmark" href="./">${MARK}${esc(t().brand)}</a>
    <span class="sright">
      <button class="langcycle" id="lc" type="button" aria-label="Language: ${lang.toUpperCase()}" title="${LANGS.map(l=>l.toUpperCase()).join(" / ")}">${lang.toUpperCase()}</button>
      ${right}
    </span></header>`;
}
function paintBarStars(){
  const n = starCount(), b = document.getElementById("acctbtn"), s = document.getElementById("barstars");
  if(s) s.textContent = n;
  if(b) b.setAttribute("aria-label", st().acctLbl(acctName(), n));
}
function bindSiteBar(){
  bindTop();
  const b = document.getElementById("acctbtn");
  if(!b) return;
  b.onclick = openSheet;
  if(remoteStars === null && SUPA_URL && !DEMO) fetchMyStars().then(r=>{ if(r){ remoteStars = r; paintBarStars(); } }).catch(()=>{});
}

/* ---------- the account sheet: rises from the bottom on a phone, hangs under the bar on a desktop ---------- */
let sheetEl = null, sheetName = false;
function openSheet(){ sheetName = false; acctMode = ""; acctMsg = null; renderSheet(); }
function closeSheet(){
  if(!sheetEl) return;
  sheetEl.remove(); sheetEl = null; sheetName = false; acctMode = ""; acctMsg = null;
  acctRender = phase === "passport" ? renderPassport : rerender;
  document.removeEventListener("keydown", sheetKey);
  const b = document.getElementById("acctbtn");
  if(b){ b.setAttribute("aria-expanded", "false"); b.focus(); }
}
function sheetKey(e){
  if(!sheetEl) return;
  if(e.key === "Escape"){ e.preventDefault(); return closeSheet(); }
  if(e.key !== "Tab") return;
  const f = [...sheetEl.querySelectorAll("button,a[href],input")].filter(x=>!x.disabled && x.offsetParent !== null);
  if(!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
}
function renderSheet(){
  if(!AUTH) return closeSheet();
  const S = st();
  if(!sheetEl){
    sheetEl = document.createElement("div"); sheetEl.className = "sheetwrap";
    document.body.appendChild(sheetEl); document.addEventListener("keydown", sheetKey);
  }
  acctRender = renderSheet;
  const b = document.getElementById("acctbtn"); if(b) b.setAttribute("aria-expanded", "true");
  const item = (id, ic, title, what, href) => {
    const inner = `<span class="ic" aria-hidden="true">${ic}</span><span><b>${esc(title)}</b>${what ? `<span class="w">${esc(what)}</span>` : ""}</span><span class="go" aria-hidden="true">›</span>`;
    return `<li>${href ? `<a href="${esc(href)}">${inner}</a>` : `<button type="button" id="${id}">${inner}</button>`}</li>`;
  };
  let body;
  if(sheetName) body = `<form id="snameform" class="acct" novalidate>
      <label for="sname">${esc(t().namePh)}</label>
      <div class="namewrap"><input id="sname" maxlength="14" value="${esc(myName)}" autocomplete="nickname" enterkeyhint="done"></div>
      <div class="row"><button type="submit" class="btn small">${esc(t().save)}</button>
        <button type="button" class="btn ghost small" id="snamecancel">${esc(t().cancel)}</button></div></form>`;
  else if(acctMode === "pw") body = `<form id="apwform" class="acct" novalidate>
      <input type="email" name="email" autocomplete="username" value="${esc(AUTH.email||"")}" hidden>
      <label for="anewpw">${esc(t().newPw)}</label>
      ${pwField("anewpw", "new-password", t().newPw)}
      <p class="hint">${esc(at_().pwHint)}</p>
      <div class="row"><button type="submit" class="btn small">${esc(t().save)}</button>
        <button type="button" class="btn ghost small" id="acancel">${esc(t().cancel)}</button></div></form>`;
  else body = `<ul class="slist">
      <li><span class="li"><span class="ic" aria-hidden="true">✉️</span><span><b class="em">${esc(AUTH.email || "")}</b><span class="w">${esc(S.signedAs)}</span></span></span></li>
      ${item("snameedit", "✎", S.changeName, myName)}
      ${item("achangepw", "🔑", t().changePw, "")}
      ${siteRole === "moderator" ? item("", "👥", S.people, S.peopleWhat, "content/admin.html#people") : ""}
      ${item("alogout", "↩", S.signOut, "")}
    </ul>
    <button type="button" class="lnk danger" id="adelete">${esc(S.deleteMine)}</button>`;
  sheetEl.innerHTML = `<div class="dim" data-close></div>
    <div class="asheet" role="dialog" aria-modal="true" aria-labelledby="sheeth">
      <div class="grab" aria-hidden="true"></div>
      <button type="button" class="x" data-close aria-label="${esc(S.close)}">✕</button>
      <h2 id="sheeth">${esc(acctName())} · ${starCount()} ★</h2>
      ${body}
      ${msgHtml()}
    </div>`;
  sheetEl.querySelectorAll("[data-close]").forEach(x=>x.onclick = closeSheet);
  bindAcct();
  const el = id => document.getElementById(id);
  sheetEl.querySelectorAll("[data-eye]").forEach(x=>x.onclick = ()=>{
    const i = el(x.dataset.eye), show = i.type === "password";
    i.type = show ? "text" : "password";
    x.textContent = show ? at_().hide : at_().show; x.setAttribute("aria-pressed", String(show));
  });
  if(el("snameedit")) el("snameedit").onclick = ()=>{ sheetName = true; acctMsg = null; renderSheet(); el("sname").focus(); };
  if(el("snamecancel")) el("snamecancel").onclick = ()=>{ sheetName = false; renderSheet(); };
  if(el("snameform")) el("snameform").onsubmit = e=>{
    e.preventDefault();
    const v = (el("sname").value || "").trim().slice(0, 14);
    if(v){ myName = v; store.set("name", v); }     // local, as before: the next join writes it to the roster
    sheetName = false;
    rerender();                                    // the bar shows the new name
    renderSheet();
  };
  if(el("alogout")) el("alogout").onclick = async ()=>{
    try{ await authReq("logout", {}, AUTH.at); }catch(e){}
    clearAuth(); adminState = null; siteRole = "guest"; remoteStars = null;
    closeSheet(); rerender();
  };
  if(el("adelete")) el("adelete").onclick = async ()=>{
    if(!confirm(t().deleteConfirm)) return;
    // the database is insert-only for anon: deletion runs behind the delete-account edge function
    let ok = false;
    try{
      const r = await fetch(SUPA_URL+"/functions/v1/delete-account", {
        method:"POST", headers:{ apikey:SUPA_KEY, Authorization:"Bearer "+AUTH.at } });
      ok = r.ok;
    }catch(e){}
    if(!ok) return setAcctMsg(t().deleteFailed, true);
    clearAuth(); adminState = null; siteRole = "guest"; remoteStars = null;
    closeSheet(); rerender();
  };
  const first = sheetEl.querySelector(sheetName ? "#sname" : acctMode === "pw" ? "#anewpw" : ".slist button, .slist a");
  if(first && document.activeElement && !sheetEl.contains(document.activeElement)) first.focus();
}

/* ---------- start: the Poster for visitors, My DM once signed in ----------
   My DM is one page (concept A): the next session big, your stars (the passport,
   which used to be a page of its own), the daily lesson, earlier sessions.
   renderPassport() in the app paints it, also for ?view=mydm and the star QR. */
async function renderHome(){
  phase = "site-home"; document.body.classList.add("site");
  await resolveRole();
  if(phase !== "site-home") return;
  stopPoster();
  if(siteRole === "guest") return renderPoster();
  passBack = null;
  renderPassport();
}
function myDmHeroHtml(){
  const { hero, heroNext } = splitSessions();
  if(!hero) return `<p class="sub" style="margin-top:16px">${esc(st().noneYet)}</p>`;
  const mod = siteRole === "moderator", href = "?view=session&amp;id=" + encodeURIComponent(hero);
  return `<div class="hero">
      <div>
        <div class="when">${esc(heroNext ? st().nextSession : st().latestSession)} · ${esc(longDate(registry[hero].date))}</div>
        <h2>${esc(L(registry[hero].title) || hero)}</h2>
        <p class="sub" id="herotag"></p>
        <div class="acts">
          <a class="btn" href="${href}">${esc(st().openSession)}</a>
          ${heroNext && registry[hero].url ? `<a class="btn ghost" href="${esc(registry[hero].url)}" target="_blank" rel="noopener">${esc(pt().signUp)} ↗</a>` : ""}
          ${mod ? `<a class="btn ghost" href="${href}#run">${esc(st().runH)}</a>` : ""}
        </div>
      </div>
      ${thumb(hero, 2)}
    </div>`;
}
function myDmHeroTag(){
  const { hero } = splitSessions();
  if(hero) takeHome(hero).then(x=>{ const el = document.getElementById("herotag"); if(el && x) el.textContent = x.tag; });
}
function earlierHtml(){
  const { rest } = splitSessions();
  if(!rest.length) return "";
  return `<div><h2>${esc(rest.every(r=>r.run || !isUpcoming(r.id)) ? st().earlier : st().more)}</h2>
    <div class="rowlist">${rest.map(rowItem).join("")}</div></div>`;
}

function rowItem(r){
  const id = r.id, s = registry[id];
  const tags = (s.draft ? `<span class="tag draft">Draft</span>` : "") + (!r.run && isUpcoming(id) ? `<span class="tag next">${esc(st().nextSession)}</span>` : "");
  return `<a class="rowitem" href="${sessionHref(r)}">${thumb(id, 2)}
    <span><b>${esc(L(s.title) || id)}</b><span class="meta">${esc(pillarLine(id))} · ${esc(longDate(r.date))}</span>
    ${tags ? `<span class="chipline">${tags}</span>` : ""}</span><span class="go" aria-hidden="true">›</span></a>`;
}

/* ---------- start for visitors who are not signed in: concept C «Poster» ----------
   Rafa, 05.11.2026, picked from «DM signed-out mocks» (like the Apple Events page):
   a slogan from the TV set in big type, «THIS IS DEMOCRACY.», the next date on a blue
   band with one «Save the date» (a real .ics), what happens, coming up, past topics.
   Moderator kit and stars stay behind the quiet footer. Signed-in people see My DM above.
   Next and coming-up dates: packs/sessions.json (sessions with a topic; time, room, cases)
   plus packs/dates.json (planned dates without a topic yet). Nothing about a date is written here. */
const POSTER_T = {
 en:{ join:"Join the conversation", thisDay:wd=>"this " + wd, today:"today", topicTbc:"Topic to follow", dateTbc:"Date to follow", signUp:"Sign up at Impact Hub",
  timeTbc:"Time and room to follow", room:"room", rhythm:"Usually the first Friday of the month",
  open:"Open to all Impact Hub members and guests", save:"Save the date",
  what:"What happens", one:"Democracy is more than voting day. Let’s talk about it.",
  where:"Usually the first Friday of the month at Impact Hub Zürich.",
  quiz:"Quiz", quizWhat:"On the day: scan the QR code on the slides.",
  cases:"Real cases", disc:"Discussion", discWhat:"Together, in the room.",
  soon:"Coming up", past:"Past topics",
  pause:"Pause", play:"Play", slogans:"Slogans", slogan:(i,n)=>`Slogan ${i} of ${n}`,
  saved:"Calendar file downloaded: open it to add the date." },
 de:{ join:"Diskutier mit", thisDay:wd=>"diesen " + wd, today:"heute", topicTbc:"Thema folgt", dateTbc:"Datum folgt", signUp:"Beim Impact Hub anmelden",
  timeTbc:"Zeit und Raum folgen", room:"Raum", rhythm:"Meist am ersten Freitag im Monat",
  open:"Offen für alle Mitglieder und Gäste des Impact Hub", save:"Termin speichern",
  what:"Was passiert", one:"Demokratie ist mehr als der Abstimmungssonntag. Reden wir darüber.",
  where:"Meist am ersten Freitag im Monat im Impact Hub Zürich.",
  quiz:"Quiz", quizWhat:"Am Tag selbst: QR-Code auf den Folien scannen.",
  cases:"Echte Fälle", disc:"Diskussion", discWhat:"Gemeinsam, im Raum.",
  soon:"Demnächst", past:"Frühere Themen",
  pause:"Pause", play:"Abspielen", slogans:"Slogans", slogan:(i,n)=>`Slogan ${i} von ${n}`,
  saved:"Kalenderdatei geladen: öffnen, um den Termin einzutragen." },
 fr:{ join:"Rejoins la discussion", thisDay:wd=>"ce " + wd, today:"aujourd’hui", topicTbc:"Thème à venir", dateTbc:"Date à venir", signUp:"S’inscrire via l’Impact Hub",
  timeTbc:"Heure et salle à venir", room:"salle", rhythm:"En général le premier vendredi du mois",
  open:"Ouvert à tous les membres et invités de l’Impact Hub", save:"Noter la date",
  what:"Au programme", one:"La démocratie, c’est plus que le jour du vote. Parlons-en.",
  where:"En général le premier vendredi du mois à l’Impact Hub Zürich.",
  quiz:"Quiz", quizWhat:"Le jour même : scanne le code QR sur les diapositives.",
  cases:"Cas réels", disc:"Discussion", discWhat:"Ensemble, dans la salle.",
  soon:"Prochainement", past:"Thèmes passés",
  pause:"Pause", play:"Lecture", slogans:"Slogans", slogan:(i,n)=>`Slogan ${i} sur ${n}`,
  saved:"Fichier calendrier téléchargé : ouvre-le pour ajouter la date." },
 it:{ join:"Unisciti alla discussione", thisDay:wd=>"questo " + wd, today:"oggi", topicTbc:"Tema in arrivo", dateTbc:"Data in arrivo", signUp:"Iscriviti tramite Impact Hub",
  timeTbc:"Orario e sala in arrivo", room:"sala", rhythm:"Di solito il primo venerdì del mese",
  open:"Aperto a tutti i soci e agli ospiti dell’Impact Hub", save:"Segna la data",
  what:"Cosa succede", one:"La democrazia è più del giorno del voto. Parliamone.",
  where:"Di solito il primo venerdì del mese all’Impact Hub Zürich.",
  quiz:"Quiz", quizWhat:"Il giorno stesso: scansiona il codice QR sulle slide.",
  cases:"Casi reali", disc:"Discussione", discWhat:"Insieme, in sala.",
  soon:"Prossimamente", past:"Temi passati",
  pause:"Pausa", play:"Riproduci", slogans:"Slogan", slogan:(i,n)=>`Slogan ${i} di ${n}`,
  saved:"File del calendario scaricato: aprilo per aggiungere la data." }
};
function pt(){ return POSTER_T[lang] || POSTER_T.en; }
/* word for word from the TV set (English only there, so on every language) */
const SLOGANS = [
  ["You disagreed with your neighbour about the vote.","You’re still neighbours."],
  ["Your vote was secret. Nobody can check it.","Nobody can punish it."],
  ["Collect 100,000 signatures and the whole country","votes on your idea."],
  ["You searched for anything you wanted today.","Nothing was blocked."],
  ["You walked past a protest this morning.","Nobody was arrested."],
  ["You could quit your job today.","Nobody has to approve it."],
  ["Nobody entered your home last night.","Not without a warrant."]
];
const HUB = "Impact Hub Zürich";
const ZRH = { tz:"Europe/Zurich", lines:["BEGIN:VTIMEZONE","TZID:Europe/Zurich",
  "BEGIN:DAYLIGHT","TZOFFSETFROM:+0100","TZOFFSETTO:+0200","TZNAME:CEST","DTSTART:19700329T020000","RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU","END:DAYLIGHT",
  "BEGIN:STANDARD","TZOFFSETFROM:+0200","TZOFFSETTO:+0100","TZNAME:CET","DTSTART:19701025T030000","RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU","END:STANDARD",
  "END:VTIMEZONE"] };
const poster = { say:0, paused:null, timer:0, planned:null };
function stopPoster(){ clearInterval(poster.timer); poster.timer = 0; }
let datesCache = null;
function plannedDates(){
  if(!datesCache) datesCache = loadJSON("packs/dates.json").then(d=>Array.isArray(d && d.planned) ? d.planned : []).catch(()=>[]);
  return datesCache;
}
/* upcoming = sessions with a topic and a date today or later, plus confirmed dates (with their Impact Hub
   page) not taken by one. A date nobody confirmed is never shown: the band then says «Date to follow». */
function posterDates(planned){
  const ids = siteSessions().filter(id=>!registry[id].draft);
  const withTopic = ids.filter(isUpcoming).map(id=>{
    const s = registry[id];
    return { id, date:s.date, time:s.time || "", room:s.room || "", minutes:s.minutes || 0, title:L(s.title) || id, cases:L(s.cases), question:L(s.question), url:s.url || "", note:"" };
  });
  const taken = new Set(withTopic.map(x=>x.date)), today = todayISO();
  const free = planned.filter(p=>p && p.url && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && p.date >= today && !taken.has(p.date))
    .map(p=>({ id:"", date:p.date, time:p.time || "", room:p.room || "", minutes:p.minutes || 0, title:"", cases:"", question:"", url:p.url, note:L(p.note) }));
  const up = withTopic.concat(free).sort((a,b)=>a.date.localeCompare(b.date));
  const past = ids.filter(id=>!isUpcoming(id)).map(id=>({ id, date:registry[id].date })).concat(heldRuns(ids))
    .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  return { next:up[0] || null, later:up.slice(1), past };
}
const isoDay = iso => new Date(iso + "T12:00:00");
function shortDay(iso){
  const d = isoDay(iso);
  return isNaN(d) ? iso : d.toLocaleDateString(LOCALES[lang] || "en-GB", { weekday:"short", day:"numeric", month:"short" });
}
function relDay(iso){
  const days = Math.round((isoDay(iso) - isoDay(todayISO())) / 864e5);
  if(days === 0) return pt().today;
  if(days > 0 && days < 7) return pt().thisDay(isoDay(iso).toLocaleDateString(LOCALES[lang] || "en-GB", { weekday:"long" }));
  return "";
}
function clock(hm){
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm || "");
  if(!m) return "";
  if(lang !== "en") return `${m[1].padStart(2,"0")}:${m[2]}`;
  const h = +m[1], h12 = h % 12 || 12;
  return `${h12}${m[2] === "00" ? "" : ":" + m[2]} ${h < 12 ? "AM" : "PM"}`;
}
function timeRoom(n){
  const parts = [clock(n.time), n.room ? pt().room + " " + n.room : ""].filter(Boolean);
  return parts.length ? parts.join(", ") : pt().timeTbc;
}

/* «What …? And who …?»: the second question in cream, as on the mock */
function qHtml(q){ const m = /^(.+?\?)\s+(.+)$/.exec(q); return m ? `${esc(m[1])} <span>${esc(m[2])}</span>` : esc(q); }
function sloganHtml(i){ const s = SLOGANS[i]; return `${esc(s[0])} <span class="c2">${esc(s[1])}</span>`; }

async function renderPoster(){
  const planned = await plannedDates();
  if(phase !== "site-home" || siteRole !== "guest") return;
  let reduce = false; try{ reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
  if(poster.paused === null) poster.paused = reduce;      // less motion: still until the visitor presses Play
  const P = pt(), { next:n, later, past } = posterDates(planned);
  const title = n ? (n.title ? [n.title, relDay(n.date)].filter(Boolean).join(" ") : st().nextSession) : st().nextSession;
  const band = `<section class="c-band" aria-label="${esc(st().nextSession)}">
      <div class="c-hd"><div class="jc">${esc(P.join)}</div><h2 class="t">${esc(title)}</h2></div>
      <div class="c-q">${n && n.question ? `<p class="q">${qHtml(n.question)}</p>${n.cases ? `<p class="q cs">${esc(n.cases)}</p>` : ""}`
        : `<p class="q" id="ctag">${n && n.id ? "" : esc(P.topicTbc) + "."}</p>`}</div>
      <div class="c-dt">
        <div class="c-date"><div class="d">${esc(n ? shortDay(n.date) : P.dateTbc)}</div>${n ? `<div class="tr">${esc(timeRoom(n))}</div>` : ""}
          <div class="og">${esc(P.rhythm)} · ${esc(P.open)}</div></div>
        ${n ? `<div class="acts">${n.url ? `<a class="btn white" href="${esc(n.url)}" target="_blank" rel="noopener">${esc(P.signUp)} ↗</a>` : ""}
          <button class="btn ${n.url ? "ghost" : "white"}" id="csave" type="button">${esc(P.save)}</button>
          <span class="sr" role="status" aria-live="polite" id="csavelive"></span></div>` : ""}
      </div></section>`;
  const how = `<section class="c-sec"><h3>${esc(P.what)}</h3>
      <p class="c-one">${esc(P.one)}</p><p class="c-where">${esc(P.where)}</p>
      <div class="c-how">
        <div class="why rot1"><b>${esc(P.quiz)}</b>${esc(P.quizWhat)}</div>
        <div class="why rot2"><b>${esc(P.cases)}</b><span id="ccases">${n && n.cases ? esc(n.cases) + "." : n && n.id ? "" : esc(P.topicTbc) + "."}</span></div>
        <div class="why rot1"><b>${esc(P.disc)}</b>${esc(P.discWhat)}</div>
      </div></section>`;
  const soon = later.length ? `<section class="c-sec"><h3>${esc(P.soon)}</h3><div class="c-soon">${later.map(x=>
      x.id ? `<a href="?view=session&amp;id=${encodeURIComponent(x.id)}"><b>${esc(shortDay(x.date))}</b><span>${esc(x.title)}</span></a>`
           : `<div><b>${esc(shortDay(x.date))}</b><span>${x.note ? esc(x.note) + ". " : ""}${esc(P.topicTbc)}</span></div>`).join("")}</div></section>` : "";
  const pastHtml = past.length ? `<section class="c-sec"><h3>${esc(P.past)}</h3><div class="c-past">${past.map(r=>{
      const id = r.id, s = registry[id], pl = PILLAR_EMOJI[s.pillar] || "";
      return `<a class="c-pcard" href="${sessionHref(r)}">
        <img src="assets/thumbs/${encodeURIComponent(id)}-2.jpg" alt="" loading="lazy" onerror="this.remove()">
        <span class="bd"><b>${esc(L(s.title) || id)}</b><span class="meta">${pl ? pl + "&nbsp; " : ""}${esc(longDate(r.date))}</span>
        <span class="why" data-bl="${esc(id)}" hidden><b>${esc(st().bottomLine)}</b><span></span></span></span></a>`;
    }).join("")}</div></section>` : "";
  app.innerHTML = `${oneBar()}
    ${errKey ? `<p class="err site-err">${esc(t()[errKey] || "")}</p>` : ""}
    <main class="poster">
      <h1 class="kicker">${esc(t().brand)}</h1>
      <p class="c-say" id="csay" aria-live="${poster.paused ? "polite" : "off"}" aria-atomic="true">${sloganHtml(poster.say)}</p>
      <p class="c-this">THIS IS DEMOCRACY.</p>
      <div class="c-dots" role="group" aria-label="${esc(P.slogans)}">
        ${SLOGANS.map((_, i)=>`<button type="button" data-dot="${i}" aria-label="${esc(P.slogan(i + 1, SLOGANS.length))}" aria-pressed="${i === poster.say}"></button>`).join("")}
        <button type="button" class="c-pause" id="cpause" aria-pressed="${!!poster.paused}" aria-label="${esc(poster.paused ? P.play : P.pause)}">${pauseHtml(!!poster.paused)}</button>
      </div>
      ${band}${how}${soon}${pastHtml}
    </main>
    <footer class="qfoot"><span>${esc(t().brand)} · ${HUB}</span></footer>`;
  bindSiteBar();
  bindPoster(n);
  if(n && n.id) takeHome(n.id).then(x=>{
    if(phase !== "site-home") return;
    const tag = document.getElementById("ctag"), cs = document.getElementById("ccases");
    if(tag && x && x.tag) tag.textContent = x.tag;
    if(cs && !cs.textContent) cs.textContent = x && x.tag ? x.tag : "";
  });
  new Set(past.map(r=>r.id)).forEach(id=>takeHome(id).then(x=>{
    if(phase !== "site-home" || !x || !x.bottom) return;
    app.querySelectorAll(`[data-bl="${CSS.escape(id)}"]`).forEach(el=>{ el.lastElementChild.innerHTML = x.bottom; el.hidden = false; });
  }));
}
function setSlogan(i, fade){
  poster.say = (i + SLOGANS.length) % SLOGANS.length;
  const el = document.getElementById("csay");
  if(!el) return stopPoster();
  app.querySelectorAll("[data-dot]").forEach(d=>d.setAttribute("aria-pressed", String(+d.dataset.dot === poster.say)));
  if(!fade){ el.innerHTML = sloganHtml(poster.say); return; }
  el.classList.add("fade");
  setTimeout(()=>{ el.innerHTML = sloganHtml(poster.say); el.classList.remove("fade"); }, 350);
}
/* icon always; the word only where it fits beside the dots (on a phone the icon alone, 44 × 44) */
function pauseHtml(v){ return `<span aria-hidden="true">${v ? "▶" : "❚❚"}</span><span class="pl" aria-hidden="true"> ${esc(v ? pt().play : pt().pause)}</span>`; }
function setPaused(v){
  poster.paused = v;
  const b = document.getElementById("cpause"), el = document.getElementById("csay");
  if(b){ b.innerHTML = pauseHtml(v); b.setAttribute("aria-label", v ? pt().play : pt().pause); b.setAttribute("aria-pressed", String(v)); }
  if(el) el.setAttribute("aria-live", v ? "polite" : "off");   // a moving slogan is not read out every few seconds
  stopPoster();
  if(!v) poster.timer = setInterval(()=>{
    if(phase !== "site-home" || document.hidden) return;
    setSlogan(poster.say + 1, true);
  }, 4500);
}
function bindPoster(n){
  setPaused(!!poster.paused);
  const say = document.getElementById("csay");
  if(say) say.onclick = ()=>setPaused(!poster.paused);
  const pb = document.getElementById("cpause");
  if(pb) pb.onclick = ()=>setPaused(!poster.paused);
  app.querySelectorAll("[data-dot]").forEach(d=>d.onclick = ()=>{ setPaused(true); setSlogan(+d.dataset.dot, false); });
  const sv = document.getElementById("csave");
  if(sv && n) sv.onclick = async ()=>{
    const take = n.id ? await takeHome(n.id) : null;
    const blob = new Blob([icsFor(n, take && take.tag)], { type:"text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = `democracy-matters-${n.date}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 30000);
    const live = document.getElementById("csavelive"); if(live) live.textContent = pt().saved;
  };
}

/* one event as iCalendar (RFC 5545): Zurich time with its VTIMEZONE, or an all-day entry
   while time is to follow; the session's «minutes», else 30 (the sprint every run sheet plans) */
function icsFor(n, tag){
  const P = pt(), ymd = n.date.replace(/-/g, "");
  const tx = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const enc = new TextEncoder();
  const fold = line => {                      // lines of at most 75 octets, never inside a character
    const out = []; let cur = "", len = 0;
    for(const ch of line){
      const b = enc.encode(ch).length;
      if(len + b > (out.length ? 74 : 75)){ out.push(cur); cur = ""; len = 0; }
      cur += ch; len += b;
    }
    out.push(cur);
    return out.join("\r\n ");
  };
  const stampNow = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const link = SITE_BASE + (n.id ? "?view=session&id=" + encodeURIComponent(n.id) : "");
  const m = /^(\d{1,2}):(\d{2})$/.exec(n.time || "");
  let when;
  if(m){
    const start = new Date(Date.UTC(+n.date.slice(0,4), +n.date.slice(5,7) - 1, +n.date.slice(8,10), +m[1], +m[2]));
    const end = new Date(start.getTime() + (n.minutes || 30) * 6e4);
    const local = d => d.toISOString().slice(0, 19).replace(/[-:]/g, "");
    when = [`DTSTART;TZID=${ZRH.tz}:${local(start)}`, `DTEND;TZID=${ZRH.tz}:${local(end)}`];
  } else {
    const nd = new Date(Date.UTC(+n.date.slice(0,4), +n.date.slice(5,7) - 1, +n.date.slice(8,10) + 1));
    when = [`DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${nd.toISOString().slice(0,10).replace(/-/g, "")}`];
  }
  const room = n.room ? P.room.charAt(0).toUpperCase() + P.room.slice(1) + " " + n.room + ", " : "";
  const about = [tag || (n.id ? "" : P.topicTbc + "."), m ? "" : P.timeTbc + ".", P.open + ".", n.url, link].filter(Boolean).join("\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Democracy Matters//dmatters.org//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    ...(m ? ZRH.lines : []),
    "BEGIN:VEVENT", `UID:dm-${n.id || "session"}-${ymd}@dmatters.org`, `DTSTAMP:${stampNow}`, ...when,
    `SUMMARY:${tx(t().brand + (n.title ? " · " + n.title : ""))}`,
    `LOCATION:${tx(room + HUB)}`, `DESCRIPTION:${tx(about)}`, `URL:${link}`,
    "END:VEVENT", "END:VCALENDAR"];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/* ---------- one page per session (concept A): the take-home page lives inside it ----------
   Bottom line, replay, the links for everyone and «Read on», which opens the session's
   take-home page (content/<id>.html) in place. That page now forwards here, so the
   address on the slides lands on this one page. A moderator (dm_admins) sees one
   «Run this session» card on top: before, during, after, and all material behind one tap. */
let readOpen = false;
async function renderSessionPage(id){
  phase = "site-session"; siteId = id; document.body.classList.add("site");
  await resolveRole();
  if(phase !== "site-session") return;
  const S = st(), s = registry[id];
  const back = `<a class="lnk" href="./">‹ ${esc(AUTH ? S.backHome : S.backSite)}</a>`;
  if(!s || !siteSessions().includes(id)){
    app.innerHTML = `${oneBar()}${back}<h1>${esc(S.notFound)}</h1>`;
    return bindSiteBar();
  }
  // an earlier run of a session that is on again: that day's page, everything open, nothing to run
  const run = (s.held || []).includes(params.get("run")) && params.get("run") < todayISO() ? params.get("run") : "";
  const next = !run && isUpcoming(id), date = run || s.date;
  const mod = siteRole === "moderator" && !run;
  const [take, info] = await Promise.all([takeHome(id), mod ? kitInfo(id) : null]);
  if(phase !== "site-session" || siteId !== id) return;
  if(location.hash === "#readon") readOpen = true;
  const later = !!date && date > todayISO();          // before the day: no quiz answers, no slides yet
  const li = (href, ic, title, what, fmt, blank) => `<li><a href="${esc(href)}"${blank ? ` target="_blank" rel="noopener"` : ""}>
      <span class="ic" aria-hidden="true">${ic}</span><span><b>${esc(title)}</b>${what ? `<span class="w">${esc(what)}</span>` : ""}</span>
      <span class="go" aria-hidden="true">${fmt ? `<span class="fmt">${fmt}</span>` : "›"}</span></a></li>`;
  const everyone = `<ul class="slist">
      ${next && s.url ? li(s.url, "✍️", pt().signUp, timeRoom(s), "↗", true) : ""}
      ${later || next ? `<li><span class="li"><span class="ic" aria-hidden="true">▦</span><span><b>${esc(S.joinQuiz)}</b><span class="w">${esc(S.joinWhat)}</span></span></span></li>` : ""}
      ${s.materials && !later ? li(pdfPath(id, lang), "📄", S.slides, S.slidesWhat, "PDF", true)
        + li(pdfPath("topic-card-" + id, lang), "🗂", S.topicCard, S.topicCardWhat, "PDF", true) : ""}
    </ul>
    ${s.materials ? `<details class="readon" id="readon"${readOpen ? " open" : ""}>
      <summary><span class="ic" aria-hidden="true">📖</span><span><b>${esc(S.readOn)}</b><span class="w">${esc(S.readOnWhat)}</span></span><span class="go" aria-hidden="true">⌄</span></summary>
      <div class="readbody" id="readbody"></div></details>` : ""}`;
  app.innerHTML = `${oneBar()}
    ${back}
    ${mod ? `<section class="runcard" id="run" aria-labelledby="runh">${runCardHtml(id, info)}</section>` : ""}
    <div class="hero plain">
      <div>
        <div class="when">${next ? esc(S.nextSession) + " · " : ""}${esc(longDate(date))}</div>
        <h1 class="h2">${esc(L(s.title) || id)}</h1>
        ${take && take.tag ? `<p class="sub">${esc(take.tag)}</p>` : ""}
        ${pillarLine(id) ? `<p class="rules" style="margin-top:8px">${esc(pillarLine(id))} ★</p>` : ""}
      </div>
      ${thumb(id, 2)}
    </div>
    <div class="scol">
      ${take && take.bottom ? `<div class="why"><b>${esc(S.bottomLine)}</b>${take.bottom}</div>` : ""}
      ${later ? "" : `<p class="replay"><a class="btn" href="?session=${encodeURIComponent(id)}&amp;solo=1">▶ ${esc(S.replay)}</a></p>
        <p class="rules">${esc(S.replayWhat)}</p>`}
      <h2>${esc(S.forEveryone)}</h2>
      ${everyone}
    </div>`;
  bindSiteBar();
  if(mod) bindRunCard(id, info);
  const d = document.getElementById("readon");
  if(d){
    if(d.open) loadReadOn(id);
    d.addEventListener("toggle", ()=>{ readOpen = d.open; if(d.open) loadReadOn(id); });
    if(location.hash === "#readon") d.scrollIntoView({ block:"start" });
  }
  if(location.hash === "#run" || location.hash === "#kit"){ const k = document.getElementById("run"); if(k) k.scrollIntoView({ block:"start" }); }
}

/* «Read on»: the take-home page in place, without its own header, bottom line and links
   (this page already has them). Same origin, so the frame grows with its content. */
function loadReadOn(id){
  const box = document.getElementById("readbody");
  if(!box || box.firstChild) return;
  const f = document.createElement("iframe");
  f.title = st().readOn;
  f.src = "content/" + encodeURIComponent(id) + ".html?embed=1&lang=" + lang;
  f.onload = ()=>{
    let doc; try{ doc = f.contentDocument; }catch(e){}
    if(!doc) return;
    pruneTakeHome(doc);
    const fit = ()=>{ f.style.height = Math.ceil(doc.documentElement.scrollHeight) + "px"; };
    fit();
    try{ new ResizeObserver(fit).observe(doc.body); }catch(e){ setTimeout(fit, 800); }
  };
  box.appendChild(f);
}
function pruneTakeHome(doc){
  const wrap = doc.querySelector(".wrap") || doc.body;
  // sections start at a heading; the four language versions of one heading stand side by side
  const secs = [[]]; let prevH = false;
  for(const k of [...wrap.children]){
    const h = k.tagName === "H2";
    if(h && !prevH) secs.push([]);
    prevH = h; secs[secs.length - 1].push(k);
  }
  secs.forEach((sec, i)=>{
    const links = sec.some(k=>k.matches(".btnrow") || k.querySelector(".btnrow"));
    if(i <= 1 || links) sec.forEach(k=>k.remove());       // header, bottom line, «Play & look it up»
  });
  wrap.querySelectorAll("footer,.langbar").forEach(k=>k.remove());
  const css = doc.createElement("style");
  css.textContent = "html,body{background:transparent!important}.wrap{max-width:none!important;padding:0 0 8px!important}.wrap>h2:first-of-type,.wrap>*:first-child{margin-top:8px!important}";
  doc.head.appendChild(css);
  doc.querySelectorAll("a[href]").forEach(a=>{ if(!a.target) a.target = "_top"; });
}

/* what the kit needs beyond the registry: languages and question count from the pack,
   the slide count from the deck, and whether a step-by-step guide exists */
const kitCache = {};
function kitInfo(id){
  if(kitCache[id]) return kitCache[id];
  const s = registry[id];
  const head = path => fetch(path, { method:"HEAD", cache:"no-cache" }).then(r=>r.ok).catch(()=>false);
  return kitCache[id] = Promise.all([
    loadJSON("packs/" + s.pack).catch(()=>null),
    fetch("slides/" + encodeURIComponent(id) + ".html", { cache:"no-cache" }).then(r=>r.ok ? r.text() : "").catch(()=>""),
    head("content/guide-" + encodeURIComponent(id) + ".html")
  ]).then(([pack, deck, guide])=>{
    const q0 = pack && pack.questions && pack.questions[0];
    const langs = LANGS.filter(l=>q0 && q0.q && q0.q[l]);
    return { nq: pack && pack.questions ? pack.questions.length : 0, langs: langs.length ? langs : LANGS,
             nSlides: (deck.match(/<section\b[^>]*class="slide[\s"]/g) || []).length, guide,
             award: /award-star\.js/.test(deck) };   // the deck has «★ Award star» on its take-away slide
  });
}
/* ---------- «Run this session»: the moderator kit, the admin page's session block and the
   start kit in one card. The bar's language picks the material where it exists. ---------- */
function runCardHtml(id, info){
  const S = st(), s = registry[id];
  const kl = info.langs.includes(lang) ? lang : info.langs[0];
  const pres = "slides/" + encodeURIComponent(id) + ".html?" + (kl === "de" ? "" : "lang=" + kl + "&") + "present=1";
  const host = "?session=" + encodeURIComponent(id) + "&host=1";
  const practice = s.practice || [];
  const link = (href, text, what, fmt) => `<li><a href="${esc(href)}" target="_blank" rel="noopener"><span><b>${esc(text)}</b>${what ? `<span class="w">${esc(what)}</span>` : ""}</span><span class="go" aria-hidden="true">${fmt || "›"}</span></a></li>`;
  const regie = SITE_BASE + "content/regie-" + encodeURIComponent(id) + ".html" + qsLang(kl);
  const items = [
    link(pdfPath("topic-card-" + id, kl), S.topicCard, S.topicCardWhat, "PDF"),
    link("slides/topic-card-" + encodeURIComponent(id) + ".html" + qsLang(kl), S.topicCard, S.topicCardWhat, "HTML"),
    link(pdfPath(id, kl), S.slidesPdf, S.slidesPdfWhat, "PDF"),
    info.guide ? link("content/guide-" + encodeURIComponent(id) + ".html", S.guide, S.guideWhat) : "",
    ...practice.map(x=>link("content/" + x.file + qsLang(kl), L(x.title), x.what ? L(x.what) : "", x.pdf ? "" : "")),
    ...practice.filter(x=>x.pdf).map(x=>link(pdfPath(x.pdf, kl), L(x.title), x.what ? L(x.what) : "", "PDF")),
    link(regie, S.runSheet, S.runSheetWhat),
    link(host, S.bigScreen, S.bigScreenWhat),
    info.award ? "" : link(host + "&award=1", S.award, S.awardWhat),
    link("?session=" + encodeURIComponent(id), S.player, S.playerWhat),
    ...aliasesOf(id).map(k=>link("?session=" + encodeURIComponent(k), S.rehearsal, S.rehearsalWhat(k)))
  ].filter(Boolean);
  const printables = practice.filter(x=>x.pdf);
  const before = printables.length
    ? printables.map(x=>`<p>${esc(x.what ? L(x.what) : L(x.title))}</p><a class="lnk" href="${esc(pdfPath(x.pdf, kl))}" target="_blank" rel="noopener">${esc(L(x.title))} (PDF) ›</a>`).join("")
    : `<p>${esc(S.beforeCard)}</p><a class="lnk" href="${esc(pdfPath("topic-card-" + id, kl))}" target="_blank" rel="noopener">${esc(S.topicCard)} (PDF) ›</a>`;
  const tag = s.draft ? `<span class="tag draft">${esc(S.draft)}</span>` : s.date ? `<span class="tag next">${esc(longDate(s.date))}</span>` : "";
  return `<div class="lbl">${esc(S.runLbl)}</div>
    <h2 id="runh">${esc(S.runHT(L(s.title) || id))}</h2>
    ${tag ? `<p class="tagline">${tag}</p>` : ""}
    <div class="step"><span class="ic" aria-hidden="true">🖨</span><div><b class="h">1 · ${esc(S.before)}</b>${before}
      ${info.guide ? `<a class="lnk" href="content/guide-${esc(encodeURIComponent(id))}.html" target="_blank" rel="noopener">${esc(S.guide)} ›</a>` : ""}</div></div>
    <div class="step"><span class="ic" aria-hidden="true">🎬</span><div><b class="h">2 · ${esc(S.during)}</b>
      <p>${esc(info.award ? S.duringT : S.duringNoAward)}</p>
      <p class="acts"><a class="btn" href="${esc(pres)}" target="_blank" rel="noopener">${esc(S.present)}</a>
        ${info.award ? "" : `<a class="btn ghost" href="${esc(host + "&award=1")}" target="_blank" rel="noopener">${esc(S.award)}</a>`}</p></div></div>
    <div class="step"><span class="ic" aria-hidden="true">★</span><div><b class="h">3 · ${esc(S.after)}</b>
      <p>${esc(S.afterT)}</p><a class="lnk" href="content/admin.html#people" target="_blank" rel="noopener">${esc(S.seeWho)} ›</a></div></div>
    <details class="step allmat"><summary><span class="ic" aria-hidden="true">🗂</span><span><b>${esc(S.allMat(items.length + 1))}</b></span><span class="go" aria-hidden="true">⌄</span></summary>
      <ul class="slist">${items.join("")}
        <li><button type="button" class="copyrow" id="kcopy" data-url="${esc(SITE_BASE + "slides/" + encodeURIComponent(id) + ".html" + qsLang(kl))}">
          <span><b>${esc(S.copy)}</b><span class="w" id="kcopylive" role="status" aria-live="polite">${esc(S.copyWhat)}</span></span><span class="go" aria-hidden="true">⧉</span></button></li>
      </ul>
      <div class="qrline"><div class="qr" id="kqr" data-qr="${esc(regie)}" role="img" aria-label="${esc(S.runSheet)}: QR"></div><p class="rules">${esc(S.runSheet)} · ${esc(S.runSheetWhat)}</p></div>
    </details>`;
}
function bindRunCard(id, info){
  const box = document.getElementById("kqr");
  if(box) box.innerHTML = qrSvg(box.getAttribute("data-qr"));
  const c = document.getElementById("kcopy"), live = document.getElementById("kcopylive");
  if(c) c.onclick = ()=>{
    const text = c.getAttribute("data-url");
    const done = ok=>{
      live.textContent = ok ? st().copied + " ✓" : st().copyFail;
      clearTimeout(c._t); c._t = setTimeout(()=>{ live.textContent = st().copyWhat; }, 1800);
    };
    const legacy = ()=>{
      const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly",""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); let ok = false; try{ ok = document.execCommand("copy"); }catch(e){}
      ta.remove(); return ok;
    };
    if(navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(()=>done(true), ()=>done(legacy()));
    else done(legacy());
  };
}

/* ---------- login on its own page ---------- */
function loginNext(){
  const n = params.get("next") || "";
  return /^\?(view|session)=[^\s\\]*$/.test(n) ? "./" + n : "./";   // only our own pages
}
function renderLogin(){
  phase = "login"; document.body.classList.add("site"); acctRender = renderLogin;
  if(AUTH){
    // logged in: go back where the person came from, once this device is linked to the account
    app.innerHTML = `${oneBar(true)}<p class="rules">…</p>`;
    Promise.race([linkDeviceToUser(), new Promise(r=>setTimeout(r, 1500))]).then(()=>location.replace(loginNext()));
    return;
  }
  if(!acctAuth){ const m = params.get("mode"); acctAuth = ["signup","forgot"].includes(m) ? m : "login"; }
  const intro = acctAuth === "login" || acctAuth === "signup";
  app.innerHTML = `${oneBar(true)}
    <div class="screen" style="padding-top:10px">
      <h1>${esc(acctTitle())}</h1>
      ${intro ? `<p class="sub">${esc(st().loginSub)}</p>` : ""}
      ${acctHtml()}
      <a class="lnk" href="${esc(loginNext())}">${esc(t().cancel)}</a>
    </div>`;
  bindSiteBar(); bindAcct();
}

function siteRerender(){
  if(phase === "site-home") renderHome();
  else if(phase === "site-session") renderSessionPage(siteId);
  else if(phase === "login") renderLogin();
  else if(phase === "reset") renderReset();
}
