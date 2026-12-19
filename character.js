// =========================================================
// CHARACTER
// The little person living in the room.
//
// It works as a "STATE MACHINE": the character is always in
// exactly ONE state, and moves from one state to the next:
//
//   idle ──> walking ──> lookOutside / useComputer / readInBed ──> idle ...
//
// Every few seconds it picks a random new activity.
// Clicking furniture makes it go use that furniture instead.
// =========================================================

// How it moves. These only change how things LOOK, not the game's
// economy, so they stay here instead of game-rules.js.
// Positions are in WORLD PIXELS (the room is 640 × 400, see pixel-art.js).
const WALK_SPEED = 90;               // pixels per second
const FRAME_MS = 150;                // how long each walking picture shows
const IDLE_SECONDS = [2, 4];         // [min, max] time standing still
const ACTIVITY_SECONDS = [5, 10];    // [min, max] time doing an activity

// Where the character builds furniture: on the carpet (in the room).
// Where it leaves for the city, and where it wanders, depend on the
// scene (room or yard): see SCENES in scenes.js.
const CRAFT_SPOT = { x: 320, y: 268 };

// How the character looks in each state (graphics pass G1, 2026-12-12: real actions
// instead of emoji balloons). [direction, pose, facing, frameMs, effect, effectEvery]
//   pose     -> "stand", "sit", or an ACTION pose (sprites-actions.js): 2 frames that take turns
//   facing   -> 1 = right, -1 = left (only for "side")
//   frameMs  -> how long each of the 2 frames shows
//   effect   -> a little picture that floats up now and then (♪, ♥, Zzz, steam...), every effectEvery ms
const STATE_LOOKS = {
  idle:        ["down", "stand"],
  lookOutside: ["up", "stand"],
  useComputer: ["up", "type", 1, 240],
  watchTV:     ["up", "stand"],
  readInBed:   ["down", "bedRead", 1, 1400],          // at night: asleep (see lookFor)
  crafting:    ["side", "stand", 1],                  // facing right, toward the workpiece (+ the hammer)
  readOnChair: ["down", "sitRead", 1, 1600],
  sitOnSofa:   ["down", "sitPhone", 1, 900],
  useLamp:     ["side", "lamp", -1, 500],
  kickBall:    ["side", "kick", 1, 300],
  checkMail:   ["up", "mail", 1, 700],
  waterPlants: ["side", "water", 1, 350],
  sitUnderTree: ["down", "sitRead", 1, 1600],
  drinkCoffee: ["down", "drink", 1, 1200, "steam", 900],
  browseBooks: ["up", "reach", 1, 900],
  changeClothes: ["up", "reach", 1, 500],
  playGuitar:  ["side", "guitar", -1, 250, "note", 700],
  playPiano:   ["up", "type", 1, 200, "note", 600],
  paint:       ["side", "paint", -1, 450],
  playArcade:  ["up", "type", 1, 150, "pixel", 500],
  liftWeights: ["down", "lift", 1, 700],
  doYoga:      ["down", "yoga", 1, 2200],
  sitOnBeanbag: ["down", "sitPhone", 1, 900],
  feedFish:    ["up", "reach", 1, 600],
  playMusic:   ["down", "dance", 1, 320, "note", 700],   // the record plays: dance! (style.css: a bounce)
  grabSnack:   ["up", "reach", 1, 700],
  sitOnBench:  ["down", "sitRelax"],
  grillFood:   ["side", "grill", -1, 400, "steam", 700],
  watchBirds:  ["side", "watch", -1, 900],
  petDog:      ["up", "pet", 1, 400, "heart", 800],
  // More furniture actions (2026-12-12): every fun piece has its own
  playDrums:    ["down", "drums", 1, 180, "note", 600],
  runTreadmill: ["side", "run", 1, 170],
  punchBag:     ["side", "punch", 1, 300],              // the bag is on the right
  makePottery:  ["down", "pottery", 1, 450],
  warmUp:       ["up", "warm", 1, 700],
  eatMeal:      ["down", "eat", 1, 800],
  playChess:    ["down", "chess", 1, 900],
  dance:        ["down", "dance", 1, 320, "note", 700],
  stargaze:     ["side", "watch", 1, 900, "sparkle", 1400],
  spinGlobe:    ["up", "pet", 1, 250],
  typeLetter:   ["up", "type", 1, 200],
  petCat:       ["up", "pet", 1, 400, "heart", 800],
  playWithToys: ["up", "reach", 1, 500],
  decorateTree: ["up", "reach", 1, 700, "sparkle", 900],
  shakeGift:    ["down", "gift", 1, 150],
  shakeGlobe:   ["down", "globe", 1, 200, "sparkle", 700],
  hugPlush:     ["down", "hug", 1, 600, "heart", 900],
  admire:       ["up", "stand"],
  // The park, together (park-together.js): the number = which seat (friends see you on it)
  swing0: ["down", "sitRelax"], swing1: ["down", "sitRelax"],
  ride0: ["down", "sitRelax"], ride1: ["down", "sitRelax"], ride2: ["down", "sitRelax"], ride3: ["down", "sitRelax"],
  picnic0: ["down", "sitRelax"], picnic1: ["down", "sitRelax"], picnic2: ["down", "sitRelax"], picnic3: ["down", "sitRelax"],
  // The back garden (garden-scene.js). facing 0 = wherever the food goes
  gardenPlant: ["side", "scatter", 1, 300],
  gardenWater: ["side", "water", 1, 350],
  gardenPick:  ["side", "pick", 1, 260],
  gardenHoe:   ["side", "hoe", 1, 320],
  gardenFeed:  ["side", "scatter", 0, 260],
  gardenSwing: ["down", "sitRelax"],
  gardenPier:  ["down", "sitRelax"],
  lookAtPhotos: ["up", "stand", 1, 0, "heart", 1100],
  listenClock:  ["up", "stand"],
  away:        ["up", "stand"],
};

