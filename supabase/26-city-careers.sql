-- =========================================================
-- PORCHLIGHT: 26 - ONE SHARED CITY, ITS BUILDINGS, AND CAREERS (2026-12-21)
-- Run this AFTER 02, 07, 10, 18, 19, 20 and 23, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe (nothing that was built or given is lost).
-- If you ever run 10-street-moves.sql or 19-helpers-street-visits.sql again, run this one again after.
--
-- 1. ONE CITY. Every street is in the same city, Maple Bay, with room for 10 streets. Each street gets
--    a place on the map (city_slot, 0 to 9). An 11th? "The city is full". A street where nobody lives
--    any more gives its place back.
-- 2. VISITS. Everybody in the city can look at every street from outside and walk in its park.
-- 3. THE CITY'S BUILDINGS. Everybody votes for the next one, gives materials to one pot, waits some
--    days while it's built, and it opens for everybody. The first is cheap, each one costs more.
--    The vote for the NEXT one is open while one is being built, so there's always something to do.
-- 4. CAREERS. Once a day, someone with a career can help a friend or a neighbor (career_help).
--
-- There is no clock on the server: whoever asks first after a time is up moves things on (city_advance).
-- The NUMBERS in city_rules() must be the same as RULES.cityProject and RULES.cityBuildings in game-rules.js.
--
-- SECURITY:
--   - The tables are closed. Only the functions below touch them.
--   - A street's invite CODE is never sent to someone who doesn't live there (it's the key to move in).
--   - Visitors see houses from OUTSIDE: no rooms, no "About me", no garden. Someone the host removed
--     can't visit. Going INTO a house is still only for friends and neighbors.
--   - HONEST LIMIT: materials and career levels live in each browser, so a cheater could give wood they
--     don't have, or help with a career they didn't study. The worst: the city grows faster, or a
--     neighbor gets a small gift (once a day).
-- =========================================================

-- ---------------------------------------------------------
-- 1. Ten places for streets
-- ---------------------------------------------------------
alter table public.streets add column if not exists city_slot int check (city_slot between 0 and 9);
create unique index if not exists streets_city_slot on public.streets (city_slot);

-- The first free place (empty streets give theirs back), or null: the city is full
create or replace function public.city_free_slot() returns int
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('city_slots'));      -- two new streets at once: one after the other
  update public.streets s set city_slot = null
  where s.city_slot is not null and not exists (select 1 from public.profiles p where p.street = s.code);
  return (select min(n) from generate_series(0, 9) n where not exists (select 1 from public.streets s where s.city_slot = n));
end $$;

-- The streets that exist already: the oldest first
do $$
declare st record; slot int;
begin
  for st in select s.code from public.streets s where s.city_slot is null
      and exists (select 1 from public.profiles p where p.street = s.code) order by s.created_at loop
    slot := public.city_free_slot();
    exit when slot is null;
    update public.streets set city_slot = slot where code = st.code;
  end loop;
end $$;

-- Creating (replaces the one in 10-street-moves.sql): the same, plus a place in the city
create or replace function public.create_street() returns text
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- no 0/O or 1/I: easy to read aloud
  new_code text; slot int;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  -- I move out first: if I was alone there, that street's place is free. (Any error below undoes this too.)
  update public.profiles set street = null where user_id = auth.uid();
  delete from public.streets s where s.created_by = auth.uid()
    and not exists (select 1 from public.profiles p where p.street = s.code);
  if (select count(*) from public.streets where created_by = auth.uid()) >= 3 then
    raise exception 'You already made 3 streets';
  end if;
  slot := public.city_free_slot();
  if slot is null then raise exception 'The city is full: it has 10 streets. Ask a friend for their street''s code!'; end if;
  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(letters, 1 + floor(random() * length(letters))::int, 1);
    end loop;
    exit when not exists (select 1 from public.streets where code = new_code);
  end loop;
  insert into public.streets (code, created_by, city_slot) values (new_code, auth.uid(), slot);
  insert into public.profiles (user_id, street, joined_at) values (auth.uid(), new_code, now())
  on conflict (user_id) do update set street = new_code, joined_at = now();
  return new_code;
end $$;

