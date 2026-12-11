// =========================================================
// NEIGHBORHOOD
// Your street seen from above: 10 houses (yours + 9 neighbors).
// Click a house to visit that yard. You can clean a neighbor's
// leaves (and earn a little), and repair houses hit by storms.
//
// For now the neighbors are MADE UP (always the same 9), and their
// leaves and damage live in YOUR save. Later they'll be real players
// and the server will keep everyone's houses.
//
// SECURITY NOTE: names are shown with textContent, never as HTML,
// so a name like "<script>" shows as text and can't run code.
// =========================================================

// The made-up neighbors, until there are real players
const NEIGHBOR_NAMES = ["Ana", "Bruno", "Carla", "Diego", "Elena", "Felipe", "Gabi", "Hugo", "Iris"];

// Which lot is yours (0-4 = top row, 5-9 = bottom row)
const MY_LOT = 2;

// The house being visited right now (a neighbor's id), or null
let visitingId = null;

// Builds the 9 neighbors once. hash() makes them the same every time:
// same colors, same decorations, so the street doesn't change on refresh.
const NEIGHBORS = NEIGHBOR_NAMES.map((name, i) => {
  const pick = (list, salt) => list[Math.floor(hash(i * 13.7 + salt) * list.length)];
  const choices = SCENE_COLOR_CHOICES.yard;   // the same colors players can pick (scenes.js)
  const types = Object.keys(DECORATION_LOOKS);
  const decorations = [];
  const count = 2 + Math.floor(hash(i + 0.3) * 5);     // 2 to 6 decorations
  for (let d = 0; d < count; d++) {
    const type = pick(types, d * 3.1);
    const looks = DECORATION_LOOKS[type];
    const colors = { ...looks.colors };
    if (type === "flowers") colors.petals = pick(PETAL_COLORS, d);
    decorations.push({
      id: "n" + i + "-" + d,                            // unique, like every object
      name: RULES.decorations.items[type].name,
      type: type,
      x: Math.max(0, Math.min(WORLD.width - FURNITURE_SPRITES[type].w, looks.x + Math.round((hash(i * 7 + d) - 0.5) * 300))),
      y: looks.y,
      colors: colors,
    });
  }
  decorations.push({ id: "n" + i + "-mail", name: "Mailbox", type: "mailbox", x: 356, y: 272,
    colors: { box: pick(["#3d5a80", "#2b2d42", "#9c3d3d"], 5), flag: "#e63946" } });

  return {
    id: "n" + i,
    name: name,
    lot: i < MY_LOT ? i : i + 1,                        // every lot except yours
    colors: { walls: pick(choices.walls, 1), roof: pick(choices.roof, 2), door: pick(choices.door, 3) },
    decorations: decorations,
  };
});

// ---------------------------------------------------------
// Houses: yours and the neighbors', in one shape
// ---------------------------------------------------------

// Every house, as { id, name, lot, colors, decorations, leaves, damage, mine }
function allHouses() {
  const mine = {
    id: "me",
    name: state.name,
    lot: MY_LOT,
    colors: state.yard.colors,
    decorations: state.yard.objects,
    mine: true,
  };
  return [mine, ...NEIGHBORS].map((house) => ({
    ...house,
    leaves: leafPlace(house.id).leaves.length,   // leaves.js
    damage: damageOf(house.id),
  }));
}

function findHouse(id) {
  return allHouses().find((house) => house.id === id);
}

// The house being visited (or null)
function visitedHouse() {
  return visitingId ? findHouse(visitingId) : null;
}

// Where a lot's mini house goes on the map (top-left corner, world pixels)
function lotPosition(lot) {
  return { x: (lot % 5) * 128 + 20, y: lot < 5 ? 52 : 206 };
}

