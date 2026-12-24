// =========================================================
// THE CITY (phone app Street › City, and the city map: city-map.js)
// Since 2026-12-21 there is ONE city, Maple Bay, shared by every player and every street:
//   - Saturday and Sunday everybody VOTES for its next building
//   - Monday to Friday everybody fills ONE pot (materials and gold). Made-up people give a part too
//   - not full by Friday night? All of it goes to the city's VAULT, which pays for the next winner
//   - full? The builders work some days (done by Monday), and it OPENS for everyone: a new career
//     (careers.js), or something good for the whole city (cityEffect below)
// The server keeps all of it (supabase/26-city-careers.sql, 28-city-week.sql). We ask it how the city is (loadCity) and
// keep the clean answer in "city.info". Only what's BUILT is saved (state.city.buildings), so its
// effects also work without internet. Not signed in? You can look; building needs an account.
//
//   - TAXES: the cost of living in the city, a little gold paid automatically.
//
// SECURITY: the answer is checked piece by piece (real buildings, numbers in range). Names come from
// other players: they're shown with escapeHtml. HONEST LIMIT: your materials live in your browser.
// =========================================================

// The city's name. "get mayor()" is a getter: CITY.mayor asks the elections who won (election.js, resting).
const CITY = {
  name: "Maple Bay",
  get mayor() { return currentMayorName(); },
};
const CP = () => RULES.cityProject;
const cityBuilding = (type) => (typeof type === "string" && Object.hasOwn(RULES.cityBuildings, type) ? RULES.cityBuildings[type] : null);

const city = {
  info: null,        // the last answer, cleaned (cleanCity), or null
  loadedAt: 0,
  loading: null,     // the question on its way
  busy: false,       // a gift or a vote on its way (no double taps)
  notReady: false,   // the database doesn't know this yet (26 wasn't run)
};
const CITY_EVERY_MS = 15000;   // don't ask more often than this, unless something just happened

// ---------------------------------------------------------
// What the buildings do for everyone
// ---------------------------------------------------------
const cityHas = (type) => Object.hasOwn(state.city.buildings, type);

// cityEffect("study") -> 0.1 when the College is open, else 0
function cityEffect(name) {
  return Object.keys(state.city.buildings).reduce((sum, type) => sum + ((cityBuilding(type)?.effect || {})[name] || 0), 0);
}

// What a building brings, in words
function cityBuildingPerk(type) {
  const b = cityBuilding(type);
  return b.career ? "A new career: " + getTrait(b.career).name + "." : b.effectText || "";
}

// ---------------------------------------------------------
// Asking the server
// ---------------------------------------------------------
function loadCity(force = false) {
  if (!online.user || !online.backend || !online.backend.cityState) return Promise.resolve();
  if (city.loading) return city.loading;
  if (!force && Date.now() - city.loadedAt < CITY_EVERY_MS) return Promise.resolve();
  city.loadedAt = Date.now();
  city.loading = askCity().finally(() => { city.loading = null; });
  return city.loading;
}

async function askCity() {
  try {
    const raw = await online.backend.cityState();
    if (!isObject(raw) || !online.user) return;
    city.notReady = false;
    const before = JSON.stringify(city.info);
    city.info = cleanCity(raw);
    placeCityBuildings(city.info.built);          // city-map.js
    tellCityNews();
    if (Number(raw.thanks) > 0 && (await isNewestGame())) await takeCityThanks();   // online.js: an old game must not take it
    if (JSON.stringify(city.info) !== before) refreshCityViews();
  } catch (error) {
    city.notReady = missingInDatabase(error);     // my-street.js (else: no internet for a moment)
  }
}

