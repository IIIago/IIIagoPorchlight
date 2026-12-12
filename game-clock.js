// =========================================================
// THE GAME CLOCK (playtest 2026-12-12: "there's no game day or clock anywhere")
// The game already had days (a new day starts at 4:00: new requests, neighbors
// chat again, the daily gift...), but you couldn't SEE them. Now:
//   - a HUD chip: "☀️ Day 3 · 14:00" (your day number since you moved in, and the game time)
//   - the phone's clock shows the game time too
//   - a banner when a new day starts, saying what's new
// While testing, a game hour is RULES.secondsPerGameHour seconds (10), so a day is 4 minutes.
// In the real game a game hour is a real hour, and the game clock = your real clock.
// Nothing is saved here: it's all worked out from the time (game-rules.js getQuestDay).
// =========================================================

let clockDayShown = null;   // the day the banner was shown for (so it shows once per day)

// The game time now, as hours since midnight (0 to 24, with fractions: 14.5 = 14:30)
function gameClockHours() {
  return (RULES.quests.resetHour + questHoursIntoDay()) % 24;   // quests.js: hours since the 4:00 reset
}

// "14:05"
function gameClockText() {
  const hours = gameClockHours();
  const h = Math.floor(hours), m = Math.floor((hours - h) * 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

// Your day number: day 1 is the day you moved in (npcs.js keeps that day)
function gameDayNumber() {
  const first = state.npcs && Number.isInteger(state.npcs.firstDay) ? state.npcs.firstDay : questDay();
  return Math.max(1, questDay() - first + 1);
}

// Morning, afternoon, evening or night (for the icon, and for neighbors' greetings)
function partOfDay() {
  const h = gameClockHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  if (h >= 18 && h < 22) return "evening";
  return "night";
}

const PART_OF_DAY_ICONS = { morning: "🌅", afternoon: "☀️", evening: "🌇", night: "🌙" };

// The HUD chip. Hover: when the next day starts and what it brings.
function updateClockChip() {
  const chip = document.getElementById("clock-chip");
  if (!chip) return;
  chip.textContent = PART_OF_DAY_ICONS[partOfDay()] + " Day " + gameDayNumber() + " · " + gameClockText();
  const hoursLeft = RULES.quests.dayHours - questHoursIntoDay();
  chip.title = "Day " + gameDayNumber() + " of your life on the street. A new day starts at "
    + String(RULES.quests.resetHour).padStart(2, "0") + ":00 (in " + formatTime(Math.ceil(hoursLeft * RULES.secondsPerGameHour))
    + "): new requests on the Board, neighbors chat again, a daily gift.";
}

// A new day? A banner says so (main.js calls this every second)
function checkNewDay() {
  const day = questDay();
  if (clockDayShown === null) { clockDayShown = day; return; }   // just opened the game: no banner
  if (day === clockDayShown) return;
  clockDayShown = day;
  if (tutorialActive()) return;   // tutorial.js: don't interrupt Ana
  showDayBanner("🌅 Day " + gameDayNumber() + " begins!", "New requests on the Board · neighbors chat again · your daily gift");
}

// The banner: big, in the middle, gone after a few seconds (it never blocks clicks)
function showDayBanner(title, text) {
  const old = document.getElementById("day-banner");
  if (old) old.remove();
  const banner = document.createElement("div");
  banner.id = "day-banner";
  banner.innerHTML = "<b></b><span></span>";
  banner.querySelector("b").textContent = title;
  banner.querySelector("span").textContent = text;
  document.body.appendChild(banner);
  playSound("levelup");
  setTimeout(() => banner.remove(), 4000);
}
