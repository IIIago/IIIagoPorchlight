// =========================================================
// THE COLLECTION (fun pass F5, 2026-12-11)
// Everything you can collect, in one book (the Collection app):
//   Room  -> every furniture (30), crafted or bought at least once
//   Yard  -> every yard decoration (15)
//   Pets  -> every coat of every species (50): adopt to collect them
//   Finds -> RARE FINDS from trips (18: a common, a rare and a legendary
//            one per place) and TRIP STORIES you've lived (16)
// Things you don't have yet show as a dark silhouette with a hint on
// where to get them. Rewards: milestones for the whole book (10%, 25%,
// 50%, 75%, 100%) and one for each category you finish. You CLAIM them
// in the app (a nice moment). 100% = the "Master collector" title.
//
// Once you get something it stays in your collection forever, even if
// you sell the furniture or a pet leaves. The game checks what you own
// every second (collectionTick), so nothing is ever missed.
//
// Saved: state.collection = { furniture: [], decor: [], pets: ["dog:golden"],
//   finds: [], stories: [], claimed: ["25", "pets"], findLuck: 3 }
// SECURITY NOTE: the browser keeps the collection (a save can be edited, so
// only real ids are kept). Rewards are claimed once. Later: on the server.
// =========================================================

// All the categories, each with its entries: { id, name, picture(), hint, section }
// (made once, the first time they're needed)
let collectionCatalog = null;
function catalog() {
  if (collectionCatalog) return collectionCatalog;
  const recipes = RULES.crafting.recipes;
  const placeName = (traitId) => thePlace(traitId);   // blueprints.js: "the pier"
  const furniture = Object.entries(recipes).map(([id, r]) => ({
    id, name: r.name, section: r.section, picture: () => furnitureThumb(id),
    hint: r.event ? eventItemHint(id, r.event)   // seasons.js: "🎃 Halloween (Oct 17 – Nov 2): Quests › Events"
      : blueprintPlace(id) ? "Blueprint from " + placeName(blueprintPlace(id)) + ", then craft it"   // blueprints.js
      : r.harvest ? "Craft it with your back garden's harvest"
      : r.trait ? "Craft it: " + getTrait(r.trait).name + " Lv " + r.level : "Craft it (no level needed)",
  }));
  const decor = Object.entries(RULES.decorations.items).map(([id, d]) => ({
    id, name: d.name, section: d.section, picture: () => furnitureThumb(id), hint: d.event ? eventItemHint(id, d.event) : "Craft › Yard",
  }));
  const pets = Object.keys(RULES.pets.species).flatMap((species) => getPetCoats(species).map((coat) => ({
    id: species + ":" + coat.id, name: coat.name, section: RULES.pets.species[species].pen, rarity: coat.rarity,
    picture: () => `<span class="thumb"><img src="${petPicture(species, coat)}" alt=""></span>`,
    hint: "Adopt a " + RULES.pets.species[species].name.toLowerCase() + " (" + RULES.pets.rarities[coat.rarity].name + ")",
  })));
  const finds = Object.entries(RULES.finds.items).flatMap(([place, items]) => items.map(([id, name, rarity]) => ({
    id, name, rarity, section: RULES.gathering.places[place].icon + " " + RULES.gathering.places[place].place,
    picture: () => `<span class="thumb">${pixelIcon("find_" + id, "big")}</span>`,
    hint: "A " + rarity + " find on trips to " + placeName(place),
  })));
  const stories = RULES.trips.events.map((event) => ({
    // The story's sentence, without its end mark ("...won't stop!" + "!" read "!!" in the playtest)
    id: event.id, name: event.text.replace(/[.!?]+$/, ""), section: "📜 Trip stories",
    // The picture: the place's special material (oak for the lumber yard...), a map or a paw
    picture: () => `<span class="thumb">${pixelIcon(event.where === "any" ? "map" : event.where === "pet" ? "pets" : RULES.special.materials[event.where].id, "big")}</span>`,
    hint: event.where === "any" ? "Happens on any trip" : event.where === "pet" ? "Happens on a walk with a pet"
      : "Happens on trips to " + placeName(event.where),
  }));
  collectionCatalog = {
    furniture: { name: "Room furniture", entries: furniture },
    decor:     { name: "Yard decorations", entries: decor },
    pets:      { name: "Pet coats", entries: pets },
    finds:     { name: "Rare finds", entries: finds },
    stories:   { name: "Trip stories", entries: stories },
  };
  return collectionCatalog;
}

