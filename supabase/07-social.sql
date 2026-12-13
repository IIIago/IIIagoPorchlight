-- =========================================================
-- PLAYTEST 2 (2026-12-12): real friends and real chat
-- Paste this whole file in Supabase: SQL Editor -> New query -> Run.
-- It is safe to run again. Needs 02-streets.sql and 03-likes-gifts.sql first.
--
-- FRIENDS: find any player by name or #id, send a request, they accept.
--   Friends can visit each other's house, like it and send gifts, even
--   when they live on different streets. Limits: 100 friends,
--   20 requests waiting that you sent.
-- CHAT: the "Neighborhood" channel (your street) and "Global" channel
--   are real players now. Up to 200 letters, one message every 2 seconds,
--   messages older than a day are deleted.
--
-- Security: nobody reads or writes these tables directly. Everything goes
-- through the functions below, which check the rules on the SERVER.
--   - Search only returns a name, an id and a look (never the house or
--     anything private) until you are friends.
--   - The chat name comes from YOUR profile on the server: you can't
--     post as somebody else.
-- =========================================================

-- ---------------------------------------------------------
-- Friends
-- ---------------------------------------------------------
-- One row = one request. accepted_at set = they are friends.
create table if not exists public.friendships (
  from_user   uuid not null references auth.users (id) on delete cascade,
  to_user     uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  accepted_at timestamptz,                       -- null = still waiting for an answer
  primary key (from_user, to_user),
  constraint not_yourself check (from_user <> to_user)
);
create index if not exists friendships_to on public.friendships (to_user);

alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;

-- Are you and this player friends? (a row in either direction, accepted)
create or replace function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.accepted_at is not null
      and ((f.from_user = auth.uid() and f.to_user = other) or (f.from_user = other and f.to_user = auth.uid())))
$$;

