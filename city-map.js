// =========================================================
// CITY MAP (the "city" scene)
// The whole city seen from above, on a grid of cells (sprites-city.js):
//
//        c0       c1       c2      c3      c4       c5
//   r0 [street] [plot]   [plot]  [plot]  [plot]   [street]
//   r1 [street] [plot]   [HALL]  [plot]  [plot]   [street]
//   r2 [street] [plot]   [plot]  [plot]  [plot]   [street]
//   r3 [street] [street] [plot]  [plot]  [street] [street]
//
// - 10 places for streets. Every real street has its own place, the same on every screen (the server
//   gives it: supabase/26-city-careers.sql). Click one to look at it: you're a guest there (street-visit.js).
//   A few made-up streets (the NEIGHBORHOODS, neighborhood.js) live on the free places, until a real one comes.
// - The City Hall stays in the middle. The buildings take the 13 plots in the order they were built,
//   so everybody sees the same city. (It's shared: nobody can move them alone.)
// - The building of now shows on its plot while we pay and build it (city.js).
// =========================================================

// Where the streets go, by their number (0-9). The last one is under the info panel on a computer.
const CITY_STREET_CELLS = ["r0c0", "r1c0", "r2c0", "r1c5", "r2c5", "r3c0", "r3c5", "r3c1", "r3c4", "r0c5"];
// The places where the 4 made-up streets live, if no real street has them (the real ones start at 0)
const NPC_STREET_SLOTS = [5, 6, 7, 8, 9, 4, 3, 2, 1, 0];
const CITY_HALL_CELL = "r1c2";
const SHELTER_CELL = "r1c3";   // the Adoption Center, next to the City Hall
const CITY_PLOTS = ["r1c1", "r0c2", "r2c2", "r1c4", "r2c3", "r0c3", "r2c1", "r0c4", "r3c2", "r2c4", "r0c1", "r3c3"];   // the 1st building, the 2nd...

// What you clicked on the map (a building type). Not saved.
let selectedBuilding = null;

// Which building stands on a cell (its type), or null
function buildingAt(cell) {
  const entry = Object.entries(state.city.buildings).find(([, c]) => c === cell);
  return entry ? entry[0] : null;
}

// Saves what stands in the city: { type: cell }. built = the types in order, from the server (city.js).
function placeCityBuildings(built) {
  state.city.buildings = { cityHall: CITY_HALL_CELL, shelter: SHELTER_CELL };
  built.slice(0, CITY_PLOTS.length).forEach((type, i) => { state.city.buildings[type] = CITY_PLOTS[i]; });
  saveState();
}

// SECURITY: the save can be edited: only buildings we know (the server's answer replaces this anyway)
function cleanCityBuildings() {
  const saved = isObject(state.city.buildings) ? Object.entries(state.city.buildings) : [];
  placeCityBuildings(saved.filter(([type, cell]) => RULES.cityProject.order.includes(type) && CITY_PLOTS.includes(cell))
    .sort((a, b) => CITY_PLOTS.indexOf(a[1]) - CITY_PLOTS.indexOf(b[1])).map(([type]) => type));
}

// What's on each street place: { cell, real (a street from city.info) or nh (a NEIGHBORHOODS id), mine }.
// Nothing = a free field, where a new street can go.
function cityStreetsOnMap() {
  const real = city.info ? city.info.streets : [];
  const places = real.map((s) => ({ slot: s.slot, real: s, mine: s.mine }));
  const free = (slot) => !places.some((p) => p.slot === slot);
  // No real street yet (or no answer)? Your own street is on the first free place.
  if (!real.some((s) => s.mine)) {
    const slot = CITY_STREET_CELLS.findIndex((cell, i) => free(i));
    if (slot >= 0) places.push({ slot, nh: MY_NEIGHBORHOOD, mine: true });
  }
  for (const nh of NEIGHBORHOODS.slice(1)) {
    const slot = NPC_STREET_SLOTS.find(free);
    if (slot !== undefined) places.push({ slot, nh: nh.id, mine: false });
  }
  return places.map((p) => ({ ...p, cell: CITY_STREET_CELLS[p.slot] }));
}

// How many people live in the city
function cityPopulation() {
  return cityStreetsOnMap().reduce((sum, p) => sum + cityStreetHouses(p).length, 0);
}
const cityStreetHouses = (place) => (place.mine ? housesIn(MY_NEIGHBORHOOD) : place.real ? place.real.houses : housesIn(place.nh));
// Its name. A real street with no name yet: "Maya's street"
function cityStreetName(place) {
  if (place.mine) return neighborhoodName(MY_NEIGHBORHOOD);
  if (place.nh) return neighborhoodName(place.nh);
  return place.real.name || (place.real.host ? place.real.host + "'s street" : "A street");
}

// ---------------------------------------------------------
// Drawing the map
// ---------------------------------------------------------