// Never trust the answer: only real buildings, numbers in range, our own clock
function cleanCity(raw) {
  const object = (value) => (isObject(value) ? value : {});
  const list = (value) => (Array.isArray(value) ? value : []).filter(isObject);
  const time = (text) => { const t = Date.parse(text); return Number.isFinite(t) ? t - online.clockOffset : Date.now(); };
  const canBuild = (type) => CP().order.includes(type);
  const built = [...new Set(list(raw.built).map((b) => b.type))].filter(canBuild);
  const project = canBuild(raw.project) && !built.includes(raw.project) ? raw.project : null;
  const needs = project ? getCityNeeds(project, built.length) : {};
  const given = {};
  for (const [thing, need] of Object.entries(needs)) given[thing] = clampNumber(object(raw.given)[thing], 0, need, 0);
  const vote = isObject(raw.vote) ? raw.vote : null;
  const options = vote && Array.isArray(vote.options) ? vote.options.filter((id) => canBuild(id) && !built.includes(id)) : [];
  return {
    built, project, needs, given,
    npcShare: Math.max(0, Math.min(1, Number(raw.npc_share) || 0)),
    startedAt: time(raw.stage_started),
    // The week (28-city-week.sql). An older database doesn't send these: then no vault on the screen
    vault: isObject(raw.vault) ? Object.fromEntries(Object.keys(CP().values).map((thing) => [thing, clampNumber(raw.vault[thing], 0, 1e6, 0)])) : null,
    fundEndsAt: project && raw.fund_ends ? time(raw.fund_ends) : null,
    voteFrom: raw.vote_from ? time(raw.vote_from) : null,
    build: project && isObject(raw.build) ? { startedAt: time(raw.build.started), endsAt: time(raw.build.ends) } : null,
    vote: options.length ? { endsAt: time(vote.ends), options, mine: options.includes(vote.mine) ? vote.mine : null,
      votes: Object.fromEntries(options.map((id) => [id, clampNumber(object(vote.votes)[id], 0, 1e6, 0)])) } : null,
    stagePoints: clampNumber(object(raw.mine).stage_points, 0, 1e9, 0),
    helpers: list(raw.helpers).slice(0, 10).map((h) => ({ me: h.id === online.user.id, points: clampNumber(h.points, 0, 1e9, 0),
      name: typeof h.name === "string" && checkName(h.name) === "" ? h.name : "Player" })),
    streets: list(raw.streets).slice(0, RULES.cityStreets).map(cleanCityStreet).filter(Boolean),
  };
}

// One street for the map: { slot, visitId, name, host, mine, friends, houses: [{ lot, houseLevel, colors }] }
function cleanCityStreet(raw) {
  const slot = clampNumber(raw.slot, -1, 99, -1);
  if (slot < 0 || slot >= RULES.cityStreets || !/^[0-9a-f-]{36}$/.test(raw.visit_id)) return null;
  // The houses have no names here: the same rules as lotsOf (real-neighbors.js), with their place in the list as id
  const list = (Array.isArray(raw.houses) ? raw.houses : []).slice(0, 9).map((h) => (isObject(h) ? h : {}));
  const lots = lotsOf(list.map((h, i) => ({ user_id: String(i), lot: h.lot })));
  const houses = list.map((h, i) => ({ lot: lots[i], houseLevel: clampNumber(h.level, 1, 5, 1), colors: cleanColors(h.colors, createStartingYard().colors) }));
  return {
    slot, visitId: raw.visit_id, name: cleanStreetName(raw.name), mine: raw.mine === true,
    host: typeof raw.host === "string" && checkName(raw.host) === "" ? raw.host : null,
    friends: clampNumber(raw.friends, 0, 9, 0),
    houses: [...houses, ...streetBots(Object.values(lots), raw.born, null)],   // neighborhood.js: the made-up neighbors, like on their map
  };
}

// What made-up people gave of one thing so far: it grows with time (the server counts the same way)
function cityNpcGiven(thing) {
  const c = city.info, hours = (Date.now() - c.startedAt) / 3600000;
  return Math.floor(c.needs[thing] * c.npcShare * Math.min(1, Math.max(0, hours / CP().npcFillHours)));
}
const cityHaveOf = (thing) => Math.min(city.info.needs[thing], city.info.given[thing] + cityNpcGiven(thing));

// What we could build next: the same list the server makes (the first ones that aren't built)
const cityNextOptions = () => CP().order.filter((type) => type !== city.info.project && !city.info.built.includes(type)).slice(0, CP().choices);

// How much of a building the vault pays already, in %
function cityVaultPercent(type) {
  const c = city.info, needs = Object.entries(getCityNeeds(type, c.built.length + (c.build ? 1 : 0)));
  const worth = (amount) => needs.reduce((sum, [thing, need]) => sum + amount(thing, need) * CP().values[thing], 0);
  return c.vault ? Math.floor(worth((thing, need) => Math.min(need, c.vault[thing])) / worth((thing, need) => need) * 100) : 0;
}

// Can we give to the vault now? Monday to Friday, when there's no open pot (the server checks it again)
const cityVaultOpen = () => !!city.info.vault && !(city.info.project && !city.info.build) && cityNextOptions().length > 0
  && Date.now() + online.clockOffset < getCityWeek(Date.now() + online.clockOffset).weekend;

