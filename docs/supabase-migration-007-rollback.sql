-- Rollback of 007: back to one star per session per device for ever.
-- Fails (and changes nothing) if a device already holds two stars of one session;
-- delete the later one first if a rollback is really wanted.
do $$
begin
  alter table dm.dm_stars drop constraint if exists dm_stars_session_token_day_key;
  if not exists (select 1 from pg_constraint con join pg_class t on t.oid = con.conrelid
                  join pg_namespace n on n.oid = t.relnamespace
                 where n.nspname = 'dm' and t.relname = 'dm_stars' and con.contype = 'u'
                   and con.conname = 'dm_stars_session_token_key') then
    alter table dm.dm_stars add constraint dm_stars_session_token_key unique (session, token);
  end if;
end $$;
