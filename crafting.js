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

// Where each crafted furniture first appears in the room (world pixels,
// top-left corner of its picture), and the colors it's drawn with.
// After that, you can move it with "Edit layout" (layout.js).
const FURNITURE_LOOKS = {
  ball:  { x: 360, y: 336, colors: { color: "#e63946" } },
  chair: { x: 48, y: 280, colors: { wood: "#8d5a35", seat: "#e9c46a" } },
  lamp:  { x: 92, y: 256, colors: { shade: "#f4a261", metal: "#4a4a4a" } },
  sofa:  { x: 440, y: 296, colors: { fabric: "#6d597a" } },
  tv:    { x: 132, y: 24, colors: { frame: "#2b2b2b", screen: "#2b2d42" } },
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
    return "Needs " + getTrait(recipe.trait).name + " Lv " + recipe.level;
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
  };
}

// Removes all crafted furniture (dev panel, for testing).
function removeCraftedFurniture() {
  state.room.objects = state.room.objects.filter((item) => !RULES.crafting.recipes[item.type]);
  saveState();
  drawRoom();
}
