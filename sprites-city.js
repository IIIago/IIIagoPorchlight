// =========================================================
// CITY SPRITES (pixel art)
// The city seen from above: a grid of blocks with roads between them.
// Each block (a "cell", 90 × 78 pixels) holds ONE thing:
// a building, a neighborhood, an empty plot or a future expansion.
// city-map.js decides what goes where.
// =========================================================

// The grid: 6 columns × 4 rows of cells, with roads in between
const CITY_GRID = { cols: 6, rows: 4, x0: 10, y0: 36, cellW: 90, cellH: 78, stepX: 104, stepY: 90 };

// A cell's box in world pixels, from its id: "r1c2" = row 1, column 2
function cellBox(cellId) {
  const match = /^r(\d)c(\d)$/.exec(cellId);
  if (!match) return null;
  const r = Number(match[1]), c = Number(match[2]);
  if (r >= CITY_GRID.rows || c >= CITY_GRID.cols) return null;
  return { x: CITY_GRID.x0 + c * CITY_GRID.stepX, y: CITY_GRID.y0 + r * CITY_GRID.stepY, w: CITY_GRID.cellW, h: CITY_GRID.cellH };
}

// Every cell id: ["r0c0", "r0c1", ...]
function allCells() {
  const cells = [];
  for (let r = 0; r < CITY_GRID.rows; r++) for (let c = 0; c < CITY_GRID.cols; c++) cells.push("r" + r + "c" + c);
  return cells;
}

// ---------------------------------------------------------
// The background: roads with grain and lane marks, stone sidewalks with lit curbs around every
// block, and a row of trees at the top. (Art pass 4: the blocks themselves are pictures at double
// detail, sprites-city-buildings.js, so only the roads and sidewalks show from here.)
// ---------------------------------------------------------
function drawCityPicture(weather, seasonId = "summer") {
  const dark = weather === "rainy";
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;   // sprites-yard.js
  return cachedPicture("city3|" + weather + "|" + seasonId, WORLD.width, WORLD.height, (p) => {
    const asphalt = dark ? "#414148" : "#4b4b53";
    const tones = [shade(asphalt, -0.12), shade(asphalt, -0.05), asphalt, shade(asphalt, 0.07)];
    p.field(0, 0, 640, 400, (x, y) => {
      const t = 1.4 + valueNoise(x, y, 14, 3) * 1.4 + (BAYER4[y & 3][x & 3] / 16 - 0.5) * 0.8 + (hash(x * 1.7 + y * 3.3) > 0.93 ? 1 : 0);
      return tones[Math.max(0, Math.min(3, Math.floor(t)))];
    });
    const G = CITY_GRID;
    for (let r = 1; r < G.rows; r++) {                                 // worn lane marks, between the corners
      const y = G.y0 + r * G.stepY - 6;
      for (let c = 0; c < G.cols; c++) for (let x = G.x0 + c * G.stepX + 6; x < G.x0 + c * G.stepX + G.cellW - 6; x += 10) {
        for (let k = 0; k < 5; k++) if (hash(x * 3 + k + y) > 0.08) p.px(x + k, y, "#dcd8cc");
      }
    }
    for (let c = 1; c < G.cols; c++) {
      const x = G.x0 + c * G.stepX - 7;
      for (let r = 0; r < G.rows; r++) for (let y = G.y0 + r * G.stepY + 6; y < G.y0 + r * G.stepY + G.cellH - 6; y += 10) {
        for (let k = 0; k < 5; k++) if (hash(y * 3 + k + x) > 0.08) p.px(x, y + k, "#dcd8cc");
      }
    }
    // Every block: a stone sidewalk, its lit curb, the curb's face and shadow on the road
    for (const cell of allCells()) {
      const b = cellBox(cell), x = b.x - 3, y = b.y - 3, w = b.w + 6, h = b.h + 6;
      mapSidewalk(p, x, y, w, h, b.x + b.y);                          // sprites-map-kit.js
      p.rect(x, y, w, 1, "#eeeae2"); p.rect(x, y, 1, h, "#eeeae2");     // lit on the top and left
      p.rect(x, y + h, w + 1, 1, "#8f897d"); p.rect(x + w, y, 1, h + 1, "#8f897d");   // the curb's face
      p.rect(x + 1, y + h + 1, w + 1, 1, "rgba(15, 10, 25, 0.3)"); p.rect(x + w + 1, y + 1, 1, h + 1, "rgba(15, 10, 25, 0.22)");
      p.rect(b.x, b.y, b.w, b.h, season.lawn);
    }
    // Manholes at some crossings, and street lamps at some corners (warm heads)
    for (let r = 1; r < G.rows; r++) for (let c = 1; c < G.cols; c++) {
      const x = G.x0 + c * G.stepX - 7, y = G.y0 + r * G.stepY - 6;
      if (hash(r * 5 + c * 11) > 0.5) { p.ellipse(x, y, 3, 1, "#38383e"); p.rect(x - 2, y, 5, 1, "#5a5a62"); }
    }
    for (let r = 0; r <= G.rows; r++) for (let c = 0; c <= G.cols; c++) {
      const x = G.x0 + c * G.stepX - 3, y = G.y0 + r * G.stepY - 3;
      if (y < 30 || y > 395 || hash(r * 7 + c * 3) < 0.35) continue;
      p.rect(x, y - 10, 1, 10, "#3d3d45");
      p.rect(x - 1, y - 12, 3, 2, "#2e2e35");
      p.px(x, y - 10, "#ffe08a");
      p.rect(x - 1, y, 3, 1, "rgba(20, 15, 30, 0.3)");
    }
    // The top edge (under the HUD): a lawn with two rows of leafy trees
    mapGrass(p, 0, 0, 640, 28, dark ? shade(season.lawn, -0.08) : season.lawn, 7);
    p.rect(0, 28, 640, 1, "#9a9488");
    for (const [row, ground] of [[0, 14], [1, 27]]) {
      for (let x = 6 + row * 13; x < 650; x += 26) {
        const seed = x * 0.37 + row * 5;
        mapTree(p, x + Math.round((hash(seed) - 0.5) * 6), ground, 9 + Math.floor(hash(seed * 1.7) * 3), shade(season.trees[Math.round(x / 26) % 2], row ? 0 : -0.1), season.snow, seed);
      }
    }
  });
}

