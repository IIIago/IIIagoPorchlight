// =========================================================
// HUD ("heads-up display")
// The bar at the top of the screen that is always visible.
//   left:  your face (opens your Profile), gold, hearts
//   right: comfort, health, weather, and the Bag
// The Bag holds all your materials: one button instead of a long row
// of numbers (decided 2026-12-11). When you get something, a small
// "+6 wood" floats up from the bag (or from your gold / hearts).
// Call updateHud() every time gold or resources change.
// =========================================================

// What the HUD showed last time, to see what changed: { gold: 80, hearts: 3, wood: 5, ... }
let hudShown = null;

function updateHud() {
  // A phone's top bar is narrow: 123456 gold shows as "123k"
  document.getElementById("gold").textContent = isMobile() && state.gold >= 100000 ? Math.floor(state.gold / 1000) + "k" : state.gold;
  updateHealthChip();
  updateFaceButton();   // (also shows your level: XP comes with gold and materials)

  // Hearts: your friendship points (ranking.js), and your place in the ranking
  const hearts = document.getElementById("hearts");
  hearts.innerHTML = pixelIcon("heart") + ` <small>Street</small> ` + Number(state.friendship);
  hearts.title = "How is your street? " + state.friendship + " hearts · #" + myFriendRank() + " Neighborhood Friend."
    + " Helping neighbors, requests, repairs, leaves and street projects raise it. Click for the ranking.";

  document.getElementById("bag-button").innerHTML = pixelIcon("bag") + " Bag";
  if (!document.getElementById("bag-panel").hidden) drawBag();   // open? keep its numbers right

  floatChanges();
}

// Your face: the top of your character, with today's look and health,
// and your player level next to it (unlocks.js).
// The tooltip says your name, job and level. textContent-safe: the name is in a title.
function updateFaceButton() {
  const img = document.getElementById("face-img");
  const picture = getCharacterPicture("down", "stand", false);   // sprites-character.js (cached)
  if (img.src !== picture) img.src = picture;
  const level = playerLevel();
  document.getElementById("face-level").textContent = "Lvl: " + level;   // next to the face, never on it
  document.getElementById("face-button").title = state.name + " · " + RULES.professions[state.profession].name
    + " · Level " + level + " (click for your profile)";
}

// ---------------------------------------------------------
// The Bag
// ---------------------------------------------------------

// The groups in the bag: the Market's sections, then the special materials.
// Anything new that isn't in a group yet goes to "Other".
function bagGroups() {
  const groups = Object.entries(RULES.market.sections).map(([name, things]) => [name, things]);
  // Your back garden's harvest (garden.js): once it's open, or a friend sent you some
  const harvest = [...Object.keys(RULES.garden.prices), "fertilizer"].filter((thing) => isUnlocked("garden") || state.resources[thing] > 0);
  if (harvest.length) groups.push(["From your garden", harvest]);
  const specials = Object.values(RULES.special.materials).map((m) => m.id);
  groups.push(["✨ Special (only from trips)", specials]);
  groups.push(["💎 Rare (only specialists find them)", Object.values(RULES.special.rare.materials).map((m) => m.id)]);
  const listed = groups.flatMap(([, things]) => things);
  const gardenThings = [...Object.keys(RULES.garden.prices), "fertilizer"];   // (not open yet: no row of zeros in "Other")
  const other = Object.keys(state.resources).filter((thing) => !listed.includes(thing) && !gardenThings.includes(thing));
  if (other.length) groups.push(["Other", other]);
  return groups;
}

function drawBag() {
  const html = bagGroups().map(([name, things]) => `
    <h4>${name}</h4>
    <div class="bag-items">
      ${things.map((thing) => {
        // SECURITY: names come from the save (it can be edited): escape them, never raw HTML
        const name = escapeHtml(thingName(thing));
        return `
        <span class="bag-item" title="${name}">
          ${pixelIcon(thing)} <span class="bag-name">${name}</span> <b>${Number(state.resources[thing]) || 0}</b>
        </span>`;
      }).join("")}
    </div>`).join("") + (allDrinks() ? `
    <h4>Energy drinks</h4>
    <div class="bag-items">${Object.keys(RULES.speedUp.drinks).filter(drinkCount).map((id) => `
      <span class="bag-item" title="${RULES.speedUp.drinks[id].name}">⚡ <span class="bag-name">${RULES.speedUp.drinks[id].name}</span> <b>${drinkCount(id)}</b></span>`).join("")}</div>` : "");   // speedup.js
  // Looking for your furniture? It's not in the bag (furniture-storage.js)
  const stored = state.stored.length ? `<button class="craft-button soft" data-open-storage>📦 <span>Furniture in storage</span> (${state.stored.length})</button>` : "";
  const panel = document.getElementById("bag-panel");
  if (panel.dataset.lastHtml !== html + stored) {   // only redraw if something changed
    panel.innerHTML = `<div class="popup-top"><b class="popup-title">${pixelIcon("bag")} Your bag</b></div>` + html + stored;
    panel.dataset.lastHtml = html + stored;
  }
}

