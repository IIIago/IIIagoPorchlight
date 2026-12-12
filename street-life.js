// =========================================================
// STREET LIFE (graphics pass G4, 2026-12-12)
// The street feels lived in:
//   1. Neighbors at home DO something in their yard: they wave when you arrive,
//      then water the flowers, rake leaves, grill at dusk, play guitar at night...
//      What they do depends on the hour, the season, their specialty and personality.
//   2. Some people walking by have a DOG on a walk (it trots with real steps).
//   3. CARS drive along the road in front of the yards, with headlights at night.
// Everything here is only drawing: no game rules.
// =========================================================

// ---------------------------------------------------------
// 1. Neighbors busy in their yard
// ---------------------------------------------------------
// Each chore = how it looks, like character.js STATE_LOOKS:
//   [direction, pose (sprites-actions.js), facing (1 right, -1 left), ms per frame, effect, effect every ms]
const YARD_CHORES = {
  wave:   ["down", "wave", 1, 250],
  stand:  ["down", "stand", 1, 0],
  water:  ["side", "water", 1, 350, "drop", 1100],
  rake:   ["side", "rake", 1, 450],
  grill:  ["side", "grill", -1, 400, "steam", 700],
  drink:  ["down", "drink", 1, 1200, "steam", 900],
  guitar: ["side", "guitar", -1, 250, "note", 700],
  watch:  ["side", "watch", -1, 900],
  yoga:   ["down", "yoga", 1, 2200],
  lift:   ["down", "lift", 1, 700],
};

// What fits who they are (npcs.js specialty, neighbors.js personality)
const SPECIALTY_CHORES = { gardening: "water", farming: "water", cooking: "grill", fishing: "watch" };
const PERSONALITY_CHORES = { sporty: "lift", artsy: "guitar", nerdy: "watch", cheerful: "water", grumpy: "rake", shy: "drink" };

// What this neighbor is doing right now
function yardChore(player) {
  const time = skyTime();                             // game-clock.js
  const season = currentSeason();                     // seasons.js
  const coin = hash(player.playerId * 1.7);           // always the same for the same person
  if (time === "night") return coin < 0.5 ? "guitar" : "drink";            // a quiet evening outside
  if (time === "dawn") return player.personality === "sporty" ? "yoga" : "drink";   // morning coffee
  if (time === "dusk" && (player.specialty === "cooking" || coin < 0.3)) return "grill";
  if (season === "autumn" && coin < 0.6) return "rake";                    // leaves everywhere!
  if (season === "winter" && coin < 0.35) return "rake";                   // sweeping the snow
  return SPECIALTY_CHORES[player.specialty] || PERSONALITY_CHORES[player.personality] || "water";
}

// Starts a chore on a standing neighbor (neighbors.js drawNeighborStanding).
// They wave first when you arrive, then get back to work.
function startChore(el, player, chore, x, y) {
  if (!el) return;
  el.dataset.chore = "wave";
  el.dataset.next = chore;
  el.lifeLook = player.look;          // (plain properties on the element: only drawing data)
  el.lifeSpot = { x, y };
  el.lifeSince = performance.now();
  el.lifeEffect = 0;
  drawChoreFrame(el, performance.now());
}

// One frame of a chore (the picture changes every "ms per frame")
function drawChoreFrame(el, now) {
  const [dir, pose, facing, frameMs, effect, every] = YARD_CHORES[el.dataset.chore] || YARD_CHORES.stand;
  const frame = frameMs ? Math.floor(now / frameMs) % 2 : 0;
  const image = "url(" + getCharacterPicture(dir, pose + ":" + frame, false, el.lifeLook, "healthy") + ")";
  if (el.style.backgroundImage !== image) el.style.backgroundImage = image;
  el.style.scale = facing === -1 ? "-1 1" : "";
  // Now and then a little effect floats up: a note, some steam, a drop
  if (effect && now - el.lifeEffect > every) {
    el.lifeEffect = now;
    floatEffectAt(effect, el.lifeSpot.x + 16, el.lifeSpot.y);
  }
}

// A little effect over someone (like character.js floatEffect, at any spot)
function floatEffectAt(kind, x, y) {
  const room = document.getElementById("room");
  const img = document.createElement("img");
  img.className = "fx";
  img.src = effectPicture(kind);   // sprites-actions.js
  img.style.left = worldX(x + (Math.random() * 10 - 5));
  img.style.top = worldY(y + 4);
  img.style.zIndex = 900;
  room.appendChild(img);
  setTimeout(() => img.remove(), 1800);
}

// 10 times a second: every busy neighbor in the scene gets its next frame
function tickStreetLife() {
  const now = performance.now();
  for (const el of document.querySelectorAll("#room [data-chore]")) {
    if (el.dataset.chore === "wave" && now - el.lifeSince > 2600) el.dataset.chore = el.dataset.next;   // done waving
    drawChoreFrame(el, now);
  }
}
setInterval(tickStreetLife, 100);

// ---------------------------------------------------------
// 2. A dog on a walk (yard.js: some people walking by have one)
// ---------------------------------------------------------
const WALK_DOG_SCALE = 1.2;