// Pixel letters 3 × 5 for signs: "1" = a pixel
const TINY_FONT = {
  F: ["111", "100", "110", "100", "100"],
  R: ["110", "101", "110", "101", "101"],
  E: ["111", "100", "110", "100", "111"],
  H: ["101", "101", "111", "101", "101"],
  S: ["111", "100", "111", "001", "111"],
  O: ["111", "101", "101", "101", "111"],
  N: ["101", "111", "111", "111", "101"],
  T: ["111", "010", "010", "010", "010"],
  L: ["100", "100", "100", "100", "111"],
  "$": ["111", "110", "111", "011", "111"],
  "+": ["000", "010", "111", "010", "000"],
};
function tinyText(p, text, x, y, color) {
  [...text].forEach((ch, i) => {
    const rows = TINY_FONT[ch];
    if (!rows) return;
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < 3; rx++) if (row[rx] === "1") p.px(x + i * 4 + rx, y + ry, color);
    });
  });
}

// The 16 buildings are in sprites-city-buildings.js (double detail, art pass 4).

// An EMPTY PLOT: a little green space, different on every plot, until the mayor builds there.
// A small wooden sign with a "+" in the corner says "you can build here". Double detail (art pass 4).
//   variant 0 a meadow with two trees, 1 a pond with reeds and a duck, 2 a grove, 3 a bench under a big tree
function emptyPlotPicture(variant = 0, seasonId = "summer") {
  return cachedPicture("plot3|" + variant + "|" + seasonId, CB_W, CB_H, (p) => {
    const s = cbSeason(seasonId);                                    // sprites-city-buildings.js
    cbShadows = [];
    let extra = () => {};
    if (variant === 0) {
      cbTree(p, s, 44, 66, 16, 1); cbTree(p, s, 130, 86, 18, 2);
      for (const [bx, by] of [[70, 40], [74, 38], [104, 120]]) { p.px(bx, by, "#fff4dc"); p.px(bx + 2, by, "#fff4dc"); p.px(bx + 1, by + 1, "#3d3d45"); }   // butterflies
      extra = () => { for (let i = 0; i < 8; i++) { const sx = 22 + i * 15, sy = 128 - (i % 2) * 5; p.ellipse(sx, sy, 5, 3, "#bdb5a6"); p.ellipse(sx - 1, sy - 1, 4, 2, "#d8d1c3"); } };
    } else if (variant === 1) {
      const water = s.snow ? "#cfe3ee" : "#5f9fc8";
      extra = () => {
        p.ellipse(84, 84, 58, 32, "#8fae7a"); p.ellipse(84, 84, 55, 29, shade(water, -0.15));
        p.ellipse(84, 85, 52, 26, water); p.ellipse(76, 78, 34, 14, s.snow ? "#e2eff6" : "#7fb8de");
        for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; p.ellipse(84 + Math.round(Math.cos(a) * 56), 84 + Math.round(Math.sin(a) * 30), 3, 2, "#b9b2a4"); }
        if (!s.snow) {
          for (const [rx, ry, rw] of [[56, 74, 10], [96, 96, 12], [70, 104, 8]]) p.rect(rx, ry, rw, 1, "#d8eefa");
          for (const [lx, ly] of [[110, 74], [118, 82], [52, 96]]) { p.ellipse(lx, ly, 5, 3, "#4f8a3c"); p.ellipse(lx - 1, ly - 1, 4, 2, "#6aa84f"); p.rect(lx, ly - 2, 3, 2, water); }
          p.rect(117, 80, 2, 2, "#f7b6c8"); p.px(118, 79, "#ffffff");
        }
      };
      for (const rx of [28, 31, 34, 37, 134, 137, 140]) {                   // cattails
        const h = 14 + Math.floor(hash(rx) * 6);
        p.rect(rx, 96 - h, 1, h, "#5a7f36"); p.rect(rx, 96 - h - 1, 2, 5, "#8a5a33"); p.px(rx + 1, 96 - h + 2, "#5a7f36");
      }
      if (!s.snow) { p.rect(70, 86, 8, 4, "#f8f6f0"); p.rect(75, 82, 4, 4, "#3f8a4a"); p.px(79, 84, "#f2a93b"); p.px(76, 83, "#1d1d1d"); }   // a duck
      cbTree(p, s, 156, 44, 14, 3); cbTree(p, s, 18, 40, 11, 4);
    } else if (variant === 2) {
      for (const [tx, ground, r, seed] of [[34, 52, 14, 5], [92, 44, 17, 6], [148, 58, 14, 7], [58, 110, 16, 8], [126, 120, 16, 9]]) cbTree(p, s, tx, ground, r, seed);
      p.rect(14, 136, 26, 7, "#7d5532"); p.rect(14, 136, 26, 2, "#9a6b3f"); p.ellipse(14, 139, 2, 3, "#c9a26f");   // a fallen log
      if (!s.snow) for (const [mx, my] of [[44, 140], [90, 132], [98, 136]]) { p.rect(mx, my - 2, 1, 3, "#f4ead2"); p.rect(mx - 2, my - 4, 5, 2, "#d63a2f"); p.px(mx - 1, my - 4, "#ffffff"); }   // mushrooms
    } else {
      extra = () => cbPaving(p, 0, 118, 180, 12, "#d8d0c0", 6, 3);
      cbTree(p, s, 90, 104, 26, 10);
      cbBench(p, 56, 128); cbBench(p, 106, 128, "#8a5a33");
      cbLamp(p, 140, 130);
      cbCat(p, 30, 112, "#e09a4a");
      cbPerson(p, 62, 124, "#9b5de5", 3);                                       // someone reading in the shade
      p.rect(61, 116, 3, 2, "#f4f1ea");
    }
    p.rect(158, 128, 3, 22, "#6d4c33");                                        // the "you can build here" sign
    cbBoard(p, 146, 114, 27, 17, "#c08850", "#7d5532");
    p.rect(158, 117, 3, 11, "#fff4dc"); p.rect(154, 121, 11, 3, "#fff4dc");
    cbFinish(p, () => { cbLawn(p, s, 30 + variant, 70); extra(); });
  });
}

