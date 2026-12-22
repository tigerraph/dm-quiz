/* ==================================================================
   Account: email → 6-digit code → signed in (22.12.2026, the one login)
   Rafa, 04.12.2026: «it should all be oneLogin», «DM login does not look like calmos or boomerang.ai login»

   No password. The accounts are those of the one login on our own server, in DM's look and with DM's own mail:
     POST /auth/code    {email, lang}    mails 6 digits (a new address gets an account by itself)
     POST /auth/verify  {email, token}   the right digits set the login cookie (HttpOnly, this page never sees it)
     POST /auth/dm                       a DM access token of one hour for DM's own database, where stars, linked
                                         phones and moderators stay as they are, under the same account ids
                                         403 {why:"phone"}: this account asks for the code from the phone first
     POST /auth/phone/verify {code}      that code
     POST /auth/logout · /auth/dm/delete
   Server side: boomerang-web netlify/functions/auth.ts and auth-dm.ts. They answer on dmatters.org only once the
   domain is on our hosting. Several addresses can open one account; adding one happens on the login's own page.

   The form sits on the login page (?view=login) and on the passport; every page's «Sign in» leads to the first.
   The button in the mail comes back to ?view=login#email=…&code=…: the code is filled in, the person taps «Log in».
   A phone that signed in before the one login keeps its old session (AUTH.rt) until that ends.
   Injected by build.mjs next to site.js; shares the app's state (AUTH, store, t(), st()).
   ================================================================== */
const ACC_T = {
 en:{ hint:"We email you 6 digits. No password. New here? The code creates your account.", send:"Email me a code",
  codeTitle:"Check your inbox", codeSub:e=>`We sent 6 digits to ${e}. It can take a minute; check your spam folder too.`, codeLbl:"6-digit code",
  resend:"Send a new code", other:"Use a different email", wrongCode:"That code is not right, or it has expired.",
  rate:"Too many tries. Please wait a few minutes, then try again.", offline:"No connection. Check your internet and try again.",
  emailInvalid:"Please enter a valid email address.", later:"That did not work. Try again in a minute.", sentAgain:"A new code is on its way.", busy:"One moment …",
  phoneTitle:"Code from your phone", phoneSub:"Your account also asks for the 6 digits your phone shows. Open the Passwords app (or your authenticator app).", phoneWrong:"That code is not right. Use the newest one.", phoneSetup:"Your account needs a phone code first. Set it up at boomerang.ai/login/phone/, then log in here again." },
 de:{ hint:"Wir schicken dir 6 Ziffern per E-Mail. Kein Passwort. Neu hier? Der Code legt deinen Account an.", send:"Code per E-Mail schicken",
  codeTitle:"Schau in dein Postfach", codeSub:e=>`Wir haben 6 Ziffern an ${e} geschickt. Das kann eine Minute dauern; schau auch im Spam-Ordner nach.`, codeLbl:"6-stelliger Code",
  resend:"Neuen Code schicken", other:"Andere E-Mail verwenden", wrongCode:"Dieser Code stimmt nicht oder ist abgelaufen.",
  rate:"Zu viele Versuche. Warte bitte ein paar Minuten und versuche es dann nochmals.", offline:"Keine Verbindung. Prüfe dein Internet und versuche es nochmals.",
  emailInvalid:"Bitte gib eine gültige E-Mail-Adresse ein.", later:"Das hat nicht geklappt. Versuche es in einer Minute nochmals.", sentAgain:"Ein neuer Code ist unterwegs.", busy:"Einen Moment …",
  phoneTitle:"Code von deinem Handy", phoneSub:"Dein Account fragt auch nach den 6 Ziffern, die dein Handy zeigt. Öffne die App Passwörter (oder deine Authenticator-App).", phoneWrong:"Dieser Code stimmt nicht. Nimm den neusten.", phoneSetup:"Dein Account braucht zuerst einen Handy-Code. Richte ihn auf boomerang.ai/login/phone/ ein und melde dich dann hier nochmals an." },
 fr:{ hint:"Nous t’envoyons 6 chiffres par e-mail. Pas de mot de passe. Nouveau ici ? Le code crée ton compte.", send:"Recevoir un code par e-mail",
  codeTitle:"Regarde ta boîte mail", codeSub:e=>`Nous avons envoyé 6 chiffres à ${e}. Cela peut prendre une minute ; regarde aussi dans tes spams.`, codeLbl:"Code à 6 chiffres",
  resend:"Envoyer un nouveau code", other:"Utiliser un autre e-mail", wrongCode:"Ce code est incorrect ou a expiré.",
  rate:"Trop d’essais. Attends quelques minutes, puis réessaie.", offline:"Pas de connexion. Vérifie ton internet et réessaie.",
  emailInvalid:"Indique une adresse e-mail valide.", later:"Cela n’a pas fonctionné. Réessaie dans une minute.", sentAgain:"Un nouveau code est en route.", busy:"Un instant …",
  phoneTitle:"Code de ton téléphone", phoneSub:"Ton compte demande aussi les 6 chiffres affichés par ton téléphone. Ouvre l’app Mots de passe (ou ton app d’authentification).", phoneWrong:"Ce code est incorrect. Prends le plus récent.", phoneSetup:"Ton compte a d’abord besoin d’un code de téléphone. Configure-le sur boomerang.ai/login/phone/, puis reconnecte-toi ici." },
 it:{ hint:"Ti inviamo 6 cifre via e-mail. Nessuna password. Nuovo qui? Il codice crea il tuo account.", send:"Inviami un codice via e-mail",
  codeTitle:"Controlla la tua casella", codeSub:e=>`Abbiamo inviato 6 cifre a ${e}. Può richiedere un minuto; controlla anche lo spam.`, codeLbl:"Codice di 6 cifre",
  resend:"Invia un nuovo codice", other:"Usa un’altra e-mail", wrongCode:"Questo codice non è corretto o è scaduto.",
  rate:"Troppi tentativi. Aspetta qualche minuto e riprova.", offline:"Nessuna connessione. Controlla internet e riprova.",
  emailInvalid:"Inserisci un indirizzo e-mail valido.", later:"Non ha funzionato. Riprova tra un minuto.", sentAgain:"Un nuovo codice è in arrivo.", busy:"Un momento …",
  phoneTitle:"Codice dal tuo telefono", phoneSub:"Il tuo account chiede anche le 6 cifre mostrate dal tuo telefono. Apri l’app Password (o la tua app di autenticazione).", phoneWrong:"Questo codice non è corretto. Usa il più recente.", phoneSetup:"Il tuo account ha prima bisogno di un codice del telefono. Configuralo su boomerang.ai/login/phone/, poi accedi di nuovo qui." }
};
function at_(){ return ACC_T[lang] || ACC_T.en; }

