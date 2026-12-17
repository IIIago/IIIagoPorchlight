// =========================================================
// NOTIFICATIONS and REPORTS
// 1. notify(text): keeps it in the Notifications app (the last 50),
//    with a red badge on the app and on the phone button.
// 2. showReport(report): the "what you got" popup after something that
//    took time (a trip, work, study, crafting, collecting the crate).
// showMessage() (activities.js) shows small hints like "Busy! Wait for
// the timer." for a few seconds; they are not kept.
// =========================================================

const NOTIFICATIONS_KEPT = 50;

// Notifications newer than this were not seen yet (stays the same while
// the app is open, so the new ones keep their highlight).
let notificationsHighlightAfter = 0;

// Keeps it in the app and shows the red badges.
function notify(text) {
  text = String(text).trim();
  state.notifications.unshift({ text, time: Date.now() });   // newest first
  if (state.notifications.length > NOTIFICATIONS_KEPT) state.notifications.length = NOTIFICATIONS_KEPT;
  saveState();
  updateNotificationBadge();
  playSound("ding");   // sound.js (skipped right after a ta-da)
}

// How many notifications you haven't seen yet
function unseenNotifications() {
  return state.notifications.filter((n) => n.time > state.notificationsSeen).length;
}

// (timeAgo: "5 min ago", "3 hours ago"... is in state.js. There were two copies with the
//  same name; in plain scripts the LAST one loaded silently wins, so we keep just one.)

// The Notifications app (phone.js calls this). Opening it marks all as seen.
function drawNotificationsApp() {
  const newest = state.notifications[0];
  if (newest && newest.time > state.notificationsSeen) {
    notificationsHighlightAfter = state.notificationsSeen;
    state.notificationsSeen = newest.time;
    saveState();
    updateMessageBadges();   // the phone button's number goes down
  }
  const pings = pushSettingsHtml();   // push.js: phone pings on/off (empty when not set up)
  if (!state.notifications.length) return pings + `<p class="small">Nothing yet. What happens in the game shows up here.</p>`;

  // SECURITY: the save can be edited, so the text is escaped (never HTML)
  const rows = state.notifications.map((n) => `
    <div class="notification ${n.time > notificationsHighlightAfter ? "new" : ""}">
      <span>${escapeHtml(n.text)}</span>
      <small>${timeAgo(n.time)}</small>
    </div>`).join("");
  return pings + `
    <p class="small">Your last ${NOTIFICATIONS_KEPT} notifications, newest first.</p>
    ${rows}
    <button class="link-button" data-clear-notifications>Clear all</button>`;
}

// Clicks inside the app (phone.js sends every click here)
function notificationsClick(event) {
  pushSettingsClick(event);   // push.js
  if (!event.target.closest("[data-clear-notifications]")) return;
  state.notifications = [];
  saveState();
}

// The red number on the app icon
function updateNotificationBadge() {
  updateMessageBadges();   // messages.js: the phone button counts these too
  const badge = document.querySelector('.app-icon[data-app="notifications"] .badge');
  if (!badge) return;
  const n = unseenNotifications();
  badge.textContent = n > 9 ? "9+" : n;
  badge.hidden = n === 0;
}

// Opens the app
function openNotifications() {
  if (document.getElementById("phone").hidden) togglePhone();
  appSection = null;
  openApp("notifications");
}

// ---------------------------------------------------------
// The report popup: what you got
// ---------------------------------------------------------

// Everything you own right now: { gold: 80, hearts: 3, wood: 5, ... }
function ownedSnapshot() {
  return { gold: state.gold, hearts: state.friendship, ...state.resources };
}

// What went UP since the snapshot: [["wood", 6], ["gold", 20]]
function gainsSince(before) {
  const now = ownedSnapshot();
  return Object.keys(now).filter((thing) => now[thing] > before[thing]).map((thing) => [thing, now[thing] - before[thing]]);
}

// One tile: a big icon, "+6" and the name
function gainTile(thing, amount) {
  const icon = thing === "hearts" ? "heart" : thing;
  const name = thing === "gold" || thing === "hearts" ? thing : thingName(thing);   // blueprints.js
  return `<div class="gain">${pixelIcon(icon, "big")}<b>+${amount}</b><small>${name}</small></div>`;
}

// report = {
//   title: "🌳 Back from the Park",
//   gains: [["herbs", 6], ...],          (from gainsSince)
//   xp: { amount: 100, trait: "Gardening" },   (optional)
//   notes: [{ picture: "<img ...>", text: "Level up!" }, ...],   (optional)
//   sound: "levelup",                     (optional, sound.js; "reward" if not given)
// }
// The texts are escaped here; "picture" must be HTML made by the game.
// EDITING? Nothing may cover the room (players' feedback 2026-12-16: "the New window gets right in
// front of edit mode"): the report waits, and shows when you press ✓.
let waitingReports = [];

function showReport(report) {
  if (editingLayout) return void waitingReports.push(report);   // layout.js
  const tiles = report.gains.map(([thing, n]) => gainTile(thing, n));
  if (report.xp) tiles.push(`<div class="gain">${pixelIcon("study", "big")}<b>+${report.xp.amount}</b><small>${escapeHtml(report.xp.trait)} XP</small></div>`);
  const notes = (report.notes || []).map((note) =>
    `<div class="report-note">${note.picture || ""}<span>${escapeHtml(note.text)}</span></div>`).join("");
  const story = state.tripEvent ? "📜 Something happened on the way home..." : "";

  document.getElementById("report-title").textContent = report.title;
  document.getElementById("report-content").innerHTML = `
    ${tiles.length ? `<div class="gains">${tiles.join("")}</div>` : ""}
    ${notes}
    ${story ? `<p class="report-story">${story}</p>` : ""}
    <button class="craft-button" data-report-close>${story ? "See what happened" : report.button || "Nice!"}</button>`;
  document.getElementById("report-popup").hidden = false;
  playSound(report.sound || "reward");   // sound.js: a little ta-da
  // A level up (the player's or a skill's): confetti! (juice.js)
  if (report.sound === "levelup" || (report.notes || []).some((note) => /Level up!/.test(note.text || ""))) confetti();
}

// Closing the report: if a trip story is waiting, show it now
function closeReport() {
  document.getElementById("report-popup").hidden = true;
  if (state.tripEvent) showTripEvent();   // trip-events.js
  showWaitingReport();
  placeTick();   // crafting.js: a new piece? Edit mode opens right away
}

// Shows the next report that waited (layout.js calls it when you finish editing; main.js every second)
function showWaitingReport() {
  if (waitingReports.length && !editingLayout && reportsClosed()) showReport(waitingReports.shift());   // tutorial.js
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real notifications.
function setupNotifications() {
  if (!Array.isArray(state.notifications)) state.notifications = [];
  state.notifications = state.notifications
    .filter((n) => n && typeof n.text === "string" && Number.isFinite(n.time))
    .slice(0, NOTIFICATIONS_KEPT)
    .map((n) => ({ text: n.text.slice(0, 300), time: n.time }));
  if (!Number.isFinite(state.notificationsSeen)) state.notificationsSeen = 0;

  document.getElementById("report-popup").addEventListener("click", (event) => {
    if (event.target.closest("[data-report-close]")) closeReport();
  });
  // Escape or Enter closes the report too, like the other windows
  document.addEventListener("keydown", (event) => {
    const open = !document.getElementById("report-popup").hidden;
    if (open && (event.key === "Escape" || event.key === "Enter")) closeReport();
  });
}
