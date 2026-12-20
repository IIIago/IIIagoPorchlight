// =========================================================
// THE BACK GARDEN'S SCENE (2026-12-19): the place, walking, your jobs, tapping, the little bubble.
// The rules are in garden.js; what lives here and the drawing are in garden-life.js.
//
// This scene is a bit wider than the others (760 x 400), and it's ONE canvas: a picture we
// draw again 30 times a second, because so much moves here (trees, hens, water, the crow).
// Your character and your friends are still the game's normal ones (character.js, live.js): we only
// draw their picture inside the canvas, so a sunflower can stand in front of them.
//
//   1. The place: where everything is, where feet can go, the way around things
//   2. Your jobs: walk to a bed, do the move, get the result, go on with the next
//   3. Tapping
//   4. The little bubble (seeds, time left)
//
// The same scene shows a friend's garden ("friendGarden"): gardenView() says whose (garden-friends.js).
// =========================================================

// ---------------------------------------------------------
// 1. THE PLACE (world pixels)
// ---------------------------------------------------------
const GARDEN_W = 760, GARDEN_H = 400;
const BED_PLACES = [240, 292, 344].flatMap((y) => [22, 98, 198, 274].map((x) => ({ x, y })));   // 72 x 32 each
const PLANT_SPOTS = [[14, 15], [36, 15], [58, 15], [14, 27], [36, 27], [58, 27]];               // 6 plants in a bed
const GARDEN_THINGS = [["coop", 448, 344], ["trough", 530, 250], ["pump", 361, 264], ["scarecrow", 184, 388], ["barrow", 361, 336]]
  .map(([kind, x, y]) => ({ kind, x, y }));
const APPLE_TREE_X = [428, 500];
const GARDEN_SEATS = { gardenSwing: { x: 335, y: 226 }, gardenPier: { x: 649, y: 326 } };
const GARDEN_WALK = { x1: 8, x2: 752, y1: 223, y2: 389 };
const CALM_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

const keepBetween = (v, low, high) => Math.max(low, Math.min(high, v));
const inPond = (x, y, more = 0) => ((x - 655) / (78 + more)) ** 2 + ((y - 341) / (25 + more * 0.5)) ** 2 < 1;

// Can't stand here? (the beds, the pond, the fence, the coop...)
function gardenSolid(x, y) {
  const art = GARDEN_ART.living.things;
  return x < GARDEN_WALK.x1 || x > GARDEN_WALK.x2 || y < GARDEN_WALK.y1 || y > GARDEN_WALK.y2
    || (inPond(x, y) && !(x > 638 && x < 660 && y < 330))                                          // the pond, but not its pier
    || (x > 387 && x < 403 && (y < 264 || y > 300)) || (x > 397 && x < 427 && y < 264 && y > 240)   // the pasture's fence, with its open gate
    || BED_PLACES.some((b) => x > b.x - 2 && x < b.x + 74 && y > b.y + 2 && y < b.y + 32)
    || GARDEN_THINGS.some((t) => Math.abs(x - t.x) < art[t.kind].w / 2 && y > t.y - 13 && y < t.y + 2);
}

// Nothing in the way between two points?
function gardenClear(a, b) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 1; i < steps; i++) if (gardenSolid(a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps)) return false;
  return true;
}

