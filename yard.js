// =========================================================
// YARD
// Your house seen from the street (scenes.js shows it).
//   - the Craft app's Yard tab (phone): buy decorations for the yard
//   - neighbors walking by on the sidewalk
//
// SECURITY NOTE: like crafting, the browser checks the price and
// takes the gold. The server must do it later, or players could
// edit their save and decorate for free.
// =========================================================

// Where each new decoration first appears (world pixels, top-left
// corner), and its colors. Move it after with Edit layout.
const DECORATION_LOOKS = {
  flowers: { x: 216, y: 256, colors: { petals: "#ff7eb6" } },
  bush:    { x: 120, y: 248, colors: { leaves: "#4f9a3c" } },
  tree:    { x: 32,  y: 196, colors: { leaves: "#3f8f3a", trunk: "#7a4b2a" } },
  gnome:   { x: 400, y: 264, colors: { hat: "#e63946" } },
  // (y = top of the picture; its feet must land on the grass: 236 to 324)
  roses:      { x: 170, y: 270, colors: { roses: "#e63946" } },
  sunflowers: { x: 260, y: 240, colors: { petals: "#ffd93d" } },
  pineTree:   { x: 560, y: 196, colors: { leaves: "#2d6a4f" } },
  bench:      { x: 440, y: 262, colors: { wood: "#a0673a" } },
  grill:      { x: 520, y: 256, colors: { body: "#3d3d3d" } },
  pond:       { x: 60,  y: 270, colors: { water: "#4ea8de" } },
  birdbath:   { x: 360, y: 260, colors: { stone: "#b8b0a2" } },
  doghouse:   { x: 470, y: 240, colors: { walls: "#c0392b", roof: "#6d4c33" } },
  flamingo:   { x: 320, y: 262, colors: { pink: "#ff7eb6" } },
  fence:      { x: 0,   y: 290, colors: { paint: "#f4f1ea" } },
  lampPost:   { x: 280, y: 236, colors: { metal: "#3d3d3d" } },
  // New yard things (2026-12-12)
  appleTree:      { x: 100, y: 196, colors: { leaves: "#4c9a4c", trunk: "#7a4b2a" } },
  cherryTree:     { x: 480, y: 196, colors: { blossom: "#ffb7c5", trunk: "#6d4c33" } },
  vegetablePatch: { x: 40,  y: 270, colors: { wood: "#8d5a35" } },
  lavender:       { x: 220, y: 290, colors: { flowers: "#9b5de5" } },
  hammock:        { x: 420, y: 250, colors: { wood: "#8d5a35", cloth: "#e76f51" } },
  firePit:        { x: 300, y: 270, colors: {} },
  swing:          { x: 520, y: 228, colors: { frame: "#3d5a80", seat: "#e9c46a" } },
  picnicTable:    { x: 360, y: 266, colors: { wood: "#a0673a" } },
  sandbox:        { x: 150, y: 280, colors: { wood: "#c58b4e" } },
  sunLounger:     { x: 440, y: 280, colors: { wood: "#f4f1ea", cloth: "#4ea8de" } },
  stringLights:   { x: 240, y: 220, colors: { pole: "#4a3428" } },
  windChime:      { x: 200, y: 240, colors: { metal: "#c0c8d0" } },
  birdhouse:      { x: 580, y: 240, colors: { walls: "#e9c46a", roof: "#c0392b" } },
  fountain:       { x: 300, y: 236, colors: { stone: "#c9c2b5" } },
  stonePath:      { x: 280, y: 296, colors: { stone: "#a39c8f" } },
  gardenArch:     { x: 260, y: 216, colors: { wood: "#f4f1ea", roses: "#e63946" } },
  // House level decorations (house-look.js draws them)
  porchSwing:     { x: 400, y: 236, colors: { wood: "#f4f1ea", cushion: "#e07a5f" } },
  topiary:        { x: 140, y: 240, colors: { leaves: "#3f7d32", pot: "#c9c2b5" } },
  gazebo:         { x: 40,  y: 196, colors: { wood: "#f4f1ea", roof: "#6b4f3a" } },
  statue:         { x: 210, y: 228, colors: { stone: "#d9d4c7" } },
  grandFountain:  { x: 250, y: 244, colors: { stone: "#e3ddd0", water: "#7fbfdc" } },
  // Event decorations (seasons.js, sprites-events.js)
  scarecrow:   { x: 140, y: 230, colors: { shirt: "#c0392b", hat: "#8d6e63" } },
  snowman:     { x: 140, y: 248, colors: { scarf: "#e63946" } },
  reindeer:    { x: 410, y: 252, colors: { lights: "#e8d8a8" } },
  fireworks:   { x: 480, y: 270, colors: { box: "#3d5a80" } },
  partyLights: { x: 360, y: 220, colors: { lights: "#ff9f1c" } },
  // Weekly prizes (weekly-goal.js, sprites-weekly.js)
  wishingWell:  { x: 130, y: 232, colors: { roof: "#b5523b", stone: "#a9a397" } },
  flowerCart:   { x: 390, y: 254, colors: { wood: "#a0673a" } },
  streetFlag:   { x: 250, y: 228, colors: { cloth: "#3f7fbf" } },
  neighborSign: { x: 470, y: 240, colors: { wood: "#b98450" } },
};

