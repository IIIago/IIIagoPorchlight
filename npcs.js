// =========================================================
// NEIGHBORS WHO PLAY (social core step S5)
//
// Until multiplayer, the made-up neighbors stand in for real players, so they should
// do what a real player would do:
//   - they GROW: +1 level in their specialty every few game days (and the street hears about it)
//   - they POST their requests during the day, not all at 4am (quests.js: RULES.npcs.requestHours)
//   - they SEND GIFTS to friends (their specialty's material, more for better friends)
//   - they OFFER TRADES on the Board: "I have too much wood, got any herbs?" (a good deal for you)
//   - they ANSWER YOUR REQUESTS: you post "I need 20 cloth" (Ask the street), a neighbor with
//     that specialty brings it, cheaper than the Market
// Rules: game-rules.js (RULES.npcs).
//
// Saved: state.npcs = {
//   firstDay: 20400,                       // the game day you started (neighbors grow from here)
//   levels: { n1: 7 },                     // the levels we last told you about
//   giftDay, trades: { day, done: [false, true] },
//   ask: null or { thing, amount, price, postedAt, acceptAt, by } }
//
// SECURITY NOTE: all of this is in the browser for now (an edited save could fake a gift).
// With multiplayer these become REAL players' actions, checked by the server.
// =========================================================

// What each specialty has too much of (what they trade, give and deliver)
const SPECIALTY_GOODS = {
  carpentry: "wood", engineering: "parts", tailoring: "cloth", cooking: "crops",
  woodworking: "wood", recycling: "metal", gardening: "herbs", fishing: "fish", farming: "crops", thrifting: "cloth",
};

// A neighbor's house level today (1-5): they build a room every RULES.npcs.houseUpDays days.
// Players who are away don't build (their house stays as it was when they left).
// firstDay: when their street started. On a real street that's the same for all who live there,
// so everybody sees the same houses. (Playing alone: the day you started.)
const bornDay = (born) => (Number.isFinite(Date.parse(born)) ? getQuestDay(Date.parse(born)) : questDay());
function streetFirstDay() {
  if (street.code && street.info && street.info.born) return bornDay(street.info.born);   // real-neighbors.js
  return state.npcs ? state.npcs.firstDay : questDay();
}
function npcHouseLevel(player, firstDay) {
  const ready = typeof state !== "undefined" && state;
  const days = ready ? Math.max(0, questDay() - (firstDay ?? streetFirstDay())) : 0;
  const away = (Date.now() - player.lastLogin) / 86400000 >= RULES.activity.awayDays;
  return Math.min(RULES.house.levels.length - 1, player.baseHouse + (away ? 0 : Math.floor(days / RULES.npcs.houseUpDays)));
}

// A neighbor's level in their specialty today: it grows with the days since you started
function npcSkillLevel(player) {
  const n = RULES.npcs;
  const days = typeof state !== "undefined" && state && state.npcs ? Math.max(0, questDay() - state.npcs.firstDay) : 0;
  return Math.min(n.maxLevel, player.baseSkill + Math.floor(days / n.levelUpDays));
}

// The street's active neighbors (not moved out)
function streetPeople() {
  return PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p));
}

// ---------------------------------------------------------
// Growing: tell the street when someone levels up
// ---------------------------------------------------------
function checkNpcLevels() {
  const known = state.npcs.levels;
  for (const p of streetPeople()) {
    const level = p.skillLevel;
    if (Object.hasOwn(known, p.id) && level > known[p.id] && getTrait(p.specialty)) {
      notify("🎉 " + p.name + " reached " + getTrait(p.specialty).name + " " + level + "! (Ask them for help with bigger things.)");
    }
    known[p.id] = level;
  }
  saveState();
}

// ---------------------------------------------------------
// Gifts: a friend sends you something now and then
// ---------------------------------------------------------
function checkNpcGift() {
  if (state.npcs.giftDay === questDay() || tutorialActive()) return;
  state.npcs.giftDay = questDay();
  saveState();
  const friends = streetPeople().filter((p) => friendshipLevel(p.id) >= 1 && SPECIALTY_GOODS[p.specialty]);
  if (!friends.length || Math.random() >= RULES.npcs.giftChance) return;
  const friend = pickRandom(friends);
  const thing = SPECIALTY_GOODS[friend.specialty];
  const [base, perLevel] = RULES.npcs.giftAmount;
  const amount = base + perLevel * friendshipLevel(friend.id);
  addResource(thing, amount);
  updateHud();
  receiveMessage(friend.id, "I had some extra " + thingName(thing) + ", so I left " + amount + " at your door. Enjoy! 🎁");   // messages.js
  notify("🎁 " + friend.name + " sent you a gift: " + amount + " " + thingName(thing) + "!");
}

