// =========================================================
// SPECIAL MATERIALS and BLUEPRINTS: the reasons to go OUT
//
// Your home makes COMMON things while you're away (home.js).
// Going out on a trip (outside.js) also brings:
//   - the place's SPECIAL MATERIAL (oak planks, copper wire, pearls...),
//     which your home can never make and the Market never sells
//   - sometimes a BLUEPRINT: the plans for better furniture.
//     Without the blueprint, you can't craft it.
// So upgrading your home means going out. The numbers are in
// game-rules.js (RULES.special).
//
// SECURITY NOTE: the dice roll in the browser for now. Later the SERVER
// must roll them and keep your blueprints, or players could edit the save.
// =========================================================

// Do you have what you need to craft this? (true if it needs no blueprint)
function hasBlueprint(recipeId) {
  return !blueprintPlace(recipeId) || state.blueprints.includes(recipeId);
}

// The blueprints still hidden at a place
function blueprintsLeft(placeId) {
  return (RULES.special.blueprints[placeId] || []).filter((id) => !state.blueprints.includes(id));
}

// All blueprints in the game, and how many you found
function blueprintCount() {
  const all = Object.values(RULES.special.blueprints).flat();
  return { found: all.filter((id) => state.blueprints.includes(id)).length, total: all.length };
}

// A nice name for anything you can own: "oak" -> "oak planks", "wood" -> "wood"
function thingName(thing) {
  const special = Object.values(RULES.special.materials).find((m) => m.id === thing);
  return special ? special.name.toLowerCase() : thing;
}

// The place's name, e.g. "woodworking" -> "Lumber yard"
function placeName(placeId) {
  return RULES.gathering.places[placeId].place;
}

// For sentences: "the lumber yard", "the pier" (never "the the pier")
function thePlace(placeId) {
  const name = placeName(placeId).toLowerCase();
  return name.startsWith("the ") ? name : "the " + name;
}

// Trips to this place without a blueprint (for the pity rule)
function tripsWithout(placeId) {
  return state.blueprintLuck[placeId] || 0;
}

// ---------------------------------------------------------
// What a trip finds (activities.js calls this when a trip ends)
// ---------------------------------------------------------
// Adds the special material and maybe a blueprint. Returns a text for the message.
// extraChance: more blueprint chance (a bird on a pet walk)
function rollTripFinds(placeId, hours, extraChance = 0) {
  const material = RULES.special.materials[placeId];
  const level = getLevel(state.traits[placeId]);
  let text = "";

  // 1. The special material
  const amountRoll = Math.random();
  const amount = getSpecialAmount(level, hours, amountRoll);
  if (amount > 0) {
    addResource(material.id, amount);
    text += " +" + amount + " " + material.name.toLowerCase() + "!";
  }

  // 2. Maybe a blueprint (if this place still hides some)
  const left = blueprintsLeft(placeId);
  if (left.length) {
    const pity = tripsWithout(placeId) >= RULES.special.pityTrips - 1;
    const roll = Math.random();
    const found = pity || roll < getBlueprintChance(hours) + extraChance;
    devLog("Trip finds at " + placeId + ": " + material.id + " roll " + amountRoll.toFixed(2) + " -> " + amount +
      ", blueprint roll " + roll.toFixed(2) + " vs " + Math.round(getBlueprintChance(hours) * 100) + "%" + (pity ? " (pity!)" : "") +
      (found ? " -> FOUND" : ""));
    if (found) {
      const recipeId = left[Math.floor(Math.random() * left.length)];
      state.blueprints.push(recipeId);
      state.blueprintLuck[placeId] = 0;
      text += " 📘 New blueprint: " + RULES.crafting.recipes[recipeId].name + "! You can craft it now.";
    } else {
      state.blueprintLuck[placeId] = tripsWithout(placeId) + 1;
    }
  }
  return text;
}

// ---------------------------------------------------------
// Texts for the Craft app and the trip menu
// ---------------------------------------------------------

// Under a recipe in the Craft app: "Blueprint found" or where to find it
function blueprintLine(recipeId) {
  const place = blueprintPlace(recipeId);
  if (!place) return "";
  return hasBlueprint(recipeId)
    ? `<div class="small blueprint-line found">${pixelIcon("blueprint")} Blueprint found</div>`
    : `<div class="small blueprint-line">${pixelIcon("lock")} Needs its blueprint: find it on trips to the <b>${placeName(place)}</b></div>`;
}

// On a place's page in the trip menu: its special material and blueprints
function placeFindsHtml(placeId) {
  const material = RULES.special.materials[placeId];
  const list = RULES.special.blueprints[placeId] || [];
  const left = blueprintsLeft(placeId);
  const pieces = list.map((id) => {
    const owned = state.blueprints.includes(id);
    return `<span class="set-piece ${owned ? "owned" : ""}" title="${RULES.crafting.recipes[id].name}${owned ? " (found)" : " (not found yet)"}">${furnitureThumb(id)}</span>`;
  }).join("");
  const pityLeft = RULES.special.pityTrips - tripsWithout(placeId);
  return `
    <div class="place-finds">
      <div>${pixelIcon(material.id)} Special here: <b>${material.name}</b> <span class="small">(only from trips)</span></div>
      <div class="small">${pixelIcon("blueprint")} Blueprints here: ${list.length - left.length} / ${list.length} found</div>
      <div class="set-pieces">${pieces}</div>
      <div class="small">${left.length
        ? "Chance per trip: " + RULES.gathering.trips.map((t) => t.hours + "h " + Math.round(getBlueprintChance(t.hours) * 100) + "%").join(" · ") +
          ". One is guaranteed within " + pityLeft + " trip" + (pityLeft === 1 ? "" : "s") + "."
        : "You found every blueprint here!"}</div>
    </div>`;
}

// "~1.4" special material on a trip button
function specialOnTrip(placeId, hours) {
  const material = RULES.special.materials[placeId];
  const expected = getSpecialExpected(getLevel(state.traits[placeId]), hours);
  return `${pixelIcon(material.id)}~${Math.round(expected * 10) / 10}`;
}

// The ✨ chip in the HUD: how many special materials you have (hover: the list)
function specialChipHtml() {
  const materials = Object.values(RULES.special.materials);
  const total = materials.reduce((sum, m) => sum + state.resources[m.id], 0);
  const title = materials.map((m) => m.name + ": " + state.resources[m.id]).join(", ");
  return `<span class="resource special-chip" title="Special materials (only from trips): ${title}">${pixelIcon("special")}<b>${total}</b></span>`;
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real blueprints, no repeats,
// and sane pity counters.
function setupBlueprints() {
  state.blueprints = [...new Set(state.blueprints.filter((id) => typeof id === "string" && blueprintPlace(id)))];
  const luck = {};
  for (const place of Object.keys(RULES.special.blueprints)) {
    const n = state.blueprintLuck[place];
    luck[place] = Number.isInteger(n) && n >= 0 ? Math.min(n, RULES.special.pityTrips) : 0;
  }
  state.blueprintLuck = luck;
}

// Dev panel cheats
function devAllBlueprints() {
  state.blueprints = Object.values(RULES.special.blueprints).flat();
  saveState();
  showMessage("Dev: you have every blueprint.");
}
function devForgetBlueprints() {
  state.blueprints = [];
  saveState();
  showMessage("Dev: blueprints forgotten.");
}
function devSpecials() {
  for (const m of Object.values(RULES.special.materials)) addResource(m.id, 10);
  saveState();
  updateHud();
  showMessage("Dev: +10 of every special material.");
}
