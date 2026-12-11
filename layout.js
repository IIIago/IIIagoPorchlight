// =========================================================
// EDIT LAYOUT
// The ✏️ button switches "edit mode" on and off.
// In edit mode you DRAG furniture to where you want it:
//   - wall things (window, TV) only move on the wall
//   - everything else only moves on the floor
//
// Dragging uses "pointer events": they work for the mouse AND
// for fingers on a touch screen.
//
// SECURITY NOTE: positions are saved in the browser, so a player
// could put furniture anywhere by editing the save. Harmless for
// now; the server will check positions later.
// =========================================================

// true while edit mode is on (room.js and character.js read this)
let editingLayout = false;

// The furniture being dragged right now, or null:
//   { item, el, grabX, grabY }  grab = where you grabbed it, from its corner
let drag = null;

// Where things can go, in world pixels (the room is 320 × 200)
const WALL_TOP = 4;      // wall things: below the ceiling trim...
const WALL_BOTTOM = 60;  // ...and above the baseboard
const FLOOR_TOP = 66;    // the floor starts here
const SNAP = 2;          // positions jump 2 pixels at a time: neater, pixel-sharp

// Connects the button and the dragging. main.js calls this once.
function setupLayout() {
  document.getElementById("edit-button").addEventListener("click", toggleEditLayout);

  const room = document.getElementById("room");
  room.addEventListener("pointerdown", startDrag);
  room.addEventListener("pointermove", moveDrag);
  room.addEventListener("pointerup", endDrag);
  room.addEventListener("pointercancel", endDrag);   // e.g. the browser took over the touch
}

// Turns edit mode on or off.
function toggleEditLayout() {
  editingLayout = !editingLayout;

  document.getElementById("room").classList.toggle("editing", editingLayout);
  document.getElementById("edit-button").textContent = editingLayout ? "✅" : "✏️";
  document.getElementById("info").textContent = editingLayout
    ? "Drag furniture to move it. Click ✅ when you're done."
    : "Layout saved!";

  if (editingLayout) {
    closeOutside();                                   // outside.js
    document.querySelectorAll(".object.selected").forEach((el) => el.classList.remove("selected"));
    if (!state.activity) rest();                      // character.js: stop and stand still
  }
  devLog("Edit layout " + (editingLayout ? "ON" : "OFF"));
}

// Converts a mouse/finger position on the screen into world pixels.
function toWorld(event) {
  const box = document.getElementById("room").getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * WORLD.width,
    y: ((event.clientY - box.top) / box.height) * WORLD.height,
  };
}

// Mouse button / finger goes DOWN on a furniture: grab it.
function startDrag(event) {
  if (!editingLayout) return;
  const el = event.target.closest(".object");
  if (!el) return;

  const item = state.room.objects.find((obj) => obj.id === el.id);
  const point = toWorld(event);
  drag = { item, el, grabX: point.x - item.x, grabY: point.y - item.y };

  // "Capture": keep getting the move events even if the pointer
  // goes faster than the furniture and leaves it
  el.setPointerCapture(event.pointerId);
  el.classList.add("dragging");
  event.preventDefault();   // don't select text or scroll while dragging
}

// The pointer MOVES: move the furniture with it.
function moveDrag(event) {
  if (!drag) return;
  const point = toWorld(event);
  const place = keepInPlace(drag.item, point.x - drag.grabX, point.y - drag.grabY);

  drag.item.x = place.x;
  drag.item.y = place.y;
  positionFurniture(drag.el, drag.item);   // room.js: moves it and fixes its depth
}

// The pointer goes UP: drop it there and save.
function endDrag() {
  if (!drag) return;
  drag.el.classList.remove("dragging");
  saveState();
  devLog("Moved " + drag.item.name + " to " + drag.item.x + ", " + drag.item.y);
  drag = null;
}

// Takes where you WANT the furniture and returns where it's ALLOWED:
// inside the room, on the wall or on the floor, snapped to SNAP pixels.
function keepInPlace(item, x, y) {
  const sprite = FURNITURE_SPRITES[item.type];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const snap = (value) => Math.round(value / SNAP) * SNAP;

  x = snap(clamp(x, 2, WORLD.width - 2 - sprite.w));

  if (sprite.wall) {
    // Wall things: fully on the wall...
    y = snap(clamp(y, WALL_TOP, WALL_BOTTOM - sprite.h));
    // ...and not over the door: push it to the closest side
    const doorEnd = DOOR.x + DOOR.w;
    if (x < doorEnd && x + sprite.w > DOOR.x) {
      const middle = x + sprite.w / 2;
      x = middle < DOOR.x + DOOR.w / 2 ? DOOR.x - sprite.w : doorEnd;
    }
  } else if (sprite.flat) {
    // Rugs: fully on the floor
    y = snap(clamp(y, FLOOR_TOP, WORLD.height - 1 - sprite.h));
  } else {
    // Standing furniture: its FEET (bottom edge) must be on the floor.
    // Its top can cover the wall: that's how 3/4 view works.
    y = snap(clamp(y, FLOOR_TOP + 2 - sprite.h, WORLD.height - 1 - sprite.h));
  }
  return { x, y };
}
