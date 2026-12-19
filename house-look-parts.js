// =========================================================
// HOUSE PARTS (2026-12-19): the pieces that make a bigger house COZIER, not only bigger.
// house-look.js puts them together for each house level:
//   gables with scale shingles, flower boxes, arched windows, climbing roses,
//   dormers, the porch, and the mansion's round tower and balcony.
//
// p = the picture's pen (pixel-art.js). "look" = houseLook(...) (house-look.js).
// Light always comes from the upper left; shadows lean to purple (warmer than grey).
// =========================================================

const TRIM = "#f4f1ea", TRIM_DARK = "#d6d0c4", IRON = "#2f2a33";

// The roof's real color in its style (copper turns green, slate is darker)
function roofBase(look) {
  return look.roofStyle === "copper" ? "#4f9a83" : look.roofStyle === "slate" ? shade(look.roof, -0.25) : look.roof;
}

// A GABLE: the triangle of wall under a roof that faces us, with round "fish scale" shingles,
// the roof's edge and a white board along it. half = half its width at the bottom.
//   lace -> little wooden scallops under the board (the mansion)
function drawGable(p, cx, top, bottom, half, look, snow, lace = false) {
  const slope = half / (bottom - top);
  const thick = Math.round(6 * Math.sqrt(1 + slope * slope));        // the roof's edge, seen from the front
  const start = top - Math.ceil(thick / slope);
  const roof = roofBase(look), wall = shade(look.walls, 0.05);
  for (let y = start; y <= bottom; y++) {
    const outer = Math.round((y - start) * slope), inner = Math.round((y - top) * slope);
    const line = (y - start) % 4 === 3 ? -0.22 : 0;                  // rows of shingles on the edge
    p.rect(cx - outer, y, outer, 1, shade(roof, 0.1 + line));
    p.rect(cx, y, outer, 1, shade(roof, -0.08 + line));
    p.rect(cx - outer, y, 2, 1, shade(roof, -0.42));
    p.rect(cx + outer - 2, y, 2, 1, shade(roof, -0.45));
    if (snow && outer > 2) { p.rect(cx - outer, y, 5, 1, "#f4f8fb"); p.rect(cx + outer - 5, y, 5, 1, "#e3ebf2"); }
    if (inner < 1) continue;
    p.rect(cx - inner - 2, y, (inner + 2) * 2, 1, TRIM);             // the white board
    if (inner < 3) continue;
    const w = inner - 1;
    p.rect(cx - w, y, w * 2, 1, wall);
    const row = Math.floor((y - top) / 5), inRow = (y - top) % 5;    // the scales
    for (let x = cx - w; x < cx + w; x++) {
      const k = (((x + (row % 2) * 4) % 8) + 8) % 8;
      if (inRow === 4 || (inRow === 3 && (k === 0 || k === 7))) p.px(x, y, shade(look.walls, inRow === 4 && k > 1 && k < 6 ? -0.2 : -0.1));
    }
    p.rect(cx - w, y, Math.min(5, w), 1, "rgba(40, 20, 50, 0.2)");   // the roof's shadow on it
    p.rect(cx + w - Math.min(8, w), y, Math.min(8, w), 1, "rgba(40, 20, 50, 0.16)");
    if (lace && inner % 6 < 3) { p.rect(cx - inner, y, 4, 1, TRIM); p.rect(cx + inner - 4, y, 4, 1, TRIM_DARK); }
  }
  for (const side of [-1, 1]) {                                       // the roof's feet
    const x = side < 0 ? cx - half - thick : cx + half - 2;
    p.rect(x, bottom, thick + 2, 3, shade(roof, -0.42));
    p.rect(x + 1, bottom + 3, thick, 2, TRIM);
  }
}

// A small round window, for the top of a gable
function drawRoundWindow(p, cx, cy, r) {
  p.ellipse(cx + 1, cy + 1, r + 2, r + 2, "rgba(40, 24, 48, 0.2)");
  p.ellipse(cx, cy, r + 2, r + 2, TRIM);
  p.ellipse(cx, cy, r, r, glassColor());
  p.ellipse(cx - 1, cy - 2, Math.max(1, r - 3), Math.max(1, r - 4), glassColor(true));
  p.rect(cx - 1, cy - r, 2, r * 2, TRIM);
  p.rect(cx - r, cy - 1, r * 2, 2, TRIM);
  addLight(cx - r, cy - r, r * 2, r * 2);
}