// ---------------------------------------------------------
// Trade offers on the Board
// ---------------------------------------------------------

// Today's offers (always the same for the same day): a neighbor gives their specialty's
// material for something they love, and you get a bit more value than you give.
function todaysTrades() {
  checkTradeDay();
  const t = RULES.npcs.trades;
  const traders = streetPeople().filter((p) => SPECIALTY_GOODS[p.specialty]);
  if (!traders.length) return [];
  const offers = [];
  for (let slot = 0; slot < t.perDay; slot++) {
    const rng = makeRng(state.npcs.trades.day * 613 + state.playerId * 7 + slot * 1009);   // game-rules.js
    const p = traders[Math.floor(rng() * traders.length)];
    const give = SPECIALTY_GOODS[p.specialty];
    const want = p.loves.find((thing) => thing !== give && RULES.market.prices[thing]) || (give === "wood" ? "metal" : "wood");
    const wantAmount = t.amount[0] + Math.floor(rng() * (t.amount[1] - t.amount[0] + 1));
    const value = wantAmount * RULES.market.prices[want][0] * (1 + t.bonus);
    const giveAmount = Math.max(1, Math.round(value / RULES.market.prices[give][0]));
    offers.push({ slot, from: p.id, give: { [give]: giveAmount }, want: { [want]: wantAmount }, done: state.npcs.trades.done[slot] });
  }
  return offers;
}

function checkTradeDay() {
  if (state.npcs.trades.day === questDay()) return;
  state.npcs.trades = { day: questDay(), done: new Array(RULES.npcs.trades.perDay).fill(false) };
  saveState();
}

// Why you can't take an offer ("" = you can)
function whyCantTakeOffer(offer) {
  if (offer.done) return "Done";
  for (const [thing, n] of Object.entries(offer.want)) {
    if (amountOwned(thing) < n) return "Need " + (n - amountOwned(thing)) + " more " + thingName(thing);
  }
  return "";
}

// Takes offer number "slot". SECURITY: check again, never trust the button.
function takeOffer(slot) {
  const offer = todaysTrades().find((o) => o.slot === slot);
  if (!offer) return;
  const why = whyCantTakeOffer(offer);
  if (why) return showMessage(why);
  for (const [thing, n] of Object.entries(offer.want)) addResource(thing, -n);
  for (const [thing, n] of Object.entries(offer.give)) addResource(thing, n);
  state.npcs.trades.done[slot] = true;
  addNeighborPoints(offer.from, 1);   // neighbors.js: a good trade makes friends
  saveState();
  updateHud();
  const player = PLAYERS.find((p) => p.id === offer.from);
  notify("🔄 You traded with " + player.name + ": " + haulText(offer.want) + " for " + haulText(offer.give) + ". \"" + sayLine(player, "thanks") + "\"");
}

// ---------------------------------------------------------
// Ask the street: you post "I need 20 cloth"
// ---------------------------------------------------------

// A RARE material's place (S1): "amber" -> "woodworking", or null
function rarePlace(thing) {
  const entry = Object.entries(RULES.special.rare.materials).find(([, m]) => m.id === thing);
  return entry ? entry[0] : null;
}

// A street specialist who finds this rare material (their trait level 5+ at its place), or null
function rareSpecialist(thing) {
  const place = rarePlace(thing);
  return streetPeople().find((p) => p.specialty === place && p.skillLevel >= RULES.special.rare.minLevel) || null;
}

// The things you can ask for: the common materials, and RARE ones a specialist neighbor finds (S1)
function askableThings() {
  const commons = Object.keys(RULES.market.prices).filter((thing) => Object.values(SPECIALTY_GOODS).includes(thing) || thing === "flowers");
  const rares = Object.values(RULES.special.rare.materials).map((m) => m.id).filter((id) => rareSpecialist(id));
  // With a back garden: what grows there too (a friend with another crop can bring it, or a neighbor)
  const garden = isUnlocked("garden") ? Object.keys(RULES.garden.prices) : [];
  return commons.concat(garden, rares);
}

// How many you can ask for: rare ones come one or two at a time
function askAmounts(thing) {
  return isRare(thing) ? RULES.npcs.ask.rareAmounts : RULES.npcs.ask.amounts;
}

function askPrice(thing, amount) {
  return Math.round(amount * getThingValue(thing) * RULES.npcs.ask.priceShare);   // game-rules.js (rare: its value)
}

// Who could bring it: someone whose specialty makes it (the gardener for flowers too).
// A rare material: ONLY its specialist.
function askHelper(thing) {
  if (isRare(thing)) return rareSpecialist(thing);
  const good = (p) => SPECIALTY_GOODS[p.specialty] === thing || (thing === "flowers" && p.specialty === "gardening");
  return streetPeople().find(good) || streetPeople().find((p) => activityStatus(p.lastLogin) === "active") || null;
}

