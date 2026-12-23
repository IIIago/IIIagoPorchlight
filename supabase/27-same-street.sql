-- =========================================================
-- PORCHLIGHT: 27 - ONE STREET, THE SAME FOR EVERYBODY (2026-12-23)
-- Run this AFTER 26, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe. The game also works before you run it (with less precise places).
--
-- Friends' feedback: "each player has their own version of the neighborhood". Your house was always
-- drawn in the same place on YOUR map, so your neighbor saw you somewhere else.
--   1. Every player gets a LOT that the server keeps: "I live in front of Ana" is true on every map.
--   2. A visitor sees the street's REAL projects (its park as it is now), not one friend's copy.
--   3. LOCAL CHAT: people in the same house or park read each other, whatever street they live on.
--
-- SECURITY:
--   - Nobody can choose or write a lot: a trigger gives it when you move in.
--   - The local chat uses the same doors as the live channels (can_join_home, can_join_park): only
--     who may visit a place can read or write there. The name comes from the server, never from the
--     browser, so nobody can speak as somebody else. Same limits as the other channels.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Lots. 0-4 = the top row, 5-9 = the bottom row. 0 is Ana's, always.
-- ---------------------------------------------------------
alter table public.profiles add column if not exists lot int;

-- The first free lot of a street. The order is the game's LOT_ORDER (real-neighbors.js):
-- the middle one first, then the made-up neighbors who play the least.
create or replace function public.free_lot(street_code text, for_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select l.lot from unnest(array[2, 8, 7, 5, 3, 6, 1, 4, 9]) with ordinality as l(lot, n)
  where not exists (select 1 from public.profiles p where p.street = street_code and p.user_id <> for_user and p.lot = l.lot)
  order by l.n limit 1
$$;

-- Moving in = a lot. Moving out = no lot. Staying = the same one.
-- (join_street locks the street's row first, so two people never get the same lot)
create or replace function public.give_lot() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.street is null then new.lot := null;
  elsif tg_op = 'INSERT' or new.street is distinct from old.street or new.lot is null then
    new.lot := public.free_lot(new.street, new.user_id);
  end if;
  return new;
end $$;
drop trigger if exists give_lot on public.profiles;
create trigger give_lot before insert or update of street on public.profiles
  for each row execute function public.give_lot();

-- Who already lives on a street: the first to move in chooses first
do $$
declare who record;
begin
  for who in select p.user_id, p.street from public.profiles p where p.street is not null and p.lot is null order by p.joined_at loop
    update public.profiles set lot = public.free_lot(who.street, who.user_id) where user_id = who.user_id;
  end loop;
end $$;

-- ---------------------------------------------------------
-- 2. What everybody sees: lots, projects, and how old the street is
--    (born: the made-up neighbors' houses grow with it, the same on every map)
-- ---------------------------------------------------------
-- (replaces the one in 19: the same, plus "born")
create or replace function public.street_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'host', public.street_host(public.my_street()),
    'name', (select s.name from public.streets s where s.code = public.my_street()),
    'visit_id', (select s.visit_id from public.streets s where s.code = public.my_street()),
    'born', (select s.created_at from public.streets s where s.code = public.my_street()),
    'removed', case when public.street_host(public.my_street()) = auth.uid() then coalesce((
      select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', left(p.snapshot ->> 'name', 20)) order by r.removed_at desc)
      from public.street_removed r left join public.profiles p on p.user_id = r.user_id
      where r.street = public.my_street()), '[]'::jsonb) else '[]'::jsonb end)
$$;

-- A friend's street (replaces the one in 19: the same, plus lots, progress and born)
create or replace function public.street_seen(street_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'visit_id', s.visit_id, 'name', s.name, 'host', public.street_host(s.code), 'born', s.created_at,
    'progress', coalesce((select sp.progress from public.street_projects sp where sp.street = s.code), '{}'::jsonb),
    'merry', exists (select 1 from public.park_builds b where b.street = s.code and b.thing = 'merry' and b.done_at is not null),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('user_id', h.user_id, 'lot', h.lot,
                 'snapshot', h.snapshot - 'rooms' - 'bio' - 'garden', 'updated_at', h.updated_at) order by h.joined_at), '[]'::jsonb)
               from (select * from public.profiles p where p.street = s.code order by p.joined_at limit 9) h))
  from public.streets s where s.code = street_code
$$;