// A wooden box full of flowers under a window (x, y = its top-left). Leaves hang over the edge.
function drawFlowerBox(p, x, y, w, seasonId) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  p.rect(x + 2, y + 8, w - 2, 3, "rgba(40, 24, 48, 0.2)");             // its shadow on the wall
  p.rect(x, y, w, 8, "#8d5a35");
  p.rect(x, y, w, 2, "#b07a48");
  p.rect(x, y + 7, w, 1, "#5f3a20");
  for (let i = 10; i < w; i += 12) p.rect(x + i, y + 2, 1, 5, "#774a2a");
  for (let i = 0; i < w; i += 3) {
    const up = 3 + Math.floor(hash(x + i * 1.9) * 4), tone = shade(plant.leaf, (hash(x * 2 + i) - 0.5) * 0.4);
    p.rect(x + i, y - up, 3, up + 1, tone);
    if (hash(x + i * 3.7) > 0.6) p.rect(x + i, y + 1, 2, 2 + Math.floor(hash(i + x) * 4), shade(plant.leaf, -0.12));   // hanging over
    if (plant.flowers.length && hash(x * 3 + i * 2.3) > 0.28) {
      const color = plant.flowers[Math.floor(hash(x + i * 5.1) * plant.flowers.length)];
      p.rect(x + i, y - up - 1, 3, 2, color);
      p.px(x + i + 1, y - up + 1, shade(color, -0.25));
      p.px(x + i, y - up - 1, shade(color, 0.25));
    }
    if (plant.snow) p.rect(x + i, y - up, 3, 1, "#f4f8fb");
  }
}

// A tall window with a round top. inside = "books" (shelves), "curtains" or nothing
function drawArchedWindow(p, x, y, w, h, inside) {
  const r = Math.floor(w / 2), cx = x + r, night = lightsOn();
  const arch = (grow, color) => {
    const rr = r + grow;
    for (let dy = 0; dy < rr; dy++) {
      const half = Math.round(Math.sqrt(rr * rr - (rr - dy) * (rr - dy)));
      p.rect(cx - half, y + r - rr + dy, half * 2, 1, color);
    }
    p.rect(cx - rr, y + r, rr * 2, h - r + grow, color);
  };
  p.rect(x + w, y + r, 4, h - r + 2, "rgba(40, 24, 48, 0.16)");         // its shadow on the wall
  arch(4, shade(TRIM, -0.4));
  arch(3, TRIM);
  arch(0, glassColor());
  if (night) p.rect(x + 2, y + r, w - 4, h - r - 3, glassColor(true));
  else for (let i = 0; i < 4; i++) p.rect(x + 1, y + r - 2 + i, Math.max(1, w - 3 - i * 3), 1, glassColor(true));
  if (inside === "books") {                                             // the library: shelves of books
    const books = ["#b5452f", "#3f6f8f", "#d9a441", "#5e8a4a", "#7d5a94"];
    for (let sy = y + r + 2; sy + 8 < y + h; sy += 10) {
      for (let bx = x + 1; bx < x + w - 2; bx += 2) if (hash(bx * 1.7 + sy) > 0.18) {
        const tall = 5 + Math.floor(hash(bx + sy * 2) * 3);
        p.rect(bx, sy + 8 - tall, 2, tall, shade(books[Math.floor(hash(bx * 3 + sy) * 5)], night ? 0.1 : -0.1));
      }
      p.rect(x, sy + 8, w, 1, "#7a4b28");
    }
  }
  if (inside === "curtains") {
    const cloth = night ? "#f3c58e" : "#f2e2c4", cw = Math.max(3, Math.floor(w / 5));
    for (const bx of [x + 1, x + w - cw - 1]) { p.rect(bx, y + r - 2, cw, h - r + 1, cloth); p.rect(bx + 1, y + r, 1, h - r - 2, shade(cloth, -0.14)); }
  }
  p.rect(cx - 1, y, 2, h, TRIM);                                        // the bars
  p.rect(x, y + r, w, 2, TRIM);
  if (h > 34) p.rect(x, y + r + Math.floor((h - r) / 2), w, 1, TRIM);
  p.rect(x - 5, y + h, w + 10, 3, TRIM);                                // the sill
  p.rect(x - 5, y + h + 3, w + 10, 1, shade(TRIM, -0.35));
  addLight(x, y, w, h);
}

