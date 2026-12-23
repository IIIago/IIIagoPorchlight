// =========================================================
// FURNITURE SPRITES (pixel art, 640 × 400 world)
// Each furniture is drawn by a function, with the painter "p"
// from pixel-art.js and the item's colors "c" (item.colors).
//
//   w, h  -> size in world pixels
//   flat  -> lies on the floor (always drawn under everything)
//   wall  -> hangs on the wall (Edit layout only lets it move on the wall)
//   surface -> a table top: small things can stand on it, { y1, y2 } = the
//              rows of its top, measured from the top of the picture
//   small -> a small thing (mug, cactus...) that can stand on a surface
//   draw(p, c, variant) -> variant is "normal", or "on" (lamp),
//                          "on1"/"on2" (TV frames), "roll" (ball)
//
// Pixel art tips used here (cozy life-game style, 3/4 view):
//   - the TOP of an object is lighter, the FRONT is darker
//   - 3-4 shades per color, light from the top-left
//   - p.outline() at the end adds a soft dark edge in each color
//   - small details (grain, folds, a mug, books) make it feel alive
// =========================================================

const OUTLINE = "#2d2238";   // the darkest color, for eyes and small details

// Round-cornered filled rectangle (corners cut off: looks round in pixel art)
function roundRectF(p, x, y, w, h, color) {
  p.rect(x + 1, y, w - 2, h, color);
  p.rect(x, y + 1, w, h - 2, color);
}

// Wood grain: short darker lines here and there on a wooden surface
function woodGrain(p, x, y, w, h, color, seed) {
  for (let gy = y + 2; gy < y + h - 1; gy += 3) {
    for (let k = 0; k < Math.ceil(w / 30); k++) {
      const gx = x + Math.floor(hash(seed + gy * 7 + k * 13) * (w - 12));
      p.rect(gx, gy, 6 + Math.floor(hash(seed + gy + k) * 14), 1, shade(color, -0.09));
    }
  }
}

// A shape that is light on top, normal in the middle, dark at the bottom
function bevelRect(p, x, y, w, h, color) {
  p.rect(x, y, w, h, color);
  p.rect(x, y, w, 1, shade(color, 0.25));
  p.rect(x, y + h - 1, w, 1, shade(color, -0.3));
  p.rect(x + w - 1, y, 1, h, shade(color, -0.2));
}

// How the view out of the window looks in each weather (weather.js)
const WINDOW_WEATHER = {
  sunny:  { sun: true,  cloud: "#ffffff", clouds: [[30, 22], [52, 40]] },
  windy:  { sun: true,  cloud: "#ffffff", clouds: [[28, 20], [60, 44]] },
  cloudy: { sun: false, cloud: "#eef2f5", clouds: [[28, 20], [52, 18], [40, 34], [66, 40], [24, 46]], sky: "#a9b8c6" },
  rainy:  { sun: false, cloud: "#8592a0", clouds: [[28, 18], [52, 16], [70, 24], [40, 26]], sky: "#71808f", dark: true },
  snowy:  { sun: false, cloud: "#dfe6ec", clouds: [[28, 18], [52, 16], [70, 24]], sky: "#b8c6d3", snow: true },   // winter rain (seasons.js)
};

const WINDOW_GLASS_STAND_IN = "#010203";
// A shine on the glass (only where there IS glass: a round or arched window cuts its corners)
function drawWindowShine(p, shape) {
  const glass = (x, y) => shape === "round" ? Math.hypot(x + 0.5 - 48, y + 0.5 - 38) <= 26
    : shape === "arched" ? y >= 12 + 16 * (1 - Math.sqrt(Math.max(0, 1 - ((x + 0.5 - 48) / 34) ** 2))) : true;
  for (let i = 0; i < 6; i++) if (glass(22 + i, 22 - i)) p.px(22 + i, 22 - i, "rgba(255,255,255,0.7)");
  for (let i = 0; i < 4; i++) if (glass(22 + i, 26 - i)) p.px(22 + i, 26 - i, "rgba(255,255,255,0.5)");
}   // a color no window uses (the frame layer, below)

// The window's clouds (WINDOW_WEATHER), moved by dx (the drifting layer in the room, cozy-life.js).
// A cloud that goes past an edge comes back on the other side, so the strip repeats without a seam.
function drawWindowClouds(p, look, time, dx, dy, width = 0) {
  const timeSky = { dawn: true, dusk: true }[time];
  const cloud = time === "night" ? shade(look.cloud, -0.65) : timeSky ? shade(look.cloud, -0.1) : look.cloud;
  for (const [cx0, cy0] of look.clouds) {
    for (const wrap of width ? [-width, 0, width] : [0]) {
      const cx = cx0 + dx + wrap, cy = cy0 + dy;
      p.ellipse(cx, cy, 7, 3, cloud);
      p.ellipse(cx + 5, cy - 2, 5, 3, cloud);
      p.rect(cx - 6, cy + 2, 14, 1, shade(cloud, -0.2));
    }
  }
}

