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

// Where each crafted furniture appears in the room, and its colors.
// (x, y, width, height in % of the room, like the starting furniture)
// Moving furniture freely comes later; for now each has a fixed place.
//
// spot = where the character stands to use it, measured FROM the
// furniture (dx, dy), plus the interaction (see interactions.js).
const FURNITURE_LOOKS = {
  ball:  { x: 62, y: 89, width: 3.5, height: 5.6, colors: { color: "#e63946" },
           spot: { dx: -3, dy: 5.6, action: "kickBall" } },      // just left of the ball
  chair: { x: 70, y: 64, width: 7,   height: 22,  colors: { wood: "#a0522d", seat: "#e9c46a" },
           spot: { dx: 3.5, dy: 22, action: "readOnChair" } },   // sitting on the seat
  lamp:  { x: 39, y: 46, width: 6,   height: 42,  colors: { shade: "#f4a261", metal: "#444444" },
           spot: { dx: 7, dy: 44, action: "useLamp" } },         // next to the lamp
  sofa:  { x: 40, y: 64, width: 22,  height: 24,  colors: { fabric: "#6d597a" },
           spot: { dx: 11, dy: 22.5, action: "sitOnSofa" } },    // in the middle of the seat
  tv:    { x: 10, y: 14, width: 18,  height: 20,  colors: { frame: "#222222", screen: "#3d405b" },
           spot: { dx: 9, dy: 79, action: "watchTV" } },         // on the floor, under the TV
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

  const recipe = RULES.crafting.recipes[recipeId];
  const looks = FURNITURE_LOOKS[recipeId];

  state.room.objects.push({
    id: recipeId + "-" + Date.now(),   // unique, e.g. "chair-1765390000000"
    name: recipe.name,
    type: recipeId,
    x: looks.x, y: looks.y, width: looks.width, height: looks.height,
    colors: { ...looks.colors },
    spot: null,   // null: the spot comes from FURNITURE_LOOKS (see getSpot)
  });
  saveState();
  drawRoom();
}

// Removes all crafted furniture (dev panel, for testing).
function removeCraftedFurniture() {
  state.room.objects = state.room.objects.filter((item) => !RULES.crafting.recipes[item.type]);
  saveState();
  drawRoom();
}
