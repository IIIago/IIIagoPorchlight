-- =========================================================
-- PORCHLIGHT: 25 - THE FARM STAND: SWAPPING CROPS (2026-12-20)
-- Run this AFTER 24, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe.
--
-- The open crates are in the owner's snapshot ("garden" -> "stand", farm-stand.js standSnapshot):
--   [[crate number, what they give, what they want, size 1 to 3], ...]
-- The server only writes down what HAPPENED to a crate:
--   stand_look(owner)                          -> which crates are gone, and how many swaps you have left today
--   stand_swap(owner, crate, give, want, size) -> "I take it". The answer: how many swaps you have left today
--   stand_close(crate)                         -> the owner takes it back. true = closed, false = somebody swapped it already
--   my_stand_swaps()                           -> the owner asks: who swapped with me? Each one is told ONCE
--
-- SECURITY:
--   - The table is closed; only these functions use it, and they check who you are.
--   - Only friends and street neighbors (same_street, file 07), never your own stand.
--   - ONE line for each crate (unique): it can't be swapped twice, or swapped AND taken back.
--   - The deal must be the one in the owner's snapshot, with real farm goods. The amounts are not sent at all:
--     both games work them out from the same fair table (RULES.stand.crate).
--   - 5 swaps per 24 hours. (Also in game-rules.js RULES.stand.swapsPerDay, only to show it. Change both!)
--   - HONEST LIMIT: the crops are in each player's own save, so an edited game could invent some.
--     The fair price and the limit keep it small. No gold moves here.
-- =========================================================

create table if not exists public.stand_swaps (
  id         bigint generated always as identity primary key,
  owner      uuid   not null references auth.users (id) on delete cascade,
  crate      bigint not null,
  taker      uuid   references auth.users (id) on delete cascade,   -- null = the owner closed it
  give       text,
  want       text,
  size       int,
  at         timestamptz not null default now(),
  claimed_at timestamptz,                                           -- when the owner's game heard about it
  unique (owner, crate)
);
create index if not exists stand_swaps_taker on public.stand_swaps (taker, at);
create index if not exists stand_swaps_owner on public.stand_swaps (owner) where claimed_at is null;
alter table public.stand_swaps enable row level security;
revoke all on public.stand_swaps from anon, authenticated;

-- How many swaps do I have left today? (used by the functions below, not by the game)
create or replace function public.stand_left() returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, 5 - (select count(*) from public.stand_swaps s where s.taker = auth.uid() and s.at > now() - interval '24 hours'))::int
$$;
revoke execute on function public.stand_left() from public, anon, authenticated;

create or replace function public.stand_look(stand_owner uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if stand_owner is null or stand_owner = auth.uid() or not public.same_street(stand_owner) then raise exception 'You can only swap with friends and neighbors'; end if;
  return jsonb_build_object(
    'gone', coalesce((select jsonb_agg(g.crate) from (select s.crate from public.stand_swaps s where s.owner = stand_owner order by s.id desc limit 30) g), '[]'::jsonb),
    'left', public.stand_left());
end $$;

create or replace function public.stand_swap(stand_owner uuid, crate_id bigint, crate_give text, crate_want text, crate_size int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  crates jsonb;
  added  int;
  goods  text[] := array['carrots', 'wheat', 'strawberries', 'sunflowers', 'pumpkins', 'apples', 'eggs', 'milk'];
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if stand_owner is null or stand_owner = auth.uid() or not public.same_street(stand_owner) then raise exception 'You can only swap with friends and neighbors'; end if;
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

-- The owner takes a crate back. The same unique line: either this, or a swap, never both.
create or replace function public.stand_close(crate_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if crate_id is null then return false; end if;
  -- So nobody fills the table: at most 300 closed crates are kept. (An old one left the snapshot days ago.)
  delete from public.stand_swaps s where s.owner = auth.uid() and s.taker is null and s.at < now() - interval '14 days';
  if (select count(*) from public.stand_swaps s where s.owner = auth.uid() and s.taker is null) >= 300 then raise exception 'Too many crates. Try again tomorrow'; end if;
  insert into public.stand_swaps (owner, crate, claimed_at) values (auth.uid(), crate_id, now()) on conflict (owner, crate) do nothing;
  return exists (select 1 from public.stand_swaps s where s.owner = auth.uid() and s.crate = crate_id and s.taker is null);
end $$;

-- The owner hears about each swap once
create or replace function public.my_stand_swaps()
returns table (crate bigint, taker uuid, name text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  return query
    with heard as (
      update public.stand_swaps s set claimed_at = now() where s.owner = auth.uid() and s.taker is not null and s.claimed_at is null
      returning s.crate, s.taker, s.at)
    select heard.crate, heard.taker, left(p.snapshot ->> 'name', 20)
    from heard left join public.profiles p on p.user_id = heard.taker order by heard.at;
end $$;

revoke execute on function public.stand_look(uuid), public.stand_swap(uuid, bigint, text, text, int), public.stand_close(bigint), public.my_stand_swaps() from public, anon;
grant execute on function public.stand_look(uuid), public.stand_swap(uuid, bigint, text, text, int), public.stand_close(bigint), public.my_stand_swaps() to authenticated;