let acctMsg = null;   // {text, err}
let acctAuth = "";    // "login" (the email) | "code" | "phone"
let acctEmail = "";   // survives re-renders, so an error never wipes the field
let acctCode = "";    // from the mail's button
let acctBusy = false;
let acctRender = ()=>renderPassport();   // the page the form sits on (passport, ?view=login)

/* ---------- the one login on our server ---------- */
async function loginCall(path, body){
  try{
    const r = await fetch("/auth/" + path, { method:"POST", credentials:"same-origin",
      headers:{ "Content-Type":"application/json" }, body: JSON.stringify(body || {}) });
    let j = null; try{ j = await r.json(); }catch(e){}
    return { ok: !!(r.ok && j && j.ok), status:r.status, j };
  }catch(e){ return null; }
}
/* the DM token for DM's database; authRefresh() asks again when its hour is nearly over */
async function dmToken(){
  const r = await loginCall("dm");
  if(r && r.ok) setAuth({ access_token:r.j.access_token, expires_in:r.j.expires_in, user:{ id:r.j.uid, email:r.j.email } });
  return r;
}
/* ends the login on this device; an account without the cookie (signed in before the one login) has only DM's own session */
async function signOutHere(){
  try{ await Promise.all([loginCall("logout"), authReq("logout?scope=local", {}, AUTH.at)]); }catch(e){}
  clearAuth();
}
/* The database is insert-only for anon, so deletion runs behind the delete-account edge function (service role):
   the device links and the DM account. Then the login itself, unless it opens more than DM. */
async function deleteAccount(){
  let ok = false;
  try{
    const r = await fetch(SUPA_URL+"/functions/v1/delete-account", {
      method:"POST", headers:{ apikey:SUPA_KEY, Authorization:"Bearer "+AUTH.at } });
    ok = r.ok;
  }catch(e){}
  if(!ok) return false;
  await loginCall("dm/delete");
  clearAuth();
  return true;
}

