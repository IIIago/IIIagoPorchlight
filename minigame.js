// =========================================================
// TRIP MINI-GAMES (fun pass F3, 2026-12-11; one game per place 2026-12-12)
// While you're out on a trip, you can HELP once with a quick game.
// Every place has ITS OWN game (RULES.minigame.placeGames):
//   the pier         -> Reel it in! (timing: click when the fish is on the gold mark) (this file)
//   the lumber yard  -> Timber! (chop the trunk, dodge the branches)   (minigame-games.js)
//   the scrapyard    -> Catch it! (a basket for the good parts)         (minigame-games.js)
//   the farm         -> Sort the harvest (match 3)                      (minigame-games.js)
//   the park         -> Shoo the pests! (click them before they hide)   (minigame-games.js)
//   the thrift market -> Bargain pairs (memory: find the matching tags) (minigame-games.js)
// Every game ends with 0-10 points:
//   each point = +5% materials on this trip (10 points = +50%)
//   10 points = +1 special material too (a "perfect run")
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

// The games: their title, the "how to play" tip, and the function that starts them.
// (The start functions of the other games are in minigame-games.js.)
const MINIGAME_GAMES = {
  timing: { title: "Reel it in!", tip: "A fish swims along the line: click (or <b>Space</b>) when it's on the gold mark. 5 tries, each a bit faster.",
            touchTip: "A fish swims along the line: tap when it's on the gold mark. 5 tries, each a bit faster.",
            verb: "Reel!", perfect: "What a catch!", start: () => startTimingGame() },
  chop:   { title: "Timber!", tip: "Click the <b>left or right</b> side of the trunk (or <b>← →</b>) to chop from that side. Dodge the branches!",
            touchTip: "Tap the <b>left or right</b> side of the trunk to chop from that side. Dodge the branches!", start: () => startChopGame() },
  catch:  { title: "Catch it!", tip: "Move the mouse over the picture (or <b>← →</b>) to catch the good parts. Never the bombs!",
            touchTip: "Slide your finger over the picture to catch the good parts. Never the bombs!", start: () => startCatchGame() },
  match:  { title: "Sort the harvest", tip: "Click a tile, then a tile next to it, to swap them. Line up <b>3 or more</b> of the same. <b>4 or 5</b> leave a glowing tile: move it and it explodes!", start: () => startMatchGame() },
  whack:  { title: "Shoo the pests!", tip: "Bugs pop up in the flower beds: click them before they hide. <b>Not the bees</b>, they help the flowers!", start: () => startWhackGame() },
  memory: { title: "Bargain pairs", tip: "Flip two cards at a time. Find all <b>the matching pairs</b> before the time runs out!", start: () => startMemoryGame() },
};

// How to play: on a phone there's no mouse and no Space key (touchTip)
function gameTip(id) {
  const game = MINIGAME_GAMES[id];
  return (isMobile() && game.touchTip) || game.tip;   // mobile.js
}

// The game of a place, e.g. "fishing" -> "timing" (null: no game there)
function placeGame(place) {
  const id = RULES.minigame.placeGames[place];
  return Object.hasOwn(MINIGAME_GAMES, id) ? id : null;
}

// The game of an activity: a trip has its place's game; crafting, work... have their own
function activityGame(activity) {
  if (activity.type === "gather") return placeGame(activity.trait);
  const rule = RULES.minigame.activityGames[activity.type];
  return rule && Object.hasOwn(MINIGAME_GAMES, rule.game) ? rule.game : null;
}

// The place whose materials the game shows
function activityPlace(activity) {
  return activity.type === "gather" ? activity.trait : RULES.minigame.activityGames[activity.type].place;
}

// The game being played (null = no game). Not saved: only the result is.
//   game  -> "timing", "match"...   place -> the trip's place
//   points -> 0..10 so far          + each game's own things (see its start function)
let minigame = null;

// ---------------------------------------------------------
// What's saved on the trip (state.activity.minigame):
//   { game, points, played, results } once you started the game
// ---------------------------------------------------------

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
// The hours a trip brings materials for: the tutorial's short first trip brings a big trip's haul
function haulHours(activity) {
  return activity.firstTrip === true ? RULES.tutorial.firstTrip.haulHours : activity.hours;
}

function tripHaul(activity) {
  const haul = applyMinigameBonus(getHealthyHaul(activity.trait, haulHours(activity)), minigamePoints(activity));   // game-rules.js
  return applyTripFood(haul, activity);   // food.js: + the dish you ate before the trip
}

// Can you play now? Once per trip (or craft, work shift...)
function canPlayMinigame() {
  const activity = state.activity;
  // F7: you can CONTINUE a timing game you closed early (the rounds you played stay, so closing
  // never re-rolls a bad score, but closing before the end doesn't lose the rest)
  if (!activity || minigamePlayed(activity) >= RULES.minigame.rounds || !activityGame(activity)) return false;
  return activity.type === "gather" || !tutorialActive();   // (the first day only shows the trip's game)
}

