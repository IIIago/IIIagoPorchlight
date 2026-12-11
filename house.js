// =========================================================
// A BIGGER HOUSE (fun pass F5, 2026-12-11)
// You start with a bedroom. Save up to BUILD more rooms: a Living room,
// a Kitchen, a Studio (RULES.house). Each one:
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
  state.house.building = { room: roomId, endsAt: Date.now() + RULES.house.buildHours * RULES.secondsPerGameHour * 1000 };
  saveState();
  updateHud();
  notify("🔨 Building your " + RULES.house.rooms[roomId].name + "! It's ready in " + RULES.house.buildHours + " game hours.");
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
  showReport({ title: room.icon + " Your " + room.name + " is ready!", gains: [], sound: "levelup",
    notes: [{ text: "+" + RULES.house.comfortPerRoom + " comfort and space for " + RULES.room.maxFurniture + " more furniture. Use the room bar (bottom left) to go there." }] });
  notify("🏠 Your " + room.name + " is ready!");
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
function drawRoomBar() {
  const bar = document.getElementById("room-bar");
  const rooms = builtRooms();
  const building = state.house.building;
  const show = currentScene === "room" && (rooms.length > 1 || building);
  bar.hidden = !show;
  if (!show) return;
  let html = rooms.map((id) => {
    const room = RULES.house.rooms[id];
    return `<button class="room-tab ${id === currentRoomId ? "chosen" : ""}" data-room="${id}" title="${room.name}">${room.icon}</button>`;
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
      const total = RULES.house.buildHours * RULES.secondsPerGameHour * 1000;
      const done = Math.min(100, 100 - ((state.house.building.endsAt - Date.now()) / total) * 100);
      action = `<div class="progress"><div style="width: ${done}%"></div></div>
        <div class="small">🔨 Ready in ${formatTime(Math.max(0, Math.ceil((state.house.building.endsAt - Date.now()) / 1000)))}</div>`;
    } else {
      action = `<div class="small">Level ${room.level} · ${costHtml(room.cost)}</div>
        <button class="craft-button" data-room-build="${id}" ${reason ? "disabled" : ""}>${reason || "Build it!"}</button>`;
    }
    return `
      <div class="recipe room-card ${built ? "built" : ""}">
        <b>${room.icon} ${room.name}</b>
        ${action}
      </div>`;
  }).join("");
  return `
    <p class="small">Save up for a bigger house! Each room holds ${RULES.room.maxFurniture} more furniture and adds
      <b>+${RULES.house.comfortPerRoom} comfort</b>. Building takes ${RULES.house.buildHours} game hours.</p>
    <p><b>Your house: ${builtRooms().length} / ${Object.keys(RULES.house.rooms).length} rooms</b></p>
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
  state.house = { building: okBuilding ? { room: b.room, endsAt: Math.min(b.endsAt, Date.now() + RULES.house.buildHours * RULES.secondsPerGameHour * 1000) } : null };
  saveState();

  document.getElementById("room-bar").addEventListener("click", (event) => {
    const tab = event.target.closest("[data-room]");
    if (tab) goToRoom(tab.dataset.room);
  });
}
