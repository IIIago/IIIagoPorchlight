// =========================================================
// THE WANDERING MERCHANT (2026-12-12)
// Now and then Marlo, a traveling merchant, stops at your door for a few
// hours with 3 random deals:
//   swap      -> give some of what you have MOST of, get what you have LEAST of (+25% worth)
//   sell      -> Marlo buys your extra materials for gold (better than the Market)
//   special   -> a special material for some common ones
//   blueprint -> a copy of a blueprint, for gold (rare)
// Each deal can be taken once. The deals are rolled when Marlo arrives,
// from what's in your bag (game-rules.js: getMerchantDeals).
// Opens at player level 4. The numbers are in game-rules.js (RULES.merchant).
//
// Saved: state.merchant = { until, deals: [{ kind, give, get, blueprint, done }] } or null
//        state.merchantRolledHour = the last game hour we rolled for a visit
//
// SECURITY NOTE: the deals and the trades happen in the browser, so a player could edit
// them. Every trade is checked again before it happens (you really have what you give),
// and the save is cleaned on load. Later the server rolls the deals and does the trades.
// =========================================================

const MERCHANT_NAME = "Marlo";
const MERCHANT_LINES = [
  "Psst! Fresh from the road. Have a look!",
  "My cart is heavy and my feet are tired. Let's trade!",
  "I heard you've got plenty of something. I've got plenty of other things!",
  "Only here for a little while. Fair deals, friend!",
  "Every town has what another town needs. That's my whole job!",
];

const gameHourMsM = () => RULES.secondsPerGameHour * 1000;

// Is the merchant at your door right now?
function merchantHere() {
  return !!state.merchant && Date.now() < state.merchant.until;
}

// ---------------------------------------------------------
// Arriving and leaving
// ---------------------------------------------------------
// Every second (main.js): time to leave? A new game hour: does the merchant come?
// Hours you were away count too (max one day), so you may find the merchant when you come back.
function merchantTick() {
  if (state.merchant && !merchantHere()) merchantLeaves();
  const hour = Math.floor(Date.now() / gameHourMsM());
  if (!Number.isInteger(state.merchantRolledHour) || state.merchantRolledHour > hour) state.merchantRolledHour = hour;
  if (hour === state.merchantRolledHour) return updateMerchantButton();
  const missed = Math.min(hour - state.merchantRolledHour, 24);
  state.merchantRolledHour = hour;
  saveState();
  if (!state.merchant && isUnlocked("merchant") && !tutorialActive()) {
    const chance = 1 - Math.pow(1 - RULES.merchant.chancePerGameHour, missed);   // at least once in "missed" hours
    if (Math.random() < chance) merchantArrives();
  }
  updateMerchantButton();
}

// The blueprints Marlo may sell: ones you never found first, else any
function merchantBlueprints() {
  const all = Object.values(RULES.special.blueprints).flat();
  const missing = all.filter((id) => !state.blueprints.includes(id));
  return missing.length ? missing : all;
}

function merchantArrives() {
  const deals = getMerchantDeals(state.resources, merchantBlueprints()).map((deal) => ({ ...deal, done: false }));
  state.merchant = { until: Date.now() + RULES.merchant.stayGameHours * gameHourMsM(), deals, line: pickRandom(MERCHANT_LINES) };
  saveState();
  notify("🧳 " + MERCHANT_NAME + ", a wandering merchant, stopped at your door! " + deals.length + " deals, for " + RULES.merchant.stayGameHours + " hours.");
  showMessage("🧳 A wandering merchant is at your door! Click the 🧳 button to see the deals.");
  playSound("knock");
  setTimeout(() => playSound("knock"), 250);
  devLog("Merchant: " + JSON.stringify(deals));
  updateMerchantButton();
}

function merchantLeaves() {
  state.merchant = null;
  saveState();
  closeMerchant();
  updateMerchantButton();
}

// ---------------------------------------------------------
// Trading
// ---------------------------------------------------------
// (amountOwned(thing) -> how much gold or material you have: crafting.js)

// Why you can't take this deal ("" = you can)
function whyCantTakeDeal(deal) {
  if (!merchantHere()) return "The merchant left.";
  if (deal.done) return "Done!";
  for (const [thing, amount] of Object.entries(deal.give)) {
    if (amountOwned(thing) < amount) return "You have " + amountOwned(thing) + " " + (thing === "gold" ? "gold" : thingName(thing)) + ".";
  }
  return "";
}

// Takes a deal. SECURITY: everything is checked again here, not only in the button.
function takeDeal(index) {
  const deal = state.merchant && state.merchant.deals[index];
  if (!deal || whyCantTakeDeal(deal)) return;
  for (const [thing, amount] of Object.entries(deal.give)) {
    if (thing === "gold") addGold(-amount);
    else addResource(thing, -amount);
  }
  const got = [];
  for (const [thing, amount] of Object.entries(deal.get || {})) {
    if (thing === "gold") addGold(amount);
    else addResource(thing, amount);
    got.push(amount + " " + (thing === "gold" ? "gold" : thingName(thing)));
  }
  if (deal.blueprint) {
    if (!state.blueprints.includes(deal.blueprint)) state.blueprints.push(deal.blueprint);
    state.blueprintCopies[deal.blueprint] = blueprintCopies(deal.blueprint) + 1;   // blueprints.js
    got.push("a blueprint: " + RULES.crafting.recipes[deal.blueprint].name);
  }
  deal.done = true;
  saveState();
  updateHud();
  playSound("coin");
  notify("🧳 You traded with " + MERCHANT_NAME + ": you got " + got.join(" and ") + ".");
  devLog("Merchant deal " + index + " taken");
  drawMerchant();
  updateMerchantButton();   // one deal fewer on the button
}

