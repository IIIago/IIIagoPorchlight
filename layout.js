// =========================================================
// EDIT LAYOUT
// The ✏️ button switches "edit mode" on and off, in the room AND
// in the yard. In edit mode you DRAG things to where you want them:
//   - room: wall things (window, TV) only move on the wall,
//           everything else only on the floor
//   - yard: decorations only go on the grass
// A color bar also appears at the bottom, to repaint the room or the house.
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

// The piece you touched last in edit mode: it shows the "↔" turn button (room.js)
let pickedId = null;

// Where things can go, in world pixels (the room is 640 × 400)
const WALL_TOP = 10;      // wall things: below the ceiling trim...
const WALL_BOTTOM = 118;  // ...and above the baseboard
const FLOOR_TOP = 132;    // the floor starts here
const SNAP = 2;           // positions jump 2 pixels at a time: neater, pixel-sharp
const GRASS_TOP = 236;    // yard: below the house...
const GRASS_BOTTOM = 324; // ...and above the sidewalk (feet of the decoration)
const SMALL_TOP = 100;    // small things: their feet can go this high (on a desk top)

// Connects the button and the dragging. main.js calls this once.
function setupLayout() {
  document.getElementById("edit-button").addEventListener("click", toggleEditLayout);

  const room = document.getElementById("room");
  room.addEventListener("pointerdown", startDrag);
  room.addEventListener("pointermove", moveDrag);
  room.addEventListener("pointerup", endDrag);
  room.addEventListener("pointercancel", endDrag);   // e.g. the browser took over the touch

  // The color bar: one listener for all its swatches
  document.getElementById("edit-colors").addEventListener("click", (event) => {
    if (event.target.closest("[data-open-storage]")) return openFurnitureStorage();
    if (event.target.closest("[data-colors-toggle]")) { colorBarFolded = !colorBarFolded; return drawColorBar(); }
    const tab = event.target.closest("[data-edit-tab]");
    if (tab && (EDIT_LOOK_TABS[currentScene] || []).some((t) => t.id === tab.dataset.editTab)) { editLookTab[currentScene] = tab.dataset.editTab; playSound("click"); return drawColorBar(); }
    const style = event.target.closest("[data-style]");
    if (style) { setRoomStyle(style.dataset.style, style.dataset.id); return drawColorBar(); }   // room-styles.js
    const houseStyle = event.target.closest("[data-house-style]");
    if (houseStyle) { setHouseStyle(houseStyle.dataset.houseStyle, houseStyle.dataset.id); return drawColorBar(); }   // house-look.js
    const swatch = event.target.closest("[data-part]");
    if (!swatch) return;
    setSceneColor(swatch.dataset.part, swatch.dataset.color);   // scenes.js
    drawColorBar();                                            // show the new choice
  });
}

// The color bar can be folded up, to see the room while you move things
// (the playtest: "the palette covers the top third of the room")
let colorBarFolded = false;

// The color bar, in tabs: ONE thing of the house at a time (the first test with a friend: "it's hard
// to tell where the floor options end and the window starts"). Each tab = one card with its color
// and its styles, each with a small title.
//   color  -> the part of SCENE_COLOR_CHOICES (scenes.js)
//   styles -> [field, title] of the room styles (room-styles.js) / house: of the house styles (house-look.js)
const EDIT_LOOK_TABS = {
  room: [
    { id: "wall",   name: "Wall",   color: "wall",  styles: [["wallpaper", "Pattern"]] },
    { id: "floor",  name: "Floor",  color: "floor", styles: [["floorType", "Type"]] },
    { id: "window", name: "Window", styles: [["window", "Shape"], ["palette", "Curtains"]] },
  ],
  yard: [
    { id: "walls", name: "Walls", color: "walls", house: [["siding", "Material"]] },
    { id: "roof",  name: "Roof",  color: "roof",  house: [["roof", "Material"]] },
    { id: "door",  name: "Door",  color: "door" },
  ],
};
const editLookTab = { room: "wall", yard: "walls" };   // the open tab (not saved)

