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
// (new colors go at the END: made-up neighbors pick by place in the list, neighborhood.js)
const SKIN_COLORS = ["#ffdbac", "#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#5c3a21",
  "#fbe6d4", "#a86d3c", "#40271a", "#dcd3ec"];                                  // the last: pale like a vampire
const HAIR_COLORS = ["#2b1d14", "#4a2c1a", "#a0522d", "#f7dc6f", "#d64545", "#8e9aaf",
  "#262a45", "#f3ead2", "#e0762f", "#f08cb4", "#8a5bd1", "#4a7fd6", "#2f9e97", "#6aa84f"];
const CLOTHES_COLORS = ["#e9c46a", "#e76f51", "#ef476f", "#9b5de5", "#3d5a80", "#2a9d8f", "#264653", "#f1faee",
  "#2b2735", "#8c2333", "#4b2e6b", "#3f6b45", "#8a5a3b", "#8d93a8", "#f7a8c4", "#c9a7eb", "#a8dcc0", "#7fc4ee"];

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
  hat: namesOf(HATS),
  top: namesOf(TOPS),
  bottom: namesOf(BOTTOMS),
  skin: SKIN_COLORS,
  hair: HAIR_COLORS,
  shirt: CLOTHES_COLORS,   // the top's color
  pants: CLOTHES_COLORS,   // the bottom's color
  // New (2026-12-23). A new field also goes at the end.
  shoes: namesOf(SHOES),
  back: namesOf(BACKS),
  eyeColor: EYE_COLORS,    // sprites-character.js
};

// ---------------------------------------------------------
// OUTFITS: whole sets of clothes, one tap (friends asked for goth clothes, and fairy tale ones).
// Only clothes and their colors: your face and hair stay yours. A set with a locked piece can be
// tried on, to see what you're playing for. The neighbors wear them too (neighborhood.js).
// ---------------------------------------------------------
const outfit = (name, top, shirt, bottom, pants, shoes, hat = "none", back = "none") => ({ name, look: { top, shirt, bottom, pants, shoes, hat, back } });
const OUTFITS = {
  cozy:     outfit("Cozy day",       "hoodie", "#c9a7eb", "joggers", "#8d93a8", "sneakers", "beanie"),
  goth:     outfit("Midnight",       "gothDress", "#8c2333", "skirt", "#2b2735", "boots"),
  punk:     outfit("Rock show",      "bandTee", "#ef476f", "ripped", "#2b2735", "boots"),
  lace:     outfit("Black lace",     "corset", "#9b5de5", "laceSkirt", "#9b5de5", "boots", "bow"),
  fairy:    outfit("Forest fairy",   "fairyDress", "#f7a8c4", "petalSkirt", "#f7a8c4", "ballet"),
  blossom:  outfit("Blossom",        "crop", "#a8dcc0", "petalSkirt", "#f7a8c4", "ballet", "bow"),
  sailor:   outfit("Seaside",        "polo", "#3d5a80", "skirt", "#3d5a80", "leather", "beret"),
  picnic:   outfit("Picnic",         "sundress", "#7fc4ee", "skirt", "#7fc4ee", "sandals"),
  farmer:   outfit("Farm day",       "shirt", "#e76f51", "overalls", "#3d5a80", "rain", "bucketHat"),
  office:   outfit("Big meeting",    "suit", "#3d5a80", "pants", "#3d5a80", "leather"),
  sporty:   outfit("Match day",      "jersey", "#2a9d8f", "shorts", "#264653", "sneakers", "cap"),
  winter:   outfit("Snow day",       "puffer", "#e76f51", "jeans", "#3d5a80", "boots", "beanie"),
  retro:    outfit("Flower power",   "shirt", "#e9c46a", "flares", "#8a5a3b", "sandals"),
  // With something to earn first
  vampire:  outfit("Vampire",        "corset", "#8c2333", "leatherPants", "#8c2333", "platforms", "none", "batWings"),
  bones:    outfit("Skeleton",       "skeleton", "#2b2735", "stripedTights", "#9b5de5", "platforms", "horns"),
  butterfly: outfit("Fairy queen",   "fairyDress", "#c9a7eb", "tutu", "#c9a7eb", "ballet", "flowerCrown", "fairyWings"),
  princess: outfit("Royal ball",     "gown", "#f7a8c4", "tutu", "#f7a8c4", "glass", "tiara"),
  prince:   outfit("Young prince",   "prince", "#3d5a80", "breeches", "#3d5a80", "leather", "crown", "cape"),
  wizard:   outfit("Wizard",         "robe", "#4b2e6b", "pants", "#4b2e6b", "elf", "witchHat"),
  festival: outfit("Festival night", "kimono", "#264653", "skirt", "#264653", "sandals"),
  gentleman: outfit("Old mansion",   "suit", "#2b2735", "pants", "#2b2735", "leather", "topHat", "cape"),
};
// What an outfit still needs: { "Bat wings": "level 3", ... }
function outfitNeeds(id) {
  const needs = {};
  for (const [field, value] of Object.entries(OUTFITS[id].look)) {
    const why = lookLocked(field, value);
    if (why) needs[LOOK_OPTIONS[field][value]] = why;
  }
  return needs;
}

