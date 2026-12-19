// =========================================================
// RESOURCE ICONS AT 32 × 32 (2026-12-18, "the resource icons look outdated next to the new art")
// Gold, hearts and every material, redrawn with light from the top left, a shadow side and a
// shine, like the bottom bar's icons. They join PIXEL_ICONS_32 (ui-pixel.js), so EVERY place
// that shows a material gets them: the bag, Craft, the Market, rewards, quests, the merchant,
// the Collection and the mini-games. (The old 16 × 16 drawings stay in PIXEL_ICONS as a fallback.)
// The outline is added after (iconPicture in ui-pixel.js).
// =========================================================

// A cog: a round body with square teeth all around, a hole in the middle (parts, gears)
function iconCog(p, cx, cy, r, teeth, color) {
  const dark = shade(color, -0.3), light = shade(color, 0.3);
  for (let k = 0; k < teeth; k++) {
    const a = (k / teeth) * Math.PI * 2;
    const tx = Math.round(cx + Math.cos(a) * (r + 1)), ty = Math.round(cy + Math.sin(a) * (r + 1));
    p.rect(tx - 2, ty - 2, 4, 4, Math.sin(a) > 0.3 || Math.cos(a) > 0.5 ? dark : color);
  }
  p.ellipse(cx + 1, cy + 1, r, r, dark);         // the shadow side
  p.ellipse(cx, cy, r, r, color);
  p.ellipse(cx - 1, cy - 1, r - 3, r - 3, light); // the lit face
  p.ellipse(cx, cy, r - 4, r - 4, color);
  p.ellipse(cx, cy, Math.max(1, Math.round(r / 3)), Math.max(1, Math.round(r / 3)), "#3a3f48");   // the hole
}

// A flower head: petals around a middle (flowers, orchid)
function iconBloom(p, cx, cy, r, petal, middle) {
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [0.7, -0.7], [-0.7, 0.7]]) {
    p.ellipse(Math.round(cx + dx * r), Math.round(cy + dy * r), Math.ceil(r * 0.75), Math.ceil(r * 0.75), dy > 0 ? shade(petal, -0.15) : petal);
  }
  p.ellipse(cx - 1, cy - 2, Math.ceil(r * 0.5), Math.ceil(r * 0.4), shade(petal, 0.35));   // light on the top petals
  p.ellipse(cx, cy, Math.ceil(r * 0.45), Math.ceil(r * 0.45), middle);
  p.px(cx - 1, cy - 1, shade(middle, 0.5));
}