// THE WAY AROUND things ("A star"): the garden is a grid of 8-pixel squares. From the start we look at the
// square that seems closest to the goal, then at its neighbors, until we get there. Returns the corners to walk to.
const ROUTE_COLS = 95, ROUTE_ROWS = 50;
const routePoint = (i) => ({ x: (i % ROUTE_COLS) * 8 + 4, y: Math.floor(i / ROUTE_COLS) * 8 + 4 });
let routeFree = null;   // which squares are free: worked out once
function nearestFree(point) {
  routeFree = routeFree || Array.from({ length: ROUTE_COLS * ROUTE_ROWS }, (_, i) => !gardenSolid(routePoint(i).x, routePoint(i).y));
  let best = 0, distance = Infinity;
  routeFree.forEach((free, i) => {
    const p = routePoint(i), d = Math.hypot(p.x - point.x, p.y - point.y);
    if (free && d < distance) { distance = d; best = i; }
  });
  return best;
}
function gardenRoute(from, to) {
  if (gardenClear(from, to)) return [to];
  const start = nearestFree(from), goal = nearestFree(to), end = routePoint(goal);
  const cost = new Map([[start, 0]]), cameFrom = new Map(), open = new Set([start]);
  while (open.size) {
    let here = -1, best = Infinity;
    for (const i of open) {
      const p = routePoint(i), guess = cost.get(i) + Math.hypot(p.x - end.x, p.y - end.y) / 8;
      if (guess < best) { best = guess; here = i; }
    }
    if (here === goal) break;
    open.delete(here);
    const col = here % ROUTE_COLS, row = Math.floor(here / ROUTE_COLS);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = col + dx, r = row + dy, next = r * ROUTE_COLS + c;
      if (c < 0 || r < 0 || c >= ROUTE_COLS || r >= ROUTE_ROWS || !routeFree[next]) continue;
      if (dx && dy && (!routeFree[row * ROUTE_COLS + c] || !routeFree[r * ROUTE_COLS + col])) continue;   // don't cut corners
      const price = cost.get(here) + (dx && dy ? 1.41 : 1);
      if (price < (cost.has(next) ? cost.get(next) : Infinity)) { cost.set(next, price); cameFrom.set(next, here); open.add(next); }
    }
  }
  if (!cost.has(goal)) return [to];
  const squares = [to];
  for (let i = goal; i !== start; i = cameFrom.get(i)) squares.unshift(routePoint(i));
  // Straight lines where we can: skip the corners we don't need
  const way = [];
  let at = from;
  for (let i = 0; i < squares.length;) {
    let j = squares.length - 1;
    while (j > i && !gardenClear(at, squares[j])) j--;
    way.push(at = squares[j]);
    i = j + 1;
  }
  return way;
}

// ---------------------------------------------------------
// The two scenes (scenes.js says what each part is)
// ---------------------------------------------------------
const GARDEN_SCENE = {
  canvas: true,                     // room.js: it draws itself (its own sky, weather and light)
  view: GARDEN_W,                   // how wide the world is here (pixel-art.js WORLD.view)
  outdoor: true,
  picture: () => "",
  objects: () => [],
  colors: () => ({}),
  hotspots: [],
  walkArea: GARDEN_WALK,
  wanderArea: { x1: 20, x2: 420, y1: 225, y2: 388 },
  route: gardenRoute,               // character.js walkTo: around the beds, not over them
  solid: gardenSolid,
  entrySpot: { x: 151, y: 229 },    // by the back door
  exitSpot: { x: 151, y: 229 },
  doorSpot: { x: 151, y: 229 },
};
SCENES.garden = { ...GARDEN_SCENE, info: () => "Your back garden", extras: (roomEl) => startGardenScene(roomEl) };
SCENES.friendGarden = { ...GARDEN_SCENE,
  info: () => "",   // the sign at the top right says whose it is
  extras: (roomEl) => { startGardenScene(roomEl); drawFriendGardenExtras(roomEl); },   // garden-friends.js
};
const inGarden = () => currentScene === "garden" || currentScene === "friendGarden";

// What the scene shows: { mine, beds, animals: { hens: mood... }, picked: [bool, bool], look, stand: [crates] or null }
function gardenView() {
  if (currentScene === "friendGarden") return friendGardenView();   // garden-friends.js (null = nothing to show)
  if (!state.garden) return null;
  return { mine: true, beds: state.garden.beds, look: myHouseLook(),
    animals: Object.fromEntries(GARDEN_ANIMALS.map((id) => [id, animalMood(id)])),
    picked: state.garden.trees.map((_, i) => treePicked(i)),
    stand: standOpen() ? myStand().crates : null };       // farm-stand.js: the crates (null = no stand yet)
}