// The look right now: in bed at night you're asleep (Zzz), not reading (game-clock.js)
function lookFor(stateName) {
  if (stateName === "readInBed" && typeof partOfDay === "function" && partOfDay() === "night") {
    return ["down", "sleep", 1, 1000, "zzz", 1300];
  }
  return STATE_LOOKS[stateName] || STATE_LOOKS.idle;
}

// States where the character is ON a furniture: drawn in front of it
const ON_FURNITURE = ["readInBed", "readOnChair", "sitOnSofa", "sitOnBeanbag", "doYoga", "sitOnBench"];

// The character's current situation (not saved: it resets on refresh)
const character = {
  x: 300,         // feet position, in world pixels
  y: 300,
  dir: "down",    // which way it looks: "down", "up" or "side"
  facing: 1,      // 1 = right, -1 = left
  target: null,   // where it's walking to: { x, y, onArrive }
  state: null,    // the current state (null until the first one is set)
  timer: null,    // the waiting timer, so we can cancel it
  onLeave: null,  // what to do when the current activity stops (e.g. TV off)
  lastAction: null, // the last furniture activity, so we don't repeat it
  el: null,       // the HTML element
};

// The character's HTML: the pixel-art picture (and the crafting tools)
const characterTemplate = `
  <div class="sprite"></div>
  <div class="craft-tools">
    <img class="craft-piece" alt="">
    <img class="craft-hammer" alt="">
    <span class="craft-spark"></span>
  </div>`;

// ---------------------------------------------------------
// Helpers
// ---------------------------------------------------------

// A random number between min and max, e.g. randomBetween(2, 4) -> 3.17
function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

// Picks one random item from a list
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// ---------------------------------------------------------
// Setup and looks
// ---------------------------------------------------------

// Creates the character in the room. main.js calls this once.
function setupCharacter() {
  character.el = document.createElement("div");
  character.el.innerHTML = characterTemplate;
  // The hammer and the workpiece (only visible while crafting: style.css)
  character.el.querySelector(".craft-hammer").src = hammerPicture();     // sprites-character.js
  setupHammerSound(character.el.querySelector(".craft-hammer"));          // sound.js: knock, knock
  character.el.querySelector(".craft-piece").src = workPiecePicture();
  document.getElementById("room").appendChild(character.el);

  placeCharacter();
  rest();                                  // start the state machine
  setInterval(characterLoop, 1000 / 60);   // start the animation loop: 60 times per second
  setupKeyWalking();
}