// How much you've found: { found, total, percent }
function collectionProgress(categoryId = null) {
  const ids = categoryId ? [categoryId] : Object.keys(catalog());
  let found = 0, total = 0;
  for (const id of ids) {
    found += state.collection[id].length;
    total += catalog()[id].entries.length;
  }
  return { found, total, percent: Math.floor((found / total) * 100) };
}

// Adds things to the collection. Returns the ones that are new.
function collect(categoryId, ids) {
  const list = state.collection[categoryId];
  const real = catalog()[categoryId].entries.map((e) => e.id);
  const fresh = ids.filter((id, i) => real.includes(id) && !list.includes(id) && ids.indexOf(id) === i);
  list.push(...fresh);
  return fresh;
}

// What you own right now, per category
function ownedNow() {
  return {
    furniture: allRoomObjects().map((o) => o.type),                    // house.js: every room
    decor: state.yard.objects.map((o) => o.type),
    pets: state.pets.map((pet) => pet.species + ":" + pet.coat),
    stories: state.tripEvent ? [state.tripEvent.id] : [],
  };
}

// Every second: anything new? (quiet = no notifications: used on load)
function collectionTick(quiet = false) {
  const now = ownedNow();
  const fresh = [];
  for (const [categoryId, ids] of Object.entries(now)) {
    for (const id of collect(categoryId, ids)) fresh.push(catalog()[categoryId].entries.find((e) => e.id === id));
  }
  if (!fresh.length) return;
  saveState();
  if (quiet) return;
  for (const entry of fresh) notify("📖 New in your collection: " + entry.name + "!");
  playSound("ding");
  updateCollectionBadge();
}

// ---------------------------------------------------------
// Rare finds on trips (activities.js calls this when a trip ends)
// ---------------------------------------------------------
// Rolls for a find. Returns text for the report (and adds a note), or "".
// SECURITY NOTE: the roll is in the browser (refresh or edit the save to cheat).
// Before finds can be traded, the server rolls.
function rollRareFind(activity, report) {
  const items = RULES.finds.items[activity.trait];
  if (!items) return "";
  const c = state.collection;
  const chance = getFindChance(getLevel(state.traits[activity.trait]), activity.hours) * (1 + foodEffect(activity, "luck"));   // + food.js: chowder
  const pity = c.findLuck + 1 >= RULES.finds.pityTrips;
  if (!pity && Math.random() >= chance) {
    c.findLuck++;
    saveState();
    return "";
  }
  c.findLuck = 0;
  const rarity = pickFindRarity(Math.random());
  const [id, name] = items.find((item) => item[2] === rarity);
  let text;
  if (collect("finds", [id]).length) {
    text = "✨ You found something for your Collection: " + name + " (" + rarity + " find)!";
    playSound(rarity === "legendary" ? "levelup" : "perfect");
  } else {
    const gold = RULES.finds.duplicateGold[rarity];
    addGold(gold);
    text = "✨ Another " + name + "! You already have one: sold for " + gold + " gold.";
  }
  saveState();
  report.notes.push({ picture: pixelIcon("find_" + id, "big"), text });
  devLog("Rare find: " + id + " (" + rarity + ")" + (pity ? " [pity]" : ""));
  return " " + text;
}