// A future neighborhood: a farm with a red barn, a field in rows, hay bales and a fence
function expansionPicture(seasonId = "summer") {
  return cachedPicture("expansion3|" + seasonId, CB_W, CB_H, (p) => {
    const s = cbSeason(seasonId), crop = { spring: ["#8fcf6a", "#6aa84f"], summer: ["#4f9a3a", "#e63946"], fall: ["#e0b040", "#c98a1a"] }[seasonId];
    cbShadows = [];
    cbHouseWall(p, 130, 24, 42, 26, "#b5432f", "siding", "#6e3a30");           // the barn
    drawRoof(p, 151, 8, 25, 4, 25, "#6d6d73");
    p.rect(144, 32, 14, 18, "#8a2f25");
    for (let i = 0; i < 14; i++) { p.px(144 + i, 32 + Math.round(i * 18 / 14), "#f4ead2"); p.px(157 - i, 32 + Math.round(i * 18 / 14), "#f4ead2"); }
    p.rect(144, 32, 14, 1, "#f4ead2"); p.rect(144, 32, 1, 18, "#f4ead2"); p.rect(157, 32, 1, 18, "#f4ead2");
    p.rect(148, 16, 6, 6, "#f4ead2"); p.rect(149, 17, 4, 4, "#2b2226");
    for (const [hx, hy] of [[112, 44], [122, 48]]) {                         // hay bales
      p.ellipse(hx, hy, 7, 6, "#c9a23f"); p.ellipse(hx, hy, 6, 5, "#e8c45a");
      p.ellipse(hx, hy, 3, 2, "#c9a23f"); p.px(hx - 2, hy - 3, "#f6dd8a");
    }
    p.rect(34, 26, 1, 22, "#6d4c33"); p.rect(28, 32, 13, 2, "#6d4c33");          // a scarecrow
    p.rect(31, 34, 7, 8, "#c0392b"); p.rect(31, 36, 7, 1, "#8a2a20");
    p.ellipse(34, 28, 3, 3, "#f2c94c"); p.rect(30, 24, 9, 2, "#6d4c33"); p.rect(32, 21, 5, 3, "#6d4c33");
    for (const fy of [16, 152]) {                                             // the fences
      for (let x = 2; x < 180; x += 11) { p.rect(x, fy - 9, 3, 10, "#a8774a"); p.px(x, fy - 9, "#c9945e"); }
      p.rect(0, fy - 7, 180, 2, "#c08850"); p.rect(0, fy - 3, 180, 2, "#c08850");
      p.rect(0, fy - 7, 180, 1, "#d9a066"); p.rect(0, fy - 3, 180, 1, "#d9a066");
    }
    p.rect(22, 116, 3, 22, "#6d4c33");                                         // the sign: a little house and a "+"
    cbBoard(p, 8, 104, 32, 18, "#f4ead2", "#7d5532");
    for (let i = 0; i < 5; i++) p.rect(17 - i, 108 + i, 1 + i * 2, 1, "#c0604a");
    p.rect(13, 113, 9, 6, "#e9c46a"); p.rect(16, 115, 3, 4, "#8b5a3c");
    p.rect(30, 109, 2, 8, "#52b788"); p.rect(27, 112, 8, 2, "#52b788");
    cbFinish(p, () => {
      cbLawn(p, s, 40, 30);
      const soil = ["#7d5d38", "#8f6c44", "#a07c52"];
      p.field(46, 58, 128, 86, (x, y) => {
        const row = (y - 58) % 8;
        if (s.snow) return row < 2 ? (valueNoise(x, y, 5, 3) > 0.6 ? "#8f6c44" : "#c9d6df") : valueNoise(x, y, 9, 4) > 0.5 ? "#f4f8fb" : "#e4edf3";   // snow in soft rows
        return soil[row < 2 ? 0 : row === 2 ? 2 : Math.min(2, Math.floor(1 + valueNoise(x, y, 6, 2) * 1.6))];
      });
      if (crop) for (let y = 61; y < 144; y += 8) for (let x = 48 + ((y >> 3) % 2) * 3; x < 172; x += 6) {
        p.rect(x, y - 2, 1, 3, crop[0]); p.px(x - 1, y - 1, crop[0]); p.px(x + 1, y - 2, shade(crop[0], 0.2));
        if (seasonId === "summer" && hash(x * 3.1 + y) > 0.7) p.px(x + 1, y, crop[1]);
        if (seasonId === "fall") p.px(x, y - 3, crop[1]);
      }
    });
  });
}

