-- =========================================================
-- DELETE YOUR TEST ACCOUNTS (only you, the owner, in the Supabase SQL Editor)
--
-- Run 11-visits-accounts.sql FIRST. Before it, deleting an account also deletes the
-- street it made, even if your friends live there.
--
-- Why not a button in the game? Someone who steals the owner's game password could then
-- delete every player. Here it needs your Supabase login.
--
-- IMPORTANT: never write real emails in this file: the project is public on GitHub.
-- Change them only in the SQL Editor. A deleted account can't come back.
-- =========================================================

-- STEP 1. See every account, and how much space its game uses (this only looks):
select u.email, p.snapshot ->> 'name' as name, p.street, u.created_at::date as made,
       s.updated_at::date as last_played, pg_size_pretty(coalesce(pg_column_size(s.*), 0)::bigint) as space,
       exists (select 1 from public.admins a where a.user_id = u.id) as owner
from auth.users u
left join public.profiles p on p.user_id = u.id
left join public.saves s on s.user_id = u.id
order by u.created_at;

-- STEP 2. Delete them, one of these two ways:
--   a) Supabase › Authentication › Users › the "..." of the account › Delete user. One by one, the safest.
--   b) Many at once: copy the lines below into a NEW query, without the "--", and put the emails there.
--      It never deletes the owner.
--
-- delete from auth.users u
-- where u.email in ('test1@example.com', 'test2@example.com')
--   and not exists (select 1 from public.admins a where a.user_id = u.id)
-- returning u.email;
--
-- The game, profile, likes, gifts, messages and friends of the account go away with it.
