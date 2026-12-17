// =========================================================
// A BIGGER HOUSE (fun pass F5, 2026-12-11; HOUSE LEVELS 2026-12-12)
// You start with a bedroom. Save up to BUILD more rooms, in order: a Living room,
// a Kitchen, a Studio, a Library (RULES.house). The number of rooms is your
// HOUSE LEVEL (1 Cottage ... 5 Mansion): the outside of your house grows with it,
// on your street AND on the map, so everyone sees your progress from afar
// (house-look.js draws it), and each level opens new things to customize.
// Each room:
//   - holds RULES.room.maxFurniture pieces of its own (more space!)
//   - adds comfort (+10), so your home makes more
//   - has its own walls and floor (repaint them in Edit layout)
// Building takes time (a few game hours) while you keep playing.
// The ROOM BAR (bottom left, in your house) switches rooms.
// Comfort and sets count the furniture of ALL your rooms.
//
// Saved:
//   state.room       -> the bedroom (the same as before: old saves still work)
//   state.extraRooms -> the other rooms: { living: { colors, objects } }
//   state.house      -> { building: { room, endsAt } or null }
// The room you're looking at (currentRoomId) is not saved: the game opens in the bedroom.
// SECURITY NOTE: costs and timers are checked here, but in the browser.
// Later the server builds the rooms.
// =========================================================

let currentRoomId = "bedroom";

// The room you're in: its { colors, objects }
function homeRoom() {
  return roomData(currentRoomId) || state.room;
}

// Any room's data, or null if you haven't built it
function roomData(id) {
  if (id === "bedroom") return state.room;
  return Object.hasOwn(state.extraRooms, id) ? state.extraRooms[id] : null;
}

// The rooms you have, in order: ["bedroom", "living"]
function builtRooms() {
  return Object.keys(RULES.house.rooms).filter((id) => roomData(id));
}

// Your HOUSE LEVEL: 1 (Cottage, just the bedroom) to 5 (Mansion, all 5 rooms).
// Upstairs rooms (floor: 2) don't count: a mansion with a second floor is still level 5.
function houseLevel() {
  return builtRooms().filter((id) => !RULES.house.rooms[id].floor).length;
}

// Does your house have a second floor (any upstairs room built)?
function hasSecondFloor() {
  return builtRooms().some((id) => RULES.house.rooms[id].floor === 2);
}

// "Family house"
function houseLevelName(level) {
  const info = RULES.house.levels[Math.max(1, Math.min(level, RULES.house.levels.length - 1))];
  return info.name;
}

// Everything that opens at this house level (need: { house: level }):
// [{ name, where }] for the House tab and the "your house grew" report
function houseLevelPerks(level) {
  const perks = [];
  const isFor = (need) => need && need.house === level;
  for (const [field, styles] of Object.entries(RULES.houseStyles)) {
    for (const style of Object.values(styles)) if (isFor(style.need)) perks.push({ name: style.name + (field === "roof" ? " roof" : " walls"), where: "Edit layout in your yard" });
  }
  for (const decor of Object.values(RULES.decorations.items)) if (isFor(decor.need)) perks.push({ name: decor.icon + " " + decor.name, where: "Craft › Yard" });
  for (const [field, styles] of Object.entries(RULES.roomStyles)) {
    for (const style of Object.values(styles)) if (isFor(style.need)) perks.push({ name: style.name + " " + ROOM_STYLE_FIELDS[field].toLowerCase(), where: "Edit layout in a room" });   // room-styles.js
  }
  return perks;
}

// How long a room takes to build, in real milliseconds
function buildMs(roomId) {
  return RULES.house.rooms[roomId].hours * RULES.secondsPerGameHour * 1000;
}

// Every furniture in every room (comfort, sets, the collection)
function allRoomObjects() {
  return builtRooms().flatMap((id) => roomData(id).objects);
}

// ---------------------------------------------------------
// Building a room
// ---------------------------------------------------------
// What stops you from building a room ("" = nothing)
function whyCantBuild(roomId) {
  const room = RULES.house.rooms[roomId];
  if (!room || !room.cost) return "You have it";
  if (roomData(roomId)) return "Built";
  if (state.house.building) return state.house.building.room === roomId ? "Building..." : "Already building";
  // Rooms are built in order: each one makes your house one level bigger
  const ids = Object.keys(RULES.house.rooms);
  const before = ids.slice(0, ids.indexOf(roomId)).find((id) => !roomData(id));
  if (before) return "Build the " + RULES.house.rooms[before].name + " first";
  if (playerLevel() < room.level) return "Needs level " + room.level;   // unlocks.js
  for (const [thing, amount] of Object.entries(room.cost)) {
    const missing = amount - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Needs " + missing + " more " + thingName(thing);
  }
  return "";
}

