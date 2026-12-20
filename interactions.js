// =========================================================
// FURNITURE INTERACTIONS
// What happens to the FURNITURE when the character uses it:
// the lamp switches, the ball rolls, the TV turns on...
//
// Each interaction can have:
//   start(item)  -> runs when the character starts using it
//   end(item)    -> runs when the character stops (even if interrupted)
//   seconds      -> a fixed duration (otherwise a random one)
//   weight       -> how often the character picks it ON ITS OWN.
//                   Default 1 (the starting furniture). 2 = twice as
//                   often, 0.5 = half as often. Clicking always works.
// =========================================================

const INTERACTIONS = {
  // New furniture is exciting: weight 2, so it's used more than the old ones
  readOnChair: { weight: 2 },
  sitOnSofa: { weight: 2 },

  watchTV: {
    weight: 2,
    start: (item) => setTvOn(item, true),
    end: (item) => setTvOn(item, false),
  },

  useLamp: {
    weight: 0.5,          // turns the lamp on/off only "sometimes"
    seconds: 2,
    start: toggleLamp,
  },

  kickBall: {
    weight: 2,
    seconds: 1.5,
    start: kickBall,
  },

  // New room furniture
  drinkCoffee:   { seconds: 5, start: (item) => hideFurniture(item, true), end: (item) => hideFurniture(item, false) },
  browseBooks:   { },
  changeClothes: { weight: 0.5, seconds: 3 },
  // The guitar leaves its stand while you play it (it's in your hands: sprites-actions.js)
  playGuitar:    { weight: 1.5, start: (item) => hideFurniture(item, true), end: (item) => hideFurniture(item, false) },
  playPiano:     { weight: 1.5 },
  paint:         { },
  playArcade: {
    weight: 1.5,
    start: (item) => setScreenOn(item, true),   // the screen blinks, like the TV
    end: (item) => setScreenOn(item, false),
  },
  liftWeights:   { },
  doYoga:        { },
  sitOnBeanbag:  { weight: 1.5 },
  feedFish:      { weight: 0.5, seconds: 3 },
  playMusic: {
    start: (item) => showFurnitureVariant(item, "on"),      // notes float out
    end: (item) => showFurnitureVariant(item, "normal"),
  },
  grabSnack: {
    seconds: 3,
    start: (item) => showFurnitureVariant(item, "open"),    // the door opens
    end: (item) => showFurnitureVariant(item, "normal"),
  },

  // Yard
  checkMail: { weight: 0.5, seconds: 3 },
  waterPlants: { weight: 1.5, seconds: 4 },
  sitUnderTree: { weight: 1 },
  sitOnBench: { },
  grillFood: {
    start: (item) => showFurnitureVariant(item, "on"),      // smoke!
    end: (item) => showFurnitureVariant(item, "normal"),
  },
  watchBirds: { },
  petDog: { weight: 1.5, seconds: 4 },

  // More furniture actions (2026-12-12)
  playDrums:    { weight: 1.5 },
  runTreadmill: { },
  punchBag:     { seconds: 5 },
  makePottery:  { },
  warmUp:       { start: (item) => { if (!item.on) toggleLamp(item); } },   // lights the fire if it's out
  eatMeal:      { seconds: 6 },
  playChess:    { },
  dance:        { weight: 1.5 },
  stargaze:     { },
  spinGlobe:    { seconds: 3 },
  typeLetter:   { },
  petCat:       { seconds: 4 },
  playWithToys: { seconds: 4 },
  decorateTree: { seconds: 5 },
  shakeGift:    { seconds: 3 },
  shakeGlobe:   { seconds: 4 },
  hugPlush:     { seconds: 4 },
  admire:       { weight: 0.5, seconds: 3 },
  lookAtPhotos: { weight: 0.5, seconds: 4 },
  listenClock:  { weight: 0.5, seconds: 3 },
};

