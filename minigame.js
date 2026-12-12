// =========================================================
// TRIP MINI-GAMES (fun pass F3, 2026-12-11; more games 2026-12-12)
// While you're out on a trip, you can HELP once. The window offers
// 3 games at random (rolled once per trip, so closing doesn't re-roll):
//   timing -> a marker swings along a bar; click when it's on the gold zone (this file)
//   match  -> swap tiles to line up 3 of a kind          (minigame-games.js)
//   fly    -> flap between the posts and grab materials   (minigame-games.js)
//   catch  -> move a basket to catch falling materials    (minigame-games.js)
// Every game ends with 0-10 points:
//   each point = +5% materials on this trip (10 points = +50%)
//   10 points = +1 special material too (a "perfect run")
// Every place has its own words: Reel! at the pier, Chop! at the lumber yard...
// Playing is optional (skip it and the trip is exactly as before).
// Once you start, this trip's try is used: closing keeps your points
// (the timing game can be continued, the others end when you close them),
// so you can't quit and retry until you get a perfect run.
//
// The rules (rounds, zones, speed, bonus, games) are in game-rules.js.
// SECURITY NOTE: the score is decided in the browser, so a cheater
// could fake a perfect run. The bonus is capped (+50%) and once per
// trip. Later the server should check the game.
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

// The games: their card in the "pick a game" screen, and the function that starts them.
// (The start functions of match, fly and catch are in minigame-games.js.)
const MINIGAME_GAMES = {
  timing: { icon: "🎯", name: "Good timing", text: "Click when the marker is on the gold mark. 5 tries.", start: () => startTimingGame() },
  match:  { icon: "🧩", name: "Sort the haul", text: "Swap two tiles to line up 3 of the same.", start: () => startMatchGame() },
  fly:    { icon: "🐦", name: "Bird's-eye help", text: "Click to flap. Grab the materials, mind the posts!", start: () => startFlyGame() },
  catch:  { icon: "🧺", name: "Catch it!", text: "Move the basket to catch what falls. Not the junk!", start: () => startCatchGame() },
};

// The game being played (null = no game). Not saved: only the result is.
//   game  -> "timing", "match"...   place -> the trip's place
//   points -> 0..10 so far          + each game's own things (see its start function)
let minigame = null;

// ---------------------------------------------------------
// What's saved on the trip (state.activity)
//   minigame        -> { game, points, played, results } once you started a game
//   minigameChoices -> the 3 games this trip offers
// ---------------------------------------------------------

// The games this trip offers (rolled once and saved; a bad save gets new ones)
function minigameChoices(activity) {
  const all = RULES.minigame.games.filter((id) => Object.hasOwn(MINIGAME_GAMES, id));
  const saved = activity.minigameChoices;
  const valid = Array.isArray(saved) && saved.length === Math.min(RULES.minigame.choices, all.length)
    && saved.every((id, i) => all.includes(id) && saved.indexOf(id) === i);
  if (!valid) {
    const shuffled = [...all].sort(() => Math.random() - 0.5);
    activity.minigameChoices = shuffled.slice(0, RULES.minigame.choices);
    saveState();
  }
  return activity.minigameChoices;
}

// Which game you started on this trip ("timing" for old saves, before there were more games)
function minigameGame(activity) {
  const game = activity && activity.minigame && activity.minigame.game;
  return Object.hasOwn(MINIGAME_GAMES, game) ? game : "timing";
}

// Rounds already played on this trip. Only the timing game has rounds you can come back to:
// the other games count as done as soon as they start (old saves without "played": done).
function minigamePlayed(activity) {
  const mg = activity && activity.minigame;
  if (!mg) return 0;
  if (minigameGame(activity) !== "timing") return RULES.minigame.rounds;
  return Number.isInteger(mg.played) ? Math.min(Math.max(mg.played, 0), RULES.minigame.rounds) : RULES.minigame.rounds;
}

// The points of this trip's game (0 if you didn't play)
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
  // F7: you can CONTINUE a timing game you closed early (the rounds you played stay, so closing
  // never re-rolls a bad score, but closing before the end doesn't lose the rest)
  return !!activity && activity.type === "gather" && minigamePlayed(activity) < RULES.minigame.rounds && Object.hasOwn(MINIGAME_PLACES, activity.trait);
}

// Is the game window open? (activities.js waits for it before ending the trip)
function minigameOpen() {
  return !document.getElementById("minigame-popup").hidden;
}

// Called by every game when the points change: saved right away (closing keeps them)
function saveMinigamePoints(points) {
  minigame.points = Math.max(0, Math.min(Math.floor(points), getMinigameMaxPoints()));
  state.activity.minigame.points = minigame.points;
  saveState();
}

