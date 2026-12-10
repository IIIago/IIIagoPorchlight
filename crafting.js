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

// Where each crafted furniture appears in the room (world pixels,
// top-left corner of its picture), and the colors it's drawn with.
// Moving furniture freely comes later; for now each has a fixed place.
//
// spot = where the character's FEET go to use it, measured FROM the
// furniture (dx, dy), plus the interaction (see interactions.js).
const FURNITURE_LOOKS = {
  ball:  { x: 180, y: 168, colors: { color: "#e63946" },
           spot: { dx: -8, dy: 8, action: "kickBall" } },       // just left of the ball
  chair: { x: 24, y: 140, colors: { wood: "#8d5a35", seat: "#e9c46a" },
           spot: { dx: 9, dy: 24, action: "readOnChair" } },    // sitting on the seat
  lamp:  { x: 46, y: 128, colors: { shade: "#f4a261", metal: "#4a4a4a" },
           spot: { dx: 16, dy: 42, action: "useLamp" } },       // just right of the lamp
  sofa:  { x: 220, y: 148, colors: { fabric: "#6d597a" },
           spot: { dx: 28, dy: 28, action: "sitOnSofa" } },     // middle of the seat
  tv:    { x: 66, y: 12, colors: { frame: "#2b2b2b", screen: "#2b2d42" },
           spot: { dx: 20, dy: 90, action: "watchTV" } },       // on the floor, under the TV
};

// Is this furniture already in the room? (one of each, for now)
function ownsFurniture(recipeId) {
  return state.room.objects.some((item) => item.type === recipeId);
}

// How much of something you have: "gold" or a resource name.
function amountOwned(thing) {
  return thing === "gold" ? state.gold : state.resources[thing];
}

// Says why you can't craft something, or returns "" if you can.
function whyCantCraft(recipeId) {
  const recipe = RULES.crafting.recipes[recipeId];

  if (ownsFurniture(recipeId)) return "✅ In your room";
  if (state.activity) return "Busy";

  if (recipe.trait && getLevel(state.traits[recipe.trait]) < recipe.level) {
    return "Needs " + recipe.trait + " Lv " + recipe.level;
  }

  for (const thing in recipe.cost) {
    const missing = recipe.cost[thing] - amountOwned(thing);
    if (missing > 0) return "Needs " + missing + " more " + thing;
  }
  return "";   // empty text = nothing stops you
}

// Starts crafting: pay the cost, then start the timer.
function startCraft(recipeId) {
  const recipe = RULES.crafting.recipes[recipeId];
  if (!recipe) return;                     // only real recipes
  if (whyCantCraft(recipeId) !== "") return;

  // Pay. Negative numbers remove gold / resources.
  for (const thing in recipe.cost) {
    if (thing === "gold") addGold(-recipe.cost[thing]);
    else addResource(thing, -recipe.cost[thing]);
  }
  updateHud();

  startActivity({ type: "craft", recipe: recipeId, hours: recipe.hours });
}

// Puts a new furniture in the room (when crafting ends, or from the dev panel).
function placeFurniture(recipeId) {
  if (ownsFurniture(recipeId)) return;

  state.room.objects.push(createFurnitureItem(recipeId));
  saveState();
  drawRoom();
}

// A new furniture item, in its default place, with its default colors.
function createFurnitureItem(recipeId) {
  const looks = FURNITURE_LOOKS[recipeId];
  return {
    id: recipeId + "-" + Date.now(),   // unique, e.g. "chair-1765390000000"
    name: RULES.crafting.recipes[recipeId].name,
    type: recipeId,
    x: looks.x,
    y: looks.y,
    colors: { ...looks.colors },
    spot: null,   // null: the spot comes from FURNITURE_LOOKS (see getSpot)
  };
}

// Removes all crafted furniture (dev panel, for testing).
function removeCraftedFurniture() {
  state.room.objects = state.room.objects.filter((item) => !RULES.crafting.recipes[item.type]);
  saveState();
  drawRoom();
}
