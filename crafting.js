// =========================================================
// CRAFTING
// Build furniture with gold + resources + a trait level + time.
// The costs and requirements are RULES (game-rules.js).
// This file has the logic, and how each new furniture LOOKS.
//
// SECURITY NOTE: the browser checks the costs and takes the
// resources. Later the server must do it, or players could
// edit their save and craft for free.
// =========================================================

// Where each crafted furniture first appears in the room (world pixels,
// top-left corner of its picture), and the colors it's drawn with.
// After that, you can move it with "Edit layout" (layout.js).
// Small things (mug, cactus...) go on a free spot of a desk or table.
const FURNITURE_LOOKS = {
  bed:          { x: 130, y: 88,  colors: { frame: "#7a4b2a", blanket: "#457b9d", pillow: "#ffffff" } },
  chair:        { x: 48,  y: 280, colors: { wood: "#8d5a35", seat: "#e9c46a" } },
  sofa:         { x: 440, y: 296, colors: { fabric: "#6d597a" } },
  beanbag:      { x: 200, y: 300, colors: { fabric: "#e76f51" } },
  desk:         { x: 464, y: 80,  colors: { wood: "#9c6b3f", computer: "#3a3f4b", screen: "#3a7bd5" } },
  nightstand:   { x: 118, y: 120, colors: { wood: "#9c6b3f" } },
  coffeeTable:  { x: 460, y: 250, colors: { wood: "#7a4b2a" } },
  bookshelf:    { x: 580, y: 40,  colors: { wood: "#8d5a35" } },
  wardrobe:     { x: 160, y: 32,  colors: { wood: "#a0522d" } },
  fridge:       { x: 228, y: 64,  colors: { body: "#e8eef2" } },
  mug:          { x: 300, y: 200, colors: { cup: "#e63946" } },
  lamp:         { x: 92,  y: 256, colors: { shade: "#f4a261", metal: "#4a4a4a" } },
  window:       { x: 40,  y: 16,  colors: { frame: "#f4f1ea", glass: "#8fd3ff", sun: "#ffd93d", curtain: "#e07a5f" } },
  poster:       { x: 470, y: 24,  colors: { paper: "#264653", art: "#e9c46a" } },
  clock:        { x: 372, y: 40,  colors: { frame: "#6d4c33" } },
  painting:     { x: 520, y: 28,  colors: { frame: "#d4a017", sky: "#8fd0f2" } },
  tv:           { x: 132, y: 24,  colors: { frame: "#2b2b2b", screen: "#2b2d42" } },
  arcade:       { x: 596, y: 160, colors: { cabinet: "#6a4c93" } },
  recordPlayer: { x: 320, y: 200, colors: { case: "#8a5d36" } },
  guitar:       { x: 560, y: 300, colors: { body: "#d4823b" } },
  piano:        { x: 160, y: 300, colors: { wood: "#2b2d42" } },
  easel:        { x: 520, y: 180, colors: { wood: "#b5824f", canvas: "#f4f1ea" } },
  weights:      { x: 60,  y: 350, colors: { metal: "#4a4a4a", plates: "#e63946" } },
  yogaMat:      { x: 300, y: 340, colors: { mat: "#9b5de5" } },
  ball:         { x: 360, y: 336, colors: { color: "#e63946" } },
  plant:        { x: 590, y: 330, colors: { pot: "#e9e3d5", leaves: "#3f8f3a" } },
  cactus:       { x: 340, y: 200, colors: { pot: "#c0663f", plant: "#4c9a4c" } },
  fishbowl:     { x: 360, y: 200, colors: { water: "#7fd3f0", fish: "#ff9f1c" } },
  carpet:       { x: 240, y: 224, colors: { rug: "#ff7eb6", dots: "#ffe066" } },
  rug:          { x: 400, y: 300, colors: { color1: "#2a9d8f", color2: "#f4f1ea" } },
  // New furniture (2026-12-12). Wall things: y 10-70. Floor things: their bottom between 130 and 356.
  armchair:       { x: 300, y: 280, colors: { fabric: "#b5838d" } },
  rockingChair:   { x: 250, y: 250, colors: { wood: "#8d5a35", cushion: "#e76f51" } },
  floorCushion:   { x: 260, y: 320, colors: { color1: "#f4a261", color2: "#2a9d8f" } },
  hangingChair:   { x: 24,  y: 200, colors: { basket: "#c9a46b", cushion: "#f4f1ea" } },
  diningTable:    { x: 300, y: 220, colors: { wood: "#8d5a35", cloth: "#e9c46a" } },
  dresser:        { x: 240, y: 90,  colors: { wood: "#b07d4f" } },
  toyChest:       { x: 380, y: 300, colors: { wood: "#c58b4e", band: "#e63946" } },
  sideTable:      { x: 360, y: 260, colors: { wood: "#9c6b3f" } },
  stove:          { x: 300, y: 70,  colors: { body: "#e8eef2", pot: "#c0392b" } },
  kitchenCounter: { x: 350, y: 76,  colors: { wood: "#9c6b3f", top: "#d9d4c7" } },
  teapot:         { x: 310, y: 200, colors: { pot: "#2a9d8f" } },
  fruitBowl:      { x: 320, y: 200, colors: {} },
  breadBasket:    { x: 330, y: 200, colors: {} },
  candles:        { x: 300, y: 196, colors: { wax: "#f4f1ea" } },
  fairyLights:    { x: 260, y: 70,   colors: { warm: true } },
  lavaLamp:       { x: 330, y: 194, colors: { liquid: "#ff7eb6", blob: "#ffd166" } },
  lantern:        { x: 340, y: 196, colors: { metal: "#3d3d3d" } },
  fireplace:      { x: 170, y: 52,  colors: { stone: "#b5a593" } },
  mirror:         { x: 200, y: 44,  colors: { frame: "#d4a017" } },
  wallShelf:      { x: 420, y: 56,  colors: { wood: "#8d5a35" } },
  photoFrames:    { x: 160, y: 40,  colors: { frame: "#4a3428" } },
  cuckooClock:    { x: 300, y: 40,  colors: { wood: "#7a4b2a" } },
  worldMap:       { x: 400, y: 40,  colors: { frame: "#6d4c33" } },
  roundRug:       { x: 260, y: 250, colors: { color1: "#e9c46a", color2: "#e76f51" } },
  sheepskin:      { x: 300, y: 300, colors: { fur: "#f4f1ea" } },
  blanketLadder:  { x: 220, y: 70,  colors: { wood: "#b5824f", blanket1: "#e76f51", blanket2: "#457b9d" } },
  drumKit:        { x: 480, y: 280, colors: { drum: "#c0392b" } },
  gameConsole:    { x: 320, y: 204, colors: { body: "#2b2d42" } },
  jukebox:        { x: 560, y: 90,  colors: { wood: "#8a3b2a" } },
  speakers:       { x: 520, y: 120, colors: { wood: "#4a3428" } },
  sewingMachine:  { x: 310, y: 200, colors: { body: "#f4f1ea" } },
  potteryWheel:   { x: 420, y: 300, colors: { body: "#6d6875" } },
  telescope:      { x: 40,  y: 150, colors: { tube: "#3d5a80" } },
  globe:          { x: 320, y: 196, colors: { wood: "#8d5a35" } },
  typewriter:     { x: 310, y: 204, colors: { body: "#2a9d8f" } },
  chessTable:     { x: 400, y: 250, colors: { wood: "#7a4b2a" } },
  punchingBag:    { x: 600, y: 240, colors: { bag: "#c0392b" } },
  treadmill:      { x: 500, y: 290, colors: { body: "#3d3d3d" } },
  hangingPlant:   { x: 150, y: 40,  colors: { pot: "#e9e3d5", leaves: "#4c9a4c" } },
  bonsai:         { x: 330, y: 200, colors: { pot: "#3d5a80", leaves: "#4c9a4c" } },
  monstera:       { x: 560, y: 240, colors: { pot: "#e9e3d5", leaves: "#2d7a3a" } },
  terrarium:      { x: 340, y: 200, colors: {} },
  catTree:        { x: 590, y: 200, colors: { carpet: "#a8a29e" } },
  petBed:         { x: 200, y: 330, colors: { bed: "#457b9d" } },
  birdcage:       { x: 30,  y: 230, colors: { metal: "#d4a017" } },
  // Event items (seasons.js, sprites-events.js): from Quests › Events during holidays
  jackOLantern: { x: 250, y: 330, colors: { pumpkin: "#f77f00" } },
  ghostPlush:   { x: 220, y: 320, colors: { sheet: "#f4f1ea", cheeks: "#ffb3c6" } },
  spookyCandles: { x: 330, y: 196, colors: { wax: "#e9e3d5" } },
  goldenPumpkin: { x: 350, y: 198, colors: { gold: "#e8b923" } },
  xmasTree:     { x: 20,  y: 140, colors: { leaves: "#2d6a4f" } },
  giftPile:     { x: 70,  y: 214, colors: { paper1: "#e63946", paper2: "#2a9d8f" } },
  stocking:     { x: 200, y: 60,  colors: { sock: "#d62828" } },
  snowGlobe:    { x: 340, y: 198, colors: { base: "#8d5a35" } },
  discoBall:    { x: 300, y: 10,  colors: { mirror: "#c0c8d0" } },
  balloons:     { x: 560, y: 220, colors: { color1: "#e63946", color2: "#4ea8de" } },
  midnightClock: { x: 340, y: 40, colors: { gold: "#d4a017" } },
  // Farmhouse: made only with crops (sprites-furniture-farm.js)
  wheatWreath:     { x: 300, y: 36,  colors: { ribbon: "#c8433a" } },
  harvestGarland:  { x: 240, y: 22,  colors: {} },
  sunflowerMirror: { x: 250, y: 40,  colors: {} },
  dryingRack:      { x: 420, y: 40,  colors: {} },
  strawberryRug:   { x: 300, y: 250, colors: {} },
  strawRug:        { x: 280, y: 250, colors: { band: "#c8433a" } },
  sunflowerVase:   { x: 340, y: 190, colors: { pot: "#b98350" } },
  appleBasket:     { x: 330, y: 200, colors: {} },
  jamJars:         { x: 350, y: 204, colors: {} },
  eggBasket:       { x: 320, y: 200, colors: {} },
  pumpkinLamp:     { x: 360, y: 198, colors: {} },
  haySofa:         { x: 420, y: 280, colors: { cushion1: "#c8433a", cushion2: "#4e8a5c", blanket: "#4f7fae" } },
  pumpkinPouf:     { x: 360, y: 300, colors: {} },
  harvestTable:    { x: 300, y: 220, colors: { cloth: "#c8433a" } },
  farmBed:         { x: 460, y: 140, colors: { quilt: "#e0525a" } },
  sunflowerLamp:   { x: 560, y: 180, colors: {} },
  pottedApple:     { x: 560, y: 220, colors: {} },
  preserveShelf:   { x: 400, y: 70,  colors: {} },
  henNest:         { x: 240, y: 300, colors: { feathers: "#f4e3c4" } },
  carrotPlush:     { x: 300, y: 290, colors: {} },
};