// ---------------------------------------------------------
// Opening: continue a timing game, or pick one of the 3 games
// ---------------------------------------------------------
function openMinigame() {
  if (!canPlayMinigame() || minigameOpen()) return;
  closeOutside();   // outside.js: one window at a time
  const place = state.activity.trait;
  document.getElementById("minigame-title").textContent = RULES.gathering.places[place].icon + " Help out!";
  document.getElementById("minigame-popup").hidden = false;
  if (state.activity.minigame) return startGame("timing");   // a timing game you closed early: go on

  // The 3 games of this trip, as cards
  const bonus = Math.round(getMinigameBonus(getMinigameMaxPoints()) * 100);
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">Pick a game. Play well for up to <b>+${bonus}%</b> materials on this trip
      (a perfect game: +${RULES.minigame.perfectRunSpecial} special material too). One game per trip!</p>
    <div class="mg-choices">
      ${minigameChoices(state.activity).map((id) => {
        const g = MINIGAME_GAMES[id];
        return `<button class="mg-choice" data-minigame-pick="${id}"><span class="mg-choice-icon">${g.icon}</span>
          <b>${g.name}</b><span class="small">${g.text}</span></button>`;
      }).join("")}
    </div>`;
  minigame = null;
  updateMinigameButton();
}

// Starts the game you picked (it must be one of this trip's games)
function startGame(gameId) {
  if (!state.activity || state.activity.type !== "gather") return;
  const continuing = !!state.activity.minigame;
  if (!continuing && !minigameChoices(state.activity).includes(gameId)) return;   // SECURITY: only the offered games
  if (!continuing) {
    // Saved right away: from now on this trip's try is used.
    // Not the timing game? It counts as fully played (closing ends it, no retry).
    state.activity.minigame = { game: gameId, points: 0, played: gameId === "timing" ? 0 : RULES.minigame.rounds, results: [] };
    saveState();
  }
  minigame = { game: gameId, place: state.activity.trait, points: minigamePoints(state.activity), lastFrame: performance.now() };
  const g = MINIGAME_GAMES[gameId];
  document.getElementById("minigame-title").textContent = RULES.gathering.places[minigame.place].icon + " " + (gameId === "timing" ? MINIGAME_PLACES[minigame.place].title : g.name);
  devLog("Mini-game: " + gameId + " at " + minigame.place);
  g.start();
  requestAnimationFrame(minigameFrame);
}

// Every frame (about 60 a second): the game moves (each game has its own "frame")
function minigameFrame(now) {
  if (!minigame || !minigameOpen() || minigame.over) return;
  requestAnimationFrame(minigameFrame);
  // Max 0.05 s: a hidden tab doesn't jump. Min 0: the first frame's time can be a bit
  // BEFORE the game started (time would run backwards).
  const seconds = Math.max(0, Math.min(0.05, (now - minigame.lastFrame) / 1000));
  minigame.lastFrame = now;
  if (minigame.frame) minigame.frame(seconds, now);
}

// ---------------------------------------------------------
// GAME 1: Good timing (the first mini-game)
// ---------------------------------------------------------
//   round (0..), results ["perfect", "good", "miss"]
//   zoneAt -> the middle of the gold zone (0..1)   at -> the marker (0..1)
//   dir -> 1 or -1   speed -> bar-widths per second   pauseUntil -> showing a result
function startTimingGame() {
  const place = minigame.place;
  const played = minigamePlayed(state.activity);
  const saved = state.activity.minigame.results;
  const earlier = (Array.isArray(saved) ? saved : []).filter((r) => ["perfect", "good", "miss"].includes(r)).slice(0, played);
  state.activity.minigame = { game: "timing", points: minigame.points, played, results: earlier };
  saveState();
  Object.assign(minigame, { round: played, results: earlier, at: 0, dir: 1, zoneAt: 0.5, speed: 0, pauseUntil: 0,
    frame: timingFrame, key: timingKey });
  const words = MINIGAME_PLACES[place];
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">${words.tip} Click the button or press <b>Space</b>.</p>
    ${tripSceneHtml()}
    <div class="mg-info"><span class="mg-round"></span><span class="mg-results"></span></div>
    <div class="mg-bar" data-minigame-hit>
      <div class="mg-zone-good"></div><div class="mg-zone-perfect"></div><div class="mg-marker"></div>
    </div>
    <p class="mg-feedback">&nbsp;</p>
    <button class="craft-button mg-hit" data-minigame-hit>${words.verb}</button>`;
  drawAllTripScenes();   // trip-scenes.js: the place, right away
  startRound();
}

// A new round: the gold zone moves somewhere else, and the marker gets faster
function startRound() {
  const rules = RULES.minigame;
  minigame.zoneAt = 0.15 + Math.random() * 0.7;
  minigame.at = Math.random() < 0.5 ? 0 : 1;           // from the left or the right
  minigame.dir = minigame.at === 0 ? 1 : -1;
  minigame.speed = rules.speed * Math.pow(rules.speedUp, minigame.round);
  // BUG FIX (2026-12-12): we look INSIDE the bar. The results row (★ ● ✕) used the same
  // class names ("mg-good"), so after a "good" hit the green zone stayed where it was.
  const bar = document.querySelector("#minigame-content .mg-bar");
  const place = (cls, width) => {
    const el = bar.querySelector(cls);
    el.style.width = width * 100 + "%";
    el.style.left = (minigame.zoneAt - width / 2) * 100 + "%";
  };
  place(".mg-zone-good", rules.goodZone);
  place(".mg-zone-perfect", rules.perfectZone);
  bar.querySelector(".mg-marker").style.left = minigame.at * 100 + "%";   // at its start, right away
  document.querySelector("#minigame-content .mg-round").textContent = "Round " + (minigame.round + 1) + " / " + rules.rounds;
  drawResults();
}

