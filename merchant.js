// =========================================================
// THE WANDERING MERCHANT (2026-12-12)
// Now and then Marlo, a traveling merchant, stops at your door for a few
// hours with 3 random deals. EVERY deal is good for you: what you get is worth at least 25% more
// than what you give (RULES.merchant.dealBonus, counted with the Market's buy prices):
//   swap      -> give some of what you have MOST of, get what you have LEAST of
//   sell      -> Marlo buys your extra materials for gold (much better than the Market)
//   special   -> special materials for some common ones, or a rare one for gold
//   blueprint -> a copy of a blueprint, for gold (rare)
// Each deal can be taken once. The deals are rolled when Marlo arrives,
// from what's in your bag (game-rules.js: getMerchantDeals).
// Opens at player level 4. The numbers are in game-rules.js (RULES.merchant).
// Marlo STANDS in your yard, next to the door: click Marlo to see the deals.
// (Not at home? The Market app has a button for his deals while he waits.)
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
  if (hour === state.merchantRolledHour) return drawMerchantTimeLeft();
  const missed = Math.min(hour - state.merchantRolledHour, 24);
  state.merchantRolledHour = hour;
  saveState();
  if (!state.merchant && isUnlocked("merchant") && !tutorialActive()) {
    const chance = 1 - Math.pow(1 - RULES.merchant.chancePerGameHour, missed);   // at least once in "missed" hours
    if (Math.random() < chance) merchantArrives();
  }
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
  smallToasts.push({ icon: "bag", text: MERCHANT_NAME + " is at your door!", open: openMerchant });   // street-social.js: once, a tap opens his deals
  drawSceneIfVisitor();   // neighbors.js: Marlo appears if you're looking at the yard
  playSound("knock");
  setTimeout(() => playSound("knock"), 250);
  devLog("Merchant: " + JSON.stringify(deals));
}

function merchantLeaves() {
  state.merchant = null;
  saveState();
  drawSceneIfVisitor();   // Marlo leaves the yard
  closeMerchant();
}

// ---------------------------------------------------------
// Marlo in your yard (2026-12-12): a traveler with a wide feathered hat,
// a long coat, a grey beard and a HUGE backpack (a bedroll on top, pots on the sides)
// ---------------------------------------------------------
// Marlo's body uses the normal character drawing (sprites-character.js) with this look
const MERCHANT_LOOK = {
  skin: "#c68642", hair: "#d9d9d9", hairStyle: "short", face: "oval", eyes: "happy", nose: "button",
  mouth: "smile", beard: "full", accessory: "none", top: "jacket", shirt: "#7a4b2a", bottom: "cargo", pants: "#4a5a3a",
};
const MERCHANT_W = 48;   // the picture: wider and taller than a person (the hat and the backpack)
const MERCHANT_H = 56;
let merchantPicture = null;   // made once (the body picture has to load first)

// Makes Marlo's picture: the backpack, then the body, then the hat on top.
// The body is a picture already, so we wait for it to load, then copy it in.
function makeMerchantPicture(done) {
  if (merchantPicture) return done(merchantPicture);
  const body = new Image();
  body.onload = () => {
    // Drawn at 2× (art pass 2): the body picture is 64 × 96 since Scale2x. Drawn at 1× it came out
    // twice too big and cut off, so Marlo looked like a white box (2026-12-18: players tapped the
    // visiting neighbor at the door instead, thinking it was him).
    const canvas = document.createElement("canvas");
    canvas.width = MERCHANT_W * 2;
    canvas.height = MERCHANT_H * 2;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.scale(2, 2);   // the drawing below still counts in 48 × 56
    const r = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    // THE BACKPACK (behind): canvas bag, straps, a rolled blanket on top, pots hanging
    r(6, 18, 36, 26, "#8a6a3e"); r(6, 18, 36, 2, "#a8865a"); r(40, 18, 2, 26, "#6d5230");
    r(10, 26, 28, 2, "#6d5230"); r(10, 36, 28, 2, "#6d5230");        // straps across
    r(8, 12, 32, 7, "#b5523b"); r(8, 12, 32, 2, "#d0705a"); r(8, 17, 32, 2, "#8a3b29");   // the bedroll
    r(2, 28, 6, 6, "#9aa0a6"); r(3, 27, 4, 1, "#c9ced3"); r(4, 34, 2, 2, "#5c6166");    // a pot
    r(40, 30, 6, 5, "#c08a3e"); r(41, 29, 4, 1, "#e0b060");                         // a lantern
    // THE BODY (32 × 48), in the middle at the bottom
    ctx.drawImage(body, 8, 8, 32, 48);   // the fine 64 × 96 picture into a 32 × 48 box (full detail at 2×)
    // THE HAT: a wide brim at the forehead, a tall crown, a band, and a feather
    r(6, 9, 36, 3, "#5b3a6e"); r(6, 9, 36, 1, "#7a5491");            // brim
    r(14, 1, 20, 8, "#5b3a6e"); r(14, 1, 20, 1, "#7a5491"); r(32, 1, 2, 8, "#46295a");    // crown
    r(14, 6, 20, 2, "#e9c46a");                                        // gold band
    r(31, 0, 3, 2, "#e76f51"); r(33, 1, 3, 3, "#e76f51"); r(35, 3, 3, 3, "#f4a261");     // feather
    merchantPicture = canvas.toDataURL();
    done(merchantPicture);
  };
  body.src = getCharacterPicture("down", "stand", false, MERCHANT_LOOK, "healthy");
}