// The scene's memory (nothing here is saved)
const gs = {
  canvas: null, g: null, running: false, last: 0,
  T: 0,                 // seconds since the page opened
  cam: 0, vw: GARDEN_W, // the part of the world on the screen
  place: "",            // whose garden: a new one = animals at their places
  jobs: [], now: null,  // your jobs (part 2)
  bits: [], rings: [],  // drops, seeds, little texts; circles on the pond
  look: {},             // per bed: how wet it looks, when its plants last grew, a patch being cleared
  herd: [], allHerd: [], chicks: [], ducks: { eat: 0, k: 0, x: 655, y: 345 },
  pets: {}, crow: null, swing: 0.04, fishIn: 4, wheel: 0,
  callIn: 5,            // seconds until an animal calls
  wave: { t: 3, asked: localStorage.getItem("porchlight-scarecrow") === "1" },   // the scarecrow (garden-life.js): t < 0 = waving
  mark: { x: 0, y: 0, t: 0 },
  back: null, backKey: "", lights: [],
};

function startGardenScene(roomEl) {
  const canvas = document.createElement("canvas");
  canvas.className = "scene-extra garden-canvas";
  canvas.width = GARDEN_W * 2;
  canvas.height = GARDEN_H * 2;
  canvas.addEventListener("click", (event) => { const p = toWorld(event); gardenTap(p.x, p.y); });   // layout.js
  roomEl.appendChild(canvas);
  gs.canvas = canvas;
  gs.g = canvas.getContext("2d");
  closeGardenBubble();
  const place = currentScene + "|" + visitingId;
  if (gs.place !== place) { gs.place = place; resetGardenLife(); }   // garden-life.js
  if (!gs.running) { gs.running = true; gs.last = performance.now(); requestAnimationFrame(gardenFrame); }
}

// scenes.js: every time you go somewhere
function leaveGardenScene() {
  gs.jobs = [];
  gs.now = null;
  gs.place = "";
  closeGardenBubble();
}

function gardenFrame(now) {
  if (!inGarden() || !gs.canvas || !gs.canvas.isConnected) { gs.running = false; return; }
  requestAnimationFrame(gardenFrame);
  if (now - gs.last < 30) return;                       // 30 times a second is enough (and kind to the battery)
  const seconds = Math.min(0.05, (now - gs.last) / 1000);
  gs.last = now;
  const view = gardenView();
  if (!view) return;
  gardenStep(seconds, view);                            // garden-life.js
  drawGarden(view);
}

// ---------------------------------------------------------
// 2. YOUR JOBS: one after the other. A job: { x, y (where to stand), state (character.js STATE_LOOKS), seconds,
//   facing, slide (walk along while doing it), check() (still needed?), tick(k) (k = 0 to 1), every, done() }
// ---------------------------------------------------------
function addGardenJobs(jobs) {
  gs.jobs.push(...jobs);
  if (!gs.now) nextGardenJob();
}

function stopGardenJobs() {
  gs.jobs = [];
  gs.now = null;
  closeGardenBubble();
}

function gardenStand() {                                // finished: stay there a while, like after walking with the keys
  setCharacterState("idle");
  waitThen(KEYS_IDLE_SECONDS, rest);
}

function nextGardenJob() {
  const job = gs.jobs.shift();
  if (!job) { gs.now = null; return gardenStand(); }
  if (job.check && !job.check()) return nextGardenJob();
  gs.now = { job, t: 0, next: 0, started: false };
  walkTo(job.x, job.y, () => {
    if (!gs.now || gs.now.job !== job) return;
    if (job.check && !job.check()) return nextGardenJob();   // it changed while we walked
    character.facing = job.facing || 1;
    setCharacterState(job.state);
    Object.assign(gs.now, { started: true, x0: character.x });
    if (job.sound) playSound(job.sound);
    if (job.stay) { gs.now = null; return waitThen(KEYS_IDLE_SECONDS * 3, rest); }   // the swing: until you tap something else
    waitThen(job.seconds, () => {
      if (!gs.now || gs.now.job !== job) return;
      gs.now = null;
      job.done();
      if (inGarden()) nextGardenJob();
    });
  });
}