const FURNITURE_SPRITES = {

  // ---------- WINDOW, on the back wall (frame, glass, sun, curtain) ----------
  window: {
    w: 96, h: 80, wall: true,
    // variant = the WEATHER outside (weather.js): sunny, cloudy, rainy, windy
    // (+ the time of day, G2: "sunny-night", "rainy-dusk"... game-clock.js skyTime)
    // COZY PASS (2026-12-18): in the room it's drawn in 3 layers, so the clouds can drift (cozy-life.js):
    //   "...-view"  only what's behind the glass (no clouds)   "...-frame"  only the frame, curtains, sill
    //   no part     the whole window (the shop, the edit tray)
    draw(p, c, variant) {
      const [weatherName, time, part] = String(variant).split("-");
      const back = part !== "frame", front = part !== "view";
      const weather = WINDOW_WEATHER[weatherName] ? weatherName : "sunny";
      const look = WINDOW_WEATHER[weather];
      // The view: a sky that gets lighter near the horizon (grey when it's cloudy or rainy)...
      // At dawn and dusk it's warm; at night dark blue with stars and the moon.
      const timeSky = { dawn: "#f2b8a2", dusk: "#d98a6a", night: "#1b2d52" }[time];
      const glass = timeSky ? (look.sun ? timeSky : shade(timeSky, -0.15)) : look.sky || c.glass;
      const sky = [shade(glass, -0.14), shade(glass, -0.06), glass, shade(glass, 0.14), shade(glass, 0.28)];
      if (time === "night") sky.reverse();   // at night the sky is darker at the top
      if (back) sky.forEach((color, i) => p.rect(18, 12 + i * 11, 60, 11, time === "night" ? shade(glass, -0.1 + i * 0.05) : color));
      if (back && time === "night") {
        for (let i = 0; i < 14; i++) p.px(19 + Math.floor(hash(i * 2.7) * 58), 13 + Math.floor(hash(i * 4.1) * 36), "#e8eeff");   // stars
        if (look.sun) { p.ellipse(62, 24, 7, 7, "#f4f1de"); p.ellipse(65, 22, 6, 6, glass); }   // a crescent moon
      }
      // ...the sun (only when it's not covered by clouds; low and orange at dawn and dusk)...
      if (!back) { /* the frame layer: no sky */ } else if (look.sun && (time === "dawn" || time === "dusk")) {
        p.ellipse(time === "dawn" ? 30 : 64, 50, 9, 9, "#ffb15c");
        p.ellipse(time === "dawn" ? 30 : 64, 50, 6, 6, "#ffd28a");
      } else if (look.sun && time !== "night") {
        p.ellipse(63, 25, 10, 10, shade(c.sun, 0.55));
        p.ellipse(63, 25, 7, 7, c.sun);
        p.rect(60, 20, 3, 2, shade(c.sun, 0.7));
      }
      // ...clouds (more and darker in bad weather)...
      if (!part) drawWindowClouds(p, look, time, 0, 0);   // (the layers: cozy-life.js moves them)
      if (back) {
      // ...hills with tiny trees (bent by the wind when it's windy)
      p.ellipse(34, 62, 16, 6, look.snow ? "#f4f8fb" : look.dark ? "#6f9a68" : "#8cc084");   // white hills in the snow
      p.ellipse(62, 63, 16, 7, look.snow ? "#e3eaf0" : look.dark ? "#527a3c" : "#6a994e");
      p.rect(18, 60, 60, 4, look.snow ? "#eef3f7" : look.dark ? "#648f58" : "#7fb069");
      const bend = weather === "windy" ? 2 : 0;
      for (const x of [26, 31, 58, 66]) { p.rect(x + bend, 54, 3, 3, "#3f7d32"); p.px(x + 1, 57, "#5c4033"); }
      // Rain: slanted drops. Wind: white streaks and a flying leaf.
      if (weather === "rainy") {
        for (let i = 0; i < 26; i++) {
          const x = 19 + Math.floor(hash(i * 3.7) * 56), y = 13 + Math.floor(hash(i * 5.3) * 44);
          p.px(x, y, "#c9dcef");
          p.px(x - 1, y + 1, "#c9dcef");
        }
      }
      if (weather === "snowy") {   // snowflakes
        for (let i = 0; i < 20; i++) p.rect(19 + Math.floor(hash(i * 3.7) * 56), 13 + Math.floor(hash(i * 5.3) * 44), 1 + (i % 2), 1 + (i % 2), "#ffffff");
      }
      if (weather === "windy") {
        for (const [x, y, w] of [[22, 30, 14], [44, 46, 18], [56, 16, 12]]) p.rect(x, y, w, 1, "rgba(255,255,255,0.8)");
        p.rect(36, 50, 2, 2, "#e07a2e");
        p.px(38, 49, "#e07a2e");
      }
      }   // (end of the view behind the glass)

      // Frame around the glass, and the bars. c.shape = the window's shape (room-styles.js):
      //   classic (4 panes), cottage (6 small panes), arched (a round top), round (a big circle)
      const shape = ["cottage", "arched", "round"].includes(c.shape) ? c.shape : "classic";
      const frameDark = shade(c.frame, -0.22);
      if (front) {
      // The frame layer: the glass is a stand-in color while the outline is drawn (else the outline
      // would draw dark lines inside the empty glass), then it's made see-through (clearColor below)
      if (part === "frame") p.rect(18, 12, 60, 52, WINDOW_GLASS_STAND_IN);
      p.rect(14, 8, 68, 4, c.frame);
      p.rect(14, 64, 68, 4, frameDark);
      p.rect(14, 8, 4, 60, c.frame);
      p.rect(78, 8, 4, 60, frameDark);
      p.rect(14, 8, 68, 1, shade(c.frame, 0.3));
      const bars = shape === "cottage" ? [36, 56] : [46];   // the up-and-down bars
      for (const x of bars) { p.rect(x, 12, 4, 52, c.frame); p.rect(x + 3, 12, 1, 52, frameDark); }
      p.rect(18, 36, 60, 4, c.frame);
      p.rect(18, 39, 60, 1, frameDark);
      if (part !== "frame") drawWindowShine(p, shape);   // (the frame layer: after its glass is cleared)
      }   // (end of the frame; the cut below is for every layer)
      // Arched and round: cut away what's outside the shape, and frame its edge (4 pixels)
      if (shape === "arched" || shape === "round") {
        for (let x = 12; x < 84; x++) {
          for (let y = 4; y < 68; y++) {
            let outside, edge;
            if (shape === "arched") {   // a half oval on top of the window
              const t = (x + 0.5 - 48) / 34;
              const top = 8 + 16 * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
              outside = x < 14 || x >= 82 || y < top;
              edge = !outside && y < top + 4;
            } else {                    // a circle
              const d = Math.hypot(x + 0.5 - 48, y + 0.5 - 38);
              outside = d > 30;
              edge = !outside && d > 26;
            }
            if (outside) p.clear(x, y, 1, 1);
            else if (edge && front) p.px(x, y, y < 38 ? c.frame : frameDark);
          }
        }
      }

      if (!front) return;
      // Sill: light top, dark front
      p.rect(10, 67, 76, 2, shade(c.frame, 0.2));
      p.rect(10, 69, 76, 3, frameDark);

      // Curtains with folds, tied back in the middle
      for (const x0 of [2, 76]) {
        for (let x = x0; x < x0 + 18; x++) {
          const fold = Math.floor((x - x0) / 3) % 3;   // light, normal, dark stripes
          const color = [shade(c.curtain, 0.15), c.curtain, shade(c.curtain, -0.18)][fold];
          p.rect(x, 5, 1, 72, color);
        }
        p.rect(x0, 44, 18, 3, shade(c.curtain, -0.4));   // the tie
        p.rect(x0, 45, 18, 1, shade(c.curtain, -0.25));
        p.rect(x0, 75, 18, 2, shade(c.curtain, -0.3));   // hem
      }

      // Curtain rod with round ends
      p.rect(0, 2, 96, 3, "#6d4c33");
      p.rect(0, 2, 96, 1, "#8a6446");
      p.rect(0, 1, 4, 5, "#4a3428");
      p.rect(92, 1, 4, 5, "#4a3428");

      p.outline();
      if (part === "frame") { p.clearColor(WINDOW_GLASS_STAND_IN); drawWindowShine(p, shape); }
      p.rect(14, 73, 68, 3, "rgba(0,0,0,0.12)");   // shadow on the wall under the sill
    },
  },

  // ---------- DESK with a computer (wood, computer, screen) ----------
  desk: {
    w: 112, h: 88, surface: { y1: 42, y2: 60 },
    draw(p, c) {
      const wood = c.wood;
      const top = shade(wood, 0.18);
      const front = shade(wood, -0.12);
      const dark = shade(wood, -0.35);

      // Legs (behind the front)
      for (const x of [4, 100]) { p.rect(x, 74, 8, 13, dark); p.rect(x, 74, 2, 13, front); }

      // Desk top (seen from above: light) with wood grain
      p.rect(0, 40, 112, 22, top);
      woodGrain(p, 0, 40, 112, 22, top, 3);
      p.rect(0, 40, 112, 1, shade(wood, 0.05));          // back edge, against the wall
      p.rect(0, 61, 112, 2, shade(wood, 0.35));          // shiny front edge

      // Front: a cubby with books, and a drawer
      p.rect(0, 63, 112, 12, front);
      p.rect(4, 65, 40, 9, shade(wood, -0.45));          // the cubby (dark inside)
      const books = ["#e76f51", "#2a9d8f", "#e9c46a", "#264653", "#9b5de5", "#f4a261"];
      books.forEach((color, i) => {
        const h = 6 + (i % 3);
        p.rect(6 + i * 6, 74 - h, 5, h, color);
        p.rect(6 + i * 6, 74 - h, 1, h, shade(color, 0.25));
        p.rect(6 + i * 6, 74 - h + 2, 5, 1, shade(color, -0.3));
      });
      bevelRect(p, 54, 65, 52, 9, shade(wood, -0.05));   // drawer
      p.rect(76, 68, 8, 2, "#e9c46a");                   // handle
      p.rect(76, 69, 8, 1, "#b08d3a");

      // Keyboard, and a mouse on its pad
      p.rect(34, 49, 44, 9, "#b8bec7");
      p.rect(34, 49, 44, 1, "#dfe3e8");
      for (let y = 51; y < 56; y += 2) for (let x = 36; x < 76; x += 3) p.rect(x, y, 2, 1, "#6c727c");
      p.rect(46, 56, 20, 1, "#6c727c");                  // space bar
      p.rect(80, 48, 14, 12, "#3d5a80");
      p.ellipse(87, 54, 3, 4, "#dfe3e8");
      p.px(87, 51, "#9aa1ab");

      // Monitor (drawn last: it stands on the desk, in front of the wall)
      const pc = c.computer;
      roundRectF(p, 24, 0, 64, 38, pc);
      p.rect(25, 1, 62, 1, shade(pc, 0.3));
      p.rect(28, 4, 56, 30, c.screen);
      p.rect(28, 4, 56, 3, shade(c.screen, 0.3));        // window title bar
      p.rect(30, 5, 2, 1, "#ff6b6b"); p.rect(33, 5, 2, 1, "#ffd93d"); p.rect(36, 5, 2, 1, "#6bcb77");
      // Lines of "code"
      const code = ["#ffd93d", "#a7f3d0", "#ffffff", "#f4a261", "#a7f3d0", "#c3a6ff", "#ffffff"];
      code.forEach((color, i) => {
        const indent = [0, 4, 4, 8, 4, 0, 4][i];
        p.rect(31 + indent, 10 + i * 3, 8 + Math.floor(hash(i + 5) * 22), 1, color);
      });
      p.rect(28, 31, 56, 3, shade(c.screen, -0.15));     // darker at the bottom
      p.rect(39, 31, 3, 1, "#ffffff");                   // cursor
      p.px(56, 36, shade(pc, 0.4));                      // logo
      p.px(84, 36, "#7fff7f");                           // power light
      p.rect(52, 38, 8, 6, shade(pc, -0.2));             // stand
      p.rect(44, 44, 24, 3, pc);
      p.rect(44, 44, 24, 1, shade(pc, 0.3));

      p.outline();
    },
  },

  // ---------- BED, headboard against the wall (frame, blanket, pillow) ----------
  bed: {
    w: 80, h: 132,
    draw(p, c) {
      const frame = c.frame;
      const sheet = "#f4efe6";
      const sheetShadow = "#ddd5c4";

      // Side rails and mattress (white sheet)
      p.rect(2, 24, 76, 96, shade(frame, -0.1));
      p.rect(6, 24, 68, 92, sheet);
      p.rect(6, 24, 2, 92, sheetShadow);
      p.rect(72, 24, 2, 92, sheetShadow);

      // Pillow, puffy: light on top, shadow at the bottom, a crease in the middle
      roundRectF(p, 12, 28, 56, 20, c.pillow);
      p.rect(14, 29, 40, 2, shade(c.pillow, 0.2));
      p.rect(13, 43, 54, 4, shade(c.pillow, -0.12));
      p.rect(39, 34, 2, 8, shade(c.pillow, -0.1));

      // Folded sheet, then the blanket with a plaid (checkered) pattern
      p.rect(6, 52, 68, 6, sheet);
      p.rect(6, 57, 68, 2, sheetShadow);
      // ART PASS: a patchwork quilt instead of a flat plaid: squares in 4 tones of the blanket's
      // color (and cream), stitched edges, soft folds, light on the top edge, shadow on the sides.
      const b = c.blanket;
      const patches = [b, shade(b, 0.16), mixColor(b, "#f3e6cf", 0.55), shade(b, -0.14)];
      p.rect(4, 59, 72, 58, b);
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 6; col++) {
          const px0 = 4 + col * 12, py0 = 61 + row * 11, tone = patches[Math.floor(hash(row * 7.1 + col * 3.3) * patches.length)];
          p.rect(px0, py0, 12, 11, tone);
          if ((row + col) % 3 === 0) {                                  // a little heart / flower on some patches
            p.px(px0 + 5, py0 + 4, shade(tone, -0.25)); p.px(px0 + 7, py0 + 4, shade(tone, -0.25));
            p.rect(px0 + 5, py0 + 5, 3, 1, shade(tone, -0.25)); p.px(px0 + 6, py0 + 6, shade(tone, -0.25));
          }
          for (let sx = px0 + 1; sx < px0 + 12; sx += 2) p.px(sx, py0, shade(tone, 0.35));   // stitches
          for (let sy = py0 + 1; sy < py0 + 11; sy += 2) p.px(px0, sy, shade(tone, 0.35));
        }
      }
      for (const [fy, fx, fw] of [[78, 10, 26], [96, 40, 30], [108, 8, 22]]) {   // soft folds
        p.rect(fx, fy, fw, 1, "rgba(60, 20, 40, 0.18)");
        p.rect(fx + 2, fy + 1, fw - 4, 1, "rgba(255, 255, 255, 0.18)");
      }
      p.rect(4, 59, 72, 2, shade(b, 0.3));                // top edge, folded over
      p.rect(4, 61, 72, 1, shade(b, -0.25));
      p.rect(4, 59, 2, 58, "rgba(255, 255, 255, 0.12)");
      p.rect(72, 59, 4, 58, "rgba(60, 20, 40, 0.2)");     // the side away from the light
      p.rect(4, 112, 72, 5, "rgba(60, 20, 40, 0.14)");    // it drapes over the foot

      // Headboard with two panels and round posts
      p.rect(2, 2, 76, 25, frame);
      p.rect(2, 2, 76, 3, shade(frame, 0.25));
      for (const x of [9, 42]) {
        p.rect(x, 9, 29, 13, shade(frame, -0.22));
        p.rect(x, 21, 29, 1, shade(frame, 0.15));
      }
      for (const x of [0, 74]) {
        p.rect(x, 0, 6, 30, shade(frame, -0.05));
        p.rect(x, 0, 2, 30, shade(frame, 0.2));
      }

      // Footboard: top face light, front face dark, with a panel
      p.rect(0, 114, 80, 6, shade(frame, 0.22));
      p.rect(0, 120, 80, 10, shade(frame, -0.2));
      p.rect(8, 122, 64, 6, shade(frame, -0.32));
      p.rect(0, 114, 80, 1, shade(frame, 0.4));

      p.outline();
    },
  },

  // ---------- CARPET, oval (rug, dots) ----------
  carpet: {
    w: 160, h: 80,
    flat: true,
    // ART PASS: a braided rag rug (the coziest rug there is): rings of braid in 4 tones of
    // its two colors and cream, each ring with little slanted stitches, and a darker edge.
    draw(p, c) {
      const cream = "#f3e6cf";
      const tones = [c.rug, mixColor(c.rug, cream, 0.45), mixColor(c.dots, c.rug, 0.25), shade(c.rug, -0.16), cream, mixColor(c.dots, cream, 0.3)];
      for (let y = 0; y < 80; y++) {
        for (let x = 0; x < 160; x++) {
          const dx = (x + 0.5 - 80) / 79, dy = (y + 0.5 - 40) / 39;
          const r = Math.sqrt(dx * dx + dy * dy);
          if (r > 1) continue;
          if (r > 0.965) { p.px(x, y, shade(c.rug, -0.45)); continue; }   // the edge
          const ring = Math.floor((1 - r) * 12.5);                         // about 3 pixels a ring
          let color = tones[ring % tones.length];
          const along = Math.atan2(dy, dx) * (14 + ring * 0.5);            // the braid: slanted stitches
          const stitch = Math.floor(along + ((1 - r) * 12.5 - ring) * 2.2);
          if (stitch % 2 === 0) color = shade(color, 0.1);
          if (((1 - r) * 12.5 - ring) > 0.82) color = shade(color, -0.22);  // a groove between two rings
          p.px(x, y, color);
        }
      }
      for (let i = 0; i < 4; i++) p.rect(64 - i * 3, 70 - i * 2 + 1, 32 + i * 6, 1, "rgba(60, 30, 50, 0.08)");   // a soft shade at the front

      // Tassels on the sides
      for (let y = 28; y < 54; y += 3) {
        p.rect(0, y, 3, 1, "#fff8e7");
        p.rect(157, y, 3, 1, "#fff8e7");
      }
    },
  },

  // ---------- TV on the wall (frame, screen). Variants: off, on1, on2 ----------
  tv: {
    w: 80, h: 56, wall: true,
    draw(p, c, variant) {
      roundRectF(p, 0, 0, 80, 52, c.frame);
      p.rect(1, 1, 78, 2, shade(c.frame, 0.3));
      p.rect(1, 49, 78, 2, shade(c.frame, -0.3));

      if (variant === "on1" || variant === "on2") {
        // A tiny cartoon: a pink blob hops on a hill
        const hop = variant === "on2" ? 1 : 0;
        p.rect(5, 4, 70, 42, "#5ec8f2");
        p.rect(5, 4, 70, 10, "#4bb8e6");
        p.rect(5, 34, 70, 12, "#57b05a");
        p.ellipse(56, 35, 16, 4, "#6cc46f");
        p.ellipse(64, 13, 5, 5, "#ffd93d");
        p.ellipse(18 + hop * 6, 13, 6, 2, "#ffffff");
        const x = 26 + hop * 8, y = 22 - hop * 5;
        p.ellipse(x + 6, 34, 6, 1, "#3f8f3a");                // its shadow
        roundRectF(p, x, y, 12, 10, "#ff6b9d");
        p.rect(x + 1, y + 1, 4, 2, "#ffa3c4");
        p.rect(x + 3, y + 3, 2, 2, OUTLINE);
        p.rect(x + 8, y + 3, 2, 2, OUTLINE);
      } else {
        // Off: a dark screen with a soft reflection
        p.rect(5, 4, 70, 42, c.screen);
        for (let i = 0; i < 10; i++) p.px(10 + i, 14 - i, "rgba(255,255,255,0.18)");
        for (let i = 0; i < 6; i++) p.px(10 + i, 20 - i, "rgba(255,255,255,0.12)");
      }
      p.rect(39, 48, 2, 1, shade(c.frame, 0.45));                       // logo
      p.rect(72, 48, 2, 1, variant === "normal" ? "#c1121f" : "#7fff7f"); // power light

      p.outline();
      p.rect(4, 53, 72, 3, "rgba(0,0,0,0.12)");   // shadow on the wall
    },
  },

  // ---------- FLOOR LAMP (shade, metal). Variant: on ----------
  lamp: {
    w: 24, h: 80,
    draw(p, c, variant) {
      const on = variant === "on";
      const fill = on ? shade(c.shade, 0.5) : c.shade;

      // The shade: wider at the bottom, with soft folds
      for (let y = 1; y < 24; y++) {
        const half = 6 + Math.floor((y * 5) / 23);
        for (let x = 12 - half; x < 12 + half; x++) {
          const fold = (x + 1) % 4 === 0 ? -0.1 : 0;
          p.px(x, y, shade(fill, fold + (x > 12 + half - 3 ? -0.15 : 0)));
        }
      }
      p.rect(6, 1, 12, 1, shade(fill, 0.2));
      p.rect(1, 22, 22, 2, shade(c.shade, -0.3));            // trim at the bottom
      if (on) p.rect(8, 24, 8, 3, "#fff3b0");                // the glowing bulb

      // Pole and round base
      p.rect(11, 24, 2, 48, shade(c.metal, -0.2));
      p.rect(11, 24, 1, 48, shade(c.metal, 0.3));
      p.ellipse(12, 75, 9, 3, shade(c.metal, -0.3));
      p.ellipse(12, 74, 8, 2, c.metal);
      p.rect(9, 73, 4, 1, shade(c.metal, 0.4));

      p.outline();
    },
  },

  // ---------- CHAIR, facing us (wood, seat) ----------
  chair: {
    w: 36, h: 52,
    draw(p, c) {
      const wood = c.wood;
      // Back posts and top rail
      for (const x of [4, 28]) { p.rect(x, 0, 4, 26, wood); p.rect(x, 0, 1, 26, shade(wood, 0.25)); }
      bevelRect(p, 4, 0, 28, 6, wood);
      // Back cushion with two buttons
      roundRectF(p, 9, 7, 18, 16, c.seat);
      p.rect(10, 8, 12, 2, shade(c.seat, 0.25));
      p.rect(10, 20, 16, 2, shade(c.seat, -0.2));
      p.px(14, 14, shade(c.seat, -0.35));
      p.px(21, 14, shade(c.seat, -0.35));

      // Seat: top face light, front dark
      roundRectF(p, 2, 24, 32, 11, shade(c.seat, 0.12));
      p.rect(4, 25, 20, 2, shade(c.seat, 0.3));
      p.rect(2, 35, 32, 4, shade(c.seat, -0.22));
      bevelRect(p, 2, 38, 32, 3, wood);                      // wooden edge

      // Legs (the back ones are darker and shorter)
      for (const x of [7, 25]) p.rect(x, 41, 3, 6, shade(wood, -0.35));
      for (const x of [3, 29]) { p.rect(x, 41, 4, 11, shade(wood, -0.1)); p.rect(x, 41, 1, 11, shade(wood, 0.15)); }

      p.outline();
    },
  },

  // ---------- SOFA, facing us (fabric) ----------
  sofa: {
    w: 112, h: 64,
    // ART PASS 2: a soft fabric look: a woven texture, a deep-tufted back with buttons and
    // creases, plump cushions with piping and a dip where you sit, rolled arms, a knitted
    // throw over one arm and a pillow.
    draw(p, c) {
      const f = c.fabric;
      const weave = (x, y, w, h, color) => {                     // fabric texture on a part
        for (let yy = y; yy < y + h; yy++) for (let xx = x + (yy % 2); xx < x + w; xx += 2) p.px(xx, yy, shade(color, 0.04));
      };
      // The back: rolled top, deep tufting (a diamond pattern of buttons and creases)
      roundRectF(p, 8, 0, 96, 28, shade(f, -0.1));
      weave(9, 1, 94, 26, shade(f, -0.1));
      p.rect(9, 1, 94, 5, shade(f, 0.12)); p.rect(9, 1, 94, 1, shade(f, 0.3)); p.rect(9, 6, 94, 1, shade(f, -0.22));
      for (let row = 0; row < 2; row++) {
        for (let x = 20 + row * 9; x < 100; x += 18) {
          const y = 11 + row * 8;
          p.px(x - 2, y - 2, shade(f, -0.2)); p.px(x - 1, y - 1, shade(f, -0.25)); p.px(x + 1, y + 1, shade(f, -0.25)); p.px(x + 2, y + 2, shade(f, -0.2));   // creases
          p.px(x + 2, y - 2, shade(f, -0.2)); p.px(x + 1, y - 1, shade(f, -0.25));
          p.rect(x, y, 2, 2, shade(f, -0.45)); p.px(x, y, shade(f, 0.1));   // the button
        }
      }
      // Two seat cushions: piping on the edge, a soft dip, a darker front
      for (const x of [14, 56]) {
        roundRectF(p, x, 24, 42, 14, shade(f, 0.14));
        weave(x + 1, 25, 40, 12, shade(f, 0.14));
        p.rect(x + 2, 25, 30, 2, shade(f, 0.3));
        p.ellipse(x + 21, 31, 12, 3, shade(f, 0.08));                   // the dip
        p.rect(x, 37, 42, 1, shade(f, 0.32));                           // piping
        p.rect(x, 38, 42, 9, f); weave(x, 38, 42, 9, f);
        p.rect(x, 46, 42, 1, shade(f, -0.2));
      }
      p.rect(55, 24, 2, 23, shade(f, -0.32));
      p.rect(8, 47, 96, 8, shade(f, -0.35));                            // base
      p.rect(8, 47, 96, 1, shade(f, -0.15));
      // Rolled arms
      for (const x of [0, 96]) {
        roundRectF(p, x, 12, 16, 10, shade(f, 0.15));
        p.rect(x + 2, 13, 10, 2, shade(f, 0.32));
        p.ellipse(x + 8, 17, 4, 3, shade(f, 0.05)); p.ellipse(x + 8, 17, 2, 1, shade(f, -0.15));   // the roll's spiral
        p.rect(x, 21, 16, 34, f); weave(x, 21, 16, 34, f);
        p.rect(x + 14, 21, 2, 34, shade(f, -0.25));
        p.rect(x, 52, 16, 3, shade(f, -0.3));
      }
      // A knitted throw over the right arm (cream, with stitches and a fringe)
      p.rect(92, 10, 20, 30, "#efe3cc"); p.rect(92, 10, 20, 2, "#fff6e3");
      for (let y = 13; y < 40; y += 3) for (let x = 93; x < 111; x += 3) { p.px(x, y, "#d9c9ab"); p.px(x + 1, y + 1, "#d9c9ab"); }
      p.rect(92, 10, 1, 30, "#d9c9ab");
      for (let x = 93; x < 112; x += 2) p.rect(x, 40, 1, 3, "#e3d5ba");
      // A pillow
      roundRectF(p, 20, 14, 18, 16, "#ffd166");
      p.rect(22, 15, 10, 2, "#ffe29a");
      p.rect(20, 26, 18, 3, "#e0a800");
      p.px(29, 21, "#c99400"); p.px(19, 14, "#e0a800"); p.px(38, 14, "#e0a800");
      for (const x of [6, 100]) { p.rect(x, 55, 6, 9, "#4a3428"); p.rect(x, 55, 2, 9, "#6d4c3a"); }   // wooden legs
      p.outline();
    },
  },

  // ---------- BALL (color). Variant "roll" turns the stripe ----------
  ball: {
    w: 16, h: 16,
    draw(p, c, variant) {
      p.ellipse(8, 8, 7, 7, shade(c.color, -0.3));   // dark side...
      p.ellipse(7, 7, 6, 6, c.color);                // ...the light covers most of it
      if (variant === "roll") {
        p.rect(3, 9, 9, 2, "#ffffff");
        p.rect(5, 11, 5, 1, "#ffffff");
      } else {
        p.rect(5, 3, 2, 9, "#ffffff");
        p.rect(7, 4, 1, 7, "#ffffff");
      }
      p.rect(4, 4, 2, 1, shade(c.color, 0.5));       // shine
      p.outline();
    },
  },
};

