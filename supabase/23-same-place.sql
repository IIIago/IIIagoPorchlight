-- =========================================================
-- PORCHLIGHT: 23 - IN THE SAME HOUSE = YOU SEE EACH OTHER (2026-12-19)
-- Run this AFTER 07, 11 and 19, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe.
--
-- Every house has a private live channel, "home:<owner id>" (file 11). Only the owner's FRIENDS
-- could join it; the street's neighbors used the street's channel. So a neighbor and a friend from
-- another street, in the same living room, were in two different channels: they didn't see each other.
-- Now everybody who can visit a house can join its channel.
--
-- SECURITY: who can join = who could already visit:
--   - the owner, their friends, and the people of their street (same_street, file 07)
--   - guests of that street: friends of someone who lives there, not removed by the host (file 19)
--   A channel only carries "where is each character": names and looks are asked to the server, and
--   the game checks every message (live.js). Strangers are still refused.
-- =========================================================

create or replace function public.can_join_home(live_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare home_owner uuid; owner_street text;
begin
  if auth.uid() is null or live_topic !~ '^home:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return false; end if;
  home_owner := substr(live_topic, 6)::uuid;
  if home_owner = auth.uid() or public.same_street(home_owner) then return true; end if;   -- (same_street = a friend OR a neighbor)
  select p.street into owner_street from public.profiles p where p.user_id = home_owner;
  return owner_street is not null and public.is_street_guest(owner_street);
end $$;
revoke execute on function public.can_join_home(text) from public, anon;
grant execute on function public.can_join_home(text) to authenticated;
