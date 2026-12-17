-- =========================================================
-- VISITS BETWEEN STREETS, AND DELETING ACCOUNTS SAFELY (2026-12-16)
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
-- It needs 02, 05 and 07 before. (Running it again is safe.)
--
-- 1. Every house gets its own private live channel, named "home:<owner's id>".
--    The owner and their FRIENDS can join it, so friends who live on different
--    streets see each other walk during a visit. (Neighbors of the same street
--    already do: 05-live.sql.)
-- 2. Deleting an account doesn't delete the street it made any more.
--    The other players keep living there.
--
-- SECURITY: the same rules as 05. The channel is private, the server checks who you
-- are, and live messages are only for show (never gold or items).
-- =========================================================

-- May I join this house's channel?
create or replace function public.can_join_home(live_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or live_topic !~ '^home:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return false; end if;
  return substr(live_topic, 6)::uuid = auth.uid() or public.is_friend(substr(live_topic, 6)::uuid);
end $$;
revoke execute on function public.can_join_home(text) from public, anon;
grant execute on function public.can_join_home(text) to authenticated;

drop policy if exists "friends can listen at home" on realtime.messages;
create policy "friends can listen at home" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('presence', 'broadcast')
    and public.can_join_home((select realtime.topic()))
  );

drop policy if exists "friends can talk at home" on realtime.messages;
create policy "friends can talk at home" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('presence', 'broadcast')
    and public.can_join_home((select realtime.topic()))
  );

-- Whoever made a street deletes their account: the street stays, with no maker.
-- (Its host is then the player who has lived there the longest: 10-street-moves.sql)
alter table public.streets alter column created_by drop not null;
alter table public.streets drop constraint if exists streets_created_by_fkey;
alter table public.streets add constraint streets_created_by_fkey
  foreign key (created_by) references auth.users (id) on delete set null;
