// =========================================================
// YARD SPRITES (pixel art, 640 × 400 world)
// The view from the street: sky, neighbor houses, YOUR house
// (in your colors), the lawn, the sidewalk and the street.
// Same 3/4 view as the room:
//   y   0-180  sky and the back of the neighborhood
//   y  32-236  your house
//   y 236-320  your yard (grass): decorations go here
//   y 320-352  sidewalk: neighbors walk by here
//   y 358-400  the street
// =========================================================

// A window with a white frame, curtains, glass and a sill (every house has these)
function drawHouseWindow(p, x, y, w, h, shutterColor) {
  if (shutterColor) {
    // Shutters on both sides, with slats
    for (const sx of [x - 12, x + w + 2]) {
      p.rect(sx, y - 2, 10, h + 4, shutterColor);
      for (let sy = y + 1; sy < y + h; sy += 4) p.rect(sx + 1, sy, 8, 1, shade(shutterColor, -0.25));
      p.rect(sx, y - 2, 1, h + 4, shade(shutterColor, 0.2));
    }
  }
  p.rect(x - 2, y - 2, w + 4, h + 4, shade("#f4f1ea", -0.45));
  p.rect(x, y, w, h, "#f4f1ea");                                      // frame
  p.rect(x + 3, y + 3, w - 6, h - 6, "#7fbfdc");                      // glass
  p.rect(x + 3, y + 3, w - 6, 6, "#a8d8ee");                          // sky reflection
  p.rect(x + 3, y + 3, 6, h - 6, "#f2e2c4");                          // curtains inside
  p.rect(x + w - 9, y + 3, 6, h - 6, "#f2e2c4");
  p.rect(x + Math.floor(w / 2) - 1, y, 3, h, "#f4f1ea");              // cross bars
  p.rect(x, y + Math.floor(h / 2) - 1, w, 3, "#f4f1ea");
  for (let i = 0; i < 5; i++) p.px(x + 12 + i, y + 12 - i, "rgba(255,255,255,0.7)");   // shine
  p.rect(x - 4, y + h, w + 8, 3, "#e3ddd0");                          // sill
  p.rect(x - 4, y + h + 3, w + 8, 1, "#b8b2a7");
}

// A gable roof: wider at the bottom, with staggered shingles
function drawRoof(p, centerX, top, bottom, topHalf, bottomHalf, color) {
  for (let y = top; y < bottom; y++) {
    const t = (y - top) / (bottom - top);
    const half = Math.round(topHalf + t * (bottomHalf - topHalf));
    const course = Math.floor((y - top) / 6);                 // each row of shingles is 6 pixels
    let row = color;
    if ((y - top) % 6 === 5) row = shade(color, -0.25);       // shadow under each row
    if ((y - top) % 6 === 0) row = shade(color, 0.1);         // light top of each row
    p.rect(centerX - half, y, half * 2, 1, row);
    // Gaps between shingles, shifted every other row
    if ((y - top) % 6 < 5) {
      for (let x = centerX - half + (course % 2) * 6; x < centerX + half; x += 12) p.px(x, y, shade(color, -0.2));
    }
    p.rect(centerX - half, y, 2, 1, shade(color, -0.45));     // edges
    p.rect(centerX + half - 2, y, 2, 1, shade(color, -0.45));
  }
  p.rect(centerX - topHalf, top - 2, topHalf * 2, 3, shade(color, -0.3));   // ridge cap
  p.rect(centerX - bottomHalf, bottom, bottomHalf * 2, 3, shade(color, -0.45));
  p.rect(centerX - bottomHalf + 4, bottom + 3, bottomHalf * 2 - 8, 2, "#f4f1ea");   // white trim
}

// A neighbor's house, half off the screen, so the street feels like a neighborhood
function drawNeighborHouse(p, x, wall, roof) {
  p.rect(x, 112, 128, 96, wall);
  for (let y = 117; y < 208; y += 6) {
    p.rect(x, y, 128, 1, shade(wall, -0.08));                 // siding boards
    p.rect(x, y + 1, 128, 1, shade(wall, 0.05));
  }
  drawRoof(p, x + 64, 58, 112, 20, 84, roof);
  drawHouseWindow(p, x + 20, 138, 32, 32);
  drawHouseWindow(p, x + 76, 138, 32, 32);
  p.rect(x, 204, 128, 4, "rgba(0,0,0,0.2)");
}

// Little grass blades: a lighter or darker "v"
function grassTuft(p, x, y, color) {
  p.px(x, y, color);
  p.px(x + 2, y, color);
  p.px(x + 1, y - 1, color);
  p.px(x + 1, y + 1, shade(color, -0.1));
}