// ---------------------------------------------------------
// The merchant's window
// ---------------------------------------------------------
function openMerchant() {
  if (!merchantHere()) return;
  document.getElementById("merchant-popup").hidden = false;
  playSound("open");
  drawMerchant();
}

function closeMerchant() {
  document.getElementById("merchant-popup").hidden = true;
}

// One side of a deal as icons: { wood: 20 } -> [wood] 20 (a blueprint: its picture and name)
function dealSideHtml(things, blueprint) {
  if (blueprint) return `${furnitureThumb(blueprint)} 📘 ${RULES.crafting.recipes[blueprint].name} blueprint`;
  return costHtml(things);   // phone.js: icons + numbers
}

const DEAL_TITLES = { swap: "Swap", sell: "Marlo buys", special: "Something special", blueprint: "A rare blueprint!" };

function drawMerchant() {
  const content = document.getElementById("merchant-content");
  if (!merchantHere()) return closeMerchant();
  content.innerHTML = `
    <p class="merchant-line">“${state.merchant.line || MERCHANT_LINES[0]}”</p>
    <p class="small"><span class="merchant-left"></span> Each deal once.</p>
    ${state.merchant.deals.map((deal, i) => {
      const why = whyCantTakeDeal(deal);
      return `
      <div class="merchant-deal ${deal.done ? "done" : ""}">
        <b>${DEAL_TITLES[deal.kind]}</b>
        <div class="merchant-trade">
          <span>You give<br>${costHtml(deal.give)}</span>
          <span class="merchant-arrow">➜</span>
          <span>You get<br>${dealSideHtml(deal.get, deal.blueprint)}</span>
        </div>
        <button class="craft-button" data-deal="${i}" ${why ? "disabled" : ""}>${deal.done ? "✔ Traded" : why || "Trade!"}</button>
      </div>`;
    }).join("")}`;
  drawMerchantTimeLeft();
}

// "Leaving in 2h" (only this line changes every second, so the buttons stay put)
function drawMerchantTimeLeft() {
  const el = document.querySelector("#merchant-content .merchant-left");
  if (!el || !merchantHere()) return;
  const hours = Math.ceil((state.merchant.until - Date.now()) / gameHourMsM());
  el.textContent = "Leaving in " + hours + " hour" + (hours === 1 ? "" : "s") + ".";
}

// The 🧳 button (bottom left) while the merchant is here, with the time left
function updateMerchantButton() {
  const button = document.getElementById("merchant-button");
  const here = merchantHere();
  button.hidden = !here;
  if (here) {
    const hours = Math.ceil((state.merchant.until - Date.now()) / gameHourMsM());
    const open = state.merchant.deals.filter((d) => !d.done).length;
    const text = "🧳 Merchant · " + open + " deal" + (open === 1 ? "" : "s") + " · " + hours + "h";
    if (button.textContent !== text) button.textContent = text;
    drawMerchantTimeLeft();
  }
}

// ---------------------------------------------------------
// Setup (main.js): check the saved merchant (a save can be edited)
// ---------------------------------------------------------
function validDeal(deal) {
  const things = (obj) => obj && typeof obj === "object" && Object.entries(obj).every(([thing, n]) =>
    (thing === "gold" || Object.hasOwn(RULES.market.prices, thing) || isSpecial(thing)) && Number.isInteger(n) && n > 0 && n <= 10000);
  if (!deal || !Object.hasOwn(DEAL_TITLES, deal.kind) || !things(deal.give)) return false;
  if (deal.kind === "blueprint") return Object.hasOwn(RULES.crafting.recipes, deal.blueprint) && !!blueprintPlace(deal.blueprint);
  return things(deal.get) && !deal.blueprint;
}

function setupMerchant() {
  const m = state.merchant;
  const ok = m && typeof m === "object" && Number.isFinite(m.until) && Array.isArray(m.deals)
    && m.deals.length <= RULES.merchant.deals && m.deals.every(validDeal)
    && m.until <= Date.now() + RULES.merchant.stayGameHours * gameHourMsM();   // not longer than a real visit
  state.merchant = ok ? { until: m.until, line: MERCHANT_LINES.includes(m.line) ? m.line : MERCHANT_LINES[0],
    deals: m.deals.map((d) => ({ kind: d.kind, give: d.give, get: d.get, blueprint: d.blueprint, done: d.done === true })) } : null;

  document.getElementById("merchant-button").addEventListener("click", openMerchant);
  document.getElementById("merchant-close").addEventListener("click", closeMerchant);
  document.getElementById("merchant-popup").addEventListener("click", (event) => {
    const button = event.target.closest("[data-deal]");
    if (button) takeDeal(Number(button.dataset.deal));
  });
  updateMerchantButton();
}