// The parts you can change, one at a time, in two tabs.
//   style -> the field changed with the arrows (or none)
//   color -> the field changed with the color squares (or none)
//   zoom  -> where the preview zooms: "head", "eyes", "mouth" or "body"
const LOOK_PARTS = {
  Face: {
    skin:      { name: "Skin",       color: "skin",      zoom: "head" },
    face:      { name: "Shape",      style: "face",      zoom: "head" },
    eyes:      { name: "Eyes",       style: "eyes",      color: "eyeColor", zoom: "eyes" },
    nose:      { name: "Nose",       style: "nose",      zoom: "mouth" },
    mouth:     { name: "Mouth",      style: "mouth",     zoom: "mouth" },
    hair:      { name: "Hair",       style: "hairStyle", color: "hair", zoom: "head" },
    beard:     { name: "Beard",      style: "beard",     color: "hair", zoom: "mouth" },
    accessory: { name: "Extras",     style: "accessory", zoom: "head" },
  },
  Clothes: {
    outfit: { name: "Outfits", outfits: true,  zoom: "body" },
    top:    { name: "Top",    style: "top",    color: "shirt", zoom: "body" },
    bottom: { name: "Bottom", style: "bottom", color: "pants", zoom: "body" },
    shoes:  { name: "Shoes",  style: "shoes",  zoom: "feet" },
    hat:    { name: "Hat",    style: "hat",    zoom: "head" },
    back:   { name: "Back",   style: "back",   zoom: "body" },
  },
};

// The open tab and part, and the zoom drawn last time (so the preview
// can glide from the old zoom to the new one). Not saved.
let lookTab = "Face";
let lookPart = { Face: "eyes", Clothes: "outfit" };   // the part open in each tab
let lastLookZoom = null;

// A locked style you're LOOKING at with the arrows (you can see it on you in the preview,
// but you can't wear it yet): { field, value } or null. Not saved. field "outfit" = a whole outfit.
let tryOn = null;

// What a style still needs ("" = you can wear it). RULES.lockedLooks + whyLocked (unlocks.js)
function lookLocked(field, value) {
  const locked = RULES.lockedLooks[field];
  return locked && locked[value] ? whyLocked(locked[value]) : "";
}

// Is this value allowed for this field? (a real one, and not locked)
function isAllowedLook(field, value) {
  if (!Object.hasOwn(LOOK_OPTIONS, field)) return false;   // not a real field
  const options = LOOK_OPTIONS[field];
  const real = Array.isArray(options) ? options.includes(value) : Object.hasOwn(options, value);
  return real && !lookLocked(field, value);
}

// Changes one part of the look (if it's allowed) and saves.
// The character is redrawn by itself: it reads the look every frame.
function setLook(field, value) {
  if (!isAllowedLook(field, value)) return;
  state.character.look[field] = value;
  saveState();
  updateFaceButton();   // hud.js: your face in the HUD changes too
  noteDaily("look");    // daily.js
  shareLookSoon();
  devLog("Look: " + field + " = " + value);
}

