// =========================================================
// ROOM
// Draws the room and its furniture from state.room (as pixel art),
// and lets you click an item to select it.
// =========================================================

// The picture of one furniture, drawn with its own colors (sprites-furniture.js).
// "variant" = "normal", or "on" (lamp), "on1"/"on2" (TV), "roll" (ball)
function furniturePicture(item, variant = "normal") {
  const sprite = FURNITURE_SPRITES[item.type];
  const key = [item.type, variant, JSON.stringify(item.colors)].join("|");
  return cachedPicture(key, sprite.w, sprite.h, (p) => sprite.draw(p, item.colors, variant));
}

// Shows a different variant of a furniture's picture (e.g. the lamp "on").
function showFurnitureVariant(item, variant) {
  const el = document.getElementById(item.id);
  if (el) el.style.backgroundImage = "url(" + furniturePicture(item, variant) + ")";
}

// Puts a furniture element at its item's position, with its size and depth.
// Edit layout (layout.js) calls this too, while you drag furniture.
function positionFurniture(el, item) {
  const sprite = FURNITURE_SPRITES[item.type];

  // Position (x, y = top-left corner) and size, in world pixels -> % of the room
  el.style.left = worldX(item.x);
  el.style.top = worldY(item.y);
  el.style.width = worldX(sprite.w);
  el.style.height = worldY(sprite.h);

  // DEPTH: things lower on the screen are drawn in front ("z-index").
  // We use the furniture's bottom edge. Flat things (the carpet) stay under all.
  el.style.zIndex = sprite.flat ? 1 : item.y + sprite.h;
}

// Builds ONE furniture element from its data and returns it.
function createFurnitureElement(item) {
  const el = document.createElement("div");
  el.className = "object " + item.type;   // e.g. "object desk"
  el.id = item.id;
  positionFurniture(el, item);

  el.style.backgroundImage = "url(" + furniturePicture(item, item.on ? "on" : "normal") + ")";
  if (item.on) el.classList.add("on");   // a lamp left on stays on

  el.addEventListener("click", () => selectFurniture(item));
  return el;
}

// The door is part of the room's picture (sprites-furniture.js), so we put
// an invisible clickable box over it (world pixels, door + doormat).
const DOOR = { x: 198, y: 18, w: 28, h: 52 };

function createDoor() {
  const door = document.createElement("div");
  door.id = "door";
  door.title = "Go outside";
  door.style.left = worldX(DOOR.x);
  door.style.top = worldY(DOOR.y);
  door.style.width = worldX(DOOR.w);
  door.style.height = worldY(DOOR.h);
  door.addEventListener("click", () => {
    if (editingLayout) return;   // the door can't be used while editing (layout.js)
    openOutside();               // the gathering menu (outside.js)
  });
  return door;
}

// Draws the whole room from state.room.
function drawRoom() {
  const roomEl = document.getElementById("room");

  // The room itself (wall, floor, door) is one big picture
  roomEl.style.backgroundImage = "url(" + drawRoomPicture(state.room.colors) + ")";
  if (!document.getElementById("door")) roomEl.appendChild(createDoor());

  // Remove old furniture, then add every item again
  roomEl.querySelectorAll(".object").forEach((el) => el.remove());
  state.room.objects.forEach((item) => roomEl.appendChild(createFurnitureElement(item)));
}

// Highlights the clicked item and shows its name.
function selectFurniture(item) {
  if (editingLayout) return;   // while editing, clicks only move furniture (layout.js)

  document.querySelectorAll(".object.selected")
    .forEach((el) => el.classList.remove("selected"));

  document.getElementById(item.id).classList.add("selected");
  document.getElementById("info").textContent = "Selected: " + item.name;

  // If the furniture can be used, send the character to use it (character.js)
  // (not while it's busy with a timed activity, like work or study)
  if (getSpot(item) && state.activity) {
    document.getElementById("info").textContent = "Busy! Wait for the timer.";
  } else if (getSpot(item)) {
    goUse(item);
  }
}