// Where the character's FEET go to use each kind of furniture, and what
// it does there. Measured FROM the furniture's top-left corner (dx, dy),
// so the spot moves with the furniture. No entry = can't be used (carpet).
const FURNITURE_SPOTS = {
  window: { dx: 48, dy: 144, action: "lookOutside" },   // on the floor, under the window
  desk:   { dx: 52, dy: 104, action: "useComputer" },   // in front of the computer
  bed:    { dx: 40, dy: 72,  action: "readInBed" },     // feet here = head on the pillow
  ball:   { dx: -16, dy: 16, action: "kickBall" },       // just left of the ball
  chair:  { dx: 18, dy: 48, action: "readOnChair" },    // sitting on the seat
  lamp:   { dx: 32, dy: 84, action: "useLamp" },       // just right of the lamp
  sofa:   { dx: 56, dy: 56, action: "sitOnSofa" },     // middle of the seat
  tv:     { dx: 40, dy: 180, action: "watchTV" },       // on the floor, under the TV
  // In the yard
  mailbox: { dx: 12, dy: 52, action: "checkMail" },     // right in front of it
  flowers: { dx: -10, dy: 22, action: "waterPlants" },  // just left of the flowers
  bush:    { dx: -10, dy: 32, action: "waterPlants" },  // just left of the bush
  tree:    { dx: 40, dy: 120, action: "sitUnderTree" }, // in front of the trunk

  // New room furniture (small ones usually sit on a table: the
  // character stands in front of the table, a bit lower)
  mug:          { dx: 6,   dy: 40,  action: "drinkCoffee" },
  cactus:       { dx: -10, dy: 34,  action: "waterPlants" },
  plant:        { dx: -10, dy: 54,  action: "waterPlants" },
  fishbowl:     { dx: 11,  dy: 40,  action: "feedFish" },
  recordPlayer: { dx: 15,  dy: 40,  action: "playMusic" },
  bookshelf:    { dx: 28,  dy: 112, action: "browseBooks" },
  wardrobe:     { dx: 32,  dy: 124, action: "changeClothes" },
  fridge:       { dx: 20,  dy: 90,  action: "grabSnack" },
  guitar:       { dx: 36,  dy: 50,  action: "playGuitar" },   // to its right, facing it
  piano:        { dx: 40,  dy: 76,  action: "playPiano" },
  easel:        { dx: 50,  dy: 62,  action: "paint" },        // to its right, facing it
  arcade:       { dx: 20,  dy: 94,  action: "playArcade" },
  weights:      { dx: 24,  dy: 32,  action: "liftWeights" },  // just in front
  yogaMat:      { dx: 36,  dy: 20,  action: "doYoga" },       // on the mat
  beanbag:      { dx: 22,  dy: 28,  action: "sitOnBeanbag" },
  // New garden things
  roses:        { dx: -10, dy: 24,  action: "waterPlants" },
  sunflowers:   { dx: -10, dy: 44,  action: "waterPlants" },
  bench:        { dx: 32,  dy: 28,  action: "sitOnBench" },
  grill:        { dx: 44,  dy: 38,  action: "grillFood" },
  pond:         { dx: 40,  dy: 48,  action: "feedFish" },     // just below the water
  birdbath:     { dx: 40,  dy: 34,  action: "watchBirds" },
  doghouse:     { dx: 24,  dy: 62,  action: "petDog" },
  // New furniture (2026-12-12): they reuse the actions above (and their sounds)
  armchair:       { dx: 26, dy: 50,  action: "sitOnSofa" },
  rockingChair:   { dx: 20, dy: 52,  action: "readOnChair" },
  floorCushion:   { dx: 14, dy: 18,  action: "sitOnBeanbag" },
  hangingChair:   { dx: 34, dy: 80,  action: "sitOnBeanbag" },
  dresser:        { dx: 32, dy: 64,  action: "changeClothes" },
  mirror:         { dx: 16, dy: 120, action: "changeClothes" },   // on the floor, under the mirror
  stove:          { dx: 24, dy: 80,  action: "grillFood" },       // smoke from the pot!
  kitchenCounter: { dx: 40, dy: 72,  action: "grabSnack" },
  teapot:         { dx: 8,  dy: 40,  action: "drinkCoffee" },
  fruitBowl:      { dx: 10, dy: 40,  action: "grabSnack" },
  breadBasket:    { dx: 10, dy: 40,  action: "grabSnack" },
  candles:        { dx: 8,  dy: 42,  action: "useLamp" },          // lights them (or blows them out)
  lavaLamp:       { dx: 6,  dy: 42,  action: "useLamp" },
  lantern:        { dx: 7,  dy: 42,  action: "useLamp" },
  fairyLights:    { dx: 64, dy: 128, action: "useLamp" },
  fireplace:      { dx: 42, dy: 120, action: "warmUp" },          // a step back: the fire shows above your head
  drumKit:        { dx: 36, dy: 40,  action: "playDrums" },       // sitting behind the kit
  gameConsole:    { dx: 12, dy: 40,  action: "playArcade" },
  jukebox:        { dx: 24, dy: 84,  action: "playMusic" },
  speakers:       { dx: 30, dy: 44,  action: "playMusic" },
  potteryWheel:   { dx: 22, dy: 26,  action: "makePottery" },     // sitting behind the wheel
  punchingBag:    { dx: -14, dy: 80, action: "punchBag" },        // to its left, facing it
  treadmill:      { dx: 36, dy: 46,  action: "runTreadmill" },
  hangingPlant:   { dx: 15, dy: 124, action: "waterPlants" },
  bonsai:         { dx: -10, dy: 34, action: "waterPlants" },
  monstera:       { dx: -10, dy: 64, action: "waterPlants" },
  terrarium:      { dx: -10, dy: 34, action: "waterPlants" },
  birdcage:       { dx: 34, dy: 54,  action: "watchBirds" },
  // More furniture actions (2026-12-12). Wall things: the spot is on the floor, just under them
  telescope:     { dx: -8, dy: 62,  action: "stargaze" },
  globe:         { dx: 9,  dy: 44,  action: "spinGlobe" },
  typewriter:    { dx: 13, dy: 40,  action: "typeLetter" },
  chessTable:    { dx: 22, dy: 30,  action: "playChess" },     // sitting behind the table
  diningTable:   { dx: 48, dy: 34,  action: "eatMeal" },       // sitting behind the table
  toyChest:      { dx: 22, dy: 46,  action: "playWithToys" },
  balloons:      { dx: 16, dy: 64,  action: "playWithToys" },
  catTree:       { dx: 24, dy: 96,  action: "petCat" },
  petBed:        { dx: 20, dy: 32,  action: "petCat" },
  xmasTree:      { dx: 28, dy: 96,  action: "decorateTree" },
  giftPile:      { dx: 22, dy: 40,  action: "shakeGift" },
  snowGlobe:     { dx: 10, dy: 42,  action: "shakeGlobe" },
  ghostPlush:    { dx: 12, dy: 36,  action: "hugPlush" },
  discoBall:     { dx: 14, dy: 190, action: "dance" },          // dance under it
  photoFrames:   { dx: 28, dy: 128, action: "lookAtPhotos" },
  painting:      { dx: 28, dy: 140, action: "admire" },
  poster:        { dx: 18, dy: 144, action: "admire" },
  worldMap:      { dx: 36, dy: 128, action: "admire" },
  wallShelf:     { dx: 32, dy: 112, action: "browseBooks" },
  cuckooClock:   { dx: 15, dy: 128, action: "listenClock" },
  jackOLantern:  { dx: 16, dy: 38,  action: "admire" },
  goldenPumpkin: { dx: 10, dy: 40,  action: "admire" },
  // Farmhouse (2026-12-19): made only with crops
  wheatWreath:     { dx: 17, dy: 130, action: "admire" },
  harvestGarland:  { dx: 60, dy: 130, action: "admire" },
  sunflowerMirror: { dx: 24, dy: 124, action: "changeClothes" },
  dryingRack:      { dx: 33, dy: 124, action: "admire" },
  sunflowerVase:   { dx: -10, dy: 42, action: "waterPlants" },
  appleBasket:     { dx: 12, dy: 44,  action: "grabSnack" },
  jamJars:         { dx: 14, dy: 40,  action: "grabSnack" },
  eggBasket:       { dx: 14, dy: 42,  action: "admire" },
  pumpkinLamp:     { dx: 14, dy: 46,  action: "useLamp" },
  haySofa:         { dx: 30, dy: 54,  action: "sitOnSofa" },
  pumpkinPouf:     { dx: 23, dy: 30,  action: "sitOnBeanbag" },
  harvestTable:    { dx: 56, dy: 22,  action: "eatMeal" },         // sitting behind the table
  farmBed:         { dx: 42, dy: 72,  action: "readInBed" },
  sunflowerLamp:   { dx: 44, dy: 92,  action: "useLamp" },
  pottedApple:     { dx: -2, dy: 94,  action: "waterPlants" },
  preserveShelf:   { dx: 32, dy: 104, action: "grabSnack" },
  henNest:         { dx: 22, dy: 66,  action: "petCat" },
  carrotPlush:     { dx: 42, dy: 50,  action: "petCat" },
  // New yard things
  appleTree:      { dx: 40, dy: 120, action: "sitUnderTree" },
  cherryTree:     { dx: 40, dy: 120, action: "sitUnderTree" },
  vegetablePatch: { dx: -10, dy: 34, action: "waterPlants" },
  lavender:       { dx: -10, dy: 24, action: "waterPlants" },
  hammock:        { dx: 46, dy: 40,  action: "sitOnBench" },
  firePit:        { dx: 56, dy: 36,  action: "grillFood" },        // roast marshmallows: the fire grows
  swing:          { dx: 30, dy: 64,  action: "sitOnBench" },
  picnicTable:    { dx: 38, dy: 40,  action: "sitOnBench" },
  sunLounger:     { dx: 40, dy: 30,  action: "sitOnBench" },
  birdhouse:      { dx: 24, dy: 58,  action: "watchBirds" },
  fountain:       { dx: 56, dy: 56,  action: "watchBirds" },
  // House level yard things (house-look.js)
  porchSwing:     { dx: 36, dy: 86,  action: "sitOnBench" },
  topiary:        { dx: -10, dy: 56, action: "waterPlants" },
  gazebo:         { dx: 60, dy: 116, action: "sitOnBench" },
  grandFountain:  { dx: 116, dy: 66, action: "watchBirds" },
};

