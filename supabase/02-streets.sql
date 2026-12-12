-- =========================================================
-- MULTIPLAYER M2 (2026-12-12): streets and real neighbors
-- Paste this whole file in Supabase: SQL Editor -> New query -> Run.
-- It is safe to run again.
--
-- A STREET is a group of friends (up to 9 players). It has an invite
-- code like "K7QM2P": share it, friends type it, they move in.
-- Each player has a PROFILE: a public "snapshot" of their house, yard,
-- rooms and look (never the email, the gold or the bag).
--
-- Security (Row Level Security):
--   - You can read the profiles of YOUR street only.
--   - Nobody writes tables directly: every change goes through the
--     small functions below, which check the rules on the SERVER.
-- =========================================================

create table if not exists public.streets (
  code       text primary key,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  street     text references public.streets (code) on delete set null,
  joined_at  timestamptz,                       -- when they moved onto the street (the order of the houses)
  snapshot   jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),  -- written by the server: "last seen"
  constraint snapshot_not_huge check (octet_length(snapshot::text) < 100000)
);
create index if not exists profiles_street on public.profiles (street);

alter table public.streets enable row level security;
alter table public.profiles enable row level security;

-- My street's code. "security definer" = it runs with the owner's rights, so the
-- rule below can use it without asking the same table again forever (recursion).
create or replace function public.my_street() returns text
language sql stable security definer set search_path = '' as $$
  select street from public.profiles where user_id = auth.uid()
$$;

-- Reading: your own profile, and the profiles on your street. Nothing else.
drop policy if exists "read my street" on public.profiles;
create policy "read my street" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (street is not null and street = (select public.my_street())));

-- No insert/update/delete rights on the tables at all: only the functions below write.
revoke all on public.streets from anon, authenticated;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- ---------------------------------------------------------
-- Publishing your snapshot (called with the cloud save)
-- ---------------------------------------------------------
create or replace function public.save_profile(new_snapshot jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if jsonb_typeof(new_snapshot) <> 'object' then raise exception 'Bad snapshot'; end if;
  insert into public.profiles (user_id, snapshot, updated_at)
  values (auth.uid(), new_snapshot, now())
  on conflict (user_id) do update set snapshot = excluded.snapshot, updated_at = now();
end $$;

-- ---------------------------------------------------------
-- Creating a street: a new invite code, and you move in
-- ---------------------------------------------------------
create or replace function public.create_street() returns text
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- no 0/O or 1/I: easy to read aloud
  new_code text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  -- At most 3 streets per player (nobody fills the database with streets)
  if (select count(*) from public.streets where created_by = auth.uid()) >= 3 then
    raise exception 'You already made 3 streets';
  end if;
  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(letters, 1 + floor(random() * length(letters))::int, 1);
    end loop;
    exit when not exists (select 1 from public.streets where code = new_code);
  end loop;
  insert into public.streets (code, created_by) values (new_code, auth.uid());
  insert into public.profiles (user_id, street, joined_at) values (auth.uid(), new_code, now())
  on conflict (user_id) do update set street = new_code, joined_at = now();
  return new_code;
end $$;

-- ---------------------------------------------------------
-- Joining a street with its code (up to 9 players)
-- ---------------------------------------------------------
create or replace function public.join_street(street_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  clean text := upper(trim(street_code));
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from public.streets where code = clean) then
    raise exception 'No street with that code';
  end if;
  if (select count(*) from public.profiles where street = clean and user_id <> auth.uid()) >= 9 then
    raise exception 'That street is full (9 players)';
  end if;
  -- (p = the row that's already there: moving to the SAME street keeps your place)
  insert into public.profiles as p (user_id, street, joined_at) values (auth.uid(), clean, now())
  on conflict (user_id) do update set
    street = clean,
    joined_at = case when p.street = clean then p.joined_at else now() end;
  return clean;
end $$;

-- Only signed-in players may call them
revoke execute on function public.my_street(), public.save_profile(jsonb), public.create_street(), public.join_street(text) from public, anon;
grant execute on function public.my_street(), public.save_profile(jsonb), public.create_street(), public.join_street(text) to authenticated;