// The furniture you start with. They're never removed by the dev panel's "Remove all".
const STARTING_FURNITURE = ["window1", "carpet1", "desk1", "bed1"];

// Is the room you're in full? (RULES.room.maxFurniture pieces, all kinds together.
// Each room of your house has its own space: house.js)
function roomIsFull() {
  return homeRoom().objects.length >= RULES.room.maxFurniture;   // (then store something: furniture-storage.js)
}

// How many of this furniture are in the room you're in (for a new piece's id: ownedCount is for the player)
function countFurniture(recipeId) {
  return homeRoom().objects.filter((item) => item.type === recipeId).length;
}

// How much of something you have: "gold" or a resource name.
function amountOwned(thing) {
  return thing === "gold" ? state.gold : state.resources[thing];
}

// How many of this thing you own: every room + the yard (house.js) + the storage (furniture-storage.js)
function ownedCount(type) {
  return [...allRoomObjects(), ...state.yard.objects, ...state.stored].filter((item) => item.type === type).length;
}

// Does it produce something at home? (then each copy costs more: RULES.crafting.copyCost)
function isProducer(type) {
  return Object.hasOwn(RULES.home.production, type);
}

// Your level in a recipe's trait (0 if it needs none)
function recipeTraitLevel(recipeId) {
  const trait = RULES.crafting.recipes[recipeId].trait;
  return trait ? getLevel(state.traits[trait]) : 0;
}

