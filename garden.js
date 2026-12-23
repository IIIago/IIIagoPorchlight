// =========================================================
// THE BACK GARDEN (2026-12-19): the little farm behind your house.
// Plant, water, harvest; feed the animals and collect what they make; pick apples.
// It opens at level 7 (RULES.unlocks): through the gate in your yard, or the house plan.
//
// Three files:
//   garden.js         -> THIS ONE: what grows, when it's ready, what you get (no drawing here)
//   garden-scene.js   -> the scene: the pictures that move, walking, tapping, the little bubble
//   garden-friends.js -> other people's gardens: visits, watering for each other (the server)
// The numbers (times, prices, yields) are in RULES.garden and the maths in game-rules.js.
//
// The idea that keeps it simple: every bed only knows WHEN IT IS READY. Water, rain, a friend,
// fertilizer, more of the same crop... each one just moves that moment closer. Nothing has to run
// while the game is closed.
//
// Cozy rules: nothing dies, nobody steals, no sick animals. A ready bed waits for you forever.
//
// Saved: state.garden = {
//   openDay,                       the day it opened (quests.js: requests for garden things start the day after)
//   beds: [12 × { own, crop, planted, ready, id, same, water, fert, help, told }],
//   animals: { hens: { own, ready }, ducks, pig, cow },     ready: null = hungry, else when the gift is done
//   trees: [day, day],             the day you last picked each apple tree
//   npc: { day, beds: { n1: [...] } },   the made-up neighbors' beds you watered today
//   helpDay                        the last day a made-up neighbor watered for you
//   fill }                         plant every empty bed at once?
//
// SECURITY: the save can be edited, so setupGarden() rebuilds it from scratch with only real
// crops and sane times, and every action checks its rules again. (Like the rest of the game's
// save, gold and goods are the player's own until those rules move to the server.)
// =========================================================

const GARDEN_CROPS = Object.keys(RULES.garden.crops);
const GARDEN_ANIMALS = Object.keys(RULES.garden.animals);
const CROP_NAMES = { carrots: "Carrots", wheat: "Wheat", strawberries: "Strawberries", sunflowers: "Sunflowers", pumpkins: "Pumpkins" };
const APPLE_TREES = 2;

const emptyBed = (own = false) => ({ own, crop: null, planted: 0, ready: 0, id: 0, same: 0, water: false, fert: false, help: null, told: false });

// The first time: 6 beds, and two of them ready to harvest (something nice to do right away)
function newGarden() {
  const now = Date.now(), g = RULES.garden;
  const garden = {
    openDay: questDay(),   // quests.js
    beds: Array.from({ length: g.beds }, (_, i) => emptyBed(i < g.startBeds)),
    animals: Object.fromEntries(GARDEN_ANIMALS.map((id) => [id, { own: !g.animals[id].cost, ready: null }])),
    trees: Array(APPLE_TREES).fill(null),
    npc: { day: null, beds: {} },
    helpDay: null,
    fill: false,
    fav: null,               // farm-stand.js: your favorite crop
    stand: emptyStand(),     // farm-stand.js: the crates on your farm stand
  };
  ["carrots", "wheat"].forEach((crop, i) => Object.assign(garden.beds[i], { crop, planted: now - getGrowMs(crop, 0), ready: now, id: bedId(now) + i, water: true, told: true }));
  return garden;
}

// A planting's number (seconds, in the SERVER's clock): the server uses it to know which planting a
// friend watered, so one planting is never watered twice (supabase/24-back-garden.sql)
const bedId = (time) => Math.round((time + online.clockOffset) / 1000);

// Is the garden really there? (open, and made)
const gardenOpen = () => isUnlocked("garden") && !!state.garden;

