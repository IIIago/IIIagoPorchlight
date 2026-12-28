// =========================================================
// YOUR HOME WORKS FOR YOU (the heart of the game)
//
//   furniture + decorations + pets  ->  COMFORT  ->  faster PRODUCTION
//                                              \->  SETS give bonuses
//   PRODUCTION fills the STORAGE CRATE in your room while you're away.
//   When the crate is full, production stops: come back and collect!
//
// The numbers are rules (game-rules.js: RULES.home, getHomeReport).
// This file keeps the crate up to date, and draws the My Home app.
//
// The crate fills by TIME: it holds "hours" of production. We save how
// many hours are in it (filledHours) and when we last updated it, so it
// keeps filling while the page is closed (like the activity timers).
//
// SECURITY NOTE: like everything for now, the browser does the math and a
// player could edit the save. Later the SERVER will keep the crate and the clock.
// =========================================================

// The tabs of the My Home app
const HOME_SECTIONS = ["Home", "Furniture", "House", "Sets", "Comfort"];   // House: house.js

// Milliseconds in one game hour
const gameHourMs = () => RULES.secondsPerGameHour * 1000;

// What's in your home right now, as lists of types
function homeReport() {
  return getHomeReport(
    allRoomObjects().map((item) => item.type),   // house.js: the furniture of ALL your rooms
    state.yard.objects.map((item) => item.type),
    state.pets.map((pet) => ({ species: pet.species, bond: getPetBond(pet.walks || 0), rarity: petRarity(pet) })),   // walks make jobs better
    builtRooms().length - 1,                     // the rooms you built (each adds comfort)
    state.collection ? state.collection.claimed.length : 0,   // Collection rewards claimed (collection.js)
  );
}

// A set bonus as a multiplier: homeEffect("gold") -> 1.1 with the Home office.
// health.js (applyHealth) and crafting.js use it.
// Comfort -> the production bonus in %: comfort 40 -> +20% (RULES.home.comfortPerPoint)
function comfortPercent(comfort) {
  return Math.round(comfort * RULES.home.comfortPerPoint * 100);
}

function homeEffect(kind) {
  if (!state) return 1;
  return 1 + (homeReport().effects[kind] || 0);
}

function storageHours() {
  return getStorageHours(state.home.storageLevel) + cityEffect("crateHours");   // city.js: the Bank
}

function crateIsFull() {
  return state.home.filledHours >= storageHours() - 1e-9;
}

// ---------------------------------------------------------
// Filling the crate
// ---------------------------------------------------------

// Adds the production since the last update (also time spent away).
function updateHomeStorage() {
  const home = state.home;
  const now = Date.now();
  const hours = (now - home.lastUpdate) / gameHourMs();
  home.lastUpdate = now;
  if (hours <= 0) return;   // (the computer clock went back: just start again from now)

  const room = storageHours() - home.filledHours;   // hours that still fit
  const fill = Math.min(hours, room);
  if (fill <= 0) return;                            // full: production is stopped
  home.filledHours += fill;
  for (const [res, perHour] of Object.entries(homeReport().perHour)) {
    home.stored[res] = (home.stored[res] || 0) + perHour * fill;
  }
}

// Whole units ready to collect: { gold: 12, herbs: 3 }
function readyToCollect() {
  const ready = {};
  for (const [res, amount] of Object.entries(state.home.stored)) {
    if (Math.floor(amount) > 0) ready[res] = Math.floor(amount);
  }
  return ready;
}

let lastHomeCollect = 0;   // when you last emptied the crate (this session)

// Empties the crate into your gold and resources.
// Leftover fractions (0.4 of a herb) stay for next time.
function collectHome() {
  updateHomeStorage();
  const ready = readyToCollect();
  if (!Object.keys(ready).length) return showMessage("The crate is still empty. Come back a bit later!");
  const before = ownedSnapshot();   // notifications.js: for the report popup
  for (const [res, amount] of Object.entries(ready)) {
    if (res === "gold") addGold(amount);
    else addResource(res, amount);
    state.home.stored[res] -= amount;
  }
  state.home.filledHours = 0;
  noteDaily("collect");           // daily.js
  lastHomeCollect = Date.now();   // tutorial.js: the "Collect" step is done (once is enough)
  saveState();
  updateHud();
  notify("📦 Collected " + haulText(ready) + " from your home!");
  showReport({ title: "📦 Collected from your home", gains: gainsSince(before) });
  devLog("Home collect: " + JSON.stringify(ready));
  refreshHomeViews();
}