function whyCantAsk(thing, amount) {
  if (state.npcs.ask) return "You already asked for something";
  if (!askableThings().includes(thing) || !askAmounts(thing).includes(amount)) return "Can't ask for that";
  if (state.gold < askPrice(thing, amount)) return "Needs " + (askPrice(thing, amount) - state.gold) + " more gold";
  return "";
}

// Posts your request: the gold is held now, the neighbor brings it later
function postAsk(thing, amount) {
  const why = whyCantAsk(thing, amount);
  if (why) return showMessage(why);
  const price = askPrice(thing, amount);
  const [min, max] = RULES.npcs.ask.waitHours;
  const now = Date.now();
  addGold(-price);
  state.npcs.ask = { thing, amount, price, postedAt: now, acceptAt: now + (min + Math.random() * (max - min)) * RULES.secondsPerGameHour * 1000, by: null };
  saveState();
  updateHud();
  notify("📌 You asked the street: \"I need " + amount + " " + thingName(thing) + "!\" (" + price + " gold, held until someone brings it)");
  postAskOnline(state.npcs.ask);   // street-requests.js: your friends see it first (if you have some)
}

// Cancels your request (gold back). On the street board it asks the server first:
// only if no friend took it already (street-requests.js). Offline: right away.
function cancelAsk() {
  const ask = state.npcs.ask;
  if (!ask) return Promise.resolve();
  if (!ask.serverId) return Promise.resolve(refundAsk());
  return cancelAskOnline(ask).then((cancelled) => {
    if (cancelled) refundAsk();
    else if (state.npcs.ask && state.npcs.ask.friendTook) showMessage("📦 A friend already took your request: it's on its way!");
  });
}

function refundAsk() {
  if (!state.npcs.ask) return;
  addGold(state.npcs.ask.price);
  state.npcs.ask = null;
  saveState();
  updateHud();
  showMessage("📌 Request cancelled. Your gold is back.");
}

// Every second: someone brings what you asked for
function checkAsk() {
  const ask = state.npcs.ask;
  if (!ask || Date.now() < ask.acceptAt) return;
  if (!readyForNeighbor(ask)) return;   // street-requests.js: still on the street board, or a friend took it
  const helper = askHelper(ask.thing);
  if (!helper) return;
  addResource(ask.thing, ask.amount);
  addNeighborPoints(helper.id, 1);
  state.npcs.ask = null;
  saveState();
  updateHud();
  notify("📦 " + helper.name + " brought you " + ask.amount + " " + thingName(ask.thing) + "! \"Here you go, neighbor!\"");
  playSound("reward");
  if (openAppId === "quests") refreshPhone();
}

// ---------------------------------------------------------
// The Board: trade offers and Ask the street (quests.js draws them)
// ---------------------------------------------------------
let askThing = "wood";      // the form (not saved)
let askAmount = 20;

function drawNpcBoardSection() {
  const offers = todaysTrades().filter((o) => !o.done).map((o) => {
    const p = PLAYERS.find((n) => n.id === o.from);
    const why = whyCantTakeOffer(o);
    const pair = (things) => Object.entries(things).map(([t, n]) => `${pixelIcon(t)} ${n}${thingLabel(t)}`).join(" ");
    return `
      <div class="quest-card">
        <b>${escapeHtml(p.name)}</b> <span class="small">· ${getTrait(p.specialty).icon} has extra ${thingName(Object.keys(o.give)[0])}</span>
        <div class="small">"I'll give you ${pair(o.give)} for ${pair(o.want)}. Deal?"</div>
        <button class="craft-button" data-trade="${o.slot}" ${why ? "disabled" : ""}>${why || "🔄 Trade"}</button>
      </div>`;
  }).join("");

  const ask = state.npcs.ask;
  let askHtml;
  if (ask) {
    askHtml = `<div class="quest-card"><b>📌 You asked: ${ask.amount} ${thingName(ask.thing)}</b>
      <div class="small">${ask.friendTook ? "A friend is bringing it!" : ask.serverId ? "Your friends see it first. If nobody brings it soon, a neighbor will." : "Waiting for a neighbor..."} (${ask.price} gold held)</div>
      <button class="link-button" data-ask-cancel>Take this request down (your gold comes back)</button></div>`;
  } else {
    const things = askableThings().map((t) => `<button class="look-chip ${t === askThing ? "chosen" : ""}" data-ask-thing="${t}" title="${thingName(t)}${isRare(t) ? " (rare: a specialist neighbor finds it)" : ""}">${isRare(t) ? "💎" : ""}${pixelIcon(t)}</button>`).join("");
    if (!askAmounts(askThing).includes(askAmount)) askAmount = askAmounts(askThing)[0];   // rare: 1 or 2
    const amounts = askAmounts(askThing).map((n) => `<button class="look-chip ${n === askAmount ? "chosen" : ""}" data-ask-amount="${n}">${n}</button>`).join("");
    const why = whyCantAsk(askThing, askAmount);
    const helper = askHelper(askThing);
    askHtml = `
      <p class="small">Need something? Neighbors bring it for ${Math.round(RULES.npcs.ask.priceShare * 100)}% of the Market price.</p>
      <div class="look-chips">${things}</div>
      <div class="look-chips">${amounts}</div>
      <button class="craft-button" data-ask-post ${why ? "disabled" : ""}>${why || "📌 Ask for " + askAmount + " " + thingName(askThing) + " (" + askPrice(askThing, askAmount) + " gold)"}</button>
      ${helper ? `<p class="small">${escapeHtml(helper.name)} will probably bring it.</p>` : ""}`;
  }
  return `
    <h3>🔄 Trade offers</h3>
    ${offers || `<p class="small">No more offers today.</p>`}
    <h3>📌 Ask the street</h3>
    ${askHtml}`;
}

