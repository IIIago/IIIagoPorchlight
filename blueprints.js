// =========================================================
// SPECIAL MATERIALS and BLUEPRINTS: the reasons to go OUT
//
// Your home makes COMMON things while you're away (home.js).
// Going out on a trip (outside.js) also brings:
//   - the place's SPECIAL MATERIAL (oak planks, copper wire, pearls...),
//     which your home can never make and the Market never sells
//   - sometimes a BLUEPRINT: the plans for better furniture.
//     Without the blueprint, you can't craft it. A blueprint is USED UP
//     when you craft (decided 2026-12-11, fun pass F7): each piece needs
//     its own blueprint, so trips stay worth it and nobody spams pianos.
//     state.blueprints      -> every blueprint you EVER found (for the lists)
//     state.blueprintCopies -> how many of each you HAVE now: { piano: 2 }
// So upgrading your home means going out. The numbers are in
// game-rules.js (RULES.special).
//
// SECURITY NOTE: the dice roll in the browser for now. Later the SERVER
// must roll them and keep your blueprints, or players could edit the save.
// =========================================================

// Do you have what you need to craft this? (true if it needs no blueprint)
function hasBlueprint(recipeId) {
  return !blueprintPlace(recipeId) || blueprintCopies(recipeId) > 0;
}

// How many copies of this blueprint you have
function blueprintCopies(recipeId) {
  return state.blueprintCopies[recipeId] || 0;
}

// Crafting uses one copy (crafting.js calls this when you start)
function useBlueprint(recipeId) {
  if (!blueprintPlace(recipeId) || blueprintCopies(recipeId) <= 0) return;
  state.blueprintCopies[recipeId]--;
}

// The blueprints you never found at a place
function blueprintsLeft(placeId) {
  return (RULES.special.blueprints[placeId] || []).filter((id) => !state.blueprints.includes(id));
}

// The blueprints found on the trip that just ended (activities.js shows them in the report)
let tripBlueprintsFound = [];

// All blueprints in the game, and how many you found
function blueprintCount() {
  const all = Object.values(RULES.special.blueprints).flat();
  return { found: all.filter((id) => state.blueprints.includes(id)).length, total: all.length };
}

