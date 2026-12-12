-- =========================================================
-- MULTIPLAYER M3 (2026-12-12): likes and gifts between friends
-- Paste this whole file in Supabase: SQL Editor -> New query -> Run.
-- It is safe to run again. Needs 02-streets.sql first.
--
-- LIKES: one like per friend's house per day (only houses on your street).
-- GIFTS: send materials to a friend's mailbox; they get them next time
--        they play. The SAME numbers as RULES.online in game-rules.js:
--          5 gifts per 24 hours, 1-20 of one material, a note from a list.
--
-- Security: nobody reads or writes these tables directly. Everything goes
-- through the functions below, which check the rules on the SERVER.
-- HONEST LIMIT: the server can't see your bag yet (it's in your browser),
-- so it can't check you really own what you send. The limits above keep
-- a cheater from flooding the street. Moving the bag to the server is
-- roadmap step 9, part 2.
-- =========================================================

create table if not exists public.likes (
  from_user  uuid not null references auth.users (id) on delete cascade,
  to_user    uuid not null references auth.users (id) on delete cascade,
  day        date not null default ((now() at time zone 'utc')::date),   -- one per day
  created_at timestamptz not null default now(),
  primary key (from_user, to_user, day)
);
create index if not exists likes_to on public.likes (to_user, created_at);

create table if not exists public.gifts (
  id         bigint generated always as identity primary key,
  from_user  uuid not null references auth.users (id) on delete cascade,
  to_user    uuid not null references auth.users (id) on delete cascade,
  item       text not null check (item ~ '^[a-z]{1,20}$'),   -- a material id, like "wood" (the game checks it's real)
  amount     int  not null check (amount between 1 and 20),
  note       int  not null default 0 check (note between 0 and 9),   -- which note from the list
  sent_at    timestamptz not null default now(),
  claimed_at timestamptz                                    -- null = still in the mailbox
);
create index if not exists gifts_waiting on public.gifts (to_user) where claimed_at is null;
create index if not exists gifts_sent on public.gifts (from_user, sent_at);

alter table public.likes enable row level security;
alter table public.gifts enable row level security;
revoke all on public.likes from anon, authenticated;
revoke all on public.gifts from anon, authenticated;

-- Are you and this player on the same street?
create or replace function public.same_street(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles a join public.profiles b on a.street = b.street
    where a.user_id = auth.uid() and b.user_id = other and a.street is not null)
$$;

-- ---------------------------------------------------------
-- Likes
-- ---------------------------------------------------------
-- Like a friend's house (once a day). Returns their total likes.
create or replace function public.like_house(target uuid) returns int
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if target = auth.uid() then raise exception 'That is your own house'; end if;
  if not public.same_street(target) then raise exception 'They are not on your street'; end if;
  insert into public.likes (from_user, to_user) values (auth.uid(), target) on conflict do nothing;
  return (select count(*) from public.likes where to_user = target);
end $$;

-- Every house on your street: its total likes, and did YOU like it today?
create or replace function public.street_likes()
returns table (user_id uuid, total int, liked_today boolean)
language sql stable security definer set search_path = '' as $$
  select p.user_id,
         (select count(*) from public.likes l where l.to_user = p.user_id)::int,
         exists (select 1 from public.likes l where l.to_user = p.user_id and l.from_user = auth.uid()
                 and l.day = (now() at time zone 'utc')::date)
  from public.profiles p
  where p.street is not null and p.street = public.my_street()
$$;

-- Who liked YOUR house since a time (for "Maya liked your house!")
create or replace function public.my_new_likes(since timestamptz)
returns table (from_user uuid, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.from_user, l.created_at from public.likes l
  where l.to_user = auth.uid() and l.created_at > since
  order by l.created_at limit 50
$$;

-- ---------------------------------------------------------
-- Gifts
-- ---------------------------------------------------------
create or replace function public.send_gift(target uuid, gift_item text, gift_amount int, gift_note int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if target = auth.uid() then raise exception 'You can''t send a gift to yourself'; end if;
  if not public.same_street(target) then raise exception 'They are not on your street'; end if;
  if (select count(*) from public.gifts where from_user = auth.uid() and sent_at > now() - interval '24 hours') >= 5 then
    raise exception 'You already sent 5 gifts today. More tomorrow!';
  end if;
  if (select count(*) from public.gifts where to_user = target and claimed_at is null) >= 50 then
    raise exception 'Their mailbox is full';
  end if;
  -- (the table's checks refuse a bad material name, amount or note)
  insert into public.gifts (from_user, to_user, item, amount, note)
  values (auth.uid(), target, gift_item, gift_amount, gift_note);
end $$;

-- Opens your mailbox: returns the waiting gifts and marks them taken,
-- in ONE step, so the same gift can never be taken twice
create or replace function public.claim_gifts()
returns table (id bigint, from_user uuid, item text, amount int, note int)
language sql volatile security definer set search_path = '' as $$
  update public.gifts g set claimed_at = now()
  where g.to_user = auth.uid() and g.claimed_at is null
  returning g.id, g.from_user, g.item, g.amount, g.note
$$;

-- Only signed-in players may call them (same_street is only used inside the others)
revoke execute on function public.same_street(uuid) from public, anon, authenticated;
revoke execute on function public.like_house(uuid), public.street_likes(), public.my_new_likes(timestamptz),
  public.send_gift(uuid, text, int, int), public.claim_gifts() from public, anon;
grant execute on function public.like_house(uuid), public.street_likes(), public.my_new_likes(timestamptz),
  public.send_gift(uuid, text, int, int), public.claim_gifts() to authenticated;
