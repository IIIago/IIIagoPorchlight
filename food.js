// =========================================================
// FOOD (2026-12-12; S6 "simplify": every dish does something different)
// Cook dishes at home (Craft › Kitchen) from common materials, then EAT one:
// it helps for a few game hours, each dish in its own way:
//   🥞 Lumberjack pancakes -> more materials on trips
//   🍲 Fisher's chowder    -> luck: rare finds and blueprints twice as likely
//   🥪 Scrapper's sandwich -> safety: much less chance to come back sick or hurt
//   🥗 Garden salad        -> crafting is faster
//   🥧 Harvest pie         -> more XP from work, study, trips and crafting
//   🍵 Bargain tea         -> more hearts when you help your street
// Before, all six were "+30% materials at one place": six versions of the same
// reward. Now each dish is a real choice ("what do I need today?").
// From your back garden (2026-12-19, RULES.food.dishes with unlock: "garden"):
//   🥚 Farmhouse breakfast -> what you plant grows faster     🍎 Apple pie -> more gold from work
//   🍰 Strawberry cake -> shorter trips                        🍞 Sunflower bread -> stronger speed up clicks
//   🎃 Pumpkin soup -> cures you at once (it doesn't replace the dish you ate)
// ONE dish at a time (2026-12-28, the owner's decision: food must not stack). A new dish takes the place
// of the old one. (From 2026-12-19 until then: one meal AND one dessert.) "course" in the rules only sorts
// the Kitchen's list. A dish counts for activities you START while it lasts (saved on the activity, like your health).
// Cooking is quick (no timer), but you must be home, and it trains Cooking.
// Opens at player level 3. The numbers are in game-rules.js (RULES.food).
//
// Saved: state.food = { have: { pancakes: 2 }, cooked: 7, 
//   eaten: { dish, until } or null }
//
// SECURITY NOTE: all in the browser for now. Cooking checks the materials again,
// and the save is cleaned on load. Later the server keeps your food and the bonus.
// =========================================================

// How many dishes you cooked in all (the "Cook a dish" first step)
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

// The same as a list (empty or one), for the places that go through "your dishes"
const activeDishes = () => [activeDish()].filter(Boolean);

// Its id, to save on an activity: ["pancakes"]
const activeDishIds = () => activeDishes().map((eaten) => eaten.dish);

// The dish saved on an activity. (Up to 2: a trip that started before 2026-12-28 keeps the two it left with.
// Very old activities have only a name: "pancakes".)
function dishesOf(activity) {
  return [].concat((activity && activity.food) || []).slice(0, 2).map(getDish).filter(Boolean);   // getDish: a save can be edited
}

const foodHoursLeft = (eaten) => Math.ceil((eaten.until - Date.now()) / (RULES.secondsPerGameHour * 1000));

// ---------------------------------------------------------
// Cooking and eating
// ---------------------------------------------------------
// What a dish needs when YOU cook it (a Chef needs 25% less: careers.js)
const dishCost = (dish) => getDishCost(dish, careerEffect("cooking"));

// Why you can't cook it ("" = you can)
function whyCantCook(id) {
  const dish = getDish(id);
  if (!dish) return "Unknown dish";
  if (!isUnlocked("food")) return lockedShort("food");   // unlocks.js
  if (dish.unlock && !isUnlocked(dish.unlock)) return lockedShort(dish.unlock);
  if (state.activity && state.activity.type === "gather") return "You're " + activityLabel(state.activity) + ": cook when you're home";
  for (const [thing, amount] of Object.entries(dishCost(dish))) {
    if ((state.resources[thing] || 0) < amount) return "Need " + amount + " " + thingName(thing);
  }
  return "";
}

