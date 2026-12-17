// =========================================================
// MORE YARD SPRITES (2026-12-12): 16 more things for the yard.
// Same rules as sprites-yard.js. Their feet must land on the grass
// (y 236 to 324 in the world: DECORATION_LOOKS in yard.js).
// Variant "on": the fire pit burns big (while you use it).
// =========================================================

// A round fruit tree (apple, cherry): trunk, a big leafy crown, and dots of fruit or blossom
function drawFruitTree(p, c, dotColor, dots) {
  // ART PASS (2026-12-18): a canopy made of leafy lobes, each lit from the upper left
  // (drawn in 3 passes: all shadows, all middles, all lights, so they melt into one crown),
  // a trunk with bark and two branches, round fruit with a shine (or blossoms with petals).
  const t = c.trunk;
  p.rect(36, 62, 10, 46, t);                                            // trunk
  p.rect(36, 62, 3, 46, shade(t, 0.2));
  p.rect(43, 62, 3, 46, shade(t, -0.25));
  for (let y = 70; y < 104; y += 6) p.rect(39 + (y % 4), y, 3, 1, shade(t, -0.3));   // bark
  for (let i = 0; i < 12; i++) { p.px(36 - Math.floor(i / 2), 62 - i, t); p.px(37 - Math.floor(i / 2), 62 - i, t); }   // branches
  for (let i = 0; i < 10; i++) { p.px(45 + Math.floor(i / 2), 62 - i, shade(t, -0.15)); p.px(46 + Math.floor(i / 2), 62 - i, shade(t, -0.15)); }
  p.rect(30, 106, 22, 3, shade(t, -0.15));                              // root flare
  p.rect(27, 108, 7, 2, shade(t, -0.3)); p.rect(48, 108, 7, 2, shade(t, -0.3));
  drawCanopy(p, [[40, 40, 17], [24, 46, 14], [57, 45, 14], [30, 26, 14], [51, 26, 13], [40, 14, 12], [14, 36, 9], [66, 34, 9], [40, 54, 13]], c.leaves, 5);
  if (dotColor === "#ffffff") {                                         // cherry: little white blossoms
    for (let i = 0; i < dots * 2; i++) {
      const x = 8 + Math.floor(hash(i * 13 + 1) * 66), y = 4 + Math.floor(hash(i * 7 + 3) * 60);
      if (((x - 40) / 34) ** 2 + ((y - 36) / 32) ** 2 > 0.85) continue;
      p.px(x, y, "#ffffff"); p.px(x + 1, y, "#fff0f5"); p.px(x, y + 1, "#fff0f5"); p.px(x + 1, y + 1, shade(c.leaves, -0.2));
    }
  } else {
    for (let i = 0; i < dots; i++) {                                    // round fruit with a shine
      const x = 10 + Math.floor(hash(i * 13 + 1) * 60), y = 12 + Math.floor(hash(i * 7 + 3) * 48);
      if (((x - 40) / 32) ** 2 + ((y - 36) / 30) ** 2 > 0.8) continue;
      p.rect(x, y + 1, 4, 2, dotColor); p.rect(x + 1, y, 2, 4, dotColor);
      p.rect(x + 2, y + 2, 2, 2, shade(dotColor, -0.3));
      p.px(x + 1, y + 1, shade(dotColor, 0.55));
      p.px(x + 2, y - 1, "#5e3a1e");                                    // the stem
    }
  }
  p.outline();
  p.ellipse(41, 111, 28, 3, "rgba(0,0,0,0.2)");                       // shadow
}