// One little house on a city block (2x detail): siding walls, a shingled roof in the owner's colors,
// a chimney, windows, the door, flowers, and wings or a tower when the house is bigger
function blockHouse(p, x, ground, house, s) {
  const c = house.colors, level = house.houseLevel || 1, wl = x + 6, ww = 24, top = ground - 18;
  const wing = (wx) => { cbWall(p, wx, ground - 12, 6, 12, shade(c.walls, -0.08), "siding", wx); p.rect(wx - 1, ground - 14, 8, 2, c.roof); p.rect(wx - 1, ground - 14, 8, 1, shade(c.roof, 0.2)); };
  if (level >= 2) wing(x + 30);
  if (level >= 3) wing(x);
  if (level >= 5) {
    cbWall(p, wl + 1, top - 14, 6, 14, c.walls, "siding", x);
    for (let i = 0; i < 6; i++) p.rect(wl + 4 - Math.ceil(i / 1.5), top - 20 + i, 1 + Math.ceil(i / 1.5) * 2, 1, i % 3 === 2 ? shade(c.roof, -0.25) : c.roof);
  }
  p.rect(wl + 17, top - 13, 4, 9, "#a65a3c"); p.rect(wl + 16, top - 14, 6, 2, "#7d4029");   // the chimney
  cbWall(p, wl, top, ww, 18, c.walls, "siding", x);
  for (let i = 0; i < 13; i++) {                                               // the roof
    const half = Math.round(1 + i * 1.25), y = top - 13 + i, course = Math.floor(i / 3);
    for (let k = -half; k < half; k++) {
      let col = k < 0 ? shade(c.roof, 0.12) : shade(c.roof, -0.1);
      if (i % 3 === 2) col = shade(c.roof, -0.3);
      else if ((k + 40 + (course % 2) * 2) % 4 === 0) col = shade(col, -0.14);
      p.px(wl + 12 + k, y, col);
    }
  }
  p.rect(wl, top, ww, 2, "rgba(30, 20, 40, 0.25)");
  cbWindow(p, wl + 3, top + 5, 5, 5, { cross: false });
  cbWindow(p, wl + 17, top + 5, 5, 5, { cross: false });
  p.rect(wl + 10, ground - 10, 5, 10, c.door); p.rect(wl + 10, ground - 10, 5, 1, shade(c.door, 0.25));
  p.px(wl + 13, ground - 5, "#ffd76a");
  p.rect(wl, ground - 2, ww, 2, shade(c.walls, -0.3));
  const flowers = s.plant.flowers;
  for (let k = 0; k < 4 && flowers.length; k++) { p.px(wl + 2 + k * 2, ground - 1, flowers[k % flowers.length]); p.px(wl + 16 + k * 2, ground - 1, flowers[(k + 1) % flowers.length]); }
  cbShadows.push([wl + ww, top + 2, 4, 16], [wl + 3, ground, ww, 2]);
}