// A nice name for anything you can own: "oak" -> "oak planks", "wood" -> "wood"
function thingName(thing) {
  const special = [...Object.values(RULES.special.materials), ...Object.values(RULES.special.rare.materials)].find((m) => m.id === thing);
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
// luck: × the blueprint chance (a Fisher's chowder doubles it, food.js)
function rollTripFinds(placeId, hours, extraChance = 0, luck = 1) {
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

  // 2. A RARE material, only for specialists (S1: trait level 5+ here)
  const rare = RULES.special.rare.materials[placeId];
  const rareExpected = rare ? getRareExpected(level, hours) * luck : 0;   // 0 below level 5 (game-rules.js)
  const rareAmount = Math.floor(rareExpected) + (Math.random() < rareExpected % 1 ? 1 : 0);
  if (rareAmount > 0) {
    addResource(rare.id, rareAmount);
    text += " 💎 +" + rareAmount + " " + rare.name.toLowerCase() + " (only specialists find it)!";
  }

  // 3. Maybe a blueprint. Every place always has some (they're used up when you craft).
  //    One you never found is more likely (RULES.special.newBlueprintChance).
  const all = RULES.special.blueprints[placeId] || [];
  const left = blueprintsLeft(placeId);
  if (all.length) {
    const pity = tripsWithout(placeId) >= RULES.special.pityTrips - 1;
    const roll = Math.random();
    const found = pity || roll < getBlueprintChance(hours, level) * luck + extraChance;
    devLog("Trip finds at " + placeId + ": " + material.id + " roll " + amountRoll.toFixed(2) + " -> " + amount +
      ", blueprint roll " + roll.toFixed(2) + " vs " + Math.round(getBlueprintChance(hours, level) * 100) + "%" + (pity ? " (pity!)" : "") +
      (found ? " -> FOUND" : ""));
    if (found) {
      const pickNew = left.length && Math.random() < RULES.special.newBlueprintChance;
      const pool = pickNew ? left : all;
      const recipeId = pool[Math.floor(Math.random() * pool.length)];
      const isNew = !state.blueprints.includes(recipeId);
      if (isNew) state.blueprints.push(recipeId);
      state.blueprintCopies[recipeId] = blueprintCopies(recipeId) + 1;
      state.blueprintLuck[placeId] = 0;
      tripBlueprintsFound.push({ recipeId, isNew });
      text += " 📘 " + (isNew ? "New blueprint" : "Blueprint") + ": " + RULES.crafting.recipes[recipeId].name + "! You can craft one.";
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
  const copies = blueprintCopies(recipeId);
  return copies > 0
    ? `<div class="small blueprint-line found">${pixelIcon("blueprint")} You have ${copies} blueprint${copies === 1 ? "" : "s"} (crafting uses one)</div>`
    : `<div class="small blueprint-line">${pixelIcon("lock")} Needs a blueprint: find one on trips to ${thePlace(place)}</div>`;
}

// "25%": a trip's blueprint chance at your level (on the trip buttons, outside.js)
const blueprintPercent = (placeId, hours) => Math.round(getBlueprintChance(hours, getLevel(state.traits[placeId])) * 100) + "%";

// On a place's page in the trip menu: its special material and blueprints
function placeFindsHtml(placeId) {
  const material = RULES.special.materials[placeId];
  const list = RULES.special.blueprints[placeId] || [];
  const left = blueprintsLeft(placeId);
  const pieces = list.map((id) => {
    const owned = state.blueprints.includes(id);
    const copies = blueprintCopies(id);
    return `<span class="set-piece ${owned ? "owned" : ""}" title="${RULES.crafting.recipes[id].name}${owned ? " (you have " + copies + ")" : " (not found yet)"}">${furnitureThumb(id)}</span>`;
  }).join("");
  const pityLeft = RULES.special.pityTrips - tripsWithout(placeId);
  return `
    <div class="place-finds">
      <div>${pixelIcon(material.id)} Special here: <b>${material.name}</b> <span class="small">(only from trips)</span></div>
      ${rareLineHtml(placeId)}
      <div class="small">${pixelIcon("blueprint")} Blueprints here: ${list.length - left.length} / ${list.length} found</div>
      <div class="set-pieces">${pieces}</div>
      <div class="small">The chance is on each trip below. One is guaranteed within ${pityLeft} trip${pityLeft === 1 ? "" : "s"}. Each blueprint is used up when you craft.</div>
      <div class="small">Every ${getTrait(placeId).name} level: +${Math.round(RULES.special.chance.perLevel * 100)}% chance. Trips and studying raise it.</div>
    </div>`;
}

// The rare material of a place: who can find it, and how far you are (S1)
function rareLineHtml(placeId) {
  const rare = RULES.special.rare.materials[placeId];
  if (!rare) return "";
  const need = RULES.special.rare.minLevel;
  const level = getLevel(state.traits[placeId]);
  const trait = getTrait(placeId);
  return `<div>${pixelIcon(rare.id)} 💎 Rare: <b>${rare.name}</b> <span class="small">${level >= need
    ? "(you're a specialist: you find it here!)"
    : "(only specialists: " + trait.name + " " + need + "+. You: " + level + ")"}</span></div>`;
}

// "~1.4" special material on a trip button
function specialOnTrip(placeId, hours) {
  const material = RULES.special.materials[placeId];
  const expected = getSpecialExpected(getLevel(state.traits[placeId]), hours);
  return `${pixelIcon(material.id)}~${Math.round(expected * 10) / 10}`;
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real blueprints, no repeats,
// and sane pity counters.
function setupBlueprints() {
  state.blueprints = [...new Set(state.blueprints.filter((id) => typeof id === "string" && blueprintPlace(id)))];
  // Copies: saves from before F7 had none (blueprints were forever): 1 free copy of each you found
  // (only a MISSING field means an old save: a broken one gets nothing, or editing it would be a free-blueprint trick)
  const old = state.blueprintCopies === undefined;
  const valid = state.blueprintCopies && typeof state.blueprintCopies === "object" && !Array.isArray(state.blueprintCopies);
  const saved = old ? Object.fromEntries(state.blueprints.map((id) => [id, 1])) : valid ? state.blueprintCopies : {};
  state.blueprintCopies = {};
  for (const id of state.blueprints) {
    const n = saved[id];
    state.blueprintCopies[id] = Number.isInteger(n) && n >= 0 ? Math.min(n, 99) : 0;
  }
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
  for (const id of state.blueprints) state.blueprintCopies[id] = blueprintCopies(id) + 5;
  saveState();
  showMessage("Dev: +5 copies of every blueprint.");
}
function devForgetBlueprints() {
  state.blueprints = [];
  state.blueprintCopies = {};
  saveState();
  showMessage("Dev: blueprints forgotten.");
}
function devSpecials() {
  for (const m of Object.values(RULES.special.materials)) addResource(m.id, 10);
  saveState();
  updateHud();
  showMessage("Dev: +10 of every special material.");
}
