// =========================================================
// THE FARM STAND and YOUR FAVORITE CROP (2026-12-20)
// Two small reasons to visit a friend's back garden:
//   - FAVORITE CROP: you pick one crop, and every bed of it gives more (RULES.garden.favorite).
//     You can change it once a week.
//   - THE STAND, by the apple trees: up to 3 crates. Each one says "I give this, I want that".
//     A friend or a neighbor taps it and swaps. What they paid waits here until you collect it.
// The game sets the amounts (RULES.stand.crate: every line is worth the same), so no deal is bad.
// Farm goods only, never gold.
//
// Who swaps with you: friends and the people on your street. Made-up neighbors have a stand too, and one
// of them takes a crate that nobody wanted for some hours, so a stand never stays full for days.
//
// Saved: state.garden.fav = { crop, day } or null
//        state.garden.stand = { crates: [{ id, give, want, size, at, by, bot }],   by: who swapped (null = nobody yet)
//                               day, swaps, npc: [...] }     today's swaps, and the bots' crates you took
// Friends see fav and the open crates in your garden's snapshot (garden-friends.js).
//
// SECURITY (supabase/25-farm-stand.sql): the server checks every swap with a real player: friends and
// neighbors only, the crate is really there, each crate only ONCE, 5 swaps a day. Taking a crate back asks
// the server first, so it can't be swapped and taken back at the same time.
// HONEST LIMIT: crops live in the player's own save (like gold), so an edited game could invent some.
// The fair price and the daily limit keep that small.
// =========================================================

const STAND_THINGS = Object.keys(RULES.stand.crate);
const STAND_PLACE = { x: 398, y: 219, w: 76, h: 72 };     // in the garden (garden-scene.js): x = its middle, y = its feet

const emptyStand = () => ({ crates: [], day: null, swaps: 0, npc: [] });
const standOpen = () => gardenOpen() && isUnlocked("stand");

// What a crate is: { give: ["wheat", 18], want: ["carrots", 27] }
const crateDeal = (crate) => ({ give: [crate.give, RULES.stand.crate[crate.give] * crate.size], want: [crate.want, RULES.stand.crate[crate.want] * crate.size] });

// A real crate? (from a save or from a friend's browser: check everything)
const isGoodCrate = (c) => !!c && Number.isSafeInteger(c.id) && c.id > 0 && STAND_THINGS.includes(c.give) && STAND_THINGS.includes(c.want)
  && c.give !== c.want && Number.isInteger(c.size) && c.size >= 1 && c.size <= RULES.stand.sizes;

// garden.js setupGarden(): the save, rebuilt
function cleanStand(raw) {
  const stand = emptyStand();
  if (!isObject(raw)) return stand;                       // real-neighbors.js
  for (const c of Array.isArray(raw.crates) ? raw.crates : []) {
    if (!isGoodCrate(c) || stand.crates.length >= RULES.stand.crates || stand.crates.some((other) => other.id === c.id)) continue;
    stand.crates.push({ id: c.id, give: c.give, want: c.want, size: c.size, at: Number.isFinite(c.at) ? Math.min(c.at, Date.now()) : Date.now(),
      by: typeof c.by === "string" && checkName(c.by) === "" ? c.by : null, bot: c.bot === true });
  }
  if (Number.isInteger(raw.day) && raw.day <= questDay() + 1) {
    Object.assign(stand, { day: raw.day, swaps: clampNumber(raw.swaps, 0, RULES.stand.swapsPerDay, 0),
      npc: (Array.isArray(raw.npc) ? raw.npc : []).filter((id) => typeof id === "string" && /^[a-z0-9-]{1,10}:\d$/.test(id)).slice(0, 20) });
  }
  return stand;
}
const cleanFavorite = (raw) => (isObject(raw) && GARDEN_CROPS.includes(raw.crop) && Number.isInteger(raw.day) ? { crop: raw.crop, day: Math.min(raw.day, questDay()) } : null);

// ---------------------------------------------------------
// The favorite crop
// ---------------------------------------------------------
const favoriteCrop = () => (standOpen() && state.garden.fav ? state.garden.fav.crop : null);
const daysToNewFavorite = () => (state.garden.fav ? Math.max(0, state.garden.fav.day + RULES.garden.favorite.changeDays - questDay()) : 0);
const npcFavorite = (player) => GARDEN_CROPS[Math.floor(hash(player.playerId * 5.1) * GARDEN_CROPS.length)];   // garden-friends.js npcGarden: most of their beds