// What crafting it costs YOU now: fewer materials with a high trait level,
// more for every copy you own of a thing that produces (game-rules.js: getCraftCost)
function craftCost(recipeId) {
  return getCraftCost(RULES.crafting.recipes[recipeId].cost, recipeTraitLevel(recipeId), ownedCount(recipeId), isProducer(recipeId));
}

// Says why you can't craft something, or returns "" if you can.
function whyCantCraft(recipeId) {
  const recipe = RULES.crafting.recipes[recipeId];

  if (recipe.event) return "Only from Quests › Events";   // seasons.js: event items aren't crafted
  if (recipe.harvest && !isUnlocked("garden")) return "Opens with your back garden";   // unlocks.js
  if (roomIsFull()) return "Room is full";
  if (state.activity) return "Busy: " + activityLabel(state.activity);   // activities.js

  if (!hasBlueprint(recipeId)) return "Needs its blueprint";   // blueprints.js

  if (recipe.trait && getLevel(state.traits[recipe.trait]) < recipe.level) {
    return "Needs " + getTrait(recipe.trait).name + " Lv " + recipe.level;
  }

  return whatIsMissing(craftCost(recipeId));   // empty text = nothing stops you
}

// Can you pay { gold: 500, carrots: 30 }? "" = yes, or "Needs 12 more carrots"
function whatIsMissing(cost) {
  for (const thing in cost) {
    const missing = cost[thing] - amountOwned(thing);
    if (missing > 0) return "Needs " + missing + " more " + thingName(thing);   // "oak" -> "oak planks"
  }
  return "";
}
function payCost(cost) {
  for (const thing in cost) thing === "gold" ? addGold(-cost[thing]) : addResource(thing, -cost[thing]);
}

