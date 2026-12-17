// =========================================================
// NEIGHBORHOOD SPRITES (pixel art)
// The neighborhood seen from above (a bird's-eye 3/4 view):
// two streets, 10 lots, a little park at the bottom.
// Each house is a MINI version of the real house, drawn from its
// owner's colors, decorations, leaves and storm damage, so any
// change in a yard shows up here too.
//
// Layout of the 640 × 400 world:
//   y  40-146  row A: 5 houses with their front lawns
//   y 146-188  street A (with sidewalks)
//   y 194-300  row B: 5 houses
//   y 300-342  street B
//   y 342-400  the park
// =========================================================

// Where the streets are (neighborhood.js moves the cars along them)
const STREETS = [
  { top: 146, road: 152, bottom: 188 },
  { top: 300, road: 306, bottom: 342 },
];

// The background: grass, streets, hedges between the lots, the park.
// parkStage: how much of the park is built (0-5, park.js). Other neighborhoods have a whole park.
// seasonId: the map follows the season like the yards (playtest: "a green summer map, a snowy street")
function drawNeighborhoodPicture(weather, parkStage = 5, seasonId = "summer") {
  const dark = weather === "rainy";   // everything looks a bit darker in the rain
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;   // sprites-yard.js
  return cachedPicture("neighborhood|" + weather + "|" + parkStage + "|" + seasonId, WORLD.width, WORLD.height, (p) => {
    const grass = dark ? shade(season.lawn, -0.08) : season.lawn;
    p.rect(0, 0, 640, 400, grass);
    for (let y = 4; y < 400; y += 16) p.rect(0, y, 640, 8, shade(grass, 0.05));
    for (let i = 0; i < 300; i++) {
      grassTuft(p, Math.floor(hash(i * 3.3) * 636), Math.floor(hash(i * 8.1) * 398), hash(i) > 0.5 ? shade(grass, -0.2) : shade(grass, 0.18));
    }

    // Tiny wildflowers in the grass (the season's colors; none in winter)
    const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;   // house-look.js
    for (let i = 0; i < 160 && plant.flowers.length; i++) {
      const fx = Math.floor(hash(i * 5.7 + 2) * 636), fy = 40 + Math.floor(hash(i * 9.3 + 1) * 300);
      p.px(fx, fy, plant.flowers[i % plant.flowers.length]);
      p.px(fx, fy + 1, shade(grass, -0.25));
    }

    // Far trees along the top: two rows of round crowns, lit from the upper left (cozy art pass 3)
    for (const [row, top, tone] of [[0, 12, -0.14], [1, 22, 0]]) {
      for (let x = -12 + row * 13; x < 664; x += 26) {
        const y = top - Math.floor(hash(x + row * 5 + 1) * 6);
        const green = shade(season.trees[Math.abs(Math.round(x / 26)) % 2], tone - (dark ? 0.12 : 0));
        const r = 14 + Math.floor(hash(x * 1.3 + row) * 4);
        p.ellipse(x + 2, y + 3, r, r - 3, shade(green, -0.32));     // the shadow side
        p.ellipse(x, y, r, r - 3, green);
        p.ellipse(x - 4, y - 3, r - 6, r - 8, shade(green, 0.12));   // light from the upper left
        p.ellipse(x - 6, y - 5, r - 11, r - 12, shade(green, 0.24));
        for (let i = 0; i < 14; i++) {                               // leaf texture
          const lx = x - r + Math.floor(hash(x * 3 + i * 1.7 + row) * r * 2), ly = y - r + 4 + Math.floor(hash(x + i * 2.9 + row) * (r * 2 - 6));
          if ((lx - x) ** 2 + (ly - y) ** 2 < (r - 3) ** 2) p.px(lx, ly, shade(green, hash(i + x) > 0.5 ? 0.18 : -0.2));
        }
        if (season.snow) p.ellipse(x - 3, y - r + 6, r - 5, 3, "#f4f8fb");   // snow on top
      }
    }

    // Each yard's lawn: soft mowing stripes, so every lot reads as someone's garden
    for (const top of [50, 204]) {
      for (let lot = 0; lot < 5; lot++) {
        const lx = lot * 128 + 20;
        for (let x = lx - 10; x < lx + 106; x += 12) p.rect(x, top + 4, 6, 90, "rgba(255, 255, 255, 0.05)");
      }
    }

    // Between the lots: a little tree at the back, then two flowering bushes (they were a column of beads)
    for (const [top, bottom] of [[50, 144], [204, 298]]) {
      for (let x = 128; x < 640; x += 128) {
        const green = shade(season.trees[(x / 128) % 2], dark ? -0.12 : 0);
        p.rect(x - 2, top + 22, 4, 14, "#6d4c33");                          // the trunk
        p.ellipse(x + 3, top + 34, 8, 2, "rgba(40, 30, 20, 0.2)");           // its shadow
        p.ellipse(x + 1, top + 14, 12, 11, shade(green, -0.32));
        p.ellipse(x, top + 13, 11, 10, green);
        p.ellipse(x - 3, top + 10, 7, 6, shade(green, 0.13));
        p.ellipse(x - 4, top + 8, 3, 3, shade(green, 0.25));
        if (season.snow) p.ellipse(x - 1, top + 5, 8, 2, "#f4f8fb");
        drawBush(p, x - 2 + Math.round(hash(x + top) * 4), top + 64, 7, seasonId, x + top);
        drawBush(p, x + 2 - Math.round(hash(x * 3 + top) * 4), bottom - 8, 6, seasonId, x * 2 + top);
      }
    }

    // A low white picket fence along the front of each row, with a gap for every path
    for (const rowBottom of [144, 298]) {
      for (let lot = 0; lot < 5; lot++) {
        const lx = lot * 128 + 20;
        for (const [a, b] of [[lx - 12, lx + 35], [lx + 53, lx + 108]]) {
          p.rect(a, rowBottom - 4, b - a, 1, "#e9e3d6");               // the rail
          p.rect(a, rowBottom - 1, b - a, 1, "rgba(60, 40, 30, 0.18)"); // its shadow on the grass
          for (let x = a; x < b; x += 4) {
            p.rect(x, rowBottom - 6, 2, 6, "#f6f2ea");
            p.px(x + 1, rowBottom - 6, "#d8d0c2");
            p.px(x + 2, rowBottom - 5, "rgba(60, 40, 30, 0.15)");
          }
        }
      }
    }

    // Streets: sidewalk slabs, a stone curb, the road with worn lines, a curb, sidewalk slabs
    for (const street of STREETS) {
      const t = street.top;
      const asphalt = dark ? "#3f3f45" : "#4a4a52";
      for (const sy of [t, t + 36]) {                                // the two sidewalks
        for (let x = 0; x < 640; x += 20) {
          p.rect(x, sy, 20, 6, shade("#d6d1c7", (hash(x * 0.37 + sy) - 0.5) * 0.12));
          p.rect(x, sy, 1, 6, "#b7b0a4");                            // the joint
          if (hash(x + sy) > 0.6) p.px(x, sy + 2 + Math.floor(hash(x * 2 + sy) * 3), shade(grass, -0.1));   // grass in the joint
          if (hash(x * 1.9 + sy) > 0.85) p.rect(x + 6, sy + 3, 5, 1, "#c4bdb1");   // a little crack
        }
      }
      p.rect(0, t + 5, 640, 2, "#a9a396");                           // curbs (stone) and their shadow on the road
      p.rect(0, t + 7, 640, 2, "rgba(20, 15, 30, 0.25)");
      p.rect(0, t + 7 + 2, 640, 27, asphalt);
      p.rect(0, t + 7, 640, 2, shade(asphalt, -0.15));
      p.rect(0, t + 35, 640, 1, "#a9a396");
      for (let i = 0; i < 260; i++) {                                // grain
        const gx = Math.floor(hash(i * 1.7 + t) * 640), gy = t + 9 + Math.floor(hash(i * 3.1 + t) * 26);
        p.px(gx, gy, hash(i * 7 + t) > 0.5 ? shade(asphalt, 0.12) : shade(asphalt, -0.12));
      }
      for (let i = 0; i < 3; i++) {                                  // patches of newer asphalt
        const px0 = 60 + Math.floor(hash(i * 4.1 + t) * 520);
        p.rect(px0, t + 12 + i * 6, 18 + i * 5, 5, shade(asphalt, -0.07));
      }
      for (let x = 8; x < 640; x += 40) {                            // worn lane marks
        for (let k = 0; k < 20; k++) if (hash(x * 3 + k + t) > 0.05) p.px(x + k, t + 21, "#e6e2d6");
        for (let k = 1; k < 19; k++) if (hash(x * 5 + k + t) > 0.15) p.px(x + k, t + 22, "#d8d4c8");
      }
      for (const dx of [150, 470]) {                                 // drains by the curb
        p.rect(dx, t + 30, 10, 4, "#2e2e34");
        for (let k = 1; k < 10; k += 2) p.rect(dx + k, t + 30, 1, 4, "#55555c");
      }
      if (dark) {   // puddles on the road
        for (let i = 0; i < 6; i++) p.ellipse(40 + Math.floor(hash(i + t) * 560), t + 12 + Math.floor(hash(i * 2 + t) * 16), 10, 2, "#5d6d80");
      }
    }

    // The park at the bottom: it grows with every stage your street builds (sprites-park.js)
    drawParkStrip(p, parkStage, dark);
  });
}

