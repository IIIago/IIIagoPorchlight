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
function drawHouseWindow(p, x, y, w, h, shutterColor) {
  if (shutterColor) {
    // Shutters on both sides, with slats
    for (const sx of [x - 12, x + w + 2]) {
      p.rect(sx, y - 2, 10, h + 4, shutterColor);
      for (let sy = y + 1; sy < y + h; sy += 4) p.rect(sx + 1, sy, 8, 1, shade(shutterColor, -0.25));
      p.rect(sx, y - 2, 1, h + 4, shade(shutterColor, 0.2));
    }
  }
  p.rect(x - 2, y - 2, w + 4, h + 4, shade("#f4f1ea", -0.45));
  p.rect(x, y, w, h, "#f4f1ea");                                      // frame
  p.rect(x + 3, y + 3, w - 6, h - 6, glassColor());                   // glass (lit up at night: pixel-art.js)
  p.rect(x + 3, y + 3, w - 6, 6, glassColor(true));                   // sky reflection (or lamplight)
  addLight(x, y, w, h);                                               // a glow on top, at night (room.js)
  p.rect(x + 3, y + 3, 6, h - 6, "#f2e2c4");                          // curtains inside
  p.rect(x + w - 9, y + 3, 6, h - 6, "#f2e2c4");
  p.rect(x + Math.floor(w / 2) - 1, y, 3, h, "#f4f1ea");              // cross bars
  p.rect(x, y + Math.floor(h / 2) - 1, w, 3, "#f4f1ea");
  if (!lightsOn()) for (let i = 0; i < 5; i++) p.px(x + 12 + i, y + 12 - i, "rgba(255,255,255,0.7)");   // shine (by day)
  p.rect(x - 4, y + h, w + 8, 3, "#e3ddd0");                          // sill
  p.rect(x - 4, y + h + 3, w + 8, 1, "#b8b2a7");
}