// The little row of results: ★ perfect, ● good, ✕ miss, · not played yet
const RESULT_ICONS = { perfect: "★", good: "●", miss: "✕" };
function drawResults() {
  let html = minigame.results.map((r) => `<span class="mg-${r}">${RESULT_ICONS[r]}</span>`).join("");
  for (let i = minigame.results.length; i < RULES.minigame.rounds; i++) html += `<span class="mg-todo">·</span>`;
  document.querySelector("#minigame-content .mg-results").innerHTML = html;
}

// Moves the marker, bouncing at the ends
function timingFrame(seconds, now) {
  if (now < minigame.pauseUntil || minigame.round >= RULES.minigame.rounds) return;
  minigame.at += minigame.dir * minigame.speed * seconds;
  if (minigame.at >= 1) { minigame.at = 1; minigame.dir = -1; }
  if (minigame.at <= 0) { minigame.at = 0; minigame.dir = 1; }
  document.querySelector("#minigame-content .mg-marker").style.left = minigame.at * 100 + "%";
}

// Space / Enter = hit
function timingKey(event) {
  if (event.key === " " || event.key === "Enter") minigameHit();
}

// Click / Space: how close was the marker to the middle of the gold zone?
function minigameHit() {
  if (!minigame || minigame.game !== "timing" || performance.now() < minigame.pauseUntil || minigame.round >= RULES.minigame.rounds) return;
  const rules = RULES.minigame;
  const distance = Math.abs(minigame.at - minigame.zoneAt);
  const result = distance <= rules.perfectZone / 2 ? "perfect" : distance <= rules.goodZone / 2 ? "good" : "miss";
  minigame.results.push(result);
  minigame.points += rules.points[result];
  state.activity.minigame = { game: "timing", points: minigame.points, played: minigame.round + 1, results: minigame.results };   // saved after every try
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
    if (!minigame || minigame.game !== "timing") return;
    if (minigame.round < rules.rounds) startRound();
    else showMinigameResult();
  }, 700);
}

// ---------------------------------------------------------
// The end (every game): what your help is worth
//   line -> what you did, e.g. "You grabbed 7 / 10" (the timing game shows its ★ ● ✕)
// ---------------------------------------------------------
function showMinigameResult(line = "") {
  if (!minigame) return;
  minigame.over = true;   // stops the frames
  const points = minigame.points;
  const perfectRun = points === getMinigameMaxPoints();
  const percent = Math.round(getMinigameBonus(points) * 100);
  const special = RULES.special.materials[minigame.place].id;
  const title = perfectRun ? "PERFECT!" : percent >= 30 ? "Great job!" : percent > 0 ? "Nice try!" : "Better luck next trip!";
  const results = minigame.game === "timing"
    ? `<div class="mg-results big">${minigame.results.map((r) => `<span class="mg-${r}">${RESULT_ICONS[r]}</span>`).join("")}</div>`
    : `<p><b>${line}</b></p>`;
  document.getElementById("minigame-content").innerHTML = `
    <div class="mg-end">
      <h3>${title}</h3>
      ${results}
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
  if (minigame && minigame.stop) minigame.stop();   // a game can clean up (e.g. stop listening to the mouse)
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
    const text = "🎮 Help out · up to +" + Math.round(getMinigameBonus(getMinigameMaxPoints()) * 100) + "%";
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
    const pick = event.target.closest("[data-minigame-pick]");
    if (pick) return startGame(pick.dataset.minigamePick);
    if (event.target.closest("[data-minigame-hit]")) minigameHit();
    if (event.target.closest("[data-minigame-close]")) closeMinigame();
  });
  // The "Help out" button in the trip window (outside.js)
  document.getElementById("popup").addEventListener("click", (event) => {
    if (event.target.closest("[data-minigame]")) openMinigame();
  });
  // Keys: each game decides (Space, arrows...). Escape = close. Space on the result = close.
  document.addEventListener("keydown", (event) => {
    if (!minigameOpen()) return;
    if (event.key === "Escape") return closeMinigame();
    if (event.key === " " || event.key.startsWith("Arrow")) event.preventDefault();   // no page scroll
    if (minigame && !minigame.over) { if (minigame.key) minigame.key(event); }
    else if (minigame && (event.key === " " || event.key === "Enter")) closeMinigame();
  });
  document.addEventListener("keyup", (event) => {
    if (minigameOpen() && minigame && !minigame.over && minigame.keyUp) minigame.keyUp(event);
  });
  updateMinigameButton();
}
