// =========================================================
// COZY LIFE (cozy pass, 2026-12-18): small, slow things that move, so the game feels alive.
// What players call "cozy" (see IDEAS.md › Cozy pass): soft, gentle sights; nothing fast or loud.
//
//   In the furniture (room.js calls decorateCozy for every piece):
//     - plants and trees sway a tiny bit, each in its own time
//     - candles, the fireplace and the fire pit have flickering flames
//     - steam rises from a mug and a teapot; bubbles in the fishbowl
//     - fairy lights twinkle; the window's clouds drift by
//   In the scene (room.js calls drawCozyLife):
//     - a sunbeam with floating dust in your room on sunny days
//     - small clouds drifting over yards
//     - butterflies on spring and summer days, fireflies on warm nights
//   Art pass (2026-12-18, the owner's wishes):
//     - trees: the leafy top moves softly in the breeze (the trunk stays), and now and then a
//       leaf drifts down (green in summer, orange in fall, pink petals from a cherry in spring)
//     - chimney smoke over the house
//     - the rocking chair rocks while you sit in it, and slows down after you get up
//     - in bed you breathe slowly (the bed itself stays still)
//
// All of it is only for the eyes: nothing here changes the game. Phones with "reduce motion"
// turned on get none of it (style.css). The bed never moves (the owner's wish).
// =========================================================

// Plants that sway (from the bottom; hanging ones from the top)
const COZY_SWAY = ["plant", "monstera", "bonsai", "cactus", "tree", "pineTree", "appleTree", "cherryTree",
  "bush", "flowers", "roses", "sunflowers", "lavender", "vegetablePatch", "sunflowerVase", "pottedApple"];
const COZY_SWAY_FROM_TOP = ["hangingPlant", "wheatWreath", "harvestGarland", "dryingRack"];
// Trees: the leafy top leans in the breeze (a "skew" from the ground: the trunk stays put)
const COZY_TREES = ["tree", "appleTree", "cherryTree", "pineTree"];
const COZY_TWINKLE = ["fairyLights", "stringLights"];

// Little moving pictures on a piece: [kind, x, y, w, h] in the piece's own pixels
const COZY_EFFECTS = {
  candles:   [["flame", 2, 3, 3, 5], ["flame", 7, -1, 3, 5], ["flame", 12, 5, 3, 5]],
  fireplace: [["fire", 29, 50, 26, 22]],
  firePit:   [["fire", 15, 8, 20, 24]],
  mug:       [["steam", 3, -11, 6, 10]],
  teapot:    [["steam", 6, -11, 6, 10], ["steam", 3, -9, 6, 10]],
  // Farmhouse furniture (2026-12-19): little guests that come and go (their pictures: farmGuest, below)
  pumpkinLamp:   [["flame", 12, 17, 4, 6]],      // only when it's lit (style.css)
  harvestTable:  [["steam", 50, 8, 6, 10], ["steam", 56, 6, 6, 10]],
  eggBasket:     [["farm-peek", 10, 2, 9, 11, "chick"]],      // a chick looks out of the basket
  haySofa:       [["farm-peek", 46, -7, 11, 10, "mouse"]],    // a mouse looks over the back
  henNest:       [["farm-blink", 30, 7, 7, 4, "lid"], ["farm-heart", 36, -6, 6, 6, "heart"]],
  sunflowerVase: [["farm-bee", 2, 2, 6, 5, "bee"]],
  sunflowerLamp: [["farm-bee far", 6, 4, 6, 5, "bee"]],
  strawberryRug: [["farm-ladybug", 14, 26, 5, 4, "ladybug"]],
  sunflowerMirror: [["farm-shine", 14, 14, 20, 20, "shine"]],
  jamJars:       [["farm-shine small", 2, 6, 24, 12, "shine"]],
  strawRug:      [["farm-walk", 10, 16, 9, 11, "chick"]],     // a chick crosses the rug
  carrotPlush:   [["farm-blink", 9, 24, 12, 5, "carrotLids"]],
  appleBasket:   [["farm-peek", 8, 1, 6, 8, "worm"]],         // somebody lives in an apple
  pumpkinPouf:   [["farm-ladybug", 8, 12, 5, 4, "ladybug"]],
  preserveShelf: [["farm-shine", 8, 12, 24, 16, "shine"], ["farm-shine small", 32, 56, 24, 12, "shine"]],
  // (the farm bed stays still, like every bed)
  birdcage:      [["farm-heart", 18, 6, 6, 8, "note"]],       // the bird sings
  kitchenCounter: [["drip", 50, 5, 2, 3, "drop"]],
  fishbowl:  [["fishbubble", 7, 15, 2, 2], ["fishbubble", 12, 16, 2, 2], ["fishbubble", 15, 14, 2, 2]],
};

