-- =========================================================
-- PORCHLIGHT: READY QUERIES FOR THE METRICS (14-metrics.sql)
-- NOT a file to run all at once: copy ONE query into the Supabase SQL Editor and Run it.
-- The result can be downloaded as CSV (the button above the result), for Excel, Power BI, Python...
--
-- The data: public.play_stats = one row per player per day.
--   counts -> {"start:trip:forest": 3, "minutes": 42, ...}   (the names: IDEAS.md, "Metrics")
--   info   -> {"level": 7, "house": 2, "mobile": true, "installed": false, "lang": "pt", "days": 3, "tutorial": true}
-- Players are shown by their game name and #id (profiles), never their email.
-- =========================================================


-- 1. THE TIDY TABLE: one line per player, day and thing. The best one to export and explore.
select s.day, p.snapshot ->> 'name' as player, p.snapshot ->> 'playerId' as player_id,
       c.key as what, c.value::text::int as times,
       s.info ->> 'level' as level, s.info ->> 'mobile' as phone, s.info ->> 'installed' as installed, s.info ->> 'lang' as lang
from public.play_stats s
join public.profiles p on p.user_id = s.user_id
cross join jsonb_each(s.counts) c
order by s.day desc, player, what;


-- 2. EVERY DAY: how many played, minutes and sessions per player
select day, count(*) as players,
       round(avg((counts ->> 'minutes')::int), 1) as avg_minutes,
       round(avg((counts ->> 'session')::int), 1) as avg_sessions,
       count(*) filter (where (info ->> 'mobile')::boolean) as on_phone,
       count(*) filter (where (info ->> 'installed')::boolean) as installed
from public.play_stats
group by day order by day desc;


-- 3. THE PLAYER'S PROFILE: what share of their activities is work, study, trips, crafting
--    (a "worker", an "explorer", a "crafter"...). Last 14 days.
with starts as (
  select s.user_id, split_part(c.key, ':', 2) as kind, sum(c.value::text::int) as n
  from public.play_stats s cross join jsonb_each(s.counts) c
  where c.key like 'start:%' and s.day > current_date - 14
  group by 1, 2
)
select p.snapshot ->> 'name' as player, sum(n) as activities,
       round(100.0 * sum(n) filter (where kind = 'work')  / sum(n)) as work_pct,
       round(100.0 * sum(n) filter (where kind = 'study') / sum(n)) as study_pct,
       round(100.0 * sum(n) filter (where kind = 'trip')  / sum(n)) as trip_pct,
       round(100.0 * sum(n) filter (where kind = 'craft') / sum(n)) as craft_pct,
       round(100.0 * sum(n) filter (where kind = 'help')  / sum(n)) as help_pct
from starts join public.profiles p using (user_id)
group by player order by activities desc;


-- 4. MINI-GAMES: of the activities that had one, how many times did they play it?
select p.snapshot ->> 'name' as player,
       sum(coalesce((s.counts ->> 'minigame:played')::int, 0)) as played,
       sum(coalesce((s.counts ->> 'minigame:skipped')::int, 0)) as skipped,
       round(100.0 * sum(coalesce((s.counts ->> 'minigame:played')::int, 0))
         / nullif(sum(coalesce((s.counts ->> 'minigame:played')::int, 0) + coalesce((s.counts ->> 'minigame:skipped')::int, 0)), 0)) as play_rate_pct
from public.play_stats s join public.profiles p using (user_id)
group by player order by play_rate_pct desc nulls last;


-- 5. EVERYTHING, RANKED: how many players did each thing, and how often (last 7 days).
--    The same as the admin panel's "Activity" tab. Things nobody does = ideas to fix or remove.
with t as (
  select s.user_id, c.key, sum(c.value::text::int) as n
  from public.play_stats s cross join jsonb_each(s.counts) c
  where s.day > current_date - 7
  group by 1, 2
)
select key as what, count(*) as players, sum(n) as total, round(avg(n), 1) as per_player,
       round(100.0 * count(*) / (select count(distinct user_id) from t)) as pct_of_players
