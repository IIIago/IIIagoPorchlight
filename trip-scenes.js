// =========================================================
// TRIP SCENES and the ACTIVITY CARD
// 1. While you're out on a trip, a little animation shows what you're
//    doing: cutting wood at the lumber yard, picking up cans at the
//    scrapyard, fishing at the pier... Your pet comes along in it.
// 2. The ACTIVITY CARD at the bottom of the screen: what you're doing
//    right now and the time left (click it to see more).
// Drawing only: what a trip gives stays in game-rules.js.
// =========================================================

const TRIP_W = 192;   // the scene's size in pixels
const TRIP_H = 96;    // (drawn 2× bigger in the trip menu)

// ---------------------------------------------------------
// Small drawing helpers (on a <canvas>, every frame)
// ---------------------------------------------------------

// Pictures (data URLs from pixel-art.js) turned into <img> the canvas can draw
const tripImages = {};
function tripImage(url) {
  if (!tripImages[url]) {
    const img = new Image();
    img.src = url;
    tripImages[url] = img;
  }
  return tripImages[url];
}

// Draws a picture with its top-left corner at x, y. flip = mirrored (facing left).
function drawPic(ctx, url, x, y, flip) {
  const img = tripImage(url);
  if (!img.complete || !img.naturalWidth) return;   // still loading: skip this frame
  x = Math.round(x);
  y = Math.round(y);
  if (!flip) return ctx.drawImage(img, x, y);
  ctx.save();
  ctx.translate(x + img.naturalWidth, y);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

// A filled rectangle of pixels
function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// A straight line of pixels from (x1, y1) to (x2, y2): a fishing rod, a line...
function pixelLine(ctx, x1, y1, x2, y2, color) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= steps; i++) box(ctx, x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps, 1, 1, color);
}

// From a to b: k = 0 -> a, k = 1 -> b
const lerp = (a, b, k) => a + (b - a) * k;

// You (your real look from sprites-character.js), feet at feetY.
// The sprite is 32 × 48; the hand is around (x + 19, feetY - 18).
function drawMe(ctx, x, feetY, pose = "stand", dir = "side", flip = false) {
  const blinking = Date.now() % 3200 < 140;
  drawPic(ctx, getCharacterPicture(dir, pose, blinking), x, feetY - 48, flip);
}

// Walking = switching pictures, like in the room (character.js)
const walkPose = (t) => (Math.floor(t / FRAME_MS) % 2 ? "walkA" : "stand");

// ---------------------------------------------------------
// Your pet on the trip
// ---------------------------------------------------------
// Dogs trot back and forth, cats sit and pounce, birds fly around.
function drawTripPet(ctx, t, pet, xMin, xMax, feetY) {
  if (!pet) return;
  const url = petImage(pet);   // pets.js
  const img = tripImage(url);
  const h = img.naturalHeight || 20;
  const w = img.naturalWidth || 20;

  if (pet.species === "parrot" || pet.species === "bird") {
    const k = (t % 9000) / 9000;
    const there = k < 0.5 ? k * 2 : 2 - k * 2;         // 0 -> 1 -> 0
    const flap = Math.floor(t / 200) % 2;
    drawPic(ctx, url, lerp(10, TRIP_W - 30, there), 14 + Math.sin(t / 400) * 6 + flap, k >= 0.5);
    return;
  }
  if (pet.species === "cat") {
    const k = (t % 5000) / 5000;
    const jump = k > 0.8 ? Math.sin(((k - 0.8) / 0.2) * Math.PI) * 8 : 0;   // a little pounce
    drawPic(ctx, url, xMin + (k > 0.8 ? (k - 0.8) * 40 : 0), feetY - h - jump, false);
    return;
  }
  // dog (and anything else): trot, sometimes stop to sniff
  const k = (t % 8000) / 8000;
  const there = k < 0.5 ? k * 2 : 2 - k * 2;
  const sniffing = (there > 0.45 && there < 0.55);
  const bob = sniffing ? 1 : Math.floor(t / 150) % 2;
  drawPic(ctx, url, lerp(xMin, xMax - w, there), feetY - h + bob, k >= 0.5);
}

