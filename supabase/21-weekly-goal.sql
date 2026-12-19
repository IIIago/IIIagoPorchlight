-- =========================================================
-- PORCHLIGHT: 21 - THE STREET'S WEEKLY GOAL (2026-12-18)
-- Run this AFTER 20-shared-street.sql, in the Supabase SQL Editor (New query > paste > Run).
-- If you already ran 22-weekly-together.sql, run 22 again after this one (it has the newer rules).
-- Running it again is safe. IMPORTANT: if you ever run 20 again, run this one again after it
-- (it replaces three of its functions with versions that also count the week).
--
-- Every week (Monday, 07:00 UTC = 4 in the morning in Brazil) each street gets ONE goal, and it's
-- the next step of what it's already building: "finish 2 stages this week".
--   - Sized to who really plays: 1 stage for 1-2 players seen in the last 7 days, 2 for 3-4... at most 4.
--   - Everything built already? Then the goal is helping each other: 5 helping hands per active player.
--   - Ways to help: give materials, build a stage, or help a neighbor. Each "helping hand" (3 a day)
--     puts 5 of the most needed material in the street's pot, in your name.
--   - Reached? Everyone who helped that week gets the prize, once, even if they come back later.
--   - Not reached? Nothing happens. The game never says who didn't help.
--
-- The NUMBERS must be the same as RULES.weekly in game-rules.js.
--
-- SECURITY: closed tables, only your own street, like 20. HONEST LIMIT: "I helped a neighbor" comes
-- from the browser, so it counts 3 times a day at most and is worth little.
-- =========================================================

create table if not exists public.street_weeks (
  street     text not null references public.streets (code) on delete cascade,
  week       date not null,                               -- its Monday
  kind       text not null check (kind in ('stages', 'help')),
  goal       int not null,
  done       int not null default 0,
  reached_at timestamptz,
  primary key (street, week)
);
create table if not exists public.street_week_helpers (
  street    text not null,
  week      date not null,
  user_id   uuid not null references auth.users (id) on delete cascade,
  points    int not null default 0,
  help_day  date,                                         -- helping hands: how many today
  day_helps int not null default 0,
  prize_at  timestamptz,                                  -- the prize was handed over
  primary key (street, week, user_id),
  foreign key (street, week) references public.street_weeks (street, week) on delete cascade
);
create index if not exists street_week_helpers_user on public.street_week_helpers (user_id) where prize_at is null;
alter table public.street_weeks enable row level security;
alter table public.street_week_helpers enable row level security;
revoke all on public.street_weeks, public.street_week_helpers from anon, authenticated;

create or replace function public.weekly_rules() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"playersPerStage": 2, "maxStages": 4, "helpsPerPlayer": 5, "helpsPerDay": 3, "helpGives": 5}'::jsonb
$$;

-- The game's day and week start at 07:00 UTC
create or replace function public.game_day() returns date
language sql stable set search_path = '' as $$ select ((now() at time zone 'UTC') - interval '7 hours')::date $$;
create or replace function public.game_week() returns date
language sql stable set search_path = '' as $$ select date_trunc('week', public.game_day()::timestamp)::date $$;

-- This week's goal, made the first time someone looks (the caller locked the street's row)
create or replace function public.street_week_open(code text) returns void
language plpgsql security definer set search_path = '' as $$
declare active int; stages_left int; r jsonb := public.weekly_rules(); done_now jsonb;
begin
  if exists (select 1 from public.street_weeks where street = code and week = public.game_week()) then return; end if;
  select greatest(1, count(*)) into active from public.profiles where street = code and updated_at > now() - interval '7 days';
  select progress into done_now from public.street_projects where street = code;
  select coalesce(sum(public.street_stage_count(o.id) - coalesce((done_now ->> o.id)::int, 0)), 0) into stages_left from public.street_options(done_now) o(id);
  insert into public.street_weeks (street, week, kind, goal) values (code, public.game_week(),
    case when stages_left > 0 then 'stages' else 'help' end,
    case when stages_left > 0 then least(stages_left, (r ->> 'maxStages')::int, ceil(active / (r ->> 'playersPerStage')::numeric)::int)
      else active * (r ->> 'helpsPerPlayer')::int end)
  on conflict do nothing;
  delete from public.street_weeks where street = code and week < public.game_week() - 60;
end $$;

