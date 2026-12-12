// =========================================================
// FOOD (2026-12-12)
// Cook dishes at home (Craft › Kitchen) from common materials, then EAT one
// before a trip: every dish helps at ONE place (+30% materials) for a few hours.
//   🥞 Lumberjack pancakes -> the lumber yard   🍲 Fisher's chowder -> the pier
//   🥪 Scrapper's sandwich -> the scrapyard     🥗 Garden salad     -> the park
//   🥧 Harvest pie         -> the farm          🍵 Bargain tea      -> the thrift market
// One dish at a time: eating another one replaces it. The bonus counts for trips you
// START while it lasts (saved on the trip, like your health).
// Cooking is quick (no timer), but you must be home: not while you're out on a trip.
// Opens at player level 3. The numbers are in game-rules.js (RULES.food).
//
// Saved: state.food = { have: { pancakes: 2 }, cooked: 7, eaten: { dish, until } or null }
//
// SECURITY NOTE: all in the browser for now. Cooking checks the materials again,
// and the save is cleaned on load. Later the server keeps your food and the bonus.
// =========================================================

// How many dishes you cooked in all (unlocks the chef hat, the Bistro curtains...)
function dishesCooked() {
  return state.food ? state.food.cooked : 0;
}

// A dish's rules, or null. SECURITY: Object.hasOwn, so "__proto__" isn't a dish.
function getDish(id) {
  return Object.hasOwn(RULES.food.dishes, id) ? RULES.food.dishes[id] : null;
}

// How many of a dish you have
function dishCount(id) {
  return getDish(id) && Object.hasOwn(state.food.have, id) ? state.food.have[id] : 0;
}

// The dish you ate that still helps, or null
function activeDish() {
  const eaten = state.food.eaten;
  return eaten && Date.now() < eaten.until ? eaten : null;
}

// ---------------------------------------------------------
// Cooking and eating
// ---------------------------------------------------------
// Why you can't cook it ("" = you can)
function whyCantCook(id) {
  const dish = getDish(id);
  if (!dish) return "Unknown dish";
  if (!isUnlocked("food")) return "🔒 Level " + getUnlock("food").level;
  if (state.activity && state.activity.type === "gather") return "You're out on a trip";
  for (const [thing, amount] of Object.entries(dish.cost)) {
    if ((state.resources[thing] || 0) < amount) return "Need " + amount + " " + thingName(thing);
  }
  return "";
}

// SECURITY: checked again here, not only on the button
function cookDish(id) {
  if (whyCantCook(id)) return;
  const dish = getDish(id);
  for (const [thing, amount] of Object.entries(dish.cost)) addResource(thing, -amount);
  state.food.have[id] = dishCount(id) + 1;
  state.food.cooked++;
  saveState();
  updateHud();
  playSound("sizzle");
  showMessage(dish.icon + " You cooked " + dish.name + "! Eat it before a trip to " + thePlace(dish.place) + ".");
  devLog("Cooked " + id + " (" + state.food.cooked + " in all)");
}

function eatDish(id) {
  const dish = getDish(id);
  if (!dish || dishCount(id) <= 0) return;
  state.food.have[id]--;
  state.food.eaten = { dish: id, until: Date.now() + RULES.food.hours * RULES.secondsPerGameHour * 1000 };
  saveState();
  playSound("sip");
  showMessage(dish.icon + " Yum! +" + Math.round(RULES.food.bonus * 100) + "% materials on trips to " + thePlace(dish.place) + " for " + RULES.food.hours + " hours.");
  updateFoodChip();
}

// The dish that helps THIS trip (activities.js saves it when a trip starts), or null
function dishForTrip(traitId) {
  const eaten = activeDish();
  return eaten && RULES.food.dishes[eaten.dish].place === traitId ? eaten.dish : null;
}

// A trip's materials with the dish it started with (minigame.js: tripHaul uses this)
function applyTripFood(haul, activity) {
  const dish = getDish(activity.food);
  if (!dish || dish.place !== activity.trait) return haul;   // a save can be edited
  const result = {};
  for (const thing in haul) result[thing] = Math.round(haul[thing] * (1 + RULES.food.bonus));
  return result;
}