create or replace function public.visit_street(friend uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare their_code text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not public.is_friend(friend) then raise exception 'Only friends can visit your street'; end if;
  select p.street into their_code from public.profiles p where p.user_id = friend;
  if their_code is null then raise exception 'Your friend doesn''t live on a street yet'; end if;
  if their_code = public.my_street() then raise exception 'You live on the same street'; end if;
  if not public.is_street_guest(their_code) then raise exception 'You can''t visit this street'; end if;
  return public.street_seen(their_code);
end $$;

-- Any street of the city (replaces the one in 26)
create or replace function public.visit_city_street(visit uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare their_code text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select s.code into their_code from public.streets s where s.visit_id = visit;
  if their_code is null then raise exception 'Couldn''t find that street. Try again later.'; end if;
  if their_code = public.my_street() then raise exception 'You live on the same street'; end if;
  if not public.is_street_guest(their_code) then raise exception 'You can''t visit this street'; end if;
  return public.street_seen(their_code);
end $$;

-- The city map (replaces the one in 26: the same, plus lots and born)
create or replace function public.city_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.city;
begin
  perform public.city_open();
  select * into c from public.city where id = 1;
  return jsonb_build_object(
    'built', c.built, 'project', c.project, 'given', c.given, 'npc_share', c.npc_share, 'stage_started', c.stage_started,
    'build', case when c.build_ends is not null then jsonb_build_object('started', c.build_started, 'ends', c.build_ends) end,
    'vote', case when c.vote_ends is not null then jsonb_build_object('ends', c.vote_ends,
      'options', (select coalesce(jsonb_agg(o.id), '[]'::jsonb) from public.city_options(c) o(id)),
      'mine', (select v.choice from public.city_votes v where v.user_id = me),
      'votes', coalesce((select jsonb_object_agg(x.choice, x.n) from (select v.choice, count(*) as n from public.city_votes v group by v.choice) x), '{}'::jsonb)) end,
    'mine', coalesce((select jsonb_build_object('points', h.points, 'stage_points', h.stage_points)
      from public.city_helpers h where h.user_id = me), '{"points": 0, "stage_points": 0}'::jsonb),
    'helpers', coalesce((select jsonb_agg(jsonb_build_object('id', h.user_id, 'points', h.points, 'name', left(p.snapshot ->> 'name', 20)) order by h.points desc)
      from (select * from public.city_helpers where points > 0 order by points desc limit 10) h
      left join public.profiles p on p.user_id = h.user_id), '[]'::jsonb),
    'thanks', (select count(*) from public.city_thank_yous t where t.user_id = me),
    'streets', coalesce((select jsonb_agg(jsonb_build_object(
        'slot', s.city_slot, 'born', s.created_at, 'visit_id', s.visit_id, 'name', s.name, 'mine', coalesce(s.code = public.my_street(), false),
        'host', (select left(h.snapshot ->> 'name', 20) from public.profiles h where h.user_id = public.street_host(s.code)),
        'friends', (select count(*) from public.profiles f where f.street = s.code and f.user_id <> me and public.is_friend(f.user_id)),
        'houses', (select jsonb_agg(coalesce(x.house, '{}'::jsonb) || jsonb_build_object('lot', x.lot)) from (select p.lot, p.snapshot -> 'house' as house from public.profiles p
                    where p.street = s.code order by p.joined_at limit 9) x)) order by s.city_slot)
      from public.streets s where s.city_slot is not null and exists (select 1 from public.profiles p where p.street = s.code)), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------
-- 3. Local chat: 'local:<id>', the id of a house's owner or of a park (like the live channels)
-- ---------------------------------------------------------
alter table public.chat_messages drop constraint if exists chat_messages_channel_check;
alter table public.chat_messages add constraint chat_messages_channel_check
  check (channel ~ '^(global|street:[A-Z0-9]{1,12}|local:[0-9a-f-]{36})$');

-- May I be in this place? (a house: 23, a park: 19)
create or replace function public.can_be_in(place uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.can_join_home('home:' || place), false) or coalesce(public.can_join_park('park:' || place), false)
$$;

create or replace function public.send_local_chat(place uuid, chat_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare body_clean text := trim(coalesce(chat_body, '')); my_name text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if char_length(body_clean) < 1 or char_length(body_clean) > 200 then raise exception 'Too long'; end if;
  if place is null or not public.can_be_in(place) then raise exception 'You can''t talk there'; end if;
  -- The same limits as send_chat (07), counted together: one message every 2 seconds, 20 a minute
  if exists (select 1 from public.chat_messages where from_user = auth.uid() and sent_at > now() - interval '2 seconds')
    or (select count(*) from public.chat_messages where from_user = auth.uid() and sent_at > now() - interval '1 minute') >= 20 then
    raise exception 'Slow down a little';
  end if;
  select coalesce(nullif(left(trim(p.snapshot->>'name'), 20), ''), 'Player') into my_name from public.profiles p where p.user_id = auth.uid();
  insert into public.chat_messages (channel, from_user, name, body) values ('local:' || place, auth.uid(), coalesce(my_name, 'Player'), body_clean);
  delete from public.chat_messages where sent_at < now() - interval '1 day';
end $$;

-- What was said here after message "after_id". Just arrived (0)? Only the last 2 minutes.
create or replace function public.recent_local_chat(place uuid, after_id bigint)
returns table (id bigint, from_user uuid, name text, body text, sent_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from (
    select m.id, m.from_user, m.name, m.body, m.sent_at from public.chat_messages m
    where m.channel = 'local:' || place and m.id > coalesce(after_id, 0) and public.can_be_in(place)
      and m.sent_at > now() - case when coalesce(after_id, 0) = 0 then interval '2 minutes' else interval '1 hour' end
    order by m.id desc limit 40
  ) newest order by 1
$$;

-- ---------------------------------------------------------
-- Who may call what: the helpers are only for the functions above
-- ---------------------------------------------------------
revoke execute on function public.free_lot(text, uuid), public.give_lot(), public.street_seen(text), public.can_be_in(uuid) from public, anon, authenticated;
revoke execute on function public.street_info(), public.visit_street(uuid), public.visit_city_street(uuid), public.city_state(),
  public.send_local_chat(uuid, text), public.recent_local_chat(uuid, bigint) from public, anon;
grant execute on function public.street_info(), public.visit_street(uuid), public.visit_city_street(uuid), public.city_state(),
  public.send_local_chat(uuid, text), public.recent_local_chat(uuid, bigint) to authenticated;