// Upgrades the crate to the next level (holds more hours)
function whyCantUpgradeStorage() {
  const next = RULES.home.storage[state.home.storageLevel + 1];
  if (!next) return "Max level";
  for (const [thing, cost] of Object.entries(next.cost)) {
    const missing = cost - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Needs " + missing + " more " + thing;
  }
  return "";
}

function upgradeStorage() {
  if (whyCantUpgradeStorage()) return;   // SECURITY: check again, never trust the button
  updateHomeStorage();                   // count what was made at the old size first
  const next = RULES.home.storage[state.home.storageLevel + 1];
  for (const [thing, cost] of Object.entries(next.cost)) {
    if (thing === "gold") addGold(-cost);
    else addResource(thing, -cost);
  }
  state.home.storageLevel++;
  saveState();
  updateHud();
  notify("📦 Your crate now holds " + next.hours + " hours of production!");
}

// ---------------------------------------------------------
// The crate in your ROOM (the room scene's extras)
// Playtest 2c: "you spend most of your time inside, so put the crate inside, where it's easy
// to click". It sits on the floor next to the bed; move it in edit mode (saved: home.crateSpot).
// ---------------------------------------------------------
const CRATE_SPOT = { x: 128, y: 146 };   // world pixels (top-left): on the floor, right of the bed

// Where the crate is: the spot you dragged it to, or the default one
function crateSpot() {
  return state.home.crateSpot || CRATE_SPOT;
}

// How full, as a word: the picture and the bubble change with it
function crateLevel() {
  const share = state.home.filledHours / storageHours();
  return share >= 1 ? "full" : share >= 0.5 ? "half" : share > 0.05 ? "some" : "empty";
}

function drawHomeCrate(roomEl) {
  const level = crateLevel();
  const el = document.createElement("div");
  el.className = "scene-extra home-crate " + level;
  el.dataset.crate = level;
  placeCrate(el);
  el.style.width = worldX(CRATE_SIZE.w);
  el.style.height = worldY(CRATE_SIZE.h);
  el.style.backgroundImage = "url(" + cratePicture(level) + ")";
  el.title = "Storage crate: click to collect";
  if (level === "full" || level === "half") el.innerHTML = `<span class="crate-bubble">${level === "full" ? "FULL!" : "!"}</span>`;
  el.addEventListener("click", () => {
    if (!editingLayout) collectHome();
  });
  roomEl.appendChild(el);
}

function placeCrate(el) {
  const spot = crateSpot();
  el.style.left = worldX(spot.x);
  el.style.top = worldY(spot.y);
  el.style.zIndex = spot.y + CRATE_SIZE.h;   // its bottom: lower = in front
}

// Edit mode: drag the crate like furniture (it's not furniture: no ↔, no selling)
let crateDrag = null;   // { el, grabX, grabY } while you drag it

function startCrateDrag(event) {
  const el = event.target.closest(".home-crate");
  if (!el || !editingLayout || currentScene !== "room") return;
  const point = toWorld(event);   // layout.js
  const spot = crateSpot();
  crateDrag = { el, grabX: point.x - spot.x, grabY: point.y - spot.y };
  try { el.setPointerCapture(event.pointerId); } catch { /* (a pointer the browser doesn't know) */ }
  el.classList.add("dragging");
  event.preventDefault();
}

function moveCrateDrag(event) {
  if (!crateDrag) return;
  const point = toWorld(event);
  const snap = (v) => Math.round(v / SNAP) * SNAP;
  state.home.crateSpot = {   // its feet on the floor, inside the room
    x: snap(Math.max(4, Math.min(WORLD.width - 4 - CRATE_SIZE.w, point.x - crateDrag.grabX))),
    y: snap(Math.max(FLOOR_TOP - CRATE_SIZE.h, Math.min(WORLD.height - 2 - CRATE_SIZE.h, point.y - crateDrag.grabY))),
  };
  placeCrate(crateDrag.el);
}

