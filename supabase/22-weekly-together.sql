-- =========================================================
-- PORCHLIGHT: 22 - THE WEEKLY MISSION, TOGETHER (2026-12-18)
-- Run this AFTER 21-weekly-goal.sql, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe. IMPORTANT: if you ever run 20 or 21 again, run this one again after them.
--
-- Why: "finish 4 stages this week" (21) was too much, and it was all or nothing. Now we count the HELP,
-- not the buildings: "Together: donate 120 materials".
--   - Each material counts 1, helping a neighbor counts 5 (3 times a day), building a stage counts 20.
--   - YOUR gifts come from YOUR effort, whatever the neighbors do: at 10, at 20, at 30 (the decoration),
--     and a little more every 20 after that (5 times at most).
--   - The street reached its number? One more gift for everyone who helped, and flags over the street.
--   - Not reached? You keep your gifts, and the materials stay in the project.
--   - The number: 30 for each person who helped LAST week (at least 30, at most 240).
--
-- The NUMBERS must be the same as RULES.weekly in game-rules.js. How much each gift is: only there.
-- SECURITY: the same closed tables as 21; the server counts, and each gift is handed over once.
-- =========================================================

alter table public.street_week_helpers add column if not exists things int not null default 0;       -- my effort this week
alter table public.street_week_helpers add column if not exists steps_paid int not null default 0;   -- my gifts already handed over
alter table public.street_weeks drop constraint if exists street_weeks_kind_check;
alter table public.street_weeks add constraint street_weeks_kind_check check (kind in ('stages', 'help', 'things', 'deeds'));

create or replace function public.weekly_rules() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"perHelper": 30, "maxGoal": 240, "helpsPerDay": 3, "helpGives": 5, "buildCounts": 20,
           "steps": [10, 20, 30], "extraEvery": 20, "maxExtras": 5}'::jsonb
$$;

-- How many gifts this much effort is worth: the 3 steps, then one more every 20
create or replace function public.street_week_steps(things int) returns int
language sql immutable set search_path = '' as $$
  select (select count(*) from jsonb_array_elements_text(public.weekly_rules() -> 'steps') s where things >= s::int)::int
    + greatest(0, least((public.weekly_rules() ->> 'maxExtras')::int,
        (things - (public.weekly_rules() -> 'steps' ->> -1)::int) / (public.weekly_rules() ->> 'extraEvery')::int))
$$;

-- The street's number for a week: from who helped the week before (the very first week: who ever helped)
create or replace function public.street_week_size(code text, for_week date) returns int
language sql stable security definer set search_path = '' as $$
  select least((public.weekly_rules() ->> 'maxGoal')::int, (public.weekly_rules() ->> 'perHelper')::int * greatest(1,
    case when exists (select 1 from public.street_weeks w where w.street = code and w.week < for_week)
      then (select count(*) from public.street_week_helpers h where h.street = code and h.week = for_week - 7 and h.points > 0)
      else (select count(*) from public.street_helpers h where h.street = code and h.points > 0) end))::int
$$;

-- Kind: 'things' = donate materials; 'deeds' = everything is built, so it's helping each other
create or replace function public.street_week_open(code text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.street_weeks where street = code and week = public.game_week()) then return; end if;
  insert into public.street_weeks (street, week, kind, goal) values (code, public.game_week(),
    case when exists (select 1 from public.street_projects p, public.street_options(p.progress) where p.street = code) then 'things' else 'deeds' end,
    public.street_week_size(code, public.game_week()))
  on conflict do nothing;
  delete from public.street_weeks where street = code and week < public.game_week() - 60;
end $$;