// A number from a text (the piece's id), so each piece sways in its own time, the same every redraw
function cozySeed(text) {
  let n = 0;
  for (const ch of String(text)) n = (n * 31 + ch.charCodeAt(0)) % 9973;
  return n / 9973;
}

// ---------------------------------------------------------
// On one piece of furniture (room.js createFurnitureElement)
// ---------------------------------------------------------
function decorateCozy(el, item) {
  const seed = cozySeed(item.id);
  if (COZY_TREES.includes(item.type)) {
    el.classList.add("cozy-leaves");
    el.style.setProperty("--sway-time", (7 + seed * 4).toFixed(2) + "s");
    el.style.setProperty("--sway-delay", (-seed * 9).toFixed(2) + "s");
  } else if (COZY_SWAY.includes(item.type) || COZY_SWAY_FROM_TOP.includes(item.type)) {
    el.classList.add("cozy-sway");
    if (COZY_SWAY_FROM_TOP.includes(item.type)) el.classList.add("from-top");
    el.style.setProperty("--sway-time", (5 + seed * 3).toFixed(2) + "s");
    el.style.setProperty("--sway-delay", (-seed * 8).toFixed(2) + "s");
  }
  if (COZY_TWINKLE.includes(item.type)) {
    el.classList.add("cozy-twinkle");
    el.style.setProperty("--sway-delay", (-seed * 3).toFixed(2) + "s");
  }
  if (item.id === cozyRocking) el.classList.add("cozy-rocking");   // still rocking after a redraw
  if (item.type === "window") windowLayers(el, item);
  cozyEffects(item.type, seed).forEach((fx) => el.appendChild(fx));
}

// The little moving pictures of one kind of piece, ready to put on top of its picture
function cozyEffects(type, seed) {
  const sprite = FURNITURE_SPRITES[type];
  return (COZY_EFFECTS[type] || []).map(([kind, x, y, w, h, guest], i) => {
    const fx = document.createElement("div");
    fx.className = "cozy-fx " + kind;
    fx.style.left = (x / sprite.w) * 100 + "%";
    fx.style.top = (y / sprite.h) * 100 + "%";
    fx.style.width = (w / sprite.w) * 100 + "%";
    fx.style.height = (h / sprite.h) * 100 + "%";
    fx.style.animationDelay = (-(seed + i * 0.37) * 3).toFixed(2) + "s";
    if (kind === "flame" || kind === "fire") fx.style.backgroundImage = "url(" + firePicture(w, h, i) + ")";
    if (kind === "steam") fx.style.backgroundImage = "url(" + steamPicture() + ")";
    if (guest) fx.style.backgroundImage = "url(" + farmGuest(guest) + ")";
    if (kind === "fishbubble") fx.style.backgroundImage = "url(" + bubblePicture() + ")";
    return fx;
  });
}