// ---------------------------------------------------------
// WALLPAPERS and FLOORS (room-styles.js lets you pick them, 2026-12-12)
// Each one draws on the wall (y 10-100) or the floor (y 128-399), in the color you chose.
// ---------------------------------------------------------
const WALLPAPERS = {
  // Stripes (the first wallpaper). ART PASS 2: soft wide bands with thin double pinstripes,
  // a little leafy sprig in every other band, and a paper texture, like an old cozy cottage.
  stripes(p, wall) {
    for (let x = 0; x < 640; x += 32) {
      p.rect(x + 16, 10, 16, 96, shade(wall, 0.05));                     // a lighter band
      p.rect(x + 15, 10, 1, 96, shade(wall, -0.1));                      // double pinstripe
      p.rect(x + 13, 10, 1, 96, shade(wall, -0.07));
    }
    for (let y = 24; y < 100; y += 28) {                                  // leafy sprigs
      for (let x = 24 + (((y - 24) / 28) % 2) * 0; x < 640; x += 64) {
        const sy = y + (Math.floor(x / 64) % 2) * 14;
        const leaf = shade(wall, -0.16), stem = shade(wall, -0.22), bud = shade(wall, 0.22);
        p.rect(x, sy, 1, 7, stem);
        p.px(x - 1, sy + 2, leaf); p.px(x - 2, sy + 1, leaf); p.px(x + 1, sy + 4, leaf); p.px(x + 2, sy + 3, leaf);
        p.px(x, sy - 1, bud); p.px(x - 1, sy - 2, bud); p.px(x + 1, sy - 2, bud);
      }
    }
    for (let i = 0; i < 700; i++) p.px(Math.floor(hash(i * 1.37) * 640), 10 + Math.floor(hash(i * 2.11) * 96), shade(wall, (hash(i * 3.3) - 0.5) * 0.06));   // paper
  },
  // Plain paint, with a soft brush texture
  plain(p, wall) {
    for (let i = 0; i < 500; i++) p.px(Math.floor(hash(i * 1.7) * 640), 10 + Math.floor(hash(i * 2.3) * 90), shade(wall, (hash(i) - 0.5) * 0.08));
  },
  // Polka dots. Playtest: "Bolinhas has no dots": 18% lighter vanished on light walls.
  // Now bigger round dots that always stand out: darker on a light wall, lighter on a dark one.
  dots(p, wall) {
    const n = parseInt(wall.slice(1), 16);
    const light = ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150;
    const dot = shade(wall, light ? -0.28 : 0.35);
    for (let y = 20; y < 100; y += 18) {
      for (let x = 10 + ((y - 20) / 18 % 2) * 14; x < 640; x += 28) {
        p.rect(x - 2, y - 3, 5, 7, dot);    // a round dot: a tall and a wide rectangle
        p.rect(x - 3, y - 2, 7, 5, dot);
        p.px(x - 1, y - 2, shade(dot, 0.3)); // a tiny shine
      }
    }
  },
  // Bricks in rows, each a bit different, with light mortar
  brick(p, wall) {
    const brick = shade(wall, -0.18);
    for (let row = 0; row < 12; row++) {
      const y = 10 + row * 8;
      p.rect(0, y + 7, 640, 1, shade(wall, 0.25));                  // mortar
      for (let k = -1; k < 28; k++) {
        const x = k * 24 + (row % 2) * 12;
        p.rect(x, y, 23, 7, shade(brick, (hash(row * 41 + k) - 0.5) * 0.14));
        p.rect(x, y, 23, 1, shade(brick, 0.12));
        p.rect(x + 23, y, 1, 7, shade(wall, 0.25));
      }
    }
  },
  // Wood panels from the floor to the middle, and plain paint above
  panels(p, wall) {
    const wood = "#a8743f";
    p.rect(0, 56, 640, 4, shade(wood, 0.25));                       // the rail on top
    for (let x = 0; x < 640; x += 20) {
      p.rect(x, 60, 20, 56, shade(wood, (hash(x) - 0.5) * 0.1));
      p.rect(x, 60, 1, 56, shade(wood, -0.3));
      p.rect(x + 1, 60, 1, 56, shade(wood, 0.15));
    }
  },
  // Little flowers (petals a bit lighter, a yellow middle)
  flowers(p, wall) {
    for (let y = 20; y < 100; y += 20) {
      for (let x = 10 + ((y / 20) % 2) * 16; x < 640; x += 32) {
        const petal = shade(wall, 0.22);
        p.rect(x - 1, y - 3, 3, 2, petal); p.rect(x - 1, y + 2, 3, 2, petal);
        p.rect(x - 3, y - 1, 2, 3, petal); p.rect(x + 2, y - 1, 2, 3, petal);
        p.rect(x, y, 1, 1, "#f2c14e");
        p.px(x + 4, y + 4, shade(wall, -0.12));                       // a tiny leaf
      }
    }
  },
  // A night sky: the wall a bit darker, with gold stars
  stars(p, wall) {
    p.rect(0, 10, 640, 90, shade(wall, -0.35));
    for (let i = 0; i < 90; i++) {
      const x = Math.floor(hash(i * 3.1) * 636), y = 12 + Math.floor(hash(i * 5.7) * 84);
      if (hash(i * 1.3) > 0.7) { p.rect(x - 1, y, 3, 1, "#ffe29a"); p.rect(x, y - 1, 1, 3, "#ffe29a"); }
      else p.px(x, y, "#fff4c2");
    }
  },
  // Damask (a Villa, house level 4): rows of fancy diamond-and-leaf shapes
  damask(p, wall) {
    const ink = shade(wall, -0.14);
    for (let y = 22; y < 100; y += 28) {
      for (let x = 16 + ((y - 22) / 28 % 2) * 24; x < 640; x += 48) {
        for (let i = 0; i < 9; i++) {                                     // a diamond outline
          const w = i < 5 ? i : 8 - i;
          p.px(x - w * 2, y - 8 + i * 2, ink); p.px(x + w * 2, y - 8 + i * 2, ink);
        }
        p.rect(x - 1, y - 3, 3, 7, ink);                                  // the middle
        p.px(x - 4, y, ink); p.px(x + 4, y, ink);
        p.px(x, y - 12, shade(wall, 0.15)); p.px(x, y + 12, shade(wall, 0.15));
      }
    }
  },
  // Gilded panels (a Mansion, house level 5): framed panels with gold trim
  gilded(p, wall) {
    const gold = "#d4a017";
    p.rect(0, 12, 640, 2, gold);
    p.rect(0, 98, 640, 2, gold);
    for (let x = 8; x < 640; x += 64) {
      p.rect(x, 22, 48, 68, shade(wall, 0.08));
      p.rect(x, 22, 48, 1, gold); p.rect(x, 89, 48, 1, gold);
      p.rect(x, 22, 1, 68, gold); p.rect(x + 47, 22, 1, 68, gold);
      p.rect(x + 22, 52, 4, 4, gold);                                     // a little rosette
    }
  },
  // ---- New (2026-12-23): dark ones, and fairy tale ones
  // Gothic arches: tall pointed panels, like an old church
  arches(p, wall) {
    const line = shade(wall, -0.35), light = shade(wall, 0.16), inside = shade(wall, -0.12);
    for (let x = 0; x < 640; x += 40) {
      for (let y = 18; y < 104; y++) {
        const t = Math.max(0, (44 - y) / 26), half = Math.round(15 * (1 - Math.pow(t, 1.7)));
        if (half < 1) continue;
        p.rect(x + 20 - half, y, half * 2, 1, inside);
        p.rect(x + 20 - half, y, 2, 1, line); p.rect(x + 19 + half - 1, y, 2, 1, light);
      }
      p.rect(x + 19, 34, 2, 70, line);                                    // the middle bar, and a rose window
      p.rect(x + 17, 48, 6, 2, line);
      p.ellipse(x + 20, 34, 4, 4, line); p.ellipse(x + 20, 34, 2, 2, light);
      p.rect(x - 1, 12, 3, 5, line); p.rect(x - 3, 14, 7, 1, line);        // a small cross between two arches
    }
  },
  // Clouds: soft ones, a rainbow here and there
  clouds(p, wall) {
    const cloud = shade(wall, 0.62), low = shade(wall, 0.34);
    for (let k = 0; k < 9; k++) {
      const x = 36 + k * 72, y = 34 + (k % 3) * 20;
      if (k % 3 === 0) ["#f7a8b8", "#ffdf9e", "#b9e6c9", "#b8d4f5"].forEach((color, i) => { for (let a = 0; a <= 40; a++) { const w = Math.PI * (a / 40), r = 26 - i * 3; p.rect(Math.round(x + r * Math.cos(w)), Math.round(y + 4 - r * 0.8 * Math.sin(w)), 3, 3, color); } });
      for (const [dx, dy, r] of [[-13, 3, 8], [0, 0, 11], [13, 3, 8]]) p.ellipse(x + dx, y + dy + 2, r, Math.round(r * 0.7), low);
      for (const [dx, dy, r] of [[-13, 2, 8], [0, -1, 11], [13, 2, 8]]) p.ellipse(x + dx, y + dy, r - 1, Math.round(r * 0.6), cloud);
      for (const [dx, dy] of [[30, -12], [34, 16]]) { p.rect(x + dx - 1, y + dy, 3, 1, cloud); p.rect(x + dx, y + dy - 1, 1, 3, cloud); }   // sparkles
    }
  },
  // Black lace over the wall's color
  lace(p, wall) {
    const ink = mixColor(wall, "#17131f", 0.72);
    for (let x = 0; x < 640; x += 32) {
      for (let y = 10; y < 116; y++) { const w = 4 + Math.round(2 * Math.abs(Math.sin(y / 5))); p.rect(x + 16 - w, y, w * 2, 1, ink); if (y % 8 < 4) p.rect(x + 14, y, 4, 1, wall); }
      p.rect(x, 10, 1, 106, shade(wall, -0.15));
    }
    for (let x = 0; x < 640; x++) p.rect(x, 10, 1, 7 + Math.round(5 * Math.abs(Math.sin((x * Math.PI) / 16))), ink);
    for (let x = 8; x < 640; x += 16) p.rect(x - 1, 14, 3, 3, wall);
  },
  // A magic forest: trees far away, toadstools and fireflies
  forest(p, wall) {
    const far = shade(wall, -0.12), near = shade(wall, -0.26);
    for (let k = 0; k < 22; k++) { const x = k * 30 + Math.floor(hash(k) * 14); p.rect(x, 24, 5, 92, far); p.ellipse(x + 2, 22 + Math.floor(hash(k * 3) * 14), 16, 11, far); }
    for (let k = 0; k < 12; k++) { const x = 14 + k * 55 + Math.floor(hash(k * 7) * 16); p.rect(x, 30, 8, 86, near); p.ellipse(x + 4, 24 + Math.floor(hash(k * 5) * 10), 23, 13, near); p.rect(x - 8, 62, 8, 3, near); }
    for (let x = 0; x < 640; x += 3) p.rect(x, 96 - Math.floor(hash(x * 1.7) * 9), 2, 22, shade("#5e9444", (hash(x) - 0.6) * 0.4));
    for (let k = 0; k < 11; k++) { const x = 24 + k * 58, s = 5 + (k % 3); p.rect(x - 1, 90, 4, 10, "#fff3e0"); p.ellipse(x + 1, 89, s, 4, "#d64545"); p.rect(x - 2, 87, 2, 2, "#ffffff"); p.rect(x + 2, 88, 2, 1, "#ffffff"); }
    for (let k = 0; k < 34; k++) { const x = Math.floor(hash(k * 3.3) * 636), y = 22 + Math.floor(hash(k * 6.1) * 76); p.rect(x, y, 2, 2, "#ffe98a"); p.px(x + 2, y, "#fff8d0"); }
  },
};

