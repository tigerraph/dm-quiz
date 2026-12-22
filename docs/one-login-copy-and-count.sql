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

-- part 3 · what our own addresses hold on DM. Somebody who signed in with a company address before the older address was on that login
-- has a second, empty account here: empty = true. Only such a one may be deleted («Delete my account», signed in with that address);
-- signing in again then opens the old account. The old account shows empty = false and must stay.
select u.email, u.created_at::date as since, h.linked_phones, h.stars, h.moderator, (h.linked_phones = 0 and h.stars = 0 and not h.moderator) as empty
  from auth.users u cross join lateral (
    select (select count(*) from dm.dm_identities i where i.user_id = u.id) as linked_phones,
           (select count(*) from dm.dm_stars s where s.token in (select i.token from dm.dm_identities i where i.user_id = u.id)) as stars,
           exists (select 1 from dm.dm_admins a where a.user_id = u.id) as moderator) h
 where lower(split_part(u.email, '@', 2)) in ('boomerangideas.com', 'boomerang.ai', 'boomresearch.com', 'day8.io') or h.moderator
 order by u.email;

-- way back for the old passwords (only if #44 is reverted): run this one line by hand
--   update auth.users u set encrypted_password = c.encrypted_password from dm_copy_onelogin.accounts c where c.id = u.id;
-- when all is well, about a month later: drop schema dm_copy_onelogin cascade;