// ---------------------------------------------------------
// In the apps (2026-12-20, "in my house app the furniture doesn't move"): the same life, in the
// small pictures of My Home, Craft, the Market... (ui-pixel.js furnitureThumb)
// ---------------------------------------------------------
function livingThumb(type, picture) {
  const seed = cozySeed(type);
  const sways = COZY_SWAY_FROM_TOP.includes(type) ? " thumb-sway from-top" : COZY_SWAY.includes(type) ? " thumb-sway" : COZY_TWINKLE.includes(type) ? " thumb-twinkle" : "";
  const effects = cozyEffects(type, seed).map((fx) => fx.outerHTML).join("");
  return `<span class="thumb-live${sways}" style="animation-delay:-${(seed * 7).toFixed(2)}s"><img src="${picture}" alt="">${effects}</span>`;
}
// The open app is drawn again when a number changes: its pictures go on moving from where they were
function keepThumbsMoving(screen) {
  for (const move of screen.getAnimations({ subtree: true })) if (move.effect.target.closest(".thumb-live")) move.startTime = 0;
}

// THE WINDOW in 3 layers: the view (the piece's own picture), the clouds drifting by, the frame on top
// (sprites-furniture.js draws the parts). The clouds' strip is 2 glass-widths wide and slides one width.
function windowLayers(el, item) {
  const variant = weatherLook() + "-" + skyTime();   // seasons.js, game-clock.js
  el.style.backgroundImage = "url(" + furniturePicture(item, variant + "-view") + ")";
  const glass = document.createElement("div");
  glass.className = "window-glass";
  const shape = (item.colors || {}).shape;
  if (shape === "round") glass.style.clipPath = "circle(49.4% at 50% 59%)";
  if (shape === "arched") glass.style.clipPath = archedGlassClip();
  const strip = document.createElement("div");
  strip.className = "window-clouds";
  strip.style.backgroundImage = "url(" + windowCloudsPicture(variant) + ")";
  glass.appendChild(strip);
  const frame = document.createElement("div");
  frame.className = "window-frame";
  frame.style.backgroundImage = "url(" + furniturePicture(item, variant + "-frame") + ")";
  el.append(glass, frame);
}

// The arched window's glass (x 18-78, y 12-64 of the window): its top follows the arch
function archedGlassClip() {
  const points = [];
  for (let x = 18; x <= 78; x += 3) {
    const t = (x - 48) / 34;
    const top = 8 + 16 * (1 - Math.sqrt(Math.max(0, 1 - t * t))) + 4;   // under the arch's 4-pixel frame
    points.push(((x - 18) / 60 * 100).toFixed(1) + "% " + (Math.max(0, top - 12) / 52 * 100).toFixed(1) + "%");
  }
  return "polygon(" + points.join(", ") + ", 100% 100%, 0% 100%)";
}

// The clouds of the window, on a see-through strip the size of the glass (60 × 52)
function windowCloudsPicture(variant) {
  const [weatherName, time] = variant.split("-");
  const look = WINDOW_WEATHER[weatherName] || WINDOW_WEATHER.sunny;
  return cachedPicture("window-clouds|" + variant, 60, 52, (p) => drawWindowClouds(p, look, time, -18, -12, 60));
}