// Your yard (scenes.js extras): Marlo stands left of the door, on the path
function drawMerchantInYard(roomEl) {
  if (!merchantHere()) return;
  const x = 186, y = 236;   // left of the path, in front of the crate
  const el = document.createElement("div");
  el.className = "scene-extra neighbor-standing merchant-standing";
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.style.width = worldX(MERCHANT_W);
  el.style.height = worldY(MERCHANT_H);
  el.style.zIndex = depthInFront(x, y, MERCHANT_W, MERCHANT_H);   // room.js: no tree or bench on top of him
  el.title = "Trade with " + MERCHANT_NAME;
  el.innerHTML = `<span class="neighbor-bubble">🧳</span><span class="visitor-tag merchant-tag">${MERCHANT_NAME} · Trade</span>`;
  // A tap opens his deals. Safety net for iPhones (2026-12-18): Safari sometimes drops the "click"
  // after a tap, so a finger lifted on him (that didn't move: not a swipe) opens them too.
  const open = () => {
    if (editingLayout || !document.getElementById("merchant-popup").hidden) return;   // already open: once is enough
    playSound("coins");
    openMerchant();
  };
  let down = null;
  el.addEventListener("pointerdown", (event) => { down = { x: event.clientX, y: event.clientY }; });
  el.addEventListener("pointerup", (event) => {
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 10) open();
    down = null;
  });
  el.addEventListener("click", open);
  el.addEventListener("contextmenu", (event) => event.preventDefault());   // a long press: no phone menu
  makeMerchantPicture((picture) => { el.style.backgroundImage = "url(" + picture + ")"; });
  roomEl.appendChild(el);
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
  track("merchant:deal");   // metrics.js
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
  playSound("coins");
  notify("🧳 You traded with " + MERCHANT_NAME + ": you got " + got.join(" and ") + ".");
  devLog("Merchant deal " + index + " taken");
  // All deals taken? Marlo packs up and moves on (the playtest saw "3 deals" on a merchant with nothing left)
  if (state.merchant.deals.every((d) => d.done)) {
    showMessage("🧳 " + MERCHANT_NAME + ": \"Sold out! See you on my next trip, friend!\"");
    return merchantLeaves();
  }
  drawMerchant();
}

// ---------------------------------------------------------
// The merchant's window
// ---------------------------------------------------------
let merchantOpenedAt = 0;   // when the window opened (the tap that opened it must not also trade)
function openMerchant() {
  if (!merchantHere()) return;
  merchantOpenedAt = performance.now();
  document.getElementById("merchant-popup").hidden = false;
  playSound("open");
  drawMerchant();
}

function closeMerchant() {
  document.getElementById("merchant-popup").hidden = true;
}

// What you get is worth this much gold
const dealGets = (deal) => (deal.blueprint ? RULES.merchant.blueprint.value : getDealWorth(deal.get));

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
        <div class="small merchant-worth"><span>Worth</span> ${pixelIcon("gold")} ${getDealWorth(deal.give)} ➜ ${pixelIcon("gold")} <b>${dealGets(deal)}</b></div>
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

// While Marlo waits, the Market app shows this on top (market.js): his deals from anywhere, also on a trip.
// (Until 2026-12-20 a small bag sat on the house button: players hit it when they only wanted to go home.)
function merchantMarketButton() {
  return merchantHere() ? `<button class="craft-button" data-open-merchant>🧳 <span>${MERCHANT_NAME} is at your door: see the deals</span></button>` : "";
}

// ---------------------------------------------------------
// Setup (main.js): check the saved merchant (a save can be edited)
// ---------------------------------------------------------
function validDeal(deal) {
  const things = (obj) => obj && typeof obj === "object" && Object.entries(obj).every(([thing, n]) =>
    (thing === "gold" || Object.hasOwn(RULES.market.prices, thing) || isSpecial(thing)) && Number.isInteger(n) && n > 0 && n <= 10000);
  if (!deal || !Object.hasOwn(DEAL_TITLES, deal.kind) || !things(deal.give)) return false;
  if (deal.kind === "blueprint") return Object.hasOwn(RULES.crafting.recipes, deal.blueprint) && !!blueprintPlace(deal.blueprint);
  return things(deal.get) && Object.keys(deal.get).length === 1 && !deal.blueprint;
}

// Deals he brought before 2027-01-01 could be bad ones: now every deal gives you more than you give
function makeDealGood(deal) {
  if (deal.done || dealGets(deal) >= getDealWorth(deal.give) * RULES.merchant.dealBonus) return deal;
  const thing = deal.blueprint ? null : Object.keys(deal.get)[0];
  if (Object.hasOwn(deal.give, "gold")) return { ...deal, give: { gold: getDealPrice(dealGets(deal)) } };   // you pay less
  return { ...deal, get: { [thing]: getDealAmount(deal.give, thing) } };                                    // you get more
}

function setupMerchant() {
  const m = state.merchant;
  const ok = m && typeof m === "object" && Number.isFinite(m.until) && Array.isArray(m.deals)
    && m.deals.length <= RULES.merchant.deals && m.deals.every(validDeal)
    && m.until <= Date.now() + RULES.merchant.stayGameHours * gameHourMsM();   // not longer than a real visit
  state.merchant = ok ? { until: m.until, line: MERCHANT_LINES.includes(m.line) ? m.line : MERCHANT_LINES[0],
    deals: m.deals.map((d) => ({ kind: d.kind, give: d.give, get: d.get, blueprint: d.blueprint, done: d.done === true })).map(makeDealGood) } : null;

  document.getElementById("merchant-close").addEventListener("click", closeMerchant);
  document.getElementById("merchant-popup").addEventListener("click", (event) => {
    const button = event.target.closest("[data-deal]");
    // The phone's click from the tap that OPENED the window can land on a deal: ignore the first 0.4 s
    if (button && performance.now() - merchantOpenedAt > 400) takeDeal(Number(button.dataset.deal));
  });
}