async function chooseFavorite(crop) {
  if (!standOpen() || !GARDEN_CROPS.includes(crop) || favoriteCrop() === crop || daysToNewFavorite() > 0) return;
  if (!(await askPlayer(CROP_NAMES[crop] + ": your favorite crop? You can change it again in " + RULES.garden.favorite.changeDays + " days.", { yes: "Yes!" }))) return;
  if (daysToNewFavorite() > 0) return;
  state.garden.fav = { crop, day: questDay() };
  track("favorite:" + crop);                              // metrics.js
  playSound("good");
  gardenChanged();                                        // garden.js: saves
  refreshStandPopup();
}

// Who on your street (and among your friends) loves this crop: names
function whoLoves(crop) {
  const real = [...street.friends, ...realFriends.friends.filter((f) => !street.friends.some((s) => s.id === f.id))];
  return [...real.filter((f) => f.garden && f.garden.fav === crop).map((f) => f.name),
    ...streetNeighbors().filter((p) => npcFavorite(p) === crop).map(botName)];   // friends.js: "Leo (bot)"
}

// ---------------------------------------------------------
// MY stand
// ---------------------------------------------------------
const myStand = () => state.garden.stand;
const cratesToCollect = () => (standOpen() ? myStand().crates.filter((c) => c.by).length : 0);

function whyCantPut(give, want, size) {
  if (!standOpen() || !isGoodCrate({ id: 1, give, want, size })) return "Not here";
  if (myStand().crates.length >= RULES.stand.crates) return "Your stand is full";
  const missing = RULES.stand.crate[give] * size - (state.resources[give] || 0);
  return missing > 0 ? "Needs " + missing + " more " + give : "";
}

function putCrate(give, want, size) {
  if (whyCantPut(give, want, size) !== "") return false;
  addResource(give, -RULES.stand.crate[give] * size);
  const id = Math.max(bedId(Date.now()), ...myStand().crates.map((c) => c.id + 1));   // garden.js: seconds, so every crate has its own number
  myStand().crates.push({ id, give, want, size, at: Date.now(), by: null, bot: false });
  track("stand:put");
  gardenChanged();
  return true;
}

// The server first: from now on nobody can swap this crate. true = it's closed, false = somebody already did.
// (Not signed in, or 25-farm-stand.sql wasn't run: nobody else can take it, so nothing to ask.)
async function closeCrate(id) {
  if (!online.user) return true;
  try {
    return (await online.backend.standClose(id)) === true;
  } catch (error) {
    if (missingInDatabase(error)) return true;            // my-street.js
    throw error;
  }
}

let standBusy = false;                                    // one thing at a time: no double taps
async function takeCrateBack(id) {
  const find = () => myStand().crates.find((c) => c.id === id && !c.by);
  if (standBusy || !find()) return;
  standBusy = true;
  try {
    const closed = await closeCrate(id), crate = find();
    if (!closed) return await refreshStand();             // a friend was faster: their crops are coming
    if (!crate) return;
    const [thing, amount] = crateDeal(crate).give;
    myStand().crates = myStand().crates.filter((c) => c !== crate);
    addResource(thing, amount);
    gardenChanged();
  } catch (error) {
    showMessage("No internet right now. Try again in a moment.");
  } finally {
    standBusy = false;
    refreshStandPopup();
  }
}

function collectCrate(id) {
  const crate = myStand().crates.find((c) => c.id === id && c.by);
  if (!crate) return;
  const [thing, amount] = crateDeal(crate).want;
  myStand().crates = myStand().crates.filter((c) => c !== crate);
  addResource(thing, amount);
  track("stand:collect");
  playSound("coin");
  gardenChanged();
  refreshStandPopup();
}

function sayWhoSwapped(name) {
  const text = name + " swapped with you! Look at your farm stand.";
  notify("🧺 " + text);
  smallToasts.push({ icon: "carrots", text, open: () => { goToGarden(); openStandPopup(); } });   // street-social.js
}

