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

    // Far trees along the top
    for (let x = -10; x < 660; x += 26) {
      const y = 18 - Math.floor(hash(x + 1) * 8);
      const green = (x / 26) % 2 ? season.trees[0] : season.trees[1];
      p.ellipse(x, y, 18, 16, dark ? shade(green, -0.15) : green);
      p.ellipse(x - 5, y - 5, 8, 6, shade(green, 0.15));
      if (season.snow) p.ellipse(x - 2, y - 10, 12, 4, "#f4f8fb");   // snow on top
    }

    // Low hedges between the lots
    for (const [top, bottom] of [[52, 144], [206, 298]]) {
      for (let x = 128; x < 640; x += 128) {
        p.rect(x - 3, top, 6, bottom - top, "#4f8a3c");
        for (let y = top; y < bottom; y += 5) p.ellipse(x, y, 4, 3, "#5c9a46");
      }
    }

    // Streets: sidewalk, curb, road with lane marks, curb, sidewalk
    for (const street of STREETS) {
      const t = street.top;
      p.rect(0, t, 640, 6, "#d2d2d2");
      for (let x = 0; x < 640; x += 20) p.rect(x, t, 1, 6, "#b5b5b5");
      p.rect(0, t + 6, 640, 30, dark ? "#3f3f45" : "#4a4a50");
      for (let i = 0; i < 90; i++) p.px(Math.floor(hash(i * 1.7 + t) * 640), t + 7 + Math.floor(hash(i * 3.1 + t) * 28), "#56565d");
      for (let x = 8; x < 640; x += 40) p.rect(x, t + 20, 20, 2, "#e8e8e8");
      p.rect(0, t + 36, 640, 6, "#d2d2d2");
      for (let x = 10; x < 640; x += 20) p.rect(x, t + 36, 1, 6, "#b5b5b5");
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
  const key = ["mini", look.walls, look.roof, look.door, look.level, look.siding, look.roofStyle, look.building, look.secondFloor, house.leaves, house.damage, decorKey].join("|");
  const o = MINI_OFFSET;   // the cottage starts this far from the left

  // At dusk and night the little windows light up (pixel-art.js glassColor, game-clock.js skyTime)
  return timedPicture(key, MINI_HOUSE.w, MINI_HOUSE.h, skyTime(), (p) => {
    drawMiniHouseBody(p, look);   // house-look.js: walls, roof, windows, door, wings, tower...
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

    // Hurricane: holes in the roof and a boarded window (before the outline)
    if (house.damage === "hurricane") {
      for (const [x, y] of [[24, 20], [50, 14], [58, 26]]) {
        p.rect(o + x, y, 8, 5, "#2b1d14");
        p.rect(o + x + 3, y, 1, 5, "#8b5a2b");
      }
      for (let i = 0; i < 14; i++) {
        p.px(o + 12 + i, 44 + Math.floor(i * 0.8), "#b08355");
        p.px(o + 12 + i, 55 - Math.floor(i * 0.8), "#c2945f");
      }
      for (let i = 0; i < 6; i++) p.rect(6 + Math.floor(hash(i * 5.5) * 102), 80 + Math.floor(hash(i * 1.9) * 12), 3, 2, shade(look.roof, -0.2));
      drawMiniDamageExtra(p, look, house.damage);   // house-look.js: wings and tower
    }

    p.outline();

    // Flood: water around the house and wet walls (see-through, after the outline)
    if (house.damage === "flood") {
      const left = look.level >= 3 ? o - 10 : o + 6, right = look.level >= 2 ? o + 98 : o + 82;
      p.rect(left, 62, right - left, 12, "rgba(40, 55, 80, 0.35)");
      p.ellipse(58, 84, 54, 11, "rgba(70, 120, 170, 0.7)");
      p.rect(o + 20, 82, 12, 1, "rgba(220, 240, 255, 0.8)");
      p.rect(o + 54, 88, 10, 1, "rgba(220, 240, 255, 0.7)");
    }
  });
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