Object.assign(PIXEL_ICONS_32, {
  // ---- Money and hearts ----
  gold(p) {   // a thick gold coin with a raised rim and a shine
    p.ellipse(17, 17, 13, 13, "#a86a12");          // the edge (shadow, bottom right)
    p.ellipse(16, 16, 13, 13, "#e8a427");
    p.ellipse(16, 16, 10, 10, "#c98a1a");          // the rim's inner line
    p.ellipse(16, 16, 9, 9, "#ffd35a");
    p.ellipse(15, 15, 6, 6, "#ffe27f");
    p.rect(14, 9, 4, 14, "#e8a427"); p.rect(14, 9, 2, 14, "#c98a1a");   // the stamped bar
    p.rect(13, 9, 6, 2, "#e8a427"); p.rect(13, 21, 6, 2, "#e8a427");
    p.rect(7, 9, 2, 5, "#fff6c8"); p.rect(9, 7, 4, 2, "#fff6c8"); p.px(9, 9, "#fff6c8");   // the shine
  },
  heart(p) {
    const red = "#e63946", dark = "#b8232f";
    p.ellipse(10, 11, 7, 7, red); p.ellipse(22, 11, 7, 7, red);
    for (let y = 12; y < 29; y++) { const half = Math.round(14 * (1 - (y - 12) / 17)); p.rect(16 - half, y, half * 2, 1, red); }
    for (let y = 14; y < 28; y++) { const half = Math.round(14 * (1 - (y - 12) / 17)); p.rect(16 + half - 3, y, 3, 1, dark); }   // shadow side
    p.ellipse(23, 10, 4, 4, dark); p.ellipse(22, 10, 4, 4, red);
    p.ellipse(9, 9, 3, 3, "#ff8fa3"); p.rect(7, 7, 2, 2, "#ffd6de");   // the shine
  },

  // ---- The 8 everyday materials ----
  wood(p) {   // two logs: one behind, one in front with its cut end and rings
    p.rect(8, 5, 16, 8, "#6d4320"); p.rect(8, 5, 16, 2, "#8b5a2b");
    p.ellipse(24, 9, 4, 4, "#c99560"); p.ellipse(24, 9, 2, 2, "#e0b07a");
    p.rect(2, 13, 21, 14, "#8b5a2b"); p.rect(2, 13, 21, 3, "#a8713c"); p.rect(2, 24, 21, 3, "#6d4320");
    for (const [x, y, w] of [[5, 18, 6], [13, 21, 7], [8, 23, 4], [15, 16, 5]]) p.rect(x, y, w, 1, "#6d4320");   // bark
    p.ellipse(23, 20, 6, 7, "#b88350");            // the cut end
    p.ellipse(23, 20, 5, 6, "#e0b07a");
    p.ellipse(23, 20, 3, 4, "#c99560");
    p.ellipse(23, 20, 2, 2, "#e8c08a");
    p.px(23, 20, "#8b5a2b"); p.rect(20, 15, 2, 1, "#f4d4a4");
  },
  metal(p) {   // a steel ingot: a lit top, a front, a dark side
    for (let i = 0; i < 6; i++) p.rect(9 - i, 8 + i, 15 + i * 2, 1, "#c5ced9");   // the top
    p.rect(9, 9, 8, 1, "#ffffff"); p.rect(10, 10, 4, 1, "#eef2f6");
    p.rect(3, 14, 26, 10, "#8d99ae");               // the front
    p.rect(3, 14, 26, 1, "#aab5c4");
    p.rect(24, 8, 1, 6, "#9aa6b8");
    for (let i = 0; i < 6; i++) p.rect(24 + i, 8 + i, 1, 1, "#6e7a8e");          // the right slope
    p.rect(3, 22, 26, 2, "#5c6678");
    p.rect(7, 17, 9, 3, "#7a8699"); p.rect(7, 17, 9, 1, "#6a7588");               // a stamp
    p.px(5, 15, "#ffffff");
  },
  parts(p) {   // a steel cog with a bolt next to it ("the engine")
    iconCog(p, 14, 15, 10, 10, "#9aa3ad");
    p.rect(23, 21, 6, 8, "#7d8794"); p.rect(23, 21, 2, 8, "#b8c0c9");            // a bolt
    p.rect(21, 19, 10, 3, "#8d99ae"); p.rect(21, 19, 10, 1, "#c5ced9");
    for (let y = 23; y < 29; y += 2) p.rect(23, y, 6, 1, "#5c6678");
  },
  cloth(p) {   // two folded bolts of fabric, one striped
    p.rect(3, 17, 26, 10, "#d77a61"); p.rect(3, 17, 26, 2, "#ec9a82"); p.rect(3, 25, 26, 2, "#a8543f");
    p.rect(26, 17, 3, 10, "#b8604a");
    for (let x = 5; x < 26; x += 5) p.rect(x, 20, 2, 5, "#f4f1ea");                 // polka dots
    p.rect(5, 7, 24, 10, "#5fa8d3"); p.rect(5, 7, 24, 2, "#8cc6e6"); p.rect(5, 15, 24, 2, "#3d7ea6");
    p.rect(26, 7, 3, 10, "#4a95c2");
    p.rect(5, 10, 21, 1, "#f4f1ea"); p.rect(5, 13, 21, 1, "#f4f1ea");               // stripes
    p.rect(7, 8, 6, 1, "#d4eefa");
  },
  herbs(p) {   // a fresh sprig of basil: big leaves in pairs along a stem
    for (let y = 4; y < 30; y++) p.px(Math.round(19 - (y - 4) * 0.35), y, "#3f7d32");   // the stem
    const leaf = (x, y, rx, ry, c) => { p.ellipse(x, y, rx, ry, shade(c, -0.25)); p.ellipse(x - 1, y - 1, rx, ry, c); p.rect(x - rx + 1, y - 1, rx * 2 - 2, 1, shade(c, -0.15)); p.px(x - rx + 1, y - 2, shade(c, 0.4)); };
    leaf(11, 22, 6, 3, "#5ea04a"); leaf(24, 20, 5, 3, "#5ea04a");
    leaf(10, 14, 6, 3, "#6cbf4f"); leaf(25, 12, 5, 3, "#6cbf4f");
    leaf(18, 6, 3, 4, "#7ed957");
  },
  flowers(p) {   // a little bouquet: pink, yellow and purple
    for (const [x1, x2] of [[10, 15], [16, 16], [22, 17]]) for (let y = 14; y < 29; y++) p.px(Math.round(x1 + (x2 - x1) * (y - 14) / 14), y, "#3f7d32");
    p.ellipse(9, 22, 3, 2, "#5ea04a"); p.ellipse(23, 22, 3, 2, "#5ea04a");
    iconBloom(p, 8, 12, 3, "#ff7eb6", "#ffd93d");
    iconBloom(p, 24, 12, 3, "#c77dff", "#fff3b0");
    iconBloom(p, 16, 6, 3, "#ffd93d", "#e8a427");
  },
  fish(p) {   // a blue fish with a white belly, scales and a big tail
    for (let i = 0; i < 9; i++) p.rect(24 + Math.floor(i / 2), 16 - i, 2, i * 2 + 1, i < 4 ? "#2f7fb8" : "#3d8fc8");   // the tail
    p.ellipse(14, 16, 11, 8, "#2f7fb8");
    p.ellipse(14, 15, 11, 7, "#4ea8de");
    p.ellipse(13, 20, 8, 3, "#a9def9");             // the belly
    p.rect(12, 7, 7, 2, "#2f7fb8"); p.rect(14, 5, 4, 2, "#2f7fb8");                // the top fin
    for (const [x, y] of [[13, 13], [17, 12], [17, 16], [21, 14], [21, 18], [9, 15]]) p.rect(x, y, 2, 1, "#3d8fc8");   // scales
    p.ellipse(8, 14, 2, 2, "#ffffff"); p.px(8, 14, "#1b1c2e");                     // the eye
    p.rect(4, 17, 2, 1, "#1f5f8f");                                                // the mouth
    p.rect(9, 10, 5, 1, "#8fd0f4");                                                // shine
  },
  crops(p) {   // a crate of vegetables (carrots alone are the back garden's: sprites-garden.js)
    for (const [x, y, c] of [[8, 9, "#5ea04a"], [12, 7, "#7ed957"], [10, 11, "#6cbf4f"]]) p.ellipse(x, y, 4, 4, c);   // a lettuce
    p.rect(9, 8, 1, 6, "#a9ec8a");
    p.ellipse(24, 12, 4, 4, "#d8432f"); p.rect(22, 10, 2, 2, "#ff9a84"); p.rect(23, 7, 3, 1, "#4f8f3c");            // a tomato
    for (let y = 4; y < 17; y++) p.rect(16 + (y < 6 ? 1 : 0), y, y < 6 ? 2 : 4, 1, y % 2 ? "#f6c945" : "#ffe07a");   // a corn cob
    p.rect(15, 11, 2, 6, "#5ea04a"); p.rect(19, 11, 2, 6, "#4f8f3c");
    for (const [y, c] of [[16, "#b98348"], [21, "#a8743f"], [26, "#8f5f30"]]) {                                       // the crate
      p.rect(3, y, 26, 4, c); p.rect(3, y, 26, 1, shade(c, 0.3)); p.rect(3, y + 4, 26, 1, shade(c, -0.45));
    }
    for (const x of [4, 26]) p.rect(x, 16, 2, 14, "#7a4e26");
  },

  // ---- Special materials (one per place) ----
  oak(p) {   // three planks of oak, end grain showing
    for (const [y, c] of [[20, "#8f5f30"], [13, "#a8743f"], [6, "#b98348"]]) {
      p.rect(2, y, 26, 6, c); p.rect(2, y, 26, 1, shade(c, 0.3)); p.rect(2, y + 5, 26, 1, shade(c, -0.3));
      p.rect(27, y, 3, 6, shade(c, 0.15)); p.rect(28, y + 2, 1, 2, shade(c, -0.25));   // the end
      p.rect(6 + (y % 7), y + 2, 7, 1, shade(c, -0.2)); p.rect(16 - (y % 5), y + 3, 6, 1, shade(c, -0.2));   // grain
    }
  },
  copper(p) {   // a coil of shiny copper wire with a loose end
    for (let r = 12; r >= 4; r -= 2) p.ellipse(15, 16, r, r - 1, r % 4 === 0 ? "#c8702f" : "#e8924a");
    p.ellipse(15, 16, 3, 2, "#5a3418");
    for (let a = 3.6; a < 4.6; a += 0.12) p.px(Math.round(15 + Math.cos(a) * 9), Math.round(16 + Math.sin(a) * 8), "#ffc89a");   // shine
    for (let i = 0; i < 6; i++) p.rect(25 + i, 6 - Math.floor(i / 2), 1, 2, "#e8924a");    // the loose end
    p.px(30, 3, "#ffc89a");
  },
  seeds(p) {   // a seed packet with a sprout on it, seeds spilling out
    p.rect(7, 2, 18, 25, "#e8d2a8"); p.rect(7, 2, 18, 24, "#f4e1c1");
    for (let x = 7; x < 25; x += 3) p.rect(x, 2, 2, 1, "#c0604a");                  // the zigzag top
    p.rect(7, 3, 18, 4, "#c0604a"); p.rect(7, 3, 18, 1, "#e07a62");
    p.rect(10, 10, 12, 11, "#cfe8b8");                                               // the picture
    p.rect(15, 13, 2, 7, "#3f7a2f"); p.ellipse(13, 14, 3, 2, "#5fa84a"); p.ellipse(19, 13, 3, 2, "#6cbf4f");
    p.rect(10, 19, 12, 2, "#8a5a33");
    p.rect(22, 3, 2, 23, "#dcc79e");
    for (const [x, y] of [[6, 29], [10, 28], [14, 30], [21, 29], [26, 28]]) { p.ellipse(x, y, 1, 1, "#8a5a33"); p.px(x, y - 1, "#b07a45"); }
  },
  pearl(p) {   // a shiny pearl in an open pink shell
    p.ellipse(16, 11, 12, 7, "#d898a8");            // the top shell, open behind
    for (let x = 6; x < 27; x += 4) p.rect(x, 6, 1, 8, "#c47f90");
    p.ellipse(16, 22, 14, 7, "#e8b4c0");            // the bottom shell
    for (let x = 4; x < 29; x += 4) p.rect(x, 20, 1, 7, "#d89aa8");
    p.ellipse(16, 21, 10, 4, "#f4d4dc");
    p.ellipse(16, 18, 5, 5, "#e6e0d8");             // the pearl
    p.ellipse(15, 17, 4, 4, "#fbf9f4");
    p.rect(13, 15, 2, 2, "#ffffff");
  },
  wool(p) {   // a ball of wool with two knitting needles
    p.rect(4, 4, 2, 22, "#c0a070"); p.rect(26, 4, 2, 22, "#c0a070");
    p.ellipse(5, 4, 2, 2, "#e07a62"); p.ellipse(27, 4, 2, 2, "#e07a62");
    p.ellipse(17, 18, 11, 11, "#d8d0c0");
    p.ellipse(16, 17, 11, 11, "#f0ebe0");
    for (let i = 0; i < 6; i++) p.rect(8 + i, 11 + i * 2, 15 - i, 1, "#d8d0c0");   // the strands
    for (let i = 0; i < 4; i++) p.rect(18 + i, 9 + i, 1, 12 - i * 2, "#e2dacb");
    p.rect(10, 10, 4, 2, "#ffffff");
    for (let i = 0; i < 6; i++) p.px(24 + i, 26 + Math.round(Math.sin(i) * 1.5), "#d8d0c0");   // the loose thread
  },
  silk(p) {   // folded purple silk with a shiny sheen
    p.rect(3, 18, 26, 9, "#9a48b0"); p.rect(3, 18, 26, 2, "#b866cc");
    p.rect(4, 8, 24, 11, "#c46ad8"); p.rect(4, 8, 24, 2, "#e09af0"); p.rect(4, 17, 24, 2, "#a855c0");
    for (let i = 0; i < 10; i++) p.px(8 + i * 2, 16 - i, "#f4d0fa");                // the sheen
    for (let i = 0; i < 8; i++) p.px(9 + i * 2, 17 - i, "#e8b4f4");
    p.rect(26, 8, 2, 19, "#8a3aa0");
    p.rect(6, 22, 20, 1, "#c46ad8");
  },

  // ---- Rare materials (only specialists find them) ----
  amber(p) {   // a glowing drop of amber with a tiny leaf inside
    for (let y = 4; y < 12; y++) p.rect(16 - Math.round((y - 4) * 0.9), y, Math.round((y - 4) * 1.8) + 1, 1, "#d98e04");
    p.ellipse(16, 19, 10, 10, "#b87400");
    p.ellipse(15, 18, 10, 10, "#f4b400");
    p.ellipse(14, 16, 6, 6, "#ffcc33");
    p.rect(14, 19, 6, 1, "#6a994e"); p.rect(16, 18, 2, 1, "#6a994e"); p.px(19, 18, "#4f7a3a");   // the leaf
    p.rect(10, 12, 2, 4, "#fff0b8"); p.px(12, 11, "#fff0b8");
  },
  gears(p) {   // two brass gears turning together
    iconCog(p, 11, 18, 8, 8, "#b8860b");
    iconCog(p, 23, 9, 6, 7, "#d4a017");
  },
  orchid(p) {   // a purple orchid on its stem
    p.rect(24, 12, 1, 18, "#3f7d32"); p.ellipse(22, 27, 4, 2, "#4f8f3c");
    iconBloom(p, 13, 12, 6, "#c77dff", "#fff3b0");
    p.ellipse(13, 17, 3, 3, "#9b4fd0"); p.px(13, 16, "#f4d0fa");                   // the lip
    iconBloom(p, 24, 8, 3, "#d89cff", "#fff3b0");
  },
  coral(p) {   // a branch of red coral on a little rock
    const red = "#e85d5d";
    p.ellipse(16, 27, 10, 3, "#8a8f99"); p.ellipse(15, 26, 8, 2, "#a8adb6");
    for (const [x, top] of [[16, 6], [10, 11], [22, 9], [7, 16], [25, 15]]) {
      p.rect(x - 1, top, 3, 26 - top, red); p.px(x - 1, top, "#ff9a9a"); p.rect(x + 1, top + 2, 1, 22 - top, "#b83a3a");
      p.ellipse(x, top, 2, 2, "#ff7b7b");
    }
    p.rect(9, 18, 8, 2, red); p.rect(16, 16, 7, 2, red); p.rect(7, 20, 4, 2, red); p.rect(21, 20, 5, 2, red);
  },
  honey(p) {   // a jar of golden honey with a cloth lid and a drip
    p.rect(7, 10, 18, 19, "#d98e04"); p.rect(6, 12, 20, 15, "#e8a020");
    p.rect(8, 12, 15, 14, "#f4b400"); p.rect(9, 13, 3, 11, "#ffd35a");              // light through the glass
    p.rect(11, 16, 10, 7, "#f4f1ea"); p.rect(11, 16, 10, 1, "#ffffff");              // the label
    p.ellipse(16, 19, 2, 2, "#e8a427");
    p.rect(6, 5, 20, 6, "#c0604a"); p.rect(6, 5, 20, 2, "#e07a62");                  // the cloth lid
    for (let x = 6; x < 26; x += 4) p.rect(x, 10, 2, 1, "#c0604a");
    p.rect(8, 8, 16, 1, "#8a3a2a");                                                  // the string
    p.rect(22, 11, 2, 5, "#f4b400"); p.ellipse(23, 16, 1, 1, "#f4b400");             // a drip
  },
  lace(p) {   // a round doily of antique lace
    p.ellipse(16, 16, 14, 14, "#e8e0d0");
    p.ellipse(16, 16, 13, 13, "#fbf7ee");
    for (let k = 0; k < 16; k++) {   // the scalloped edge holes
      const a = (k / 16) * Math.PI * 2;
      p.px(Math.round(16 + Math.cos(a) * 11), Math.round(16 + Math.sin(a) * 11), "#d8cbb4");
    }
    for (let k = 0; k < 8; k++) {    // petals in the middle
      const a = (k / 8) * Math.PI * 2;
      p.ellipse(Math.round(16 + Math.cos(a) * 6), Math.round(16 + Math.sin(a) * 6), 2, 2, "#e8dcc6");
      p.px(Math.round(16 + Math.cos(a) * 6), Math.round(16 + Math.sin(a) * 6), "#fbf7ee");
    }
    p.ellipse(16, 16, 3, 3, "#e8dcc6"); p.ellipse(16, 16, 1, 1, "#fbf7ee");
  },
});