// Real players who swapped: with every street refresh, and when one of them pings (friend-helpers.js)
let askingStand = false;
async function refreshStand() {
  if (!online.user || !state.garden || askingStand || !myStand().crates.some((c) => !c.by)) return;
  askingStand = true;
  try {
    if (!(await isNewestGame())) return;                  // the server tells each one ONCE: never into an old game (online.js)
    const rows = await online.backend.myStandSwaps();
    for (const row of (Array.isArray(rows) ? rows : []).slice(0, 20)) {
      const crate = myStand().crates.find((c) => c.id === Number(row.crate) && !c.by);
      if (!crate) continue;
      const friend = typeof row.taker === "string" && findRealPerson("u-" + row.taker);
      const name = friend ? friend.name : typeof row.name === "string" && checkName(row.name) === "" ? row.name : "A friend";
      Object.assign(crate, { by: name, bot: false });
      sayWhoSwapped(name);
    }
    if (rows.length) gardenChanged();
  } catch (error) {
    // 25-farm-stand.sql wasn't run yet, or no internet: next time
  } finally {
    askingStand = false;
    refreshStandPopup();
  }
}

// A crate nobody took for some hours: a made-up neighbor wants it (friends had their chance first)
const botComesAt = (crate) => {
  const [from, to] = RULES.stand.botHours;
  return crate.at + (from + hash(crate.id % 100003) * (to - from)) * gameHourMs();
};
let botWait = 0;
async function botTakesCrate(now = Date.now()) {
  if (standBusy || now < botWait) return;
  const crate = myStand().crates.find((c) => !c.by && now >= botComesAt(c)), bots = streetNeighbors();
  if (!crate || !bots.length) return;
  standBusy = true;
  try {
    if (!(await closeCrate(crate.id))) return void setTimeout(refreshStand, 0);   // a real player has it already
    const bot = bots.find((p) => npcFavorite(p) === crate.want) || pickRandom(bots);   // whoever grows what you want
    Object.assign(crate, { by: bot.name, bot: true });
    sayWhoSwapped(botName(bot));
    gardenChanged();
  } catch (error) {
    botWait = now + 60000;                                // no internet: a minute later
  } finally {
    standBusy = false;
    refreshStandPopup();
  }
}

// main.js: every second
function standTick() {
  if (!standOpen()) return;
  if (myStand().day !== questDay()) Object.assign(myStand(), { day: questDay(), swaps: 0, npc: [] });
  botTakesCrate();
  refreshStandPopup();
}

// ---------------------------------------------------------
// SOMEBODY ELSE'S stand
// ---------------------------------------------------------
// For my snapshot: [[id, give, want, size], ...] or nothing
const standSnapshot = () => (standOpen() ? myStand().crates.filter((c) => !c.by).map((c) => [c.id, c.give, c.want, c.size]) : null);

// A friend's crates, from their snapshot: only real ones (null = they don't have a stand yet)
function cleanFriendStand(raw) {
  if (!Array.isArray(raw)) return null;
  return raw.filter(Array.isArray).map(([id, give, want, size]) => ({ id, give, want, size })).filter(isGoodCrate).slice(0, RULES.stand.crates);
}

// A made-up neighbor's: two new crates every day. They give what they love to grow.
function npcStand(player) {
  const n = player.playerId, day = questDay(), taken = myStand().day === day ? myStand().npc : [];
  return [0, 1].map((i) => {
    const r = (salt) => hash(n * 1.31 + day * 2.17 + i * 5.3 + salt);
    const give = i === 0 ? npcFavorite(player) : STAND_THINGS[Math.floor(r(1) * STAND_THINGS.length)];
    const others = STAND_THINGS.filter((thing) => thing !== give);
    return { id: i + 1, give, want: others[Math.floor(r(2) * others.length)], size: 1 + Math.floor(r(3) * RULES.stand.sizes) };
  }).filter((c) => !taken.includes(player.id + ":" + c.id));
}

// What we know about the stand we're visiting (its crates are in friendGarden.garden.stand)
const friendStand = { id: null, left: null, notReady: false, gone: [] };
const swapsLeft = () => {
  const mine = RULES.stand.swapsPerDay - (myStand().day === questDay() ? myStand().swaps : 0);
  return Math.max(0, isRealId(friendStand.id) && friendStand.left !== null ? Math.min(mine, friendStand.left) : mine);
};
const friendCrates = () => ((friendGarden.garden && friendGarden.garden.stand) || [])
  .filter((c) => !isRealId(friendStand.id) || !friendStand.gone.includes(c.id));   // (a bot's taken crates: npcStand knows)