// Climbing roses (green in summer, orange in fall, snowy twigs in winter): from the ground up a wall.
// It goes up from (x, 226) to top, wandering by "sway" pixels; every few pixels, a cluster of leaves.
function drawClimber(p, x, top, sway, seasonId, seed) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  const total = 226 - top;
  for (let i = 0; i < total; i++) {
    const y = 226 - i, t = i / total;
    const at = Math.round(x + Math.sin(i / 13 + seed) * sway * (0.4 + t));
    p.rect(at, y, 2, 1, "#6b4a2f");
    if (i % 4) continue;
    const size = Math.max(2, Math.round((1 - t * 0.6) * 5));             // thick at the bottom, thin at the top
    for (let k = 0; k < 4; k++) {
      const lx = at - size + Math.floor(hash(seed + i * 1.3 + k * 7) * size * 2.4), ly = y - 2 + Math.floor(hash(seed + i * 2.1 + k * 3) * 5);
      const tone = shade(plant.leaf, (hash(seed + i + k * 5) - 0.45) * 0.5);
      p.rect(lx, ly, 4, 3, shade(tone, -0.2));
      p.rect(lx, ly, 3, 2, tone);
      if (plant.snow && hash(i + k * 9 + seed) > 0.6) p.rect(lx, ly - 1, 3, 1, "#f4f8fb");
    }
    if (plant.flowers.length && hash(seed * 2 + i * 0.7) > 0.45) {       // a rose
      const color = plant.flowers[Math.floor(hash(seed + i) * 2) % plant.flowers.length];
      const rx = at - 3 + Math.floor(hash(seed + i * 3) * 6);
      p.rect(rx, y - 1, 3, 3, color); p.px(rx, y - 1, shade(color, 0.3)); p.px(rx + 2, y + 1, shade(color, -0.3));
    }
  }
}

// A DORMER: a little gabled window standing on the roof
function drawYardDormer(p, part, look, snow) {
  const cx = part.x + part.w / 2, half = part.w / 2 - 6, eave = part.y + 20;
  p.rect(part.x + part.w - 4, eave + 4, 5, part.h - 22, "rgba(30, 15, 40, 0.25)");   // its shadow on the roof
  p.rect(cx - half, eave, half * 2, part.h - 20, shade(look.walls, 0.05));
  p.rect(cx - half, eave, 3, part.h - 20, TRIM);
  p.rect(cx + half - 3, eave, 3, part.h - 20, TRIM_DARK);
  drawGable(p, cx, part.y + 5, eave, half, look, snow);
  drawHouseWindow(p, cx - 10, eave + 4, 20, part.h - 28);               // sprites-yard.js
}

// A hanging basket of flowers (cx, y = where it hangs from)
function drawBasket(p, cx, y, seasonId) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  p.rect(cx, y, 1, 7, IRON);
  p.ellipse(cx, y + 11, 6, 5, shade(plant.leaf, -0.25));
  p.ellipse(cx - 1, y + 10, 5, 4, plant.leaf);
  p.rect(cx - 4, y + 14, 8, 3, "#8d5a35");
  for (let i = 0; i < 6; i++) {
    const fx = cx - 5 + Math.floor(hash(cx + i * 2.3) * 9), fy = y + 7 + Math.floor(hash(cx + i * 4.1) * 8);
    if (plant.flowers.length) p.rect(fx, fy, 2, 2, plant.flowers[i % plant.flowers.length]);
    else p.rect(fx, fy, 2, 1, "#f4f8fb");
  }
}

// THE PORCH over the door, on white columns. A villa has its own little gable on top;
// a mansion has a balcony there (drawBalcony), and double columns.
function drawYardPorch(p, look, grand, snow, seasonId) {
  const roof = roofBase(look);
  for (let i = 0; i < 10; i++) p.rect(276, 140 + i, 88, 1, `rgba(40, 20, 50, ${0.3 - i * 0.028})`);   // shade under its ceiling
  for (const x of grand ? [260, 270, 362, 372] : [270, 362]) {          // columns, rounded by light and shadow
    p.rect(x, 142, 8, 86, TRIM);
    p.rect(x, 142, 2, 86, "#ffffff");
    p.rect(x + 5, 142, 3, 86, TRIM_DARK);
    p.rect(x + 8, 146, 2, 80, "rgba(40, 24, 48, 0.16)");
    p.rect(x - 2, 142, 12, 4, "#e9e4d9");
    p.rect(x - 2, 223, 12, 5, "#e3ddd0");
  }
  const out = grand ? 5 : 0;
  p.rect(262 - out, 134, 116 + out * 2, 8, TRIM);                       // the beam
  p.rect(262 - out, 140, 116 + out * 2, 2, TRIM_DARK);
  for (let x = 266 - out; x < 376 + out; x += 6) p.rect(x, 136, 2, 3, TRIM_DARK);   // a carved row
  if (!grand) {
    drawGable(p, 320, 104, 133, 54, look, snow);
    drawRoundWindow(p, 320, 124, 5);
  }
  drawBasket(p, 285, 142, seasonId);
  drawBasket(p, 355, 142, seasonId);
}