function endCrateDrag() {
  if (!crateDrag) return;
  crateDrag.el.classList.remove("dragging");
  crateDrag = null;
  saveState();
}

// Redraws what shows the crate: the room (if the picture changed) and the phone
function refreshHomeViews() {
  if (currentScene === "room") {
    const el = document.querySelector("#room .home-crate");
    if (!el || el.dataset.crate !== crateLevel()) {
      if (el) el.remove();
      drawHomeCrate(document.getElementById("room"));
    }
  }
  if (openAppId === "myhome") refreshPhone();
}

// Every second (main.js)
let lastComfort = null;
function homeTick() {
  updateHomeStorage();
  refreshHomeViews();
  const comfort = homeReport().comfort;   // furniture, decorations or pets changed?
  if (comfort !== lastComfort) {
    lastComfort = comfort;
    updateComfortChip();
  }
}

// The comfort chip in the HUD. Click it to open the My Home app.
function updateComfortChip() {
  const chip = document.getElementById("comfort");
  if (!chip) return;
  const comfort = homeReport().comfort;
  chip.innerHTML = pixelIcon("myhome") + ` <small>Home</small> ` + comfort;
  chip.title = "How is your home? Comfort " + comfort + " (your home makes +" + comfortPercent(comfort) + "%)."
    + " Furniture, sets, rooms, pets and your yard raise it. Click for My Home.";
}

// ---------------------------------------------------------
// Little helpers for texts
// ---------------------------------------------------------

// "+10% work pay, +30% flowers made"
function setEffectsText(set) {
  const names = { gold: "work pay", xp: "XP", resources: "gathering", craft: "crafting speed" };
  const parts = [];
  for (const [kind, value] of Object.entries(set.effects)) {
    if (kind === "production") {
      for (const [res, extra] of Object.entries(value)) parts.push("+" + Math.round(extra * 100) + "% " + res + " made");
    } else {
      parts.push("+" + Math.round(value * 100) + "% " + names[kind]);
    }
  }
  return parts.join(", ");
}

// "1.5" for per-hour amounts, without long decimals
const shortNumber = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

// What one furniture / decoration gives your home (Craft and Market, BEFORE you pay):
//   1. what it MAKES, big and first (friends' feedback 2026-12-23: "what does the clock produce? I don't know").
//      Most pieces make nothing: it says so too, so you never have to guess
//   2. its comfort   3. the sets it belongs to, each with its bonus
function homeInfoLine(type) {
  const comfort = RULES.home.comfort[type], makes = RULES.home.production[type];
  const making = makes
    ? `<div class="makes-line"><b>Makes every hour:</b> ${Object.entries(makes).map(([res, n]) => `<span class="cost">${pixelIcon(res)}${n} <span>${thingName(res)}</span></span>`).join(" ")}</div>`
    : `<div class="makes-line nothing">Makes no materials. It's for comfort${setsWith(type).length ? " and sets" : ""}.</div>`;
  const sets = setsWith(type).map((set) =>
    `<div class="small home-line">🧩 <span>${set.name}</span> <span>(set)</span>: <span>+${set.comfort} comfort</span>${setEffectsText(set) ? `, <span>${setEffectsText(set)}</span>` : ""}</div>`).join("");
  return `${making}${comfort ? `<div class="small home-line">🛋️ <span>+${comfort} comfort</span></div>` : ""}${sets}`;
}
const setsWith = (type) => Object.values(RULES.home.sets).filter((set) => Object.hasOwn(set.needs, type));

// ---------------------------------------------------------
// The My Home app
// ---------------------------------------------------------
function drawHomeApp() {
  const section = HOME_SECTIONS.includes(appSection) ? appSection : "Home";
  const tabs = HOME_SECTIONS.map((name) => `
    <button class="look-tab ${name === section ? "chosen" : ""}" data-home-tab="${name}">${name}</button>`).join("");
  const report = homeReport();
  const body = section === "Sets" ? drawSetsTab(report) : section === "Comfort" ? drawComfortTab(report)
    : section === "House" ? drawHouseTab() : section === "Furniture" ? drawFurnitureTab(report) : drawHomeTab(report);
  return `<div class="look-tabs app-tabs">${tabs}</div>${body}`;
}