// Every frame: the job's little pieces (drops, seeds), and the steps along the bed
function stepGardenJob(seconds) {
  const now = gs.now;
  if (!now && !gs.jobs.length) return;
  if (keysDown.size) return stopGardenJobs();             // you took over with the keys
  if (!now || !now.started) return;
  const { job } = now;
  if (character.state !== job.state) { gs.now = null; return; }   // something else interrupted it
  now.t += seconds;
  const k = Math.min(1, now.t / job.seconds);
  if (job.slide) { character.x = now.x0 + job.slide * k; placeCharacter(); }
  now.next -= seconds;
  if (job.tick && now.next <= 0) { now.next = job.every || 0.06; job.tick(k); }
}

const BEHIND_BED = -3;
const SEED_COLORS = { carrots: "#e0a860", wheat: "#f0d27a", strawberries: "#e9c07a", sunflowers: "#3b3230", pumpkins: "#fff0d0" };
const bedLook = (i) => (gs.look[i] = gs.look[i] || { wet: 0, grewAt: -9, age: 0, clear: 0 });
const twinkles = (x, y, n) => { for (let i = 0; i < n; i++) gardenBit({ x: x + randomBetween(4, 68), y: y + randomBetween(-6, 22), vy: -9, life: 0.9, star: true }); };

function plantJob(i, crop) {
  const b = BED_PLACES[i];
  return { x: b.x + 6, y: b.y + BEHIND_BED, state: "gardenPlant", seconds: 1.3, slide: 40, every: 0.07, sound: "rustle",
    check: () => whyCantPlant(i, crop) === "",
    tick: () => throwBit(character.x + 12, character.y - 27, character.x + randomBetween(8, 20), b.y + randomBetween(10, 28), { color: SEED_COLORS[crop], s: 2 }),
    done: () => { if (plantBed(i, crop)) playSound("pop"); } };
}

// Water falls out of the can (also for a friend's garden: garden-friends.js)
function waterJob(i, check, done) {
  const b = BED_PLACES[i];
  return { x: b.x + 6, y: b.y + BEHIND_BED, state: "gardenWater", seconds: 1.7, slide: 40, every: 0.03, sound: "water", check,
    tick: (k) => {
      bedLook(i).wet = Math.max(bedLook(i).wet, k);
      gardenBit({ x: character.x + 15 + randomBetween(-2, 3), y: character.y - 20, vx: randomBetween(4, 18), vy: randomBetween(5, 20), g: 170, life: randomBetween(0.36, 0.56), color: Math.random() > 0.4 ? "#8fd4f5" : "#d8f3ff", s: 1.5 });
    },
    done: () => { done(); twinkles(b.x, b.y, 3); } };
}
const waterMineJob = (i) => waterJob(i, () => whyCantWater(i) === "", () => waterBed(i));

function harvestJob(i) {
  const b = BED_PLACES[i];
  return { x: b.x + 10, y: b.y + BEHIND_BED, state: "gardenPick", seconds: 1.1, slide: 34, sound: "rustle",
    check: () => bedReady(state.garden.beds[i]),
    done: () => {
      const got = harvestBed(i);
      if (!got) return;
      PLANT_SPOTS.forEach(([x, y], n) => throwBit(b.x + x, b.y + y - 8, character.x, character.y - 22, { icon: got[0], s: 15, life: 0.45 + n * 0.07, top: true }));
      gainText(got);
    } };
}