// main.js calls this once: the save rebuilt, piece by piece
function setupGarden() {
  const raw = state.garden;
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) state.garden = null;
  else {
    const fresh = newGarden(), now = Date.now(), list = (value) => (Array.isArray(value) ? value : []);
    const day = (value) => (Number.isInteger(value) && value <= questDay() + 1 ? value : null);
    const garden = { ...fresh, openDay: day(raw.openDay) ?? fresh.openDay, fill: raw.fill === true, helpDay: day(raw.helpDay),
      fav: cleanFavorite(raw.fav), stand: cleanStand(raw.stand) };   // farm-stand.js
    garden.beds = fresh.beds.map((_, i) => cleanBed(list(raw.beds)[i], i, now));
    for (const id of GARDEN_ANIMALS) {
      const old = (raw.animals || {})[id] || {}, rule = RULES.garden.animals[id];
      const longest = now + rule.hours * RULES.secondsPerGameHour * 1000;
      garden.animals[id] = { own: !rule.cost || old.own === true, ready: Number.isFinite(old.ready) ? Math.min(old.ready, longest) : null };
    }
    garden.trees = garden.trees.map((_, i) => day(list(raw.trees)[i]));
    const npc = raw.npc || {};
    if (day(npc.day) !== null && npc.beds && typeof npc.beds === "object") {
      garden.npc.day = npc.day;
      for (const id of Object.keys(npc.beds).slice(0, 40)) if (/^[a-z0-9-]{1,10}$/.test(id)) garden.npc.beds[id] = list(npc.beds[id]).filter((k) => typeof k === "string").slice(0, 12);
    }
    state.garden = garden;
  }
  setupGardenPopup();
  gardenTick();
}

function cleanBed(raw, i, now) {
  const bed = emptyBed(i < RULES.garden.startBeds || (!!raw && raw.own === true));
  if (!raw || !bed.own || !GARDEN_CROPS.includes(raw.crop) || !Number.isFinite(raw.ready) || !Number.isFinite(raw.planted)) return bed;
  const longest = now + getGrowMs(raw.crop, 0);   // never longer than a whole growing time from now
  return { ...bed, crop: raw.crop, planted: Math.min(raw.planted, now), ready: Math.min(raw.ready, longest),
    id: Number.isInteger(raw.id) ? raw.id : bedId(now), same: clampNumber(raw.same, 0, RULES.garden.sameMost, 0),
    water: raw.water === true, fert: raw.fert === true, told: raw.told === true,
    help: typeof raw.help === "string" && checkName(raw.help) === "" ? raw.help : null };
}

// ---------------------------------------------------------
// Looking at a bed
// ---------------------------------------------------------
const bedReady = (bed, now = Date.now()) => !!bed.crop && now >= bed.ready;
const bedGrowing = (bed, now = Date.now()) => !!bed.crop && now < bed.ready;
const bedsOwned = () => state.garden.beds.filter((bed) => bed.own).length;

// How big the plants are: 1 = a sprout, 2 = growing, 3 = ready
function bedAge(bed, now = Date.now()) {
  if (now >= bed.ready) return 3;
  return now - bed.planted < (bed.ready - bed.planted) * 0.45 ? 1 : 2;
}

// Other beds where this crop is growing now
const sameCropBeds = (crop, not, now = Date.now()) => state.garden.beds.filter((bed, i) => i !== not && bed.crop === crop && bedGrowing(bed, now));

// ---------------------------------------------------------
// The beds: plant, water, fertilize, harvest, clear
// Each whyCant... says the reason in words, or "" if you can. The action checks it again.
// ---------------------------------------------------------
function whyCantPlant(i, crop) {
  const bed = state.garden && state.garden.beds[i];
  if (!bed || !bed.own || !GARDEN_CROPS.includes(crop)) return "Not here";
  if (bed.crop) return "Something grows here already";
  const missing = RULES.garden.crops[crop].seed - state.gold;
  return missing > 0 ? "Needs " + missing + " more gold" : "";
}

function plantBed(i, crop) {
  if (whyCantPlant(i, crop) !== "") return false;
  const now = Date.now(), others = sameCropBeds(crop, i, now), most = RULES.garden.sameMost;
  addGold(-RULES.garden.crops[crop].seed);
  const same = Math.min(most, others.length);
  state.garden.beds[i] = { ...emptyBed(true), crop, planted: now, ready: now + getGrowMs(crop, same, foodNow("grow")), id: bedId(now), same };   // food.js: a Farmhouse breakfast
  // The beds that already grow it get faster too: each has one more neighbor of its kind now
  for (const bed of others) {
    const better = Math.min(most, Math.max(bed.same, sameCropBeds(crop, state.garden.beds.indexOf(bed), now).length));
    if (better <= bed.same) continue;
    bed.ready = Math.round(now + (bed.ready - now) * (getSameCropSpeed(bed.same) / getSameCropSpeed(better)));
    bed.same = better;
  }
  rainOnBeds(now);   // planted in the rain? It's wet already
  track("garden:plant");   // metrics.js
  gardenChanged();
  return true;
}