// ---------------------------------------------------------
// A MINI HOUSE: 88 × 96 pixels. The house on top, its front lawn below.
//   house = { colors, houseLevel, houseStyle, decorations, leaves, damage } (neighborhood.js)
// ---------------------------------------------------------
const MINI_HOUSE = { w: 116, h: 96 };   // (116: room for a mansion's wings. The cottage is 88 wide in the middle)

function miniHousePicture(house) {
  const look = houseLook(house);   // house-look.js: level, siding, roof style, scaffolding
  // The picture's "key" lists everything that changes how it looks,
  // so a new roof color or a new tree draws a new picture
  const decorKey = house.decorations.map((d) => d.type + JSON.stringify(d.colors) + Math.round(d.x / 40)).join(",");
  const seasonId = typeof currentSeason === "function" ? currentSeason() : "summer";   // the bushes follow the season
  const key = ["mini", seasonId, look.walls, look.roof, look.door, look.level, look.siding, look.roofStyle, look.building, look.secondFloor, house.leaves, house.damage, decorKey].join("|");
  const o = MINI_OFFSET;   // the cottage starts this far from the left

  // At dusk and night the little windows light up (pixel-art.js glassColor, game-clock.js skyTime)
  return timedPicture(key, MINI_HOUSE.w, MINI_HOUSE.h, skyTime(), (p) => {
    drawMiniHouseBody(p, look);   // house-look.js: walls, roof, windows, door, wings, tower...
    drawMiniCozy(p, look, seasonId);   // light, shade, curtains, flowers (cozy art pass 3)
    // Front step and a path to the sidewalk
    p.rect(o + 35, 74, 18, 3, "#c4beb3");
    for (let i = 0; i < 4; i++) p.rect(o + (i % 2 ? 42 : 39), 78 + i * 5, 7, 3, "#d6cfc2");   // stepping stones
    // Mailbox
    p.rect(o + 70, 82, 2, 8, "#6b6b6b");
    p.rect(o + 67, 79, 8, 4, "#3d5a80");

    // The owner's decorations, tiny, on the front lawn (their x in the yard -> x here)
    for (const d of house.decorations.slice(0, 10)) drawMiniDecoration(p, d);

    // Fallen leaves: orange dots (you can see who needs help cleaning!)
    for (let i = 0; i < house.leaves; i++) {
      const x = 4 + Math.floor(hash(i * 4.3 + 1) * 108), y = 78 + Math.floor(hash(i * 2.9 + 1) * 16);
      p.rect(x, y, 2, 1, LEAF_COLORS[i % LEAF_COLORS.length]);
    }

    // (Storm damage is no longer painted on the house: a clear icon floats over it instead,
    // neighborhood.js drawDamageBadge. The owner found the painted water and holes hard to read.)

    p.outline();

    // A soft shadow where the house meets the ground (after the outline, so it isn't outlined)
    const left = look.level >= 3 ? o - 12 : o + 2, right = look.level >= 2 ? o + 100 : o + 86;
    p.ellipse((left + right) / 2, 75, (right - left) / 2 + 2, 4, "rgba(40, 30, 20, 0.2)");
  });
}