// A leafy crown from round lobes [x, y, r]: shadows first, then the middle tone, then the
// sunlit top-left of each lobe, then little leaf marks. Used by the fruit trees.
function drawCanopy(p, lobes, leaf, seed) {
  for (const [x, y, r] of lobes) p.ellipse(x + 1, y + 2, r, r - 1, shade(leaf, -0.38));
  for (const [x, y, r] of lobes) p.ellipse(x, y, r - 1, r - 2, shade(leaf, -0.08));
  for (const [x, y, r] of lobes) p.ellipse(x - Math.round(r / 4), y - Math.round(r / 4), Math.round(r * 0.6), Math.round(r * 0.55), shade(leaf, 0.12));
  for (const [x, y, r] of lobes) p.ellipse(x - Math.round(r / 3), y - Math.round(r / 3), Math.max(1, Math.round(r * 0.25)), Math.max(1, Math.round(r * 0.22)), shade(leaf, 0.26));
  lobes.forEach(([x, y, r], k) => {
    for (let i = 0; i < r; i++) {
      const lx = x - r + Math.floor(hash(seed + k * 9.1 + i * 1.3) * r * 2), ly = y - r + Math.floor(hash(seed + k * 4.7 + i * 2.1) * r * 2);
      if ((lx - x) ** 2 + (ly - y) ** 2 < (r - 3) ** 2) p.rect(lx, ly, 2, 1, shade(leaf, hash(k + i * 0.7) > 0.5 ? 0.22 : -0.24));
    }
  });
}

