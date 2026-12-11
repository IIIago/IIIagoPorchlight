// =========================================================
// APPEARANCE (a phone app)
// Change the character's hair, beard, clothes and colors.
// The styles are drawn in sprites-character.js; this file is the
// menu, plus the lists of colors you can pick.
//
// SECURITY NOTE: buttons send a field and a value, e.g.
// data-look="top" data-value="dress". A player can edit those
// in the browser, so setLook() only accepts values from the lists
// below. The server will do the same check later (and check that
// you OWN the clothes, once clothes are bought or crafted).
// =========================================================

// The colors you can pick
const SKIN_COLORS = ["#ffdbac", "#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#5c3a21"];
const HAIR_COLORS = ["#2b1d14", "#4a2c1a", "#a0522d", "#f7dc6f", "#d64545", "#8e9aaf"];
const CLOTHES_COLORS = ["#e9c46a", "#e76f51", "#ef476f", "#9b5de5", "#3d5a80", "#2a9d8f", "#264653", "#f1faee"];

// Every look field and what's allowed in it.
// Styles: { id: name }.  Colors: a list.
const LOOK_OPTIONS = {
  hairStyle: HAIR_NAMES,
  beard: namesOf(BEARDS),
  top: namesOf(TOPS),
  bottom: namesOf(BOTTOMS),
  skin: SKIN_COLORS,
  hair: HAIR_COLORS,
  shirt: CLOTHES_COLORS,   // the top's color
  pants: CLOTHES_COLORS,   // the bottom's color
};

// { tshirt: { name: "T-shirt", ... } } -> { tshirt: "T-shirt" }
function namesOf(styles) {
  const names = {};
  for (const id in styles) names[id] = styles[id].name;
  return names;
}

// Is this value allowed for this field?
function isAllowedLook(field, value) {
  const options = LOOK_OPTIONS[field];
  if (!options) return false;   // not a real field
  return Array.isArray(options) ? options.includes(value) : Object.hasOwn(options, value);
}

// Changes one part of the look (if it's allowed) and saves.
// The character is redrawn by itself: it reads the look every frame.
function setLook(field, value) {
  if (!isAllowedLook(field, value)) return;
  state.character.look[field] = value;
  saveState();
  devLog("Look: " + field + " = " + value);
}

// ---------------------------------------------------------
// The app's screen
// ---------------------------------------------------------

// A title and one button per style, e.g. Hair: [Short] [Long] [Bald]
function drawStyleRow(title, field) {
  let buttons = "";
  const options = LOOK_OPTIONS[field];
  for (const id in options) {
    const chosen = state.character.look[field] === id ? "chosen" : "";
    buttons += `<button class="look-style ${chosen}" data-look="${field}" data-value="${id}">${options[id]}</button>`;
  }
  return `<h3>${title}</h3><div class="look-row">${buttons}</div>`;
}

// One little colored square per color
function drawColorRow(field) {
  let swatches = "";
  for (const color of LOOK_OPTIONS[field]) {
    const chosen = state.character.look[field] === color ? "chosen" : "";
    swatches += `<button class="swatch ${chosen}" style="background: ${color}"
      data-look="${field}" data-value="${color}" title="${color}"></button>`;
  }
  return `<div class="look-row">${swatches}</div>`;
}

function drawAppearanceApp() {
  // A big picture of the character, as it looks right now
  const preview = getCharacterPicture("down", "stand", false);
  const wearsDress = TOPS[state.character.look.top] && TOPS[state.character.look.top].skirt;

  // With a dress, there's no bottom to choose
  const bottom = wearsDress
    ? `<h3>Bottom</h3><p class="small">The dress covers it.</p>`
    : drawStyleRow("Bottom", "bottom") + drawColorRow("pants");

  return `
    <img class="look-preview" src="${preview}" alt="Your character">
    ${drawStyleRow("Hair", "hairStyle")}
    ${drawColorRow("hair")}
    ${drawStyleRow("Beard", "beard")}
    ${drawStyleRow("Top", "top")}
    ${drawColorRow("shirt")}
    ${bottom}
    <h3>Skin</h3>
    ${drawColorRow("skin")}`;
}