// SECURITY: checked again here, not only on the button
function cookDish(id) {
  if (whyCantCook(id)) return;
  const dish = getDish(id);
  for (const [thing, amount] of Object.entries(dishCost(dish))) addResource(thing, -amount);
  state.food.have[id] = dishCount(id) + 1;
  state.food.cooked++;
  const levels = addTraitXp("cooking", RULES.food.xp);   // cooking trains Cooking (the chef hat...)
  saveState();
  updateHud();
  noteDaily("cook");   // daily.js
  playSound("sizzle");
  showMessage(dish.icon + " You cooked " + dish.name + "! +" + RULES.food.xp + " Cooking XP." + (levels > 0 ? " 🎉 Cooking level " + getLevel(state.traits.cooking) + "!" : "") + " Eat it for: " + dish.short + ".");
  devLog("Cooked " + id + " (" + state.food.cooked + " in all)");
}

function eatDish(id) {
  const dish = getDish(id);
  if (!dish || dishCount(id) <= 0) return;
  // The soup cures you at once. Feeling fine? Keep it for later.
  if (dish.effect === "cure") {
    if (!feelingBad()) return showMessage(dish.icon + " You feel fine! Keep the soup for a bad day.");
    state.food.have[id]--;
    setHealth("healthy");   // health.js
    playSound("sip");
    return showMessage(dish.icon + " Warm and tasty. You feel much better!");
  }
  state.food.have[id]--;
  state.food.eaten = { dish: id, until: Date.now() + RULES.food.hours * RULES.secondsPerGameHour * 1000 };
  saveState();
  playSound("sip");
  showMessage(dish.icon + " Yum! " + dish.short + " for " + RULES.food.hours + " hours.");
  updateFoodChip();
}

// Sick, exhausted or injured (health.js)
const feelingBad = () => ["sick", "exhausted", "injured"].includes(state.health.status);

// What a dish does to an activity: the value of this effect ("haul", "luck"...), or 0.
// The dish is saved on the activity when it starts (activities.js), so eating
// something else halfway doesn't change a trip that's already going.
function foodEffect(activity, effect) {
  const dish = dishesOf(activity).find((d) => d.effect === effect);
  return dish ? dish.value : 0;
}

// The same, for the dishes that help you right now (hearts come any time, not from an activity)
function foodNow(effect) {
  return foodEffect({ food: activeDishIds() }, effect);
}

// A trip's materials with the dish it started with (minigame.js: tripHaul uses this)
function applyTripFood(haul, activity) {
  const bonus = foodEffect(activity, "haul");
  if (!bonus) return haul;
  const result = {};
  for (const thing in haul) result[thing] = Math.round(haul[thing] * (1 + bonus));
  return result;
}

// The trip buttons' preview with the dish you ate now (playtest: "+30% pancakes wasn't in '+32 fish'")
function previewTripFood(haul) {
  return applyTripFood(haul, { food: activeDishIds() });
}

// The report's line: what the dish did on this activity ("" if nothing)
function foodReportNote(activity) {
  const helps = { haul: activity.type === "gather", luck: activity.type === "gather", safe: true,
    craftSpeed: activity.type === "craft", xp: ["study", "gather", "craft"].includes(activity.type), hearts: false,
    gold: activity.type === "work", tripSpeed: activity.type === "gather", grow: false, clicks: false };
  return dishesOf(activity).filter((dish) => helps[dish.effect]).map((dish) => dish.icon + " " + dish.name + ": " + dish.short + ".").join(" ");
}

// ---------------------------------------------------------
// Craft › Kitchen (phone.js)
// ---------------------------------------------------------
function drawKitchenTab() {
  return `
    <p class="small">Cook (+${RULES.food.xp} Cooking XP), then <b>eat</b>: a dish helps for ${RULES.food.hours} hours.
      <b>One dish at a time</b>: a new one takes the place of the last one.</p>
    <div class="food-slots">${foodSlotHtml()}</div>
    <h3>Meals</h3>${courseHtml("meal")}
    <h3>Desserts</h3>${courseHtml("dessert")}`;
}

