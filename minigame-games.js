// =========================================================
// MORE TRIP MINI-GAMES (2026-12-12)
// minigame.js opens the window, offers 3 games and shows the result.
// This file has 3 of the games. Each one:
//   - fills #minigame-content
//   - adds its own things to "minigame" (frame = runs every frame, key / keyUp = keys)
//   - calls saveMinigamePoints(points) when the points change (0..10, saved right away)
//   - calls showMinigameResult("what you did") at the end
// The numbers (moves, seconds, items...) are in game-rules.js (RULES.minigame).
// Cozy rule: no "game over". A mistake costs a little, never everything.
// =========================================================

// The small canvas the action games draw on (drawn at 192 × 96, shown twice as big: pixel art)
const MG_W = 192;
const MG_H = 96;

// A material's 16 × 16 icon as an image we can draw on a canvas (cached)
const mgIcons = {};
function mgIcon(name) {
  if (!mgIcons[name]) {
    mgIcons[name] = new Image();
    mgIcons[name].src = iconPicture(name);   // ui-pixel.js: the same icons as everywhere
  }
  return mgIcons[name];
}

// The trip's materials, e.g. the scrapyard -> ["metal", "parts"]
function placeMaterials(place) {
  return Object.keys(RULES.gathering.places[place].gives);
}

// The canvas and the "time left / count" line, for the action games
function actionGameHtml(tip, button) {
  return `
    <p class="small">${tip}</p>
    <canvas class="mg-canvas" width="${MG_W}" height="${MG_H}"></canvas>
    <div class="mg-info"><span class="mg-time"></span><span class="mg-count"></span></div>
    ${button ? `<button class="craft-button mg-hit" data-mg-action>${button}</button>` : ""}`;
}

// Writes the time left and the count under the canvas
function drawActionInfo(secondsLeft, count) {
  document.querySelector("#minigame-content .mg-time").textContent = "⏱ " + Math.ceil(Math.max(0, secondsLeft)) + "s";
  document.querySelector("#minigame-content .mg-count").textContent = count;
}

// The background: sky, a far hill, and grass at the bottom
function drawMgBackground(ctx) {
  ctx.fillStyle = "#a9dcf2"; ctx.fillRect(0, 0, MG_W, MG_H);
  ctx.fillStyle = "#c7ebf7"; ctx.fillRect(0, 0, MG_W, 20);           // lighter sky at the top
  ctx.fillStyle = "#9cc98a"; ctx.fillRect(0, 70, MG_W, 18);          // a far hill
  ctx.fillStyle = "#6fae55"; ctx.fillRect(0, 86, MG_W, 10);          // grass
  ctx.fillStyle = "#5a9445"; ctx.fillRect(0, 86, MG_W, 2);
}