// ---------------------------------------------------------
// IN SOMEONE ELSE'S HOME (2026-12-18): a friend, or a neighbor of your street, lets you use
// their things (sit on the sofa, play the drums...). Strangers don't.
// ---------------------------------------------------------
const onVisit = () => ["visit", "tour", "friendGarden"].includes(currentScene);
function canUseThingsHere() {
  if (!onVisit()) return true;
  return !!findFriend(visitingId) || isStreetNeighbor(visitingId);   // real-neighbors.js, neighbors.js
}

// Where the character stands to use this furniture, or null.
function getSpot(item) {
  const spot = FURNITURE_SPOTS[item.type];
  if (!spot) return null;

  // Keep it where the character can stand, even if the furniture
  // is pushed into a corner (the floor, or the yard: scenes.js)
  const a = SCENES[currentScene].walkArea;
  return {
    // A turned piece (item.flip): its spot is on the other side too
    x: Math.max(a.x1, Math.min(a.x2, item.x + (item.flip ? FURNITURE_SPRITES[item.type].w - spot.dx : spot.dx))),
    y: Math.max(a.y1, Math.min(a.y2, item.y + spot.dy)),
    action: spot.action,
  };
}

// ---------------------------------------------------------
// SCREENS (TV, arcade): on while in use. (Not saved.)
// While on, they switch between two pictures: a tiny cartoon.
// ---------------------------------------------------------
let tvTimer = null;

