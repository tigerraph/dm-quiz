# dm-quiz

Democracy Matters session quiz, Kahoot-style. The beamer runs the game;
participants scan a QR code to join from their phones. Everyone answers the
same question at the same time, and after each one the beamer shows how the
room voted, the explanation, and the running leaderboard. This is the
**Quiz** and **Check** beat of the DM Learning Loop.

Built on the engine from the `noeggi-kahoot` wedding app (timer, speed
scoring, streak bonus, i18n, synthesized offline audio, Supabase-with-local-
fallback). That repo stays frozen; all work happens here.

Spec: [`docs/dm-quiz-spec.md`](docs/dm-quiz-spec.md) ·
Skin: [`docs/design-tokens.md`](docs/design-tokens.md)

## URLs

| URL | What it is |
|---|---|
| `/` | Visitors: the **Poster**. Signed in: **My DM**, the next session big, your stars (the passport), the daily lesson, earlier sessions (concept A «One bar, three places», Rafa 04.12.2026) |
| `/?view=session&id=<id>` | One page per session: bottom line, replay, links for everyone, **Read on** (the take-home page, in place); the **Run this session** card for a logged-in moderator |
| `/?view=login` | The My DM account form on its own page (`&next=` returns to the page you came from) |
| `/?view=mydm` | My DM (the star QR on the slides lands here) |
| `content/<id>.html` | The take-home page: forwards to its session page with «Read on» open (`?embed=1` is the frame) |
| `/?session=<id>&solo=1` | Replay the quiz alone, even while the database is up |
| `/?session=<id>` | Player view — join from a phone and follow the beamer |
| `/?session=<id>&host=1` | Host view for the beamer — drives the game |
| `/?view=start` | Where the Home Screen icon opens: today's session (join screen) on a session day, else My DM |

## Running a session

1. Open the host view on the beamer: `?session=<id>&host=1`. It shows the join
   QR and the names of everyone who has joined, live.
2. Participants scan the QR, type a name, and land in the lobby.
3. Press **Start the quiz**. Every phone shows the same question at the same
   time, counting down from the same clock.
4. The host reveals automatically once everyone has answered or the timer runs
   out — or press **Show answer** to cut it short. The reveal shows how the room
   voted, the explanation, and the leaderboard, on the beamer and on every phone.
5. **Next** moves on. After the last question the beamer shows a podium.
   **New round** puts everyone back in the lobby and starts a fresh round —
   scores reset, and everyone can answer the same questions again.

To take someone off the screen, click their name in the lobby. They are
removed from the roster, the leaderboard and the answer counts, and their
device shows a neutral "removed" screen.

Keyboard on the beamer: <kbd>Space</kbd> or <kbd>Enter</kbd> presses whatever
the current button is, so a presenter remote works.

Before a session, check that the Supabase project is **Active** in the
dashboard. The keep-alive cron below usually handles it. If the project is
down the beamer says so — and phones fall back to **solo mode**, where each
person plays the pack at their own pace on their own device.

### Modes

| | Live | Solo |
|---|---|---|
| When | Supabase reachable | no config, or the database is down |
| Driven by | the host view | the player |
| Everyone on the same question | yes | no |
| Room results and leaderboard | yes | no |
| Option order | identical on every device | shuffled per device |
| Replayable | yes, **New round** | yes, **Play again** |

## Stars

Participants collect one star per session, in the pillar the session's topic
belongs to (`pillar` in `packs/sessions.json`: `civics`, `comm` or `action`).
3 stars in every pillar makes a **DM Champion**, 6 a **DM Master**. Spec:
[`docs/dm-stars-spec.md`](docs/dm-stars-spec.md).

The same QR does everything. With no game running, a scanned phone rests on
the **My DM** passport and switches by itself when the host starts a lobby.
At the end of a session, **Award star ★** on the podium screen opens the
claim window: every phone (and anyone re-scanning the QR) gets a
**Collect my star** button. **New round** closes the window.

**Add a star** in the host lobby or claim screen backfills stars by hand —
pick a person from the roster, pillar required, topic and date optional.

`?demo=1` shows three canned passports (mid-way, Champion, one short of
Master) without touching the database.