// The whole yard background, in your house's colors: { walls, roof, door }
function drawYardPicture(colors) {
  const key = "yard|" + colors.walls + "|" + colors.roof + "|" + colors.door;

  return cachedPicture(key, WORLD.width, WORLD.height, (p) => {
    // ---------- SKY: lighter near the horizon, fluffy clouds ----------
    p.rect(0, 0, 640, 60, "#86cbef");
    p.rect(0, 60, 640, 50, "#98d4f2");
    p.rect(0, 110, 640, 70, "#b0e0f6");
    for (const [cx, cy, s] of [[120, 36, 1], [500, 52, 0.8], [330, 22, 0.6]]) {
      p.ellipse(cx, cy, Math.round(30 * s), Math.round(9 * s), "#ffffff");
      p.ellipse(cx + Math.round(16 * s), cy - Math.round(6 * s), Math.round(16 * s), Math.round(9 * s), "#ffffff");
      p.ellipse(cx - Math.round(14 * s), cy - Math.round(3 * s), Math.round(12 * s), Math.round(7 * s), "#ffffff");
      p.rect(cx - Math.round(28 * s), cy + Math.round(6 * s), Math.round(56 * s), 2, "#dcefff");   // shadow under it
    }

    // ---------- FAR TREES behind the houses ----------
    for (let x = -10; x < 660; x += 28) {
      const y = 166 - Math.floor(hash(x) * 10);
      const green = (x / 28) % 2 ? "#4f8a3c" : "#5c9a46";
      p.ellipse(x, y, 20, 18, green);
      p.ellipse(x - 5, y - 6, 9, 7, shade(green, 0.15));
    }

    // ---------- LAWN, with mowed stripes and grass tufts ----------
    p.rect(0, 180, 640, 140, "#7cb35b");
    for (let y = 188; y < 320; y += 16) p.rect(0, y, 640, 8, "#84bc62");
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(hash(i * 3.1) * 636), y = 184 + Math.floor(hash(i * 7.7) * 134);
      grassTuft(p, x, y, hash(i) > 0.5 ? "#5e9444" : "#9ccf72");
    }

    // Neighbors on both sides
    drawNeighborHouse(p, -48, "#d8c3a5", "#8d6e63");
    drawNeighborHouse(p, 560, "#a8c5da", "#5d6d7e");

    // ---------- YOUR HOUSE ----------
    const walls = colors.walls;
    p.rect(184, 104, 272, 124, walls);
    for (let y = 110; y < 224; y += 6) {
      p.rect(184, y, 272, 1, shade(walls, -0.09));             // siding boards
      p.rect(184, y + 1, 272, 1, shade(walls, 0.05));
    }
    p.rect(184, 104, 6, 124, "#f4f1ea");                        // corner trims
    p.rect(450, 104, 6, 124, "#e3ddd0");
    p.rect(184, 220, 272, 8, shade(walls, -0.32));              // foundation

    // Chimney with bricks (drawn before the roof, so the roof covers its bottom)
    p.rect(390, 40, 24, 48, "#a65a3c");
    for (let y = 42; y < 88; y += 4) {
      p.rect(390, y + 3, 24, 1, "#7d4029");                     // mortar lines
      for (let x = 390 + ((y / 4) % 2) * 4; x < 414; x += 8) p.rect(x, y, 1, 3, "#7d4029");
    }
    p.rect(388, 36, 28, 5, "#6d3d28");
    drawRoof(p, 320, 32, 106, 44, 156, colors.roof);
    p.rect(184, 113, 272, 3, "rgba(0,0,0,0.15)");               // shadow under the roof

    drawHouseWindow(p, 210, 132, 60, 48, colors.door);
    drawHouseWindow(p, 370, 132, 60, 48, colors.door);

    // Front door: trim, panels, a little window, a knob, a porch light
    const door = colors.door;
    p.rect(294, 150, 52, 78, "#f4f1ea");
    p.rect(294, 150, 52, 2, "#ffffff");
    p.rect(298, 154, 44, 74, shade(door, -0.45));
    p.rect(300, 156, 40, 72, door);
    p.rect(300, 156, 2, 72, shade(door, 0.15));
    p.rect(338, 156, 2, 72, shade(door, -0.2));
    p.rect(306, 162, 28, 18, shade(door, -0.2));                // little window
    p.rect(308, 164, 24, 14, "#9fd4ec");
    p.rect(308, 164, 24, 4, "#c9ecfa");
    p.rect(319, 164, 2, 14, shade(door, -0.2));
    for (const py of [188, 208]) {                              // panels
      p.rect(306, py, 28, 14, shade(door, -0.12));
      p.rect(306, py + 13, 28, 1, shade(door, 0.15));
    }
    p.ellipse(333, 196, 2, 2, "#d4a017");
    p.px(332, 195, "#ffe29a");
    p.rect(352, 166, 6, 10, "#3d3d3d");                         // porch light
    p.rect(353, 167, 4, 7, "#ffe9a8");

    // Front steps
    p.rect(286, 228, 68, 6, "#c4beb3");
    p.rect(286, 228, 68, 1, "#dcd6cb");
    p.rect(292, 234, 56, 4, "#b0a99d");
    p.rect(292, 234, 56, 1, "#c9c2b6");

    // Stone path from the door to the sidewalk
    for (let i = 0; i < 6; i++) {
      const y = 242 + i * 13, x = 304 + (i % 2 ? 4 : -2);
      p.ellipse(x + 14, y + 4, 15, 5, "#a39c8f");
      p.ellipse(x + 14, y + 3, 14, 4, "#d6cfc2");
      p.rect(x + 6, y, 8, 1, "#e8e2d6");
    }

    // ---------- SIDEWALK AND STREET ----------
    p.rect(0, 320, 640, 32, "#d2d2d2");
    p.rect(0, 320, 640, 2, "#a6a6a6");
    for (let x = 0; x < 640; x += 40) { p.rect(x, 322, 1, 30, "#b5b5b5"); p.rect(x + 1, 322, 1, 30, "#e2e2e2"); }
    for (let i = 0; i < 80; i++) p.px(Math.floor(hash(i + 0.5) * 640), 324 + Math.floor(hash(i + 9) * 26), "#bdbdbd");
    p.rect(0, 352, 640, 2, "#bababa");                          // curb
    p.rect(0, 354, 640, 4, "#9a9a9a");
    p.rect(0, 358, 640, 42, "#4a4a50");
    for (let i = 0; i < 120; i++) p.px(Math.floor(hash(i * 1.3) * 640), 360 + Math.floor(hash(i * 2.9) * 40), "#55555c");
    for (let x = 12; x < 640; x += 56) p.rect(x, 378, 28, 3, "#e8e8e8");   // lane marks

    // ---------- BUS STOP sign (click it to go out into the city) ----------
    p.rect(594, 276, 6, 72, "#6b6b6b");
    p.rect(594, 276, 2, 72, "#8a8a8a");
    p.rect(576, 254, 42, 28, OUTLINE);
    p.rect(578, 256, 38, 24, "#2f6fd1");
    p.rect(578, 256, 38, 3, "#4f8ae8");
    p.rect(584, 261, 26, 12, "#ffffff");                        // a little bus
    p.rect(586, 263, 6, 4, "#2f6fd1");
    p.rect(594, 263, 6, 4, "#2f6fd1");
    p.rect(602, 263, 6, 4, "#2f6fd1");
    p.rect(587, 272, 4, 4, OUTLINE);
    p.rect(603, 272, 4, 4, OUTLINE);
    p.rect(588, 344, 18, 4, "rgba(0,0,0,0.15)");
  });
}

