// =========================================================
// YARD SPRITES (pixel art, 640 × 400 world)
// The view from the street: sky, neighbor houses, YOUR house
// (in your colors), the lawn, the sidewalk and the street.
// Same 3/4 view as the room:
//   y   0-180  sky and the back of the neighborhood
//   y  32-236  your house
//   y 236-320  your yard (grass): decorations go here
//   y 320-352  sidewalk: neighbors walk by here
//   y 358-400  the street
// =========================================================

// A window with a white frame, curtains, glass and a sill (every house has these)
// ART PASS (2026-12-18): depth and light, like a real cozy pixel-art house:
//   - the window sits IN the wall: a shadow on the wall below and right of it, a dark recess inside
//   - glass in 3 bands (lighter at the top) with two slanted shines by day
//   - at night: warm light, brighter in the middle, curtains lit from inside, a plant on the sill
//   - curtains with folds and a tie-back, a valance on top; shutters with a frame and slats
function drawHouseWindow(p, x, y, w, h, shutterColor) {
  const trim = "#f4f1ea", trimDark = "#cfc8b8", wallShadow = "rgba(40, 24, 48, 0.16)";
  if (shutterColor) {
    for (const sx of [x - 12, x + w + 2]) {
      p.rect(sx + 1, y - 1, 10, h + 4, wallShadow);                       // its shadow on the wall
      p.rect(sx, y - 2, 10, h + 4, shade(shutterColor, -0.3));            // frame
      p.rect(sx + 1, y - 1, 8, h + 2, shutterColor);
      p.rect(sx + 1, y - 1, 1, h + 2, shade(shutterColor, 0.22));         // light edge
      for (let sy = y + 1; sy < y + h - 1; sy += 3) {                     // slats
        p.rect(sx + 2, sy, 6, 1, shade(shutterColor, -0.22));
        p.rect(sx + 2, sy + 1, 6, 1, shade(shutterColor, 0.08));
      }
      p.rect(sx + 2, y + Math.floor(h / 2), 6, 1, shade(shutterColor, -0.35));   // the middle rail
    }
  }
  p.rect(x - 1, y - 1, w + 5, h + 6, wallShadow);                         // the frame's shadow on the wall
  p.rect(x - 2, y - 2, w + 4, h + 4, shade(trim, -0.42));                 // outline
  p.rect(x - 1, y - 1, w + 2, h + 2, trim);                               // frame
  p.rect(x - 1, y - 1, w + 2, 1, "#ffffff");
  p.rect(x + w, y - 1, 1, h + 2, trimDark);
  // The glass, in bands (lit up at night: pixel-art.js)
  const gx = x + 3, gy = y + 3, gw = w - 6, gh = h - 6;
  const night = lightsOn();
  if (night) {
    p.rect(gx, gy, gw, gh, "#f2a64e");
    p.rect(gx + 2, gy + 2, gw - 4, gh - 4, glassColor());
    p.rect(gx + Math.floor(gw * 0.2), gy + Math.floor(gh * 0.2), Math.ceil(gw * 0.6), Math.ceil(gh * 0.55), glassColor(true));
  } else {
    p.rect(gx, gy, gw, gh, glassColor());
    p.rect(gx, gy, gw, Math.ceil(gh * 0.35), glassColor(true));
    p.rect(gx, gy + Math.ceil(gh * 0.35), gw, 2, shade(glassColor(true), -0.06));
    p.rect(gx, gy + gh - 3, gw, 3, shade(glassColor(), -0.12));          // darker at the bottom
  }
  addLight(x, y, w, h);                                                   // a glow on top, at night (room.js)
  p.rect(gx, gy, gw, 1, night ? "#c97a34" : shade(glassColor(), -0.3));  // the recess: a shadow under the top
  p.rect(gx, gy, 1, gh, night ? "#d88a3e" : shade(glassColor(), -0.2));
  // A little plant on the sill, inside (seen against the light at night)
  if (w >= 40) {
    const px0 = x + w - 16, py0 = y + h - 9;
    p.rect(px0, py0 + 2, 6, 4, night ? "#8a4b2a" : "#c06a3f");
    p.ellipse(px0 + 3, py0, 4, 3, night ? "#5b6b2e" : "#5e9444");
    p.px(px0 + 1, py0 - 2, night ? "#7a8a3e" : "#84bc62");
  }
  // Curtains with folds, a tie-back and a valance
  const cw = Math.max(5, Math.floor(gw * 0.16));
  const cloth = night ? "#f3c58e" : "#f2e2c4", fold = night ? "#d99a5c" : "#dccaa6";
  for (const [cx, dir] of [[gx, 1], [gx + gw - cw, -1]]) {
    p.rect(cx, gy, cw, gh, cloth);
    for (let fx = cx + 1; fx < cx + cw; fx += 2) p.rect(fx, gy + 3, 1, gh - 3, fold);
    const tie = gy + Math.floor(gh * 0.55);
    p.rect(cx, tie, cw, 2, night ? "#c0603a" : "#d97b5a");               // the tie-back
    p.rect(dir > 0 ? cx + cw : cx - 1, tie + 2, 1, gh - (tie - gy) - 2, cloth);   // the curtain flares out below it
  }
  p.rect(gx, gy, gw, 3, night ? "#e9b277" : "#e8d6b4");                   // valance
  p.rect(gx, gy + 3, gw, 1, night ? "#c98a4e" : "#cdb893");
  // Cross bars (muntins) with a little shadow
  const mx = x + Math.floor(w / 2) - 1, my = y + Math.floor(h / 2) - 1;
  p.rect(mx, y, 2, h, trim);
  p.rect(mx + 2, y + 3, 1, h - 6, night ? "#c97a34" : shade(glassColor(), -0.25));
  p.rect(x, my, w, 2, trim);
  p.rect(x + 3, my + 2, w - 6, 1, night ? "#c97a34" : shade(glassColor(), -0.25));
  if (!night) {                                                           // two slanted shines (by day)
    for (let i = 0; i < 6; i++) p.px(x + cw + 6 + i, y + 12 - i, "rgba(255,255,255,0.75)");
    for (let i = 0; i < 3; i++) p.px(x + cw + 10 + i, y + 12 - i, "rgba(255,255,255,0.55)");
  }
  // Sill: a light top, a dark front, its shadow on the wall
  p.rect(x - 4, y + h, w + 8, 2, "#fbf8f1");
  p.rect(x - 4, y + h + 2, w + 8, 2, trimDark);
  p.rect(x - 3, y + h + 4, w + 7, 2, wallShadow);
}