function drawColorBar() {
  const fold = placingBannerHtml() +   // crafting.js: "New: Band poster. Drag it..."
    `<div class="edit-top"><button class="style-chip colors-toggle" data-colors-toggle>${colorBarFolded ? "🎨 Colors and styles ▴" : "Hide ▾"}</button>` + storageButton() + `</div>`;   // furniture-storage.js
  const tabs = EDIT_LOOK_TABS[currentScene];
  if (colorBarFolded || !tabs) return void (document.getElementById("edit-colors").innerHTML = fold);
  const tab = tabs.find((t) => t.id === editLookTab[currentScene]) || tabs[0];
  const part = (title, inside, kind) => `<div class="edit-part"><b class="edit-part-title">${title}</b><div class="edit-${kind}">${inside}</div></div>`;
  const cardOf = (t) => (t.color ? part("Color", colorSwatches(t.color), "swatches") : "")
    + (t.styles || []).map(([field, title]) => part(title, roomStyleChips(field), "chips")).join("")   // room-styles.js
    + (t.house || []).map(([field, title]) => part(title, houseStyleChips(field), "chips")).join("");   // house-look.js
  const tabButtons = tabs.map((t) => `<button class="edit-tab ${t === tab ? "chosen" : ""}" data-edit-tab="${t.id}">${t.name}${
    t !== tab && cardOf(t).includes("new-tag") ? ` <span class="new-dot"></span>` : ""}</button>`).join("");
  document.getElementById("edit-colors").innerHTML = fold + `<div class="edit-tabs">${tabButtons}</div><div class="edit-card">${cardOf(tab)}</div>`;
}

// The color squares of one part. The yard has extra colors that open with the house level: 🔒 until then.
function colorSwatches(part) {
  const colors = SCENES[currentScene].colors();
  const paints = currentScene === "yard" ? yardPaints(part) : SCENE_COLOR_CHOICES[currentScene][part].map((color) => ({ color, house: 1 }));   // house-look.js
  return paints.map(({ color, house }) => {
    const chosen = colors[part] === color ? "chosen" : "";
    const locked = house > 1 ? whyLocked({ house }) : "";
    const fresh = isNewLook("paint:" + part + ":" + color) ? " new" : "";
    return `<button class="swatch ${chosen}${locked ? " locked" : ""}${fresh}" style="background: ${color}"
      data-part="${part}" data-color="${color}" ${locked ? `disabled title="🔒 Needs: ${locked}"` : ""}>${locked ? "🔒" : ""}</button>`;
  }).join("");
}

// Turns edit mode on or off.
function toggleEditLayout() {
  // Only your own room and yard can be edited (not a neighbor's house!)
  if (!editingLayout && !SCENES[currentScene].editable) {
    showMessage("You can only edit your own house.");
    return;
  }
  editingLayout = !editingLayout;
  if (editingLayout) track("edit:" + currentScene);   // metrics.js

  document.getElementById("room").classList.toggle("editing", editingLayout);
  document.getElementById("edit-colors").hidden = !editingLayout;
  if (editingLayout && isMobile()) colorBarFolded = true;   // a phone: see the room first, colors are one tap away
  if (editingLayout) drawColorBar();
  document.getElementById("edit-button").innerHTML = pixelIcon(editingLayout ? "check" : "pencil");
  // Done editing: you saw the new room styles, no more "NEW" (unlocks.js)
  if (!editingLayout && currentScene === "room") state.newLooks = state.newLooks.filter((key) => !key.startsWith("style:"));
  // Done: the new pieces in this room are placed (crafting.js "Place it yourself")
  if (!editingLayout && (currentScene === "room" || currentScene === "yard")) {
    const placed = new Set(piecesToPlace());
    state.toPlace = state.toPlace.filter((id) => !placed.has(id));
    saveState();
    drawRoom();
    showGains(placed);                                // purpose.js: "+0.5 gold / hour" over each new piece
  }
  if (!editingLayout && currentScene === "yard") state.newLooks = state.newLooks.filter((key) => !key.startsWith("house:") && !key.startsWith("paint:"));
  updateNewDots();
  if (!editingLayout) showMessage("Layout saved!");
  else if (editHelpOn()) {
    showMessage("Drag things to move them, ↔ turns them around, 📦 puts them away. Pick colors at the bottom. Click the check button when you're done.");
    if (state.tutorial.step === "done") state.tutorial.editHelp = (Number(state.tutorial.editHelp) || 0) + 1;
  }

  if (editingLayout) {
    sceneObjects().forEach(pieceMask);                // the pictures load now, ready for your first touch
    closeOutside();                                   // outside.js
    document.querySelectorAll(".object.selected").forEach((el) => el.classList.remove("selected"));
    if (!state.activity) rest();                      // character.js: stop and stand still
  }
  devLog("Edit layout " + (editingLayout ? "ON" : "OFF"));
  if (!editingLayout) showWaitingReport();            // notifications.js: what happened while you were editing
}

