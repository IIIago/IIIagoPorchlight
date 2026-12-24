-- =========================================================
-- PORCHLIGHT: 28 - THE CITY'S WEEK AND ITS VAULT (2026-12-24, players' feedback)
-- Run this AFTER 26 and 27, in the Supabase SQL Editor (New query > paste > Run).
-- Running it again is safe. If you ever run 26 or 27 again, run this one again after.
--
-- THE WEEK (Brazil's clock, for everybody):
--   Monday to Friday       -> everybody gives to the building the city chose
--   Saturday and Sunday    -> everybody votes for the next one. On Monday the winner starts.
-- NOT FINISHED by Friday night? What was given (the bots' part too) goes to the city's VAULT. The vault pays
-- for the next winner; the same building can win again, and then nothing was lost.
-- FULL before that? The builders start at once and they're always done by Monday. While they work, gifts
-- go to the vault for the next building. Everybody's points count for the next building that opens.
--
-- There's still no clock on the server: whoever asks first after a time is up moves things on (city_advance).
-- The numbers are in city_rules() (26). Its "voteHours" isn't used any more. The time zone is here and in
-- game-rules.js (RULES.cityProject.zoneHours).
--
-- SECURITY: the same as 26. The tables are closed, every amount and item is checked here, and only the
-- functions in the last "grant" can be called. HONEST LIMIT (as before): materials live in each browser,
-- so a cheater could give wood they don't have. The worst: the city grows faster.
-- =========================================================

alter table public.city add column if not exists vault     jsonb not null default '{}'::jsonb;   -- { "wood": 120, "gold": 40 }
alter table public.city add column if not exists fund_ends timestamptz;                          -- the pot closes (Saturday 00:00)
alter table public.city add column if not exists vote_from timestamptz;                          -- no voting before this

-- The time now. (Its own function so the tests can play a whole month in a second.)
create or replace function public.city_now() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

-- This week's Saturday 00:00, and the next Monday 00:00
create or replace function public.city_weekend(t timestamptz) returns timestamptz
language sql stable set search_path = '' as $$
  select (date_trunc('week', t at time zone 'America/Sao_Paulo') + interval '5 days') at time zone 'America/Sao_Paulo'
$$;
create or replace function public.city_monday(t timestamptz) returns timestamptz
language sql stable set search_path = '' as $$
  select (date_trunc('week', t at time zone 'America/Sao_Paulo') + interval '7 days') at time zone 'America/Sao_Paulo'
$$;

-- What the bots gave of one thing until the moment "upto"
create or replace function public.city_npc_given(need int, share numeric, since timestamptz, upto timestamptz) returns int
language sql stable set search_path = '' as $$
  select floor(need * share * least(1, greatest(0, extract(epoch from upto - since) / 3600
    / (public.city_rules() ->> 'npcFillHours')::numeric)))::int
$$;

-- The winner becomes the project. The vault pays what it can.
create or replace function public.city_start(which text) returns void
language plpgsql security definer set search_path = '' as $$
declare players int; r jsonb := public.city_rules(); c public.city; t timestamptz := public.city_now(); n record; pay int; pot jsonb := '{}'; safe jsonb;
begin
  select * into c from public.city where id = 1;
  safe := c.vault;
  for n in select key, value::int as need from jsonb_each_text(public.city_needs(which, jsonb_array_length(c.built))) loop
    pay := least(n.need, coalesce((safe ->> n.key)::int, 0));
    if pay > 0 then
      pot := pot || jsonb_build_object(n.key, pay);
      safe := safe || jsonb_build_object(n.key, (safe ->> n.key)::int - pay);
    end if;
  end loop;
  select count(*) into players from public.profiles where updated_at > now() - interval '7 days';
  update public.city set project = which, given = pot, vault = safe, stage_started = t, fund_ends = public.city_weekend(t),
    build_started = null, build_ends = null, vote_ends = null, vote_from = null,
    npc_share = greatest((r ->> 'npcShareLeast')::numeric, (r ->> 'npcShare')::numeric - (r ->> 'npcShareLess')::numeric * greatest(0, players - 1))
  where id = 1;
  delete from public.city_votes where true;
end $$;

-- Moves everything on that the calendar or the last gift decided. The caller has locked the city's row.
create or replace function public.city_advance() returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.city; winner text; r jsonb := public.city_rules(); t timestamptz := public.city_now();
  weekend boolean := public.city_now() >= public.city_weekend(public.city_now());
  done int; upto timestamptz; n record; have int; is_full boolean; safe jsonb;
begin
  for i in 1..8 loop
    select * into c from public.city where id = 1;
    done := jsonb_array_length(c.built);

    if c.project is null then
      if not exists (select 1 from public.city_options(c)) or t < c.vote_from then             -- all built, or waiting for Saturday
        update public.city set vote_ends = null where id = 1 and vote_ends is not null;
        return;
      end if;
      if weekend then                                                                          -- the vote is open
        update public.city set vote_ends = public.city_monday(t) where id = 1;
        return;
      end if;
      if not exists (select 1 from public.city_votes) then                                     -- nobody voted: the first vote decides
        update public.city set vote_ends = public.city_monday(t) - interval '7 days' where id = 1;
        return;
      end if;
      select o.id into winner from public.city_options(c) with ordinality o(id, n)
      order by (select count(*) from public.city_votes v where v.choice = o.id) desc, o.n limit 1;
      perform public.city_start(winner);

    elsif c.build_ends is not null then
      if t < c.build_ends then                                                                 -- at the weekend we vote for the next one
        update public.city set vote_ends = case when weekend and exists (select 1 from public.city_options(c)) then public.city_monday(t) end where id = 1;
        return;
      end if;
      insert into public.city_thank_yous (user_id, building, points)                           -- it opens: thank you, everybody
      select h.user_id, c.project, h.stage_points from public.city_helpers h where h.stage_points > 0;
      update public.city_helpers set stage_points = 0 where stage_points > 0;
      update public.city set built = built || jsonb_build_array(jsonb_build_object('type', c.project, 'at', c.build_ends)),
        project = null, given = '{}'::jsonb, build_started = null, build_ends = null, fund_ends = null,
        vote_from = public.city_weekend(c.build_started) where id = 1;

    else
      upto := least(t, c.fund_ends);
      is_full := true;
      safe := c.vault;
      for n in select key, value::int as need from jsonb_each_text(public.city_needs(c.project, done)) loop
        have := least(n.need, coalesce((c.given ->> n.key)::int, 0) + public.city_npc_given(n.need, c.npc_share, c.stage_started, upto));
        if have < n.need then is_full := false; end if;
        safe := safe || jsonb_build_object(n.key, coalesce((safe ->> n.key)::int, 0) + have);
      end loop;
      if is_full then                                                                          -- the builders start
        update public.city set build_started = upto, build_ends = least(public.city_monday(upto),
          upto + (r -> 'days' ->> least(done, jsonb_array_length(r -> 'days') - 1))::int * interval '1 day') where id = 1;
      elsif t < c.fund_ends then
        update public.city set vote_ends = null where id = 1 and vote_ends is not null;
        return;
      else                                                                                     -- the week is over: into the vault
        update public.city set vault = safe, project = null, given = '{}'::jsonb, fund_ends = null, vote_from = c.fund_ends where id = 1;
      end if;
    end if;
  end loop;
end $$;

-- My points for a gift: they stay until the next building opens
create or replace function public.city_points(item text, amount int) returns void
language sql security definer set search_path = '' as $$
  insert into public.city_helpers as h (user_id, points, stage_points)
  select auth.uid(), x.n, x.n from (select amount * (public.city_rules() -> 'values' ->> item)::int as n) x
  on conflict (user_id) do update set points = least(h.points::bigint + excluded.points, 1000000000), stage_points = least(h.stage_points::bigint + excluded.points, 1000000000)
$$;

-- Giving to the building of now (replaces the one in 26). Returns how much was taken.
create or replace function public.city_give(for_building text, item text, amount int) returns int
language plpgsql security definer set search_path = '' as $$
declare c public.city; need int; have int; take int; r jsonb := public.city_rules();
begin
  perform public.city_open();
  if amount is null or amount < 1 or amount > (r ->> 'maxGive')::int then raise exception 'Bad amount'; end if;
  select * into c from public.city where id = 1;
  if c.project is null or c.project is distinct from for_building or c.build_ends is not null then return 0; end if;
  need := (public.city_needs(c.project, jsonb_array_length(c.built)) ->> item)::int;
  if need is null then raise exception 'Not needed'; end if;
  have := coalesce((c.given ->> item)::int, 0);
  take := greatest(0, least(amount, need - have - public.city_npc_given(need, c.npc_share, c.stage_started, public.city_now())));
  if take = 0 then return 0; end if;
  update public.city set given = given || jsonb_build_object(item, have + take) where id = 1;
  perform public.city_points(item, take);
  perform public.city_advance();
  return take;
end $$;

-- Giving to the vault: Monday to Friday, when there's no open pot (the builders are at work, or we wait for Saturday)
create or replace function public.city_vault_give(item text, amount int) returns int
language plpgsql security definer set search_path = '' as $$
declare c public.city; have int; take int; r jsonb := public.city_rules(); t timestamptz := public.city_now();
begin
  perform public.city_open();
  if amount is null or amount < 1 or amount > (r ->> 'maxGive')::int then raise exception 'Bad amount'; end if;
  if item is null or not (r -> 'values') ? item then raise exception 'Not needed'; end if;
  select * into c from public.city where id = 1;
  if (c.project is not null and c.build_ends is null) or t >= public.city_weekend(t)
    or not exists (select 1 from public.city_options(c)) then return 0; end if;
  have := coalesce((c.vault ->> item)::int, 0);
  take := greatest(0, least(amount, 100000 - have));
  if take = 0 then return 0; end if;
  update public.city set vault = vault || jsonb_build_object(item, have + take) where id = 1;
  perform public.city_points(item, take);
  return take;
end $$;

-- Everything the game shows (replaces the one in 27: the same, plus the vault and the week's times)
create or replace function public.city_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.city;
begin
  perform public.city_open();
  select * into c from public.city where id = 1;
  return jsonb_build_object(
    'built', c.built, 'project', c.project, 'given', c.given, 'npc_share', c.npc_share, 'stage_started', c.stage_started,
    'vault', c.vault, 'fund_ends', c.fund_ends, 'vote_from', case when c.vote_from > public.city_now() then c.vote_from end,
    'build', case when c.build_ends is not null then jsonb_build_object('started', c.build_started, 'ends', c.build_ends) end,
    'vote', case when c.vote_ends is not null then jsonb_build_object('ends', c.vote_ends,
      'options', (select coalesce(jsonb_agg(o.id), '[]'::jsonb) from public.city_options(c) o(id)),
      'mine', (select v.choice from public.city_votes v where v.user_id = me),
      'votes', coalesce((select jsonb_object_agg(x.choice, x.n) from (select v.choice, count(*) as n from public.city_votes v group by v.choice) x), '{}'::jsonb)) end,
    'mine', coalesce((select jsonb_build_object('points', h.points, 'stage_points', h.stage_points)
      from public.city_helpers h where h.user_id = me), '{"points": 0, "stage_points": 0}'::jsonb),
    'helpers', coalesce((select jsonb_agg(jsonb_build_object('id', h.user_id, 'points', h.points, 'name', left(p.snapshot ->> 'name', 20)) order by h.points desc)
      from (select * from public.city_helpers where points > 0 order by points desc limit 10) h
      left join public.profiles p on p.user_id = h.user_id), '[]'::jsonb),
    'thanks', (select count(*) from public.city_thank_yous t where t.user_id = me),
    'streets', coalesce((select jsonb_agg(jsonb_build_object(
        'slot', s.city_slot, 'born', s.created_at, 'visit_id', s.visit_id, 'name', s.name, 'mine', coalesce(s.code = public.my_street(), false),
        'host', (select left(h.snapshot ->> 'name', 20) from public.profiles h where h.user_id = public.street_host(s.code)),
        'friends', (select count(*) from public.profiles f where f.street = s.code and f.user_id <> me and public.is_friend(f.user_id)),
        'houses', (select jsonb_agg(coalesce(x.house, '{}'::jsonb) || jsonb_build_object('lot', x.lot)) from (select p.lot, p.snapshot -> 'house' as house from public.profiles p
                    where p.street = s.code order by p.joined_at limit 9) x)) order by s.city_slot)
      from public.streets s where s.city_slot is not null and exists (select 1 from public.profiles p where p.street = s.code)), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------
-- The city that is running now joins the week. Nothing given, voted or built is lost.
-- ---------------------------------------------------------
-- A pot that is being filled closes this Friday night (run at a weekend? The next one).
update public.city set fund_ends = public.city_weekend(now()) + case when now() >= public.city_weekend(now()) then interval '7 days' else interval '0' end
where project is not null and build_ends is null and fund_ends is null;
-- Builders at work are done by Monday at the latest
update public.city set build_ends = least(build_ends, public.city_monday(now())) where build_ends is not null;

-- ---------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------
revoke execute on function public.city_now(), public.city_weekend(timestamptz), public.city_monday(timestamptz),
  public.city_npc_given(int, numeric, timestamptz, timestamptz), public.city_start(text), public.city_advance(), public.city_points(text, int),
  public.city_give(text, text, int), public.city_vault_give(text, int), public.city_state() from public, anon, authenticated;
grant execute on function public.city_give(text, text, int), public.city_vault_give(text, int), public.city_state() to authenticated;