// ---------------------------------------------------------
// Tiny pictures (2 frames side by side: style.css flips between them)
// ---------------------------------------------------------
// A pixel flame: each column a bit taller or shorter in each frame
function firePicture(w, h, seed = 0) {
  return cachedPicture("cozy-fire|" + w + "|" + h + "|" + (seed % 3), w * 2, h, (p) => {
    for (let frame = 0; frame < 2; frame++) {
      for (let x = 0; x < w; x++) {
        const t = (x + 0.5 - w / 2) / (w / 2);                     // -1 at the left, 1 at the right
        const wave = 0.72 + 0.28 * hash(x * 1.7 + frame * 9.1 + seed * 3.3);
        const height = Math.round(h * (1 - t * t) * wave);
        for (let j = 0; j < height; j++) {
          const y = h - 1 - j, up = j / Math.max(1, height);       // 0 at the bottom, 1 at the tip
          const core = Math.abs(t) < 0.45 && up < 0.55;
          const color = j === height - 1 ? "#e0521f" : core ? (up < 0.25 ? "#fff1b0" : "#ffd35a") : up > 0.7 ? "#f07a24" : "#f8a531";
          p.px(frame * w + x, y, color);
        }
      }
    }
  });
}
// A wisp of steam (it rises and fades: style.css)
function steamPicture() {
  return cachedPicture("cozy-steam", 6, 10, (p) => {
    for (const [x, y] of [[2, 9], [3, 8], [3, 7], [2, 6], [2, 5], [3, 4], [4, 3], [4, 2], [3, 1], [3, 0]]) p.px(x, y, "rgba(255,255,255,0.75)");
  });
}
// The little guests of the farmhouse furniture, at double detail
const FARM_GUESTS = {
  chick: [18, 22, (p) => {
    p.ellipse(9, 16, 7, 6, "#f7cf4a"); p.ellipse(9, 8, 6, 6, "#fbdc6a"); p.rect(8, 1, 2, 3, "#f7cf4a");
    p.rect(5, 7, 2, 3, "#2a1c16"); p.rect(11, 7, 2, 3, "#2a1c16"); p.rect(7, 10, 4, 2, "#f2902c"); p.px(4, 11, "#f6a08e"); p.px(13, 11, "#f6a08e"); p.outline(-0.5); }],
  mouse: [22, 20, (p) => {
    for (const x of [5, 16]) { p.ellipse(x, 6, 4, 4, "#a99a90"); p.ellipse(x, 6, 2, 2, "#f2b6ae"); }
    p.ellipse(11, 13, 7, 6, "#b8aaa0"); p.rect(7, 11, 2, 3, "#2a1c16"); p.rect(13, 11, 2, 3, "#2a1c16"); p.rect(10, 15, 2, 2, "#e88a90"); p.outline(-0.5); }],
  lid: [14, 8, (p) => { p.rect(2, 1, 6, 6, "#f6ead2"); p.rect(2, 4, 5, 1, "#5a3a2a"); }],
  worm: [12, 16, (p) => { for (let i = 0; i < 12; i++) p.rect(4 + Math.round(Math.sin(i / 2.5) * 1.5), 4 + i, 5, 1, i % 3 ? "#a9cf5a" : "#86ad3f"); p.ellipse(6, 4, 4, 3, "#bfe06e"); p.rect(4, 3, 1, 2, "#23321a"); p.rect(8, 3, 1, 2, "#23321a"); p.rect(5, 6, 3, 1, "#c8573f"); p.outline(-0.5); }],
  carrotLids: [24, 10, (p) => { for (const x of [1, 17]) { p.rect(x, 1, 6, 7, "#f39a44"); p.rect(x, 5, 6, 1, "#33231a"); } }],
  note: [12, 16, (p) => { p.ellipse(4, 12, 3, 2, "#5d4a8a"); p.rect(6, 2, 2, 11, "#5d4a8a"); p.rect(8, 2, 3, 3, "#5d4a8a"); p.rect(10, 4, 1, 3, "#5d4a8a"); p.px(3, 11, "#b0a0e0"); }],
  drop: [4, 6, (p) => { p.rect(1, 0, 2, 5, "#4fb0dc"); p.rect(0, 2, 4, 3, "#74c8ea"); p.px(1, 2, "#ffffff"); }],
  heart: [12, 12, (p) => { p.ellipse(4, 4, 3, 3, "#f0707c"); p.ellipse(8, 4, 3, 3, "#f0707c"); for (let i = 0; i < 6; i++) p.rect(1 + i, 5 + i, 10 - i * 2, 1, "#f0707c"); p.rect(3, 3, 2, 1, "#ffc4ca"); }],
  bee: [24, 10, (p) => {                                       // 2 frames: wings up, wings down
    for (const [x, up] of [[0, 0], [12, 3]]) { p.rect(x + 4, up, 3, 3, "#eef8ff"); p.ellipse(x + 6, 6, 4, 2, "#f2c22e"); p.rect(x + 5, 4, 1, 5, "#3a2a1a"); p.rect(x + 8, 5, 1, 3, "#3a2a1a"); p.rect(x + 10, 5, 1, 2, "#3a2a1a"); } }],
  ladybug: [10, 8, (p) => { p.ellipse(5, 4, 3, 3, "#8f1522"); p.rect(4, 1, 1, 6, "#2a1216"); p.px(3, 3, "#2a1216"); p.px(6, 4, "#2a1216"); p.rect(7, 3, 2, 3, "#2a1216"); p.outline(-0.6); }],
  shine: [20, 20, (p) => { for (let i = 0; i < 20; i++) { p.rect(Math.max(0, 14 - i), i, 4, 1, "rgba(255,255,255,.75)"); p.rect(Math.max(0, 19 - i), i, 1, 1, "rgba(255,255,255,.55)"); } }],
};
function farmGuest(name) {
  const [w, h, draw] = FARM_GUESTS[name];
  return cachedPicture("farm-guest|" + name, w, h, draw);
}
// A little bubble
function bubblePicture() {
  return cachedPicture("cozy-bubble", 2, 2, (p) => { p.rect(0, 0, 2, 2, "rgba(255,255,255,0.85)"); p.px(1, 1, "rgba(200,230,255,0.6)"); });
}
// A butterfly: wings open (frame 1) and closed (frame 2)
function butterflyPicture(color) {
  return cachedPicture("cozy-butterfly|" + color, 14, 5, (p) => {
    const dark = shade(color, -0.35);
    for (const [x, y] of [[0, 0], [1, 0], [5, 0], [6, 0], [0, 1], [1, 1], [2, 1], [4, 1], [5, 1], [6, 1], [1, 2], [2, 2], [4, 2], [5, 2], [1, 3], [5, 3]]) p.px(x, y, color);
    for (const [x, y] of [[2, 0], [2, 1], [4, 0], [4, 1], [2, 2], [4, 2]]) p.px(7 + x, y, color);
    for (const f of [0, 7]) for (let y = 1; y < 4; y++) p.px(f + 3, y, dark);   // the body
  });
}
// A small soft cloud for the yard's sky
function skyCloudPicture(color) {
  return cachedPicture("cozy-cloud|" + color, 48, 14, (p) => {
    p.ellipse(22, 8, 16, 5, color);
    p.ellipse(30, 5, 9, 5, color);
    p.ellipse(14, 6, 7, 4, color);
    p.rect(8, 11, 30, 1, shade(color, -0.12));
  });
}