Object.assign(FURNITURE_SPRITES, {

  // ================= FLOWERS & TREES =================

  appleTree: { w: 82, h: 114, draw(p, c) { drawFruitTree(p, c, "#e63946", 16); } },

  cherryTree: { w: 82, h: 114, draw(p, c) { drawFruitTree(p, { ...c, leaves: c.blossom }, "#ffffff", 22); } },

  vegetablePatch: {
    w: 72, h: 38,
    draw(p, c) {
      bevelRect(p, 0, 10, 72, 28, c.wood);                             // the raised wooden bed
      p.rect(3, 12, 66, 22, "#6b4a32");                                 // soil
      for (let x = 8; x < 68; x += 12) {                                // rows: carrots, lettuce, tomatoes
        p.rect(x, 4, 2, 10, "#4c9a4c"); p.rect(x - 2, 6, 6, 3, "#6fbf5f");
        p.rect(x, 14, 2, 3, "#f77f00");
      }
      for (const x of [14, 38, 62]) { p.ellipse(x, 24, 4, 3, "#6fbf5f"); p.px(x, 26, "#e63946"); }
      p.outline();
    },
  },

  lavender: {
    w: 42, h: 26,
    draw(p, c) {
      p.ellipse(21, 20, 20, 6, "#6a994e");                              // the bush
      for (let i = 0; i < 11; i++) {                                    // purple spikes
        const x = 4 + i * 3.4 | 0, h = 8 + Math.floor(hash(i * 5) * 8);
        p.rect(x, 18 - h, 1, h, "#6a994e");
        p.rect(x - 1, 18 - h, 3, 5, c.flowers);
        p.px(x, 18 - h, shade(c.flowers, 0.3));
      }
      p.outline(-0.4);
    },
  },

  // ================= OUTDOOR FUN =================

  hammock: {
    w: 92, h: 52,
    draw(p, c) {
      for (const x of [2, 84]) { p.rect(x, 0, 6, 52, c.wood); p.rect(x, 0, 2, 52, shade(c.wood, 0.2)); }   // two posts
      for (let x = 8; x < 84; x++) {                                    // the cloth sags in the middle
        const sag = Math.round(Math.sin(((x - 8) / 76) * Math.PI) * 16);
        p.rect(x, 12 + sag, 1, 8, (Math.floor(x / 6) % 2) ? c.cloth : shade(c.cloth, 0.3));   // stripes
      }
      p.ellipse(30, 22, 8, 3, "#f4f1ea");                               // a pillow
      p.outline();
    },
  },

  firePit: {
    w: 50, h: 40,
    draw(p, c, variant) {
      const on = variant === "on";
      p.ellipse(25, 32, 24, 8, "#7a7368");                               // stones all around
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        p.ellipse(25 + Math.round(Math.cos(a) * 21), 32 + Math.round(Math.sin(a) * 6), 4, 3, i % 2 ? "#a39c8f" : "#8e887d");
      }
      p.ellipse(25, 31, 15, 4, "#2b1d14");
      p.rect(15, 28, 20, 3, "#6d4c33");                                  // logs
      const big = on ? 1.6 : 1;                                          // the fire
      p.ellipse(25, Math.round(24 - 4 * big), Math.round(7 * big), Math.round(9 * big), "#f77f00");
      p.ellipse(25, Math.round(26 - 2 * big), Math.round(4 * big), Math.round(6 * big), "#ffd166");
      p.outline();
      if (on) for (const [x, y] of [[22, 2], [28, 0], [25, 4]]) p.rect(x, y, 2, 2, "rgba(255,255,255,0.6)");   // smoke
    },
  },

  swing: {
    w: 60, h: 76,
    draw(p, c) {
      p.rect(0, 0, 60, 5, c.frame);                                     // the top bar
      for (const [x1, x2] of [[6, 0], [6, 12], [54, 48], [54, 60]]) {   // A-frame legs
        for (let y = 4; y < 76; y++) p.rect(Math.round(x1 + ((x2 - x1) * (y - 4)) / 72), y, 3, 1, shade(c.frame, -0.1));
      }
      for (const x of [22, 38]) p.rect(x, 5, 1, 50, "#8a7a5c");         // the ropes
      bevelRect(p, 18, 54, 25, 4, c.seat);                               // the seat
      p.outline();
    },
  },

  picnicTable: {
    w: 76, h: 42,
    draw(p, c) {
      bevelRect(p, 4, 4, 68, 12, c.wood);
      for (let x = 4; x < 72; x += 6) for (let y = 4; y < 16; y += 4) {   // a checked tablecloth
        if (((x - 4) / 6 + (y - 4) / 4) % 2 === 0) p.rect(x, y, 6, 4, "#e63946");
        else p.rect(x, y, 6, 4, "#f4f1ea");
      }
      p.rect(4, 16, 68, 4, "#c9343f");
      bevelRect(p, 0, 26, 76, 5, c.wood);                                 // the bench in front
      for (const x of [10, 62]) p.rect(x, 20, 4, 22, shade(c.wood, -0.25));
      p.ellipse(56, 2, 6, 2, "#c58b4e"); p.rect(52, 1, 8, 2, "#d4a373");   // a picnic basket's bread
      p.outline();
    },
  },

  sandbox: {
    w: 66, h: 34,
    draw(p, c) {
      bevelRect(p, 0, 8, 66, 26, c.wood);
      p.rect(4, 10, 58, 20, "#f2d9a0");                                   // sand
      for (let i = 0; i < 16; i++) p.px(6 + Math.floor(hash(i * 3) * 54), 11 + Math.floor(hash(i * 5 + 2) * 18), "#e0c27c");
      p.ellipse(22, 18, 6, 4, "#e9cf95");                                 // a sand castle...
      p.rect(19, 12, 6, 6, "#e0c27c"); p.rect(21, 9, 1, 3, "#e63946");
      p.rect(44, 14, 7, 8, "#4ea8de"); p.rect(43, 13, 9, 2, "#3d7cc9");    // ...and a bucket
      p.outline();
    },
  },

  sunLounger: {
    w: 66, h: 34,
    draw(p, c) {
      for (let x = 0; x < 18; x++) p.rect(x + 2, 20 - x, 6, 3, c.cloth);  // the raised back
      p.rect(18, 16, 46, 6, c.cloth);                                      // the long seat
      for (let x = 20; x < 64; x += 6) p.rect(x, 16, 3, 6, shade(c.cloth, 0.3));   // stripes
      p.rect(2, 22, 62, 3, c.wood);
      for (const x of [6, 56]) p.rect(x, 25, 3, 9, shade(c.wood, -0.25));
      p.rect(48, 8, 5, 8, "#8fd3ff"); p.rect(48, 6, 5, 2, "#ff7eb6");     // a cool drink
      p.outline();
    },
  },

  // ================= YARD DECOR =================

  stringLights: {
    w: 164, h: 64,
    draw(p, c) {
      for (const x of [0, 158]) { p.rect(x, 0, 5, 64, c.pole); p.rect(x, 0, 2, 64, shade(c.pole, 0.2)); }
      const bulbs = ["#ffd166", "#ff9f1c", "#ffe8a3"];
      for (let x = 5; x < 158; x++) {                                     // the wire droops between the poles
        const y = 4 + Math.round(Math.sin(((x - 5) / 153) * Math.PI) * 18);
        p.px(x, y, "#4a4a4a");
        if (x % 12 === 6) {
          p.rect(x - 2, y + 1, 5, 6, "rgba(255,230,150,0.3)");          // soft glow
          p.rect(x - 1, y + 1, 3, 4, bulbs[(x / 12 | 0) % 3]);
        }
      }
    },
  },

  windChime: {
    w: 20, h: 54,
    draw(p, c) {
      p.rect(2, 0, 3, 54, "#6d4c33"); p.rect(2, 0, 14, 3, "#6d4c33");    // a little hook post
      p.rect(13, 3, 1, 6, "#8a7a5c");
      p.ellipse(13, 10, 6, 2, c.metal);
      for (const [x, h] of [[9, 14], [12, 18], [15, 12], [18, 16]]) {   // the tubes
        p.rect(x, 12, 1, 4, "#8a7a5c");
        p.rect(x - 1, 16, 2, h, c.metal); p.px(x - 1, 16, shade(c.metal, 0.4));
      }
      p.rect(0, 50, 7, 4, "#6d4c33");
      p.outline();
    },
  },

  birdhouse: {
    w: 24, h: 60,
    draw(p, c) {
      p.rect(10, 26, 4, 34, "#6d4c33");                                  // the pole
      for (let y = 0; y < 10; y++) p.rect(12 - y - 2, y, (y + 2) * 2, 1, c.roof);   // the roof
      p.rect(3, 10, 18, 16, c.walls);
      p.ellipse(12, 16, 3, 3, "#2b1d14");                                 // the hole
      p.rect(11, 21, 3, 2, "#8a5d36");                                    // the perch
      p.rect(15, 5, 4, 3, "#4ea8de"); p.px(19, 6, "#ff9f1c");             // a bird on the roof
      p.outline();
    },
  },

  fountain: {
    w: 52, h: 60,
    draw(p, c) {
      p.ellipse(26, 50, 25, 9, c.stone);                                  // the big basin
      p.ellipse(26, 48, 21, 6, "#7fbfdc");
      p.rect(22, 24, 8, 24, c.stone); p.rect(22, 24, 2, 24, shade(c.stone, 0.2));   // the column
      p.ellipse(26, 24, 13, 4, c.stone); p.ellipse(26, 23, 10, 2, "#7fbfdc");       // the small basin
      p.rect(25, 6, 2, 16, "#bfe3f0");                                    // the water jet...
      for (const [x, y] of [[20, 10], [32, 10], [17, 16], [35, 16]]) p.rect(x, y, 2, 2, "#bfe3f0");   // ...falling down
      p.ellipse(26, 5, 3, 2, "#e0f3fa");
      p.outline();
    },
  },

  stonePath: {
    w: 66, h: 26, flat: true,
    draw(p, c) {
      for (const [x, y, rx, ry] of [[8, 18, 7, 4], [24, 10, 8, 5], [40, 18, 7, 4], [57, 9, 8, 5]]) {
        p.ellipse(x, y, rx, ry, c.stone);
        p.ellipse(x - 1, y - 1, rx - 3, ry - 2, shade(c.stone, 0.15));
      }
      p.outline(-0.35);
    },
  },

  gardenArch: {
    w: 66, h: 84,
    draw(p, c) {
      for (let a = 0; a <= 32; a++) {                                       // the arch: a half circle on two posts
        const t = (a / 32) * Math.PI;
        p.rect(Math.round(31 - Math.cos(t) * 27), Math.round(28 - Math.sin(t) * 26), 4, 4, c.wood);
      }
      for (const x of [2, 58]) p.rect(x, 28, 6, 56, c.wood);
      for (let i = 0; i < 26; i++) {                                         // vines with roses
        const t = hash(i * 9) * Math.PI;
        const onPost = i % 3 === 0;
        const x = onPost ? (i % 2 ? 4 : 60) : Math.round(33 - Math.cos(t) * 27);
        const y = onPost ? 30 + Math.floor(hash(i * 4) * 50) : Math.round(30 - Math.sin(t) * 26);
        p.rect(x - 1, y, 4, 3, "#4c9a4c");
        if (i % 2 === 0) p.rect(x, y - 1, 3, 3, c.roses);
      }
      p.outline();
    },
  },
});
