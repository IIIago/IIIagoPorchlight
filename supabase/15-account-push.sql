-- =========================================================
-- PORCHLIGHT: 15 - DELETE MY ACCOUNT, and PHONE NOTIFICATIONS (2026-12-18)
-- Run this AFTER 12-four-in-a-row.sql, in the Supabase SQL Editor. Running it again is safe.
-- The notifications also need the steps in PUSH-SETUP.md (keys, the "send-push" function, the timer).
--
-- 1. delete_my_account(): a player deletes their own account. Everything of theirs goes with it
--    (every table says "on delete cascade"): the save, the house on the street, friends, chat,
--    games, scores, metrics, notifications. A street they made stays, for the others (11).
--
-- 2. Notifications ("push"): the game on a phone asks once if you want a ping when something you
--    WAIT for is ready. Then:
--      push_subs  -> the phones that said yes (one row per phone), and which pings they want
--      push_queue -> the pings waiting for their time: at most ONE per player and kind
--    The browser plans "activity" (your trip/work/study/crafting is done) and "storage" (your crate
--    is full) for the time they'll happen. "row" (your turn in Four in a Row) is planned HERE,
--    when your friend plays. Every minute the "send-push" function (supabase/functions) asks
--    push_due() for what's due, and sends it.
--
-- NOT BOTHERING PLAYERS (the owner's wish):
--   - only things you wait for; each kind can be turned off; one switch turns everything off
--   - nothing while you're playing: the game plans pings only when you LEAVE it (and takes them
--     back when you come back); a ping planned before you played again is dropped too.
--     Four in a Row: nothing if your game saved in the last 90 seconds (you see it in the game)
--   - nothing at night (22:00 to 8:00 where you live): it waits for the morning
--   - at most 6 a day
--
-- SECURITY:
--   - Nobody can read the tables. A player can only change their own rows, through the functions.
--   - The TEXT of a ping is written here, never by a browser: nobody can send messages to others.
--   - push_due and push_gone can only be called by the server itself (service_role).
-- =========================================================