// Starts crafting: pay the cost, then start the timer.
function startCraft(recipeId) {
  if (!Object.hasOwn(RULES.crafting.recipes, recipeId)) return;   // only real recipes (see below)
  const recipe = RULES.crafting.recipes[recipeId];
  if (whyCantCraft(recipeId) !== "") return;
  track("craft:" + recipeId);   // metrics.js

  // Pay. Negative numbers remove gold / resources. A blueprint is used up too.
  const cost = craftCost(recipeId);
  for (const thing in cost) {
    if (thing === "gold") addGold(-cost[thing]);
    else addResource(thing, -cost[thing]);
  }
  const usedBlueprint = !!blueprintPlace(recipeId) && blueprintCopies(recipeId) > 0;
  useBlueprint(recipeId);   // blueprints.js
  updateHud();

  // "paid" and "usedBlueprint": what you get back if you stop it (activities.js stopActivity)
  startActivity({ type: "craft", recipe: recipeId, hours: craftHours(recipeId), paid: cost, usedBlueprint });
}

// How long a craft takes: faster with your trait level (game-rules.js: getCraftHours)
// and the Music room set (home.js). e.g. 4 hours, level 2 (-10%) / 1.1 = 3.27 hours
function craftHours(recipeId) {
  const hours = getCraftHours(RULES.crafting.recipes[recipeId].hours, recipeTraitLevel(recipeId));
  return Math.round((hours / homeEffect("craft")) * 100) / 100;
}

