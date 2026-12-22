-- ============================================================================
-- Before and after the one login (22.12.2026): a copy of what must not get lost, and the counts
-- The one login does not move or rewrite any row; this is the proof and the safety net.
-- Run in the Supabase SQL editor of DM's project (bvglvdcndhqrvpnghrkp):
--   before the switch: the whole file. Afterwards: only part 2 again; every line must say true.
-- The copy lives in a schema nobody can read through the website. Safe to run twice: an existing copy is kept.
-- Right before #44 goes live, take a fresh copy too (accounts and stars may have come since). Put the first one aside, then run the
-- whole file again:   alter schema dm_copy_onelogin rename to dm_copy_onelogin_first;
-- ============================================================================
-- part 1 · the copy
create schema if not exists dm_copy_onelogin;
revoke all on schema dm_copy_onelogin from public;
create table if not exists dm_copy_onelogin.accounts      as select id, email, encrypted_password, created_at from auth.users;
create table if not exists dm_copy_onelogin.dm_stars      as select * from dm.dm_stars;
create table if not exists dm_copy_onelogin.dm_identities as select * from dm.dm_identities;
create table if not exists dm_copy_onelogin.dm_admins     as select * from dm.dm_admins;

-- part 2 · is everything still there? New rows since the copy are fine; a lost one is not.
select 'accounts' as what, (select count(*) from dm_copy_onelogin.accounts) as in_copy, (select count(*) from auth.users) as now,
       not exists (select 1 from dm_copy_onelogin.accounts c where not exists (select 1 from auth.users u where u.id = c.id and u.email is not distinct from c.email)) as nothing_lost
union all select 'stars', (select count(*) from dm_copy_onelogin.dm_stars), (select count(*) from dm.dm_stars),
       not exists (select 1 from dm_copy_onelogin.dm_stars c where not exists (select 1 from dm.dm_stars s where s.id = c.id and s.token = c.token))
union all select 'linked phones', (select count(*) from dm_copy_onelogin.dm_identities), (select count(*) from dm.dm_identities),
       not exists (select 1 from dm_copy_onelogin.dm_identities c where not exists (select 1 from dm.dm_identities i where i.user_id = c.user_id and i.token = c.token))
union all select 'moderators', (select count(*) from dm_copy_onelogin.dm_admins), (select count(*) from dm.dm_admins),
       not exists (select 1 from dm_copy_onelogin.dm_admins c where not exists (select 1 from dm.dm_admins a where a.user_id = c.user_id));

-- part 3 · is one of our own accounts on DM an empty second one? Somebody who signed in with a company address before the older address
-- was on that login has two accounts here, and the company address opens the newer one.
--   own_stars          stars only this account holds. A star an older account holds too (same phone) is counted there, not here:
--                      every sign-in links the phone, so a linked phone alone says nothing.
--   also_on_older      stars this account shows although an older one holds them; older_account says which. It must be the same person's:
--                      if a colleague once signed in on that phone, leave the account alone.
--   empty              no star of its own and no moderator right. Only such an account may be deleted («Delete my account», signed in with
--                      that address); signing in again then opens the older one. No star row is deleted by that, ever.
--   own_stars > 0 on the newer one: first sign in with the older address on the phone that holds them, then run this again.
with recursive who as (
  select u.id, u.email, u.created_at, exists (select 1 from dm.dm_admins a where a.user_id = u.id) as moderator from auth.users u
), sees (id, token) as (  -- the phones of an account and those joined to them, as DM's page follows them
  select i.user_id, i.token from dm.dm_identities i
  union
  select s.id, case when l.token_a = s.token then l.token_b else l.token_a end
    from sees s join dm.dm_token_links l on s.token in (l.token_a, l.token_b)
), stars as (
  select w.id, st.id as star,
         (select min(ow.email) from sees o join who ow on ow.id = o.id
           where o.token = st.token and o.id <> w.id and (ow.created_at, ow.id) < (w.created_at, w.id)) as older
    from who w join sees s on s.id = w.id join dm.dm_stars st on st.token = s.token
)
select w.email, w.created_at::date as since, w.moderator,
       (select count(distinct star) from stars where stars.id = w.id and older is null) as own_stars,
       (select count(distinct star) from stars where stars.id = w.id and older is not null) as also_on_older,
       (select string_agg(distinct older, ', ') from stars where stars.id = w.id) as older_account,
       not w.moderator and not exists (select 1 from stars where stars.id = w.id and older is null) as empty
  from who w
 where lower(split_part(w.email, '@', 2)) in ('boomerangideas.com', 'boomerang.ai', 'boomresearch.com', 'day8.io') or w.moderator
 order by w.created_at;

-- way back for the old passwords (only if #44 is reverted): run this one line by hand
--   update auth.users u set encrypted_password = c.encrypted_password from dm_copy_onelogin.accounts c where c.id = u.id;
-- when all is well, about a month later: drop schema dm_copy_onelogin cascade;