// Two colors mixed (t = 0: the first, 1: the second)
function mixColor(a, b, t) {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// A gable roof: wider at the bottom, with staggered shingles
// ART PASS: every shingle has its own tone (a real roof is never one flat color), a light top
// edge and a dark bottom edge, a few mossy ones, and a thick eave with a shadow under it.
function drawRoof(p, centerX, top, bottom, topHalf, bottomHalf, color) {
  for (let y = top; y < bottom; y++) {
    const t = (y - top) / (bottom - top);
    const half = Math.round(topHalf + t * (bottomHalf - topHalf));
    const course = Math.floor((y - top) / 6);                 // each row of shingles is 6 pixels
    const inRow = (y - top) % 6;
    const left = centerX - half, right = centerX + half;
    const slope = 0.06 - t * 0.12;                            // a little lighter at the top, darker at the eave
    // Shingle by shingle, shifted every other row
    for (let x = left - 12 + (course % 2) * 6; x < right; x += 12) {
      const a = Math.max(left, x), b = Math.min(right, x + 12);
      if (b <= a) continue;
      const seed = course * 31.7 + Math.floor((x - centerX) / 12) * 7.3 + centerX;
      let tone = shade(color, slope + (hash(seed) - 0.5) * 0.14);
      if (hash(seed * 1.9) > 0.985 && t > 0.4) tone = mixColor(tone, "#7d8a4a", 0.45);   // a rare mossy one, low on the roof
      let row = tone;
      if (inRow === 5) row = shade(color, -0.32);             // shadow under each row
      else if (inRow === 0) row = shade(tone, 0.14);          // light top of each shingle
      p.rect(a, y, b - a, 1, row);
      if (inRow < 5 && x >= left) p.px(x, y, shade(tone, -0.28));   // the gap between two shingles
    }
    p.rect(left, y, 2, 1, shade(color, -0.45));               // edges
    p.rect(right - 2, y, 2, 1, shade(color, -0.45));
  }
  p.rect(centerX - topHalf, top - 2, topHalf * 2, 3, shade(color, -0.3));   // ridge cap
  p.rect(centerX - topHalf, top - 2, topHalf * 2, 1, shade(color, 0.05));
  p.rect(centerX - bottomHalf, bottom, bottomHalf * 2, 3, shade(color, -0.45));   // the eave
  p.rect(centerX - bottomHalf + 4, bottom + 3, bottomHalf * 2 - 8, 2, "#f4f1ea");   // white trim (fascia)
  p.rect(centerX - bottomHalf + 4, bottom + 5, bottomHalf * 2 - 8, 1, "#cfc8b8");
}

// A neighbor's house, half off the screen, so the street feels like a neighborhood
function drawNeighborHouse(p, x, wall, roof) {
  p.rect(x, 112, 128, 96, wall);
  for (let y = 117; y < 208; y += 6) {
    p.rect(x, y, 128, 1, shade(wall, -0.08));                 // siding boards
    p.rect(x, y + 1, 128, 1, shade(wall, 0.05));
  }
  drawRoof(p, x + 64, 58, 112, 20, 84, roof);
  drawHouseWindow(p, x + 20, 138, 32, 32);
  drawHouseWindow(p, x + 76, 138, 32, 32);
  p.rect(x, 204, 128, 4, "rgba(0,0,0,0.2)");
}

// Little grass blades: a lighter or darker "v"
function grassTuft(p, x, y, color) {
  p.px(x, y, color);
  p.px(x + 2, y, color);
  p.px(x + 1, y - 1, color);
  p.px(x + 1, y + 1, shade(color, -0.1));
}

// The sky in each weather (weather.js): 3 bands from top to horizon, and clouds
const YARD_SKIES = {
  sunny:  { bands: ["#86cbef", "#98d4f2", "#b0e0f6"], cloud: "#ffffff", sun: true,
            clouds: [[120, 36, 1], [500, 52, 0.8], [330, 22, 0.6]] },
  windy:  { bands: ["#7cc2ea", "#93cff0", "#b7e3f7"], cloud: "#ffffff", sun: true,
            clouds: [[90, 30, 0.7], [380, 48, 0.6]], streaks: true },
  cloudy: { bands: ["#9fb0bf", "#afbecb", "#c3cfd9"], cloud: "#eef2f5",
            clouds: [[60, 30, 1.3], [200, 50, 1.1], [330, 24, 1.4], [470, 46, 1.2], [610, 28, 1.3]] },
  rainy:  { bands: ["#5f6e7d", "#6d7c8a", "#7f8c98"], cloud: "#4f5a66",
            clouds: [[40, 24, 1.5], [180, 40, 1.4], [320, 20, 1.6], [460, 36, 1.4], [600, 22, 1.5]] },
  snowy:  { bands: ["#a9b6c2", "#bcc7d1", "#d2dae1"], cloud: "#e8edf1",   // winter rain = snow (seasons.js)
            clouds: [[60, 30, 1.3], [220, 44, 1.2], [380, 24, 1.4], [540, 40, 1.3]] },
};

// How the yard looks in each SEASON (seasons.js): the far trees and the lawn
//   trees -> the two greens of the far trees     lawn / stripe / tufts -> the grass
//   dots  -> little colored dots on the trees (blossoms, fall leaves), snow -> snow on everything
const SEASON_YARDS = {
  spring: { trees: ["#5c9a46", "#6aa84f"], lawn: "#7cb35b", stripe: "#84bc62", tufts: ["#5e9444", "#9ccf72"], dots: "#ffb3c6" },
  summer: { trees: ["#4f8a3c", "#5c9a46"], lawn: "#7cb35b", stripe: "#84bc62", tufts: ["#5e9444", "#9ccf72"] },
  fall:   { trees: ["#c8642c", "#d9a033"], lawn: "#9aae55", stripe: "#a3b65e", tufts: ["#7d8f3e", "#c9a54a"], dots: "#a63d2a" },
  winter: { trees: ["#3f6b4a", "#4b7a55"], lawn: "#e9eff4", stripe: "#f2f6f9", tufts: ["#cfd9e2", "#ffffff"], snow: true },
};

// The whole yard background. house = houseLook(...) (house-look.js):
//   { walls, roof, door } colors, the house level, its siding and roof styles, scaffolding.
//   weather -> the sky (weather.js)
//   damage  -> null, "flood" or "hurricane" (a storm hit this house, neighborhood.js)
//   season  -> "spring", "summer", "fall" or "winter": trees, grass, snow (seasons.js)
//   holiday -> null, "halloween", "christmas" or "newyear": decorations on the house
// Your yard AND your neighbors' yards use this, with different colors.
// THE SKY AT EACH TIME OF DAY (graphics pass G2): the weather's sky by day, painted over at dawn,
// dusk and night. bands = top, middle, bottom of the sky. Clouds take the light's color.
const SKY_TIMES = {
  dawn:  { bands: ["#7fa7d4", "#f2b8a2", "#ffdcb0"], cloudTint: "#ffd9c7", sun: [70, 150, "#ffe7a3"] },
  dusk:  { bands: ["#4b3f7a", "#c96f6b", "#f4b060"], cloudTint: "#f2a48a", sun: [560, 152, "#ff9a3c"] },
  night: { bands: ["#0b1630", "#142449", "#22375f"], cloudTint: "#2e3b5c", moon: true },
};

// Draws the sky (0-180) for a weather and a time of day. The map's yards and visits use it too.
function drawYardSky(p, weather, time) {
  const sky = YARD_SKIES[weather] || YARD_SKIES.sunny;
  const at = SKY_TIMES[time];
  const bands = at ? at.bands.map((c, i) => (sky.sun ? c : shade(c, -0.12 - i * 0.02))) : sky.bands;   // greyer in bad weather
  p.rect(0, 0, 640, 60, bands[0]);
  p.rect(0, 60, 640, 50, bands[1]);
  p.rect(0, 110, 640, 70, bands[2]);
  if (time === "night") {
    // Stars (fewer behind clouds) and the moon
    for (let i = 0; i < (sky.sun ? 70 : 20); i++) {
      const x = Math.floor(hash(i * 7.3) * 640), y = Math.floor(hash(i * 3.9) * 150);
      p.px(x, y, i % 9 === 0 ? "#fff3b0" : "#dfe8ff");
      if (i % 13 === 0) { p.px(x - 1, y, "#9fb2d9"); p.px(x + 1, y, "#9fb2d9"); p.px(x, y - 1, "#9fb2d9"); p.px(x, y + 1, "#9fb2d9"); }
    }
    if (sky.sun) {
      p.ellipse(96, 46, 18, 18, "#2f4570");                     // the moon's soft halo
      p.ellipse(96, 46, 13, 13, "#f4f1de");
      p.ellipse(101, 42, 11, 11, bands[0]);                     // a crescent: a sky-colored circle bites it
      p.px(90, 50, "#d9d5bd"); p.px(92, 44, "#d9d5bd");
    }
  } else if (at && at.sun && sky.sun) {
    const [sx, sy, color] = at.sun;                             // the sun, low on the horizon
    p.ellipse(sx, sy, 30, 30, shade(color, 0.45));
    p.ellipse(sx, sy, 22, 22, color);
  } else if (!at && sky.sun) {
    p.ellipse(572, 44, 26, 26, "#fff3b0");
    p.ellipse(572, 44, 19, 19, "#ffd93d");
    p.ellipse(566, 38, 6, 6, "#fff8d6");
  }
  const cloud = at ? (sky.sun ? at.cloudTint : shade(at.cloudTint, -0.15)) : sky.cloud;
  for (const [cx, cy, s] of sky.clouds) {
    p.ellipse(cx, cy, Math.round(30 * s), Math.round(9 * s), cloud);
    p.ellipse(cx + Math.round(16 * s), cy - Math.round(6 * s), Math.round(16 * s), Math.round(9 * s), cloud);
    p.ellipse(cx - Math.round(14 * s), cy - Math.round(3 * s), Math.round(12 * s), Math.round(7 * s), cloud);
    p.rect(cx - Math.round(28 * s), cy + Math.round(6 * s), Math.round(56 * s), 2, shade(cloud, -0.12));   // shadow under it
  }
  return sky;
}

//   time    -> "dawn", "day", "dusk" or "night" (game-clock.js skyTime): the sky and lit windows
function drawYardPicture(house, weather = "sunny", damage = null, seasonId = "summer", holiday = null, time = "day") {
  const key = ["yard", house.walls, house.roof, house.door, house.level, house.siding, house.roofStyle, house.building, house.secondFloor, weather, damage, seasonId, holiday].join("|");
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;

  return timedPicture(key, WORLD.width, WORLD.height, time, (p) => {
    // ---------- SKY: lighter near the horizon, clouds, the sun or the moon ----------
    const sky = drawYardSky(p, weather, time);
    if (sky.streaks) {   // wind lines
      for (let i = 0; i < 9; i++) {
        p.rect(Math.floor(hash(i * 4.1) * 600), 14 + Math.floor(hash(i * 2.3) * 140), 24 + Math.floor(hash(i) * 30), 1, "rgba(255,255,255,0.75)");
      }
    }

    // ---------- FAR TREES behind the houses ----------
    for (let x = -10; x < 660; x += 28) {
      const y = 166 - Math.floor(hash(x) * 10);
      const green = (x / 28) % 2 ? season.trees[0] : season.trees[1];
      p.ellipse(x, y, 20, 18, green);
      p.ellipse(x - 5, y - 6, 9, 7, shade(green, 0.15));
      if (season.snow) p.ellipse(x - 2, y - 12, 13, 5, "#f4f8fb");   // snow on top
      if (season.dots) for (let i = 0; i < 5; i++) p.px(x - 12 + Math.floor(hash(x + i) * 24), y - 10 + Math.floor(hash(x * 2 + i) * 18), season.dots);
    }

    // ---------- LAWN, with mowed stripes and grass tufts ----------
    p.rect(0, 180, 640, 140, season.lawn);
    for (let y = 188; y < 320; y += 16) p.rect(0, y, 640, 8, season.stripe);
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(hash(i * 3.1) * 636), y = 184 + Math.floor(hash(i * 7.7) * 134);
      grassTuft(p, x, y, hash(i) > 0.5 ? season.tufts[0] : season.tufts[1]);
    }

    // Neighbors on both sides
    drawNeighborHouse(p, -48, "#d8c3a5", "#8d6e63");
    drawNeighborHouse(p, 560, "#a8c5da", "#5d6d7e");

    // ---------- YOUR HOUSE: it grows with the house level (house-look.js) ----------
    drawYardHouse(p, house, season.snow, seasonId);

    // Stone path from the door to the sidewalk
    for (let i = 0; i < 6; i++) {
      const y = 242 + i * 13, x = 304 + (i % 2 ? 4 : -2);
      p.ellipse(x + 14, y + 4, 15, 5, "#a39c8f");
      p.ellipse(x + 14, y + 3, 14, 4, "#d6cfc2");
      p.rect(x + 6, y, 8, 1, "#e8e2d6");
    }

    // ---------- SIDEWALK AND STREET ----------
    drawSidewalkAndStreet(p, season);

    // ---------- BUS STOP sign (click it to go out into the city) ----------
    p.rect(594, 276, 6, 72, "#6b6b6b");
    p.rect(594, 276, 2, 72, "#8a8a8a");
    p.rect(576, 254, 42, 28, OUTLINE);
    p.rect(578, 256, 38, 24, "#2f6fd1");
    p.rect(578, 256, 38, 3, "#4f8ae8");
    p.rect(584, 261, 26, 12, "#ffffff");                        // a little bus
    p.rect(586, 263, 6, 4, "#2f6fd1");
    p.rect(594, 263, 6, 4, "#2f6fd1");
    p.rect(602, 263, 6, 4, "#2f6fd1");
    p.rect(587, 272, 4, 4, OUTLINE);
    p.rect(603, 272, 4, 4, OUTLINE);
    p.rect(588, 344, 18, 4, "rgba(0,0,0,0.15)");

    // ---------- HOLIDAY DECORATIONS (seasons.js) ----------
    if (holiday) drawHolidayHouse(p, holiday, house);

    // ---------- STORM DAMAGE (until someone repairs it) ----------
    if (damage === "hurricane") drawHurricaneDamage(p, house);
    if (damage === "flood") drawFloodDamage(p);
    if (damage) drawYardDamageExtra(p, house, damage);   // house-look.js: wings, dormer, tower
  });
}

