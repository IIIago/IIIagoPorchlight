-- =========================================================
-- PORCHLIGHT: 13 - GIVE UP, TROPHIES AND THE "WITH FRIENDS" RANKINGS (2026-12-18)
-- Run this AFTER 08-rankings.sql and 12-four-in-a-row.sql, in the Supabase SQL Editor.
-- Running it again is safe (it keeps every game and score).
--
-- What changes (from the first test with a friend):
--   1. Four in a Row: "Give up" always ends the game and the other player wins, even before
--      the 2nd move. Before, a game with less than 2 moves was deleted ("Cancel").
--      So there is always ONE game with each friend until it really ends.
--   2. Trophies (and the new ranking) only count wins in games with 7 moves or more, so two
--      friends can't make trophies by giving up again and again. (Your score against ONE
--      friend still counts every win: it's only between you two.)
--   3. Two new rankings in the Ranking app, "With friends":
--        fourRow -> most Four in a Row wins. Counted HERE from the games: a browser can't send it.
--        cook    -> the best Cook Together game (dishes). Sent by the browser, like the
--                   mini-games: the server refuses more than 60.
-- =========================================================

-- 1. Give up / take the win
create or replace function public.row_stop(game_id bigint, too_late boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  g public.row_games;
  other uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into g from public.row_games where id = game_id and (starter = me or second = me) for update;
  if g.id is null or g.result <> 'playing' then return; end if;
  other := case when g.starter = me then g.second else g.starter end;
  if too_late then
    if (case when length(g.moves) % 2 = 0 then g.starter else g.second end) = me then raise exception 'It is your turn'; end if;
    if g.moved_at > now() - interval '3 days' then raise exception 'They still have time'; end if;
  end if;
  update public.row_games set result = case when too_late then 'late' else 'gave_up' end,
    winner = case when too_late then me else other end, moved_at = now() where id = g.id;
end $$;

-- 2. My games: the same as in 12, but "wins" (the trophies) only counts games of 7 moves or more
create or replace function public.my_row_games() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object(
    'wins', (select count(*) from public.row_games g where g.winner = me and length(g.moves) >= 7),
    'games', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'other', x.other, 'i_start', x.starter = me, 'moves', x.moves, 'result', x.result,
        'i_won', coalesce(x.winner = me, false), 'moved_at', x.moved_at,
        'name', left(p.snapshot ->> 'name', 20), 'player_id', p.snapshot -> 'playerId', 'look', p.snapshot -> 'look', 'last_seen', p.updated_at,
        'my_wins', (select count(*) from public.row_games w where w.winner = me and (w.starter = x.other or w.second = x.other)),
        'their_wins', (select count(*) from public.row_games w where w.winner = x.other and (w.starter = me or w.second = me))
      ) order by x.id desc)
      from (
        select g.*, case when g.starter = me then g.second else g.starter end as other
        from public.row_games g
        where (g.starter = me or g.second = me) and (g.result = 'playing' or g.moved_at > now() - interval '3 days')
        order by (g.result = 'playing') desc, g.id desc
        limit 40
      ) x left join public.profiles p on p.user_id = x.other
    ), '[]'::jsonb));
end $$;

-- 3a. Sending my scores: the same as in 08, plus "cook" (the most dishes in one Cook Together game)
create or replace function public.submit_scores(new_scores jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b record;
  n numeric;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if jsonb_typeof(new_scores) <> 'object' then raise exception 'Bad scores'; end if;
  -- name, the most that's possible, keep the best? (true = a record, false = how you are NOW)
  -- The same list as RULES.rankings in game-rules.js ("fourRow" isn't here: the server counts it)
  for b in select * from (values
    ('timing',     500::numeric, true),
    ('chop',       300,          true),
    ('catch',      60,           true),
    ('match',      1000,         true),
    ('whack',      60,           true),
    ('memory',     125,          true),
    ('cook',       60,           true),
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

-- 3b. The top 10 of one board, plus YOUR row. "fourRow" comes from the games themselves.
-- (A cheater hidden in 08 with "hidden = true" stays out of this one too.)
create or replace function public.top_scores(which_board text)
returns table (place bigint, user_id uuid, name text, player_id text, look jsonb, last_seen timestamptz, score bigint)
language sql stable security definer set search_path = '' as $$
  with all_scores as (
    select s.user_id, s.score, s.reached_at
    from public.scores s
    where s.board = which_board and not s.hidden
    union all
    select g.winner, count(*), max(g.moved_at)
    from public.row_games g
    where which_board = 'fourRow' and g.winner is not null and length(g.moves) >= 7
      and not exists (select 1 from public.scores h where h.user_id = g.winner and h.hidden)
    group by g.winner
  ), ranked as (
    select row_number() over (order by a.score desc, a.reached_at) as place, a.score, p.user_id, p.snapshot, p.updated_at
    from all_scores a
    join public.profiles p on p.user_id = a.user_id
    where a.score > 0
  )
  select r.place, r.user_id, left(r.snapshot ->> 'name', 20), r.snapshot ->> 'playerId', r.snapshot -> 'look', r.updated_at, r.score
  from ranked r
  where r.place <= 10 or r.user_id = auth.uid()
  order by r.place
$$;

-- Only signed-in players may call them (the same as before)
revoke execute on function public.row_stop(bigint, boolean), public.my_row_games(), public.submit_scores(jsonb), public.top_scores(text) from public, anon;
grant execute on function public.row_stop(bigint, boolean), public.my_row_games(), public.submit_scores(jsonb), public.top_scores(text) to authenticated;
