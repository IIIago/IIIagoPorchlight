// =========================================================
// MARKET (phone app), 5 tabs:
//   Goods     -> buy and sell materials for gold, 1, 5, 10 or 50 at a time
//   Room, Yard -> the SHOP: ready-made furniture and decorations, gold only,
//                 3× what they're worth (crafting at home is much cheaper).
//                 Same sections as the Craft app. Blueprint furniture: never sold.
//   Meds      -> medicine (half price if the city has a Pharmacy)
//   Drinks    -> energy drinks, to speed up timers (speedup.js)
//
// Buying costs MORE than selling gives back: the market keeps the
// difference. Otherwise you could buy and sell forever for free gold.
//
// SECURITY NOTE: today this all happens in the browser, so a player
// could edit their gold or resources. Later the SERVER will do the
// buying and selling, and the browser will only ASK it to.
// That's also why we check everything here as if the click were a lie:
// the resource must be on the list, and you must really have the gold.
// =========================================================

let marketAmount = RULES.market.lot;   // how many at once: the chips 1, 5, 10, 50 (not saved)

const commerceLevel = () => getLevel(state.traits.trading || 0);   // the Commerce skill (its old id stays)

// The gold your garden's harvest made today (a new day starts at 4:00: quests.js).
// SECURITY: from the save, so check every value.
function gardenSoldToday() {
  const sales = state.gardenSales;
  return sales && sales.day === questDay() && sales.gold > 0 ? Number(sales.gold) : 0;
}
// How much more it can make today at full price
const gardenGoldLeft = () => Math.max(0, RULES.market.gardenDay + cityEffect("harvest") - gardenSoldToday());   // city.js: the Grocery Store

// What it costs or pays right now, for you
const marketTotal = (resource, amount, buying) => getMarketTotal(resource, amount, buying, commerceLevel(), gardenSoldToday(),
  { buy: cityEffect("buy"), harvest: cityEffect("harvest") });   // city.js: the Supermarket, the Grocery Store

// Says why you can't buy / sell this many, or "" if you can.
function whyCantTrade(resource, buying, amount = marketAmount) {
  // Object.hasOwn, not just prices[resource]: every object secretly has
  // extra names like "__proto__", and a cheater could send one of those
  // (getMarketPrice in game-rules.js uses Object.hasOwn)
  if (!getMarketPrice(resource) || !RULES.market.amounts.includes(amount)) return "Not sold here";
  const total = marketTotal(resource, amount, buying);
  if (buying) return state.gold < total ? "Need 🪙 " + total : "";
  if (amountOwned(resource) < amount) return "Need " + amount;
  return total > 0 ? "" : "Sell more than 1";   // (one carrot at half price: less than a coin)
}

// Buys some of a resource.
function buyResource(resource, amount = marketAmount) {
  if (whyCantTrade(resource, true, amount) !== "") return;          // check again: never trust the click
  track("market:buy");   // metrics.js
  addGold(-marketTotal(resource, amount, true));
  addResource(resource, amount);
  updateHud();
  showMessage("Bought " + amount + " " + thingName(resource));
}

// Sells some of a resource.
function sellResource(resource, amount = marketAmount) {
  if (whyCantTrade(resource, false, amount) !== "") return;
  track("market:sell");   // metrics.js
  addGold(marketTotal(resource, amount, false));   // (before we count it: today's price)
  if (Object.hasOwn(RULES.garden.prices, resource)) {
    state.gardenSales = { day: questDay(), gold: gardenSoldToday() + getMarketPrice(resource)[1] * amount };
  }
  addResource(resource, -amount);
  updateHud();
  showMessage("Sold " + amount + " " + thingName(resource));
}

// Negotiation is part of Commerce now (2026-12-19): its XP moves there, so nobody loses anything.
// main.js calls this right after loading the save (an old save keeps the old trait).
function mergeNegotiation() {
  const xp = Number(state.traits.negotiation);
  delete state.traits.negotiation;
  if (xp > 0) state.traits.trading = (Number(state.traits.trading) || 0) + xp;
  if (state.activity && state.activity.trait === "negotiation") state.activity.trait = "trading";   // studying it right now
}

// Where a material comes from: "the lumber yard" (for the material cards)
function whereFrom(resource) {
  if (Object.hasOwn(RULES.garden.prices, resource)) return "your back garden";
  const place = Object.keys(RULES.gathering.places).find((id) => RULES.gathering.places[id].gives[resource]);
  return place ? thePlace(place) : "";   // blueprints.js
}

// The Market's sections. Your back garden's harvest has its own, once the garden is open (unlocks.js)
function marketSections() {
  return isUnlocked("garden") ? { ...RULES.market.sections, "From the garden": Object.keys(RULES.garden.prices) } : RULES.market.sections;
}