// ---------------------------------------------------------
// Craft › Kitchen (phone.js)
// ---------------------------------------------------------
function drawKitchenTab() {
  const eaten = activeDish();
  const now = eaten ? RULES.food.dishes[eaten.dish] : null;
  const hoursLeft = eaten ? Math.ceil((eaten.until - Date.now()) / (RULES.secondsPerGameHour * 1000)) : 0;
  let html = `
    <p class="small">Cook a dish, then <b>eat it before a trip</b>: +${Math.round(RULES.food.bonus * 100)}% materials
      at its place for ${RULES.food.hours} hours. One dish at a time. Dishes cooked: ${dishesCooked()}</p>
    ${now ? `<p class="food-now">${now.icon} <b>${now.name}</b>: +${Math.round(RULES.food.bonus * 100)}% at ${thePlace(now.place)} · ${hoursLeft}h left</p>` : ""}`;
  for (const [id, dish] of Object.entries(RULES.food.dishes)) {
    const reason = whyCantCook(id);
    const have = dishCount(id);
    const place = RULES.gathering.places[dish.place];
    html += `
      <div class="recipe">
        <div class="recipe-top">
          <span class="dish-icon">${dish.icon}</span>
          <div class="recipe-name"><b>${dish.name}</b><br><span class="small">${place.icon} +${Math.round(RULES.food.bonus * 100)}% at ${thePlace(dish.place)}</span></div>
        </div>
        <div class="small">${costHtml(dish.cost)}</div>
        <div class="dish-buttons">
          <button class="craft-button" data-cook="${id}" ${reason ? "disabled" : ""}>${reason || "Cook"}</button>
          <button class="craft-button" data-eat="${id}" ${have ? "" : "disabled"} title="${eaten ? "Eating replaces the dish you ate before" : ""}">Eat (${have})</button>
        </div>
      </div>`;
  }
  return html;
}

// ---------------------------------------------------------
// The HUD: the dish you ate and the hours left (next to your health)
// ---------------------------------------------------------
function updateFoodChip() {
  const chip = document.getElementById("food-chip");
  const eaten = activeDish();
  chip.hidden = !eaten;
  if (!eaten) return;
  const dish = RULES.food.dishes[eaten.dish];
  const hours = Math.ceil((eaten.until - Date.now()) / (RULES.secondsPerGameHour * 1000));
  const text = dish.icon + " " + hours + "h";
  if (chip.textContent !== text) chip.textContent = text;
  chip.title = dish.name + ": +" + Math.round(RULES.food.bonus * 100) + "% materials on trips to " + thePlace(dish.place) + " (" + hours + " hours left)";
}

// ---------------------------------------------------------
// Setup (main.js): check the saved food (a save can be edited)
// ---------------------------------------------------------
function setupFood() {
  const saved = state.food && typeof state.food === "object" ? state.food : {};
  const have = {};
  for (const id of Object.keys(RULES.food.dishes)) {
    const n = saved.have && saved.have[id];
    if (Number.isInteger(n) && n > 0) have[id] = Math.min(n, 999);
  }
  const e = saved.eaten;
  const eatenOk = e && Object.hasOwn(RULES.food.dishes, e.dish) && Number.isFinite(e.until)
    && e.until <= Date.now() + RULES.food.hours * RULES.secondsPerGameHour * 1000;   // not longer than a real meal
  state.food = {
    have,
    cooked: Number.isInteger(saved.cooked) && saved.cooked >= 0 ? saved.cooked : 0,
    eaten: eatenOk ? { dish: e.dish, until: e.until } : null,
  };
  // The Kitchen's buttons (one listener for the phone's screen, like phone.js)
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    const cook = event.target.closest("[data-cook]");
    const eat = event.target.closest("[data-eat]");
    if (cook) cookDish(cook.dataset.cook);
    if (eat) eatDish(eat.dataset.eat);
    if (cook || eat) refreshPhone();
  });
  updateFoodChip();
}
