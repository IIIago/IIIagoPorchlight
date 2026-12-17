// =========================================================
// FURNITURE STORAGE (2026-12-16): "We should have an option to remove furniture"
//
// Put a piece away, take it out again whenever you want, in any room:
//   - edit mode (✏️): tap a piece, then its 📦 button
//   - My Home › Furniture: everything in storage, with "Take out"
//
// IMPORTANT RULE: what's in storage gives NOTHING: no comfort, no set, no production.
// That works by itself, because getHomeReport (game-rules.js) only counts what's placed.
// But storage still counts as "yours": a copy in storage makes the next one cost more
// (crafting.js ownedCount), or you could hide your copies and craft cheaper.
//
// Saved: state.stored = [the whole furniture item, with its colors and its old place]
// =========================================================

const KEEP_ONE = ["desk", "bed"];   // you work at the desk and sleep in the bed: one must stay

// A yard decoration, or something for a room?
const isYardPiece = (type) => Object.hasOwn(RULES.decorations.items, type);

// Why this piece can't go to storage ("" = it can)
function whyCantStore(item) {
  if (!thingTypeName(item.type)) return "This one stays here.";   // the mailbox...
  if (tutorialActive()) return "Let's finish the tutorial first!";
  if (KEEP_ONE.includes(item.type) && allRoomObjects().filter((o) => o.type === item.type).length < 2) {
    return item.type === "desk" ? "You need a desk to work: this one stays." : "You need a bed to sleep: this one stays.";
  }
  if (state.stored.length >= RULES.room.maxStored) return "Your storage is full.";
  return "";
}

// The list this piece is in: one of your rooms, or your yard
function listWith(id) {
  return [...builtRooms().map((room) => roomData(room).objects), state.yard.objects].find((list) => list.some((o) => o.id === id));
}

function storeFurniture(id) {
  const list = listWith(id), item = list && list.find((o) => o.id === id);
  if (!item) return;
  const reason = whyCantStore(item);
  if (reason) return showMessage(reason);
  updateHomeStorage();                              // home.js: first count what it made until now
  const sets = homeReport().sets;
  list.splice(list.indexOf(item), 1);
  item.on = false;                                  // a lamp is off in a box
  state.stored.push(item);
  state.toPlace = state.toPlace.filter((other) => other !== id);
  pickedId = null;
  saveState();
  playSound("pop");
  drawRoom();
  if (editingLayout) drawColorBar();
  // Say it when a set's bonus stops: nobody should lose one without knowing
  const lost = sets.filter((set) => !homeReport().sets.includes(set)).map((set) => RULES.home.sets[set].name);
  const name = thingTypeName(item.type);           // home.js
  showMessage(lost.length ? `📦 ${name} is in storage. The ${lost.join(", ")} bonus is off until you put it back.`
    : `📦 ${name} is in storage. Find it in My Home › Furniture.`);
}

// Back into the room you're in (or the yard): it waits in edit mode, like a new piece
function takeOutFurniture(id) {
  const item = state.stored.find((o) => o.id === id);
  if (!item) return;
  const yard = isYardPiece(item.type), place = yard ? "yard" : "room";
  if (yard ? yardDecorations().length >= RULES.decorations.max : roomIsFull()) {
    return showMessage(yard ? "Your yard is full." : "This room is full. Store something first, or go to another room.");
  }
  updateHomeStorage();                              // home.js: it starts working from now
  state.stored = state.stored.filter((o) => o !== item);
  if (yard) state.yard.objects.push(item);
  else {
    Object.assign(item, findFreeSpot(FURNITURE_SPRITES[item.type], { x: item.x, y: item.y }));   // crafting.js
    if (item.type === "window") applyWindowLook(item, roomLook(homeRoom()));                     // room-styles.js
    homeRoom().objects.push(item);
  }
  state.toPlace.push(item.id);
  saveState();
  closePhoneIfOpen();                               // help-jobs.js
  if (currentScene !== place) enterScene(place);
  if (editingLayout) {                              // already editing: pick it
    pickedId = item.id;
    drawRoom();
    drawColorBar();
    cameraShowPiece(item.id);                       // mobile.js
  } else startPlacing();                            // crafting.js
}

// ---------------------------------------------------------
// Drawing
// ---------------------------------------------------------
// The buttons of the piece you tapped in edit mode (room.js, layout.js)
function pieceButtons(item) {
  return `<span class="flip-button" role="button" title="Turn it around">↔</span>`
    + (whyCantStore(item) ? "" : `<span class="store-button" role="button" title="Put it in storage">📦</span>`);
}

// In the edit bar: straight to your storage
function storageButton() {
  return state.stored.length && !tutorialActive() ? `<button class="style-chip colors-toggle" data-open-storage>📦 <span>Storage</span> (${state.stored.length})</button>` : "";
}

function openFurnitureStorage() {
  if (document.getElementById("phone").hidden) togglePhone();
  appSection = "Furniture";
  openApp("myhome");
}

// My Home › Furniture, at the top (home.js)
function drawStorageList() {
  const rows = state.stored.map((item) => `
    <div class="idea-row furniture-row">${furnitureThumb(item.type)}
      <span>${thingTypeName(item.type)} <span class="small">${isYardPiece(item.type) ? "(yard)" : "(room)"}</span></span>
      <button class="craft-button soft" data-take-out="${escapeHtml(item.id)}">Take out</button>
    </div>`).join("");
  return `
    <h3>📦 Storage (${state.stored.length})</h3>
    <p class="small">${state.stored.length ? "Things in storage give no comfort, no sets and make nothing. Take them out to use them."
      : "Want to put something away? Press ✏️ in your room or yard, tap the piece, then 📦."}</p>
    ${rows}`;
}

// ---------------------------------------------------------
// Setup (main.js calls this once, after the house)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real things, each one once, with sane numbers.
function setupFurnitureStorage() {
  const used = new Set([...allRoomObjects(), ...state.yard.objects].map((o) => o.id));
  state.stored = (Array.isArray(state.stored) ? state.stored : []).filter((o) => {
    if (!isObject(o) || typeof o.id !== "string" || used.has(o.id) || typeof o.type !== "string" || !Object.hasOwn(FURNITURE_SPRITES, o.type)) return false;
    if (!thingTypeName(o.type)) return false;                       // home.js: only things you can own
    if (!Number.isFinite(o.x) || !Number.isFinite(o.y) || !isObject(o.colors)) return false;
    used.add(o.id);
    return true;
  }).slice(0, RULES.room.maxStored);
}
