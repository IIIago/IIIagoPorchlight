// =========================================================
// PIXEL-ART UI
// The HUD, the phone, buttons and popups are pixel art too.
// Like the furniture, everything is drawn by code (pixel-art.js):
//
//   1. FRAMES: small square pictures (a wooden panel, a button...).
//      CSS stretches only their MIDDLE and keeps the corners sharp,
//      with "border-image" (this trick is called "9-slice").
//   2. ICONS: 16 × 16 pictures for the apps, the resources and gold.
//
// setupPixelUi() gives the frames to style.css as CSS variables,
// e.g. --px-panel: url(...). main.js calls it once.
// =========================================================

// The UI colors: warm wood and cream paper (cozy farm-game style)
const UI_COLORS = {
  ink: "#4a2c17",        // the darkest brown: outlines and text
  woodLight: "#c98b4f",
  wood: "#9a6233",
  woodDark: "#6b3f1f",
  paper: "#f8e7bd",
  paperDark: "#e6c88e",
};

// ---------------------------------------------------------
// Frames
// ---------------------------------------------------------

// Draws a square frame made of RINGS of color, from the outside in.
// The last color fills the middle. Each ring cuts its corner pixel,
// which gives the soft "rounded" pixel corners.
function drawRings(p, size, rings) {
  rings.forEach((color, i) => {
    const s = size - i * 2;                  // each ring is 2 pixels smaller
    p.rect(i + 1, i, s - 2, s, color);       // a tall rectangle...
    p.rect(i, i + 1, s, s - 2, color);       // ...plus a wide one = a cut corner
  });
}

// All the frames. size = the picture's size, slice = how many pixels
// of the edge are the "border" (the rest is the stretchy middle).
const UI_FRAMES = {
  // The big wooden panels: HUD, popups
  panel: { size: 16, slice: 5, draw(p) {
    drawRings(p, 16, [UI_COLORS.ink, UI_COLORS.woodLight, UI_COLORS.wood, UI_COLORS.woodDark, UI_COLORS.paper]);
  } },
  // A dark wooden panel, for the HUD bar (light text on it)
  bar: { size: 16, slice: 5, draw(p) {
    drawRings(p, 16, [UI_COLORS.ink, UI_COLORS.woodLight, UI_COLORS.wood, UI_COLORS.woodDark, "#7a4a26"]);
  } },
  // The phone's body: dark plastic
  phone: { size: 16, slice: 5, draw(p) {
    drawRings(p, 16, ["#1b1c2e", "#6a7699", "#454e6b", "#2b3148", "#2b3148"]);
  } },
  // The phone's screen: cream paper with a dark edge
  screen: { size: 8, slice: 3, draw(p) {
    drawRings(p, 8, ["#1b1c2e", UI_COLORS.paperDark, UI_COLORS.paper]);
  } },
  // A sunken box on paper: list rows, recipe cards, chips
  slot: { size: 8, slice: 3, draw(p) {
    drawRings(p, 8, [UI_COLORS.woodLight, UI_COLORS.paperDark, "#f1d9a4"]);
  } },
  // Buttons: orange, a light top row and a dark bottom row (looks 3D)
  button: { size: 10, slice: 4, draw(p) { drawButton(p, "#f0a33a"); } },
  buttonHover: { size: 10, slice: 4, draw(p) { drawButton(p, "#ffbe55"); } },
  // The quieter buttons: light wood (Refresh, Change password, Never mind...), and red for "are you sure?"
  buttonSoft: { size: 10, slice: 4, draw(p) { drawButton(p, "#f3dca6"); } },
  buttonSoftHover: { size: 10, slice: 4, draw(p) { drawButton(p, "#fff0c4"); } },
  buttonRed: { size: 10, slice: 4, draw(p) { drawButton(p, "#e0705c"); } },
  buttonOff: { size: 10, slice: 4, draw(p) { drawButton(p, "#b9a88c"); } },
  // Round buttons. Stretched sideways, a circle becomes a "pill" with
  // round pixel ends: that's the back button at the top of the apps.
  round: { size: 12, slice: 5, draw(p) { drawRoundButton(p, 12, "#f0a33a"); } },
  roundHover: { size: 12, slice: 5, draw(p) { drawRoundButton(p, 12, "#ffbe55"); } },
  // The phone's round home button (dark, like the phone)
  homeButton: { size: 14, slice: 6, draw(p) {
    drawCircleRings(p, 14, ["#1b1c2e", "#6a7699", "#454e6b"]);
    p.rect(5, 5, 4, 4, "#8d99ae");               // a little square, like real phones
    p.rect(6, 6, 2, 2, "#454e6b");
  } },
  homeButtonHover: { size: 14, slice: 6, draw(p) {
    drawCircleRings(p, 14, ["#1b1c2e", "#8d99ae", "#6a7699"]);
    p.rect(5, 5, 4, 4, "#c5ced9");
    p.rect(6, 6, 2, 2, "#6a7699");
  } },
  // Green buttons, for the city popup
  buttonGreen: { size: 10, slice: 4, draw(p) { drawButton(p, "#6cbf4f"); } },
};

// Draws a round shape made of RINGS of color (like drawRings, but a circle).
// Each row is measured from the exact middle, so both sides match.
function drawCircleRings(p, size, rings) {
  const middle = size / 2;
  rings.forEach((color, i) => {
    const r = middle - i;                      // each ring is 1 pixel smaller
    for (let y = i; y < size - i; y++) {
      const dy = y + 0.5 - middle;
      const half = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
      p.rect(middle - half, y, half * 2, 1, color);
    }
  });
}

// A round button: orange, light on top, dark at the bottom
function drawRoundButton(p, size, color) {
  drawCircleRings(p, size, [UI_COLORS.ink, shade(color, -0.25), color]);
  p.rect(size / 2 - 2, 2, 4, 1, shade(color, 0.4));   // a shine on top
}

function drawButton(p, color) {
  drawRings(p, 10, [UI_COLORS.ink, color]);
  p.rect(2, 1, 6, 1, shade(color, 0.35));    // light top edge
  p.rect(1, 7, 8, 1, shade(color, -0.25));   // dark bottom edge
  p.rect(2, 8, 6, 1, shade(color, -0.25));
}

// Puts every frame in a CSS variable: --px-panel, --px-button...
function setupPixelUi() {
  const root = document.documentElement.style;
  for (const name in UI_FRAMES) {
    const frame = UI_FRAMES[name];
    const picture = makePicture(frame.size, frame.size, frame.draw);
    root.setProperty("--px-" + name, "url(" + picture + ")");
  }

  // The round buttons get pixel icons instead of emojis
  document.getElementById("phone-button").innerHTML = pixelIcon("phone");
  document.getElementById("edit-button").innerHTML = pixelIcon("pencil");
  document.getElementById("view-button").innerHTML = pixelIcon("house");
  document.getElementById("gold-icon").src = iconPicture("gold");
  document.getElementById("popup-icon").innerHTML = pixelIcon("city");
}