// ---------------------------------------------------------
// The neighborhood scene (scenes.js calls this to draw the extras)
// ---------------------------------------------------------
function drawNeighborhoodExtras(roomEl) {
  for (const house of allHouses()) {
    const pos = lotPosition(house.lot);

    // The mini house: click it to visit
    const el = document.createElement("div");
    el.className = "scene-extra mini-house" + (house.mine ? " mine" : "");
    el.dataset.house = house.id;
    el.style.left = worldX(pos.x);
    el.style.top = worldY(pos.y);
    el.style.width = worldX(MINI_HOUSE.w);
    el.style.height = worldY(MINI_HOUSE.h);
    el.style.zIndex = pos.y + MINI_HOUSE.h;
    el.style.backgroundImage = "url(" + miniHousePicture(house) + ")";
    el.title = house.mine ? "Your house" : "Visit " + house.name;
    el.addEventListener("click", () => (house.mine ? enterScene("yard") : visitHouse(house.id)));
    roomEl.appendChild(el);

    // The owner's name over the roof (textContent: never run a name as HTML)
    const label = document.createElement("div");
    label.className = "scene-extra house-label" + (house.mine ? " mine" : "");
    label.dataset.label = house.id;
    label.style.left = worldX(pos.x + MINI_HOUSE.w / 2);
    label.style.top = worldY(pos.y - 4);
    label.style.zIndex = 800;
    roomEl.appendChild(label);
    fillHouseLabel(label, house);

    // Smoke from some chimneys (a little animation, style.css)
    if (house.mine || hash(house.lot + 0.7) > 0.4) {
      const smoke = document.createElement("div");
      smoke.className = "scene-extra smoke";
      smoke.style.left = worldX(pos.x + 63);
      smoke.style.top = worldY(pos.y - 2);
      smoke.style.animationDelay = (-hash(house.lot) * 3) + "s";
      roomEl.appendChild(smoke);
    }
  }

  // Cars driving along both streets: 2 per street, one each way
  STREETS.forEach((street, s) => {
    for (let i = 0; i < 2; i++) {
      const goingLeft = i === 1;
      const car = document.createElement("img");
      car.className = "scene-extra car" + (goingLeft ? " left" : "");
      car.src = carPicture(CAR_COLORS[(s * 2 + i) % CAR_COLORS.length]);
      const y = goingLeft ? street.road + 1 : street.road + 15;   // two lanes
      car.style.top = worldY(y);
      car.style.zIndex = y + 14;
      car.style.animationDuration = (7 + s * 2 + i * 3) + "s";
      car.style.animationDelay = (-(s * 3 + i * 5)) + "s";
      roomEl.appendChild(car);
    }
  });

  // Cloud shadows drifting over the houses (not in the rain: it's all grey then)
  if (currentWeather() !== "rainy") {
    for (let i = 0; i < 2; i++) {
      const cloud = document.createElement("div");
      cloud.className = "scene-extra cloud-shadow";
      cloud.style.top = (15 + i * 45) + "%";
      cloud.style.animationDelay = (-i * 14) + "s";
      cloud.style.animationDuration = (currentWeather() === "windy" ? 14 : 30) + "s";
      roomEl.appendChild(cloud);
    }
  }
}

// The label: the name, "(you)" for your house, and a storm icon if damaged
function fillHouseLabel(label, house) {
  label.textContent = house.name + (house.mine ? " (you)" : "");
  if (house.damage) label.insertAdjacentHTML("afterbegin", pixelIcon(house.damage));   // a fixed icon, not player text
}

// Updates the mini houses and labels in place (leaves fell, a storm hit...),
// without restarting the cars' animations. main.js calls it every second.
function refreshNeighborhood() {
  if (currentScene !== "neighborhood") return;
  for (const house of allHouses()) {
    const el = document.querySelector(`[data-house="${house.id}"]`);
    const image = "url(" + miniHousePicture(house) + ")";
    if (el && el.style.backgroundImage !== image) {
      el.style.backgroundImage = image;
      fillHouseLabel(document.querySelector(`[data-label="${house.id}"]`), house);
    }
  }
}

// After you change your name (Profile app)
function refreshNeighborhoodLabels() {
  const label = document.querySelector('[data-label="me"]');
  if (label) fillHouseLabel(label, findHouse("me"));
}

// ---------------------------------------------------------
// Visiting a neighbor
// ---------------------------------------------------------
function visitHouse(id) {
  if (!NEIGHBORS.some((n) => n.id === id)) return;   // only real neighbors
  visitingId = id;
  growLeaves(id);                                     // leaves fell while you were away (leaves.js)
  if (currentScene === "visit") currentScene = null;  // so enterScene redraws for the new house
  enterScene("visit");
}

// ---------------------------------------------------------
// Natural disasters
// ---------------------------------------------------------

// The damage on a house: null, "flood" or "hurricane"
function damageOf(houseId) {
  const damage = state.neighborhood.damage;
  return Object.hasOwn(damage, houseId) ? damage[houseId] : null;   // hasOwn: not "__proto__"!
}

// When the weather changes (weather.js): maybe a storm hits ONE house.
// SECURITY NOTE: this roll happens in the browser for now. With real
// neighbors, the server must roll it, or one player could break (or
// protect) houses by editing the game.
function rollDisaster(weather) {
  for (const type in RULES.disasters) {
    const disaster = RULES.disasters[type];
    if (disaster.weather !== weather || Math.random() >= disaster.chance) continue;
    const safe = allHouses().filter((house) => !house.damage);   // not already damaged
    if (safe.length === 0) return;
    hitHouse(pickRandom(safe).id, type);
    return;   // one disaster at a time
  }
}

