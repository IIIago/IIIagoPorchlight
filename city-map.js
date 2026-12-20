// =========================================================
// CITY MAP (the "city" scene)
// The whole city seen from above, on a grid of cells (sprites-city.js):
//
//        c0      c1     c2      c3     c4     c5
//   r0 [Maple] [plot] [plot]  [plot] [plot] [soon]
//   r1 [Oak]   [plot] [HALL]  [plot] [plot] [Cedar]
//   r2 [Pine]  [plot] [plot]  [plot] [plot] [Birch]
//   r3 [soon]  [plot] [plot]  [plot] [plot] [soon]
// (top-right is "soon" because the info panel sits over it)
//
// - The 5 neighborhoods sit on the sides: click one to see it.
// - "soon" cells are where new neighborhoods will go when the city grows.
// - The City Hall stays in the middle. The 15 plots get the other buildings.
// - The mayor can MOVE buildings between plots: one building per plot,
//   so they can never overlap.
//
// For now buildings are only VISUAL: the dev panel builds them for free.
// Later the mayor will pay their cost from the city storage, and the
// SERVER will check everything (who is mayor, the cost, the plot).
// =========================================================

// What each cell is for
const CITY_NEIGHBORHOOD_CELLS = { nh0: "r0c0", nh1: "r1c0", nh2: "r2c0", nh3: "r1c5", nh4: "r2c5" };
const CITY_EXPANSION_CELLS = ["r0c5", "r3c0", "r3c5"];
const CITY_HALL_CELL = "r1c2";
const CITY_PLOTS = ["r0c1", "r0c2", "r0c3", "r0c4", "r1c1", "r1c3", "r1c4",
  "r2c1", "r2c2", "r2c3", "r2c4", "r3c1", "r3c2", "r3c3", "r3c4"];

// What you clicked on the map (a building type), and the mayor's edit mode.
// Not saved: they reset when the page opens.
let selectedBuilding = null;
let cityEditing = false;
let devMayor = false;   // dev panel: "Be the mayor" (later: the server knows who the mayor is)

// You're the mayor if you won the election (election.js), or with the dev cheat
function isMayor() {
  return state.profession === "mayor" || devMayor;
}

// Which building stands on a cell (its type), or null
function buildingAt(cell) {
  const entry = Object.entries(state.city.buildings).find(([, c]) => c === cell);
  return entry ? entry[0] : null;
}

// How many people live in the city (everyone in the 5 neighborhoods)
function cityPopulation() {
  return NEIGHBORHOODS.reduce((sum, n) => sum + housesIn(n.id).length, 0);
}

// SECURITY: the save can be edited, so check the buildings when the game
// opens: known types only, real plots only, one building per plot.
function cleanCityBuildings() {
  const clean = { cityHall: CITY_HALL_CELL };
  const used = new Set([CITY_HALL_CELL]);
  for (const [type, cell] of Object.entries(state.city.buildings || {})) {
    if (!Object.hasOwn(RULES.cityBuildings, type) || type === "cityHall") continue;
    if (!CITY_PLOTS.includes(cell) || used.has(cell)) continue;
    clean[type] = cell;
    used.add(cell);
  }
  state.city.buildings = clean;
  addStarterBuildings();
}