// THE SIDEWALK AND THE STREET (y 320-400). ART PASS 2: they looked flat and "too still".
//   - sidewalk slabs, each a slightly different warm grey, with soft joints, a few cracks,
//     grass growing in some joints, the lawn's edge spilling over it, a granite curb
//   - asphalt in two tones of grain, a darker patch, worn lane marks with chips, a drain,
//     faint tire tracks
function drawSidewalkAndStreet(p, season) {
  const slab = "#d3cfc6";
  p.rect(0, 320, 640, 32, shade(slab, -0.2));                          // the joints
  for (let x = 0, k = 0; x < 640; x += 40, k++) {
    for (const [y, h] of [[321, 15], [337, 14]]) {
      const tone = shade(slab, (hash(k * 3.1 + y) - 0.5) * 0.08);
      p.rect(x + 1, y, 38, h, tone);
      p.rect(x + 1, y, 38, 1, shade(tone, 0.1));
      p.rect(x + 1, y + h - 1, 38, 1, shade(tone, -0.07));
      for (let i = 0; i < 14; i++) p.px(x + 2 + Math.floor(hash(i * 1.3 + k * 7 + y) * 36), y + 1 + Math.floor(hash(i * 2.7 + k + y) * (h - 2)), shade(tone, (hash(i + k) - 0.5) * 0.16));
      if (hash(k * 5.3 + y) > 0.85) {                                  // a crack
        let cx = x + 8 + Math.floor(hash(k + y) * 24);
        for (let cy = y + 1; cy < y + h - 1; cy++) { p.px(cx, cy, shade(tone, -0.25)); if (hash(cy * 1.7 + cx) > 0.55) cx += hash(cy + k) > 0.5 ? 1 : -1; }
      }
    }
    if (!season.snow && hash(k * 2.9) > 0.55) {                         // grass in a joint
      const gx = x + (hash(k) > 0.5 ? 0 : 20);
      for (let i = 0; i < 3; i++) p.px(gx + i - 1, 335 - (i === 1 ? 1 : 0), season.tufts[0]);
    }
  }
  for (let x = 0; x < 640; x += 3) {                                    // the lawn's edge spills over a little
    const d = Math.floor(hash(x * 0.7) * 3);
    if (d) p.rect(x, 320, 3, d, season.snow ? "#e9eff4" : season.lawn);
    if (!season.snow && hash(x * 1.3) > 0.8) p.px(x + 1, 320 + d, season.tufts[0]);
  }
  p.rect(0, 352, 640, 2, "#c4c0b8");                                    // the granite curb
  p.rect(0, 354, 640, 4, "#9d9890");
  for (let x = 0; x < 640; x += 64) p.rect(x, 352, 1, 6, "#85807a");
  p.rect(0, 358, 640, 1, "rgba(20, 20, 30, 0.35)");                     // the curb's shadow on the road
  // The asphalt
  p.rect(0, 359, 640, 41, "#4b4b52");
  for (let i = 0; i < 520; i++) p.px(Math.floor(hash(i * 1.3) * 640), 359 + Math.floor(hash(i * 2.9) * 41), hash(i * 5.1) > 0.5 ? "#56565e" : "#43434a");
  p.rect(150, 364, 70, 12, "#47474e"); p.rect(150, 364, 70, 1, "#3f3f46");   // a patched spot
  for (const ty of [368, 391]) for (let x = 0; x < 640; x += 2) if (hash(x * 0.37 + ty) > 0.35) p.px(x, ty, "#46464d");   // tire tracks
  for (let x = 12; x < 640; x += 56) {                                  // worn lane marks
    for (let i = 0; i < 28; i++) for (let j = 0; j < 3; j++) {
      if (hash(x * 3 + i * 7 + j) > 0.12) p.px(x + i, 378 + j, j === 0 ? "#f2f0e8" : "#dedbd2");
    }
  }
  p.rect(452, 359, 20, 4, "#2f2f35"); for (let x = 454; x < 470; x += 3) p.rect(x, 360, 1, 2, "#5c5c64");   // a drain at the curb
}

