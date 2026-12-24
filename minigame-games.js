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
// 4 or 5 in one go leave a GLOWING tile where you put the last one: move it (or clear it) and it explodes.
//   minigame.board -> the kind of each tile       minigame.glow -> how far each one explodes (0 = a normal tile)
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
  document.querySelector("#minigame-content .mg-match").innerHTML = minigame.board.map((kind, i) =>
    `<button class="mg-tile" data-mg-tile="${i}" style="--bob:${-(i * 7 % 24) / 10}s"></button>`).join("");   // each one moves at its own time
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
  minigame.glow = minigame.board.map(() => 0);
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
  for (const list of [minigame.board, minigame.glow]) if (list) [list[a], list[b]] = [list[b], list[a]];
}

// Is there any swap that makes a line? (if not, the board is shuffled)
function matchMoveExists() {
  const size = RULES.minigame.match.size;
  if (minigame.glow && minigame.glow.some(Boolean)) return true;   // a glowing tile can always be moved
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
  minigame.busy = true;
  swapTiles(first, i);
  const glowing = [first, i].filter((t) => minigame.glow[t]);   // you moved a glowing tile: it explodes, line or not
  const works = glowing.length > 0 || findMatchLines().size > 0;
  drawMatchBoard({ slide: [first, i] });                         // you see the two tiles change places
  matchLater(MATCH_MS.slide, () => {
    if (works) { minigame.moves--; return clearMatchLines(1, [i, first], glowing); }
    swapTiles(first, i);   // no line: swap back, no move used
    minigame.busy = false;
    matchFeedback("No line there. Try another swap!", "mg-miss");
    playSound("locked");
    drawMatchBoard({ slide: [first, i] });
  });
}

const MATCH_MS = { slide: 160, clear: 300, boom: 420, fall: 280 };   // the animations (the same times are in style.css)
// Runs "next" a moment later, if this game is still open
function matchLater(ms, next) {
  const game = minigame;
  setTimeout(() => minigame === game && minigame.game === "match" && next(), ms);
}

// The lines as groups of touching tiles of one kind: a row of 4, an L of 5... -> [[tile, tile...]]
function matchGroups(lines) {
  const left = new Set(lines), groups = [];
  for (const start of lines) {
    if (!left.delete(start)) continue;
    const group = [start];
    for (const t of group) for (const other of [...left]) {
      if (tilesTouch(t, other) && minigame.board[other] === minigame.board[t]) { left.delete(other); group.push(other); }
    }
    groups.push(group);
  }
  return groups;
}

// Every tile the explosions reach. One glowing tile sets off the next.
function matchBlasts(start) {
  const size = RULES.minigame.match.size, hit = new Set(), queue = [...start];
  for (const t of queue) {
    const far = minigame.glow[t], row = Math.floor(t / size), col = t % size;
    for (let r = Math.max(0, row - far); r <= Math.min(size - 1, row + far); r++) {
      for (let c = Math.max(0, col - far); c <= Math.min(size - 1, col + far); c++) {
        const other = r * size + c;
        hit.add(other);
        if (minigame.glow[other] && !queue.includes(other)) queue.push(other);
      }
    }
  }
  return hit;
}