// Puts a new furniture in the room you're in (when crafting ends, or from the dev panel).
// (2026-12-13: it also goes on the "to place" list: you choose its spot in edit mode, below)
// askWhere = false: it just takes a free spot. (2026-12-18: during Ana's first day only her first
// gift asks; "let's only teach the user how to move an object one time".)
// This room is full (you walked into another room while crafting, or it's a gift)? Then another room with
// space, or else the storage: a piece you paid for is never lost (before 2026-12-28 it was).
// Returns where it is: a room's id, or "storage".
function placeFurniture(recipeId, askWhere = !tutorialActive()) {
  if (!Object.hasOwn(RULES.crafting.recipes, recipeId)) return null;
  if (roomIsFull()) {
    const here = currentRoomId;
    const other = builtRooms().find((id) => roomData(id).objects.length < RULES.room.maxFurniture);   // house.js
    if (!other) {
      state.stored.push(createFurnitureItem(recipeId));   // furniture-storage.js
      saveState();
      return "storage";
    }
    currentRoomId = other;                                // createFurnitureItem looks at this room
    try { return placeFurniture(recipeId, askWhere); } finally { currentRoomId = here; drawRoom(); }
  }

  const item = createFurnitureItem(recipeId);
  if (recipeId === "window") applyWindowLook(item, roomLook(homeRoom()));   // room-styles.js
  homeRoom().objects.push(item);
  if (askWhere) state.toPlace.push(item.id);
  sparkleNext = item.id;   // juice.js: it twinkles when you see it
  saveState();
  drawRoom();
  return currentRoomId;
}

// Where a new piece went when the room you're in was full
function placedElsewhereText(place) {
  return place === "storage" ? "Your rooms are full: it's in your storage (My Home › Furniture)."
    : "This room is full: it's in another room (" + RULES.house.rooms[place].name + ").";
}

// ---------------------------------------------------------
// PLACE IT YOURSELF (playtest 2b, 2026-12-13): "instead of the furniture
// appearing somewhere, put me in edit mode so I can place it before saving".
// A new piece (crafted, a gift, bought) goes into the room right away (so it's
// never lost) AND on state.toPlace. When you're in that room with nothing else
// open, edit mode opens by itself: the new pieces glow, the newest one is picked
// (its ↔ button shows), and a banner says what to do. The ✓ button saves and
// empties the list (layout.js).
// ---------------------------------------------------------
const PLACE_BLOCKERS = ["phone", "popup", "computer-popup", "minigame-popup", "shelter-popup", "report-popup",
  "event-popup", "speed-popup", "merchant-popup", "talk-popup", "cook-popup", "row-popup", "park-popup", "bag-panel"];

// The things in the scene you're in: your room's furniture, or your yard's decorations
// (playtest 2c: yard decorations are placed in edit mode too)
function placeableHere() {
  if (currentScene === "yard") return state.yard.objects;
  return currentScene === "room" ? homeRoom().objects : [];
}

// The new pieces waiting in the room (or yard) you're in (ids that still exist)
function piecesToPlace() {
  const here = new Set(placeableHere().map((item) => item.id));
  return state.toPlace.filter((id) => here.has(id));
}

// Is something new waiting in the YARD? (Ana's "place it" step leads you there)
function yardPiecesToPlace() {
  return state.toPlace.some((id) => state.yard.objects.some((item) => item.id === id));
}

function anyWindowOpen() {
  return PLACE_BLOCKERS.some((id) => { const el = document.getElementById(id); return el && !el.hidden; });
}

