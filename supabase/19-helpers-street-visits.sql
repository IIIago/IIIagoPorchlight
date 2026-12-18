-- =========================================================
-- PORCHLIGHT: 19 - FRIENDS AS SPECIALISTS, AND VISITING A FRIEND'S STREET (2026-12-18)
-- Run this AFTER 07, 10, 11, 17 and 18, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe.
--
-- 1. HELPER JOBS. "I need Carpentry 5 to build my piano": your friends (any street) and your
--    street neighbors see it. The first one with the level takes it, comes to your house and
--    builds it. Nobody real in time? The game cancels it here and a made-up neighbor comes.
--      post_helper_job -> helper_board -> take_helper_job -> finish/leave -> settle_helper_job
-- 2. STREET VISITS. A friend from another street can see YOUR street (its houses from outside)
--    and walk in your park with you. They are guests: they can't give to the projects
--    (park_give only works on the street you live on) and they don't move in.
--      visit_street, invite_to_street, my_street_invites, people_cards, live channel "park:<visit id>"
--
-- SECURITY:
--   - The tables are closed; only these functions read or write them, and they check who you are.
--   - A street's INVITE CODE is never shown to a guest: whoever has it can move in. Guests get
--     another id, "visit_id", which only opens the park's live channel (and only for friends).
--   - Guests see the neighbors' houses from OUTSIDE: rooms and "About me" are taken out here.
--   - Someone the host removed from the street can't come back as a guest.
--   - HONEST LIMIT: skill levels, materials and tips still live in each browser, so the server can't
--     check that a helper really has the level. Only friends and neighbors can take a job, the
--     game checks the tip against its rules, and 10 jobs a day is the most anyone can do.
-- =========================================================

-- ---------------------------------------------------------
-- 1. HELPER JOBS
-- ---------------------------------------------------------
create table if not exists public.helper_jobs (
  id           bigint generated always as identity primary key,
  from_user    uuid not null references auth.users (id) on delete cascade,
  recipe       text not null check (recipe ~ '^[a-zA-Z]{1,30}$'),
  room         text not null check (room ~ '^[a-zA-Z]{1,20}$'),       -- where it will stand
  tip          int  not null check (tip between 0 and 10000),
  invited      uuid references auth.users (id) on delete set null,     -- asked someone by name (others can still help)
  posted_at    timestamptz not null default now(),
  helper       uuid references auth.users (id) on delete set null,
  taken_at     timestamptz,
  ends_at      timestamptz,                                            -- when the work is done
  closed_at    timestamptz                                             -- cancelled, or the asker got the furniture
);
create index if not exists helper_jobs_open on public.helper_jobs (from_user) where closed_at is null;
create index if not exists helper_jobs_helper on public.helper_jobs (helper, taken_at);
alter table public.helper_jobs enable row level security;
revoke all on public.helper_jobs from anon, authenticated;

