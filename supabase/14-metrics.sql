-- =========================================================
-- PORCHLIGHT: 14 - METRICS: what players do in the game (2026-12-18)
-- Run this AFTER 06-admin.sql, in the Supabase SQL Editor. Running it again is safe.
--
-- One row per player per day: "counts" = how many times they did each thing that day
-- ({"start:trip:forest": 3, "minigame:skipped": 1, "minutes": 42, ...}), and "info" = what kind
-- of player (level, phone or computer, installed, language, days since they started).
-- The names are listed in metrics.js and IDEAS.md ("Metrics").
--
-- Read it:
--   - in the game: the admin panel > "📊 Activity" (stats_overview below)
--   - here in the SQL Editor: supabase/metrics-queries.sql has ready queries (export as CSV)
--
-- SECURITY / PRIVACY:
--   - Nobody can read or write the table directly. A player can only ADD to their own row,
--     through add_stats, with checked names and numbers and a limit per day.
--   - Only admins (06-admin.sql) can read it, through stats_overview.
--   - No personal data: no email, names, messages. A deleted account's rows are deleted too.
-- =========================================================

create table if not exists public.play_stats (
  user_id    uuid not null references auth.users (id) on delete cascade,
  day        date not null default current_date,
  counts     jsonb not null default '{}'::jsonb,
  info       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.play_stats enable row level security;
revoke all on public.play_stats from anon, authenticated;

-- Adds my counts to my row of today. Bad names or numbers are skipped, not an error
-- (an old browser must never break the game). At most 400 names a day, 20000 each.
create or replace function public.add_stats(new_counts jsonb, new_info jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  old jsonb;
  merged jsonb;
  k text;
  v jsonb;
  clean_info jsonb := '{}'::jsonb;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if jsonb_typeof(new_counts) is distinct from 'object' then return; end if;
  select counts into old from public.play_stats where user_id = me and day = current_date for update;
  merged := coalesce(old, '{}'::jsonb);
  for k, v in select * from jsonb_each(new_counts) loop
    continue when k !~ '^[a-z0-9:_-]{1,60}$' or jsonb_typeof(v) <> 'number';
    continue when (v::text)::numeric < 1 or (v::text)::numeric > 20000;
    continue when not merged ? k and (select count(*) from jsonb_object_keys(merged)) >= 400;
    merged := jsonb_set(merged, array[k], to_jsonb(least(coalesce((merged ->> k)::int, 0) + floor((v::text)::numeric)::int, 20000)));
  end loop;
  -- The info: only these, only simple values
  if jsonb_typeof(new_info) = 'object' then
    for k, v in select * from jsonb_each(new_info) loop
      continue when k not in ('level', 'house', 'mobile', 'installed', 'lang', 'days', 'tutorial');
      continue when jsonb_typeof(v) not in ('number', 'boolean') and not (jsonb_typeof(v) = 'string' and length(v #>> '{}') <= 5);
      continue when jsonb_typeof(v) = 'number' and ((v::text)::numeric < 0 or (v::text)::numeric > 100000);
      clean_info := clean_info || jsonb_build_object(k, v);
    end loop;
  end if;
  insert into public.play_stats as s (user_id, day, counts, info) values (me, current_date, merged, clean_info)
  on conflict (user_id, day) do update set counts = excluded.counts, info = s.info || excluded.info, updated_at = now();
end $$;

-- The owner's summary of the last "days" days: for each thing, how many players did it,
-- how many times in all, and the most one player did. Plus "players:all" = everyone who played.
create or replace function public.stats_overview(days int default 7)
returns table (name text, players bigint, total bigint, most bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only the game owner can do that'; end if;
  return query
    with recent as (
      select s.user_id, c.key, c.value::text::bigint as n
      from public.play_stats s, jsonb_each(s.counts) c
      where s.day > current_date - greatest(1, least(days, 365))
        and jsonb_typeof(c.value) = 'number'
    ), per_player as (
      select r.user_id, r.key, sum(r.n) as n from recent r group by r.user_id, r.key
    )
    select 'players:all'::text, count(distinct p.user_id), count(distinct p.user_id), 1::bigint from per_player p
    union all
    select p.key, count(*), sum(p.n)::bigint, max(p.n)::bigint from per_player p group by p.key
    order by 2 desc, 1;
end $$;

revoke execute on function public.add_stats(jsonb, jsonb), public.stats_overview(int) from public, anon;
grant execute on function public.add_stats(jsonb, jsonb), public.stats_overview(int) to authenticated;