function drawHomeTab(report) {
  const home = state.home;
  const cap = storageHours();
  const share = Math.min(100, (home.filledHours / cap) * 100);
  const secondsToFull = Math.ceil((cap - home.filledHours) * RULES.secondsPerGameHour);
  const ready = readyToCollect();

  const stored = Object.keys(ready).length ? haulHtml(ready) : `<span class="small">Nothing yet</span>`;
  const makes = Object.entries(report.perHour)
    .map(([res, n]) => `<span class="cost" title="${shortNumber(n)} ${thingName(res)} per hour">${pixelIcon(res)}${shortNumber(n)} ${thingName(res)}</span>`).join(" ");

  const next = RULES.home.storage[home.storageLevel + 1];
  const reason = whyCantUpgradeStorage();
  const upgrade = next ? `
    <div class="recipe">
      <b>Bigger crate: holds ${next.hours}h</b> <span class="small">(now ${cap}h)</span>
      <div class="small">${costHtml(next.cost)}</div>
      <button class="craft-button" data-home-upgrade ${reason ? "disabled" : ""}>${reason || "Upgrade"}</button>
    </div>` : `<p class="small">Your crate is the biggest it can be (${cap}h).</p>`;

  return `
    <div class="comfort-hero">
      ${pixelIcon("myhome", "big")}
      <div><b>Comfort ${report.comfort}</b>
        <div class="small">Your home makes <b>+${comfortPercent(report.comfort)}%</b> more. Add furniture, plants, pets and sets!</div></div>
    </div>
    <h3>${pixelIcon("storage")} Storage crate</h3>
    <div class="progress ${share >= 100 ? "full" : ""}"><div style="width: ${share}%"></div></div>
    <p class="small">${share >= 100
      ? "<b class='warn'>Full! Your home stopped making things.</b> Collect to start again."
      : "Full in " + durationText(secondsToFull) + " · holds " + gameHoursText(cap) + " of making"}</p>
    <div class="crate-stuff">${stored}</div>
    <button class="craft-button" data-home-collect ${Object.keys(ready).length ? "" : "disabled"}>Collect</button>
    ${drawMakers()}
    <h3>Your home makes (per hour)</h3>
    <div>${makes}</div>
    <p class="small">(The house itself, furniture that works, garden plants and pets' jobs, × comfort.)</p>
    ${upgrade}`;
}

// One line per set: its pieces (ticked if you have them), its bonus
function drawSetsTab(report) {
  const room = countTypes(allRoomObjects().map((item) => item.type));   // house.js: every room
  const yard = countTypes(state.yard.objects.map((item) => item.type));
  const list = Object.entries(RULES.home.sets).map(([id, set]) => {
    const have = set.where === "yard" ? yard : room;
    const pieces = Object.entries(set.needs);
    const done = pieces.filter(([type, n]) => (have[type] || 0) >= n).length;
    return { id, set, have, pieces, done, complete: report.sets.includes(id) };
  });
  // Complete sets first, then the closest ones
  list.sort((a, b) => (b.complete - a.complete) || (b.done / b.pieces.length - a.done / a.pieces.length));

  const cards = list.map(({ set, have, pieces, done, complete }) => {
    const thumbs = pieces.map(([type, n]) => {
      const owned = (have[type] || 0) >= n;
      const name = (RULES.crafting.recipes[type] || RULES.decorations.items[type]).name;
      // A tap opens it in Craft (collection.js showInCraft), so you can make the one you miss right away
      return `<button class="set-piece ${owned ? "owned" : ""}" data-collection-go="${set.where === "yard" ? "decor" : "furniture"}:${type}" title="${name}${n > 1 ? " × " + n : ""}">
        ${furnitureThumb(type)}${n > 1 ? `<small>×${n}</small>` : ""}</button>`;
    }).join("");
    const bonus = ["+" + set.comfort + " comfort", setEffectsText(set)].filter(Boolean).map((text) => `<span>${text}</span>`).join(", ");
    return `
      <div class="set-card ${complete ? "complete" : ""}">
        <div><b>${complete ? "✅ " : ""}${set.name}</b>
          <span class="small">· ${set.where === "yard" ? "yard" : "room"} · ${done}/${pieces.length}</span></div>
        <div class="set-pieces">${thumbs}</div>
        <div class="small">${bonus}</div>
      </div>`;
  }).join("");
  return `<p class="small">Put all the pieces of a set in your home (or yard) for a bonus: they can be in different rooms.
    One piece can count for several sets. <span>Tap a piece to see it in Craft.</span> <span>Complete:</span> <b>${report.sets.length} / ${list.length}</b></p>${cards}`;
}