function toggleBag() {
  const panel = document.getElementById("bag-panel");
  panel.onclick = (event) => { if (event.target.closest("[data-open-storage]")) { panel.hidden = true; openFurnitureStorage(); } };
  panel.hidden = !panel.hidden;
  if (!panel.hidden) drawBag();
}

// ---------------------------------------------------------
// Floating "+6 wood" when you get something
// ---------------------------------------------------------
function floatChanges() {
  const now = { gold: state.gold, hearts: state.friendship, ...state.resources };
  const before = hudShown;
  hudShown = now;
  if (!before) return;   // the first time: nothing "changed"

  // Sounds (sound.js): a coin when gold comes in, a soft "spend" when it goes, a pop for materials
  if (now.gold > before.gold) { playSound("coin"); flyCoins(now.gold - before.gold); }   // juice.js
  else if (now.gold < before.gold) playSound("spend");
  if (Object.keys(state.resources).some((thing) => now[thing] > (before[thing] || 0))) playSound("pop");

  let resourceFloats = 0;
  for (const thing of Object.keys(now)) {
    const change = now[thing] - (before[thing] || 0);
    if (!change) continue;
    // Gold and hearts float from their own chip (up AND down, so you see what you spend).
    // Materials float from the Bag, only when you GET them (crafting would be too many).
    if (thing === "gold") floatText(change, "gold", "gold-box", 0);
    else if (thing === "hearts") floatText(change, "heart", "hearts", 0);
    else if (change > 0 && resourceFloats < 5) floatText(change, thing, "bag-button", resourceFloats++);
  }
}

// One floating number: "+6 [wood icon]" rising from the element with this id
function floatText(change, icon, fromId, i) {
  const from = document.getElementById(fromId).getBoundingClientRect();
  const el = document.createElement("span");
  el.className = "float-gain " + (change > 0 ? "up" : "down");
  el.innerHTML = (change > 0 ? "+" : "") + change + " " + pixelIcon(icon);
  el.style.left = from.left + from.width / 2 + "px";
  el.style.top = from.bottom + 4 + "px";
  el.style.animationDelay = i * 0.25 + "s";   // several things: one after the other
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1800 + i * 250);
}

// ---------------------------------------------------------
// Health chip
// ---------------------------------------------------------
// The health chip, e.g. "🤒 Sick 0:45". main.js also calls this every
// second, so the time left counts down. Hover it to see the effects.
function updateHealthChip() {
  const chip = document.getElementById("health");
  const info = getHealth();
  const timeLeft = state.health.until
    ? " " + formatTime(Math.max(0, Math.ceil((state.health.until - Date.now()) / 1000)))
    : "";
  chip.textContent = info.icon + " " + info.name + timeLeft;
  chip.title = healthEffectsText(state.health.status);   // tooltip on hover
  chip.className = "health-chip " + state.health.status;  // colors in style.css
}

// ---------------------------------------------------------
// Setup (main.js calls this once, before the first updateHud)
// ---------------------------------------------------------
function setupHud() {
  // Sick? A click on the health chip opens the Meds (players' feedback 2026-12-15)
  document.getElementById("health").addEventListener("click", () => { if (isFeelingBad()) openAppTab("market", "pharmacy"); });
  // Your face: the Me app's Profile tab. The "Lvl" next to it: straight to the Levels page (friends'
  // feedback 2026-12-18: tapping the level should show the progression).
  document.getElementById("face-button").addEventListener("click", (event) =>
    openAppTab("looks", "profile", event.target.closest("#face-level") ? "levels" : null));   // phone.js, levels-page.js
  document.getElementById("hearts").addEventListener("click", () => openAppTab("ranking", null, "hearts"));
  document.getElementById("bag-button").addEventListener("click", (event) => {
    event.stopPropagation();   // don't let the "click outside" below close it right away
    toggleBag();
  });
  // Click anywhere else, or Escape: close the bag
  document.addEventListener("click", (event) => {
    const panel = document.getElementById("bag-panel");
    if (!panel.hidden && !panel.contains(event.target)) panel.hidden = true;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") document.getElementById("bag-panel").hidden = true;
  });
}