// ---------------------------------------------------------
// Rewards: claim them in the app
// ---------------------------------------------------------
// The rewards you reached and haven't claimed: [{ key, title, gold, specials }]
function claimableRewards() {
  const c = state.collection;
  const list = [];
  const total = collectionProgress();
  for (const m of RULES.collection.milestones) {
    const key = String(m.percent);
    if (total.percent >= m.percent && !c.claimed.includes(key)) list.push({ key, title: "You found " + m.percent + "% of the collection", gold: m.gold, specials: m.specials });
  }
  for (const [id, category] of Object.entries(catalog())) {
    const p = collectionProgress(id);
    if (p.found === p.total && !c.claimed.includes(id)) list.push({ key: id, title: "All " + category.name.toLowerCase(), ...RULES.collection.categoryReward });
  }
  return list;
}

// SECURITY: check again that the reward is really reached and not claimed yet
function claimReward(key) {
  const reward = claimableRewards().find((r) => r.key === key);
  if (!reward) return;
  track("collection:claim");   // metrics.js
  state.collection.claimed.push(key);
  addGold(reward.gold);
  const got = {};
  const specials = Object.values(RULES.special.materials);
  for (let i = 0; i < reward.specials; i++) {
    const m = pickRandom(specials);
    got[m.id] = (got[m.id] || 0) + 1;
    addResource(m.id, 1);
  }
  saveState();
  updateHud();
  const extras = Object.entries(got).map(([id, n]) => n + " " + thingName(id)).join(", ");
  const master = key === "100";
  showReport({ title: master ? "🏆 " + RULES.collection.title + "!" : "📖 Collection reward!", gains: [], sound: "levelup",
    notes: [{ text: reward.title + ": +" + reward.gold + " gold" + (extras ? ", " + extras : "") + "." },
      { text: "🏠 +" + RULES.home.collectionComfort + " comfort: a collector's home feels special." }] });
  updateComfortChip();   // home.js: the Home score went up
  notify("📖 Collection reward (" + reward.title + "): +" + reward.gold + " gold" + (extras ? ", " + extras : "") + ".");
  updateCollectionBadge();
}

// The app's red number: rewards waiting to be claimed
function updateCollectionBadge() {
  const icon = document.querySelector('.app-icon[data-app="collection"] .badge');
  if (!icon) return;
  const n = claimableRewards().length;
  icon.textContent = n;
  icon.hidden = n === 0;
}

// ---------------------------------------------------------
// The Collection app (4 tabs: Room, Yard, Pets, Finds)
// ---------------------------------------------------------
function drawCollectionHeader() {
  const total = collectionProgress();
  const next = RULES.collection.milestones.find((m) => !state.collection.claimed.includes(String(m.percent)) && total.percent < m.percent);
  const rewards = claimableRewards().map((r) => `
    <div class="collection-claim"><span>🎁 <b>${r.title}</b><br>+${r.gold} gold${r.specials ? " + " + r.specials + " special" : ""}</span>
      <button class="craft-button" data-claim="${r.key}">Claim!</button></div>`).join("");
  return `
    <div class="collection-total">
      <b>📖 ${total.found} / ${total.total}</b> <span class="small">(${total.percent}%)</span>
      ${state.collection.claimed.includes("100") ? `<span class="talk-kind">🏆 ${RULES.collection.title}</span>` : ""}
      <div class="progress"><div style="width: ${total.percent}%"></div></div>
      ${next ? `<div class="small">Next reward at ${next.percent}%: +${next.gold} gold${next.specials ? " and " + next.specials + " special materials" : ""}</div>` : ""}
    </div>
    ${rewards}`;
}