// How far the project is, in %: the pot, then the builders
function cityPercent() {
  const c = city.info;
  if (c.build) return Math.max(0, Math.min(100, Math.floor((Date.now() - c.build.startedAt) / (c.build.endsAt - c.build.startedAt) * 100)));
  const worth = (amount) => Object.keys(c.needs).reduce((sum, thing) => sum + amount(thing) * CP().values[thing], 0);
  return Math.floor(worth(cityHaveOf) / worth((thing) => c.needs[thing]) * 100);
}

// ---------------------------------------------------------
// What's new since you last looked (also while you were away). Saved: state.city.seen = { built, project, voting }
// ---------------------------------------------------------
function tellCityNews() {
  const c = city.info, seen = state.city.seen;
  const now = { built: c.built, project: c.project, voting: !!c.vote };
  if (seen && JSON.stringify(seen) === JSON.stringify(now)) return;
  state.city.seen = now;
  saveState();
  if (!seen || !isUnlocked("city")) return;       // the first time, or the city isn't open for you yet: no news
  for (const type of c.built.filter((id) => !seen.built.includes(id))) {
    const b = cityBuilding(type);
    const text = "The " + b.name + " is open!";
    notify("🎉 " + text + " " + cityBuildingPerk(type));
    smallToasts.push({ icon: "city", text, open: () => (b.career && isUnlocked("career") ? openComputer("career") : openAppTab("city", "city")) });   // street-social.js
  }
  // Friday night came first: nothing is lost
  if (seen.project && seen.project !== c.project && !c.built.includes(seen.project)) {
    notify("🏦 " + cityBuilding(seen.project).name + ": not finished this week. Everything we gave is safe in the city's vault, for the next building.");
  }
  if (c.vote && !seen.voting && !c.vote.mine) {
    const text = "The city is voting!";
    notify("🗳️ " + text + " Pick the next building in Street › City.");
    smallToasts.push({ icon: "city", text, open: () => openAppTab("city", "city") });
  }
  if (c.project && c.project !== seen.project) notify("🗳️ The city voted! Next building: " + cityBuilding(c.project).name + ". Help with materials in Street › City.");
}

// A building I helped with is open: gold and hearts for my points
async function takeCityThanks() {
  const rows = (await online.backend.cityThanks() || []).filter((t) => isObject(t) && cityBuilding(t.building));
  if (!rows.length) return;
  let gold = 0, hearts = 0;
  for (const t of rows) {
    const points = clampNumber(t.points, 0, 1000000, 0);
    gold += Math.round(points * CP().rewardGold);
    hearts += Math.min(CP().maxHearts, Math.floor(points / CP().heartsPer));
  }
  addGold(gold);
  if (hearts) addFriendship(hearts);              // ranking.js
  saveState();
  updateHud();
  showReport({ title: "🎉 The city did it together!", gains: [["gold", gold]].concat(hearts ? [["hearts", hearts]] : []), sound: "levelup",
    notes: rows.map((t) => ({ text: cityBuilding(t.building).icon + " " + cityBuilding(t.building).name + ": " + cityBuildingPerk(t.building) })) });
}

function refreshCityViews() {
  if (openAppId === "city") refreshPhone();
  refreshCity();                                  // city-map.js
  refreshComputer();                              // a new career?
}

// ---------------------------------------------------------
// Giving and voting: the server first, then we look again
// ---------------------------------------------------------
async function cityDo(work) {
  if (city.busy || !city.info) return;
  city.busy = true;
  try { await work(); }
  catch (error) {
    showMessage(/over|not an option/i.test(String(error.message || error)) ? "The city already moved on. Look again!" : "Couldn't reach the city. Try again in a moment.");
  }
  city.busy = false;
  if (city.loading) await city.loading;           // (an answer from BEFORE this: ask again)
  await loadCity(true);
  if (openAppId === "city") refreshPhone();
}

function giveToCity(thing, amount) {
  const type = city.info && city.info.project;
  // Only real things and the amounts from the rules (never trust the click)
  if (!type || city.info.build || !Object.hasOwn(city.info.needs, thing) || !CP().giveSteps.includes(amount)) return;
  const give = Math.min(amount, amountOwned(thing));
  if (give <= 0) return;
  return cityDo(async () => {
    const taken = Math.min(give, Number(await online.backend.cityGive(type, thing, give)) || 0);
    if (taken <= 0) return showMessage("It has enough " + thingName(thing) + "!");
    payCityGift(thing, taken);
    showMessage(cityBuilding(type).icon + " You gave " + taken + " " + thingName(thing) + ". Thank you!");
  });
}

