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
// The background: roads, stone sidewalks around every block, grass with wildflowers
// (cozy art pass 3, 2026-12-18: it was flat grey and green, and didn't match the rest of the game)
// ---------------------------------------------------------

// A round tree seen from above-front, lit from the upper left (also used inside the plots)
function cityTree(p, x, y, r, green, snow) {
  p.ellipse(x + 2, y + r + 1, r, Math.max(2, Math.round(r / 3)), "rgba(40, 30, 20, 0.22)");   // its shadow
  p.rect(x - 1, y, 2, r, "#6d4c33");
  p.ellipse(x + 1, y + 1, r, r - 1, shade(green, -0.32));
  p.ellipse(x, y, r, r - 1, green);
  p.ellipse(x - Math.ceil(r / 4), y - Math.ceil(r / 4), Math.max(1, r - 3), Math.max(1, r - 4), shade(green, 0.13));
  p.ellipse(x - Math.ceil(r / 3), y - Math.ceil(r / 3), Math.max(1, Math.floor(r / 3)), Math.max(1, Math.floor(r / 3)), shade(green, 0.25));
  if (snow) p.ellipse(x - 1, y - r + 2, r - 2, 2, "#f4f8fb");
}

function drawCityPicture(weather, seasonId = "summer") {
  const dark = weather === "rainy";
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;   // sprites-yard.js
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;   // house-look.js
  return cachedPicture("city2|" + weather + "|" + seasonId, WORLD.width, WORLD.height, (p) => {
    // Asphalt with grain, and worn lane marks in the middle of each road
    const asphalt = dark ? "#44444b" : "#4d4d55";
    p.rect(0, 0, 640, 400, asphalt);
    for (let i = 0; i < 900; i++) p.px(Math.floor(hash(i * 1.9) * 640), Math.floor(hash(i * 3.7) * 400), hash(i * 7.3) > 0.5 ? shade(asphalt, 0.12) : shade(asphalt, -0.12));
    for (let r = 0; r <= CITY_GRID.rows; r++) {
      const y = CITY_GRID.y0 + r * CITY_GRID.stepY - 7;
      for (let x = 0; x < 640; x += 16) for (let k = 0; k < 8; k++) if (hash(x * 3 + k + y) > 0.08) p.px(x + k, y, "#dcd8cc");
    }
    for (let c = 0; c <= CITY_GRID.cols; c++) {
      const x = CITY_GRID.x0 + c * CITY_GRID.stepX - 7;
      for (let y = 30; y < 400; y += 16) for (let k = 0; k < 8; k++) if (hash(y * 3 + k + x) > 0.08) p.px(x, y + k, "#dcd8cc");
    }

    // Far trees at the top (under the HUD): two rows of round crowns
    p.rect(0, 0, 640, 26, dark ? shade(season.lawn, -0.1) : season.lawn);
    for (const [row, top, tone] of [[0, 8, -0.14], [1, 16, 0]]) {
      for (let x = -10 + row * 11; x < 660; x += 22) {
        const green = shade(season.trees[Math.abs(Math.round(x / 22)) % 2], tone - (dark ? 0.12 : 0));
        const y = top - Math.floor(hash(x + row * 3) * 5), r = 11 + Math.floor(hash(x * 1.7 + row) * 3);
        p.ellipse(x + 2, y + 2, r, r - 2, shade(green, -0.3));
        p.ellipse(x, y, r, r - 2, green);
        p.ellipse(x - 3, y - 3, r - 5, r - 6, shade(green, 0.13));
        if (season.snow) p.ellipse(x - 2, y - r + 4, r - 4, 2, "#f4f8fb");
      }
    }

    // Each block: a stone sidewalk with a curb and its shadow, then grass with flowers
    const grass = dark ? shade(season.lawn, -0.08) : season.lawn;
    for (const cell of allCells()) {
      const b = cellBox(cell);
      p.rect(b.x - 4, b.y - 4, b.w + 8, b.h + 8, "#d3cdc1");
      for (let x = b.x - 4; x < b.x + b.w + 4; x += 8) { p.px(x, b.y - 4, "#b8b1a5"); p.px(x, b.y - 3, "#b8b1a5"); p.px(x, b.y + b.h + 2, "#b8b1a5"); p.px(x, b.y + b.h + 3, "#b8b1a5"); }
      for (let y = b.y - 4; y < b.y + b.h + 4; y += 8) { p.px(b.x - 4, y, "#b8b1a5"); p.px(b.x - 3, y, "#b8b1a5"); p.px(b.x + b.w + 2, y, "#b8b1a5"); p.px(b.x + b.w + 3, y, "#b8b1a5"); }
      p.rect(b.x - 4, b.y + b.h + 4, b.w + 8, 2, "rgba(20, 15, 30, 0.28)");   // the curb's shadow on the road
      p.rect(b.x + b.w + 4, b.y - 2, 2, b.h + 8, "rgba(20, 15, 30, 0.18)");
      p.rect(b.x, b.y, b.w, b.h, grass);
      p.rect(b.x, b.y, b.w, 2, "rgba(40, 30, 20, 0.12)");                     // the sidewalk's edge
      for (let y = b.y + 4; y < b.y + b.h; y += 10) p.rect(b.x, y, b.w, 5, shade(grass, 0.04));
      for (let i = 0; i < 12; i++) {
        grassTuft(p, b.x + 2 + Math.floor(hash(i * 3.1 + b.x) * (b.w - 6)), b.y + 2 + Math.floor(hash(i * 5.3 + b.y) * (b.h - 4)), shade(grass, -0.18));
      }
      for (let i = 0; i < 10 && plant.flowers.length; i++) {
        p.px(b.x + 2 + Math.floor(hash(i * 7.7 + b.x + b.y) * (b.w - 4)), b.y + 3 + Math.floor(hash(i * 2.3 + b.y) * (b.h - 6)), plant.flowers[i % plant.flowers.length]);
      }
    }

    // Street lamps at the corners of the blocks (warm heads)
    for (let r = 0; r <= CITY_GRID.rows; r++) {
      for (let c = 0; c <= CITY_GRID.cols; c++) {
        const x = CITY_GRID.x0 + c * CITY_GRID.stepX - 4, y = CITY_GRID.y0 + r * CITY_GRID.stepY - 4;
        if (y < 30 || hash(r * 7 + c * 3) < 0.35) continue;
        p.rect(x, y - 9, 1, 9, "#3d3d45");
        p.rect(x - 1, y - 11, 3, 2, "#2e2e35");
        p.px(x, y - 9, "#ffe08a");
        p.rect(x - 1, y, 3, 1, "rgba(20, 15, 30, 0.3)");
      }
    }
  });
}