// =========================================================
// GAME 2: Sort the haul (match 3)
// Click a tile, then one next to it: they swap. 3 or more of the same in a row
// (across or down) are cleared, the tiles above fall, new ones drop in, and that can
// clear more (a "combo"). A swap that clears nothing swaps back and costs no move.
// Points: cleared tiles / tilesPerPoint (max 10).
// =========================================================
function startMatchGame() {
  const rules = RULES.minigame.match;
  // The tiles: this place's materials first, then other materials, up to "kinds"
  const own = placeMaterials(minigame.place);
  const others = Object.keys(RULES.market.prices).filter((t) => !own.includes(t)).sort(() => Math.random() - 0.5);
  Object.assign(minigame, { kinds: own.concat(others).slice(0, rules.kinds), board: [], selected: null,
    moves: rules.moves, cleared: 0, busy: false });
  newMatchBoard();
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">Click a tile, then a tile next to it, to swap them. Line up <b>3 or more</b> of the same!</p>
    <div class="mg-info"><span class="mg-moves"></span><span class="mg-count"></span></div>
    <div class="mg-match" style="grid-template-columns: repeat(${rules.size}, 1fr)"></div>
    <p class="mg-feedback">&nbsp;</p>`;
  document.querySelector("#minigame-content .mg-match").addEventListener("click", (event) => {
    const tile = event.target.closest("[data-mg-tile]");
    if (tile) clickMatchTile(Number(tile.dataset.mgTile));
  });
  drawMatchBoard();
}

// A new board with no lines of 3 yet (and at least one possible move)
function newMatchBoard() {
  const size = RULES.minigame.match.size;
  do {
    minigame.board = [];
    for (let i = 0; i < size * size; i++) {
      let kind;
      do kind = Math.floor(Math.random() * minigame.kinds.length);
      while (makesLine(i, kind));   // don't start with free lines
      minigame.board.push(kind);
    }
  } while (!matchMoveExists());
}

// Would this kind at tile i make 3 in a row with the 2 tiles to its left or above?
function makesLine(i, kind) {
  const size = RULES.minigame.match.size;
  const b = minigame.board;
  const left = i % size >= 2 && b[i - 1] === kind && b[i - 2] === kind;
  const up = i >= size * 2 && b[i - size] === kind && b[i - size * 2] === kind;
  return left || up;
}

// Every tile that is in a line of 3 or more (a Set of tile numbers)
function findMatchLines() {
  const size = RULES.minigame.match.size;
  const b = minigame.board;
  const found = new Set();
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const i = r * size + c;
      if (c <= size - 3 && b[i] === b[i + 1] && b[i] === b[i + 2]) [i, i + 1, i + 2].forEach((t) => found.add(t));
      if (r <= size - 3 && b[i] === b[i + size] && b[i] === b[i + size * 2]) [i, i + size, i + size * 2].forEach((t) => found.add(t));
    }
  }
  return found;
}

// Swaps two tiles on the board
function swapTiles(a, b) {
  [minigame.board[a], minigame.board[b]] = [minigame.board[b], minigame.board[a]];
}

// Is there any swap that makes a line? (if not, the board is shuffled)
function matchMoveExists() {
  const size = RULES.minigame.match.size;
  for (let i = 0; i < size * size; i++) {
    for (const j of [i + 1, i + size]) {
      if (j >= size * size || (j === i + 1 && j % size === 0)) continue;   // off the board / next row
      swapTiles(i, j);
      const ok = findMatchLines().size > 0;
      swapTiles(i, j);
      if (ok) return true;
    }
  }
  return false;
}

// Are two tiles side by side (not diagonal)?
function tilesTouch(a, b) {
  const size = RULES.minigame.match.size;
  return (Math.abs(a - b) === 1 && Math.floor(a / size) === Math.floor(b / size)) || Math.abs(a - b) === size;
}

function clickMatchTile(i) {
  if (minigame.busy || minigame.moves <= 0) return;
  const first = minigame.selected;
  if (first === null || first === i || !tilesTouch(first, i)) {
    minigame.selected = first === i ? null : i;   // (un)select
    playSound("click");
    return drawMatchBoard();
  }
  minigame.selected = null;
  swapTiles(first, i);
  if (!findMatchLines().size) {
    swapTiles(first, i);   // no line: swap back, no move used
    matchFeedback("No line there. Try another swap!", "mg-miss");
    playSound("locked");
    return drawMatchBoard();
  }
  minigame.moves--;
  clearMatchLines(1);
}

// Clears the lines, drops the tiles, then looks for combos (step by step, so you can see it)
function clearMatchLines(combo) {
  const lines = findMatchLines();
  if (!lines.size) {
    minigame.busy = false;
    if (!matchMoveExists()) { newMatchBoard(); matchFeedback("No moves left: new tiles!", "mg-good"); }
    drawMatchBoard();
    if (minigame.moves <= 0) {
      minigame.busy = true;
      setTimeout(() => minigame && minigame.game === "match" && showMinigameResult("You cleared " + minigame.cleared + " tiles."), 700);
    }
    return;
  }
  minigame.busy = true;
  minigame.cleared += lines.size;
  saveMinigamePoints(minigame.cleared / RULES.minigame.match.tilesPerPoint);
  matchFeedback(combo > 1 ? "Combo ×" + combo + "!" : lines.size > 3 ? "Great line!" : "Nice!", combo > 1 ? "mg-perfect" : "mg-good");
  playSound(combo > 1 ? "perfect" : "good");
  drawMatchBoard(lines);   // the cleared tiles flash
  setTimeout(() => {
    if (!minigame || minigame.game !== "match") return;
    dropMatchTiles(lines);
    drawMatchBoard(null, true);
    setTimeout(() => minigame && minigame.game === "match" && clearMatchLines(combo + 1), 250);
  }, 300);
}

// Cleared tiles disappear: the tiles above fall down, new ones fill the top
function dropMatchTiles(lines) {
  const size = RULES.minigame.match.size;
  minigame.fresh = new Set();
  for (let c = 0; c < size; c++) {
    const column = [];
    for (let r = size - 1; r >= 0; r--) if (!lines.has(r * size + c)) column.push(minigame.board[r * size + c]);
    for (let r = size - 1, k = 0; r >= 0; r--, k++) {
      const i = r * size + c;
      if (k < column.length) minigame.board[i] = column[k];
      else { minigame.board[i] = Math.floor(Math.random() * minigame.kinds.length); minigame.fresh.add(i); }
    }
  }
}

function matchFeedback(text, cls) {
  const el = document.querySelector("#minigame-content .mg-feedback");
  el.textContent = text;
  el.className = "mg-feedback show " + cls;
  void el.offsetWidth;   // restart the pop animation
}

// Draws the board (flash = tiles being cleared, dropped = new tiles pop in)
function drawMatchBoard(flash = null, dropped = false) {
  const grid = document.querySelector("#minigame-content .mg-match");
  if (!grid) return;
  grid.innerHTML = minigame.board.map((kind, i) => {
    const cls = ["mg-tile", i === minigame.selected ? "selected" : "", flash && flash.has(i) ? "flash" : "",
      dropped && minigame.fresh && minigame.fresh.has(i) ? "fresh" : ""].join(" ");
    return `<button class="${cls}" data-mg-tile="${i}">${pixelIcon(minigame.kinds[kind])}</button>`;
  }).join("");
  document.querySelector("#minigame-content .mg-moves").textContent = "Moves: " + minigame.moves;
  document.querySelector("#minigame-content .mg-count").textContent = "Cleared: " + minigame.cleared + " (+" + Math.round(getMinigameBonus(minigame.points) * 100) + "%)";
}

// =========================================================
// GAME 3: Bird's-eye help (a one-button flyer)
// A little bird flies past wooden posts. Click (or Space) to flap up; it falls slowly.
// A material floats in every gap: grab it! Bumping a post drops one (no game over).
// Points: what you grabbed (max 10).
// =========================================================
function startFlyGame() {
  Object.assign(minigame, { time: 0, y: 40, vy: 0, posts: [], spawned: 0, grabbed: 0, safeUntil: 0,
    frame: flyFrame, key: (e) => { if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp") flap(); } });
  document.getElementById("minigame-content").innerHTML = actionGameHtml("Click, tap or press <b>Space</b> to flap. Grab the materials, mind the posts!", "Flap!");
  const canvas = document.querySelector("#minigame-content .mg-canvas");
  canvas.addEventListener("pointerdown", flap);
  document.querySelector("#minigame-content [data-mg-action]").addEventListener("pointerdown", flap);
  flyFrame(0);
}

function flap() {
  if (!minigame || minigame.game !== "fly" || minigame.over) return;
  minigame.vy = -95;   // pixels per second, upwards
  playSound("click");
}

// The bird and the posts (sizes in canvas pixels)
const FLY = { birdX: 40, gravity: 260, speed: 55, postW: 12, gap: 38, ground: 86 };

function flyFrame(seconds) {
  const rules = RULES.minigame.fly;
  const g = minigame;
  g.time += seconds;
  // A new post (with a material in its gap). The last one still reaches the bird in time.
  const every = (rules.seconds - 4) / rules.items;
  if (g.spawned < rules.items && g.time >= 0.6 + g.spawned * every) {
    const material = pickRandom(placeMaterials(g.place));   // character.js
    g.posts.push({ x: MG_W + 4, gapY: 24 + Math.random() * 44, material, got: false });
    g.spawned++;
  }
  // The bird falls, flaps up, and rests on the grass (cozy: the ground doesn't hurt)
  g.vy = Math.min(g.vy + FLY.gravity * seconds, 120);
  g.y = Math.max(4, Math.min(FLY.ground - 4, g.y + g.vy * seconds));
  if (g.y === FLY.ground - 4) g.vy = 0;
  for (const post of g.posts) {
    post.x -= FLY.speed * seconds;
    const middle = post.x + FLY.postW / 2;
    // Grab the material
    if (!post.got && Math.abs(middle - FLY.birdX) < 9 && Math.abs(post.gapY - g.y) < 10) {
      post.got = true;
      g.grabbed++;
      saveMinigamePoints(g.grabbed);
      playSound("good");
    }
    // Bump a post: drop one (then 1 second safe)
    const inPost = Math.abs(middle - FLY.birdX) < FLY.postW / 2 + 3;
    const inGap = Math.abs(g.y - post.gapY) < FLY.gap / 2 - 3;
    if (inPost && !inGap && g.time > g.safeUntil) {
      g.safeUntil = g.time + 1;
      g.grabbed = Math.max(0, g.grabbed - 1);
      saveMinigamePoints(g.grabbed);
      playSound("locked");
    }
  }
  g.posts = g.posts.filter((post) => post.x > -FLY.postW);
  drawFly();
  drawActionInfo(rules.seconds - g.time, "Grabbed: " + g.grabbed + " / " + rules.items);
  if (g.time >= rules.seconds) showMinigameResult("You grabbed " + g.grabbed + " of " + rules.items + ".");
}

function drawFly() {
  const canvas = document.querySelector("#minigame-content .mg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  drawMgBackground(ctx);
  const g = minigame;
  for (const post of g.posts) {
    const top = post.gapY - FLY.gap / 2;
    const bottom = post.gapY + FLY.gap / 2;
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(post.x, 0, FLY.postW, top);
    ctx.fillRect(post.x, bottom, FLY.postW, FLY.ground - bottom);
    ctx.fillStyle = "#6b3f1f";   // darker caps at the ends
    ctx.fillRect(post.x - 1, top - 3, FLY.postW + 2, 3);
    ctx.fillRect(post.x - 1, bottom, FLY.postW + 2, 3);
    if (!post.got) ctx.drawImage(mgIcon(post.material), Math.round(post.x + FLY.postW / 2 - 6), Math.round(post.gapY - 6), 12, 12);
  }
  // The bird blinks while it's safe after a bump
  if (g.time < g.safeUntil && Math.floor(g.time * 10) % 2) return;
  const x = FLY.birdX - 5, y = Math.round(g.y) - 4;
  ctx.fillStyle = "#ffd35a"; ctx.fillRect(x, y, 10, 8);                         // body
  ctx.fillStyle = "#f0a33a"; ctx.fillRect(x + 10, y + 3, 3, 2);                 // beak
  ctx.fillStyle = "#2b2d42"; ctx.fillRect(x + 7, y + 2, 2, 2);                  // eye
  ctx.fillStyle = "#e8a427"; ctx.fillRect(x + 1, y + (g.vy < 0 ? 0 : 4), 5, 3); // the wing flaps
}

// =========================================================
// GAME 4: Catch it! (a basket at the bottom)
// Materials fall from the sky. Move the basket with the mouse, a finger or ← →.
// Catching junk (a grey rock) makes you drop one. Things fall faster near the end.
// Points: caught / perPoint (max 10).
// =========================================================
function startCatchGame() {
  Object.assign(minigame, { time: 0, nextDrop: 0.5, basket: MG_W / 2, things: [], caught: 0, left: false, right: false,
    frame: catchFrame,
    key: (e) => { if (e.key === "ArrowLeft") minigame.left = true; if (e.key === "ArrowRight") minigame.right = true; },
    keyUp: (e) => { if (e.key === "ArrowLeft") minigame.left = false; if (e.key === "ArrowRight") minigame.right = false; } });
  document.getElementById("minigame-content").innerHTML = actionGameHtml("Move the mouse over the picture (or use <b>← →</b>) to catch what falls. Not the grey rocks!");
  const canvas = document.querySelector("#minigame-content .mg-canvas");
  // The mouse (or a finger) moves the basket. The canvas is shown twice as big: scale back.
  canvas.addEventListener("pointermove", (event) => {
    if (!minigame || minigame.game !== "catch") return;
    const box = canvas.getBoundingClientRect();
    minigame.basket = ((event.clientX - box.left) / box.width) * MG_W;
  });
  catchFrame(0);
}

const CATCH = { basketW: 24, basketY: 78, keySpeed: 120 };

function catchFrame(seconds) {
  const rules = RULES.minigame.catch;
  const g = minigame;
  g.time += seconds;
  // Something new falls (not in the last 2 seconds: it couldn't land in time)
  if (g.time >= g.nextDrop && g.time < rules.seconds - 2) {
    g.nextDrop += rules.every;
    const junk = Math.random() < rules.junkChance;
    g.things.push({ x: 8 + Math.random() * (MG_W - 16), y: -8, junk, material: junk ? null : pickRandom(placeMaterials(g.place)), speed: 34 + g.time * 1.6 });
  }
  // The basket: keys move it too; it stays on the picture
  g.basket += ((g.right ? 1 : 0) - (g.left ? 1 : 0)) * CATCH.keySpeed * seconds;
  g.basket = Math.max(CATCH.basketW / 2, Math.min(MG_W - CATCH.basketW / 2, g.basket));
  for (const thing of g.things) {
    thing.y += thing.speed * seconds;
    // In the basket?
    if (!thing.done && thing.y >= CATCH.basketY - 4 && thing.y <= CATCH.basketY + 6 && Math.abs(thing.x - g.basket) < CATCH.basketW / 2 + 3) {
      thing.done = true;
      g.caught = thing.junk ? Math.max(0, g.caught - 1) : g.caught + 1;
      saveMinigamePoints(g.caught / rules.perPoint);
      playSound(thing.junk ? "locked" : "good");
    }
  }
  g.things = g.things.filter((thing) => !thing.done && thing.y < MG_H + 10);
  drawCatch();
  drawActionInfo(rules.seconds - g.time, "Caught: " + g.caught + " (+" + Math.round(getMinigameBonus(g.points) * 100) + "%)");
  if (g.time >= rules.seconds) showMinigameResult("You caught " + g.caught + ".");
}

function drawCatch() {
  const canvas = document.querySelector("#minigame-content .mg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  drawMgBackground(ctx);
  for (const thing of minigame.things) {
    const x = Math.round(thing.x), y = Math.round(thing.y);
    if (thing.junk) {   // a grey rock
      ctx.fillStyle = "#7d7f86"; ctx.fillRect(x - 5, y - 3, 10, 7); ctx.fillRect(x - 3, y - 5, 6, 2);
      ctx.fillStyle = "#a3a6ad"; ctx.fillRect(x - 3, y - 3, 3, 2);
    } else {
      ctx.drawImage(mgIcon(thing.material), x - 6, y - 6, 12, 12);
    }
  }
  // The basket
  const bx = Math.round(minigame.basket - CATCH.basketW / 2), by = CATCH.basketY;
  ctx.fillStyle = "#b07a45"; ctx.fillRect(bx, by, CATCH.basketW, 8);
  ctx.fillStyle = "#8a5a33"; ctx.fillRect(bx, by, CATCH.basketW, 2); ctx.fillRect(bx + 2, by + 4, CATCH.basketW - 4, 1);
  ctx.fillStyle = "#6b3f1f"; ctx.fillRect(bx + 4, by - 5, 2, 5); ctx.fillRect(bx + CATCH.basketW - 6, by - 5, 2, 5); ctx.fillRect(bx + 4, by - 6, CATCH.basketW - 8, 2);
}