// garden-friends.js: we arrived (or a fresh look)
async function loadFriendStand(id) {
  if (friendStand.id !== id) Object.assign(friendStand, { id, left: null, notReady: false, gone: [] });
  if (!isRealId(id) || !online.user || !standOpen()) return;
  try {
    const answer = await online.backend.standLook(userIdOf(id));
    if (friendStand.id !== id || !isObject(answer)) return;
    friendStand.left = clampNumber(answer.left, 0, RULES.stand.swapsPerDay, 0);
    friendStand.gone = (Array.isArray(answer.gone) ? answer.gone : []).map(Number);
    friendStand.notReady = false;
  } catch (error) {
    friendStand.notReady = missingInDatabase(error);
  }
  refreshStandPopup();
}

function whyCantSwap(crate) {
  if (friendStand.notReady) return "Swapping isn't ready yet";
  if (isRealId(friendStand.id) && friendStand.left === null) return "One moment...";
  if (swapsLeft() <= 0) return "More swaps tomorrow";
  const [thing, amount] = crateDeal(crate).want, missing = amount - (state.resources[thing] || 0);
  return missing > 0 ? "Needs " + missing + " more " + thing : "";
}

async function swapCrate(crateId) {
  const id = friendStand.id, crate = friendCrates().find((c) => c.id === crateId);
  if (standBusy || !crate || !standOpen() || whyCantSwap(crate) !== "") return;
  standBusy = true;
  refreshStandPopup();
  try {
    const { give, want } = crateDeal(crate), real = isRealId(id);
    // A real player: the server says yes or no. (The whole deal goes too, so nobody can change it behind your back.)
    if (real) {
      friendStand.left = clampNumber(await online.backend.standSwap(userIdOf(id), crate.id, crate.give, crate.want, crate.size), 0, RULES.stand.swapsPerDay, 0);
      friendStand.gone.push(crate.id);
      pingHelpers([userIdOf(id)]);                        // friend-helpers.js: online now? They see it right away
    }
    if (myStand().day !== questDay()) Object.assign(myStand(), { day: questDay(), swaps: 0, npc: [] });
    myStand().swaps++;
    if (!real) {
      myStand().npc.push(id + ":" + crate.id);
      friendGarden.garden = npcGarden(visitedHouse());    // garden-friends.js: the crate is gone at once
      addNeighborPoints(id, 1);                           // neighbors.js: they like you a bit more
    }
    addResource(want[0], -want[1]);
    addResource(give[0], give[1]);
    addFriendship(RULES.stand.hearts);                    // ranking.js
    track(real ? "stand:swap" : "stand:swapbot");
    gardenChanged();
    playSound("coin");
    if (currentScene === "friendGarden") gainText(give);  // garden-scene.js: "+18" over your head
  } catch (error) {
    if (missingInDatabase(error)) friendStand.notReady = true;
    else showMessage(String(error.message || error));
    loadFriendStand(id);
  } finally {
    standBusy = false;
    refreshStandPopup();
  }
}

// ---------------------------------------------------------
// The window (tap the stand). Yours: the 3 crates, or your favorite crop. A friend's: their crates.
// ---------------------------------------------------------
const standPopup = () => document.getElementById("stand-popup");
const standView = { tab: "stand", filling: false, give: null, want: null };

function openStandPopup() {
  if (!standOpen()) return showMessage(lockedText("stand"));   // unlocks.js
  Object.assign(standView, { tab: "stand", filling: false, give: null, want: null });
  standPopup().hidden = false;
  standPopup().lastHtml = null;
  markUnlockSeen("stand");
  refreshStandPopup();
  playSound("pop");
}
const closeStandPopup = () => { standPopup().hidden = true; };

const amountHtml = ([thing, n]) => `<span class="stand-amount">${pixelIcon(thing, "big")}<b>${n}</b><span class="small">${thingName(thing)}</span></span>`;
const dealHtml = (give, get) => `<div class="stand-deal">
  <div><span class="small">You give</span>${amountHtml(give)}</div><span class="stand-arrow">⇄</span><div><span class="small">You get</span>${amountHtml(get)}</div></div>`;

