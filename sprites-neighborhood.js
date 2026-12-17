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
  return cachedPicture("neighborhood4|" + weather + "|" + parkStage + "|" + seasonId, WORLD.width, WORLD.height, (p) => {
    // ART PASS 4 (2026-12-18): the map is drawn with the map art kit (sprites-map-kit.js):
    // textured grass, leafy trees with shadows, real sidewalks and curbs, wildflowers.
    const lawn = dark ? shade(season.lawn, -0.08) : season.lawn;
    mapGrass(p, 0, 0, 640, 400, lawn, 3);
    mapMeadow(p, 0, 44, 640, 300, seasonId, 170, 11);

    // Each yard: a slightly greener lawn (watered!) inside its picket fence, a flower bed along the fence
    for (const [top, bottom] of [[50, 144], [204, 298]]) {
      for (let lot = 0; lot < 5; lot++) {
        const lx = lot * 128 + 20;
        p.rect(lx - 12, top + 2, 120, bottom - top - 2, "rgba(120, 200, 90, 0.06)");
        for (let x = lx - 10; x < lx + 106; x += 3) {                   // the bed's soil and plants
          if (x > lx + 33 && x < lx + 55) continue;                      // (not on the path)
          p.px(x, bottom - 8, "#6b4a32");
          if (hash(x + top) > 0.4) p.px(x + 1, bottom - 9, SEASON_PLANTS[seasonId] ? SEASON_PLANTS[seasonId].leaf : "#4a8238");
        }
        mapMeadow(p, lx - 10, bottom - 11, 116, 2, seasonId, 14, lx + top);
      }
    }

    // The trees behind the street: two rows of leafy crowns, a bit darker at the back
    for (const [row, ground, tone] of [[0, 30, -0.12], [1, 44, 0]]) {
      for (let x = -14 + row * 15; x < 664; x += 30) {
        const leaf = shade(season.trees[Math.abs(Math.round(x / 30)) % 2], tone - (dark ? 0.12 : 0));
        mapTree(p, x, ground - Math.floor(hash(x + row) * 5), 13 + Math.floor(hash(x * 1.3 + row) * 4), leaf, season.snow, x + row * 7);
      }
    }

    // Between the yards: a leafy tree at the back, then two flowering bushes
    for (const [top, bottom] of [[50, 144], [204, 298]]) {
      for (let x = 128; x < 640; x += 128) {
        const leaf = shade(season.trees[(x / 128) % 2], dark ? -0.12 : 0);
        if ((x / 128 + top) % 3 === 0) mapPine(p, x, top + 40, 30, shade(leaf, -0.1), season.snow);
        else mapTree(p, x, top + 40, 11, leaf, season.snow, x + top);
        drawBush(p, x - 2 + Math.round(hash(x + top) * 4), top + 66, 7, seasonId, x + top);   // house-look.js
        drawBush(p, x + 2 - Math.round(hash(x * 3 + top) * 4), bottom - 9, 6, seasonId, x * 2 + top);
      }
    }

    // A low white picket fence along the front of each row (pointed pickets, two rails, a shadow),
    // with a gap for every path
    for (const rowBottom of [144, 298]) {
      for (let lot = 0; lot < 5; lot++) {
        const lx = lot * 128 + 20;
        for (const [a, b] of [[lx - 12, lx + 35], [lx + 53, lx + 108]]) {
          p.rect(a, rowBottom, b - a, 2, "rgba(30, 40, 20, 0.2)");          // the shadow on the grass
          for (let x = a; x < b; x += 4) {
            p.rect(x, rowBottom - 6, 2, 6, "#f8f5ee");
            p.px(x, rowBottom - 7, "#f8f5ee");                              // the pointed top
            p.px(x + 1, rowBottom - 6, "#ddd6c8");                          // its shady side
            p.px(x + 1, rowBottom - 1, "#cfc7b8");
          }
          p.rect(a, rowBottom - 5, b - a, 1, "#ece6da");                    // the rails
          p.rect(a, rowBottom - 2, b - a, 1, "#ddd6c8");
        }
      }
    }

    // The two streets (sidewalks, curbs, the road), sprites-map-kit.js
    for (const street of STREETS) {
      mapStreet(p, street.top, dark, lawn);
      if (dark) {   // puddles on the road
        for (let i = 0; i < 6; i++) p.ellipse(40 + Math.floor(hash(i + street.top) * 560), street.top + 13 + Math.floor(hash(i * 2 + street.top) * 16), 10, 2, "#5d6d80");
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
    // The front step (a lit top, a shady face) and a flagstone path down to the gate
    p.rect(o + 35, 74, 18, 2, "#ded8cc");
    p.rect(o + 35, 76, 18, 2, "#aaa397");
    for (let i = 0; i < 6; i++) {
      const sx = o + 38 + Math.round((hash(i * 3.7 + look.level) - 0.5) * 4), sy = 79 + i * 3;
      const sw = 6 + Math.floor(hash(i * 5.1) * 4), tone = shade("#d6cfc2", (hash(i * 2.3) - 0.5) * 0.12);
      p.rect(sx, sy, sw, 2, tone);
      p.rect(sx, sy, sw, 1, shade(tone, 0.12));
      p.rect(sx, sy + 2, sw, 1, shade(tone, -0.22));
    }
    // The mailbox: a post, a rounded box with its little red flag up
    p.rect(o + 71, 83, 2, 9, "#6d4c33");
    p.rect(o + 67, 79, 9, 5, "#3d5a80");
    p.rect(o + 67, 79, 9, 1, "#5a7aa6");
    p.rect(o + 67, 83, 9, 1, "#2a3f5c");
    p.rect(o + 76, 77, 1, 4, "#e63946");
    p.rect(o + 77, 77, 2, 2, "#e63946");

    // The owner's decorations: tiny but real (sprites-map-kit.js), where they stand in the yard
    const decor = house.decorations.slice(0, 12).map((d) => ({
      d, x: 3 + Math.round((d.x / WORLD.width) * 104), y: Math.max(84, Math.min(95, 86 + Math.round(((d.y - 190) / 140) * 8))),
    })).sort((a, b) => a.y - b.y);   // back ones first
    for (const { d, x, y } of decor) drawTinyDecoration(p, d.type, x, y, d.colors || {});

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
  // Shutters (in the door's color, with slats), a little window in the door, a porch light
  for (const x of [12, 62]) {
    for (const sx of [x - 3, x + 14]) {
      p.rect(o + sx, 44, 3, 12, shade(look.door, 0.05));
      for (let y = 46; y < 55; y += 2) p.rect(o + sx, y, 3, 1, shade(look.door, -0.2));
      p.rect(o + sx + 2, 44, 1, 12, shade(look.door, -0.3));
    }
  }
  p.rect(o + 41, 54, 6, 4, glassColor());
  p.rect(o + 41, 54, 6, 1, glassColor(true));
  addLight(o + 41, 54, 6, 4);
  p.rect(o + 53, 55, 2, 3, "#2e2e35");
  p.px(o + 53, 56, "#ffe08a");
  addLight(o + 53, 56, 2, 2);
  // Bricks on the chimney
  for (let y = 6; y < 20; y += 3) {
    p.rect(o + 60, y, 8, 1, "#8a4a32");
    p.px(o + 60 + (y % 2 ? 2 : 5), y + 1, "#8a4a32");
  }
  p.rect(o + 66, 5, 2, 15, "rgba(40, 20, 30, 0.2)");
  for (const [x, r] of [[14, 5], [25, 4], [63, 4], [75, 5]]) drawBush(p, o + x, 75, r, seasonId, x * 7.3 + look.level);
  for (const x of [32, 53]) {                          // clay pots by the door
    p.rect(o + x, 70, 4, 4, "#b8653a");
    p.rect(o + x, 70, 4, 1, "#d98a5a");
    p.ellipse(o + x + 2, 68, 3, 2, plant.leaf);
    if (plant.flowers.length) p.px(o + x + 2, 67, plant.flowers[0]);
  }
}

// ---------------------------------------------------------
// Little things that move: cars and fallen leaves
// ---------------------------------------------------------
const CAR_COLORS = ["#e63946", "#3d5a80", "#f4a261", "#2a9d8f", "#f4f1ea"];

// A little car seen from the side, facing right, at double detail (art pass 4: it was two blocks).
// w × h = the picture's size (twice the size it is shown at). Used on your street and in the city.
function drawSideCar(p, w, h, color) {
  const dark = shade(color, -0.3), light = shade(color, 0.3), k = w / 56;   // k: 1 on the street, smaller in the city
  const r = (x, y, rw, rh, c) => p.rect(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(rw * k)), Math.max(1, Math.round(rh * k)), c);
  r(4, 12, 48, 10, color); r(4, 12, 48, 2, light); r(4, 20, 48, 2, dark);        // the body
  for (let i = 0; i < 7; i++) r(16 + i * 0.6, 12 - i, 26 - i * 1.4, 1, color);   // the roof slopes
  r(18, 4, 22, 2, color); r(18, 4, 22, 1, light);
  r(20, 6, 8, 6, "#9fd4ec"); r(30, 6, 9, 6, "#9fd4ec"); r(21, 7, 2, 2, "#e6f7fd");   // windows with a glint
  r(29, 6, 1, 16, dark); r(33, 15, 3, 1, dark);                                    // the door line and handle
  r(49, 14, 3, 3, "#fff2b0"); r(4, 14, 2, 3, "#e63946");                            // lights
  r(2, 19, 4, 2, "#c9ccd2"); r(50, 19, 4, 2, "#c9ccd2");                            // bumpers
  for (const x of [14, 42]) { p.ellipse(Math.round(x * k), Math.round(22 * k), Math.round(5 * k), Math.round(5 * k), "#26262b"); p.ellipse(Math.round(x * k), Math.round(22 * k), Math.max(1, Math.round(2 * k)), Math.max(1, Math.round(2 * k)), "#b8bec8"); }
  p.outline(-0.5);
}
function carPicture(color) {
  return cachedPicture("car2|" + color, 56, 28, (p) => drawSideCar(p, 56, 28, color));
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