// "Starter" buildings (game-rules.js) are in every city from the start,
// like the Adoption Center. Put them back if they're missing.
const STARTER_CELLS = { shelter: "r1c3" };   // where they go first (next to the City Hall)
function addStarterBuildings() {
  for (const [type, info] of Object.entries(RULES.cityBuildings)) {
    if (!info.starter || Object.hasOwn(state.city.buildings, type)) continue;
    const wanted = STARTER_CELLS[type];
    const cell = wanted && !buildingAt(wanted) ? wanted : CITY_PLOTS.find((c) => !buildingAt(c));
    if (cell) state.city.buildings[type] = cell;
  }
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
  const seasonId = currentSeason();   // seasons.js: trees, flowers and fields follow the season
  // The neighborhoods
  for (const [nhId, cell] of Object.entries(CITY_NEIGHBORHOOD_CELLS)) {
    const houses = housesIn(nhId);
    const el = placeCityCell(roomEl, cell, cityNeighborhoodPicture(houses, seasonId), "city-neighborhood",
      neighborhoodName(nhId) + " · " + houses.length + " houses");
    if (nhId === MY_NEIGHBORHOOD) el.classList.add("mine");
    const label = placeCityLabel(roomEl, cell, neighborhoodName(nhId));
    if (nhId === MY_NEIGHBORHOOD) addStreetMedal(label);
  }
  // Space to grow
  for (const cell of CITY_EXPANSION_CELLS) {
    placeCityCell(roomEl, cell, expansionPicture(seasonId), "city-expansion", "Future neighborhood: the city grows with investments");
  }
  // The City Hall and the plots
  for (const cell of [CITY_HALL_CELL, ...CITY_PLOTS]) {
    const type = buildingAt(cell);
    const el = type
      ? placeCityCell(roomEl, cell, cityBuildingPicture(type, seasonId), "city-building", RULES.cityBuildings[type].name)
      : placeCityCell(roomEl, cell, emptyPlotPicture(allCells().indexOf(cell) % 4, seasonId), "city-plot", RULES.elections.open ? "Empty plot: the mayor can build here" : "Empty plot: something new will stand here one day");
    if (type) el.dataset.building = type;
    if (type && type === selectedBuilding) el.classList.add("selected");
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
  const cell = el.dataset.cell;

  // A neighborhood: go and see it
  const nhId = Object.keys(CITY_NEIGHBORHOOD_CELLS).find((id) => CITY_NEIGHBORHOOD_CELLS[id] === cell);
  if (nhId && !cityEditing) return showNeighborhood(nhId);

  const type = buildingAt(cell);
  if (cityEditing) return editClick(cell, type);

  // The City Hall: the quest board (quests.js)
  if (type === "cityHall") return openQuestBoard();

  // The Adoption Center: go inside (pets.js)
  if (type === "shelter") return enterScene("shelter");

  // A building: show its info in the panel (click again to close)
  selectedBuilding = type && type !== selectedBuilding ? type : null;
  refreshCity();
}

// In edit mode: pick a building, then click where it goes.
//   empty plot     -> it moves there
//   other building -> they swap places
// The City Hall never moves.
function editClick(cell, type) {
  if (!selectedBuilding) {
    if (!type) return showMessage("Pick a building first, then click where it goes.");
    if (type === "cityHall") return showMessage("The City Hall stays in the middle.");
    selectedBuilding = type;
    return refreshCity();
  }
  if (type === selectedBuilding) {   // clicked it again: let go
    selectedBuilding = null;
    return refreshCity();
  }
  moveBuilding(selectedBuilding, cell);
}

// Moves a building to a plot (or swaps with what's there).
// SECURITY: "never trust the click": check everything again here.
// (Later the server will do these same checks.)
function moveBuilding(type, cell) {
  if (!isMayor()) return showMessage("Only the mayor can move buildings.");
  if (!Object.hasOwn(state.city.buildings, type) || type === "cityHall") return;
  if (!CITY_PLOTS.includes(cell)) return showMessage("Buildings only go on plots.");

  const other = buildingAt(cell);
  if (other === "cityHall") return showMessage("The City Hall stays in the middle.");
  if (other) state.city.buildings[other] = state.city.buildings[type];   // swap
  state.city.buildings[type] = cell;
  selectedBuilding = null;
  saveState();
  refreshCity();
  devLog("City: moved " + type + " to " + cell + (other ? " (swapped with " + other + ")" : ""));
}

// The Edit button in the city (layout.js sends it here)
function toggleCityEdit() {
  if (!cityEditing && !isMayor()) return showMessage("Only the mayor can change the city.");
  cityEditing = !cityEditing;
  selectedBuilding = null;
  document.getElementById("room").classList.toggle("city-editing", cityEditing);
  document.getElementById("edit-button").innerHTML = pixelIcon(cityEditing ? "check" : "pencil");
  showMessage(cityEditing
    ? "Click a building, then an empty plot to move it (or another building to swap)."
    : "City saved!");
  refreshCity();
}

// ---------------------------------------------------------
// The panel under the HUD (neighborhood.js calls these)
// ---------------------------------------------------------
function drawCityPanel(panel) {
  const built = Object.keys(state.city.buildings).length;
  const signature = ["city", selectedBuilding, cityEditing, built, isMayor()].join("|");
  panel.hidden = false;
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;

  if (selectedBuilding && !cityEditing) {
    const info = RULES.cityBuildings[selectedBuilding];
    const cost = Object.keys(info.cost).length ? costHtml(info.cost) : "Free";
    panel.innerHTML = `
      <b>${pixelIcon("city")} ${info.name}</b>
      <div class="small">${info.description}</div>
      <div class="small">Cost (from the city storage): ${cost}</div>
      <div class="small">Build time: ${info.days} days</div>
      <button class="craft-button" data-city-close>Close</button>`;
    return;
  }

  const total = Object.keys(RULES.cityBuildings).length;
  let html = `
    <b>${pixelIcon("city")} ${CITY.name}</b>
    <div class="small">${RULES.elections.open ? "Mayor: " + escapeHtml(CITY.mayor) + " · " : ""}${cityPopulation()} people</div>
    <div class="small">Buildings: ${built} / ${total}</div>`;
  if (cityEditing) {
    html += `<div class="small">${selectedBuilding ? "Now click where it goes." : "Pick a building to move."}</div>`;
  } else {
    html += `<div class="small">Click a neighborhood to visit it. The City Hall has the quest board, the Adoption Center has pets.</div>`;
  }
  if (isMayor()) {
    html += `<button class="craft-button" data-city-edit>${cityEditing ? "Done" : "Move buildings"}</button>`;
  }
  panel.innerHTML = html;
}

function cityPanelClick(event) {
  if (currentScene !== "city") return;
  if (event.target.closest("[data-city-close]")) {
    selectedBuilding = null;
    refreshCity();
  }
  if (event.target.closest("[data-city-edit]")) toggleCityEdit();
}

// ---------------------------------------------------------
// Dev cheats (dev-panel.js)
// ---------------------------------------------------------

// Builds a building on the first free plot, for free
function devBuild(type) {
  if (!Object.hasOwn(RULES.cityBuildings, type) || Object.hasOwn(state.city.buildings, type)) {
    return showMessage("Already built (or unknown).");
  }
  const plot = CITY_PLOTS.find((cell) => !buildingAt(cell));
  if (!plot) return showMessage("No free plots left.");
  state.city.buildings[type] = plot;
  saveState();
  refreshCity();
  devLog("City: built " + type + " on " + plot);
}

function devBuildAll() {
  for (const type of Object.keys(RULES.cityBuildings)) {
    if (!Object.hasOwn(state.city.buildings, type)) devBuild(type);
  }
}

function devRemoveBuildings() {
  state.city.buildings = { cityHall: CITY_HALL_CELL };
  addStarterBuildings();   // the Adoption Center stays
  selectedBuilding = null;
  saveState();
  refreshCity();
  devLog("City: removed all buildings");
}

function devToggleMayor() {
  devMayor = !devMayor;
  if (!devMayor && cityEditing) toggleCityEdit();
  showMessage(devMayor ? "You are the mayor now (dev)." : "You are not the mayor anymore.");
  if (currentScene === "city") drawScenePanel();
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