const whyCantWater = (i) => {
  const bed = state.garden && state.garden.beds[i];
  return !bed || !bedGrowing(bed) ? "Nothing is growing here" : bed.water ? "It's watered already" : "";
};

function waterBed(i) {
  if (whyCantWater(i) !== "") return false;
  const bed = state.garden.beds[i];
  bed.water = true;
  bed.ready = getSoonerReady(Date.now(), bed.ready, RULES.garden.water);
  track("garden:water");
  gardenChanged();
  return true;
}

const whyCantFertilize = (i) => {
  const bed = state.garden && state.garden.beds[i];
  if (!bed || !bedGrowing(bed)) return "Nothing is growing here";
  if (bed.fert) return "It has fertilizer already";
  return state.resources.fertilizer > 0 ? "" : "The pig makes fertilizer";
};

function fertilizeBed(i) {
  if (whyCantFertilize(i) !== "") return false;
  const bed = state.garden.beds[i];
  addResource("fertilizer", -1);
  bed.fert = true;
  bed.ready = getSoonerReady(Date.now(), bed.ready, RULES.garden.fertilizer);
  track("garden:fertilizer");
  gardenChanged();
  return true;
}

// Returns [crop, how many], or null
function harvestBed(i) {
  const bed = state.garden && state.garden.beds[i];
  if (!bed || !bedReady(bed)) return null;
  const crop = bed.crop, rule = RULES.garden.crops[crop], amount = getBedYield(crop, favoriteCrop());   // farm-stand.js
  state.garden.beds[i] = emptyBed(true);
  addResource(crop, amount);
  addTraitXp("farming", rule.hours * RULES.garden.xpPerHour);   // state.js: Urban farming
  noteDaily("harvest");   // daily.js
  track("garden:harvest");
  gardenChanged();
  return [crop, amount];
}

function whyCantClear(i) {
  const bed = state.garden && state.garden.beds[i];
  if (!bed || bed.own) return "Nothing to clear";
  return whatIsMissing(getClearCost(bedsOwned()));   // crafting.js
}

function clearBed(i) {
  if (whyCantClear(i) !== "") return false;
  payCost(getClearCost(bedsOwned()));   // crafting.js
  state.garden.beds[i] = emptyBed(true);
  track("garden:clear");
  gardenChanged();
  return true;
}

// ---------------------------------------------------------
// The animals and the apple trees
// ---------------------------------------------------------
// "hungry", "making" (something), "gift" (ready to collect), or null = not yours yet
function animalMood(id) {
  const animal = state.garden.animals[id];
  if (!animal.own) return null;
  return animal.ready === null ? "hungry" : Date.now() < animal.ready ? "making" : "gift";
}
const animalFood = (id) => Object.entries(RULES.garden.animals[id].eats)[0];    // ["wheat", 2]
const animalGift = (id) => Object.entries(RULES.garden.animals[id].gives)[0];   // ["eggs", 3]

function whyCantFeed(id) {
  if (!state.garden || !GARDEN_ANIMALS.includes(id) || animalMood(id) !== "hungry") return "Not hungry now";
  const [food, amount] = animalFood(id), missing = amount - state.resources[food];
  return missing > 0 ? "Needs " + missing + " more " + food : "";
}

function feedAnimal(id) {
  if (whyCantFeed(id) !== "") return false;
  const [food, amount] = animalFood(id);
  addResource(food, -amount);
  state.garden.animals[id].ready = Date.now() + RULES.garden.animals[id].hours * RULES.secondsPerGameHour * 1000;
  track("garden:feed");
  gardenChanged();
  return true;
}