// Pays and starts building. SECURITY: everything is checked again here.
function buildRoom(roomId) {
  if (!Object.hasOwn(RULES.house.rooms, roomId) || whyCantBuild(roomId)) return;
  for (const [thing, amount] of Object.entries(RULES.house.rooms[roomId].cost)) {
    if (thing === "gold") addGold(-amount);
    else addResource(thing, -amount);
  }
  state.house.building = { room: roomId, endsAt: Date.now() + buildMs(roomId) };
  saveState();
  updateHud();
  if (currentScene === "yard") drawRoom();   // scaffolding goes up on the house (house-look.js)
  notify("🔨 Building your " + RULES.house.rooms[roomId].name + "! It's ready in " + gameHoursText(RULES.house.rooms[roomId].hours) + ".");
  playSound("knock");
  devLog("House: building " + roomId);
}

// main.js: every second. Is the new room ready?
function houseTick() {
  const building = state.house.building;
  if (!building || Date.now() < building.endsAt) return;
  finishRoom(building.room);
}

function finishRoom(roomId) {
  const room = RULES.house.rooms[roomId];
  state.extraRooms[roomId] = {
    colors: { ...room.colors },
    // Every new room starts with a window (like your bedroom)
    objects: [{ id: "window-" + roomId, name: "Window", type: "window", x: 272, y: 16,
      colors: { frame: "#f4f1ea", glass: "#8fd3ff", sun: "#ffd93d", curtain: "#e07a5f" } }],
  };
  state.house.building = null;
  saveState();
  updateHud();   // comfort went up
  drawRoomBar();
  if (currentScene === "yard" || currentScene === "neighborhood") drawRoom();   // the house grew outside too
  const level = houseLevel();
  const perks = room.floor === 2 ? [] : houseLevelPerks(level);
  const notes = [
    { text: "+" + RULES.house.comfortPerRoom + " comfort and space for " + RULES.room.maxFurniture + " more furniture. Use the room bar (bottom left) to go there." },
    { text: room.floor === 2
      ? "🪜 Upstairs! Your mansion has a second floor now: everyone sees it from the street."
      : "🏡 Your house is now a " + houseLevelName(level) + "! It looks bigger from the street and on the neighborhood map." },
  ];
  if (perks.length) notes.push({ text: "✨ New to customize: " + perks.map((perk) => perk.name).join(", ") + "." });
  showReport({ title: room.icon + " Your " + room.name + " is ready!", gains: [], sound: "levelup", notes: notes });
  notify("🏠 Your " + room.name + " is ready! Your house is now a " + houseLevelName(level) + ".");
  devLog("House: " + roomId + " built");
}

// ---------------------------------------------------------
// Moving between rooms
// ---------------------------------------------------------
function goToRoom(roomId) {
  if (!roomData(roomId)) return;
  currentRoomId = roomId;
  if (currentScene === "room") currentScene = null;   // so enterScene draws the new room (scenes.js)
  enterScene("room");
  drawRoomBar();
  devLog("House: in the " + roomId);
}

// The room bar: one button per room (only in your house, and only with 2+ rooms)
// On a house tour it shows THEIR rooms and the way out (house-tour.js)
function drawRoomBar() {
  const bar = document.getElementById("room-bar");
  if (currentScene === "tour") {
    const html = tourBarHtml();
    bar.hidden = false;
    if (bar.dataset.lastHtml !== html) {
      bar.innerHTML = html;
      bar.dataset.lastHtml = html;
    }
    return;
  }
  const rooms = builtRooms();
  const building = state.house.building;
  const show = currentScene === "room" && (rooms.length > 1 || building);
  bar.hidden = !show;
  if (!show) return;
  let html = rooms.map((id) => {
    const room = RULES.house.rooms[id];
    const stairs = room.floor === 2 && !RULES.house.rooms[rooms[rooms.indexOf(id) - 1]].floor ? `<span class="room-stairs" title="Upstairs">🪜</span>` : "";
    return `${stairs}<button class="room-tab ${id === currentRoomId ? "chosen" : ""}" data-room="${id}" title="${room.name}${room.floor === 2 ? " (upstairs)" : ""}">${room.icon}</button>`;
  }).join("");
  if (building) {
    const left = Math.max(0, Math.ceil((building.endsAt - Date.now()) / 1000));
    html += `<span class="room-tab building" title="Building your ${RULES.house.rooms[building.room].name}">🔨 ${formatTime(left)}</span>`;
  }
  if (bar.dataset.lastHtml !== html) {
    bar.innerHTML = html;
    bar.dataset.lastHtml = html;
  }
}