// Winter: a white cap of snow on the roof and the chimney
// (the roof is a trapezoid from y 32 (x 276-364) down to y 106 (x 164-476): drawRoof)
function drawRoofSnow(p, level = 1) {
  for (let y = 32; y < 52; y++) {
    const half = Math.round(44 + ((156 - 44) * (y - 32)) / 74);
    const wobble = y > 46 ? Math.round(hash(y) * 8) : 0;   // a soft, uneven edge
    p.rect(320 - half + wobble, y, (half - wobble) * 2, 1, y < 34 ? "#ffffff" : "#eef3f7");
    p.rect(320 - half + wobble, y, 2, 1, "#b9c8d6");         // a blue-grey edge, so it shows on a light sky
    p.rect(320 + half - wobble - 2, y, 2, 1, "#b9c8d6");
  }
  p.rect(276, 30, 88, 2, "#b9c8d6");                       // the top edge
  for (const x of level >= 5 ? [410, 204] : level >= 4 ? [410] : [388]) p.rect(x, 32, 28, 5, "#ffffff");   // the chimneys' tops (house-look.js)
  for (let x = 166; x < 476; x += 12) p.rect(x, 106, 6, 2, "#ffffff");   // snow along the gutter
}

// Holiday decorations on a house (every yard on the street gets them)
function drawHolidayHouse(p, holiday, colors) {
  if (holiday === "halloween") {
    // Pumpkins on the steps, and an orange glow at the door
    for (const [x, y, s] of [[280, 226, 7], [358, 226, 6], [348, 236, 5]]) {
      p.ellipse(x, y, s + 2, s, "#f77f00");
      p.ellipse(x - 2, y, 2, s - 1, "#ff9f1c");
      p.rect(x - 1, y - s - 2, 2, 3, "#5a7d2c");
      p.rect(x - 3, y - 1, 2, 2, "#ffd93d"); p.rect(x + 1, y - 1, 2, 2, "#ffd93d");   // a face
    }
    for (let x = 190; x < 450; x += 26) {                  // a little bat garland under the roof
      p.rect(x, 118, 6, 2, "#2d2238"); p.px(x - 1, 117, "#2d2238"); p.px(x + 6, 117, "#2d2238");
    }
  }
  if (holiday === "christmas") {
    // String lights along the roof's edge, and a wreath on the door
    const lights = ["#e63946", "#ffd93d", "#2a9d8f", "#4ea8de"];   // (not "colors": that's the house's)
    for (let x = 168; x < 474; x += 10) {
      p.px(x, 107, "#2d2238");
      p.rect(x, 108, 2, 3, lights[((x - 168) / 10) % 4]);
    }
    p.ellipse(320, 200, 10, 10, "#2d6a4f");                // the wreath: a green ring...
    p.ellipse(320, 200, 5, 5, colors.door);                // ...with the door showing in the middle
    p.rect(316, 208, 8, 3, "#e63946");                     // a red bow
    for (const [x, y] of [[312, 195], [327, 196], [318, 191], [325, 205], [313, 204]]) p.px(x, y, "#e63946");   // berries
  }
  if (holiday === "newyear") {
    // A party garland with little flags under the roof
    const colors = ["#ffd93d", "#9b5de5", "#4ea8de", "#ff5d8f"];
    for (let x = 190; x < 450; x++) p.px(x, 116 + Math.round(Math.sin((x - 190) / 20) * 2), "#4a4a4a");
    for (let x = 194; x < 446; x += 12) {
      const y = 117 + Math.round(Math.sin((x - 190) / 20) * 2);
      for (let row = 0; row < 5; row++) p.rect(x + Math.floor(row / 2), y + row, 6 - row, 1, colors[((x - 194) / 12) % 4]);   // a little triangle
    }
  }
}