-- Somebody helped: it counts for them and for the street
create or replace function public.street_week_count(code text, who uuid, n int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.street_week_add(code, who, 0);   -- (their row for this week)
  update public.street_week_helpers set things = least(things + n, 1000000) where street = code and week = public.game_week() and user_id = who;
  update public.street_weeks set done = least(done + n, 1000000),
    reached_at = case when reached_at is null and done + n >= goal then now() else reached_at end
  where street = code and week = public.game_week();
end $$;

-- ---------------------------------------------------------
-- Functions of 20 and 21, now counting the help
-- ---------------------------------------------------------
create or replace function public.street_give(for_project text, for_stage int, item text, amount int) returns int
language plpgsql security definer set search_path = '' as $$
declare code text := public.street_open(); p public.street_projects; need int; have int; take int;
begin
  if amount is null or amount < 1 or amount > 100 then raise exception 'Bad amount'; end if;
  select * into p from public.street_projects where street = code;
  if p.project is distinct from for_project or coalesce((p.progress ->> p.project)::int, 0) is distinct from for_stage then return 0; end if;
  need := (public.street_rules() -> 'stages' -> p.project -> for_stage -> 'needs' ->> item)::int;
  if need is null then raise exception 'Not needed'; end if;
  have := coalesce((p.given ->> item)::int, 0);
  take := greatest(0, least(amount, need - have - public.street_npc_given(need, p.npc_share, p.stage_started)));
  if take = 0 then return 0; end if;
  update public.street_projects set given = given || jsonb_build_object(item, have + take) where street = code;
  perform public.street_add_points(code, auth.uid(), take * (public.street_rules() -> 'values' ->> item)::int);
  perform public.street_week_count(code, auth.uid(), take);
  perform public.street_advance(code);
  return take;
end $$;

create or replace function public.street_complete(code text, by_whom text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.street_projects; stage int;
begin
  select * into p from public.street_projects where street = code;
  stage := coalesce((p.progress ->> p.project)::int, 0);
  if by_whom ~ '^[0-9a-f-]{36}$' and exists (select 1 from auth.users where id = by_whom::uuid) then
    perform public.street_add_points(code, by_whom::uuid, (public.street_rules() ->> 'buildPoints')::int);
    perform public.street_week_count(code, by_whom::uuid, (public.weekly_rules() ->> 'buildCounts')::int);
  end if;
  perform public.street_thank_all(code, p.project, stage, by_whom);
  update public.street_projects set
    progress = progress || jsonb_build_object(p.project, stage + 1),
    builders = builders || jsonb_build_object(p.project, coalesce(builders -> p.project, '[]'::jsonb) || to_jsonb(by_whom))
  where street = code;
  perform public.street_start_stage(code, case when stage + 1 < public.street_stage_count(p.project) then p.project end);
end $$;

-- I helped a neighbor: counts 5, and the street gets a little of what it needs most, in my name.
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
  perform public.street_week_count(code, me, (r ->> 'helpGives')::int);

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

-- A game still open with the old version asks these two: "nothing" (it shows no goal until it reloads)
create or replace function public.street_week() returns jsonb
language sql security definer set search_path = '' as $$ select null::jsonb $$;
create or replace function public.street_week_prizes() returns setof date
language sql security definer set search_path = '' as $$ select null::date where false $$;

-- ---------------------------------------------------------
-- What the game calls
-- ---------------------------------------------------------

-- This week: the street's number, who helped (names only: nobody else's amount), my part, and my gifts waiting
create or replace function public.street_week_mission() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); code text := public.street_open(); w public.street_weeks; mine public.street_week_helpers;
begin
  select * into w from public.street_weeks where street = code and week = public.game_week();
  select * into mine from public.street_week_helpers where street = code and week = w.week and user_id = me;
  return jsonb_build_object(
    'week', w.week, 'ends', ((w.week + 7)::timestamp + interval '7 hours') at time zone 'UTC',
    'kind', w.kind, 'goal', w.goal, 'done', w.done, 'reached', w.reached_at is not null,
    'helpers', coalesce((select jsonb_agg(jsonb_build_object('id', h.user_id, 'name', left(f.snapshot ->> 'name', 20)) order by f.snapshot ->> 'name')
      from public.street_week_helpers h join public.profiles f on f.user_id = h.user_id
      where h.street = code and h.week = w.week and h.things > 0), '[]'::jsonb),
    'mine', coalesce(mine.things, 0),
    'hands', case when mine.help_day = public.game_day() then mine.day_helps else 0 end,
    'gifts', (select count(*) from public.street_week_helpers h join public.street_weeks k on k.street = h.street and k.week = h.week
      where h.user_id = me and (public.street_week_steps(h.things) > h.steps_paid
        or (k.reached_at is not null and h.things > 0 and h.prize_at is null))));
end $$;

-- My gifts, handed over ONCE (also from weeks before, if I was away): [{ week, from, to, together }]
-- from 1 to 3 = my 2nd and 3rd step; together = the street reached its number
create or replace function public.street_week_gifts() returns jsonb
language sql security definer set search_path = '' as $$
  with waiting as (
    select h.street, h.week, h.steps_paid, public.street_week_steps(h.things) as steps,
      (k.reached_at is not null and h.prize_at is null) as together
    from public.street_week_helpers h join public.street_weeks k on k.street = h.street and k.week = h.week
    where h.user_id = auth.uid() and h.things > 0
    for update of h
  ), given as (
    update public.street_week_helpers h set steps_paid = greatest(h.steps_paid, g.steps), prize_at = case when g.together then now() else h.prize_at end
    from waiting g where h.street = g.street and h.week = g.week and h.user_id = auth.uid() and (g.steps > g.steps_paid or g.together)
    returning h.week, g.steps_paid as was, g.steps, g.together
  )
  select coalesce(jsonb_agg(jsonb_build_object('week', week, 'from', was, 'to', greatest(was, steps), 'together', together) order by week), '[]'::jsonb) from given
$$;

-- ---------------------------------------------------------
-- THIS week, already begun with the old goal: what people gave still counts (about 4 points = 1 material)
-- ---------------------------------------------------------
update public.street_week_helpers h set things = least(60, ceil(h.points / 4.0)::int)
from public.street_weeks w where w.street = h.street and w.week = h.week and w.week = public.game_week() and w.kind in ('stages', 'help') and h.points > 0;
update public.street_weeks w set
  goal = public.street_week_size(w.street, w.week),
  done = coalesce((select sum(h.things) from public.street_week_helpers h where h.street = w.street and h.week = w.week), 0),
  kind = case when w.kind = 'stages' then 'things' else 'deeds' end
where w.week = public.game_week() and w.kind in ('stages', 'help');
update public.street_weeks set reached_at = now() where week = public.game_week() and reached_at is null and done >= goal;

revoke execute on function public.weekly_rules(), public.street_week_steps(int), public.street_week_size(text, date), public.street_week_open(text),
  public.street_week_count(text, uuid, int), public.street_complete(text, text), public.street_give(text, int, text, int), public.street_help(),
  public.street_week(), public.street_week_prizes(), public.street_week_mission(), public.street_week_gifts() from public, anon, authenticated;
grant execute on function public.street_give(text, int, text, int), public.street_help(), public.street_week(), public.street_week_prizes(),
  public.street_week_mission(), public.street_week_gifts() to authenticated;