// To the vault: the same steps and limits
function giveToVault(thing, amount) {
  if (!city.info || !cityVaultOpen() || !Object.hasOwn(CP().values, thing) || !CP().giveSteps.includes(amount)) return;
  const give = Math.min(amount, amountOwned(thing));
  if (give <= 0) return;
  return cityDo(async () => {
    const taken = Math.min(give, Number(await online.backend.cityVaultGive(thing, give)) || 0);
    if (taken <= 0) return showMessage("The city already moved on. Look again!");
    payCityGift(thing, taken);
    showMessage("🏦 " + taken + " " + thingName(thing) + " in the city's vault. Thank you!");
  });
}

// It leaves your bag, and it counts for the rankings
function payCityGift(thing, taken) {
  if (thing === "gold") addGold(-Math.min(taken, state.gold));
  else addResource(thing, -Math.min(taken, amountOwned(thing)));
  state.city.donated[thing] = (state.city.donated[thing] || 0) + taken;   // ranking.js: "Most generous"
  saveState();
  updateHud();
  track("city:give", taken);                      // metrics.js
  playSound("coins");
}

function voteForCity(type) {
  if (!city.info || !city.info.vote || !city.info.vote.options.includes(type)) return;
  return cityDo(async () => {
    await online.backend.cityVote(type);
    track("city:vote");
    showMessage("🗳️ You voted for " + cityBuilding(type).name + "!");
  });
}

// ---------------------------------------------------------
// Taxes
// ---------------------------------------------------------

// How long between two tax payments, in real milliseconds
function taxPeriodMs() {
  return RULES.city.tax.hours * RULES.secondsPerGameHour * 1000;
}

// Every second (main.js): is a tax payment due? Pay it automatically.
// Not enough gold? You pay what you can and the rest becomes a DEBT, paid first next time.
function checkTaxes() {
  const mine = state.city;
  // No taxes before the city opens (unlocks.js). The clock keeps moving,
  // so you don't owe old taxes on the day it opens.
  if (!isUnlocked("city")) { mine.lastTax = Date.now(); return; }
  const missed = Math.floor((Date.now() - mine.lastTax) / taxPeriodMs());
  if (missed <= 0) return;
  mine.lastTax += missed * taxPeriodMs();

  // Away for a long time? Pay at most a few taxes at once (fair for testing)
  const due = Math.min(missed, RULES.city.maxMissedTaxes) * RULES.city.tax.gold + mine.taxDebt;
  const paid = Math.min(state.gold, due);
  addGold(-paid);
  mine.taxPaid += paid;
  mine.taxDebt = due - paid;
  saveState();
  updateHud();
  notify("You paid " + paid + " gold of city taxes" + (mine.taxDebt ? ". You still owe " + mine.taxDebt + "." : "."));
}

// ---------------------------------------------------------
// The app: Street › City
// ---------------------------------------------------------
function drawCityApp() {
  if (appSection === "Taxes") return drawTaxes();
  loadCity();                                     // look again (at most every CITY_EVERY_MS)
  const taxes = sectionButton("Taxes", pixelIcon("taxes"), pixelIcon("gold") + " " + RULES.city.tax.gold + " / day");
  const top = `<p class="small">One city for every street: we vote for its next building and build it together.</p>
    <button class="craft-button" data-city-map>🗺️ See the city map</button>`;
  if (!online.user) return `${top}<p><b>Sign in (☁️) to build the city with everyone.</b></p>${taxes}`;
  if (!city.info) return `${top}<p class="small">⏳ ${city.notReady ? "The city isn't ready yet. Try again later." : "Looking at the city..."}</p>${taxes}`;
  const c = city.info;
  return `
    ${top}
    ${c.vault ? drawCityWeek() : ""}
    ${c.vote && !c.build ? drawCityVote() : ""}
    ${c.project ? drawCityProject() : ""}
    ${c.vote && c.build ? drawCityVote() : ""}
    ${c.vault && !(c.project && !c.build) && cityNextOptions().length ? drawCityVault() : ""}
    ${!c.project && !cityNextOptions().length ? `<p><b>🏆 Every building is open! What a city.</b></p>` : ""}
    ${c.built.length ? `<h3>✅ Open in the city</h3><ul class="profile-list">${c.built.map((type) =>
      `<li><span>${cityBuilding(type).icon} <span>${cityBuilding(type).name}</span></span> <b>${cityBuildingPerk(type)}</b></li>`).join("")}</ul>` : ""}
    ${c.helpers.length ? `<h3>Who gave the most</h3><ol class="park-plaque">${c.helpers.map((h) =>
      `<li class="${h.me ? "me" : ""}">${h.me ? "You" : `<span data-no-translate>${escapeHtml(h.name)}</span>`} <b>${h.points}</b></li>`).join("")}</ol>` : ""}
    <h3>Living here</h3>${taxes}`;
}

