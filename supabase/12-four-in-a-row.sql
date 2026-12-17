-- =========================================================
-- FOUR IN A ROW: the versus game between two friends (2026-12-17)
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
-- It needs 02, 03 and 07 before. (Running it again is safe: it keeps every game.)
--
-- Two friends play one move at a time, both online or not. The SERVER keeps the game:
--   - moves = the columns played so far, in order, like '3324' (0 = left, 6 = right).
--     The player who started made the 1st, 3rd, 5th... move. So the whole board, and whose
--     turn it is, always comes from this one text: nothing can disagree.
--   - who starts: the one who asks. Playing again: the one who did NOT start last time.
--
-- SECURITY:
--   - Nobody can read or write the table directly, only call the functions.
--   - Every move is checked here: your game, your turn, a column with space. And the browser
--     says which move number it is playing, so a double tap can't play twice.
--   - The server decides who won. A browser can't say "I won".
--   - You can only challenge friends and neighbors of your street, with limits, so nobody
--     can fill the database or someone's list.
-- =========================================================

create table if not exists public.row_games (
  id         bigint generated always as identity primary key,
  starter    uuid not null references auth.users (id) on delete cascade,
  second     uuid not null references auth.users (id) on delete cascade,
  moves      text not null default '' check (moves ~ '^[0-6]{0,42}$'),
  -- playing, four (someone made four in a row), draw (full board), gave_up, late (3 days without a move)
  result     text not null default 'playing' check (result in ('playing', 'four', 'draw', 'gave_up', 'late')),
  winner     uuid,
  started_at timestamptz not null default now(),
  moved_at   timestamptz not null default now(),
  constraint two_players check (starter <> second)
);
create index if not exists row_games_starter on public.row_games (starter, result);
create index if not exists row_games_second on public.row_games (second, result);
-- Only one game at a time between the same two players
create unique index if not exists row_games_one_each on public.row_games (least(starter, second), greatest(starter, second)) where result = 'playing';

alter table public.row_games enable row level security;
revoke all on public.row_games from anon, authenticated;

-- Did the LAST move make four in a row?
create or replace function public.row_is_four(moves text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  board   int[] := array_fill(-1, array[42]);   -- row * 7 + column + 1 -> who is there (0 = the starter, 1 = the second)
  heights int[] := array_fill(0, array[7]);
  c int; r int; who int; run int; side int; step int; dc int; dr int; way int;
begin
  if length(moves) < 7 then return false; end if;
  for i in 1 .. length(moves) loop
    c := substr(moves, i, 1)::int;
    r := heights[c + 1];
    who := (i - 1) % 2;
    board[r * 7 + c + 1] := who;
    heights[c + 1] := r + 1;
  end loop;
  -- From the last piece, count the same color both ways: across, up, and the two diagonals
  for way in 1 .. 4 loop
    dc := (array[1, 0, 1, 1])[way];
    dr := (array[0, 1, 1, -1])[way];
    run := 1;
    foreach side in array array[1, -1] loop
      step := 1;
      while c + dc * side * step between 0 and 6 and r + dr * side * step between 0 and 5
        and board[(r + dr * side * step) * 7 + c + dc * side * step + 1] = who loop
        run := run + 1;
        step := step + 1;
      end loop;
    end loop;
    if run >= 4 then return true; end if;
  end loop;
  return false;
end $$;

-- Start a game with a friend (or a neighbor of your street). Already playing with them? That game.
-- Returns the game's id.
create or replace function public.row_start(target uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  game bigint;
  first_player uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if target is null or target = me then raise exception 'That is you!'; end if;
  if not public.same_street(target) then raise exception 'You can only play with friends'; end if;
  select g.id into game from public.row_games g
    where g.result = 'playing' and ((g.starter = me and g.second = target) or (g.starter = target and g.second = me));
  if game is not null then return game; end if;
  if (select count(*) from public.row_games g where g.result = 'playing' and (g.starter = me or g.second = me)) >= 20 then
    raise exception 'You have too many games going. Finish one first.';
  end if;
  if (select count(*) from public.row_games g where g.result = 'playing' and (g.starter = target or g.second = target)) >= 20 then
    raise exception 'They have too many games going right now';
  end if;
  if (select count(*) from public.row_games g where (g.starter = me or g.second = me) and g.started_at > now() - interval '1 day') >= 50 then
    raise exception 'That is a lot of games for one day! More tomorrow.';
  end if;
  -- Who starts: the other one, if I started the last time
  select case when g.starter = me then target else me end into first_player from public.row_games g
    where (g.starter = me and g.second = target) or (g.starter = target and g.second = me)
    order by g.id desc limit 1;
  first_player := coalesce(first_player, me);
  insert into public.row_games (starter, second)
    values (first_player, case when first_player = me then target else me end)
    on conflict do nothing
    returning id into game;
  if game is null then   -- they challenged me at the same moment
    select g.id into game from public.row_games g
      where g.result = 'playing' and ((g.starter = me and g.second = target) or (g.starter = target and g.second = me));
  end if;
  return game;
end $$;

-- Play a piece. move_number = how many moves YOU see on the board: if the server has another
-- number, your screen is old (or you tapped twice) and nothing happens.
create or replace function public.row_move(game_id bigint, col int, move_number int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  g public.row_games;
  new_moves text;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into g from public.row_games where id = game_id and (starter = me or second = me) for update;
  if g.id is null then raise exception 'That game is gone'; end if;
  if g.result <> 'playing' then raise exception 'This game is over'; end if;
  if move_number is distinct from length(g.moves) then raise exception 'The board changed'; end if;
  if (case when length(g.moves) % 2 = 0 then g.starter else g.second end) <> me then raise exception 'It is not your turn'; end if;
  if col is null or col < 0 or col > 6 then raise exception 'Pick a column'; end if;
  if length(g.moves) - length(replace(g.moves, col::text, '')) >= 6 then raise exception 'That column is full'; end if;
  new_moves := g.moves || col::text;
  update public.row_games set moves = new_moves, moved_at = now(),
    result = case when public.row_is_four(new_moves) then 'four' when length(new_moves) = 42 then 'draw' else 'playing' end,
    winner = case when public.row_is_four(new_moves) then me end
    where id = g.id;
end $$;

-- Stop a game. Before the 2nd move it just disappears (nobody lost); after that the other one wins.
-- too_late = true: the OTHER one hasn't played for 3 days, so I win.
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
  if length(g.moves) < 2 then
    delete from public.row_games where id = g.id;
  else
    update public.row_games set result = case when too_late then 'late' else 'gave_up' end,
      winner = case when too_late then me else other end, moved_at = now() where id = g.id;
  end if;
end $$;

-- Everything the game shows: my wins in all, and my games (the ones going on + the ones that
-- ended in the last 3 days), with the other player's name and look, and our score against each other.
create or replace function public.my_row_games() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object(
    'wins', (select count(*) from public.row_games g where g.winner = me),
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

-- Only signed-in players may call them (row_is_four is only used inside the others)
revoke execute on function public.row_is_four(text) from public, anon, authenticated;
revoke execute on function public.row_start(uuid), public.row_move(bigint, int, int), public.row_stop(bigint, boolean), public.my_row_games() from public, anon;
grant execute on function public.row_start(uuid), public.row_move(bigint, int, int), public.row_stop(bigint, boolean), public.my_row_games() to authenticated;