function clearJob(i) {
  const b = BED_PLACES[i];
  return { x: b.x + 8, y: b.y + BEHIND_BED, state: "gardenHoe", seconds: 2.2, slide: 30, every: 0.1, sound: "rustle",
    check: () => whyCantClear(i) === "",
    tick: (k) => {
      bedLook(i).clear = k;
      throwBit(character.x + 14, b.y + 12, character.x + randomBetween(0, 34), b.y + randomBetween(14, 30), { color: Math.random() > 0.5 ? "#7d4e30" : "#6a9a42", s: 2.5, life: 0.4 });
    },
    done: () => { bedLook(i).clear = 0; if (clearBed(i)) { playSound("coin"); twinkles(b.x, b.y, 8); } } };
}

// "+6 carrots" over your head
function gainText([thing, n]) {
  gardenBit({ x: character.x, y: character.y - 54, vy: -20, life: 1.6, icon: thing, text: "+" + n, top: true });
  playSound("coin");
}

// ---------------------------------------------------------
// 3. TAPPING
// ---------------------------------------------------------
function gardenTap(x, y) {
  const view = gardenView();
  if (!view || !canMoveFreely()) return;                  // live.js
  const bubbleWasOpen = !!gardenBubble.el;
  camera.holdUntil = 0;                                   // mobile.js: you gave an order, the camera follows again
  stopGardenJobs();
  if (Math.abs(x - 151) < 17 && y > 150 && y < 222) return enterScene(currentScene === "garden" ? "room" : "visit");   // the back door
  // An animal? One that wants something wins, then the one in front
  const waits = (a) => (["gift", "hungry"].includes(view.animals[a.kind]) ? 1000 : 0);
  const animal = gs.herd.filter((a) => Math.abs(x - a.x) < a.p.w / 2 + 4 && y > a.y - a.p.h - 14 && y < a.y + 5).sort((a, b) => b.y + waits(b) - a.y - waits(a))[0];
  if (animal) return tapAnimal(view, animal.kind, animal);
  if (gs.crow.mode !== "fly" && Math.hypot(x - gs.crow.x, y - gs.crow.y + 10) < 15) return crowLeaves(true);
  if (Math.abs(x - 530) < 24 && y > 224 && y < 254) return tapAnimal(view, "hens", gs.herd.find((a) => a.kind === "hens"));   // the trough
  if (Math.abs(x - 335) < 24 && y > 134 && y < 216) return sitInGarden("gardenSwing");
  if (view.animals.ducks && Math.hypot(x - gs.ducks.x, (y - gs.ducks.y + 12) * 1.2) < 24) return tapAnimal(view, "ducks", null);
  if (x > 632 && x < 666 && y > 284 && y < 340) return sitInGarden("gardenPier");
  if (inPond(x, y)) return view.animals.ducks ? tapAnimal(view, "ducks", null) : sitInGarden("gardenPier");
  if (view.stand && Math.abs(x - STAND_PLACE.x) < 38 && y > STAND_PLACE.y - 70 && y < STAND_PLACE.y + 3) return openStandPopup();   // farm-stand.js
  const tree = APPLE_TREE_X.findIndex((q) => Math.abs(x - q) < 30 && y > 112 && y < 216);
  if (tree >= 0) return tapTree(view, tree);
  if (view.mine && x > 560 && x < 752 && y > 60 && y < 216) return openGardenPopup("animals");                       // the barn
  if (view.mine && Math.abs(x - 184) < 13 && y > 348 && y < 390) return openGardenPopup("how");                       // the scarecrow
  const bed = BED_PLACES.findIndex((b, i) => x >= b.x && x <= b.x + 72 && y >= b.y - (view.beds[i].crop ? 12 : 4) && y <= b.y + 33);
  if (bed >= 0) return view.mine ? tapBed(bed) : tapFriendBed(bed);   // garden-friends.js
  if (bubbleWasOpen || y < 170) return;                   // the tap only closed the bubble; or the sky
  // The grass: walk there
  let spot = { x: keepBetween(x, 10, GARDEN_W - 10), y: keepBetween(y, 225, 387) };
  if (gardenSolid(spot.x, spot.y)) spot = routePoint(nearestFree(spot));
  Object.assign(gs.mark, { ...spot, t: 1 });
  walkTo(spot.x, spot.y, gardenStand);
}

