// =========================================================
// COZY FURNITURE SPRITES (2026-12-12): 45 more things for the room,
// so the game has 100+ furniture. Same rules as sprites-furniture.js:
//   w, h, flat (on the floor), wall (on the wall), surface (a table top),
//   small (stands on a table), draw(p, c, variant).
// Variants: "on" (lights, the stove, music things), "on1"/"on2" (the
// game console's screen blinks). Anything else draws the normal picture.
// Colors come from the item (FURNITURE_LOOKS in crafting.js).
// =========================================================

// A little flame (candles, lantern, fireplace): yellow inside, orange outside
function drawFlame(p, x, y, big) {
  if (big) {
    p.ellipse(x, y + 3, 3, 4, "#f77f00");
    p.ellipse(x, y + 4, 2, 3, "#ffd166");
    p.px(x, y - 1, "#f77f00");
  } else {
    p.rect(x, y, 1, 3, "#f77f00");
    p.px(x, y + 1, "#ffd166");
  }
}

// A painter that draws everything "dy" pixels lower. For things with a part sticking
// up (a pot on the stove, chess pieces): draw as if the top were at 0, and it still fits.
function shiftDown(p, dy) {
  return { ...p,
    px: (x, y, col) => p.px(x, y + dy, col),
    rect: (x, y, w, h, col) => p.rect(x, y + dy, w, h, col),
    ellipse: (x, y, rx, ry, col) => p.ellipse(x, y + dy, rx, ry, col) };
}

// A plump leaf (plants): a small ellipse with a lighter middle line
function drawLeaf(p, x, y, rx, ry, color) {
  p.ellipse(x, y, rx, ry, color);
  p.rect(x - rx + 1, y, rx * 2 - 2, 1, shade(color, 0.2));
}