// Where we are in the week: two signs, the one of today is lit
function drawCityWeek() {
  const now = Date.now() + online.clockOffset, voting = now >= getCityWeek(now).weekend;
  return `<div class="city-week">
    <div class="${voting ? "" : "today"}">📦 <b>We give</b><span class="small">Monday to Friday</span></div>
    <div class="${voting ? "today" : ""}">🗳️ <b>We vote</b><span class="small">Saturday and Sunday</span></div></div>`;
}

// The vault: what's inside, and gifts for the next building
function drawCityVault() {
  const c = city.info, inside = Object.entries(c.vault).filter(([, n]) => n > 0);
  const useful = [...new Set(cityNextOptions().flatMap((type) => Object.keys(cityBuilding(type).mix)))];
  const gifts = !cityVaultOpen() ? "" : useful.map((thing) => `
      <div class="park-need">
        <div>${pixelIcon(thing)} ${thingName(thing)} <span class="small">(you have ${amountOwned(thing)})</span></div>
        <div class="look-chips">${CP().giveSteps.map((n) =>
          `<button class="look-chip" data-city-vault="${thing}:${n}" ${city.busy || amountOwned(thing) <= 0 ? "disabled" : ""}>Give ${n}</button>`).join("")}</div>
      </div>`).join("");
  return `<h3>🏦 The city's vault</h3>
    <p class="small">What's in here pays for the next building.</p>
    ${inside.length ? `<div class="city-vault">${inside.map(([thing, n]) => `<span title="${thingName(thing)}">${pixelIcon(thing)} <b>${n}</b></span>`).join("")}</div>` : `<p class="small">It's empty now.</p>`}
    ${c.voteFrom && !c.vote ? `<p>🗳️ <span>The next vote opens in</span> <b>${cityTimeLeft(c.voteFrom)}</b>.</p>` : ""}
    ${gifts}
    ${gifts ? `<p class="small">Your points count for the next building that opens.</p>` : ""}`;
}

// The building of now: the pot, or the builders at work
function drawCityProject() {
  const c = city.info, b = cityBuilding(c.project);
  const top = `<h3>${b.icon} <span>${b.name}</span></h3>
    <p class="small"><span>${b.description}</span> <b>${cityBuildingPerk(c.project)}</b></p>`;
  if (c.build) {
    return `${top}
      <p>🏗️ <span>The builders are at work! It opens in</span> <b>${cityTimeLeft(c.build.endsAt)}</b>.</p>
      <div class="progress"><div style="width: ${cityPercent()}%"></div></div>`;
  }
  const rows = Object.entries(c.needs).map(([thing, need]) => {
    const have = cityHaveOf(thing), full = have >= need;
    return `
      <div class="park-need">
        <div>${pixelIcon(thing)} <b>${have} / ${need}</b> ${thingName(thing)} <span class="small">(you have ${amountOwned(thing)})</span></div>
        <div class="progress"><div style="width: ${(have / need) * 100}%"></div></div>
        ${full ? `<div class="small">✅ Enough!</div>` : `<div class="look-chips">${CP().giveSteps.map((n) =>
          `<button class="look-chip" data-city-give="${thing}:${n}" ${city.busy || amountOwned(thing) <= 0 ? "disabled" : ""}>Give ${n}</button>`).join("")}</div>`}
      </div>`;
  }).join("");
  const days = CP().days[Math.min(c.built.length, CP().days.length - 1)];
  const closes = c.fundEndsAt ? `<p>⏳ <span>The pot closes in</span> <b>${cityTimeLeft(c.fundEndsAt)}</b>.</p>
    <p class="small">Not full by then? Nothing is lost: it all goes to the city's vault, for the next building.</p>` : "";
  return `${top}${closes}${rows}
    <p class="small">Bots give a little every hour too. When everything is here, the builders need ${days} days.</p>
    <p class="small">You gave <b>${c.stagePoints}</b> points. When it opens:
      +${Math.round(c.stagePoints * CP().rewardGold)} gold back and +${Math.min(CP().maxHearts, Math.floor(c.stagePoints / CP().heartsPer))} hearts.</p>`;
}