// The others like this one, nearest first: one tap looks after all of them
const bedDistance = (a, b) => Math.hypot(BED_PLACES[a].x - BED_PLACES[b].x, (BED_PLACES[a].y - BED_PLACES[b].y) * 1.4);
const bedsLike = (first, test) => [first, ...BED_PLACES.map((_, i) => i).filter((i) => i !== first && test(i))
  .sort((a, b) => bedDistance(first, a) - bedDistance(first, b))];

function tapBed(i) {
  const bed = state.garden.beds[i];
  if (!bed.own) return showClearBubble(i);
  if (!bed.crop) return showSeedBubble(i);
  if (bedReady(bed)) return addGardenJobs(bedsLike(i, (n) => bedReady(state.garden.beds[n])).map(harvestJob));
  if (whyCantWater(i) === "") return addGardenJobs(bedsLike(i, (n) => whyCantWater(n) === "").map(waterMineJob));
  showGrowingBubble(i);
}

function tapTree(view, i) {
  if (!view.mine) return showGardenBubble(APPLE_TREE_X[i], 190, () => "These apples are for " + escapeHtml(visitedHouse().name) + ".", 3);
  if (treePicked(i)) return showGardenBubble(APPLE_TREE_X[i], 190, () => "More apples tomorrow!", 3);
  const x = APPLE_TREE_X[i];
  addGardenJobs([{ x: x - 12, y: 225, state: "gardenPick", seconds: 1.2, sound: "rustle", check: () => !treePicked(i),
    done: () => {
      const got = pickTree(i);
      if (!got) return;
      for (let n = 0; n < got[1]; n++) throwBit(x - 14 + n * 14, 160, x - 12 + n * 12, 222, { icon: "apples", s: 13, life: 0.6 + n * 0.12, top: true });
      gainText(got);
    } }]);
}

function sitInGarden(seat) {
  addGardenJobs([{ ...GARDEN_SEATS[seat], state: seat, seconds: 1, stay: true }]);
}

// --- the animals: hungry = feed them, a gift = collect it, anything else = a bit of love ---
function tapAnimal(view, kind, animal) {
  const mood = view.animals[kind];
  if (!mood) return;
  const where = () => (kind === "ducks" ? { x: gs.ducks.x, y: gs.ducks.y, h: 16 } : { x: animal.x, y: animal.y, h: animal.p.h });
  const love = () => { const w = where(); for (let i = 0; i < 3; i++) gardenBit({ x: w.x + randomBetween(-9, 9), y: w.y - w.h - i * 4, vy: -15, life: 1 + i * 0.2, icon: "heart", s: 10, top: true }); };
  const say = (html) => { const w = where(); showGardenBubble(w.x, w.y - w.h - 4, html, 4); };
  if (!view.mine || mood === "making") {
    love();
    playSound(ANIMAL_VOICES[kind]);                        // garden-life.js
    const gift = animalGift(kind);
    if (view.mine) say(() => `${pixelIcon(gift[0])} ${gift[1]} in ${durationText((state.garden.animals[kind].ready - Date.now()) / 1000)}`);
    return;
  }
  if (mood === "gift") return addGardenJobs([collectJob(kind, animal, love)]);
  const [food, n] = animalFood(kind);
  playSound(ANIMAL_VOICES[kind]);
  if (whyCantFeed(kind)) return say(() => `Hungry! ${pixelIcon(food)} ${state.resources[food]}/${n}`);
  addGardenJobs([feedJob(kind, animal)]);
}

function collectJob(kind, animal, love) {
  const spot = kind === "ducks" ? { x: 649, y: 322 } : besideAnimal(animal).stand;
  return { ...spot, state: "gardenPick", seconds: 0.9, facing: kind !== "ducks" && animal.x < spot.x ? -1 : 1, check: () => animalMood(kind) === "gift",
    done: () => { const got = collectAnimal(kind); if (got) { love(); playSound(ANIMAL_VOICES[kind]); gainText(got); } } };
}