// The card with what you ate
function foodSlotHtml() {
  const eaten = activeDish();
  const dish = eaten && getDish(eaten.dish);
  return `<div class="food-slot ${dish ? "full" : ""}"><b>What you ate</b>
    ${dish ? `<span class="food-slot-dish">${dish.icon} <span>${dish.name}</span></span><span class="small">${dish.short}</span><span class="small">${foodHoursLeft(eaten)}h left</span>`
           : `<span class="small">Nothing yet</span>`}</div>`;
}

// The dishes of one course, each with Cook and Eat
function courseHtml(course) {
  const eaten = activeDish();
  let html = "";
  for (const [id, dish] of Object.entries(RULES.food.dishes)) {
    if (dish.course !== course) continue;
    if (dish.unlock && !isUnlocked(dish.unlock) && !dishCount(id)) continue;   // the garden's dishes come with the garden
    const reason = whyCantCook(id);
    const have = dishCount(id);
    // Eating this one ends another one? Say it before the tap. (The soup never takes a place.)
    const replaces = have && eaten && eaten.dish !== id && dish.effect !== "cure" ? getDish(eaten.dish) : null;
    html += `
      <div class="recipe">
        <div class="recipe-top">
          <span class="dish-icon">${dish.icon}</span>
          <div class="recipe-name"><b>${dish.name}</b><br><span class="small">${dish.short}</span></div>
        </div>
        <div class="small">${costHtml(dishCost(dish))}</div>
        <div class="dish-buttons">
          <button class="craft-button" data-cook="${id}" ${reason ? "disabled" : ""}>${reason || "Cook"}</button>
          <button class="craft-button" data-eat="${id}" ${have ? "" : "disabled"}>Eat (${have})</button>
        </div>
        ${replaces ? `<div class="small">Takes the place of: <span>${replaces.name}</span></div>` : ""}
      </div>`;
  }
  return html;
}

// ---------------------------------------------------------
// The HUD: the dish you ate and the hours left (next to your health)
// ---------------------------------------------------------
function updateFoodChip() {
  const chip = document.getElementById("food-chip");
  const eaten = activeDishes();
  chip.hidden = !eaten.length;
  if (!eaten.length) return;
  const text = eaten.map((e) => getDish(e.dish).icon + " " + foodHoursLeft(e) + "h").join(" ");   // "🥞 5h"
  if (chip.textContent !== text) chip.textContent = text;
  chip.title = eaten.map((e) => getDish(e.dish).name + ": " + getDish(e.dish).short + " (" + foodHoursLeft(e) + " hours left)").join("\n");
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
  // What you ate. From 2026-12-19 to 2026-12-28 there were two ({ meal, dessert }): the one that lasts
  // longest stays, and the other goes back to your dishes, so nobody loses food.
  const old = saved.eaten && typeof saved.eaten === "object" ? saved.eaten : {};
  const eaten = [old, old.meal, old.dessert].filter((e) => e && typeof e === "object" && getDish(e.dish)
    && Number.isFinite(e.until) && e.until > Date.now()
    && e.until <= Date.now() + RULES.food.hours * RULES.secondsPerGameHour * 1000)   // not longer than a real dish
    .sort((a, b) => b.until - a.until).map((e) => ({ dish: e.dish, until: e.until }));
  for (const extra of eaten.slice(1, 2)) have[extra.dish] = (have[extra.dish] || 0) + 1;
  state.food = {
    have,
    cooked: Number.isInteger(saved.cooked) && saved.cooked >= 0 ? saved.cooked : 0,
    eaten: eaten[0] || null,
    cookXp: saved.cookXp === true,
  };
  // Older saves: dishes cooked before cooking trained Cooking become Cooking XP, once
  // (so a chef hat you had doesn't lock again)
  if (!state.food.cookXp) {
    state.traits.cooking = (state.traits.cooking || 0) + state.food.cooked * RULES.food.xp;
    state.food.cookXp = true;
  }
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