function maybeWalkDog() {
  if (Math.random() > 0.35) return null;   // about 1 in 3 walkers
  const coats = getPetCoats("dog").filter((c) => c.rarity === "common" || c.rarity === "uncommon");
  const el = document.createElement("div");
  el.className = "walk-dog";
  el.style.width = worldX(PET_SPRITES.dog.w * WALK_DOG_SCALE);
  el.style.height = worldY(PET_SPRITES.dog.h * WALK_DOG_SCALE);
  document.getElementById("room").appendChild(el);
  return { el, coat: pickRandom(coats.length ? coats : getPetCoats("dog")) };
}

// The dog trots a little ahead of its human, with steps (sprites-pets.js walk frames)
function moveWalkDog(n, now) {
  const dog = n.dog;
  dog.el.style.left = worldX(n.x + n.facing * 30);
  dog.el.style.top = worldY(n.y + 1);
  dog.el.style.zIndex = n.y + 1;
  const step = 1 + (Math.floor(now / 140) % 2);
  const image = "url(" + petPicture("dog", dog.coat, "round", "#1d1d2b", step) + ")";
  if (dog.el.style.backgroundImage !== image) dog.el.style.backgroundImage = image;
  dog.el.classList.toggle("left", n.facing === -1);
}

// ---------------------------------------------------------
// 3. Cars on the road in front of the yards
// ---------------------------------------------------------
let streetCarTimer = null;
const STREET_CAR = { w: 72, h: 30 };

// scenes.js: on in your yard and on visits, off everywhere else
function startStreetCars(on) {
  clearTimeout(streetCarTimer);
  document.querySelectorAll(".street-car").forEach((el) => el.remove());
  if (!on) return;
  const next = () => {
    streetCarTimer = setTimeout(() => { addStreetCar(); next(); }, randomBetween(9000, 22000));
  };
  streetCarTimer = setTimeout(() => { addStreetCar(); next(); }, randomBetween(2500, 6000));
}

// One car drives across (4-6 s). At dusk and night its headlights are on.
function addStreetCar() {
  const room = document.getElementById("room");
  if (!room || document.hidden) return;
  const left = Math.random() < 0.5;
  const lit = lightsAreOn();                       // game-clock.js
  const car = document.createElement("div");
  car.className = "street-car" + (left ? " left" : "") + (lit ? " lit" : "");
  car.style.top = worldY(left ? 352 : 368);        // two lanes: the far one goes left
  car.style.zIndex = left ? 395 : 400;             // in front of the sidewalk
  car.style.width = worldX(STREET_CAR.w);
  car.style.height = worldY(STREET_CAR.h);
  car.style.backgroundImage = "url(" + streetCarPicture(pickRandom(CAR_COLORS), lit) + ")";
  car.style.animationDuration = randomBetween(4, 6) + "s";
  if (lit) car.innerHTML = `<span class="beam"></span>`;   // the light on the road ahead
  room.appendChild(car);
  setTimeout(() => car.remove(), 6500);
}

// A little car on the maps (neighborhood.js, city-map.js): a picture with a headlight beam at night.
// The beam is INSIDE the car, so it drives along with it.
function carElement(picture) {
  const car = document.createElement("div");
  car.className = lightsAreOn() ? "lit" : "";
  car.style.backgroundImage = "url(" + picture + ")";
  if (lightsAreOn()) car.innerHTML = `<span class="beam"></span>`;
  return car;
}

// A car seen from the side, facing right, 72 × 30
function streetCarPicture(color, lit) {
  return cachedPicture("streetcar|" + color + "|" + lit, STREET_CAR.w, STREET_CAR.h, (p) => {
    const dark = shade(color, -0.3), light = shade(color, 0.3);
    p.rect(4, 13, 64, 11, color);                   // the body
    p.rect(4, 13, 64, 2, light);                    // shine along the top
    p.rect(4, 22, 64, 2, dark);                     // the bottom edge
    for (let i = 0; i < 9; i++) p.rect(18 + i, 13 - i, 30 - i * 2 + 6, 1, color);   // the roof slopes
    p.rect(22, 5, 30, 8, color);
    p.rect(24, 6, 12, 7, lit ? "#3a4560" : "#9fd4ec");   // windows (dark inside at night)
    p.rect(38, 6, 12, 7, lit ? "#3a4560" : "#9fd4ec");
    p.rect(25, 7, 3, 2, "#ffffff");                 // a glint
    p.rect(36, 6, 2, 17, dark);                     // the door line
    p.rect(40, 16, 4, 1, dark);                     // the door handle
    p.rect(65, 15, 3, 4, lit ? "#fff6c8" : "#ffe9a8");   // headlight
    p.rect(4, 15, 2, 4, lit ? "#ff4040" : "#c84040");    // tail light
    for (const x of [16, 56]) {                     // wheels
      p.ellipse(x, 24, 5, 5, "#2b2b2b");
      p.ellipse(x, 24, 2, 2, "#9aa3ad");
    }
    p.outline();
  });
}
