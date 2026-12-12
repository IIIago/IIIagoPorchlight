-- =========================================================
-- M5 "Together": live presence on your street (Supabase Realtime)
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
--
-- Each street has one private live channel, named "street:<CODE>".
-- Through it, friends who are playing RIGHT NOW share:
--   - presence: who is online and where (their yard, a room...)
--   - broadcast: where their character walks, and emotes
--
-- SECURITY:
--   - The channel is PRIVATE: Realtime asks these rules before letting
--     anyone listen or send. Only players whose profile is on that street
--     (public.my_street(), from 02-streets.sql) get in. Guessing a code
--     and joining from outside does nothing.
--   - Also turn OFF "Allow public access" in Realtime > Settings, so
--     every channel must be private.
--   - Live messages are only for SHOW (characters, emotes, "online now").
--     The game never gives gold or items because of a live message,
--     because a player can send anything through their own browser.
-- =========================================================

-- Listening (receiving presence and broadcasts)
drop policy if exists "street members can listen" on realtime.messages;
create policy "street members can listen" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('presence', 'broadcast')
    and (select realtime.topic()) = 'street:' || (select public.my_street())
  );

-- Sending (tracking your presence, broadcasting your moves)
drop policy if exists "street members can talk" on realtime.messages;
create policy "street members can talk" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('presence', 'broadcast')
    and (select realtime.topic()) = 'street:' || (select public.my_street())
  );