// ---------------------------------------------------------
// WALKING WITH THE KEYBOARD (playtest 2): W A S D or the arrows.
// While you hold a key, YOU drive. Let go: the character waits, and after
// a minute without keys it goes back to doing its own things.
// ---------------------------------------------------------
const KEY_DIRECTIONS = {
  w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0],
  arrowup: [0, -1], arrowleft: [-1, 0], arrowdown: [0, 1], arrowright: [1, 0],
};
const KEYS_IDLE_SECONDS = 60;   // no keys for this long: back to wandering on its own
const keysDown = new Set();

// Can you drive the character now? Not while typing, editing, busy, or on a map.
// (busy, but visiting or with a visitor: yes! live.js canMoveFreely)
function canWalkWithKeys(event) {
  const typing = event.target.closest && event.target.closest("input, textarea, select, [contenteditable]");
  return !typing && !editingLayout && canMoveFreely()
    && SCENES[currentScene] && !["neighborhood", "city"].includes(currentScene) && !character.el.hidden;
}

function setupKeyWalking() {
  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (!Object.hasOwn(KEY_DIRECTIONS, key) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!canWalkWithKeys(event)) return;
    event.preventDefault();             // arrows don't scroll the page
    if (!keysDown.size) {               // you take over: stop what it was doing
      clearTimeout(character.timer);
      character.target = null;
      setCharacterState("walking");
    }
    keysDown.add(key);
  });
  document.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (!keysDown.delete(key) || keysDown.size) return;
    setCharacterState("idle");                 // let go: stand still...
    waitThen(KEYS_IDLE_SECONDS, rest);         // ...then live on its own again
  });
  window.addEventListener("blur", () => keysDown.clear());   // switched windows: no stuck keys
}

// Every frame while keys are held: one step that way, inside the walkable area
function walkWithKeys(seconds) {
  if (!keysDown.size) return false;
  if (!canMoveFreely() || editingLayout) { keysDown.clear(); rest(); return false; }   // something started: give control back
  let dx = 0, dy = 0;
  keysDown.forEach((key) => { dx += KEY_DIRECTIONS[key][0]; dy += KEY_DIRECTIONS[key][1]; });
  const length = Math.hypot(dx, dy);
  if (!length) return true;
  const a = SCENES[currentScene].walkArea;
  const step = WALK_SPEED * seconds;
  const x = Math.max(a.x1, Math.min(a.x2, character.x + (dx / length) * step));
  const y = Math.max(a.y1, Math.min(a.y2, character.y + (dy / length) * step));
  // The back garden has things you can't walk through (garden-scene.js): slide along them
  const solid = SCENES[currentScene].solid, stuck = solid && solid(character.x, character.y);
  if (!solid || stuck || !solid(x, character.y)) character.x = x;
  if (!solid || stuck || !solid(character.x, y)) character.y = y;
  character.dir = Math.abs(dx) > Math.abs(dy) ? "side" : (dy < 0 ? "up" : "down");
  if (dx !== 0) character.facing = dx < 0 ? -1 : 1;
  if (character.state !== "walking") setCharacterState("walking");
  placeCharacter();
  return true;
}

// The looks are drawn from state.character.look every frame
// (sprites-character.js), so nothing to do here. Kept so other files
// can call it after changing the looks.
function applyCharacterLook() {}

// Puts the element at character.x / character.y.
// "z-index" decides who's in front: lower on the screen = in front.
function placeCharacter() {
  character.el.style.left = worldX(character.x);
  character.el.style.top = worldY(character.y);
  character.el.style.zIndex = ON_FURNITURE.includes(character.state) ? 500 : Math.round(character.y);
}

// ---------------------------------------------------------
// The animation loop: runs 60 times per second.
// Each time: move a little, then pick the right picture.
// ---------------------------------------------------------
function characterLoop() {
  const now = performance.now();   // milliseconds since the page opened
  // Time since the last loop, in seconds (max 0.1, so a slow moment
  // doesn't make the character jump far)
  const seconds = Math.min(0.1, (now - (character.lastTime || now)) / 1000);
  character.lastTime = now;

  if (!walkWithKeys(seconds)) moveTowardTarget(seconds);   // the keys win over the character's own plans
  drawCharacter(now);
}

