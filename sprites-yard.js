// =========================================================
// YARD SPRITES (pixel art)
// The view from the street: sky, neighbor houses, YOUR house
// (in your colors), the lawn, the sidewalk and the street.
// Same 3/4 view and 320 × 200 world as the room:
//   y   0- 90  sky and the back of the neighborhood
//   y  16-116  your house
//   y 112-160  your yard (grass): decorations go here
//   y 160-176  sidewalk: neighbors walk by here
//   y 178-200  the street
// =========================================================

// A window with a white frame, glass and a sill (used on every house)
function drawHouseWindow(p, x, y, w, h) {
  p.rect(x - 1, y - 1, w + 2, h + 2, OUTLINE);
  p.rect(x, y, w, h, "#f4f1ea");                        // frame
  p.rect(x + 2, y + 2, w - 4, h - 4, "#9fd4ec");        // glass
  p.rect(x + 2, y + 2, w - 4, 3, "#c9ecfa");            // light on the glass
  p.rect(x + Math.floor(w / 2) - 1, y, 2, h, "#f4f1ea"); // cross bars
  p.rect(x, y + Math.floor(h / 2) - 1, w, 2, "#f4f1ea");
  p.rect(x - 2, y + h, w + 4, 2, "#d9d4c7");            // sill
}

// A gable roof: a triangle-ish shape, wider at the bottom, with shingle rows
function drawRoof(p, centerX, top, bottom, topHalf, bottomHalf, color) {
  for (let y = top; y < bottom; y++) {
    const t = (y - top) / (bottom - top);
    const half = Math.round(topHalf + t * (bottomHalf - topHalf));
    const row = (y - top) % 4 === 3 ? shade(color, -0.2) : color;   // shingle lines
    p.rect(centerX - half, y, half * 2, 1, row);
    p.px(centerX - half, y, OUTLINE);                                 // outline on both sides
    p.px(centerX + half - 1, y, OUTLINE);
  }
  p.rect(centerX - topHalf, top, topHalf * 2, 1, OUTLINE);           // top edge
  p.rect(centerX - bottomHalf, bottom, bottomHalf * 2, 2, shade(color, -0.45));   // bottom edge
}

// A neighbor's house, half off the screen, so the street feels like a neighborhood
function drawNeighborHouse(p, x, wall, roof) {
  p.rect(x, 56, 64, 48, wall);
  for (let y = 59; y < 104; y += 4) p.rect(x, y, 64, 1, shade(wall, -0.07));   // siding
  drawRoof(p, x + 32, 28, 56, 10, 42, roof);
  drawHouseWindow(p, x + 10, 68, 16, 16);
  drawHouseWindow(p, x + 38, 68, 16, 16);
  p.rect(x, 102, 64, 2, "rgba(0,0,0,0.2)");
}