-- Joining (replaces the one in 10-street-moves.sql): the same. A street that was empty needs a place again.
create or replace function public.join_street(street_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  clean text := upper(trim(street_code));
  slot int;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  perform 1 from public.streets where code = clean for update;
  if not found then raise exception 'No street with that code'; end if;
  if exists (select 1 from public.street_removed where street = clean and user_id = auth.uid()) then
    raise exception 'You can''t move back there unless its host lets you';
  end if;
  if (select count(*) from public.profiles where street = clean and user_id <> auth.uid()) >= 9 then
    raise exception 'That street is full (9 players)';
  end if;
  insert into public.profiles as p (user_id, street, joined_at) values (auth.uid(), clean, now())
  on conflict (user_id) do update set
    street = clean,
    joined_at = case when p.street = clean then p.joined_at else now() end;
  if (select s.city_slot from public.streets s where s.code = clean) is null then
    slot := public.city_free_slot();
    -- (friends who already live on a street with no place can still invite: only an EMPTY one needs it)
    if slot is null and (select count(*) from public.profiles where street = clean) = 1 then
      raise exception 'The city is full: it has 10 streets. Ask a friend for their street''s code!';
    end if;
    update public.streets set city_slot = slot where code = clean and slot is not null;
  end if;
  return clean;
end $$;

-- ---------------------------------------------------------
-- 2. Visiting any street of the city
-- ---------------------------------------------------------
-- Who may come in as a guest (replaces the one in 19): every signed-in player, unless the host removed them
create or replace function public.is_street_guest(street_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and exists (select 1 from public.streets s where s.code = street_code)
    and not exists (select 1 from public.street_removed r where r.street = street_code and r.user_id = auth.uid())
$$;

-- A street of the city, from outside (the map sends its visit_id, never the code)
create or replace function public.visit_city_street(visit uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare there public.streets;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into there from public.streets s where s.visit_id = visit;
  if there.code is null then raise exception 'Couldn''t find that street. Try again later.'; end if;
  if there.code = public.my_street() then raise exception 'You live on the same street'; end if;
  if not public.is_street_guest(there.code) then raise exception 'You can''t visit this street'; end if;
  return jsonb_build_object(
    'visit_id', there.visit_id, 'name', there.name, 'host', public.street_host(there.code),
    'progress', coalesce((select sp.progress from public.street_projects sp where sp.street = there.code), '{}'::jsonb),
    'merry', exists (select 1 from public.park_builds b where b.street = there.code and b.thing = 'merry' and b.done_at is not null),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('user_id', h.user_id, 'snapshot', h.snapshot - 'rooms' - 'bio' - 'garden',
                 'updated_at', h.updated_at) order by h.joined_at), '[]'::jsonb)
               from (select * from public.profiles p where p.street = there.code order by p.joined_at limit 9) h));
end $$;

-- ---------------------------------------------------------
-- 3. The city's buildings
-- ---------------------------------------------------------
create table if not exists public.city (
  id            int primary key check (id = 1),            -- only one city
  built         jsonb not null default '[]'::jsonb,        -- in order: [ { "type": "hospital", "at": "..." } ]
  project       text,                                      -- being paid or built now (null = voting, or all done)
  given         jsonb not null default '{}'::jsonb,        -- the pot: { "wood": 40, "gold": 100 }
  npc_share     numeric not null default 0,                -- how much of it made-up people give
  stage_started timestamptz not null default now(),
  build_started timestamptz,
  build_ends    timestamptz,                               -- the builders are at work until then
  vote_ends     timestamptz                                -- when the vote for the NEXT one closes
);
create table if not exists public.city_helpers (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  points       int not null default 0,                     -- all they gave to the city
  stage_points int not null default 0                      -- to the building of now (the thank-you)
);
create table if not exists public.city_votes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  choice  text not null
);
create table if not exists public.city_thank_yous (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references auth.users (id) on delete cascade,
  building text not null,
  points   int not null
);
create index if not exists city_thank_yous_user on public.city_thank_yous (user_id);
alter table public.city enable row level security;
alter table public.city_helpers enable row level security;
alter table public.city_votes enable row level security;
alter table public.city_thank_yous enable row level security;
revoke all on public.city, public.city_helpers, public.city_votes, public.city_thank_yous from anon, authenticated;