// ---------------------------------------------------------
// Walking along and picking things up (scrapyard, farm, thrift market)
// ---------------------------------------------------------
// xs: where the things are. drawThing(ctx, x, y, i, lift): lift 0 = on the
// ground, 1 = in your hand. Picked things come back when the walk starts over.
function walkAndCollect(ctx, t, xs, thingY, feetY, drawThing) {
  const walkMs = 1500, pickMs = 1000, seg = walkMs + pickMs;
  const loop = t % (seg * xs.length);
  const i = Math.floor(loop / seg);          // the thing we're going to
  const inSeg = loop % seg;
  const from = i === 0 ? -34 : xs[i - 1] - 22;
  const to = xs[i] - 22;

  // The things still waiting (the ones before i are already picked)
  for (let j = i + 1; j < xs.length; j++) drawThing(ctx, xs[j], thingY, j, 0);

  if (inSeg < walkMs) {   // walking to it
    drawThing(ctx, xs[i], thingY, i, 0);
    drawMe(ctx, lerp(from, to, inSeg / walkMs), feetY, walkPose(t));
  } else {                // bending down to pick it up
    const k = (inSeg - walkMs) / pickMs;
    const dip = Math.sin(k * Math.PI) * 4;
    drawMe(ctx, to, feetY + dip, "stand");
    if (k < 0.8) drawThing(ctx, xs[i], lerp(thingY, feetY - 22, k / 0.8), i, k / 0.8);
  }
}

// ---------------------------------------------------------
// The places. Each one has a background (drawn once, then cached)
// and a draw(ctx, t, progress, pet) for what moves.
// ---------------------------------------------------------

// A sky with a lighter band, shared by most places
function drawSky(p, color, light) {
  p.rect(0, 0, TRIP_W, TRIP_H, color);
  p.rect(0, 16, TRIP_W, 10, light);
}