function collectAnimal(id) {
  if (!state.garden || !GARDEN_ANIMALS.includes(id) || animalMood(id) !== "gift") return null;
  const [gift, amount] = animalGift(id);
  state.garden.animals[id].ready = null;
  addResource(gift, amount);
  addTraitXp("farming", RULES.garden.animals[id].hours * RULES.garden.xpPerHour);
  track("garden:collect");
  gardenChanged();
  return [gift, amount];
}

function whyCantBuyAnimal(id) {
  if (!state.garden || !GARDEN_ANIMALS.includes(id) || state.garden.animals[id].own) return "Already yours";
  return whatIsMissing(RULES.garden.animals[id].cost);
}

function buyAnimal(id) {
  if (whyCantBuyAnimal(id) !== "") return false;
  payCost(RULES.garden.animals[id].cost);
  state.garden.animals[id] = { own: true, ready: null };
  track("garden:animal");
  gardenChanged();
  return true;
}

// Each apple tree gives fruit once a day, in every season
const treePicked = (i) => state.garden.trees[i] === questDay();
function pickTree(i) {
  if (!state.garden || !(i >= 0 && i < APPLE_TREES) || treePicked(i)) return null;
  state.garden.trees[i] = questDay();
  addResource("apples", RULES.garden.apples);
  track("garden:apples");
  gardenChanged();
  return ["apples", RULES.garden.apples];
}

// After every action: save, and the numbers on the screen
function gardenChanged() {
  saveState();
  updateHud();
  drawGardenBadge();
}

// ---------------------------------------------------------
// Help while you're not looking: the rain, a neighbor
// ---------------------------------------------------------
// Was it raining (or snowing) while this grew? The weather follows the clock (weather.js), so we can
// look back, also at the hours when the game was closed.
function rainOnBeds(now = Date.now()) {
  const periodMs = RULES.weather.hours * RULES.secondsPerGameHour * 1000, current = Math.floor(now / periodMs);
  let changed = false;
  for (const bed of state.garden.beds) {
    if (!bed.crop || bed.water) continue;
    const end = Math.min(now, bed.ready);
    for (let p = Math.floor(bed.planted / periodMs); p * periodMs <= end; p++) {
      const rainy = (p === current ? currentWeather() : weatherForPeriod(p)) === "rainy";
      const at = p === current && devWeather ? now : Math.max(bed.planted, p * periodMs);   // (dev panel: it starts raining now)
      if (!rainy || at >= bed.ready) continue;
      bed.water = true;
      bed.ready = getSoonerReady(at, bed.ready, RULES.garden.water);
      changed = true;
      break;
    }
  }
  return changed;
}

// Once a day, a made-up neighbor who likes you waters 2 of your beds (like friends do: friendWater)
function neighborWaters() {
  const today = questDay(), garden = state.garden;
  if (garden.helpDay === today || questHoursIntoDay() < 3) return;
  const friends = streetNeighbors().filter((p) => friendshipLevel(p.id) >= 2);   // neighbors.js
  const dry = garden.beds.filter((bed) => bedGrowing(bed) && !bed.help).slice(0, 2);
  if (!friends.length || !dry.length || Math.random() > 0.02) return;             // (some minutes later, not at once)
  const friend = pickRandom(friends);
  for (const bed of dry) helpBed(bed, friend.name, Date.now());
  garden.helpDay = today;
  saveState();
  sayWhoWatered(friend.name, dry.length);
}

// Someone watered this bed at the moment "at" (garden-friends.js too)
function helpBed(bed, name, at) {
  if (!bed.crop || bed.help) return false;
  bed.help = name;
  bed.ready = getSoonerReady(Math.max(at, bed.planted), bed.ready, RULES.garden.friendWater);
  return true;
}

function sayWhoWatered(name, beds) {
  const text = name + " watered " + (beds === 1 ? "a bed" : beds + " beds") + " in your garden!";
  notify("💧 " + text);
  smallToasts.push({ icon: "carrots", text, open: goToGarden });   // street-social.js
}

