// =========================================================
// TRIP MINI-GAME (fun pass F3, 2026-12-11)
// While you're out on a trip, you can HELP once: a quick timing game.
// A marker swings along a bar; click (or press Space) when it's over
// the gold zone. 5 rounds, each one a bit faster, the zone moves.
//   perfect = 2 points, good = 1, miss = 0
//   each point = +5% materials on this trip (all perfect = +50%)
//   ALL perfect = +1 special material too
// Same game everywhere, but every place has its own words:
// Reel! at the pier, Chop! at the lumber yard...
// Playing is optional (skip it and the trip is exactly as before).
// Once you start, this trip's try is used (closing keeps your points),
// so you can't quit and retry until you get a perfect run.
//
// The rules (rounds, zones, speed, bonus) are in game-rules.js.
// SECURITY NOTE: the score is decided in the browser, so a cheater
// could fake a perfect run. The bonus is capped (+50%) and once per
// trip. Later the server should check the timing of the clicks.
// =========================================================

// Each place's words: the title, the button, the tip, and what a perfect hit says
const MINIGAME_PLACES = {
  woodworking: { title: "Chop the logs!",       verb: "Chop!",  tip: "Swing when the axe is over the gold mark.",     perfect: "Clean cut!" },
  recycling:   { title: "Grab the good parts!", verb: "Grab!",  tip: "Grab when the magnet is over the gold mark.",   perfect: "Shiny one!" },
  gardening:   { title: "Pick the herbs!",      verb: "Pick!",  tip: "Pick when your hand is over the gold mark.",    perfect: "Fresh leaves!" },
  fishing:     { title: "Reel it in!",          verb: "Reel!",  tip: "Reel when the fish is over the gold mark.",     perfect: "What a catch!" },
  farming:     { title: "Pull the carrots!",    verb: "Pull!",  tip: "Pull when the carrot is over the gold mark.",   perfect: "Big carrot!" },
  thrifting:   { title: "Find a bargain!",      verb: "Grab it!", tip: "Grab it when the tag is over the gold mark.", perfect: "A real find!" },
};

// The game being played (null = no game). Not saved: only the result is.
//   place, round (0..), points, results ["perfect", "good", "miss"]
//   zoneAt -> the middle of the gold zone (0..1)   at -> the marker (0..1)
//   dir -> 1 or -1   speed -> bar-widths per second   pauseUntil -> showing a result
let minigame = null;

// The points of this trip's game (0 if you didn't play)
// Rounds already played on this trip (old saves have no "played": their game counts as done)
function minigamePlayed(activity) {
  const mg = activity && activity.minigame;
  if (!mg) return 0;
  return Number.isInteger(mg.played) ? Math.min(mg.played, RULES.minigame.rounds) : RULES.minigame.rounds;
}

function minigamePoints(activity) {
  const points = activity && activity.minigame ? activity.minigame.points : 0;
  return Number.isInteger(points) ? Math.max(0, Math.min(points, getMinigameMaxPoints())) : 0;   // a save can be edited
}

// A trip's materials, with your health AND the mini-game bonus
function tripHaul(activity) {
  return applyMinigameBonus(getHealthyHaul(activity.trait, activity.hours), minigamePoints(activity));   // game-rules.js
}

// Can you play now? Only on a trip, once per trip
function canPlayMinigame() {
  const activity = state.activity;
  // F7: you can CONTINUE a game you closed early (the rounds you played stay, so closing
  // never re-rolls a bad score, but closing before the end doesn't lose the rest)
  return !!activity && activity.type === "gather" && minigamePlayed(activity) < RULES.minigame.rounds && Object.hasOwn(MINIGAME_PLACES, activity.trait);
}

// Is the game window open? (activities.js waits for it before ending the trip)
function minigameOpen() {
  return !document.getElementById("minigame-popup").hidden;
}