// ---------------------------------------------------------
// Little helpers for buildings (90 × 78 pictures)
// ---------------------------------------------------------

// A box building in 3/4 view: a flat roof on top, the front wall below
function cityBox(p, x, y, w, h, wall, roof) {
  p.rect(x, y, w, 7, roof);                       // the roof, seen from above
  p.rect(x, y, w, 1, shade(roof, 0.25));
  p.rect(x, y + 6, w, 1, shade(roof, -0.3));
  p.rect(x, y + 7, w, h - 7, wall);               // the front wall
  p.rect(x + w - 2, y + 7, 2, h - 7, shade(wall, -0.15));   // shadow on the right
  p.rect(x, y + h - 2, w, 2, shade(wall, -0.3));  // the base
}

// Rows of windows
function cityWindows(p, x, y, cols, rows, dx, dy, color = "#9fd4ec", w = 6, h = 6) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      p.rect(x + c * dx, y + r * dy, w, h, color);
      p.rect(x + c * dx, y + r * dy, w, 2, shade(color, 0.35));   // reflection
    }
  }
}

function cityDoor(p, x, y, w, h, color) {
  p.rect(x, y, w, h, color);
  p.rect(x + Math.floor(w / 2), y, 1, h, shade(color, -0.3));
}

// A small flag on a pole
function cityFlag(p, x, y, color) {
  p.rect(x, y, 1, 14, "#6b6b6b");
  p.rect(x + 1, y, 8, 5, color);
  p.rect(x + 1, y + 2, 8, 1, "#f4f1ea");
}

