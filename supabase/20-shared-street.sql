-- =========================================================
-- PORCHLIGHT: 20 - SHARED STREET PROJECTS (2026-12-18)
-- Run this AFTER 02 and 10, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe. (It doesn't need 19.)
-- If you already ran 21-weekly-goal.sql, run 21 again after this one.
--
-- One street, ONE park. Until now every player had their own copy of the street's projects (the
-- park, lamps, garden...). Now each street has one, kept here, and everybody builds the same one.
--   - Everyone gives to the same pot. Made-up neighbors still give a part, but less for every real
--     player on the street (npcShare - npcShareLess each): friends take their place.
--   - Someone with the level builds a stage (or a made-up neighbor does).
--   - A stage done: everyone who helped gets a thank-you (street_thanks), also if they were away.
--   - A project done: the street votes for the next one. Everybody voted = no need to wait.
--   - The MOST ADVANCED neighbor's progress counts when a street starts sharing. Each player can
--     bring what they built alone to a street ONCE, so nobody finishes streets by moving around.
--
-- There is no clock on the server: whoever asks first after a time is up moves things on
-- (street_advance: the made-up neighbors' part, a build that ended, a vote that closed).
--
-- The NUMBERS in street_rules() must be the same as RULES.streetProjects in game-rules.js.
--
-- SECURITY:
--   - The tables are closed. Only the functions below touch them, and only for YOUR street.
--   - HONEST LIMIT: materials, levels and what you built alone still live in each browser, so a
--     cheater could give wood they don't have, or say "my park was finished". The worst they can do
--     is finish their own street's projects sooner.
-- =========================================================

create table if not exists public.street_projects (
  street        text primary key references public.streets (code) on delete cascade,
  progress      jsonb not null default '{}'::jsonb,     -- stages built: { "park": 5, "lamps": 1 }
  builders      jsonb not null default '{}'::jsonb,     -- who built each: { "park": ["street", "<user id>", "n3"] }
  project       text,                                   -- being built now (null = voting, or all done)
  given         jsonb not null default '{}'::jsonb,     -- the pot of this stage: { "wood": 40 }
  npc_share     numeric not null default 0,             -- how much of the needs made-up neighbors give this stage
  stage_started timestamptz not null default now(),
  build_by      text,                                   -- who is building now: a user id, or "n3"
  build_started timestamptz,
  build_ends    timestamptz,
  vote_ends     timestamptz
);
create table if not exists public.street_helpers (
  street       text not null references public.streets (code) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  points       int not null default 0,                  -- all they gave to this street (the plaque)
  stage_points int not null default 0,                  -- to the stage being built (the thank-you)
  primary key (street, user_id)
);
create table if not exists public.street_votes (
  street  text not null references public.streets (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  choice  text not null,
  primary key (street, user_id)
);
create table if not exists public.street_thank_yous (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references auth.users (id) on delete cascade,
  project  text not null,
  stage    int not null,
  points   int not null,
  built_by text not null
);
create index if not exists street_thank_yous_user on public.street_thank_yous (user_id);
create table if not exists public.street_brought (     -- who already brought what they built alone
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.street_projects enable row level security;
alter table public.street_helpers enable row level security;
alter table public.street_votes enable row level security;
alter table public.street_thank_yous enable row level security;
alter table public.street_brought enable row level security;
revoke all on public.street_projects, public.street_helpers, public.street_votes, public.street_thank_yous, public.street_brought from anon, authenticated;

-- ---------------------------------------------------------
-- The rules (the same numbers as game-rules.js). build = hours a made-up neighbor takes; none = no builder needed
-- ---------------------------------------------------------
create or replace function public.street_rules() returns jsonb
language sql immutable set search_path = '' as $$ select '{
  "npcShare": 0.6, "npcShareLess": 0.1, "npcFillHours": 72, "voteHours": 12, "buildPoints": 150,
  "order": ["park", "lamps", "drains", "garden", "busStop", "monument"],
  "values": {"wood": 3, "metal": 4, "parts": 6, "cloth": 4, "herbs": 3, "flowers": 3, "fish": 5, "crops": 2},
  "stages": {
    "park": [
      {"needs": {"metal": 40, "parts": 20}},
      {"needs": {"wood": 120, "metal": 30, "herbs": 30}, "build": 4},
      {"needs": {"wood": 80, "metal": 80, "parts": 60}, "build": 6},
      {"needs": {"metal": 60, "parts": 80, "flowers": 60, "fish": 30}, "build": 8},
      {"needs": {"wood": 150, "crops": 60, "cloth": 40}, "build": 8}],
    "lamps": [
      {"needs": {"metal": 60, "wood": 20}},
      {"needs": {"parts": 60, "metal": 30}, "build": 4},
      {"needs": {"parts": 40, "cloth": 20}, "build": 4}],
    "drains": [
      {"needs": {"metal": 50, "parts": 30}},
      {"needs": {"wood": 60, "herbs": 40}, "build": 4},
      {"needs": {"herbs": 40, "flowers": 40, "crops": 20}}],
    "garden": [
      {"needs": {"wood": 40, "crops": 20}},
      {"needs": {"herbs": 40, "flowers": 30}, "build": 3},
      {"needs": {"metal": 30, "fish": 20}}],
    "busStop": [
      {"needs": {"metal": 40, "wood": 30}},
      {"needs": {"wood": 40, "cloth": 30}, "build": 4},
      {"needs": {"parts": 40, "metal": 20}, "build": 4}],
    "monument": [
      {"needs": {"metal": 80, "wood": 40}},
      {"needs": {"parts": 80, "metal": 40}, "build": 6},
      {"needs": {"wood": 60, "flowers": 40, "cloth": 30}, "build": 6}]
  }}'::jsonb $$;

-- How many stages a project has, and how many are built on a street
create or replace function public.street_stage_count(which text) returns int
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_array_length(public.street_rules() -> 'stages' -> which), 0)
$$;

-- The projects still to build, in order
create or replace function public.street_options(done jsonb) returns setof text
language sql immutable set search_path = '' as $$
  select o.id from jsonb_array_elements_text(public.street_rules() -> 'order') with ordinality o(id, n)
  where coalesce((done ->> o.id)::int, 0) < public.street_stage_count(o.id) order by o.n
$$;

-- What made-up neighbors gave of one material so far: it grows with time (street.js npcGiven)
create or replace function public.street_npc_given(need int, share numeric, since timestamptz) returns int
language sql stable set search_path = '' as $$
  select floor(need * share * least(1, greatest(0, extract(epoch from now() - since) / 3600
    / (public.street_rules() ->> 'npcFillHours')::numeric)))::int
$$;

-- ---------------------------------------------------------
-- Inside helpers. The caller has locked the street's row (one at a time per street).
-- ---------------------------------------------------------

-- Starts the next stage (or a project): an empty pot, and the made-up neighbors' part for the players living here now
create or replace function public.street_start_stage(code text, which text) returns void
language plpgsql security definer set search_path = '' as $$
declare players int; r jsonb := public.street_rules();
begin
  select count(*) into players from public.profiles where street = code;
  update public.street_projects set project = which, given = '{}'::jsonb, stage_started = now(),
    npc_share = greatest(0, (r ->> 'npcShare')::numeric - (r ->> 'npcShareLess')::numeric * greatest(0, players - 1)),
    build_by = null, build_started = null, build_ends = null, vote_ends = null
  where street = code;
  delete from public.street_votes where street = code;
end $$;

-- Everyone who gave to this stage gets a thank-you (the game turns the points into gold and hearts)
create or replace function public.street_thank_all(code text, which text, stage int, by_whom text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.street_thank_yous (user_id, project, stage, points, built_by)
  select h.user_id, which, street_thank_all.stage, h.stage_points, by_whom from public.street_helpers h where h.street = code and h.stage_points > 0;
  update public.street_helpers set stage_points = 0 where street = code and stage_points > 0;
end $$;

create or replace function public.street_add_points(code text, who uuid, n int) returns void
language sql security definer set search_path = '' as $$
  insert into public.street_helpers as h (street, user_id, points, stage_points) values (code, who, n, n)
  on conflict (street, user_id) do update set points = least(h.points + n, 1000000000), stage_points = least(h.stage_points + n, 1000000000)
$$;

-- The stage being built is done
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
  update public.street_projects set
    progress = progress || jsonb_build_object(p.project, stage + 1),
    builders = builders || jsonb_build_object(p.project, coalesce(builders -> p.project, '[]'::jsonb) || to_jsonb(by_whom))
  where street = code;
  perform public.street_start_stage(code, case when stage + 1 < public.street_stage_count(p.project) then p.project end);
end $$;

create or replace function public.street_materials_in(p public.street_projects) returns boolean
language sql stable set search_path = '' as $$
  select p.project is not null and not exists (
    select 1 from jsonb_each_text(public.street_rules() -> 'stages' -> p.project -> coalesce((p.progress ->> p.project)::int, 0) -> 'needs') n
    where coalesce((p.given ->> n.key)::int, 0) + public.street_npc_given(n.value::int, p.npc_share, p.stage_started) < n.value::int)
$$;

-- Moves everything on that time (or the last gift) decided
create or replace function public.street_advance(code text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.street_projects; winner text;
begin
  for i in 1..10 loop
    select * into p from public.street_projects where street = code;
    if p.project is null then
      if not exists (select 1 from public.street_options(p.progress)) then return; end if;        -- everything is built!
      if p.vote_ends is null then
        update public.street_projects set vote_ends = now() + (public.street_rules() ->> 'voteHours')::int * interval '1 hour' where street = code;
        return;
      end if;
      -- Time's up, or everybody who lives here voted
      if now() < p.vote_ends and exists (select 1 from public.profiles m where m.street = code
          and not exists (select 1 from public.street_votes v where v.street = code and v.user_id = m.user_id)) then return; end if;
      select o.id into winner from public.street_options(p.progress) with ordinality o(id, n)
      order by (select count(*) from public.street_votes v join public.profiles m on m.user_id = v.user_id and m.street = code
                where v.street = code and v.choice = o.id) desc, o.n limit 1;
      perform public.street_start_stage(code, winner);
    elsif p.build_by is not null then
      if now() < p.build_ends then return; end if;
      perform public.street_complete(code, p.build_by);
    elsif not public.street_materials_in(p) then return;
    elsif (public.street_rules() -> 'stages' -> p.project -> coalesce((p.progress ->> p.project)::int, 0)) ? 'build' then return;   -- someone has to build it
    else perform public.street_complete(code, 'street');
    end if;
  end loop;
end $$;

-- What somebody built alone counts here too: for every project, the most advanced wins
create or replace function public.street_merge(code text, theirs jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.street_projects; which text; have int; n int; r jsonb := public.street_rules(); next_one text;
begin
  if theirs is null or jsonb_typeof(theirs) <> 'object' then return; end if;
  for which in select jsonb_array_elements_text(r -> 'order') loop
    select * into p from public.street_projects where street = code;
    continue when jsonb_typeof(theirs -> which) is distinct from 'number';          -- (it comes from a browser: only real numbers)
    n := floor(least(greatest((theirs ->> which)::numeric, 0), public.street_stage_count(which)))::int;
    have := coalesce((p.progress ->> which)::int, 0);
    continue when n <= have;
    if which = p.project then perform public.street_thank_all(code, which, have, 'street'); end if;   -- what people gave isn't lost
    update public.street_projects set
      progress = progress || jsonb_build_object(which, n),
      builders = builders || jsonb_build_object(which, coalesce(builders -> which, '[]'::jsonb)
        || (select jsonb_agg('street'::text) from generate_series(1, n - have)))
    where street = code;
    if which = p.project then
      perform public.street_start_stage(code, case when n < public.street_stage_count(which) then which end);
    end if;
  end loop;
  -- Nothing being built and no vote yet? The park comes first; then something already started.
  select * into p from public.street_projects where street = code;
  if p.project is null and p.vote_ends is null then
    select o.id into next_one from public.street_options(p.progress) with ordinality o(id, n)
    where o.id = 'park' or coalesce((p.progress ->> o.id)::int, 0) > 0
    order by (o.id = 'park') desc, (p.progress ->> o.id)::int desc, o.n limit 1;
    if next_one is not null then perform public.street_start_stage(code, next_one); end if;
  end if;
end $$;

-- My street's code, its row made and LOCKED until this call ends, and everything up to date
create or replace function public.street_open() returns text
language plpgsql security definer set search_path = '' as $$
declare code text := public.my_street(); made boolean; member record;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if code is null then raise exception 'Join a street first'; end if;
  insert into public.street_projects (street) values (code) on conflict do nothing;
  made := found;
  perform 1 from public.street_projects where street = code for update;
  if made then   -- the first time: everyone's published progress, the most advanced counts
    perform public.street_merge(code, '{}'::jsonb);
    for member in select snapshot -> 'projects' as projects from public.profiles where street = code loop
      perform public.street_merge(code, member.projects);
    end loop;
  end if;
  perform public.street_advance(code);
  return code;
end $$;

-- ---------------------------------------------------------
-- What the game calls
-- ---------------------------------------------------------

-- Everything about my street's projects. bring = { "progress": { "park": 2 }, "points": 120 }: what I built alone (counts once)
create or replace function public.street_state(bring jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); code text := public.street_open(); p public.street_projects; n int;
begin
  if bring is not null and jsonb_typeof(bring) = 'object' then
    insert into public.street_brought (user_id) values (me) on conflict do nothing;
    if found then
      perform public.street_merge(code, bring -> 'progress');
      if jsonb_typeof(bring -> 'points') = 'number' then
        n := floor(least(greatest((bring ->> 'points')::numeric, 0), 20000))::int;
        insert into public.street_helpers as h (street, user_id, points) values (code, me, n)
        on conflict (street, user_id) do update set points = h.points + n;
      end if;
      perform public.street_advance(code);
    end if;
  end if;
  select * into p from public.street_projects where street = code;
  return jsonb_build_object(
    'progress', p.progress, 'builders', p.builders, 'project', p.project, 'given', p.given,
    'npc_share', p.npc_share, 'stage_started', p.stage_started,
    'build', case when p.build_by is not null then jsonb_build_object('by', p.build_by, 'started', p.build_started, 'ends', p.build_ends) end,
    'vote', case when p.vote_ends is not null then jsonb_build_object('ends', p.vote_ends,
      'mine', (select v.choice from public.street_votes v where v.street = code and v.user_id = me),
      'votes', coalesce((select jsonb_object_agg(c.choice, c.n) from (select v.choice, count(*) as n from public.street_votes v
        join public.profiles m on m.user_id = v.user_id and m.street = code where v.street = code group by v.choice) c), '{}'::jsonb)) end,
    'mine', coalesce((select jsonb_build_object('points', h.points, 'stage_points', h.stage_points)
      from public.street_helpers h where h.street = code and h.user_id = me), '{"points": 0, "stage_points": 0}'::jsonb),
    -- the plaque, and the names of everyone who built something (also if they moved out)
    'helpers', coalesce((select jsonb_agg(jsonb_build_object('id', h.user_id, 'points', h.points) order by h.points desc)
      from (select * from public.street_helpers where street = code and points > 0 order by points desc limit 20) h), '[]'::jsonb),
    'names', coalesce((select jsonb_object_agg(f.user_id, left(f.snapshot ->> 'name', 20)) from public.profiles f
      where f.user_id in (select h.user_id from public.street_helpers h where h.street = code)
         or f.user_id::text = p.build_by), '{}'::jsonb),
    'thanks', (select count(*) from public.street_thank_yous t where t.user_id = me));
end $$;

-- I give some of one material to THIS stage. Returns how much was taken (0 if the street already moved on)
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
  perform public.street_advance(code);
  return take;
end $$;

-- Someone starts building: me (seconds = how long it takes me), or a made-up neighbor ("n3", the stage's hours)
create or replace function public.street_build(for_project text, for_stage int, seconds int, npc text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare code text := public.street_open(); p public.street_projects; hours int;
begin
  select * into p from public.street_projects where street = code;
  if p.project is distinct from for_project or coalesce((p.progress ->> p.project)::int, 0) is distinct from for_stage then raise exception 'The street already moved on'; end if;
  if p.build_by is not null then raise exception 'Someone is building it already'; end if;
  hours := (public.street_rules() -> 'stages' -> p.project -> for_stage ->> 'build')::int;
  if hours is null or not public.street_materials_in(p) then raise exception 'Materials first'; end if;
  if npc is not null and npc !~ '^n[0-9]$' then raise exception 'Nobody'; end if;
  update public.street_projects set build_by = coalesce(npc, auth.uid()::text), build_started = now(),
    build_ends = now() + case when npc is not null then hours * interval '1 hour'
      else least(greatest(coalesce(seconds, 0), 1), hours * 3600) * interval '1 second' end
  where street = code;
end $$;

-- My build is over: finished (a little before the server's time: tapping makes work faster), or I gave up
create or replace function public.street_build_end(finished boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare code text := public.street_open();
begin
  if finished then
    update public.street_projects set build_ends = now() where street = code and build_by = auth.uid()::text;
    perform public.street_advance(code);
  else
    update public.street_projects set build_by = null, build_started = null, build_ends = null where street = code and build_by = auth.uid()::text;
  end if;
end $$;

create or replace function public.street_vote(for_project text) returns void
language plpgsql security definer set search_path = '' as $$
declare code text := public.street_open(); p public.street_projects;
begin
  select * into p from public.street_projects where street = code;
  if p.vote_ends is null then raise exception 'The vote is over'; end if;
  if for_project is null or not exists (select 1 from public.street_options(p.progress) o(id) where o.id = for_project) then raise exception 'Not an option'; end if;
  insert into public.street_votes (street, user_id, choice) values (code, auth.uid(), for_project)
  on conflict (street, user_id) do update set choice = excluded.choice;
  perform public.street_advance(code);
end $$;

-- My thank-yous, handed over ONCE (deleted as they're read)
create or replace function public.street_thanks() returns table (project text, stage int, points int, built_by text)
language sql security definer set search_path = '' as $$
  with mine as (delete from public.street_thank_yous t where t.user_id = auth.uid() returning t.*)
  select mine.project, mine.stage, mine.points, mine.built_by from mine order by mine.id
$$;

-- Who may call what: the game only gets the last six
revoke execute on function public.street_rules(), public.street_stage_count(text), public.street_options(jsonb),
  public.street_npc_given(int, numeric, timestamptz), public.street_start_stage(text, text), public.street_thank_all(text, text, int, text),
  public.street_add_points(text, uuid, int), public.street_complete(text, text), public.street_materials_in(public.street_projects),
  public.street_advance(text), public.street_merge(text, jsonb), public.street_open(),
  public.street_state(jsonb), public.street_give(text, int, text, int), public.street_build(text, int, int, text),
  public.street_build_end(boolean), public.street_vote(text), public.street_thanks() from public, anon, authenticated;
grant execute on function public.street_state(jsonb), public.street_give(text, int, text, int), public.street_build(text, int, int, text),
  public.street_build_end(boolean), public.street_vote(text), public.street_thanks() to authenticated;
