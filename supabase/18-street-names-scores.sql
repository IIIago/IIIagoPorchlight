-- =========================================================
-- PORCHLIGHT: 18 - STREET NAMES AND STREET SCORES (2026-12-18, friends' feedback)
-- Run this AFTER 10-street-moves.sql and 17-park-together.sql, in the Supabase SQL Editor.
-- Running it again is safe (names and scores stay).
--
-- 1. A street has a NAME. Only the street's host can change it (street_host, file 10).
--      rename_street('Sunny Lane')  ->  everyone on the street sees the new name.
--    Allowed: 3 to 24 letters (accents too), numbers, spaces, - and . (no < > " ' &: it is
--    shown on other players' screens). At most one change every 10 minutes.
--
-- 2. STREET SCORES, so players feel they work for something bigger than their own house:
--      streetCozy   - "Coziest street": the AVERAGE home comfort of the people who live there
--                     (average, so a small street can win too) + the park, which weighs more:
--                     every park thing the street finished together = +150 (half done = +75).
--      streetHearts - "Most helpful street": ALL the hearts its people earned helping others.
--    street_rankings(board) gives the top 10 streets and your own street's place.
--    The numbers 150 and the board names are the same as RULES.streetScores in game-rules.js.
--
-- SECURITY:
--   - The invite CODE never leaves the server here: anyone who knows a code can move in.
--     The ranking shows the street's name, the host's name and how many live there.
--   - Comfort and hearts come from public.scores (file 08): the browser sends them, so a cheater
--     can push their street up. Cheaters marked "hidden" there count as 0 here too.
--   - A rude street name? Change it by hand in the SQL Editor:
--       update public.streets set name = null where code = '...';
-- =========================================================

alter table public.streets add column if not exists name text;
alter table public.streets add column if not exists named_at timestamptz;

-- ---------------------------------------------------------
-- 1. Renaming (only the host)
-- ---------------------------------------------------------
create or replace function public.rename_street(new_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  my_code text := public.my_street();
  clean text := regexp_replace(trim(coalesce(new_name, '')), '\s+', ' ', 'g');   -- "  Sunny   Lane " -> "Sunny Lane"
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if my_code is null then raise exception 'Join a street first'; end if;
  if public.street_host(my_code) is distinct from auth.uid() then
    raise exception 'Only the street''s host can do that';
  end if;
  if char_length(clean) < 3 or char_length(clean) > 24 then
    raise exception 'A street name has 3 to 24 letters';
  end if;
  if clean !~ '^[[:alpha:][:digit:]À-ÿ .-]+$' then   -- (À-ÿ: accents, whatever the database's language)
    raise exception 'Only letters, numbers, spaces, - and .';
  end if;
  if exists (select 1 from public.streets where streets.code = my_code and named_at > now() - interval '10 minutes') then
    raise exception 'You renamed the street a moment ago. Try again in a few minutes';
  end if;
  update public.streets set name = clean, named_at = now() where streets.code = my_code;
  return clean;
end $$;

-- street_info (replaces the one in 10-street-moves.sql): the same, plus the street's name
create or replace function public.street_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'host', public.street_host(public.my_street()),
    'name', (select s.name from public.streets s where s.code = public.my_street()),
    'removed', case when public.street_host(public.my_street()) = auth.uid() then coalesce((
      select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', left(p.snapshot ->> 'name', 20)) order by r.removed_at desc)
      from public.street_removed r left join public.profiles p on p.user_id = r.user_id
      where r.street = public.my_street()), '[]'::jsonb) else '[]'::jsonb end)
$$;

-- ---------------------------------------------------------
-- 2. The streets' rankings
-- ---------------------------------------------------------
create or replace function public.street_rankings(which_board text)
returns table (place bigint, name text, host_name text, players bigint, score bigint, park numeric, mine boolean)
language sql stable security definer set search_path = '' as $$
  with people as (            -- everyone who lives on a street, with their comfort and hearts
    select p.street,
      coalesce((select s.score from public.scores s where s.user_id = p.user_id and s.board = 'comfort' and not s.hidden), 0) as comfort,
      coalesce((select s.score from public.scores s where s.user_id = p.user_id and s.board = 'hearts' and not s.hidden), 0) as hearts
    from public.profiles p
    where p.street is not null
  ),
  park as (                   -- each park thing: how much of it is done (0 to 1)
    select b.street, b.thing,
      sum(least(coalesce((b.given ->> n.key)::int, 0), n.value::int))::numeric / nullif(sum(n.value::int), 0) as done
    from public.park_builds b
    cross join lateral jsonb_each_text(public.park_needs(b.thing)) n
    group by b.street, b.thing
  ),
  totals as (
    select pe.street, count(*) as players,
      coalesce((select sum(k.done) from park k where k.street = pe.street), 0) as park,
      case which_board
        when 'streetCozy' then round(avg(pe.comfort) + coalesce((select sum(k.done) from park k where k.street = pe.street), 0) * 150)
        else sum(pe.hearts)
      end::bigint as score
    from people pe
    group by pe.street
  ),
  ranked as (
    select row_number() over (order by t.score desc, st.created_at) as place, t.*, st.name
    from totals t
    join public.streets st on st.code = t.street
    where t.score > 0 and which_board in ('streetCozy', 'streetHearts')
  )
  select r.place, r.name, left(h.snapshot ->> 'name', 20), r.players, r.score, round(r.park, 2), r.street = public.my_street()
  from ranked r
  left join public.profiles h on h.user_id = public.street_host(r.street)
  where r.place <= 10 or r.street = public.my_street()
  order by r.place
$$;

-- Only signed-in players may call them
revoke execute on function public.rename_street(text), public.street_info(), public.street_rankings(text) from public, anon;
grant execute on function public.rename_street(text), public.street_info(), public.street_rankings(text) to authenticated;
