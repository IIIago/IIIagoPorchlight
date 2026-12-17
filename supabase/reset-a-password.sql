-- =========================================================
-- A FRIEND FORGOT THEIR PASSWORD (only you, the owner, in the Supabase SQL Editor)
--
-- Why not a button in the game? Whoever can reset passwords can enter ANY account.
-- In the Supabase dashboard that power stays behind YOUR Supabase login.
--
-- How: copy this into the SQL Editor, change the two texts in 'quotes' THERE, press Run.
-- IMPORTANT: never write a real email or password in this file: the project is public on GitHub.
-- Then tell your friend the new password privately, and ask them to change it:
-- in the game, Online button > Change password.
-- =========================================================
do $$
declare
  player_email text := 'friend@example.com';
  new_password text := 'change-me-please';
  player uuid;
begin
  if new_password = 'change-me-please' or char_length(new_password) < 8 then
    raise exception 'Write a new password first (8 letters or more)';
  end if;
  select id into player from auth.users where email = lower(btrim(player_email));
  if player is null then raise exception 'No account with the email %', player_email; end if;
  update auth.users
    set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')), updated_at = now()
    where id = player;
  delete from auth.sessions where user_id = player;   -- signed out everywhere
  raise notice 'Done: % has a new password', player_email;
end $$;