// Flower beds get a random color, so a garden full of them looks alive
const PETAL_COLORS = ["#ff7eb6", "#ffd93d", "#f4f1ea", "#9b5de5", "#e63946", "#ff9f1c"];

// ---------------------------------------------------------
// Buying decorations
// ---------------------------------------------------------

// The yard's decorations (everything except the mailbox)
function yardDecorations() {
  return state.yard.objects.filter((item) => RULES.decorations.items[item.type]);
}

// What a decoration costs YOU now: plants, trees and the pond produce, so each copy costs more
function decorCost(decorId) {
  return getCraftCost(RULES.decorations.items[decorId].cost, 0, ownedCount(decorId), isProducer(decorId));   // crafting.js
}

// Says why you can't buy a decoration, or "" if you can.
function whyCantBuy(decorId) {
  const decor = RULES.decorations.items[decorId];
  if (decor.event === "street") return "Only from helping your street (Quests › Weekly)";   // weekly-goal.js
  if (decor.event) return "Only from Quests › Events";   // seasons.js: event items aren't sold here
  const locked = whyLocked(decor.need);                   // unlocks.js: a bigger house opens some
  if (locked) return "🔒 Needs " + locked;
  if (yardDecorations().length >= RULES.decorations.max) return "Yard is full";
  const cost = decorCost(decorId);
  for (const thing in cost) {
    const missing = cost[thing] - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Needs " + missing + " more " + thingName(thing);   // blueprints.js
  }
  return "";
}

// Pays and puts the decoration in the yard.
function buyDecoration(decorId) {
  if (!Object.hasOwn(RULES.decorations.items, decorId)) return;   // only real decorations
  const decor = RULES.decorations.items[decorId];
  if (whyCantBuy(decorId) !== "") return;

  const cost = decorCost(decorId);
  for (const thing in cost) {
    if (thing === "gold") addGold(-cost[thing]);
    else addResource(thing, -cost[thing]);
  }
  updateHud();
  const id = placeDecoration(decorId);
  // Place it yourself (crafting.js, playtest 2c): you step out into your yard, and the new
  // decoration waits for you in edit mode. Drag it where you like, then ✓.
  state.toPlace.push(id);
  saveState();
  closePhoneIfOpen();                       // help-jobs.js
  if (currentScene !== "yard") enterScene("yard");   // scenes.js: out the door you go
  playSound("pop");
  notify(decor.icon + " " + decor.name + " is ready: place it in your yard!");
}

// Adds a decoration to the yard (when bought, or from the dev panel).
function placeDecoration(decorId) {
  const looks = DECORATION_LOOKS[decorId];
  const sprite = FURNITURE_SPRITES[decorId];

  // Each new one a bit to the right of the last, so they don't pile up
  const sameKind = state.yard.objects.filter((item) => item.type === decorId).length;
  const x = 20 + ((looks.x - 20 + sameKind * 44) % (WORLD.width - 40 - sprite.w));

  const colors = { ...looks.colors };
  if (decorId === "flowers") colors.petals = pickRandom(PETAL_COLORS);

  const id = decorId + "-" + Date.now() + "-" + sameKind;   // unique
  state.yard.objects.push({
    id,
    name: RULES.decorations.items[decorId].name,
    type: decorId,
    x: x,
    y: looks.y,
    colors: colors,
  });
  saveState();
  if (currentScene === "yard") drawRoom();
  return id;
}

// Removes all decorations (dev panel). The mailbox stays.
function removeDecorations() {
  state.yard.objects = state.yard.objects.filter((item) => !RULES.decorations.items[item.type]);
  saveState();
  if (currentScene === "yard") drawRoom();
}

// CRAFT app, Yard tab: first the sections (Flowers & trees, Outdoor fun, Yard decor),
// then the decorations of the section you picked (appSection: phone.js).
function drawCraftYard() {
  const items = RULES.decorations.items;
  const sections = RULES.decorations.sections;
  const inSection = (section) => Object.keys(items).filter((id) => items[id].section === section);
  let html = `
    <p class="small">Decorations: ${yardDecorations().length} / ${RULES.decorations.max}</p>
    ${currentScene === "yard" ? "" : `<button class="back" data-scene="yard">${pixelIcon("house")} See your yard</button>`}`;

  // 1. No section picked: the list of sections
  if (!appSection || !sections.includes(appSection)) {
    for (const section of sections) {
      const ids = inSection(section);
      const fresh = ids.some((id) => isNewLook("decor:" + id)) ? ` <span class="new-tag">NEW</span>` : "";   // unlocks.js
      html += sectionButton(section, furnitureThumb(ids[0]), ids.length + " items" + fresh);
    }
    return html;
  }

  // 2. One section: its decorations
  html += `<h3>${appSection}</h3>`;
  for (const id of inSection(appSection)) {
    const decor = items[id];
    seeLater("decor:" + id);   // unlocks.js: the NEW tag goes when you leave this page
    const reason = whyCantBuy(id);
    html += `
      <div class="recipe" data-recipe="${id}">
        <div class="recipe-top">
          ${furnitureThumb(id)}
          <div class="recipe-name"><b>${decor.name}</b>${isNewLook("decor:" + id) ? ` <span class="new-tag">NEW</span>` : ""}</div>
        </div>
        ${homeInfoLine(id)}
        <div class="small">${costHtml(decorCost(id))}${costNote(id, decor.cost)}</div>
        <button class="craft-button" data-decor="${id}" ${reason ? "disabled" : ""}>${reason || "Build"}</button>
      </div>`;
  }
  return html + `<p class="small">Move them with the pencil button in the yard.</p>`;
}