function myCratesHtml() {
  const cards = myStand().crates.map((crate) => {
    const { give, want } = crateDeal(crate);
    return `<div class="stand-crate ${crate.by ? "done" : ""}">${dealHtml(give, want)}
      ${crate.by ? `<div class="small"><b data-no-translate>${escapeHtml(crate.by)}${crate.bot ? " (bot)" : ""}</b> <span>swapped with you!</span></div><button class="craft-button" data-stand-collect="${crate.id}">Collect</button>`
        : `<div class="stand-wait"><span class="small">Waiting for someone</span><button class="link-button" data-stand-back="${crate.id}" ${standBusy ? "disabled" : ""}>Take it back</button></div>`}</div>`;
  });
  return `<p class="small">Fill a crate. A friend or a neighbor swaps with you, always at a fair price.</p>${cards.join("")}
    ${cards.length < RULES.stand.crates ? `<button class="craft-button stand-new" data-stand-fill>+ Fill a crate</button>` : ""}`;
}

// Filling a crate: what you give, what you want, then the size (that tap puts it on the stand)
function fillCrateHtml() {
  const { give, want } = standView;
  const pick = (part, chosen, not) => `<div class="stand-things">${STAND_THINGS.filter((thing) => thing !== not).map((thing) =>
    `<button class="${chosen === thing ? "chosen" : ""}" data-stand-${part}="${thing}" title="${thingName(thing)}" aria-label="${thingName(thing)}" aria-pressed="${chosen === thing}">${pixelIcon(thing, "big")}${part === "give" ? `<span>${state.resources[thing] || 0}</span>` : ""}</button>`).join("")}</div>`;
  const sizeButton = (size) => {
    const deal = crateDeal({ give, want, size });
    return `<button class="craft-button stand-size" data-stand-size="${size}" ${whyCantPut(give, want, size) ? "disabled" : ""}>${pixelIcon(give)} ${deal.give[1]} <span>⇄</span> ${pixelIcon(want)} ${deal.want[1]}</button>`;
  };
  const sizes = give && want ? `<h3>How much?</h3>${Array.from({ length: RULES.stand.sizes }, (_, i) => sizeButton(i + 1)).join("")}
    ${whyCantPut(give, want, 1) ? `<p class="small">You need more for this one. Harvest first!</p>` : ""}` : "";
  return `<h3>You give</h3>${pick("give", give, null)}${give ? `<h3>You want</h3>${pick("want", want, give)}` : ""}${sizes}
    <button class="link-button" data-stand-cancel>← Back to my stand</button>`;
}

function favoriteHtml() {
  const f = RULES.garden.favorite, mine = favoriteCrop(), days = daysToNewFavorite();
  const rows = GARDEN_CROPS.map((crop) => {
    const names = whoLoves(crop), shown = names.slice(0, 3).map(escapeHtml).join(", ") + (names.length > 3 ? " +" + (names.length - 3) : "");
    return `<div class="garden-animal">${pixelIcon(crop, "big")}<div class="garden-animal-text"><b>${CROP_NAMES[crop]}</b>
      <div class="small">${names.length ? `<span>Loved by:</span> <span data-no-translate>${shown}</span>` : "Nobody's favorite yet"}</div></div>
      ${mine === crop ? `<span class="stand-mine">${pixelIcon("heart")} <span>Yours</span></span>` : `<button class="craft-button" data-stand-fav="${crop}" ${days ? "disabled" : ""}>Choose</button>`}</div>`;
  });
  return `<p class="small">Pick the crop you love: each bed of it gives <b>${f.yield}</b> instead of ${RULES.garden.crops.wheat.yield}. Swap it for what your neighbors love!</p>${rows.join("")}
    ${days ? `<p class="small">You can change it in ${days} ${days === 1 ? "day" : "days"}.</p>` : ""}`;
}

function friendStandHtml() {
  const crates = friendCrates();
  return `<p class="small">${friendStand.notReady ? "Swapping isn't ready yet." : `You can swap ${swapsLeft()} more today.`}</p>` + (crates.map((crate) => {
    const { give, want } = crateDeal(crate), why = whyCantSwap(crate);
    return `<div class="stand-crate">${dealHtml(want, give)}
      <button class="craft-button" data-stand-swap="${crate.id}" ${why || standBusy ? "disabled" : ""}>${why || "Swap"}</button></div>`;
  }).join("") || `<p>The stand is empty now. Come back later!</p>`);
}

