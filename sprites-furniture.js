// =========================================================
// FURNITURE SPRITES (pixel art)
// Each furniture is drawn by a function, with the painter "p"
// from pixel-art.js and the item's colors "c" (item.colors).
//
//   w, h  -> size in world pixels
//   flat  -> lies on the floor (always drawn under everything)
//   wall  -> hangs on the wall (Edit layout only lets it move on the wall)
//   draw(p, c, variant) -> variant is "normal", or "on" (lamp),
//                          "on1"/"on2" (TV frames), "roll" (ball)
//
// Pixel art tips used here, in 3/4 top-down view:
//   - the TOP of an object is lighter, the FRONT is darker
//   - a dark outline (shade -0.6) makes shapes pop
//   - small details (a mug, a plant, folds) make it feel alive
// =========================================================

const OUTLINE = "#2d2238";   // the darkest color, for eyes and outlines

const FURNITURE_SPRITES = {

  // ---------- WINDOW, on the back wall (frame, glass, sun, curtain) ----------
  window: {
    w: 48, h: 40, wall: true,
    draw(p, c) {
      const frameLine = shade(c.frame, -0.55);

      // Frame and glass with a sky that gets lighter near the horizon
      p.rect(7, 4, 34, 31, frameLine);
      p.rect(8, 5, 32, 29, c.frame);
      p.rect(10, 7, 28, 25, c.glass);
      p.rect(10, 7, 28, 6, shade(c.glass, -0.15));
      p.rect(10, 22, 28, 5, shade(c.glass, 0.3));

      // Sun with a glow, a cloud, green hills
      p.ellipse(31, 12, 4, 4, shade(c.sun, 0.45));
      p.ellipse(31, 12, 3, 3, c.sun);
      p.rect(14, 12, 4, 2, "#ffffff");
      p.rect(12, 14, 9, 2, "#ffffff");
      p.rect(10, 27, 28, 5, "#7fb069");
      p.ellipse(16, 28, 6, 2, "#6a994e");
      p.ellipse(31, 29, 6, 2, "#8cc084");

      // The cross bars and a shine on the glass
      p.rect(23, 7, 2, 25, c.frame);
      p.rect(10, 18, 28, 2, c.frame);
      p.rect(12, 9, 3, 1, "rgba(255,255,255,0.6)");
      p.rect(12, 10, 1, 2, "rgba(255,255,255,0.6)");

      // Window sill and its shadow on the wall
      p.rect(5, 33, 38, 1, frameLine);
      p.rect(5, 34, 38, 2, c.frame);
      p.rect(5, 36, 38, 1, shade(c.frame, -0.25));
      p.rect(7, 37, 34, 1, "rgba(0,0,0,0.15)");

      // Curtains on both sides, with folds (dark and light stripes)
      for (const x of [1, 39]) {
        p.rect(x, 3, 9, 35, c.curtain);
        p.rect(x + 2, 3, 1, 35, shade(c.curtain, -0.2));
        p.rect(x + 6, 3, 1, 35, shade(c.curtain, -0.2));
        p.rect(x + 4, 3, 1, 35, shade(c.curtain, 0.2));
        p.rect(x, 3, 1, 35, shade(c.curtain, -0.45));
        p.rect(x + 8, 3, 1, 35, shade(c.curtain, -0.45));
        p.rect(x, 37, 9, 1, shade(c.curtain, -0.45));
      }

      // Curtain rod on top
      p.rect(0, 1, 48, 2, "#5c4033");
      p.rect(0, 1, 2, 2, "#3b2a20");
      p.rect(46, 1, 2, 2, "#3b2a20");
    },
  },

  // ---------- DESK with a computer (wood, computer, screen) ----------
  desk: {
    w: 56, h: 44,
    draw(p, c) {
      const line = shade(c.wood, -0.6);
      const top = shade(c.wood, 0.15);
      const front = shade(c.wood, -0.15);
      const dark = shade(c.wood, -0.35);

      // Desk: top face (light), front face (dark), drawer, legs
      p.rect(0, 19, 56, 20, line);
      p.rect(1, 20, 54, 10, top);
      p.rect(4, 23, 18, 1, shade(top, -0.08));    // wood grain
      p.rect(30, 27, 20, 1, shade(top, -0.08));
      p.rect(1, 30, 54, 1, shade(top, 0.25));     // shiny front edge
      p.rect(1, 31, 54, 7, front);
      p.rect(30, 32, 22, 5, dark);                 // drawer
      p.rect(31, 33, 20, 3, front);
      p.rect(39, 34, 4, 1, "#e9d8a6");             // drawer handle
      p.rect(1, 39, 5, 5, line);                   // legs
      p.rect(2, 39, 3, 4, dark);
      p.rect(50, 39, 5, 5, line);
      p.rect(51, 39, 3, 4, dark);

      // A mug of coffee
      p.rect(5, 21, 5, 6, "#7a1f1f");
      p.rect(6, 22, 3, 4, "#e63946");
      p.rect(6, 22, 3, 1, "#4a2c1a");
      p.px(10, 23, "#7a1f1f");
      p.px(10, 24, "#7a1f1f");

      // A little plant
      p.rect(47, 24, 6, 5, "#8c4a2f");
      p.rect(47, 24, 6, 1, "#a85d3c");
      p.rect(48, 19, 4, 5, "#4c9a4c");
      p.px(47, 20, "#4c9a4c");
      p.px(52, 21, "#4c9a4c");
      p.px(49, 18, "#6fbf6f");
      p.px(50, 20, "#6fbf6f");

      // Keyboard and mouse
      const pcLine = shade(c.computer, -0.5);
      p.rect(17, 24, 22, 4, pcLine);
      p.rect(18, 24, 20, 3, "#d9dde3");
      for (let x = 19; x < 37; x += 2) {
        p.px(x, 25, "#9aa1ab");
      }
      p.rect(41, 24, 5, 6, pcLine);
      p.rect(42, 25, 3, 4, "#d9dde3");

      // Monitor (drawn last: it stands on the desk, in front of the wall)
      p.rect(13, 0, 30, 18, pcLine);
      p.rect(14, 1, 28, 16, c.computer);
      p.rect(14, 1, 28, 1, shade(c.computer, 0.25));
      p.rect(16, 3, 24, 12, c.screen);
      p.rect(16, 3, 24, 2, shade(c.screen, 0.25));
      // Lines of "code" on the screen
      p.rect(18, 6, 10, 1, "#ffd93d");
      p.rect(20, 8, 12, 1, "#a7f3d0");
      p.rect(20, 10, 7, 1, "#ffffff");
      p.rect(18, 12, 14, 1, "#f4a261");
      p.px(39, 15, "#7fff7f");                     // power light
      p.rect(26, 18, 4, 3, pcLine);                // stand
      p.rect(27, 18, 2, 3, c.computer);
      p.rect(22, 21, 12, 2, pcLine);
      p.rect(23, 21, 10, 1, c.computer);
    },
  },

  // ---------- BED, headboard against the wall (frame, blanket, pillow) ----------
  bed: {
    w: 40, h: 66,
    draw(p, c) {
      const line = shade(c.frame, -0.6);
      const sheet = "#f1ede4";
      const sheetShadow = "#d8d2c4";

      // Frame sides and mattress
      p.rect(0, 10, 40, 50, line);
      p.rect(1, 10, 38, 50, c.frame);
      p.rect(3, 11, 34, 47, sheet);
      p.rect(3, 11, 1, 47, sheetShadow);
      p.rect(36, 11, 1, 47, sheetShadow);

      // Pillow
      p.rect(6, 13, 28, 10, shade(c.pillow, -0.5));
      p.rect(7, 14, 26, 8, c.pillow);
      p.rect(7, 20, 26, 2, shade(c.pillow, -0.12));
      p.px(20, 17, shade(c.pillow, -0.12));

      // Folded sheet, then the blanket with a plaid pattern
      p.rect(3, 25, 34, 3, sheet);
      p.rect(3, 28, 34, 1, sheetShadow);
      p.rect(3, 29, 34, 29, c.blanket);
      p.rect(3, 29, 34, 1, shade(c.blanket, 0.25));
      for (let y = 34; y < 58; y += 6) p.rect(3, y, 34, 1, shade(c.blanket, -0.15));
      for (let x = 9; x < 37; x += 7) p.rect(x, 30, 1, 28, shade(c.blanket, -0.15));
      p.rect(3, 29, 1, 29, shade(c.blanket, -0.3));
      p.rect(36, 29, 1, 29, shade(c.blanket, -0.3));

      // Headboard with two panels
      p.rect(0, 0, 40, 13, line);
      p.rect(1, 1, 38, 11, c.frame);
      p.rect(1, 1, 38, 2, shade(c.frame, 0.2));
      p.rect(5, 4, 13, 6, shade(c.frame, -0.25));
      p.rect(22, 4, 13, 6, shade(c.frame, -0.25));

      // Footboard: top face light, front face dark
      p.rect(0, 57, 40, 9, line);
      p.rect(1, 58, 38, 3, shade(c.frame, 0.2));
      p.rect(1, 61, 38, 4, shade(c.frame, -0.25));
    },
  },

  // ---------- SILLY CARPET with a face (rug, dots) ----------
  carpet: {
    w: 80, h: 40,
    flat: true,
    draw(p, c) {
      p.ellipse(40, 20, 39, 19, shade(c.rug, -0.45));
      p.ellipse(40, 20, 38, 18, c.dots);
      p.ellipse(40, 20, 35, 16, c.rug);

      // Polka dots, but not on the face
      for (let y = 8; y < 34; y += 6) {
        for (let x = 9 + (y % 12 === 2 ? 3 : 0); x < 72; x += 7) {
          const insideRug = ((x - 40) / 33) ** 2 + ((y - 20) / 14) ** 2 < 0.85;
          const onFace = x > 25 && x < 55 && y > 10 && y < 28;
          if (insideRug && !onFace) p.rect(x, y, 2, 2, c.dots);
        }
      }

      // The face: eyes with a shine, a smile, rosy cheeks
      p.rect(32, 13, 3, 5, OUTLINE);
      p.rect(45, 13, 3, 5, OUTLINE);
      p.px(33, 14, "#ffffff");
      p.px(46, 14, "#ffffff");
      p.rect(35, 24, 10, 1, OUTLINE);
      p.px(34, 23, OUTLINE);
      p.px(45, 23, OUTLINE);
      p.px(33, 22, OUTLINE);
      p.px(46, 22, OUTLINE);
      p.rect(28, 20, 3, 2, shade(c.rug, -0.2));
      p.rect(49, 20, 3, 2, shade(c.rug, -0.2));

      // Tassels on the sides
      for (let y = 14; y < 27; y += 2) {
        p.px(0, y, "#fff8e7");
        p.px(79, y, "#fff8e7");
      }
    },
  },

  // ---------- TV on the wall (frame, screen). Variants: off, on1, on2 ----------
  tv: {
    w: 40, h: 28, wall: true,
    draw(p, c, variant) {
      p.rect(2, 26, 36, 2, "rgba(0,0,0,0.15)");   // shadow on the wall
      p.rect(0, 0, 40, 26, shade(c.frame, -0.5));
      p.rect(1, 1, 38, 24, c.frame);
      p.rect(1, 1, 38, 1, shade(c.frame, 0.3));

      if (variant === "on1" || variant === "on2") {
        // A tiny cartoon: a pink blob hops on a hill
        const hop = variant === "on2" ? 1 : 0;
        p.rect(3, 3, 34, 19, "#5ec8f2");
        p.rect(3, 16, 34, 6, "#57b05a");
        p.ellipse(28, 17, 8, 2, "#6cc46f");
        p.ellipse(32, 7, 2, 2, "#ffd93d");
        p.rect(7 + hop * 3, 6, 5, 1, "#ffffff");
        const x = 13 + hop * 4;
        const y = 11 - hop * 2;
        p.rect(x, y, 6, 5, "#ff6b9d");
        p.px(x + 1, y + 1, OUTLINE);
        p.px(x + 4, y + 1, OUTLINE);
      } else {
        // Off: a dark screen with a soft shine
        p.rect(3, 3, 34, 19, c.screen);
        p.rect(5, 5, 7, 1, "rgba(255,255,255,0.18)");
        p.rect(5, 6, 4, 1, "rgba(255,255,255,0.18)");
      }
      p.px(36, 23, variant === "normal" ? "#c1121f" : "#7fff7f");   // power light
    },
  },

  // ---------- FLOOR LAMP (shade, metal). Variant: on ----------
  lamp: {
    w: 12, h: 40,
    draw(p, c, variant) {
      const on = variant === "on";
      const fill = on ? shade(c.shade, 0.5) : c.shade;
      const edge = shade(c.shade, -0.45);

      // The shade: a trapezoid, wider at the bottom
      for (let y = 0; y < 12; y++) {
        const half = 3 + Math.floor((y * 3) / 11);
        p.rect(6 - half, y, half * 2, 1, fill);
        p.px(6 - half, y, edge);
        p.px(5 + half, y, edge);
      }
      p.rect(3, 0, 6, 1, edge);
      p.rect(0, 11, 12, 1, edge);
      if (on) p.rect(4, 12, 4, 2, "#fff3b0");   // the glowing bulb

      // Pole and round base
      p.rect(5, 12, 2, 24, shade(c.metal, -0.3));
      p.rect(5, 12, 1, 24, c.metal);
      p.ellipse(6, 37, 5, 2, shade(c.metal, -0.4));
      p.ellipse(6, 37, 4, 1, c.metal);
    },
  },

  // ---------- CHAIR, facing us (wood, seat) ----------
  chair: {
    w: 18, h: 26,
    draw(p, c) {
      const line = shade(c.wood, -0.6);

      // Back with a cushion
      p.rect(1, 0, 16, 13, line);
      p.rect(2, 1, 14, 11, c.wood);
      p.rect(2, 1, 14, 1, shade(c.wood, 0.25));
      p.rect(4, 3, 10, 8, c.seat);
      p.rect(4, 10, 10, 1, shade(c.seat, -0.25));

      // Seat: top face light, front dark
      p.rect(0, 12, 18, 8, shade(c.seat, -0.55));
      p.rect(1, 13, 16, 4, shade(c.seat, 0.2));
      p.rect(1, 17, 16, 2, shade(c.seat, -0.25));

      // Legs
      p.rect(1, 20, 3, 6, line);
      p.rect(2, 20, 1, 5, shade(c.wood, -0.3));
      p.rect(14, 20, 3, 6, line);
      p.rect(15, 20, 1, 5, shade(c.wood, -0.3));
    },
  },

  // ---------- SOFA, facing us (fabric) ----------
  sofa: {
    w: 56, h: 32,
    draw(p, c) {
      const f = c.fabric;
      const line = shade(f, -0.6);

      // Back with buttons
      p.rect(4, 0, 48, 14, line);
      p.rect(5, 1, 46, 12, shade(f, -0.2));
      p.rect(5, 1, 46, 2, f);
      for (const x of [17, 28, 39]) p.px(x, 7, shade(f, -0.45));

      // Two seat cushions
      p.rect(6, 12, 44, 12, line);
      p.rect(7, 13, 20, 6, shade(f, 0.2));
      p.rect(29, 13, 20, 6, shade(f, 0.2));
      p.rect(7, 19, 20, 4, f);
      p.rect(29, 19, 20, 4, f);

      // Base
      p.rect(6, 23, 44, 6, line);
      p.rect(7, 23, 42, 5, shade(f, -0.4));

      // Arms: light top, darker front
      for (const x of [0, 48]) {
        p.rect(x, 6, 8, 22, line);
        p.rect(x + 1, 7, 6, 3, shade(f, 0.2));
        p.rect(x + 1, 10, 6, 16, f);
        p.rect(x + 1, 25, 6, 2, shade(f, -0.25));
      }

      // A yellow throw pillow and little legs
      p.rect(10, 8, 9, 8, "#b8860b");
      p.rect(11, 9, 7, 6, "#ffd166");
      p.px(14, 11, "#e0a800");
      p.rect(2, 28, 3, 4, "#2b1d14");
      p.rect(51, 28, 3, 4, "#2b1d14");
    },
  },

  // ---------- BALL (color). Variant "roll" turns the stripe ----------
  ball: {
    w: 8, h: 8,
    draw(p, c, variant) {
      const rows = variant === "roll"
        ? ["..oooo..", ".oCCCCo.", "oCCCCWWo", "oCCCWWCo", "oWCCCCDo", "oWWCCDDo", ".oCDDDo.", "..oooo.."]
        : ["..oooo..", ".oCCCCo.", "oCCWWCCo", "oCWWCCCo", "oCCCCCDo", "oCCCCDDo", ".oCDDDo.", "..oooo.."];
      p.grid(rows, { o: shade(c.color, -0.55), C: c.color, D: shade(c.color, -0.25), W: "#ffffff" });
    },
  },
};

