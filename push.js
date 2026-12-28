// =========================================================
// PHONE PINGS (push notifications, 2026-12-18)
// A ping on your phone (or computer) when something you WAIT for is ready, even with the game closed:
//   - activity: your trip is back, your shift / study / crafting is done
//   - storage:  your home's crate is full (production stopped)
//   - row:      your turn in Four in a Row (planned by the server when your friend plays)
//
// NOT BOTHERING PLAYERS (the owner's wish):
//   - asked ONCE, at a good moment (a long trip or job starts), with "No thanks" as easy as "Yes"
//   - one switch (Phone › Notifications) turns everything off; each kind can be turned off
//   - pings are planned only when you LEAVE the game, and taken back when you come back
//   - the server adds: never at night (22-8 where you live), at most 6 a day (15-account-push.sql)
//
// How it works: the browser gives us a "subscription" (an address for this phone). The server keeps
// it (push_subscribe) and, when a ping is due, sends it there (supabase/functions/send-push).
// sw.js shows it. Setting up the server: PUSH-SETUP.md. Needs ONLINE_CONFIG.pushKey (public).
//
// SECURITY: the text of a ping is written by the server, never by a browser, and a player can
// only plan their OWN pings. The browser only says "when" (it can lie: then it pings itself).
// =========================================================

const PUSH_KEY = "porchlight-push";   // localStorage: { on, asked, kinds }
const PUSH_KINDS = ["activity", "storage", "row"];
const PUSH_MIN_SECONDS = { activity: 60, storage: 15 * 60 };   // sooner than this: you'll probably still be here

let pushPrefs = loadPushPrefs();
let pushPlanned = false;    // planned pings this visit (taken back when you come back)
let pushSynced = false;     // told the server this phone's language and time zone this visit
let pushLastPlan = 0;

function loadPushPrefs() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(PUSH_KEY)) || {}; } catch (error) { saved = {}; }
  const kinds = {};
  for (const kind of PUSH_KINDS) kinds[kind] = !saved.kinds || saved.kinds[kind] !== false;
  return { on: saved.on === true, asked: saved.asked === true, kinds };
}
function savePushPrefs() { localStorage.setItem(PUSH_KEY, JSON.stringify(pushPrefs)); }

