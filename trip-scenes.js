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
// fine = how many times more detailed the picture is (the character and pets are drawn at 2×:
// they are shown at their normal size, and the scaled canvas keeps their fine pixels).
function drawPic(ctx, url, x, y, flip, fine = 1) {
  const img = tripImage(url);
  if (!img.complete || !img.naturalWidth) return;   // still loading: skip this frame
  const w = img.naturalWidth / fine, h = img.naturalHeight / fine;
  x = Math.round(x * TRIP_K) / TRIP_K;
  y = Math.round(y * TRIP_K) / TRIP_K;
  if (!flip) return ctx.drawImage(img, x, y, w, h);
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
}

// A filled rectangle of pixels
function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// A straight line of pixels from (x1, y1) to (x2, y2): a fishing rod, a line...
// thin = one FINE pixel wide (a fishing line), on the double-detail canvas
function pixelLine(ctx, x1, y1, x2, y2, color, thin = false) {
  const d = thin ? 1 / TRIP_K : 1;
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / d;
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round((x1 + ((x2 - x1) * i) / steps) / d) * d, Math.round((y1 + ((y2 - y1) * i) / steps) / d) * d, d, d);
}

// From a to b: k = 0 -> a, k = 1 -> b
const lerp = (a, b, k) => a + (b - a) * k;

// You (your real look from sprites-character.js), feet at feetY.
// The sprite is 32 × 48; the hand is around (x + 19, feetY - 18).
function drawMe(ctx, x, feetY, pose = "stand", dir = "side", flip = false) {
  const blinking = Date.now() % 3200 < 140;
  const url = getCharacterPicture(dir, pose, blinking);
  drawPic(ctx, url, x, feetY - 48, flip, (tripImage(url).naturalWidth || 32) / 32);   // (64 × 96 since the sharper pixels: shown at 32 × 48)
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
  const fine = typeof PET_FINE === "number" ? PET_FINE : 1;   // sprites-pets.js: pets are drawn at double detail
  const h = (img.naturalHeight || 40) / fine;
  const w = (img.naturalWidth || 40) / fine;

  if (pet.species === "parrot" || pet.species === "bird") {
    const k = (t % 9000) / 9000;
    const there = k < 0.5 ? k * 2 : 2 - k * 2;         // 0 -> 1 -> 0
    const flap = Math.floor(t / 200) % 2;
    drawPic(ctx, url, lerp(10, TRIP_W - 30, there), 14 + Math.sin(t / 400) * 6 + flap, k >= 0.5, fine);
    return;
  }
  if (pet.species === "cat") {
    const k = (t % 5000) / 5000;
    const jump = k > 0.8 ? Math.sin(((k - 0.8) / 0.2) * Math.PI) * 8 : 0;   // a little pounce
    drawPic(ctx, url, xMin + (k > 0.8 ? (k - 0.8) * 40 : 0), feetY - h - jump, false, fine);
    return;
  }
  // dog (and anything else): trot, sometimes stop to sniff
  const k = (t % 8000) / 8000;
  const there = k < 0.5 ? k * 2 : 2 - k * 2;
  const sniffing = (there > 0.45 && there < 0.55);
  const bob = sniffing ? 1 : Math.floor(t / 150) % 2;
  drawPic(ctx, url, lerp(xMin, xMax - w, there), feetY - h + bob, k >= 0.5, fine);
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
// The places. Each one has a background (drawn once, then cached) and a draw(ctx, t, progress, pet)
// for what moves. ART PASS 4 (2026-12-18): the backgrounds are drawn at DOUBLE detail
// (TRIP_K = 2: a 384 × 192 picture) with the map kit's grass, trees and textures, like the rest of
// the game. The moving parts still use the scene's 192 × 96 coordinates (the canvas is scaled).
// ---------------------------------------------------------
const TRIP_K = 2;

// A soft sky (lighter near the horizon) with a few clouds, at double detail
function drawSky(p, top, bottom, clouds = true) {
  for (let y = 0; y < 192; y += 4) p.rect(0, y, 384, 4, mixColor(top, bottom, Math.min(1, y / 130)));
  if (clouds) for (const [cx, cy, s] of [[70, 30, 1], [250, 18, 0.7]]) {
    p.ellipse(cx, cy, Math.round(26 * s), Math.round(7 * s), "#ffffff");
    p.ellipse(cx + Math.round(12 * s), cy - Math.round(5 * s), Math.round(13 * s), Math.round(7 * s), "#ffffff");
    p.rect(cx - Math.round(24 * s), cy + Math.round(5 * s), Math.round(48 * s), 2, "#e3eef4");
  }
}
// Dirt with grain (the lumber yard, the scrapyard)
function tripDirt(p, y, h, tones, seed) {
  p.field(0, y, 384, h, (x, yy) => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(1 + (valueNoise(x, yy, 14, seed) - 0.5) * 1.8 + (BAYER4[yy & 3][x & 3] / 16 - 0.5) * 0.8 + (hash(x * 3.1 + yy * 7.7) > 0.92 ? 1 : 0))))]);
}

