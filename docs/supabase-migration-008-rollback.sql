-- Rollback of 008: back to «anon read» using (true) on dm_identities (the state
-- after 004). Only if the passport breaks and the app change cannot be fixed fast.
drop policy if exists "own read"  on dm.dm_identities;
drop policy if exists "anon read" on dm.dm_identities;
create policy "anon read" on dm.dm_identities for select to anon using (true);
