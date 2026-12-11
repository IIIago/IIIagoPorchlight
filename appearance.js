// =========================================================
// APPEARANCE (a phone app)
// Change the character's face, hair, clothes and colors.
// The styles are drawn in sprites-character.js; this file is the
// menu, plus the lists of colors you can pick.
//
// You change ONE part at a time: pick it with a chip (Eyes, Mouth...),
// then use its arrows ◀ Eyes: Sparkly (9 / 10) ▶ and/or its colors.
// Everything fits under the preview, so you never scroll away from
// your face. The preview zooms on the part: the eyes, the mouth, the
// head, or the whole body for clothes.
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

// The parts you can change, one at a time, in two tabs.
//   style -> the field changed with the arrows (or none)
//   color -> the field changed with the color squares (or none)
//   zoom  -> where the preview zooms: "head", "eyes", "mouth" or "body"
const LOOK_PARTS = {
  Face: {
    skin:      { name: "Skin",       color: "skin",      zoom: "head" },
    face:      { name: "Shape",      style: "face",      zoom: "head" },
    eyes:      { name: "Eyes",       style: "eyes",      zoom: "eyes" },
    nose:      { name: "Nose",       style: "nose",      zoom: "mouth" },
    mouth:     { name: "Mouth",      style: "mouth",     zoom: "mouth" },
    hair:      { name: "Hair",       style: "hairStyle", color: "hair", zoom: "head" },
    beard:     { name: "Beard",      style: "beard",     color: "hair", zoom: "mouth" },
    accessory: { name: "Extras",     style: "accessory", zoom: "head" },
  },
  Clothes: {
    top:    { name: "Top",    style: "top",    color: "shirt", zoom: "body" },
    bottom: { name: "Bottom", style: "bottom", color: "pants", zoom: "body" },
  },
};

// The open tab and part, and the zoom drawn last time (so the preview
// can glide from the old zoom to the new one). Not saved.
let lookTab = "Face";
let lookPart = { Face: "eyes", Clothes: "top" };   // the part open in each tab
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
  updateFaceButton();   // hud.js: your face in the HUD changes too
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
  const parts = LOOK_PARTS[lookTab];
  const partId = lookPart[lookTab];
  const part = parts[partId];

  // The preview zooms on the part you're changing. If the zoom changed, the
  // picture starts at the OLD zoom and glides to the new one (the CSS
  // "transition" animates it; setTimeout switches the class right after drawing).
  const zoom = part.zoom;
  const from = lastLookZoom && lastLookZoom !== zoom ? lastLookZoom : zoom;
  if (from !== zoom) {
    setTimeout(() => {
      const img = document.querySelector(".look-preview[data-zoom-to]");
      if (img) img.className = "look-preview zoom-" + img.dataset.zoomTo;
    }, 30);
  }
  lastLookZoom = zoom;
  const preview = getCharacterPicture("down", "stand", false);

  const tabs = Object.keys(LOOK_PARTS).map((tab) =>
    `<button class="look-tab ${tab === lookTab ? "chosen" : ""}" data-look-tab="${tab}">${tab}</button>`).join("");
  const chips = Object.entries(parts).map(([id, p]) =>
    `<button class="look-chip ${id === partId ? "chosen" : ""}" data-look-part="${id}">${p.name}</button>`).join("");

  // The open part: its arrows and/or its colors
  const wearsDress = TOPS[state.character.look.top] && TOPS[state.character.look.top].skirt;
  let controls = "";
  if (partId === "bottom" && wearsDress) {
    controls = `<p class="small look-note">The dress covers the bottom.</p>`;   // nothing to choose
  } else {
    if (part.style) controls += drawStepRow(part.name, part.style);
    if (part.color) controls += drawColorRow(part.style ? "Color" : part.name, part.color);
  }

  return `
    <div class="look-preview-box">
      <img class="look-preview zoom-${from}" ${from !== zoom ? `data-zoom-to="${zoom}"` : ""} src="${preview}" alt="Your character">
    </div>
    <div class="look-tabs">${tabs}</div>
    <div class="look-chips">${chips}</div>
    ${controls}`;
}

// The phone's click listener sends Appearance clicks here
function appearanceClick(event) {
  const step = event.target.closest("[data-look-step]");
  const tab = event.target.closest("[data-look-tab]");
  const chip = event.target.closest("[data-look-part]");
  if (step) stepLook(step.dataset.lookStep, Number(step.dataset.step));
  if (tab && Object.hasOwn(LOOK_PARTS, tab.dataset.lookTab)) lookTab = tab.dataset.lookTab;
  if (chip && Object.hasOwn(LOOK_PARTS[lookTab], chip.dataset.lookPart)) lookPart[lookTab] = chip.dataset.lookPart;
  if (step || tab || chip) refreshPhone();
}
