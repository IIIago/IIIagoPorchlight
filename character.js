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
const WALK_SPEED = 20;               // % of the room per second
const IDLE_SECONDS = [2, 4];         // [min, max] time standing still
const ACTIVITY_SECONDS = [5, 10];    // [min, max] time doing an activity

// The little emoji bubble shown above the head for each activity
const ACTIVITY_BUBBLES = {
  lookOutside: "☀️",
  useComputer: "⌨️",
  readInBed: "📖",
  crafting: "🔨",
  readOnChair: "📖",
  sitOnSofa: "😌",
  watchTV: "📺",
  useLamp: "💡",
  kickBall: "⚽",
};

// Bubbles at the computer during a timed activity (activities.js)
const BUSY_BUBBLES = {
  work: "💼",
  study: "📚",
};

// Where the character goes to "leave" the room: past the left edge.
// The room hides anything outside it (overflow: hidden in style.css).
const OUTSIDE_SPOT = { x: -8, y: 92 };

// Where the character builds furniture: the middle of the floor.
const CRAFT_SPOT = { x: 50, y: 92 };

// The character's current situation (not saved: it resets on refresh)
const character = {
  x: 50,          // feet position, in % of the room
  y: 90,
  timer: null,    // the waiting timer, so we can cancel it
  onLeave: null,  // what to do when the current activity stops (e.g. TV off)
  lastAction: null, // the last furniture activity, so we don't repeat it
  el: null,       // the HTML element
};

// The body parts. style.css draws each one.
const characterTemplate = `
  <div class="bubble"></div>
  <div class="leg left"></div>
  <div class="leg right"></div>
  <div class="arm left"></div>
  <div class="arm right"></div>
  <div class="torso"></div>
  <div class="head">
    <div class="eye left"></div>
    <div class="eye right"></div>
  </div>
  <div class="hair"></div>`;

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
  document.getElementById("room").appendChild(character.el);

  applyCharacterLook();
  moveCharacterElement(0);   // place it instantly (0 seconds)
  rest();                    // start the state machine
}

// Turns the saved colors into CSS variables (--skin, --hair, ...)
function applyCharacterLook() {
  const look = state.character.look;
  for (const part in look) {
    character.el.style.setProperty("--" + part, look[part]);
  }
}

// Moves the element to character.x / character.y, taking "seconds" to get there.
// The CSS "transition" does the smooth movement for us.
function moveCharacterElement(seconds) {
  character.el.style.transition = `left ${seconds}s linear, top ${seconds}s linear`;
  character.el.style.left = character.x + "%";
  character.el.style.top = character.y + "%";
}

// ---------------------------------------------------------
// The state machine
// ---------------------------------------------------------

// Changes the current state. The state name is also a CSS class,
// so style.css can draw each state differently (e.g. lying in bed).
function setCharacterState(stateName) {
  // At the computer for a timed activity? Show 💼 for work, 📚 for study.
  let bubble = ACTIVITY_BUBBLES[stateName] || "";
  if (stateName === "useComputer" && state.activity) {
    bubble = BUSY_BUBBLES[state.activity.type];
  }
  character.el.querySelector(".bubble").textContent = bubble;

  if (character.el.className === "character " + stateName) return;   // same state

  // Leaving an activity? Run its "end" (turn the TV off...).
  // This also happens when a click interrupts it.
  if (character.onLeave) {
    character.onLeave();
    character.onLeave = null;
  }

  character.el.className = "character " + stateName;
  devLog("Character: " + stateName);
}

// State "idle": stand still for a moment, then choose what to do.
function rest() {
  // Gathering? Go outside (or stay there) until the timer ends.
  if (state.activity && state.activity.type === "gather") {
    goAndStay(OUTSIDE_SPOT, "away");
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
  // Only furniture that has a spot can be used (getSpot: interactions.js)
  let usable = state.room.objects.filter((item) => getSpot(item));

  // For variety: leave out what we just did (if there's anything else)
  const different = usable.filter((item) => getSpot(item).action !== character.lastAction);
  if (different.length > 0) usable = different;

  if (usable.length === 0 || Math.random() < 0.2) {
    // 20% of the time: just walk to a random place
    walkTo(randomBetween(10, 90), randomBetween(82, 95), rest);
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
function goUse(item) {
  const spot = getSpot(item);
  const alreadyThere = character.x === spot.x && character.y === spot.y;
  if (alreadyThere) {
    doActivity(spot.action, item);
  } else {
    walkTo(spot.x, spot.y, () => doActivity(spot.action, item));
  }
}

// State "walking": move to (x, y), then call onArrive.
function walkTo(x, y, onArrive) {
  // Face left or right depending on where we're going
  // (-1 flips the drawing horizontally, see style.css)
  character.el.style.setProperty("--facing", x < character.x ? -1 : 1);

  // Time = distance / speed  (Math.hypot measures a straight line)
  const distance = Math.hypot(x - character.x, y - character.y);
  const seconds = distance / WALK_SPEED;

  character.x = x;
  character.y = y;
  moveCharacterElement(seconds);
  setCharacterState("walking");
  waitThen(seconds, onArrive);
}

// States "lookOutside", "useComputer", "readInBed": do it for a while, then rest.
// "item" is the furniture being used, for interactions that change it.
function doActivity(activity, item) {
  setCharacterState(activity);
  character.lastAction = activity;

  // Furniture interactions (interactions.js): start now, end when leaving
  const interaction = INTERACTIONS[activity];
  if (interaction && interaction.start) interaction.start(item);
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
  clearTimeout(character.timer);
  character.timer = setTimeout(next, seconds * 1000);
}

// Makes the character do a specific activity right now (dev panel uses this).
function forceActivity(activity) {
  const item = state.room.objects.find((obj) => getSpot(obj) && getSpot(obj).action === activity);
  if (item) goUse(item);
}