const FLOORS = {
  // Wooden planks (the first floor). ART PASS 2: the rows get a little wider toward you
  // (perspective), every plank has its own length and tone, the grain flows in long wavy
  // lines, and the seams are soft (a dark line with a light one under it), not brick-like.
  planks(p, floor) {
    let y = 128, row = 0;
    while (y < 400) {
      const h = Math.round(13 + (y - 128) / 272 * 7);                   // 13 at the wall, 20 at the front
      let x = -Math.floor(hash(row * 3.7) * 140);
      let k = 0;
      while (x < 640) {
        const len = 90 + Math.floor(hash(row * 31.3 + k * 7.1) * 150);    // 90 to 240 long
        const plank = shade(floor, (hash(row * 31 + k * 1.7) - 0.5) * 0.14);
        p.rect(x, y, len, h, plank);
        p.rect(x, y, len, 1, shade(plank, 0.12));                        // light top edge
        p.rect(x, y + h - 2, len, 1, shade(plank, -0.06));
        for (let g = 0; g < 3; g++) {                                     // long wavy grain lines
          const gy = y + 3 + Math.floor(hash(row * 5 + k * 3 + g) * (h - 6));
          const gx = x + Math.floor(hash(row + k * 9 + g) * len * 0.3), glen = Math.floor(len * (0.35 + hash(g + k + row) * 0.5));
          for (let i = 0; i < glen; i += 1) p.px(gx + i, gy + Math.round(Math.sin((gx + i) / 17 + g) * 0.8), shade(plank, -0.09));
        }
        if (hash(row * 13 + k * 17) > 0.86) {                             // a knot in the wood, with rings
          const kx = x + 20 + Math.floor(hash(k + row) * (len - 40)), ky = y + Math.floor(h / 2);
          p.ellipse(kx, ky, 4, 2, shade(plank, -0.1));
          p.ellipse(kx, ky, 2, 1, shade(plank, -0.25));
        }
        p.rect(x, y, 1, h - 1, shade(plank, -0.28));                      // the plank's end: a soft seam
        p.rect(x + 1, y, 1, h - 1, shade(plank, 0.08));
        x += len;
        k++;
      }
      p.rect(0, y + h - 1, 640, 1, shade(floor, -0.3));                    // the seam between rows
      y += h;
      row++;
    }
    for (let i = 0; i < 40; i++) p.rect(0, 128 + i * 7, 640, 7, `rgba(255, 240, 220, ${0.012 * Math.max(0, 6 - i)})`);   // a soft sheen near the wall
  },
  // Checker tiles: your color and a light one
  tiles(p, floor) {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 20; col++) {
        const x = col * 32, y = 128 + row * 32;
        const color = (row + col) % 2 ? floor : shade(floor, 0.55);
        p.rect(x, y, 32, 32, color);
        p.rect(x, y, 32, 1, shade(color, 0.15));
        p.rect(x, y + 31, 32, 1, shade(color, -0.2));
      }
    }
  },
  // A soft carpet: fuzzy dots and a border near the wall
  carpet(p, floor) {
    p.rect(0, 128, 640, 272, floor);
    for (let i = 0; i < 2600; i++) p.px(Math.floor(hash(i * 1.9) * 640), 128 + Math.floor(hash(i * 2.9) * 272), shade(floor, (hash(i * 4.1) - 0.5) * 0.2));
    p.rect(0, 136, 640, 2, shade(floor, -0.2));
  },
  // Stone flags, grey with a hint of your color. ART PASS 2: stones of different sizes with
  // rounded corners, light on the top-left edge and shade on the bottom-right, little speckles,
  // a crack here and there; rows a bit taller toward you.
  stone(p, floor) {
    const stone = "#9a9a94";
    p.rect(0, 128, 640, 272, shade(stone, -0.38));                     // the mortar between them
    let y = 128, row = 0;
    while (y < 400) {
      const h = Math.round(26 + (y - 128) / 272 * 12);
      let x = -Math.floor(hash(row * 2.3) * 30), k = 0;
      while (x < 640) {
        const w = 34 + Math.floor(hash(row * 5.1 + k * 1.3) * 40);
        const sh = h - 2 - Math.floor(hash(row * 7 + k) * 4);
        const tinted = hash(row * 23 + k * 7) > 0.72;                   // some stones in your color
        const color = shade(tinted ? mixColor(stone, floor, 0.55) : stone, (hash(row * 17 + k * 3) - 0.5) * 0.22);
        const sx = x + 2, sy = y + 1 + Math.floor(hash(k * 3 + row) * 2), sw = w - 3;
        p.rect(sx + 2, sy, sw - 4, sh, color);                          // rounded corners
        p.rect(sx, sy + 2, sw, sh - 4, color);
        p.rect(sx + 1, sy + 1, sw - 2, sh - 2, color);
        p.rect(sx + 2, sy, sw - 4, 1, shade(color, 0.2));               // lit edge
        p.rect(sx, sy + 2, 1, sh - 4, shade(color, 0.12));
        p.rect(sx + 2, sy + sh - 1, sw - 4, 1, shade(color, -0.22));    // shaded edge
        p.rect(sx + sw - 1, sy + 2, 1, sh - 4, shade(color, -0.16));
        for (let i = 0; i < sw * sh / 40; i++) {                        // speckles
          p.px(sx + 2 + Math.floor(hash(i * 1.7 + k + row * 9) * (sw - 4)), sy + 2 + Math.floor(hash(i * 2.3 + k * 5 + row) * (sh - 4)), shade(color, hash(i + k) > 0.5 ? 0.1 : -0.12));
        }
        if (hash(row * 11 + k * 13) > 0.85) {                           // a little crack
          let cx = sx + 6 + Math.floor(hash(k + row * 3) * (sw - 12)), cy = sy + 3;
          for (let i = 0; i < sh - 6; i++) { p.px(cx, cy + i, shade(color, -0.35)); if (hash(i + cx) > 0.6) cx += hash(i * 3 + cx) > 0.5 ? 1 : -1; }
        }
        x += w;
        k++;
      }
      y += h;
      row++;
    }
  },
  // Parquet: blocks of 4 short strips, turning a quarter each time
  parquet(p, floor) {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 20; col++) {
        const x = col * 32, y = 128 + row * 32;
        const across = (row + col) % 2 === 0;
        for (let i = 0; i < 4; i++) {
          const color = shade(floor, (hash(row * 7 + col * 3 + i) - 0.5) * 0.16);
          if (across) { p.rect(x, y + i * 8, 32, 8, color); p.rect(x, y + i * 8 + 7, 32, 1, shade(floor, -0.3)); }
          else { p.rect(x + i * 8, y, 8, 32, color); p.rect(x + i * 8 + 7, y, 1, 32, shade(floor, -0.3)); }
        }
      }
    }
  },
  // Marble: big light tiles with thin grey veins
  marble(p, floor) {
    const light = shade(floor, 0.75);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 10; col++) {
        const x = col * 64, y = 128 + row * 64;
        p.rect(x, y, 64, 64, shade(light, (hash(row * 9 + col) - 0.5) * 0.06));
        p.rect(x, y, 64, 1, shade(light, -0.25)); p.rect(x, y, 1, 64, shade(light, -0.25));
        let vx = x + Math.floor(hash(row + col * 3) * 40), vy = y + 4;   // a vein wanders down
        for (let i = 0; i < 40; i++) { p.px(vx, vy, shade(light, -0.18)); vx += hash(i + row * 31 + col) > 0.5 ? 1 : -1; vy += 1.4; if (vy > y + 62) break; }
      }
    }
  },
  // Herringbone (a Family house, house level 2): short planks in a zig-zag
  herringbone(p, floor) {
    p.rect(0, 128, 640, 272, shade(floor, -0.3));
    for (let row = 0; row < 17; row++) {
      for (let col = 0; col < 40; col++) {
        const x = col * 16, y = 128 + row * 16;
        const color = shade(floor, (hash(row * 11 + col * 5) - 0.5) * 0.16);
        if ((row + col) % 2) {   // a plank lying down, then a short standing one
          p.rect(x + 1, y + 1, 15, 7, color);
          p.rect(x + 1, y + 9, 7, 6, shade(color, 0.05));
        } else {                 // a standing plank, then a short lying one
          p.rect(x + 1, y + 1, 7, 15, color);
          p.rect(x + 9, y + 1, 6, 7, shade(color, 0.05));
        }
      }
    }
  },
  // Grand tiles (a Mansion, house level 5): big light tiles with dark diamonds at the corners
  grandTiles(p, floor) {
    const light = shade(floor, 0.65);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 14; col++) {
        const x = col * 48, y = 128 + row * 48;
        p.rect(x, y, 48, 48, shade(light, (hash(row * 5 + col) - 0.5) * 0.05));
        p.rect(x, y, 48, 1, shade(light, -0.2)); p.rect(x, y, 1, 48, shade(light, -0.2));
        for (let i = 0; i < 6; i++) {   // a small dark diamond on the corner
          p.rect(x - 6 + i, y - i, (6 - i) * 2, 1, shade(floor, -0.25));
          p.rect(x - 6 + i, y + i, (6 - i) * 2, 1, shade(floor, -0.25));
        }
      }
    }
  },
  // ---- New (2026-12-23)
  // Black checkers: your color and black, polished
  blackTiles(p, floor) {
    for (let row = 0; row < 9; row++) for (let col = 0; col < 20; col++) {
      const x = col * 32, y = 128 + row * 32, color = (row + col) % 2 ? floor : "#2b2735";
      p.rect(x, y, 32, 32, color); p.rect(x, y, 32, 1, shade(color, 0.2)); p.rect(x, y + 31, 32, 1, shade(color, -0.3));
      for (let i = 0; i < 6; i++) p.px(x + 5 + i, y + 10 - i, shade(color, 0.28));       // a shine
    }
  },
  // Heart tiles
  hearts(p, floor) {
    const light = shade(floor, 0.5);
    for (let row = 0; row < 9; row++) for (let col = 0; col < 20; col++) {
      const x = col * 32, y = 128 + row * 32, a = (row + col) % 2, back = a ? shade(floor, 0.16) : light, heart = a ? light : shade(floor, 0.02);
      p.rect(x, y, 32, 32, back); p.rect(x, y + 31, 32, 1, shade(back, -0.14)); p.rect(x + 31, y, 1, 32, shade(back, -0.14));
      ["..xx.xx..", ".xxxxxxx.", ".xxxxxxx.", "..xxxxx..", "...xxx...", "....x...."].forEach((line, j) => { for (let i = 0; i < 9; i++) if (line[i] === "x") p.rect(x + 7 + i * 2, y + 10 + j * 2, 2, 2, heart); });
    }
  },
  // Castle stone: big dark blocks
  castle(p, floor) {
    const base = mixColor("#5a5766", floor, 0.25);
    p.rect(0, 128, 640, 272, shade(base, -0.45));
    for (let row = 0; row < 8; row++) for (let k = -1; k < 10; k++) {
      const x = k * 72 + (row % 2) * 36, y = 128 + row * 35, stone = shade(base, (hash(row * 13 + k * 5) - 0.5) * 0.2);
      p.rect(x + 1, y + 1, 70, 33, stone); p.rect(x + 1, y + 1, 70, 1, shade(stone, 0.2)); p.rect(x + 1, y + 33, 70, 1, shade(stone, -0.25));
      for (let i = 0; i < 26; i++) p.px(x + 3 + Math.floor(hash(i * 1.7 + k + row * 9) * 66), y + 3 + Math.floor(hash(i * 2.9 + k * 3 + row) * 29), shade(stone, hash(i) > 0.5 ? 0.12 : -0.15));
      if (hash(row * 3 + k * 11) > 0.8) for (let i = 0; i < 9; i++) p.rect(x + 1 + i, y + 30 - Math.floor(hash(i + k) * 3), 1, 4, "#5f7f4a");   // moss
    }
  },
  // A meadow indoors: grass, clover and little flowers
  meadow(p, floor) {
    const grass = mixColor("#86b85c", floor, 0.12);
    p.field(0, 128, 640, 272, (x, y) => shade(grass, Math.round((valueNoise(x, y * 1.6, 34, 5) - 0.5) * 6) / 6 * 0.22));
    for (let i = 0; i < 1500; i++) { const x = Math.floor(hash(i * 1.9) * 638), y = 130 + Math.floor(hash(i * 2.9) * 266); p.rect(x, y, 1, 3, shade(grass, hash(i * 4.1) > 0.5 ? 0.18 : -0.2)); }
    for (let i = 0; i < 90; i++) { const x = 4 + Math.floor(hash(i * 3.7) * 630), y = 134 + Math.floor(hash(i * 5.9) * 258), color = ["#ffffff", "#f7a8c4", "#ffe07a", "#c9a7eb"][i % 4]; p.rect(x - 1, y, 5, 3, color); p.rect(x, y - 1, 3, 5, color); p.rect(x + 1, y + 1, 1, 1, "#e0a52c"); }
  },
};