// ---------------------------------------------------------
// In the scene (room.js drawRoom, after the weather)
// ---------------------------------------------------------
function drawCozyLife(roomEl) {
  const scene = currentScene;
  const time = skyTime(), weather = weatherLook(), season = currentSeason();   // game-clock.js, seasons.js
  const dry = weather !== "rainy" && weather !== "snowy";
  if (scene === "room" && (time === "day" || time === "dawn") && (weather === "sunny" || weather === "windy")) drawSunbeams(roomEl);
  if (scene === "yard" || scene === "visit") drawSkyClouds(roomEl, weather, time);
  if (scene === "yard" || scene === "visit") drawChimneySmoke(roomEl);
  const garden = ["yard", "visit", "park"].includes(scene);
  if (garden && weather !== "rainy") drawFallingLeaves(roomEl, season);
  if ((scene === "yard" || scene === "visit") && dry && time === "day") drawSidewalkBirds(roomEl);
  if (garden && dry && time === "day" && (season === "spring" || season === "summer")) drawButterflies(roomEl);
  if (garden && dry && (time === "night" || time === "dusk") && season !== "winter") drawFireflies(roomEl);
}

// One cozy piece in the scene: a world box (x, y, w, h in world pixels)
function cozyExtra(roomEl, className, x, y, w, h) {
  const el = document.createElement("div");
  el.className = "scene-extra cozy-extra " + className;
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  if (w) el.style.width = worldX(w);
  if (h) el.style.height = worldY(h);
  roomEl.appendChild(el);
  return el;
}