// The Materials tab
function drawMarketApp() {
  const sections = marketSections();

  const level = commerceLevel(), c = RULES.market.commerce;
  const perk = level ? `<b>Commerce ${level}</b>: you sell for ${Math.round(level * c.sell * 100)}% more and buy for ${Math.round(level * c.buy * 100)}% less.`
    : "Want better prices? Study Commerce on your computer.";

  // 1. No section picked: the list of sections
  if (!appSection || !Object.hasOwn(sections, appSection)) {
    let html = merchantMarketButton() + `<p class="small">Sell what you have too much of, buy what you're missing. <span>${perk}</span></p>`;
    for (const name in sections) {
      html += sectionButton(name, pixelIcon(sections[name][0]), sections[name].length + " items");
    }
    return html;
  }

  // 2. One section: how many at once, then its resources, with prices and buttons
  const many = marketAmount, left = gardenGoldLeft();
  let html = `<h3>${appSection}</h3>
    <div class="look-chips market-amounts"><span class="small">How many:</span>${RULES.market.amounts.map((n) =>
      `<button class="look-chip ${n === many ? "chosen" : ""}" data-market-amount="${n}">${n}</button>`).join("")}</div>`;
  if (sections[appSection].some((thing) => Object.hasOwn(RULES.garden.prices, thing))) {
    html += left > 0
      ? `<p class="small">Today the Market still buys ${pixelIcon("gold")} <span>${left} of harvest at full price.</span></p>`
      : `<p class="small">The Market has plenty of harvest today: half price until tomorrow. Dishes, animals and requests need it too!</p>`;
  }
  for (const resource of sections[appSection]) {
    const cantBuy = whyCantTrade(resource, true);
    const cantSell = whyCantTrade(resource, false);
    html += `
      <div class="recipe">
        <div class="recipe-top">
          <b>${pixelIcon(resource)} <span class="cap">${thingName(resource)}</span></b>
          <span class="small">You have ${amountOwned(resource)}</span>
        </div>
        <div class="small">${Object.hasOwn(RULES.garden.prices, resource) ? "Grows in your back garden" : "Gathered at " + whereFrom(resource)}</div>
        <div class="trade-buttons">
          <button class="craft-button" data-buy="${resource}" ${cantBuy ? "disabled" : ""}
            >${cantBuy || `Buy ${many} <span class="cost">${pixelIcon("gold")} ${marketTotal(resource, many, true)}</span>`}</button>
          <button class="craft-button" data-sell="${resource}" ${cantSell ? "disabled" : ""}
            >${cantSell || `Sell ${many} <span class="cost">${pixelIcon("gold")} ${marketTotal(resource, many, false)}</span>`}</button>
        </div>
      </div>`;
  }
  return html;
}

// ---------------------------------------------------------
// THE SHOP: ready-made furniture (Room tab) and decorations (Yard tab)
// kind = "room" or "yard". Prices come from getShopPrice (game-rules.js).
// ---------------------------------------------------------
const SHOP = {
  room: { things: () => RULES.crafting.recipes, sections: () => RULES.crafting.sections },
  yard: { things: () => RULES.decorations.items, sections: () => RULES.decorations.sections },
};

// The shop's price: from the crafting cost, and like crafting, each copy of a thing
// that produces costs more (no trait discount: it's ready-made). With a Shopping Mall: 15% less (city.js)
function shopPrice(kind, id) {
  return Math.ceil(getShopPrice(getCraftCost(SHOP[kind].things()[id].cost, 0, ownedCount(id), isProducer(id))) * (1 - cityEffect("shop")));
}

// Says why you can't buy it, or "" if you can.
// SECURITY: the id comes from a button, so check everything again.
function whyCantShop(kind, id) {
  if (!Object.hasOwn(SHOP, kind) || !isSoldInShop(kind, id)) return "Not sold here";
  if (kind === "room" && roomIsFull()) return "Room is full";                                     // crafting.js
  if (kind === "yard" && yardDecorations().length >= RULES.decorations.max) return "Yard is full";  // yard.js
  if (state.gold < shopPrice(kind, id)) return "Need 🪙 " + shopPrice(kind, id);
  return "";
}

// Buys it: pay the gold, and it's delivered right away
function buyFromShop(kind, id) {
  if (whyCantShop(kind, id) !== "") return;
  track("buy:" + kind);   // metrics.js
  const thing = SHOP[kind].things()[id];
  addGold(-shopPrice(kind, id));
  if (kind === "room") placeFurniture(id);   // crafting.js
  else placeDecoration(id);                  // yard.js
  updateHud();
  notify("🛒 Bought " + thing.name + " for " + shopPrice(kind, id) + " gold. It's in your " + kind + "!");
  devLog("Shop: " + kind + "/" + id + " for " + shopPrice(kind, id));
}