// Walks a little bit toward the target. Arrived? Call onArrive.
function moveTowardTarget(seconds) {
  const target = character.target;
  if (!target) return;

  // The next corner of the way around things (only the back garden has one), or the place itself
  const next = target.way && target.way.length > 1 ? target.way[0] : target;
  const dx = next.x - character.x;
  const dy = next.y - character.y;
  const distance = Math.hypot(dx, dy);
  // In the garden long walks are a bit faster: it's a big place and you have things to do
  const hurry = target.way ? Math.min(70, Math.hypot(target.x - character.x, target.y - character.y) * 0.3) : 0;
  const step = (WALK_SPEED + hurry) * seconds;

  if (next !== target && distance <= step) {
    character.x = next.x;
    character.y = next.y;
    target.way.shift();
    lookToward(target.way[0]);
    return placeCharacter();
  }

  if (distance <= step) {
    character.x = target.x;
    character.y = target.y;
    character.target = null;
    placeCharacter();
    target.onArrive();
  } else {
    character.x += (dx / distance) * step;
    character.y += (dy / distance) * step;
    placeCharacter();
  }
}

// Picks the right picture for the current state and time.
function drawCharacter(now) {
  let dir, pose, facing;
  if (character.state === "walking") {
    dir = character.dir;
    facing = character.facing;
    // Walking = switching pictures every FRAME_MS milliseconds
    const frames = dir === "side" ? ["walkA", "stand"] : ["walkA", "stand", "walkB", "stand"];
    pose = frames[Math.floor(now / FRAME_MS) % frames.length];
  } else {
    const look = lookFor(character.state);
    [dir, pose, facing] = look;
    facing = facing || character.facing;
    // An action pose: 2 frames taking turns ("type:0", "type:1"...), sprites-actions.js
    if (actionPose(pose)) pose += ":" + (Math.floor(now / (look[3] || 500)) % 2);
    // Music, typing, running...: the sound goes on while you do it (sound.js ACTION_REPEAT)
    // Asleep (in bed at night): a soft snore now and then (sound.js)
    const repeat = pose.startsWith("sleep") ? ["snore", 4200] : ACTION_REPEAT[character.state];
    if (repeat && now - (character.lastSound || 0) > repeat[1]) {
      character.lastSound = now;
      playSound(repeat[0]);
    }
    // Now and then a little effect floats up: ♪, ♥, Zzz, steam (instead of the old emoji balloons)
    if (look[4] && now - (character.lastEffect || 0) > look[5]) {
      character.lastEffect = now;
      floatEffect(look[4]);
    }
  }

  const blinking = now % 3600 < 180;   // close the eyes for a moment every 3.6 s (art pass 2: a bit longer, easier to see)
  const picture = getCharacterPicture(dir, pose, blinking);

  // Only touch the page when something changed (faster)
  const sprite = character.el.querySelector(".sprite");
  const image = "url(" + picture + ")";
  if (sprite.style.backgroundImage !== image) sprite.style.backgroundImage = image;
  sprite.classList.toggle("flip", dir === "side" && facing === -1);
}

// A little picture that floats up from the head and fades (style.css .fx).
// Only while you can see the character (not when it's away).
function floatEffect(kind) {
  if (character.state === "away" || character.el.hidden) return;
  const img = document.createElement("img");
  img.className = "fx";
  img.src = effectPicture(kind);   // sprites-actions.js
  img.style.left = worldX(character.x + (Math.random() * 12 - 6));
  img.style.top = worldY(character.y - (character.state === "readInBed" ? 30 : 50));
  img.style.zIndex = 900;
  document.getElementById("room").appendChild(img);
  setTimeout(() => img.remove(), 1800);
}

// ---------------------------------------------------------
// The state machine
// ---------------------------------------------------------