// ---------------------------------------------------------
// THE ROOM itself: wallpaper, floor planks and the door.
// One big 640 × 400 picture behind everything.
// ---------------------------------------------------------
function drawRoomPicture(colors, look = {}) {
  const wall = colors.wall;
  const floor = colors.floor;
  // look = the room's styles (room-styles.js): { wallpaper, floorType }. Unknown -> the first one.
  const wallpaper = Object.hasOwn(WALLPAPERS, look.wallpaper) ? look.wallpaper : "stripes";
  const floorType = Object.hasOwn(FLOORS, look.floorType) ? look.floorType : "planks";

  return cachedPicture("room|" + wall + "|" + floor + "|" + wallpaper + "|" + floorType, WORLD.width, WORLD.height, (p) => {
    // ---------- WALL (y 0-115): the wallpaper's pattern ----------
    p.rect(0, 0, 640, 116, wall);
    WALLPAPERS[wallpaper](p, wall);
    // Crown molding at the ceiling
    p.rect(0, 0, 640, 4, shade(wall, -0.35));
    p.rect(0, 4, 640, 2, shade(wall, 0.25));
    p.rect(0, 6, 640, 3, shade(wall, -0.12));
    p.rect(0, 9, 640, 1, shade(wall, -0.3));
    // The wall gets darker near the floor
    p.rect(0, 100, 640, 8, shade(wall, -0.06));
    p.rect(0, 108, 640, 8, shade(wall, -0.11));

    // ---------- BASEBOARD (y 116-127) ----------
    p.rect(0, 116, 640, 1, "#a89580");
    p.rect(0, 117, 640, 2, "#fbf4e8");
    p.rect(0, 119, 640, 6, "#efe6d8");
    p.rect(0, 125, 640, 2, "#d8ccb8");
    p.rect(0, 127, 640, 1, "#b8a892");

    // ---------- FLOOR (y 128-399): the floor's material ----------
    FLOORS[floorType](p, floor);
    // Soft shadows: where the floor meets the wall, and at the sides
    for (let i = 0; i < 6; i++) p.rect(0, 128 + i, 640, 1, `rgba(0,0,0,${0.22 - i * 0.035})`);
    for (let i = 0; i < 6; i++) {
      p.rect(i, 0, 1, 400, `rgba(0,0,0,${0.2 - i * 0.03})`);
      p.rect(639 - i, 0, 1, 400, `rgba(0,0,0,${0.2 - i * 0.03})`);
    }

    // ---------- DOOR (x 396-451): you go out to the yard through it ----------
    p.rect(390, 30, 68, 98, "#d9cdb8");                 // trim
    p.rect(390, 30, 68, 2, "#fbf4e8");
    p.rect(392, 34, 64, 94, "#efe6d8");
    p.rect(398, 36, 52, 92, "#5c4033");                 // dark gap around the door
    p.rect(400, 38, 48, 90, "#9c6b3f");                 // the door
    p.rect(400, 38, 2, 90, "#b5824f");
    p.rect(446, 38, 2, 90, "#7d5430");
    for (const [px, py, ph] of [[405, 44, 32], [426, 44, 32], [405, 84, 38], [426, 84, 38]]) {
      p.rect(px, py, 17, ph, "#8a5d36");               // recessed panels
      p.rect(px, py, 17, 1, "#6d4a2b");
      p.rect(px, py, 1, ph, "#6d4a2b");
      p.rect(px, py + ph - 1, 17, 1, "#b5824f");
      p.rect(px + 16, py, 1, ph, "#b5824f");
    }
    p.ellipse(441, 86, 2, 2, "#d4a017");                // knob
    p.px(440, 85, "#ffe29a");
    // Doormat
    p.rect(402, 132, 44, 10, "#52796f");
    p.rect(402, 134, 44, 2, "#84a98c");
    p.rect(402, 138, 44, 2, "#84a98c");
    for (let x = 403; x < 446; x += 3) { p.px(x, 131, "#84a98c"); p.px(x, 142, "#84a98c"); }
  });
}