-- ---------------------------------------------------------
-- 1. Delete my account
-- ---------------------------------------------------------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------
-- 2. Notifications
-- ---------------------------------------------------------
create table if not exists public.push_subs (
  endpoint   text primary key check (length(endpoint) between 10 and 1000 and endpoint like 'https://%'),
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null check (length(p256dh) between 20 and 200),
  auth       text not null check (length(auth) between 10 and 100),
  kinds      jsonb not null default '{"activity": true, "storage": true, "row": true}'::jsonb,
  lang       text not null default 'en' check (lang in ('en', 'pt')),
  tz_offset  int not null default 0 check (tz_offset between -840 and 840),   -- JavaScript's getTimezoneOffset()
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user on public.push_subs (user_id);

create table if not exists public.push_queue (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind    text not null check (kind in ('activity', 'storage', 'row', 'test')),
  detail  text not null default '' check (length(detail) <= 20),
  send_at timestamptz not null,
  planned_at timestamptz not null default now(),   -- when it was planned (did they play after that?)
  primary key (user_id, kind)
);
alter table public.push_queue add column if not exists planned_at timestamptz not null default now();

create table if not exists public.push_sent (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null default current_date,
  n       int not null default 0,
  primary key (user_id, day)
);

alter table public.push_subs enable row level security;
alter table public.push_queue enable row level security;
alter table public.push_sent enable row level security;
revoke all on public.push_subs, public.push_queue, public.push_sent from anon, authenticated;

-- This phone says yes (or changes which pings it wants). At most 5 phones per player.
create or replace function public.push_subscribe(sub_endpoint text, sub_p256dh text, sub_auth text, want jsonb, sub_lang text, sub_tz int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  clean jsonb;
begin
  if me is null then raise exception 'Sign in first'; end if;
  clean := jsonb_build_object(
    'activity', coalesce((want ->> 'activity')::boolean, true),
    'storage',  coalesce((want ->> 'storage')::boolean, true),
    'row',      coalesce((want ->> 'row')::boolean, true));
  if (select count(*) from public.push_subs where user_id = me and endpoint <> sub_endpoint) >= 5 then
    delete from public.push_subs where endpoint = (select endpoint from public.push_subs where user_id = me order by created_at limit 1);
  end if;
  insert into public.push_subs (endpoint, user_id, p256dh, auth, kinds, lang, tz_offset)
  values (sub_endpoint, me, sub_p256dh, sub_auth, clean, case when sub_lang = 'pt' then 'pt' else 'en' end, greatest(-840, least(840, coalesce(sub_tz, 0))))
  on conflict (endpoint) do update set user_id = me, p256dh = excluded.p256dh, auth = excluded.auth,
    kinds = excluded.kinds, lang = excluded.lang, tz_offset = excluded.tz_offset;
end $$;

-- This phone says no more
create or replace function public.push_unsubscribe(sub_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.push_subs where endpoint = sub_endpoint and user_id = auth.uid();
end $$;

-- Plans MY ping of one kind, "seconds" from now (a new plan replaces the old one).
-- detail: what is done, for the text (work, study, trip, craft, help, street).
create or replace function public.push_plan(plan_kind text, seconds int, plan_detail text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if plan_kind not in ('activity', 'storage', 'test') then raise exception 'Unknown kind'; end if;
  if seconds is null or seconds < 0 or seconds > 3 * 86400 then raise exception 'Bad time'; end if;
  if not exists (select 1 from public.push_subs where user_id = me) then return; end if;   -- nobody to ping
  insert into public.push_queue (user_id, kind, detail, send_at)
  values (me, plan_kind, case when plan_detail in ('work', 'study', 'trip', 'craft', 'help', 'street') then plan_detail else '' end,
          now() + make_interval(secs => seconds))
  on conflict (user_id, kind) do update set detail = excluded.detail, send_at = excluded.send_at, planned_at = now();
end $$;

-- Takes back MY planned pings of these kinds (the trip was stopped, the crate was emptied...)
create or replace function public.push_cancel(kinds text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.push_queue where user_id = auth.uid() and kind = any (kinds);
end $$;

-- Four in a Row: when a move is made (or a game starts), the player whose turn it is gets a ping
create or replace function public.push_row_turn() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  turn uuid;
begin
  if new.result <> 'playing' then return new; end if;
  if tg_op = 'UPDATE' and new.moves = old.moves then return new; end if;
  turn := case when length(new.moves) % 2 = 0 then new.starter else new.second end;
  -- A new game where the challenger starts: nobody to tell yet
  if tg_op = 'INSERT' and turn = new.starter and new.moves = '' then return new; end if;
  if not exists (select 1 from public.push_subs where user_id = turn) then return new; end if;
  insert into public.push_queue (user_id, kind, detail, send_at)
  values (turn, 'row', case when new.moves = '' then 'new' else '' end, now() + interval '20 seconds')   -- (a moment: maybe they're watching)
  on conflict (user_id, kind) do update set detail = excluded.detail, send_at = excluded.send_at, planned_at = now();
  return new;
end $$;

drop trigger if exists row_games_push on public.row_games;
create trigger row_games_push after insert or update on public.row_games
  for each row execute function public.push_row_turn();

-- ---------------------------------------------------------
-- For the "send-push" function only (service_role): what is due now, with the text in the
-- player's language. What it returns is taken out of the queue (sent once).
-- ---------------------------------------------------------
create or replace function public.push_due()
returns table (endpoint text, p256dh text, auth text, title text, body text, tag text)
language plpgsql security definer set search_path = '' as $$
declare
  q record;
  s record;
  pt boolean;
  local_hour int;
  tz int;
  title_text text;
  body_text text;
  other_name text;
  sent_today int;
begin
  for q in select * from public.push_queue where send_at <= now() order by send_at for update skip locked loop
    -- Playing right now (the game saves every 30 seconds)? They see it in the game: no ping.
    -- Four in a Row: saved in the last 90 seconds. The others: played AFTER the ping was planned
    -- (it was planned when they left the game; the save made as they left is a few seconds older or newer).
    if (q.kind = 'row' and exists (select 1 from public.saves v where v.user_id = q.user_id and v.updated_at > now() - interval '90 seconds'))
       or (q.kind in ('activity', 'storage') and exists (select 1 from public.saves v where v.user_id = q.user_id and v.updated_at > q.planned_at + interval '45 seconds')) then
      delete from public.push_queue where user_id = q.user_id and kind = q.kind;
      continue;
    end if;
    -- Night where they live: wait for the morning (it stays in the queue)
    select ps.tz_offset into tz from public.push_subs ps where ps.user_id = q.user_id order by ps.created_at desc limit 1;
    if not found then delete from public.push_queue where user_id = q.user_id and kind = q.kind; continue; end if;
    local_hour := extract(hour from (now() at time zone 'utc') - make_interval(mins => tz));
    if q.kind <> 'test' and (local_hour >= 22 or local_hour < 8) then continue; end if;
    -- At most 6 a day
    select n into sent_today from public.push_sent where user_id = q.user_id and day = current_date;
    if q.kind <> 'test' and coalesce(sent_today, 0) >= 6 then delete from public.push_queue where user_id = q.user_id and kind = q.kind; continue; end if;
    delete from public.push_queue where user_id = q.user_id and kind = q.kind;
    insert into public.push_sent as t (user_id, day, n) values (q.user_id, current_date, 1)
    on conflict (user_id, day) do update set n = t.n + 1;

    if q.kind = 'row' then
      select left(coalesce(p.snapshot ->> 'name', 'A friend'), 20) into other_name
      from public.row_games g join public.profiles p on p.user_id = case when g.starter = q.user_id then g.second else g.starter end
      where (g.starter = q.user_id or g.second = q.user_id) and g.result = 'playing' order by g.moved_at desc limit 1;
      if other_name is null then continue; end if;   -- the game ended meanwhile
    end if;

    for s in select ps.* from public.push_subs ps where ps.user_id = q.user_id and (q.kind = 'test' or coalesce((ps.kinds ->> q.kind)::boolean, true)) loop
      pt := s.lang = 'pt';
      title_text := case q.kind
        when 'storage' then case when pt then 'Seu caixote está cheio 📦' else 'Your crate is full 📦' end
        when 'row' then case when pt then 'Sua vez! 🌞' else 'Your turn! 🌞' end
        when 'test' then case when pt then 'Porchlight 🏮' else 'Porchlight 🏮' end
        else case q.detail
          when 'trip'  then case when pt then 'Sua viagem voltou! 🎒' else 'Your trip is back! 🎒' end
          when 'work'  then case when pt then 'Seu turno acabou 💼' else 'Your shift is done 💼' end
          when 'study' then case when pt then 'Estudo concluído 📚' else 'Study session done 📚' end
          when 'craft' then case when pt then 'Ficou pronto! 🔨' else 'It''s ready! 🔨' end
          else case when pt then 'Terminou! ✨' else 'All done! ✨' end end end;
      body_text := case q.kind
        when 'storage' then case when pt then 'A produção parou. Venha recolher para continuar.' else 'Production stopped. Come collect it to keep going.' end
        when 'row' then case when q.detail = 'new'
          then case when pt then other_name || ' te chamou para um Quatro em Linha.' else other_name || ' challenged you to Four in a Row.' end
          else case when pt then other_name || ' jogou no Quatro em Linha.' else other_name || ' played in Four in a Row.' end end
        when 'test' then case when pt then 'As notificações estão funcionando!' else 'Notifications are working!' end
        else case q.detail
          when 'trip'  then case when pt then 'Venha ver o que você encontrou.' else 'Come see what you found.' end
          when 'work'  then case when pt then 'Seu ouro está esperando.' else 'Your gold is waiting.' end
          when 'study' then case when pt then 'Você aprendeu algo novo.' else 'You learned something new.' end
          when 'craft' then case when pt then 'Venha colocar na sua casa.' else 'Come put it in your home.' end
          else case when pt then 'Venha ver.' else 'Come and see.' end end end;
      endpoint := s.endpoint; p256dh := s.p256dh; auth := s.auth; title := title_text; body := body_text; tag := q.kind;
      return next;
    end loop;
  end loop;
end $$;

-- The phone said this subscription is gone (uninstalled, notifications blocked): forget it
create or replace function public.push_gone(gone_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = gone_endpoint;
$$;

revoke execute on function public.push_subscribe(text, text, text, jsonb, text, int), public.push_unsubscribe(text),
  public.push_plan(text, int, text), public.push_cancel(text[]) from public, anon;
grant execute on function public.push_subscribe(text, text, text, jsonb, text, int), public.push_unsubscribe(text),
  public.push_plan(text, int, text), public.push_cancel(text[]) to authenticated;
revoke execute on function public.push_due(), public.push_gone(text), public.push_row_turn() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.push_due(), public.push_gone(text) to service_role;
  end if;
end $$;
