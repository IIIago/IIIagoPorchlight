-- =========================================================
-- PORCHLIGHT: 29 - EVERYBODY'S CRATES IN THE MARKET, AND THE RESTAURANT FIRST (2027-01-01, players' feedback)
-- Run this AFTER 25, 26 and 28, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe. If you ever run 25 or 26 again, run this one again after.
--
-- 1. THE MARKET (farm-stand.js): market_crates() gives every open farm-stand crate of the city with its
--    owner's name, and stand_swap() lets you swap with ANY player. Before: only friends and your street.
-- 2. THE RESTAURANT (city.js) is now the first on the city's list. It can always be voted for until it's
--    built, and it wins a tie. It opens the Chef career.
--
-- SECURITY:
--   - Other players now see: a name (already public in "Find people") and the crates. Nothing else.
--   - The snapshot is written by each player's browser, so it can hold anything. A broken one must not
--     break the Market for everybody: only crates with real goods come out, 3 for each player, 60 in all.
--   - All the old checks of a swap stay: exactly this crate, each crate once, 5 swaps in 24 hours.
-- =========================================================

-- ---------------------------------------------------------
-- 1. The Market
-- ---------------------------------------------------------
-- { "left": 5, "crates": [ { "owner": "...", "name": "Maya", "crate": [101, "wheat", "carrots", 2] } ] }
create or replace function public.market_crates() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare goods text[] := array['carrots', 'wheat', 'strawberries', 'sunflowers', 'pumpkins', 'apples', 'eggs', 'milk'];
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object('left', public.stand_left(), 'crates', coalesce((
    select jsonb_agg(jsonb_build_object('owner', x.user_id, 'name', x.name, 'crate', x.crate) order by x.updated_at desc)
    from (
      select p.user_id, left(p.snapshot ->> 'name', 20) as name, c.crate, p.updated_at
      from public.profiles p
      cross join lateral (
        select e.crate from jsonb_array_elements(case when jsonb_typeof(p.snapshot -> 'garden' -> 'stand') = 'array'
          then p.snapshot -> 'garden' -> 'stand' else '[]'::jsonb end) with ordinality e(crate, n)
        where e.n <= 3) c
      where p.user_id <> auth.uid() and p.updated_at > now() - interval '14 days'      -- (who stopped playing can't collect)
        and c.crate ->> 0 ~ '^[0-9]{1,15}$' and c.crate ->> 1 = any (goods) and c.crate ->> 2 = any (goods) and c.crate ->> 3 in ('1', '2', '3')
        and not exists (select 1 from public.stand_swaps s where s.owner = p.user_id and s.crate::text = c.crate ->> 0)
      order by p.updated_at desc limit 60) x), '[]'::jsonb));
end $$;

-- The same as in 25, without "friends and neighbors only"
create or replace function public.stand_swap(stand_owner uuid, crate_id bigint, crate_give text, crate_want text, crate_size int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  crates jsonb;
  added  int;
  goods  text[] := array['carrots', 'wheat', 'strawberries', 'sunflowers', 'pumpkins', 'apples', 'eggs', 'milk'];
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if stand_owner is null or stand_owner = auth.uid() then raise exception 'You can only swap with other players'; end if;
  if crate_id is null or crate_give is null or crate_want is null or crate_size is null or crate_give = crate_want
     or not (crate_give = any (goods)) or not (crate_want = any (goods)) or crate_size not between 1 and 3 then
    raise exception 'This crate is gone';
  end if;
  perform pg_advisory_xact_lock(hashtext('stand_swaps:' || auth.uid()::text));   -- two taps at once: one after the other
  if public.stand_left() <= 0 then raise exception 'That was enough swapping for today'; end if;
  -- Exactly this crate must be on their stand ([number, give, want, size], the same values and types)
  select p.snapshot -> 'garden' -> 'stand' into crates from public.profiles p where p.user_id = stand_owner;
  if crates is null or jsonb_typeof(crates) <> 'array' then raise exception 'This crate is gone'; end if;
  -- (= and not @>: @> doesn't look at the order, so a deal could be turned around)
  if not exists (select 1 from jsonb_array_elements(crates) c where c = jsonb_build_array(crate_id, crate_give, crate_want, crate_size)) then
    raise exception 'This crate is gone';
  end if;
  insert into public.stand_swaps (owner, crate, taker, give, want, size)
    values (stand_owner, crate_id, auth.uid(), crate_give, crate_want, crate_size)
    on conflict (owner, crate) do nothing;
  get diagnostics added = row_count;
  if added = 0 then raise exception 'This crate is gone'; end if;
  return public.stand_left();
end $$;

revoke execute on function public.market_crates(), public.stand_swap(uuid, bigint, text, text, int) from public, anon;
grant execute on function public.market_crates(), public.stand_swap(uuid, bigint, text, text, int) to authenticated;

-- ---------------------------------------------------------
-- 2. The city's rules: the same as in 26, with "restaurant" first in "order"
-- ---------------------------------------------------------
create or replace function public.city_rules() returns jsonb
language sql immutable set search_path = '' as $$ select '{
  "choices": 3, "voteHours": 24, "npcShare": 0.6, "npcShareLess": 0.05, "npcShareLeast": 0.2, "npcFillHours": 72, "maxGive": 100,
  "sizes": [200, 350, 550, 800, 1100, 1500, 2000, 2600, 3300, 4100, 5000, 6000],
  "days": [3, 5, 5, 6, 6, 7],
  "order": ["restaurant", "hospital", "highSchool", "fire", "research", "pharmacy", "grocery", "college", "bank", "supermarket", "shopping", "hotel"],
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
revoke execute on function public.city_rules() from public, anon, authenticated;