-- How many friends a player has
create or replace function public.friend_count(who uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.friendships f
  where f.accepted_at is not null and (f.from_user = who or f.to_user = who)
$$;

-- Likes and gifts (03-likes-gifts.sql) ask "same street?". From now on
-- friends count too: same street OR friends.
create or replace function public.same_street(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_friend(other) or exists (
    select 1 from public.profiles a join public.profiles b on a.street = b.street
    where a.user_id = auth.uid() and b.user_id = other and a.street is not null)
$$;

-- Find players by name (part of it) or by "#12345". At most 10.
-- Only public things: name, id number, look, last seen.
create or replace function public.search_players(search_text text)
returns table (user_id uuid, name text, player_id text, look jsonb, last_seen timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  q text := trim(coalesce(search_text, ''));
  pattern text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if length(q) < 1 or length(q) > 20 then return; end if;
  if q ~ '^#?[0-9]{1,9}$' then
    return query
      select p.user_id, left(p.snapshot->>'name', 20), p.snapshot->>'playerId', p.snapshot->'look', p.updated_at
      from public.profiles p
      where p.snapshot->>'playerId' = ltrim(q, '#') and p.user_id <> auth.uid()
      limit 10;
  end if;
  -- "%" and "_" mean "anything" in ilike: escape them so a name is just a name
  pattern := '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return query
    select p.user_id, left(p.snapshot->>'name', 20), p.snapshot->>'playerId', p.snapshot->'look', p.updated_at
    from public.profiles p
    where p.snapshot->>'name' ilike pattern and p.user_id <> auth.uid()
    order by p.updated_at desc
    limit 10;
end $$;

-- Send a request. If they already asked you, you become friends at once.
-- Returns 'sent' or 'friends'.
create or replace function public.send_friend_request(target uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if target = auth.uid() then raise exception 'That is you!'; end if;
  if not exists (select 1 from public.profiles where user_id = target) then raise exception 'Unknown player'; end if;
  if public.is_friend(target) then return 'friends'; end if;
  if public.friend_count(auth.uid()) >= 100 then raise exception 'Your friends list is full'; end if;
  -- They asked first? Accept theirs.
  if exists (select 1 from public.friendships where from_user = target and to_user = auth.uid()) then
    if public.friend_count(target) >= 100 then raise exception 'Their friends list is full'; end if;
    update public.friendships set accepted_at = now() where from_user = target and to_user = auth.uid();
    return 'friends';
  end if;
  if (select count(*) from public.friendships where from_user = auth.uid() and accepted_at is null) >= 20 then
    raise exception 'Too many requests waiting';
  end if;
  if (select count(*) from public.friendships where to_user = target and accepted_at is null) >= 50 then
    raise exception 'They have too many requests waiting';
  end if;
  insert into public.friendships (from_user, to_user) values (auth.uid(), target) on conflict do nothing;
  return 'sent';
end $$;

-- Accept (true) or decline (false) a request someone sent you
create or replace function public.answer_friend_request(other uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if accept then
    if public.friend_count(auth.uid()) >= 100 then raise exception 'Your friends list is full'; end if;
    if public.friend_count(other) >= 100 then raise exception 'Their friends list is full'; end if;
    update public.friendships set accepted_at = now()
    where from_user = other and to_user = auth.uid() and accepted_at is null;
  else
    delete from public.friendships where from_user = other and to_user = auth.uid() and accepted_at is null;
  end if;
end $$;

-- Remove a friend, or cancel a request you sent (both directions)
create or replace function public.remove_friend(other uuid) returns void
language sql volatile security definer set search_path = '' as $$
  delete from public.friendships
  where (from_user = auth.uid() and to_user = other) or (from_user = other and to_user = auth.uid())
$$;

-- Your friends (with their whole snapshot: their house to visit) and your
-- requests (only name, id and look). status: 'friend', 'sent' or 'received'.
create or replace function public.my_friends()
returns table (user_id uuid, status text, snapshot jsonb, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id,
         case when f.accepted_at is not null then 'friend'
              when f.from_user = auth.uid() then 'sent' else 'received' end,
         case when f.accepted_at is not null then p.snapshot
              else jsonb_build_object('name', p.snapshot->'name', 'playerId', p.snapshot->'playerId', 'look', p.snapshot->'look') end,
         p.updated_at
  from public.friendships f
  join public.profiles p on p.user_id = case when f.from_user = auth.uid() then f.to_user else f.from_user end
  where f.from_user = auth.uid() or f.to_user = auth.uid()
  limit 200
$$;

-- ---------------------------------------------------------
-- Chat
-- ---------------------------------------------------------
create table if not exists public.chat_messages (
  id        bigint generated always as identity primary key,
  channel   text not null check (channel ~ '^(global|street:[A-Z0-9]{1,12})$'),
  from_user uuid not null references auth.users (id) on delete cascade,
  name      text not null check (char_length(name) between 1 and 20),
  body      text not null check (char_length(body) between 1 and 200),
  sent_at   timestamptz not null default now()
);
create index if not exists chat_by_channel on public.chat_messages (channel, id);
create index if not exists chat_by_time on public.chat_messages (sent_at);
create index if not exists chat_by_user on public.chat_messages (from_user, sent_at);

alter table public.chat_messages enable row level security;
revoke all on public.chat_messages from anon, authenticated;

-- Say something. chat_channel: 'global' or 'street' (your street: the
-- server picks it, so you can't write on someone else's street).
create or replace function public.send_chat(chat_channel text, chat_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  body_clean text := trim(coalesce(chat_body, ''));
  my_name text;
  where_to text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if char_length(body_clean) < 1 or char_length(body_clean) > 200 then raise exception 'Too long'; end if;
  if chat_channel = 'global' then where_to := 'global';
  elsif chat_channel = 'street' then
    if public.my_street() is null then raise exception 'Join a street first'; end if;
    where_to := 'street:' || public.my_street();
  else raise exception 'Unknown channel'; end if;
  -- Slow down: one message every 2 seconds, 20 a minute
  if exists (select 1 from public.chat_messages where from_user = auth.uid() and sent_at > now() - interval '2 seconds') then
    raise exception 'Slow down a little';
  end if;
  if (select count(*) from public.chat_messages where from_user = auth.uid() and sent_at > now() - interval '1 minute') >= 20 then
    raise exception 'Slow down a little';
  end if;
  select coalesce(nullif(left(trim(p.snapshot->>'name'), 20), ''), 'Player') into my_name
  from public.profiles p where p.user_id = auth.uid();
  insert into public.chat_messages (channel, from_user, name, body)
  values (where_to, auth.uid(), coalesce(my_name, 'Player'), body_clean);
  -- Old messages go away (the chat is for "now", the database stays small)
  delete from public.chat_messages where sent_at < now() - interval '1 day';
end $$;

-- New messages since a message id (0 = the last 40). channel comes back
-- as 'global' or 'street'.
create or replace function public.recent_chat(after_id bigint)
returns table (id bigint, channel text, from_user uuid, name text, body text, sent_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from (
    select m.id, case when m.channel = 'global' then 'global' else 'street' end,
           m.from_user, m.name, m.body, m.sent_at
    from public.chat_messages m
    where m.id > coalesce(after_id, 0)
      and (m.channel = 'global' or m.channel = 'street:' || public.my_street())
    order by m.id desc
    limit 40
  ) newest order by 1
$$;

-- Only signed-in players may call them (the helpers only inside the others)
revoke execute on function public.is_friend(uuid), public.friend_count(uuid), public.same_street(uuid) from public, anon, authenticated;
revoke execute on function public.search_players(text), public.send_friend_request(uuid), public.answer_friend_request(uuid, boolean),
  public.remove_friend(uuid), public.my_friends(), public.send_chat(text, text), public.recent_chat(bigint) from public, anon;
grant execute on function public.search_players(text), public.send_friend_request(uuid), public.answer_friend_request(uuid, boolean),
  public.remove_friend(uuid), public.my_friends(), public.send_chat(text, text), public.recent_chat(bigint) to authenticated;
