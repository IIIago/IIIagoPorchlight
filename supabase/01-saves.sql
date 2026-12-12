-- =========================================================
-- MULTIPLAYER M1 (2026-12-12): the cloud save
-- Paste this whole file in Supabase: SQL Editor -> New query -> Run.
-- It is safe to run again (it skips what already exists).
--
-- How the security works (Row Level Security, "RLS"):
--   The game's key is PUBLIC (anyone can read it in the browser).
--   That's fine, because the DATABASE checks every request:
--   a player can only read and write THEIR OWN save, nobody else's.
-- =========================================================

-- One row per player: their whole game, as JSON
create table if not exists public.saves (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  -- A save is about 5-50 KB. Refuse anything huge (someone filling our free space).
  constraint save_not_huge check (octet_length(data::text) < 500000)
);

-- Turn the security rules ON. Without a rule that allows it, everything is refused.
alter table public.saves enable row level security;

-- The rules: only YOUR row (auth.uid() = the signed-in player's id, checked by Supabase)
drop policy if exists "read own save" on public.saves;
create policy "read own save" on public.saves
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "create own save" on public.saves;
create policy "create own save" on public.saves
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "update own save" on public.saves;
create policy "update own save" on public.saves
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- (No delete rule: the game never deletes a save.)

-- Who may even try: signed-in players only. Visitors without an account get nothing.
revoke all on public.saves from anon;
grant select, insert, update on public.saves to authenticated;

-- "When was it saved" is written by the SERVER, so a player can't fake it
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before insert or update on public.saves
  for each row execute function public.touch_updated_at();

-- The server's clock. The game compares it with the device's clock,
-- so a wrong (or cheated) device clock can be noticed.
create or replace function public.server_now() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

grant execute on function public.server_now() to anon, authenticated;