-- The rules (the same numbers as game-rules.js)
--   sizes -> how big the 1st, 2nd, 3rd... building is. needs = a building's mix × size / 100
--   days  -> how long the builders take (the last number repeats)
create or replace function public.city_rules() returns jsonb
language sql immutable set search_path = '' as $$ select '{
  "choices": 3, "voteHours": 24, "npcShare": 0.6, "npcShareLess": 0.05, "npcShareLeast": 0.2, "npcFillHours": 72, "maxGive": 100,
  "sizes": [200, 350, 550, 800, 1100, 1500, 2000, 2600, 3300, 4100, 5000, 6000],
  "days": [3, 5, 5, 6, 6, 7],
  "order": ["hospital", "highSchool", "restaurant", "fire", "research", "pharmacy", "grocery", "college", "bank", "supermarket", "shopping", "hotel"],
  "values": {"gold": 1, "wood": 3, "metal": 4, "parts": 6, "cloth": 4, "herbs": 3, "flowers": 3, "fish": 5, "crops": 2},
  "mix": {
    "hospital":    {"wood": 30, "metal": 25, "cloth": 20, "herbs": 25, "gold": 100},
    "highSchool":  {"wood": 60, "cloth": 25, "parts": 15, "gold": 100},
    "restaurant":  {"wood": 40, "fish": 25, "crops": 35, "gold": 100},
    "fire":        {"wood": 30, "metal": 50, "parts": 20, "gold": 100},
    "research":    {"metal": 50, "parts": 50, "gold": 100},
    "pharmacy":    {"wood": 40, "herbs": 60, "gold": 100},
    "grocery":     {"wood": 45, "crops": 40, "fish": 15, "gold": 100},
    "college":     {"wood": 50, "metal": 20, "cloth": 15, "parts": 15, "gold": 100},
    "bank":        {"metal": 75, "parts": 25, "gold": 150},
    "supermarket": {"wood": 40, "metal": 35, "crops": 25, "gold": 100},
    "shopping":    {"wood": 40, "metal": 35, "cloth": 25, "gold": 125},
    "hotel":       {"wood": 45, "cloth": 35, "metal": 20, "gold": 125}
  }}'::jsonb $$;

-- What the building of now needs: { "wood": 60, "gold": 200 }. done = how many are built already.
create or replace function public.city_needs(which text, done int) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(m.key, round(m.value::numeric
    * (r.rules -> 'sizes' ->> least(done, jsonb_array_length(r.rules -> 'sizes') - 1))::numeric / 100)::int), '{}'::jsonb)
  from (select public.city_rules() as rules) r, jsonb_each_text(r.rules -> 'mix' -> which) m
$$;

-- What you can vote for: the first ones still to build (not the one being built)
create or replace function public.city_options(c public.city) returns setof text
language sql stable set search_path = '' as $$
  select o.id from jsonb_array_elements_text(public.city_rules() -> 'order') with ordinality o(id, n)
  where o.id is distinct from c.project
    and not exists (select 1 from jsonb_array_elements(c.built) b where b ->> 'type' = o.id)
  order by o.n limit (public.city_rules() ->> 'choices')::int
$$;

create or replace function public.city_npc_given(need int, share numeric, since timestamptz) returns int
language sql stable set search_path = '' as $$
  select floor(need * share * least(1, greatest(0, extract(epoch from now() - since) / 3600
    / (public.city_rules() ->> 'npcFillHours')::numeric)))::int
$$;

-- The vote's winner becomes the project: an empty pot. Made-up people give less when more real players are around.
create or replace function public.city_start(which text) returns void
language plpgsql security definer set search_path = '' as $$
declare players int; r jsonb := public.city_rules();
begin
  select count(*) into players from public.profiles where updated_at > now() - interval '7 days';
  update public.city set project = which, given = '{}'::jsonb, stage_started = now(), build_started = null, build_ends = null, vote_ends = null,
    npc_share = greatest((r ->> 'npcShareLeast')::numeric, (r ->> 'npcShare')::numeric - (r ->> 'npcShareLess')::numeric * greatest(0, players - 1))
  where id = 1;
  delete from public.city_votes where true;
end $$;

