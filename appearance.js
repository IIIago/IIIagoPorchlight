// =========================================================
// APPEARANCE (a phone app)
// Change the character's face, hair, clothes and colors.
// The styles are drawn in sprites-character.js; this file is the
// menu, plus the lists of colors you can pick.
//
// Each style has arrows: ◀ Eyes: Sparkly (9 / 10) ▶
// so the screen stays small even with dozens of options later.
// Two tabs: "Face" zooms the preview in on the face, "Clothes"
// shows the whole body.
//
// SECURITY NOTE: buttons send a field and a value, e.g.
// data-look="shirt" data-value="#e76f51". A player can edit those
// in the browser, so setLook() only accepts values from the lists
// below. The server will do the same check later (and check that
// you OWN the clothes, once clothes are bought or crafted).
// =========================================================

// The colors you can pick
const SKIN_COLORS = ["#ffdbac", "#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#5c3a21"];
const HAIR_COLORS = ["#2b1d14", "#4a2c1a", "#a0522d", "#f7dc6f", "#d64545", "#8e9aaf"];
const CLOTHES_COLORS = ["#e9c46a", "#e76f51", "#ef476f", "#9b5de5", "#3d5a80", "#2a9d8f", "#264653", "#f1faee"];

// { tshirt: { name: "T-shirt", ... } } -> { tshirt: "T-shirt" }
function namesOf(styles) {
  const names = {};
  for (const id in styles) names[id] = styles[id].name;
  return names;
}

// Every look field and what's allowed in it.
// Styles: { id: name }.  Colors: a list.
const LOOK_OPTIONS = {
  face: namesOf(FACES),
  eyes: namesOf(EYES),
  nose: namesOf(NOSES),
  mouth: namesOf(MOUTHS),
  hairStyle: namesOf(HAIRS),
  beard: namesOf(BEARDS),
  accessory: namesOf(ACCESSORIES),
  top: namesOf(TOPS),
  bottom: namesOf(BOTTOMS),
  skin: SKIN_COLORS,
  hair: HAIR_COLORS,
  shirt: CLOTHES_COLORS,   // the top's color
  pants: CLOTHES_COLORS,   // the bottom's color
};

// What each tab shows, in order: [field, title]
const LOOK_TABS = {
  Face: [["skin", "Skin"], ["face", "Face shape"], ["eyes", "Eyes"], ["nose", "Nose"], ["mouth", "Mouth"],
    ["hairStyle", "Hair"], ["hair", "Hair color"], ["beard", "Facial hair"], ["accessory", "Decoration"]],
  Clothes: [["top", "Top"], ["shirt", "Top color"], ["bottom", "Bottom"], ["pants", "Bottom color"]],
};

// The open tab, and the last zoom drawn (to play the zoom animation only
// when it changes). Not saved.
let lookTab = "Face";
let lastLookZoom = null;

// Is this value allowed for this field?
function isAllowedLook(field, value) {
  if (!Object.hasOwn(LOOK_OPTIONS, field)) return false;   // not a real field
  const options = LOOK_OPTIONS[field];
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

// The arrows: the next (step 1) or previous (step -1) style, going round
// in a circle (after the last comes the first again)
function stepLook(field, step) {
  if (!Object.hasOwn(LOOK_OPTIONS, field) || Array.isArray(LOOK_OPTIONS[field])) return;   // styles only
  if (step !== 1 && step !== -1) return;                     // only one step at a time
  const ids = Object.keys(LOOK_OPTIONS[field]);
  const now = ids.indexOf(state.character.look[field]);
  const next = (Math.max(now, 0) + step + ids.length) % ids.length;
  setLook(field, ids[next]);
}

// ---------------------------------------------------------
// The app's screen
// ---------------------------------------------------------

// ◀  Eyes: Sparkly  (9 / 10)  ▶
function drawStepRow(title, field) {
  const options = LOOK_OPTIONS[field];
  const ids = Object.keys(options);
  const current = Object.hasOwn(options, state.character.look[field]) ? state.character.look[field] : ids[0];
  return `
    <div class="look-step">
      <button class="step-arrow" data-look-step="${field}" data-step="-1" title="Previous">${pixelIcon("arrow")}</button>
      <div class="step-label">
        <span class="small">${title}</span>
        <b>${options[current]}</b>
        <span class="small">${ids.indexOf(current) + 1} / ${ids.length}</span>
      </div>
      <button class="step-arrow" data-look-step="${field}" data-step="1" title="Next">${pixelIcon("arrow", "flip")}</button>
    </div>`;
}

// One little colored square per color
function drawColorRow(title, field) {
  let swatches = "";
  for (const color of LOOK_OPTIONS[field]) {
    const chosen = state.character.look[field] === color ? "chosen" : "";
    swatches += `<button class="swatch ${chosen}" style="background: ${color}"
      data-look="${field}" data-value="${color}" title="${color}"></button>`;
  }
  return `<div class="look-colors"><span class="small">${title}</span><div class="look-row">${swatches}</div></div>`;
}

function drawAppearanceApp() {
  // A big picture of the character. On the Face tab it zooms in on the face.
  const zoom = lookTab === "Face" ? "face" : "body";
  const animate = lastLookZoom !== null && zoom !== lastLookZoom ? "animate" : "";
  lastLookZoom = zoom;
  const preview = getCharacterPicture("down", "stand", false);
  const wearsDress = TOPS[state.character.look.top] && TOPS[state.character.look.top].skirt;

  let rows = "";
  for (const [field, title] of LOOK_TABS[lookTab]) {
    if (field === "bottom" && wearsDress) {   // with a dress, there's no bottom to choose
      rows += `<p class="small look-note">Bottom: the dress covers it.</p>`;
    } else if (field === "pants" && wearsDress) {
      continue;
    } else {
      rows += Array.isArray(LOOK_OPTIONS[field]) ? drawColorRow(title, field) : drawStepRow(title, field);
    }
  }

  const tabs = Object.keys(LOOK_TABS).map((tab) =>
    `<button class="look-tab ${tab === lookTab ? "chosen" : ""}" data-look-tab="${tab}">${tab}</button>`).join("");

  return `
    <div class="look-preview-box">
      <img class="look-preview ${zoom} ${animate}" src="${preview}" alt="Your character">
    </div>
    <div class="look-tabs">${tabs}</div>
    ${rows}`;
}

// The phone's click listener sends Appearance clicks here
function appearanceClick(event) {
  const step = event.target.closest("[data-look-step]");
  const tab = event.target.closest("[data-look-tab]");
  if (step) stepLook(step.dataset.lookStep, Number(step.dataset.step));
  if (tab && Object.hasOwn(LOOK_TABS, tab.dataset.lookTab)) lookTab = tab.dataset.lookTab;
  if (step || tab) refreshPhone();
}