// ---------------------------------------------------------
// THE ROOM itself: wallpaper, floor planks and the door.
// One big 320 × 200 picture behind everything.
// ---------------------------------------------------------
function drawRoomPicture(colors) {
  const wall = colors.wall;
  const floor = colors.floor;

  return cachedPicture("room|" + wall + "|" + floor, WORLD.width, WORLD.height, (p) => {
    // Wall with striped wallpaper and tiny dots
    p.rect(0, 0, 320, 58, wall);
    for (let x = 4; x < 320; x += 16) p.rect(x, 4, 1, 50, shade(wall, -0.06));
    for (let x = 12; x < 320; x += 16) {
      for (let y = 12; y < 52; y += 12) p.px(x, y, shade(wall, 0.3));
    }
    p.rect(0, 0, 320, 3, shade(wall, -0.3));      // ceiling trim
    p.rect(0, 3, 320, 1, shade(wall, 0.2));
    p.rect(0, 52, 320, 6, shade(wall, -0.08));    // wall gets darker near the floor

    // Baseboard
    p.rect(0, 58, 320, 1, "#a89580");
    p.rect(0, 59, 320, 4, "#efe6d8");
    p.rect(0, 63, 320, 1, "#b8a892");

    // Floor: rows of wooden planks, 8 pixels tall, ends staggered
    for (let row = 0; row < 17; row++) {
      const y = 64 + row * 8;
      p.rect(0, y, 320, 8, row % 2 ? floor : shade(floor, 0.05));
      p.rect(0, y + 7, 320, 1, shade(floor, -0.25));                  // gap between rows
      for (let x = (row * 23) % 48; x < 320; x += 48) {
        p.rect(x, y, 1, 7, shade(floor, -0.25));                      // plank ends
        p.px(x + 1, y, shade(floor, 0.15));
      }
      for (let x = ((row * 37) % 31) + 5; x < 320; x += 31) {
        p.rect(x, y + 3, 6, 1, shade(floor, -0.1));                   // wood grain
      }
    }
    p.rect(0, 64, 320, 2, "rgba(0,0,0,0.18)");    // shadow where the floor meets the wall
    p.rect(0, 66, 320, 1, "rgba(0,0,0,0.08)");
    p.rect(0, 0, 3, 200, "rgba(0,0,0,0.2)");      // darker side edges, for depth
    p.rect(317, 0, 3, 200, "rgba(0,0,0,0.2)");

    // The door (the character leaves through it to go outside)
    p.rect(198, 18, 28, 46, "#5c4033");
    p.rect(199, 19, 26, 45, "#d9c7a8");
    p.rect(201, 21, 22, 43, "#5c4033");
    p.rect(202, 22, 20, 42, "#9c6b3f");
    p.rect(204, 25, 16, 14, "#8a5d36");
    p.rect(205, 26, 14, 12, "#a87545");
    p.rect(204, 43, 16, 17, "#8a5d36");
    p.rect(205, 44, 14, 15, "#a87545");
    p.rect(219, 42, 2, 2, "#ffd166");
    p.rect(201, 66, 22, 4, "#52796f");            // doormat
    p.rect(202, 67, 20, 2, "#84a98c");
  });
}