// Explain how editing works? In Ana's first day, then the first few times while her tips (💡) are on.
// After that you know it: less text on the screen (players' feedback, 2026-12-16).
const EDIT_HELP_TIMES = 3;
function editHelpOn() {
  const t = state.tutorial;
  return t.step !== "done" || (t.tips && (Number(t.editHelp) || 0) < EDIT_HELP_TIMES);
}

// Converts a mouse/finger position on the screen into world pixels.
function toWorld(event) {
  const box = document.getElementById("room").getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * WORLD.view,
    y: ((event.clientY - box.top) / box.height) * WORLD.height,
  };
}

// The piece you touch goes in front of the others it overlaps (room.js pieceDepths).
// Its number = one more than the highest. Already the last one? Nothing to change.
function bringToFront(item) {
  const highest = Math.max(0, ...sceneObjects().filter((other) => other !== item).map((other) => other.front || 0));
  if ((item.front || 0) <= highest) item.front = highest + 1;
}

// Every piece is a box, but its picture has see-through corners. With one tree in front of another, the front
// box covered the tree behind: you SAW it and couldn't grab it. So we ask the pictures: is there a painted
// pixel under the finger? masks: a picture's address -> its pixels (the 4th number of each one = how solid it is)
const masks = {};
function pieceMask(item) {
  const url = furniturePicture(item), img = tripImage(url);   // trip-scenes.js: loads a picture once
  if (!masks[url] && img.complete && img.naturalWidth) {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const pen = canvas.getContext("2d");
    pen.drawImage(img, 0, 0);
    masks[url] = pen.getImageData(0, 0, canvas.width, canvas.height);
  }
  return masks[url];                                          // (undefined while it loads)
}

// Is this piece really painted at this point of the world?
function paintedAt(item, point) {
  const mask = pieceMask(item), sprite = FURNITURE_SPRITES[item.type];
  let x = (point.x - item.x) / sprite.w;                      // 0 = its left side, 1 = its right side
  const y = (point.y - item.y) / sprite.h;
  if (!mask || x < 0 || x >= 1 || y < 0 || y >= 1) return false;
  if (item.flip) x = 1 - x;
  const pixel = Math.floor(y * mask.height) * mask.width + Math.min(mask.width - 1, Math.floor(x * mask.width));
  return mask.data[pixel * 4 + 3] > 40;
}

// The piece you see under the finger: the front one that's painted there. None? The box you touched
// (thin things, like a lamp's foot, stay easy to grab).
function pieceUnder(event, touched) {
  const point = toWorld(event), depths = pieceDepths();       // room.js
  const seen = backToFront(sceneObjects()).filter((item) => paintedAt(item, point)).sort((a, b) => depths.get(a) - depths.get(b)).pop();
  return (seen && document.getElementById(seen.id)) || touched;
}

// Mouse button / finger goes DOWN on a furniture: grab it.
function startDrag(event) {
  if (!editingLayout) return;
  const touched = event.target.closest(".object");
  if (!touched) return;
  const onButton = event.target.closest(".flip-button, .store-button");
  const el = onButton ? touched : pieceUnder(event, touched);

  const item = sceneObjects().find((obj) => obj.id === el.id);   // scenes.js
  // The "↔" button: turn it to face the other way (playtest 2: "a button to rotate").
  // Pixel art can't turn 90°, so it's a mirror, like most cozy pixel games.
  if (event.target.closest(".flip-button")) {
    item.flip = !item.flip;
    saveState();
    drawRoom();
    event.preventDefault();
    return;
  }
  // The "📦" button: into storage (furniture-storage.js)
  if (event.target.closest(".store-button")) {
    storeFurniture(item.id);
    event.preventDefault();
    return;
  }
  pickedId = item.id;
  bringToFront(item);
  document.querySelectorAll(".object.picked").forEach((other) => { if (other !== el) { other.classList.remove("picked"); other.querySelectorAll(".flip-button, .store-button").forEach((b) => b.remove()); } });
  if (!el.querySelector(".flip-button")) {
    el.classList.add("picked");
    el.insertAdjacentHTML("beforeend", pieceButtons(item));   // furniture-storage.js
  }
  const point = toWorld(event);
  // What stands on this table moves with it (crafting.js tableUnder)
  const onTop = FURNITURE_SPRITES[item.type].surface ? sceneObjects().filter((small) => tableUnder(small) === item) : [];
  drag = { item, el, grabX: point.x - item.x, grabY: point.y - item.y, onTop };
  // You see it come to the front at once, before moving it
  const depths = pieceDepths();
  for (const piece of [item, ...onTop]) document.getElementById(piece.id)?.style.setProperty("z-index", depths.get(piece));

  // "Capture": keep getting the move events even if the pointer
  // goes faster than the furniture and leaves it
  el.setPointerCapture(event.pointerId);
  el.classList.add("dragging");
  document.getElementById("edit-colors").classList.add("see-through");   // drop things behind the bar too (style.css)
  event.preventDefault();   // don't select text or scroll while dragging
}

