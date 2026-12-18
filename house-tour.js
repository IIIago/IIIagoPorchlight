// =========================================================
// HOUSE TOUR (mansion extras, 2026-12-12)
// When you visit a neighbor, knock on their door (or press "🚪 House tour")
// to look INSIDE: every room they built, with their furniture, wallpaper
// and floors. A Mansion has 5 rooms to see (and some have a second floor),
// so a big house is something to show off, not just a number.
//
// Made-up neighbors don't have saved rooms: their rooms are made from their
// id (the same every time, different for each neighbor), with more and fancier
// furniture in bigger houses. Later, with real players, the server sends the
// real rooms. A friend or neighbor can USE the things (interactions.js), never move them.
//
// Nothing here is saved.
// =========================================================

let tourRoomId = "bedroom";   // the room you're looking at on the tour

// The rooms of a player's house, in order (their house level, + upstairs for some mansions)
function tourRoomIds(player) {
  const ids = Object.keys(RULES.house.rooms);
  if (player.rooms) return ids.filter((id) => player.rooms[id]);   // a real friend: their real rooms
  const downstairs = ids.filter((id) => !RULES.house.rooms[id].floor).slice(0, player.houseLevel || 1);
  const upstairs = player.secondFloor ? ids.filter((id) => RULES.house.rooms[id].floor === 2) : [];
  return downstairs.concat(upstairs);
}

// What each kind of room is likely to have (the rest is random, from their seed)
const TOUR_FAVORITES = {
  bedroom: ["bed", "nightstand", "lamp", "wardrobe", "plant", "poster"],
  living:  ["sofa", "tv", "coffeeTable", "rug", "armchair", "bookshelf"],
  kitchen: ["fridge", "stove", "kitchenCounter", "diningTable", "fruitBowl", "teapot"],
  studio:  ["easel", "painting", "lamp", "sewingMachine", "potteryWheel", "plant"],
  library: ["bookshelf", "armchair", "globe", "typewriter", "lamp", "rug"],
  gameRoom: ["arcade", "gameConsole", "jukebox", "beanbag", "chessTable", "speakers"],
  spa:     ["plant", "monstera", "candles", "mirror", "fishbowl", "sheepskin"],
};

// A neighbor's room, made from their id (always the same). Cached: made once per room.
const tourCache = {};
function tourRoom(player, roomId) {
  if (player.rooms) return player.rooms[roomId] || player.rooms.bedroom;   // a real friend (cleaned: real-neighbors.js)
  const key = player.id + "|" + roomId;
  if (tourCache[key]) return tourCache[key];
  const seed = player.playerId * 13.7 + Object.keys(RULES.house.rooms).indexOf(roomId) * 3.1;
  const pick = (list, n) => list[Math.floor(hash(seed + n) * list.length)];
  const styles = (field) => Object.keys(RULES.roomStyles[field]);
  const look = { wallpaper: pick(styles("wallpaper"), 1), floorType: pick(styles("floorType"), 2), window: pick(styles("window"), 3), palette: pick(styles("palette"), 4) };
  const colors = { wall: pick(SCENE_COLOR_CHOICES.room.wall, 5), floor: pick(SCENE_COLOR_CHOICES.room.floor, 6) };

  // The furniture: favorites for this kind of room, then random ones. Bigger houses = more.
  const all = Object.keys(RULES.crafting.recipes).filter((id) => FURNITURE_SPRITES[id] && FURNITURE_LOOKS[id] && !FURNITURE_SPRITES[id].small
    && id !== "window" && id !== "desk" && (id !== "bed" || roomId === "bedroom"));   // beds only in the bedroom
  const wanted = [...(TOUR_FAVORITES[roomId] || []).filter((id) => all.includes(id))];
  for (let i = 0; wanted.length < 5 + (player.houseLevel || 1) * 2 && i < 60; i++) {
    const id = pick(all, 10 + i);
    if (!wanted.includes(id)) wanted.push(id);
  }
  const objects = [];
  const window = { id: "tour-window", name: "Window", type: "window", x: 272, y: 16, colors: { ...FURNITURE_LOOKS.window.colors } };
  applyWindowLook(window, look);   // room-styles.js
  objects.push(window);
  for (const [n, type] of wanted.entries()) {
    const sprite = FURNITURE_SPRITES[type];
    const spot = tourFreeSpot(objects, sprite, FURNITURE_LOOKS[type], seed + n * 7);
    if (spot) objects.push({ id: "tour-" + n, name: RULES.crafting.recipes[type].name, type, x: spot.x, y: spot.y, colors: { ...FURNITURE_LOOKS[type].colors } });
  }
  tourCache[key] = { colors, look, objects };
  return tourCache[key];
}

