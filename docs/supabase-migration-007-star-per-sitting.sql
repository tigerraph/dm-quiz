-- ============================================================================
-- 007 · One star per session DATE (sitting), not one per topic for ever
-- Rafa, 04.12.2026 («Yes, like that»): someone who collected Bypassing on 01.10.
-- can collect again at the 04.12. sitting. Until now dm_stars had
-- unique (session, token), so a device that had a session's star could never get
-- it again; the app took the refusal (409) for «already collected».
-- Now: unique (session, token, awarded_on): one star per device per session per day.
-- Needs 006 (tables in schema «dm»). Safe to run twice. Rollback: 007-rollback.
-- Run once in the Supabase SQL editor (project bvglvdcndhqrvpnghrkp).
-- ============================================================================
do $$
declare c text;
begin
  if to_regclass('dm.dm_stars') is null then
    raise exception 'dm.dm_stars not found: run docs/supabase-migration-006-dm-schema.sql first';
  end if;
  -- drop the old unique (session, token), whatever Postgres named it
  for c in
    select con.conname from pg_constraint con
      join pg_class t on t.oid = con.conrelid
      join pg_namespace n on n.oid = t.relnamespace
     where n.nspname = 'dm' and t.relname = 'dm_stars' and con.contype = 'u'
       and (select array_agg(a.attname::text order by a.attname)
              from unnest(con.conkey) k join pg_attribute a on a.attrelid = t.oid and a.attnum = k)
           = array['session','token']
  loop
    execute format('alter table dm.dm_stars drop constraint %I', c);
  end loop;
  if not exists (select 1 from pg_constraint con join pg_class t on t.oid = con.conrelid
                  join pg_namespace n on n.oid = t.relnamespace
                 where n.nspname = 'dm' and con.conname = 'dm_stars_session_token_day_key') then
    alter table dm.dm_stars add constraint dm_stars_session_token_day_key unique (session, token, awarded_on);
  end if;
end $$;