// A gable roof: wider at the bottom, with staggered shingles
function drawRoof(p, centerX, top, bottom, topHalf, bottomHalf, color) {
  for (let y = top; y < bottom; y++) {
    const t = (y - top) / (bottom - top);
    const half = Math.round(topHalf + t * (bottomHalf - topHalf));
    const course = Math.floor((y - top) / 6);                 // each row of shingles is 6 pixels
    let row = color;
    if ((y - top) % 6 === 5) row = shade(color, -0.25);       // shadow under each row
    if ((y - top) % 6 === 0) row = shade(color, 0.1);         // light top of each row
    p.rect(centerX - half, y, half * 2, 1, row);
    // Gaps between shingles, shifted every other row
    if ((y - top) % 6 < 5) {
      for (let x = centerX - half + (course % 2) * 6; x < centerX + half; x += 12) p.px(x, y, shade(color, -0.2));
    }
    p.rect(centerX - half, y, 2, 1, shade(color, -0.45));     // edges
    p.rect(centerX + half - 2, y, 2, 1, shade(color, -0.45));
  }
  p.rect(centerX - topHalf, top - 2, topHalf * 2, 3, shade(color, -0.3));   // ridge cap
  p.rect(centerX - bottomHalf, bottom, bottomHalf * 2, 3, shade(color, -0.45));
  p.rect(centerX - bottomHalf + 4, bottom + 3, bottomHalf * 2 - 8, 2, "#f4f1ea");   // white trim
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
    drawYardHouse(p, house, season.snow);

    // Stone path from the door to the sidewalk
    for (let i = 0; i < 6; i++) {
      const y = 242 + i * 13, x = 304 + (i % 2 ? 4 : -2);
      p.ellipse(x + 14, y + 4, 15, 5, "#a39c8f");
      p.ellipse(x + 14, y + 3, 14, 4, "#d6cfc2");
      p.rect(x + 6, y, 8, 1, "#e8e2d6");
    }

    // ---------- SIDEWALK AND STREET ----------
    p.rect(0, 320, 640, 32, "#d2d2d2");
    p.rect(0, 320, 640, 2, "#a6a6a6");
    for (let x = 0; x < 640; x += 40) { p.rect(x, 322, 1, 30, "#b5b5b5"); p.rect(x + 1, 322, 1, 30, "#e2e2e2"); }
    for (let i = 0; i < 80; i++) p.px(Math.floor(hash(i + 0.5) * 640), 324 + Math.floor(hash(i + 9) * 26), "#bdbdbd");
    p.rect(0, 352, 640, 2, "#bababa");                          // curb
    p.rect(0, 354, 640, 4, "#9a9a9a");
    p.rect(0, 358, 640, 42, "#4a4a50");
    for (let i = 0; i < 120; i++) p.px(Math.floor(hash(i * 1.3) * 640), 360 + Math.floor(hash(i * 2.9) * 40), "#55555c");
    for (let x = 12; x < 640; x += 56) p.rect(x, 378, 28, 3, "#e8e8e8");   // lane marks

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

// Winter: a white cap of snow on the roof and the chimney
// (the roof is a trapezoid from y 32 (x 276-364) down to y 106 (x 164-476): drawRoof)
function drawRoofSnow(p) {
  for (let y = 32; y < 52; y++) {
    const half = Math.round(44 + ((156 - 44) * (y - 32)) / 74);
    const wobble = y > 46 ? Math.round(hash(y) * 8) : 0;   // a soft, uneven edge
    p.rect(320 - half + wobble, y, (half - wobble) * 2, 1, y < 34 ? "#ffffff" : "#eef3f7");
    p.rect(320 - half + wobble, y, 2, 1, "#b9c8d6");         // a blue-grey edge, so it shows on a light sky
    p.rect(320 + half - wobble - 2, y, 2, 1, "#b9c8d6");
  }
  p.rect(276, 30, 88, 2, "#b9c8d6");                       // the top edge
  p.rect(388, 32, 28, 5, "#ffffff");                       // the chimney's top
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
    draw(p, c) {
      p.rect(24, 84, 8, 18, "#6d4c33");                       // trunk
      p.rect(24, 84, 3, 18, "#8a6446");
      // Four layers of branches, smaller toward the top
      for (const [top, bottom, half] of [[60, 88, 27], [40, 68, 22], [22, 48, 17], [4, 30, 12]]) {
        for (let y = top; y < bottom; y++) {
          const w = Math.round(((y - top) / (bottom - top)) * half) + 2;
          p.rect(28 - w, y, w * 2, 1, (y - top) % 6 === 5 ? shade(c.leaves, -0.25) : c.leaves);
          p.rect(28 - w, y, Math.ceil(w / 2), 1, shade(c.leaves, 0.15));   // sunny side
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
    draw(p, c) {
      p.rect(4, 18, 40, 28, c.walls);
      for (let y = 22; y < 46; y += 5) p.rect(4, y, 40, 1, shade(c.walls, -0.15));   // planks
      for (let y = 2; y < 20; y++) {                          // pointy roof
        const half = Math.round(((y - 2) / 18) * 24) + 2;
        p.rect(24 - half, y, half * 2, 1, (y % 4 === 3) ? shade(c.roof, -0.2) : c.roof);
      }
      p.ellipse(24, 34, 9, 12, "#2b1d14");                    // the doorway (round top)
      p.rect(15, 34, 18, 12, "#2b1d14");
      p.rect(19, 34, 10, 8, "#c58b4e");                       // the dog, peeking out
      p.rect(17, 33, 3, 6, "#8a5d36");                        // ears
      p.rect(28, 33, 3, 6, "#8a5d36");
      p.px(21, 36, OUTLINE); p.px(26, 36, OUTLINE);
      p.rect(23, 38, 2, 2, OUTLINE);                          // nose
      p.rect(14, 4, 20, 3, "#f4f1ea");                        // name sign
      p.outline();
      p.ellipse(24, 46, 20, 2, "rgba(0,0,0,0.2)");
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