// A hurricane tore off shingles, broke a window and threw branches on the lawn
function drawHurricaneDamage(p, colors) {
  // Holes in the roof: dark inside, with wooden beams showing
  for (const [x, y, w, h] of [[226, 70, 34, 16], [356, 52, 26, 14], [300, 86, 22, 10]]) {
    p.rect(x, y, w, h, "#2b1d14");
    for (let bx = x + 3; bx < x + w; bx += 8) p.rect(bx, y, 2, h, "#8b5a2b");
    p.rect(x - 1, y - 1, w + 2, 1, shade(colors.roof, -0.5));
  }
  // The left window is boarded up with two crossed planks
  for (let i = 0; i < 56; i++) {
    p.rect(208 + i, 130 + Math.floor(i * 0.9), 6, 3, i % 9 ? "#b08355" : "#8b5a2b");
    p.rect(208 + i, 180 - Math.floor(i * 0.9), 6, 3, i % 9 ? "#c2945f" : "#8b5a2b");
  }
  // Shingles and broken branches on the lawn
  for (let i = 0; i < 14; i++) {
    const x = 40 + Math.floor(hash(i * 6.1) * 560), y = 246 + Math.floor(hash(i * 2.7) * 64);
    p.rect(x, y, 7, 4, shade(colors.roof, -0.15));
    p.rect(x, y + 4, 7, 1, shade(colors.roof, -0.5));
  }
  for (const [x, y] of [[120, 276], [430, 296], [520, 252]]) {
    p.rect(x, y, 30, 3, "#6d4c33");
    p.rect(x + 8, y - 4, 2, 5, "#6d4c33");
    p.ellipse(x + 26, y - 2, 5, 3, "#4f8a3c");
    p.ellipse(x + 6, y - 5, 4, 3, "#5c9a46");
  }
}

// A flood: muddy water on the lawn, and wet, dark walls up to the water line
function drawFloodDamage(p) {
  p.rect(184, 192, 272, 36, "rgba(40, 55, 80, 0.35)");          // soaked walls
  p.rect(184, 192, 272, 2, "rgba(120, 100, 70, 0.8)");          // the dirty water line
  // Big puddles all over the lawn, with ripples
  for (const [x, y, rx, ry] of [[110, 270, 90, 22], [320, 292, 140, 24], [530, 262, 80, 20], [250, 248, 60, 10]]) {
    p.ellipse(x, y, rx + 4, ry + 3, "rgba(110, 85, 50, 0.6)");    // mud around it
    p.ellipse(x, y, rx, ry, "rgba(70, 120, 170, 0.75)");
    p.rect(x - Math.round(rx / 2), y - 4, Math.round(rx / 3), 1, "rgba(220, 240, 255, 0.7)");   // ripples
    p.rect(x + 6, y + 5, Math.round(rx / 4), 1, "rgba(220, 240, 255, 0.6)");
  }
}

