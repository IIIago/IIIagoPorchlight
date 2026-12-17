-- =========================================================
-- PORCHLIGHT: 16 - THE PUSH TIMER: every minute, ask "send-push" to send the pings that are due
-- Run this LAST, after 15-account-push.sql and after the steps 1-4 of PUSH-SETUP.md.
--
-- BEFORE running it, ONE thing to do by hand (never put the secret in this file):
--   In a NEW query, run this, with YOUR long random text (the same as the CRON_SECRET secret
--   of the function), then delete that query:
--       select vault.create_secret('PASTE-YOUR-CRON-SECRET-HERE', 'push_cron_secret');
--   (To change it later: select vault.update_secret((select id from vault.secrets where name = 'push_cron_secret'), 'NEW-TEXT');)
--
-- Running this file again is safe: it replaces the timer.
-- To stop all notifications at once:   select cron.unschedule('send-push');
-- =========================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- (unschedule the old one, if there is one: running the file twice keeps ONE timer)
select cron.unschedule(jobid) from cron.job where jobname = 'send-push';

select cron.schedule('send-push', '* * * * *', $$
  select net.http_post(
    url := 'https://ixyvnjrnitqbetbahdjc.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);

-- To see if it works: the last calls and their answers (status 200 = ok)
-- select id, status_code, content from net._http_response order by id desc limit 5;