// A whole neighborhood as a city block: 10 little houses (or free lots) on both sides of a street,
// in each owner's colors, with trees behind and picket fences. houses = housesIn(...)
function cityNeighborhoodPicture(houses, seasonId = "summer") {
  const key = "nhblock3|" + seasonId + "|" + houses.map((h) => h.lot + h.colors.roof + h.colors.walls + h.colors.door + (h.houseLevel || 1)).join(",");
  return cachedPicture(key, CB_W, CB_H, (p) => {
    const s = cbSeason(seasonId), free = [];
    cbShadows = [];
    for (const [row, ground] of [[0, 28], [1, 122]]) for (let k = 0; k <= 5; k++) cbTree(p, s, k * 36 + (k ? 0 : 3) - (k === 5 ? 3 : 0), ground, 8, k + row * 7);
    for (let lot = 0; lot < 10; lot++) {
      const x = (lot % 5) * 36, ground = lot < 5 ? 54 : 148;
      const house = houses.find((h) => h.lot === lot);
      if (house) blockHouse(p, x, ground, house, s);
      else {
        free.push([x, ground]);
        for (const sx of [x + 5, x + 30]) p.rect(sx, ground - 6, 1, 5, "#8a5a33");
        p.rect(x + 17, ground - 16, 2, 12, "#6d4c33");
        cbBoard(p, x + 11, ground - 22, 14, 9, "#c08850", "#7d5532");
        p.rect(x + 17, ground - 20, 2, 5, "#fff4dc"); p.rect(x + 15, ground - 18, 6, 1, "#fff4dc");
      }
      const fy = ground + 3;                                                   // a picket fence (a gap at the gate)
      for (let fx = x + 1; fx < x + 35; fx += 3) if (fx < x + 15 || fx > x + 21) { p.rect(fx, fy - 4, 1, 4, "#fbf8f2"); p.px(fx, fy - 5, "#fbf8f2"); }
      p.rect(x + 1, fy - 3, 14, 1, "#e6e0d4"); p.rect(x + 22, fy - 3, 13, 1, "#e6e0d4");
    }
    cbFinish(p, () => {
      cbLawn(p, s, 50, 30);
      for (const [x, ground] of free) p.field(x + 4, ground - 14, 28, 14, (px, py) => (hash(px * 3.1 + py * 7.3) > 0.85 ? "#8f7551" : (px + py) % 5 ? "#ad9069" : "#a08460"));
      for (let lot = 0; lot < 5; lot++) cbPaving(p, lot * 36 + 16, 54, 6, 6, "#d6cfc2", 3, lot);   // little paths to the sidewalk
      mapSidewalk(p, 0, 60, 180, 6, 60);
      p.rect(0, 66, 180, 1, "#eeeae2"); p.rect(0, 67, 180, 2, "#9a9488");
      const asphalt = "#4b4b53", tones = [shade(asphalt, -0.1), asphalt, shade(asphalt, 0.07)];
      p.field(0, 69, 180, 20, (x, y) => tones[Math.max(0, Math.min(2, Math.floor(1 + (valueNoise(x, y, 10, 5) - 0.5) * 1.6 + (BAYER4[y & 3][x & 3] / 16 - 0.5) * 0.7 + (hash(x * 1.7 + y * 3.3) > 0.93 ? 1 : 0))))]);
      p.rect(0, 69, 180, 1, "rgba(15, 10, 25, 0.35)");
      for (let x = 4; x < 180; x += 16) for (let k = 0; k < 8; k++) if (hash(x * 3 + k) > 0.08) p.px(x + k, 78, "#e8e4d8");
      p.rect(0, 89, 180, 1, "#eeeae2");
      mapSidewalk(p, 0, 90, 180, 6, 90);
    });
  });
}