// ---------------------------------------------------------
// Icons (16 × 16)
// Each one is a few rectangles and ovals, then a soft outline.
// ---------------------------------------------------------
const PIXEL_ICONS = {
  // Money and resources
  gold(p) {
    p.ellipse(8, 8, 6, 6, "#e8a427");
    p.ellipse(8, 8, 4, 4, "#ffd35a");
    p.rect(7, 5, 2, 6, "#c98a1a");
    p.px(5, 5, "#fff3b0");
  },
  wood(p) {
    p.rect(2, 5, 10, 7, "#8b5a2b");
    p.rect(2, 5, 10, 2, "#a8713c");
    p.rect(4, 9, 5, 1, "#6d4320");
    p.ellipse(12, 8, 3, 3, "#e0b07a");
    p.px(12, 8, "#8b5a2b");
  },
  metal(p) {
    p.rect(3, 7, 10, 5, "#8d99ae");
    p.rect(4, 5, 8, 2, "#c5ced9");
    p.rect(3, 11, 10, 1, "#5c6678");
    p.px(5, 5, "#ffffff");
  },
  parts(p) {
    const c = "#9aa3ad";
    p.ellipse(8, 8, 5, 5, c);
    p.rect(7, 1, 2, 14, c);
    p.rect(1, 7, 14, 2, c);
    for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) p.rect(x, y, 2, 2, c);
    p.ellipse(8, 8, 2, 2, "#4a5260");
  },
  cloth(p) {
    p.rect(3, 4, 10, 8, "#5fa8d3");
    p.rect(3, 6, 10, 1, "#f4f1ea");
    p.rect(3, 9, 10, 1, "#f4f1ea");
    p.rect(3, 11, 10, 1, "#3d7ea6");
  },
  herbs(p) {
    p.rect(7, 6, 2, 8, "#3f7d32");
    p.ellipse(5, 7, 3, 2, "#6cbf4f");
    p.ellipse(11, 5, 3, 2, "#6cbf4f");
    p.ellipse(5, 11, 3, 2, "#5ea04a");
    p.ellipse(11, 10, 3, 2, "#5ea04a");
    p.ellipse(8, 3, 2, 2, "#7ed957");
  },
  flowers(p) {
    p.rect(7, 8, 2, 7, "#3f7d32");
    p.ellipse(11, 12, 2, 1, "#5ea04a");
    for (const [x, y] of [[8, 3], [5, 6], [11, 6], [8, 9]]) p.ellipse(x, y, 2, 2, "#ff7eb6");
    p.ellipse(8, 6, 1, 1, "#ffd93d");
  },
  fish(p) {
    p.ellipse(7, 8, 5, 3, "#4ea8de");
    p.rect(12, 6, 1, 5, "#2f7fb8");
    p.rect(13, 5, 2, 7, "#2f7fb8");
    p.rect(4, 9, 6, 1, "#a9def9");
    p.px(4, 7, "#1b1c2e");
  },
  crops(p) {   // a carrot
    for (let y = 5; y < 15; y++) {
      const half = Math.max(1, Math.round((3 * (15 - y)) / 10));
      p.rect(8 - half, y, half * 2, 1, "#f08a24");
    }
    p.rect(6, 8, 2, 1, "#c96a12");
    p.rect(8, 11, 2, 1, "#c96a12");
    p.rect(6, 1, 1, 4, "#5ea04a");
    p.rect(8, 0, 1, 5, "#6cbf4f");
    p.rect(10, 1, 1, 4, "#5ea04a");
  },

  // Phone apps
  work(p) {    // a briefcase
    p.rect(2, 5, 12, 9, "#8b5a2b");
    p.rect(2, 5, 12, 2, "#a8713c");
    p.rect(6, 2, 4, 1, "#5b3a21");
    p.rect(5, 3, 1, 2, "#5b3a21");
    p.rect(10, 3, 1, 2, "#5b3a21");
    p.rect(7, 8, 2, 2, "#ffd93d");
  },
  study(p) {   // a book
    p.rect(3, 2, 10, 12, "#3d6fb6");
    p.rect(3, 2, 2, 12, "#2a4f86");
    p.rect(5, 13, 8, 1, "#f4f1ea");
    p.rect(7, 5, 4, 2, "#ffd93d");
  },
  craft(p) {   // a hammer
    p.rect(7, 6, 2, 9, "#a8713c");
    p.rect(3, 2, 10, 4, "#8d99ae");
    p.rect(3, 2, 10, 1, "#c5ced9");
    p.rect(3, 5, 10, 1, "#5c6678");
  },
  looks(p) {   // a T-shirt
    p.rect(4, 4, 8, 10, "#e76f51");
    p.rect(1, 4, 3, 4, "#e76f51");
    p.rect(12, 4, 3, 4, "#e76f51");
    p.rect(6, 4, 4, 1, "#f4f1ea");
    p.rect(7, 5, 2, 1, "#f4f1ea");
    p.rect(4, 12, 8, 2, "#c4553a");
  },
  garden(p) {  // a tulip
    p.rect(7, 8, 2, 7, "#3f7d32");
    p.ellipse(5, 12, 2, 2, "#5ea04a");
    p.ellipse(11, 11, 2, 2, "#5ea04a");
    p.rect(5, 3, 6, 5, "#ff5d8f");
    p.rect(5, 2, 1, 1, "#ff5d8f");
    p.rect(7, 1, 2, 2, "#ff5d8f");
    p.rect(10, 2, 1, 1, "#ff5d8f");
    p.rect(6, 4, 1, 2, "#ffa3c2");
  },
  market(p) {  // a market stall with a striped roof
    for (let x = 1; x < 15; x += 4) {
      p.rect(x, 2, 2, 4, "#e63946");
      p.rect(x + 2, 2, 2, 4, "#f4f1ea");
    }
    p.rect(2, 6, 12, 8, "#c08850");
    p.rect(4, 8, 8, 3, "#6d4c33");
    p.px(5, 9, "#f08a24");
    p.px(7, 9, "#6cbf4f");
    p.px(9, 9, "#ffd93d");
  },
  friends(p) { // two people
    p.rect(2, 10, 6, 5, "#4ea8de");
    p.ellipse(5, 6, 3, 3, "#f2c79b");
    p.rect(8, 9, 6, 6, "#e76f51");
    p.ellipse(11, 5, 3, 3, "#c68b59");
  },
  porch(p) {   // a glowing porch lantern: real friends (porch.js)
    p.ellipse(8, 9, 7, 7, "#ffe9a8");   // the warm glow around it
    p.rect(7, 0, 2, 2, "#4a3527");      // the hook
    p.rect(5, 2, 6, 2, "#4a3527");      // the roof
    p.rect(5, 4, 6, 8, "#4a3527");      // the frame...
    p.rect(6, 5, 4, 6, "#ffc93c");      // ...and the light inside
    p.rect(7, 6, 2, 3, "#fff4c2");      // the flame
    p.rect(4, 12, 8, 2, "#4a3527");     // the base
  },
  city(p) {    // buildings
    p.rect(1, 6, 5, 9, "#6c757d");
    p.rect(6, 2, 5, 13, "#8d99ae");
    p.rect(11, 8, 4, 7, "#5c6678");
    for (const [x, y] of [[2, 8], [2, 11], [7, 4], [9, 4], [7, 7], [9, 7], [7, 10], [9, 10], [12, 10]]) {
      p.px(x, y, "#ffd93d");
    }
  },
  street(p) {  // the park: a tree and a bench (street projects, park.js)
    p.rect(0, 13, 16, 3, "#7cb35b");
    p.rect(4, 9, 2, 5, "#6d4c33");
    p.ellipse(5, 6, 5, 5, "#3f7d32");
    p.ellipse(4, 4, 2, 2, "#5ea04a");
    p.rect(9, 10, 7, 2, "#a0673a");
    p.rect(9, 8, 7, 1, "#8b5a2b");
    p.rect(10, 12, 1, 2, "#3d3d3d");
    p.rect(14, 12, 1, 2, "#3d3d3d");
  },
  pharmacy(p) { // a green cross
    p.rect(6, 2, 4, 12, "#2a9d8f");
    p.rect(2, 6, 12, 4, "#2a9d8f");
    p.rect(6, 2, 4, 1, "#6fd3c4");
    p.rect(2, 6, 4, 1, "#6fd3c4");
  },
  profile(p) { // a person
    p.ellipse(8, 14, 5, 3, "#3d6fb6");
    p.ellipse(8, 6, 3, 3, "#f2c79b");
    p.rect(5, 2, 6, 2, "#6d4c33");
  },

  // Buttons
  phone(p) {
    p.rect(4, 1, 8, 14, "#2b2d42");
    p.rect(5, 3, 6, 9, "#7ec8e3");
    p.px(6, 4, "#d4f1ff");
    p.rect(7, 13, 2, 1, "#8d99ae");
  },
  pencil(p) {
    for (let i = 0; i < 8; i++) p.rect(4 + i, 9 - i, 3, 3, i % 2 ? "#f4a261" : "#f7b77a");
    p.rect(12, 1, 3, 3, "#ff7eb6");
    p.rect(2, 12, 2, 2, "#f2d0a4");
    p.px(2, 13, "#3d3d3d");
  },
  house(p) {   // "go to the yard"
    for (let y = 1; y < 7; y++) p.rect(8 - y - 1, y, (y + 1) * 2, 1, "#c0392b");
    p.rect(3, 7, 10, 8, "#f4e1c1");
    p.rect(7, 10, 2, 5, "#8b5a2b");
    p.rect(4, 9, 2, 2, "#7ec8e3");
    p.rect(10, 9, 2, 2, "#7ec8e3");
  },
  bed(p) {     // "go to the room"
    p.rect(1, 4, 2, 11, "#8b5a2b");
    p.rect(13, 8, 2, 7, "#8b5a2b");
    p.rect(3, 9, 10, 4, "#5fa8d3");
    p.rect(3, 7, 4, 2, "#f4f1ea");
    p.rect(3, 13, 10, 1, "#6d4320");
  },
  arrow(p) {   // "back": an arrow pointing left
    for (let i = 0; i < 5; i++) p.rect(2 + i, 7 - i, 2, 2 + i * 2, "#4a2c17");
    p.rect(7, 6, 7, 4, "#4a2c17");
  },
  home(p) {    // "back to the menu": the phone's grid of apps
    for (const x of [2, 9]) {
      for (const y of [2, 9]) {
        p.rect(x, y, 5, 5, "#5fa8d3");
        p.rect(x, y, 5, 1, "#a9def9");
      }
    }
  },
  // Weather (weather.js)
  sunny(p) {
    for (const [x, y, w, h] of [[7, 0, 2, 3], [7, 13, 2, 3], [0, 7, 3, 2], [13, 7, 3, 2]]) p.rect(x, y, w, h, "#ffb627");
    for (const [x, y] of [[2, 2], [12, 2], [2, 12], [12, 12]]) p.rect(x, y, 2, 2, "#ffb627");
    p.ellipse(8, 8, 4, 4, "#ffd93d");
    p.px(6, 6, "#fff3b0");
  },
  cloudy(p) {
    p.ellipse(6, 9, 4, 3, "#dfe6ec");
    p.ellipse(10, 7, 4, 4, "#eef2f5");
    p.rect(3, 10, 11, 3, "#dfe6ec");
    p.rect(3, 12, 11, 1, "#b8c4ce");
  },
  rainy(p) {
    p.ellipse(6, 6, 4, 3, "#8592a0");
    p.ellipse(10, 5, 4, 3, "#97a3b0");
    p.rect(3, 7, 11, 2, "#8592a0");
    for (const x of [4, 8, 12]) { p.px(x, 11, "#5fa8d3"); p.px(x - 1, 12, "#5fa8d3"); p.px(x, 14, "#5fa8d3"); }
  },
  windy(p) {
    p.rect(1, 4, 9, 2, "#cfe8f5");
    p.rect(10, 2, 2, 2, "#cfe8f5");
    p.rect(1, 8, 12, 2, "#a9d8ee");
    p.rect(13, 10, 2, 2, "#a9d8ee");
    p.rect(3, 12, 7, 2, "#cfe8f5");
    p.rect(11, 6, 2, 2, "#e07a2e");   // a flying leaf
  },
  // Neighborhood (neighborhood.js)
  map(p) {     // a folded map with a red pin
    p.rect(1, 3, 5, 11, "#9ccf72");
    p.rect(6, 2, 5, 11, "#c5e3a5");
    p.rect(11, 3, 4, 11, "#9ccf72");
    p.rect(1, 8, 14, 2, "#d9c9a3");
    p.rect(8, 2, 1, 12, "#d9c9a3");
    p.ellipse(11, 5, 2, 2, "#e63946");
    p.px(11, 8, "#e63946");
  },
  flood(p) {   // waves
    for (const y of [4, 8, 12]) {
      for (let x = 1; x < 15; x++) p.px(x, y + (Math.floor(x / 2) % 2), y === 8 ? "#3f88c5" : "#5fa8d3");
      p.rect(1, y + 2, 14, 1, "#a9def9");
    }
  },
  hurricane(p) {  // a swirl
    p.ellipse(8, 8, 6, 6, "#8592a0");
    p.ellipse(8, 8, 4, 4, "#c5ced9");
    p.ellipse(8, 8, 2, 2, "#5c6678");
    p.rect(8, 1, 6, 2, "#8592a0");
    p.rect(2, 13, 6, 2, "#8592a0");
  },
  // City and ranking (city.js, ranking.js)
  bag(p) {         // a brown backpack with a pocket
    p.rect(5, 1, 6, 2, "#6b3f1f");     // the handle
    p.rect(6, 2, 4, 1, "#f8e7bd");
    p.rect(3, 3, 10, 12, "#9a6233");   // the bag
    p.rect(3, 3, 10, 2, "#b07a45");    // the top flap
    p.rect(5, 8, 6, 5, "#c98b4f");     // the pocket
    p.rect(5, 8, 6, 1, "#6b3f1f");
    p.px(8, 9, "#ffd35a");             // a buckle
    p.rect(3, 14, 10, 1, "#6b3f1f");
  },
  heart(p) {
    p.ellipse(5, 6, 3, 3, "#e63946");
    p.ellipse(11, 6, 3, 3, "#e63946");
    for (let y = 7; y < 14; y++) p.rect(2 + (y - 7), y, 13 - (y - 7) * 2 - 1, 1, "#e63946");
    p.rect(4, 4, 2, 2, "#ff8fa3");
  },
  ranking(p) { // a trophy
    p.rect(4, 2, 8, 6, "#ffd35a");
    p.ellipse(8, 7, 4, 3, "#ffd35a");
    p.rect(1, 3, 3, 1, "#e8a427");
    p.rect(1, 3, 1, 3, "#e8a427");
    p.rect(12, 3, 3, 1, "#e8a427");
    p.rect(14, 3, 1, 3, "#e8a427");
    p.rect(7, 10, 2, 3, "#e8a427");
    p.rect(4, 13, 8, 2, "#8b5a2b");
    p.rect(5, 3, 1, 4, "#fff3b0");
  },
  box(p) { // a cardboard box with tape (📦: things put away, the crate)
    p.rect(2, 5, 12, 9, "#b98a54");
    p.rect(2, 5, 12, 1, "#8a5a2f");
    p.rect(1, 3, 14, 3, "#d9ab70");
    p.rect(1, 6, 14, 1, "#8a5a2f");
    p.rect(7, 3, 2, 11, "#f3e0b5");
    p.rect(2, 13, 12, 1, "#8a5a2f");
    p.rect(3, 10, 3, 1, "#8a5a2f");
  },
  storage(p) { // a warehouse with a big door
    for (let y = 2; y < 7; y++) p.rect(8 - (y - 1) * 2, y, (y - 1) * 4, 1, "#c0392b");
    p.rect(2, 6, 12, 9, "#d9c9a3");
    p.rect(5, 9, 6, 6, "#8b5a2b");
    for (let y = 10; y < 15; y += 2) p.rect(5, y, 6, 1, "#6d4320");
  },
  taxes(p) {   // a receipt with a coin
    p.rect(3, 1, 9, 14, "#f4f1ea");
    for (let x = 3; x < 12; x += 2) p.px(x, 15, "#f4f1ea");
    for (const y of [4, 7, 10]) p.rect(5, y, 5, 1, "#8d99ae");
    p.ellipse(11, 11, 3, 3, "#e8a427");
    p.px(11, 11, "#ffd35a");
  },
  lock(p) {
    p.rect(5, 2, 6, 2, "#8d99ae");
    p.rect(4, 3, 2, 5, "#8d99ae");
    p.rect(10, 3, 2, 5, "#8d99ae");
    p.rect(3, 7, 10, 8, "#e8a427");
    p.rect(7, 10, 2, 3, "#6d4320");
  },
  chat(p) {        // two speech bubbles
    roundRect(p, 1, 2, 10, 7, "#f4f1ea");
    p.rect(3, 9, 2, 2, "#f4f1ea");
    for (const x of [3, 5, 7]) p.px(x, 5, "#8d99ae");
    roundRect(p, 6, 7, 9, 6, "#7ec8e3");
    p.rect(12, 13, 2, 2, "#7ec8e3");
  },
  messages(p) {    // an envelope
    p.rect(1, 4, 14, 9, "#f4f1ea");
    for (let i = 0; i < 6; i++) { p.px(2 + i, 5 + i, "#c98b4f"); p.px(13 - i, 5 + i, "#c98b4f"); }
    p.rect(1, 12, 14, 1, "#d4b077");
    // (no red stamp: red in a corner looks like an "unread" dot)
  },
  // Special materials (only from trips) and blueprints
  oak(p) {         // stacked oak planks
    for (const y of [4, 8, 12]) {
      p.rect(1, y, 14, 3, "#a8743f");
      p.rect(1, y, 14, 1, "#c9955c");
      p.px(4 + y % 5, y + 1, "#7a4f26");
      p.px(11 - y % 3, y + 2, "#7a4f26");
    }
  },
  copper(p) {      // a coil of copper wire
    p.ellipse(8, 8, 6, 6, "#c8702f");
    p.ellipse(8, 8, 4, 4, "#e8924a");
    p.ellipse(8, 8, 2, 2, "#c8702f");
    p.ellipse(8, 8, 1, 1, "#f4f1ea");
    p.rect(13, 3, 2, 1, "#f4b07a");
  },
  seeds(p) {       // a seed packet
    p.rect(3, 2, 10, 13, "#f4e1c1");
    p.rect(3, 2, 10, 2, "#c0604a");
    p.ellipse(8, 9, 3, 3, "#5fa84a");
    p.rect(8, 9, 1, 4, "#3f7a2f");
    for (const [x, y] of [[5, 13], [10, 12], [7, 14]]) p.px(x, y, "#8a5a33");
  },
  pearl(p) {       // a pearl in an open shell
    p.ellipse(8, 11, 7, 4, "#e8b4c0");
    p.ellipse(8, 11, 5, 2, "#f4d4dc");
    p.ellipse(8, 8, 3, 3, "#f8f6f0");
    p.px(7, 7, "#ffffff");
    p.px(9, 10, "#d8d0c8");
  },
  wool(p) {        // a ball of wool
    p.ellipse(8, 9, 6, 6, "#f0ebe0");
    for (let i = 0; i < 4; i++) p.rect(3 + i, 6 + i * 2, 9 - i, 1, "#d8d0c0");
    p.rect(12, 13, 3, 1, "#d8d0c0");
  },
  silk(p) {        // folded shiny silk
    p.rect(2, 4, 12, 9, "#c46ad8");
    p.rect(2, 4, 12, 2, "#e09af0");
    p.rect(2, 8, 12, 1, "#9a48b0");
    p.px(4, 5, "#ffffff");
    p.px(10, 10, "#e09af0");
  },
  // RARE materials (S1): only specialists find them
  amber(p) {       // a golden drop of amber with a tiny leaf inside
    p.ellipse(8, 9, 6, 6, "#d98e04");
    p.ellipse(8, 9, 5, 5, "#f4b400");
    p.ellipse(6, 7, 2, 2, "#ffe08a");
    p.rect(8, 9, 3, 1, "#6a994e"); p.px(9, 8, "#6a994e");
  },
  gears(p) {       // two brass gears
    p.ellipse(6, 9, 5, 5, "#b8860b");
    for (const [x, y] of [[6, 3], [6, 15], [0, 9], [11, 9]]) p.rect(x - 1, y - 1, 2, 2, "#b8860b");
    p.ellipse(6, 9, 2, 2, "#5c4400");
    p.ellipse(12, 4, 3, 3, "#d4a017");
    p.px(12, 4, "#5c4400");
  },
  orchid(p) {      // a purple orchid flower
    for (const [x, y] of [[8, 4], [4, 8], [12, 8], [6, 12], [10, 12]]) p.ellipse(x, y, 3, 3, "#c77dff");
    p.ellipse(8, 9, 2, 2, "#ffd6ff");
    p.px(8, 9, "#ffd35a");
  },
  coral(p) {       // a branch of red coral
    p.rect(7, 6, 2, 9, "#e5383b");
    p.rect(3, 4, 2, 6, "#e5383b"); p.rect(3, 9, 5, 2, "#e5383b");
    p.rect(11, 2, 2, 7, "#e5383b"); p.rect(9, 8, 4, 2, "#e5383b");
    p.px(3, 3, "#ff8fa3"); p.px(11, 1, "#ff8fa3"); p.px(7, 5, "#ff8fa3");
  },
  honey(p) {       // a jar of golden honey
    p.rect(4, 5, 8, 10, "#f4b400");
    p.rect(4, 5, 8, 2, "#ffd35a");
    p.rect(3, 2, 10, 3, "#8a5a33");
    p.rect(6, 9, 4, 3, "#fff3c4");
  },
  lace(p) {        // a doily of antique lace
    p.ellipse(8, 8, 7, 7, "#f4f1ea");
    for (let i = 0; i < 8; i++) p.px(8 + Math.round(Math.cos(i * 0.785) * 5), 8 + Math.round(Math.sin(i * 0.785) * 5), "#c9bfa8");
    p.ellipse(8, 8, 2, 2, "#c9bfa8");
  },
  blueprint(p) {   // a rolled-out blue plan
    p.rect(1, 3, 14, 11, "#3d7dd1");
    p.rect(1, 3, 14, 1, "#5b9be6");
    p.rect(3, 6, 6, 5, "#d8ecff");
    p.rect(4, 7, 4, 3, "#3d7dd1");
    for (const y of [6, 8, 10]) p.rect(10, y, 3, 1, "#d8ecff");
  },
  special(p) {     // a sparkle: special materials
    p.rect(7, 1, 2, 14, "#ffd35a");
    p.rect(1, 7, 14, 2, "#ffd35a");
    p.rect(5, 5, 6, 6, "#ffd35a");
    p.rect(6, 6, 4, 4, "#fff6c8");
  },
  // Ana's tips on/off (tutorial.js): a light bulb, lit or grey
  tips(p) {
    p.ellipse(8, 6, 5, 5, "#e8a427");
    p.ellipse(8, 6, 4, 4, "#ffe066");
    p.px(6, 4, "#ffffff");
    p.rect(6, 11, 4, 2, "#8d99ae");
    p.rect(7, 13, 2, 1, "#5c6678");
  },
  tipsOff(p) {
    p.ellipse(8, 6, 5, 5, "#7d8590");
    p.ellipse(8, 6, 4, 4, "#c5ced9");
    p.rect(6, 11, 4, 2, "#8d99ae");
    p.rect(7, 13, 2, 1, "#5c6678");
    for (let i = 0; i < 12; i++) p.px(2 + i, 2 + i, "#e5484d");   // a red slash: off
  },
  sound(p) {       // a speaker with sound waves (sound.js)
    p.rect(2, 6, 3, 4, "#8d99ae");
    p.rect(5, 5, 1, 6, "#5c677d");
    p.rect(6, 4, 1, 8, "#5c677d");
    p.rect(7, 3, 1, 10, "#5c677d");
    p.rect(10, 6, 1, 4, "#f4f1ea");
    p.rect(12, 4, 1, 8, "#f4f1ea");
    p.px(11, 5, "#f4f1ea"); p.px(11, 10, "#f4f1ea");
    p.px(13, 3, "#f4f1ea"); p.px(13, 12, "#f4f1ea");
  },
  mute(p) {        // the speaker with a red X: no sound
    p.rect(2, 6, 3, 4, "#8d99ae");
    p.rect(5, 5, 1, 6, "#5c677d");
    p.rect(6, 4, 1, 8, "#5c677d");
    p.rect(7, 3, 1, 10, "#5c677d");
    for (let i = 0; i < 5; i++) { p.px(10 + i, 5 + i, "#e63946"); p.px(14 - i, 5 + i, "#e63946"); }
  },
  notifications(p) {   // a golden bell
    p.rect(7, 1, 2, 2, "#c98a1a");
    p.rect(5, 3, 6, 2, "#ffd35a");
    p.rect(4, 5, 8, 5, "#ffd35a");
    p.rect(3, 10, 10, 2, "#e8a427");
    p.rect(2, 12, 12, 1, "#c98a1a");
    p.rect(6, 4, 1, 5, "#fff3b0");
    p.rect(7, 13, 2, 2, "#8a5a1a");
  },
  quests(p) {      // a cork board with pinned notes
    p.rect(1, 2, 14, 12, "#8a5a33");
    p.rect(2, 3, 12, 10, "#c9955c");
    p.rect(3, 4, 5, 4, "#f4f1ea");
    p.rect(9, 5, 4, 4, "#ffe8a3");
    p.rect(4, 9, 5, 3, "#cfe8f6");
    p.px(5, 4, "#e63946");
    p.px(11, 5, "#3d7dd1");
    p.px(6, 9, "#2a9d8f");
    p.rect(4, 14, 1, 2, "#6b4226");
    p.rect(11, 14, 1, 2, "#6b4226");
  },
  myhome(p) {      // My Home / comfort: a house with a heart
    p.rect(3, 7, 10, 8, "#f4e1c1");
    for (let i = 0; i < 7; i++) p.rect(1 + i, 7 - i, 14 - i * 2, 1, "#c0604a");
    p.rect(6, 9, 2, 2, "#e63946");                         // the heart
    p.rect(9, 9, 2, 2, "#e63946");
    p.rect(6, 11, 5, 1, "#e63946");
    p.rect(7, 12, 3, 1, "#e63946");
    p.px(8, 13, "#e63946");
  },
  pets(p) {        // a paw print
    p.ellipse(8, 11, 4, 3, "#c0604a");
    for (const [x, y] of [[2, 6], [5, 3], [9, 3], [12, 6]]) p.rect(x, y, 2, 3, "#c0604a");
  },
  elections(p) {   // a ballot box with a paper going in
    p.rect(2, 7, 12, 8, "#3d7dd1");
    p.rect(2, 7, 12, 2, "#5b9be6");
    p.rect(5, 7, 6, 1, "#1d3f73");             // the slot
    p.rect(6, 1, 5, 7, "#f4f1ea");             // the paper
    p.rect(7, 3, 3, 1, "#8d99ae");
    p.rect(7, 5, 2, 1, "#e63946");             // a red check mark
    p.rect(5, 11, 6, 2, "#f4f1ea");            // the label
  },
  visits(p) {  // an eye: how many times people looked at a house
    p.ellipse(8, 8, 7, 4, "#f4f1ea");
    p.ellipse(8, 8, 3, 3, "#3d7dd1");
    p.ellipse(8, 8, 1, 1, "#1d1d2b");
    p.px(7, 6, "#ffffff");
  },
  like(p) {    // a thumbs-up
    p.rect(2, 7, 3, 7, "#3d7dd1");               // the sleeve
    p.rect(5, 7, 8, 7, "#f2c39b");               // the fist
    p.rect(7, 2, 3, 6, "#f2c39b");               // the thumb
    p.rect(12, 8, 2, 5, "#f2c39b");
    for (let y = 9; y < 14; y += 2) p.rect(9, y, 4, 1, "#d9a07a");   // fingers
  },
  search(p) {  // a magnifying glass
    p.ellipse(7, 7, 5, 5, "#8d99ae");
    p.ellipse(7, 7, 3, 3, "#bfe6f7");
    p.px(6, 5, "#ffffff");
    for (let i = 0; i < 4; i++) p.rect(10 + i, 10 + i, 3, 3, "#6d4c33");
  },
  check(p) {   // "done"
    for (let i = 0; i < 4; i++) p.rect(2 + i, 7 + i, 3, 3, "#6cbf4f");
    for (let i = 0; i < 7; i++) p.rect(5 + i, 10 - i, 3, 3, "#6cbf4f");
  },
  profession(p) {  // a laptop (freelancer)
    p.rect(3, 3, 10, 7, "#3d3d3d");
    p.rect(4, 4, 8, 5, "#7ec8e3");
    p.rect(1, 10, 14, 3, "#8d99ae");
    p.rect(1, 12, 14, 1, "#5c6678");
  },
  collection(p) {  // an open album with a gold star (collection.js)
    p.rect(1, 3, 7, 11, "#f4ecd8");
    p.rect(8, 3, 7, 11, "#fff8e8");
    p.rect(7, 3, 2, 11, "#a0522d");
    p.rect(2, 5, 4, 3, "#7ec8e3");
    p.rect(2, 9, 4, 3, "#8fd18a");
    p.rect(11, 5, 1, 5, "#ffd35a");
    p.rect(9, 7, 5, 1, "#ffd35a");
    p.rect(10, 6, 3, 3, "#ffd35a");
    p.rect(10, 11, 4, 1, "#c9b99a");
  },

  // ---- Rare finds (fun pass F5): 3 per place, common / rare / legendary ----
  find_pinecone(p) {
    p.ellipse(8, 9, 4, 6, "#8b5a2b");
    for (const y of [5, 8, 11]) p.rect(5, y, 6, 1, "#5e3a1a");
    p.rect(7, 1, 2, 3, "#5ea04a");
  },
  find_duck(p) {
    p.ellipse(9, 11, 6, 3, "#c98a4b");
    p.ellipse(5, 6, 3, 3, "#c98a4b");
    p.rect(1, 6, 2, 2, "#e8a427");
    p.px(5, 5, "#1d1d2b");
    p.rect(9, 10, 4, 1, "#8b5a2b");
  },
  find_acorn(p) {
    p.ellipse(8, 10, 5, 5, "#ffd35a");
    p.ellipse(8, 10, 3, 3, "#ffe680");
    p.rect(3, 4, 10, 3, "#c98a1a");
    p.rect(7, 1, 2, 3, "#8b5a2b");
    p.px(6, 9, "#fff6c8");
  },
  find_gear(p) {
    p.ellipse(8, 8, 6, 6, "#b8c2cc");
    for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7]]) p.rect(x, y, 2, 2, "#b8c2cc");
    p.ellipse(8, 8, 2, 2, "#4a5260");
    p.px(5, 5, "#eef3f7");
  },
  find_oldradio(p) {
    p.rect(1, 5, 14, 9, "#a0522d");
    p.ellipse(5, 9, 3, 3, "#f4ecd8");
    p.rect(10, 7, 4, 2, "#ffd35a");
    p.rect(10, 11, 2, 2, "#3d3d3d");
    p.rect(12, 1, 1, 4, "#5c6678");
  },
  find_robot(p) {
    p.rect(4, 2, 8, 6, "#b8c2cc");
    p.rect(5, 4, 2, 2, "#e63946");
    p.rect(9, 4, 2, 2, "#e63946");
    p.rect(3, 9, 10, 5, "#8d99ae");
    p.rect(7, 10, 2, 2, "#ffd35a");
    p.rect(7, 0, 2, 2, "#ffd35a");
  },
  find_feather(p) {
    p.ellipse(9, 7, 3, 6, "#3d7dd1");
    p.ellipse(9, 7, 1, 5, "#7ec8e3");
    p.rect(5, 12, 2, 3, "#f4ecd8");
    p.px(7, 11, "#f4ecd8");
  },
  find_gnome(p) {
    p.rect(6, 1, 4, 2, "#e63946");
    p.rect(5, 3, 6, 3, "#e63946");
    p.rect(5, 6, 6, 3, "#f1c27d");
    p.rect(5, 8, 6, 2, "#f4ecd8");
    p.rect(4, 10, 8, 5, "#3d7dd1");
    p.px(6, 7, "#1d1d2b");
    p.px(9, 7, "#1d1d2b");
  },
  find_clover(p) {
    for (const [x, y] of [[5, 5], [11, 5], [5, 10], [11, 10]]) p.ellipse(x, y, 3, 3, "#3fa34d");
    p.ellipse(8, 8, 2, 2, "#7ed957");
    p.rect(8, 11, 1, 5, "#2d6a2d");
    p.px(4, 4, "#ffd35a");
  },
  find_shell(p) {
    p.ellipse(8, 9, 6, 5, "#f4a6a6");
    for (const x of [4, 7, 10]) p.rect(x, 5, 1, 8, "#e07a7a");
    p.rect(6, 13, 4, 2, "#f4a6a6");
  },
  find_bottle(p) {
    p.rect(3, 6, 11, 6, "#8fd18a");
    p.rect(1, 8, 2, 2, "#a0522d");
    p.rect(6, 7, 5, 4, "#f4ecd8");
    p.rect(7, 8, 3, 1, "#c9b99a");
  },
  find_starfish(p) {
    p.rect(7, 1, 2, 14, "#ff9f43");
    p.rect(1, 6, 14, 2, "#ff9f43");
    p.rect(3, 11, 3, 3, "#ff9f43");
    p.rect(10, 11, 3, 3, "#ff9f43");
    p.rect(6, 5, 4, 4, "#ffd35a");
  },
  find_egg(p) {
    p.ellipse(8, 9, 5, 6, "#fff8e8");
    p.ellipse(6, 7, 1, 2, "#ffffff");
    p.px(10, 11, "#e8dcc0");
  },
  find_pumpkin(p) {
    p.ellipse(8, 10, 7, 5, "#ff8c1a");
    p.rect(5, 6, 1, 8, "#d96f00");
    p.rect(10, 6, 1, 8, "#d96f00");
    p.rect(7, 2, 2, 4, "#5ea04a");
  },
  find_horseshoe(p) {
    p.rect(2, 3, 3, 11, "#ffd35a");
    p.rect(11, 3, 3, 11, "#ffd35a");
    p.rect(2, 12, 12, 3, "#ffd35a");
    for (const y of [5, 9]) { p.px(3, y, "#8a6a10"); p.px(12, y, "#8a6a10"); }
    p.px(3, 3, "#fff6c8");
  },
  find_button(p) {
    p.ellipse(8, 8, 6, 6, "#e63946");
    p.ellipse(8, 8, 4, 4, "#ff6b75");
    for (const [x, y] of [[6, 6], [9, 6], [6, 9], [9, 9]]) p.rect(x, y, 2, 2, "#7a1d24");
  },
  find_record(p) {
    p.ellipse(8, 8, 7, 7, "#1d1d2b");
    p.ellipse(8, 8, 5, 5, "#3d3d4d");
    p.ellipse(8, 8, 2, 2, "#ffd35a");
    p.px(4, 5, "#8d99ae");
  },
  find_camera(p) {
    p.rect(1, 5, 14, 9, "#3d3d3d");
    p.rect(3, 3, 4, 2, "#3d3d3d");
    p.ellipse(9, 9, 3, 3, "#7ec8e3");
    p.ellipse(9, 9, 1, 1, "#1d1d2b");
    p.rect(2, 6, 2, 1, "#ffd35a");
  },

  // ---- Seasons and events (fun pass F6, seasons.js) ----
  events(p) {   // a calendar page with a star
    p.rect(2, 3, 12, 11, "#fff8e8");
    p.rect(2, 3, 12, 3, "#e63946");
    p.rect(4, 1, 2, 4, "#6c757d"); p.rect(10, 1, 2, 4, "#6c757d");
    p.rect(7, 7, 2, 6, "#ffd35a"); p.rect(5, 9, 6, 2, "#ffd35a");
  },
  snowy(p) {    // a cloud with snowflakes
    p.ellipse(6, 6, 4, 3, "#c9d3dc");
    p.ellipse(10, 5, 4, 3, "#dde4ea");
    p.rect(3, 7, 11, 2, "#c9d3dc");
    for (const [x, y] of [[4, 11], [8, 13], [12, 11]]) { p.px(x, y, "#ffffff"); p.px(x - 1, y, "#cfe8f5"); p.px(x + 1, y, "#cfe8f5"); p.px(x, y - 1, "#cfe8f5"); p.px(x, y + 1, "#cfe8f5"); }
  },
  token_candy(p) {    // Halloween: a wrapped candy
    p.ellipse(8, 8, 4, 3, "#f77f00");
    p.rect(1, 6, 3, 5, "#ffd35a"); p.rect(12, 6, 3, 5, "#ffd35a");
    p.rect(6, 6, 2, 1, "#ffd8a8");
  },
  token_snowflake(p) {   // Christmas
    p.rect(7, 1, 2, 14, "#9bd7f5");
    p.rect(1, 7, 14, 2, "#9bd7f5");
    for (let i = 0; i < 4; i++) { p.px(3 + i, 3 + i, "#cfefff"); p.px(12 - i, 3 + i, "#cfefff"); p.px(3 + i, 12 - i, "#cfefff"); p.px(12 - i, 12 - i, "#cfefff"); }
    p.rect(7, 7, 2, 2, "#ffffff");
  },
  token_confetti(p) {    // New Year: a party popper with confetti
    for (let i = 0; i < 6; i++) p.rect(2 + i, 13 - i * 2, 7 - i, 2, i % 2 ? "#ffd35a" : "#9b5de5");
    for (const [x, y, c] of [[11, 2, "#e63946"], [13, 5, "#4ea8de"], [9, 1, "#2a9d8f"], [14, 9, "#ffd35a"]]) p.rect(x, y, 2, 1, c);
  },

  // Language flags (i18n.js): emoji flags don't show on Windows, so we draw them
  flagUS(p) {            // red and white stripes, a blue corner with stars
    for (let y = 3; y < 13; y++) p.rect(1, y, 14, 1, y % 2 ? "#d62839" : "#f4f1ea");
    p.rect(1, 3, 7, 5, "#2b4c9b");
    for (const [x, y] of [[2, 4], [4, 4], [6, 4], [3, 6], [5, 6]]) p.px(x, y, "#ffffff");
  },
  flagBR(p) {            // green, a yellow diamond, a blue globe
    p.rect(1, 3, 14, 10, "#1f9d55");
    for (let i = 0; i < 4; i++) p.rect(2 + i, 8 - i, 12 - i * 2, 1 + i * 2, "#ffd35a");   // the diamond: wide and flat, then taller and narrower
    p.ellipse(8, 8, 3, 3, "#2b4c9b");
    p.rect(5, 8, 6, 1, "#f4f1ea");   // the white band
  },
};