-- Moves everything on that time, the last gift or a vote decided. The caller has locked the city's row.
create or replace function public.city_advance() returns void
language plpgsql security definer set search_path = '' as $$
declare c public.city; winner text; done int; r jsonb := public.city_rules();
begin
  for i in 1..5 loop
    select * into c from public.city where id = 1;
    done := jsonb_array_length(c.built);
    if c.project is null then
      if not exists (select 1 from public.city_options(c)) then return; end if;            -- everything is built!
      if c.vote_ends is null then
        update public.city set vote_ends = now() + (r ->> 'voteHours')::int * interval '1 hour' where id = 1;
        return;
      end if;
      if now() < c.vote_ends or not exists (select 1 from public.city_votes) then return; end if;   -- (nobody voted: it waits)
      select o.id into winner from public.city_options(c) with ordinality o(id, n)
      order by (select count(*) from public.city_votes v where v.choice = o.id) desc, o.n limit 1;
      perform public.city_start(winner);
    elsif c.build_ends is not null then
      if now() < c.build_ends then return; end if;
      insert into public.city_thank_yous (user_id, building, points)                       -- it opens: thank you, everybody
      select h.user_id, c.project, h.stage_points from public.city_helpers h where h.stage_points > 0;
      update public.city_helpers set stage_points = 0 where stage_points > 0;
      update public.city set built = built || jsonb_build_array(jsonb_build_object('type', c.project, 'at', c.build_ends)),
        project = null, build_started = null, build_ends = null where id = 1;              -- (vote_ends stays: that vote is over now)
    else
      if exists (select 1 from jsonb_each_text(public.city_needs(c.project, done)) n
          where coalesce((c.given ->> n.key)::int, 0) + public.city_npc_given(n.value::int, c.npc_share, c.stage_started) < n.value::int) then return; end if;
      -- The pot is full: the builders start, and the vote for the next one opens
      update public.city set build_started = now(),
        build_ends = now() + (r -> 'days' ->> least(done, jsonb_array_length(r -> 'days') - 1))::int * interval '1 day' where id = 1;
      update public.city set vote_ends = build_ends where id = 1;
      return;
    end if;
  end loop;
end $$;

-- The city's row, made and LOCKED until this call ends, and up to date
create or replace function public.city_open() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.city (id) values (1) on conflict do nothing;
  perform 1 from public.city where id = 1 for update;
  perform public.city_advance();
end $$;

-- Everything the game shows: the buildings, the project, the vote, and the streets on the map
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
        'slot', s.city_slot, 'visit_id', s.visit_id, 'name', s.name, 'mine', coalesce(s.code = public.my_street(), false),
        'host', (select left(h.snapshot ->> 'name', 20) from public.profiles h where h.user_id = public.street_host(s.code)),
        'friends', (select count(*) from public.profiles f where f.street = s.code and f.user_id <> me and public.is_friend(f.user_id)),
        'houses', (select jsonb_agg(coalesce(x.house, '{}'::jsonb)) from (select p.snapshot -> 'house' as house from public.profiles p
                    where p.street = s.code order by p.joined_at limit 9) x)) order by s.city_slot)
      from public.streets s where s.city_slot is not null and exists (select 1 from public.profiles p where p.street = s.code)), '[]'::jsonb));
end $$;

-- I give some of one thing (gold too) to THIS building. Returns how much was taken (0 = enough, or the city moved on)
create or replace function public.city_give(for_building text, item text, amount int) returns int
language plpgsql security definer set search_path = '' as $$
declare c public.city; need int; have int; take int; n int; r jsonb := public.city_rules();
begin
  perform public.city_open();
  if amount is null or amount < 1 or amount > (r ->> 'maxGive')::int then raise exception 'Bad amount'; end if;
  select * into c from public.city where id = 1;
  if c.project is null or c.project is distinct from for_building or c.build_ends is not null then return 0; end if;
  need := (public.city_needs(c.project, jsonb_array_length(c.built)) ->> item)::int;
  if need is null then raise exception 'Not needed'; end if;
  have := coalesce((c.given ->> item)::int, 0);
  take := greatest(0, least(amount, need - have - public.city_npc_given(need, c.npc_share, c.stage_started)));
  if take = 0 then return 0; end if;
  update public.city set given = given || jsonb_build_object(item, have + take) where id = 1;
  n := take * (r -> 'values' ->> item)::int;
  insert into public.city_helpers as h (user_id, points, stage_points) values (auth.uid(), n, n)
  on conflict (user_id) do update set points = least(h.points + n, 1000000000), stage_points = least(h.stage_points + n, 1000000000);
  perform public.city_advance();
  return take;
