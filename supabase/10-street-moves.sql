-- =========================================================
-- PORCHLIGHT: 10 - LEAVING, MOVING AND REMOVING (2026-12-16)
-- Run this AFTER 09-feedback-returns.sql, in the Supabase SQL Editor.
-- Running it again is safe (nobody moves).
--
-- THE STREET'S HOST: who made the street, while they live on it. If they moved away,
-- the neighbor who has lived there the longest. So every street always has one.
--
--   leave_street()        - you move out. The street and your friends stay.
--   remove_from_street()  - only the host: someone moves out, and can't come back with the code
--   let_back()            - only the host: they may join again
--   street_info()         - who is the host, and (only for the host) who was removed
--
-- SECURITY: the server decides who the host is, every time. The game only hides buttons.
-- =========================================================

-- Who can't come back to a street
create table if not exists public.street_removed (
  street     text not null references public.streets (code) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  removed_at timestamptz not null default now(),
  primary key (street, user_id)
);
alter table public.street_removed enable row level security;
revoke all on public.street_removed from anon, authenticated;

create or replace function public.street_host(street_code text) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.user_id from public.profiles p
  join public.streets s on s.code = p.street
  where p.street = street_code
  order by (p.user_id = s.created_by) desc, p.joined_at, p.user_id
  limit 1
$$;

create or replace function public.leave_street() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  update public.profiles set street = null, joined_at = null where user_id = auth.uid();
end $$;

create or replace function public.remove_from_street(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare my_code text := public.my_street();
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if my_code is null or public.street_host(my_code) is distinct from auth.uid() then
    raise exception 'Only the street''s host can do that';
  end if;
  if target is null or target = auth.uid() then raise exception 'That is you! Use Leave instead'; end if;
  update public.profiles set street = null, joined_at = null where user_id = target and street = my_code;
  if not found then raise exception 'They are not on your street'; end if;
  insert into public.street_removed (street, user_id) values (my_code, target) on conflict do nothing;
end $$;

create or replace function public.let_back(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare my_code text := public.my_street();
begin
  if my_code is null or public.street_host(my_code) is distinct from auth.uid() then
    raise exception 'Only the street''s host can do that';
  end if;
  delete from public.street_removed where street = my_code and user_id = target;
end $$;

-- { "host": "<id>", "removed": [ { "id", "name" } ] }
create or replace function public.street_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'host', public.street_host(public.my_street()),
    'removed', case when public.street_host(public.my_street()) = auth.uid() then coalesce((
      select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', left(p.snapshot ->> 'name', 20)) order by r.removed_at desc)
      from public.street_removed r left join public.profiles p on p.user_id = r.user_id
      where r.street = public.my_street()), '[]'::jsonb) else '[]'::jsonb end)
$$;

-- Joining (replaces the one in 02-streets.sql): also says no to removed players, and two friends
-- joining at the very same moment can't make it 10 ("for update": one at a time per street).
create or replace function public.join_street(street_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  clean text := upper(trim(street_code));
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  perform 1 from public.streets where code = clean for update;
  if not found then raise exception 'No street with that code'; end if;
  if exists (select 1 from public.street_removed where street = clean and user_id = auth.uid()) then
    raise exception 'You can''t move back there unless its host lets you';
  end if;
  if (select count(*) from public.profiles where street = clean and user_id <> auth.uid()) >= 9 then
    raise exception 'That street is full (9 players)';
  end if;
  insert into public.profiles as p (user_id, street, joined_at) values (auth.uid(), clean, now())
  on conflict (user_id) do update set
    street = clean,
    joined_at = case when p.street = clean then p.joined_at else now() end;
  return clean;
end $$;

-- Creating (replaces the one in 02-streets.sql): streets you made where nobody lives any more
-- don't count for the limit of 3 (they disappear). Now that people can move, that happens.
create or replace function public.create_street() returns text
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- no 0/O or 1/I: easy to read aloud
  new_code text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.streets s where s.created_by = auth.uid()
    and not exists (select 1 from public.profiles p where p.street = s.code);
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

-- Who may call what (street_host is only used inside the others)
revoke execute on function public.street_host(text), public.leave_street(), public.remove_from_street(uuid), public.let_back(uuid),
  public.street_info(), public.join_street(text), public.create_street() from public, anon, authenticated;
grant execute on function public.leave_street(), public.remove_from_street(uuid), public.let_back(uuid),
  public.street_info(), public.join_street(text), public.create_street() to authenticated;