// ---------------------------------------------------------
// Neighbors walking by (only while you look at the yard)
// For now they're made up. Later: real players from your neighborhood!
// ---------------------------------------------------------
const neighbors = [];        // the people on the sidewalk right now
let neighborLooks = null;    // a few "regulars", made once
let neighborTimer = null;    // when the next one shows up
let neighborLoop = null;     // moves them, 30 times per second

// A random look from the Appearance app's choices (appearance.js)
function randomLook() {
  const look = {};
  for (const field in LOOK_OPTIONS) {
    const options = LOOK_OPTIONS[field];
    look[field] = pickRandom(Array.isArray(options) ? options : Object.keys(options));
  }
  if (Math.random() < 0.6) look.beard = "none";   // beards are less common
  if (Math.random() < 0.5) look.accessory = "none";   // decorations too
  if (Math.random() < 0.7) look.hat = "none";         // and hats
  if (Math.random() < 0.92) look.back = "none";       // wings are rare!
  return Math.random() < 0.5 ? { ...look, ...pickRandom(Object.values(OUTFITS)).look } : look;   // or a whole outfit (appearance.js)
}

// Starts (or stops) people walking by. scenes.js calls this.
function startNeighbors(on) {
  clearTimeout(neighborTimer);
  clearInterval(neighborLoop);
  neighbors.forEach((n) => { n.el.remove(); if (n.dog) n.dog.el.remove(); });
  neighbors.length = 0;
  if (!on) return;

  // 8 regulars: the same faces come back, like a real street
  // (and the game only draws 8 sets of pictures, not thousands)
  if (!neighborLooks) neighborLooks = Array.from({ length: 8 }, randomLook);

  scheduleNeighbor(1000);
  neighborLoop = setInterval(moveNeighbors, 1000 / 30);
}

// Waits a bit, then someone walks in (max 3 at a time)
function scheduleNeighbor(ms) {
  neighborTimer = setTimeout(() => {
    if (neighbors.length < 3) addNeighbor();
    scheduleNeighbor(randomBetween(3000, 9000));
  }, ms);
}

function addNeighbor() {
  const facing = Math.random() < 0.5 ? 1 : -1;   // walking right or left
  const n = {
    x: facing === 1 ? -20 : WORLD.width + 20,     // start just off the screen
    y: Math.round(randomBetween(330, 348)),       // somewhere on the sidewalk
    speed: randomBetween(36, 60),                 // pixels per second
    facing: facing,
    // never two twins on the sidewalk at once (playtest: "two identical people in front of my yard")
    look: pickRandom(neighborLooks.filter((look) => !neighbors.some((other) => other.look === look))),
    el: document.createElement("div"),
    dog: maybeWalkDog(),                          // street-life.js: sometimes walking a dog
  };
  n.el.className = "character neighbor";
  n.el.innerHTML = `<div class="sprite"></div>`;
  document.getElementById("room").appendChild(n.el);
  neighbors.push(n);
}

function moveNeighbors() {
  const now = performance.now();
  for (const n of [...neighbors]) {   // [...] = a copy, so we can remove while looping
    n.x += (n.facing * n.speed) / 30;

    // Walked off the screen? Gone.
    if (n.x < -40 || n.x > WORLD.width + 40) {
      n.el.remove();
      if (n.dog) n.dog.el.remove();
      neighbors.splice(neighbors.indexOf(n), 1);
      continue;
    }

    n.el.style.left = worldX(n.x);
    n.el.style.top = worldY(n.y);
    n.el.style.zIndex = n.y;   // depth, like everyone else

    const pose = Math.floor(now / FRAME_MS) % 2 ? "stand" : "walkA";
    const sprite = n.el.firstChild;
    const image = "url(" + getCharacterPicture("side", pose, false, n.look, "healthy") + ")";
    if (sprite.style.backgroundImage !== image) sprite.style.backgroundImage = image;
    sprite.classList.toggle("flip", n.facing === -1);
    if (n.dog) moveWalkDog(n, now);   // street-life.js
  }
}