end $$;

create or replace function public.city_vote(for_building text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.city;
begin
  perform public.city_open();
  select * into c from public.city where id = 1;
  if c.vote_ends is null then raise exception 'The vote is over'; end if;
  if for_building is null or not exists (select 1 from public.city_options(c) o(id) where o.id = for_building) then raise exception 'Not an option'; end if;
  insert into public.city_votes (user_id, choice) values (auth.uid(), for_building)
  on conflict (user_id) do update set choice = excluded.choice;
  perform public.city_advance();      -- (a late first vote decides at once)
end $$;

-- My thank-yous, handed over ONCE (deleted as they're read)
create or replace function public.city_thanks() returns table (building text, points int)
language sql security definer set search_path = '' as $$
  with mine as (delete from public.city_thank_yous t where t.user_id = auth.uid() returning t.*)
  select mine.building, mine.points from mine order by mine.id
$$;

-- ---------------------------------------------------------
-- 4. Careers: help a friend or a neighbor, once a day
-- ---------------------------------------------------------
create table if not exists public.career_helps (
  id        bigint generated always as identity primary key,
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user   uuid not null references auth.users (id) on delete cascade,
  career    text not null check (career in ('doctor', 'teacher', 'chef', 'scientist', 'firefighter')),
  sent_at   timestamptz not null default now(),
  claimed   boolean not null default false
);
create index if not exists career_helps_waiting on public.career_helps (to_user) where not claimed;
create index if not exists career_helps_sent on public.career_helps (from_user, sent_at);
alter table public.career_helps enable row level security;
revoke all on public.career_helps from anon, authenticated;

create or replace function public.career_help(target uuid, my_career text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if target is null or target = auth.uid() or not public.same_street(target) then raise exception 'You can only help friends and neighbors'; end if;
  perform pg_advisory_xact_lock(hashtext('career_help:' || auth.uid()::text));
  -- (18 hours, not 24: someone who plays at 20:00 and then at 19:00 isn't told "tomorrow". The game counts the days.)
  if exists (select 1 from public.career_helps where from_user = auth.uid() and sent_at > now() - interval '18 hours') then
    raise exception 'You already helped today';
  end if;
  if (select count(*) from public.career_helps where to_user = target and not claimed) >= 10 then
    raise exception 'They have a lot of help waiting already';
  end if;
  insert into public.career_helps (from_user, to_user, career) values (auth.uid(), target, my_career);
end $$;

-- The help people gave me, each one told ONCE
create or replace function public.my_career_help() returns table (from_user uuid, name text, career text)
language sql volatile security definer set search_path = '' as $$
  with mine as (update public.career_helps h set claimed = true where h.to_user = auth.uid() and not h.claimed returning h.*)
  select mine.from_user, left(p.snapshot ->> 'name', 20), mine.career
  from mine left join public.profiles p on p.user_id = mine.from_user order by mine.id
$$;

-- ---------------------------------------------------------
-- Who may call what: the game only gets the ones in "grant"
-- ---------------------------------------------------------
revoke execute on function public.city_free_slot(), public.create_street(), public.join_street(text), public.is_street_guest(text),
  public.visit_city_street(uuid), public.city_rules(), public.city_needs(text, int), public.city_options(public.city),
  public.city_npc_given(int, numeric, timestamptz), public.city_start(text), public.city_advance(), public.city_open(),
  public.city_state(), public.city_give(text, text, int), public.city_vote(text), public.city_thanks(),
  public.career_help(uuid, text), public.my_career_help() from public, anon, authenticated;
grant execute on function public.create_street(), public.join_street(text), public.visit_city_street(uuid),
  public.city_state(), public.city_give(text, text, int), public.city_vote(text), public.city_thanks(),
  public.career_help(uuid, text), public.my_career_help() to authenticated;