// Changes the current state. The state name is also a CSS class,
// so style.css can draw each state differently (e.g. lying in bed).
function setCharacterState(stateName) {
  if (character.state === stateName) return;   // same state

  // Leaving an activity? Run its "end" (turn the TV off...).
  // This also happens when a click interrupts it.
  if (character.onLeave) {
    character.onLeave();
    character.onLeave = null;
  }

  character.state = stateName;
  character.el.className = "character " + stateName;
  placeCharacter();   // the z-index may change (sitting on furniture)
  devLog("Character: " + stateName);
}

// State "idle": stand still for a moment, then choose what to do.
function rest() {
  const scene = SCENES[currentScene];   // scenes.js

  // Building for a friend, in their room? Hammer away (help-jobs.js). You can still walk around.
  if (helpingHere()) return goAndStay(CRAFT_SPOT, "crafting");

  // On a visit, or with a visitor: you're HERE, whatever the timer does (live.js)
  if (state.activity && canMoveFreely()) {
    setCharacterState("idle");
    waitThen(randomBetween(...IDLE_SECONDS), chooseNextActivity);
    return;
  }

  // Helping a neighbor? Build at their house, or be away from yours (help-jobs.js)
  if (state.activity && state.activity.type === "help") {
    if (currentScene === "job") goAndStay(CRAFT_SPOT, "crafting");
    else goAndStay(scene.exitSpot, "away");
    return;
  }
  // Building a street project? Same: hammer in the park, or be away from home (street.js)
  if (state.activity && state.activity.type === "street") {
    if (currentScene === "park") goAndStay(PARK_BUILD_SPOT, "crafting");
    else goAndStay(scene.exitSpot, "away");
    return;
  }
  // Gathering? Go out into the city (or stay there) until the timer ends.
  if (state.activity && state.activity.type === "gather") {
    goAndStay(scene.exitSpot, "away");
    return;
  }
  // Busy at home (work, study, craft) but you're looking outside?
  // Go inside the house: it's busy in there.
  if (state.activity && currentScene !== "room") {
    goAndStay(scene.doorSpot, "away");
    return;
  }
  // Crafting? Build it in the middle of the room.
  if (state.activity && state.activity.type === "craft") {
    goAndStay(CRAFT_SPOT, "crafting");
    return;
  }
  // Working or studying? Stay at the computer.
  if (state.activity) {
    forceActivity("useComputer");
    return;
  }
  setCharacterState("idle");
  waitThen(randomBetween(...IDLE_SECONDS), chooseNextActivity);
}

// Picks something random to do next.
function chooseNextActivity() {
  // Editing the layout? Just stand still and wait (layout.js)
  if (editingLayout) {
    rest();
    return;
  }

  // Only furniture that has a spot can be used (getSpot: interactions.js)
  // (and in someone else's home, only if they'd let you: interactions.js)
  let usable = canUseThingsHere() ? sceneObjects().filter((item) => getSpot(item)) : [];   // scenes.js

  // For variety: leave out what we just did (if there's anything else)
  const different = usable.filter((item) => getSpot(item).action !== character.lastAction);
  if (different.length > 0) usable = different;

  if (usable.length === 0 || Math.random() < 0.2) {
    // 20% of the time: just walk to a random place
    wander();
  } else {
    goUse(pickWeighted(usable));
  }
}

// Picks a furniture at random, but items with a bigger "weight" win more often.
// Imagine a line where each item takes up "weight" length,
// then we drop a pin at a random place on the line.
function pickWeighted(items) {
  const weightOf = (item) => {
    const action = getSpot(item).action;
    // Sick, exhausted or injured? Resting in bed gets much more likely.
    const feelingBad = ["sick", "exhausted", "injured"].includes(state.health.status);
    if (action === "readInBed" && feelingBad) return 5;
    // At night (game-clock.js) bed wins most of the time: the character goes to sleep
    if (action === "readInBed" && partOfDay() === "night") return 8;

    const interaction = INTERACTIONS[action];
    return interaction && interaction.weight ? interaction.weight : 1;
  };

  let total = 0;
  for (const item of items) total += weightOf(item);

  let pin = Math.random() * total;
  for (const item of items) {
    pin -= weightOf(item);
    if (pin < 0) return item;
  }
  return items[items.length - 1];   // (only reached by rounding errors)
}

