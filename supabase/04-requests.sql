-- =========================================================
-- MULTIPLAYER M4 (2026-12-12): the shared request board
-- Paste this whole file in Supabase: SQL Editor -> New query -> Run.
-- It is safe to run again. Needs 02-streets.sql first.
--
-- "Ask the street" becomes real: you post "I need 20 cloth" with a
-- gold reward, your FRIENDS see it first on their Board, and the first
-- one who brings it gets the reward. If nobody does in time, a made-up
-- neighbor brings it (the game cancels the request here first).
-- The SAME numbers as RULES.online in game-rules.js:
--   1 open request per player, 1-40 of a material, 10 fills a day.
--
-- Security: only the functions below read or write this table.
--   - fill_request takes a request in ONE step: if two friends click at
--     the same moment, only one gets it.
--   - cancel_request only works while nobody has filled it.
-- HONEST LIMIT: the bag and the gold are still in each browser, so the
-- server can't check the materials or the gold exist. The game checks
-- them, and the limits keep a cheater small.
-- =========================================================

create table if not exists public.requests (
  id           bigint generated always as identity primary key,
  street       text not null references public.streets (code) on delete cascade,
  from_user    uuid not null references auth.users (id) on delete cascade,
  item         text not null check (item ~ '^[a-z]{1,20}$'),
  amount       int  not null check (amount between 1 and 40),
  reward       int  not null check (reward between 0 and 10000),
  posted_at    timestamptz not null default now(),
  filled_by    uuid references auth.users (id) on delete set null,
  filled_at    timestamptz,
  delivered_at timestamptz,     -- the asker got the materials
  cancelled_at timestamptz
);
create index if not exists requests_open on public.requests (street) where filled_by is null and cancelled_at is null;
create index if not exists requests_mine on public.requests (from_user);

alter table public.requests enable row level security;
revoke all on public.requests from anon, authenticated;

-- Post a request on your street (one open request at a time). Returns its id.
create or replace function public.post_request(req_item text, req_amount int, req_reward int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  my_code text := public.my_street();
  new_id bigint;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if my_code is null then raise exception 'Join a street first'; end if;
  if exists (select 1 from public.requests where from_user = auth.uid() and filled_by is null and cancelled_at is null) then
    raise exception 'You already asked for something';
  end if;
  insert into public.requests (street, from_user, item, amount, reward)
  values (my_code, auth.uid(), req_item, req_amount, req_reward)
  returning id into new_id;
  return new_id;
end $$;

-- The open requests on your street (yours too)
create or replace function public.street_requests()
returns table (id bigint, from_user uuid, item text, amount int, reward int, posted_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.from_user, r.item, r.amount, r.reward, r.posted_at from public.requests r
  where r.street = public.my_street() and r.filled_by is null and r.cancelled_at is null
  order by r.posted_at
$$;

-- Bring what a friend asked for: takes it in ONE step (nobody else can).
-- Returns what you brought and the reward.
create or replace function public.fill_request(req_id bigint)
returns table (item text, amount int, reward int, from_user uuid)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if (select count(*) from public.requests where filled_by = auth.uid() and filled_at > now() - interval '24 hours') >= 10 then
    raise exception 'You helped 10 times today. Rest a little!';
  end if;
  return query
    update public.requests r set filled_by = auth.uid(), filled_at = now()
    where r.id = req_id and r.street = public.my_street() and r.from_user <> auth.uid()
      and r.filled_by is null and r.cancelled_at is null
    returning r.item, r.amount, r.reward, r.from_user;
  if not found then raise exception 'Someone already brought it (or it was cancelled)'; end if;
end $$;

-- Cancel your request, only if nobody filled it yet. true = cancelled.
create or replace function public.cancel_request(req_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.requests set cancelled_at = now()
  where id = req_id and from_user = auth.uid() and filled_by is null and cancelled_at is null;
  return found;
end $$;

-- What friends brought you: returns it and marks it delivered, in ONE step (never twice)
create or replace function public.claim_deliveries()
returns table (id bigint, filled_by uuid, item text, amount int)
language sql volatile security definer set search_path = '' as $$
  update public.requests r set delivered_at = now()
  where r.from_user = auth.uid() and r.filled_by is not null and r.delivered_at is null
  returning r.id, r.filled_by, r.item, r.amount
$$;

revoke execute on function public.post_request(text, int, int), public.street_requests(), public.fill_request(bigint),
  public.cancel_request(bigint), public.claim_deliveries() from public, anon;
grant execute on function public.post_request(text, int, int), public.street_requests(), public.fill_request(bigint),
  public.cancel_request(bigint), public.claim_deliveries() to authenticated;