// Friends should see new clothes soon (playtest: "they didn't see my outfit").
// We wait a few seconds so clicking through 10 styles sends only the last one.
let shareLookTimer = null;
function shareLookSoon() {
  if (!online.user) return;
  clearTimeout(shareLookTimer);
  shareLookTimer = setTimeout(() => {
    sendLook();                          // live.js: friends online now see it at once
    publishProfile().catch(() => {});    // real-neighbors.js: everyone else on their next refresh
  }, 3000);
}

// The arrows: the next (step 1) or previous (step -1) style, going round
// in a circle (after the last comes the first again). A LOCKED style is only
// "tried on" (shown with a lock): your look stays what it was.
function stepLook(field, step) {
  if (!Object.hasOwn(LOOK_OPTIONS, field) || Array.isArray(LOOK_OPTIONS[field])) return;   // styles only
  if (step !== 1 && step !== -1) return;                     // only one step at a time
  const ids = Object.keys(LOOK_OPTIONS[field]);
  const from = tryOn && tryOn.field === field ? tryOn.value : state.character.look[field];
  const next = ids[(Math.max(ids.indexOf(from), 0) + step + ids.length) % ids.length];
  if (lookLocked(field, next)) { tryOn = { field, value: next }; return; }
  tryOn = null;
  setLook(field, next);
}

// The look with the style you're trying on (for the preview)
function previewLook() {
  if (tryOn && tryOn.field === "outfit") return { ...state.character.look, ...OUTFITS[tryOn.value].look };
  return tryOn ? { ...state.character.look, [tryOn.field]: tryOn.value } : state.character.look;
}

// ---------------------------------------------------------
// The app's screen
// ---------------------------------------------------------

