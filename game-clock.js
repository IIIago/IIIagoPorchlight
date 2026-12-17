// =========================================================
// THE GAME CLOCK (playtest 2026-12-12: "there's no game day or clock anywhere")
// The game already had days (a new day starts at 4:00: new requests, neighbors
// chat again, the daily gift...), but you couldn't SEE them. Now:
//   - a HUD chip: "☀️ Day 3 · 14:00" (your day number since you moved in, and the game time)
//   - the phone's clock shows the game time too
//   - a banner when a new day starts, saying what's new
// A game hour is RULES.secondsPerGameHour seconds: a real hour (?dev&fast on your computer: 10 s, a day = 4 min).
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

// =========================================================
// DAY AND NIGHT (graphics pass G2, 2026-12-12)
// The world follows the clock: a warm dawn, a bright day, an orange dusk and a
// blue night with stars. At dusk the windows light up (pixel-art.js), lamps glow,
// and the character goes to bed more often (character.js).
//   skyTime()   -> which sky to draw: "dawn" 5-7, "day" 7-17, "dusk" 17-20, "night" 20-5
//   lightTint() -> the color laid over the whole scene, changing smoothly hour by hour
// =========================================================
function skyTime() {
  const h = gameClockHours();
  if (h >= 5 && h < 7) return "dawn";
  if (h >= 7 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

// The light over the scene at each hour: [hour, red, green, blue, strength 0-1].
// In between two hours the colors blend, so the evening slowly turns orange, then blue.
const LIGHT_KEYS = [
  [0, 28, 38, 92, 0.55], [5, 28, 38, 92, 0.5], [6, 255, 150, 120, 0.28], [7.5, 255, 200, 160, 0.1],
  [9, 255, 255, 255, 0], [16, 255, 255, 255, 0], [18, 255, 140, 70, 0.24], [19.5, 120, 70, 130, 0.36],
  [21, 28, 38, 92, 0.55], [24, 28, 38, 92, 0.55],
];

function lightTint() {
  const h = gameClockHours();
  let i = 0;
  while (i < LIGHT_KEYS.length - 2 && LIGHT_KEYS[i + 1][0] <= h) i++;
  const [h1, ...a] = LIGHT_KEYS[i], [h2, ...b] = LIGHT_KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (h - h1) / (h2 - h1)));
  const [r, g, bl, strength] = a.map((v, k) => v + (b[k] - v) * t);
  return { r: Math.round(r), g: Math.round(g), b: Math.round(bl), strength };
}

// How strong the darkness is in this scene: rooms are softer than outside, and a lamp on makes them cozy
function sceneDarkness() {
  const tint = lightTint();
  let strength = tint.strength;
  if (currentScene === "room") strength *= homeRoom().objects.some((o) => o.on) ? 0.45 : 0.75;   // indoors is softer; a lamp on = cozy
  if (currentScene === "neighborhood" || currentScene === "city") strength *= 0.8;          // the maps stay readable
  return { ...tint, strength };
}

// Are windows and lamps lit right now? (dusk and night)
function lightsAreOn() { return ["dusk", "night"].includes(skyTime()); }

// The tint as a CSS color, e.g. "rgba(28, 38, 92, 0.550)"
function tintCss() {
  const d = sceneDarkness();
  return `rgba(${d.r}, ${d.g}, ${d.b}, ${d.strength.toFixed(3)})`;
}

// The tint layer + soft glows (room.js drawRoom calls this). lights = the lit windows of the picture.
function drawLighting(roomEl, lights) {
  const layer = document.createElement("div");
  layer.className = "scene-extra light-layer";
  layer.id = "light-layer";
  layer.style.background = tintCss();   // set before adding, so a redraw does not fade in from clear
  roomEl.appendChild(layer);
  if (!lightsAreOn()) return;
  // Lit windows (yards and visits): a warm glow around each one
  for (const l of lights) addGlow(roomEl, l.x - l.w * 0.4, l.y - l.h * 0.4, l.w * 1.8, l.h * 1.8, "window");
  // Fires (cozy pass): candles, the fireplace, a lantern, the fire pit glow warm and flicker
  for (const item of sceneObjects()) {
    const fire = FIRE_GLOWS[item.type];
    const sprite = FURNITURE_SPRITES[item.type];
    if (!fire || !sprite) continue;
    const [size, height] = fire;
    const cx = item.x + sprite.w / 2, cy = item.y + sprite.h * height;
    addGlow(roomEl, cx - size / 2, cy - size * 0.4, size, size * 0.8, "fire");
  }
  // Lamps that are on (your room): a big round pool of light
  if (currentScene === "room") {
    for (const item of homeRoom().objects) {
      const sprite = FURNITURE_SPRITES[item.type];
      if (!item.on || !sprite) continue;
      const cx = item.x + sprite.w / 2, cy = item.y + sprite.h * 0.3;
      addGlow(roomEl, cx - 90, cy - 70, 180, 160, "lamp");
    }
  }
}

// Pieces with a fire: [glow size, where the fire is (0 = top, 1 = bottom)] (world pixels)
const FIRE_GLOWS = { fireplace: [170, 0.72], candles: [70, 0.2], lantern: [70, 0.5], firePit: [150, 0.5], lavaLamp: [50, 0.4] };

function addGlow(roomEl, x, y, w, h, kind) {
  const glow = document.createElement("div");
  glow.className = "scene-extra light-glow " + kind;
  glow.style.left = worldX(x);
  glow.style.top = worldY(y);
  glow.style.width = worldX(w);
  glow.style.height = worldY(h);
  roomEl.appendChild(glow);
}

// Every second (main.js): the tint follows the clock; a new sky (dawn, day...) redraws the scene
let lastSkyTime = null;
function updateLighting() {
  const layer = document.getElementById("light-layer");
  if (layer) layer.style.background = tintCss();
  const time = skyTime();
  if (lastSkyTime !== null && time !== lastSkyTime && !editingLayout && currentScene) drawRoom();
  lastSkyTime = time;
}