// A free spot for a piece (no overlap with the same layer: wall, rug or floor), or null
function tourFreeSpot(objects, sprite, looks, seed) {
  const sameLayer = (o) => {
    const s = FURNITURE_SPRITES[o.type];
    return !!s.wall === !!sprite.wall && !!s.flat === !!sprite.flat;
  };
  const free = (x, y) => x >= 4 && x + sprite.w <= WORLD.width - 4 && (sprite.wall || y + sprite.h <= 356)
    && !(x < ROOM_DOOR.x + ROOM_DOOR.w && x + sprite.w > ROOM_DOOR.x && y < ROOM_DOOR.y + ROOM_DOOR.h)   // not over the door
    && !objects.filter(sameLayer).some((o) => {
      const s = FURNITURE_SPRITES[o.type];
      return x < o.x + s.w && x + sprite.w > o.x && y < o.y + s.h && y + sprite.h > o.y;
    });
  if (free(looks.x, looks.y)) return { x: looks.x, y: looks.y };
  for (let i = 0; i < 40; i++) {
    const x = 8 + Math.floor(hash(seed + i * 1.3) * (WORLD.width - 16 - sprite.w));
    const y = sprite.wall ? 14 + Math.floor(hash(seed + i * 2.1) * Math.max(1, 100 - sprite.h)) : 140 + Math.floor(hash(seed + i * 2.1) * Math.max(1, 210 - sprite.h));
    if (free(x, y)) return { x, y };
  }
  return null;
}

// The room on screen right now
function currentTourRoom() {
  const player = visitedHouse();
  const ids = tourRoomIds(player);
  if (!ids.includes(tourRoomId)) tourRoomId = ids[0];
  return tourRoom(player, tourRoomId);
}

// Start the tour (from a visit): the first room
function startTour() {
  if (!visitedHouse() || isGuestNeighbor(visitingId)) return;   // street-visit.js: a stranger's door stays closed
  tourRoomId = "bedroom";
  enterScene("tour");
  playSound("knock");
}

function goToTourRoom(roomId) {
  if (!tourRoomIds(visitedHouse()).includes(roomId)) return;
  tourRoomId = roomId;
  currentScene = null;   // so enterScene draws the new room (scenes.js)
  enterScene("tour");
}

// The scene (scenes.js finds it in SCENES)
SCENES.tour = {
  info: () => visitedHouse().name + "'s " + RULES.house.rooms[tourRoomId].name.toLowerCase()
    + (canUseThingsHere() ? " (a house tour: try their things!)" : " (a house tour: look, don't touch!)"),
  picture: () => drawRoomPicture(currentTourRoom().colors, currentTourRoom().look),
  objects: () => currentTourRoom().objects,
  colors: () => currentTourRoom().colors,
  hotspots: [
    { ...ROOM_DOOR, title: "Back outside", click: () => enterScene("visit") },
  ],
  extras: (roomEl) => { if (helpingHere()) drawJobBuild(roomEl); },   // help-jobs.js: what you're building for a friend
  walkArea: { x1: 12, x2: 628, y1: 140, y2: 394 },
  wanderArea: { x1: 192, x2: 420, y1: 200, y2: 372 },
  entrySpot: { x: 424, y: 148 },
  exitSpot: { x: 424, y: 140 },
  doorSpot: { x: 424, y: 140 },
};

// The tour's buttons: the way out first, then one per room. They go in the same bar as your
// own rooms (house.js drawRoomBar), outside the scene: their furniture can't cover it, and on
// a phone it stays on screen while you look around (it was hidden behind a world map).
function tourBarHtml() {
  const ids = tourRoomIds(visitedHouse());
  return `<button class="room-tab tour-exit" data-tour-exit title="Back outside">🚪 Leave</button>`
    + ids.map((id) => `<button class="room-tab ${id === tourRoomId ? "chosen" : ""}" data-tour-room="${id}" title="${RULES.house.rooms[id].name}">${RULES.house.rooms[id].icon}</button>`).join("");
}

// On a visit: a little sign by the door to start the tour
function drawTourButton(roomEl) {
  const button = document.createElement("button");
  button.className = "scene-extra tour-button";
  button.textContent = "🚪 House tour";
  button.title = "Knock and look inside";
  button.style.left = worldX(352);
  button.style.top = worldY(200);
  button.addEventListener("click", startTour);
  roomEl.appendChild(button);
}
