-- =========================================================
-- The game owner's panel (admin.js)
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
-- Then make YOURSELF the owner (the last lines of this file).
--
-- SECURITY:
--   - Who is an admin is decided HERE, in the database, never in the game's
--     code: the "admins" table can only be changed from the Supabase dashboard.
--   - Every admin function checks is_admin() FIRST. Someone who finds the
--     panel's code in their browser and calls these functions gets an error.
--   - Players only ever CLAIM their own admin gifts (claim_admin_gifts).
-- =========================================================

-- Who owns the game. Nobody can read or change this from the game.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- Gifts from the owner: gold or a material, bigger amounts, and a message
create table if not exists public.admin_gifts (
  id         bigint generated always as identity primary key,
  to_user    uuid not null references auth.users (id) on delete cascade,
  item       text not null check (item ~ '^[a-z]{1,20}$'),            -- "gold" or a material id
  amount     int  not null check (amount between 1 and 100000),
  message    text not null default '' check (char_length(message) <= 200),
  sent_at    timestamptz not null default now(),
  claimed_at timestamptz                                              -- null = still waiting
);
create index if not exists admin_gifts_waiting on public.admin_gifts (to_user) where claimed_at is null;
alter table public.admin_gifts enable row level security;
revoke all on public.admin_gifts from anon, authenticated;

-- ADMIN: every player (name from their street profile, if they have one)
create or replace function public.admin_players()
returns table (user_id uuid, email text, name text, street text, last_played timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Only the game owner can do that'; end if;
  return query
    select u.id, u.email::text, p.snapshot->>'name', p.street, coalesce(s.updated_at, u.last_sign_in_at)
    from auth.users u
    left join public.profiles p on p.user_id = u.id
    left join public.saves s on s.user_id = u.id
    order by 5 desc nulls last;
end $$;

-- ADMIN: a gift to one player (target) or to EVERYONE (target = null). Returns how many were sent.
create or replace function public.admin_send_gift(target uuid, gift_item text, gift_amount int, gift_message text)
returns int
language plpgsql security definer set search_path = '' as $$
declare sent int;
begin
  if not public.is_admin() then raise exception 'Only the game owner can do that'; end if;
  if target is null then
    insert into public.admin_gifts (to_user, item, amount, message)
      select id, gift_item, gift_amount, coalesce(gift_message, '') from auth.users;
  else
    insert into public.admin_gifts (to_user, item, amount, message)
      values (target, gift_item, gift_amount, coalesce(gift_message, ''));
  end if;
  get diagnostics sent = row_count;
  return sent;
end $$;

-- PLAYERS: take your waiting admin gifts, marked as taken in ONE step (never twice)
create or replace function public.claim_admin_gifts()
returns table (id bigint, item text, amount int, message text)
language sql security definer set search_path = '' as $$
  update public.admin_gifts g set claimed_at = now()
  where g.to_user = (select auth.uid()) and g.claimed_at is null
  returning g.id, g.item, g.amount, g.message;
$$;

revoke execute on function public.is_admin(), public.admin_players(), public.admin_send_gift(uuid, text, int, text), public.claim_admin_gifts() from public, anon;
grant execute on function public.is_admin(), public.admin_players(), public.admin_send_gift(uuid, text, int, text), public.claim_admin_gifts() to authenticated;

-- =========================================================
-- MAKE YOURSELF THE OWNER (run once, with YOUR account's email):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'your-email@example.com';
--
-- Check:  select * from public.admins;   (one row = you)
-- Remove: delete from public.admins where user_id = '...';
-- =========================================================