// Where to stand next to an animal, and where the food lands: on the side with room
function besideAnimal(a) {
  const first = a.x > 560 ? 1 : -1;
  for (const way of [first, -first]) {
    const stand = { x: keepBetween(a.x - way * 62, 424, GARDEN_W - 40), y: keepBetween(a.y + 4, 250, 382) };
    const food = { x: stand.x + way * 34, y: stand.y + 2 };
    if (!gardenSolid(stand.x, stand.y) && !inPond(food.x, food.y, 16) && food.x < GARDEN_W - 30 && food.x > 424) return { stand, food, way };
  }
  return { stand: { x: 500, y: 290 }, food: { x: 534, y: 292 }, way: 1 };
}

function feedJob(kind, animal) {
  const job = { state: "gardenFeed", seconds: 1.7, every: 0.06, sound: "rustle", check: () => whyCantFeed(kind) === "" };
  if (kind === "ducks") {
    return { ...job, x: 649, y: 322,
      tick: () => {
        const x = randomBetween(672, 694), y = randomBetween(340, 350);
        throwBit(character.x + 12, character.y - 27, x, y, { color: "#f3dfa8", s: 2, life: 0.5, lie: 3 });
        if (Math.random() < 0.3) gs.rings.push({ x, y, t: 0.5 });
      },
      done: () => { if (feedAnimal("ducks")) gs.ducks.eat = 4; } };
  }
  const { stand, food, way } = besideAnimal(animal);
  return { ...job, ...stand, facing: way,
    tick: () => throwBit(character.x + 12 * way, character.y - 27, food.x + randomBetween(-13, 13), food.y + randomBetween(-5, 6), { color: kind === "pig" && Math.random() > 0.4 ? "#e08a3a" : "#f3cf62", s: 2, life: 0.5, lie: 4 }),
    done: () => {
      if (!feedAnimal(kind)) return;
      // All of its kind come and eat
      gs.herd.filter((a) => a.kind === kind).forEach((a, n) => {
        a.want = food;
        a.tx = keepBetween(food.x + way * (a.p.w * 0.4 + [0, 4, 14][n % 3]), 424, GARDEN_W - 18);
        a.ty = keepBetween(food.y + [-4, 9, -16][n % 3], 240, 384);
        if (inPond(a.tx, a.ty, 6)) { a.tx = food.x; a.ty = food.y; }
      });
      gs.crow.treat = { x: food.x, y: food.y, at: gs.T + 6 };   // the crow wants the rest
    } };
}

// ---------------------------------------------------------
// 4. THE LITTLE BUBBLE over a bed or an animal. It goes away by itself, or with the next tap.
// ---------------------------------------------------------
const gardenBubble = { el: null, x: 0, y: 0, until: 0, html: null, bed: 0 };

function showGardenBubble(x, y, html, seconds = 9) {
  closeGardenBubble();
  const el = document.createElement("div");
  el.className = "scene-extra garden-bubble";
  el.addEventListener("click", gardenBubbleClick);
  document.getElementById("room").appendChild(el);
  Object.assign(gardenBubble, { el, x, y, html, until: gs.T + seconds });
  placeGardenBubble();
}
function closeGardenBubble() {
  if (gardenBubble.el) gardenBubble.el.remove();
  gardenBubble.el = null;
}

// Over its place, but always inside the part of the garden you see (phones)
function placeGardenBubble() {
  const el = gardenBubble.el;
  if (!el) return;
  if (gs.T > gardenBubble.until || !el.isConnected) return closeGardenBubble();
  const html = gardenBubble.html();                       // (the time left counts down)
  if (el.lastHtml !== html) { el.lastHtml = html; el.innerHTML = html; }
  const room = document.getElementById("room"), scale = room.clientWidth / GARDEN_W;
  const half = el.offsetWidth / 2 + 4, left = gs.cam * scale, right = (gs.cam + gs.vw) * scale;
  el.style.left = keepBetween(gardenBubble.x * scale, left + half, Math.max(left + half, right - half)) + "px";
  el.style.top = Math.max(el.offsetHeight + 4, gardenBubble.y * scale) + "px";
}

