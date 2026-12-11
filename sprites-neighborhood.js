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
function drawNeighborhoodPicture(weather) {
  const dark = weather === "rainy";   // everything looks a bit darker in the rain
  return cachedPicture("neighborhood|" + weather, WORLD.width, WORLD.height, (p) => {
    const grass = dark ? "#6a9c4f" : "#7cb35b";
    p.rect(0, 0, 640, 400, grass);
    for (let y = 4; y < 400; y += 16) p.rect(0, y, 640, 8, shade(grass, 0.05));
    for (let i = 0; i < 300; i++) {
      grassTuft(p, Math.floor(hash(i * 3.3) * 636), Math.floor(hash(i * 8.1) * 398), hash(i) > 0.5 ? shade(grass, -0.2) : shade(grass, 0.18));
    }

    // Far trees along the top
    for (let x = -10; x < 660; x += 26) {
      const y = 18 - Math.floor(hash(x + 1) * 8);
      const green = (x / 26) % 2 ? "#4f8a3c" : "#5c9a46";
      p.ellipse(x, y, 18, 16, dark ? shade(green, -0.15) : green);
      p.ellipse(x - 5, y - 5, 8, 6, shade(green, 0.15));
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

    // The park: a path, a pond, trees and benches
    p.rect(0, 360, 640, 8, "#d9c9a3");
    p.rect(0, 360, 640, 1, "#c4b48e");
    p.ellipse(470, 382, 46, 12, "#3f88c5");
    p.ellipse(470, 381, 42, 10, dark ? "#5b8fb8" : "#5fa8d3");
    p.rect(450, 378, 14, 1, "#a9def9");
    for (const x of [60, 150, 250, 340, 590]) {
      p.rect(x - 2, 378, 4, 12, "#6d4c33");
      p.ellipse(x, 372, 14, 12, "#3f7d32");
      p.ellipse(x - 4, 368, 6, 5, "#5ea04a");
    }
    for (const x of [200, 400]) {   // benches
      p.rect(x, 350, 22, 3, "#a0673a");
      p.rect(x, 346, 22, 2, "#8b5a2b");
      p.rect(x + 2, 353, 2, 4, "#3d3d3d");
      p.rect(x + 18, 353, 2, 4, "#3d3d3d");
    }
  });
}

// ---------------------------------------------------------
// A MINI HOUSE: 88 × 96 pixels. The house on top, its front lawn below.
//   house = { colors, decorations, leaves, damage } (neighborhood.js)
// ---------------------------------------------------------
const MINI_HOUSE = { w: 88, h: 96 };

function miniHousePicture(house) {
  // The picture's "key" lists everything that changes how it looks,
  // so a new roof color or a new tree draws a new picture
  const decorKey = house.decorations.map((d) => d.type + JSON.stringify(d.colors) + Math.round(d.x / 40)).join(",");
  const key = ["mini", house.colors.walls, house.colors.roof, house.colors.door, house.leaves, house.damage, decorKey].join("|");

  return cachedPicture(key, MINI_HOUSE.w, MINI_HOUSE.h, (p) => {
    const c = house.colors;
    // Chimney, then the roof over it
    p.rect(60, 4, 8, 16, "#a65a3c");
    p.rect(59, 2, 10, 3, "#6d3d28");
    drawRoof(p, 44, 8, 34, 12, 42, c.roof);
    // Walls with siding, corner trims, foundation
    p.rect(6, 37, 76, 36, c.walls);
    for (let y = 40; y < 72; y += 4) p.rect(6, y, 76, 1, shade(c.walls, -0.1));
    p.rect(6, 37, 2, 36, "#f4f1ea");
    p.rect(80, 37, 2, 36, "#e3ddd0");
    p.rect(6, 71, 76, 3, shade(c.walls, -0.35));
    // Two windows and the door
    for (const x of [12, 62]) {
      p.rect(x, 44, 14, 12, "#f4f1ea");
      p.rect(x + 2, 46, 10, 8, "#7fbfdc");
      p.rect(x + 2, 46, 10, 2, "#a8d8ee");
      p.rect(x + 6, 44, 2, 12, "#f4f1ea");
    }
    p.rect(37, 50, 14, 24, "#f4f1ea");
    p.rect(39, 52, 10, 22, c.door);
    p.rect(39, 52, 2, 22, shade(c.door, 0.15));
    p.px(47, 63, "#d4a017");
    // Front step and a path to the sidewalk
    p.rect(35, 74, 18, 3, "#c4beb3");
    for (let i = 0; i < 4; i++) p.rect(i % 2 ? 42 : 39, 78 + i * 5, 7, 3, "#d6cfc2");   // stepping stones
    // Mailbox
    p.rect(70, 82, 2, 8, "#6b6b6b");
    p.rect(67, 79, 8, 4, "#3d5a80");

    // The owner's decorations, tiny, on the front lawn (their x in the yard -> x here)
    for (const d of house.decorations.slice(0, 10)) drawMiniDecoration(p, d);

    // Fallen leaves: orange dots (you can see who needs help cleaning!)
    for (let i = 0; i < house.leaves; i++) {
      const x = 4 + Math.floor(hash(i * 4.3 + 1) * 80), y = 78 + Math.floor(hash(i * 2.9 + 1) * 16);
      p.rect(x, y, 2, 1, LEAF_COLORS[i % LEAF_COLORS.length]);
    }

    // Hurricane: holes in the roof and a boarded window (before the outline)
    if (house.damage === "hurricane") {
      for (const [x, y] of [[24, 20], [50, 14], [58, 26]]) {
        p.rect(x, y, 8, 5, "#2b1d14");
        p.rect(x + 3, y, 1, 5, "#8b5a2b");
      }
      for (let i = 0; i < 14; i++) {
        p.px(12 + i, 44 + Math.floor(i * 0.8), "#b08355");
        p.px(12 + i, 55 - Math.floor(i * 0.8), "#c2945f");
      }
      for (let i = 0; i < 6; i++) p.rect(6 + Math.floor(hash(i * 5.5) * 74), 80 + Math.floor(hash(i * 1.9) * 12), 3, 2, shade(c.roof, -0.2));
    }

    p.outline();

    // Flood: water around the house and wet walls (see-through, after the outline)
    if (house.damage === "flood") {
      p.rect(6, 62, 76, 12, "rgba(40, 55, 80, 0.35)");
      p.ellipse(44, 84, 44, 11, "rgba(70, 120, 170, 0.7)");
      p.rect(20, 82, 12, 1, "rgba(220, 240, 255, 0.8)");
      p.rect(54, 88, 10, 1, "rgba(220, 240, 255, 0.7)");
    }
  });
}

// One decoration, tiny. Its first color is used, so recolored things show too.
function drawMiniDecoration(p, d) {
  const x = 3 + Math.round((d.x / WORLD.width) * 80);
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