function refreshStandPopup() {
  const el = standPopup();
  if (!el || el.hidden) return;
  const theirs = currentScene === "friendGarden" ? visitedHouse() : null;
  if (!standOpen() || !(theirs || currentScene === "garden")) return closeStandPopup();   // you walked away
  const tab = (id, name) => `<button class="tab ${standView.tab === id ? "chosen" : ""}" data-stand-tab="${id}">${name}</button>`;
  const html = `<div class="popup-top"><b class="popup-title">${theirs ? `<span data-no-translate>${escapeHtml(theirs.name)}${botTag(theirs)}</span>` : "Farm stand"}</b><button id="stand-close" class="gift-close" title="Close">✕</button></div>`
    + (theirs ? friendStandHtml() : `<div class="garden-tabs">${tab("stand", "My stand")}${tab("favorite", "Favorite crop")}</div>`
      + (standView.tab === "favorite" ? favoriteHtml() : standView.filling ? fillCrateHtml() : myCratesHtml()));
  if (el.lastHtml === html) return;
  el.lastHtml = html;
  el.innerHTML = html;
}

// main.js calls this once
function setupStand() {
  standPopup().addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const d = button.dataset;
    if (button.id === "stand-close") return closeStandPopup();
    if (d.standCollect) return collectCrate(Number(d.standCollect));
    if (d.standBack) return takeCrateBack(Number(d.standBack));
    if (d.standSwap) return swapCrate(Number(d.standSwap));
    if (d.standFav) return chooseFavorite(d.standFav);
    if (d.standTab) Object.assign(standView, { tab: d.standTab, filling: false });
    if (d.standFill !== undefined) Object.assign(standView, { filling: true, give: null, want: null });
    if (d.standCancel !== undefined) standView.filling = false;
    if (d.standGive) Object.assign(standView, { give: d.standGive, want: standView.want === d.standGive ? null : standView.want });
    if (d.standWant) standView.want = d.standWant;
    if (d.standSize && putCrate(standView.give, standView.want, Number(d.standSize))) { standView.filling = false; playSound("good"); }
    refreshStandPopup();
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeStandPopup(); });
}

// ---------------------------------------------------------
// Drawing it in the garden (garden-life.js standingThings). Its crates show what's really inside.
// ---------------------------------------------------------
let standPic = null;
function standPicture() {
  standPic = standPic || makePicture(152, 144, (p) => {   // sprites-furniture-farm.js: the straw and the basket weave
    for (const x of [10, 134]) farmStraw(p, x, 26, 8, 110, x, "#cf9f3a");                                   // two posts
    for (let i = 0; i < 26; i++) {                                                                          // the striped roof
      const wider = Math.round(i / 6);
      for (let x = Math.max(0, 4 - wider); x < Math.min(152, 148 + wider); x++) p.px(x, 6 + i, Math.floor((x + 4) / 12) % 2 ? "#f4f1ea" : "#d8434a");
    }
    for (let x = 0; x < 152; x += 12) p.ellipse(x + 6, 32, 6, 5, (x / 12) % 2 ? "#f4f1ea" : "#c9363e");
    farmWeave(p, 6, 88, 140, 48, "#c9995f");                                                                // the counter
    p.rect(2, 82, 148, 7, "#e3bd5c");
    p.rect(2, 82, 148, 2, "#f8e3a0");
    p.rect(50, 98, 52, 24, "#fffaf0");                                                                      // its little sign
    farmApple(p, 64, 110, 7);
    farmCarrot(p, 80, 104, 14, 8);
    farmStrawberry(p, 93, 110, 5);
    for (const x of [14, 58, 102]) { farmWeave(p, x, 70, 36, 13, "#b98350"); p.rect(x - 1, 68, 38, 3, "#e0b27c"); }   // three crates
    p.outline(-0.5);
    p.under(() => p.ellipse(76, 138, 64, 4, "rgba(30,40,20,.28)"));
  });
  return standPic;
}

function drawStand(crates) {
  const { x, y, w, h } = STAND_PLACE, left = x - w / 2, top = y - h + 2;
  putPicture(standPicture(), left, top, w, h);            // garden-life.js
  crates.forEach((crate, i) => {
    const url = iconPicture(crate.by ? crate.want : crate.give);
    for (const [dx, dy] of [[4, -4], [0, 0], [8, 0]]) putPicture(url, left + 6 + i * 22 + dx, top + 24 + dy, 11, 11);
  });
}