// Cozy touches on the mini house (cozy art pass 3, 2026-12-18): the same ideas as the big house
// in your yard (house-look.js), at a tiny size: the roof's shadow on the wall, the right side a bit
// darker, curtains and flower boxes at the windows, bushes along the front, pots by the door.
function drawMiniCozy(p, look, seasonId) {
  const o = MINI_OFFSET;
  for (let i = 0; i < 4; i++) p.rect(o + 6, 37 + i, 76, 1, `rgba(40, 20, 50, ${0.26 - i * 0.06})`);   // eave shadow
  for (let i = 1; i <= 6; i++) p.rect(o + 82 - 3 * i, 41, 3, 32, `rgba(60, 30, 80, ${0.014 * (7 - i)})`);   // shade on the right
  p.rect(o + 6, 66, 76, 7, "rgba(60, 30, 80, 0.06)");                                              // and near the ground
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;
  for (const x of [12, 62]) {
    p.rect(o + x + 2, 46, 2, 8, "#e9a5a0");            // curtains
    p.rect(o + x + 10, 46, 2, 8, "#e9a5a0");
    p.px(o + x + 3, 50, "#c97f7a");
    p.px(o + x + 10, 50, "#c97f7a");
    p.rect(o + x, 56, 14, 3, "#8a5a33");               // a flower box under the window
    p.rect(o + x, 56, 14, 1, "#a8723f");
    for (let k = 0; k < 6; k++) {
      p.px(o + x + 1 + k * 2, 55, plant.leaf);
      if (plant.flowers.length) p.px(o + x + 2 + k * 2, 54, plant.flowers[k % plant.flowers.length]);
    }
  }
  for (const [x, r] of [[14, 5], [25, 4], [63, 4], [75, 5]]) drawBush(p, o + x, 75, r, seasonId, x * 7.3 + look.level);
  for (const x of [32, 53]) {                          // clay pots by the door
    p.rect(o + x, 70, 4, 4, "#b8653a");
    p.rect(o + x, 70, 4, 1, "#d98a5a");
    p.ellipse(o + x + 2, 68, 3, 2, plant.leaf);
    if (plant.flowers.length) p.px(o + x + 2, 67, plant.flowers[0]);
  }
}