from t group by key order by players desc, total desc;


-- 6. THE TUTORIAL FUNNEL: how many players reached each step (where do people stop?)
select replace(c.key, 'tutorial:', '') as step, count(distinct s.user_id) as players
from public.play_stats s cross join jsonb_each(s.counts) c
where c.key like 'tutorial:%'
group by step order by players desc;


-- 7. COMING BACK: on how many different days each player played, first and last day
select p.snapshot ->> 'name' as player, count(*) as days_played, min(day) as first_day, max(day) as last_day,
       sum(coalesce((counts ->> 'minutes')::int, 0)) as minutes_in_all
from public.play_stats s join public.profiles p using (user_id)
group by player order by days_played desc;


-- 8. TRIPS: which places and how long (the hours), last 14 days
select c.key as what, count(distinct s.user_id) as players, sum(c.value::text::int) as total
from public.play_stats s cross join jsonb_each(s.counts) c
where (c.key like 'start:trip:%' or c.key like 'hours:%') and s.day > current_date - 14
group by c.key order by total desc;


-- NEW THINGS, ONE AT A TIME (2026-12-19): for each new part of the game, how many players opened it,
-- and how many of them really went to look? A low "looked_pct" = it's not interesting, or not clear.
with seen as (
  select s.user_id, split_part(c.key, ':', 1) as step, split_part(c.key, ':', 2) as thing
  from public.play_stats s cross join jsonb_each(s.counts) c
  where c.key like 'unlock:%' or c.key like 'tried:%'
)
select thing, count(distinct user_id) filter (where step = 'unlock') as opened,
       count(distinct user_id) filter (where step = 'tried') as looked,
       round(100.0 * count(distinct user_id) filter (where step = 'tried')
         / nullif(count(distinct user_id) filter (where step = 'unlock'), 0)) as looked_pct
from seen group by thing order by opened desc;


-- THE FARM STAND (2026-12-20, after 25-farm-stand.sql): what people give and want, and how fast a crate goes.
-- "given" much bigger than "wanted" = everybody has too much of it.
select thing, sum(given) as given, sum(wanted) as wanted from (
  select give as thing, size as given, 0 as wanted from public.stand_swaps where taker is not null
  union all
  select want, 0, size from public.stand_swaps where taker is not null) x
group by thing order by given desc;

-- Who swaps with whom (real players only)
select t.snapshot ->> 'name' as taker, o.snapshot ->> 'name' as owner, count(*) as swaps, max(s.at) as last_one
from public.stand_swaps s join public.profiles t on t.user_id = s.taker join public.profiles o on o.user_id = s.owner
group by 1, 2 order by swaps desc;

-- THE CITY (2026-12-21, after 26-city-careers.sql): who builds it, and how much each one gave in all (points)
select p.snapshot ->> 'name' as player, h.points, h.stage_points as to_the_building_of_now
from public.city_helpers h join public.profiles p using (user_id)
order by h.points desc;

-- Votes and gifts day by day: does the city stay alive after the first days?
select s.day, count(distinct s.user_id) filter (where c.key = 'city:vote') as voters,
       count(distinct s.user_id) filter (where c.key = 'city:give') as givers,
       coalesce(sum(c.value::text::int) filter (where c.key = 'city:give'), 0) as things_given
from public.play_stats s cross join jsonb_each(s.counts) c
where c.key in ('city:vote', 'city:give')
group by s.day order by s.day;

-- CAREERS: how many players chose each one, and how often they help someone.
-- Nobody picks one? Its benefit is too small.
select replace(c.key, 'career:', '') as career, count(distinct s.user_id) as players, sum(c.value::text::int) as times
from public.play_stats s cross join jsonb_each(s.counts) c
where c.key like 'career:%'
group by c.key order by players desc;