// The icon as a picture (data URL), drawn once and remembered.
function iconPicture(name) {
  // Art pass 2: icons with a 32 × 32 drawing (more detail) are doubled once, the 16 × 16 ones
  // twice, with Scale2x (pixel-art.js): 64 × 64 either way, smooth edges, still pixel art.
  if (PIXEL_ICONS_32[name]) {
    const size = PIXEL_ICONS_32[name].size || 32;   // (the garden's goods are drawn on 40 × 40: sprites-garden.js)
    return cachedPicture("icon32|" + name, size, size, (p) => { PIXEL_ICONS_32[name](p); p.outline(); }, 1);
  }
  return cachedPicture("icon|" + name, 16, 16, (p) => {
    PIXEL_ICONS[name](p);
    p.outline();
  }, 2);
}

// ---------------------------------------------------------
// BIGGER ICONS (art pass 2): the bottom bar's buttons, drawn on 32 × 32 with light and shadow.
// The 16 × 16 versions in PIXEL_ICONS stay as a fallback (same names).
// ---------------------------------------------------------
const PIXEL_ICONS_32 = {
  // ---- Storm damage (cozy art pass 3): the badges over damaged houses, and the repair box ----
  // Flood: rising blue waves with white foam, and a raindrop
  flood(p) {
    p.rect(14, 2, 4, 2, "#9fd4f2"); p.rect(13, 4, 6, 4, "#5aa8e0"); p.rect(14, 8, 4, 2, "#3d84c4"); p.px(14, 5, "#e8f6ff");
    const waves = [[13, "#7cc0ec", "#e8f6ff"], [19, "#4a94d6", "#cfeaff"], [25, "#2f6fb0", "#a8d4f6"]];
    for (const [top, color, foam] of waves) {
      for (let x = 0; x < 32; x++) {
        const crest = top + Math.round(Math.sin((x + top) * 0.55) * 1.6);
        p.rect(x, crest, 1, 31 - crest, color);
        p.px(x, crest, foam);
        if ((x + top) % 7 === 0) p.px(x, crest + 2, shade(color, 0.25));
      }
    }
  },
  // Hurricane: a thick grey-blue swirl with an eye in the middle, and wind lines
  hurricane(p) {
    for (let t = 0; t < Math.PI * 3.6; t += 0.03) {
      const r = 2.5 + t * 1.15, x = 16 + Math.cos(t) * r, y = 16 + Math.sin(t) * r * 0.9;
      const w = 1.5 + t * 0.32;
      p.ellipse(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(w * 0.8)), t < 4 ? "#8fa6c4" : "#6b82a6");
    }
    for (let t = 0.5; t < Math.PI * 3.4; t += 0.05) {
      const r = 2.5 + t * 1.15;
      p.px(Math.round(16 + Math.cos(t) * r - 1), Math.round(16 + Math.sin(t) * r * 0.9 - 1), "#d6e2f0");
    }
    p.ellipse(16, 16, 2, 2, "#eef4fa");                // the eye
    p.rect(1, 5, 7, 1, "#b9c8dc"); p.rect(24, 27, 7, 1, "#b9c8dc"); p.rect(3, 26, 5, 1, "#b9c8dc");
  },
  // ---- The phone's apps (art pass 2) ----
  // My Home: a cottage with a big heart on its front
  myhome(p) {
    for (let y = 3; y < 15; y++) { const h = 2 + Math.round((y - 3) * 1.15); p.rect(16 - h, y, h * 2, 1, (y - 3) % 3 === 2 ? "#a83226" : "#d1483a"); p.rect(16 - h, y, 2, 1, "#e8695a"); }
    p.rect(2, 15, 28, 2, "#7d2219");
    p.rect(5, 17, 22, 13, "#fbefd8"); p.rect(5, 17, 22, 2, "#e3d3b5"); p.rect(24, 19, 3, 11, "#eadbc0");
    p.rect(11, 20, 4, 3, "#e63946"); p.rect(17, 20, 4, 3, "#e63946"); p.rect(10, 21, 12, 3, "#e63946");   // the heart
    p.rect(11, 24, 10, 1, "#e63946"); p.rect(12, 25, 8, 1, "#c92a37"); p.rect(14, 26, 4, 1, "#c92a37"); p.rect(15, 27, 2, 1, "#a8202c");
    p.px(12, 21, "#ff8a94"); p.px(13, 21, "#ffb3ba");
  },
  // Quests: a cork board with pinned notes
  quests(p) {
    p.rect(2, 4, 28, 24, "#8a5a33"); p.rect(2, 4, 28, 2, "#a8723f"); p.rect(2, 26, 28, 2, "#6b4426");
    p.rect(5, 7, 22, 18, "#c99a62");
    for (let i = 0; i < 30; i++) p.px(5 + Math.floor(hash(i * 1.3) * 22), 7 + Math.floor(hash(i * 2.7) * 18), "#b5874f");
    p.rect(7, 9, 8, 7, "#fff8e1"); p.rect(8, 11, 6, 1, "#c9b38a"); p.rect(8, 13, 5, 1, "#c9b38a"); p.px(11, 9, "#e63946");
    p.rect(17, 10, 8, 6, "#ffe08a"); p.rect(18, 12, 6, 1, "#d4a63a"); p.px(21, 10, "#2a9d8f");
    p.rect(10, 18, 10, 6, "#cdeaf7"); p.rect(11, 20, 8, 1, "#8fb8cc"); p.px(15, 18, "#f4a261");
    p.rect(6, 28, 3, 3, "#6b4426"); p.rect(23, 28, 3, 3, "#6b4426");
  },
  // Notifications: a golden bell with a shine and a clapper
  notifications(p) {
    p.rect(15, 2, 2, 3, "#b8860b");
    for (let y = 5; y < 23; y++) { const h = 4 + Math.round(Math.sqrt(y - 5) * 2.5); p.rect(16 - h, y, h * 2, 1, "#f2c037"); p.rect(16 + h - 3, y, 3, 1, "#c9961a"); }
    p.rect(4, 23, 24, 3, "#d9a520"); p.rect(4, 23, 24, 1, "#ffe07a");
    p.rect(11, 7, 2, 12, "#fff0a8"); p.px(13, 7, "#fffbe0");
    p.ellipse(16, 28, 3, 2, "#a87010");
  },
  // Craft: a hammer crossed over a handsaw, the classic "make things" sign (2026-12-18: it was a
  // lone hammer that looked like a mallet). Each tool lies on a diagonal, so every pixel is
  // turned into "along" (a) and "across" (b) the tool's diagonal, and the tool's shape is
  // decided there: straight edges, no stairs.
  craft(p) {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const cx = x + 0.5 - 16, cy = y + 0.5 - 16;
        let c = null;
        // THE SAW lies on the "\" diagonal: handle at the bottom right, tip at the top left
        // (sb < 0 = toward the bottom left: the blade hangs on that side, away from the hammer's head)
        const sa = (cx + cy) / Math.SQRT2, sb = (cx - cy) / Math.SQRT2;
        if (sa > -14 && sa < 4) {
          const w = 2.4 + ((sa + 14) / 18) * 4;                           // wider toward the handle
          if (sb < 0.8 && sb > -w) c = sb > -0.4 ? "#eef3f6" : sb < 1.2 - w ? "#7d8791" : "#b9c4cd";
          if (sb <= -w && sb > -w - 1.2 && Math.floor(sa * 1.3) % 2 === 0) c = "#6f7983";   // the teeth
        }
        if (sa >= 4 && sa < 12.5 && sb > -7.5 && sb < 1.5) {              // the wooden handle with a hole
          const hole = sa > 6.4 && sa < 10.2 && sb > -5 && sb < -1.6;
          if (!hole) c = sb < -6.4 || sa > 11.4 ? "#8a5a33" : sb > 0.5 ? "#d4a06a" : "#b07a45";
        }
        // THE HAMMER lies on the "/" diagonal: handle at the bottom left, head at the top right
        const ha = (cx - cy) / Math.SQRT2, hb = (cx + cy) / Math.SQRT2;
        if (ha > -15 && ha < 6 && Math.abs(hb) < 1.6) {                    // the handle
          c = ha < -9 ? (hb > 0.4 ? "#8f2f25" : "#c0453a") : hb > 0.5 ? "#8a5a33" : hb < -0.7 ? "#e0b07a" : "#c08850";
        }
        if (ha >= 5 && ha < 10.5 && hb > -4 && hb < 7.5) {                 // the head and its flat face
          c = ha > 9.4 ? "#eef3f6" : ha < 6 ? "#5f6770" : hb > 6.3 ? "#7d8791" : "#a7b1bb";
        }
        if (hb <= -4 && hb > -9.5) {                                       // the claw, curving down
          const t = (-4 - hb) / 5.5;                                       // 0 at the head, 1 at the tip
          const mid = 7.6 - t * t * 3.5, half = 1.7 - t * 0.9;
          if (Math.abs(ha - mid) < half) c = ha - mid > half - 0.9 ? "#d3dbe2" : "#8d97a1";
        }
        if (c) p.px(x, y, c);
      }
    }
  },
  // Market: a stall with a striped awning and crates of produce
  market(p) {
    for (let x = 2; x < 30; x += 4) { p.rect(x, 4, 4, 8, (x / 4) % 2 ? "#ffffff" : "#e63946"); p.ellipse(x + 2, 12, 2, 2, (x / 4) % 2 ? "#ffffff" : "#e63946"); }
    p.rect(2, 4, 28, 1, "#9b1d26");
    p.rect(4, 14, 2, 14, "#8a5a33"); p.rect(26, 14, 2, 14, "#8a5a33");
    p.rect(4, 19, 24, 10, "#b07a45"); p.rect(4, 19, 24, 2, "#d4a06a"); p.rect(4, 24, 24, 1, "#8a5a33");
    for (const [x, c] of [[7, "#e63946"], [11, "#f4a261"], [15, "#6aa84f"], [19, "#ffd166"], [23, "#e63946"]]) { p.ellipse(x, 18, 2, 2, c); p.px(x - 1, 17, "#ffffff"); }
  },
  // Pets: a big paw print
  pets(p) {
    p.ellipse(16, 21, 8, 7, "#b5523b"); p.ellipse(14, 19, 4, 3, "#d4735a");
    for (const [x, y] of [[7, 11], [13, 7], [19, 7], [25, 11]]) { p.ellipse(x, y, 3, 4, "#b5523b"); p.px(x - 1, y - 2, "#e8917a"); }
  },
  // Friends: two smiling people side by side
  friends(p) {
    const person = (x, skin, hair, shirt) => {
      p.ellipse(x, 10, 5, 5, skin); p.rect(x - 5, 4, 10, 4, hair); p.rect(x - 5, 5, 2, 5, hair);
      p.px(x - 2, 10, "#2d2238"); p.px(x + 2, 10, "#2d2238"); p.rect(x - 1, 13, 3, 1, "#b5523b");
      p.ellipse(x, 25, 7, 7, shirt); p.rect(x - 7, 25, 14, 6, shirt); p.rect(x - 7, 25, 3, 6, shade(shirt, 0.2));
    };
    person(22, "#c98b5f", "#4a3428", "#e76f51");
    person(10, "#f2c9a0", "#8a5a33", "#3d7dd1");
  },
  // Porch (Vizinhança): a warm lantern on a hook, glowing
  porch(p) {
    p.ellipse(16, 18, 13, 12, "#fff2c2"); p.ellipse(16, 18, 10, 9, "#ffe9a8");
    p.rect(15, 1, 2, 4, "#4a3527"); p.rect(10, 5, 12, 3, "#4a3527"); p.rect(12, 4, 8, 1, "#6b4f3a");
    p.rect(10, 8, 12, 15, "#4a3527"); p.rect(12, 10, 8, 11, "#ffc93c"); p.rect(13, 11, 2, 9, "#fff4c2");
    p.ellipse(16, 17, 2, 3, "#ff9f1c"); p.px(16, 15, "#fff4c2");
    p.rect(8, 23, 16, 3, "#4a3527"); p.rect(8, 23, 16, 1, "#6b4f3a");
  },
  // Messages: an envelope with a red heart seal
  messages(p) {
    p.rect(3, 8, 26, 18, "#fbf3e2"); p.rect(3, 24, 26, 2, "#e3d3b5");
    for (let i = 0; i < 13; i++) { p.px(3 + i, 8 + Math.round(i * 0.75), "#c9b38a"); p.px(28 - i, 8 + Math.round(i * 0.75), "#c9b38a"); }
    for (let i = 0; i < 10; i++) { p.px(3 + i, 25 - Math.round(i * 0.6), "#e3d3b5"); p.px(28 - i, 25 - Math.round(i * 0.6), "#e3d3b5"); }
    p.ellipse(16, 18, 3, 3, "#e63946"); p.px(15, 17, "#ff8a94");
  },
  // Street: a round tree and a park bench
  street(p) {
    p.rect(11, 16, 4, 12, "#7a4b2a"); p.rect(11, 16, 1, 12, "#a06a3a");
    p.ellipse(13, 11, 10, 9, "#3f7d36"); p.ellipse(11, 9, 7, 6, "#5e9444"); p.ellipse(9, 7, 3, 2, "#84bc62");
    p.rect(17, 21, 13, 2, "#b07a45"); p.rect(17, 24, 13, 2, "#a06a3a"); p.rect(18, 26, 2, 3, "#5a3820"); p.rect(27, 26, 2, 3, "#5a3820");
    p.rect(2, 29, 28, 2, "#7cb35b");
  },
  // Ranking: a golden trophy with handles and a star
  ranking(p) {
    p.rect(9, 4, 14, 12, "#f2c037"); p.ellipse(16, 15, 7, 5, "#f2c037"); p.rect(9, 4, 14, 2, "#ffe07a");
    p.rect(20, 5, 3, 11, "#c9961a");
    p.rect(4, 6, 5, 2, "#d9a520"); p.rect(4, 6, 2, 7, "#d9a520"); p.rect(4, 12, 5, 2, "#d9a520");
    p.rect(23, 6, 5, 2, "#c9961a"); p.rect(26, 6, 2, 7, "#c9961a"); p.rect(23, 12, 5, 2, "#c9961a");
    p.rect(14, 20, 4, 4, "#c9961a"); p.rect(10, 24, 12, 3, "#8a5a33"); p.rect(8, 27, 16, 3, "#6b4426");
    p.px(16, 8, "#ffffff"); p.rect(15, 9, 3, 1, "#fff3b8"); p.px(16, 10, "#fff3b8");
  },
  // Collection: an open album with photos and a gold star
  collection(p) {
    p.rect(2, 6, 28, 21, "#8a5a33"); p.rect(4, 7, 12, 19, "#fbf3e2"); p.rect(16, 7, 12, 19, "#f3e6cc"); p.rect(15, 6, 2, 21, "#6b4426");
    p.rect(6, 9, 8, 6, "#7ec8e3"); p.rect(6, 13, 8, 2, "#6aa84f"); p.rect(6, 17, 8, 6, "#f4a261"); p.ellipse(10, 20, 2, 2, "#ffd166");
    p.rect(18, 9, 8, 6, "#cdb4db"); p.ellipse(22, 20, 4, 4, "#f2c037"); p.px(21, 18, "#fff3b8");
  },
  // Me (profile): a smiling person, head and shoulders
  profile(p) {
    p.ellipse(16, 27, 11, 7, "#3d7dd1"); p.rect(5, 27, 22, 5, "#3d7dd1"); p.rect(5, 27, 4, 5, "#5f9be0");
    p.ellipse(16, 12, 7, 8, "#f2c9a0"); p.ellipse(14, 9, 3, 3, "#ffe0c2");
    p.rect(9, 3, 14, 5, "#8a5a33"); p.rect(9, 3, 3, 9, "#8a5a33"); p.rect(20, 3, 3, 7, "#8a5a33");
    p.rect(12, 12, 2, 3, "#2d2238"); p.rect(18, 12, 2, 3, "#2d2238"); p.px(12, 12, "#ffffff"); p.px(18, 12, "#ffffff");
    p.rect(14, 17, 4, 1, "#b5523b"); p.px(13, 16, "#b5523b"); p.px(18, 16, "#b5523b");
  },

  // A yellow pencil lying from bottom-left to top-right: graphite tip, wood, 3-tone body,
  // a silver band and a pink eraser
  pencil(p) {
    const band = (t, colors) => {                     // one slice across the pencil, at step t
      const cx = 5 + t, cy = 26 - t;
      colors.forEach((color, i) => { const k = i - 3; p.rect(cx + k, cy + k, 2, 1, color); });
    };
    for (let t = 0; t <= 22; t++) {
      if (t < 2) band(t, [null, null, "#3d3d3d", "#3d3d3d", null, null].map((c) => c || "rgba(0,0,0,0)"));
      else if (t < 6) { const w = t - 1; band(t, ["", "", "", "", "", ""].map((_, i) => Math.abs(i - 2.5) <= w ? (i < 3 ? "#f2d0a4" : "#d9a874") : "rgba(0,0,0,0)")); }
      else if (t < 17) band(t, ["#fff1a8", "#ffd84d", "#ffd84d", "#f2b632", "#d9962a", "#b9781f"]);
      else if (t < 19) band(t, ["#ffffff", "#d7dde3", "#c3ccd4", "#aab4be", "#8e99a4", "#727d88"]);
      else band(t, ["#ffd0e2", "#ff9ec4", "#ff9ec4", "#f27aa8", "#dc5e8e", "#c24b78"]);
    }
    p.px(4, 27, "#2b2b2b");
  },
  // A cozy little house: a red shingled roof, a chimney with a puff, a door, a warm window
  house(p) {
    p.rect(21, 4, 4, 8, "#a65a3c"); p.rect(21, 4, 1, 8, "#c57a5a"); p.rect(20, 3, 6, 2, "#7d4029");   // chimney
    p.ellipse(25, 1, 2, 1, "#dfe3ea");
    for (let y = 6; y < 17; y++) {                     // roof
      const half = 3 + Math.round((y - 6) * 1.2);
      p.rect(16 - half, y, half * 2, 1, (y - 6) % 3 === 2 ? "#a83226" : "#d1483a");
      p.rect(16 - half, y, 2, 1, "#e8695a");
    }
    p.rect(2, 17, 28, 2, "#7d2219");
    p.rect(5, 19, 22, 11, "#f4e1c1"); p.rect(5, 19, 22, 2, "#d9c3a0");   // walls, shadow under the roof
    p.rect(24, 21, 3, 9, "#e3cda8");
    p.rect(13, 21, 7, 9, "#8b5a2b"); p.rect(13, 21, 2, 9, "#a8723f"); p.px(18, 25, "#f2c94c");   // door
    p.rect(7, 22, 5, 4, "#ffd36b"); p.rect(7, 22, 5, 1, "#fff0b5"); p.rect(9, 22, 1, 4, "#f4e1c1");   // warm window
    p.rect(21, 22, 4, 4, "#7ec8e3"); p.rect(21, 22, 4, 1, "#bfe6f5");
    p.rect(3, 30, 26, 1, "#6aa84f"); p.ellipse(5, 29, 3, 2, "#5e9444"); p.ellipse(27, 29, 3, 2, "#5e9444");
  },
  // A bed seen from the side: a round headboard, a white pillow, a blue blanket with a fold
  bed(p) {
    p.rect(2, 9, 5, 19, "#8b5a2b"); p.ellipse(4, 9, 3, 3, "#8b5a2b"); p.rect(2, 9, 2, 19, "#a8723f");   // headboard
    p.rect(26, 17, 4, 11, "#8b5a2b"); p.rect(26, 17, 2, 11, "#a8723f");   // footboard
    p.rect(7, 19, 19, 5, "#f4f1ea");                                      // mattress
    p.ellipse(11, 17, 5, 3, "#ffffff"); p.rect(7, 19, 9, 1, "#d9d4c8");  // pillow
    p.rect(14, 16, 12, 8, "#5fa8d3"); p.rect(14, 16, 12, 2, "#8cc6e6");  // blanket
    p.rect(14, 18, 12, 1, "#3f86b3"); p.rect(14, 23, 12, 1, "#3f86b3");
    p.rect(7, 24, 19, 3, "#6d4320"); p.rect(7, 24, 19, 1, "#8b5a2b");    // frame
    p.rect(3, 28, 3, 2, "#5a3820"); p.rect(27, 28, 3, 2, "#5a3820");      // legs
  },
  // A folded paper map in three panels: green land, a blue river, a dotted path, a red pin
  map(p) {
    const panels = [[2, 6, "#cfe7a8"], [12, 3, "#b7d98c"], [22, 6, "#cfe7a8"]];
    panels.forEach(([x, y, color], i) => {
      p.rect(x, y, 10, 22, color);
      p.rect(x, y, 10, 1, i === 1 ? "#d9edbd" : "#e2f2c6");
      p.rect(i === 1 ? x + 9 : x, y, 1, 22, "rgba(60, 80, 30, 0.25)");   // the folds
    });
    for (let x = 2; x < 32; x++) {                     // a river winding across
      const y = 18 + Math.round(Math.sin(x / 4) * 2) + (x >= 12 && x < 22 ? -3 : 0);
      p.rect(x, y, 1, 2, "#5fa8d3"); p.px(x, y, "#8cc6e6");
    }
    for (const [x, y] of [[5, 12], [8, 10], [11, 9], [15, 9], [18, 11]]) p.px(x, y, "#a0522d");   // a dotted path
    p.ellipse(7, 23, 2, 1, "#7cb35b"); p.ellipse(27, 12, 2, 2, "#7cb35b");   // little trees
    p.ellipse(22, 9, 4, 4, "#e63946"); p.ellipse(21, 8, 1, 1, "#ff8a94");   // the pin
    p.rect(22, 12, 1, 4, "#9b1d26"); p.px(23, 16, "rgba(0,0,0,0.3)");
  },
};

// The icon as HTML, ready to put in a page: <img class="px-icon" ...>
// Unknown names fall back to nothing (so a typo never breaks a screen).
function pixelIcon(name, extraClass = "") {
  if (!PIXEL_ICONS[name] && !PIXEL_ICONS_32[name]) return "";
  // px-<name> (e.g. px-gold): a fixed handle for the CSS (the alt text gets translated)
  return `<img class="px-icon px-${name} ${extraClass}" src="${iconPicture(name)}" alt="${name}">`;
}

// A furniture's picture as a small thumbnail, for the Craft app (Room and Yard tabs).
// It uses the default colors from crafting.js / yard.js.
function furnitureThumb(type) {
  const looks = (typeof FURNITURE_LOOKS !== "undefined" && FURNITURE_LOOKS[type])
    || (typeof DECORATION_LOOKS !== "undefined" && DECORATION_LOOKS[type]);
  if (!looks || !FURNITURE_SPRITES[type]) return "";
  const picture = furniturePicture({ type: type, colors: looks.colors });
  return `<span class="thumb">${livingThumb(type, picture)}</span>`;   // cozy-life.js: it moves a little
}