// The Room and Yard tabs: sections first, then the things of one section
function drawShop(kind) {
  const things = SHOP[kind].things();
  const forSale = (section) => Object.keys(things).filter((id) => things[id].section === section && isSoldInShop(kind, id));
  const craftOnly = (section) => Object.keys(things).filter((id) => things[id].section === section && !isSoldInShop(kind, id)).length;
  const intro = `<p class="small">Ready-made, delivered at once. ${pixelIcon("gold")} Gold only, and about
    ${RULES.market.shop.priceMultiplier}× more than making it yourself in the Craft app.</p>`;

  // 1. The sections (one with nothing for sale doesn't show)
  if (!appSection || !SHOP[kind].sections().includes(appSection)) {
    let html = intro;
    for (const section of SHOP[kind].sections()) {
      const ids = forSale(section);
      if (ids.length) html += sectionButton(section, furnitureThumb(ids[0]), ids.length + " items");
    }
    return html;
  }

  // 2. One section
  let html = `<h3>${appSection}</h3>`;
  for (const id of forSale(appSection)) {
    const reason = whyCantShop(kind, id);
    html += `
      <div class="recipe">
        <div class="recipe-top">
          ${furnitureThumb(id)}
          <div class="recipe-name"><b>${things[id].name}</b>
            <span class="small">To craft: ${costHtml(things[id].cost)}</span></div>
        </div>
        ${homeInfoLine(id)}
        <button class="craft-button" data-shop="${kind}" data-shop-id="${id}" ${reason ? "disabled" : ""}
          >${reason || `Buy ${pixelIcon("gold")} ${shopPrice(kind, id)}`}</button>
      </div>`;
  }
  const hidden = craftOnly(appSection);
  if (hidden) html += `<p class="small">${pixelIcon("blueprint")} +${hidden} more you can only craft (they need a blueprint).</p>`;
  return html;
}

const drawShopRoom = () => drawShop("room");
const drawShopYard = () => drawShop("yard");

// Clicks in the Market (phone.js sends every click here)
function marketClick(event) {
  if (openAppId === "market") standClick(event);   // farm-stand.js: the Swaps tab
  const chip = event.target.closest("[data-market-amount]");
  if (chip && RULES.market.amounts.includes(Number(chip.dataset.marketAmount))) {
    marketAmount = Number(chip.dataset.marketAmount);
    return refreshPhone();
  }
  if (event.target.closest("[data-open-merchant]")) { closePhoneIfOpen(); return openMerchant(); }   // merchant.js
  const button = event.target.closest("[data-shop]");
  if (!button) return;
  buyFromShop(button.dataset.shop, button.dataset.shopId);
  refreshPhone();
}

// ---------------------------------------------------------
// PHARMACY: medicine cures a health state at once.
// Always sold here (players' feedback 2026-12-15). A Pharmacy in the city
// makes it cheaper, and so does being a Doctor: game-rules.js getMedicinePrice.
// ---------------------------------------------------------
const medicineOff = () => [cityEffect("medicine"), careerEffect("medicine")];   // city.js, careers.js

function whyCantBuyMedicine(id) {
  if (!Object.hasOwn(RULES.pharmacy, id)) return "Not sold here";
  const medicine = RULES.pharmacy[id];
  if (state.health.status !== medicine.cures) return "You're not " + RULES.health.states[medicine.cures].name.toLowerCase();
  const price = getMedicinePrice(id, medicineOff());
  if (state.gold < price) return "Need 🪙 " + price;
  return "";
}

function buyMedicine(id) {
  if (whyCantBuyMedicine(id) !== "") return;   // check again: never trust the click
  const medicine = RULES.pharmacy[id];
  addGold(-getMedicinePrice(id, medicineOff()));
  setHealth("healthy");                        // health.js
  notify("You took the " + medicine.name.toLowerCase() + ". You feel healthy again!");
}

function drawPharmacy() {
  let html = `
    <p class="small">Feeling bad goes away by itself, but medicine cures you at once! <span>${cityHas("pharmacy") ? "Your city has a Pharmacy: half price." : "A Pharmacy in the city makes it half price."}</span> ${careerEffect("medicine") ? "<span>You're a Doctor: half price for you.</span>" : ""}</p>`;
  for (const [id, medicine] of Object.entries(RULES.pharmacy)) {
    const cures = RULES.health.states[medicine.cures];
    const reason = whyCantBuyMedicine(id);
    html += `
      <div class="recipe">
        <div class="recipe-top">
          <b>${pixelIcon("pharmacy")} ${medicine.name}</b>
          <span class="small">Cures ${cures.icon} ${cures.name}</span>
        </div>
        <button class="craft-button" data-medicine="${id}" ${reason ? "disabled" : ""}
          >${reason || `Buy and use ${pixelIcon("gold")} ${getMedicinePrice(id, medicineOff())}`}</button>
      </div>`;
  }
  return html;
}
