-- Rollback of 009: a token counts again until its hour is over, also after its sign-in has ended.
drop policy if exists "sign-in alive" on dm.dm_admins;
drop policy if exists "sign-in alive" on dm.dm_identities;
create or replace function dm.dm_is_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from dm.dm_admins where user_id = auth.uid())
$$;
drop function if exists dm.dm_signed_in();