// ---------------------------------------------------------
// The "House" tab in the My Home app
// ---------------------------------------------------------
function drawHouseTab() {
  const rooms = Object.entries(RULES.house.rooms).map(([id, room]) => {
    const built = !!roomData(id);
    const building = state.house.building && state.house.building.room === id;
    const reason = whyCantBuild(id);
    let action;
    if (built) {
      const count = roomData(id).objects.length;
      action = `<div class="small">✅ Built · ${count} / ${RULES.room.maxFurniture} furniture</div>
        <button class="craft-button" data-room-go="${id}">Go there</button>`;
    } else if (building) {
      const total = buildMs(id);
      const done = Math.min(100, 100 - ((state.house.building.endsAt - Date.now()) / total) * 100);
      action = `<div class="progress"><div style="width: ${done}%"></div></div>
        <div class="small">🔨 Ready in ${formatTime(Math.max(0, Math.ceil((state.house.building.endsAt - Date.now()) / 1000)))}</div>`;
    } else {
      action = `<div class="small">Level ${room.level} · ${costHtml(room.cost)} · 🔨 ${gameHoursText(room.hours)}</div>
        <button class="craft-button" data-room-build="${id}" ${reason ? "disabled" : ""}>${reason || "Build it!"}</button>`;
    }
    const upstairs = room.floor === 2 && id === Object.keys(RULES.house.rooms).find((r) => RULES.house.rooms[r].floor === 2)
      ? `<h3>🪜 The second floor</h3><p class="small">Only for a Mansion. Upstairs rooms need <b>rare materials</b> that only
          specialists find (level ${RULES.special.rare.minLevel}+): ask your neighbors!</p>` : "";
    return `${upstairs}
      <div class="recipe room-card ${built ? "built" : ""}">
        <b>${room.icon} ${room.name}</b>
        ${action}
      </div>`;
  }).join("");
  // The house level: a picture of your house from the map, and what the next level opens
  const level = houseLevel();
  const max = RULES.house.levels.length - 1;
  const next = level < max ? houseLevelPerks(level + 1) : [];
  const nextHtml = level < max
    ? `<p class="small">Next: <b>${houseLevelName(level + 1)}</b> (${level + 1} rooms). Your house grows outside, and you can use:
        ${next.map((perk) => perk.name).join(", ")}.</p>`
    : `<p class="small">The biggest house on the street! 🎉</p>`;
  return `
    <div class="house-level">
      <img class="house-level-pic" src="${miniHousePicture(withHouseInfo(myPlayer()))}" alt="">
      <div><b>${houseLevelName(level)}</b> · house level ${level} / ${max}
        <div class="small">Everyone sees your house grow, on your street and on the neighborhood map.</div></div>
    </div>
    ${nextHtml}
    <p class="small">Each room holds ${RULES.room.maxFurniture} more furniture and adds <b>+${RULES.house.comfortPerRoom} comfort</b>.
      Rooms are built in order, and each one is a bigger project.</p>
    ${rooms}`;
}

function houseClick(event) {
  const build = event.target.closest("[data-room-build]");
  const go = event.target.closest("[data-room-go]");
  if (build) { buildRoom(build.dataset.roomBuild); refreshPhone(); }
  if (go) { togglePhone(); goToRoom(go.dataset.roomGo); }
}

// ---------------------------------------------------------
// Setup (main.js calls this once, early: the room's furniture is drawn from it)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real rooms with real colors and furniture lists.
function setupHouse() {
  const saved = state.extraRooms && typeof state.extraRooms === "object" ? state.extraRooms : {};
  const clean = {};
  const wallOk = (c) => SCENE_COLOR_CHOICES.room.wall.includes(c);
  const floorOk = (c) => SCENE_COLOR_CHOICES.room.floor.includes(c);
  for (const id of Object.keys(RULES.house.rooms)) {
    if (id === "bedroom" || !Object.hasOwn(saved, id) || !saved[id] || typeof saved[id] !== "object") continue;
    const room = saved[id];
    const colors = room.colors || {};
    clean[id] = {
      colors: { wall: wallOk(colors.wall) ? colors.wall : RULES.house.rooms[id].colors.wall, floor: floorOk(colors.floor) ? colors.floor : RULES.house.rooms[id].colors.floor },
      objects: Array.isArray(room.objects)
        ? room.objects.filter((o) => o && typeof o === "object" && typeof o.id === "string" && Object.hasOwn(FURNITURE_SPRITES, o.type)
            && Number.isFinite(o.x) && Number.isFinite(o.y)).slice(0, RULES.room.maxFurniture)
        : [],
    };
  }
  state.extraRooms = clean;
  const b = state.house && state.house.building;
  const okBuilding = b && Object.hasOwn(RULES.house.rooms, b.room) && RULES.house.rooms[b.room].cost && !clean[b.room] && Number.isFinite(b.endsAt);
  state.house = { building: okBuilding ? { room: b.room, endsAt: Math.min(b.endsAt, Date.now() + buildMs(b.room)) } : null };
  saveState();

  document.getElementById("room-bar").addEventListener("click", (event) => {
    const tab = event.target.closest("[data-room]");
    if (tab) goToRoom(tab.dataset.room);
    const tourTab = event.target.closest("[data-tour-room]");   // a house tour (house-tour.js)
    if (tourTab) goToTourRoom(tourTab.dataset.tourRoom);
    if (event.target.closest("[data-tour-exit]")) enterScene("visit");
  });
}