create or replace function public.street_week_add(code text, who uuid, n int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.street_week_open(code);
  insert into public.street_week_helpers as h (street, week, user_id, points) values (code, public.game_week(), who, n)
  on conflict (street, week, user_id) do update set points = least(h.points + n, 1000000000);
end $$;

-- One more step toward the goal
create or replace function public.street_week_step(code text, what text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.street_week_open(code);
  update public.street_weeks set done = done + 1,
    reached_at = case when reached_at is null and done + 1 >= goal then now() else reached_at end
  where street = code and week = public.game_week() and kind = what;
end $$;

-- ---------------------------------------------------------
-- Three functions of 20, now counting the week too
-- ---------------------------------------------------------
create or replace function public.street_add_points(code text, who uuid, n int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.street_helpers as h (street, user_id, points, stage_points) values (code, who, n, n)
  on conflict (street, user_id) do update set points = least(h.points + n, 1000000000), stage_points = least(h.stage_points + n, 1000000000);
  perform public.street_week_add(code, who, n);
end $$;

create or replace function public.street_complete(code text, by_whom text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.street_projects; stage int;
begin
  select * into p from public.street_projects where street = code;
  stage := coalesce((p.progress ->> p.project)::int, 0);
  if by_whom ~ '^[0-9a-f-]{36}$' and exists (select 1 from auth.users where id = by_whom::uuid) then
    perform public.street_add_points(code, by_whom::uuid, (public.street_rules() ->> 'buildPoints')::int);
  end if;
  perform public.street_thank_all(code, p.project, stage, by_whom);
  perform public.street_week_step(code, 'stages');
  update public.street_projects set
    progress = progress || jsonb_build_object(p.project, stage + 1),
    builders = builders || jsonb_build_object(p.project, coalesce(builders -> p.project, '[]'::jsonb) || to_jsonb(by_whom))
  where street = code;
  perform public.street_start_stage(code, case when stage + 1 < public.street_stage_count(p.project) then p.project end);
end $$;

create or replace function public.street_open() returns text
language plpgsql security definer set search_path = '' as $$
declare code text := public.my_street(); made boolean; member record;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if code is null then raise exception 'Join a street first'; end if;
  insert into public.street_projects (street) values (code) on conflict do nothing;
  made := found;
  perform 1 from public.street_projects where street = code for update;
  if made then
    perform public.street_merge(code, '{}'::jsonb);
    for member in select snapshot -> 'projects' as projects from public.profiles where street = code loop
      perform public.street_merge(code, member.projects);
    end loop;
  end if;
  perform public.street_week_open(code);   -- before anything moves on, so it counts for this week
  perform public.street_advance(code);
  return code;
end $$;

-- ---------------------------------------------------------
-- What the game calls
-- ---------------------------------------------------------

-- This week: the goal, how far it is, who helped (names only, no amounts), and the prizes waiting for me
create or replace function public.street_week() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); code text := public.street_open(); w public.street_weeks;
begin
  -- Nothing left to build (a new neighbor brought finished projects)? Then the goal is reached.
  update public.street_weeks set reached_at = now() where street = code and week = public.game_week() and kind = 'stages' and reached_at is null
    and not exists (select 1 from public.street_projects p, public.street_options(p.progress) where p.street = code);
  select * into w from public.street_weeks where street = code and week = public.game_week();
  return jsonb_build_object(
    'week', w.week, 'ends', ((w.week + 7)::timestamp + interval '7 hours') at time zone 'UTC',
    'kind', w.kind, 'goal', w.goal, 'done', w.done, 'reached', w.reached_at is not null,
    'helpers', coalesce((select jsonb_agg(jsonb_build_object('id', h.user_id, 'name', left(f.snapshot ->> 'name', 20)) order by f.snapshot ->> 'name')
      from public.street_week_helpers h join public.profiles f on f.user_id = h.user_id
      where h.street = code and h.week = w.week and h.points > 0), '[]'::jsonb),
    'hands', coalesce((select h.day_helps from public.street_week_helpers h
      where h.street = code and h.week = w.week and h.user_id = me and h.help_day = public.game_day()), 0),
    'prizes', (select count(*) from public.street_week_helpers h join public.street_weeks k on k.street = h.street and k.week = h.week
      where h.user_id = me and h.points > 0 and h.prize_at is null and k.reached_at is not null));
end $$;

-- I helped a neighbor: the street gets a little of what it needs most, in my name.
-- Returns { item, amount } (amount 0 = nothing needed right now, but it counts), or null after 3 a day.
create or replace function public.street_help() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); code text := public.street_open(); r jsonb := public.weekly_rules();
  p public.street_projects; stage int; best text; missing int; today int; take int := 0;
begin
  perform public.street_week_add(code, me, 0);
  select case when help_day = public.game_day() then day_helps else 0 end into today
  from public.street_week_helpers where street = code and week = public.game_week() and user_id = me;
  if today >= (r ->> 'helpsPerDay')::int then return null; end if;
  update public.street_week_helpers set help_day = public.game_day(), day_helps = today + 1, points = points + 1
  where street = code and week = public.game_week() and user_id = me;
  perform public.street_week_step(code, 'help');

  select * into p from public.street_projects where street = code;
  if p.project is not null then
    stage := coalesce((p.progress ->> p.project)::int, 0);
    select n.key, n.value::int - coalesce((p.given ->> n.key)::int, 0) - public.street_npc_given(n.value::int, p.npc_share, p.stage_started)
      into best, missing
    from jsonb_each_text(public.street_rules() -> 'stages' -> p.project -> stage -> 'needs') n order by 2 desc, 1 limit 1;
    take := greatest(0, least((r ->> 'helpGives')::int, missing));
    if take > 0 then
      update public.street_projects set given = given || jsonb_build_object(best, coalesce((given ->> best)::int, 0) + take) where street = code;
      perform public.street_add_points(code, me, take * (public.street_rules() -> 'values' ->> best)::int);
      perform public.street_advance(code);
    end if;
  end if;
  return jsonb_build_object('item', case when take > 0 then best end, 'amount', take);
end $$;

-- My prizes, handed over ONCE: the weeks I helped in that reached their goal
create or replace function public.street_week_prizes() returns setof date
language sql security definer set search_path = '' as $$
  update public.street_week_helpers h set prize_at = now() from public.street_weeks k
  where k.street = h.street and k.week = h.week and k.reached_at is not null
    and h.user_id = auth.uid() and h.points > 0 and h.prize_at is null
  returning h.week
$$;

revoke execute on function public.weekly_rules(), public.game_day(), public.game_week(), public.street_week_open(text),
  public.street_week_add(text, uuid, int), public.street_week_step(text, text), public.street_add_points(text, uuid, int),
  public.street_complete(text, text), public.street_open(),
  public.street_week(), public.street_help(), public.street_week_prizes() from public, anon, authenticated;
grant execute on function public.street_week(), public.street_help(), public.street_week_prizes() to authenticated;
