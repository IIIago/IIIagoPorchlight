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
// While on, it switches between two pictures: a tiny cartoon.
// ---------------------------------------------------------
let tvTimer = null;

function setTvOn(item, on) {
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
  saveState();
  document.getElementById(item.id).classList.toggle("on", item.on);   // the glow (style.css)
  showFurnitureVariant(item, item.on ? "on" : "normal");               // the picture
  devLog("Lamp " + (item.on ? "on" : "off"));
}

// ---------------------------------------------------------
// BALL: rolls to a new place on the floor (saved in the item).
// ---------------------------------------------------------
function kickBall(item) {
  // Roll 30 to 70 pixels to the right, or back left near the wall
  let newX = item.x + Math.round(randomBetween(30, 70));
  if (newX > 290) newX = item.x - Math.round(randomBetween(30, 70));
  newX = Math.max(100, Math.min(290, newX));   // keep it on the open floor

  // The CSS transition slides it; switching pictures makes it look like it rolls
  const el = document.getElementById(item.id);
  el.style.left = worldX(newX);
  let frame = 0;
  const rolling = setInterval(() => {
    frame++;
    showFurnitureVariant(item, frame % 2 ? "roll" : "normal");
    if (frame >= 8) clearInterval(rolling);
  }, 120);

  item.x = newX;
  saveState();
  devLog("Kicked the ball to x=" + newX);
}
