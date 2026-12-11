// =========================================================
// EVENT ITEM SPRITES (fun pass F6)
// The limited items from holiday events (seasons.js): Halloween,
// Christmas and New Year. Same format as sprites-furniture.js:
//   w, h, wall (hangs on the wall), small (stands on a table),
//   draw(p, c) with the painter "p" and the item's colors "c".
// They join FURNITURE_SPRITES, so the room and the yard draw them
// like any other furniture or decoration.
// =========================================================

// A little glowing light bulb (Christmas lights, lanterns...)
function bulb(p, x, y, color) {
  p.rect(x, y, 2, 2, color);
  p.px(x, y, shade(color, 0.5));   // shine
}

Object.assign(FURNITURE_SPRITES, {

  // ================= HALLOWEEN =================

  // ---------- JACK-O'-LANTERN (pumpkin): a carved pumpkin with a candle inside ----------
  jackOLantern: {
    w: 32, h: 28,
    draw(p, c) {
      const o = c.pumpkin;
      p.ellipse(16, 16, 15, 11, shade(o, -0.25));      // the pumpkin, in 3 bumps
      p.ellipse(9, 16, 7, 10, o);
      p.ellipse(23, 16, 7, 10, o);
      p.ellipse(16, 15, 7, 11, shade(o, 0.08));
      p.rect(8, 9, 3, 2, shade(o, 0.35));              // shine
      p.rect(14, 2, 4, 5, "#5a7d2c");                  // stem
      p.rect(14, 2, 2, 5, "#7aa34a");
      // The carved face, glowing yellow from the candle inside
      const glow = "#ffd93d";
      p.rect(8, 11, 5, 3, glow); p.rect(9, 10, 3, 1, glow);      // eyes (triangles)
      p.rect(19, 11, 5, 3, glow); p.rect(20, 10, 3, 1, glow);
      p.rect(15, 15, 2, 2, glow);                                 // nose
      p.rect(8, 19, 16, 3, glow);                                 // a big smile with teeth
      p.rect(10, 22, 12, 1, glow);
      for (const x of [11, 16, 20]) p.rect(x, 19, 2, 1, shade(o, -0.1));
      p.outline();
      p.ellipse(16, 27, 12, 2, "rgba(0,0,0,0.2)");     // shadow
    },
  },

  // ---------- GHOST PLUSH (sheet, cheeks): a soft, smiling ghost toy ----------
  ghostPlush: {
    w: 24, h: 28,
    draw(p, c) {
      const s = c.sheet;
      p.ellipse(12, 10, 9, 9, s);                      // round head
      p.rect(3, 10, 18, 13, s);                        // body
      for (const x of [3, 9, 15]) p.ellipse(x + 3, 23, 3, 2, s);   // wavy bottom
      p.rect(3, 12, 2, 10, shade(s, -0.12));           // shadow side
      p.rect(19, 12, 2, 10, shade(s, -0.18));
      p.rect(8, 9, 2, 3, OUTLINE);                     // eyes
      p.rect(14, 9, 2, 3, OUTLINE);
      p.rect(10, 14, 4, 1, OUTLINE);                   // smile
      p.rect(6, 12, 2, 1, c.cheeks);                   // pink cheeks
      p.rect(16, 12, 2, 1, c.cheeks);
      p.outline(-0.4);
      p.ellipse(12, 27, 9, 1, "rgba(0,0,0,0.2)");
    },
  },

  // ---------- SPOOKY CANDLES (wax): 3 dripping candles, stands on a table ----------
  spookyCandles: {
    w: 24, h: 22, small: true,
    draw(p, c) {
      for (const [x, top] of [[3, 8], [10, 4], [17, 10]]) {
        p.rect(x, top, 5, 20 - top, c.wax);
        p.rect(x, top, 2, 20 - top, shade(c.wax, 0.2));
        p.rect(x + 1, top + 2, 1, 3, shade(c.wax, 0.35));   // a drip
        p.rect(x + 2, top - 1, 1, 1, OUTLINE);              // wick
        p.rect(x + 1, top - 5, 3, 4, "#ffb703");            // flame
        p.rect(x + 2, top - 4, 1, 2, "#fff3b0");
      }
      p.rect(1, 19, 22, 3, "#4a4a4a");                      // a little iron tray
      p.outline();
    },
  },

  // ---------- GOLDEN PUMPKIN (gold): the Halloween trophy, small, shiny ----------
  goldenPumpkin: {
    w: 20, h: 20, small: true,
    draw(p, c) {
      const g = c.gold;
      p.ellipse(10, 12, 9, 7, shade(g, -0.2));
      p.ellipse(6, 12, 4, 6, g);
      p.ellipse(14, 12, 4, 6, g);
      p.ellipse(10, 11, 4, 7, shade(g, 0.15));
      p.rect(9, 2, 2, 4, "#a67c00");
      p.rect(5, 8, 2, 2, "#fff8d6");                   // sparkles
      p.px(16, 4, "#fff8d6"); p.px(17, 5, "#fff8d6"); p.px(15, 5, "#fff8d6");
      p.outline();
    },
  },

  // ---------- SCARECROW (shirt, hat): yard ----------
  scarecrow: {
    w: 44, h: 72,
    draw(p, c) {
      p.rect(20, 30, 4, 40, "#7a4b2a");                // the pole
      p.rect(4, 32, 36, 4, "#7a4b2a");                 // arms (a stick)
      p.rect(10, 30, 24, 22, c.shirt);                 // the shirt
      p.rect(10, 30, 24, 3, shade(c.shirt, 0.2));
      for (const y of [36, 42, 48]) p.rect(10, y, 24, 1, shade(c.shirt, -0.25));   // plaid
      for (const x of [16, 22, 28]) p.rect(x, 30, 1, 22, shade(c.shirt, -0.25));
      for (const x of [4, 36]) { p.rect(x, 34, 3, 5, "#e9c46a"); p.px(x + 1, 39, "#e9c46a"); }   // straw hands
      p.rect(18, 52, 8, 4, "#e9c46a");                 // straw at the waist
      p.ellipse(22, 22, 8, 8, "#e8c9a0");              // a sack head
      p.rect(18, 20, 2, 2, OUTLINE); p.rect(24, 20, 2, 2, OUTLINE);
      p.rect(18, 25, 8, 1, OUTLINE);                   // stitched smile
      for (const x of [19, 22, 25]) p.px(x, 24, OUTLINE);
      p.rect(10, 12, 24, 3, c.hat);                    // hat brim and top
      p.rect(15, 4, 14, 9, c.hat);
      p.rect(15, 10, 14, 2, "#e63946");                // hat band
      p.outline();
      p.ellipse(22, 70, 12, 2, "rgba(0,0,0,0.2)");
    },
  },

  // ================= CHRISTMAS =================

  // ---------- CHRISTMAS TREE (leaves): with lights, balls and a star ----------
  xmasTree: {
    w: 56, h: 88,
    draw(p, c) {
      const l = c.leaves;
      p.rect(24, 72, 8, 10, "#7a4b2a");                // trunk
      p.rect(16, 78, 24, 10, "#c0392b");               // pot
      p.rect(16, 78, 24, 2, "#e05a4a");
      // 4 layers of branches, wider at the bottom
      for (const [top, half, h] of [[10, 10, 16], [22, 16, 18], [36, 21, 20], [52, 26, 22]]) {
        for (let y = 0; y < h; y++) {
          const w = Math.round((half * (y + 4)) / (h + 4));
          p.rect(28 - w, top + y, w * 2, 1, y > h - 4 ? shade(l, -0.25) : l);
          p.rect(28 - w, top + y, Math.max(1, Math.round(w / 2)), 1, shade(l, 0.12));   // light side
        }
      }
      // Ornament balls and little lights
      for (const [x, y, color] of [[22, 24, "#e63946"], [33, 32, "#ffd93d"], [18, 44, "#4ea8de"], [36, 48, "#e63946"],
        [26, 58, "#ffd93d"], [14, 66, "#9b5de5"], [40, 68, "#4ea8de"], [30, 40, "#9b5de5"]]) {
        p.rect(x, y, 3, 3, color);
        p.px(x, y, shade(color, 0.5));
      }
      for (let i = 0; i < 14; i++) {
        const y = 16 + Math.floor(hash(i * 2.7) * 56);
        const x = 28 + Math.round((hash(i * 5.1) - 0.5) * (y - 6) * 0.7);
        p.px(x, y, ["#fff3b0", "#ffb3c6", "#b8f2e6"][i % 3]);
      }
      // A gold star on top
      p.rect(26, 2, 4, 8, "#ffd93d");
      p.rect(23, 5, 10, 3, "#ffd93d");
      p.px(27, 3, "#fff8d6");
      p.outline();
      p.ellipse(28, 87, 18, 2, "rgba(0,0,0,0.2)");
    },
  },

  // ---------- PILE OF PRESENTS (paper1, paper2) ----------
  giftPile: {
    w: 44, h: 28,
    draw(p, c) {
      const box = (x, y, w, h, paper, ribbon) => {
        p.rect(x, y, w, h, paper);
        p.rect(x, y, w, 2, shade(paper, 0.25));
        p.rect(x + w - 3, y + 2, 3, h - 2, shade(paper, -0.2));
        p.rect(x + Math.floor(w / 2) - 1, y, 2, h, ribbon);   // ribbon cross
        p.rect(x, y + Math.floor(h / 2), w, 2, ribbon);
        p.rect(x + Math.floor(w / 2) - 4, y - 3, 3, 3, ribbon);   // bow
        p.rect(x + Math.floor(w / 2) + 1, y - 3, 3, 3, ribbon);
      };
      box(2, 12, 18, 15, c.paper1, "#ffd93d");
      box(22, 8, 20, 19, c.paper2, "#f4f1ea");
      box(14, 18, 12, 9, "#4ea8de", "#e63946");
      p.outline();
    },
  },

  // ---------- STOCKING (sock): hangs on the wall ----------
  stocking: {
    w: 20, h: 32, wall: true,
    draw(p, c) {
      p.rect(4, 0, 12, 6, "#f4f1ea");                  // white fluffy top
      p.rect(4, 0, 12, 1, "#ffffff");
      p.rect(5, 6, 10, 16, c.sock);                    // the leg...
      p.rect(5, 18, 14, 8, c.sock);                    // ...and the foot
      p.ellipse(16, 25, 3, 3, c.sock);
      p.rect(5, 6, 3, 18, shade(c.sock, 0.2));
      p.rect(5, 23, 5, 3, "#f4f1ea");                  // heel and toe patches
      p.rect(16, 22, 3, 5, "#f4f1ea");
      for (const y of [10, 15]) p.rect(8, y, 5, 1, "#2a9d8f");   // stripes
      p.rect(8, 1, 4, 2, "#d4a017");                   // a candy cane peeking out
      p.outline();
    },
  },

  // ---------- SNOW GLOBE (base): the Christmas trophy, small ----------
  snowGlobe: {
    w: 20, h: 22, small: true,
    draw(p, c) {
      p.ellipse(10, 9, 8, 8, "#cfefff");               // the glass ball
      p.ellipse(10, 12, 7, 4, "#ffffff");              // snow inside
      p.rect(9, 5, 2, 7, "#2d6a4f");                   // a tiny tree
      p.rect(7, 8, 6, 2, "#2d6a4f");
      for (const [x, y] of [[6, 4], [13, 6], [5, 9], [14, 10]]) p.px(x, y, "#ffffff");   // falling snow
      p.px(6, 5, "rgba(255,255,255,0.9)");             // shine
      p.rect(3, 16, 14, 5, c.base);                    // wooden base
      p.rect(3, 16, 14, 1, shade(c.base, 0.3));
      p.rect(6, 18, 8, 1, "#d4a017");
      p.outline();
    },
  },

  // ---------- SNOWMAN (scarf): yard ----------
  snowman: {
    w: 40, h: 56,
    draw(p, c) {
      p.ellipse(20, 42, 15, 12, "#e8eef2");            // 3 snowballs
      p.ellipse(20, 26, 11, 9, "#f4f8fb");
      p.ellipse(20, 13, 8, 7, "#ffffff");
      p.ellipse(16, 38, 6, 5, "#ffffff");              // light on the left
      p.rect(17, 11, 2, 2, OUTLINE); p.rect(22, 11, 2, 2, OUTLINE);   // eyes
      p.rect(20, 14, 6, 2, "#ff9f1c");                 // carrot nose
      for (const y of [24, 29, 40]) p.rect(19, y, 2, 2, OUTLINE);       // buttons
      p.rect(12, 18, 16, 3, c.scarf);                  // scarf with a hanging end
      p.rect(23, 20, 4, 8, c.scarf);
      p.rect(23, 26, 4, 1, shade(c.scarf, 0.3));
      p.rect(13, 2, 14, 2, "#2b2b2b");                 // a little top hat
      p.rect(15, 0, 10, 4, "#2b2b2b");
      for (const s of [-1, 1]) {                       // stick arms
        for (let i = 0; i < 8; i++) p.px(20 + s * (10 + i), 24 - Math.floor(i / 2), "#6d4c33");
      }
      p.outline(-0.3);
      p.ellipse(20, 54, 15, 2, "rgba(0,0,0,0.15)");
    },
  },

  // ---------- LIGHT-UP REINDEER (lights): a wire reindeer covered in lights, yard ----------
  reindeer: {
    w: 48, h: 48,
    draw(p, c) {
      const wire = c.lights, glow = shade(c.lights, 0.4);
      p.rect(10, 18, 24, 10, wire);                    // body
      p.rect(12, 20, 20, 6, glow);
      for (const x of [12, 16, 28, 32]) p.rect(x, 28, 2, 16, wire);   // legs
      p.rect(32, 8, 4, 12, wire);                      // neck
      p.rect(32, 4, 10, 6, wire);                      // head
      p.rect(40, 6, 3, 3, "#e63946");                  // a red nose!
      for (const [x, y] of [[32, 0], [30, 0], [36, 0], [38, 2]]) p.rect(x, y, 2, 4, wire);   // antlers
      p.rect(6, 16, 4, 3, wire);                       // tail
      for (let i = 0; i < 12; i++) p.px(11 + Math.floor(hash(i * 3.3) * 22), 19 + Math.floor(hash(i * 1.7) * 8), "#ffffff");   // twinkles
      p.outline(-0.4);
      p.ellipse(22, 46, 14, 2, "rgba(0,0,0,0.15)");
    },
  },

  // ================= NEW YEAR =================

  // ---------- DISCO BALL (mirror): hangs from the ceiling ----------
  discoBall: {
    w: 28, h: 44, wall: true,
    draw(p, c) {
      p.rect(13, 0, 2, 14, "#4a4a4a");                 // the chain
      p.ellipse(14, 28, 12, 12, shade(c.mirror, -0.25));
      for (let y = 17; y < 40; y += 3) {               // little mirror tiles
        for (let x = 3; x < 26; x += 3) {
          if (((x - 14) / 12) ** 2 + ((y - 28) / 12) ** 2 > 0.85) continue;
          p.rect(x, y, 2, 2, hash(x * 7 + y) > 0.6 ? "#ffffff" : hash(x + y * 3) > 0.5 ? c.mirror : shade(c.mirror, -0.1));
        }
      }
      p.rect(8, 20, 2, 2, "#ffffff");                  // sparkles
      p.px(22, 18, "#fff3b0"); p.px(23, 19, "#fff3b0");
      p.outline();
    },
  },

  // ---------- PARTY BALLOONS (color1, color2) ----------
  balloons: {
    w: 32, h: 56,
    draw(p, c) {
      for (const [x, y, color] of [[8, 10, c.color1], [22, 8, c.color2], [15, 18, "#ffd93d"]]) {
        p.ellipse(x, y, 7, 9, color);
        p.rect(x - 4, y - 5, 2, 3, shade(color, 0.45));   // shine
        p.rect(x - 1, y + 9, 3, 2, shade(color, -0.2));   // knot
        for (let i = 0; i < 52 - y; i += 2) p.px(16 + Math.round((x - 16) * (1 - i / (52 - y))), y + 11 + i, "#6c757d");   // string
      }
      p.rect(12, 50, 8, 6, "#9b5de5");                 // a little weight
      p.outline();
    },
  },

  // ---------- MIDNIGHT CLOCK (gold): the New Year trophy, on the wall ----------
  midnightClock: {
    w: 28, h: 28, wall: true,
    draw(p, c) {
      p.ellipse(14, 14, 13, 13, c.gold);
      p.ellipse(14, 14, 11, 11, "#1d2d50");            // a night-blue face
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        p.px(14 + Math.round(Math.sin(a) * 9), 14 - Math.round(Math.cos(a) * 9), "#ffd93d");
      }
      p.rect(13, 5, 2, 9, "#ffffff");                  // both hands at 12: midnight!
      p.rect(13, 8, 2, 6, "#ffd93d");
      p.px(8, 7, "#ffffff"); p.px(20, 20, "#ffffff");  // stars
      p.outline();
    },
  },

  // ---------- FIREWORKS BOX (box): yard. While it's in your yard, fireworks fly (seasons.js) ----------
  fireworks: {
    w: 36, h: 32,
    draw(p, c) {
      p.rect(2, 14, 32, 16, c.box);                    // the box
      p.rect(2, 14, 32, 3, shade(c.box, 0.25));
      p.rect(2, 26, 32, 4, shade(c.box, -0.25));
      p.rect(6, 20, 24, 3, "#ffd93d");                 // a stripe
      for (const [x, color] of [[6, "#e63946"], [13, "#4ea8de"], [20, "#9b5de5"], [27, "#2a9d8f"]]) {
        p.rect(x, 4, 4, 11, color);                    // rockets sticking out
        p.rect(x, 4, 1, 11, shade(color, 0.3));
        p.rect(x + 1, 1, 2, 3, "#f4f1ea");             // fuses
      }
      p.outline();
      p.ellipse(18, 31, 16, 2, "rgba(0,0,0,0.2)");
    },
  },

  // ---------- PARTY LANTERNS (lights): a string of paper lanterns on two poles, yard ----------
  partyLights: {
    w: 96, h: 56,
    draw(p, c) {
      p.rect(2, 8, 3, 46, "#6d4c33");                  // two poles
      p.rect(91, 8, 3, 46, "#6d4c33");
      const colors = [c.lights, "#ffd93d", "#e63946", "#4ea8de", "#9b5de5"];
      for (let x = 4; x < 92; x++) {
        const y = 10 + Math.round(Math.sin(((x - 4) / 88) * Math.PI) * 10);   // the string sags
        p.px(x, y, "#3d3d3d");
        if ((x - 10) % 14 === 0) {                     // a lantern every 14 pixels
          const color = colors[((x - 10) / 14) % colors.length];
          p.rect(x - 3, y + 1, 7, 8, color);
          p.rect(x - 3, y + 1, 7, 1, shade(color, -0.3));
          p.rect(x - 2, y + 2, 2, 5, shade(color, 0.4));
          p.rect(x - 1, y + 9, 3, 1, shade(color, -0.3));
        }
      }
      p.outline(-0.4);
    },
  },
});