// Every second (main.js)
function gardenTick() {
  if (!isUnlocked("garden")) return;
  if (!state.garden) { state.garden = newGarden(); saveState(); }
  const garden = state.garden;
  if (garden.npc.day !== questDay()) garden.npc = { day: questDay(), beds: {} };
  if (rainOnBeds()) saveState();
  neighborWaters();
  // Something is ready: say it ONCE, quietly, until you harvest it (not for every bed)
  const fresh = garden.beds.filter((bed) => bedReady(bed) && !bed.told);
  if (fresh.length) {
    const waiting = garden.beds.some((bed) => bedReady(bed) && bed.told);
    fresh.forEach((bed) => { bed.told = true; });
    if (!waiting && currentScene !== "garden") notify("🥕 Your " + fresh[0].crop + (fresh[0].crop === "wheat" ? " is" : " are") + " ready to harvest in the back garden!");
    saveState();
  }
  if (currentScene === "yard" && !document.querySelector(".garden-gate")) drawMyGardenGate(document.getElementById("room"));   // it opened while you stood there
  drawGardenBadge();
  refreshGardenPopup();
}

// How many things wait for you there (beds to harvest, gifts from the animals, swapped crates)
function gardenWaiting() {
  if (!gardenOpen()) return 0;
  return state.garden.beds.filter((bed) => bedReady(bed)).length + GARDEN_ANIMALS.filter((id) => animalMood(id) === "gift").length
    + cratesToCollect();   // farm-stand.js
}

// ---------------------------------------------------------
// The way in: the gate in your yard (and in a friend's), and the house plan's button
// ---------------------------------------------------------
const GARDEN_GATE = { x: 18, y: 178, w: 56, h: 68 };   // on the left of the lawn, by the back fence

// scenes.js: yard and visit. onClick goes to that garden.
function drawGardenGate(roomEl, title, onClick) {
  const gate = document.createElement("button");
  gate.className = "scene-extra garden-gate";
  gate.style.cssText = `left:${worldX(GARDEN_GATE.x)};top:${worldY(GARDEN_GATE.y)};width:${worldX(GARDEN_GATE.w)};height:${worldY(GARDEN_GATE.h)};z-index:${GARDEN_GATE.y + GARDEN_GATE.h}`;
  gate.style.backgroundImage = "url(" + GARDEN_ART.gate(currentSeason()) + ")";
  gate.title = title;
  gate.setAttribute("aria-label", title);
  gate.addEventListener("click", () => { if (!editingLayout) onClick(); });
  roomEl.appendChild(gate);
}

function drawMyGardenGate(roomEl) {
  if (!gardenOpen()) return;
  drawGardenGate(roomEl, "Back garden", goToGarden);
  drawGardenBadge();
}

// The small bubble over the gate: something is ready
function drawGardenBadge() {
  const gate = currentScene === "yard" ? document.querySelector(".garden-gate") : null;
  if (!gate) return;
  const html = isNewUnlock("garden") || isNewUnlock("stand") ? `<span class="garden-new">NEW</span>` : gardenWaiting() ? `<span class="garden-waiting">${pixelIcon("carrots")}</span>` : "";
  if (gate.lastHtml !== html) { gate.lastHtml = html; gate.innerHTML = html; }
}

function goToGarden() {
  if (!isUnlocked("garden")) return showMessage("🔒 The back garden opens at level " + getUnlock("garden").level + ".");
  gardenTick();
  closePhoneIfOpen();   // phone.js
  enterScene("garden");
  markUnlockSeen("garden");   // unlocks.js
  track("garden:open");
}

// ---------------------------------------------------------
// The window: animals to bring home, and how it all works (tap the barn or the scarecrow)
// ---------------------------------------------------------
let gardenPopupTab = "animals";
const gardenPopup = () => document.getElementById("garden-popup");

function openGardenPopup(tab = "animals") {
  gardenPopupTab = tab;
  gardenPopup().hidden = false;
  if (tab === "how") { gs.wave.asked = true; localStorage.setItem("porchlight-scarecrow", "1"); }   // he waves less from now on (only on this device)
  gardenPopup().lastHtml = null;
  refreshGardenPopup();
  playSound("pop");
}
const closeGardenPopup = () => { gardenPopup().hidden = true; };