// Is the game window open? (activities.js waits for it before ending the trip)
function minigameOpen() {
  return !document.getElementById("minigame-popup").hidden;
}

// Are you really playing? (the first page, with the Start button, isn't playing yet)
function minigamePlaying() {
  return minigameOpen() && minigame !== null;
}

// The game comes FIRST (2026-12-28): it opens by itself when you start a trip, a craft, work... Before, it
// waited behind the phone, and players didn't know they could make the timer shorter. "Not now" closes it.
// (Not in Ana's first day: she shows the game herself.)
function offerMinigame(activity) {
  if (state.activity !== activity || activity.minigame || tutorialActive() || !canPlayMinigame()) return;
  closePhoneIfOpen();   // help-jobs.js: on a phone it covers the whole screen
  openMinigame();
}

// Called by every game when the points change: saved right away (closing keeps them)
function saveMinigamePoints(points) {
  minigame.points = Math.max(0, Math.min(Math.floor(points), getMinigameMaxPoints()));
  state.activity.minigame.points = minigame.points;
  saveState();
}

// ---------------------------------------------------------
// Opening: continue a timing game, or show the place's game with a Start button
// (the action games have a timer, so they only start when you're ready)
// ---------------------------------------------------------
function openMinigame() {
  if (!canPlayMinigame() || minigameOpen()) return;
  closeOutside();   // outside.js: one window at a time
  closeSpeedPopup();   // speedup.js
  const onTrip = state.activity.type === "gather";
  const place = activityPlace(state.activity);
  const gameId = activityGame(state.activity);
  const game = MINIGAME_GAMES[gameId];
  document.getElementById("minigame-title").textContent = (onTrip ? RULES.gathering.places[place].icon : "🎮") + " " + game.title;
  document.getElementById("minigame-popup").hidden = false;
  if (state.activity.minigame) return startGame(gameId);   // a timing game you closed early: go on

  const bonus = Math.round(getMinigameBonus(getMinigameMaxPoints()) * 100);
  document.getElementById("minigame-content").innerHTML = `
    <div class="mg-intro">
      <p>${gameTip(gameId)}</p>
      ${onTrip ? `<p class="small">Play well for up to <b>+${bonus}%</b> materials on this trip (a perfect game:
        +${RULES.minigame.perfectRunSpecial} ${thingName(RULES.special.materials[place].id)} too). One game per trip!</p>` : ""}
      ${tutorialActive() ? "" : `<p class="small">The better you play, the sooner you're done: up to <b>-${Math.round(getMinigameTimeShare(getMinigameMaxPoints()) * 100)}%</b> time!</p>`}
      <button class="craft-button mg-hit" data-minigame-start>▶ Start!</button>
      ${tutorialActive() ? "" : `<button class="craft-button soft mg-later" data-minigame-close>Not now</button>
      <p class="small">You can also play later: the 🎮 button waits for you.</p>`}
      ${tutorialActive() ? "" : rankingBoxHtml(gameId)}
    </div>`;
  loadRanking(gameId);   // ranking.js: the top 10 (it fills the box when the server answers)
  minigame = null;
  updateMinigameButton();
}

// Starts the place's game
function startGame(gameId) {
  if (!canPlayMinigame()) return;
  const continuing = !!state.activity.minigame;
  if (gameId !== activityGame(state.activity)) return;   // SECURITY: only this activity's game
  if (!continuing) {
    // Saved right away: from now on this trip's try is used.
    // Not the timing game? It counts as fully played (closing ends it, no retry).
    state.activity.minigame = { game: gameId, points: 0, played: gameId === "timing" ? 0 : RULES.minigame.rounds, results: [] };
    saveState();
  }
  minigame = { game: gameId, place: activityPlace(state.activity), points: minigamePoints(state.activity), lastFrame: performance.now() };
  const g = MINIGAME_GAMES[gameId];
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
  const played = minigamePlayed(state.activity);
  const saved = state.activity.minigame.results;
  const earlier = (Array.isArray(saved) ? saved : []).filter((r) => ["perfect", "good", "miss"].includes(r)).slice(0, played);
  state.activity.minigame = { ...state.activity.minigame, game: "timing", points: minigame.points, played, results: earlier };
  saveState();
  Object.assign(minigame, { round: played, results: earlier, at: 0, dir: 1, zoneAt: 0.5, speed: 0, pauseUntil: 0,
    frame: timingFrame, key: timingKey });
  const words = MINIGAME_GAMES.timing;
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">${words === MINIGAME_GAMES.timing ? gameTip("timing") : words.tip}</p>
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
  // For the ranking: 100 in the very middle, 0 at the edge of the good zone
  const precision = (state.activity.minigame.precision || 0) + Math.round(100 * Math.max(0, 1 - distance / (rules.goodZone / 2)));
  state.activity.minigame = { ...state.activity.minigame, game: "timing", points: minigame.points, precision, played: minigame.round + 1, results: minigame.results };   // saved after every try
  saveState();

  const feedback = document.querySelector("#minigame-content .mg-feedback");
  feedback.textContent = result === "perfect" ? "★ " + MINIGAME_GAMES.timing.perfect : result === "good" ? "Good!" : "Missed...";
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

// The score for the RANKING (ranking.js): what you really did, with no maximum of 10, so
// the top 10 isn't full of ties. The tip of each one is in RULES.rankings ("how").
function minigameScore() {
  const g = minigame;
  if (g.game === "match") return g.cleared;
  if (g.game === "chop") return g.logs;
  if (g.game === "catch") return g.caught;
  if (g.game === "whack") return g.shooed;
  if (g.game === "timing") return state.activity.minigame.precision || 0;
  const rules = RULES.minigame.memory;   // memory: all the pairs found? The seconds left count too
  return g.pairs * 10 + (g.pairs === rules.pairs ? Math.max(0, Math.floor(rules.seconds - g.time)) : 0);
}

// The game ended: save your best, send it, then show the new top 10
async function sendMinigameScore(gameId) {
  try { await publishScores(); }   // ranking.js
  catch (error) { console.warn("Couldn't send the score", error); }
  loadRanking(gameId, true);
}

// A better game = the activity ends sooner (RULES.speedUp.minigameSharePerPoint).
// "timedPoints" = the points that already took time off, so closing and coming back never pays twice.
function cutTimeForPoints() {
  const mg = state.activity && state.activity.minigame;
  if (!mg || tutorialActive()) return;   // (the first day's timers are short already)
  const points = minigamePoints(state.activity);
  const fresh = points - (Number(mg.timedPoints) || 0);
  if (fresh <= 0) return;
  mg.timedPoints = points;
  cutActivity(fullActivityMs(state.activity) * getMinigameTimeShare(fresh));   // speedup.js
  saveState();
}

// ---------------------------------------------------------
// The end (every game): what your help is worth
//   line -> what you did, e.g. "You grabbed 7 / 10" (the timing game shows its ★ ● ✕)
// ---------------------------------------------------------
function showMinigameResult(line = "") {
  if (!minigame) return;
  cutTimeForPoints();
  noteDaily("minigame");   // daily.js
  const gameId = minigame.game, score = minigameScore() || 0;
  const record = noteBestScore(gameId, score);   // ranking.js
  const onTrip = state.activity.type === "gather";
  const timeShare = tutorialActive() ? 0 : Math.round(getMinigameTimeShare(minigame.points) * 100);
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
      ${onTrip ? `<p>Your help: <b>+${percent}%</b> materials on this trip.</p>` : ""}
      ${timeShare ? `<p>Time saved: <b>${timeShare}%</b></p>` : ""}
      ${record ? `<p class="mg-record">🏆 New record!</p>` : ""}
      ${onTrip && perfectRun ? `<p>${pixelIcon(special)} <span>Perfect run: <b>+${RULES.minigame.perfectRunSpecial} ${thingName(special)}</b> too!</span></p>` : ""}
      ${onTrip ? `<p class="small">You get it when you're back home.</p>` : ""}
      <button class="craft-button" data-minigame-close>${onTrip ? "Back to the trip" : "Done"}</button>
      ${tutorialActive() ? "" : rankingBoxHtml(gameId)}
    </div>`;
  sendMinigameScore(gameId);
  playSound(perfectRun || record ? "levelup" : percent > 0 ? "reward" : "spend");
  devLog("Mini-game: " + points + " points (+" + percent + "%)");
}

// Closing: the points so far count (the try is used)
function closeMinigame() {
  document.getElementById("minigame-popup").hidden = true;
  cutTimeForPoints();   // closed early? The points so far still save time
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
  button.classList.toggle("at-home", show && state.activity.type !== "gather");   // a smaller card under it: style.css
  if (show) {
    // A game you started and closed early goes ON where you stopped (the playtest thought it was a 2nd try)
    const left = RULES.minigame.rounds - minigamePlayed(state.activity);
    const text = state.activity.minigame
      ? "🎮 Continue your game · " + left + " round" + (left === 1 ? "" : "s") + " left"
      : state.activity.type === "gather" ? "🎮 Help out · up to +" + Math.round(getMinigameBonus(getMinigameMaxPoints()) * 100) + "%"
      : "🎮 Mini-game · up to -" + Math.round(getMinigameTimeShare(getMinigameMaxPoints()) * 100) + "% time";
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
    if (event.target.closest("[data-minigame-start]")) return startGame(activityGame(state.activity));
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
    else if (!minigame && (event.key === " " || event.key === "Enter") && state.activity) startGame(activityGame(state.activity));   // the Start button
  });
  document.addEventListener("keyup", (event) => {
    if (minigameOpen() && minigame && !minigame.over && minigame.keyUp) minigame.keyUp(event);
  });
  updateMinigameButton();
}
