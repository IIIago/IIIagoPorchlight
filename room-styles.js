// =========================================================
// ROOM STYLES (2026-12-12)
// Every room has its own look, picked in Edit layout (under the colors):
//   wallpaper -> the wall's pattern: striped, plain, dots, brick, wood panels, flowers, starry
//   floorType -> the floor: planks, checker tiles, carpet, stone, parquet, marble
//   window    -> the shape of the room's windows: classic, cottage, arched, round
//   palette   -> the windows' frame + curtain colors
// The wall and floor COLORS still come from the color swatches.
// Some styles are locked: they need a player level, some of the Collection,
// your Cooking level or your house level (RULES.roomStyles in game-rules.js, whyLocked in unlocks.js).
//
// Saved in each room: room.look = { wallpaper, floorType, window, palette }
// The windows keep their shape and colors in their own colors (item.colors.shape...),
// so they're drawn like any furniture.
//
// SECURITY NOTE: the save can be edited (a cheater could pick a locked style).
// It's only looks, and the save is checked on load. Later the server checks it.
// =========================================================

// The style fields, in the order they show in Edit layout
const ROOM_STYLE_FIELDS = { wallpaper: "Wallpaper", floorType: "Floor", window: "Window", palette: "Curtains" };

// A room's look, with the first style for anything missing or not allowed
function roomLook(room) {
  const look = room && room.look && typeof room.look === "object" ? room.look : {};
  const clean = {};
  for (const field of Object.keys(ROOM_STYLE_FIELDS)) {
    const styles = RULES.roomStyles[field];
    clean[field] = Object.hasOwn(styles, look[field]) ? look[field] : Object.keys(styles)[0];
  }
  return clean;
}

// Gives a window the room's shape and colors (when you change them, and for new windows)
function applyWindowLook(item, look) {
  const palette = RULES.roomStyles.palette[look.palette];
  item.colors = { ...item.colors, shape: look.window, frame: palette.frame, curtain: palette.curtain };
}

// Picks a style for the room you're in. SECURITY: only real styles, and not locked ones.
function setRoomStyle(field, id) {
  if (currentScene !== "room" || !Object.hasOwn(ROOM_STYLE_FIELDS, field)) return;
  const style = Object.hasOwn(RULES.roomStyles[field], id) ? RULES.roomStyles[field][id] : null;   // not "__proto__"
  if (!style || whyLocked(style.need)) return;
  const room = homeRoom();   // house.js
  room.look = { ...roomLook(room), [field]: id };
  if (field === "window" || field === "palette") {
    for (const item of room.objects) if (item.type === "window") applyWindowLook(item, room.look);
  }
  saveState();
  drawRoom();
  playSound("pop");
}

// The rows under the colors in Edit layout (layout.js): one chip per style, 🔒 = locked
function roomStyleRows() {
  const look = roomLook(homeRoom());
  return Object.entries(ROOM_STYLE_FIELDS).map(([field, title]) => {
    const chips = Object.entries(RULES.roomStyles[field]).map(([id, style]) => {
      const locked = whyLocked(style.need);
      const swatch = field === "palette" ? `<i style="background: ${style.frame}"></i><i style="background: ${style.curtain}"></i>` : "";
      return `<button class="style-chip ${look[field] === id ? "chosen" : ""} ${locked ? "locked" : ""}"
        data-style="${field}" data-id="${id}" title="${locked ? "🔒 Needs: " + locked : style.name}" ${locked ? "disabled" : ""}>${swatch}${locked ? "🔒 " : ""}${style.name}${isNewLook("style:" + field + ":" + id) ? ` <span class="new-tag">NEW</span>` : ""}</button>`;
    }).join("");
    return `<div class="color-row style-row"><span>${title}</span>${chips}</div>`;
  }).join("");
}

// Setup (main.js, after setupHouse): check every room's look, and dress the windows
function setupRoomStyles() {
  for (const id of builtRooms()) {
    const room = roomData(id);
    room.look = roomLook(room);
    for (const item of room.objects) if (item.type === "window") applyWindowLook(item, room.look);
  }
  saveState();
}