// A storm hits a house (also used by the dev panel).
function hitHouse(houseId, type) {
  const house = findHouse(houseId);
  if (!house || !Object.hasOwn(RULES.disasters, type)) return;
  state.neighborhood.damage[houseId] = type;
  saveState();
  const who = house.mine ? "your house" : house.name + "'s house";
  showMessage(RULES.disasters[type].name + " hit " + who + "! It needs repairs.");
  devLog("Disaster: " + type + " -> " + houseId);
  redrawIfShowing(houseId);
}

// Says why you can't repair a house, or "" if you can.
function whyCantRepair(houseId) {
  const type = damageOf(houseId);
  if (!type) return "Nothing to repair";
  const cost = RULES.disasters[type].repair;
  for (const thing in cost) {
    const missing = cost[thing] - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Needs " + missing + " more " + thing;
  }
  return "";
}

// Pays and repairs. Fixing a NEIGHBOR's house also gives you XP.
function repairHouse(houseId) {
  const house = findHouse(houseId);
  if (!house || whyCantRepair(houseId) !== "") return;   // check again: never trust the click

  const cost = RULES.disasters[house.damage].repair;
  for (const thing in cost) {
    if (thing === "gold") addGold(-cost[thing]);
    else addResource(thing, -cost[thing]);
  }
  delete state.neighborhood.damage[houseId];
  if (!house.mine) {
    addTraitXp(RULES.repairXp.trait, RULES.repairXp.xp);
    addFriendship(RULES.friendship.repair);   // helping a neighbor = hearts (ranking.js)
  }
  saveState();
  updateHud();
  showMessage(house.mine
    ? "Your house is repaired!"
    : house.name + " thanks you! +" + RULES.repairXp.xp + " " + getTrait(RULES.repairXp.trait).name
      + " XP, +" + RULES.friendship.repair + " hearts");
  redrawIfShowing(houseId);
}

// Clears every disaster in the neighborhood (dev panel)
function clearDisasters() {
  state.neighborhood.damage = {};
  saveState();
  drawRoom();
}

// Redraws the scene if it shows this house (its yard, or the neighborhood)
function redrawIfShowing(houseId) {
  const showing = currentScene === "neighborhood"
    || (currentScene === "yard" && houseId === "me")
    || (currentScene === "visit" && houseId === visitingId);
  if (showing) drawRoom();
}

// ---------------------------------------------------------
// The scene panel: a small wooden sign under the HUD that says whose
// yard this is and shows the repair button when a storm hit it.
// ---------------------------------------------------------
function drawScenePanel() {
  const panel = document.getElementById("scene-panel");
  const house = currentScene === "visit" ? visitedHouse()
    : currentScene === "yard" ? findHouse("me") : null;
  panel.hidden = !house || (!house.damage && house.mine);
  if (panel.hidden) return;

  // main.js calls this every second: only rebuild when something changed,
  // so a click on the button never gets lost
  const signature = [house.id, house.leaves > 0, house.damage, whyCantRepair(house.id)].join("|");
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;

  panel.innerHTML = "";
  if (!house.mine) {
    const title = document.createElement("b");
    title.textContent = house.name + "'s house";   // a player name: textContent only
    panel.appendChild(title);
    const hint = document.createElement("div");
    hint.className = "small";
    hint.textContent = house.leaves ? "Click the leaves to help clean up!" : "The yard is clean.";
    panel.appendChild(hint);
  }
  if (house.damage) {
    const reason = whyCantRepair(house.id);
    const box = document.createElement("div");
    box.className = "repair-box";
    box.innerHTML = `
      <div>${pixelIcon(house.damage)} <b>${RULES.disasters[house.damage].name} damage!</b></div>
      <div class="small">Repair: ${costHtml(RULES.disasters[house.damage].repair)}</div>
      <button class="craft-button" data-repair="${house.id}" ${reason ? "disabled" : ""}>${reason || "Repair"}</button>`;
    panel.appendChild(box);
  }
}

// Connects the panel's repair button and the map button. main.js calls this once.
function setupNeighborhood() {
  document.getElementById("scene-panel").addEventListener("click", (event) => {
    const button = event.target.closest("[data-repair]");
    if (button) repairHouse(button.dataset.repair);
  });
  document.getElementById("map-button").addEventListener("click", () => enterScene("neighborhood"));
  document.getElementById("map-button").innerHTML = pixelIcon("map");
}
