// =========================================================
// MARKET (phone app)
// Buy and sell materials for gold, in lots (e.g. 10 wood at a time).
// Materials are grouped in sections (game-rules.js), because the
// list will grow a lot.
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

// Says why you can't buy / sell a lot, or "" if you can.
function whyCantTrade(resource, buying) {
  // Object.hasOwn, not just prices[resource]: every object secretly has
  // extra names like "__proto__", and a cheater could send one of those
  if (!Object.hasOwn(RULES.market.prices, resource)) return "Not sold here";
  const prices = RULES.market.prices[resource];
  const lot = RULES.market.lot;
  if (buying && state.gold < prices[0] * lot) return "Need 🪙 " + prices[0] * lot;
  if (!buying && amountOwned(resource) < lot) return "Need " + lot;
  return "";
}

// Buys one lot of a resource.
function buyResource(resource) {
  if (whyCantTrade(resource, true) !== "") return;          // check again: never trust the click
  const lot = RULES.market.lot;
  addGold(-RULES.market.prices[resource][0] * lot);
  addResource(resource, lot);
  updateHud();
  showMessage("Bought " + lot + " " + resource);
}

// Sells one lot of a resource.
function sellResource(resource) {
  if (whyCantTrade(resource, false) !== "") return;
  const lot = RULES.market.lot;
  addResource(resource, -lot);
  addGold(RULES.market.prices[resource][1] * lot);
  updateHud();
  showMessage("Sold " + lot + " " + resource);
}

// The app's screen.
function drawMarketApp() {
  const sections = RULES.market.sections;

  // 1. No section picked: the list of sections
  if (!appSection || !sections[appSection]) {
    let html = `<p class="small">Buy and sell in lots of ${RULES.market.lot}.</p>`;
    for (const name in sections) {
      html += sectionButton(name, pixelIcon(sections[name][0]), sections[name].length + " items");
    }
    return html;
  }

  // 2. One section: its resources, with prices and buttons
  const lot = RULES.market.lot;
  let html = `<button class="back" data-back>← Market</button><h3>${appSection}</h3>`;
  for (const resource of sections[appSection]) {
    const [buy, sell] = RULES.market.prices[resource];
    const cantBuy = whyCantTrade(resource, true);
    const cantSell = whyCantTrade(resource, false);
    html += `
      <div class="recipe">
        <div class="recipe-top">
          <b>${pixelIcon(resource)} <span class="cap">${resource}</span></b>
          <span class="small">You have ${amountOwned(resource)}</span>
        </div>
        <div class="trade-buttons">
          <button class="craft-button" data-buy="${resource}" ${cantBuy ? "disabled" : ""}
            >${cantBuy || `Buy ${lot} ${pixelIcon("gold")} ${buy * lot}`}</button>
          <button class="craft-button" data-sell="${resource}" ${cantSell ? "disabled" : ""}
            >${cantSell || `Sell ${lot} ${pixelIcon("gold")} ${sell * lot}`}</button>
        </div>
      </div>`;
  }
  return html;
}
