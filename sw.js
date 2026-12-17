// =========================================================
// SERVICE WORKER: a tiny helper the browser keeps even when the game is closed.
// It does ONE job: show the pings the server sends (push.js, supabase/functions/send-push),
// and open the game when you tap one. It doesn't keep copies of the game (no offline mode).
// =========================================================

// A new version of this file takes over right away (no "close every tab first")
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// A ping arrived: { title, body, tag }. The same tag replaces the older ping (one per kind).
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (error) { data = { body: event.data.text() }; }
  event.waitUntil(self.registration.showNotification(String(data.title || "Porchlight"), {
    body: String(data.body || ""),
    tag: String(data.tag || "porchlight"),
    icon: "icons/icon-192.png",
  }));
});

// Tapped: show the game (the open one if there is one)
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of open) if ("focus" in client) return client.focus();
    return self.clients.openWindow("./");
  })());
});