// Now and then a leaf drifts down from a tree, swaying (2 per tree, each on its own slow loop)
const FALLING_LEAF_COLORS = {
  spring: ["#6aa84f", "#84bc62"], summer: ["#5c9a46", "#7cb35b"], fall: ["#d9822b", "#c8642c", "#e0b040"],
};
function drawFallingLeaves(roomEl, season) {
  const depths = pieceDepths();                               // room.js
  for (const item of sceneObjects()) {
    if (!COZY_TREES.includes(item.type) || item.type === "pineTree") continue;
    const colors = item.type === "cherryTree" && season === "spring" ? ["#ffc8dd", "#ffafcc"] : FALLING_LEAF_COLORS[season];
    if (!colors) continue;                                     // winter: bare
    const sprite = FURNITURE_SPRITES[item.type], seed = cozySeed(item.id);
    for (let i = 0; i < 2; i++) {
      const leaf = cozyExtra(roomEl, "falling-leaf" + (i ? " path-1" : ""), item.x + sprite.w * (0.25 + 0.5 * hash(seed * 7 + i)), item.y + sprite.h * 0.35, 3, 2);
      leaf.style.background = colors[i % colors.length];
      leaf.style.zIndex = depths.get(item) + 1;               // in front of its tree
      leaf.style.animationDuration = (11 + hash(seed + i) * 7).toFixed(1) + "s";
      leaf.style.animationDelay = (-hash(seed * 3 + i) * 18).toFixed(1) + "s";
    }
  }
}

// Two little sparrows on the sidewalk (art pass 2: "the street is too still"): they hop a few
// steps, peck at the ground, turn around. Each on its own slow loop.
function drawSidewalkBirds(roomEl) {
  [[150, 0], [430, 1]].forEach(([x, i]) => {
    const bird = cozyExtra(roomEl, "sidewalk-bird" + (i ? " path-1" : ""), x, 337, 8, 6);
    bird.style.backgroundImage = "url(" + sparrowPicture() + ")";
    bird.style.animationDelay = (-i * 7) + "s";
  });
}
function sparrowPicture() {
  return cachedPicture("cozy-sparrow", 8, 6, (p) => {
    p.rect(2, 2, 4, 3, "#9c7a54");            // body
    p.rect(5, 1, 2, 2, "#7a5a3a");            // head
    p.px(6, 1, "#2b2b2b");                    // eye
    p.px(7, 2, "#e0a030");                    // beak
    p.rect(2, 3, 3, 1, "#c8a77d");            // wing light
    p.rect(0, 2, 2, 1, "#6e5236");            // tail
    p.rect(3, 5, 1, 1, "#e0a030"); p.rect(5, 5, 1, 1, "#e0a030");   // feet
    p.rect(3, 4, 3, 1, "#e9dcc4");            // belly
  });
}

// THE ROCKING CHAIR AND THE BED (main.js calls cozyTick every second)
// Sitting in a rocking chair: the chair and you rock together. Getting up: it slows to a stop.
// In bed: you breathe slowly (style.css, ".character.readInBed").
let cozyRocking = null;   // the id of the chair rocking now
function cozyTick() {
  if (!character.el) return;
  let chair = null;
  if (character.state === "readOnChair" && !character.target) {
    chair = sceneObjects().find((o) => o.type === "rockingChair" && Math.abs(o.x + 20 - character.x) < 3 && Math.abs(o.y + 52 - character.y) < 3);
  }
  const id = chair ? chair.id : null;
  // (set again every second: a new state or a redrawn room drops the classes)
  character.el.classList.toggle("cozy-rocking", !!id);
  const now = id && document.getElementById(id);
  if (now && !now.classList.contains("cozy-rocking")) { now.classList.remove("cozy-settle"); now.classList.add("cozy-rocking"); }
  if (id === cozyRocking) return;
  const before = cozyRocking && document.getElementById(cozyRocking);
  if (before) {                                                // you got up: it slows down
    before.classList.remove("cozy-rocking");
    before.classList.add("cozy-settle");
    setTimeout(() => before.classList.remove("cozy-settle"), 4200);
  }
  cozyRocking = id;
}