// ◀  Eyes: Sparkly  (9 / 10)  ▶
function drawStepRow(title, field) {
  const options = LOOK_OPTIONS[field];
  const ids = Object.keys(options);
  const looking = tryOn && tryOn.field === field ? tryOn.value : state.character.look[field];
  const current = Object.hasOwn(options, looking) ? looking : ids[0];
  const locked = lookLocked(field, current);
  const fresh = isNewLook(field + ":" + current);   // unlocks.js: just opened? say it once, then it's seen
  if (fresh) seeLater(field + ":" + current);
  // Looking at a style you CAN wear (e.g. the chip jumped to a new hat): a button to put it on
  const wear = tryOn && tryOn.field === field && !locked ? `<button class="craft-button" data-look-wear="${field}">👕 Wear it</button>` : "";
  return `
    <div class="look-step">
      <button class="step-arrow" data-look-step="${field}" data-step="-1" title="Previous">${pixelIcon("arrow")}</button>
      <div class="step-label">
        <span class="small">${title}</span>
        <b>${locked ? "🔒 " : ""}${options[current]}${fresh ? ` <span class="new-tag">NEW</span>` : ""}</b>
        <span class="small">${locked ? "Needs: " + locked : ids.indexOf(current) + 1 + " / " + ids.length}</span>
      </div>
      <button class="step-arrow" data-look-step="${field}" data-step="1" title="Next">${pixelIcon("arrow", "flip")}</button>
    </div>${wear}`;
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

// ALL the styles of the part, as small pictures of YOU wearing each one (the first test with a
// friend: "use the empty space to show the thing you're picking"). A tap wears it; a locked one
// is only tried on, like with the arrows. Each picture shows only the part: the eyes, the mouth,
// the head, or the whole body for clothes.
// The part of the 32 × 48 picture to show: [x, y, width, height]
const LOOK_CROPS = { head: [4, 0, 24, 24], eyes: [9, 6, 14, 14], mouth: [9, 9, 14, 14], body: [0, 0, 32, 48], feet: [7, 30, 18, 18] };
// The crop as CSS (background-size and -position in %, so it fits any tile size)
function lookCropStyle(zoom, look) {
  const [x, y, w, h] = LOOK_CROPS[zoom] || LOOK_CROPS.head;
  return `background-image: url(${getCharacterPicture("down", "stand", false, look, "healthy")}); background-size: ${(3200 / w).toFixed(1)}% ${(4800 / h).toFixed(1)}%; background-position: ${w < 32 ? ((x / (32 - w)) * 100).toFixed(1) : 0}% ${h < 48 ? ((y / (48 - h)) * 100).toFixed(1) : 0}%`;
}

// The OUTFITS: a gallery of whole sets, with their names
function drawOutfits() {
  const trying = tryOn && tryOn.field === "outfit" ? tryOn.value : null;
  const wearing = (set) => Object.entries(set.look).every(([field, value]) => state.character.look[field] === value);
  const needs = trying ? Object.entries(outfitNeeds(trying)) : [];
  const note = trying ? `<div class="look-needs"><b>🔒 ${OUTFITS[trying].name}</b>${needs.map(([piece, why]) => `<span class="small"><span>${piece}</span>: <span>${why}</span></span>`).join("")}</div>` : "";
  const tiles = Object.entries(OUTFITS).map(([id, set]) => {
    const locked = Object.keys(outfitNeeds(id)).length > 0;
    return `<button class="look-option tall outfit ${id === trying || (!trying && wearing(set)) ? "chosen" : ""} ${locked ? "locked" : ""}" data-look-outfit="${id}" title="${set.name}">
      <span class="look-crop" style="${lookCropStyle("body", { ...state.character.look, ...set.look })}"></span><span class="outfit-name">${set.name}</span>${locked ? `<span class="look-lock">🔒</span>` : ""}</button>`;
  }).join("");
  return `${note}<p class="small look-gallery-title">A whole set in one tap. Then change any piece you like:</p><div class="look-gallery outfits">${tiles}</div>`;
}

// A tap on an outfit: wear it all, or only try it on (a piece is locked)
function pickOutfit(id) {
  if (!Object.hasOwn(OUTFITS, id)) return;
  if (Object.keys(outfitNeeds(id)).length) { tryOn = { field: "outfit", value: id }; return; }
  tryOn = null;
  for (const [field, value] of Object.entries(OUTFITS[id].look)) setLook(field, value);   // each one is checked there
  playSound("pop");
}

function drawLookGallery(field, zoom) {
  const options = LOOK_OPTIONS[field];
  const showing = tryOn && tryOn.field === field ? tryOn.value : state.character.look[field];
  const tiles = Object.entries(options).map(([id, name]) => {
    const locked = lookLocked(field, id);
    // (your hair without the hat, your shoes without a long dress: see what you're choosing)
    const hide = field === "hairStyle" ? { hat: "none" } : field === "shoes" ? { top: "tshirt", bottom: "shorts" } : {};
    return `<button class="look-option ${id === showing ? "chosen" : ""} ${locked ? "locked" : ""} ${zoom === "body" ? "tall" : ""}" data-look-pick="${field}" data-value="${id}" title="${name}">
      <span class="look-crop" style="${lookCropStyle(zoom, { ...state.character.look, ...hide, [field]: id })}"></span>${locked ? `<span class="look-lock">🔒</span>` : ""}${isNewLook(field + ":" + id) ? `<span class="new-dot"></span>` : ""}</button>`;
  }).join("");
  return `<p class="small look-gallery-title">Tap one to try it:</p><div class="look-gallery">${tiles}</div>`;
}

// A tap on a picture of the gallery. SECURITY: only real styles (setLook checks it again)
function pickLook(field, value) {
  if (!Object.hasOwn(LOOK_OPTIONS, field) || Array.isArray(LOOK_OPTIONS[field]) || !Object.hasOwn(LOOK_OPTIONS[field], value)) return;
  if (lookLocked(field, value)) { tryOn = { field, value }; return; }
  tryOn = null;
  setLook(field, value);
  playSound("pop");
}

// "NEW" tags (unlocks.js): does a tab have a part with a new style?
const newTag = (yes) => (yes ? ` <span class="new-tag">NEW</span>` : "");
const partsWithNew = (parts) => Object.values(parts).some((p) => p.style && hasNewLook(p.style + ":"));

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
  const preview = getCharacterPicture("down", "stand", false, previewLook());   // a locked style you try on shows too

  const tabs = Object.keys(LOOK_PARTS).map((tab) =>
    `<button class="look-tab ${tab === lookTab ? "chosen" : ""}" data-look-tab="${tab}">${tab}${newTag(partsWithNew(LOOK_PARTS[tab]))}</button>`).join("");
  const chips = Object.entries(parts).map(([id, p]) =>
    `<button class="look-chip ${id === partId ? "chosen" : ""}" data-look-part="${id}">${p.name}${newTag(p.style && hasNewLook(p.style + ":"))}</button>`).join("");

  // The open part: its arrows and/or its colors
  const wearsDress = TOPS[state.character.look.top] && TOPS[state.character.look.top].skirt && !TOPS[state.character.look.top].skirt.open;   // (an open coat shows the legs)
  let controls = "";
  if (partId === "bottom" && wearsDress) {
    controls = `<p class="small look-note">Your ${TOPS[state.character.look.top].name.toLowerCase()} covers the bottom.</p>`;   // nothing to choose
  } else if (part.outfits) {
    controls = drawOutfits();
  } else {
    if (part.style) controls += drawStepRow(part.name, part.style);
    if (part.color) controls += drawColorRow(part.style ? "Color" : part.name, part.color);
    if (part.style) controls += drawLookGallery(part.style, part.zoom);
  }

  return `
    <div class="look-preview-box">
      <img class="look-preview zoom-${from}" ${from !== zoom ? `data-zoom-to="${zoom}"` : ""} src="${preview}" alt="Your character">
    </div>
    <div class="look-tabs">${tabs}</div>
    <div class="look-chips">${chips}</div>
    ${controls}`;
}