function setTvOn(item, on) { setScreenOn(item, on); }

// Hides a furniture while the character holds it (the mug, the guitar), and puts it back
function hideFurniture(item, hidden) {
  const el = document.getElementById(item.id);
  if (el) el.style.visibility = hidden ? "hidden" : "";
}

function setScreenOn(item, on) {
  clearInterval(tvTimer);
  if (!on) {
    showFurnitureVariant(item, "normal");
    return;
  }
  let frame = 1;
  showFurnitureVariant(item, "on1");
  tvTimer = setInterval(() => {
    frame = frame === 1 ? 2 : 1;
    showFurnitureVariant(item, "on" + frame);   // "on1" / "on2"
  }, 400);
}

// ---------------------------------------------------------
// LAMP: switches on/off, and stays that way (saved in the item).
// ---------------------------------------------------------
function toggleLamp(item) {
  item.on = !item.on;
  if (!onVisit()) saveState();   // (a friend's lamp: only here, until you leave)
  const el = document.getElementById(item.id);
  if (el) el.classList.toggle("on", item.on);                          // the glow (style.css)
  showFurnitureVariant(item, item.on ? "on" : "normal");               // the picture
  devLog("Lamp " + (item.on ? "on" : "off"));
}

// ---------------------------------------------------------
// BALL: rolls to a new place on the floor (saved in the item).
// ---------------------------------------------------------
function kickBall(item) {
  // Roll 60 to 140 pixels to the right, or back left near the wall
  const maxX = WORLD.width - 24;
  let newX = item.x + Math.round(randomBetween(60, 140));
  if (newX > maxX) newX = item.x - Math.round(randomBetween(60, 140));
  newX = Math.max(16, Math.min(maxX, newX));   // keep it inside the room

  // The CSS transition slides it; switching pictures makes it look like it rolls
  const el = document.getElementById(item.id);
  if (el) el.style.left = worldX(newX);
  let frame = 0;
  const rolling = setInterval(() => {
    frame++;
    showFurnitureVariant(item, frame % 2 ? "roll" : "normal");
    if (frame >= 8) clearInterval(rolling);
  }, 120);

  item.x = newX;
  if (!onVisit()) saveState();
  devLog("Kicked the ball to x=" + newX);
}
