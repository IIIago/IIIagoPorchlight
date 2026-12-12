// =========================================================
// WEATHER
// Sunny, cloudy, rainy or windy. It shows in the room's window,
// in the yard's sky, over the neighborhood, and in the HUD.
//
// The weather comes from the CLOCK, not from your save: the time is cut
// into periods (6 game hours each), and each period's weather is
// "rolled" with hash(period), which always gives the same answer.
// So every player sees the same weather at the same time, like a real
// city, and refreshing the page can't change it. Later the server
// will decide the weather for each city.
//
// When the weather changes, a storm may hit a house (neighborhood.js).
// =========================================================

// The dev panel can force a weather to test it (null = the real one)
let devWeather = null;

// The weather we last showed, to notice when it changes
let shownWeather = null;
let shownPeriod = null;

// Which period are we in? (a number that goes up by 1 every 6 game hours)
function weatherPeriod() {
  const periodMs = RULES.weather.hours * RULES.secondsPerGameHour * 1000;
  return Math.floor(Date.now() / periodMs);
}

// The weather of a period, picked with the chances from the rules.
// Like pickWeighted (character.js), but the "random" number is hash(period).
function weatherForPeriod(period) {
  let pin = hash(period + 0.5);   // 0 to 1, always the same for the same period
  for (const id in RULES.weather.types) {
    pin -= RULES.weather.types[id].chance;
    if (pin < 0) return id;
  }
  return "sunny";
}

// The weather right now: "sunny", "cloudy", "rainy" or "windy"
function currentWeather() {
  return devWeather || weatherForPeriod(weatherPeriod());
}

// The HUD chip, e.g. [sun icon] Sunny
function updateWeatherChip() {
  const weather = weatherLook();   // seasons.js: "snowy" when it rains in winter
  const chip = document.getElementById("weather");
  chip.innerHTML = pixelIcon(weather);   // just the icon: the name is in the tooltip
  const name = weather === "snowy" ? "Snowy" : RULES.weather.types[weather].name;
  const season = RULES.seasons.list[currentSeason()];
  chip.title = name + ". The weather changes every " + gameHoursText(RULES.weather.hours) + ". " + season.icon + " " + season.name;
}

// Called every second (main.js). Did the weather change?
function checkWeather() {
  const weather = currentWeather();
  const period = weatherPeriod();
  if (weather === shownWeather && period === shownPeriod) return;

  const firstTime = shownWeather === null;   // just opened the game: nothing "changed"
  const changed = !firstTime && weather !== shownWeather;
  shownWeather = weather;
  shownPeriod = period;
  updateWeatherChip();
  if (firstTime) return;

  // A new weather period started: a storm may hit a house (neighborhood.js)
  rollDisaster(weather);
  if (changed) {
    drawRoom();   // the window, the sky and the rain change
    devLog("Weather: " + weather);
  }
}

// Forces a weather (dev panel). "auto" = back to the real one.
function setDevWeather(weather) {
  devWeather = Object.hasOwn(RULES.weather.types, weather) ? weather : null;
  checkWeather();
}

// ---------------------------------------------------------
// The weather layer: rain, a grey sky or flying leaves drawn OVER
// the outdoor scenes (yard, neighbor's yard, neighborhood).
// room.js calls this each time it draws a scene.
// ---------------------------------------------------------
function drawWeatherLayer(roomEl, outdoor) {
  const weather = currentWeather();
  roomEl.classList.toggle("windy", outdoor && weather === "windy");   // trees sway (style.css)
  if (!outdoor || weather === "sunny") return;
  if (weatherLook() === "snowy") return;   // in winter it snows instead (seasons.js draws it)

  const layer = document.createElement("div");
  layer.className = "scene-extra weather-layer " + weather;
  // Rain: a small picture with a few drops, repeated over the whole scene
  // and moved down by style.css (a "tiling" background)
  if (weather === "rainy") layer.style.setProperty("--rain", "url(" + rainPicture() + ")");
  // Wind: a few leaves blowing across
  if (weather === "windy") {
    for (let i = 0; i < 6; i++) {
      const leaf = document.createElement("img");
      leaf.className = "blowing-leaf";
      leaf.src = leafPicture(i);
      leaf.style.top = (10 + i * 14) + "%";
      leaf.style.animationDelay = (-i * 1.3) + "s";       // they don't all start together
      leaf.style.animationDuration = (5 + (i % 3)) + "s";
      layer.appendChild(leaf);
    }
  }
  roomEl.appendChild(layer);
}

// The rain picture: 32 × 32 world pixels with slanted drops
function rainPicture() {
  return cachedPicture("rain", 32, 32, (p) => {
    for (let i = 0; i < 5; i++) {
      const x = 4 + Math.floor(hash(i * 7.3) * 24), y = Math.floor(hash(i * 3.1) * 28);
      for (let j = 0; j < 4; j++) p.px(x - j, y + j, "rgba(205, 225, 255, 0.75)");
    }
  });
}