function gardenBubbleClick(event) {
  const button = event.target.closest("button");
  if (!button || !state.garden) return;
  gardenBubble.until = gs.T + 9;
  const i = gardenBubble.bed, data = button.dataset;
  if (data.gardenFill !== undefined) {                    // "all the empty beds": on or off
    state.garden.fill = !state.garden.fill;
    saveState();
    placeGardenBubble();
  } else if (GARDEN_CROPS.includes(data.seed)) {
    const why = whyCantPlant(i, data.seed);
    if (why) return showMessage(why);
    const beds = state.garden.fill ? bedsLike(i, (n) => state.garden.beds[n].own && !state.garden.beds[n].crop) : [i];
    closeGardenBubble();
    addGardenJobs(beds.map((n) => plantJob(n, data.seed)));
  } else if (data.gardenClear !== undefined) {
    const why = whyCantClear(i);
    if (why) return showMessage(why);
    closeGardenBubble();
    addGardenJobs([clearJob(i)]);
  } else if (data.gardenFert !== undefined && fertilizeBed(i)) {
    twinkles(BED_PLACES[i].x, BED_PLACES[i].y, 8);
    playSound("good");
    placeGardenBubble();
  }
}

function showBedBubble(i, html, seconds) {
  gardenBubble.bed = i;
  showGardenBubble(BED_PLACES[i].x + 36, BED_PLACES[i].y - 4, html, seconds);
}

function showSeedBubble(i) {
  showBedBubble(i, () => {
    const seeds = GARDEN_CROPS.map((crop) => {
      const rule = RULES.garden.crops[crop];
      return `<button data-seed="${crop}" class="${state.gold < rule.seed ? "poor" : ""}" title="${CROP_NAMES[crop]}" aria-label="${CROP_NAMES[crop]}">${pixelIcon(crop)}${crop === favoriteCrop() ? `<i class="seed-favorite">${pixelIcon("heart")}</i>` : ""}<span>${gameHoursText(rule.hours)}</span><span>${pixelIcon("gold")}${rule.seed}</span></button>`;
    }).join("");
    const empty = state.garden.beds.filter((bed) => bed.own && !bed.crop).length;
    return `<div class="garden-seeds">${seeds}</div>` + (empty > 1
      ? `<button class="garden-fill ${state.garden.fill ? "on" : ""}" data-garden-fill aria-pressed="${state.garden.fill}"><i></i>All ${empty} empty beds</button>` : "");
  }, 12);
}

function showClearBubble(i) {
  showBedBubble(i, () => `<button class="craft-button" data-garden-clear>Clear this patch</button><div class="garden-clear-cost">${costHtml(getClearCost(bedsOwned()))}</div>`);
}

function showGrowingBubble(i) {
  showBedBubble(i, () => {
    const bed = state.garden.beds[i];
    if (!bed.crop || bedReady(bed)) return "Ready!";
    const lines = [`<b>${CROP_NAMES[bed.crop]}</b> · ${durationText((bed.ready - Date.now()) / 1000)}`];
    if (bed.same) lines.push(`<span class="small">${percent(bed.same * RULES.garden.sameBonus)} faster: the same crop nearby</span>`);
    if (bed.help) lines.push(`<span class="small">${escapeHtml(bed.help)} watered it too</span>`);
    if (bed.fert) lines.push(`<span class="small">It has fertilizer</span>`);
    else if (state.resources.fertilizer > 0) lines.push(`<button class="craft-button" data-garden-fert>${pixelIcon("fertilizer")} Half the time (${state.resources.fertilizer})</button>`);
    return lines.map((line) => `<div>${line}</div>`).join("");
  }, 6);
}