// A tiny car seen from the side (10 × 6), for parking lots
function cityParkedCar(p, x, y, color) {
  p.rect(x, y + 2, 10, 3, color);
  p.rect(x + 2, y, 6, 2, color);
  p.rect(x + 3, y, 2, 2, "#9fd4ec");
  p.px(x + 2, y + 5, "#2b2b2b");
  p.px(x + 7, y + 5, "#2b2b2b");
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

// ---------------------------------------------------------
// The 15 buildings. Each one draws itself in a 90 × 78 picture.
// ---------------------------------------------------------
const CITY_BUILDING_SPRITES = {
  cityHall(p) {
    p.rect(0, 58, 90, 20, "#d9cfbf");                         // the plaza
    for (let x = 4; x < 90; x += 10) p.rect(x, 58, 1, 20, "#c9bfae");
    p.ellipse(45, 70, 9, 4, "#a39c8f");                        // fountain
    p.ellipse(45, 69, 7, 3, "#5fa8d3");
    p.px(45, 66, "#d4f1ff");
    cityBox(p, 12, 26, 66, 32, "#f4efe6", "#b8b0a2");
    for (let x = 18; x < 74; x += 9) {                         // columns
      p.rect(x, 36, 4, 20, "#ffffff");
      p.rect(x + 3, 36, 1, 20, "#d6d0c4");
    }
    for (let y = 18; y < 27; y++) p.rect(45 - (y - 17) * 4, y, (y - 17) * 8, 1, "#e8e1d4");   // pediment
    p.ellipse(45, 14, 10, 8, "#5fa8a0");                       // dome
    p.ellipse(42, 11, 3, 2, "#8fd0c6");
    p.rect(30, 56, 30, 2, "#c4beb3");                          // steps
    cityFlag(p, 45, 0, "#e63946");
  },
  police(p) {
    cityBox(p, 8, 16, 74, 44, "#e4ebf2", "#5c6678");
    p.rect(8, 23, 74, 7, "#2f6fd1");                           // blue band
    p.ellipse(45, 26, 3, 3, "#ffd93d");                        // the badge
    cityWindows(p, 14, 34, 7, 2, 9, 10);
    cityDoor(p, 40, 46, 10, 14, "#2b3148");
    p.rect(42, 12, 3, 4, "#e63946");                           // siren lights
    p.rect(45, 12, 3, 4, "#2f6fd1");
    p.rect(8, 64, 80, 1, "#f4f1ea");                           // parking line
    cityParkedCar(p, 62, 66, "#f4f1ea");
    p.rect(64, 68, 6, 1, "#2f6fd1");
  },
  fire(p) {
    cityBox(p, 6, 18, 60, 44, "#b23a2e", "#6d2a22");
    for (let y = 27; y < 60; y += 4) p.rect(6, y, 58, 1, "#9c3328");   // bricks
    for (const x of [10, 38]) {                                // garage doors
      p.rect(x, 38, 24, 24, "#e8e1d4");
      for (let y = 40; y < 62; y += 3) p.rect(x, y, 24, 1, "#c4beb3");
    }
    p.rect(38, 46, 24, 16, "#e63946");                         // a fire truck peeking out
    p.rect(40, 48, 8, 5, "#9fd4ec");
    cityBox(p, 66, 4, 18, 58, "#b23a2e", "#6d2a22");           // the tower
    cityWindows(p, 70, 16, 1, 3, 0, 12, "#9fd4ec", 10, 6);
    p.rect(22, 14, 4, 4, "#ffd93d");
  },
  prison(p) {
    for (let x = 2; x < 88; x += 4) p.rect(x, 8, 1, 66, "#8a8a8a");   // fence
    p.rect(2, 8, 86, 1, "#6b6b6b");
    p.rect(2, 73, 86, 1, "#6b6b6b");
    for (let x = 2; x < 88; x += 3) p.px(x, 7, "#c9c9c9");       // barbed wire
    cityBox(p, 12, 18, 54, 46, "#9a9a9a", "#6b6b6b");
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {   // barred windows
      p.rect(16 + c * 8, 30 + r * 10, 5, 5, "#3d3d3d");
      p.rect(18 + c * 8, 30 + r * 10, 1, 5, "#c9c9c9");
    }
    cityBox(p, 70, 4, 14, 60, "#8a8a8a", "#5c5c5c");          // watchtower
    p.rect(68, 10, 18, 6, "#5c5c5c");
    p.rect(72, 11, 10, 3, "#ffd93d");
  },
  highSchool(p) {
    cityBox(p, 6, 18, 78, 42, "#c8693f", "#7d4029");
    for (let y = 27; y < 58; y += 4) p.rect(6, y, 76, 1, "#b85d36");
    cityWindows(p, 10, 30, 8, 2, 9, 12, "#cfe8f5");
    p.rect(36, 8, 18, 12, "#e3ddd0");                          // clock tower
    p.ellipse(45, 13, 4, 4, "#f4f1ea");
    p.rect(45, 10, 1, 3, "#3d3d3d");
    p.rect(45, 13, 3, 1, "#3d3d3d");
    cityDoor(p, 40, 48, 10, 12, "#6d4c33");
    p.rect(8, 64, 26, 10, "#ffc233");                          // school bus
    p.rect(10, 66, 22, 3, "#3d3d3d");
    p.px(12, 74, "#2b2b2b");
    p.px(30, 74, "#2b2b2b");
    cityFlag(p, 80, 2, "#2f6fd1");
  },
  college(p) {
    p.rect(0, 62, 90, 16, "#6cbf4f");                          // the lawn
    cityBox(p, 4, 26, 82, 36, "#e6d3b3", "#9c7a54");
    for (let x = 10; x < 84; x += 10) p.rect(x, 36, 3, 24, "#f4ece0");   // columns
    cityBox(p, 34, 4, 22, 58, "#e6d3b3", "#9c7a54");           // the tower
    for (let y = 0; y < 5; y++) p.rect(45 - y * 2 - 1, y, y * 4 + 2, 1, "#7d4029");
    cityWindows(p, 40, 14, 2, 3, 6, 9, "#9fd4ec", 4, 5);
    cityDoor(p, 40, 48, 10, 14, "#6d4c33");
    for (const x of [8, 76]) { p.rect(x + 2, 66, 2, 6, "#6d4c33"); p.ellipse(x + 3, 64, 5, 4, "#3f7d32"); }
  },
  research(p) {
    cityBox(p, 6, 24, 60, 38, "#eef2f5", "#a9b6c2");
    p.rect(6, 36, 58, 10, "#5fa8d3");                          // glass band
    for (let x = 6; x < 64; x += 8) p.rect(x, 36, 1, 10, "#d4f1ff");
    cityDoor(p, 30, 50, 12, 12, "#3d5a80");
    p.ellipse(72, 30, 14, 14, "#c5ced9");                      // observatory dome
    p.rect(58, 30, 28, 32, "#dfe6ec");
    p.rect(71, 16, 3, 14, "#3d3d3d");                          // the slit
    p.ellipse(20, 14, 8, 4, "#c5ced9");                        // satellite dish
    p.rect(19, 14, 2, 10, "#8d99ae");
    p.px(20, 10, "#e63946");
  },
  hospital(p) {
    cityBox(p, 10, 8, 70, 56, "#f7f7f7", "#c5ced9");
    p.ellipse(45, 4, 9, 3, "#8d99ae");                         // helipad on the roof
    p.rect(44, 3, 2, 3, "#f4f1ea");
    p.rect(39, 16, 12, 4, "#e63946");                          // the red cross
    p.rect(43, 12, 4, 12, "#e63946");
    cityWindows(p, 16, 28, 7, 2, 9, 10);
    cityDoor(p, 38, 50, 14, 14, "#9fd4ec");
    p.rect(60, 64, 22, 10, "#f4f1ea");                         // ambulance
    p.rect(62, 66, 4, 3, "#9fd4ec");
    p.rect(70, 66, 6, 2, "#e63946");
    p.px(63, 74, "#2b2b2b");
    p.px(79, 74, "#2b2b2b");
  },
  shelter(p) {   // the Adoption Center: a cozy house, a paw sign and a play yard
    p.rect(0, 52, 90, 26, "#8cc56a");                          // grass
    for (let x = 3; x < 90; x += 7) p.px(x, 56 + (x % 3) * 6, "#6fa856");
    cityBox(p, 8, 22, 54, 36, "#f6d7a7", "#c0604a");
    p.rect(8, 22, 54, 3, "#d9785f");
    p.rect(14, 34, 9, 8, "#9fd4ec");                           // windows
    p.rect(14, 34, 9, 2, "#d9f0fa");
    p.rect(47, 34, 9, 8, "#9fd4ec");
    p.rect(47, 34, 9, 2, "#d9f0fa");
    cityDoor(p, 29, 42, 12, 16, "#9c5a3c");
    p.rect(24, 8, 22, 16, "#f4f1ea");                          // the sign with a paw print
    p.rect(24, 8, 22, 2, "#ffffff");
    p.rect(34, 24, 2, 3, "#6b6b6b");
    p.ellipse(35, 18, 4, 3, "#c0604a");                        // paw pad
    for (const [x, y] of [[29, 13], [33, 11], [37, 11], [41, 13]]) p.rect(x, y, 2, 2, "#c0604a");
    p.rect(64, 50, 24, 1, "#f4f1ea");                          // the fence of the play yard
    p.rect(64, 70, 24, 1, "#f4f1ea");
    for (let x = 64; x <= 88; x += 4) p.rect(x, 48, 1, 24, "#f4f1ea");
    p.rect(70, 61, 7, 4, "#d9a04e");                           // a tiny dog
    p.rect(75, 58, 4, 4, "#d9a04e");
    p.px(78, 59, "#2b2b2b");
    p.px(69, 60, "#d9a04e");
    p.rect(71, 65, 1, 2, "#a8742f");
    p.rect(75, 65, 1, 2, "#a8742f");
    p.ellipse(82, 56, 2, 2, "#e63946");                        // a ball
  },
  pharmacy(p) {
    cityBox(p, 16, 26, 58, 36, "#f4f1ea", "#9ab0a0");
    for (let x = 16; x < 74; x += 8) {                         // green awning
      p.rect(x, 40, 4, 6, "#2a9d8f");
      p.rect(x + 4, 40, 4, 6, "#f4f1ea");
    }
    p.rect(20, 48, 22, 12, "#9fd4ec");                         // shop window
    cityDoor(p, 50, 48, 12, 14, "#2a9d8f");
    p.rect(40, 14, 12, 4, "#52b788");                          // the green cross sign
    p.rect(44, 10, 4, 12, "#52b788");
    p.rect(45, 22, 2, 4, "#6b6b6b");
  },
  shopping(p) {
    cityBox(p, 2, 16, 86, 48, "#9fd4ec", "#5c6678");
    for (let x = 2; x < 88; x += 10) p.rect(x, 23, 1, 39, "#e4f6ff");   // glass panels
    p.rect(2, 23, 86, 8, "#9b5de5");                           // the sign band
    for (let x = 8; x < 84; x += 14) p.rect(x, 25, 8, 4, "#ffd93d");
    for (const [x, c] of [[10, "#e63946"], [30, "#ffd93d"], [56, "#2a9d8f"], [76, "#ff7eb6"]]) {
      p.rect(x, 8, 1, 8, "#6b6b6b");                           // banners on the roof
      p.rect(x + 1, 8, 5, 6, c);
    }
    cityDoor(p, 36, 48, 18, 16, "#3d5a80");
    p.rect(4, 68, 82, 1, "#f4f1ea");
    cityParkedCar(p, 8, 70, "#e63946");
    cityParkedCar(p, 70, 70, "#ffd93d");
  },
  grocery(p) {
    cityBox(p, 14, 26, 62, 36, "#c08850", "#7d5532");
    for (let y = 33; y < 60; y += 5) p.rect(14, y, 60, 1, "#a8713c");   // wood boards
    for (let x = 14; x < 76; x += 8) {                         // striped awning
      p.rect(x, 38, 4, 6, "#52b788");
      p.rect(x + 4, 38, 4, 6, "#f4f1ea");
    }
    p.rect(18, 48, 20, 12, "#9fd4ec");
    cityDoor(p, 46, 48, 12, 14, "#6d4c33");
    for (const [x, c] of [[16, "#e63946"], [28, "#f08a24"], [62, "#6cbf4f"]]) {   // fruit crates
      p.rect(x, 64, 10, 6, "#8b5a2b");
      for (let i = 0; i < 4; i++) p.px(x + 1 + i * 2, 63, c);
    }
  },
  bank(p) {
    cityBox(p, 10, 26, 70, 36, "#ddd5c4", "#a39c8f");
    for (let x = 16; x < 76; x += 10) {                        // columns
      p.rect(x, 36, 5, 24, "#f4efe6");
      p.rect(x + 4, 36, 1, 24, "#c9c1b0");
    }
    for (let y = 14; y < 27; y++) p.rect(45 - (y - 13) * 3, y, (y - 13) * 6, 1, "#e8e1d4");   // pediment
    p.ellipse(45, 21, 4, 4, "#e8a427");                        // the gold coin sign
    p.rect(44, 19, 2, 5, "#c98a1a");
    cityDoor(p, 39, 48, 12, 14, "#5c4033");
    p.rect(30, 62, 30, 2, "#c4beb3");
  },
  hotel(p) {
    cityBox(p, 22, 2, 46, 64, "#7a5c8e", "#4a3557");
    cityWindows(p, 26, 14, 5, 5, 8, 9, "#ffe9a8", 5, 5);
    p.rect(68, 10, 8, 34, "#ffd93d");                          // the vertical sign
    tinyText(p, "H", 70, 13, "#7a5c8e");
    tinyText(p, "O", 70, 19, "#7a5c8e");
    tinyText(p, "T", 70, 25, "#7a5c8e");
    tinyText(p, "E", 70, 31, "#7a5c8e");
    tinyText(p, "L", 70, 37, "#7a5c8e");
    p.rect(30, 58, 30, 4, "#e63946");                          // entrance awning
    cityDoor(p, 38, 60, 14, 8, "#9fd4ec");
    p.rect(26, 70, 38, 4, "#e63946");                          // red carpet
  },
  restaurant(p) {
    cityBox(p, 12, 22, 56, 40, "#9c3d3d", "#5c2424");
    for (let x = 12; x < 68; x += 8) {                         // awning
      p.rect(x, 36, 4, 6, "#e63946");
      p.rect(x + 4, 36, 4, 6, "#f4f1ea");
    }
    p.rect(16, 46, 20, 12, "#ffe9a8");                         // warm window
    cityDoor(p, 44, 46, 12, 16, "#5c2424");
    p.rect(30, 12, 12, 8, "#f4f1ea");                          // chef hat sign
    p.ellipse(36, 11, 6, 3, "#f4f1ea");
    for (const x of [70, 80]) {                                // tables with umbrellas
      p.rect(x + 2, 56, 1, 10, "#6b6b6b");
      p.ellipse(x + 2, 55, 6, 3, x === 70 ? "#ffd93d" : "#2a9d8f");
      p.rect(x - 1, 64, 7, 2, "#8b5a2b");
    }
  },
  supermarket(p) {
    cityBox(p, 2, 14, 86, 40, "#f4f1ea", "#a9b6c2");
    p.rect(2, 21, 86, 9, "#e63946");                           // the big sign
    for (let x = 10; x < 82; x += 12) p.rect(x, 24, 7, 3, "#f4f1ea");
    p.rect(30, 36, 30, 18, "#9fd4ec");                         // glass entrance
    p.rect(45, 36, 1, 18, "#e4f6ff");
    cityWindows(p, 8, 38, 2, 1, 10, 0, "#9fd4ec", 8, 10);
    cityWindows(p, 66, 38, 2, 1, 10, 0, "#9fd4ec", 8, 10);
    for (let x = 4; x < 88; x += 14) p.rect(x, 58, 1, 16, "#f4f1ea");   // parking lines
    cityParkedCar(p, 6, 64, "#2a9d8f");
    cityParkedCar(p, 48, 64, "#3d5a80");
    for (let i = 0; i < 3; i++) p.rect(76 + i * 3, 66, 3, 3, "#8d99ae");   // carts
  },
};

// A building's picture (drawn once, then remembered)
function cityBuildingPicture(type) {
  return cachedPicture("building|" + type, CITY_GRID.cellW, CITY_GRID.cellH, (p) => {
    CITY_BUILDING_SPRITES[type](p);
    p.outline();
  });
}

// An EMPTY PLOT (cozy art pass 3): a little green space, different on every plot, until the mayor
// builds there. A small wooden sign with a "+" in the corner says "you can build here".
//   variant 0 a meadow with two trees, 1 a pond with reeds, 2 a grove, 3 a bench under a tree
function emptyPlotPicture(variant = 0, seasonId = "summer") {
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  const green = (i) => season.trees[i % 2];
  return cachedPicture("plot2|" + variant + "|" + seasonId, CITY_GRID.cellW, CITY_GRID.cellH, (p) => {
    const flowers = (n, seed) => {
      for (let i = 0; i < n && plant.flowers.length; i++) {
        const x = 6 + Math.floor(hash(seed + i * 3.3) * 76), y = 10 + Math.floor(hash(seed + i * 5.9) * 56);
        p.px(x, y, plant.flowers[i % plant.flowers.length]);
        p.px(x + 1, y + 1, shade(plant.leaf, -0.1));
      }
    };
    if (variant === 0) {                                 // a meadow: wildflowers, two trees, a stone path
      flowers(40, 1);
      for (let i = 0; i < 6; i++) p.ellipse(18 + i * 11, 60 - (i % 2) * 3, 3, 2, "#cfc8bb");
      cityTree(p, 22, 22, 10, green(0), season.snow);
      cityTree(p, 64, 30, 12, green(1), season.snow);
    } else if (variant === 1) {                          // a pond with reeds and a lily pad
      flowers(18, 7);
      p.ellipse(44, 42, 28, 15, "#9fbf8a");
      p.ellipse(44, 42, 26, 13, season.snow ? "#cfe3ee" : "#5f9fc8");
      p.ellipse(40, 39, 18, 8, season.snow ? "#e2eff6" : "#7fb8de");
      if (!season.snow) {
        p.ellipse(54, 46, 4, 2, "#4f8a3c");
        p.rect(30, 36, 6, 1, "#d8eefa");
        p.rect(48, 49, 7, 1, "#d8eefa");
      }
      for (const x of [17, 19, 21, 68, 70]) { p.rect(x, 36 + (x % 3), 1, 9, "#5a7f36"); p.rect(x, 34 + (x % 3), 1, 3, "#8a5a33"); }
      cityTree(p, 74, 18, 9, green(1), season.snow);
    } else if (variant === 2) {                          // a little grove
      flowers(14, 13);
      cityTree(p, 18, 20, 9, green(0), season.snow);
      cityTree(p, 46, 16, 11, green(1), season.snow);
      cityTree(p, 72, 24, 9, green(0), season.snow);
      cityTree(p, 30, 46, 10, green(1), season.snow);
      cityTree(p, 62, 50, 10, green(0), season.snow);
    } else {                                             // a bench under a big tree, a little path
      flowers(26, 21);
      for (let x = 4; x < 86; x += 6) p.rect(x, 58, 4, 4, "#d6cfc2");
      cityTree(p, 44, 26, 15, green(1), season.snow);
      p.rect(28, 50, 18, 2, "#a8723f"); p.rect(28, 47, 18, 2, "#c08850");     // the bench
      p.rect(29, 52, 1, 3, "#5a3a22"); p.rect(44, 52, 1, 3, "#5a3a22");
    }
    // The "you can build here" sign, small, in the front corner
    p.rect(80, 62, 1, 10, "#6d4c33");
    p.rect(74, 56, 13, 8, "#c08850");
    p.rect(74, 56, 13, 1, "#d9a066");
    tinyText(p, "+", 79, 57, "#fff4dc");
    p.outline(-0.45);
  });
}

// A future neighborhood: a farm field with rows of crops, hay and a fence (the city can grow here)
function expansionPicture(seasonId = "summer") {
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;
  return cachedPicture("expansion2|" + seasonId, CITY_GRID.cellW, CITY_GRID.cellH, (p) => {
    p.rect(6, 12, 78, 54, "#9a7448");                                 // the field
    for (let y = 14; y < 64; y += 5) {
      p.rect(6, y, 78, 2, "#87653e");                                 // furrows
      if (!season.snow) for (let x = 8 + (y % 2) * 2; x < 82; x += 4) {
        p.px(x, y - 1, seasonId === "fall" ? "#d9a53a" : "#6aa84f");    // little crops
        p.px(x + 1, y - 2, seasonId === "fall" ? "#f2c94c" : "#8fcf6a");
      }
    }
    if (season.snow) for (let i = 0; i < 70; i++) p.rect(6 + Math.floor(hash(i * 1.3) * 76), 12 + Math.floor(hash(i * 2.9) * 52), 3, 2, "#f4f8fb");
    for (let x = 4; x < 88; x += 6) { p.rect(x, 6, 2, 7, "#c08850"); p.rect(x, 66, 2, 7, "#c08850"); }   // the fence
    p.rect(4, 8, 84, 1, "#a8713c"); p.rect(4, 11, 84, 1, "#a8713c");
    p.rect(4, 68, 84, 1, "#a8713c"); p.rect(4, 71, 84, 1, "#a8713c");
    p.ellipse(72, 50, 7, 5, "#e8c45a"); p.rect(66, 49, 12, 1, "#c9a23f");   // a hay bale
    p.rect(14, 40, 1, 12, "#6d4c33");                                 // the sign
    p.rect(6, 33, 19, 9, "#f4f1ea");
    tinyText(p, "SOON", 8, 35, "#6d4c33");
    p.outline(-0.45);
  });
}

// A whole neighborhood as a tiny block: 10 little houses (or free lots) around a street,
// in each owner's colors, with lit roofs, little trees and fences. houses = housesIn(...)
function cityNeighborhoodPicture(houses, seasonId = "summer") {
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;
  const key = "nhblock2|" + seasonId + "|" + houses.map((h) => h.lot + h.colors.roof + h.colors.walls + (h.houseLevel || 1)).join(",");
  return cachedPicture(key, CITY_GRID.cellW, CITY_GRID.cellH, (p) => {
    p.rect(0, 33, 90, 12, "#d3cdc1");                          // sidewalks and the street
    p.rect(0, 35, 90, 8, "#55555d");
    for (let x = 2; x < 90; x += 8) p.rect(x, 39, 4, 1, "#dcd8cc");
    p.rect(0, 43, 90, 1, "rgba(20, 15, 30, 0.25)");
    for (let lot = 0; lot < 10; lot++) {
      const x = 3 + (lot % 5) * 17, y = lot < 5 ? 8 : 48;
      if (lot % 5 < 4) cityTree(p, x + 16, y + 3, 3, season.trees[lot % 2], season.snow);   // a little tree between houses
      const house = houses.find((h) => h.lot === lot);
      if (!house) {                                            // free lot: dirt and a tiny sign
        p.rect(x + 1, y + 10, 12, 8, "#b08a5a");
        p.rect(x + 6, y + 6, 1, 6, "#6d4c33");
        p.rect(x + 3, y + 4, 7, 3, "#f4f1ea");
        continue;
      }
      const c = house.colors, level = house.houseLevel || 1;    // bigger houses look bigger here too
      p.ellipse(x + 7, y + 16, 8, 2, "rgba(40, 30, 20, 0.22)"); // the house's shadow
      if (level >= 2) { p.rect(x + 12, y + 9, 4, 7, shade(c.walls, -0.12)); p.rect(x + 12, y + 8, 4, 1, c.roof); }
      if (level >= 3) { p.rect(x - 2, y + 9, 4, 7, shade(c.walls, -0.12)); p.rect(x - 2, y + 8, 4, 1, c.roof); }
      if (level >= 5) { p.rect(x, y + 1, 3, 9, c.walls); p.rect(x + 1, y - 2, 1, 3, c.roof); }
      p.rect(x + 1, y + 6, 12, 10, c.walls);
      p.rect(x + 9, y + 6, 4, 10, shade(c.walls, -0.1));        // the shady side
      for (let i = 0; i < 6; i++) {                             // the roof: light on the left, darker on the right
        p.rect(x + 6 - i, y + i, 1 + i, 1, shade(c.roof, 0.15));
        p.rect(x + 7, y + i, 1 + i, 1, shade(c.roof, -0.12));
      }
      p.rect(x + 1, y + 6, 12, 1, "rgba(40, 20, 50, 0.25)");     // the roof's shadow on the wall
      p.rect(x + 10, y - 1, 2, 3, "#a65a3c");                   // chimney
      p.rect(x + 5, y + 10, 3, 6, c.door);
      p.rect(x + 2, y + 8, 2, 2, "#ffe7a8");                    // warm windows
      p.rect(x + 9, y + 8, 2, 2, "#ffe7a8");
      for (let k = 0; k < 14; k += 2) p.px(x + k, y + 17, "#f6f2ea");   // a picket fence
    }
    p.outline(-0.45);
  });
}

// A free lot on the neighborhood map (88 × 96): dirt and a "FREE" sign
const FREE_LOT_W = 88;   // (a mini house is wider: room for wings, house-look.js)
function freeLotPicture() {
  return cachedPicture("freelot", FREE_LOT_W, MINI_HOUSE.h, (p) => {
    p.rect(8, 44, 72, 30, "#b08a5a");                          // bare dirt where the house was
    p.rect(8, 44, 72, 2, "#9a7448");
    for (let i = 0; i < 24; i++) p.px(10 + Math.floor(hash(i * 2.7) * 68), 47 + Math.floor(hash(i * 4.1) * 26), "#8e6a40");
    for (let i = 0; i < 6; i++) grassTuft(p, 12 + Math.floor(hash(i * 6.6) * 64), 50 + Math.floor(hash(i * 1.3) * 20), "#6a9c4f");
    p.rect(43, 34, 3, 30, "#6d4c33");                          // the sign
    p.rect(28, 24, 32, 14, "#c08850");
    p.rect(28, 24, 32, 2, "#d9a066");
    tinyText(p, "FREE", 37, 29, "#f4f1ea");
    for (let y = 78; y < 96; y += 5) p.rect(41, y, 6, 3, "#d6cfc2");   // the old path
    p.outline();
  });
}

// Tiny cars for the city roads: 12 × 6 sideways, 6 × 12 up/down
function cityCarPicture(color, vertical) {
  return cachedPicture("citycar|" + color + vertical, vertical ? 6 : 12, vertical ? 12 : 6, (p) => {
    if (vertical) {
      p.rect(0, 1, 6, 10, color);
      p.rect(1, 3, 4, 2, "#9fd4ec");
      p.rect(1, 8, 4, 2, "#9fd4ec");
    } else {
      p.rect(0, 2, 12, 3, color);
      p.rect(3, 0, 6, 2, color);
      p.rect(4, 0, 2, 2, "#9fd4ec");
      p.px(2, 5, "#2b2b2b");
      p.px(9, 5, "#2b2b2b");
    }
  });
}