Object.assign(FURNITURE_SPRITES, {

  // ================= BEDS & SEATS =================

  armchair: {
    w: 52, h: 56,
    draw(p, c) {
      const f = c.fabric;
      roundRectF(p, 6, 0, 40, 28, shade(f, -0.12));                // the back
      p.rect(7, 1, 38, 4, shade(f, 0.12));
      p.px(18, 12, shade(f, -0.4)); p.px(33, 12, shade(f, -0.4));  // buttons
      roundRectF(p, 10, 24, 32, 12, shade(f, 0.15));               // seat cushion
      p.rect(12, 25, 24, 2, shade(f, 0.3));
      p.rect(10, 36, 32, 8, f);
      for (const x of [0, 40]) {                                    // round arms
        roundRectF(p, x, 12, 12, 8, shade(f, 0.15));
        p.rect(x, 19, 12, 27, f);
        p.rect(x + 10, 19, 2, 27, shade(f, -0.25));
      }
      p.rect(6, 44, 40, 4, shade(f, -0.35));                        // base
      p.rect(14, 10, 10, 18, "#f4f1ea");                            // a knitted throw on the back
      for (let y = 11; y < 28; y += 3) p.rect(14, y, 10, 1, "#ddd6c6");
      for (const x of [4, 44]) p.rect(x, 48, 4, 8, "#4a3428");      // legs
      p.outline();
    },
  },

  rockingChair: {
    w: 40, h: 60,
    draw(p, c) {
      const w = c.wood;
      for (const x of [6, 30]) { p.rect(x, 0, 4, 40, w); p.rect(x, 0, 1, 40, shade(w, 0.25)); }   // back posts
      for (let y = 4; y < 28; y += 6) p.rect(10, y, 20, 2, shade(w, -0.1));                         // back slats
      p.rect(8, 22, 24, 12, c.cushion);                              // the cushion
      p.rect(9, 23, 20, 2, shade(c.cushion, 0.25));
      bevelRect(p, 4, 32, 32, 5, w);                                 // the seat
      for (const x of [6, 30]) p.rect(x, 37, 4, 14, shade(w, -0.15)); // legs
      for (let x = 0; x < 40; x++) {                                  // the curved rocker
        const y = 52 + Math.round(((x - 20) * (x - 20)) / 90);
        p.rect(x, y, 1, 3, shade(w, -0.2));
      }
      p.outline();
    },
  },

  floorCushion: {
    w: 44, h: 24, flat: true,
    draw(p, c) {
      p.ellipse(14, 14, 13, 8, c.color1);                            // two big cushions, side by side
      p.ellipse(14, 12, 11, 5, shade(c.color1, 0.2));
      p.ellipse(31, 14, 12, 8, c.color2);
      p.ellipse(31, 12, 10, 5, shade(c.color2, 0.2));
      p.px(14, 13, shade(c.color1, -0.4)); p.px(31, 13, shade(c.color2, -0.4));   // tufts
      for (let x = 4; x < 26; x += 3) p.px(x, 21, shade(c.color1, -0.3));        // tassels
      p.outline(-0.4);
    },
  },

  hangingChair: {
    w: 52, h: 92,
    draw(p, c) {
      const metal = "#3d3d3d";
      p.rect(6, 2, 3, 84, metal); p.rect(6, 2, 1, 84, shade(metal, 0.3));   // the stand's pole
      p.rect(4, 2, 30, 3, metal); p.rect(32, 2, 3, 8, metal);         // top arm and hook
      p.rect(33, 10, 1, 12, "#8a7a5c");                                // the chain
      p.rect(0, 86, 52, 4, metal); p.rect(0, 86, 52, 1, shade(metal, 0.3));   // the base
      p.ellipse(33, 50, 17, 28, c.basket);                             // the woven egg
      for (let y = 26; y < 78; y += 4) p.rect(17, y, 33, 1, shade(c.basket, -0.15));
      p.ellipse(33, 54, 12, 20, shade(c.basket, -0.45));               // the inside (dark)
      p.ellipse(33, 64, 12, 9, c.cushion);                             // the cushion
      p.ellipse(31, 61, 7, 4, shade(c.cushion, 0.25));
      p.outline();
    },
  },

  // ================= TABLES & STORAGE =================

  diningTable: {
    w: 96, h: 52, surface: { y1: 4, y2: 18 },
    draw(p, c) {
      bevelRect(p, 0, 4, 96, 16, c.wood);                            // the top
      woodGrain(p, 0, 4, 96, 16, c.wood, 31);
      p.rect(20, 4, 56, 16, c.cloth);                                 // a table runner
      p.rect(20, 20, 56, 6, shade(c.cloth, -0.2));
      p.rect(0, 20, 96, 4, shade(c.wood, -0.3));                      // front edge
      for (const x of [4, 86]) { p.rect(x, 24, 6, 28, shade(c.wood, -0.15)); p.rect(x, 24, 1, 28, shade(c.wood, 0.1)); }
      for (const x of [14, 76]) p.rect(x, 24, 4, 20, shade(c.wood, -0.4));   // back legs
      p.outline();
    },
  },

  dresser: {
    w: 64, h: 56, surface: { y1: 0, y2: 8 },
    draw(p, c) {
      bevelRect(p, 0, 0, 64, 8, shade(c.wood, 0.1));
      p.rect(2, 8, 60, 42, c.wood);
      for (let i = 0; i < 3; i++) {                                    // three drawers with knobs
        const y = 10 + i * 13;
        bevelRect(p, 5, y, 54, 11, shade(c.wood, 0.05));
        for (const x of [20, 43]) { p.rect(x, y + 4, 3, 3, "#d4a017"); p.px(x, y + 4, "#ffe29a"); }
      }
      for (const x of [3, 57]) p.rect(x, 50, 4, 6, shade(c.wood, -0.4));
      p.outline();
    },
  },

  toyChest: {
    w: 44, h: 34,
    draw(p, c) {
      p.ellipse(10, 8, 5, 5, "#c58b4e");                               // a teddy peeking out
      p.ellipse(6, 4, 2, 2, "#c58b4e"); p.ellipse(14, 4, 2, 2, "#c58b4e");
      p.px(8, 7, OUTLINE); p.px(12, 7, OUTLINE); p.px(10, 9, OUTLINE);
      p.ellipse(32, 9, 5, 5, "#e63946"); p.rect(28, 8, 9, 1, "#f4f1ea");   // and a ball
      bevelRect(p, 0, 10, 44, 6, shade(c.wood, 0.15));                // the lid
      p.rect(0, 16, 44, 18, c.wood);
      p.rect(0, 22, 44, 3, c.band);                                    // a painted band
      p.rect(19, 16, 6, 5, "#d4a017");                                 // the latch
      p.outline();
    },
  },

  sideTable: {
    w: 28, h: 36, surface: { y1: 0, y2: 6 },
    draw(p, c) {
      p.ellipse(14, 3, 13, 3, shade(c.wood, 0.15));                    // a round top
      p.rect(1, 3, 26, 3, shade(c.wood, -0.15));
      p.rect(12, 6, 4, 26, c.wood);                                    // one leg...
      p.rect(12, 6, 1, 26, shade(c.wood, 0.2));
      p.ellipse(14, 33, 9, 2, shade(c.wood, -0.25));                   // ...on a round foot
      p.outline();
    },
  },

  // ================= KITCHEN =================

  stove: {
    w: 48, h: 72, surface: { y1: 6, y2: 14 },
    draw(p, c, variant) {
      p = shiftDown(p, 4);   // drawn 4 pixels lower, so the pot on top fits in the picture
      bevelRect(p, 0, 10, 48, 58, c.body);
      p.rect(0, 4, 48, 6, shade(c.body, 0.15));                       // the top
      for (const x of [10, 34]) p.ellipse(x, 7, 7, 2, "#3d3d3d");     // two burners
      p.rect(4, 0, 40, 4, shade(c.body, -0.1));                       // back panel with knobs
      for (let x = 8; x < 44; x += 9) p.rect(x, 1, 3, 2, "#3d3d3d");
      bevelRect(p, 5, 22, 38, 32, shade(c.body, -0.08));              // the oven door
      p.rect(10, 28, 28, 16, variant === "on" ? "#f4a261" : "#2b2d42");   // its window (glows when cooking)
      p.rect(11, 29, 8, 2, "rgba(255,255,255,0.4)");
      p.rect(10, 17, 28, 2, "#bfbfbf");                               // handle
      p.rect(0, 64, 48, 4, shade(c.body, -0.35));
      p.rect(28, -1, 12, 1, "#3d3d3d");                               // a pot on the back burner
      roundRectF(p, 27, 0, 14, 6, c.pot);
      if (variant === "on") for (const [x, y] of [[30, -1], [34, 0], [37, -1]]) p.px(x, y, "rgba(255,255,255,0.8)");
      p.outline();
    },
  },

  kitchenCounter: {
    w: 80, h: 64, surface: { y1: 8, y2: 18 },
    draw(p, c) {
      p.rect(40, 0, 3, 10, "#bfbfbf"); p.rect(40, 0, 10, 3, "#bfbfbf");   // the tap
      bevelRect(p, 0, 8, 80, 12, c.top);                                // the counter top
      p.ellipse(50, 13, 12, 3, "#9fb3c0");                              // the sink
      p.ellipse(50, 13, 10, 2, "#7d93a1");
      p.rect(0, 20, 80, 40, c.wood);                                     // cabinets
      for (const x of [2, 28, 54]) {
        bevelRect(p, x, 23, 24, 34, shade(c.wood, 0.05));
        p.rect(x + 10, 36, 4, 2, "#d4a017");
      }
      p.rect(0, 60, 80, 4, shade(c.wood, -0.4));
      p.rect(8, 4, 6, 6, "#e9c46a"); p.rect(16, 2, 5, 8, "#2a9d8f");   // jars on the counter
      p.outline();
    },
  },

  teapot: {
    w: 16, h: 14, small: true,
    draw(p, c) {
      p.ellipse(8, 9, 6, 5, c.pot);
      p.ellipse(7, 7, 4, 2, shade(c.pot, 0.25));
      p.rect(6, 2, 4, 2, shade(c.pot, -0.2)); p.px(7, 1, shade(c.pot, -0.3));   // lid
      p.rect(13, 6, 3, 2, c.pot); p.px(15, 5, c.pot);                  // spout
      p.rect(0, 6, 2, 5, shade(c.pot, -0.2));                          // handle
      p.outline();
    },
  },

  fruitBowl: {
    w: 20, h: 12, small: true,
    draw(p) {
      p.ellipse(6, 4, 3, 3, "#e63946"); p.ellipse(11, 3, 3, 3, "#f4a261");   // apple, orange
      p.ellipse(15, 5, 3, 2, "#ffd166");                                     // banana-ish
      p.rect(8, 1, 4, 2, "#6a4c93");                                         // grapes
      p.ellipse(10, 8, 9, 3, "#c0663f");                                     // the bowl
      p.rect(2, 7, 16, 1, shade("#c0663f", 0.25));
      p.outline();
    },
  },

  breadBasket: {
    w: 20, h: 12, small: true,
    draw(p) {
      p.ellipse(8, 4, 6, 3, "#d4a373"); p.rect(4, 3, 8, 1, "#e9c79a");      // a loaf
      p.rect(12, 0, 3, 7, "#e9c79a"); p.px(13, 0, "#d4a373");                 // a baguette
      p.rect(2, 6, 16, 6, "#a47148");                                          // the basket
      for (let x = 3; x < 18; x += 3) p.rect(x, 6, 1, 6, "#8a5d36");
      p.rect(1, 6, 18, 1, "#f4f1ea");                                          // the napkin
      p.outline();
    },
  },

  // ================= LIGHTS (variant "on" = lit) =================

  candles: {
    w: 16, h: 20, small: true,
    draw(p, c, variant) {
      const on = variant === "on";
      for (const [x, h] of [[2, 10], [7, 14], [12, 8]]) {
        p.rect(x, 20 - h, 3, h, c.wax);
        p.rect(x, 20 - h, 1, h, shade(c.wax, 0.2));
        p.px(x + 1, 19 - h, OUTLINE);                                  // the wick
        if (on) drawFlame(p, x + 1, 15 - h, false);
      }
      p.outline(-0.3);
    },
  },

  fairyLights: {
    w: 128, h: 24, wall: true,
    draw(p, c, variant) {
      const on = variant === "on";
      const bulbs = ["#ffd166", "#ff7eb6", "#8fd3ff", "#b8f2a0"];
      for (let x = 0; x < 128; x++) {                                  // the wire droops in 3 loops
        const y = 4 + Math.round(Math.abs(Math.sin((x / 128) * Math.PI * 3)) * 10);
        p.px(x, y, "#5a5a5a");
        if (x % 8 === 4) {
          const bulb = c.warm ? "#ffd166" : bulbs[(x / 8 | 0) % 4];
          if (on) p.rect(x - 2, y, 5, 5, "rgba(255,240,170,0.35)");    // glow
          p.rect(x - 1, y + 1, 3, 3, on ? shade(bulb, 0.35) : shade(bulb, -0.15));
        }
      }
    },
  },

  lavaLamp: {
    w: 12, h: 24, small: true,
    draw(p, c, variant) {
      const on = variant === "on";
      p.rect(3, 0, 6, 2, "#9a9a9a");                                    // the cap
      p.rect(3, 2, 6, 14, on ? shade(c.liquid, 0.3) : c.liquid);        // the glass
      p.ellipse(6, 6, 2, 2, c.blob); p.ellipse(5, 12, 2, 3, c.blob);    // the blobs
      p.rect(2, 16, 8, 8, "#9a9a9a");                                    // the base
      p.rect(2, 16, 2, 8, "#c4c4c4");
      p.outline();
    },
  },

  lantern: {
    w: 14, h: 22, small: true,
    draw(p, c, variant) {
      p.rect(6, 0, 2, 3, c.metal); p.rect(4, 2, 6, 1, c.metal);          // handle
      p.rect(2, 3, 10, 3, c.metal);                                      // the top
      p.rect(3, 6, 8, 12, variant === "on" ? "#ffe8a3" : "#c9d6df");     // the glass
      if (variant === "on") drawFlame(p, 7, 10, false);
      else p.rect(6, 12, 2, 4, "#e9e3d5");                               // a candle inside
      p.rect(2, 18, 10, 4, c.metal);
      p.outline();
    },
  },

  fireplace: {
    w: 84, h: 86,
    // ART PASS: bricks with mortar lines, an arched opening with a keystone, soot above it,
    // warm light on the inside bricks, logs on iron dogs, a wooden mantel, a stone hearth.
    draw(p, c, variant) {
      const on = variant === "on";
      p = shiftDown(p, 6);   // drawn 6 pixels lower, so the things on the mantel fit
      const stone = c.stone, mortar = shade(stone, -0.28);
      p.rect(4, 8, 76, 70, mortar);
      for (let row = 0; row < 12; row++) {                                 // bricks
        const y = 9 + row * 6;
        for (let x = 4 - (row % 2) * 6; x < 80; x += 12) {
          const a = Math.max(4, x + 1), b = Math.min(80, x + 12);
          if (b <= a) continue;
          const tone = shade(stone, (hash(x * 3.1 + row * 7) - 0.5) * 0.22);
          p.rect(a, y, b - a, 5, tone);
          p.rect(a, y, b - a, 1, shade(tone, 0.14));
        }
      }
      p.rect(4, 8, 2, 70, "rgba(255, 255, 255, 0.12)"); p.rect(78, 8, 2, 70, "rgba(40, 20, 30, 0.18)");
      for (let i = 0; i < 6; i++) p.ellipse(42, 26 - i, 26 - i, 6, `rgba(30, 20, 20, ${0.06})`);   // soot
      // The arched opening, the warm inside, the keystone
      p.ellipse(42, 34, 25, 10, shade(stone, -0.4));
      p.rect(17, 34, 50, 44, shade(stone, -0.4));
      p.ellipse(42, 35, 23, 9, "#2b1d14");
      p.rect(19, 35, 46, 43, "#2b1d14");
      const glow = on ? "#7a3b1c" : "#4a2a1a";
      for (let y = 46; y < 76; y += 5) for (let x = 21 + ((y / 5) % 2) * 4; x < 63; x += 9) p.rect(x, y, 7, 3, shade(glow, (y - 46) / 60));   // inside bricks, lit from below
      p.rect(38, 22, 8, 7, shade(stone, 0.18)); p.rect(38, 22, 8, 1, shade(stone, 0.35));   // keystone
      p.rect(24, 72, 3, 6, "#3a3a40"); p.rect(57, 72, 3, 6, "#3a3a40");   // iron dogs
      p.rect(23, 69, 38, 4, "#6d4c33"); p.rect(23, 69, 38, 1, "#8a6446");   // logs
      p.rect(28, 65, 28, 4, "#8a5d36"); p.rect(28, 65, 28, 1, "#a87a4f"); p.rect(54, 65, 2, 4, "#d9a066");
      if (on) {                                                              // a big fire
        p.ellipse(42, 56, 13, 12, "#e85d04"); p.ellipse(42, 60, 9, 8, "#f8a33c"); p.ellipse(42, 63, 5, 4, "#ffe08a");
        p.ellipse(33, 60, 5, 7, "#f77f00"); p.ellipse(51, 60, 5, 7, "#f77f00");
      } else {                                                               // glowing embers
        p.ellipse(42, 64, 10, 3, "#c0392b"); p.rect(36, 63, 3, 1, "#ffd166"); p.rect(46, 64, 2, 1, "#f77f00");
      }
      // The mantel: a thick wooden shelf with a shadow under it
      p.rect(0, -1, 84, 9, "#7a4e2d"); p.rect(0, -1, 84, 2, "#a06a3f"); p.rect(0, 6, 84, 2, "#5a3820");
      p.rect(4, 8, 76, 2, "rgba(30, 15, 20, 0.3)");
      p.rect(0, 76, 84, 4, shade(stone, -0.1)); p.rect(0, 76, 84, 1, shade(stone, 0.2));   // the hearth
      p.rect(10, -5, 6, 4, "#e63946"); p.rect(10, -5, 6, 1, "#ff7b84");   // things on the mantel
      p.rect(66, -7, 5, 6, "#2a9d8f"); p.rect(66, -7, 1, 6, "#5cc4b8");
      p.rect(38, -6, 8, 5, "#e9c46a"); p.rect(41, -8, 2, 2, "#fff3c4");  // a little candle
      p.outline();
    },
  },

  // ================= WALL DECOR =================

  mirror: {
    w: 32, h: 48, wall: true,
    draw(p, c) {
      p.ellipse(16, 24, 15, 23, c.frame);
      p.ellipse(16, 24, 12, 20, "#cfe6ee");                              // the glass
      p.rect(9, 10, 2, 14, "#f4fbfd"); p.rect(12, 8, 1, 6, "#f4fbfd");  // shine
      p.outline();
    },
  },

  wallShelf: {
    w: 64, h: 30, wall: true,
    draw(p, c) {
      BOOK_COLORS.slice(0, 5).forEach((color, i) => p.rect(4 + i * 4, 8 + (i % 2) * 2, 3, 16 - (i % 2) * 2, color));   // books
      p.rect(30, 14, 8, 10, "#c0663f"); p.ellipse(34, 11, 5, 4, "#4c9a4c");   // a little plant
      p.rect(46, 12, 8, 12, "#cfe6ee"); p.rect(46, 12, 8, 2, "#9a9a9a");       // a jar
      bevelRect(p, 0, 24, 64, 4, c.wood);                                       // the shelf
      for (const x of [8, 52]) p.rect(x, 28, 3, 2, "#3d3d3d");                  // brackets
      p.outline();
    },
  },

  photoFrames: {
    w: 56, h: 40, wall: true,
    draw(p, c) {
      const pics = [[0, 4, 18, 22, "#8fd0f2"], [22, 0, 16, 16, "#ffb3c6"], [22, 20, 16, 18, "#b8f2a0"], [42, 6, 14, 20, "#ffe29a"]];
      for (const [x, y, w, h, bg] of pics) {
        p.rect(x, y, w, h, c.frame);
        p.rect(x + 2, y + 2, w - 4, h - 4, bg);
        p.ellipse(x + w / 2, y + h - 6, 3, 3, "#6d4c33");                 // a little person in each photo
        p.ellipse(x + w / 2, y + h - 10, 2, 2, "#f1c27d");
      }
      p.outline();
    },
  },

  cuckooClock: {
    w: 30, h: 52, wall: true,
    draw(p, c) {
      for (let y = 0; y < 10; y++) p.rect(15 - y - 4, y, (y + 4) * 2, 1, shade(c.wood, -0.2));   // the roof
      p.rect(4, 10, 22, 22, c.wood);
      p.rect(12, 11, 6, 5, "#2b1d14"); p.rect(14, 12, 3, 3, "#ffd166");   // the little door and the bird
      p.ellipse(15, 23, 6, 6, "#f4f1ea");                                  // the face
      p.rect(15, 19, 1, 4, OUTLINE); p.rect(15, 23, 3, 1, OUTLINE);
      p.rect(6, 32, 1, 16, "#8a7a5c"); p.rect(23, 32, 1, 12, "#8a7a5c");   // chains
      p.rect(5, 46, 3, 6, "#8a5d36"); p.rect(22, 42, 3, 6, "#8a5d36");     // pine cones
      p.rect(14, 32, 1, 10, "#d4a017"); p.ellipse(14, 44, 3, 3, "#d4a017");   // the pendulum
      p.outline();
    },
  },

  worldMap: {
    w: 72, h: 44, wall: true,
    draw(p, c) {
      p.rect(0, 0, 72, 44, c.frame);
      p.rect(2, 2, 68, 40, "#bfe3f0");                                    // the sea
      p.ellipse(16, 16, 8, 7, "#9fd17a"); p.ellipse(18, 30, 5, 8, "#9fd17a");   // the land
      p.ellipse(38, 14, 6, 5, "#9fd17a"); p.ellipse(40, 28, 6, 9, "#9fd17a");
      p.ellipse(56, 16, 10, 7, "#9fd17a"); p.ellipse(60, 32, 5, 4, "#9fd17a");
      for (const [x, y, col] of [[17, 14, "#e63946"], [41, 27, "#e63946"], [58, 15, "#ffd166"]]) p.rect(x, y, 2, 2, col);   // pins
      p.outline();
    },
  },

  // ================= RUGS & TEXTILES =================

  roundRug: {
    w: 96, h: 48, flat: true,
    // ART PASS: a round wool rug: soft rings that fade into each other, a scalloped band,
    // a little star in the middle, a fluffy woven texture and a darker edge.
    draw(p, c) {
      const a = c.color1, b = c.color2, cream = mixColor(a, "#f3e6cf", 0.55);
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 96; x++) {
          const dx = (x + 0.5 - 48) / 47, dy = (y + 0.5 - 24) / 23, r = Math.sqrt(dx * dx + dy * dy);
          if (r > 1) continue;
          const angle = Math.atan2(dy, dx);
          let color = a;
          if (r > 0.92) color = shade(a, -0.3);                                  // edge
          else if (r > 0.66 + Math.cos(angle * 12) * 0.04 && r < 0.8 + Math.cos(angle * 12) * 0.04) color = b;   // scalloped band
          else if (r > 0.5 && r < 0.56) color = cream;
          else if (r < 0.34) color = r < 0.18 + Math.abs(Math.cos(angle * 2.5)) * 0.12 ? b : cream;   // the star
          if ((x + y * 3) % 5 === 0) color = shade(color, 0.08);                 // woolly texture
          p.px(x, y, color);
        }
      }
    },
  },

  sheepskin: {
    w: 60, h: 36, flat: true,
    draw(p, c) {
      for (let i = 0; i < 14; i++) {                                       // fluffy lumps all around
        const a = (i / 14) * Math.PI * 2;
        p.ellipse(30 + Math.round(Math.cos(a) * 24), 18 + Math.round(Math.sin(a) * 12), 6, 5, c.fur);
      }
      p.ellipse(30, 18, 24, 13, c.fur);
      for (let i = 0; i < 20; i++) p.px(10 + Math.floor(hash(i * 7) * 40), 8 + Math.floor(hash(i * 3 + 1) * 20), shade(c.fur, -0.08));
      p.outline(-0.25);
    },
  },

  blanketLadder: {
    w: 30, h: 76,
    draw(p, c) {
      for (const x of [2, 24]) { p.rect(x, 0, 4, 76, c.wood); p.rect(x, 0, 1, 76, shade(c.wood, 0.25)); }
      for (let y = 8; y < 72; y += 14) p.rect(6, y, 18, 3, shade(c.wood, -0.1));   // rungs
      p.rect(3, 6, 24, 20, c.blanket1);                                    // folded blankets
      for (let y = 8; y < 26; y += 4) p.rect(3, y, 24, 1, shade(c.blanket1, -0.15));
      p.rect(3, 34, 24, 16, c.blanket2);
      p.rect(3, 34, 24, 2, shade(c.blanket2, 0.25));
      p.outline();
    },
  },

  // ================= MUSIC & GAMES =================

  drumKit: {
    w: 72, h: 60,
    // ART PASS 2: shiny shells with metal hoops and lugs, cymbals with a gold sheen, a hi-hat,
    // chrome stands, a bass drum with a round logo and a pedal.
    draw(p, c, variant) {
      const chrome = "#b8c0c8", chromeDark = "#7d858e";
      const cymbal = (x, y, r) => { p.ellipse(x, y, r, 2, "#c9a227"); p.rect(x - r + 2, y - 1, r * 2 - 4, 1, "#f0d878"); p.px(x, y - 1, "#fff3b8"); };
      p.rect(5, 4, 1, 30, chromeDark); p.rect(6, 4, 1, 30, chrome); cymbal(8, 4, 9);   // crash
      p.rect(66, 10, 1, 26, chromeDark); cymbal(64, 10, 7); cymbal(64, 13, 7);        // hi-hat
      // the bass drum: shell, white head, hoop, logo
      p.ellipse(36, 38, 20, 20, shade(c.drum, -0.25));
      p.ellipse(36, 38, 18, 18, "#f4f1ea");
      p.ellipse(34, 35, 14, 13, "#ffffff");
      p.ellipse(36, 38, 7, 7, c.drum); p.ellipse(35, 37, 3, 3, shade(c.drum, 0.35));
      for (let a = 0; a < 8; a++) p.rect(36 + Math.round(Math.cos(a * Math.PI / 4) * 19) - 1, 38 + Math.round(Math.sin(a * Math.PI / 4) * 19) - 1, 2, 2, chrome);   // lugs
      // snare and tom: shells with a shine, white heads, hoops
      for (const [x, y, w, h] of [[6, 30, 20, 8], [48, 26, 20, 10]]) {
        p.rect(x, y, w, h, c.drum); p.rect(x, y, w, 2, shade(c.drum, 0.3)); p.rect(x + w - 3, y, 3, h, shade(c.drum, -0.25));
        p.rect(x + 3, y + 2, 2, h - 3, shade(c.drum, 0.4));
        p.ellipse(x + w / 2, y, w / 2, 3, "#f4f1ea"); p.rect(x + 2, y - 1, w - 4, 1, "#ffffff");
        p.rect(x, y + h - 1, w, 1, chrome); p.rect(x, y, w, 1, chrome);
      }
      for (const x of [14, 60]) { p.rect(x, 38, 2, 22, chrome); p.rect(x, 38, 1, 22, "#e6ebf0"); p.rect(x - 3, 58, 8, 2, chromeDark); }   // stands
      p.rect(30, 56, 10, 3, chromeDark); p.rect(32, 52, 3, 5, chrome);      // the pedal
      if (variant === "on") for (const [x, y] of [[26, 4], [44, 0]]) { p.rect(x, y, 3, 4, "#2b2d42"); p.rect(x + 2, y - 4, 1, 4, "#2b2d42"); }   // music notes
      p.outline();
    },
  },

  gameConsole: {
    w: 26, h: 14, small: true,
    draw(p, c, variant) {
      bevelRect(p, 0, 2, 16, 10, c.body);
      p.rect(2, 4, 3, 1, variant === "on1" ? "#7dff7d" : variant === "on2" ? "#ffd166" : "#2a9d8f");   // the power light
      p.rect(18, 6, 8, 5, "#3d3d3d");                                   // a controller
      p.px(19, 8, "#e63946"); p.px(24, 7, "#4ea8de"); p.px(24, 9, "#ffd166");
      p.outline();
    },
  },

  jukebox: {
    w: 48, h: 76,
    draw(p, c, variant) {
      const on = variant === "on";
      p.ellipse(24, 20, 23, 20, c.wood);                                  // the round top
      p.rect(1, 20, 46, 56, c.wood);
      p.ellipse(24, 22, 18, 15, on ? "#ffd166" : "#f4a261");              // the glowing arch
      p.ellipse(24, 24, 13, 11, "#2b2d42");
      for (let x = 14; x < 36; x += 5) p.rect(x, 18, 2, 10, "#9a9a9a");  // the records inside
      ["#e63946", "#ffd166", "#2a9d8f", "#9b5de5"].forEach((col, i) => p.rect(4 + i * 11, 40, 8, 4, on ? shade(col, 0.3) : col));   // buttons
      p.rect(8, 50, 32, 20, "#2b2d42");                                  // the speaker grille
      for (let y = 52; y < 70; y += 3) p.rect(9, y, 30, 1, "#4a4a5a");
      if (on) p.rect(40, 2, 3, 5, "#2b2d42");
      p.outline();
    },
  },

  speakers: {
    w: 22, h: 44,
    draw(p, c, variant) {
      bevelRect(p, 0, 0, 22, 44, c.wood);
      p.ellipse(11, 12, 6, 6, "#2b2d42"); p.ellipse(11, 12, 2, 2, "#5a5a6a");
      const r = variant === "on" ? 9 : 8;
      p.ellipse(11, 30, r, r, "#2b2d42"); p.ellipse(11, 30, 3, 3, "#5a5a6a");
      p.outline();
    },
  },

  // ================= HOBBIES =================

  sewingMachine: {
    w: 26, h: 18, small: true,
    draw(p, c) {
      p.rect(0, 14, 26, 4, shade(c.body, -0.2));                       // the base
      p.rect(2, 2, 6, 12, c.body); p.rect(2, 2, 20, 5, c.body);         // the arm
      p.rect(18, 7, 3, 6, c.body); p.rect(19, 13, 1, 2, "#9a9a9a");     // the needle
      p.rect(4, 0, 4, 2, "#e63946");                                    // a spool of thread
      p.rect(10, 12, 10, 2, "#ffd166");                                 // fabric
      p.outline();
    },
  },

  potteryWheel: {
    w: 44, h: 40,
    draw(p, c) {
      p.ellipse(22, 34, 20, 5, shade(c.body, -0.2));                   // the base
      p.rect(4, 22, 36, 12, c.body);
      p.ellipse(22, 22, 18, 4, shade(c.body, 0.15));                   // the wheel
      p.rect(16, 8, 12, 13, "#c0663f");                                  // a clay pot spinning
      p.ellipse(22, 8, 6, 2, shade("#c0663f", -0.3));
      p.rect(17, 9, 2, 10, shade("#c0663f", 0.2));
      p.outline();
    },
  },

  telescope: {
    w: 44, h: 64,
    draw(p, c) {
      for (const [x1, x2] of [[22, 6], [22, 38], [22, 22]]) {          // the tripod
        for (let y = 34; y < 64; y++) p.px(Math.round(x1 + ((x2 - x1) * (y - 34)) / 30), y, "#6d4c33");
      }
      for (let i = 0; i < 30; i++) p.rect(8 + i, 30 - i, 5, 5, i < 4 ? "#d4a017" : c.tube);   // the tube, pointing up
      p.rect(36, 0, 6, 6, "#d4a017");                                    // the big end
      p.rect(20, 30, 6, 6, "#3d3d3d");                                   // the mount
      p.outline();
    },
  },

  globe: {
    w: 18, h: 24, small: true,
    draw(p, c) {
      p.ellipse(9, 9, 8, 8, "#7fbfdc");
      p.ellipse(7, 7, 3, 3, "#9fd17a"); p.ellipse(12, 11, 3, 2, "#9fd17a");
      for (let y = 1; y < 18; y++) p.px(Math.round(9 + 8 * Math.sin(y / 5.7)), y, "#d4a017");   // the ring
      p.rect(8, 17, 2, 4, c.wood); p.rect(3, 21, 12, 3, c.wood);
      p.outline();
    },
  },

  typewriter: {
    w: 26, h: 18, small: true,
    draw(p, c) {
      p.rect(6, 0, 14, 6, "#f4f1ea");                                    // the paper
      p.rect(7, 1, 10, 1, "#9a9a9a"); p.rect(7, 3, 8, 1, "#9a9a9a");
      p.rect(2, 5, 22, 4, c.body);                                       // the carriage
      bevelRect(p, 0, 9, 26, 9, c.body);
      for (let x = 3; x < 24; x += 3) p.rect(x, 12, 2, 2, "#f4f1ea");   // keys
      p.outline();
    },
  },

  chessTable: {
    w: 44, h: 44, surface: { y1: 4, y2: 14 },
    draw(p, c) {
      p = shiftDown(p, 4);   // drawn 4 pixels lower, so the chess pieces on top fit
      p.rect(2, 0, 40, 12, c.wood);
      for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) {   // the board
        if ((row + col) % 2 === 0) p.rect(6 + col * 4, 1 + row * 3, 4, 3, "#f4f1ea");
        else p.rect(6 + col * 4, 1 + row * 3, 4, 3, "#2b2d42");
      }
      p.rect(10, -3, 2, 4, "#f4f1ea"); p.rect(30, -4, 2, 5, "#2b2d42");  // two pieces
      p.rect(0, 12, 44, 4, shade(c.wood, -0.3));
      p.rect(19, 16, 6, 20, c.wood); p.rect(10, 36, 24, 4, shade(c.wood, -0.2));
      p.outline();
    },
  },

  // ================= SPORT =================

  punchingBag: {
    w: 30, h: 84,
    draw(p, c) {
      p.rect(2, 0, 4, 84, "#3d3d3d"); p.rect(2, 0, 26, 4, "#3d3d3d");   // the stand
      p.rect(0, 80, 14, 4, "#3d3d3d");
      p.rect(20, 4, 1, 8, "#8a7a5c");                                    // the chain
      roundRectF(p, 13, 12, 15, 46, c.bag);                              // the bag
      p.rect(14, 14, 4, 40, shade(c.bag, 0.25));
      p.rect(13, 20, 15, 2, shade(c.bag, -0.3)); p.rect(13, 48, 15, 2, shade(c.bag, -0.3));
      p.outline();
    },
  },

  treadmill: {
    w: 72, h: 52,
    draw(p, c) {
      for (const x of [52, 64]) p.rect(x, 4, 3, 30, c.body);              // the handles
      bevelRect(p, 48, 0, 22, 10, c.body);                                // the screen
      p.rect(52, 2, 14, 5, "#7dff7d");
      p.rect(0, 34, 70, 12, shade(c.body, -0.2));                         // the base
      p.rect(2, 32, 66, 4, "#2b2d42");                                    // the belt
      for (let x = 6; x < 66; x += 8) p.rect(x, 33, 3, 1, "#4a4a5a");
      p.outline();
    },
  },

  // ================= PLANTS =================

  hangingPlant: {
    w: 30, h: 52, wall: true,
    draw(p, c) {
      for (const [x1, x2] of [[15, 6], [15, 24]]) {                       // macramé strings
        for (let y = 0; y < 18; y++) p.px(Math.round(x1 + ((x2 - x1) * y) / 18), y, "#e9dcc0");
      }
      p.ellipse(15, 22, 10, 7, c.leaves);
      for (const [x, y] of [[6, 28], [4, 34], [7, 40], [24, 28], [26, 36], [23, 44], [15, 30]]) drawLeaf(p, x, y, 3, 2, c.leaves);   // trailing vines
      p.rect(7, 22, 16, 8, c.pot);
      p.rect(7, 22, 16, 2, shade(c.pot, 0.2));
      p.outline();
    },
  },

  bonsai: {
    w: 22, h: 18, small: true,
    draw(p, c) {
      p.ellipse(7, 5, 6, 4, c.leaves); p.ellipse(15, 4, 5, 3, c.leaves);   // flat cloud-like leaves
      p.rect(10, 6, 2, 6, "#6d4c33"); p.rect(8, 8, 3, 1, "#6d4c33");
      p.rect(2, 12, 18, 6, c.pot); p.rect(2, 12, 18, 1, shade(c.pot, 0.25));
      p.outline();
    },
  },

  monstera: {
    w: 44, h: 68,
    draw(p, c) {
      const leaves = [[12, 14, 10, 8], [32, 10, 11, 9], [22, 24, 12, 9], [10, 34, 9, 7], [34, 32, 10, 7]];
      for (const [x, y, rx, ry] of leaves) {
        p.rect(x, y, 1, 44 - y, shade(c.leaves, -0.3));                   // stems
        drawLeaf(p, x, y, rx, ry, c.leaves);
        p.px(x - 3, y - 1, shade(c.leaves, -0.5)); p.px(x + 3, y + 1, shade(c.leaves, -0.5));   // the famous holes
      }
      p.rect(10, 48, 24, 18, c.pot);
      p.rect(8, 46, 28, 4, shade(c.pot, 0.15));
      p.rect(10, 62, 24, 4, shade(c.pot, -0.2));
      p.outline();
    },
  },

  terrarium: {
    w: 18, h: 18, small: true,
    draw(p) {
      p.ellipse(9, 9, 8, 8, "#d8f0e8");                                   // the glass globe
      p.ellipse(9, 13, 6, 3, "#8a6a4a");                                  // soil
      p.ellipse(7, 10, 2, 3, "#4c9a4c"); p.ellipse(11, 11, 2, 2, "#6fbf5f");   // moss and a fern
      p.rect(4, 3, 2, 4, "rgba(255,255,255,0.8)");                         // shine
      p.rect(3, 16, 12, 2, "#8a6a4a");
      p.outline(-0.35);
    },
  },

  // ================= PETS =================

  catTree: {
    w: 48, h: 88,
    draw(p, c) {
      for (const x of [10, 32]) { p.rect(x, 10, 6, 74, "#d6c39a"); for (let y = 12; y < 84; y += 3) p.rect(x, y, 6, 1, "#bfa877"); }   // scratching posts
      roundRectF(p, 0, 4, 28, 8, c.carpet);                               // the platforms
      roundRectF(p, 22, 32, 26, 8, c.carpet);
      roundRectF(p, 2, 56, 30, 8, c.carpet);
      p.ellipse(14, 2, 8, 3, shade(c.carpet, 0.2));                       // a bed on top
      roundRectF(p, 0, 82, 48, 6, c.carpet);                              // the base
      p.ellipse(40, 46, 3, 3, "#ffd166"); p.rect(40, 40, 1, 6, "#9a9a9a");   // a dangling toy
      p.outline();
    },
  },

  petBed: {
    w: 40, h: 22,
    draw(p, c) {
      p.ellipse(20, 12, 19, 10, c.bed);                                    // the soft rim
      p.ellipse(20, 11, 14, 6, shade(c.bed, -0.3));
      p.ellipse(20, 12, 13, 5, "#f4f1ea");                                 // the cushion
      p.rect(14, 10, 4, 2, "#ffd166");                                     // a bone toy
      p.outline();
    },
  },

  birdcage: {
    w: 28, h: 56,
    draw(p, c) {
      for (let x = 3; x < 26; x += 3) p.rect(x, 8, 1, 22, c.metal);        // the bars
      p.ellipse(14, 8, 11, 7, c.metal); p.ellipse(14, 9, 9, 5, "#f4f1ea");
      p.rect(13, 0, 2, 3, c.metal);                                          // the hook
      p.rect(2, 28, 24, 3, c.metal);                                         // the bottom
      p.rect(8, 16, 8, 1, "#8a5d36");                                        // the perch...
      p.rect(9, 11, 5, 5, "#2a9d8f"); p.px(14, 12, "#ff9f1c"); p.px(11, 12, OUTLINE);   // ...and a bird
      p.rect(13, 31, 2, 20, c.metal); p.rect(6, 51, 16, 3, c.metal);       // the stand
      p.outline();
    },
  },
});