Stars stick to the phone's browser by default. Two ways they survive a lost
or new phone: an **account** (email + password, created on the My DM page —
stars then follow the login anywhere), and the **fingerprint rescue** — a
new device joining with a known name and a matching canvas fingerprint is
asked "Are you the Anna with n ★?" and can restore them with one tap, never
automatically. The host's **Add a star** remains the manual fallback.
Account deletion runs through the `delete-account` edge function
(`supabase/functions/`), since the database is insert-only for clients.

**Sign-in** (`src/account.js`, 04.11.2026): log in, create account, **Forgot password?** (Supabase
sends the reset mail, the link opens `?view=reset` to set a new password), **Email me a sign-in
link** (magic link, existing accounts only; like the reset, the screen never says whether an
address has an account), show/hide password, and **Stay signed in** (off: the
login lasts only for the browser tab). Errors say what went wrong: wrong password, too many tries,
no connection, link expired. Two Supabase settings make the mail links work
(Authentication → URL Configuration): Site URL `https://dmatters.org`, Redirect URLs
`https://dmatters.org/**`. Supabase's built-in mail only reaches the project team's addresses and
a few mails an hour; real participants need a custom SMTP sender (Authentication → Emails → SMTP).
**Not yet set or tested on the real project** (as of 04.11.2026): the two URL settings, custom SMTP, and a
real reset or sign-in mail; everything above was tested only against `tools/mock-supabase.mjs`, which serves the reset and sign-in-link flows locally; `GET /__mail` shows the
mails it would have sent, with their links.

### Rehearsing

`?session=probe&host=1` is a scratch session pointing at the same pack. Use it
to try the flow with real phones without leaving test names on a real
session's leaderboard.

## Home Screen app (web app)

Stage 1 of the DM app (pick C, Rafa 05.12.2026; plan in the concept folder). Participants can keep
**My DM** as an icon on the Home Screen; nothing to download, no App Store.

- `manifest.webmanifest`: name «Democracy Matters», «My DM» under the icon, opens `?view=start`
  (`src/webapp.js`: on a session day that session's join screen, the same address as the beamer QR;
  any other day My DM). Drafts and undated rehearsals never count.
- Icons: the ballot box on the dark ground (`docs/design-tokens.md`, drawings in `src/mark/`), `assets/app/`,
  rendered by `npm run app-icons` (needs Playwright, see `tools/render-app-icons.mjs`).
- `sw.js`, the offline shell: keeps the page, the install file, the icons and the packs, network
  first, so the icon opens on a flaky room Wi-Fi and replays and the daily lesson work offline.
  It **never** touches the database (REST, auth, functions), other sites or any other file here, so
  no name, answer or star is stored by it. The live quiz needs the network as before.
- My DM shows one line on phones: iPhone Safari «Share, then Add to Home Screen»; Android an **Add**
  button. Hidden once opened from the icon or dismissed (`dmq_apphint_off`).
- On iPhone a Home Screen app keeps its own storage, apart from Safari: stars collected while signed
  out stay in Safari. My DM already asks signed-out people to sign in («your stars on every device»).
- Tests: `npm test` (`tools/test-web-app.mjs`), in CI.

## Daily lesson

`?view=daily` (also the **Daily lesson 🔥** card in the session picker) is a solo learning mode:
three questions a day, no timer, no points, the explanation after every answer. Finishing the
lesson keeps the **streak** alive (a missed day restarts it at 1); the total days done climb the
**title ladder**: Zaungast (0) · Stimmbürger:in (3) · Gemeinderat (7) · Grossrat (21) ·
Nationalrat (60) · Ständerat (120) · Bundesrat (365). A missed day never costs a title.

- The three come from every listed (non-draft) session's pack, each pack once, in one fixed
  order walked three a day: same date, same three on every device, and the whole pool comes
  round before anything repeats. A new pack joins the pool on its own.
- Stored per device (`dmq_daily` in localStorage); nothing goes to Supabase yet.
- **Practise again** replays today's three without counting.
- Logic: `src/daily.js` (injected by the build), tests: `npm test` (CI runs them).

## Adding a session

No rebuild needed — packs are fetched at runtime.