// Did you drag a new piece since edit mode opened for it? (Ana points at the piece until you do,
// then at the ✓: tutorial.js placeStep. layout.js sets it.)
let placeDragged = false;

// Opens edit mode for the new pieces
function startPlacing() {
  const pieces = piecesToPlace();
  if (!pieces.length || editingLayout || (currentScene !== "room" && currentScene !== "yard")) return;
  placeDragged = false;
  colorBarFolded = true;                  // layout.js: see the room, not the colors
  toggleEditLayout();
  pickedId = pieces[pieces.length - 1];   // the newest is picked: its ↔ shows
  cameraShowPiece(pickedId);              // mobile.js: on a phone, go and look at it
  drawRoom();
  drawColorBar();
}

// main.js, every second: something to place, and a good moment?
// (During Ana's tutorial, only her "place it" step opens it: step.place)
function placeTick() {
  if (!state.toPlace.length) return;
  const all = new Set([...allRoomObjects(), ...state.yard.objects].map((item) => item.id));   // house.js: every room
  state.toPlace = state.toPlace.filter((id) => all.has(id));      // forget pieces that are gone
  if ((currentScene !== "room" && currentScene !== "yard") || editingLayout || anyWindowOpen()) return;
  const step = tutorialStep();   // tutorial.js
  if (step && !step.place) return;
  startPlacing();
}

// The banner on top of the edit bar: "New: Band poster. Drag it..."
function placingBannerHtml() {
  const pieces = piecesToPlace();
  if (!pieces.length || !editHelpOn()) return "";   // layout.js: you know how it works (the new pieces glow)
  const names = pieces.map((id) => placeableHere().find((item) => item.id === id).name);
  return `<div class="place-banner">✨ <b>New: ${names.join(", ")}</b><br>
    Drag ${pieces.length > 1 ? "them" : "it"} where you like (↔ turns it around), then press ✓ to save.</div>`;
}

// A free place for a new piece: its default spot if nothing is there, else the closest free
// spot (wall things stay on the wall). Never under the buttons at the bottom of the screen.
function findFreeSpot(sprite, looks) {
  // (while an old save is being upgraded, there's no room yet: then any default spot is fine)
  const ready = typeof state !== "undefined" && state && state.room && state.extraRooms;
  const others = ready ? homeRoom().objects.filter((o) => FURNITURE_SPRITES[o.type]) : [];
  const sameLayer = (o) => {
    const s = FURNITURE_SPRITES[o.type];
    return !!s.wall === !!sprite.wall && !!s.flat === !!sprite.flat && !s.small;
  };
  const free = (x, y) => {
    if (x < 4 || x + sprite.w > WORLD.width - 4) return false;
    if (!sprite.wall && y + sprite.h > 356) return false;                // the bottom: buttons and chat
    if (!sprite.wall && x < 180 && y + sprite.h > 320) return false;     // the room bar, phone and tool buttons
    return !others.filter(sameLayer).some((o) => {
      const s = FURNITURE_SPRITES[o.type];
      return x < o.x + s.w && x + sprite.w > o.x && y < o.y + s.h && y + sprite.h > o.y;   // rectangles overlap?
    });
  };
  if (free(looks.x, looks.y)) return { x: looks.x, y: looks.y };
  // Try spots around the default one, closest first
  const spots = [];
  const ys = sprite.wall ? [looks.y] : [];
  if (!sprite.wall) for (let y = 130; y + sprite.h <= 356; y += 8) ys.push(y);
  for (const y of ys) for (let x = 4; x + sprite.w <= WORLD.width - 4; x += 8) spots.push({ x, y });
  spots.sort((a, b) => Math.hypot(a.x - looks.x, a.y - looks.y) - Math.hypot(b.x - looks.x, b.y - looks.y));
  return spots.find((spot) => free(spot.x, spot.y)) || { x: looks.x, y: looks.y };   // full room: the default spot
}