// Walks to a spot and stays there in a state ("away" outside, "crafting"...).
// Every few seconds rest() runs again, to check if the activity is over.
function goAndStay(spot, stateName) {
  const alreadyThere = character.x === spot.x && character.y === spot.y;
  if (alreadyThere) {
    setCharacterState(stateName);
    waitThen(2, rest);
  } else {
    walkTo(spot.x, spot.y, () => goAndStay(spot, stateName));
  }
}

// Walks to a furniture's spot, then does its activity.
// A short word when YOU asked for it (playtest 2026-12-12: "watering gave no feedback")
const USE_MESSAGES = {
  waterPlants: "💧 Watered! It looks happier already.",
  feedFish: "🐟 The fish love their snack.",
};

// byPlayer: you clicked it (a word of feedback); the character's own idle use stays quiet
function goUse(item, byPlayer = false) {
  const spot = getSpot(item);
  const alreadyThere = character.x === spot.x && character.y === spot.y;
  const use = () => {
    doActivity(spot.action, item);
    if (!byPlayer) return;
    if (USE_MESSAGES[spot.action]) showMessage(USE_MESSAGES[spot.action]);
    // The mailbox opens your mail: the Messages app (the playtest: "clicking the mailbox did nothing")
    if (spot.action === "checkMail" && !onVisit()) {   // (a friend's mail is private)
      if (document.getElementById("phone").hidden) togglePhone();   // phone.js
      openApp("messages");
    }
  };
  if (alreadyThere) use();
  else walkTo(spot.x, spot.y, use);
}

// Walks to a random free place on the floor, then rests.
function wander() {
  const a = SCENES[currentScene].wanderArea;
  walkTo(Math.round(randomBetween(a.x1, a.x2)), Math.round(randomBetween(a.y1, a.y2)), rest);
}

// State "walking": move to (x, y), then call onArrive.
// The animation loop (moveTowardTarget) does the actual moving.
function walkTo(x, y, onArrive) {
  clearTimeout(character.timer);   // cancel whatever we were waiting for

  // Around things in the way? (scenes.js: only the back garden has a "route")
  const way = SCENES[currentScene].route ? SCENES[currentScene].route(character, { x, y }) : null;
  lookToward(way ? way[0] : { x, y });

  character.target = { x, y, onArrive, way };
  setCharacterState("walking");
}

// Which way to look while walking there: sideways if moving more left/right than up/down
function lookToward(point) {
  const dx = point.x - character.x;
  const dy = point.y - character.y;
  character.dir = Math.abs(dx) > Math.abs(dy) ? "side" : (dy < 0 ? "up" : "down");
  if (dx !== 0) character.facing = dx < 0 ? -1 : 1;
}

// States "lookOutside", "useComputer", "readInBed": do it for a while, then rest.
// "item" is the furniture being used, for interactions that change it.
function doActivity(activity, item) {
  setCharacterState(activity);
  character.lastAction = activity;

  // Furniture interactions (interactions.js): start now, end when leaving
  const interaction = INTERACTIONS[activity];
  if (interaction && interaction.start) interaction.start(item);
  playActionSound(activity);   // sound.js: the TV turns on, the grill sizzles, the dog barks...
  character.lastSound = performance.now();   // (the repeat comes a bit later)
  if (interaction && interaction.end) character.onLeave = () => interaction.end(item);

  // A fixed time (kicking is quick), or a random one
  const seconds = interaction && interaction.seconds
    ? interaction.seconds
    : randomBetween(...ACTIVITY_SECONDS);
  waitThen(seconds, rest);
}

// Waits some seconds, then runs "next".
// Cancels any older wait first, so a click can interrupt the character.
function waitThen(seconds, next) {
  character.target = null;   // stop walking, if we were
  clearTimeout(character.timer);
  character.timer = setTimeout(next, seconds * 1000);
}

// Makes the character do a specific activity right now (dev panel uses this).
function forceActivity(activity) {
  const item = sceneObjects().find((obj) => getSpot(obj) && getSpot(obj).action === activity);
  if (item) goUse(item);
}
