-- =========================================================
-- PORCHLIGHT: 09 - FEEDBACK AND "WHO CAME BACK?" (2026-12-16)
-- Run this AFTER 08-rankings.sql, in the Supabase SQL Editor,
-- BEFORE you send the game to friends: days are counted from the moment you run it.
-- Running it again is safe (it keeps everything).
--
-- 1. The Feedback app: players send you ideas and bugs (feedback.js).
-- 2. "Who came back?": which days each player played (admin.js).
--
-- SECURITY:
--   - Nobody can read or write these tables directly, only call the functions.
--   - A player can only SEND: not read other people's feedback, at most 10 a day,
--     at most 1000 letters (so nobody can fill your free space).
--   - Reading needs is_admin() (06-admin.sql): the server checks, every time.
--   - The text is written by players: the game shows it as TEXT, never as HTML.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Feedback
-- ---------------------------------------------------------
create table if not exists public.feedback (
  id        bigint generated always as identity primary key,
  from_user uuid not null references auth.users (id) on delete cascade,
  kind      text not null check (kind in ('idea', 'bug', 'love')),
  body      text not null check (char_length(body) between 3 and 1000),
  info      text not null default '' check (char_length(info) <= 100),   -- "level 4, phone" (helps to find a bug)
  sent_at   timestamptz not null default now(),
  done      boolean not null default false                                -- you read it / fixed it
);
create index if not exists feedback_from on public.feedback (from_user, sent_at);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

create or replace function public.send_feedback(feedback_kind text, feedback_body text, feedback_info text) returns void
language plpgsql security definer set search_path = '' as $$
declare clean text := btrim(coalesce(feedback_body, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if feedback_kind is null or feedback_kind not in ('idea', 'bug', 'love') then raise exception 'Pick what it is first'; end if;
  if char_length(clean) < 3 then raise exception 'Write a little more'; end if;
  if char_length(clean) > 1000 then raise exception 'That is too long'; end if;
  if (select count(*) from public.feedback where from_user = auth.uid() and sent_at > now() - interval '1 day') >= 10 then
    raise exception 'You already sent 10 today. Thank you! More tomorrow.';
  end if;
  insert into public.feedback (from_user, kind, body, info)
    values (auth.uid(), feedback_kind, clean, left(coalesce(feedback_info, ''), 100));
end $$;

-- ADMIN: the last 200, the ones you didn't mark as done first
create or replace function public.admin_feedback()
returns table (id bigint, name text, email text, kind text, body text, info text, sent_at timestamptz, done boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Only the game owner can do that'; end if;
  return query
    select f.id, left(p.snapshot ->> 'name', 20), u.email::text, f.kind, f.body, f.info, f.sent_at, f.done
    from public.feedback f
    join auth.users u on u.id = f.from_user
    left join public.profiles p on p.user_id = f.from_user
    order by f.done, f.sent_at desc
    limit 200;
end $$;

create or replace function public.admin_feedback_done(feedback_id bigint, is_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only the game owner can do that'; end if;
  update public.feedback set done = coalesce(is_done, true) where id = feedback_id;
end $$;

-- ---------------------------------------------------------
-- 2. Who came back?
-- ---------------------------------------------------------
-- One row per player per day they played. (Only the day: not what they did, not for how long.)
create table if not exists public.play_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  primary key (user_id, day)
);
alter table public.play_days enable row level security;
revoke all on public.play_days from anon, authenticated;

-- A day starts at 4:00 in the morning in Brazil, like in the game: playing until 1:00 is still
-- "today", not "came back tomorrow". (Players somewhere else? Change the time zone here.)
create or replace function public.play_day(moment timestamptz) returns date
language sql stable set search_path = '' as $$
  select ((moment at time zone 'America/Sao_Paulo') - interval '4 hours')::date;
$$;

-- Every time a game is saved, remember today. The game only saves when someone really plays.
create or replace function public.note_play_day() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.play_days (user_id, day) values (new.user_id, public.play_day(now())) on conflict do nothing;
  return null;
exception when others then
  return null;   -- counting days must NEVER stop someone's game from being saved
end $$;

drop trigger if exists saves_note_day on public.saves;
create trigger saves_note_day after insert or update on public.saves
  for each row execute function public.note_play_day();

-- ADMIN: each player's days. (The percentages are counted in admin.js.)
-- counted = false: the owner, and accounts from before we started counting days
create or replace function public.admin_returns()
returns table (user_id uuid, name text, email text, joined date, days date[], today date, counted boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare started date;
begin
  if not public.is_admin() then raise exception 'Only the game owner can do that'; end if;
  select min(d.day) into started from public.play_days d;
  return query
    select u.id, left(p.snapshot ->> 'name', 20), u.email::text, public.play_day(u.created_at),
      coalesce((select array_agg(d.day order by d.day) from public.play_days d where d.user_id = u.id), '{}'::date[]),
      public.play_day(now()),
      coalesce(public.play_day(u.created_at) >= started, false)
        and not exists (select 1 from public.admins a where a.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.user_id = u.id
    order by u.created_at desc;
end $$;

-- Who may call what
revoke execute on function public.send_feedback(text, text, text), public.admin_feedback(), public.admin_feedback_done(bigint, boolean),
  public.admin_returns(), public.play_day(timestamptz), public.note_play_day() from public, anon, authenticated;
grant execute on function public.send_feedback(text, text, text), public.admin_feedback(), public.admin_feedback_done(bigint, boolean),
  public.admin_returns() to authenticated;