// THE MANSION'S BALCONY, over the porch: a big gable with a glass door, flowers on the railing
function drawBalcony(p, look, snow, seasonId) {
  const x = 258, w = 124, wall = { y: 82, h: 54 };
  drawSiding(p, x, wall.y, w, wall.h, look.walls, look.siding);
  wallLight(p, x, wall.y, w, wall.h);
  p.rect(x, wall.y, 5, wall.h, TRIM);
  p.rect(x + w - 5, wall.y, 5, wall.h, "#e3ddd0");
  drawGable(p, 320, 30, 82, 62, look, snow, true);
  p.rect(x, 82, w, 2, TRIM);
  eaveShadow(p, x + 5, 84, w - 10);
  drawRoundWindow(p, 320, 62, 9);
  drawArchedWindow(p, 306, 90, 28, 44, "curtains");                     // the balcony's door
  drawArchedWindow(p, 274, 96, 14, 26);
  drawArchedWindow(p, 352, 96, 14, 26);
  // The railing, with flower boxes hanging on it
  p.rect(262, 114, 116, 3, "#ffffff"); p.rect(262, 117, 116, 1, TRIM_DARK);
  for (let bx = 264; bx < 376; bx += 5) { p.rect(bx, 118, 2, 16, TRIM); p.rect(bx - 1, 124, 4, 3, TRIM); p.px(bx + 1, 128, TRIM_DARK); }
  for (const post of [260, 317, 374]) { p.rect(post, 110, 6, 25, TRIM); p.rect(post - 1, 109, 8, 2, "#ffffff"); p.rect(post + 5, 111, 1, 23, TRIM_DARK); }
  drawFlowerBox(p, 270, 119, 42, seasonId);
  drawFlowerBox(p, 328, 119, 42, seasonId);
  if (lightsOn()) {                                                     // a string of little warm lights
    for (let i = 0; i <= 10; i++) {
      const lx = 264 + i * 11, ly = 102 + Math.round(Math.sin((i % 5) / 5 * Math.PI) * 5);
      p.rect(lx, ly, 2, 3, "#ffe9a8");
      if (i % 3 === 0) addLight(lx - 2, ly - 2, 6, 6);
    }
  }
}

// THE MANSION'S TOWER: round, with the library upstairs and the kitchen's big window below.
// What makes it look round: light on the left, dark to the right, and every band CURVES down.
function drawYardTower(p, part, look, snow, seasonId) {
  const { x, y, w, h } = part, r = w / 2, cx = x + r, base = roofBase(look);
  const curve = (nx, deep) => Math.round(deep * Math.sqrt(Math.max(0, 1 - nx * nx)));
  drawSiding(p, x, y, w, h, look.walls, look.siding);
  drawFoundation(p, x, w, look.walls);
  for (let i = 0; i < w; i++) {
    const nx = (i + 0.5 - r) / r, light = Math.cos(Math.asin(nx) + 0.55);   // 1 = facing the sun
    if (light < 0.97) p.rect(x + i, y, 1, h, `rgba(52, 26, 72, ${((1 - light) * 0.5).toFixed(3)})`);
    else p.rect(x + i, y, 1, h, "rgba(255, 250, 225, 0.16)");
    for (let k = 0; k < 8; k++) p.px(x + i, y + curve(nx, 6) + k, `rgba(40, 20, 50, ${0.3 - k * 0.035})`);   // the roof's shadow
    for (const [band, tall] of [[134, 5], [212, 3]]) {                   // white bands around it
      const by = band + curve(nx, 4);
      p.rect(x + i, by, 1, tall, shade(TRIM, -(1 - Math.max(0, light)) * 0.35));
      p.rect(x + i, by + tall, 1, 2, "rgba(40, 20, 50, 0.2)");
    }
  }
  // Upstairs: three tall windows (the side ones look narrower: the wall turns away)
  drawArchedWindow(p, x + 9, 84, 8, 34, "books");
  drawArchedWindow(p, x + w - 17, 84, 8, 34, "books");
  drawArchedWindow(p, cx - 12, 80, 24, 40, "books");
  drawFlowerBox(p, cx - 18, 124, 36, seasonId);
  // Downstairs: the kitchen
  drawArchedWindow(p, x + 9, 156, 8, 36);
  drawArchedWindow(p, x + w - 17, 156, 8, 36);
  drawArchedWindow(p, cx - 13, 152, 26, 42, "curtains");
  drawFlowerBox(p, cx - 19, 198, 38, seasonId);

  // The pointed roof: it opens like a bell at the bottom, its rows of shingles curve around it
  const top = 12, bottom = y + 2, wide = r + 9;
  for (let k = -wide; k <= wide; k++) {
    const nx = k / wide, light = Math.cos(Math.asin(Math.max(-1, Math.min(1, nx))) + 0.55), low = curve(nx, 6);
    for (let yy = top; yy <= bottom + low; yy++) {
      const t = (yy - top) / (bottom - top + 6), half = wide * Math.pow(Math.min(1, t), 1.25);
      if (Math.abs(k) > half) continue;
      const inside = half ? k / half : 0, row = yy - curve(inside, 5 * t);
      const course = Math.floor(row / 6), inRow = ((row % 6) + 6) % 6;
      let tone = 0.16 - (1 - Math.cos(Math.asin(Math.max(-1, Math.min(1, inside))) + 0.55)) * 0.42;
      tone += (hash(course * 9.1 + Math.floor((k + (course % 2) * 5) / 9)) - 0.5) * 0.12;
      if (inRow === 5) tone -= 0.22;
      else if (inRow === 0) tone += 0.08;
      let color = shade(base, Math.max(-0.6, tone));
      if (snow && (t < 0.3 || (inRow < 2 && hash(course + Math.floor(k / 7)) > 0.45))) color = inside < 0.3 ? "#f4f8fb" : "#d5e0ea";
      p.px(cx + k, yy, color);
    }
    p.rect(cx + k, bottom + low + 1, 1, 2, shade(base, -0.5));
    p.rect(cx + k, bottom + low + 3, 1, 2, shade(TRIM, -(1 - Math.max(0, light)) * 0.35));
  }
  // A tiny window in the roof, and a little flag in the door's color
  drawRoundWindow(p, cx - 1, 50, 5);
  p.rect(cx - 1, 0, 1, 13, IRON);
  p.ellipse(cx - 1, 13, 2, 2, "#e8b93a");
  for (let i = 0; i < 12; i++) p.rect(cx + i, 1 + Math.floor(i / 4), 1, Math.max(1, 7 - Math.floor(i / 2)), shade(look.door, i % 5 === 4 ? -0.15 : 0.12));
}

