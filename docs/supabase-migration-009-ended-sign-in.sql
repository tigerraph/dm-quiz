-- ============================================================================
-- 009 · A sign-in that has ended opens nothing any more, at once (22.12.2026, the one login)
-- Until now the database looked only at the signature of a token, and a token is good for an hour. So somebody whose sign-in was ended
-- (address removed from the login, signed out everywhere) kept the moderator's view until the hour was over.
-- Now: moderator rights, linked phones and the own admin row need the token's sign-in to be alive in auth.sessions.
-- Nobody is signed out by this; no row is changed. Needs 005 to 007; fits with and without 008 (#41, each account sees only its own phones). Safe to run twice. Rollback: 009-rollback.
-- Run once in the Supabase SQL editor (project bvglvdcndhqrvpnghrkp), BEFORE dmatters.org gets the one login.
-- ============================================================================
do $$
begin
  if to_regclass('dm.dm_admins') is null then
    raise exception 'dm.dm_admins not found: run docs/supabase-migration-006-dm-schema.sql first';
  end if;
  -- the function below reads this table with the rights of whoever runs this file; without them every moderator would be locked out
  perform id, user_id, not_after from auth.sessions limit 1;
end $$;

create or replace function dm.dm_signed_in() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.sessions s
                  where s.id = nullif(auth.jwt()->>'session_id', '')::uuid
                    and s.user_id = auth.uid()
                    and (s.not_after is null or s.not_after > now()))
$$;
revoke all on function dm.dm_signed_in() from public;
grant execute on function dm.dm_signed_in() to authenticated;

-- same name and id, so its grants and the policies that call it stay attached
create or replace function dm.dm_is_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select dm.dm_signed_in() and exists (select 1 from dm.dm_admins where user_id = auth.uid())
$$;

drop policy if exists "sign-in alive" on dm.dm_admins;
create policy "sign-in alive" on dm.dm_admins as restrictive for all to authenticated
  using (dm.dm_signed_in()) with check (dm.dm_signed_in());
drop policy if exists "sign-in alive" on dm.dm_identities;
create policy "sign-in alive" on dm.dm_identities as restrictive for all to authenticated
  using (dm.dm_signed_in()) with check (dm.dm_signed_in());