const TRIP_SCENES = {
  // LUMBER YARD: chopping a log on a stump, the planks pile up
  woodworking: {
    background(p) {
      drawSky(p, "#a9dcef", "#c4e8f5");
      for (let i = 0; i < 13; i++) {   // the forest behind
        const x = i * 16 + Math.round(hash(i) * 6);
        p.ellipse(x, 50, 10, 16 + Math.round(hash(i + 5) * 5), "#4f8a3c");
        p.ellipse(x - 2, 46, 5, 8, "#5f9e48");
      }
      p.rect(0, 62, TRIP_W, 34, "#7fae4a");
      p.rect(0, 74, TRIP_W, 22, "#a7804f");
      for (let i = 0; i < 40; i++) p.px(Math.floor(hash(i + 50) * TRIP_W), 75 + Math.floor(hash(i + 90) * 20), "#8f6a3f");
      for (let row = 0; row < 3; row++) {   // the log pile on the left
        for (let i = 0; i < 4 - row; i++) {
          const cx = 10 + i * 10 + row * 5, cy = 80 - row * 9;
          p.ellipse(cx, cy, 5, 5, "#c99a5c");
          p.ellipse(cx, cy, 2, 2, "#8a5a33");
        }
      }
      p.rect(112, 74, 22, 12, "#7a4a26");   // the stump
      p.ellipse(123, 74, 11, 3, "#c99a5c");
      p.ellipse(123, 74, 5, 1, "#a87a48");
    },
    draw(ctx, t, progress, pet) {
      const x = 84, feetY = 86, hand = [x + 19, feetY - 18];
      box(ctx, 117, 60, 12, 14, "#b07a45");   // the log on the stump
      box(ctx, 117, 60, 12, 2, "#d9b07a");
      // The plank pile grows while you work
      const planks = 1 + Math.floor(progress * 6);
      for (let i = 0; i < planks; i++) {
        box(ctx, 150 + (i % 2) * 3, 83 - i * 4, 30, 3, "#d9a865");
        box(ctx, 150 + (i % 2) * 3, 86 - i * 4, 30, 1, "#a0703f");
      }
      drawTripPet(ctx, t, pet, 30, 110, 94);
      drawMe(ctx, x, feetY);
      // The axe: up... and down! (1.1 seconds per swing)
      const phase = (t % 1100) / 1100;
      if (phase < 0.6) {
        box(ctx, hand[0], hand[1] - 18, 2, 18, "#6b3f1f");
        box(ctx, hand[0] + 2, hand[1] - 20, 5, 6, "#9aa3ad");
        box(ctx, hand[0] + 6, hand[1] - 20, 1, 6, "#dfe5ea");
      } else {
        box(ctx, hand[0], hand[1], 16, 2, "#6b3f1f");
        box(ctx, hand[0] + 14, hand[1] + 2, 6, 5, "#9aa3ad");
        box(ctx, hand[0] + 14, hand[1] + 6, 6, 1, "#dfe5ea");
      }
      if (phase > 0.62 && phase < 0.95) {   // wood chips fly
        const k = (phase - 0.62) / 0.33;
        for (let i = 0; i < 5; i++) {
          box(ctx, 123 + (i - 2) * k * 9, 60 - k * 14 + k * k * 18 - i, 2, 2, "#e0b878");
        }
      }
    },
  },

  // SCRAPYARD: walking around picking up cans, into the recycling bin
  recycling: {
    background(p) {
      drawSky(p, "#cfd6d8", "#dde3e4");
      for (let x = 2; x < TRIP_W; x += 12) p.rect(x, 38, 2, 26, "#8c8577");   // the fence
      p.rect(0, 44, TRIP_W, 1, "#a19a8b");
      p.rect(0, 54, TRIP_W, 1, "#a19a8b");
      p.ellipse(30, 66, 32, 18, "#7d7d7d");    // scrap piles
      p.ellipse(160, 64, 28, 16, "#6f6a60");
      for (let i = 0; i < 18; i++) {
        const colors = ["#c0604a", "#3d7dd1", "#e8c547", "#9aa3ad"];
        p.rect(8 + Math.floor(hash(i) * 50) + (i % 2) * 120, 54 + Math.floor(hash(i + 3) * 10), 3, 2, colors[i % 4]);
      }
      p.ellipse(100, 62, 8, 6, "#333");        // an old tire
      p.ellipse(100, 62, 3, 2, "#cfd6d8");
      p.rect(0, 66, TRIP_W, 30, "#a39274");
      for (let i = 0; i < 40; i++) p.px(Math.floor(hash(i + 7) * TRIP_W), 68 + Math.floor(hash(i + 70) * 26), "#8c7c60");
      p.rect(170, 64, 16, 22, "#3d7dd1");      // the recycling bin
      p.rect(168, 62, 20, 3, "#2a5f9e");
      p.rect(175, 70, 6, 6, "#f4f1ea");
    },
    draw(ctx, t, progress, pet) {
      drawTripPet(ctx, t, pet, 10, 160, 94);
      const cans = ["#c0604a", "#3d7dd1", "#6fae4a"];
      walkAndCollect(ctx, t, [56, 100, 140], 84, 88, (ctx, x, y, i) => {
        box(ctx, x, y, 5, 4, cans[i]);       // a squashed can
        box(ctx, x, y, 5, 1, "#dfe5ea");
      });
    },
  },

  // PIER: fishing! The bobber dips, a fish jumps into the bucket
  fishing: {
    background(p) {
      drawSky(p, "#a9dcef", "#c4e8f5");
      p.ellipse(168, 14, 8, 8, "#ffe08a");                // the sun
      p.rect(0, 48, TRIP_W, 48, "#3f86c9");               // the sea
      p.rect(0, 48, TRIP_W, 2, "#7cb7e6");
      p.rect(140, 42, 16, 4, "#f4f1ea");                  // a little boat far away
      p.rect(147, 34, 1, 8, "#6b3f1f");
      p.rect(148, 35, 5, 5, "#e63946");
      p.rect(0, 66, 82, 6, "#a0703f");                    // the pier
      for (let x = 0; x < 82; x += 8) p.rect(x, 66, 1, 6, "#7a5230");
      for (const x of [6, 40, 74]) p.rect(x, 72, 4, 24, "#6b4a2a");
      p.rect(64, 58, 12, 8, "#9aa3ad");                   // the bucket
      p.rect(64, 58, 12, 2, "#c4ccd3");
    },
    draw(ctx, t, progress, pet) {
      // Little waves moving on the water
      for (let i = 0; i < 14; i++) {
        const x = ((i * 29 + t / 50) % (TRIP_W + 12)) - 6;
        box(ctx, x, 54 + (i % 5) * 9, 6, 1, "#8cc4ef");
      }
      // Fish in the bucket (more as the trip goes on)
      for (let i = 0; i < Math.floor(progress * 4); i++) box(ctx, 66 + i * 2, 56 - (i % 2), 2, 3, "#f0a040");

      const x = 30, feetY = 66, hand = [x + 19, feetY - 18];
      drawTripPet(ctx, t, pet, 0, 30, 66);
      drawMe(ctx, x, feetY);
      const tip = [hand[0] + 34, hand[1] - 20];
      pixelLine(ctx, hand[0], hand[1], tip[0], tip[1], "#5a3a1f");   // the rod

      const phase = t % 6000;
      const bob = phase > 4000 && phase < 4500 ? 4 : Math.round(Math.sin(t / 300));
      const bobber = [118, 62 + bob];
      pixelLine(ctx, tip[0], tip[1], bobber[0], bobber[1], "#eef3f6");  // the line
      box(ctx, bobber[0] - 1, bobber[1] - 2, 3, 2, "#e63946");
      box(ctx, bobber[0] - 1, bobber[1], 3, 1, "#f4f1ea");

      if (phase >= 4500 && phase < 5700) {   // a fish flies into the bucket
        const k = (phase - 4500) / 1200;
        const fx = lerp(118, 70, k), fy = 62 - Math.sin(k * Math.PI) * 34;
        box(ctx, fx - 3, fy - 1, 6, 3, "#f0a040");
        box(ctx, fx + 3 - (Math.floor(t / 100) % 2), fy - 2, 2, 5, "#e07a20");   // the wiggling tail
        if (k < 0.2) for (let i = 0; i < 4; i++) box(ctx, 114 + i * 3, 60 - k * 30 - (i % 2) * 3, 1, 2, "#cfe8f6");
      }
    },
  },

  // PARK: watering the flowers, they grow and bloom
  gardening: {
    background(p) {
      drawSky(p, "#a9dcef", "#c4e8f5");
      for (const [x, r] of [[20, 18], [60, 14], [176, 20]]) {   // big trees
        p.rect(x - 2, 40, 5, 24, "#7a4a26");
        p.ellipse(x, 34, r, r - 4, "#4f8a3c");
        p.ellipse(x - 4, 30, r / 2, r / 3, "#6aa84f");
      }
      p.rect(0, 62, TRIP_W, 34, "#7fbf4f");
      for (let i = 0; i < 50; i++) p.px(Math.floor(hash(i + 3) * TRIP_W), 64 + Math.floor(hash(i + 33) * 30), "#6aa840");
      p.rect(0, 88, TRIP_W, 8, "#e0c896");          // the path
      p.rect(96, 78, 84, 8, "#8a5a33");             // the flower bed
      p.rect(96, 78, 84, 1, "#a0703f");
      p.rect(22, 70, 16, 10, "#c99a5c");            // the basket
      p.rect(22, 70, 16, 2, "#a0703f");
    },
    draw(ctx, t, progress, pet) {
      const colors = ["#e63946", "#ffd35a", "#c77dff", "#ff8fab", "#f4f1ea", "#ff9f1c"];
      for (let i = 0; i < 6; i++) {   // the flowers grow, bloom, and start again
        const grow = ((t / 4000) + i * 0.17) % 1;
        const fx = 102 + i * 13, stem = 2 + Math.round(grow * 10);
        box(ctx, fx, 78 - stem, 1, stem, "#3f7a2f");
        box(ctx, fx + 1, 78 - stem / 2, 2, 1, "#5fa04a");
        if (grow > 0.5) {
          box(ctx, fx - 1, 77 - stem, 3, 3, colors[i]);
          box(ctx, fx, 78 - stem, 1, 1, "#ffd35a");
        }
      }
      // Flowers in the basket
      for (let i = 0; i < 1 + Math.floor(progress * 5); i++) box(ctx, 24 + i * 3, 68 - (i % 2), 2, 2, colors[i]);

      const x = 66, feetY = 86, hand = [x + 19, feetY - 18];
      drawTripPet(ctx, t, pet, 0, 60, 94);
      drawMe(ctx, x, feetY);
      box(ctx, hand[0], hand[1] - 2, 9, 7, "#5fa0d8");      // the watering can
      box(ctx, hand[0] + 9, hand[1] - 2, 5, 1, "#5fa0d8");  // its spout
      for (let i = 0; i < 4; i++) {                          // water drops
        const k = ((t / 700) + i / 4) % 1;
        box(ctx, hand[0] + 14 + k * 8, hand[1] - 1 + k * k * 16, 1, 2, "#8cc4ef");
      }
    },
  },

  // COMMUNITY FARM: pulling carrots out of the ground, into the crate
  farming: {
    background(p) {
      drawSky(p, "#a9dcef", "#c4e8f5");
      p.rect(4, 30, 40, 34, "#c0392b");                  // the red barn
      for (let i = 0; i < 10; i++) p.rect(4 + i * 2, 30 - i * 2, 40 - i * 4, 2, "#a93226");
      p.rect(18, 46, 12, 18, "#f4f1ea");
      p.rect(19, 47, 10, 17, "#8a2a20");
      for (let x = 48; x < TRIP_W; x += 10) p.rect(x, 52, 2, 12, "#f4f1ea");   // the fence
      p.rect(48, 55, TRIP_W - 48, 2, "#f4f1ea");
      p.rect(0, 64, TRIP_W, 32, "#8a5a33");               // the field
      for (const y of [70, 78, 86]) p.rect(0, y, TRIP_W, 2, "#74482a");
      p.rect(166, 74, 22, 14, "#c99a5c");                 // the crate
      p.rect(166, 80, 22, 1, "#a0703f");
    },
    draw(ctx, t, progress, pet) {
      for (let i = 0; i < Math.floor(progress * 5); i++) box(ctx, 168 + i * 4, 72, 3, 3, "#ff8c1a");   // carrots in the crate
      drawTripPet(ctx, t, pet, 0, 160, 95);
      walkAndCollect(ctx, t, [70, 110, 150], 80, 88, (ctx, x, y, i, lift) => {
        if (lift > 0) box(ctx, x + 1, y + 2, 3, 7, "#ff8c1a");   // the carrot comes out!
        box(ctx, x, y - 3, 1, 4, "#3f9a3f");                       // its leaves
        box(ctx, x + 2, y - 4, 1, 5, "#3f9a3f");
        box(ctx, x + 4, y - 3, 1, 4, "#3f9a3f");
      });
    },
  },

  // THRIFT MARKET: browsing the stalls, picking up nice cloth
  thrifting: {
    background(p) {
      p.rect(0, 0, TRIP_W, TRIP_H, "#f1e2c6");
      p.rect(0, 0, TRIP_W, 12, "#e2cfa8");
      for (const [x, a, b] of [[8, "#e63946", "#f4f1ea"], [100, "#3d7dd1", "#f4f1ea"]]) {
        for (let i = 0; i < 10; i++) p.rect(x + i * 8, 26, 8, 8, i % 2 ? a : b);   // striped awning
        p.rect(x, 26, 2, 52, "#7a5230");
        p.rect(x + 78, 26, 2, 52, "#7a5230");
        p.rect(x + 4, 38, 72, 1, "#7a5230");                                       // the clothes rail
        for (let i = 0; i < 7; i++) {                                              // shirts hanging
          const c = ["#e9c46a", "#2a9d8f", "#c77dff", "#e76f51", "#3d5a80", "#ff8fab", "#8ab17d"][(i + x) % 7];
          p.rect(x + 8 + i * 10, 39, 8, 12, c);
          p.rect(x + 6 + i * 10, 40, 12, 3, c);
        }
        p.rect(x + 2, 64, 76, 4, "#a0703f");                                       // the table
        p.rect(x + 2, 68, 76, 2, "#7a5230");
      }
      p.rect(0, 78, TRIP_W, 18, "#c9b38f");
      for (let x = 0; x < TRIP_W; x += 12) p.rect(x, 78, 1, 18, "#b59d78");
    },
    draw(ctx, t, progress, pet) {
      const cloths = ["#e9c46a", "#2a9d8f", "#c77dff"];
      drawTripPet(ctx, t, pet, 0, 180, 95);
      walkAndCollect(ctx, t, [46, 120, 150], 61, 94, (ctx, x, y, i) => {
        box(ctx, x, y, 9, 3, cloths[i]);       // folded cloth
        box(ctx, x, y + 1, 9, 1, shade(cloths[i], -0.2));
      });
    },
  },
};