-- Post a job. One at a time: a new one takes the place of one nobody took. Returns its id.
create or replace function public.post_helper_job(job_recipe text, job_room text, job_tip int, job_invited uuid default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare new_id bigint;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  perform pg_advisory_xact_lock(hashtext('helper_job:' || auth.uid()::text));   -- two tabs at once: one after the other
  -- An old one the game forgot (nobody took it, or the work ended long ago)? Close it.
  update public.helper_jobs set closed_at = now()
  where from_user = auth.uid() and closed_at is null and (taken_at is null or ends_at < now() - interval '1 day');
  if exists (select 1 from public.helper_jobs where from_user = auth.uid() and closed_at is null) then
    raise exception 'You already have a job posted';
  end if;
  if (select count(*) from public.helper_jobs where from_user = auth.uid() and posted_at > now() - interval '24 hours') >= 30 then
    raise exception 'Too many jobs today';
  end if;
  insert into public.helper_jobs (from_user, recipe, room, tip, invited)
  values (auth.uid(), job_recipe, job_room, job_tip, case when job_invited is not null and public.same_street(job_invited) then job_invited end)
  returning id into new_id;
  return new_id;
end $$;

-- The open jobs of my friends and my street neighbors (same_street = friend OR same street, file 07)
create or replace function public.helper_board()
returns table (id bigint, from_user uuid, recipe text, room text, tip int, invited_me boolean, posted_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with people as (
    select case when f.from_user = auth.uid() then f.to_user else f.from_user end as who
    from public.friendships f where f.accepted_at is not null and (f.from_user = auth.uid() or f.to_user = auth.uid())
    union
    select p.user_id from public.profiles p where p.street = public.my_street()
  )
  select j.id, j.from_user, j.recipe, j.room, j.tip, coalesce(j.invited = auth.uid(), false), j.posted_at
  from public.helper_jobs j join people on people.who = j.from_user
  where j.from_user <> auth.uid() and j.taken_at is null and j.closed_at is null and j.posted_at > now() - interval '3 days'
  order by j.posted_at limit 50
$$;

-- Take a job, in ONE step (nobody else can). work_seconds = how long it takes this helper.
create or replace function public.take_helper_job(job_id bigint, work_seconds int)
returns table (from_user uuid, recipe text, room text, tip int, ends_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if work_seconds is null or work_seconds < 1 or work_seconds > 604800 then raise exception 'Bad time'; end if;
  perform pg_advisory_xact_lock(hashtext('helper_take:' || auth.uid()::text));
  if exists (select 1 from public.helper_jobs where helper = auth.uid() and closed_at is null and ends_at > now()) then
    raise exception 'You are already helping someone';
  end if;
  if (select count(*) from public.helper_jobs where helper = auth.uid() and taken_at > now() - interval '24 hours') >= 10 then
    raise exception 'You helped 10 times today. Rest a little!';
  end if;
  return query
    update public.helper_jobs j set helper = auth.uid(), taken_at = now(), ends_at = now() + make_interval(secs => work_seconds)
    where j.id = job_id and j.taken_at is null and j.closed_at is null and j.from_user <> auth.uid() and public.same_street(j.from_user)
    returning j.from_user, j.recipe, j.room, j.tip, j.ends_at;
  if not found then raise exception 'Someone already took it (or it was cancelled)'; end if;
end $$;

-- The helper is done (maybe a little early: the mini-game saves time)
create or replace function public.finish_helper_job(job_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  update public.helper_jobs set ends_at = least(ends_at, now())
  where id = job_id and helper = auth.uid() and closed_at is null
$$;

-- The helper goes home early: the job is open again for someone else
create or replace function public.leave_helper_job(job_id bigint) returns void
language sql volatile security definer set search_path = '' as $$
  update public.helper_jobs set helper = null, taken_at = null, ends_at = null
  where id = job_id and helper = auth.uid() and closed_at is null and ends_at > now()
$$;

-- The asker looks at their own job: { status: 'open' | 'taken' | 'done' | 'closed', helper, name, taken_at, ends_at }
create or replace function public.my_helper_job(job_id bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'status', case when j.closed_at is not null then 'closed' when j.taken_at is null then 'open' when j.ends_at <= now() then 'done' else 'taken' end,
    'helper', j.helper, 'name', left(p.snapshot ->> 'name', 20), 'taken_at', j.taken_at, 'ends_at', j.ends_at)
  from public.helper_jobs j left join public.profiles p on p.user_id = j.helper
  where j.id = job_id and j.from_user = auth.uid()
$$;

-- The asker cancels it, only if nobody took it yet. true = cancelled.
create or replace function public.cancel_helper_job(job_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.helper_jobs set closed_at = now()
  where id = job_id and from_user = auth.uid() and taken_at is null and closed_at is null;
  return found;
end $$;

-- The work is done: the asker takes the furniture. true ONCE only.
create or replace function public.settle_helper_job(job_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.helper_jobs set closed_at = now()
  where id = job_id and from_user = auth.uid() and taken_at is not null and ends_at <= now() and closed_at is null;
  return found;
end $$;

-- ---------------------------------------------------------
-- 2. VISITING A FRIEND'S STREET
-- ---------------------------------------------------------
alter table public.streets add column if not exists visit_id uuid not null default gen_random_uuid();
create unique index if not exists streets_visit_id on public.streets (visit_id);

-- May this player come in as a guest? A friend of someone who lives there, and not removed by the host.
create or replace function public.is_street_guest(street_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and not exists (select 1 from public.street_removed r where r.street = street_code and r.user_id = auth.uid())
    and exists (
      select 1 from public.profiles p join public.friendships f
        on f.accepted_at is not null and ((f.from_user = auth.uid() and f.to_user = p.user_id) or (f.to_user = auth.uid() and f.from_user = p.user_id))
      where p.street = street_code)
$$;

-- My friend's street, from outside: its name, its houses (no rooms, no "About me") and its merry-go-round
create or replace function public.visit_street(friend uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare their_code text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not public.is_friend(friend) then raise exception 'Only friends can visit your street'; end if;
  select p.street into their_code from public.profiles p where p.user_id = friend;
  if their_code is null then raise exception 'Your friend doesn''t live on a street yet'; end if;
  if their_code = public.my_street() then raise exception 'You live on the same street'; end if;
  if not public.is_street_guest(their_code) then raise exception 'You can''t visit this street'; end if;
  return jsonb_build_object(
    'visit_id', (select s.visit_id from public.streets s where s.code = their_code),
    'name', (select s.name from public.streets s where s.code = their_code),
    'merry', exists (select 1 from public.park_builds b where b.street = their_code and b.thing = 'merry' and b.done_at is not null),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('user_id', h.user_id, 'snapshot', h.snapshot - 'rooms' - 'bio', 'updated_at', h.updated_at) order by h.joined_at), '[]'::jsonb)
               from (select * from public.profiles p where p.street = their_code order by p.joined_at limit 9) h));
end $$;

-- "Come and see our street!": an invitation to a friend (they can come without one too)
create table if not exists public.street_invites (
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user   uuid not null references auth.users (id) on delete cascade,
  sent_at   timestamptz not null default now(),
  seen_at   timestamptz,
  primary key (from_user, to_user)
);
alter table public.street_invites enable row level security;
revoke all on public.street_invites from anon, authenticated;

create or replace function public.invite_to_street(friend uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if public.my_street() is null then raise exception 'Join a street first'; end if;
  if not public.is_friend(friend) then raise exception 'Only friends can visit your street'; end if;
  if exists (select 1 from public.street_invites where from_user = auth.uid() and to_user = friend and sent_at > now() - interval '10 minutes') then
    raise exception 'You invited them a moment ago. Give them a little time!';
  end if;
  insert into public.street_invites (from_user, to_user) values (auth.uid(), friend)
  on conflict (from_user, to_user) do update set sent_at = now(), seen_at = null;
end $$;

-- My new invitations (the last day), each one told ONCE
create or replace function public.my_street_invites() returns table (from_user uuid, street_name text)
language sql volatile security definer set search_path = '' as $$
  with told as (
    update public.street_invites i set seen_at = now()
    where i.to_user = auth.uid() and i.seen_at is null and i.sent_at > now() - interval '24 hours' and public.is_friend(i.from_user)
    returning i.from_user)
  select told.from_user, s.name from told
  join public.profiles p on p.user_id = told.from_user join public.streets s on s.code = p.street
$$;

-- Who is that in the park? Name, number, look, last seen: what "Find people" (file 07) shows to anyone
create or replace function public.people_cards(people uuid[])
returns table (user_id uuid, snapshot jsonb, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, jsonb_build_object('name', p.snapshot -> 'name', 'playerId', p.snapshot -> 'playerId', 'look', p.snapshot -> 'look'), p.updated_at
  from public.profiles p where auth.uid() is not null and p.user_id = any (people[1:20])
$$;

-- street_info (replaces the one in 18): the same, plus the visit_id of MY street (for the park's channel)
create or replace function public.street_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'host', public.street_host(public.my_street()),
    'name', (select s.name from public.streets s where s.code = public.my_street()),
    'visit_id', (select s.visit_id from public.streets s where s.code = public.my_street()),
    'removed', case when public.street_host(public.my_street()) = auth.uid() then coalesce((
      select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', left(p.snapshot ->> 'name', 20)) order by r.removed_at desc)
      from public.street_removed r left join public.profiles p on p.user_id = r.user_id
      where r.street = public.my_street()), '[]'::jsonb) else '[]'::jsonb end)
$$;

-- The park's live channel, "park:<visit id>": who lives there, and their friends as guests
create or replace function public.can_join_park(live_topic text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare found_code text;
begin
  if auth.uid() is null or live_topic !~ '^park:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return false; end if;
  select s.code into found_code from public.streets s where s.visit_id = substr(live_topic, 6)::uuid;
  return found_code is not null and (found_code = public.my_street() or public.is_street_guest(found_code));
end $$;

drop policy if exists "guests can listen in the park" on realtime.messages;
create policy "guests can listen in the park" on realtime.messages
  for select to authenticated
  using (realtime.messages.extension in ('presence', 'broadcast') and public.can_join_park((select realtime.topic())));

drop policy if exists "guests can talk in the park" on realtime.messages;
create policy "guests can talk in the park" on realtime.messages
  for insert to authenticated
  with check (realtime.messages.extension in ('presence', 'broadcast') and public.can_join_park((select realtime.topic())));

-- ---------------------------------------------------------
-- Who may call what: signed-in players only
-- ---------------------------------------------------------
revoke execute on function public.is_street_guest(text) from public, anon, authenticated;
revoke execute on function public.post_helper_job(text, text, int, uuid), public.helper_board(), public.take_helper_job(bigint, int),
  public.finish_helper_job(bigint), public.leave_helper_job(bigint), public.my_helper_job(bigint), public.cancel_helper_job(bigint),
  public.settle_helper_job(bigint), public.visit_street(uuid), public.invite_to_street(uuid), public.my_street_invites(),
  public.people_cards(uuid[]), public.street_info(), public.can_join_park(text) from public, anon;
grant execute on function public.post_helper_job(text, text, int, uuid), public.helper_board(), public.take_helper_job(bigint, int),
  public.finish_helper_job(bigint), public.leave_helper_job(bigint), public.my_helper_job(bigint), public.cancel_helper_job(bigint),
  public.settle_helper_job(bigint), public.visit_street(uuid), public.invite_to_street(uuid), public.my_street_invites(),
  public.people_cards(uuid[]), public.street_info(), public.can_join_park(text) to authenticated;
