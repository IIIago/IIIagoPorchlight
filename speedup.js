// =========================================================
// SPEED UP (players' feedback, 2026-12-15): "we can't skip or speed up timers"
// Three ways to make the activity you're doing end sooner:
//   1. CLICK      -> the 👆 button (or your character while they craft or work at home).
//                    Each click takes a few seconds off, and is one more hammer strike.
//                    Clicks can take off 80% of the time at most.
//   2. DRINKS     -> energy drinks: 30 min, 1 h, 2 h or 6 h off. Drink as many as you like.
//                    From the Market (Drinks tab) and the daily missions (daily.js).
//   3. MINI-GAMES -> each point takes a bit off the timer (minigame.js).
//
// How it works: an activity ends at state.activity.endsAt (activities.js). We just move
// that moment closer. The progress bar compares the time left with the FULL time, so it jumps ahead too.
//   state.activity.cut      -> ms taken off so far, by anything
//   state.activity.clickCut -> ms taken off by clicks only (they have a limit)
//   state.clicks            -> all the clicks that counted, ever (a ranking: ranking.js)
//   state.drinks            -> { small: 2, big: 1 } the drinks you have
//
// The numbers are in game-rules.js (RULES.speedUp).
// SECURITY NOTE: the browser moves the timer, so a cheater could end everything at once
// (they already can: the timer is in the save). Later the SERVER keeps the timer, counts
// the clicks (never more than maxPerSecond) and takes the drinks.
// =========================================================

// Can the timer go faster now? (not in the first-day tutorial: those timers are short already)
function canSpeedUp() {
  return !!state.activity && !tutorialActive() && !minigameOpen() && Date.now() < state.activity.endsAt;
}

// How long the activity takes WITHOUT any speed up, in ms
function fullActivityMs(activity) {
  return activity.endsAt - activity.startedAt + (Number(activity.cut) || 0);
}

// Takes ms off the timer (never past "now"). Returns how much it really took off.
function cutActivity(ms) {
  const activity = state.activity;
  const cut = Math.max(0, Math.min(ms, activity.endsAt - Date.now()));
  activity.endsAt -= cut;
  activity.cut = (Number(activity.cut) || 0) + cut;
  return cut;
}

// ---------------------------------------------------------
// 1. Clicking
// ---------------------------------------------------------
// How much clicks can still take off this activity, in ms (0 = they did their 80%)
function clickCutLeft() {
  const activity = state.activity;
  return activity ? getClickCutLeft(fullActivityMs(activity), Number(activity.clickCut) || 0) : 0;   // game-rules.js
}
const clickShareText = () => Math.round(RULES.speedUp.click.maxShare * 100) + "%";

let lastSpeedClick = 0;      // when the last click counted
let speedSaveTimer = null;   // saving 10 times a second would be slow: we save once, a bit later

// One click. x, y = where (for the little "-15 sec")
function speedClick(x, y) {
  if (!canSpeedUp()) return;
  const now = performance.now();
  if (now - lastSpeedClick < 1000 / RULES.speedUp.click.maxPerSecond) return;   // faster than a hand: an auto-clicker
  lastSpeedClick = now;
  track("speed:click");   // metrics.js
  const left = clickCutLeft();
  if (left < 1) return showMessage("Clicks can take off up to " + clickShareText() + " of the time. For the rest, use an energy drink or wait!");

  const strength = 1 + foodNow("clicks");   // food.js: a Sunflower bread. (The most clicks can take off stays the same.)
  const cut = cutActivity(Math.min(left, getClickCut(fullActivityMs(state.activity)) * strength));   // game-rules.js
  state.activity.clickCut = (Number(state.activity.clickCut) || 0) + cut;
  state.clicks++;
  strikeNow();
  floatSpeedText(cut, x, y);
  noteDaily("clicks");   // daily.js
  clearTimeout(speedSaveTimer);
  speedSaveTimer = setTimeout(saveState, 500);
  afterSpeedUp();
}