// Clicking to speed up (speedup.js) moves the picture ahead: the character works faster
let tripSceneBoost = 0;

// Draws the trip happening right now on a <canvas class="trip-scene">
function drawTripScene(canvas) {
  const activity = state.activity;
  const scene = activity && activity.type === "gather" && TRIP_SCENES[activity.trait];
  if (!scene) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;   // sharp pixels
  const background = cachedPicture("trip-" + activity.trait, TRIP_W, TRIP_H, scene.background);
  ctx.clearRect(0, 0, TRIP_W, TRIP_H);
  drawPic(ctx, background, 0, 0);
  scene.draw(ctx, Date.now() + tripSceneBoost, activityProgress() / 100, petById(activity.pet));   // trip-events.js
}

// The <canvas> for the trip menu (outside.js) and the activity card
function tripSceneHtml() {
  return `<canvas class="trip-scene" width="${TRIP_W}" height="${TRIP_H}"></canvas>`;
}

// Draws every trip scene on the screen (about 12 times a second)
function drawAllTripScenes() {
  document.querySelectorAll("canvas.trip-scene").forEach((c) => { if (c.offsetParent) drawTripScene(c); });   // (not the hidden one of a minimized card)
}

let lastTripFrame = 0;
function animateTripScenes(now) {
  requestAnimationFrame(animateTripScenes);
  if (now - lastTripFrame < 80) return;   // ~12 pictures a second is enough for pixel art
  lastTripFrame = now;
  if (state.activity && state.activity.type === "gather") drawAllTripScenes();
}