// Puts one picture on a cell. Returns the element (a div).
function placeCityCell(roomEl, cell, picture, className, title) {
  const box = cellBox(cell);
  const el = document.createElement("div");
  el.className = "scene-extra city-cell " + className;
  el.dataset.cell = cell;
  el.style.left = worldX(box.x);
  el.style.top = worldY(box.y);
  el.style.width = worldX(box.w);
  el.style.height = worldY(box.h);
  el.style.zIndex = box.y + box.h;
  el.style.backgroundImage = "url(" + picture + ")";
  el.title = title;
  roomEl.appendChild(el);
  return el;
}

// A paper label on a neighborhood's street (textContent: names stay text)
function placeCityLabel(roomEl, cell, text) {
  const box = cellBox(cell);
  const label = document.createElement("div");
  label.className = "scene-extra house-label city-label";
  label.style.left = worldX(box.x + box.w / 2);
  label.style.top = worldY(box.y + 34);        // the street in the middle of the block
  label.style.zIndex = 800;
  label.textContent = text;
  roomEl.appendChild(label);
  return label;
}

// Your street's place in the "Coziest street" ranking, on its sign in the city (ranking.js).
// Seen by everyone who looks at the city: the street is something to be proud of together.
function addStreetMedal(label) {
  if (!street.code || !realFriendsOn()) return;
  loadRanking("streetCozy");
  const row = myStreetRow("streetCozy");
  if (!row) return;
  const medal = document.createElement("span");
  medal.className = "city-medal";
  medal.textContent = (["", "🥇", "🥈", "🥉"][row.place] || "🏆") + " #" + row.place;
  label.append(" ", medal);
}

// scenes.js calls this when the city is drawn
function drawCityExtras(roomEl) {
  loadCity();                         // city.js: look again (it redraws the map if something changed)
  const seasonId = currentSeason();   // seasons.js: trees, flowers and fields follow the season
  // The streets
  const places = cityStreetsOnMap();
  for (const place of places) {
    const houses = cityStreetHouses(place), name = cityStreetName(place);
    const el = placeCityCell(roomEl, place.cell, cityNeighborhoodPicture(houses, seasonId), "city-neighborhood", name + " · " + houses.length + " houses");
    el.dataset.slot = place.slot;
    if (place.mine) el.classList.add("mine");
    if (place.real) el.classList.add("real");
    const label = placeCityLabel(roomEl, place.cell, (place.real && place.real.friends ? "💛 " : "") + name);
    // A name a player wrote is never translated ("Sunny Lane" became "Ensolarado Lane")
    if (place.mine ? myCustomStreetName() : place.real && place.real.name) { label.dataset.noTranslate = el.dataset.noTranslate = ""; }
    if (place.mine) addStreetMedal(label);
  }
  // Space for a new street
  for (const cell of CITY_STREET_CELLS.filter((c) => !places.some((p) => p.cell === c))) {
    placeCityCell(roomEl, cell, expansionPicture(seasonId), "city-expansion", "A free field: a new street can start here");
  }
  // The City Hall, the Adoption Center and the plots
  const project = city.info && city.info.project;
  const nextPlot = project ? CITY_PLOTS[city.info.built.length] : null;
  for (const cell of [CITY_HALL_CELL, SHELTER_CELL, ...CITY_PLOTS]) {
    const type = buildingAt(cell) || (cell === nextPlot ? project : null);
    const el = type
      ? placeCityCell(roomEl, cell, cityBuildingPicture(type, seasonId), "city-building", RULES.cityBuildings[type].name)
      : placeCityCell(roomEl, cell, emptyPlotPicture(allCells().indexOf(cell) % 4, seasonId), "city-plot", "Empty plot: we vote for the next building");
    if (type) el.dataset.building = type;
    if (type && type === selectedBuilding) el.classList.add("selected");
    if (cell === nextPlot) {          // not open yet: a pale plan, then (with the builders) almost real
      el.classList.add(city.info.build ? "city-building-now" : "city-plan");
      placeCityLabel(roomEl, cell, (city.info.build ? "🏗️ " : "📦 ") + cityPercent() + "%");
    }
  }

  drawCityCars(roomEl);
  drawCloudShadows(roomEl);   // neighborhood.js
}

// Cars on the roads: some across (left/right), some up and down
function drawCityCars(roomEl) {
  for (let r = 1; r < CITY_GRID.rows; r++) {
    const y = CITY_GRID.y0 + r * CITY_GRID.stepY - 9;           // the road above row r
    const left = r % 2 === 0;
    const car = carElement(cityCarPicture(CAR_COLORS[r % CAR_COLORS.length], false));   // street-life.js: headlights at night
    car.className += " scene-extra city-car" + (left ? " left" : "");
    car.style.top = worldY(y);
    car.style.animationDuration = (10 + r * 3) + "s";
    car.style.animationDelay = (-r * 4) + "s";
    roomEl.appendChild(car);
  }
  for (const c of [1, 3, 5]) {
    const x = CITY_GRID.x0 + c * CITY_GRID.stepX - 10;           // the road left of column c
    const up = c === 3;
    const car = carElement(cityCarPicture(CAR_COLORS[(c + 2) % CAR_COLORS.length], true, up));
    car.className += " scene-extra city-car vertical" + (up ? " up" : "");
    car.style.left = worldX(x);
    car.style.animationDuration = (8 + c * 2) + "s";
    car.style.animationDelay = (-c * 3) + "s";
    roomEl.appendChild(car);
  }
}

