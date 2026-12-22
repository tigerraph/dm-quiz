#!/usr/bin/env node
/*
 * Proves migration 006 (DM from «public» into «dm») and its rollback on a real
 * Postgres (PGlite) set up like a Supabase project: anon / authenticated /
 * service_role, auth.users and auth.uid(), Supabase's default grants on public,
 * and a stand-in for the wedding quiz's schema «noeggi».
 *
 *   npm i --no-save @electric-sql/pglite@0.3 && node tools/test-dm-schema.mjs
 *
 * Steps: docs/supabase.sql + 004 + 005 with data → 006 → 006 again → rollback →
 * 006 again. After each, the script's own ✅/❌ table must be all ✅, and the
 * app's reads and writes are replayed as anon, a logged-in non-admin and the
 * admin, the way PostgREST would run them.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const sql = f => readFileSync(join(ROOT, "docs", f), "utf8");
const ADMIN = "11111111-1111-1111-1111-111111111111";
const USER  = "22222222-2222-2222-2222-222222222222";

let bad = 0;
const ok = (cond, what) => { console.log(`${cond ? "✓" : "✗"} ${what}`); if (!cond) bad++; };

const db = new PGlite();

// ---------------------------------------------------- a Supabase-like project
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, not_after timestamptz);
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  insert into auth.users values ('${ADMIN}', 'admin@example.org'), ('${USER}', 'someone@example.org');

  -- the wedding quiz, as migrated on 18.09.: must come out untouched
  create schema noeggi;
  create table noeggi.scores (id serial primary key, name text, score int);
  insert into noeggi.scores (name, score) values ('Gast', 984), ('Gast 2', 700);
`);

await db.exec(sql("supabase.sql"));
await db.exec(sql("supabase-migration-004.sql"));
await db.exec(sql("supabase-migration-005.sql").replace("__ADMIN_EMAIL__", "admin@example.org"));

await db.exec(`
  insert into dm_players (session, token, name, round, fp) values
    ('s1','t1','Anna',0,'fpA'), ('s1','t2','Ben',0,'fpB'), ('s2','t3','Cleo',1,null);
  insert into dm_answers (session, token, name, round, q_index, choice, correct, points) values
    ('s1','t1','Anna',0,0,1,true,900), ('s1','t2','Ben',0,0,2,false,0);
  insert into dm_state (session, phase, q_index, round) values ('s1','lobby',-1,0), ('s1','question',0,0);
  insert into dm_kicks (session, token) values ('s1','t9');
  insert into dm_stars (token, name, pillar, session, topic, source) values
    ('t1','Anna','civics','s1','Gewaltenteilung','claim'), ('t3','Cleo','comm',null,'Manual','manual');
  insert into dm_token_links (token_a, token_b, method) values ('dev1','t1','device');
  insert into dm_identities (user_id, token) values ('${USER}','dev1');
`);

// ------------------------------------------------------------------ helpers
const lastTable = res => res[res.length - 1].rows;
async function runChecks(file, label, transform = s => s) {
  const rows = lastTable(await db.exec(transform(sql(file))));
  const failed = rows.filter(r => r[" "] !== "✅");
  ok(rows.length > 0 && failed.length === 0,
    `${label}: ${rows.length - failed.length}/${rows.length} ✅`
    + (failed.length ? "  ✗ " + failed.map(r => `${r.check_name} (${r.detail})`).join("; ") : ""));
}
// run a statement as a role, the way PostgREST does (role + jwt claims, one transaction)
const alive = {};   // the sign-in each person's token belongs to
async function as(role, sub, q, params = []) {
  return db.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`,
      [JSON.stringify(sub ? { role, sub, session_id: alive[sub] } : { role })]);
    await tx.exec(`set local role ${role}`);
    return (await tx.query(q, params)).rows;
  });
}
const fails = async fn => { try { await fn(); return false; } catch { return true; } };
const count = async (role, sub, q) => Number((await as(role, sub, `select count(*)::int n from (${q}) x`))[0].n);

async function appWorks(S, label) {
  // what the live game, the passport and the admin page do (src/template.html, content/admin.html)
  ok(await count("anon", null, `select * from ${S}.dm_state where session = 's1'`) === 2, `${label}: anon reads ${S}.dm_state`);
  ok(await count("anon", null, `select * from ${S}.dm_roster('s1', 0)`) >= 2, `${label}: anon ${S}.dm_roster`);
  ok(await count("anon", null, `select * from ${S}.dm_round_answers('s1', 0)`) === 2, `${label}: anon ${S}.dm_round_answers`);
  ok(await count("anon", null, `select * from ${S}.dm_session_stars('s1')`) === 1, `${label}: anon ${S}.dm_session_stars`);
  ok(await count("anon", null, `select * from ${S}.dm_stars_for_tokens(array['t1','t3'])`) === 2, `${label}: anon ${S}.dm_stars_for_tokens`);
  ok(await count("anon", null, `select * from ${S}.dm_rescue_tokens('Anna', 'fpA')`) === 1, `${label}: anon ${S}.dm_rescue_tokens`);
  ok(await count("anon", null, `select * from ${S}.dm_players`) === 0, `${label}: anon cannot list ${S}.dm_players`);
  ok(await count("anon", null, `select * from ${S}.dm_stars`) === 0, `${label}: anon cannot list ${S}.dm_stars`);
  ok(await count("authenticated", USER, `select * from ${S}.dm_players`) === 0, `${label}: non-admin cannot list ${S}.dm_players`);
  ok(await count("authenticated", USER, `select * from ${S}.dm_admins`) === 0, `${label}: non-admin sees no admin row`);
  ok(await count("authenticated", ADMIN, `select * from ${S}.dm_admins`) === 1, `${label}: admin sees own admin row`);
  ok(await count("authenticated", ADMIN, `select * from ${S}.dm_players`) >= 3, `${label}: admin lists ${S}.dm_players`);
  const tag = label.replace(/\W+/g, "");
  ok(!(await fails(() => as("anon", null,
    `insert into ${S}.dm_players (session, token, name, round) values ('s1', 'n-${tag}', 'Neu', 0)`))), `${label}: anon joins (insert ${S}.dm_players)`);
  ok(!(await fails(() => as("anon", null,
    `insert into ${S}.dm_stars (token, name, pillar, session, source) values ('n-${tag}', 'Neu', 'action', 's-${tag}', 'claim')`))), `${label}: anon claims a star`);
  ok(await fails(() => as("anon", null,
    `insert into ${S}.dm_stars (token, name, pillar, session, source) values ('x', 'X', 'action', null, 'manual')`)), `${label}: anon cannot add a manual star`);
  ok(!(await fails(() => as("authenticated", ADMIN,
    `insert into ${S}.dm_stars (token, name, pillar, session, source) values ('m-${tag}', 'M', 'civics', null, 'manual')`))), `${label}: admin adds a manual star`);
  ok(!(await fails(() => as("authenticated", USER,
    `insert into ${S}.dm_identities (user_id, token) values ('${USER}', 'd-${tag}')`))), `${label}: logged-in user links a device`);
  ok(await fails(() => as("anon", null, `update ${S}.dm_state set phase = 'x'`))
     || await count("anon", null, `select * from ${S}.dm_state where phase = 'x'`) === 0, `${label}: anon cannot rewrite dm_state`);
  // service_role (delete-account edge function)
  ok(!(await fails(() => as("service_role", null, `delete from ${S}.dm_identities where token = 'd-${tag}'`))), `${label}: service_role deletes identity links`);
  const other = S === "dm" ? "public" : "dm";
  const left = (await db.query(`select count(*)::int n from pg_tables where schemaname = $1 and tablename like 'dm\\_%'`, [other])).rows[0].n;
  ok(left === 0, `${label}: no DM table in ${other}`);
  ok((await db.query(`select count(*)::int n from noeggi.scores`)).rows[0].n === 2, `${label}: noeggi.scores untouched`);
}

// ---------------------------------------------------------------- the runs
await appWorks("public", "before 006");
await runChecks("supabase-migration-006-dm-schema.sql", "006");
await appWorks("dm", "after 006");
await runChecks("supabase-migration-006-dm-schema.sql", "006 run again");
await appWorks("dm", "after 006 again");
ok(await fails(() => as("anon", null, `select * from public.dm_state`)), "after 006: public.dm_state is gone");
await runChecks("supabase-migration-006-rollback.sql", "rollback");
await appWorks("public", "after rollback");
await runChecks("supabase-migration-006-rollback.sql", "rollback run again");
await runChecks("supabase-migration-006-dm-schema.sql", "006 after rollback");
await appWorks("dm", "after 006 (third time)");

// 007: one star per device per session per DAY (Rafa, 04.12.2026)
for (const run of ["007", "007 run again"]) {
  await db.exec(sql("supabase-migration-007-star-per-sitting.sql"));
  const tag = run.replace(/\W+/g, "");
  const ins = d => as("anon", null, `insert into dm.dm_stars (token, name, pillar, session, source, awarded_on)
    values ('p-${tag}', 'P', 'comm', 'bypassing', 'claim', '${d}')`);
  ok(!(await fails(() => ins("2026-10-01"))), `${run}: a star at the 01.10. sitting`);
  ok(!(await fails(() => ins("2026-12-04"))), `${run}: the same device collects again at the 04.12. sitting`);
  ok(await fails(() => ins("2026-12-04")), `${run}: but only once per sitting`);
}
await db.exec(`delete from dm.dm_stars where token like 'p-%'`);
ok(!(await fails(() => db.exec(sql("supabase-migration-007-rollback.sql")))), "007 rollback runs");
await db.exec(sql("supabase-migration-007-star-per-sitting.sql"));

// 009: a sign-in that has ended opens nothing, at once (22.12.2026)
const signIn = async sub => { alive[sub] = (await db.query(`insert into auth.sessions (user_id) values ($1) returning id`, [sub])).rows[0].id; };
const signOut = sub => db.query(`delete from auth.sessions where user_id = $1`, [sub]);
const link = (sub, t) => as("authenticated", sub, `insert into dm.dm_identities (user_id, token) values ('${sub}', '${t}')`);
await signIn(ADMIN); await signIn(USER); await signOut(ADMIN); await signOut(USER);
ok(await count("authenticated", ADMIN, `select * from dm.dm_stars`) > 0, "before 009: an ended sign-in still sees every star (the gap)");
for (const run of ["009", "009 run again"]) {
  await db.exec(sql("supabase-migration-009-ended-sign-in.sql"));
  await signIn(ADMIN); await signIn(USER);
  await appWorks("dm", `after ${run}`);
  await signOut(ADMIN); await signOut(USER);
  for (const t of ["dm_stars", "dm_players", "dm_answers", "dm_admins"])
    ok(await count("authenticated", ADMIN, `select * from dm.${t}`) === 0, `${run}: sign-in ended → the moderator's token lists no ${t}`);
  ok(await fails(() => as("authenticated", ADMIN, `insert into dm.dm_stars (token, name, pillar, session, source) values ('e', 'E', 'civics', null, 'manual')`)), `${run}: … and adds no star`);
  ok(await fails(() => link(USER, "late")), `${run}: … and an ended sign-in links no phone`);
  await signIn(USER); alive[ADMIN] = alive[USER];
  ok(await count("authenticated", ADMIN, `select * from dm.dm_stars`) === 0, `${run}: somebody else's sign-in does not count`);
  await signIn(ADMIN); await db.query(`update auth.sessions set not_after = now() - interval '1 minute' where user_id = $1`, [ADMIN]);
  ok(await count("authenticated", ADMIN, `select * from dm.dm_stars`) === 0, `${run}: nor one past its end`);
}
await db.exec(sql("supabase-migration-009-rollback.sql"));
await signOut(ADMIN);
ok(await count("authenticated", ADMIN, `select * from dm.dm_stars`) > 0, "009 rollback: as before");
await db.exec(sql("supabase-migration-009-ended-sign-in.sql"));

// the copy, the counts and «which of our accounts is an empty second one» (docs/one-login-copy-and-count.sql)
await db.exec(`alter table auth.users add column if not exists encrypted_password text; alter table auth.users add column if not exists created_at timestamptz;
  update auth.users set created_at = '2026-09-01';`);
const parts = async () => (await db.exec(sql("one-login-copy-and-count.sql"))).filter(x => x.rows.length).map(x => x.rows);
const person = async (n, email, since) => { const id = `${n}`.repeat(8) + "-0000-0000-0000-000000000000"; await db.query(`insert into auth.users (id, email, created_at) values ($1, $2, $3)`, [id, email, since]); return id; };
// every sign-in links the phone (setAuth → linkDeviceToUser in src/template.html)
const signsInOn = (id, phone) => db.query(`insert into dm.dm_identities (user_id, token) values ($1, $2) on conflict do nothing`, [id, phone]);
const star = (phone, day) => db.query(`insert into dm.dm_stars (token, name, pillar, session, source, awarded_on) values ($1, 'R', 'comm', 'bypassing', 'claim', $2)`, [phone, day]);
const about = async email => (await parts())[1].find(x => x.email === email) || {};

// Rafa's two addresses: the older one with a star and the moderator right, then the company address on the same phone, too early
const old = await person(4, "private@example.net", "2026-09-18"), work = await person(5, "work@boomerangideas.com", "2026-12-22");
await db.query(`insert into dm.dm_admins (user_id) values ($1)`, [old]);
await signsInOn(old, "phone-1"); await star("phone-1", "2026-12-04"); await signsInOn(work, "phone-1");
let a = await about("work@boomerangideas.com"), o = await about("private@example.net");
ok(a.empty === true && Number(a.own_stars) === 0 && Number(a.also_on_older) === 1 && a.older_account === "private@example.net", "two addresses, one phone: the newer account is empty, its star is the older one's");
ok(o.empty === false && Number(o.own_stars) === 1 && o.moderator === true, "… and the older one, with the star and the right, is not");
await signsInOn(work, "phone-2");
ok((await about("work@boomerangideas.com")).empty === true, "a second phone linked at sign-in, no star on it: still empty");
await db.exec(`insert into dm.dm_token_links (token_a, token_b, method) values ('phone-2', 'phone-3', 'fingerprint')`); await star("phone-3", "2026-10-01");
a = await about("work@boomerangideas.com");
ok(a.empty === false && Number(a.own_stars) === 1, "a star only the newer account can see, also over a joined phone: NOT empty, so nothing is lost by deleting");
await signsInOn(old, "phone-2");
a = await about("work@boomerangideas.com"); o = await about("private@example.net");
ok(a.empty === true && Number(o.own_stars) === 2, "the older address signs in on that phone: it holds both stars, the newer account is empty");
const lone = await person(6, "new@boomerang.ai", "2026-12-23"); await signsInOn(lone, "phone-9"); await star("phone-9", "2026-12-04");
ok((await about("new@boomerang.ai")).empty === false, "a colleague's only account with a star is never called empty");

// deleting the empty one, as the delete-account function does it: links, then the account
const starRows = async () => Number((await db.query(`select count(*)::int n from dm.dm_stars`)).rows[0].n), had = await starRows();
await db.query(`delete from dm.dm_identities where user_id = $1`, [work]); await db.query(`delete from auth.users where id = $1`, [work]);
o = await about("private@example.net");
ok(await starRows() === had && Number(o.own_stars) === 2 && o.moderator === true, "the empty account deleted: every star and the moderator right are still on the older one");

let [counts] = await parts();
ok(counts.length === 4 && counts.filter(x => !x.nothing_lost).every(x => ["accounts", "linked phones"].includes(x.what)), "count: no star and no moderator lost");
await db.exec(`delete from dm.dm_admins`);
[counts] = await parts();
ok(counts.find(x => x.what === "moderators").nothing_lost === false, "count: a lost moderator is noticed");

// guard: 005 missing → 006 refuses, moves nothing
const fresh = new PGlite();
await fresh.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema auth; create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
await fresh.exec(sql("supabase.sql"));
let msg = "";
try { await fresh.exec(sql("supabase-migration-006-dm-schema.sql")); } catch (e) { msg = e.message; }
ok(/run docs\/supabase-migration-005\.sql first/.test(msg), "without 005: 006 stops with «run 005 first»");
ok((await fresh.query(`select count(*)::int n from pg_tables where schemaname='public' and tablename like 'dm\\_%'`)).rows[0].n === 4,
   "without 005: nothing moved");

console.log(bad ? `\n${bad} check(s) failed.` : "\nAll schema-migration checks pass.");
process.exit(bad ? 1 : 0);
