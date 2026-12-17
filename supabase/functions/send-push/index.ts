// =========================================================
// SEND-PUSH: a Supabase Edge Function (it runs on Supabase's servers, not in the game).
// Every minute the timer (supabase/16-push-timer.sql) calls it. It asks the database what pings
// are due (push_due in 15-account-push.sql) and sends each one to the player's phone.
//
// How to put it on Supabase: PUSH-SETUP.md (paste this file in Edge Functions > "Via Editor").
//
// SECRETS (Edge Functions > Secrets, NEVER in the code or the repository):
//   VAPID_KEYS    -> the long text from tools/make-push-keys.html ("for Supabase")
//   VAPID_SUBJECT -> "mailto:" + an email of yours (the phone companies may write to it)
//   CRON_SECRET   -> a long random text; the same one the timer sends (16-push-timer.sql)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are given by Supabase itself.
//
// Uses @negrel/webpush: it signs and encrypts with the Web Crypto API, which works on Supabase
// (the usual "web-push" package doesn't: it needs Node's crypto).
// =========================================================
import * as webpush from "jsr:@negrel/webpush@0.5.0";
import { createClient } from "jsr:@supabase/supabase-js@2";

const vapidKeys = await webpush.importVapidKeys(JSON.parse(Deno.env.get("VAPID_KEYS") ?? "{}"), { extractable: false });
const appServer = await webpush.ApplicationServer.new({
  contactInformation: Deno.env.get("VAPID_SUBJECT") ?? "mailto:owner@example.com",
  vapidKeys,
});
const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

Deno.serve(async (req) => {
  // Only our timer may call it (it knows the secret). Anyone else: no.
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("Not allowed", { status: 401 });

  const { data, error } = await db.rpc("push_due");
  if (error) return new Response("push_due failed: " + error.message, { status: 500 });

  let sent = 0, gone = 0, failed = 0;
  for (const p of data ?? []) {
    try {
      await appServer.subscribe({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } })
        .pushTextMessage(JSON.stringify({ title: p.title, body: p.body, tag: p.tag }), { ttl: 6 * 3600 });
      sent++;
    } catch (e) {
      // 404 / 410 = that phone said no more (uninstalled, blocked): forget it
      const status = (e as { response?: Response }).response?.status;
      if (status === 404 || status === 410) {
        await db.rpc("push_gone", { gone_endpoint: p.endpoint });
        gone++;
      } else {
        failed++;
        console.error("A ping failed:", status, String(e));
      }
    }
  }
  return Response.json({ sent, gone, failed });
});