1. Add `packs/<id>.json`.
2. Add a line to `packs/sessions.json` pointing at it. `pillar` (`civics`,
   `comm` or `action`) decides which pillar the session's star counts
   toward — without it there is no star to claim. `date` is optional
   (ISO `YYYY-MM-DD`); the start page shows the session with the next date
   (today or later) big, everything else below, newest first. Null shows as
   «date not on record». Optional for the start page visitors see without signing in:
   `time` (`"15:00"`, Zurich), `room` (`"C2"`), `cases` (per language, e.g. «Brazil · Serbia · USA»), `question` (per language, the band line under the title)
   and `minutes` (calendar entry length, default 30; as on the Impact Hub page).
   A session that runs again keeps its one line (one quiz, one star QR): `date` is the next run,
   `held` lists the earlier dates (`["2026-12-04"]`). Each of them stays among the past sessions
   and opens that day's page (`?view=session&id=<id>&run=<date>`).
   `url` is the session's Impact Hub event page (date, time, room, sign-up): the start page, My DM and
   the session page link to it.
   Confirmed dates that have no topic yet go into `packs/dates.json` with the `url` of their Impact
   Hub page (they show under «Coming up» and drop out once a session takes the date). Without a
   confirmed date the start page says «Date to follow»; the usual first Friday is never shown as a date.
   **Daily check** (`.github/workflows/next-session.yml`, `tools/check-next-session.mjs`): once a day and
   after each publish it compares date, time and room on dmatters.org and in the calendar file with the
   Impact Hub page in `url`. It goes red with one sentence when they differ, when that page is gone, or
   when no next session is entered 14 days before the usual first Friday. It never changes the site.
3. Optional, for the start page and the Moderator kit: `npm run thumbs -- <id>`
   (first four slides as `assets/thumbs/<id>-<n>.jpg`; needs Playwright, see
   `tools/render-thumbs.mjs`) `npm run build` also turns `docs/runbook-<id>.md` into the
   moderators' step-by-step page `content/guide-<id>.html`.

The tagline and the bottom line on the session page are read from the session's
take-home page (`content/<id>.html`: the `.sub` line and the first `.postit`),
so they are written only once.

Pack schema:

```json
{
  "id": "my-topic",
  "title": { "en": "…", "de": "…" },
  "timer_ms": 20000,
  "questions": [
    {
      "id": "q1",
      "img": null,
      "q":  { "en": "…", "de": "…" },
      "o":  { "en": ["…", "…"], "de": ["…", "…"] },
      "correct": 1,
      "explanation": { "en": "…", "de": "…" },
      "sure": true
    }
  ]
}
```

- 2–4 options per question; A/B is fine. `correct` is the index into the
  **unshuffled** array. In live mode the displayed order is shuffled but
  identical on every device (seeded from the session and question id), so the
  beamer's "A" is everyone's "A". Solo mode shuffles per device.
- `explanation` is shown after the reveal — the Learning Loop "Check" beat.
- `img` is an optional relative path; `null` for none.
- `timer_ms` defaults to 20000.
- `sure` is an authoring flag ("we have checked this fact"). It carries over
  from the wedding pack schema and the app does not read it.
- Languages: `en`, `de`, `fr`, `it` — the four the slide decks speak. A missing
  language falls back to `en`, so a pack can ship in two languages and gain the
  rest later.

## Backend: one project, two schemas, never crossed

Since 18.09.2026 the Supabase project `bvglvdcndhqrvpnghrkp` also hosts the noeggi-kahoot
wedding quiz (the free plan allows two active projects). Each app has its own schema:

| | DM quiz | Wedding quiz |
|---|---|---|
| Schema | `dm` (tables and functions `dm_*`; `public` until migration 006 has run) | `noeggi` (`scores`, `players`, `feedback`, `bonus`, `player_*`, `feedback_list`) |
| Roles | `anon`: join, answer, claim, and the narrow `dm_*` functions; logged-in admins (`dm_admins`) read everything | `anon` only, exactly what the quiz uses; `authenticated` has no access to `noeggi` |
| Auth | email + password (My DM); admin = row in `dm_admins` | not used |
| Storage | none | none |

- Each app selects its schema per request with a profile header (`Accept-Profile` on reads,
  `Content-Profile` on writes and rpc): DM `dm`, the quiz `noeggi`. In DM every REST call goes
  through `rest()` in `src/template.html` (the schema comes from `supabaseSchema` in
  `src/config.json`); the admin page, `tools/seed-demo.mjs`, the keep-alive workflow and the
  `delete-account` function (`db: { schema: "dm" }`) do the same.