// ---------------------------------------------------------
// Yard things you can place (they join the furniture sprites,
// so the room code draws, drags and sorts them the same way)
// ---------------------------------------------------------
Object.assign(FURNITURE_SPRITES, {

  // ---------- MAILBOX (box, flag) ----------
  mailbox: {
    w: 24, h: 44,
    draw(p, c) {
      p.rect(10, 18, 5, 25, "#6d4c33");                 // wooden post
      p.rect(10, 18, 2, 25, "#8a6446");
      roundRectF(p, 1, 4, 20, 16, c.box);               // the box, round on top
      p.rect(3, 2, 16, 3, c.box);
      p.rect(3, 3, 12, 2, shade(c.box, 0.3));           // shine
      p.rect(1, 16, 20, 4, shade(c.box, -0.25));
      p.rect(2, 6, 4, 12, shade(c.box, -0.35));         // the little door
      p.rect(2, 11, 1, 2, "#d4a017");
      p.rect(20, 2, 2, 12, "#4a4a4a");                  // flag up: mail!
      p.rect(20, 2, 3, 5, c.flag);
      p.rect(20, 2, 3, 1, shade(c.flag, 0.3));
      p.outline();
      p.ellipse(13, 42, 8, 2, "rgba(0,0,0,0.2)");       // shadow
    },
  },

  // ---------- FLOWER BED (petals) ----------
  flowers: {
    w: 40, h: 24,
    draw(p, c) {
      p.ellipse(20, 17, 19, 6, "#5c3f2a");              // soil
      p.ellipse(20, 16, 17, 4, "#7a5639");
      for (let x = 8; x < 34; x += 5) p.px(x, 15, "#9a7350");
      const spots = [[6, 9], [12, 5], [18, 9], [24, 4], [30, 8], [35, 11], [10, 13], [22, 12], [28, 14]];
      for (const [x, y] of spots) {
        p.rect(x, y + 2, 1, 5, "#3f7d32");              // stem
        p.px(x + 1, y + 4, "#5ea04a");                  // leaf
        p.rect(x - 2, y, 5, 1, c.petals);               // petals
        p.rect(x, y - 2, 1, 5, c.petals);
        p.rect(x - 1, y - 1, 3, 3, c.petals);
        p.px(x - 1, y - 1, shade(c.petals, 0.35));
        p.px(x, y, "#ffe066");                          // center
      }
      p.outline(-0.5);
    },
  },

  // ---------- BUSH (leaves) ----------
  bush: {
    w: 48, h: 36,
    draw(p, c) {
      const l = c.leaves;
      p.ellipse(24, 22, 22, 12, shade(l, -0.35));
      p.ellipse(13, 19, 11, 11, shade(l, -0.12));
      p.ellipse(34, 18, 13, 12, l);
      p.ellipse(22, 13, 12, 10, shade(l, 0.1));
      p.ellipse(18, 9, 6, 4, shade(l, 0.22));
      for (let i = 0; i < 30; i++) {                    // leaf texture (only inside the bush)
        const x = 4 + Math.floor(hash(i * 5.3) * 40), y = 4 + Math.floor(hash(i * 2.1) * 26);
        if (((x - 24) / 20) ** 2 + ((y - 20) / 12) ** 2 < 0.8) p.px(x, y, shade(l, hash(i) > 0.5 ? 0.3 : -0.3));
      }
      p.outline();
      p.ellipse(24, 33, 20, 3, "rgba(0,0,0,0.2)");      // shadow
    },
  },

  // ---------- TREE (leaves, trunk) ----------
  tree: {
    w: 80, h: 112,
    draw(p, c) {
      const l = c.leaves;
      // Trunk with bark lines and roots
      p.rect(34, 60, 12, 48, c.trunk);
      p.rect(34, 60, 4, 48, shade(c.trunk, 0.18));
      p.rect(43, 60, 3, 48, shade(c.trunk, -0.25));
      for (let y = 66; y < 104; y += 7) p.rect(38 + (y % 3), y, 3, 1, shade(c.trunk, -0.3));
      p.rect(30, 104, 20, 4, shade(c.trunk, -0.1));
      p.rect(28, 106, 6, 2, shade(c.trunk, -0.2));
      p.rect(46, 106, 6, 2, shade(c.trunk, -0.2));

      // Leaves: big dark clumps first, then lighter ones on top-left (sunlight)
      p.ellipse(40, 46, 37, 30, shade(l, -0.4));
      p.ellipse(24, 44, 20, 20, shade(l, -0.18));
      p.ellipse(56, 40, 22, 22, l);
      p.ellipse(36, 26, 22, 18, shade(l, 0.08));
      p.ellipse(28, 20, 12, 9, shade(l, 0.2));
      p.ellipse(52, 24, 10, 8, shade(l, 0.15));
      for (let i = 0; i < 60; i++) {                    // leaf texture
        const x = 6 + Math.floor(hash(i * 3.7) * 68), y = 10 + Math.floor(hash(i * 1.9) * 62);
        if (((x - 40) / 36) ** 2 + ((y - 44) / 30) ** 2 < 0.9) {
          p.rect(x, y, 2, 1, shade(l, hash(i * 4) > 0.5 ? 0.3 : -0.25));
        }
      }
      p.outline();
      p.ellipse(40, 108, 28, 4, "rgba(0,0,0,0.22)");    // shadow
    },
  },

  // ---------- GARDEN GNOME (hat) ----------
  gnome: {
    w: 20, h: 32,
    draw(p, c) {
      // Pointy hat
      for (let y = 1; y < 14; y++) {
        const half = Math.ceil(y / 2);
        p.rect(10 - half, y, half * 2, 1, c.hat);
        p.px(10 - half, y, shade(c.hat, 0.25));
      }
      p.rect(3, 13, 14, 2, shade(c.hat, -0.25));
      // Face, nose and a big white beard
      p.rect(5, 15, 10, 4, "#f1c27d");
      p.rect(9, 16, 3, 3, "#f28b82");                   // round nose
      p.px(6, 16, OUTLINE); p.px(14, 16, OUTLINE);       // eyes
      for (let y = 18; y < 26; y++) {
        const half = 6 - Math.floor((y - 18) / 2);
        p.rect(10 - half, y, half * 2, 1, y % 2 ? "#ffffff" : "#e8e8e8");
      }
      // Blue coat (around the beard), belt and boots
      p.rect(3, 20, 3, 8, "#3d5a80");
      p.rect(14, 20, 3, 8, "#2f4868");
      p.rect(3, 26, 14, 2, "#4a3428");
      p.rect(8, 26, 3, 2, "#d4a017");
      p.rect(4, 28, 5, 3, "#6d4c33");
      p.rect(11, 28, 5, 3, "#6d4c33");
      p.outline();
      p.ellipse(10, 31, 7, 1, "rgba(0,0,0,0.2)");
    },
  },
});

