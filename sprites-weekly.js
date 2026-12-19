// =========================================================
// WEEKLY PRIZES (2026-12-18): yard decorations you only get when your street reaches its weekly
// goal and you helped (weekly-goal.js). Same rules as sprites-yard.js: their feet land on the grass.
// =========================================================
Object.assign(FURNITURE_SPRITES, {
  // A stone well with a little roof, a rope and a bucket
  wishingWell: {
    w: 52, h: 72,
    draw(p, c) {
      for (const x of [8, 40]) { p.rect(x, 16, 4, 36, "#7a4b2a"); p.rect(x, 16, 1, 36, "#9a6a42"); }   // posts
      for (let y = 0; y < 16; y++) {                                       // the shingled roof
        const half = 7 + Math.round(y * 1.2);
        p.rect(26 - half, y + 2, half * 2, 1, y % 4 === 3 ? shade(c.roof, -0.3) : c.roof);
        p.rect(26 - half, y + 2, 3, 1, shade(c.roof, 0.2));
      }
      p.rect(12, 24, 28, 3, "#8a5d36"); p.rect(12, 24, 28, 1, "#a87848");  // the roller, the rope and the bucket
      p.rect(23, 23, 6, 5, "#d8c39a"); p.rect(25, 28, 1, 12, "#d8c39a");
      p.ellipse(26, 49, 21, 6, shade(c.stone, 0.12));                      // the rim, and the water
      p.ellipse(26, 49, 16, 3, "#2f5d7c"); p.rect(18, 49, 7, 1, "#7fbfdc");
      p.rect(21, 37, 10, 8, "#9a6a42"); p.rect(21, 40, 10, 1, "#5a5a62"); p.rect(21, 37, 10, 1, "#c08a58");
      p.rect(5, 53, 42, 14, c.stone);
      p.ellipse(26, 66, 21, 4, c.stone);
      for (let row = 0; row < 3; row++) {                                  // stones
        p.rect(5, 57 + row * 5, 42, 1, shade(c.stone, -0.22));
        for (let x = 10 + (row % 2) * 5; x < 46; x += 10) { p.rect(x, 53 + row * 5, 1, 4, shade(c.stone, -0.25)); p.rect(x + 2, 54 + row * 5, 5, 1, shade(c.stone, 0.15)); }
      }
      p.rect(41, 54, 6, 13, "rgba(30, 20, 40, 0.16)");
      for (const x of [6, 11, 43]) { p.rect(x, 65, 1, 4, "#4c9a4c"); p.rect(x - 1, 63, 3, 2, "#ffd93d"); }   // flowers at its foot
      p.outline();
    },
  },
  // A wooden cart full of flowers
  flowerCart: {
    w: 60, h: 48,
    draw(p, c) {
      const petals = ["#ff7eb6", "#ffd93d", "#f4f1ea", "#9b5de5", "#e63946"];
      for (let i = 0; i < 15; i++) {                                       // the flowers
        const x = 8 + (i * 17) % 38, y = 7 + (i * 7) % 11;
        p.rect(x + 1, y + 3, 1, 12, "#3f7d32"); p.rect(x - 1, y + 8, 2, 1, "#4c9a4c");
        p.rect(x, y, 3, 3, petals[i % 5]); p.rect(x + 1, y - 1, 1, 5, petals[i % 5]); p.px(x + 1, y + 1, "#ff9f1c");
      }
      p.rect(4, 20, 44, 14, c.wood);                                       // the cart
      p.rect(4, 20, 44, 2, shade(c.wood, 0.25)); p.rect(4, 27, 44, 1, shade(c.wood, -0.25)); p.rect(4, 32, 44, 2, shade(c.wood, -0.2));
      for (const x of [14, 26, 38]) p.rect(x, 22, 1, 12, shade(c.wood, -0.25));
      p.rect(48, 23, 11, 3, shade(c.wood, -0.1)); p.rect(57, 21, 2, 7, shade(c.wood, -0.3));   // the handle
      p.rect(44, 34, 3, 12, shade(c.wood, -0.3));                          // the leg
      p.ellipse(16, 37, 10, 10, "#5a3a1e"); p.ellipse(16, 37, 7, 7, shade(c.wood, 0.3));       // the wheel
      p.rect(15, 29, 2, 16, "#5a3a1e"); p.rect(8, 36, 16, 2, "#5a3a1e"); p.ellipse(16, 37, 2, 2, "#8d99ae");
      p.outline();
    },
  },
  // The street's flag on a pole, with a heart
  streetFlag: {
    w: 36, h: 76,
    draw(p, c) {
      p.rect(5, 5, 3, 66, "#e8e2d2"); p.rect(7, 5, 1, 66, "#b8b0a0");      // the pole and its gold ball
      p.ellipse(6, 4, 3, 3, "#ffd35a"); p.px(5, 3, "#fff3c4");
      for (let x = 0; x < 26; x++) {                                       // the cloth, waving
        const wave = Math.round(Math.sin(x / 4.5) * 2), tone = shade(c.cloth, Math.cos(x / 4.5) * 0.14);
        p.rect(8 + x, 10 + wave, 1, 20, tone);
        p.rect(8 + x, 11 + wave, 1, 2, "#fff4dc"); p.rect(8 + x, 27 + wave, 1, 2, "#fff4dc");
      }
      for (const [x, y, w] of [[16, 16, 3], [22, 16, 3], [15, 17, 11], [15, 18, 11], [16, 19, 9], [17, 20, 7], [18, 21, 5], [19, 22, 3], [20, 23, 1]]) p.rect(x, y, w, 1, "#fff4dc");
      p.ellipse(7, 71, 6, 3, "#a39c8f"); p.rect(3, 69, 7, 1, "#c9c2b5");   // the stone foot
      p.outline();
    },
  },
  // A wooden signpost: two arrows, a heart, and a little lamp (the porch light!)
  neighborSign: {
    w: 44, h: 64,
    draw(p, c) {
      p.rect(20, 8, 4, 54, "#7a4b2a"); p.rect(20, 8, 1, 54, "#9a6a42");    // the post
      for (const [x, y, way] of [[4, 18, 1], [8, 33, -1]]) {               // two arrow boards
        p.rect(x, y, 32, 11, c.wood); p.rect(x, y, 32, 2, shade(c.wood, 0.25)); p.rect(x, y + 9, 32, 2, shade(c.wood, -0.2));
        for (let i = 0; i < 5; i++) p.rect(way > 0 ? x + 32 + i : x - 1 - i, y + 1 + i, 1, 9 - i * 2, c.wood);
        p.px(x + 3, y + 5, "#5a3a1e"); p.px(x + 28, y + 5, "#5a3a1e");
      }
      for (const [x, y, w] of [[16, 21, 3], [21, 21, 3], [15, 22, 10], [16, 23, 8], [17, 24, 6], [18, 25, 4], [19, 26, 2]]) p.rect(x, y, w, 1, "#e63946");   // a heart
      p.rect(14, 37, 18, 1, "#5a3a1e"); p.rect(14, 39, 12, 1, "#5a3a1e");  // some writing
      p.rect(18, 1, 8, 2, "#3d3d3d"); p.rect(19, 3, 6, 6, "#ffe08a"); p.rect(21, 4, 2, 4, "#fff8dc"); p.rect(18, 9, 8, 1, "#3d3d3d");   // the lamp
      for (const x of [14, 28, 32]) { p.rect(x, 58, 1, 5, "#4c9a4c"); p.rect(x - 1, 56, 3, 3, x === 28 ? "#ffd93d" : "#ff7eb6"); }
      p.outline();
    },
  },
});
