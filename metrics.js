// =========================================================
// METRICS (2026-12-18): what players DO in the game, so the owner can make data-driven decisions
// ("do they go on trips? do they work? do they play the mini-games?").
//
// The game counts actions, like "start:trip:forest" or "minigame:skipped", in a small list of
// numbers per day. Every few minutes (and when you leave the page) it sends them to the server,
// which ADDS them to today's row of the player (supabase/14-metrics.sql). Only the owner can read
// them: the admin panel's "📊 Activity" tab, or SQL (supabase/metrics-queries.sql).
//
// Names: "what:detail", small letters, numbers, ":" "_" "-" only (the server refuses others).
//   track("start:work")              one more
//   track("hours:trip", 2)           add 2
// Also sent: a little "info" about the player (level, phone or computer, installed or not,
// language, days since they started). Nothing personal: no email, no messages, no names.
//
// Not signed in (a guest): the counts wait in this browser and go when you sign in.
// SECURITY: a player can send fake counts for THEMSELVES (like any browser number). The server
// only accepts possible names and numbers, with a limit per day: fakes can't hurt anyone else.
// =========================================================

const METRICS_KEY = "porchlight-metrics";       // localStorage: counts not sent yet
const METRICS_SEND_SECONDS = 180;

let metricsWaiting = loadMetricsWaiting();        // { "start:work": 2, ... }
let metricsSending = false;

function loadMetricsWaiting() {
  try {
    const saved = JSON.parse(localStorage.getItem(METRICS_KEY) || "{}");
    return isObject(saved) ? saved : {};
  } catch { return {}; }
}

// Counts something. Never breaks the game: a metric is never worth an error.
function track(name, amount = 1) {
  try {
    const key = String(name).toLowerCase().replace(/[^a-z0-9:_-]/g, "_").slice(0, 60);
    const n = Math.round(Number(amount));
    if (!key || !(n > 0)) return;
    if (!Object.hasOwn(metricsWaiting, key) && Object.keys(metricsWaiting).length >= RULES.metrics.maxKeys) return;
    metricsWaiting[key] = Math.min((metricsWaiting[key] || 0) + n, RULES.metrics.maxPerKey);
    localStorage.setItem(METRICS_KEY, JSON.stringify(metricsWaiting));
  } catch { /* full storage or private mode: skip */ }
}

// Who is playing, without saying who: the kind of player, not the person
function metricsInfo() {
  return {
    level: playerLevel(),                                                  // unlocks.js
    house: houseLevel(),                                                   // house.js
    mobile: isMobile(),                                                    // mobile.js
    installed: window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone === true,
    lang: typeof LANG === "string" ? LANG : "en",
    days: Math.max(0, Math.floor((Date.now() - (Number(state.startedAt) || Date.now())) / 86400000)),
    tutorial: state.tutorial && state.tutorial.step === "done",
  };
}

// Sends what's waiting. Taken out of the list first: a count is never sent twice.
async function sendMetrics() {
  if (metricsSending || !online.backend || !online.user || !Object.keys(metricsWaiting).length) return;
  metricsSending = true;
  const sending = metricsWaiting;
  metricsWaiting = {};
  localStorage.setItem(METRICS_KEY, "{}");
  try {
    await online.backend.addStats(sending, metricsInfo());
  } catch (error) {
    // No internet, or 14-metrics.sql wasn't run: put them back for the next time
    for (const [key, n] of Object.entries(sending)) track(key, n);
  }
  metricsSending = false;
}

// main.js calls this once
function setupMetrics() {
  if (!Number(state.startedAt)) state.startedAt = Date.now();
  track("session");
  setTimeout(() => {   // (a moment later: the game decides "phone or computer" after it starts, mobile.js)
    track(isMobile() ? "session:phone" : "session:computer");
    if (metricsInfo().installed) track("session:installed");
  }, 3000);
  // Minutes really played: the page is on screen (not a tab in the background)
  setInterval(() => { if (!document.hidden) track("minutes"); }, 60000);
  setInterval(sendMetrics, METRICS_SEND_SECONDS * 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) sendMetrics(); });
}