// SECURITY: on load, any look that isn't allowed (not a real style, or locked) goes back
// to the default (main.js calls this after the Collection and food are loaded)
function checkLook() {
  const fresh = { hat: "none", top: "tshirt", accessory: "none" };
  for (const field of Object.keys(LOOK_OPTIONS)) {
    const value = state.character.look[field];
    if (!isAllowedLook(field, value)) {
      const options = LOOK_OPTIONS[field];
      state.character.look[field] = fresh[field] || (Array.isArray(options) ? options[0] : Object.keys(options)[0]);
    }
  }
}

// The phone's click listener sends Appearance clicks here
function appearanceClick(event) {
  const pick = event.target.closest("[data-look-pick]");
  if (pick) { pickLook(pick.dataset.lookPick, pick.dataset.value); return refreshPhone(); }
  const set = event.target.closest("[data-look-outfit]");
  if (set) { pickOutfit(set.dataset.lookOutfit); return refreshPhone(); }
  const step = event.target.closest("[data-look-step]");
  const tab = event.target.closest("[data-look-tab]");
  const chip = event.target.closest("[data-look-part]");
  if (step) stepLook(step.dataset.lookStep, Number(step.dataset.step));
  if (tab || chip) tryOn = null;   // another part: stop trying on
  const wear = event.target.closest("[data-look-wear]");
  if (tab && Object.hasOwn(LOOK_PARTS, tab.dataset.lookTab)) lookTab = tab.dataset.lookTab;
  if (chip && Object.hasOwn(LOOK_PARTS[lookTab], chip.dataset.lookPart)) {
    lookPart[lookTab] = chip.dataset.lookPart;
    // A part with a NEW style: show it on you right away (you still pick "Wear it")
    const field = LOOK_PARTS[lookTab][lookPart[lookTab]].style;
    const fresh = field && state.newLooks.find((key) => key.startsWith(field + ":"));
    if (fresh) tryOn = { field, value: fresh.slice(field.length + 1) };
  }
  if (wear && tryOn && tryOn.field === wear.dataset.lookWear) {   // setLook checks it's allowed
    setLook(tryOn.field, tryOn.value);
    tryOn = null;
    playSound("pop");
  }
  if (step || tab || chip || wear) refreshPhone();
}