// Clears the lines, drops the tiles, then looks for combos (step by step, so you can see it)
//   moved = the two tiles you swapped (a new glowing tile appears there), glowing = the ones that explode now
function clearMatchLines(combo, moved = [], glowing = []) {
  const rules = RULES.minigame.match, lines = findMatchLines();
  if (!lines.size && !glowing.length) {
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
  const blast = matchBlasts([...glowing, ...[...lines].filter((t) => minigame.glow[t])]);
  const gone = new Set([...lines, ...blast]);
  minigame.cleared += gone.size;
  saveMinigamePoints(minigame.cleared / rules.tilesPerPoint);
  // 4 or more in one go: a glowing tile stays, where you put the last one (in a combo: in the middle)
  const born = new Map();   // tile -> how far it will explode
  for (const group of matchGroups(lines)) {
    if (group.length >= 4) born.set(moved.find((t) => group.includes(t)) ?? group[Math.floor(group.length / 2)], rules.blast[Math.min(5, group.length)]);
  }
  born.forEach((far, t) => gone.delete(t));
  if (blast.size) matchFeedback("BOOM!", "mg-perfect");
  else if (born.size) matchFeedback("A glowing tile! Now move it.", "mg-perfect");
  else matchFeedback(combo > 1 ? "Combo ×" + combo + "!" : "Nice!", combo > 1 ? "mg-perfect" : "mg-good");
  playSound(blast.size ? "boom" : combo > 1 || born.size ? "perfect" : "good");
  drawMatchBoard({ flash: gone, blast });   // the cleared tiles shrink, or burst
  matchLater(blast.size ? MATCH_MS.boom : MATCH_MS.clear, () => {
    gone.forEach((t) => { minigame.glow[t] = 0; });
    born.forEach((far, t) => { minigame.glow[t] = far; });
    drawMatchBoard({ fall: dropMatchTiles(gone) });
    matchLater(MATCH_MS.fall, () => clearMatchLines(combo + 1));
  });
}

// Cleared tiles disappear: the tiles above fall down, new ones fill the top.
// Returns how many rows each tile fell (for the animation)
function dropMatchTiles(gone) {
  const size = RULES.minigame.match.size, fell = [];
  for (let c = 0; c < size; c++) {
    const column = [];
    for (let r = size - 1; r >= 0; r--) if (!gone.has(r * size + c)) column.push({ kind: minigame.board[r * size + c], glow: minigame.glow[r * size + c], row: r });
    for (let r = size - 1, k = 0; r >= 0; r--, k++) {
      const i = r * size + c;
      const tile = column[k] || { kind: Math.floor(Math.random() * minigame.kinds.length), glow: 0, row: r - (size - column.length) };   // new: from above the board
      minigame.board[i] = tile.kind;
      minigame.glow[i] = tile.glow;
      fell[i] = r - tile.row;
    }
  }
  return fell;
}

function matchFeedback(text, cls) {
  const el = document.querySelector("#minigame-content .mg-feedback");
  el.textContent = text;
  el.className = "mg-feedback show " + cls;
  void el.offsetWidth;   // restart the pop animation
}

// Draws the board. The 36 buttons stay, only what changed is touched (so the little movements never jump).
//   flash = tiles being cleared, blast = the ones that explode, fall = rows each tile fell, slide = the 2 swapped tiles
function drawMatchBoard({ flash = null, blast = null, fall = null, slide = null } = {}) {
  const grid = document.querySelector("#minigame-content .mg-match");
  if (!grid) return;
  const size = RULES.minigame.match.size;
  minigame.board.forEach((kind, i) => {
    const el = grid.children[i], glow = minigame.glow[i];
    if (el.lastKind !== kind) { el.lastKind = kind; el.innerHTML = pixelIcon(minigame.kinds[kind]); }
    el.className = "mg-tile";
    if (i === minigame.selected) el.classList.add("selected");
    if (glow) el.classList.add("glow", "glow" + glow);
    if (flash && flash.has(i)) el.classList.add(blast.has(i) ? "boom" : "flash");
    // It starts where it was, and moves to its place (--from-x, --from-y: how many tiles away it was)
    const other = slide && slide.includes(i) ? slide[0] + slide[1] - i : i;
    const x = (other % size) - (i % size), y = fall ? -fall[i] : Math.floor(other / size) - Math.floor(i / size);
    if (!x && !y) return;
    el.style.setProperty("--from-x", x * 100 + "%");
    el.style.setProperty("--from-y", y * 100 + "%");
    void el.offsetWidth;   // so the same animation can play twice in a row
    el.classList.add(fall ? "fall" : "slide");
  });
  grid.classList.toggle("shake", !!blast && blast.size > 0);
  document.querySelector("#minigame-content .mg-moves").textContent = "Moves: " + minigame.moves;
  document.querySelector("#minigame-content .mg-count").textContent = "Cleared: " + minigame.cleared + " (+" + Math.round(getMinigameBonus(minigame.points) * 100) + "%)";
}

// =========================================================
// THE SCRAPYARD: Catch it! (a basket at the bottom)
// Materials fall from the sky. Move the basket with the mouse, a finger or ← →.
// Catching a bomb makes you drop one. Things fall faster near the end, each at its own speed.
// What falls is decided at the start (game-rules.js getCatchDrops): there's always enough for a perfect game.
// Points: caught / perPoint (max 10).
// =========================================================
function startCatchGame() {
  Object.assign(minigame, { time: 0, drops: getCatchDrops(), basket: MG_W / 2, things: [], caught: 0, left: false, right: false,
    frame: catchFrame,
    key: (e) => { if (e.key === "ArrowLeft") minigame.left = true; if (e.key === "ArrowRight") minigame.right = true; },
    keyUp: (e) => { if (e.key === "ArrowLeft") minigame.left = false; if (e.key === "ArrowRight") minigame.right = false; } });
  document.getElementById("minigame-content").innerHTML = actionGameHtml(gameTip("catch"));
  // Under the tip, before anything falls: what to catch, and what not
  document.querySelector("#minigame-content .mg-canvas").insertAdjacentHTML("beforebegin", `
    <div class="mg-legend"><span class="good">✓ ${placeMaterials(minigame.place).map((thing) => pixelIcon(thing)).join("")}</span>
      <span class="bad">✗ <canvas width="40" height="40"></canvas></span></div>`);
  const legend = document.querySelector("#minigame-content .mg-legend canvas").getContext("2d");
  legend.scale(2, 2);
  drawBomb(legend, 10, 11, 0);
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
  // Something new falls
  while (g.drops.length && g.time >= g.drops[0].at) {
    const { bomb: junk, speed } = g.drops.shift();
    const landing = (CATCH.basketY + 8) / (rules.seconds - g.time - 0.2);   // at least this fast, to land before the end
    g.things.push({ x: 8 + Math.random() * (MG_W - 16), y: -8, junk, material: junk ? null : pickRandom(placeMaterials(g.place)),
      speed: Math.max(landing, (34 + g.time * 1.6) * speed) });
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
      if (thing.junk) g.oops = g.time;   // drawCatch: a red flash and "-1"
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
    if (thing.junk) {
      drawBomb(ctx, x, y, minigame.time);
    } else {
      ctx.drawImage(mgIcon(thing.material), x - 7, y - 7, 14, 14);
    }
  }
  // The basket
  const bx = Math.round(minigame.basket - CATCH.basketW / 2), by = CATCH.basketY;
  ctx.fillStyle = "#b07a45"; ctx.fillRect(bx, by, CATCH.basketW, 8);
  ctx.fillStyle = "#8a5a33"; ctx.fillRect(bx, by, CATCH.basketW, 2); ctx.fillRect(bx + 2, by + 4, CATCH.basketW - 4, 1);
  ctx.fillStyle = "#6b3f1f"; ctx.fillRect(bx + 4, by - 5, 2, 5); ctx.fillRect(bx + CATCH.basketW - 6, by - 5, 2, 5); ctx.fillRect(bx + 4, by - 6, CATCH.basketW - 8, 2);
  // Caught a bomb: a red blink and "-1"
  const ago = minigame.time - (minigame.oops ?? -9);
  if (ago < 0.6) {
    ctx.fillStyle = "rgba(220, 40, 40, " + (0.35 * (1 - ago / 0.6)).toFixed(2) + ")"; ctx.fillRect(0, 0, MG_W, MG_H);
    ctx.font = "bold 12px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#c1121f";
    ctx.fillText("-1", minigame.basket, by - 10 - ago * 14);
  }
}

// What NOT to catch: a black bomb in a red ring, with a burning fuse. (It was a brown rock until 2026-12-23,
// and players took it for a material: nothing else here is black, round or has a red ring.)
function drawBomb(ctx, x, y, time) {
  const blink = Math.floor(time * 6) % 2 === 0;
  const disc = (cx, cy, r, color) => {
    ctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy += 0.5) { const w = Math.round(Math.sqrt(r * r - dy * dy) * 2) / 2; ctx.fillRect(cx - w, cy + dy, w * 2, 0.5); }
  };
  disc(x, y, 9, blink ? "#e63946" : "#c1121f");            // the red ring
  disc(x, y, 7.5, "#ffe3dc");
  disc(x, y + 1, 5.5, "#1d1d26");                           // the bomb
  disc(x - 2, y - 1, 1.5, "#8d8da3");                       // its shine
  ctx.fillStyle = "#1d1d26"; ctx.fillRect(x + 1.5, y - 6, 3, 2.5);
  ctx.fillStyle = "#a06a3a"; ctx.fillRect(x + 3.5, y - 8, 1, 2.5); ctx.fillRect(x + 4.5, y - 9, 1.5, 1);
  disc(x + 6.5, y - 9, blink ? 2 : 1.5, "#ff9f1c");         // the spark
  disc(x + 6.5, y - 9, 0.5, "#fff3b0");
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