// A free lot on the neighborhood map (88 × 96): dirt and a "FREE" sign
const FREE_LOT_W = 88;   // (a mini house is wider: room for wings, house-look.js)
function freeLotPicture() {
  return cachedPicture("freelot4", FREE_LOT_W, MINI_HOUSE.h, (p) => {
    // Bare, textured dirt where a house can go, with grass coming back at the edges (art pass 4)
    const dirt = ["#8f7551", "#a08460", "#ad9069", "#b99c74"];
    p.field(6, 40, 76, 36, (x, y) => {
      const edge = Math.min(x - 6, 81 - x, y - 40, 75 - y);
      const n = valueNoise(x, y, 7, 9);
      if (edge < 3 && n < 0.55) return null;                           // ragged edges: the lawn shows
      const t = 1.4 + (n - 0.5) * 2.4 + (BAYER4[y & 3][x & 3] / 16 - 0.5) + (hash(x * 3.1 + y * 7.3) > 0.9 ? -1 : 0);
      return dirt[Math.max(0, Math.min(3, Math.floor(t)))];
    });
    for (let i = 0; i < 9; i++) {                                       // weeds
      const x = 10 + Math.floor(hash(i * 6.6) * 66), y = 46 + Math.floor(hash(i * 1.3) * 26);
      p.rect(x, y - 2, 1, 3, "#5f7f30"); p.rect(x + 2, y - 3, 1, 4, "#7a9a3c"); p.px(x + 1, y - 1, "#5f7f30");
    }
    for (const [x, y] of [[8, 42], [79, 42], [8, 73], [79, 73]]) { p.rect(x, y - 4, 2, 5, "#8a5a33"); p.px(x, y - 4, "#c08850"); }   // stakes
    for (let x = 9; x < 80; x += 2) { p.px(x, 39, "#e8dcc0"); p.px(x, 70, "#e8dcc0"); }   // and the string
    p.rect(42, 38, 3, 26, "#6d4c33"); p.rect(44, 38, 1, 26, "#4f3524");   // the sign post
    p.rect(27, 24, 34, 15, "#a8723f");
    p.rect(28, 25, 32, 13, "#c08850");
    p.rect(28, 25, 32, 1, "#d9a066");
    p.rect(28, 37, 32, 1, "#8a5a33");
    tinyText(p, "FREE", 37, 29, "#fff4dc");
    for (let y = 78; y < 96; y += 5) { p.rect(41, y, 6, 2, "#d6cfc2"); p.rect(41, y + 2, 6, 1, "#aaa397"); }   // the old path
    p.outline(-0.45);
    p.rect(30, 39, 34, 2, "rgba(30, 40, 20, 0.2)");                     // the sign's shadow
  });
}

