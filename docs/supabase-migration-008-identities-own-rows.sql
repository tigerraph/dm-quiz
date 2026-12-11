-- ============================================================================
-- 008 · dm_identities: each account reads only its own device links
-- Security check 11.12.2026: since 004 the policy «anon read» on dm_identities
-- was `using (true)`, so anyone holding the anon key (it ships in the page) could
-- list every account id together with every device token it ever linked, and
-- through dm_stars_for_tokens see which stars belong to which account.
-- The app only ever reads its own rows (tokenClosure in src/template.html), and
-- since this change it reads them with the user's login, not the anon key.
-- After this migration:
--   * anon cannot select dm_identities at all
--   * a logged-in user selects only rows with user_id = auth.uid()
--   * inserts unchanged («auth insert», own user_id only); service_role
--     (delete-account edge function) unchanged.
-- Order: run this in the Supabase SQL editor (project bvglvdcndhqrvpnghrkp),
-- then merge the pull request that switches the read (a few minutes apart is
-- fine: during the gap a passport shows only the stars of its own devices).
-- Needs 006 (tables in schema «dm»). Safe to run twice. Rollback: 008-rollback.
-- ============================================================================
do $$
begin
  if to_regclass('dm.dm_identities') is null then
    raise exception 'dm.dm_identities not found: run docs/supabase-migration-006-dm-schema.sql first';
  end if;
end $$;

drop policy if exists "anon read" on dm.dm_identities;
drop policy if exists "own read"  on dm.dm_identities;
create policy "own read" on dm.dm_identities for select to authenticated
  using (user_id = auth.uid());
grant select on dm.dm_identities to authenticated;

-- checks: one ✅ or ❌ line each
select case when not exists (select 1 from pg_policies where schemaname = 'dm' and tablename = 'dm_identities'
                               and policyname = 'anon read')
            then '✅' else '❌' end || ' anon can no longer list dm_identities' as check
union all
select case when exists (select 1 from pg_policies where schemaname = 'dm' and tablename = 'dm_identities'
                           and policyname = 'own read' and 'authenticated' = any (roles))
            then '✅' else '❌' end || ' a logged-in user reads only their own links';