const TRIP_SCENES = {
  // LUMBER YARD: chopping a log on a stump, the planks pile up
  woodworking: {
    background(p) {
      drawSky(p, "#8fd0f0", "#d4eef8");
      for (let i = 0; i < 18; i++) mapPine(p, 6 + i * 22 + Math.round(hash(i) * 8), 118, 34 + Math.floor(hash(i + 3) * 14), i % 2 ? "#3f7a3a" : "#4b8a44");   // the forest
      for (let i = 0; i < 12; i++) mapTree(p, 14 + i * 34, 126, 14 + Math.floor(hash(i + 9) * 4), i % 2 ? "#4f8a3c" : "#5c9a46", false, i);
      mapGrass(p, 0, 122, 384, 28, "#7fae4a", 3);
      cbHouseWall(p, 302, 72, 70, 50, "#9a6b3f", "siding", "#5c3d24");          // the sawmill shed
      drawRoof(p, 337, 52, 73, 10, 40, "#6d6d73");
      p.rect(326, 90, 22, 32, "#3a2a20"); p.rect(326, 90, 22, 2, "#2b1d14");
      for (let k = 0; k < 4; k++) p.rect(330 + k * 4, 108 - k * 3, 14, 2, "#d9b07a");   // planks inside
      tripDirt(p, 148, 44, ["#8f6a3f", "#a7804f", "#b8915e"], 4);
      for (let i = 0; i < 60; i++) p.rect(Math.floor(hash(i + 50) * 384), 150 + Math.floor(hash(i + 90) * 40), 2, 1, hash(i) > 0.5 ? "#e0b878" : "#c99a5c");   // wood chips
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {   // the log pile on the left
        const cx = 20 + i * 20 + row * 10, cy = 160 - row * 18;
        p.ellipse(cx + 1, cy + 1, 10, 10, "#5c3d24");
        p.ellipse(cx, cy, 10, 10, "#8a5a33");
        p.ellipse(cx, cy, 8, 8, "#e2bd85"); p.ellipse(cx, cy, 5, 5, "#c99a5c"); p.ellipse(cx, cy, 2, 2, "#a87a48");
        p.px(cx - 4, cy - 5, "#f4d8a8");
      }
      p.ellipse(250, 174, 26, 4, "rgba(40, 25, 10, 0.3)");                     // the stump
      p.rect(224, 148, 44, 24, "#7a4a26");
      for (let x = 226; x < 268; x += 5) p.rect(x, 150, 1, 22, "#5c3418");
      p.rect(224, 148, 4, 24, "#9a6a3e");
      p.rect(218, 170, 8, 3, "#7a4a26"); p.rect(264, 170, 9, 3, "#7a4a26");
      p.ellipse(246, 148, 22, 6, "#d9b07a"); p.ellipse(246, 148, 16, 4, "#c99a5c"); p.ellipse(246, 148, 9, 2, "#b5854f"); p.ellipse(246, 148, 3, 1, "#9a6b3f");
    },
    draw(ctx, t, progress, pet) {
      const x = 84, feetY = 86, hand = [x + 19, feetY - 18];
      box(ctx, 117, 60, 12, 14, "#b07a45");   // the log on the stump
      box(ctx, 117, 60, 12, 2, "#d9b07a");
      box(ctx, 117, 60, 2, 14, "#c99a62");
      // The plank pile grows while you work
      const planks = 1 + Math.floor(progress * 6);
      for (let i = 0; i < planks; i++) {
        box(ctx, 150 + (i % 2) * 3, 83 - i * 4, 30, 3, "#d9a865");
        box(ctx, 150 + (i % 2) * 3, 83 - i * 4, 30, 1, "#f0c98a");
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
      drawSky(p, "#b8c6cf", "#e6ecee");
      p.rect(196, 30, 6, 100, "#d9a23a"); p.rect(196, 30, 2, 100, "#f2c45a");     // a crane with a magnet
      p.rect(140, 28, 110, 6, "#d9a23a"); p.rect(140, 28, 110, 2, "#f2c45a");
      for (let x = 142; x < 248; x += 8) for (let k = 0; k < 4; k++) p.px(x + k, 29 + k, "#a8781f");
      p.rect(150, 34, 1, 34, "#55555d"); p.ellipse(150, 72, 9, 4, "#55555d"); p.rect(141, 70, 18, 3, "#3d3d45");
      p.rect(186, 112, 26, 18, "#d9a23a"); p.rect(190, 116, 12, 7, "#a9d9ee");
      for (let x = 0; x < 384; x++) for (let y = 78; y < 128; y++) if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) p.px(x, y, "#9aa0a6");   // the chain-link fence
      for (let x = 4; x < 384; x += 24) { p.rect(x, 72, 3, 56, "#6d7279"); p.px(x, 72, "#b8bec8"); }
      for (let x = 0; x < 384; x += 3) { p.px(x, 74, "#c9ced4"); p.px(x + 1, 75, "#7d838d"); }
      const pile = (cx, cy, rx, ry, seed) => {                                  // a scrap pile with colored bits
        p.ellipse(cx, cy, rx, ry, "#6f6a60");
        p.field(cx - rx, cy - ry, rx * 2, ry, (x, y) => {
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          if (dx * dx + dy * dy > 1) return null;
          const n = hash(Math.floor((x + (Math.floor(y / 5) % 2) * 4) / 8) * 3.1 + Math.floor(y / 5) * 7.3 + seed);   // chunks of scrap
          return n > 0.85 ? ["#c0604a", "#3d7dd1", "#e8c547", "#c9ced4"][Math.floor(n * 40) % 4] : n > 0.5 ? "#8a857a" : n > 0.2 ? "#7d786d" : "#5f5a50";
        });
        p.ellipse(cx - rx / 3, cy - ry * 0.7, rx / 3, ry / 5, "rgba(255, 255, 255, 0.18)");
      };
      pile(60, 134, 64, 36, 1); pile(320, 130, 56, 32, 2);
      p.rect(34, 104, 18, 20, "#e9e6df"); p.ellipse(43, 114, 6, 6, "#9aa1ac"); p.ellipse(43, 114, 4, 4, "#5c6678");   // an old washing machine
      tripDirt(p, 132, 60, ["#8c7c60", "#a39274", "#b4a384"], 7);
      p.ellipse(200, 126, 16, 12, "#26262b"); p.ellipse(200, 125, 14, 10, "#3a3a42"); p.ellipse(200, 125, 6, 4, "#a39274");   // an old tire
      for (let a = 0; a < 12; a++) p.px(200 + Math.round(Math.cos(a / 2) * 12), 125 + Math.round(Math.sin(a / 2) * 9), "#55555d");
      p.ellipse(358, 174, 20, 3, "rgba(30, 25, 15, 0.3)");                       // the recycling bin
      p.rect(340, 128, 32, 44, "#3d7dd1"); p.rect(340, 128, 3, 44, "#6a9ee6"); p.rect(368, 128, 4, 44, "#2a5f9e");
      p.rect(336, 122, 40, 7, "#2a5f9e"); p.rect(336, 122, 40, 2, "#5b86d6");
      for (let i = 0; i < 3; i++) { const a = i * 2.1; p.rect(354 + Math.round(Math.cos(a) * 6) - 2, 148 + Math.round(Math.sin(a) * 6) - 2, 5, 3, "#f4f1ea"); }   // the recycle sign
      p.ellipse(344, 172, 3, 3, "#26262b"); p.ellipse(368, 172, 3, 3, "#26262b");
    },
    draw(ctx, t, progress, pet) {
      drawTripPet(ctx, t, pet, 10, 160, 94);
      const cans = ["#c0604a", "#3d7dd1", "#6fae4a"];
      walkAndCollect(ctx, t, [56, 100, 140], 84, 88, (ctx, x, y, i) => {
        box(ctx, x, y, 5, 4, cans[i]);       // a squashed can
        box(ctx, x, y, 5, 1, "#dfe5ea");
        box(ctx, x + 4, y + 1, 1, 3, shade(cans[i], -0.3));
      });
    },
  },

  // PIER: fishing! The bobber dips, a fish jumps into the bucket
  fishing: {
    background(p) {
      drawSky(p, "#7cc4ee", "#d8f0fa");
      p.ellipse(336, 28, 20, 20, "#fff3b0"); p.ellipse(336, 28, 15, 15, "#ffd93d"); p.ellipse(331, 23, 5, 5, "#fff8d6");   // the sun
      p.ellipse(60, 98, 70, 12, "#7fa88a"); p.ellipse(40, 96, 40, 9, "#8fb89a");   // a far island with a lighthouse
      p.rect(66, 70, 8, 22, "#f4f1ea"); for (const y of [74, 82]) p.rect(66, y, 8, 3, "#e63946");
      p.rect(64, 66, 12, 4, "#3d3d45"); p.rect(67, 62, 6, 4, "#ffe08a");
      for (let y = 96; y < 192; y++) p.rect(0, y, 384, 1, mixColor("#8ccdf0", "#2f74b8", (y - 96) / 96));   // the sea
      p.rect(0, 96, 384, 1, "#e6f6fd");
      for (let i = 0; i < 50; i++) p.rect(Math.floor(hash(i * 3.3) * 380), 100 + Math.floor(hash(i * 5.1) * 30), 3 + Math.floor(hash(i) * 4), 1, "#d8f0fa");   // sparkles far away
      p.rect(280, 84, 32, 8, "#f4f1ea"); p.rect(280, 90, 32, 2, "#c0392b");        // a sailboat
      p.rect(294, 56, 2, 28, "#6b3f1f");
      for (let i = 0; i < 24; i++) p.rect(296, 58 + i, Math.round(i * 0.7), 1, "#ffffff");
      for (let i = 0; i < 18; i++) p.rect(293 - Math.round(i * 0.5), 64 + i, Math.round(i * 0.5), 1, "#ffd93d");
      for (const x of [12, 80, 148]) {                                         // the pier's posts
        p.rect(x, 144, 8, 48, "#5c3d24"); p.rect(x, 144, 2, 48, "#7a5230");
        p.rect(x, 168, 8, 24, "rgba(20, 60, 110, 0.45)");
        p.rect(x - 4, 166, 16, 1, "#d8f0fa");
      }
      p.field(0, 132, 164, 12, (x, y) => (x % 16 === 15 ? "#6b4a2a" : y === 132 ? "#c99a62" : hash(Math.floor(x / 16) * 3.7 + y * 0.3) > 0.7 ? "#a0703f" : "#b07d48"));   // the boards
      for (let x = 4; x < 164; x += 16) { p.px(x, 134, "#6b6b75"); p.px(x + 8, 141, "#6b6b75"); }
      p.rect(0, 144, 164, 3, "#6b4a2a");
      p.rect(130, 118, 20, 14, "#9aa3ad"); p.rect(130, 118, 3, 14, "#c4ccd3"); p.rect(128, 116, 24, 3, "#c4ccd3");   // the bucket
      p.rect(132, 119, 16, 2, "#5f9fc8");
      for (let i = 0; i < 20; i++) p.px(130 + i, 114 - Math.round(Math.sin(i / 19 * Math.PI) * 6), "#6b6b75");
    },
    draw(ctx, t, progress, pet) {
      // Little waves moving on the water
      for (let i = 0; i < 14; i++) {
        const x = ((i * 29 + t / 50) % (TRIP_W + 12)) - 6;
        box(ctx, x, 54 + (i % 5) * 9, 6, 1, "#a8d8f4");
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
      pixelLine(ctx, tip[0], tip[1], bobber[0], bobber[1], "#eef3f6", true);  // the line
      box(ctx, bobber[0] - 1, bobber[1] - 2, 3, 2, "#e63946");
      box(ctx, bobber[0] - 1, bobber[1], 3, 1, "#f4f1ea");

      if (phase >= 4500 && phase < 5700) {   // a fish flies into the bucket
        const k = (phase - 4500) / 1200;
        const fx = lerp(118, 70, k), fy = 62 - Math.sin(k * Math.PI) * 34;
        box(ctx, fx - 3, fy - 1, 6, 3, "#f0a040");
        box(ctx, fx - 3, fy - 1, 6, 1, "#ffc878");
        box(ctx, fx + 3 - (Math.floor(t / 100) % 2), fy - 2, 2, 5, "#e07a20");   // the wiggling tail
        if (k < 0.2) for (let i = 0; i < 4; i++) box(ctx, 114 + i * 3, 60 - k * 30 - (i % 2) * 3, 1, 2, "#cfe8f6");
      }
    },
  },

  // PARK: watering the flowers, they grow and bloom
  gardening: {
    background(p) {
      drawSky(p, "#8fd0f0", "#d4eef8");
      for (let x = 0; x < 400; x += 14) drawBush(p, x, 124, 9, "summer", x);      // a hedge far away
      mapGrass(p, 0, 120, 384, 56, "#7fbf4f", 6);
      mapMeadow(p, 0, 124, 384, 50, "summer", 70, 2);
      mapTree(p, 40, 132, 30, "#4f8a3c", false, 1); mapTree(p, 120, 128, 22, "#5c9a46", false, 2); mapTree(p, 352, 134, 34, "#4f8a3c", false, 3);
      cbBench(p, 250, 128);                                                     // sprites-city-buildings.js
      p.field(0, 176, 384, 16, (x, y) => (y === 176 ? "#c4b48e" : hash(x * 3.1 + y * 5.7) > 0.8 ? "#c9b88f" : hash(x + y * 9) > 0.85 ? "#ecdfbd" : "#dccca4"));   // the path
      p.ellipse(278, 160, 84, 3, "rgba(30, 40, 20, 0.25)");                      // the flower bed
      p.rect(192, 156, 168, 16, "#a8723f"); p.rect(192, 156, 168, 2, "#c99a62"); p.rect(192, 163, 168, 1, "#7d5532");
      p.field(194, 152, 164, 5, (x, y) => (hash(x * 3.1 + y * 7.7) > 0.7 ? "#6b4a30" : "#4f3524"));
      p.ellipse(60, 160, 18, 3, "rgba(30, 40, 20, 0.25)");                       // the basket
      for (let y = 140; y < 160; y++) p.rect(44 + Math.floor((y - 140) / 6), y, 32 - Math.floor((y - 140) / 3), 1, y % 3 === 0 ? "#a0703f" : "#c99a5c");
      for (let x = 46; x < 74; x += 4) p.rect(x, 141, 1, 18, "#b08048");
      for (let i = 0; i < 32; i++) p.px(44 + i, 128 + Math.round(Math.sqrt(256 - (i - 16) * (i - 16)) * -0.7) + 12, "#8a5a33");   // its handle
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
      box(ctx, hand[0], hand[1] - 2, 9, 1, "#9cc8ee");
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
      drawSky(p, "#8fd0f0", "#d4eef8");
      p.ellipse(260, 124, 180, 34, "#8fbf6a"); p.ellipse(120, 126, 140, 28, "#9ccb74");   // rolling hills
      cbHouseWall(p, 8, 76, 80, 52, "#b5432f", "siding", "#6e3a30");            // the red barn
      drawRoof(p, 48, 52, 77, 6, 46, "#6d6d73");
      p.rect(34, 90, 28, 38, "#8a2f25");
      for (let i = 0; i < 28; i++) { p.px(34 + i, 90 + Math.round(i * 38 / 28), "#f4ead2"); p.px(61 - i, 90 + Math.round(i * 38 / 28), "#f4ead2"); }
      p.rect(34, 90, 28, 2, "#f4ead2"); p.rect(34, 90, 2, 38, "#f4ead2"); p.rect(60, 90, 2, 38, "#f4ead2");
      p.rect(42, 64, 12, 10, "#f4ead2"); p.rect(44, 66, 8, 8, "#2b2226");
      p.rect(92, 60, 20, 68, "#c9ced4"); p.ellipse(102, 60, 10, 6, "#9aa1ac"); p.rect(92, 60, 4, 68, "#e1e5ea");   // a silo
      for (let y = 70; y < 128; y += 10) p.rect(92, y, 20, 1, "#9aa1ac");
      for (let x = 118; x < 384; x += 16) { p.rect(x, 104, 4, 24, "#fbf8f2"); p.px(x + 1, 103, "#fbf8f2"); p.rect(x + 3, 104, 1, 24, "#d8d2c6"); }   // the fence
      p.rect(116, 110, 268, 3, "#f4f1ea"); p.rect(116, 118, 268, 3, "#f4f1ea");
      p.rect(300, 70, 2, 40, "#6d4c33"); p.rect(290, 80, 22, 2, "#6d4c33");     // a scarecrow
      p.rect(295, 82, 12, 14, "#3d7dd1"); p.ellipse(301, 74, 5, 5, "#f2c94c"); p.rect(293, 66, 16, 3, "#c0392b"); p.rect(297, 62, 8, 4, "#c0392b");
      mapGrass(p, 0, 124, 384, 8, "#7fae4a", 4);
      const soil = ["#74482a", "#8a5a33", "#9a6a40"];                            // the field in rows
      p.field(0, 128, 384, 64, (x, y) => {
        const row = (y - 128) % 16;
        return soil[row >= 12 && row < 16 ? 0 : Math.min(2, Math.floor(1 + (valueNoise(x, y, 8, 3) - 0.5) * 1.6 + (hash(x * 3.1 + y * 7.7) > 0.9 ? 1 : 0)))];
      });
      for (let x = 6; x < 384; x += 10) for (const y of [138, 154, 170]) if (hash(x + y) > 0.3) { p.px(x, y, "#4f9a3a"); p.px(x + 1, y - 1, "#7fcf5a"); }   // little sprouts
      p.ellipse(354, 178, 26, 3, "rgba(30, 25, 15, 0.3)");                      // the crate
      p.rect(332, 148, 44, 28, "#c99a5c"); p.rect(332, 148, 44, 2, "#e0b878");
      for (const y of [156, 164]) p.rect(332, y, 44, 1, "#a0703f");
      p.rect(332, 148, 3, 28, "#a0703f"); p.rect(373, 148, 3, 28, "#a0703f");
    },
    draw(ctx, t, progress, pet) {
      for (let i = 0; i < Math.floor(progress * 5); i++) { box(ctx, 168 + i * 4, 72, 3, 3, "#ff8c1a"); box(ctx, 169 + i * 4, 71, 1, 1, "#3f9a3f"); }   // carrots in the crate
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
      cbWall(p, 0, 0, 384, 156, "#efdcb8", "stucco", 3);                       // the market hall's wall
      p.rect(0, 0, 384, 20, "#d9c29a"); p.rect(0, 20, 384, 2, "#b89a6a");
      for (let x = 0; x < 384; x++) { const y = 26 + Math.round(Math.sin(((x % 96) / 96) * Math.PI) * 8); p.px(x, y, "#5c3d24"); if (x % 12 === 6) { p.rect(x - 1, y + 1, 3, 3, ["#ffd93d", "#ff9a5a", "#fff4c8"][(x / 12) % 3 | 0]); } }   // string lights
      for (const [x, a] of [[16, "#e63946"], [200, "#3d7dd1"]]) {
        p.rect(x, 52, 4, 104, "#7a5230"); p.rect(x + 156, 52, 4, 104, "#7a5230");   // the stall's posts
        cbAwning(p, x - 4, 48, 168, 18, a);
        p.rect(x + 8, 76, 144, 2, "#8d939c");                                   // the clothes rail
        for (let i = 0; i < 7; i++) {                                           // shirts on hangers
          const c = ["#e9c46a", "#2a9d8f", "#c77dff", "#e76f51", "#3d5a80", "#ff8fab", "#8ab17d"][(i + x) % 7], sx = x + 14 + i * 20;
          p.rect(sx + 7, 74, 2, 4, "#6b6b75");
          p.rect(sx + 2, 79, 14, 22, c); p.rect(sx - 2, 80, 22, 7, c);
          p.rect(sx + 2, 79, 14, 2, shade(c, 0.25)); p.rect(sx + 14, 81, 2, 20, shade(c, -0.18));
          p.rect(sx + 7, 79, 4, 3, shade(c, -0.3));                              // the collar
        }
        p.rect(x + 4, 128, 152, 8, "#a0703f"); p.rect(x + 4, 128, 152, 2, "#c99a62"); p.rect(x + 4, 136, 152, 4, "#7a5230");   // the table
        for (let i = 0; i < 4; i++) { const c = ["#f4a0a0", "#a5c9e9", "#f4d58d", "#bfe3d4"][(i + x) % 4]; p.rect(x + 14 + i * 36, 122, 22, 6, c); p.rect(x + 14 + i * 36, 122, 22, 1, shade(c, 0.3)); p.rect(x + 14 + i * 36, 125, 22, 1, shade(c, -0.15)); }
        p.rect(x + 140, 116, 8, 6, "#fff4dc"); p.px(x + 142, 118, "#e63946");    // a price tag
      }
      p.rect(184, 100, 10, 56, "#c99a62"); p.ellipse(189, 100, 8, 3, "#7a5230");   // a hat stand
      p.ellipse(186, 98, 8, 3, "#e9c46a"); p.rect(182, 92, 9, 6, "#e9c46a"); p.rect(182, 96, 9, 1, "#c0392b");
      p.field(0, 156, 384, 36, (x, y) => ((y - 156) % 9 === 0 ? "#a88a64" : (x + Math.floor((y - 156) / 9) * 13) % 26 === 0 ? "#a88a64" : hash(Math.floor((x + Math.floor((y - 156) / 9) * 13) / 26) * 5.1 + Math.floor((y - 156) / 9)) > 0.6 ? "#c9b08a" : "#d4bc96"));   // a wooden floor
      p.rect(0, 156, 384, 2, "rgba(30, 20, 10, 0.25)");
    },
    draw(ctx, t, progress, pet) {
      const cloths = ["#e9c46a", "#2a9d8f", "#c77dff"];
      drawTripPet(ctx, t, pet, 0, 180, 95);
      walkAndCollect(ctx, t, [46, 120, 150], 61, 94, (ctx, x, y, i) => {
        box(ctx, x, y, 9, 3, cloths[i]);       // folded cloth
        box(ctx, x, y, 9, 1, shade(cloths[i], 0.25));
        box(ctx, x, y + 2, 9, 1, shade(cloths[i], -0.2));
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
  const background = cachedPicture("trip2-" + activity.trait, TRIP_W * TRIP_K, TRIP_H * TRIP_K, scene.background);
  ctx.setTransform(TRIP_K, 0, 0, TRIP_K, 0, 0);   // the moving parts use 192 × 96 coordinates
  ctx.clearRect(0, 0, TRIP_W, TRIP_H);
  drawPic(ctx, background, 0, 0, false, TRIP_K);
  scene.draw(ctx, Date.now() + tripSceneBoost, activityProgress() / 100, petById(activity.pet));   // trip-events.js
}

// The <canvas> for the trip menu (outside.js) and the activity card
function tripSceneHtml() {
  return `<canvas class="trip-scene" width="${TRIP_W * TRIP_K}" height="${TRIP_H * TRIP_K}"></canvas>`;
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
// On a phone it starts small: the big one covers half the room (2026-12-19).
const activityChoice = localStorage.getItem("porchlight-activity-mini");
let activityMini = activityChoice === null ? null : activityChoice === "1";   // null = you never chose
const activityIsMini = () => (activityMini === null ? isMobile() : activityMini);   // mobile.js
function toggleActivityMini() {
  activityMini = !activityIsMini();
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
  const mini = activityIsMini() && !(typeof tutorialActive === "function" && tutorialActive());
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
  card.querySelector(".activity-time").textContent = "⏳ " + formatTime(secondsLeft()) + (mini || document.body.classList.contains("together") ? "" : " left");   // small: just the time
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
  if (activity.type === "help") return goToHelpJob();      // help-jobs.js: go to their house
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