// One decoration, tiny. Its first color is used, so recolored things show too.
function drawMiniDecoration(p, d) {
  const x = 3 + Math.round((d.x / WORLD.width) * 108);
  const y = 80 + Math.round(((d.y - 190) / 140) * 10);
  const color = Object.values(d.colors || {})[0] || "#888888";
  if (d.type === "tree" || d.type === "pineTree") {
    p.rect(x + 2, y + 2, 2, 5, "#6d4c33");
    p.ellipse(x + 3, y, 4, 4, color);
  } else if (d.type === "flowers" || d.type === "roses" || d.type === "sunflowers") {
    p.rect(x, y + 3, 6, 2, "#3f7d32");
    p.px(x, y + 2, color);
    p.px(x + 2, y + 1, color);
    p.px(x + 4, y + 2, color);
  } else if (d.type === "bush") {
    p.ellipse(x + 3, y + 3, 3, 2, color);
  } else if (d.type === "pond") {
    p.ellipse(x + 4, y + 4, 5, 2, color);
  } else if (d.type === "fence") {
    p.rect(x, y + 3, 10, 1, color);
    for (let i = 0; i < 10; i += 3) p.rect(x + i, y + 1, 1, 4, color);
  } else if (d.type !== "mailbox") {
    p.rect(x, y + 2, 3, 3, color);   // anything else: a little colored block
  }
}

// ---------------------------------------------------------
// Little things that move: cars and fallen leaves
// ---------------------------------------------------------
const CAR_COLORS = ["#e63946", "#3d5a80", "#f4a261", "#2a9d8f", "#f4f1ea"];

// A car seen from the side, 28 × 14, facing right
function carPicture(color) {
  return cachedPicture("car|" + color, 28, 14, (p) => {
    p.rect(2, 6, 24, 5, color);
    p.rect(7, 2, 13, 5, color);
    p.rect(9, 3, 4, 3, "#9fd4ec");
    p.rect(14, 3, 5, 3, "#9fd4ec");
    p.rect(2, 6, 24, 1, shade(color, 0.3));
    p.rect(24, 7, 2, 2, "#ffe9a8");                 // headlight
    p.ellipse(7, 11, 2, 2, "#2b2b2b");
    p.ellipse(21, 11, 2, 2, "#2b2b2b");
    p.outline();
  });
}

// Fallen leaves: 10 × 8, in autumn colors
const LEAF_COLORS = ["#e07a2e", "#c8462c", "#e9b23a", "#a0632e"];

function leafPicture(kind) {
  const color = LEAF_COLORS[kind % LEAF_COLORS.length];
  return cachedPicture("leaf|" + kind, 10, 8, (p) => {
    p.ellipse(5, 4, 4, 2, color);
    p.rect(3, 4, 5, 1, shade(color, -0.3));          // the vein
    p.px(9, 4, "#6d4c33");                           // the stem
    p.px(3, 3, shade(color, 0.3));
    p.outline();
  });
}
