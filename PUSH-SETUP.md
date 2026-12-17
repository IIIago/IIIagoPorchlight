# Phone pings: setting them up (one time, about 15 minutes)

Pings ("push notifications") tell players when their trip is back, their crate is full,
or it's their turn in Four in a Row, even with the game closed.
Until you finish these steps, the game shows nothing about pings, and everything else works.

**Keep these private:** the secret key (step 1) and the cron secret (step 3).
They go only into Supabase. Never put them in the code, a chat, or GitHub.

---

## 1. Make the keys (on your computer)

1. Double-click `tools/make-push-keys.html` to open it in your browser.
2. Click **Make the keys**. The keys are made on your computer. Nothing is sent anywhere.
3. Leave the page open; steps 2 and 4 use it.

Do this only once. If you make new keys later, every phone that said "yes" stops getting pings
until the player turns them on again.

## 2. Put the PUBLIC key in the game

In `online-config.js`, paste box **2** (the short one) between the quotes:

```js
pushKey: "BEl6...the short key...",
```

This one is public on purpose: every player's browser needs it.

## 3. Make a cron secret

This is a long random password the timer uses so nobody else can call the ping sender.
To make one, press F12 in any browser tab, open **Console**, and run:

```js
crypto.randomUUID() + crypto.randomUUID()
```

Copy the result (without the quotes). Steps 4 and 6 need it.

## 4. Add the secrets in Supabase

Supabase → **Edge Functions** → **Secrets**. Add three secrets:

| Name | Value |
|---|---|
| `VAPID_KEYS` | box **1** from step 1 (the long secret text) |
| `VAPID_SUBJECT` | `mailto:` plus an email of yours, like `mailto:me@example.com` |
| `CRON_SECRET` | the text from step 3 |

## 5. Add the ping sender (the Edge Function)

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name it exactly `send-push`.
3. Delete the example code. Paste everything from `supabase/functions/send-push/index.ts`.
4. Click **Deploy**.
5. Open the function's **Details** (or **Settings**) and turn **OFF** "Verify JWT"
   ("Enforce JWT verification"). The timer has no player login; the cron secret protects it instead.

## 6. Run the SQL (SQL Editor)

1. Run `supabase/15-account-push.sql` (also needed for **Delete my account**).
2. In a **new** query, save the cron secret in the Vault, with YOUR text from step 3:
   ```sql
   select vault.create_secret('PASTE-YOUR-CRON-SECRET-HERE', 'push_cron_secret');
   ```
   Then delete that query, so the secret doesn't stay in your query history.
3. Run `supabase/16-push-timer.sql`. It calls the ping sender every minute.

## 7. Try it

1. Push the code with the new `pushKey`, and wait for GitHub Pages to update.
2. Open the game on your phone (on iPhone: from the Home Screen icon), and sign in.
3. Go to **Phone › Notifications**, switch **Phone pings** on, and tap **Send me a test**.
4. A ping should come within a minute.

**No ping?** In the SQL Editor, run this to see the timer's last calls:

```sql
select id, status_code, content from net._http_response order by id desc limit 5;
```

- `401`: `CRON_SECRET` and the Vault secret are not the same text.
- `500` with "push_due": run `15-account-push.sql` first.
- `{"sent":0,...}` every time: nothing was due. Check that the switch is on, and that it isn't
  22:00 to 8:00 where you live (only the test is sent at night).
- Also check **Edge Functions → send-push → Logs**.

**To stop all pings at once:** `select cron.unschedule('send-push');`

---

## The rules for players (so pings stay cozy)

- The game asks only once: when a long trip or job starts (not during the tutorial).
  "No thanks" is as easy as "Yes".
- Pings are only for things you're waiting for. Each kind can be turned off, and one switch turns them all off.
- No pings while you're playing. A ping is planned when you leave the game and taken back when you come back.
- No pings at night (22:00 to 8:00 where the player lives). They wait for the morning.
- At most 6 a day.
- iPhone: pings only work when the game is on the Home Screen (iOS 16.4 or newer).
  The game tells the player this.