/* ---------- the button in the mail comes back here ---------- */
async function authCallback(){
  const H = new URLSearchParams(location.hash.replace(/^#/, ""));
  if(!H.get("code") || !H.get("email")) return;
  try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){}
  if(AUTH || !/^\d{6}$/.test(H.get("code")) || !EMAIL_RE.test(H.get("email"))) return;
  acctEmail = H.get("email"); acctCode = H.get("code"); acctAuth = "code";
}

/* ---------- pieces ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function msgHtml(){
  return `<p class="msg ${acctMsg && acctMsg.err ? "err" : ""}" id="amsg" role="${acctMsg && acctMsg.err ? "alert" : "status"}" aria-live="polite">${esc(acctMsg ? acctMsg.text : "")}</p>`;
}
function acctTitle(){ return AUTH ? t().account : acctAuth === "code" ? at_().codeTitle : acctAuth === "phone" ? at_().phoneTitle : t().login; }

function acctHtml(){
  if(AUTH){
    return `<div class="acct">
      <p class="rules">${esc(t().loggedInAs(AUTH.email || ""))}</p>
      <div class="row">
        <button class="btn ghost small" id="alogout" type="button">${esc(t().logout)}</button>
        <button class="btn small danger" id="adelete" type="button">${esc(t().deleteAccount)}</button>
      </div>
      ${msgHtml()}
    </div>`;
  }
  const phone = acctAuth === "phone";
  if(phone || acctAuth === "code"){
    return `<form class="acct" id="aform" novalidate>
      <p class="sent">${esc(phone ? at_().phoneSub : at_().codeSub(acctEmail))}</p>
      <label for="acode">${esc(at_().codeLbl)}</label>
      <input id="acode" class="codein" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6"
        required value="${esc(acctCode)}" placeholder="000000" aria-describedby="amsg">
      <button type="submit" class="btn small wide">${esc(t().login)}</button>
      ${msgHtml()}
      <div class="row">
        ${phone ? "" : `<button type="button" class="lnk" id="aresend">${esc(at_().resend)}</button>`}
        <button type="button" class="lnk" id="aother">${esc(at_().other)}</button>
      </div>
    </form>`;
  }
  return `<form class="acct" id="aform" novalidate>
    <label for="aemail">${esc(t().email)}</label>
    <input id="aemail" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none"
      spellcheck="false" required value="${esc(acctEmail)}" placeholder="name@example.org" aria-describedby="amsg ahint">
    <p class="hint" id="ahint">${esc(at_().hint)}</p>
    <button type="submit" class="btn small wide">${esc(at_().send)}</button>
    ${msgHtml()}
  </form>`;
}

/* an error updates only the message line, so what was typed stays in its field */
function setAcctMsg(text, err, repaint){
  acctMsg = text ? { text, err } : null;
  const m = document.getElementById("amsg");
  if(m && !repaint){
    m.textContent = text || ""; m.className = "msg" + (err ? " err" : "");
    m.setAttribute("role", err ? "alert" : "status");
    return;
  }
  acctRender();
}
function setBusy(on){
  acctBusy = on;
  const b = document.querySelector("#aform [type=submit]");
  if(!b) return;
  if(on){ b.dataset.label = b.textContent; b.textContent = at_().busy; b.disabled = true; }
  else if(b.dataset.label){ b.textContent = b.dataset.label; b.disabled = false; }
}
/* what the person reads when something goes wrong */
function loginError(r){
  if(!r) return at_().offline;
  return r.status === 429 ? at_().rate : r.status === 401 ? (acctAuth === "phone" ? at_().phoneWrong : at_().wrongCode) : r.status === 400 ? at_().emailInvalid : at_().later;
}
async function askCode(){
  setBusy(true); setAcctMsg("");
  const r = await loginCall("code", { email:acctEmail, lang });
  setBusy(false);
  if(!r || !r.ok) return setAcctMsg(loginError(r), true);
  const again = acctAuth === "code";
  acctAuth = "code"; acctCode = "";
  setAcctMsg(again ? at_().sentAgain : "", false, true);
  const f = document.getElementById("acode"); if(f) f.focus();
}

function bindAcct(){
  const el = id => document.getElementById(id);
  if(el("aform")) el("aform").onsubmit = async e=>{
    e.preventDefault();
    if(acctBusy) return;
    const phone = acctAuth === "phone";
    if(!phone && acctAuth !== "code"){
      acctEmail = (el("aemail").value || "").trim();
      return EMAIL_RE.test(acctEmail) ? askCode() : setAcctMsg(at_().emailInvalid, true);
    }
    const token = (el("acode").value || "").replace(/\D/g, "");
    if(token.length !== 6) return setAcctMsg(phone ? at_().phoneWrong : at_().wrongCode, true);
    if(!phone) acctCode = token;
    setBusy(true); setAcctMsg("");
    let r = await (phone ? loginCall("phone/verify", { code:token }) : loginCall("verify", { email:acctEmail, token }));
    if(r && r.ok) r = await dmToken();
    setBusy(false);
    if(r && r.status === 403 && r.j && r.j.why === "phone"){   // the mail code was right; this account asks for the phone's code too
      if(!r.j.set) return setAcctMsg(at_().phoneSetup, true);
      acctAuth = "phone"; acctCode = "";
      setAcctMsg("", false, true);
      const f = el("acode"); if(f) f.focus();
      return;
    }
    if(!r || !r.ok) return setAcctMsg(loginError(r), true);
    acctEmail = ""; acctCode = ""; acctAuth = "login";
    setAcctMsg("", false, true);
  };
  if(el("aresend")) el("aresend").onclick = ()=>{ if(!acctBusy) askCode(); };
  if(el("aother")) el("aother").onclick = ()=>{ if(acctAuth === "phone") loginCall("logout"); acctAuth = "login"; acctCode = ""; acctMsg = null; acctRender(); const f = el("aemail"); if(f) f.focus(); };
  if(el("alogout")) el("alogout").onclick = async ()=>{ await signOutHere(); setAcctMsg("", false, true); };
  if(el("adelete")) el("adelete").onclick = async ()=>{
    if(!confirm(t().deleteConfirm)) return;
    if(await deleteAccount()) setAcctMsg(t().deleted, false, true);
    else setAcctMsg(t().deleteFailed, true);
  };
}