// A new furniture item, in its default place, with its default colors.
function createFurnitureItem(recipeId) {
  const looks = FURNITURE_LOOKS[recipeId];
  const sprite = FURNITURE_SPRITES[recipeId];
  const count = countFurniture(recipeId);

  // Small things try to find a free spot on a desk or table first.
  // Others go to their default place, a bit to the right for each copy.
  // Others go to their default place, or the nearest FREE spot (F7: the playtest saw a
  // Christmas tree land on the bed, and dumbbells hide behind the buttons).
  let place = sprite.small ? findTableSpot(sprite) : null;
  if (!place) place = findFreeSpot(sprite, looks);

  return {
    id: recipeId + "-" + Date.now() + "-" + count,   // unique, e.g. "chair-1765390000000-0"
    name: RULES.crafting.recipes[recipeId].name,
    type: recipeId,
    x: place.x,
    y: place.y,
    colors: { ...looks.colors },
  };
}
// (A new window gets the room's window shape and curtains: placeFurniture calls applyWindowLook.)

// Finds a free spot on top of a desk or table for a small thing, or null.
function findTableSpot(sprite) {
  for (const table of homeRoom().objects) {
    const surface = FURNITURE_SPRITES[table.type].surface;
    if (!surface) continue;
    const tableW = FURNITURE_SPRITES[table.type].w;
    const feetY = table.y + Math.round((surface.y1 + surface.y2) / 2);   // middle of the table top
    for (let x = table.x + 4; x + sprite.w <= table.x + tableW - 4; x += 6) {
      const taken = homeRoom().objects.some((other) =>
        FURNITURE_SPRITES[other.type].small &&
        Math.abs(other.x - x) < sprite.w + 2 &&
        Math.abs(other.y + FURNITURE_SPRITES[other.type].h - feetY) < 6);
      if (!taken) return { x: x, y: feetY - sprite.h };
    }
  }
  return null;
}

// Is a small thing on a desk or table? Returns that table, or null.
// (room.js uses it so the thing is drawn ON the table, not behind it)
// Anywhere over the table's picture counts (2026-12-23): only the narrow table top did before, so a lantern
// dropped a little too high or too low on the desk was drawn behind it. putOnTable() then moves its feet.
function tableUnder(item, objects = sceneObjects()) {
  const sprite = FURNITURE_SPRITES[item.type];
  if (!sprite.small) return null;
  const feetX = item.x + sprite.w / 2;
  const feetY = item.y + sprite.h;
  const bottom = (table) => table.y + FURNITURE_SPRITES[table.type].h;
  return objects.filter((table) => FURNITURE_SPRITES[table.type].surface
    && feetX > table.x && feetX < table.x + FURNITURE_SPRITES[table.type].w && feetY > table.y && feetY < bottom(table) - 2)
    .sort((a, b) => bottom(b) - bottom(a))[0] || null;   // two tables there: the one in front
}

// Puts a small thing's feet on the top of the table it's over (nothing changes when there's no table).
// layout.js: while you drag it. setupTables: pieces that were already stuck behind a desk.
function putOnTable(item, objects) {
  const table = tableUnder(item, objects);
  if (!table) return;
  const { surface } = FURNITURE_SPRITES[table.type], h = FURNITURE_SPRITES[item.type].h;
  item.y = Math.max(table.y + surface.y1 + 2, Math.min(table.y + surface.y2, item.y + h)) - h;
}

// main.js calls this once, when the rooms are ready
function setupTables() {
  for (const { objects } of [state.room, ...Object.values(state.extraRooms)]) objects.forEach((item) => putOnTable(item, objects));
}

// Removes all crafted furniture (dev panel, for testing). The starting furniture stays.
function removeCraftedFurniture() {
  state.room.objects = state.room.objects.filter((item) => STARTING_FURNITURE.includes(item.id));
  for (const room of Object.values(state.extraRooms)) room.objects = room.objects.filter((item) => item.id.startsWith("window-"));   // house.js
  saveState();
  drawRoom();
}