function drawComfortTab(report) {
  const p = report.parts;
  // Ideas: the things with the most comfort that you don't have yet
  const have = new Set([...allRoomObjects(), ...state.yard.objects].map((item) => item.type));
  const ideas = Object.entries(RULES.home.comfort)
    .filter(([type]) => !have.has(type))
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([type, points]) => {
      const info = RULES.crafting.recipes[type] || RULES.decorations.items[type];
      const where = RULES.crafting.recipes[type] ? "Craft › Room" : "Craft › Yard";
      return `<div class="idea-row">${furnitureThumb(type)} <span>${info.name} <span class="small">(${where})</span></span> <b>+${points}</b></div>`;
    }).join("");
  return `
    <div class="comfort-hero">${pixelIcon("myhome", "big")}<div><b>Comfort ${report.comfort}</b>
      <div class="small">How is your home? Your home makes +${comfortPercent(report.comfort)}% because of it.</div></div></div>
    <div class="comfort-parts">
      <span>🛋️ Furniture <b>${Math.round(p.room)}</b></span>
      <span>🌷 Yard <b>${Math.round(p.yard)}</b></span>
      <span>🐾 Pets <b>${p.pets}</b></span>
      <span>✅ Sets <b>${p.sets}</b></span>
      <span>🏡 Rooms <b>${p.rooms}</b></span>
      <span>📖 Collection <b>${p.collection}</b></span>
    </div>
    <p class="small">Variety wins: the 1st copy of each thing counts 100%, the 2nd 50%, more copies nothing.
      Each pet adds ${RULES.home.petComfort.common} to ${RULES.home.petComfort.legendary} (rarer coats more), each extra room ${RULES.house.comfortPerRoom},
      each Collection reward you claim ${RULES.home.collectionComfort}.</p>
    <h3>Best new things for comfort</h3>
    ${ideas || "<p class='small'>You have one of everything. Wow!</p>"}`;
}

// ---------------------------------------------------------
// MY FURNITURE (playtest 2b, 2026-12-13): "is there a way to see the furniture
// we own and what each one gives?" Three parts:
//   1. what your home makes per hour, and WHICH things make it
//   2. what NOTHING makes yet, and what would (so you know what to craft)
//   3. every piece you own: its comfort and what it makes
// The numbers come from the same rules as the crate (getHomeReport).
// ---------------------------------------------------------

// The name of a furniture / decoration type (null = not a thing you craft, like the door)
function thingTypeName(type) {
  const info = RULES.crafting.recipes[type] || RULES.decorations.items[type];
  return info ? info.name : null;
}

// Where each resource comes from: { gold: [{ name, base }] } (before comfort and sets)
function homeSources() {
  const h = RULES.home;
  const sources = {};
  const add = (name, makes, times) => {
    for (const [res, amount] of Object.entries(makes)) (sources[res] = sources[res] || []).push({ name, base: amount * times });
  };
  add("Your house", h.production.house, 1);
  const counts = countTypes([...allRoomObjects(), ...state.yard.objects].map((item) => item.type));
  for (const [type, count] of Object.entries(counts)) {
    if (type === "house" || !Object.hasOwn(h.production, type) || !thingTypeName(type)) continue;
    const n = Math.min(count, h.maxCopies);
    add(thingTypeName(type) + (n > 1 ? " ×" + n : ""), h.production[type], n);
  }
  for (const pet of state.pets) {
    add(pet.name + " (" + RULES.pets.species[pet.species].name + ")", h.petProduction[pet.species] || {},
      1 + getPetBond(pet.walks || 0) * RULES.trips.bond.productionPerLevel);
  }
  return sources;
}