// THE MANSION'S GARDEN along the front: low clipped hedges with flowers in front of them
function drawFrontGarden(p, spans, seasonId) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  for (const [x1, x2] of spans) {
    p.rect(x1 - 2, 237, x2 - x1 + 4, 5, "rgba(30, 45, 20, 0.25)");
    for (let x = x1; x < x2; x++) {                                     // the hedge
      const top = 225 + (x % 14 < 2 ? 1 : 0);
      p.rect(x, top, 1, 12, shade(plant.leaf, -0.18 + (hash(x * 1.3) - 0.5) * 0.14));
      p.rect(x, top, 1, 3, shade(plant.leaf, plant.snow ? 0 : 0.16 + (hash(x) - 0.5) * 0.16));
      p.px(x, top + 5 + Math.floor(hash(x * 2.7) * 5), shade(plant.leaf, 0.14));
      if (plant.snow) p.rect(x, top - 1, 1, 2, "#f4f8fb");
    }
    for (let x = x1; x < x2 - 3 && plant.flowers.length; x += 3) {      // flowers growing in front, in groups
      const group = Math.floor(x / 13), y = 233 + Math.floor(hash(x * 4.3) * 6);
      p.rect(x, y + 1, 2, 240 - y, shade(plant.leaf, (hash(x * 1.9) - 0.4) * 0.4));
      if (hash(x * 3.1) < 0.3) continue;
      const color = plant.flowers[Math.floor(hash(group * 7.7) * plant.flowers.length)];
      p.rect(x, y, 3, 2, color);
      p.px(x, y, shade(color, 0.3)); p.px(x + 1, y + 1, shade(color, -0.25));
    }
  }
}

// Little lanterns along the garden path: at night they light the way home
function drawPathLights(p) {
  for (const [x, y] of [[286, 252], [350, 258], [284, 284], [352, 290]]) {
    p.rect(x, y, 2, 13, IRON);
    p.rect(x - 2, y - 7, 6, 8, IRON);
    p.rect(x - 1, y - 6, 4, 5, lightsOn() ? "#ffe9a8" : "#f3e3b5");
    p.rect(x - 3, y - 9, 8, 2, IRON);
    p.ellipse(x + 2, y + 13, 5, 1, "rgba(30, 45, 20, 0.25)");
    addLight(x - 4, y - 8, 10, 10);
  }
}