// ---------------------------------------------------------
// "WHAT AM I MISSING?" (playtest 2: "getting materials isn't intuitive")
// Under a furniture you can't craft: what's missing, and a button to WHERE you get it.
// ---------------------------------------------------------

// The trip place (a gathering trait id) where you find this thing, or null.
// Common materials: the place that gives them. Special and rare ones: that place's trips.
function placeForThing(thing) {
  for (const [traitId, place] of Object.entries(RULES.gathering.places)) {
    if (Object.hasOwn(place.gives, thing)) return traitId;
    if (RULES.special.materials[traitId].id === thing) return traitId;
    if (RULES.special.rare.materials[traitId] && RULES.special.rare.materials[traitId].id === thing) return traitId;
  }
  return null;
}

// One "go get it" button: { text, data } -> the click handler below knows what to open
function getButton(text, data) {
  return `<button class="link-button get-help" ${data}>${text}</button>`;
}

// The help under a recipe: "Missing: 12 wood, 3 oak planks" + up to 3 buttons. "" if nothing is missing.
function missingHelpHtml(recipeId) {
  const recipe = RULES.crafting.recipes[recipeId];
  if (recipe.event) return "";   // event items come from Quests › Events
  const missing = [], buttons = [];
  if (recipe.harvest && isUnlocked("garden")) buttons.push(getButton(pixelIcon("carrots") + " Go to your back garden", "data-get-garden"));
  if (recipe.trait && getLevel(state.traits[recipe.trait]) < recipe.level) {
    const trait = getTrait(recipe.trait);
    missing.push(trait.name + " Lv " + recipe.level);
    buttons.push(isGatheringTrait(recipe.trait)
      ? getButton("🚌 Train " + trait.name + " on trips to " + placeName(recipe.trait), `data-get-place="${recipe.trait}"`)
      : getButton("📚 Study " + trait.name + " at your computer", `data-get-study="${recipe.trait}"`));
  }
  if (!hasBlueprint(recipeId)) {
    const place = blueprintPlace(recipeId);
    missing.push("its blueprint");
    buttons.push(getButton("📘 Find the blueprint on trips to " + placeName(place), `data-get-place="${place}"`));
  }
  const cost = craftCost(recipeId);
  for (const thing in cost) {
    const short = cost[thing] - amountOwned(thing);
    if (short <= 0) continue;
    missing.push(short + " " + (thing === "gold" ? "gold" : thingName(thing)));
    const place = thing === "gold" ? null : placeForThing(thing);
    if (thing === "gold") buttons.push(getButton("💼 Earn gold at your computer", `data-get-work`));
    else if (place) buttons.push(getButton("🚌 Get " + thingName(thing) + " at " + placeName(place), `data-get-place="${place}"`));
  }
  if (!missing.length) return "";
  const unique = [...new Set(buttons)].slice(0, 3);
  return `<div class="missing-help"><span class="small">Missing: <b>${missing.join(", ")}</b></span>${unique.join("")}</div>`;
}

// The buttons: close the phone and open the right place (one listener for the whole page)
function setupMissingHelp() {
  document.addEventListener("click", (event) => {
    const place = event.target.closest("[data-get-place]");
    const study = event.target.closest("[data-get-study]");
    const work = event.target.closest("[data-get-work]");
    if (event.target.closest("[data-get-garden]")) return goToGarden();   // garden.js
    if (!place && !study && !work) return;
    closePhoneIfOpen();   // help-jobs.js
    if (place) {
      openOutside();                                    // outside.js: the bus stop menu...
      if (!state.activity) { gatherTraitId = place.dataset.getPlace; refreshOutside(); }   // ...on that place
    }
    if (study) { studyTraitId = study.dataset.getStudy; openComputer("study"); }   // computer.js
    if (work) openComputer("work");
  });
}