function drawFurnitureTab(report) {
  const h = RULES.home;
  const sources = homeSources();
  // 1. What you make, biggest first. Each source's share of the real total (comfort and sets included)
  const made = Object.entries(report.perHour).sort((a, b) => b[1] - a[1]).map(([res, total]) => {
    const list = sources[res] || [];
    const base = list.reduce((sum, src) => sum + src.base, 0) || 1;
    const from = list.sort((a, b) => b.base - a.base)
      .map((src) => `${escapeHtml(src.name)} <b>${shortNumber(total * src.base / base)}</b>`).join(" · ");
    return `<div class="makes-row"><span class="cost">${pixelIcon(res)} <b>${shortNumber(total)}</b>/h ${thingName(res)}</span>
      <div class="small">${from}</div></div>`;
  }).join("");

  // 2. The basic materials nothing at home makes, and up to 3 things that would
  const missing = Object.keys(RULES.startingResources).filter((res) => !report.perHour[res]).map((res) => {
    const makers = Object.entries(h.production).filter(([type, makes]) => type !== "house" && makes[res] && thingTypeName(type))
      .sort((a, b) => b[1][res] - a[1][res]).slice(0, 3)
      .map(([type, makes]) => `${thingTypeName(type)} <span class="small">(${RULES.crafting.recipes[type] ? "Craft › Room" : "Craft › Yard"}, ${makes[res]}/h)</span>`);
    const pets = Object.entries(h.petProduction).filter(([, makes]) => makes[res]).map(([species]) => RULES.pets.species[species].name);
    if (!makers.length && !pets.length) return "";   // only trips bring it
    const parts = [...makers, ...(pets.length ? ["a pet: " + pets.join(", ")] : [])];
    return `<div class="makes-row missing"><span class="cost">${pixelIcon(res)} ${thingName(res)}</span>
      <div class="small">${parts.join(" · ")}</div></div>`;
  }).join("");

  // 3. Every piece you own: comfort (1st copy 100%, 2nd 50%, more 0) and what it makes
  const counts = countTypes([...allRoomObjects(), ...state.yard.objects].map((item) => item.type));
  const rows = Object.entries(counts).filter(([type]) => thingTypeName(type)).map(([type, count]) => {
    const points = h.comfort[type] || 0;
    const comfort = h.comfortCopies.slice(0, count).reduce((sum, share) => sum + points * share, 0);
    const makes = h.production[type];
    const making = makes ? Object.entries(makes).map(([res, n]) => `${pixelIcon(res)}${shortNumber(n * Math.min(count, h.maxCopies))}/h`).join(" ") : "";
    const notes = [];
    if (count > h.comfortCopies.length && points) notes.push(`copies after the ${h.comfortCopies.length}nd add no comfort`);
    if (makes && count > h.maxCopies) notes.push(`only ${h.maxCopies} make things`);
    return { comfort, makes: !!makes, html: `
      <div class="idea-row furniture-row">${furnitureThumb(type)}
        <span>${thingTypeName(type)}${count > 1 ? " ×" + count : ""}
          <span class="small">${notes.join(" · ")}</span></span>
        <span class="small">${comfort ? "+" + shortNumber(comfort) + " comfort" : ""} ${making ? "· makes " + making : ""}</span>
      </div>` };
  }).sort((a, b) => (b.makes - a.makes) || (b.comfort - a.comfort)).map((row) => row.html).join("");

  return `
    <p class="small">Furniture does two things: it adds <b>comfort</b> (+${Math.round(h.comfortPerPoint * 100)}% made per point),
      and some pieces <b>make things every hour</b>, even while you're offline. It all goes to the crate.</p>
    ${drawStorageList()}
    <h3 id="home-makes">${pixelIcon("storage")} Your home makes (per hour)</h3>
    ${made || `<p class="small">Nothing yet.</p>`}
    <h3 id="home-missing">🔍 Nothing makes these yet</h3>
    ${missing || `<p class="small">Your home makes a bit of everything. Wow!</p>`}
    <h3>🛋️ In your home</h3>
    ${rows || `<p class="small">No furniture yet.</p>`}`;
}