// The whole yard background, in your house's colors: { walls, roof, door }
function drawYardPicture(colors) {
  const key = "yard|" + colors.walls + "|" + colors.roof + "|" + colors.door;

  return cachedPicture(key, WORLD.width, WORLD.height, (p) => {
    // Sky, lighter near the horizon, with two clouds
    p.rect(0, 0, 320, 90, "#8fd0f2");
    p.rect(0, 50, 320, 40, "#b3e0f6");
    p.ellipse(60, 18, 16, 5, "#ffffff");
    p.ellipse(72, 15, 10, 5, "#ffffff");
    p.ellipse(250, 26, 14, 4, "#ffffff");

    // Far away trees, behind everything
    for (let x = 0; x < 330; x += 14) p.ellipse(x, 84 - (x % 3) * 2, 10, 9, (x / 14) % 2 ? "#4f8a3c" : "#5c9a46");

    // The lawn, with mowed stripes and grass tufts
    p.rect(0, 90, 320, 70, "#7cb35b");
    for (let y = 96; y < 160; y += 8) p.rect(0, y, 320, 4, "#84bc62");
    for (let i = 0; i < 60; i++) {
      const x = (i * 53) % 317, y = 100 + ((i * 29) % 58);
      p.px(x, y, "#5e9444"); p.px(x + 2, y, "#5e9444"); p.px(x + 1, y - 1, "#5e9444");
    }

    // Neighbors on both sides
    drawNeighborHouse(p, -24, "#d8c3a5", "#8d6e63");
    drawNeighborHouse(p, 280, "#a8c5da", "#5d6d7e");

    // ---------- YOUR HOUSE ----------
    const walls = colors.walls;
    p.rect(92, 52, 136, 62, walls);
    for (let y = 55; y < 114; y += 4) p.rect(92, y, 136, 1, shade(walls, -0.08));   // siding boards
    p.rect(91, 52, 1, 62, OUTLINE);
    p.rect(228, 52, 1, 62, OUTLINE);
    p.rect(92, 110, 136, 4, shade(walls, -0.3));                                      // foundation

    // Chimney (drawn before the roof, so the roof covers its bottom)
    p.rect(195, 20, 12, 22, "#9c5a3c");
    p.rect(194, 18, 14, 3, "#6d3d28");
    drawRoof(p, 160, 16, 54, 22, 78, colors.roof);
    p.rect(92, 56, 136, 2, "rgba(0,0,0,0.18)");                                       // roof shadow

    drawHouseWindow(p, 104, 66, 30, 24);
    drawHouseWindow(p, 186, 66, 30, 24);

    // Front door, with a little window and a knob
    const door = colors.door;
    p.rect(149, 77, 22, 36, OUTLINE);
    p.rect(150, 78, 20, 35, door);
    p.rect(152, 80, 16, 14, shade(door, -0.15));
    p.rect(155, 83, 10, 8, "#9fd4ec");
    p.rect(152, 97, 16, 13, shade(door, -0.15));
    p.rect(166, 95, 2, 2, "#ffd166");
    p.rect(146, 112, 28, 4, "#b8b2a7");                                               // front step
    p.rect(146, 115, 28, 1, "#8e887d");

    // Stone path from the door to the sidewalk
    for (let y = 118; y < 160; y += 7) {
      p.rect(152 + ((y / 7) % 2) * 2, y, 14, 5, "#cfc8bb");
      p.rect(152 + ((y / 7) % 2) * 2, y + 4, 14, 1, "#a39c8f");
    }

    // ---------- SIDEWALK AND STREET ----------
    p.rect(0, 160, 320, 16, "#cfcfcf");
    p.rect(0, 160, 320, 1, "#a6a6a6");
    for (let x = 0; x < 320; x += 20) p.rect(x, 161, 1, 15, "#b5b5b5");               // tiles
    p.rect(0, 176, 320, 3, "#9a9a9a");                                                // curb
    p.rect(0, 179, 320, 21, "#4a4a50");
    for (let x = 6; x < 320; x += 28) p.rect(x, 189, 14, 2, "#e8e8e8");               // lane marks

    // Bus stop sign (click it to go out into the city)
    p.rect(297, 138, 3, 36, "#6b6b6b");
    p.rect(289, 128, 19, 13, OUTLINE);
    p.rect(290, 129, 17, 11, "#2f6fd1");
    p.rect(293, 132, 11, 5, "#ffffff");
    p.rect(294, 137, 2, 2, OUTLINE);
    p.rect(301, 137, 2, 2, OUTLINE);
  });
}