// Tiny cars for the city roads, at double detail (shown at 12 × 6 sideways, 6 × 12 up/down)
function cityCarPicture(color, vertical, up = false) {
  if (!vertical) return cachedPicture("citycar2|" + color, 24, 12, (p) => drawSideCar(p, 24, 12, color));   // sprites-neighborhood.js
  return cachedPicture("citycar2v|" + color + "|" + up, 12, 24, (p) => {         // seen from above (the front is where it drives)
    const r = (x, y, w, h, c) => p.rect(x, up ? 24 - y - h : y, w, h, c);         // driving up: the same car, turned around
    r(1, 2, 10, 20, color); r(2, 1, 8, 22, color);
    r(1, 2, 2, 20, shade(color, 0.25)); r(9, 2, 2, 20, shade(color, -0.25));
    r(2, 15, 8, 4, "#7fb6d4"); r(2, 15, 8, 1, "#c9e8f5");                          // the windshield (front)
    r(2, 4, 8, 3, "#7fb6d4");                                                         // the back window
    r(3, 8, 6, 6, shade(color, 0.12));                                                // the roof
    r(2, 22, 2, 1, "#fff2b0"); r(8, 22, 2, 1, "#fff2b0"); r(2, 1, 2, 1, "#e63946"); r(8, 1, 2, 1, "#e63946");
    p.outline(-0.5);
  });
}