- **Before migration 006** the project does not expose `dm` yet. PostgREST answers 406 PGRST106
  and DM repeats the call without the header, against `public`, retrying `dm` once a minute. So
  the client ships first; the move itself is `docs/supabase-migration-006-dm-schema.sql` plus
  adding `dm` to the Data API's exposed schemas (undo: `docs/supabase-migration-006-rollback.sql`).
- **Never cross:** CI runs `tools/check-schema.sh`, which fails if DM's code references
  `noeggi.…`, names any schema but `dm` in a profile header, calls `/rest/v1/` outside its
  wrapper, or calls the quiz's tables or functions, and if a migration after 005 puts DM
  objects back in `public`. The quiz's repo has the mirror check.
- **Tests:** `node tools/test-dm-schema.mjs` runs 001–006, the rollback and 006 again on PGlite
  with Supabase's roles and replays the app's reads and writes as anon, a user and the admin;
  `node tools/test-client-schema.mjs` opens the built app in headless Chrome against the mock
  before and after the move. Both run in CI.
- **Session QR:** `node tools/test-qr-join.mjs` scans `?session=<id>` with a fresh phone in
  headless Chrome for every session and language: it must land on «name → join» when no host
  has opened the session yet, when last time's game is done and when an old claim window is
  left over, wait in the lobby, and be on the roster once the host opens the round.
  `&view=mydm` must still open the star passport and `&host=1` the beamer. Runs in CI.
- Auth is shared per project: DM accounts mean nothing to the quiz. An app that needs logins
  gates them with its own membership table, as DM does with `dm_admins`.

## Adding a topic

One command scaffolds a whole Special Topic; the skill `.claude/skills/dm-topic` writes its content.

```bash
npm run new-topic -- <id> --pillar civics --title "Deutscher Titel"
```

1. **Drop the raw material** (PDFs, notes, links) in `topics/<id>/source/` — not in `~/Claude`,
   whose sync does not know DM. The folder is gitignored: the Pages site is public.
   Fill the brief in `topics/<id>/README.md`.
2. The scaffold creates, from `gewaltenteilung-ch` as the template: `packs/<id>.json` (3 placeholder
   questions), `slides/<id>.html`, `slides/topic-card-<id>.html`, `content/<id>.html`,
   `content/regie-<id>.html`, `docs/runbook-<id>.md` (5/10/5/5), and a `packs/sessions.json`
   line with `"draft": true` — reachable at `?session=<id>`, hidden in the picker.
   Every copied file carries a SCAFFOLD line and the golden topic's text until it is rewritten.
3. **Write the content** (DE first; other languages only when asked). Each question needs
   `explanation` (the Check beat), `unique` (why every other option is wrong) and `sure: true`.
4. `npm run render-topic -- <id>` renders deck and topic card to PDF per language and records a
   stamp; **look at every page**.
5. `npm run check-topic -- <id>` must pass; then remove `"draft": true`.

`check-topic` enforces what the git log learned the hard way: no second defensible answer (52598c5),
complete i18n dictionaries (0f9587a, via `tools/check-i18n.py`), no PDF older than its slides
(54f47e8, 4944325), QR codes and the timer alive on the deck in a real browser (9c77b9f), no ß, and
no scaffold line or golden-topic text left. CI runs `npm run check-topic -- --all`, which skips
drafts (it lists them) and also checks the admin page below.

## Moderator kit and admin view

Since concept A (04.12.2026) every page carries the same bar: «Democracy Matters» (home), the one
language switch, and «Sign in» or the account button «Name · n ★» (name, password, **People** for
admins, sign out, delete). Moderators sign in with an account in `dm_admins`, open a session, and the
**Run this session** card sits on top: 1 · Before (slips or topic card, step-by-step guide),
2 · During (Present ▶; «Award the star» only for a deck without the take-away button),
3 · After (Stars & people), and **All material** behind one tap (topic card, slides PDF, guide,
games, run sheet + QR, big-screen quiz, quiz as player, rehearsal quiz, copy the slides link).
Its labels follow the bar's language, and so does the material where that language exists.
It hides the card from everyone else, but the files themselves stay public URLs, as before.
The admin page below stays for **Stars & people** (People in the account menu) and for `check-topic`.