// ---------------------------------------------------------
// Yard things you can place (they join the furniture sprites,
// so the room code draws, drags and sorts them the same way)
// ---------------------------------------------------------
Object.assign(FURNITURE_SPRITES, {

  // ---------- MAILBOX (box, flag) ----------
  mailbox: {
    w: 12, h: 22,
    draw(p, c) {
      p.rect(5, 9, 3, 13, "#6d4c33");                 // post
      p.rect(5, 9, 1, 13, "#8a6446");
      p.rect(0, 2, 12, 9, OUTLINE);
      p.rect(1, 1, 10, 9, c.box);
      p.rect(1, 1, 10, 2, shade(c.box, 0.25));        // shiny top
      p.rect(1, 8, 10, 2, shade(c.box, -0.25));
      p.rect(2, 3, 2, 5, shade(c.box, -0.35));        // the little door
      p.rect(10, 0, 2, 6, c.flag);                    // the flag is up: mail!
      p.rect(10, 0, 2, 1, shade(c.flag, 0.3));
      p.rect(3, 20, 7, 2, "rgba(0,0,0,0.2)");         // shadow
    },
  },

  // ---------- FLOWER BED (petals) ----------
  flowers: {
    w: 20, h: 12,
    draw(p, c) {
      p.ellipse(10, 8, 9, 3, "#6d4c33");              // soil
      p.ellipse(10, 7, 8, 2, "#8a6446");
      const spots = [[3, 4], [7, 2], [11, 4], [15, 2], [17, 5], [5, 6], [13, 6]];
      for (const [x, y] of spots) {
        p.rect(x, y + 1, 1, 3, "#3f7d32");            // stem
        p.rect(x - 1, y, 3, 1, c.petals);             // petals
        p.rect(x, y - 1, 1, 3, c.petals);
        p.px(x, y, "#ffe066");                        // center
      }
    },
  },

  // ---------- BUSH (leaves) ----------
  bush: {
    w: 24, h: 18,
    draw(p, c) {
      p.ellipse(12, 16, 11, 2, "rgba(0,0,0,0.2)");    // shadow
      p.ellipse(12, 11, 11, 6, shade(c.leaves, -0.45));
      p.ellipse(7, 9, 6, 6, shade(c.leaves, -0.15));
      p.ellipse(16, 9, 7, 6, c.leaves);
      p.ellipse(11, 6, 6, 5, shade(c.leaves, 0.12));
      for (const [x, y] of [[9, 4], [15, 6], [5, 8], [18, 10], [12, 9]]) p.px(x, y, shade(c.leaves, 0.4));
    },
  },

  // ---------- TREE (leaves, trunk) ----------
  tree: {
    w: 40, h: 56,
    draw(p, c) {
      p.ellipse(20, 53, 14, 3, "rgba(0,0,0,0.22)");   // shadow
      p.rect(17, 30, 7, 25, OUTLINE);                 // trunk
      p.rect(18, 30, 5, 25, c.trunk);
      p.rect(18, 30, 2, 25, shade(c.trunk, 0.2));
      p.rect(16, 52, 9, 2, shade(c.trunk, -0.2));     // roots
      p.ellipse(20, 22, 19, 16, shade(c.leaves, -0.45));
      p.ellipse(13, 21, 11, 11, shade(c.leaves, -0.15));
      p.ellipse(26, 19, 12, 12, c.leaves);
      p.ellipse(18, 12, 11, 9, shade(c.leaves, 0.12));
      for (const [x, y] of [[14, 8], [24, 12], [9, 18], [30, 22], [19, 17], [22, 6]]) {
        p.rect(x, y, 2, 1, shade(c.leaves, 0.35));    // light on the leaves
      }
    },
  },

  // ---------- GARDEN GNOME (hat) ----------
  gnome: {
    w: 10, h: 16,
    grid: [
      "....oo....",
      "...oHHo...",
      "...oHHo...",
      "..oHHHHo..",
      "..oHHHHo..",
      ".oHHHHHHo.",
      ".oSSSSSSo.",
      ".oSoSSoSo.",
      ".oWWSSWWo.",
      "oBWWWWWWBo",
      "oBBWWWWBBo",
      "oBBBWWBBBo",
      ".oBBBBBBo.",
      ".oFFooFFo.",
      "..oo..oo..",
      ".GGGGGGGG.",
    ],
    draw(p, c) {
      p.grid(this.grid, {
        o: OUTLINE, H: c.hat, S: "#f1c27d", W: "#ffffff", B: "#3d5a80", F: "#6d4c33", G: "rgba(0,0,0,0.18)",
      });
    },
  },
});