// ---------------------------------------------------------
// The activity card (bottom of the screen)
// ---------------------------------------------------------

// "At the lumber yard", "Working"... for the card
function activityTitle(activity) {
  if (activity.type === "gather") {
    const place = RULES.gathering.places[activity.trait];
    return place.icon + " At " + thePlace(activity.trait);   // blueprints.js
  }
  if (activity.type === "work") return "💼 Working";
  if (activity.type === "study") return "📚 Studying " + getTrait(activity.trait).name;
  if (activity.type === "craft") return "🔨 Crafting: " + RULES.crafting.recipes[activity.recipe].name;
  if (activity.type === "street" && projectRules(activity.project)) return "🔨 Building: " + projectRules(activity.project).name;   // street.js
  if (activity.type === "help" && helpingAt()) return "🔧 Helping " + helpingAt().name + ": " + RULES.crafting.recipes[activity.recipe].name;   // help-jobs.js
  return "Busy";
}

// MINIMIZE (2026-12-18, the owner's idea): the card can be made small (one line: title, progress,
// time left) and big again. It's how YOU like it, not game data: kept in this browser (localStorage).
let activityMini = localStorage.getItem("porchlight-activity-mini") === "1";
function toggleActivityMini() {
  activityMini = !activityMini;
  localStorage.setItem("porchlight-activity-mini", activityMini ? "1" : "");
  updateActivityCard();
  if (typeof updateMinigameButton === "function") updateMinigameButton();
}
// The stop button says what it does (the old red ✖ in the corner looked like "close / minimize")
const STOP_LABELS = { gather: "Come back home" };