https://tigerraph.github.io/dm-quiz/content/admin.html follows the moderator's journey, desktop and
phone. Per topic: one **Slides** button (EN by default, language dropdown) and **Copy link** to hand
the slides to a moderator; **Topic materials** (games and exercises, and the take-home page for
participants); a collapsed **Support material** block (topic card, slides PDF, beamer and player
links, which the slides already carry); and a QR that opens the Regie page on the host's phone.
The runbook (`docs/runbook-<id>.md`) is rendered to `content/guide-<id>.html` by every build and linked from the Moderator kit.
It is built from `packs/sessions.json` at runtime, so a new topic appears on its own, marked
«Draft». A game or exercise is registered on its topic's line:
`"practice": [{"file": "zettel-elections.html", "title": {"de": …, "en": …}, "what": {"en": …}, "pdf": "zettel-elections"}]`
(file under `content/`; `what` is the optional one-line description). `check-topic` opens the page
in Chrome once per language and fails if a topic is missing, a link points at a missing file, or a
QR does not open that topic's Regie page.

**Stars & people** appear on the admin page only for an admin: someone logged in to My DM whose
account is in `dm_admins`; the Moderator kit links to it («Stars & people»). Names are readable only with
an admin's token (`docs/supabase-migration-005.sql`); the live game and the passport read through
narrow functions (`dm_roster`, `dm_round_answers`, `dm_session_stars`, `dm_stars_for_tokens`,
`dm_rescue_tokens`) and fall back to the old table reads while the migration has not run.
`node tools/mock-supabase.mjs` serves the post-migration rules (006: DM in `dm`); `--legacy` the ones
before 005, `--schemas public,noeggi --tables-in public` the ones before 006.

## Testing

- **Audio off when testing** (Rafa, 18.09.2026: a test round of the wedding quiz played music on
  his machine). Before opening the app in any browser an agent drives, set
  `localStorage.setItem("dmq_sound", "false")` (or press 🔊 first), and close every test tab when
  done, host and player alike. `npm run check-topic` runs headless Chrome and is silent.

## Build

```bash
npm run build
```

`build.mjs` injects the Poppins subsets, the vendored QR library, the audio
engine and `src/config.json` into `src/template.html` and writes `index.html`
at the repo root, which is what GitHub Pages serves. **Commit the rebuilt
`index.html`** — CI fails the build if it has drifted from `src/`.

Edit `src/template.html`, never `index.html`.

## Supabase

Four insert-only tables — `dm_players` (who is in the room), `dm_answers`
(one row per answer per round), `dm_state` (which question the host has up)
and `dm_kicks` (players the host removed). The SQL, including the RLS policies
and a note on the trust model, is in [`docs/supabase.sql`](docs/supabase.sql).

An existing project created before 2026-08-26 needs
[`docs/supabase-migration-002.sql`](docs/supabase-migration-002.sql), which
adds rounds and `dm_kicks`.

Put the project URL and the **anon/public** key in `src/config.json` and
rebuild. Both are public by design — they ship in the client. The database
password and the `service_role` key must never go in this repo.

With no config the app runs in solo mode.

### Developing without a Supabase project

```bash
npm run mock
```

serves the repo and fakes the three tables in memory. Point `src/config.json`
at `http://localhost:4173` with any non-empty key, rebuild, and the full live
mode works locally. See [`tools/mock-supabase.mjs`](tools/mock-supabase.mjs).

### Keep-alive

Free-tier projects pause after ~7 days of no API traffic and DM meets about
monthly. `.github/workflows/keep-alive.yml` pings the REST API twice a week.
It needs two repo secrets: `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

## Layout

```
src/template.html    the app — edit this
src/webapp.js        Home Screen start + hint logic (web app)
sw.js                offline shell: page, icons, packs; never the database
manifest.webmanifest the Home Screen install file
src/audio.js         synthesized audio engine, carried over unchanged
src/config.json      Supabase URL + anon key
build.mjs            template + fonts + qrcode + audio + config -> index.html
packs/               session registry and topic packs, fetched at runtime
tools/               mock Supabase for local development
vendor/              qrcode-generator (MIT)
assets/fonts/        Poppins woff2 subsets (SIL OFL)
index.html           build output, committed, served by Pages
```