// One category: its progress and its entries, grouped by section
function drawCollectionCategory(categoryId) {
  const category = catalog()[categoryId];
  const owned = state.collection[categoryId];
  const p = collectionProgress(categoryId);
  const sections = [...new Set(category.entries.map((e) => e.section))];
  const html = sections.map((section) => {
    const cells = category.entries.filter((e) => e.section === section).map((e) => {
      const have = owned.includes(e.id);
      const rarity = e.rarity ? `rarity-${e.rarity}` : "";
      // Stories: the text is the "name", so a found story shows its first words
      const name = have ? (categoryId === "stories" ? tr(e.name).split(" ").slice(0, 6).join(" ") + "..." : e.name) : "???";
      // Furniture and yard things: tap to see it where it's made (Craft, or the event)
      const go = categoryId === "furniture" || categoryId === "decor" ? `data-collection-go="${categoryId}:${e.id}"` : "";
      return `
        <div class="collection-cell ${have ? "have" : "missing"} ${rarity} ${go ? "goable" : ""}" ${go} title="${escapeHtml(have ? e.name : e.hint)}">
          ${e.picture()}
          <span class="collection-name">${escapeHtml(name)}</span>
          ${have ? "" : `<span class="collection-hint">${escapeHtml(e.hint)}</span>`}
        </div>`;
    }).join("");
    const inSection = category.entries.filter((e) => e.section === section);
    const got = inSection.filter((e) => owned.includes(e.id)).length;
    return `<h3>${escapeHtml(section)} <span class="small">${got} / ${inSection.length}</span></h3><div class="collection-grid">${cells}</div>`;
  }).join("");
  return `<p class="small"><b>${category.name}: ${p.found} / ${p.total}</b>${p.found === p.total ? " ✅" : ""}</p>${html}`;
}

const drawCollectionRoom = () => drawCollectionHeader() + drawCollectionCategory("furniture");
const drawCollectionYard = () => drawCollectionHeader() + drawCollectionCategory("decor");
const drawCollectionPets = () => drawCollectionHeader() + drawCollectionCategory("pets");
const drawCollectionFinds = () => drawCollectionHeader() + drawCollectionCategory("finds") + drawCollectionCategory("stories");

function collectionClick(event) {
  const claim = event.target.closest("[data-claim]");
  if (claim) { claimReward(claim.dataset.claim); refreshPhone(); }
  const go = event.target.closest("[data-collection-go]");
  if (go) showInCraft(...go.dataset.collectionGo.split(":"));
}

// Tap a furniture or yard thing in the Collection (2026-12-18): see it where it's made, even when
// you can't make it yet. Craft shows its picture, its cost and what it needs (skill level, a
// blueprint...), so a "???" becomes a goal. A holiday item opens Quests › Events instead.
function showInCraft(categoryId, id) {
  const room = categoryId === "furniture";
  const item = room ? RULES.crafting.recipes[id] : RULES.decorations.items[id];
  if (!item) return;
  playSound("click");
  if (item.event === "street") return openAppTab("quests", "weekly");   // weekly-goal.js: a weekly prize
  if (item.event) return openAppTab("quests", "events");   // phone.js (it says if Events is still locked)
  if (item.harvest && !isUnlocked("garden")) return showLocked("garden");   // unlocks.js: Farmhouse furniture needs the back garden
  if (room) craftFilter = "all";                          // phone.js: a filter could hide it
  openAppTab("craft", room ? "room" : "yard", item.section);
  // Scroll to it and make it glow for a moment
  requestAnimationFrame(() => {
    const card = document.querySelector(`#phone-screen [data-recipe="${id}"]`);
    if (!card) return;
    card.scrollIntoView({ block: "center" });
    card.classList.add("recipe-glow");
    setTimeout(() => card.classList.remove("recipe-glow"), 2000);
  });
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real ids, once each.
function setupCollection() {
  const saved = state.collection && typeof state.collection === "object" ? state.collection : {};
  const clean = {};
  for (const [id, category] of Object.entries(catalog())) {
    const real = category.entries.map((e) => e.id);
    clean[id] = Array.isArray(saved[id]) ? saved[id].filter((x, i, all) => real.includes(x) && all.indexOf(x) === i) : [];
  }
  const keys = [...RULES.collection.milestones.map((m) => String(m.percent)), ...Object.keys(catalog())];
  clean.claimed = Array.isArray(saved.claimed) ? saved.claimed.filter((k, i, all) => keys.includes(k) && all.indexOf(k) === i) : [];
  clean.findLuck = Number.isInteger(saved.findLuck) && saved.findLuck >= 0 ? Math.min(saved.findLuck, RULES.finds.pityTrips) : 0;
  state.collection = clean;
  collectionTick(true);   // what you already have counts (old saves too), quietly
  saveState();
}
