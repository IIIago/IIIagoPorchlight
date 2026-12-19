-- =========================================================
-- PORCHLIGHT: 24 - WATERING A FRIEND'S BACK GARDEN (2026-12-19)
-- Run this AFTER 07, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe.
--
-- Everybody's garden is in their profile's snapshot ("garden", real-neighbors.js makeSnapshot):
--   beds: 0 = a wild patch, 1 = empty, or [crop, planting number, ready at (seconds), watered, helped]
-- A friend or a street neighbor visits, waters a bed, and:
--   garden_visit(owner)              -> the garden as it is now, which beds were watered for them, how many you can still water
--   water_garden(owner, bed, planted) -> "I watered it". The answer: how many you can still water there today
--   my_garden_help()                 -> the owner asks: who watered for me? Each one is told ONCE
--
-- SECURITY:
--   - The table is closed; only these functions use it, and they check who you are.
--   - Only friends and street neighbors (same_street, file 07), never your own garden.
--   - The limits live HERE: 3 beds in one garden and 12 in all per 24 hours, one friend for each planting.
--     (They are also in game-rules.js RULES.garden.friends, only to show them. Change both!)
--   - Nothing can be taken: a visit never changes the owner's save. The owner's game makes the bed faster.
--   - HONEST LIMIT: what grows is in the owner's own save, so an edited game could invent beds. All it
--     would give is hearts for the friend who waters them, with the limits above.
-- =========================================================

create table if not exists public.garden_help (
  id         bigint generated always as identity primary key,
  owner      uuid   not null references auth.users (id) on delete cascade,
  helper     uuid   not null references auth.users (id) on delete cascade,
  bed        int    not null check (bed between 0 and 11),
  planted    bigint not null,                        -- the planting's number (garden.js bedId)
  at         timestamptz not null default now(),
  claimed_at timestamptz,                            -- when the owner's game heard about it
  unique (owner, bed, planted)
);
create index if not exists garden_help_helper on public.garden_help (helper, at);
create index if not exists garden_help_owner on public.garden_help (owner) where claimed_at is null;
alter table public.garden_help enable row level security;
revoke all on public.garden_help from anon, authenticated;

-- How many beds can I still water in this garden? (used by the functions below, not by the game)
create or replace function public.garden_water_left(garden_owner uuid) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, least(
    3  - (select count(*) from public.garden_help h where h.helper = auth.uid() and h.owner = garden_owner and h.at > now() - interval '24 hours'),
    12 - (select count(*) from public.garden_help h where h.helper = auth.uid() and h.at > now() - interval '24 hours')))::int
$$;
revoke execute on function public.garden_water_left(uuid) from public, anon, authenticated;

create or replace function public.garden_visit(garden_owner uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare garden jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if garden_owner is null or garden_owner = auth.uid() or not public.same_street(garden_owner) then raise exception 'You can only visit the gardens of friends and neighbors'; end if;
  select p.snapshot -> 'garden' into garden from public.profiles p where p.user_id = garden_owner;
  return jsonb_build_object(
    'garden', garden,
    'helped', coalesce((select jsonb_agg(jsonb_build_array(h.bed, h.planted)) from public.garden_help h
                        where h.owner = garden_owner and h.at > now() - interval '7 days'), '[]'::jsonb),
    'left', public.garden_water_left(garden_owner));
end $$;

create or replace function public.water_garden(garden_owner uuid, garden_bed int, bed_planted bigint) returns int
language plpgsql security definer set search_path = '' as $$
declare found_bed jsonb; added int;   -- (not "bed": that's a column too)
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if garden_owner is null or garden_owner = auth.uid() or not public.same_street(garden_owner) then raise exception 'You can only water the gardens of friends and neighbors'; end if;
  if garden_bed is null or bed_planted is null or garden_bed not between 0 and 11 then raise exception 'Nothing is growing here'; end if;
  perform pg_advisory_xact_lock(hashtext('garden_help:' || auth.uid()::text));   -- two taps at once: one after the other
  if public.garden_water_left(garden_owner) <= 0 then raise exception 'You watered enough here for today'; end if;
  -- The bed must really be there, the same planting, still growing. (The snapshot comes from a browser: check every type)
  select p.snapshot -> 'garden' -> 'beds' -> garden_bed into found_bed from public.profiles p where p.user_id = garden_owner;
  if found_bed is null or jsonb_typeof(found_bed) <> 'array' or jsonb_typeof(found_bed -> 1) is distinct from 'number' or jsonb_typeof(found_bed -> 2) is distinct from 'number' then
    raise exception 'Nothing is growing here';
  end if;
  if (found_bed ->> 1)::numeric <> bed_planted or (found_bed ->> 2)::numeric <= extract(epoch from now()) then raise exception 'It is ready already'; end if;
  insert into public.garden_help (owner, helper, bed, planted) values (garden_owner, auth.uid(), garden_bed, bed_planted)
    on conflict (owner, bed, planted) do nothing;
  get diagnostics added = row_count;
  if added = 0 then raise exception 'Somebody watered it already'; end if;
  return public.garden_water_left(garden_owner);
end $$;

-- The owner hears about each one once (and we forget the old ones)
create or replace function public.my_garden_help()
returns table (helper uuid, name text, bed int, planted bigint, at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.garden_help h where h.owner = auth.uid() and h.claimed_at is not null and h.at < now() - interval '14 days';
  return query
    with heard as (
      update public.garden_help h set claimed_at = now() where h.owner = auth.uid() and h.claimed_at is null
      returning h.helper, h.bed, h.planted, h.at)
    select heard.helper, left(p.snapshot ->> 'name', 20), heard.bed, heard.planted, heard.at
    from heard left join public.profiles p on p.user_id = heard.helper order by heard.at;
end $$;

revoke execute on function public.garden_visit(uuid), public.water_garden(uuid, int, bigint), public.my_garden_help() from public, anon;
grant execute on function public.garden_visit(uuid), public.water_garden(uuid, int, bigint), public.my_garden_help() to authenticated;