// A thin curl of smoke from the chimney (art pass): somebody's home, the fire is on.
// The chimney's top is at x 390-414, y 36 (house-look.js), the same at every house level.
function drawChimneySmoke(roomEl) {
  for (let i = 0; i < 4; i++) {
    const puff = cozyExtra(roomEl, "chimney-smoke", 398 + (i % 2) * 3, 30, 9, 9);
    puff.style.animationDelay = (-i * 1.6) + "s";
  }
}

// The sun comes in through each window: a soft slanted beam to the floor, dust floating in it
function drawSunbeams(roomEl) {
  for (const item of sceneObjects()) {
    if (item.type !== "window") continue;
    const beam = cozyExtra(roomEl, "sunbeam", item.x - 40, item.y + 12, 120, 150);
    beam.style.clipPath = "polygon(48.3% 0%, 98.3% 0%, 56.7% 100%, 6.7% 100%)";   // the glass, sliding down-left to the floor
    for (let i = 0; i < 6; i++) {
      const dust = cozyExtra(roomEl, "dust", item.x - 10 + hash(i * 5.1 + item.x) * 70, item.y + 40 + hash(i * 2.3) * 90, 1.5, 1.5);
      dust.style.animationDelay = (-i * 2.1) + "s";
      dust.style.animationDuration = (9 + (i % 3) * 3) + "s";
    }
  }
}

// Small clouds high in the sky, drifting very slowly (above the roofs)
function drawSkyClouds(roomEl, weather, time) {
  const sky = YARD_SKIES[weather] || YARD_SKIES.sunny;          // sprites-yard.js: the same colors as the sky
  const at = SKY_TIMES[time];
  const color = at ? (sky.sun ? at.cloudTint : shade(at.cloudTint, -0.15)) : sky.cloud;
  [[4, 150], [14, 210], [9, 260]].forEach(([y, seconds], i) => {
    const track = cozyExtra(roomEl, "sky-cloud", 0, y);
    track.style.animationDuration = seconds + "s";
    track.style.animationDelay = (-seconds * (0.15 + i * 0.3)) + "s";
    const cloud = document.createElement("img");
    cloud.src = skyCloudPicture(color);
    cloud.alt = "";
    track.appendChild(cloud);
  });
}

// Two butterflies fluttering around the garden
function drawButterflies(roomEl) {
  ["#f6a04d", "#f4f1ea", "#8ecae6"].slice(0, 2 + (Math.random() < 0.5 ? 1 : 0)).forEach((color, i) => {
    const path = cozyExtra(roomEl, "butterfly-path path-" + (i % 3), 80 + i * 190, 200 + (i % 2) * 50, 7, 5);
    path.style.animationDelay = (-i * 7) + "s";
    const fly = document.createElement("div");
    fly.className = "butterfly";
    fly.style.backgroundImage = "url(" + butterflyPicture(color) + ")";
    path.appendChild(fly);
  });
}

// Fireflies: soft yellow dots that drift and glow, on warm evenings
function drawFireflies(roomEl) {
  for (let i = 0; i < 8; i++) {
    const fly = cozyExtra(roomEl, "firefly path-" + (i % 3), 30 + hash(i * 3.3) * 580, 150 + hash(i * 7.7) * 170, 2.5, 2.5);
    fly.style.animationDelay = (-i * 1.9) + "s, " + (-i * 0.7) + "s";
  }
}
