// =========================================================
// FURNITURE INTERACTIONS
// What happens to the FURNITURE when the character uses it:
// the lamp switches, the ball rolls, the TV turns on...
//
// Each interaction can have:
//   start(item)  -> runs when the character starts using it
//   end(item)    -> runs when the character stops (even if interrupted)
//   seconds      -> a fixed duration (otherwise a random one)
//   chance       -> how often the character picks it ON ITS OWN
//                   (1 = always, 0.3 = 30% of the times it's picked).
//                   Clicking the furniture always works.
// =========================================================

const INTERACTIONS = {
  readOnChair: {},
  sitOnSofa: {},

  watchTV: {
    start: (item) => setTvOn(item, true),
    end: (item) => setTvOn(item, false),
  },

  useLamp: {
    seconds: 2,
    chance: 0.3,          // turns the lamp on/off only "sometimes"
    start: toggleLamp,
  },

  kickBall: {
    seconds: 1.5,
    chance: 0.5,          // kicks the ball "sometimes"
    start: kickBall,
  },
};

// Where the character stands to use a furniture.
// The starting furniture has its spot saved (item.spot).
// Crafted furniture gets it from FURNITURE_LOOKS (crafting.js), measured
// FROM the furniture's position (dx, dy), so it follows the furniture.
function getSpot(item) {
  if (item.spot) return item.spot;

  const looks = FURNITURE_LOOKS[item.type];
  if (!looks || !looks.spot) return null;   // can't be used (like the carpet)
  return {
    x: item.x + looks.spot.dx,
    y: item.y + looks.spot.dy,
    action: looks.spot.action,
  };
}

// ---------------------------------------------------------
// TV: on while watching. (Not saved: it's only on while in use.)
// ---------------------------------------------------------
function setTvOn(item, on) {
  const el = document.getElementById(item.id);
  if (el) el.classList.toggle("on", on);   // toggle(class, true/false) adds or removes it
}

// ---------------------------------------------------------
// LAMP: switches on/off, and stays that way (saved in the item).
// ---------------------------------------------------------
function toggleLamp(item) {
  item.on = !item.on;
  saveState();
  document.getElementById(item.id).classList.toggle("on", item.on);
  devLog("Lamp " + (item.on ? "on" : "off"));
}

// ---------------------------------------------------------
// BALL: rolls to a new place on the floor (saved in the item).
// ---------------------------------------------------------
function kickBall(item) {
  character.el.style.setProperty("--facing", 1);   // face the ball (it's on our right)

  // Roll 10 to 25% to the right, or bounce back left near the wall
  let newX = item.x + randomBetween(10, 25);
  if (newX > 85) newX = item.x - randomBetween(10, 25);
  newX = Math.max(10, Math.min(85, newX));   // keep it inside the room

  const el = document.getElementById(item.id);
  el.style.left = newX + "%";
  el.style.transform = "rotate(" + (newX - item.x) * 25 + "deg)";   // spin while rolling

  item.x = newX;
  saveState();
  devLog("Kicked the ball to x=" + Math.round(newX));
}