const percent = (share) => Math.round(share * 100) + "%";
function gardenHowHtml() {
  const g = RULES.garden;
  const row = (icon, title, text) => `<div class="garden-how">${pixelIcon(icon, "big")}<div><b>${title}</b><div class="small">${text}</div></div></div>`;
  return row("carrots", "Plant", `Tap an empty bed and pick a seed. One bed gives ${g.crops.carrots.yield}. The same crop in more beds grows ${percent(g.sameBonus)} faster for each, up to ${percent(g.sameBonus * g.sameMost)}.`)
    + row("rainy", "Water", `Once for each planting: ${percent(g.water)} less time left. The rain does it for you. Forgot? It still grows.`)
    + row("heart", "Friends help", `A friend can water your beds too: ${percent(g.friendWater)} less time, and they get a heart. Do the same for them!`)
    + row("fertilizer", "Fertilizer", "The pig makes it. Tap a growing bed to use it: half the time left.")
    + row("eggs", "Animals", "Feed them and come back later: they leave you eggs, milk or fertilizer.")
    + row("apples", "Apple trees", `Each tree gives ${g.apples} apples a day.`)
    + (standOpen() ? row("strawberries", "Farm stand", `Tap it to swap crops with friends and neighbors, and to pick your favorite crop: ${g.favorite.yield} from each bed.`) : "")
    + row("sunflowers", "No hurry", "Nothing dies, nobody gets sick and nobody can take your harvest. It waits for you.");
}

function gardenAnimalsHtml() {
  return GARDEN_ANIMALS.map((id) => {
    const rule = RULES.garden.animals[id], mood = animalMood(id), reason = whyCantBuyAnimal(id);
    const [food, eats] = animalFood(id), [gift, gives] = animalGift(id);
    const now = mood === "hungry" ? "Hungry" : mood === "gift" ? "Has something for you!" : mood === "making" ? "Ready in " + durationText((state.garden.animals[id].ready - Date.now()) / 1000) : "";
    return `<div class="garden-animal">
      <img class="garden-animal-face" src="${id === "ducks" ? GARDEN_ART.living.duck : GARDEN_ART.living[id === "hens" ? "hen" : id].a}" alt="">
      <div class="garden-animal-text"><b>${rule.name}</b>
        <div class="small"><span class="cost">${pixelIcon(food)}${eats}</span> → <span class="cost">${pixelIcon(gift)}${gives}</span> · ${gameHoursText(rule.hours)}</div></div>
      ${mood ? `<span class="small garden-mood">${now}</span>`
        : `<button class="craft-button" data-garden-buy="${id}" ${reason ? `disabled title="${reason}"` : ""}>${costHtml(rule.cost)}</button>`}
    </div>`;
  }).join("");
}

function refreshGardenPopup() {
  const el = gardenPopup();
  if (el.hidden || !state.garden) return;
  const tab = (id, name) => `<button class="tab ${gardenPopupTab === id ? "chosen" : ""}" data-garden-tab="${id}">${name}</button>`;
  const html = `
    <div class="popup-top"><b class="popup-title">Back garden</b><button id="garden-close" class="gift-close" title="Close">✕</button></div>
    <div class="garden-tabs">${tab("animals", "Animals")}${tab("how", "How it works")}</div>
    ${gardenPopupTab === "how" ? gardenHowHtml() : gardenAnimalsHtml()}`;
  if (el.lastHtml === html) return;
  el.lastHtml = html;
  el.innerHTML = html;
}

function setupGardenPopup() {
  gardenPopup().addEventListener("click", (event) => {
    if (event.target.closest("#garden-close")) return closeGardenPopup();
    const tab = event.target.closest("[data-garden-tab]"), buy = event.target.closest("[data-garden-buy]");
    if (tab) { gardenPopupTab = tab.dataset.gardenTab; refreshGardenPopup(); gardenPopup().scrollTop = 0; }
    if (buy && buyAnimal(buy.dataset.gardenBuy)) {
      playSound("coin");
      closeGardenPopup();
      showMessage("🎉 " + RULES.garden.animals[buy.dataset.gardenBuy].name + ": welcome home!");
    }
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeGardenPopup(); });
}