// main.js calls this every second
function updateActivityCard() {
  const card = document.getElementById("activity-card");
  const activity = state.activity;
  card.hidden = !activity;
  if (!activity) return document.body.classList.remove("activity-mini", "activity-big");
  // Small or big (always big in the tutorial: it points at the card's buttons)
  const mini = activityMini && !(typeof tutorialActive === "function" && tutorialActive());
  card.classList.toggle("mini", mini);
  document.body.classList.toggle("activity-mini", mini);
  document.body.classList.toggle("activity-big", !mini);

  const isTrip = activity.type === "gather";
  if (card.dataset.kind !== activity.type + activity.trait) {   // a new activity: build the card again
    card.dataset.kind = activity.type + activity.trait;
    card.innerHTML = `${isTrip ? tripSceneHtml() : ""}
      <span class="activity-title"></span>
      <span class="progress"><span></span></span>
      <span class="activity-time"></span>
      <span class="speed-row">
        <span class="speed-chip" role="button" data-speed-click title="Each click makes it faster"></span>
        <span class="speed-chip" role="button" data-speed-open title="Energy drinks"></span>
      </span>
      <span class="activity-stop" role="button" data-stop-activity></span>
      <span class="activity-min" role="button" data-activity-min></span>`;   // spans: the card is a button already
  }
  const minButton = card.querySelector("[data-activity-min]");
  minButton.title = mini ? "Show more" : "Minimize";
  card.querySelector("[data-stop-activity]").textContent = STOP_LABELS[activity.type] || "Stop";
  card.querySelector(".activity-title").textContent = activityTitle(activity);
  card.querySelector(".progress span").style.width = activityProgress() + "%";
  card.querySelector(".activity-time").textContent = "⏳ " + formatTime(secondsLeft()) + " left";
  // Speed up (speedup.js): click, or open the drinks window. Hidden in the first-day tutorial.
  card.querySelector(".speed-row").hidden = !canSpeedUp();
  const setText = (selector, text) => {   // only when it changes (it's an emoji: ui-polish.js turns it into a picture)
    const el = card.querySelector(selector);
    if (el.dataset.text !== text) { el.dataset.text = text; el.textContent = text; }
  };
  setText("[data-speed-click]", clickCutLeft() < 1 ? "👆 " + clickShareText() + " ✓" : "👆 Speed up");   // clicks have a limit
  setText("[data-speed-open]", "🥤 " + allDrinks());
  card.title = isTrip ? "Click to see your trip" : "Click to see more";
}

// Click the card: the trip menu, the computer, or the Craft app
function openActivity() {
  const activity = state.activity;
  if (!activity) return;
  if (activity.type === "gather") return openOutside();   // outside.js
  if (activity.type === "work" || activity.type === "study") return openComputer(activity.type);   // computer.js
  if (activity.type === "help") { closePhoneIfOpen(); return enterScene("job"); }      // help-jobs.js: go to their house
  if (activity.type === "street") { closePhoneIfOpen(); return enterScene("park"); }   // street.js: the build site
  openAppTab("craft", "room");   // phone.js: the Craft app
}

// main.js calls this once
function setupTripScenes() {
  document.getElementById("activity-card").addEventListener("click", (event) => {
    if (event.target.closest("[data-activity-min]")) return toggleActivityMini();   // small / big
    if (event.target.closest("[data-stop-activity]")) return stopActivity();   // activities.js: Stop
    if (event.target.closest("[data-speed-open]")) return openSpeedPopup();      // speedup.js: the drinks
    if (event.target.closest(".speed-row")) return;                              // 👆: speedup.js counts it (pointerdown)
    openActivity();
  });
  updateActivityCard();
  requestAnimationFrame(animateTripScenes);
}