// ---------------------------------------------------------
// More garden things: plants, fun stuff and decor
// ---------------------------------------------------------
Object.assign(FURNITURE_SPRITES, {

  roses: {
    w: 40, h: 28,
    draw(p, c) {
      p.ellipse(20, 17, 19, 10, "#2d6a4f");
      p.ellipse(16, 14, 12, 8, "#40916c");
      p.ellipse(26, 13, 9, 7, "#52b788");
      for (const [x, y] of [[8, 12], [15, 8], [22, 12], [29, 9], [33, 16], [12, 18], [24, 19]]) {
        p.rect(x - 2, y - 1, 5, 4, c.roses);
        p.rect(x - 1, y - 2, 3, 1, c.roses);
        p.px(x - 1, y, shade(c.roses, 0.35));
        p.px(x + 1, y + 1, shade(c.roses, -0.3));
      }
      p.outline();
      p.ellipse(20, 26, 17, 2, "rgba(0,0,0,0.18)");
    },
  },

  sunflowers: {
    w: 24, h: 48,
    draw(p, c) {
      for (const [x, top] of [[6, 10], [13, 4], [19, 14]]) {
        p.rect(x, top + 4, 2, 44 - top - 4, "#3f7d32");      // stem
        p.ellipse(x - 2, top + 16, 3, 2, "#5ea04a");          // leaves
        p.ellipse(x + 4, top + 22, 3, 2, "#5ea04a");
        p.ellipse(x + 1, top + 2, 5, 5, c.petals);            // flower head
        p.ellipse(x + 1, top + 2, 2, 2, "#6d4c33");
        p.px(x - 2, top - 1, shade(c.petals, 0.35));
      }
      p.outline();
      p.ellipse(12, 46, 9, 2, "rgba(0,0,0,0.18)");
    },
  },

  pineTree: {
    w: 56, h: 104,
    // ART PASS: tiers of branches with drooping tips, a shadow under each tier, a sunny left
    // side, needle marks, and a trunk with bark.
    draw(p, c) {
      const l = c.leaves;
      p.rect(24, 84, 8, 18, "#6d4c33");                       // trunk
      p.rect(24, 84, 3, 18, "#8a6446");
      p.rect(30, 84, 2, 18, "#523726");
      p.rect(22, 100, 12, 2, "#5a3d29");
      for (const [top, bottom, half] of [[58, 90, 27], [40, 70, 22], [23, 51, 17], [6, 33, 12]]) {
        for (let y = top; y < bottom; y++) {
          const k = (y - top) / (bottom - top);
          const w = Math.round(k * half) + 2;
          p.rect(28 - w, y, w * 2, 1, l);
          p.rect(28 - w, y, Math.ceil(w * 0.45), 1, shade(l, 0.16));      // sunny side
          p.rect(28 + w - Math.ceil(w * 0.3), y, Math.ceil(w * 0.3), 1, shade(l, -0.18));   // shady side
          if (k > 0.82) p.rect(28 - w, y, w * 2, 1, shade(l, -0.3));       // the shadow under the tier
        }
        for (let x = 28 - half; x < 28 + half; x += 5) {                 // drooping tips along the bottom
          const tip = bottom + (Math.floor(x / 5) % 2);
          p.rect(x, bottom, 3, tip - bottom + 1, shade(l, -0.3));
        }
        for (let i = 0; i < half; i++) {                                 // needle marks
          const nx = 28 - half + Math.floor(hash(top + i * 2.3) * half * 2), ny = top + 3 + Math.floor(hash(top * 2 + i) * (bottom - top - 5));
          const w = Math.round(((ny - top) / (bottom - top)) * half);
          if (Math.abs(nx - 28) < w - 1) p.rect(nx, ny, 1, 2, shade(l, hash(i) > 0.5 ? 0.25 : -0.22));
        }
      }
      p.outline();
      p.ellipse(28, 102, 22, 3, "rgba(0,0,0,0.22)");
    },
  },

  bench: {
    w: 64, h: 36,
    draw(p, c) {
      p.rect(6, 22, 3, 14, "#3d3d3d");                        // iron legs
      p.rect(55, 22, 3, 14, "#3d3d3d");
      for (const y of [0, 6]) {                               // backrest slats
        p.rect(4, y, 56, 4, c.wood);
        p.rect(4, y, 56, 1, shade(c.wood, 0.25));
      }
      p.rect(8, 10, 3, 10, "#3d3d3d");
      p.rect(53, 10, 3, 10, "#3d3d3d");
      for (const y of [18, 22]) {                             // seat slats
        p.rect(2, y, 60, 4, shade(c.wood, 0.1));
        p.rect(2, y, 60, 1, shade(c.wood, 0.3));
      }
      p.rect(2, 26, 60, 2, shade(c.wood, -0.3));
      p.outline();
    },
  },

  grill: {
    w: 32, h: 40,
    draw(p, c, variant) {
      p.rect(7, 22, 2, 16, "#3d3d3d");                        // legs
      p.rect(23, 22, 2, 16, "#3d3d3d");
      p.rect(15, 24, 2, 14, "#3d3d3d");
      p.ellipse(16, 16, 13, 8, c.body);                       // bowl and lid
      p.rect(3, 15, 26, 2, shade(c.body, -0.4));
      p.ellipse(12, 12, 5, 3, shade(c.body, 0.3));
      p.rect(14, 6, 4, 2, "#9a9a9a");                         // handle
      p.ellipse(8, 37, 3, 3, "#2b2b2b");                      // wheel
      p.outline();
      if (variant === "on") {                                 // smoke while grilling
        for (const [x, y] of [[13, 4], [16, 2], [14, 0], [19, 3]]) p.rect(x, y, 2, 2, "rgba(255,255,255,0.7)");
      }
    },
  },

  pond: {
    w: 80, h: 40, flat: true,
    draw(p, c) {
      p.ellipse(40, 20, 39, 19, "#8e887d");                   // stones around it
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        p.ellipse(40 + Math.round(Math.cos(a) * 35), 20 + Math.round(Math.sin(a) * 16), 4, 3, i % 2 ? "#b8b2a7" : "#a39c8f");
      }
      p.ellipse(40, 20, 32, 14, c.water);
      p.ellipse(36, 16, 18, 6, shade(c.water, 0.2));
      p.rect(22, 22, 10, 1, shade(c.water, 0.35));            // ripples
      p.rect(46, 14, 8, 1, shade(c.water, 0.35));
      p.ellipse(56, 24, 5, 3, "#52b788");                     // lily pad
      p.px(57, 23, "#ff7eb6");
      p.rect(28, 18, 5, 2, "#ff9f1c");                        // a fish
      p.px(33, 18, "#e07a00"); p.px(33, 19, "#e07a00");
    },
  },

  birdbath: {
    w: 28, h: 36,
    draw(p, c) {
      p.rect(10, 14, 8, 18, c.stone);                         // pillar
      p.rect(10, 14, 2, 18, shade(c.stone, 0.2));
      p.rect(6, 32, 16, 4, shade(c.stone, -0.15));            // base
      p.ellipse(14, 12, 13, 4, c.stone);                      // basin with water
      p.ellipse(14, 11, 10, 2, "#7fbfdc");
      p.rect(19, 4, 5, 4, "#4ea8de");                         // a little bird
      p.rect(23, 5, 2, 1, "#ff9f1c");
      p.px(21, 5, OUTLINE);
      p.rect(18, 6, 2, 2, "#3d7cc9");
      p.outline();
    },
  },

  doghouse: {
    w: 48, h: 48,
    // ART PASS 2: wooden planks with grain, a shingled roof with a ridge, an arched doorway
    // with trim, the dog peeking out (with a shine in its eyes), a bone sign and a water bowl.
    draw(p, c) {
      p.rect(4, 18, 40, 28, c.walls);
      for (let y = 22; y < 46; y += 5) { p.rect(4, y, 40, 1, shade(c.walls, -0.18)); p.rect(4, y + 1, 40, 1, shade(c.walls, 0.08)); }   // planks
      for (let i = 0; i < 12; i++) p.rect(6 + Math.floor(hash(i * 2.1) * 32), 19 + Math.floor(hash(i * 3.7) * 26), 4, 1, shade(c.walls, -0.08));   // grain
      p.rect(40, 18, 4, 28, shade(c.walls, -0.15));                    // shade side
      for (let y = 2; y < 20; y++) {                                    // roof with shingle rows
        const half = Math.round(((y - 2) / 18) * 24) + 2;
        const row = Math.floor((y - 2) / 4);
        p.rect(24 - half, y, half * 2, 1, (y - 2) % 4 === 3 ? shade(c.roof, -0.28) : shade(c.roof, (row % 2) * 0.06));
        p.rect(24 - half, y, 2, 1, shade(c.roof, 0.2));
      }
      p.rect(22, 0, 4, 3, shade(c.roof, -0.3));                         // ridge cap
      p.rect(0, 19, 48, 2, shade(c.roof, -0.4));                        // eave
      p.rect(4, 21, 40, 2, "rgba(30, 15, 10, 0.2)");
      p.ellipse(24, 33, 11, 13, shade(c.walls, 0.25));                  // door trim
      p.rect(13, 33, 22, 13, shade(c.walls, 0.25));
      p.ellipse(24, 34, 9, 12, "#2b1d14");                              // doorway
      p.rect(15, 34, 18, 12, "#2b1d14");
      p.rect(19, 35, 10, 9, "#c58b4e"); p.rect(20, 35, 8, 2, "#d9a066"); // the dog
      p.rect(17, 34, 3, 6, "#8a5d36"); p.rect(28, 34, 3, 6, "#8a5d36"); // ears
      p.rect(21, 37, 2, 2, OUTLINE); p.rect(26, 37, 2, 2, OUTLINE);
      p.px(21, 37, "#ffffff"); p.px(26, 37, "#ffffff");                 // eye shine
      p.rect(23, 40, 3, 2, OUTLINE); p.px(24, 42, "#e76f51");           // nose, tongue
      p.rect(16, 5, 16, 4, "#f4f1ea"); p.rect(14, 6, 2, 2, "#f4f1ea"); p.rect(32, 6, 2, 2, "#f4f1ea");   // a bone sign
      p.rect(18, 6, 12, 1, "#c9c2b6");
      p.ellipse(40, 44, 5, 2, "#3d7dd1"); p.ellipse(40, 43, 4, 1, "#7ec8e3");   // a water bowl
      p.outline();
      p.ellipse(24, 46, 22, 2, "rgba(0,0,0,0.2)");
    },
  },

  flamingo: {
    w: 16, h: 36,
    draw(p, c) {
      p.rect(7, 22, 1, 14, "#3d3d3d");                        // metal legs
      p.rect(9, 22, 1, 14, "#3d3d3d");
      p.ellipse(8, 18, 7, 5, c.pink);                         // body
      p.ellipse(6, 17, 4, 2, shade(c.pink, 0.25));
      p.rect(12, 6, 2, 10, c.pink);                           // neck
      p.rect(10, 3, 4, 4, c.pink);                            // head
      p.rect(7, 4, 3, 2, "#2b2b2b");                          // beak
      p.px(12, 4, OUTLINE);
      p.outline();
    },
  },

  fence: {
    w: 64, h: 24,
    draw(p, c) {
      p.rect(0, 8, 64, 3, shade(c.paint, -0.1));              // rails
      p.rect(0, 16, 64, 3, shade(c.paint, -0.1));
      for (let x = 2; x < 62; x += 10) {                      // pickets with pointy tops
        p.rect(x, 3, 6, 21, c.paint);
        p.rect(x + 1, 1, 4, 2, c.paint);
        p.px(x + 2, 0, c.paint); p.px(x + 3, 0, c.paint);
        p.rect(x + 5, 3, 1, 21, shade(c.paint, -0.18));
      }
      p.outline();
    },
  },

  lampPost: {
    w: 16, h: 72,
    draw(p, c) {
      p.rect(6, 16, 4, 52, c.metal);                          // post
      p.rect(6, 16, 1, 52, shade(c.metal, 0.3));
      p.rect(3, 66, 10, 6, shade(c.metal, -0.2));             // base
      p.rect(2, 2, 12, 2, c.metal);                           // lantern
      p.rect(3, 4, 10, 10, "#ffe29a");
      p.rect(3, 4, 3, 10, "#fff3c4");
      p.rect(7, 4, 1, 10, c.metal);
      p.rect(2, 14, 12, 2, c.metal);
      p.rect(6, 0, 4, 2, c.metal);
      p.outline();
    },
  },
});