function npcBoardClick(event) {
  const trade = event.target.closest("[data-trade]");
  const thing = event.target.closest("[data-ask-thing]");
  const amount = event.target.closest("[data-ask-amount]");
  const post = event.target.closest("[data-ask-post]");
  const cancel = event.target.closest("[data-ask-cancel]");
  if (trade) takeOffer(Number(trade.dataset.trade));
  if (thing && askableThings().includes(thing.dataset.askThing)) askThing = thing.dataset.askThing;
  if (amount && askAmounts(askThing).includes(Number(amount.dataset.askAmount))) askAmount = Number(amount.dataset.askAmount);
  if (post) postAsk(askThing, askAmount);
  if (cancel) cancelAsk().then(() => { if (openAppId === "quests") refreshPhone(); });
  if ((trade || thing || amount || post || cancel) && openAppId === "quests") refreshPhone();
}

// ---------------------------------------------------------
// Every second (main.js) and setup
// ---------------------------------------------------------
let lastPostedRequests = null;
function npcsTick() {
  checkAsk();
  // A new request on the board (posted while you play): say so
  if (isUnlocked("quests") && !tutorialActive()) {
    const posted = [0, 1, 2].filter(questPosted).length;
    if (lastPostedRequests !== null && posted > lastPostedRequests) {
      const quest = todaysQuests()[posted - 1];
      notify("📌 " + neighborName(quest.from) + " posted a request on the Board.");
    }
    lastPostedRequests = posted;
  }
  // Once a game day: levels and gifts
  if (state.npcs.checkedDay !== questDay()) {
    state.npcs.checkedDay = questDay();
    checkNpcLevels();
    checkNpcGift();
  }
}

// SECURITY: the save can be edited. Keep only sane values.
function setupNpcs() {
  const n = state.npcs && typeof state.npcs === "object" ? state.npcs : {};
  const levels = {};
  if (n.levels && typeof n.levels === "object") {
    for (const p of streetPeople()) if (Object.hasOwn(n.levels, p.id) && Number.isInteger(n.levels[p.id])) levels[p.id] = n.levels[p.id];
  }
  const a = n.ask;
  const askOk = a && typeof a === "object" && askableThings().includes(a.thing) && askAmounts(a.thing).includes(a.amount)
    && a.price === askPrice(a.thing, a.amount) && Number.isFinite(a.acceptAt);
  const t = n.trades;
  const tradesOk = t && Number.isInteger(t.day) && Array.isArray(t.done) && t.done.length === RULES.npcs.trades.perDay && t.done.every((d) => typeof d === "boolean");
  state.npcs = {
    firstDay: Number.isInteger(n.firstDay) && n.firstDay <= questDay() ? n.firstDay : questDay(),
    levels,
    giftDay: Number.isInteger(n.giftDay) ? n.giftDay : questDay(),   // no gift on your very first day
    checkedDay: Number.isInteger(n.checkedDay) ? n.checkedDay : null,
    trades: tradesOk ? { day: t.day, done: t.done.slice() } : { day: null, done: [] },
    ask: askOk ? a : null,
  };
  // The street board (street-requests.js): an id from the server, and "a friend took it"
  if (state.npcs.ask) {
    if (!Number.isInteger(state.npcs.ask.serverId)) delete state.npcs.ask.serverId;
    state.npcs.ask.friendTook = state.npcs.ask.friendTook === true && !!state.npcs.ask.serverId;
  }
  checkTradeDay();
  document.getElementById("phone-screen").addEventListener("click", npcBoardClick);
}