// Redraws the city if it's on screen (after a change)
function refreshCity() {
  if (currentScene !== "city") return;
  drawRoom();
}

// ---------------------------------------------------------
// Clicks on the map
// ---------------------------------------------------------
function cityMapClick(event) {
  if (currentScene !== "city") return;
  const el = event.target.closest(".city-cell");
  if (!el) return;

  // A street: go and see it
  const place = cityStreetsOnMap().find((p) => p.cell === el.dataset.cell);
  if (place) {
    if (place.mine) return showNeighborhood(MY_NEIGHBORHOOD);
    return place.real ? visitCityStreet(place.real.visitId) : showNeighborhood(place.nh);   // street-visit.js
  }
  const type = el.dataset.building;
  // The City Hall: the quest board (quests.js)
  if (type === "cityHall") return openQuestBoard();
  // The Adoption Center: go inside (pets.js)
  if (type === "shelter") return enterScene("shelter");
  // A building: show its info in the panel (click again to close)
  selectedBuilding = cityBuilding(type) && type !== selectedBuilding ? type : null;
  refreshCity();
}

// ---------------------------------------------------------
// The panel under the HUD (neighborhood.js calls these)
// ---------------------------------------------------------
function drawCityPanel(panel) {
  const info = city.info, built = Object.keys(state.city.buildings).length;
  const status = !info ? "" : info.project ? info.project + cityPercent() + !!info.build : "vote" + !!info.vote;
  const signature = ["city", selectedBuilding, built, status, cityPopulation()].join("|");
  panel.hidden = false;
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;

  if (selectedBuilding) {
    const b = cityBuilding(selectedBuilding), open = cityHas(selectedBuilding);   // city.js
    panel.innerHTML = `
      <b>${pixelIcon("city")} <span>${b.name}</span></b>
      <div class="small">${b.description}</div>
      <div class="small">✨ <span>${cityBuildingPerk(selectedBuilding)}</span></div>
      ${open ? (b.career && isUnlocked("career") ? `<button class="craft-button" data-city-career>💻 See this career</button>` : "")
             : `<button class="craft-button" data-city-help>🏗️ Help to build it</button>`}
      <button class="craft-button soft" data-city-close>Close</button>`;
    return;
  }
  const doing = !info ? "" : info.build ? "🏗️ <span>The builders are at work.</span>" : info.project ? "📦 <span>We need materials!</span>" : info.vote ? "🗳️ <span>We vote for the next building.</span>" : "";
  panel.innerHTML = `
    <b>${pixelIcon("city")} ${CITY.name}</b>
    <div class="small">${cityPopulation()} people · ${built} of ${Object.keys(RULES.cityBuildings).length} buildings</div>
    <div class="small">Click a street to visit it.</div>
    ${doing ? `<div class="small">${doing}</div><button class="craft-button" data-city-help>🏗️ The city's plans</button>` : ""}`;
}

function cityPanelClick(event) {
  if (currentScene !== "city") return;
  if (event.target.closest("[data-city-help]")) openAppTab("city", "city");
  if (event.target.closest("[data-city-career]")) openCareer(cityBuilding(selectedBuilding).career);   // careers.js
  if (event.target.closest("[data-city-close]")) {
    selectedBuilding = null;
    refreshCity();
  }
}

// ---------------------------------------------------------
// Dev cheats (dev-panel.js)
// ---------------------------------------------------------

// Opens a building for free, only on your screen (online, the next answer from the server puts the real city back)
function devBuild(type) {
  if (!RULES.cityProject.order.includes(type) || cityHas(type)) return showMessage("Already built (or unknown).");
  const built = Object.entries(state.city.buildings).filter(([id]) => RULES.cityProject.order.includes(id)).map(([id]) => id);
  placeCityBuildings([...built, type]);
  refreshCity();
  devLog("City: built " + type);
}

function devBuildAll() {
  RULES.cityProject.order.filter((type) => !cityHas(type)).forEach(devBuild);
}

function devRemoveBuildings() {
  placeCityBuildings([]);
  selectedBuilding = null;
  refreshCity();
  devLog("City: removed all buildings");
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupCityMap() {
  cleanCityBuildings();
  document.getElementById("room").addEventListener("click", cityMapClick);
  const button = document.getElementById("city-button");
  button.innerHTML = pixelIcon("city");
  button.addEventListener("click", () => enterScene("city"));
}