// The amounts, with icons: [gold]12 [herbs]3
function haulHtml(amounts) {
  return Object.entries(amounts).map(([res, n]) => `<span class="cost">${pixelIcon(res)}${n}${thingLabel(res)}</span>`).join(" ");
}

function homeClick(event) {
  const tab = event.target.closest("[data-home-tab]");
  if (tab && HOME_SECTIONS.includes(tab.dataset.homeTab)) {
    appSection = tab.dataset.homeTab;
    refreshPhone();
  }
  const takeOut = event.target.closest("[data-take-out]");
  if (takeOut) takeOutFurniture(takeOut.dataset.takeOut);      // furniture-storage.js
  if (event.target.closest("[data-home-collect]")) collectHome();
  if (event.target.closest("[data-home-upgrade]")) {
    upgradeStorage();
    refreshPhone();
  }
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupHome() {
  // SECURITY: the save can be edited. Keep the crate's numbers sane.
  const home = state.home;
  const maxLevel = RULES.home.storage.length - 1;
  if (!Number.isInteger(home.storageLevel) || home.storageLevel < 0) home.storageLevel = 0;
  home.storageLevel = Math.min(home.storageLevel, maxLevel);
  if (!Number.isFinite(home.filledHours) || home.filledHours < 0) home.filledHours = 0;
  home.filledHours = Math.min(home.filledHours, storageHours());
  if (!Number.isFinite(home.lastUpdate) || home.lastUpdate > Date.now()) home.lastUpdate = Date.now();
  if (!home.stored || typeof home.stored !== "object" || Array.isArray(home.stored)) home.stored = {};
  for (const [res, amount] of Object.entries(home.stored)) {
    const real = res === "gold" || Object.hasOwn(RULES.startingResources, res);
    if (!real || !Number.isFinite(amount) || amount < 0) delete home.stored[res];
  }
  // (a fuller check comes with the server: the crate can't hold more than "hours × production")
  const spot = home.crateSpot;   // where you moved the crate: two numbers inside the room, or the default
  if (spot && !(Number.isFinite(spot.x) && Number.isFinite(spot.y) && spot.x >= 0 && spot.x <= WORLD.width && spot.y >= 0 && spot.y <= WORLD.height)) delete home.crateSpot;
  const room = document.getElementById("room");
  room.addEventListener("pointerdown", startCrateDrag);   // edit mode: move the crate
  room.addEventListener("pointermove", moveCrateDrag);
  room.addEventListener("pointerup", endCrateDrag);
  room.addEventListener("pointercancel", endCrateDrag);

  // Catch up on the time you were away, and tell the player
  const before = home.filledHours;
  updateHomeStorage();
  saveState();
  if (home.filledHours - before >= 1) {
    const full = crateIsFull() ? " Your crate is FULL: collect it to keep your home working!" : "";
    setTimeout(() => notify("🏠 Welcome back! Your home made things while you were away." + full), 1500);
  }

  const chip = document.getElementById("comfort");
  chip.addEventListener("click", () => {
    if (document.getElementById("phone").hidden) togglePhone();
    appSection = null;
    openApp("myhome");
  });
  updateComfortChip();
}

// Dev panel cheats
function devFillCrate() {
  state.home.filledHours = storageHours();
  state.home.lastUpdate = Date.now();
  for (const [res, perHour] of Object.entries(homeReport().perHour)) state.home.stored[res] = perHour * storageHours();
  saveState();
  refreshHomeViews();
  showMessage("Dev: the crate is full.");
}
function devCrateLevel() {
  state.home.storageLevel = (state.home.storageLevel + 1) % RULES.home.storage.length;
  state.home.filledHours = Math.min(state.home.filledHours, storageHours());
  saveState();
  showMessage("Dev: crate level " + (state.home.storageLevel + 1) + " (" + storageHours() + "h).");
  refreshHomeViews();
}
