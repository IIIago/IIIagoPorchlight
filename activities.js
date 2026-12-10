// =========================================================
// ACTIVITIES (timed actions: work now; study, craft... later)
//
// Only ONE activity runs at a time. It's saved in state.activity:
//   { type: "work", hours: 2, startedAt: <time>, endsAt: <time> }
// or null when the character is free.
//
// We save WHEN it ends (a timestamp), not "seconds left".
// That way the timer keeps going even if you close the page:
// when you come back, we just compare the end time with the clock.
//
// SECURITY NOTE: right now the browser decides when a timer ends
// and how much it pays, so a player could edit endsAt or change
// their computer's clock. Later the SERVER will keep the start
// time and decide the reward.
// =========================================================

// Starts a work shift of "hours" game hours.
function startWork(hours) {
  if (state.activity) return;   // already busy

  // Only accept the shift lengths from the rules. The server will do
  // this same check later, because the browser can't be trusted.
  if (!RULES.work.shifts.includes(hours)) return;

  const now = Date.now();   // milliseconds since 1970: the usual way to store time
  state.activity = {
    type: "work",
    hours: hours,
    startedAt: now,
    endsAt: now + hours * RULES.secondsPerGameHour * 1000,
  };
  saveState();
  devLog("Work started: " + hours + "h shift");
  forceActivity("useComputer");   // the character goes to work at the computer
}

// Called every second by main.js: is the current activity done?
function checkActivity() {
  if (state.activity && Date.now() >= state.activity.endsAt) {
    finishActivity();
  }
}

// Gives the reward and frees the character.
function finishActivity() {
  const activity = state.activity;

  if (activity.type === "work") {
    const gold = getWorkReward(activity.hours);
    addGold(gold);
    showMessage("💼 Work done! +" + gold + " gold");
    devLog("Work finished: +" + gold + " gold");
  }

  state.activity = null;
  saveState();
  updateHud();
}

// Seconds left in the current activity (0 if none).
function secondsLeft() {
  if (!state.activity) return 0;
  return Math.max(0, Math.ceil((state.activity.endsAt - Date.now()) / 1000));
}

// How far along the activity is, from 0 to 100 (%).
function activityProgress() {
  const { startedAt, endsAt } = state.activity;   // shortcut to read two fields
  return Math.min(100, ((Date.now() - startedAt) / (endsAt - startedAt)) * 100);
}

// Turns seconds into a clock-like text: 75 -> "1:15", 3725 -> "1:02:05"
function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const two = (n) => String(n).padStart(2, "0");   // 5 -> "05"
  return h > 0 ? h + ":" + two(m) + ":" + two(s) : m + ":" + two(s);
}

// Shows a short message under the room.
function showMessage(text) {
  document.getElementById("info").textContent = text;
}