// ---------------------------------------------------------
// Playing
// ---------------------------------------------------------
function openMinigame() {
  if (!canPlayMinigame() || minigameOpen()) return;
  const place = state.activity.trait;
  // Saved right away: the rounds you play count, and a closed game continues where it stopped
  const played = minigamePlayed(state.activity);
  const points = minigamePoints(state.activity);
  const saved = (state.activity.minigame && state.activity.minigame.results) || [];
  const earlier = (Array.isArray(saved) ? saved : []).filter((r) => ["perfect", "good", "miss"].includes(r)).slice(0, played);
  state.activity.minigame = { points, played, results: earlier };
  saveState();
  minigame = { place, round: played, points, results: earlier, at: 0, dir: 1, zoneAt: 0.5, speed: 0, pauseUntil: 0, lastFrame: performance.now() };
  closeOutside();   // outside.js: one window at a time
  const words = MINIGAME_PLACES[place];
  document.getElementById("minigame-title").textContent = RULES.gathering.places[place].icon + " " + words.title;
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">${words.tip} Click the button or press <b>Space</b>.</p>
    ${tripSceneHtml()}
    <div class="mg-info"><span class="mg-round"></span><span class="mg-results"></span></div>
    <div class="mg-bar" data-minigame-hit>
      <div class="mg-good"></div><div class="mg-perfect"></div><div class="mg-marker"></div>
    </div>
    <p class="mg-feedback">&nbsp;</p>
    <button class="craft-button mg-hit" data-minigame-hit>${words.verb}</button>`;
  document.getElementById("minigame-popup").hidden = false;
  drawAllTripScenes();   // trip-scenes.js: the place, right away
  devLog("Mini-game: started at " + place);
  startRound();
  requestAnimationFrame(minigameFrame);
}

// A new round: the gold zone moves somewhere else, and the marker gets faster
function startRound() {
  const rules = RULES.minigame;
  minigame.zoneAt = 0.15 + Math.random() * 0.7;
  minigame.at = Math.random() < 0.5 ? 0 : 1;           // from the left or the right
  minigame.dir = minigame.at === 0 ? 1 : -1;
  minigame.speed = rules.speed * Math.pow(rules.speedUp, minigame.round);
  const content = document.getElementById("minigame-content");
  const place = (cls, width) => {
    const el = content.querySelector(cls);
    el.style.width = width * 100 + "%";
    el.style.left = (minigame.zoneAt - width / 2) * 100 + "%";
  };
  place(".mg-good", rules.goodZone);
  place(".mg-perfect", rules.perfectZone);
  content.querySelector(".mg-marker").style.left = minigame.at * 100 + "%";   // at its start, right away
  content.querySelector(".mg-round").textContent = "Round " + (minigame.round + 1) + " / " + rules.rounds;
  drawResults();
}

// The little row of results: ★ perfect, ● good, ✕ miss, · not played yet
function drawResults() {
  const icons = { perfect: "★", good: "●", miss: "✕" };
  let html = minigame.results.map((r) => `<span class="mg-${r}">${icons[r]}</span>`).join("");
  for (let i = minigame.results.length; i < RULES.minigame.rounds; i++) html += `<span class="mg-todo">·</span>`;
  document.querySelector("#minigame-content .mg-results").innerHTML = html;
}

// Every frame (about 60 a second): move the marker, bouncing at the ends
function minigameFrame(now) {
  if (!minigame || !minigameOpen()) return;
  requestAnimationFrame(minigameFrame);
  const seconds = Math.min(0.05, (now - minigame.lastFrame) / 1000);   // a hidden tab: don't jump
  minigame.lastFrame = now;
  if (now < minigame.pauseUntil || minigame.round >= RULES.minigame.rounds) return;
  minigame.at += minigame.dir * minigame.speed * seconds;
  if (minigame.at >= 1) { minigame.at = 1; minigame.dir = -1; }
  if (minigame.at <= 0) { minigame.at = 0; minigame.dir = 1; }
  document.querySelector("#minigame-content .mg-marker").style.left = minigame.at * 100 + "%";
}

// Click / Space: how close was the marker to the middle of the gold zone?
function minigameHit() {
  if (!minigame || performance.now() < minigame.pauseUntil || minigame.round >= RULES.minigame.rounds) return;
  const rules = RULES.minigame;
  const distance = Math.abs(minigame.at - minigame.zoneAt);
  const result = distance <= rules.perfectZone / 2 ? "perfect" : distance <= rules.goodZone / 2 ? "good" : "miss";
  minigame.results.push(result);
  minigame.points += rules.points[result];
  state.activity.minigame = { points: minigame.points, played: minigame.round + 1, results: minigame.results };   // saved after every try
  saveState();

  const feedback = document.querySelector("#minigame-content .mg-feedback");
  feedback.textContent = result === "perfect" ? "★ " + MINIGAME_PLACES[minigame.place].perfect : result === "good" ? "Good!" : "Missed...";
  feedback.className = "mg-feedback show mg-" + result;
  void feedback.offsetWidth;   // restart the pop animation (style.css)
  playSound(result === "perfect" ? "perfect" : result === "good" ? "good" : "locked");   // sound.js
  const bar = document.querySelector("#minigame-content .mg-bar");
  bar.classList.remove("flash-perfect", "flash-good", "flash-miss");
  void bar.offsetWidth;
  bar.classList.add("flash-" + result);

  minigame.round++;
  minigame.pauseUntil = performance.now() + 700;   // a moment to see the result
  drawResults();
  setTimeout(() => {
    if (!minigame) return;
    if (minigame.round < rules.rounds) startRound();
    else showMinigameResult();
  }, 700);
}

// The end: what your help is worth
function showMinigameResult() {
  const points = minigame.points;
  const perfectRun = points === getMinigameMaxPoints();
  const percent = Math.round(getMinigameBonus(points) * 100);
  const special = RULES.special.materials[minigame.place].id;
  const title = perfectRun ? "PERFECT!" : percent >= 30 ? "Great job!" : percent > 0 ? "Nice try!" : "Better luck next trip!";
  document.getElementById("minigame-content").innerHTML = `
    <div class="mg-end">
      <h3>${title}</h3>
      <div class="mg-results big">${minigame.results.map((r) => `<span class="mg-${r}">${{ perfect: "★", good: "●", miss: "✕" }[r]}</span>`).join("")}</div>
      <p>Your help: <b>+${percent}%</b> materials on this trip.</p>
      ${perfectRun ? `<p>${pixelIcon(special)} Perfect run: <b>+${RULES.minigame.perfectRunSpecial} ${thingName(special)}</b> too!</p>` : ""}
      <p class="small">You get it when you're back home.</p>
      <button class="craft-button" data-minigame-close>Back to the trip</button>
    </div>`;
  playSound(perfectRun ? "levelup" : percent > 0 ? "reward" : "spend");
  devLog("Mini-game: " + points + " points (+" + percent + "%)");
}

// Closing: the points so far count (the try is used)
function closeMinigame() {
  document.getElementById("minigame-popup").hidden = true;
  minigame = null;
  updateMinigameButton();
}

// ---------------------------------------------------------
// The "Help out!" button (next to the activity card)
// ---------------------------------------------------------
function updateMinigameButton() {
  const button = document.getElementById("minigame-button");
  const show = canPlayMinigame() && !minigameOpen();
  button.hidden = !show;
  if (show) {
    const text = "🎮 " + MINIGAME_PLACES[state.activity.trait].verb.replace("!", "") + " · up to +" + Math.round(getMinigameBonus(getMinigameMaxPoints()) * 100) + "%";
    if (button.textContent !== text) button.textContent = text;
  }
}

// What the trip's report says about your help (activities.js), and the perfect-run gift.
// Returns { text, gift } or null if you didn't play.
function finishMinigame(activity) {
  if (!activity.minigame) return null;
  const points = minigamePoints(activity);
  const percent = Math.round(getMinigameBonus(points) * 100);
  if (points !== getMinigameMaxPoints()) return { text: "🎮 Your help on the trip: +" + percent + "% materials." };
  const special = RULES.special.materials[activity.trait].id;
  addResource(special, RULES.minigame.perfectRunSpecial);
  return { text: "🎮 Perfect help: +" + percent + "% materials and +" + RULES.minigame.perfectRunSpecial + " " + thingName(special) + "!" };
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupMinigame() {
  document.getElementById("minigame-button").addEventListener("click", openMinigame);
  document.getElementById("minigame-close").addEventListener("click", closeMinigame);
  document.getElementById("minigame-popup").addEventListener("click", (event) => {
    if (event.target.closest("[data-minigame-hit]")) minigameHit();
    if (event.target.closest("[data-minigame-close]")) closeMinigame();
  });
  // The "Help out" button in the trip window (outside.js)
  document.getElementById("popup").addEventListener("click", (event) => {
    if (event.target.closest("[data-minigame]")) openMinigame();
  });
  // Space (or Enter) = hit, Escape = close
  document.addEventListener("keydown", (event) => {
    if (!minigameOpen()) return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();   // no page scroll, no button "click"
      if (minigame && minigame.round < RULES.minigame.rounds) minigameHit();
      else closeMinigame();
    }
    if (event.key === "Escape") closeMinigame();
  });
  updateMinigameButton();
}