// The server's public key: text -> bytes (base64url, the format browsers use)
function pushKeyBytes(text) {
  const base64 = (text + "=".repeat((4 - (text.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

// The pings are set up for this game (the owner did PUSH-SETUP.md)? No: nothing shows anywhere.
function pushAvailable() {
  return !!(online.backend && typeof ONLINE_CONFIG !== "undefined" && ONLINE_CONFIG.pushKey);
}

// Why pings can't work here (a sentence for the player), or null when they can
function pushProblem() {
  const kind = installKind();   // mobile.js
  if ((kind === "iPhone" || kind === "iPhoneOther") && !isInstalled()) return "On iPhone, pings work only with the game on your Home Screen. Tap 📲 on the first screen, then open it from there.";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "This browser can't show notifications. Try Chrome, or the game on your Home Screen.";
  if (Notification.permission === "denied") return "Notifications are blocked for this game. Allow them in your browser's settings.";
  if (!online.user) return "Sign in first (☁️): the pings come from the server.";
  return null;
}

// On and allowed: pings can be planned
function pushReady() {
  return pushAvailable() && pushPrefs.on && !pushProblem() && Notification.permission === "granted";
}

async function pushRegistration() {
  return navigator.serviceWorker.register("sw.js");   // (the same one again: the browser keeps one)
}

// TURN ON. Called right inside a tap: iPhones ask "Allow notifications?" only in a tap.
async function enablePush() {
  const problem = pushProblem();
  if (problem) { showMessage(problem); return false; }
  const permission = await Notification.requestPermission();   // the browser's own question (it must be)
  if (permission !== "granted") {
    pushPrefs.on = false;
    savePushPrefs();
    showMessage("Okay, no pings. You can turn them on later in Phone › Notifications.");
    return false;
  }
  try {
    const registration = await pushRegistration();
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes(ONLINE_CONFIG.pushKey) });
    await online.backend.pushSubscribe(subscription.toJSON(), pushPrefs.kinds, LANG, new Date().getTimezoneOffset());
    pushPrefs.on = true;
    pushSynced = true;
    savePushPrefs();
    track("push:on");   // metrics.js
    showMessage("🔔 Pings are on. Only for things you wait for, never at night.");
    return true;
  } catch (error) {
    console.error("Push:", error);
    showMessage("Couldn't turn on the pings. Try again in a moment.");
    return false;
  }
}

// TURN OFF: the server forgets this phone, and this phone forgets its address
async function disablePush() {
  pushPrefs.on = false;
  savePushPrefs();
  track("push:off");
  await forgetPushHere();
  showMessage("🔕 Pings are off.");
}

// This phone stops getting pings (turned off, signing out, deleting the account)
// (Off for this device: whoever signs in next turns them on for themselves.)
async function forgetPushHere() {
  pushPlanned = pushSynced = false;
  if (pushPrefs.on) { pushPrefs.on = false; savePushPrefs(); }
  if (!("serviceWorker" in navigator) || !navigator.serviceWorker.getRegistration) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = registration && (await registration.pushManager.getSubscription());
    if (!subscription) return;
    if (online.user) await online.backend.pushUnsubscribe(subscription.endpoint).catch(() => {});
    await subscription.unsubscribe();
  } catch (error) {
    console.error("Push:", error);
  }
}

// Once a visit: the server gets this phone's address again (it can change), language and time zone
async function syncPush() {
  if (pushSynced) return;
  const registration = await pushRegistration();
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes(ONLINE_CONFIG.pushKey) });
  await online.backend.pushSubscribe(subscription.toJSON(), pushPrefs.kinds, LANG, new Date().getTimezoneOffset());
  pushSynced = true;
}

// Seconds until each ping, or null for "no ping". (Rules in one place, for the tests too.)
function pushTimes() {
  const times = { activity: null, storage: null, detail: "" };
  const activity = state.activity;
  if (pushPrefs.kinds.activity && activity) {
    const seconds = (activity.endsAt - Date.now()) / 1000;
    if (seconds >= PUSH_MIN_SECONDS.activity) {
      times.activity = Math.ceil(seconds);
      times.detail = activity.type === "gather" ? "trip" : activity.type;
    }
  }
  if (pushPrefs.kinds.storage) {
    updateHomeStorage();   // home.js: up to now
    const producing = Object.values(homeReport().perHour).some((n) => n > 0);
    const seconds = ((storageHours() - state.home.filledHours) * gameHourMs()) / 1000;
    if (producing && !crateIsFull() && seconds >= PUSH_MIN_SECONDS.storage) times.storage = Math.ceil(seconds);
  }
  return times;
}

// LEAVING the game: plan the pings for when things will be ready
async function planPushes() {
  if (!pushReady() || Date.now() - pushLastPlan < 2000) return;   // (hidden + pagehide come together)
  pushLastPlan = Date.now();
  try {
    await syncPush();
    const times = pushTimes();
    const cancel = ["activity", "storage"].filter((kind) => times[kind] === null);
    // All at once: a phone may freeze the page a moment after you leave
    const calls = ["activity", "storage"].filter((kind) => times[kind] !== null)
      .map((kind) => online.backend.pushPlan(kind, times[kind], kind === "activity" ? times.detail : ""));
    if (cancel.length) calls.push(online.backend.pushCancel(cancel));
    await Promise.all(calls);
    pushPlanned = true;
  } catch (error) {
    console.error("Push:", error);
  }
}

// BACK in the game: you'll see it here, so no pings
async function cancelPushes() {
  if (!pushPlanned || !pushReady()) return;
  pushPlanned = false;
  await online.backend.pushCancel(["activity", "storage"]).catch((error) => console.error("Push:", error));
}

