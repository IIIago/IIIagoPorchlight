-- =========================================================
-- PORCHLIGHT: 17 - THE PARK, TOGETHER (2026-12-18)
-- Run this AFTER 02-streets.sql, in the Supabase SQL Editor. Running it again is safe.
--
-- The street BUILDS the merry-go-round in the park together, for real: everyone on the street
-- puts materials in the same pot, and everyone sees the same progress.
--   - One player can give at most HALF of each material: it really takes two or more friends.
--   - When the pot is full, the merry-go-round is built for the whole street (done_at).
-- (Riding it, the swing for two and the picnic are live messages between friends: no tables.)
--
-- The NEEDS must be the same as RULES.park.merry.needs in game-rules.js.
--
-- SECURITY:
--   - Nobody can read or write the tables directly; only through the functions below,
--     and only for YOUR street.
--   - The browser says "I give 20 wood". The game's materials are still kept in the browser
--     (like the whole game for now), so a cheater could give wood they don't have. The worst
--     they can do: finish their own street's merry-go-round sooner. Nothing to steal or break.
-- =========================================================

create table if not exists public.park_builds (
  street  text not null references public.streets (code) on delete cascade,
  thing   text not null check (thing in ('merry')),
  given   jsonb not null default '{}'::jsonb,        -- the whole street: { "wood": 40, ... }
  done_at timestamptz,                                -- built! (null = still collecting)
  primary key (street, thing)
);

create table if not exists public.park_gifts (
  street  text not null references public.streets (code) on delete cascade,
  thing   text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  given   jsonb not null default '{}'::jsonb,        -- what THIS player gave
  primary key (street, thing, user_id)
);

alter table public.park_builds enable row level security;
alter table public.park_gifts enable row level security;
revoke all on public.park_builds, public.park_gifts from anon, authenticated;

-- What each thing needs (the same as game-rules.js RULES.park)
create or replace function public.park_needs(which text) returns jsonb
language sql immutable set search_path = '' as $$
  select case which
    when 'merry' then '{"wood": 60, "metal": 80, "parts": 40, "cloth": 20}'::jsonb
    else '{}'::jsonb end
$$;

-- My street's park: for each thing, what the street gave, what I gave, and if it's built
create or replace function public.park_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  code text := public.my_street();
  result jsonb := '{}'::jsonb;
  which text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if code is null then return result; end if;
  foreach which in array array['merry'] loop
    result := result || jsonb_build_object(which, jsonb_build_object(
      'given', coalesce((select b.given from public.park_builds b where b.street = code and b.thing = which), '{}'::jsonb),
      'mine',  coalesce((select g.given from public.park_gifts g where g.street = code and g.thing = which and g.user_id = auth.uid()), '{}'::jsonb),
      'done',  exists (select 1 from public.park_builds b where b.street = code and b.thing = which and b.done_at is not null),
      'givers', (select count(*) from public.park_gifts g where g.street = code and g.thing = which)
    ));
  end loop;
  return result;
end $$;

-- I give some of one material. Returns how much was TAKEN (less if the pot or my half is full):
-- the browser takes only that much from my bag.
create or replace function public.park_give(which text, item text, amount int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  code text := public.my_street();
  need int;
  street_has int;
  i_gave int;
  take int;
  total jsonb;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if code is null then raise exception 'Join a street first'; end if;
  need := (public.park_needs(which) ->> item)::int;
  if need is null then raise exception 'Not needed'; end if;
  if amount is null or amount < 1 or amount > 1000 then raise exception 'Bad amount'; end if;

  insert into public.park_builds (street, thing) values (code, which) on conflict do nothing;
  -- one at a time per street (two friends giving at the same moment)
  perform 1 from public.park_builds where street = code and thing = which for update;
  if exists (select 1 from public.park_builds where street = code and thing = which and done_at is not null) then return 0; end if;

  street_has := coalesce((select (given ->> item)::int from public.park_builds where street = code and thing = which), 0);
  i_gave := coalesce((select (given ->> item)::int from public.park_gifts where street = code and thing = which and user_id = me), 0);
  -- at most what's missing, and at most HALF of the need for one player (rounded up)
  take := greatest(0, least(amount, need - street_has, ceil(need / 2.0)::int - i_gave));
  if take = 0 then return 0; end if;

  update public.park_builds set given = given || jsonb_build_object(item, street_has + take)
  where street = code and thing = which returning given into total;
  insert into public.park_gifts (street, thing, user_id, given) values (code, which, me, jsonb_build_object(item, take))
  on conflict (street, thing, user_id) do update set given = public.park_gifts.given || jsonb_build_object(item, i_gave + take);

  -- Everything there? It's built.
  if not exists (select 1 from jsonb_each_text(public.park_needs(which)) n where coalesce((total ->> n.key)::int, 0) < n.value::int) then
    update public.park_builds set done_at = now() where street = code and thing = which;
  end if;
  return take;
end $$;

revoke execute on function public.park_state(), public.park_give(text, text, int) from public, anon;
grant execute on function public.park_state(), public.park_give(text, text, int) to authenticated;
