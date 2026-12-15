-- =========================================================
-- PORCHLIGHT: 08 - RANKINGS (players' feedback, 2026-12-15)
-- Run this AFTER 07-social.sql, in the Supabase SQL Editor.
-- Running it again is safe (it keeps the scores).
--
-- One row per player per ranking ("board"): the best mini-game scores,
-- and where you are with gold, hearts, level...
--
-- SECURITY:
--   - Nobody can read or write the table itself, only call the 2 functions.
--   - A player can only write THEIR OWN scores (auth.uid()), only on the boards
--     listed here, and never more than what's possible in the game.
--   - The ranking only shows public things: name, id number, look, last seen.
--   - Still true: the BROWSER counts the points. A cheater can send a possible but
--     fake score. To take a cheater out of every ranking, run this by hand:
--       update public.scores set hidden = true where user_id = '...';
--     (Deleting the row isn't enough: their game would send the score again.)
-- =========================================================

create table if not exists public.scores (
  user_id    uuid not null references auth.users (id) on delete cascade,
  board      text not null,
  score      bigint not null check (score >= 0),
  reached_at timestamptz not null default now(),   -- a tie: who got there first is higher
  hidden     boolean not null default false,       -- true = a cheater: only you can change it, here in the SQL Editor
  primary key (user_id, board)
);
create index if not exists scores_board on public.scores (board, score desc, reached_at);
alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;

-- Send my scores: { "match": 48, "gold": 1200 }. Unknown boards and impossible numbers are ignored.
create or replace function public.submit_scores(new_scores jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b record;
  n numeric;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if jsonb_typeof(new_scores) <> 'object' then raise exception 'Bad scores'; end if;
  -- name, the most that's possible, keep the best? (true = a record, false = how you are NOW)
  -- The same list as RULES.rankings in game-rules.js
  for b in select * from (values
    ('timing',     500::numeric, true),
    ('chop',       300,          true),
    ('catch',      60,           true),
    ('match',      1000,         true),
    ('whack',      60,           true),
    ('memory',     125,          true),
    ('level',      100000000,    false),
    ('gold',       100000000,    false),
    ('hearts',     100000000,    false),
    ('donations',  1000000000,   false),
    ('comfort',    100000,       false),
    ('collection', 1000,         false),
    ('clicks',     1000000000,   false)
  ) as boards (name, most, keep_best)
  loop
    continue when jsonb_typeof(new_scores -> b.name) is distinct from 'number';
    n := floor((new_scores ->> b.name)::numeric);
    continue when n < 0 or n > b.most;
    insert into public.scores as s (user_id, board, score) values (auth.uid(), b.name, n)
    on conflict (user_id, board) do update set score = excluded.score, reached_at = now()
      where case when b.keep_best then excluded.score > s.score else excluded.score <> s.score end;
  end loop;
end $$;

-- The top 10 of one board, plus YOUR row (even if you are 57th)
create or replace function public.top_scores(which_board text)
returns table (place bigint, user_id uuid, name text, player_id text, look jsonb, last_seen timestamptz, score bigint)
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select row_number() over (order by s.score desc, s.reached_at) as place, s.score, p.user_id, p.snapshot, p.updated_at
    from public.scores s
    join public.profiles p on p.user_id = s.user_id
    where s.board = which_board and s.score > 0 and not s.hidden
  )
  select r.place, r.user_id, left(r.snapshot ->> 'name', 20), r.snapshot ->> 'playerId', r.snapshot -> 'look', r.updated_at, r.score
  from ranked r
  where r.place <= 10 or r.user_id = auth.uid()
  order by r.place
$$;

-- Only signed-in players may call them
revoke execute on function public.submit_scores(jsonb), public.top_scores(text) from public, anon;
grant execute on function public.submit_scores(jsonb), public.top_scores(text) to authenticated;
