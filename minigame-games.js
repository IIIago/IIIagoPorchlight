// =========================================================
// MORE TRIP MINI-GAMES (2026-12-12): one game per place
// minigame.js opens the window, starts the place's game and shows the result.
// This file has 5 of the 6 games (the pier's timing game is in minigame.js). Each one:
//   - fills #minigame-content
//   - adds its own things to "minigame" (frame = runs every frame, key / keyUp = keys)
//   - calls saveMinigamePoints(points) when the points change (0..10, saved right away)
//   - calls showMinigameResult("what you did") at the end
// The numbers (moves, seconds, items...) are in game-rules.js (RULES.minigame).
// Cozy rule: no "game over". A mistake costs a little, never everything.
// =========================================================

// The small canvas the action games draw on: the games count in 192 × 96, the canvas has
// twice the pixels (MG_K) so the 32 × 32 material icons stay sharp (2026-12-18)
const MG_W = 192;
const MG_H = 96;
const MG_K = 2;
// The canvas's 2D pen, already doubled: draw in 192 × 96 numbers as before
function mgContext(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(MG_K, 0, 0, MG_K, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

// A material's 16 × 16 icon as an image we can draw on a canvas (cached)
const mgIcons = {};
function mgIcon(name) {
  if (!mgIcons[name]) {
    mgIcons[name] = new Image();
    mgIcons[name].src = iconPicture(name);   // ui-pixel.js: the same icons as everywhere
  }
  return mgIcons[name];
}

// The trip's materials, e.g. the scrapyard -> ["metal", "parts"]  (wider than a place: also used for tiles)
function placeMaterials(place) {
  return Object.keys(RULES.gathering.places[place].gives);
}

// The canvas and the "time left / count" line, for the action games
function actionGameHtml(tip, button) {
  return `
    <p class="small">${tip}</p>
    <canvas class="mg-canvas" width="${MG_W * MG_K}" height="${MG_H * MG_K}"></canvas>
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
// THE FARM: Sort the harvest (match 3)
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
    <p class="small">${MINIGAME_GAMES.match.tip}</p>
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
// THE SCRAPYARD: Catch it! (a basket at the bottom)
// Materials fall from the sky. Move the basket with the mouse, a finger or ← →.
// Catching junk (a grey rock) makes you drop one. Things fall faster near the end.
// Points: caught / perPoint (max 10).
// =========================================================
function startCatchGame() {
  Object.assign(minigame, { time: 0, nextDrop: 0.5, basket: MG_W / 2, things: [], caught: 0, left: false, right: false,
    frame: catchFrame,
    key: (e) => { if (e.key === "ArrowLeft") minigame.left = true; if (e.key === "ArrowRight") minigame.right = true; },
    keyUp: (e) => { if (e.key === "ArrowLeft") minigame.left = false; if (e.key === "ArrowRight") minigame.right = false; } });
  document.getElementById("minigame-content").innerHTML = actionGameHtml(gameTip("catch"));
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
  const ctx = mgContext(canvas);
  drawMgBackground(ctx);
  for (const thing of minigame.things) {
    const x = Math.round(thing.x), y = Math.round(thing.y);
    if (thing.junk) {   // a brown lumpy rock with a crack (not grey: it looked like the new metal icon)
      ctx.fillStyle = "#4a3a2e"; ctx.fillRect(x - 6, y - 3, 12, 8); ctx.fillRect(x - 4, y - 5, 8, 2);   // dark edge
      ctx.fillStyle = "#7a6656"; ctx.fillRect(x - 5, y - 3, 10, 7); ctx.fillRect(x - 3, y - 4, 6, 1);
      ctx.fillStyle = "#9a8573"; ctx.fillRect(x - 4, y - 3, 4, 2);                                   // light on top
      ctx.fillStyle = "#4a3a2e"; ctx.fillRect(x, y - 1, 1, 2); ctx.fillRect(x + 1, y + 1, 2, 1);       // the crack
    } else {
      ctx.drawImage(mgIcon(thing.material), x - 7, y - 7, 14, 14);
    }
  }
  // The basket
  const bx = Math.round(minigame.basket - CATCH.basketW / 2), by = CATCH.basketY;
  ctx.fillStyle = "#b07a45"; ctx.fillRect(bx, by, CATCH.basketW, 8);
  ctx.fillStyle = "#8a5a33"; ctx.fillRect(bx, by, CATCH.basketW, 2); ctx.fillRect(bx + 2, by + 4, CATCH.basketW - 4, 1);
  ctx.fillStyle = "#6b3f1f"; ctx.fillRect(bx + 4, by - 5, 2, 5); ctx.fillRect(bx + CATCH.basketW - 6, by - 5, 2, 5); ctx.fillRect(bx + 4, by - 6, CATCH.basketW - 8, 2);
}

// =========================================================
// THE LUMBER YARD: Timber! (chop the trunk, dodge the branches)
// A tall trunk made of pieces. Click the left or right side (or ← →): you stand on that
// side and chop the bottom piece; the trunk slides down. A branch on YOUR side at the
// bottom bonks you: you drop some logs and wait a moment (no game over).
// Points: logs / logsPerPoint (max 10).
// =========================================================
const CHOP = { pieces: 7, pieceH: 11, trunkX: 88, trunkW: 16, ground: 86 };

function startChopGame() {
  Object.assign(minigame, { time: 0, side: "left", logs: 0, stunUntil: 0, swing: 0, trunk: [],
    frame: chopFrame,
    key: (e) => { if (e.key === "ArrowLeft") chop("left"); if (e.key === "ArrowRight") chop("right"); } });
  // The first pieces have no branches near the bottom (an easy start)
  for (let i = 0; i < CHOP.pieces; i++) minigame.trunk.push(i < 2 ? null : newBranch(minigame.trunk[i - 1]));
  document.getElementById("minigame-content").innerHTML = actionGameHtml(gameTip("chop")) + `
    <div class="mg-two-buttons">
      <button class="craft-button mg-hit" data-chop="left">◀ Chop</button>
      <button class="craft-button mg-hit" data-chop="right">Chop ▶</button>
    </div>`;
  const content = document.getElementById("minigame-content");
  content.querySelectorAll("[data-chop]").forEach((b) => b.addEventListener("pointerdown", () => chop(b.dataset.chop)));
  // Clicking the picture: its left half = chop from the left, its right half = from the right
  const canvas = content.querySelector(".mg-canvas");
  canvas.addEventListener("pointerdown", (event) => {
    const box = canvas.getBoundingClientRect();
    chop(event.clientX - box.left < box.width / 2 ? "left" : "right");
  });
  chopFrame(0);
}

// A new piece at the top: a branch left, right, or none (never right after one on the
// other side, so there's always a safe way)
function newBranch(below) {
  const roll = Math.random();
  if (below) return roll < 0.5 ? null : below;   // after a branch: none, or the same side
  return roll < 0.3 ? "left" : roll < 0.6 ? "right" : null;
}

function chop(side) {
  const g = minigame;
  if (!g || g.game !== "chop" || g.over || g.time < g.stunUntil) return;
  g.side = side;
  g.swing = g.time + 0.12;   // the axe flashes
  if (g.trunk[0] === side) return bonk();   // walked into a branch
  g.trunk.shift();                            // the bottom piece is chopped: everything slides down
  g.trunk.push(newBranch(g.trunk[g.trunk.length - 1]));
  g.logs++;
  playSound("pop");
  if (g.trunk[0] === side) bonk();          // a branch came down on you
  saveMinigamePoints(g.logs / RULES.minigame.chop.logsPerPoint);
  drawChop();
}

function bonk() {
  const g = minigame;
  g.logs = Math.max(0, g.logs - RULES.minigame.chop.bonkLoses);
  g.stunUntil = g.time + 0.6;
  g.trunk[0] = null;   // the branch breaks off (so you're not stuck)
  saveMinigamePoints(g.logs / RULES.minigame.chop.logsPerPoint);
  playSound("locked");
}

function chopFrame(seconds) {
  const rules = RULES.minigame.chop;
  minigame.time += seconds;
  drawChop();
  drawActionInfo(rules.seconds - minigame.time, "Logs: " + minigame.logs + " (+" + Math.round(getMinigameBonus(minigame.points) * 100) + "%)");
  if (minigame.time >= rules.seconds) showMinigameResult("You chopped " + minigame.logs + " logs.");
}

function drawChop() {
  const canvas = document.querySelector("#minigame-content .mg-canvas");
  if (!canvas) return;
  const ctx = mgContext(canvas);
  const g = minigame;
  drawMgBackground(ctx);
  // The trunk, from the ground up, and its branches
  g.trunk.forEach((branch, i) => {
    const y = CHOP.ground - (i + 1) * CHOP.pieceH;
    ctx.fillStyle = i % 2 ? "#8a5a33" : "#7a4e2b"; ctx.fillRect(CHOP.trunkX, y, CHOP.trunkW, CHOP.pieceH);
    ctx.fillStyle = "#6b3f1f"; ctx.fillRect(CHOP.trunkX + 3, y + 3, 2, 5);   // bark lines
    if (!branch) return;
    const bx = branch === "left" ? CHOP.trunkX - 22 : CHOP.trunkX + CHOP.trunkW;
    ctx.fillStyle = "#6b3f1f"; ctx.fillRect(bx, y + 4, 22, 3);
    ctx.fillStyle = "#4f8f3a"; ctx.fillRect(branch === "left" ? bx - 4 : bx + 18, y, 8, 7);   // leaves at the tip
  });
  // You: next to the trunk, on your side (blinking while bonked)
  if (g.time < g.stunUntil && Math.floor(g.time * 10) % 2) return;
  const px = g.side === "left" ? CHOP.trunkX - 14 : CHOP.trunkX + CHOP.trunkW + 6;
  ctx.fillStyle = "#e76f51"; ctx.fillRect(px, CHOP.ground - 12, 8, 7);    // shirt
  ctx.fillStyle = "#f2c9a0"; ctx.fillRect(px + 1, CHOP.ground - 17, 6, 5); // head
  ctx.fillStyle = "#3d405b"; ctx.fillRect(px + 1, CHOP.ground - 5, 6, 5);  // trousers
  // The axe: up, or hitting the trunk for a moment after a chop
  const hitting = g.time < g.swing;
  ctx.fillStyle = "#cfd2d6";
  if (g.side === "left") ctx.fillRect(hitting ? px + 8 : px + 6, hitting ? CHOP.ground - 10 : CHOP.ground - 20, 5, 3);
  else ctx.fillRect(hitting ? px - 5 : px - 3, hitting ? CHOP.ground - 10 : CHOP.ground - 20, 5, 3);
}

// =========================================================
// THE PARK: Shoo the pests! (click them before they hide)
// 9 flower beds. Bugs (and snails) pop up for a moment: click them. Bees help the flowers:
// clicking a bee costs one. Near the end they hide faster.
// Points: shooed / perPoint (max 10).
// =========================================================
const WHACK_PESTS = ["🐛", "🐌", "🐞"];

function startWhackGame() {
  Object.assign(minigame, { time: 0, nextPest: 0.4, shooed: 0, beds: Array(9).fill(null), frame: whackFrame });
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">${MINIGAME_GAMES.whack.tip}</p>
    <div class="mg-info"><span class="mg-time"></span><span class="mg-count"></span></div>
    <div class="mg-beds">${minigame.beds.map((_, i) => `<button class="mg-bed" data-bed="${i}"><span></span></button>`).join("")}</div>`;
  document.querySelector("#minigame-content .mg-beds").addEventListener("pointerdown", (event) => {
    const bed = event.target.closest("[data-bed]");
    if (bed) whackBed(Number(bed.dataset.bed));
  });
  whackFrame(0);
}

function whackBed(i) {
  const g = minigame;
  if (!g || g.game !== "whack" || g.over || !g.beds[i]) return;
  const bee = g.beds[i].bee;
  g.shooed = bee ? Math.max(0, g.shooed - 1) : g.shooed + 1;
  g.beds[i] = null;
  saveMinigamePoints(g.shooed / RULES.minigame.whack.perPoint);
  playSound(bee ? "locked" : "good");
  const el = document.querySelector(`#minigame-content [data-bed="${i}"]`);
  el.classList.remove("hit", "oops"); void el.offsetWidth; el.classList.add(bee ? "oops" : "hit");   // a little flash
  drawWhack();
}

function whackFrame(seconds) {
  const rules = RULES.minigame.whack;
  const g = minigame;
  g.time += seconds;
  // Pests hide when their time is up
  g.beds = g.beds.map((b) => (b && g.time >= b.until ? null : b));
  // A new one in a free bed (not in the last second)
  const free = g.beds.map((b, i) => (b ? -1 : i)).filter((i) => i >= 0);
  if (g.time >= g.nextPest && g.time < rules.seconds - 1 && free.length) {
    g.nextPest += rules.every;
    const bee = Math.random() < rules.beeChance;
    const stay = rules.stay * (1 - 0.35 * (g.time / rules.seconds));   // faster near the end
    g.beds[pickRandom(free)] = { bee, icon: bee ? "🐝" : pickRandom(WHACK_PESTS), until: g.time + stay };
  }
  drawWhack();
  drawActionInfo(rules.seconds - g.time, "Shooed: " + g.shooed + " (+" + Math.round(getMinigameBonus(g.points) * 100) + "%)");
  if (g.time >= rules.seconds) showMinigameResult("You shooed " + g.shooed + " pests.");
}

function drawWhack() {
  document.querySelectorAll("#minigame-content [data-bed]").forEach((el, i) => {
    const bed = minigame.beds[i];
    const icon = bed ? bed.icon : "";
    if (el.firstChild.textContent !== icon) el.firstChild.textContent = icon;   // only when it changed
    el.classList.toggle("busy", !!bed);
  });
}

// =========================================================
// THE THRIFT MARKET: Bargain pairs (memory)
// 16 price tags face down, 8 pairs of materials. Flip two: the same = a pair (they stay up),
// different = they flip back. Find them all before the time runs out.
// Points: pairs × 10 / 8 (all pairs = 10).
// =========================================================
function startMemoryGame() {
  const rules = RULES.minigame.memory;
  // The 8 materials (cloth first: it's the thrift market), each twice, shuffled
  const kinds = ["cloth"].concat(Object.keys(RULES.market.prices).filter((t) => t !== "cloth")).slice(0, rules.pairs);
  const cards = kinds.concat(kinds).sort(() => Math.random() - 0.5);
  Object.assign(minigame, { time: 0, cards, found: [], open: [], pairs: 0, frame: memoryFrame });
  document.getElementById("minigame-content").innerHTML = `
    <p class="small">${MINIGAME_GAMES.memory.tip}</p>
    <div class="mg-info"><span class="mg-time"></span><span class="mg-count"></span></div>
    <div class="mg-cards">${cards.map((_, i) => `<button class="mg-card" data-card="${i}"></button>`).join("")}</div>`;
  document.querySelector("#minigame-content .mg-cards").addEventListener("click", (event) => {
    const card = event.target.closest("[data-card]");
    if (card) flipCard(Number(card.dataset.card));
  });
  memoryFrame(0);
}

function flipCard(i) {
  const g = minigame;
  if (!g || g.game !== "memory" || g.over || g.open.length >= 2 || g.open.includes(i) || g.found.includes(i)) return;
  g.open.push(i);
  playSound("click");
  drawMemory();
  if (g.open.length < 2) return;
  const [a, b] = g.open;
  if (g.cards[a] === g.cards[b]) {   // a pair!
    g.found.push(a, b);
    g.open = [];
    g.pairs++;
    saveMinigamePoints((g.pairs * 10) / RULES.minigame.memory.pairs);
    playSound("good");
    drawMemory();
    if (g.pairs === RULES.minigame.memory.pairs) setTimeout(() => minigame === g && showMinigameResult("All " + g.pairs + " pairs found!"), 500);
  } else {
    setTimeout(() => { if (minigame === g) { g.open = []; drawMemory(); } }, 700);   // a moment to remember them
  }
}

function memoryFrame(seconds) {
  const rules = RULES.minigame.memory;
  const g = minigame;
  g.time += seconds;
  drawActionInfo(rules.seconds - g.time, "Pairs: " + g.pairs + " / " + rules.pairs);
  if (g.time >= rules.seconds) showMinigameResult("You found " + g.pairs + " of " + rules.pairs + " pairs.");
  else if (seconds === 0) drawMemory();
}

function drawMemory() {
  document.querySelectorAll("#minigame-content [data-card]").forEach((el, i) => {
    const up = minigame.found.includes(i) || minigame.open.includes(i);
    const html = up ? pixelIcon(minigame.cards[i]) : "🏷️";
    if (el.dataset.shown !== html) { el.innerHTML = html; el.dataset.shown = html; }
    el.classList.toggle("up", up);
    el.classList.toggle("found", minigame.found.includes(i));
  });
}
