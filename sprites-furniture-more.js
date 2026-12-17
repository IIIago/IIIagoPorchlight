// =========================================================
// MORE FURNITURE SPRITES (pixel art)
// Furniture for every kind of player: the reader, the gamer,
// the musician, the artist, the athlete, the plant lover...
// Same rules as sprites-furniture.js (w, h, flat, wall,
// surface, small, draw). They join FURNITURE_SPRITES.
// =========================================================

// A few book colors, used on the bookshelf
const BOOK_COLORS = ["#e76f51", "#2a9d8f", "#e9c46a", "#264653", "#9b5de5", "#f4a261", "#d62828", "#3d5a80"];

Object.assign(FURNITURE_SPRITES, {

  // ---------- SMALL THINGS (they can stand on a desk or table) ----------

  mug: {
    w: 12, h: 14, small: true,
    draw(p, c) {
      roundRectF(p, 1, 3, 8, 10, c.cup);
      p.rect(1, 4, 2, 8, shade(c.cup, 0.25));
      p.rect(2, 3, 6, 2, "#4a2c1a");                 // coffee
      p.rect(9, 5, 2, 5, shade(c.cup, -0.2));        // handle
      p.outline();
      p.px(4, 1, "rgba(255,255,255,0.6)");           // steam
      p.px(5, 0, "rgba(255,255,255,0.5)");
    },
  },

  cactus: {
    w: 14, h: 20, small: true,
    draw(p, c) {
      roundRectF(p, 4, 2, 6, 11, c.plant);           // body
      p.rect(5, 3, 1, 9, shade(c.plant, 0.25));
      p.rect(1, 6, 3, 2, c.plant); p.rect(1, 3, 2, 4, c.plant);     // left arm
      p.rect(10, 8, 3, 2, c.plant); p.rect(11, 5, 2, 4, c.plant);   // right arm
      for (const [x, y] of [[8, 4], [6, 8], [8, 10], [2, 4], [12, 6]]) p.px(x, y, shade(c.plant, 0.45));   // spikes
      p.px(6, 1, "#ff7eb6");                          // a little flower
      p.rect(2, 13, 10, 6, c.pot);
      p.rect(1, 12, 12, 2, shade(c.pot, 0.15));
      p.rect(2, 17, 10, 2, shade(c.pot, -0.2));
      p.outline();
    },
  },

  fishbowl: {
    w: 22, h: 20, small: true,
    draw(p, c) {
      p.ellipse(11, 11, 10, 8, c.water);
      p.ellipse(11, 5, 7, 2, shade(c.water, 0.3));   // water surface
      p.rect(4, 15, 14, 2, "#c9b38a");               // pebbles
      p.px(6, 15, "#e76f51"); p.px(12, 16, "#2a9d8f");
      p.rect(7, 10, 5, 3, c.fish);                   // the fish
      p.rect(12, 9, 2, 5, shade(c.fish, -0.15));     // its tail
      p.px(8, 10, OUTLINE);
      p.rect(4, 7, 1, 4, "rgba(255,255,255,0.7)");   // glass shine
      p.rect(6, 1, 10, 2, "#d8f3fb");                // rim
      p.outline(-0.45);
    },
  },

  recordPlayer: {
    w: 30, h: 20, small: true,
    draw(p, c, variant) {
      p.rect(0, 6, 30, 9, shade(c.case, 0.15));      // top
      p.rect(0, 15, 30, 4, shade(c.case, -0.2));     // front
      p.ellipse(12, 10, 9, 3, "#2b2b2b");            // the record
      p.ellipse(12, 10, 6, 2, "#3d3d3d");
      p.ellipse(12, 10, 2, 1, "#d62828");            // its label
      p.rect(23, 7, 2, 2, "#9a9a9a");                // the arm
      p.rect(20, 9, 4, 1, "#9a9a9a");
      p.rect(24, 16, 3, 1, "#7fff7f");               // power light
      if (variant === "on") {                        // music notes!
        p.rect(25, 0, 1, 4, OUTLINE); p.rect(23, 3, 2, 2, OUTLINE);
        p.rect(4, 1, 1, 3, OUTLINE); p.rect(2, 3, 2, 2, OUTLINE);
      }
      p.outline();
    },
  },

  // ---------- TABLES AND STORAGE ----------

  nightstand: {
    w: 32, h: 36, surface: { y1: 2, y2: 11 },
    draw(p, c) {
      p.rect(0, 0, 32, 12, shade(c.wood, 0.18));
      woodGrain(p, 0, 0, 32, 12, shade(c.wood, 0.18), 11);
      p.rect(0, 11, 32, 1, shade(c.wood, 0.35));
      p.rect(0, 12, 32, 20, shade(c.wood, -0.1));
      bevelRect(p, 3, 15, 26, 7, c.wood);
      bevelRect(p, 3, 23, 26, 7, c.wood);
      p.rect(15, 18, 3, 1, "#e9c46a");
      p.rect(15, 26, 3, 1, "#e9c46a");
      p.rect(2, 32, 4, 4, shade(c.wood, -0.35));
      p.rect(26, 32, 4, 4, shade(c.wood, -0.35));
      p.outline();
    },
  },

  coffeeTable: {
    w: 72, h: 36, surface: { y1: 2, y2: 17 },
    draw(p, c) {
      p.rect(4, 22, 5, 14, shade(c.wood, -0.3));     // legs
      p.rect(63, 22, 5, 14, shade(c.wood, -0.3));
      p.rect(8, 28, 56, 3, shade(c.wood, -0.15));    // lower shelf...
      p.rect(14, 25, 14, 3, "#e76f51");              // ...with magazines
      p.rect(16, 24, 14, 2, "#3d5a80");
      p.rect(0, 0, 72, 18, shade(c.wood, 0.18));     // top
      woodGrain(p, 0, 0, 72, 18, shade(c.wood, 0.18), 21);
      p.rect(0, 17, 72, 2, shade(c.wood, 0.35));
      p.rect(0, 19, 72, 4, shade(c.wood, -0.12));    // front edge
      p.outline();
    },
  },

  bookshelf: {
    w: 56, h: 96,
    draw(p, c) {
      p.rect(0, 0, 56, 96, shade(c.wood, -0.05));
      p.rect(4, 4, 48, 86, shade(c.wood, -0.5));     // dark inside
      // Three shelves full of books
      for (const [row, shelfY] of [[0, 26], [1, 50], [2, 74]]) {
        let x = 5;
        let i = row * 10;
        while (x < 50) {
          const w = 3 + Math.floor(hash(i * 3.3) * 3);
          const h = 13 + Math.floor(hash(i * 1.7) * 7);
          if (x + w > 51) break;
          const color = BOOK_COLORS[Math.floor(hash(i * 5.1) * BOOK_COLORS.length)];
          p.rect(x, shelfY - h, w, h, color);
          p.rect(x, shelfY - h, 1, h, shade(color, 0.25));
          p.rect(x, shelfY - h + 3, w, 1, shade(color, -0.3));
          x += w + (hash(i) > 0.85 ? 3 : 0);
          i++;
        }
        p.rect(0, shelfY, 56, 4, c.wood);            // the shelf board
        p.rect(0, shelfY, 56, 1, shade(c.wood, 0.25));
      }
      // Bottom: a box and a little trophy
      p.rect(8, 82, 18, 10, "#c9a66b");
      p.rect(8, 82, 18, 2, "#e0c48f");
      p.rect(38, 84, 6, 4, "#d4a017");
      p.rect(40, 88, 2, 2, "#b08d3a");
      p.rect(38, 90, 6, 2, "#8a6446");
      p.rect(0, 0, 56, 4, shade(c.wood, 0.2));       // top board
      p.rect(0, 92, 56, 4, shade(c.wood, -0.3));     // base
      p.outline();
    },
  },

  wardrobe: {
    w: 64, h: 108,
    // ART PASS: wood grain, a carved crown, raised panels with a light top-left and dark
    // bottom-right edge, brass handles, a little shadow between the doors.
    draw(p, c) {
      const w = c.wood;
      p.rect(0, 4, 64, 96, w);
      woodGrain(p, 0, 4, 64, 96, w, 11);
      p.rect(0, 0, 64, 7, shade(w, 0.18));                                // crown
      p.rect(0, 0, 64, 1, shade(w, 0.38));
      p.rect(2, 5, 60, 2, shade(w, -0.2));
      for (let x = 4; x < 60; x += 6) p.rect(x, 2, 3, 2, shade(w, 0.05));  // carved dentils
      for (const x of [3, 33]) {                                          // two doors with raised panels
        p.rect(x, 9, 28, 88, shade(w, 0.04));
        p.rect(x, 9, 28, 1, shade(w, 0.25)); p.rect(x, 9, 1, 88, shade(w, 0.18));
        for (const [py, ph] of [[13, 32], [50, 42]]) {
          p.rect(x + 4, py, 20, ph, shade(w, -0.1));
          p.rect(x + 6, py + 2, 16, ph - 4, shade(w, 0.06));
          p.rect(x + 4, py, 20, 1, shade(w, -0.3)); p.rect(x + 4, py, 1, ph, shade(w, -0.3));
          p.rect(x + 4, py + ph - 1, 20, 1, shade(w, 0.28)); p.rect(x + 23, py, 1, ph, shade(w, 0.2));
        }
      }
      p.rect(31, 9, 2, 88, shade(w, -0.45));                              // the gap between the doors
      for (const hx of [27, 35]) {                                        // brass handles
        p.rect(hx, 48, 2, 9, "#b8860b"); p.rect(hx, 48, 1, 9, "#f0c75e");
        p.rect(hx - 1, 47, 4, 1, "#8a6508"); p.rect(hx - 1, 57, 4, 1, "#8a6508");
      }
      p.rect(0, 98, 64, 6, shade(w, -0.3));                               // base and feet
      p.rect(0, 98, 64, 1, shade(w, -0.1));
      p.rect(2, 104, 6, 4, shade(w, -0.45));
      p.rect(56, 104, 6, 4, shade(w, -0.45));
      p.outline();
    },
  },

  // ---------- KITCHEN ----------

  fridge: {
    w: 40, h: 76,
    draw(p, c, variant) {
      roundRectF(p, 0, 0, 40, 76, c.body);
      p.rect(36, 2, 3, 72, shade(c.body, -0.15));    // shadow side
      p.rect(1, 1, 2, 74, shade(c.body, 0.2));
      p.rect(0, 24, 40, 2, shade(c.body, -0.3));     // freezer line
      if (variant === "open") {
        // Open: we see inside, with light, shelves and snacks
        p.rect(3, 27, 34, 46, "#d9f0fa");
        p.rect(3, 27, 34, 3, "#ffffff");
        for (const y of [42, 57]) p.rect(3, y, 34, 2, "#a8c8d8");
        p.rect(6, 33, 5, 9, "#e63946"); p.rect(13, 35, 5, 7, "#2a9d8f"); p.rect(24, 36, 8, 6, "#e9c46a");
        p.rect(6, 49, 10, 8, "#f4a261"); p.rect(20, 50, 6, 7, "#9b5de5");
        p.rect(8, 64, 20, 6, "#7cb35b");
      } else {
        p.rect(32, 30, 2, 22, shade(c.body, -0.4)); // handles
        p.rect(32, 8, 2, 12, shade(c.body, -0.4));
        p.rect(8, 36, 4, 4, "#e63946");              // magnets
        p.rect(15, 40, 4, 4, "#ffd93d");
        p.rect(9, 46, 8, 6, "#f4f1ea");              // a note
        p.rect(10, 48, 6, 1, "#9aa1ab");
      }
      p.outline();
    },
  },

  // ---------- ON THE WALL ----------

  poster: {
    w: 36, h: 48, wall: true,
    draw(p, c) {
      p.rect(0, 0, 36, 48, c.paper);
      p.rect(2, 2, 32, 44, shade(c.paper, 0.1));
      p.ellipse(18, 18, 11, 11, c.art);              // a big sun...
      p.ellipse(18, 18, 7, 7, shade(c.art, 0.3));
      for (const [x, y] of [[16, 10], [14, 16], [17, 16], [15, 22]]) p.rect(x, y, 4, 6, "#d62828");   // ...with a lightning bolt
      p.rect(6, 34, 24, 3, c.art);                   // the band's name
      p.rect(9, 39, 18, 2, shade(c.art, -0.2));
      p.outline();
      p.rect(0, 0, 4, 2, "rgba(255,255,255,0.6)");   // tape
      p.rect(32, 0, 4, 2, "rgba(255,255,255,0.6)");
    },
  },

  clock: {
    w: 24, h: 24, wall: true,
    draw(p, c) {
      p.ellipse(12, 12, 11, 11, c.frame);
      p.ellipse(12, 12, 9, 9, "#f4f1ea");
      for (const [x, y] of [[12, 4], [20, 12], [12, 20], [4, 12]]) p.px(x, y, OUTLINE);   // 12, 3, 6, 9
      p.rect(12, 6, 1, 6, OUTLINE);                  // hands
      p.rect(12, 12, 5, 1, OUTLINE);
      p.px(12, 12, "#d62828");
      p.outline();
    },
  },

  painting: {
    w: 56, h: 40, wall: true,
    draw(p, c) {
      p.rect(0, 0, 56, 40, c.frame);
      p.rect(0, 0, 56, 1, shade(c.frame, 0.35));
      p.rect(2, 2, 52, 36, shade(c.frame, -0.25));
      p.rect(4, 4, 48, 20, c.sky);                   // a landscape: sky...
      p.rect(4, 4, 48, 6, shade(c.sky, -0.1));
      p.ellipse(42, 11, 4, 4, "#ffd93d");
      for (let x = 4; x < 52; x++) {                 // ...mountains...
        const top = 24 - Math.max(0, 12 - Math.abs(x - 18)) - Math.max(0, 9 - Math.abs(x - 36));
        p.rect(x, top, 1, 24 - top, x < 27 ? "#6c757d" : "#7d8790");
        if (top < 16) p.px(x, top, "#ffffff");       // snow
      }
      p.rect(4, 24, 48, 6, "#6a994e");               // ...grass and a lake
      p.rect(4, 30, 48, 6, "#4ea8de");
      p.rect(10, 32, 10, 1, "#a8d8ee");
      p.outline();
    },
  },

  // ---------- TECH AND GAMES ----------

  arcade: {
    w: 40, h: 80,
    draw(p, c, variant) {
      p.rect(2, 0, 36, 80, c.cabinet);
      p.rect(2, 0, 3, 80, shade(c.cabinet, 0.2));
      p.rect(35, 0, 3, 80, shade(c.cabinet, -0.3));
      p.rect(4, 3, 32, 10, "#ffd93d");               // the sign on top
      p.rect(8, 6, 24, 4, "#e76f51");
      p.rect(5, 15, 30, 24, "#111111");              // screen
      if (variant === "on1" || variant === "on2") {
        const f = variant === "on2" ? 2 : 0;
        p.rect(7, 17, 26, 20, "#1b263b");
        for (const x of [10, 18, 26]) p.rect(x + f, 20, 4, 3, "#7cfc00");   // aliens
        p.rect(18 - f, 32, 5, 3, "#4ea8de");                                 // your ship
        p.rect(20 - f, 26, 1, 4, "#ffffff");                                 // a shot
      } else {
        p.rect(7, 17, 26, 20, "#22313f");
        p.rect(9, 19, 6, 1, "rgba(255,255,255,0.25)");
      }
      p.rect(0, 40, 40, 10, shade(c.cabinet, 0.12));   // control panel
      p.rect(0, 40, 40, 1, shade(c.cabinet, 0.35));
      p.rect(9, 42, 2, 4, "#2b2b2b");                // joystick
      p.ellipse(10, 42, 2, 2, "#d62828");
      p.ellipse(24, 45, 2, 1, "#ffd93d");            // buttons
      p.ellipse(31, 45, 2, 1, "#4ea8de");
      p.rect(16, 58, 8, 7, "#222222");               // coin slot
      p.rect(19, 60, 2, 3, "#ff9f1c");
      p.rect(2, 76, 36, 4, shade(c.cabinet, -0.4));
      p.outline();
    },
  },

  // ---------- HOBBIES ----------

  guitar: {
    w: 24, h: 52,
    draw(p, c) {
      p.rect(4, 44, 2, 8, "#3d3d3d");                // stand
      p.rect(18, 44, 2, 8, "#3d3d3d");
      p.rect(4, 44, 16, 2, "#3d3d3d");
      p.rect(10, 4, 4, 26, "#5c4033");               // neck
      p.rect(9, 0, 6, 5, "#4a3428");                 // head with tuning pegs
      p.px(8, 1, "#d9d9d9"); p.px(8, 3, "#d9d9d9"); p.px(15, 1, "#d9d9d9"); p.px(15, 3, "#d9d9d9");
      p.ellipse(12, 31, 7, 6, c.body);               // body
      p.ellipse(12, 41, 9, 7, c.body);
      p.ellipse(10, 39, 4, 3, shade(c.body, 0.2));
      p.ellipse(12, 35, 2, 2, "#2b1d14");            // sound hole
      p.rect(9, 44, 6, 1, "#2b1d14");                // bridge
      p.rect(11, 2, 1, 42, "rgba(255,255,255,0.5)"); // strings
      p.rect(13, 2, 1, 42, "rgba(255,255,255,0.5)");
      p.outline();
    },
  },

  piano: {
    w: 80, h: 64,
    draw(p, c) {
      p.rect(0, 0, 80, 8, shade(c.wood, 0.2));       // top
      p.rect(0, 0, 80, 1, shade(c.wood, 0.4));
      p.rect(0, 8, 80, 30, c.wood);
      p.rect(30, 12, 20, 16, "#f4f1ea");             // sheet music
      for (let y = 15; y < 27; y += 3) p.rect(32, y, 16, 1, "#9aa1ab");
      p.rect(0, 38, 80, 4, shade(c.wood, 0.25));     // keyboard shelf
      p.rect(2, 42, 76, 8, "#f4f1ea");               // white keys
      for (let x = 2; x < 78; x += 4) p.rect(x, 42, 1, 8, "#c9c2b6");
      for (let x = 4; x < 76; x += 4) {              // black keys (pattern 2-3)
        const k = Math.floor((x - 4) / 4) % 7;
        if (k !== 2 && k !== 6) p.rect(x + 1, 42, 2, 5, "#1b1c2e");
      }
      p.rect(4, 50, 72, 10, shade(c.wood, -0.15));
      p.rect(2, 60, 6, 4, shade(c.wood, -0.35));
      p.rect(72, 60, 6, 4, shade(c.wood, -0.35));
      p.outline();
    },
  },

  easel: {
    w: 36, h: 64,
    draw(p, c) {
      for (let y = 4; y < 64; y++) {                 // three wooden legs
        const t = (y - 4) / 60;
        p.rect(Math.round(14 - t * 10), y, 2, 1, c.wood);
        p.rect(Math.round(20 + t * 10), y, 2, 1, c.wood);
      }
      p.rect(17, 2, 2, 50, shade(c.wood, -0.25));
      p.rect(4, 8, 28, 24, c.canvas);                // the canvas, with a painting in progress
      p.ellipse(13, 18, 5, 4, "#4ea8de");
      p.ellipse(22, 22, 6, 4, "#e76f51");
      p.rect(8, 26, 20, 2, "#6a994e");
      p.ellipse(25, 14, 3, 3, "#ffd93d");
      p.rect(2, 32, 32, 3, c.wood);                  // ledge
      p.rect(2, 32, 32, 1, shade(c.wood, 0.25));
      p.outline();
    },
  },

  weights: {
    w: 48, h: 28,
    draw(p, c) {
      p.rect(4, 14, 3, 14, shade(c.metal, -0.2));    // rack legs
      p.rect(41, 14, 3, 14, shade(c.metal, -0.2));
      p.rect(2, 12, 44, 3, c.metal);
      p.rect(2, 12, 44, 1, shade(c.metal, 0.4));
      for (const x of [10, 28]) {                    // two dumbbells
        p.rect(x, 7, 10, 2, "#b0b0b0");
        p.rect(x - 3, 3, 3, 9, c.plates);
        p.rect(x + 10, 3, 3, 9, c.plates);
        p.rect(x - 3, 3, 1, 9, shade(c.plates, 0.3));
      }
      p.outline();
    },
  },

  yogaMat: {
    w: 72, h: 28, flat: true,
    draw(p, c) {
      p.rect(0, 4, 64, 20, c.mat);
      p.rect(0, 4, 64, 2, shade(c.mat, 0.25));
      p.rect(0, 22, 64, 2, shade(c.mat, -0.25));
      for (let x = 6; x < 60; x += 8) p.rect(x, 8, 1, 12, shade(c.mat, -0.1));   // texture
      p.ellipse(66, 14, 5, 10, shade(c.mat, -0.15)); // rolled end
      p.ellipse(66, 14, 2, 5, shade(c.mat, -0.35));
      p.outline(-0.5);
    },
  },

  // ---------- SEATING ----------

  beanbag: {
    w: 44, h: 36,
    draw(p, c) {
      p.ellipse(22, 24, 21, 11, shade(c.fabric, -0.25));
      p.ellipse(20, 20, 18, 12, c.fabric);
      p.ellipse(16, 15, 10, 7, shade(c.fabric, 0.18));
      p.ellipse(24, 19, 8, 5, shade(c.fabric, -0.12));   // the dent where you sit
      p.rect(10, 26, 24, 1, shade(c.fabric, -0.35));     // seam
      p.outline();
    },
  },

  // ---------- PLANTS ----------

  plant: {
    w: 36, h: 56,
    draw(p, c) {
      // Big leaves fanning out, with the typical slits
      for (const [x, y, rx, ry] of [[10, 18, 9, 7], [26, 16, 9, 7], [18, 8, 7, 8], [6, 30, 6, 5], [30, 29, 6, 5], [18, 24, 8, 8]]) {
        p.ellipse(x, y, rx, ry, c.leaves);
        p.ellipse(x - 2, y - 2, Math.ceil(rx / 2), Math.ceil(ry / 2), shade(c.leaves, 0.18));
        p.rect(x, y - 1, Math.ceil(rx / 2), 1, shade(c.leaves, -0.35));
      }
      p.rect(17, 28, 2, 12, shade(c.leaves, -0.3));    // stem
      p.rect(8, 40, 20, 15, c.pot);                    // pot
      p.rect(7, 38, 22, 3, shade(c.pot, 0.12));
      p.rect(8, 46, 20, 2, shade(c.pot, -0.15));
      p.rect(26, 41, 2, 14, shade(c.pot, -0.2));
      p.outline();
    },
  },

  // ---------- RUGS ----------

  rug: {
    w: 120, h: 64, flat: true,
    // ART PASS: a woven kilim runner: a border with little teeth, diamonds down the middle,
    // a woven texture (every other pixel a touch lighter), and a fringe at both ends.
    draw(p, c) {
      const a = c.color1, b = c.color2, cream = mixColor(b, "#f3e6cf", 0.5);
      p.rect(4, 0, 112, 64, a);
      p.rect(8, 4, 104, 56, shade(a, -0.12));                          // the border band
      p.rect(12, 8, 96, 48, b);                                          // the middle field
      for (let x = 12; x < 108; x += 4) { p.rect(x, 8, 2, 2, shade(a, -0.12)); p.rect(x + 2, 54, 2, 2, shade(a, -0.12)); }   // teeth
      for (let i = 0; i < 4; i++) {                                      // diamonds
        const cx = 24 + i * 24, cy = 32;
        for (let d = 0; d <= 12; d++) {
          const w = 12 - d;
          p.rect(cx - w, cy - d, w * 2, 1, d % 4 < 2 ? a : cream);
          p.rect(cx - w, cy + d, w * 2, 1, d % 4 < 2 ? a : cream);
        }
        p.rect(cx - 2, cy - 1, 4, 2, shade(a, -0.3));
      }
      for (let y = 0; y < 64; y++) for (let x = 4 + (y % 2); x < 116; x += 2) p.px(x, y, "rgba(255, 255, 255, 0.06)");   // woven
      p.rect(4, 0, 112, 1, shade(a, -0.35));
      p.rect(4, 63, 112, 1, shade(a, -0.35));
      for (let y = 2; y < 62; y += 3) {                                  // fringe
        p.rect(0, y, 4, 1, cream);
        p.rect(116, y, 4, 1, cream);
      }
    },
  },
});