// ---------------------------------------------------------
// Yard things you can place (they join the furniture sprites,
// so the room code draws, drags and sorts them the same way)
// ---------------------------------------------------------
Object.assign(FURNITURE_SPRITES, {

  // ---------- MAILBOX (box, flag) ----------
  mailbox: {
    w: 24, h: 44,
    draw(p, c) {
      p.rect(10, 18, 5, 25, "#6d4c33");                 // wooden post
      p.rect(10, 18, 2, 25, "#8a6446");
      roundRectF(p, 1, 4, 20, 16, c.box);               // the box, round on top
      p.rect(3, 2, 16, 3, c.box);
      p.rect(3, 3, 12, 2, shade(c.box, 0.3));           // shine
      p.rect(1, 16, 20, 4, shade(c.box, -0.25));
      p.rect(2, 6, 4, 12, shade(c.box, -0.35));         // the little door
      p.rect(2, 11, 1, 2, "#d4a017");
      p.rect(20, 2, 2, 12, "#4a4a4a");                  // flag up: mail!
      p.rect(20, 2, 3, 5, c.flag);
      p.rect(20, 2, 3, 1, shade(c.flag, 0.3));
      p.outline();
      p.ellipse(13, 42, 8, 2, "rgba(0,0,0,0.2)");       // shadow
    },
  },

  // ---------- FLOWER BED (petals) ----------
  flowers: {
    w: 40, h: 24,
    draw(p, c) {
      p.ellipse(20, 17, 19, 6, "#5c3f2a");              // soil
      p.ellipse(20, 16, 17, 4, "#7a5639");
      for (let x = 8; x < 34; x += 5) p.px(x, 15, "#9a7350");
      const spots = [[6, 9], [12, 5], [18, 9], [24, 4], [30, 8], [35, 11], [10, 13], [22, 12], [28, 14]];
      for (const [x, y] of spots) {
        p.rect(x, y + 2, 1, 5, "#3f7d32");              // stem
        p.px(x + 1, y + 4, "#5ea04a");                  // leaf
        p.rect(x - 2, y, 5, 1, c.petals);               // petals
        p.rect(x, y - 2, 1, 5, c.petals);
        p.rect(x - 1, y - 1, 3, 3, c.petals);
        p.px(x - 1, y - 1, shade(c.petals, 0.35));
        p.px(x, y, "#ffe066");                          // center
      }
      p.outline(-0.5);
    },
  },

  // ---------- BUSH (leaves) ----------
  bush: {
    w: 48, h: 36,
    draw(p, c) {
      const l = c.leaves;
      p.ellipse(24, 22, 22, 12, shade(l, -0.35));
      p.ellipse(13, 19, 11, 11, shade(l, -0.12));
      p.ellipse(34, 18, 13, 12, l);
      p.ellipse(22, 13, 12, 10, shade(l, 0.1));
      p.ellipse(18, 9, 6, 4, shade(l, 0.22));
      for (let i = 0; i < 30; i++) {                    // leaf texture (only inside the bush)
        const x = 4 + Math.floor(hash(i * 5.3) * 40), y = 4 + Math.floor(hash(i * 2.1) * 26);
        if (((x - 24) / 20) ** 2 + ((y - 20) / 12) ** 2 < 0.8) p.px(x, y, shade(l, hash(i) > 0.5 ? 0.3 : -0.3));
      }
      p.outline();
      p.ellipse(24, 33, 20, 3, "rgba(0,0,0,0.2)");      // shadow
    },
  },

  // ---------- TREE (leaves, trunk) ----------
  tree: {
    w: 80, h: 112,
    draw(p, c) {
      const l = c.leaves;
      // Trunk with bark lines and roots
      p.rect(34, 60, 12, 48, c.trunk);
      p.rect(34, 60, 4, 48, shade(c.trunk, 0.18));
      p.rect(43, 60, 3, 48, shade(c.trunk, -0.25));
      for (let y = 66; y < 104; y += 7) p.rect(38 + (y % 3), y, 3, 1, shade(c.trunk, -0.3));
      p.rect(30, 104, 20, 4, shade(c.trunk, -0.1));
      p.rect(28, 106, 6, 2, shade(c.trunk, -0.2));
      p.rect(46, 106, 6, 2, shade(c.trunk, -0.2));

      // Leaves: big dark clumps first, then lighter ones on top-left (sunlight)
      p.ellipse(40, 46, 37, 30, shade(l, -0.4));
      p.ellipse(24, 44, 20, 20, shade(l, -0.18));
      p.ellipse(56, 40, 22, 22, l);
      p.ellipse(36, 26, 22, 18, shade(l, 0.08));
      p.ellipse(28, 20, 12, 9, shade(l, 0.2));
      p.ellipse(52, 24, 10, 8, shade(l, 0.15));
      for (let i = 0; i < 60; i++) {                    // leaf texture
        const x = 6 + Math.floor(hash(i * 3.7) * 68), y = 10 + Math.floor(hash(i * 1.9) * 62);
        if (((x - 40) / 36) ** 2 + ((y - 44) / 30) ** 2 < 0.9) {
          p.rect(x, y, 2, 1, shade(l, hash(i * 4) > 0.5 ? 0.3 : -0.25));
        }
      }
      p.outline();
      p.ellipse(40, 108, 28, 4, "rgba(0,0,0,0.22)");    // shadow
    },
  },

  // ---------- GARDEN GNOME (hat) ----------
  gnome: {
    w: 20, h: 32,
    draw(p, c) {
      // Pointy hat
      for (let y = 1; y < 14; y++) {
        const half = Math.ceil(y / 2);
        p.rect(10 - half, y, half * 2, 1, c.hat);
        p.px(10 - half, y, shade(c.hat, 0.25));
      }
      p.rect(3, 13, 14, 2, shade(c.hat, -0.25));
      // Face, nose and a big white beard
      p.rect(5, 15, 10, 4, "#f1c27d");
      p.rect(9, 16, 3, 3, "#f28b82");                   // round nose
      p.px(6, 16, OUTLINE); p.px(14, 16, OUTLINE);       // eyes
      for (let y = 18; y < 26; y++) {
        const half = 6 - Math.floor((y - 18) / 2);
        p.rect(10 - half, y, half * 2, 1, y % 2 ? "#ffffff" : "#e8e8e8");
      }
      // Blue coat (around the beard), belt and boots
      p.rect(3, 20, 3, 8, "#3d5a80");
      p.rect(14, 20, 3, 8, "#2f4868");
      p.rect(3, 26, 14, 2, "#4a3428");
      p.rect(8, 26, 3, 2, "#d4a017");
      p.rect(4, 28, 5, 3, "#6d4c33");
      p.rect(11, 28, 5, 3, "#6d4c33");
      p.outline();
      p.ellipse(10, 31, 7, 1, "rgba(0,0,0,0.2)");
    },
  },
});