// The pointer MOVES: move the furniture with it.
function moveDrag(event) {
  if (!drag) return;
  const point = toWorld(event);
  const place = keepInPlace(drag.item, point.x - drag.grabX, point.y - drag.grabY);

  const dx = place.x - drag.item.x, dy = place.y - drag.item.y;
  drag.item.x = place.x;
  drag.item.y = place.y;
  if (currentScene === "room") putOnTable(drag.item);   // crafting.js: a small thing hops onto the desk
  positionFurniture(drag.el, drag.item);   // room.js: moves it and fixes its depth
  for (const small of drag.onTop) {
    small.x += dx;
    small.y += dy;
    const el = document.getElementById(small.id);
    if (el) positionFurniture(el, small);
  }
}

// The pointer goes UP: drop it there and save.
function endDrag() {
  if (!drag) return;
  drag.el.classList.remove("dragging");
  document.getElementById("edit-colors").classList.remove("see-through");
  if (state.toPlace.includes(drag.item.id)) placeDragged = true;   // crafting.js: you moved a new piece
  saveState();
  noteDaily("decorate");   // daily.js
  devLog("Moved " + drag.item.name + " to " + drag.item.x + ", " + drag.item.y);
  drag = null;
  drawRoom();   // redraw: small things on tables need their depth fixed
}

// Takes where you WANT the furniture and returns where it's ALLOWED:
// inside the scene, on the wall, the floor or the grass, snapped to SNAP pixels.
function keepInPlace(item, x, y) {
  const sprite = FURNITURE_SPRITES[item.type];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const snap = (value) => Math.round(value / SNAP) * SNAP;

  x = snap(clamp(x, 4, WORLD.width - 4 - sprite.w));

  if (currentScene === "yard") {
    // Yard: the decoration's FEET (bottom edge) must be on the grass
    y = snap(clamp(y, GRASS_TOP - sprite.h, GRASS_BOTTOM - sprite.h));
  } else if (sprite.wall) {
    // Wall things: fully on the wall...
    y = snap(clamp(y, WALL_TOP, WALL_BOTTOM - sprite.h));
    // ...and not over the door: push it to the closest side
    const doorEnd = ROOM_DOOR.x + ROOM_DOOR.w;
    if (x < doorEnd && x + sprite.w > ROOM_DOOR.x) {
      const middle = x + sprite.w / 2;
      x = middle < ROOM_DOOR.x + ROOM_DOOR.w / 2 ? ROOM_DOOR.x - sprite.w : doorEnd;
    }
  } else if (sprite.flat) {
    // Rugs: fully on the floor
    y = snap(clamp(y, FLOOR_TOP, WORLD.height - 2 - sprite.h));
  } else if (sprite.small) {
    // Small things (mug, cactus...) can also stand on a desk or table,
    // whose top can be higher up, over the wall
    y = snap(clamp(y, SMALL_TOP - sprite.h, WORLD.height - 2 - sprite.h));
  } else {
    // Standing furniture: its FEET (bottom edge) must be on the floor.
    // Its top can cover the wall: that's how 3/4 view works.
    y = snap(clamp(y, FLOOR_TOP + 4 - sprite.h, WORLD.height - 2 - sprite.h));
  }
  return { x, y };
}