// One extra hammer strike (or a little hop at the computer), right now.
// It plays ON TOP of the normal animation: stop clicking and the normal rhythm is back.
function strikeNow() {
  const building = character.state === "crafting";
  const once = { duration: 100 };
  if (building) {
    character.el.querySelector(".craft-hammer").animate([{ rotate: "-45deg" }, { rotate: "118deg" }, { rotate: "-45deg" }], once);
    character.el.querySelector(".craft-spark").animate([{ opacity: 1 }, { opacity: 0 }], once);
  }
  character.el.querySelector(".sprite").animate([{ translate: "0 -5%" }, { translate: "0 0" }], once);
  tripSceneBoost += RULES.speedUp.click.sceneBoostMs;   // trip-scenes.js: the trip's picture jumps ahead too
  const button = document.querySelector("#activity-card [data-speed-click]");
  if (button) button.animate([{ scale: "0.92" }, { scale: "1" }], once);
  playSound(building ? "knock" : "click");
}

// "-15 sec" floats up from your click
function floatSpeedText(ms, x, y) {
  if (!Number.isFinite(x) || ms < 1000) return;
  const el = document.createElement("span");
  el.className = "speed-float";
  el.textContent = "-" + durationText(ms / 1000);   // activities.js
  el.style.left = x + "px";
  el.style.top = y + "px";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

// Show the new time right away (and finish, if that was the last second)
function afterSpeedUp() {
  updateActivityCard();   // trip-scenes.js
  drawSpeedPopup();
  checkActivity();        // activities.js
}

// ---------------------------------------------------------
// 2. Energy drinks
// ---------------------------------------------------------
function isDrink(id) {
  return Object.hasOwn(RULES.speedUp.drinks, id);
}

function drinkCount(id) {
  return isDrink(id) ? state.drinks[id] || 0 : 0;
}

function allDrinks() {
  return Object.keys(RULES.speedUp.drinks).reduce((sum, id) => sum + drinkCount(id), 0);
}

function addDrink(id, amount) {
  if (!isDrink(id)) return;
  state.drinks[id] = Math.max(0, drinkCount(id) + amount);
  saveState();
}

// How much time a drink takes off, in real seconds
function drinkSeconds(id) {
  return RULES.speedUp.drinks[id].hours * RULES.secondsPerGameHour;
}

// SECURITY: the id comes from a button, so check everything again here
function useDrink(id) {
  if (!canSpeedUp() || drinkCount(id) <= 0) return;
  const cut = cutActivity(drinkSeconds(id) * 1000);
  track("speed:drink");   // metrics.js
  addDrink(id, -1);   // (also saves)
  playSound("sip");
  showMessage("⚡ " + RULES.speedUp.drinks[id].name + ": -" + durationText(cut / 1000));
  devLog("Drink " + id + ": -" + Math.round(cut / 1000) + " s");
  afterSpeedUp();
}

function whyCantBuyDrink(id) {
  if (!isDrink(id)) return "Not sold here";
  const price = RULES.speedUp.drinks[id].price;
  return state.gold < price ? "Need 🪙 " + price : "";
}

function buyDrink(id) {
  if (whyCantBuyDrink(id) !== "") return;   // check again: never trust the click
  track("buy:drink");   // metrics.js
  addGold(-RULES.speedUp.drinks[id].price);
  addDrink(id, 1);
  updateHud();
  showMessage("Bought: " + RULES.speedUp.drinks[id].name);
}

// One drink: its name, rarity, what it does, how many you have, and a button
//   buying = true -> the Market    false -> the Speed up window
function drinkRow(id, buying) {
  const drink = RULES.speedUp.drinks[id];
  const why = whyCantBuyDrink(id);
  const button = buying
    ? `<button class="craft-button" data-buy-drink="${id}" ${why ? "disabled" : ""}>${why || `Buy ${pixelIcon("gold")} ${drink.price}`}</button>`
    : `<button class="craft-button" data-use-drink="${id}" ${drinkCount(id) && canSpeedUp() ? "" : "disabled"}>Drink</button>`;
  return `
    <div class="recipe drink-row">
      <div class="drink-info"><b>${drink.name}</b> ${rarityChip(drink.rarity)}</div>
      <div class="drink-info">
        <span class="small"><b>-${durationText(drinkSeconds(id))}</b> · <span>You have ${drinkCount(id)}</span></span>
        ${button}
      </div>
    </div>`;
}

// Market › Drinks (phone.js)
function drawDrinksShop() {
  return `
    <p class="small">Energy drinks make what you're doing end sooner. Drink as many as you like, one after the other!</p>
    ${Object.keys(RULES.speedUp.drinks).map((id) => drinkRow(id, true)).join("")}`;
}

// ---------------------------------------------------------
// The Speed up window (the 🥤 button on the activity card)
// ---------------------------------------------------------
function openSpeedPopup() {
  if (!canSpeedUp()) return;
  closePhoneIfOpen();   // help-jobs.js: one window at a time
  document.getElementById("speed-popup").hidden = false;
  drawSpeedPopup();
}

function closeSpeedPopup() {
  document.getElementById("speed-popup").hidden = true;
}

// Puts html in an element, only if it changed (a button that's replaced while
// you press it would lose the click)
function setHtmlIfNew(id, html) {
  const el = document.getElementById(id);
  if (el.dataset.lastHtml === html) return;
  el.dataset.lastHtml = html;
  el.innerHTML = html;
}

// Also called every second by main.js, so the time left is right
function drawSpeedPopup() {
  if (document.getElementById("speed-popup").hidden) return;
  if (!canSpeedUp()) return closeSpeedPopup();   // it just ended
  setHtmlIfNew("speed-timer", drawTimer());      // phone.js (apart: it changes every second)
  const gameShare = Math.round(getMinigameTimeShare(getMinigameMaxPoints()) * 100);
  setHtmlIfNew("speed-content", `
    ${speedButtonHtml()}
    ${canPlayMinigame() ? `<button class="craft-button" data-speed-game>🎮 Mini-game · up to -${gameShare}% time</button>` : ""}
    ${Object.keys(RULES.speedUp.drinks).map((id) => drinkRow(id, false)).join("")}
    ${isUnlocked("market") ? `<button class="link-button" data-speed-shop>🛒 Buy energy drinks</button>`
      : `<p class="small">Daily missions give energy drinks. The Market sells them from level 4.</p>`}`);
}

// The big 👆 button (the activity card has its own, smaller one)
function speedButtonHtml() {
  if (!canSpeedUp()) return "";
  if (clickCutLeft() < 1) return `<button class="craft-button speed-button" disabled>👆 Clicks did their ${clickShareText()}</button>`;
  return `<button class="craft-button speed-button" data-speed-click>👆 Click fast to speed up!</button>`;
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupSpeedUp() {
  // SECURITY: the save can be edited. Keep only real drinks and whole numbers.
  const saved = state.drinks && typeof state.drinks === "object" ? state.drinks : {};
  state.drinks = {};
  for (const id of Object.keys(RULES.speedUp.drinks)) {
    if (Number.isInteger(saved[id]) && saved[id] > 0) state.drinks[id] = Math.min(saved[id], 999);
  }

  // "pointerdown" (the moment you press), not "click": the phone redraws its timer every
  // second, and a button that's replaced between press and release would lose the click.
  document.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("[data-speed-click]");
    const onCharacter = !!character.el && character.el.contains(event.target) && !editingLayout;   // busy at home
    if (button || onCharacter) speedClick(event.clientX, event.clientY);
  });
  // The keyboard (Enter / Space on the button): a click without a pointer has detail 0
  document.addEventListener("click", (event) => {
    if (event.detail === 0 && event.target.closest("[data-speed-click]")) speedClick();
  });

  document.getElementById("speed-close").addEventListener("click", closeSpeedPopup);
  document.getElementById("speed-popup").addEventListener("click", (event) => {
    const drink = event.target.closest("[data-use-drink]");
    if (drink) useDrink(drink.dataset.useDrink);
    if (event.target.closest("[data-speed-game]")) openMinigame();   // minigame.js (closes this window)
    if (event.target.closest("[data-speed-shop]")) { closeSpeedPopup(); openAppTab("market", "drinks"); }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSpeedPopup();
  });
  // Market › Drinks: Buy
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    const buy = event.target.closest("[data-buy-drink]");
    if (buy) { buyDrink(buy.dataset.buyDrink); refreshPhone(); }
  });
}
