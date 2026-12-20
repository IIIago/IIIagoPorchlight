// =========================================================
// THE CITY (phone app "City")
//   - CITY STORAGE: everyone can DONATE gold or resources to it.
//     Only the MAYOR can use it, and only for things that help
//     EVERYONE (buildings, disaster repairs, events). Nobody can
//     take from it for themselves, not even the mayor.
//   - TAXES: the cost of living in the city, in gold, paid
//     automatically. The mayor sets the amount. Taxes go to the storage.
//
// For now the city and its mayor are made up, and the storage lives
// in YOUR save. SECURITY NOTE: a shared storage MUST live on the server
// (step 9): if it stayed in the browser, anyone could edit it.
// =========================================================

// The made-up city, until there are real cities (step 13).
// "get mayor()" is a getter: CITY.mayor asks the elections who won (election.js).
const CITY = {
  name: "Maple Bay",
  get mayor() { return currentMayorName(); },
};

// ---------------------------------------------------------
// Donations
// ---------------------------------------------------------

// Says why you can't donate, or "" if you can.
function whyCantDonate(thing, amount) {
  // Only real things, only the amounts from the rules (never trust the click)
  if (thing !== "gold" && !Object.hasOwn(state.resources, thing)) return "Unknown";
  if (!RULES.city.donations.includes(amount)) return "Bad amount";
  if (amountOwned(thing) < amount) return "Not enough";
  return "";
}

// Gives gold or a resource to the city storage.
function donate(thing, amount) {
  if (whyCantDonate(thing, amount) !== "") return;
  if (thing === "gold") addGold(-amount);
  else addResource(thing, -amount);

  const city = state.city;
  city.storage[thing] = (city.storage[thing] || 0) + amount;
  city.donated[thing] = (city.donated[thing] || 0) + amount;   // your total, for a donors ranking later
  saveState();
  updateHud();
  notify("Thank you! You gave " + amount + " " + thing + " to " + CITY.name + ".");
}

// ---------------------------------------------------------
// Taxes
// ---------------------------------------------------------

// How long between two tax payments, in real milliseconds
function taxPeriodMs() {
  return RULES.city.tax.hours * RULES.secondsPerGameHour * 1000;
}

// Every second (main.js): is a tax payment due? Pay it automatically.
// Not enough gold? You pay what you can and the rest becomes a DEBT,
// paid first next time. (What happens with debts is up to the mayor later.)
function checkTaxes() {
  const city = state.city;
  // No taxes before the city opens (unlocks.js). The clock keeps moving,
  // so you don't owe old taxes on the day it opens.
  if (!isUnlocked("city")) { city.lastTax = Date.now(); return; }
  const missed = Math.floor((Date.now() - city.lastTax) / taxPeriodMs());
  if (missed <= 0) return;
  city.lastTax += missed * taxPeriodMs();

  // Away for a long time? Pay at most a few taxes at once (fair for testing)
  const due = Math.min(missed, RULES.city.maxMissedTaxes) * RULES.city.tax.gold + city.taxDebt;
  const paid = Math.min(state.gold, due);
  addGold(-paid);
  city.storage.gold = (city.storage.gold || 0) + paid;
  city.taxPaid += paid;
  city.taxDebt = due - paid;
  saveState();
  updateHud();
  notify("You paid " + paid + " gold of city taxes" + (city.taxDebt ? ". You still owe " + city.taxDebt + "." : "."));
}

// ---------------------------------------------------------
// The app
// ---------------------------------------------------------
const CITY_SECTIONS = ["City storage", "Taxes"];

function drawCityApp() {
  const top = `<p class="small">${CITY.name}${RULES.elections.open ? " · Mayor " + escapeHtml(CITY.mayor) : ""}</p>`;

  // 1. No section picked: the list
  if (!CITY_SECTIONS.includes(appSection)) {
    return top
      + sectionButton("City storage", pixelIcon("storage"), "Donate")
      + sectionButton("Taxes", pixelIcon("taxes"), pixelIcon("gold") + " " + RULES.city.tax.gold + " / day");
  }
  return top + (appSection === "Taxes" ? drawTaxes() : drawStorage());
}

function drawStorage() {
  const city = state.city;
  // (the garden's goods come with the garden: garden.js)
  const things = ["gold", ...Object.keys(state.resources)].filter((thing) => isUnlocked("garden") || state.resources[thing] > 0
    || !(Object.hasOwn(RULES.garden.prices, thing) || thing === "fertilizer"));

  // What's in the storage
  let stock = "";
  for (const thing of things) {
    stock += `<span class="cost" title="${thing}">${pixelIcon(thing)}${city.storage[thing] || 0}${thingLabel(thing)}</span> `;
  }

  // One row per thing, with a button per donation amount
  let rows = "";
  for (const thing of things) {
    let buttons = "";
    for (const amount of RULES.city.donations) {
      const reason = whyCantDonate(thing, amount);
      buttons += `<button class="craft-button" data-donate="${thing}" data-amount="${amount}" ${reason ? "disabled" : ""}>${amount}</button>`;
    }
    rows += `
      <div class="donate-row">
        <span class="cap">${pixelIcon(thing)} ${thing}</span>
        <span class="small">${amountOwned(thing)}</span>
        <div class="donate-buttons">${buttons}</div>
      </div>`;
  }

  return `
    <h3>${pixelIcon("storage")} City storage</h3>
    <div class="notice">
      ${RULES.elections.open ? `${pixelIcon("lock")} Only the <b>mayor</b> can use the storage, and only for things that help
      <b>everyone</b>: buildings, repairing disasters, city events.
      Nobody can take from it for themselves, not even the mayor.`
      : `${pixelIcon("lock")} <span>The storage is for things that help everyone: buildings, repairing disasters, city events. Nobody can take from it for themselves.</span>`}
    </div>
    <div class="stock">${stock}</div>
    <h3>Donate</h3>
    <p class="small">Give what you want. The most generous players are in the Ranking app!</p>
    ${rows}`;
}

function drawTaxes() {
  const city = state.city;
  const tax = RULES.city.tax;
  const left = Math.max(0, Math.ceil((city.lastTax + taxPeriodMs() - Date.now()) / 1000));
  return `
    <h3>${pixelIcon("taxes")} Cost of living</h3>
    <ul class="profile-list">
      <li><span>Tax</span> <b>${pixelIcon("gold")} ${tax.gold} every ${gameHoursText(tax.hours)}</b></li>
      <li><span>Next payment</span> <b>${formatTime(left)}</b></li>
      <li><span>Total you paid</span> <b>${pixelIcon("gold")} ${city.taxPaid}</b></li>
      <li><span>You owe</span> <b class="${city.taxDebt ? "debt" : ""}">${pixelIcon("gold")} ${city.taxDebt}</b></li>
    </ul>
    <p class="small">${RULES.elections.open ? `Mayor ${escapeHtml(CITY.mayor)} chose this amount. ` : ""}Taxes are paid automatically, only in gold,
      and go to the city storage, to build things for everyone.</p>`;
}