function drawCityVote() {
  const { vote } = city.info, over = Date.now() >= vote.endsAt;
  return `<h3>🗳️ Vote: what do we build next?</h3>
    <p class="small">${over ? "<span>The first vote decides!</span>" : `<span>The vote ends in</span> <b>${cityTimeLeft(vote.endsAt)}</b>.`} <span>${vote.mine ? "You can still change your vote." : "Your vote counts!"}</span></p>
    ${vote.options.map((type) => {
      const b = cityBuilding(type), n = vote.votes[type];
      return `<div class="quest-card ${vote.mine === type ? "chosen-vote" : ""}">
        <b>${b.icon} <span>${b.name}</span></b> <span class="small">· ${n} vote${n === 1 ? "" : "s"}</span>
        <div class="small">${b.description}</div>
        <div class="small">✨ <span>${cityBuildingPerk(type)}</span></div>
        ${cityVaultPercent(type) ? `<div class="small">🏦 The vault already pays ${cityVaultPercent(type)}% of it.</div>` : ""}
        <button class="craft-button" data-city-vote="${type}" ${city.busy || vote.mine === type ? "disabled" : ""}>${vote.mine === type ? "✅ Your vote" : "Vote"}</button>
      </div>`;
    }).join("")}`;
}

// "3 days", "5 hours", "12 min"
function cityTimeLeft(until) {
  const minutes = Math.max(1, Math.ceil((until - Date.now()) / 60000)), hours = Math.ceil(minutes / 60);
  if (hours > 48) return Math.ceil(hours / 24) + " days";
  return minutes > 60 ? hours + " hours" : minutes + " min";
}

function drawTaxes() {
  const mine = state.city;
  const tax = RULES.city.tax;
  const left = Math.max(0, Math.ceil((mine.lastTax + taxPeriodMs() - Date.now()) / 1000));
  return `
    <h3>${pixelIcon("taxes")} Cost of living</h3>
    <ul class="profile-list">
      <li><span>Tax</span> <b>${pixelIcon("gold")} ${tax.gold} every ${gameHoursText(tax.hours)}</b></li>
      <li><span>Next payment</span> <b>${formatTime(left)}</b></li>
      <li><span>Total you paid</span> <b>${pixelIcon("gold")} ${mine.taxPaid}</b></li>
      <li><span>You owe</span> <b class="${mine.taxDebt ? "debt" : ""}">${pixelIcon("gold")} ${mine.taxDebt}</b></li>
    </ul>
    <p class="small">Taxes are paid automatically, only in gold. They keep the streets clean and the lamps on.</p>`;
}

function cityAppClick(event) {
  const give = event.target.closest("[data-city-give]"), vote = event.target.closest("[data-city-vote]"), vault = event.target.closest("[data-city-vault]");
  if (give) { const [thing, amount] = give.dataset.cityGive.split(":"); giveToCity(thing, Number(amount)); }
  if (vault) { const [thing, amount] = vault.dataset.cityVault.split(":"); giveToVault(thing, Number(amount)); }
  if (vote) voteForCity(vote.dataset.cityVote);
  if (event.target.closest("[data-city-map]")) { closePhoneIfOpen(); enterScene("city"); }
  if ((give || vote || vault) && openAppId === "city") refreshPhone();   // the buttons wait for the answer
}

// main.js calls this once
function setupCity() {
  const mine = state.city;
  // Before 2026-12-21 the "city storage" was only in your own save, and nothing could be built with it.
  // What you gave comes back to your bag, once: the shared city can really use it now.
  if (mine.storage) {
    let some = false;
    for (const [thing, n] of Object.entries(isObject(mine.donated) ? mine.donated : {})) {
      if (!Number.isInteger(n) || n <= 0) continue;
      if (thing === "gold") addGold(n);
      else if (Object.hasOwn(state.resources, thing)) addResource(thing, n);
      else continue;
      some = true;
    }
    mine.donated = {};
    delete mine.storage;
    if (some) notify("🏙️ We all build one city now! What you gave to the old city storage is back in your bag.");
  }
  if (!isObject(mine.donated)) mine.donated = {};
  if (!isObject(mine.seen) || !Array.isArray(mine.seen.built)) mine.seen = null;
  document.getElementById("phone-screen").addEventListener("click", cityAppClick);
}