// ---------------------------------------------------------
// The storage crate (home.js): your home's production goes in here.
// It looks fuller as it fills: "empty", "some", "half", "full".
// ---------------------------------------------------------
const CRATE_SIZE = { w: 36, h: 30 };

function cratePicture(level) {
  return cachedPicture("crate|" + level, CRATE_SIZE.w, CRATE_SIZE.h, (p) => {
    const wood = "#b07a45", dark = "#8a5a2f", light = "#cf9a5f";
    // What's inside, peeking over the top (drawn first: the crate's front covers it)
    const piles = { empty: 0, some: 1, half: 2, full: 3 }[level];
    if (piles >= 1) {
      p.ellipse(12, 12, 6, 3, "#f2c94c");                 // gold coins
      p.px(10, 10, "#fff2b0");
    }
    if (piles >= 2) {
      p.rect(18, 7, 12, 4, "#9c6b3f");                    // a log
      p.ellipse(30, 9, 2, 2, "#d9b07a");
      p.ellipse(24, 11, 4, 2, "#5fa84a");                 // herbs
    }
    if (piles >= 3) {
      p.ellipse(8, 7, 3, 3, "#e05a7a");                   // flowers and more gold
      p.px(8, 7, "#ffd35a");
      p.ellipse(16, 5, 4, 3, "#f2c94c");
      p.px(15, 4, "#fff2b0");
      p.rect(26, 3, 3, 6, "#8d99ae");                     // a metal bar
    }
    // The crate: planks, a darker band, corner posts
    p.rect(2, 12, 32, 16, wood);
    for (let y = 12; y < 28; y += 5) p.rect(2, y, 32, 1, dark);
    p.rect(2, 12, 32, 1, light);
    p.rect(2, 12, 3, 16, dark);
    p.rect(31, 12, 3, 16, dark);
    p.rect(14, 18, 8, 5, "#6b6b6b");                      // a metal plate
    p.rect(15, 19, 6, 3, "#9a9a9a");
    // The lid: closed when empty, leaning open when there's something inside
    if (piles === 0) p.rect(1, 9, 34, 4, light);
    else p.rect(30, 0, 4, 13, light);
    p.outline();
  });
}