// ASKED ONCE, at a good moment: a long trip or job just started (activities.js calls this).
// Not during the tutorial, not if it can't work here, never again after an answer.
function maybeAskPush(seconds) {
  if (pushPrefs.asked || pushPrefs.on || !pushAvailable() || pushProblem() || seconds < 10 * 60) return;
  if (tutorialActive() || Notification.permission !== "default") return;   // tutorial.js
  const ask = async () => {
    if (minigameOpen()) return void setTimeout(ask, 1500);   // minigame.js: never on top of a game
    if (pushPrefs.asked) return;
    pushPrefs.asked = true;
    savePushPrefs();
    const yes = await askPlayer("Want a little ping on your phone when your trip or job is done? Only for things you wait for, never at night. You can turn it off anytime in Phone › Notifications.",
      { yes: "Yes, ping me", no: "No thanks", onYes: enablePush });
    if (!yes) track("push:no");
  };
  setTimeout(ask, 1500);   // (after the walk out starts)
}

// ---------------------------------------------------------
// The settings card (top of Phone › Notifications)
// ---------------------------------------------------------
const PUSH_KIND_NAMES = { activity: "Trips, work and study done", storage: "Your home's crate is full", row: "Your turn in Four in a Row" };

function pushSettingsHtml() {
  if (!pushAvailable()) return "";
  const problem = pushProblem();
  const on = pushReady();
  const kinds = PUSH_KINDS.map((kind) => `
    <button type="button" class="push-kind ${pushPrefs.kinds[kind] ? "on" : ""}" data-push-kind="${kind}" aria-pressed="${pushPrefs.kinds[kind]}">
      <span class="push-check">${pushPrefs.kinds[kind] ? "✓" : ""}</span><span>${PUSH_KIND_NAMES[kind]}</span>
    </button>`).join("");
  return `
    <div class="push-card">
      <div class="push-top">
        <b>📲 Phone pings</b>
        <button type="button" class="push-switch ${on ? "on" : ""}" data-push="${on ? "off" : "on"}" aria-pressed="${on}" ${problem ? "disabled" : ""}><span>${on ? "On" : "Off"}</span></button>
      </div>
      ${problem ? `<p class="small push-problem">${problem}</p>` : ""}
      ${on ? `<div class="push-kinds">${kinds}</div>
        <p class="small push-rules">Never at night, never while you play, at most 6 a day.</p>
        <button type="button" class="link-button" data-push="test">Send me a test</button>`
        : problem ? "" : `<p class="small push-rules">A ping when something you wait for is ready, even with the game closed.</p>`}
    </div>`;
}

function pushSettingsClick(event) {
  const kindButton = event.target.closest("[data-push-kind]");
  if (kindButton) {
    const kind = kindButton.dataset.pushKind;
    if (!PUSH_KINDS.includes(kind)) return;
    pushPrefs.kinds[kind] = !pushPrefs.kinds[kind];
    savePushPrefs();
    pushSynced = false;   // the server gets the new choice
    syncPush().catch((error) => console.error("Push:", error));
    track("push:" + kind + ":" + (pushPrefs.kinds[kind] ? "on" : "off"));
    return;
  }
  const button = event.target.closest("[data-push]");
  if (!button) return;
  const action = button.dataset.push;
  if (action === "on") enablePush().then(refreshPhone);   // (right in the tap: see enablePush)
  if (action === "off") disablePush().then(refreshPhone);
  if (action === "test") {
    button.disabled = true;
    syncPush().then(() => online.backend.pushPlan("test", 0, "")).then(
      () => showMessage("Sent! It arrives in about a minute."),
      () => showMessage("Couldn't send the test. Try again in a moment."));
  }
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupPush() {
  if (!pushAvailable()) return;
  document.addEventListener("visibilitychange", () => (document.hidden ? planPushes() : cancelPushes()));
  window.addEventListener("pagehide", planPushes);
  // Already on: the helper (sw.js) is registered again, so a new version of it takes over
  if (pushPrefs.on && "serviceWorker" in navigator) pushRegistration().catch((error) => console.error("Push:", error));
}
