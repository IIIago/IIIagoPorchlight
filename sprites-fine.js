// =========================================================
// PLAIN PIECES, REDRAWN (2026-12-20): the old furniture and yard things that looked flat next to the
// farmhouse ones, drawn again at double detail (fine: 2 = the picture is 2 × w wide and 2 × h high).
// Same size, same colors to choose, same place in the room: only the drawing changes.
// Loaded after the other sprites-*.js files: redraw() puts the new drawing over the old one.
// =========================================================

function redraw(type, draw) { Object.assign(FURNITURE_SPRITES[type], { fine: 2, draw }); }

// ---------------------------------------------------------
// The small parts they share (double pixels)
// ---------------------------------------------------------
// A wooden board: long grain lines, a knot, light on top, dark below
function fineWood(p, x, y, w, h, color, seed = 1) {
  p.rect(x, y, w, h, color);
  for (let yy = y + 2; yy < y + h - 1; yy += 3) {
    for (let xx = x + 1 + Math.floor(hash(yy + seed) * 6); xx < x + w - 3;) {
      const long = Math.min(x + w - 1 - xx, 5 + Math.floor(hash(xx * 1.3 + yy + seed) * 16));
      p.rect(xx, yy, long, 1, shade(color, (hash(xx + yy * 2.7 + seed) - 0.6) * 0.3));
      xx += long + 3 + Math.floor(hash(xx + seed) * 8);
    }
  }
  if (w > 30 && h > 10) { const kx = x + 8 + Math.floor(hash(seed * 3.1) * (w - 18)), ky = y + Math.round(h * 0.55); p.ellipse(kx, ky, 3, 2, shade(color, -0.2)); p.px(kx, ky, shade(color, -0.4)); }
  p.rect(x, y, w, 1, shade(color, 0.32));
  p.rect(x, y + h - 1, w, 1, shade(color, -0.3));
}
// A drawer or a door: a frame, a panel inside, a shadow under it
function finePanel(p, x, y, w, h, color, seed) {
  p.rect(x - 1, y - 1, w + 2, h + 2, shade(color, -0.38));
  fineWood(p, x, y, w, h, shade(color, 0.08), seed);
  p.rect(x + 3, y + 3, w - 6, 1, shade(color, -0.25)); p.rect(x + 3, y + 3, 1, h - 6, shade(color, -0.25));
  p.rect(x + 3, y + h - 4, w - 6, 1, shade(color, 0.28)); p.rect(x + w - 4, y + 3, 1, h - 6, shade(color, 0.28));
}
function fineKnob(p, x, y) { p.ellipse(x, y + 1, 3, 3, "rgba(30,15,5,.4)"); p.ellipse(x, y, 3, 3, "#c08a1c"); p.ellipse(x - 1, y - 1, 1, 1, "#ffe9a8"); }
// Leaves with a light side, in a cloud
function fineLeaves(p, cx, cy, rx, ry, color, seed = 1, size = 4) {
  p.ellipse(cx, cy, rx, ry, shade(color, -0.3));
  const n = Math.round(rx * ry / (size * 2.2));
  for (let i = 0; i < n; i++) {
    const a = hash(i * 2.3 + seed) * Math.PI * 2, d = Math.sqrt(hash(i * 5.9 + seed)) * 0.92;
    const x = Math.round(cx + Math.cos(a) * rx * d), y = Math.round(cy + Math.sin(a) * ry * d), light = (cy - y) / ry * 0.22 + (cx - x) / rx * 0.08;
    p.ellipse(x, y, size - 1, Math.max(1, size - 2), shade(color, light - 0.06));
    p.rect(x - 1, y - 1, 2, 1, shade(color, light + 0.18));
  }
}
// A rose: folded petals
function fineRose(p, x, y, r, color) {
  p.ellipse(x, y, r, r, shade(color, -0.22)); p.ellipse(x - 1, y - 1, r - 1, r - 1, color);
  p.ellipse(x, y, Math.max(1, r - 3), Math.max(1, r - 3), shade(color, -0.3)); p.px(x, y, shade(color, 0.1));
  p.rect(x - r + 2, y - r + 2, 3, 1, shade(color, 0.4)); p.rect(x + 1, y + r - 2, 3, 1, shade(color, 0.18));
}
const fineShadow = (p, x, y, rx, ry) => p.under(() => p.ellipse(x, y, rx, ry, "rgba(30,30,20,.22)"));

// ---------------------------------------------------------
// THE ROOM
// ---------------------------------------------------------
redraw("sideTable", (p, c) => {          // 56 x 72
  p.ellipse(28, 8, 27, 7, shade(c.wood, -0.25)); p.ellipse(28, 6, 27, 6, shade(c.wood, 0.15)); p.ellipse(27, 5, 23, 4, shade(c.wood, 0.24));
  for (const [x, y, w] of [[10, 5, 14], [28, 3, 16], [20, 7, 20], [40, 6, 8]]) p.rect(x, y, w, 1, shade(c.wood, 0.05));
  p.ellipse(28, 6, 13, 4, "#f4f1ea"); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.ellipse(Math.round(28 + Math.cos(a) * 13), Math.round(6 + Math.sin(a) * 4), 2, 1, "#ffffff"); } p.ellipse(28, 6, 8, 2, "#e3dccb");   // a lace doily
  for (const [y, w] of [[14, 10], [17, 6], [20, 8], [24, 12], [30, 14], [36, 12], [41, 8], [45, 6], [49, 10], [53, 8]]) { p.ellipse(28, y, w / 2, 3, c.wood); p.rect(28 - Math.round(w / 2) + 1, y - 1, 2, 3, shade(c.wood, 0.28)); p.rect(28 + Math.round(w / 2) - 2, y - 1, 2, 3, shade(c.wood, -0.28)); }   // a turned leg
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) p.rect(28 + s * i - 1, 55 + Math.round(i * i * 0.04), 3, 4, shade(c.wood, s < 0 ? 0.05 : -0.2));
  for (const x of [9, 46]) p.ellipse(x, 69, 3, 2, "#c08a1c");
  p.rect(25, 55, 6, 10, shade(c.wood, -0.1)); p.outline();
});

redraw("bonsai", (p, c) => {             // 44 x 36
  for (let i = 0; i < 16; i++) { const x = 22 + Math.round(Math.sin(i / 4) * 4); p.rect(x - 2, 24 - i, i < 4 ? 6 : 4, 1, "#7a5236"); p.px(x - 2, 24 - i, "#a97a52"); p.px(x + 1, 24 - i, "#553522"); }
  for (let i = 0; i < 9; i++) { p.rect(24 + i, 15 - Math.round(i * 0.4), 2, 2, "#6d4830"); p.rect(19 - i, 18 - Math.round(i * 0.3), 2, 2, "#6d4830"); }
  fineLeaves(p, 11, 13, 10, 5, c.leaves, 3, 3); fineLeaves(p, 33, 11, 10, 5, c.leaves, 8, 3); fineLeaves(p, 22, 6, 11, 5, c.leaves, 5, 3);
  p.rect(4, 24, 36, 3, shade(c.pot, 0.25)); p.rect(4, 24, 36, 1, shade(c.pot, 0.5)); p.rect(6, 27, 32, 6, c.pot); p.rect(6, 31, 32, 2, shade(c.pot, -0.25));
  for (let x = 10; x < 36; x += 6) { p.rect(x, 28, 3, 1, shade(c.pot, 0.4)); p.px(x + 3, 29, shade(c.pot, 0.4)); }
  for (const x of [8, 32]) p.rect(x, 33, 5, 3, shade(c.pot, -0.35));
  p.ellipse(13, 23, 6, 1, "#7cab4a"); p.ellipse(31, 23, 5, 1, "#8dbb5c"); p.ellipse(30, 22, 2, 1, "#b8b2a6"); p.outline(-0.5);
});

redraw("yogaMat", (p, c) => {            // 144 x 56
  p.rect(0, 8, 130, 40, c.mat); p.rect(0, 8, 130, 2, shade(c.mat, 0.35)); p.rect(0, 45, 130, 3, shade(c.mat, -0.3));
  for (let y = 12; y < 44; y += 4) for (let x = 3 + (y % 8 ? 0 : 3); x < 124; x += 6) p.rect(x, y, 2, 1, shade(c.mat, -0.12));   // soft dots
  p.rect(4, 12, 118, 1, shade(c.mat, 0.2)); p.rect(4, 42, 118, 1, shade(c.mat, 0.2));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.ellipse(Math.round(62 + Math.cos(a) * 9), Math.round(28 + Math.sin(a) * 7), 4, 3, shade(c.mat, 0.22)); p.ellipse(Math.round(62 + Math.cos(a) * 10), Math.round(28 + Math.sin(a) * 8), 2, 1, shade(c.mat, 0.42)); }   // a lotus
  p.ellipse(62, 28, 5, 4, shade(c.mat, 0.5)); p.ellipse(62, 28, 2, 2, "#ffe08a");
  for (const x of [22, 102]) { p.ellipse(x, 28, 6, 5, shade(c.mat, 0.16)); p.ellipse(x, 28, 4, 3, c.mat); }
  p.ellipse(133, 28, 10, 21, shade(c.mat, -0.1)); p.ellipse(133, 28, 8, 17, shade(c.mat, 0.12)); p.ellipse(133, 28, 6, 13, shade(c.mat, -0.2)); p.ellipse(133, 28, 4, 9, shade(c.mat, 0.05)); p.ellipse(133, 28, 2, 5, shade(c.mat, -0.45));
  p.outline(-0.5);
});

redraw("treadmill", (p, c) => {          // 144 x 104
  for (const [x, k] of [[106, 0.15], [130, -0.05]]) { p.rect(x, 14, 6, 60, shade(c.body, k)); p.rect(x, 14, 2, 60, shade(c.body, k + 0.3)); }
  p.rect(78, 34, 34, 6, shade(c.body, 0.1)); p.rect(78, 34, 34, 2, shade(c.body, 0.4)); p.rect(78, 33, 14, 8, "#e0525a"); p.rect(78, 33, 14, 2, "#ff8f8f");   // the handle, with a grip
  p.rect(96, 0, 46, 22, shade(c.body, -0.1)); p.rect(96, 0, 46, 2, shade(c.body, 0.4)); p.rect(100, 4, 26, 13, "#16352c"); p.rect(101, 5, 24, 11, "#1f5a45");
  for (let i = 0; i < 20; i++) { const h = 2 + Math.round((Math.sin(i * 0.9) + 1) * 3); p.rect(103 + i, 15 - h, 1, h, "#7dff9d"); }   // your run, as a little hill
  for (const [x, y, k] of [[130, 5, "#e0525a"], [136, 5, "#7dd87d"], [130, 11, "#ffd166"], [136, 11, "#5aa0d8"]]) p.rect(x, y, 4, 4, k);
  p.rect(120, 24, 8, 12, "#8fd4f5"); p.rect(121, 22, 6, 3, "#3f7fae"); p.rect(121, 26, 2, 8, "#dff3ff");   // a water bottle
  p.rect(0, 70, 140, 20, shade(c.body, -0.15)); p.rect(0, 70, 140, 2, shade(c.body, 0.25)); p.rect(0, 86, 140, 4, shade(c.body, -0.4)); p.rect(4, 78, 92, 2, "#e0525a");
  p.rect(6, 62, 128, 10, "#2b2d38"); p.rect(6, 62, 128, 2, "#565a6b"); for (let x = 10; x < 130; x += 8) { p.rect(x, 66, 5, 1, "#474b5c"); p.rect(x + 3, 69, 5, 1, "#3a3d4c"); }
  p.ellipse(7, 68, 6, 6, "#5d6273"); p.ellipse(7, 68, 3, 3, "#9aa0b0"); for (const x of [8, 124]) p.rect(x, 90, 10, 5, "#23242e");
  p.outline();
});

redraw("gameConsole", (p, c, variant) => {   // 52 x 28
  p.rect(0, 6, 32, 18, c.body); p.rect(0, 6, 32, 2, shade(c.body, 0.4)); p.rect(0, 21, 32, 3, shade(c.body, -0.35)); p.rect(2, 10, 20, 8, shade(c.body, -0.2)); p.rect(4, 13, 16, 2, "#10121c"); p.rect(4, 13, 16, 1, shade(c.body, 0.2));
  const light = variant === "on1" ? "#7dff7d" : variant === "on2" ? "#ffd166" : "#2a9d8f"; p.ellipse(27, 11, 2, 2, light); p.rect(25, 16, 5, 2, shade(c.body, 0.3));
  for (let x = 24; x < 31; x += 2) p.rect(x, 19, 1, 2, "#10121c");
  for (const [x, k] of [[4, "#e0525a"], [8, "#5aa0d8"]]) { p.rect(x, 2, 3, 5, k); p.rect(x, 2, 3, 1, shade(k, 0.4)); }   // games on top
  for (let i = 0; i < 9; i++) p.rect(31 + i, 22 + Math.round(Math.sin(i / 2) * 2), 1, 1, "#23242e");   // the cable
  p.ellipse(39, 20, 4, 5, "#4b4f60"); p.ellipse(48, 20, 3, 5, "#4b4f60"); p.rect(38, 15, 11, 8, "#5d6273"); p.rect(38, 15, 11, 1, "#9aa0b0");
  p.rect(39, 18, 4, 1, "#23242e"); p.rect(40, 17, 2, 3, "#23242e"); p.px(46, 17, "#e63946"); p.px(48, 18, "#ffd166"); p.px(46, 19, "#4ea8de"); p.outline();
});

redraw("speakers", (p, c, variant) => {  // 44 x 88
  fineWood(p, 0, 0, 44, 88, c.wood, 7); p.rect(0, 0, 3, 88, shade(c.wood, 0.25)); p.rect(41, 0, 3, 88, shade(c.wood, -0.3)); p.rect(4, 4, 36, 76, "#2c2a35");
  for (let y = 6; y < 79; y += 2) for (let x = 5 + (y % 4 ? 0 : 1); x < 39; x += 2) p.px(x, y, "#3c3a48");       // the cloth
  const cone = (x, y, r) => { p.ellipse(x, y, r, r, "#6c7080"); p.ellipse(x, y, r - 1, r - 1, "#15151c"); p.ellipse(x, y, r - 3, r - 3, "#3a3d4c"); p.ellipse(x, y, r - 5, r - 5, "#262833"); p.ellipse(x, y, Math.round(r / 3), Math.round(r / 3), "#9aa0b0"); p.ellipse(x - 1, y - 1, Math.max(1, Math.round(r / 6)), Math.max(1, Math.round(r / 6)), "#e6e9f2"); };
  cone(22, 20, 12); cone(22, 54, variant === "on" ? 17 : 15); for (const [x, y] of [[8, 8], [36, 8], [8, 76], [36, 76]]) p.ellipse(x, y, 1, 1, "#9aa0b0");
  p.rect(14, 74, 16, 4, "#c08a1c"); p.rect(14, 74, 16, 1, "#ffe9a8"); p.ellipse(34, 37, 2, 2, variant === "on" ? "#7dff9d" : "#4b8f6a"); for (const x of [4, 34]) p.rect(x, 85, 7, 3, "#23242e"); p.outline();
});

redraw("petBed", (p, c) => {             // 80 x 44
  p.ellipse(40, 25, 38, 18, shade(c.bed, -0.25)); p.ellipse(40, 22, 38, 17, c.bed); p.ellipse(39, 20, 35, 14, shade(c.bed, 0.14)); p.ellipse(40, 22, 27, 10, shade(c.bed, -0.42));
  p.ellipse(40, 24, 26, 9, "#efe7d6"); p.ellipse(39, 23, 24, 7, "#fbf6ea"); for (let i = 0; i < 26; i++) p.rect(18 + Math.floor(hash(i * 3.3) * 44), 18 + Math.floor(hash(i * 7.1) * 11), 2, 1, i % 2 ? "#ffffff" : "#e2d7bf");
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; p.rect(Math.round(40 + Math.cos(a) * 33), Math.round(22 + Math.sin(a) * 14), 2, 1, shade(c.bed, 0.45)); }      // stitches
  for (const [x, y, r] of [[33, 24, 3], [29, 20, 1], [32, 19, 1], [35, 19, 1], [38, 21, 1]]) p.ellipse(x, y, r, Math.max(1, r - 1), shade(c.bed, 0.3));   // a paw
  p.rect(48, 21, 10, 3, "#f6c95a"); for (const [x, y] of [[48, 20], [48, 24], [58, 20], [58, 24]]) p.ellipse(x, y, 2, 2, "#f6c95a"); p.rect(50, 21, 6, 1, "#ffe9a8"); p.outline();
});

redraw("floorCushion", (p, c) => {       // 88 x 48
  const cushion = (x, color, seed) => {
    p.ellipse(x, 30, 25, 15, shade(color, -0.3)); p.ellipse(x, 26, 25, 15, color); p.ellipse(x - 1, 23, 21, 10, shade(color, 0.15));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (let k = 4; k < 20; k += 2) p.px(Math.round(x + Math.cos(a) * k), Math.round(25 + Math.sin(a) * k * 0.55), shade(color, -0.14)); p.ellipse(Math.round(x + Math.cos(a + 0.4) * 14), Math.round(25 + Math.sin(a + 0.4) * 8), 2, 1, shade(color, 0.38)); }
    for (let i = 0; i < 12; i++) p.rect(x - 22 + i * 4, 37 + Math.round(Math.sqrt(Math.max(0, 1 - ((i - 5.5) / 6) ** 2)) * 5), 1, 3, shade(color, 0.3));
    p.ellipse(x, 25, 3, 2, shade(color, -0.35)); p.px(x - 1, 24, shade(color, 0.5)); };
  cushion(61, c.color2, 2); cushion(28, c.color1, 1); p.outline(-0.45);
});

redraw("dresser", (p, c) => {            // 128 x 112
  p.rect(4, 16, 120, 86, shade(c.wood, -0.12)); fineWood(p, 4, 16, 8, 86, c.wood, 2); fineWood(p, 116, 16, 8, 86, shade(c.wood, -0.15), 3);
  fineWood(p, 0, 0, 128, 12, shade(c.wood, 0.2), 4); p.rect(0, 12, 128, 4, shade(c.wood, -0.08)); p.rect(4, 16, 120, 3, "rgba(30,15,5,.3)");
  for (let i = 0; i < 3; i++) {
    const y = 22 + i * 26;
    for (const [x, w] of i === 0 ? [[14, 48], [66, 48]] : [[14, 100]]) { finePanel(p, x, y, w, 21, c.wood, i * 7 + x); for (const k of w > 60 ? [x + 26, x + 74] : [x + 24]) fineKnob(p, k, y + 10); }
    if (i > 0) for (const s of [-1, 1]) { p.ellipse(64 + s * 6, y + 10, 4, 2, shade(c.wood, 0.32)); p.ellipse(64, y + 10, 2, 2, shade(c.wood, 0.4)); }   // a carved leaf
  }
  p.rect(60, 41, 14, 6, "#f4f1ea"); p.rect(62, 45, 10, 3, "#8fb8d8");                  // a sock that didn't fit in
  p.rect(4, 102, 120, 3, shade(c.wood, -0.35)); for (const x of [6, 112]) { p.rect(x, 104, 10, 4, shade(c.wood, -0.2)); p.rect(x + 2, 108, 6, 4, shade(c.wood, -0.4)); } p.outline();
});

redraw("nightstand", (p, c) => {         // 64 x 72
  p.rect(2, 22, 60, 42, shade(c.wood, -0.15)); fineWood(p, 0, 0, 64, 20, shade(c.wood, 0.2), 11); p.rect(0, 19, 64, 4, shade(c.wood, -0.02)); p.rect(0, 19, 64, 1, shade(c.wood, 0.42)); p.rect(2, 23, 60, 2, "rgba(30,15,5,.3)");
  p.ellipse(45, 9, 13, 5, "#f4f1ea"); p.ellipse(45, 9, 10, 3, "#e6ddca"); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.px(Math.round(45 + Math.cos(a) * 13), Math.round(9 + Math.sin(a) * 5), "#cfc4ac"); }   // a doily
  finePanel(p, 7, 28, 50, 14, c.wood, 5); fineKnob(p, 32, 35); p.rect(6, 46, 52, 16, shade(c.wood, -0.5));        // a drawer, and an open shelf with books
  for (const [x, h, k] of [[10, 12, "#c8573f"], [15, 10, "#3f7fae"], [20, 13, "#5c9a46"], [25, 11, "#e0a83a"]]) { p.rect(x, 62 - h, 4, h, k); p.rect(x, 62 - h, 1, h, shade(k, 0.3)); p.rect(x, 62 - h + 3, 4, 1, "#fff3d0"); }
  p.rect(34, 58, 18, 4, "#7a5491"); p.rect(34, 58, 18, 1, "#b08ac8"); p.rect(36, 54, 15, 4, "#e8dcc0"); p.rect(36, 54, 15, 1, "#c8573f");
  for (const x of [4, 52]) { p.rect(x, 64, 8, 3, shade(c.wood, -0.2)); p.rect(x + 1, 67, 6, 5, shade(c.wood, -0.4)); } p.outline();
});

redraw("coffeeTable", (p, c) => {        // 144 x 72
  for (const x of [8, 124]) { p.rect(x, 44, 12, 28, shade(c.wood, -0.28)); p.rect(x, 44, 3, 28, shade(c.wood, -0.05)); p.rect(x - 1, 67, 14, 3, shade(c.wood, -0.4)); }
  fineWood(p, 16, 56, 112, 7, shade(c.wood, -0.12), 3);
  for (const [x, y, w, k] of [[28, 52, 30, "#e76f51"], [32, 48, 28, "#3d5a80"], [30, 45, 24, "#e9c46a"]]) { p.rect(x, y, w, 4, k); p.rect(x, y, w, 1, shade(k, 0.35)); p.rect(x + w - 2, y + 1, 2, 2, "#fff6e0"); }   // magazines
  farmWeave(p, 84, 44, 32, 12); p.rect(83, 43, 34, 2, "#d6a06a"); p.ellipse(94, 43, 6, 4, "#b9d7e8"); p.ellipse(106, 43, 6, 4, "#f2b6ae"); p.rect(84, 44, 32, 1, "#e0b27c");   // a basket of yarn
  fineWood(p, 0, 0, 144, 17, shade(c.wood, 0.2), 21); fineWood(p, 0, 17, 144, 17, shade(c.wood, 0.14), 22); p.rect(0, 34, 144, 3, shade(c.wood, 0.4)); p.rect(0, 37, 144, 9, shade(c.wood, -0.12)); p.rect(0, 44, 144, 2, shade(c.wood, -0.35)); p.outline();
});

redraw("diningTable", (p, c) => {        // 192 x 104
  for (const x of [28, 154]) p.rect(x, 46, 8, 42, shade(c.wood, -0.42));
  for (const x of [6, 170]) for (const [y, h, w] of [[46, 12, 14], [58, 6, 8], [64, 12, 12], [76, 18, 9], [94, 8, 12]]) { p.rect(x + 8 - Math.round(w / 2), y, w, h, shade(c.wood, -0.12)); p.rect(x + 8 - Math.round(w / 2), y, 2, h, shade(c.wood, 0.2)); p.rect(x + 8 + Math.round(w / 2) - 2, y, 2, h, shade(c.wood, -0.32)); }
  for (let i = 0; i < 3; i++) fineWood(p, 0, 8 + i * 11, 192, 11, shade(c.wood, 0.14 - i * 0.04), 31 + i); p.rect(0, 40, 192, 8, shade(c.wood, -0.3)); p.rect(0, 40, 192, 1, shade(c.wood, 0.3));
  p.rect(40, 8, 112, 32, c.cloth); p.rect(40, 40, 112, 12, shade(c.cloth, -0.14)); for (const x of [44, 146]) p.rect(x, 8, 2, 44, shade(c.cloth, 0.4)); for (const y of [11, 36]) p.rect(40, y, 112, 1, shade(c.cloth, 0.4));
  for (let x = 54; x < 144; x += 14) { for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) p.ellipse(x + dx, 24 + dy, 2, 2, shade(c.cloth, -0.25)); p.ellipse(x, 24, 1, 1, "#fff6d8"); }      // woven flowers
  for (let x = 41; x < 152; x += 3) p.rect(x, 52, 1, 4, shade(c.cloth, x % 2 ? 0.2 : -0.1)); p.outline();
});

redraw("kitchenCounter", (p, c) => {     // 160 x 128
  for (let i = 0; i < 4; i++) { p.rect(83, 2 + i * 4, 5, 4, "#c9ced6"); p.rect(83, 2 + i * 4, 2, 4, "#f1f4f8"); } p.rect(83, 0, 20, 5, "#c9ced6"); p.rect(83, 0, 20, 1, "#f7f9fc"); p.rect(99, 4, 4, 5, "#9aa3b0"); p.rect(76, 12, 5, 5, "#c9ced6"); p.rect(91, 12, 5, 5, "#c9ced6");
  p.rect(0, 16, 160, 20, c.top); p.rect(0, 16, 160, 2, shade(c.top, 0.45)); for (let i = 0; i < 70; i++) p.px(Math.floor(hash(i * 3.3) * 160), 18 + Math.floor(hash(i * 5.7) * 16), shade(c.top, hash(i) > 0.5 ? 0.25 : -0.18)); p.rect(0, 36, 160, 5, shade(c.top, -0.2));
  p.ellipse(100, 27, 25, 7, "#e9eef2"); p.ellipse(100, 27, 22, 5, "#8ea2b0"); p.ellipse(100, 28, 19, 4, "#74c0e0"); p.rect(90, 26, 10, 1, "#d9f2fc"); p.ellipse(112, 25, 3, 2, "#ffffff"); p.ellipse(108, 24, 2, 1, "#ffffff");
  p.rect(0, 41, 160, 79, shade(c.wood, -0.15)); p.rect(0, 41, 160, 3, "rgba(30,15,5,.35)");
  for (const [i, x] of [4, 56, 108].entries()) { finePanel(p, x, 47, 48, 16, c.wood, i + 3); fineKnob(p, x + 24, 55); finePanel(p, x, 68, 48, 47, c.wood, i + 9); fineKnob(p, x + (i % 2 ? 7 : 41), 88); }
  p.rect(68, 62, 24, 30, "#f4f1ea"); for (let y = 64; y < 92; y += 6) p.rect(68, y, 24, 2, "#e0525a"); p.rect(68, 90, 24, 2, "#d8d0bd");        // a tea towel
  p.rect(0, 120, 160, 8, shade(c.wood, -0.5)); farmJar(p, 14, 2, 13, 18, "#e8c15a", "#c8573f"); farmJar(p, 31, 5, 11, 15, "#7cab4a", "#3f7fae"); p.rect(50, 6, 4, 13, "#8a5c36"); p.rect(47, 2, 4, 9, "#b98350"); p.rect(54, 1, 4, 9, "#d6a06a"); p.rect(46, 10, 13, 10, "#8fb8d8"); p.rect(46, 10, 13, 2, "#c8e0f0"); p.outline();
});

redraw("toyChest", (p, c) => {           // 88 x 68
  const fur = "#c58b4e"; for (const x of [10, 28]) { p.ellipse(x, 6, 5, 5, fur); p.ellipse(x, 6, 2, 2, "#f0c9a0"); } p.ellipse(19, 15, 12, 11, shade(fur, -0.1)); p.ellipse(18, 14, 11, 10, fur); p.ellipse(19, 19, 6, 4, "#f0c9a0"); p.rect(17, 16, 4, 2, "#3a241a"); for (const x of [13, 23]) { p.rect(x, 11, 2, 3, "#2a1c16"); p.px(x, 11, "#ffffff"); }   // the teddy
  p.ellipse(64, 17, 11, 11, "#e0414c"); p.ellipse(61, 14, 8, 7, "#f06a70"); p.rect(53, 16, 23, 3, "#fff6e0"); p.ellipse(60, 11, 2, 1, "#ffffff");
  p.rect(40, 4, 8, 20, "#5aa0d8"); p.rect(40, 4, 8, 2, "#a6d4f5"); for (const [x, k] of [[38, "#ffd166"], [42, "#7cc46a"]]) p.rect(x, 12, 9, 5, k);               // a tower of blocks
  p.rect(0, 20, 88, 12, shade(c.wood, 0.14)); fineWood(p, 0, 20, 88, 12, shade(c.wood, 0.16), 6); fineWood(p, 0, 32, 88, 18, c.wood, 7); fineWood(p, 0, 50, 88, 18, shade(c.wood, -0.06), 8);
  p.rect(0, 43, 88, 8, c.band); p.rect(0, 43, 88, 1, shade(c.band, 0.4)); p.rect(0, 50, 88, 1, shade(c.band, -0.35)); for (let x = 6; x < 88; x += 14) { p.ellipse(x, 47, 2, 2, "#fff3c0"); p.rect(x + 6, 46, 3, 3, shade(c.band, 0.35)); }
  for (const x of [0, 84]) { p.rect(x, 20, 4, 48, shade(c.wood, -0.3)); for (const y of [24, 38, 60]) p.px(x + 1, y, "#ffe9a8"); } p.rect(37, 30, 14, 11, "#b8841c"); p.rect(37, 30, 14, 2, "#ffe29a"); p.ellipse(44, 36, 2, 2, "#4a2c10"); p.outline();
});

redraw("photoFrames", (p, c) => {        // 112 x 80: the sea, a birthday, the cat, the garden
  const frame = (x, y, w, h, draw) => { p.rect(x, y, w, h, c.frame); p.rect(x, y, w, 1, shade(c.frame, 0.45)); p.rect(x, y, 1, h, shade(c.frame, 0.3)); p.rect(x + 3, y + 3, w - 6, h - 6, "#fffaf0"); draw(x + 5, y + 5, w - 10, h - 10); };
  const face = (x, y, hair, shirt) => { p.ellipse(x, y + 7, 4, 3, shirt); p.ellipse(x, y, 3, 4, "#f1c27d"); p.rect(x - 3, y - 4, 7, 3, hair); p.px(x - 1, y, "#2a1c16"); p.px(x + 1, y, "#2a1c16"); p.px(x, y + 2, "#c8573f"); };
  frame(0, 8, 37, 44, (x, y, w, h) => { p.rect(x, y, w, h, "#9fd8f5"); p.ellipse(x + 20, y + 6, 4, 4, "#ffe08a"); p.rect(x, y + 16, w, 8, "#3f9ac4"); p.rect(x + 3, y + 18, 8, 1, "#d8f3ff"); p.rect(x, y + 24, w, h - 24, "#f2d9a0"); face(x + 9, y + 20, "#4a2c17", "#e0525a"); face(x + 18, y + 21, "#d9a43a", "#5c9a46"); });
  frame(44, 0, 32, 33, (x, y, w, h) => { p.rect(x, y, w, h, "#ffc7d4"); p.rect(x + 4, y + 13, 14, 8, "#fff6e0"); p.rect(x + 4, y + 13, 14, 2, "#f2879a"); p.rect(x + 10, y + 8, 2, 5, "#5aa0d8"); p.rect(x + 10, y + 5, 2, 3, "#ffb52e"); for (const [a, b, k] of [[2, 3, "#5aa0d8"], [17, 5, "#7cc46a"], [5, 8, "#ffd166"]]) p.rect(x + a, y + b, 2, 2, k); });
  frame(44, 40, 32, 37, (x, y, w, h) => { p.rect(x, y, w, h, "#c9ecb4"); p.ellipse(x + 11, y + 20, 8, 7, "#e89a4a"); p.ellipse(x + 11, y + 11, 6, 5, "#f2ac5e"); for (const k of [5, 14]) p.rect(x + k, y + 4, 3, 4, "#e89a4a"); p.px(x + 9, y + 11, "#2a1c16"); p.px(x + 13, y + 11, "#2a1c16"); p.px(x + 11, y + 13, "#c8573f"); });
  frame(84, 12, 28, 41, (x, y, w, h) => { p.rect(x, y, w, h, "#ffe9b0"); p.rect(x, y + 22, w, h - 22, "#7cab4a"); face(x + 9, y + 13, "#8a8a94", "#7a5491"); for (const k of [2, 15]) { p.rect(x + k, y + 18, 1, 8, "#4f8a3c"); p.ellipse(x + k, y + 17, 2, 2, k > 5 ? "#e0525a" : "#ffb52e"); } });
  p.outline();
});

redraw("worldMap", (p, c) => {           // 144 x 88
  p.rect(0, 0, 144, 88, c.frame); p.rect(0, 0, 144, 2, shade(c.frame, 0.45)); p.rect(4, 4, 136, 80, "#bfe3f0"); for (let y = 8; y < 84; y += 9) p.rect(4, y, 136, 1, "#b0d8e8"); for (let x = 14; x < 140; x += 17) p.rect(x, 4, 1, 80, "#b0d8e8");
  const land = (list, color) => { for (const [x, y, a, b] of list) p.ellipse(x, y + 1, a, b, shade(color, -0.22)); for (const [x, y, a, b] of list) p.ellipse(x, y, a, b, color); for (const [x, y, a, b] of list) p.ellipse(x - 1, y - 2, Math.max(1, a - 4), Math.max(1, b - 3), shade(color, 0.16)); };
  land([[26, 22, 13, 8], [36, 18, 9, 6], [20, 16, 7, 4], [33, 31, 6, 5], [50, 12, 6, 4]], "#9fd17a"); land([[42, 50, 8, 9], [45, 61, 5, 9], [38, 44, 5, 4]], "#8cc46a"); land([[74, 22, 7, 5], [82, 17, 5, 5], [70, 28, 3, 2]], "#cfd07a");
  land([[76, 43, 10, 8], [82, 54, 7, 10], [72, 38, 7, 4]], "#e3c878"); land([[100, 22, 16, 9], [116, 20, 12, 8], [108, 33, 8, 6], [97, 34, 4, 5], [122, 31, 4, 4]], "#a9d484"); land([[121, 59, 10, 6], [128, 63, 5, 4]], "#e0b46a");
  for (let i = 0; i < 26; i++) p.rect(34 + i * 2, Math.round(26 - Math.sin(i / 25 * Math.PI) * 14 + i * 0.6), 1, 1, "#c8433a"); for (let i = 0; i < 20; i++) p.rect(86 + i * 2, Math.round(41 - Math.sin(i / 19 * Math.PI) * 9 + i * 0.9), 1, 1, "#c8433a");   // where you want to go
  for (const [x, y, k] of [[33, 24, "#e63946"], [85, 41, "#e63946"], [125, 57, "#ffb52e"]]) { p.ellipse(x, y - 5, 3, 3, k); p.px(x - 1, y - 6, "#ffffff"); p.rect(x, y - 2, 1, 4, shade(k, -0.4)); }
  p.ellipse(16, 70, 7, 7, "#f7efd8"); p.rect(15, 64, 2, 13, "#8a5c36"); p.rect(10, 69, 13, 2, "#8a5c36"); p.rect(15, 64, 2, 6, "#c8433a"); for (const [a, b] of [[60, 70], [94, 72]]) { p.rect(a, b, 8, 2, "#8a5c36"); p.rect(a + 3, b - 6, 1, 6, "#8a5c36"); p.rect(a + 4, b - 6, 4, 4, "#ffffff"); } p.outline();   // a compass, two little ships
});

redraw("poster", (p, c) => {             // 72 x 96
  p.rect(0, 0, 72, 96, c.paper); p.rect(3, 3, 66, 90, shade(c.paper, 0.1)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (let k = 20; k < 44; k++) if (Math.abs(Math.cos(a) * k) < 32 && Math.abs(Math.sin(a) * k + 36 - 34) < 31) p.rect(Math.round(36 + Math.cos(a) * k), Math.round(36 + Math.sin(a) * k), 2, 2, shade(c.paper, 0.22)); }   // rays
  p.ellipse(36, 36, 22, 22, shade(c.art, -0.2)); p.ellipse(36, 36, 20, 20, c.art); p.ellipse(36, 36, 15, 15, shade(c.art, 0.3)); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; p.rect(Math.round(36 + Math.cos(a) * 18), Math.round(36 + Math.sin(a) * 18), 2, 2, "#fff3d0"); }
  for (const s of [0, 1]) { const k = s ? "#d62828" : "#7a1420", d = s ? 0 : 2; for (let i = 0; i < 13; i++) p.rect(38 - Math.round(i * 0.6) + d, 20 + i + d, 9, 1, k); p.rect(29 + d, 32 + d, 18, 4, k); for (let i = 0; i < 17; i++) p.rect(39 - Math.round(i * 0.7) + d, 36 + i + d, Math.max(1, 8 - Math.round(i * 0.45)), 1, k); } p.rect(39, 21, 2, 9, "#ff8a80");
  let x = 9; for (const w of [8, 7, 9, 7, 8, 7]) { p.rect(x, 66, w - 1, 9, c.art); p.rect(x, 66, w - 1, 2, shade(c.art, 0.35)); p.rect(x + 2, 69, Math.max(1, w - 5), 3, shade(c.paper, 0.1)); x += w + 1; }        // the band's name
  p.rect(16, 79, 40, 3, shade(c.art, -0.2)); p.rect(22, 85, 28, 2, shade(c.paper, 0.4)); p.ellipse(58, 13, 2, 2, "#ffffff"); p.ellipse(12, 56, 1, 1, "#ffffff"); p.ellipse(61, 54, 1, 1, "#ffffff"); p.outline();
  for (const a of [-2, 60]) p.rect(a, 0, 14, 5, "rgba(255,248,215,.75)"); p.rect(66, 90, 6, 6, shade(c.paper, 0.45)); p.rect(66, 90, 6, 1, shade(c.paper, -0.3));
});

redraw("sewingMachine", (p, c) => {      // 52 x 36
  fineWood(p, 0, 29, 52, 7, "#a97445", 3); p.rect(2, 26, 48, 4, shade(c.body, -0.15)); p.rect(34, 5, 13, 22, c.body); p.rect(34, 5, 3, 22, shade(c.body, 0.4)); p.rect(5, 4, 40, 10, c.body); p.rect(5, 4, 40, 2, shade(c.body, 0.5)); p.rect(5, 12, 30, 2, shade(c.body, -0.25)); p.rect(5, 12, 9, 7, shade(c.body, -0.05));
  for (const [x, y] of [[20, 8], [25, 8], [30, 8]]) { p.ellipse(x, y, 2, 2, "#e0708a"); p.px(x, y, "#ffe08a"); } for (const x of [17, 22, 27]) p.rect(x, 10, 2, 1, "#5c9a46");                  // painted flowers
  p.rect(9, 19, 1, 7, "#9aa3b0"); p.rect(7, 23, 5, 1, "#6d7480"); p.ellipse(48, 11, 4, 6, "#8a8f9c"); p.ellipse(48, 11, 2, 4, "#d6dae2"); p.rect(26, 0, 6, 5, "#e63946"); p.rect(26, 0, 6, 1, "#fff6e0"); p.rect(26, 4, 6, 1, "#fff6e0"); for (let i = 0; i < 14; i++) p.px(25 - i, 1 + Math.round(i * 0.25), "#e63946");
  p.rect(2, 24, 22, 3, "#ffd166"); p.rect(0, 26, 12, 7, "#f5bb45"); for (let x = 2; x < 22; x += 4) p.ellipse(x, 25, 1, 1, "#e0525a"); p.rect(2, 29, 2, 2, "#e0525a"); p.rect(7, 30, 2, 2, "#e0525a"); p.outline();
});

redraw("potteryWheel", (p, c) => {       // 88 x 80
  p.ellipse(44, 70, 42, 9, shade(c.body, -0.35)); p.rect(8, 44, 72, 26, c.body); p.rect(8, 44, 6, 26, shade(c.body, 0.25)); p.rect(74, 44, 6, 26, shade(c.body, -0.28)); for (const y of [52, 62]) p.rect(8, y, 72, 1, shade(c.body, -0.3)); for (const [x, y] of [[20, 57], [46, 66], [62, 56], [32, 49]]) p.ellipse(x, y, 3, 1, "#c98a63");   // splashes of clay
  p.ellipse(44, 46, 38, 9, shade(c.body, -0.25)); p.ellipse(44, 43, 36, 8, shade(c.body, 0.25)); p.ellipse(44, 43, 28, 6, shade(c.body, 0.1)); p.ellipse(44, 43, 20, 4, "#b5623f");
  const clay = "#c96f48"; for (let i = 0; i < 28; i++) { const t = i / 27, half = Math.round(8 + Math.sin(t * Math.PI) * 6 + (t < 0.12 ? 2 : 0)); p.rect(44 - half, 15 + i, half * 2, 1, i % 5 === 2 ? shade(clay, -0.14) : clay); p.rect(44 - half + 2, 15 + i, 3, 1, shade(clay, 0.26)); p.rect(44 + half - 4, 15 + i, 4, 1, shade(clay, -0.22)); }
  p.ellipse(44, 15, 10, 3, shade(clay, 0.15)); p.ellipse(44, 15, 7, 2, shade(clay, -0.45)); p.rect(64, 34, 14, 9, "#5aa0d8"); p.rect(64, 34, 14, 2, "#b8e0f8"); p.ellipse(71, 34, 6, 1, "#dff3ff"); p.rect(73, 24, 2, 11, "#b98350"); p.ellipse(16, 40, 7, 4, "#d9a070"); p.ellipse(15, 39, 3, 2, "#f0c9a0"); p.outline();
});

redraw("globe", (p, c) => {              // 36 x 48
  for (let i = 0; i <= 30; i++) { const a = -1.9 + i / 30 * 3.6; p.rect(Math.round(17 + Math.cos(a) * 16), Math.round(18 + Math.sin(a) * 17), 2, 2, i % 5 ? "#d4a017" : "#ffe29a"); }
  p.ellipse(17, 18, 14, 14, "#4f9cc4"); p.ellipse(16, 17, 13, 13, "#7fc4e4"); for (const [x, y, a, b, k] of [[11, 11, 6, 4, "#9fd17a"], [9, 16, 3, 3, "#8cc46a"], [13, 24, 3, 5, "#8cc46a"], [23, 14, 5, 4, "#cfd07a"], [23, 21, 4, 5, "#e3c878"]]) { p.ellipse(x, y + 1, a, b, shade(k, -0.25)); p.ellipse(x, y, a, b, k); }
  p.ellipse(16, 5, 4, 1, "#ffffff"); p.ellipse(11, 8, 3, 2, "rgba(255,255,255,.6)"); for (let y = 8; y < 29; y++) p.px(Math.round(17 + Math.sqrt(Math.max(0, 196 - (y - 18) ** 2)) - 2), y, "#3f86ac");
  p.rect(16, 34, 4, 6, "#d4a017"); p.ellipse(18, 41, 11, 3, shade(c.wood, 0.15)); p.rect(6, 41, 24, 4, c.wood); p.rect(6, 41, 24, 1, shade(c.wood, 0.4)); p.rect(4, 45, 28, 3, shade(c.wood, -0.25)); p.rect(14, 42, 8, 2, "#ffe29a"); p.outline();
});

redraw("birdcage", (p, c) => {           // 56 x 112
  const m = c.metal; p.ellipse(28, 18, 22, 15, "rgba(255,255,255,.22)"); p.rect(6, 18, 44, 40, "rgba(255,255,255,.22)");
  p.rect(16, 36, 24, 2, "#8a5d36"); for (const x of [16, 39]) p.rect(x, 12, 1, 25, "#c9b27a");                        // the perch, a swing
  p.ellipse(27, 29, 7, 7, "#2a9d8f"); p.ellipse(26, 27, 4, 4, "#4fc4b4"); p.ellipse(31, 22, 5, 5, "#2fae9e"); p.ellipse(25, 31, 5, 4, "#1f7a70"); p.rect(17, 33, 7, 3, "#1f7a70"); p.rect(36, 22, 4, 2, "#ff9f1c"); p.rect(32, 20, 2, 2, "#17211f"); p.px(32, 20, "#ffffff"); p.ellipse(31, 28, 3, 4, "#ffe08a"); p.rect(27, 36, 1, 3, "#ff9f1c"); p.rect(30, 36, 1, 3, "#ff9f1c");
  for (let x = 6; x <= 50; x += 5) { const d = (x - 28) / 22, top = Math.round(18 - Math.sqrt(Math.max(0, 1 - d * d)) * 15); p.rect(x, top, 1, 58 - top, m); } for (const y of [18, 40]) { p.rect(6, y, 45, 2, m); p.rect(6, y, 45, 1, shade(m, 0.45)); }
  p.ellipse(28, 4, 4, 3, m); p.ellipse(28, 1, 2, 2, shade(m, 0.4)); p.rect(4, 56, 48, 7, m); p.rect(4, 56, 48, 2, shade(m, 0.5)); p.rect(4, 61, 48, 2, shade(m, -0.35)); p.rect(9, 49, 8, 7, "#e8eef4"); p.rect(10, 50, 6, 2, "#e8c15a"); p.rect(40, 49, 7, 7, "#8fd4f5");
  for (const [y, w] of [[64, 8], [70, 4], [84, 6], [90, 4], [99, 8]]) { p.rect(28 - w / 2, y, w, 8, m); p.rect(28 - w / 2, y, 2, 8, shade(m, 0.4)); } p.rect(26, 63, 4, 42, m); p.ellipse(28, 106, 17, 4, shade(m, -0.15)); p.ellipse(28, 104, 14, 3, shade(m, 0.2)); p.outline();
});

// ---------------------------------------------------------
// THE YARD
// ---------------------------------------------------------
redraw("sunflowers", (p, c) => {         // 48 x 96
  for (const [x, top, lean] of [[12, 22, -2], [38, 32, 3], [25, 10, 0]]) {
    for (let y = top; y < 92; y++) { const at = x + Math.round(lean * (92 - y) / 60); p.rect(at - 1, y, 3, 1, "#4f8a3c"); p.px(at - 1, y, "#7db357"); }
    for (const [dy, s] of [[26, -1], [38, 1], [52, -1]]) if (top + dy < 88) { for (let i = 1; i < 8; i++) { const thick = i < 5 ? Math.min(3, i) : 8 - i, ly = top + dy - i + (i > 4 ? (i - 4) * 2 : 0); p.rect(x + s * i, ly, 1, thick + 1, "#5ea04a"); p.px(x + s * i, ly, "#9cd07a"); } }
    fineSunflower(p, x + lean, top, x === 25 ? 11 : 9.5, c.petals, x * 0.1);
  }
  for (let i = 0; i < 12; i++) { const x = 6 + i * 3; p.rect(x, 88 - Math.floor(hash(i) * 5), 1, 6, i % 2 ? "#6ba84c" : "#4f8a3c"); } p.outline(-0.55); fineShadow(p, 24, 92, 19, 3);
});

redraw("roses", (p, c) => {              // 80 x 56
  fineLeaves(p, 40, 33, 38, 19, "#2f7a52", 4, 4); fineLeaves(p, 30, 25, 24, 13, "#40916c", 9, 4); fineLeaves(p, 55, 26, 18, 12, "#48a078", 14, 4);
  for (const [x, y, r] of [[15, 27, 5], [29, 16, 6], [44, 24, 6], [59, 17, 6], [67, 31, 5], [24, 37, 5], [49, 39, 5], [37, 31, 4], [57, 29, 4]]) { p.ellipse(x + 4, y + 3, 4, 2, "#2d6a4f"); fineRose(p, x, y, r, c.roses); }
  for (const [x, y] of [[10, 36], [36, 14], [66, 40]]) { p.ellipse(x, y, 2, 3, c.roses); p.rect(x - 1, y + 2, 3, 2, "#2d6a4f"); } for (const [x, y] of [[20, 47], [58, 49]]) p.rect(x, y, 3, 2, shade(c.roses, 0.25)); p.outline(-0.5); fineShadow(p, 40, 52, 34, 3);
});

redraw("lavender", (p, c) => {           // 84 x 52
  for (let i = 0; i < 46; i++) { const x = 5 + Math.floor(hash(i * 3.1) * 74), h = 12 + Math.floor(hash(i * 1.7) * 12); for (let k = 0; k < h; k++) p.px(x + Math.round(k * (x - 42) / 90), 47 - k, i % 2 ? "#7da85e" : "#5d8a4c"); }
  for (let i = 0; i < 21; i++) { const x = 4 + Math.round(i * 3.7), h = 22 + Math.floor(hash(i * 5) * 16), lean = (x - 42) / 70; for (let k = 0; k < h; k++) p.px(x + Math.round(k * lean), 47 - k, "#6a994e"); for (let k = 0; k < 6; k++) { const at = x + Math.round((h - k * 2) * lean), y = 47 - h + k * 2, w = k === 0 ? 1 : 2; p.rect(at - w, y, w * 2 + 1, 2, shade(c.flowers, k % 2 ? -0.14 : 0.08)); p.px(at - w, y, shade(c.flowers, 0.42)); } }
  p.ellipse(42, 47, 38, 3, "#5d8a4c"); p.outline(-0.45); fineShadow(p, 42, 49, 36, 3);
});

redraw("bush", (p, c) => {               // 96 x 72
  fineLeaves(p, 48, 44, 44, 23, shade(c.leaves, -0.18), 2, 5); fineLeaves(p, 26, 38, 23, 22, shade(c.leaves, -0.04), 6, 5); fineLeaves(p, 68, 36, 25, 23, c.leaves, 11, 5); fineLeaves(p, 44, 25, 24, 18, shade(c.leaves, 0.08), 17, 5);
  for (const [x, y] of [[22, 34], [38, 20], [60, 28], [74, 40], [48, 44], [30, 50], [82, 34]]) { p.ellipse(x, y, 2, 2, "#fff6f0"); p.px(x, y, "#ffd35a"); } p.outline(-0.5); fineShadow(p, 48, 66, 40, 5);
});

redraw("grill", (p, c, variant) => {     // 64 x 80
  for (const [x, lean] of [[16, -4], [46, 4]]) for (let i = 0; i < 30; i++) { const at = x + Math.round(lean * i / 30); p.rect(at, 46 + i, 3, 1, "#4a4d58"); p.px(at, 46 + i, "#8a8f9c"); } p.rect(14, 62, 37, 3, "#6d7480"); p.rect(14, 62, 37, 1, "#aab0bc");
  for (const x of [13, 51]) { p.ellipse(x, 74, 5, 5, "#23242e"); p.ellipse(x, 74, 2, 2, "#aab0bc"); } p.ellipse(32, 37, 26, 12, shade(c.body, -0.25)); p.ellipse(31, 35, 25, 10, c.body);
  if (variant === "on") { p.rect(7, 27, 50, 6, "#ff8a3a"); p.rect(10, 28, 44, 2, "#ffd35a"); } p.ellipse(32, 24, 26, 14, c.body); p.ellipse(30, 21, 22, 10, shade(c.body, 0.16)); p.rect(5, 29, 54, 4, shade(c.body, -0.4)); p.rect(5, 29, 54, 1, shade(c.body, 0.4)); p.ellipse(21, 16, 8, 3, shade(c.body, 0.5));
  p.rect(26, 7, 12, 3, "#b98350"); p.rect(26, 7, 12, 1, "#e0b27c"); for (const x of [27, 35]) p.rect(x, 10, 2, 4, "#8a8f9c"); p.ellipse(44, 18, 3, 3, "#e8ecf2"); p.rect(44, 16, 1, 3, "#e0414c"); p.rect(57, 30, 7, 2, "#8a8f9c"); p.rect(60, 32, 2, 12, "#b98350"); p.rect(59, 43, 4, 6, "#aab0bc"); p.rect(24, 45, 16, 2, "#8a8f9c"); p.outline(); fineShadow(p, 32, 77, 24, 3);
  if (variant === "on") for (const [x, y, r] of [[26, 5, 3], [32, 2, 3], [39, 6, 2], [29, 0, 2]]) p.ellipse(x, y, r, r, "rgba(255,255,255,.6)");
});

redraw("flamingo", (p, c) => {           // 32 x 72
  for (const [x, k] of [[14, 0], [19, 0]]) { p.rect(x, 42, 2, 27, "#6d7480"); p.px(x, 46, "#c9ced6"); } const pink = c.pink; p.ellipse(16, 36, 14, 10, shade(pink, -0.16)); p.ellipse(15, 34, 13, 9, pink); for (let i = 0; i < 4; i++) { p.ellipse(11 + i * 2, 32 + i * 2, 8 - i, 4, shade(pink, i % 2 ? 0.1 : 0.26)); p.rect(4 + i * 2, 35 + i * 2, 8, 1, shade(pink, -0.2)); } p.ellipse(2, 33, 3, 2, shade(pink, 0.2));
  for (let i = 0; i < 24; i++) { const x = 24 + Math.round(Math.sin(i / 23 * Math.PI) * 4); p.rect(x - 2, 32 - i, 5, 1, pink); p.px(x - 2, 32 - i, shade(pink, 0.35)); p.px(x + 2, 32 - i, shade(pink, -0.2)); } p.ellipse(22, 8, 5, 5, pink); p.ellipse(21, 6, 3, 2, shade(pink, 0.35)); p.rect(13, 8, 5, 3, "#fff0e0"); p.rect(12, 10, 4, 4, "#2b2b33"); p.rect(13, 13, 2, 2, "#2b2b33"); p.rect(20, 6, 2, 3, "#23181a"); p.px(20, 6, "#ffffff"); p.outline(-0.5); fineShadow(p, 17, 69, 9, 2);
});

redraw("sandbox", (p, c) => {            // 132 x 68
  p.rect(8, 20, 116, 40, "#f2d9a0"); for (let i = 0; i < 130; i++) p.rect(8 + Math.floor(hash(i * 3) * 114), 21 + Math.floor(hash(i * 5 + 2) * 37), 2, 1, i % 3 ? "#e3c683" : "#fff0c4"); for (const y of [50, 53, 56]) for (let x = 70; x < 112; x += 1) p.px(x, y + Math.round(Math.sin(x / 5) * 2), "#d9b873");   // lines of a rake
  const sand = "#e2c07a"; p.ellipse(38, 46, 22, 6, "#d4b068"); for (const [x, y, w, h] of [[24, 26, 11, 20], [43, 26, 11, 20], [33, 18, 12, 28]]) { p.rect(x, y, w, h, sand); p.rect(x, y, 3, h, "#f7e0a8"); p.rect(x + w - 2, y, 2, h, "#c49c52"); for (let k = 0; k < w; k += 4) p.rect(x + k, y - 3, 2, 3, sand); } p.ellipse(39, 43, 3, 5, "#9a7238"); for (const x of [28, 48]) p.rect(x, 32, 2, 4, "#9a7238"); p.rect(38, 4, 1, 12, "#8a5c36"); p.rect(39, 4, 8, 5, "#e0414c"); p.rect(39, 4, 8, 1, "#ff9a94");    // a real castle
  for (let i = 0; i < 17; i++) p.rect(88 + Math.round(i * 0.25), 24 + i, 18 - Math.round(i * 0.5), 1, i < 3 ? "#8fd0f2" : "#4ea8de"); p.rect(86, 22, 22, 3, "#2f7fb5"); p.rect(91, 27, 2, 11, "#b8e4fa"); p.ellipse(97, 22, 8, 3, sand); for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; p.rect(Math.round(97 - Math.cos(a) * 10), Math.round(21 - Math.sin(a) * 9), 1, 1, "#f4f1ea"); }
  for (let i = 0; i < 13; i++) p.rect(74 + i, 44 - i, 2, 2, "#e0525a"); p.ellipse(72, 46, 4, 3, "#e0525a"); p.ellipse(116, 42, 4, 3, "#f5a3b0"); for (const a of [-2, 0, 2]) p.rect(116 + a, 40, 1, 4, "#fff0f0");        // a spade and a shell
  fineWood(p, 0, 16, 132, 6, shade(c.wood, 0.1), 2); fineWood(p, 0, 58, 132, 10, c.wood, 5); for (const x of [0, 124]) { fineWood(p, x, 16, 8, 52, shade(c.wood, x ? -0.12 : 0.06), x + 3); p.ellipse(x + 4, 20, 1, 1, "#4a3020"); p.ellipse(x + 4, 63, 1, 1, "#4a3020"); } p.outline();
});

redraw("vegetablePatch", (p, c) => {     // 144 x 76
  p.rect(6, 24, 132, 44, "#6b4a32"); for (let i = 0; i < 150; i++) p.rect(7 + Math.floor(hash(i * 3.7) * 128), 25 + Math.floor(hash(i * 1.9) * 41), 2, 1, i % 2 ? "#83603f" : "#533521"); fineWood(p, 0, 20, 144, 5, shade(c.wood, 0.12), 2);
  for (let i = 0; i < 6; i++) { const x = 17 + i * 22; for (let k = -2; k <= 2; k++) for (let h = 0; h < 15; h++) { const at = x + Math.round(k * h * 0.4); p.px(at, 28 - h, k % 2 ? "#7cc05c" : "#4c9a4c"); if (h > 6 && h % 3 === 0) p.rect(at - 1, 28 - h, 3, 1, "#6fbf5f"); } p.ellipse(x, 30, 4, 3, "#f08a2c"); p.ellipse(x - 1, 29, 2, 1, "#ffb768"); p.ellipse(x, 33, 5, 1, "#533521"); }   // carrots
  for (const x of [26, 70, 114]) { p.ellipse(x, 50, 12, 8, "#4f9a44"); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.ellipse(Math.round(x + Math.cos(a) * 8), Math.round(50 + Math.sin(a) * 5), 4, 3, i % 2 ? "#8fd070" : "#73bd5a"); } p.ellipse(x, 49, 5, 4, "#b4e594"); p.ellipse(x - 1, 48, 2, 1, "#dcf8c4"); }              // lettuces
  for (const x of [48, 92]) { p.rect(x, 34, 2, 26, "#a97445"); fineLeaves(p, x + 1, 45, 8, 9, "#4c9a4c", x, 3); for (const [a, b] of [[-4, 42], [5, 46], [-1, 51], [4, 39]]) { p.ellipse(x + a, b, 3, 3, "#e0414c"); p.px(x + a - 1, b - 1, "#ffb0a8"); } }       // tomatoes on their stick
  fineWood(p, 0, 64, 144, 12, c.wood, 6); for (const x of [0, 137]) fineWood(p, x, 20, 7, 56, shade(c.wood, x ? -0.14 : 0.05), x + 1); p.rect(120, 56, 16, 9, "#f4e6c4"); p.rect(127, 64, 2, 8, "#a97445"); p.rect(123, 59, 9, 2, "#f08a2c"); p.outline();
});

redraw("birdhouse", (p, c) => {          // 48 x 120
  p.rect(20, 52, 8, 64, "#7a5236"); p.rect(20, 52, 2, 64, "#a97a52"); p.rect(26, 52, 2, 64, "#553522"); for (let i = 0; i < 16; i++) { const x = 24 + Math.round(Math.sin(i * 0.8) * 5), y = 112 - i * 4; p.ellipse(x, y, 3, 2, i % 2 ? "#6ba84c" : "#4f8a3c"); if (i % 4 === 1) { p.ellipse(x + 2, y - 1, 2, 2, "#f08aa8"); p.px(x + 2, y - 1, "#ffe08a"); } }   // ivy with flowers
  p.rect(7, 22, 34, 32, c.walls); for (let x = 7; x < 41; x += 6) p.rect(x, 22, 1, 32, shade(c.walls, -0.2)); p.rect(7, 22, 3, 32, shade(c.walls, 0.3)); p.rect(38, 22, 3, 32, shade(c.walls, -0.25)); p.ellipse(24, 33, 7, 7, shade(c.walls, -0.4)); p.ellipse(24, 33, 5, 5, "#2b1d14"); p.rect(22, 44, 4, 2, "#8a5d36"); p.rect(19, 45, 10, 2, "#b98350");
  for (let y = 0; y < 22; y++) { p.rect(24 - y - 2, y + 2, (y + 2) * 2, 1, shade(c.roof, y % 5 === 4 ? -0.28 : y % 5 === 0 ? 0.22 : 0)); } for (let y = 5; y < 22; y += 5) for (let x = 24 - y; x < 24 + y; x += 6) p.rect(x + (y % 2) * 3, y - 2, 1, 4, shade(c.roof, -0.28)); p.rect(0, 23, 48, 3, shade(c.roof, -0.35)); p.rect(5, 52, 38, 4, "#8a5c36"); p.rect(5, 52, 38, 1, "#c99a66");
  p.ellipse(35, 7, 5, 4, "#4ea8de"); p.ellipse(34, 9, 3, 2, "#dff3ff"); p.ellipse(40, 4, 3, 3, "#5fb4e6"); p.rect(43, 4, 3, 1, "#ff9f1c"); p.px(41, 3, "#17211f"); p.rect(28, 7, 4, 2, "#2f7fb5"); p.outline(-0.55); fineShadow(p, 24, 116, 10, 3);
});

redraw("stonePath", (p, c) => {          // 132 x 52
  for (const [x, y, rx, ry] of [[16, 36, 15, 9], [48, 19, 17, 10], [82, 36, 15, 9], [114, 18, 16, 10]]) { p.ellipse(x, y + 2, rx, ry, shade(c.stone, -0.3)); p.ellipse(x, y, rx, ry, c.stone); p.ellipse(x - 2, y - 2, rx - 4, ry - 4, shade(c.stone, 0.14)); p.rect(x - rx + 6, y - ry + 4, 8, 1, shade(c.stone, 0.38));
    for (let i = 0; i < 12; i++) p.px(x - rx + 5 + Math.floor(hash(i * 3 + x) * (rx * 2 - 10)), y - 4 + Math.floor(hash(i * 5 + y) * 9), shade(c.stone, i % 2 ? -0.22 : 0.3)); for (let i = 0; i < 6; i++) p.px(x - 2 + i, y + Math.round(Math.sin(i + x) * 1.5), shade(c.stone, -0.3)); for (const k of [-1, 1]) { p.ellipse(x + k * (rx - 2), y + ry - 3, 4, 2, "#7cab4a"); p.rect(x + k * (rx - 1), y + ry - 8, 1, 5, "#6ba84c"); } }
  for (const [x, y, k] of [[32, 34, "#ffffff"], [66, 24, "#f5a3c0"], [98, 32, "#ffe08a"], [64, 45, "#ffffff"]]) { p.ellipse(x, y, 2, 2, k); p.px(x, y, "#f2b52e"); p.rect(x, y + 2, 1, 3, "#6ba84c"); } p.outline(-0.35);
});

redraw("reindeer", (p, c) => {           // 96 x 96: made of wire and little lights
  const wire = c.lights, dark = shade(wire, -0.35), glow = shade(wire, 0.5);
  for (const [x, y, rx, ry] of [[42, 44, 25, 13], [64, 38, 10, 12], [72, 20, 10, 8]]) { p.ellipse(x, y, rx, ry, dark); p.ellipse(x - 1, y - 1, rx - 1, ry - 1, wire); p.ellipse(x - 3, y - 4, rx - 5, Math.max(2, ry - 6), shade(wire, 0.22)); } for (let i = 0; i < 18; i++) p.rect(62 + Math.round(i * 0.5), 38 - i, 10, 2, wire);
  for (const [x, l] of [[22, -2], [32, 1], [54, -1], [64, 2]]) for (let i = 0; i < 36; i++) { const at = x + Math.round(l * Math.sin(i / 12)); p.rect(at, 52 + i, i < 14 ? 6 : 4, 1, x === 32 || x === 64 ? dark : wire); p.px(at, 52 + i, shade(wire, 0.3)); } for (const x of [22, 32, 54, 65]) p.rect(x, 86, 5, 4, "#6d5230");
  p.ellipse(17, 37, 4, 3, "#fffaf0"); p.ellipse(81, 23, 5, 4, shade(wire, 0.25)); p.ellipse(86, 22, 3, 3, "#e63946"); p.px(85, 21, "#ffc4c4"); p.rect(74, 17, 3, 3, "#33231a"); p.px(74, 17, "#ffffff"); p.ellipse(63, 15, 4, 2, shade(wire, -0.15));
  for (const [x, s] of [[67, -1], [74, 1]]) { for (let i = 0; i < 14; i++) p.rect(x + s * Math.round(i * 0.4), 13 - i, 2, 1, "#a97a52"); for (const [k, l] of [[4, 5], [9, 5]]) for (let i = 0; i < l; i++) p.rect(x + s * (Math.round(k * 0.4) + i + 1), 13 - k - Math.round(i * 0.6), 2, 1, "#a97a52"); }
  p.rect(61, 34, 13, 4, "#c8433a"); p.rect(61, 34, 13, 1, "#f08a80"); p.ellipse(68, 41, 3, 3, "#ffd35a"); p.px(67, 40, "#fff6d0"); for (let i = 0; i < 30; i++) p.rect(20 + Math.floor(hash(i * 3.3) * 44), 34 + Math.floor(hash(i * 1.7) * 20), 2, 2, i % 3 ? glow : "#ffffff"); p.outline(-0.45); fineShadow(p, 44, 90, 30, 4);
});

// ---------------------------------------------------------
// A SUNFLOWER with real, pointed petals: the yard's flowers, the garden's beds and the bag's icon
// ---------------------------------------------------------
function fineSunflower(p, cx, cy, r, color = "#ffc933", turn = 0) {
  const petals = r > 14 ? 14 : 11;
  for (const [ring, tone, reach] of [[0.5, -0.2, 1], [0, 0.02, 0.94]]) {
    for (let i = 0; i < petals; i++) {
      const a = (i + ring) / petals * Math.PI * 2 + turn;
      for (let d = r * 0.4; d <= r * reach; d += 0.5) {
        const t = (d - r * 0.4) / (r * reach - r * 0.4), half = Math.max(0.5, Math.sin(Math.min(1, t * 0.85 + 0.22) * Math.PI) * r * 0.2);
        for (let k = -half; k <= half; k += 0.5) {
          const edge = k > half - 0.9, x = Math.round(cx + Math.cos(a) * d - Math.sin(a) * k), y = Math.round(cy + Math.sin(a) * d + Math.cos(a) * k);
          p.px(x, y, shade(color, tone + (edge ? -0.2 : Math.abs(k) < 0.6 && t < 0.6 ? -0.1 : t > 0.6 ? 0.16 : 0)));
        }
      }
    }
  }
  const c = Math.round(r * 0.44); p.ellipse(cx, cy, c, c, "#4a2a16"); p.ellipse(cx, cy, Math.max(1, c - 1), Math.max(1, c - 1), "#7a4a28"); p.ellipse(cx, cy, Math.max(1, Math.round(c * 0.5)), Math.max(1, Math.round(c * 0.5)), "#4f2f1a");
  for (let i = 0; i < c * 3; i++) { const a = i * 2.4, d = Math.sqrt(i / (c * 3)) * c * 0.9; p.px(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), i % 3 ? "#a3703f" : "#d69a55"); }
}

// ---------------------------------------------------------
// SECOND BATCH: the everyday things
// ---------------------------------------------------------
redraw("beanbag", (p, c) => {            // 88 x 72
  const f = c.fabric; p.ellipse(44, 48, 42, 22, shade(f, -0.28)); p.ellipse(42, 44, 41, 23, shade(f, -0.1)); p.ellipse(39, 38, 35, 24, f); p.ellipse(32, 28, 21, 15, shade(f, 0.14)); p.ellipse(28, 23, 12, 7, shade(f, 0.28));
  p.ellipse(50, 37, 17, 10, shade(f, -0.14)); p.ellipse(51, 39, 14, 7, shade(f, -0.04));                       // the dent where you sit
  for (const [bend, k] of [[26, -0.3], [-18, -0.22], [48, -0.3]]) for (let i = 0; i < 46; i++) { const t = i / 45, x = Math.round(36 + Math.sin(t * Math.PI) * bend * 0.8), y = Math.round(14 + t * 50); if (((x - 42) / 40) ** 2 + ((y - 44) / 24) ** 2 < 1.05) { p.px(x, y, shade(f, k)); if (i % 3 === 0) p.px(x + 1, y, shade(f, 0.3)); } }   // seams, sewn
  for (const [x, y, w] of [[20, 52, 12], [56, 55, 14], [30, 59, 10], [66, 46, 8]]) { p.rect(x, y, w, 1, shade(f, -0.3)); p.rect(x + 2, y + 1, w - 3, 1, shade(f, 0.12)); }   // creases
  p.rect(33, 11, 7, 5, shade(f, -0.2)); p.rect(34, 8, 5, 4, shade(f, 0.2)); p.rect(74, 50, 5, 7, "#fff6e0"); p.rect(75, 52, 3, 1, "#c8573f"); p.outline();     // the knot on top, the label
});

redraw("fridge", (p, c, variant) => {    // 80 x 152
  const b = c.body; p.rect(2, 0, 76, 148, b); p.rect(0, 2, 80, 144, b); p.rect(2, 2, 3, 144, shade(b, 0.4)); p.rect(72, 2, 8, 144, shade(b, -0.14)); p.rect(2, 1, 76, 2, shade(b, 0.4)); p.rect(4, 146, 72, 4, "#4a4d58"); for (let x = 10; x < 70; x += 5) p.rect(x, 147, 3, 1, "#8a8f9c");
  p.rect(0, 47, 80, 4, shade(b, -0.35)); p.rect(0, 51, 80, 1, shade(b, 0.4));
  if (variant === "open") {              // light, shelves and snacks
    p.rect(5, 54, 70, 90, "#d9f0fa"); p.rect(5, 54, 70, 5, "#ffffff"); p.rect(5, 54, 3, 90, "#b8d8e6"); for (const y of [84, 114]) { p.rect(5, y, 70, 3, "#a8c8d8"); p.rect(5, y, 70, 1, "#f2fbff"); }
    farmJar(p, 12, 66, 11, 18, "#e0414c", "#f4f1ea"); farmJar(p, 26, 69, 11, 15, "#2a9d8f", "#f4f1ea"); p.rect(46, 72, 20, 12, "#e9c46a"); for (const [x, y] of [[50, 76], [58, 79], [62, 75]]) p.ellipse(x, y, 2, 1, "#c79a3a");   // jam, pesto, cheese
    p.ellipse(22, 106, 10, 8, "#f4a261"); p.rect(13, 112, 19, 2, "#f4f1ea"); p.rect(40, 94, 12, 20, "#ffffff"); p.rect(40, 100, 12, 6, "#5aa0d8"); p.ellipse(62, 107, 7, 7, "#9b5de5"); p.ellipse(60, 105, 2, 2, "#d0b0f5");            // leftovers, milk, a plum
    p.rect(10, 124, 60, 18, "#c8e4ee"); for (let i = 0; i < 6; i++) p.ellipse(17 + i * 9, 129, 5, 5, i % 2 ? "#e0414c" : "#7cb35b"); p.rect(10, 133, 60, 9, "#b4d4e2"); p.rect(34, 136, 12, 2, "#7fa4b4");
  } else {
    for (const [y, h] of [[16, 24], [60, 44]]) { p.rect(65, y + 1, 4, h, shade(b, -0.35)); p.rect(63, y, 4, h, "#aab0bc"); p.rect(63, y, 1, h, "#f4f7fb"); }
    p.rect(12, 62, 26, 22, "#fffaf0"); p.rect(14, 64, 22, 12, "#9fd8f5"); p.rect(14, 72, 22, 4, "#7cc46a"); p.ellipse(31, 67, 2, 2, "#ffd35a"); p.rect(20, 69, 7, 5, "#e0525a"); p.rect(21, 67, 5, 2, "#8a3a2a"); p.ellipse(25, 62, 2, 2, "#e63946");     // a child's drawing of your house
    p.rect(16, 92, 18, 22, "#fff0a8"); p.rect(16, 92, 18, 2, "#f2d45a"); for (const y of [98, 102, 106]) p.rect(19, y, 11, 1, "#9a8a5a"); p.ellipse(25, 92, 2, 2, "#4ea8de"); p.ellipse(46, 70, 4, 4, "#ffb52e"); p.ellipse(46, 70, 2, 2, "#8a4a1c"); p.ellipse(50, 84, 3, 3, "#e0414c"); p.rect(50, 80, 1, 2, "#4c9a4c");
    for (const [x, k] of [[14, "#e0525a"], [22, "#5aa0d8"], [30, "#7cc46a"]]) { p.rect(x, 20, 5, 6, k); p.rect(x, 20, 5, 1, shade(k, 0.4)); } p.rect(8, 136, 30, 1, shade(b, -0.12)); p.rect(10, 30, 3, 12, shade(b, 0.4));
  }
  p.outline();
});

redraw("stove", (p, c, variant) => {     // 96 x 144
  const b = c.body, on = variant === "on"; p.rect(0, 20, 96, 124, b); p.rect(0, 20, 3, 120, shade(b, 0.35)); p.rect(90, 20, 6, 120, shade(b, -0.15));
  p.rect(6, 8, 84, 10, shade(b, -0.08)); p.rect(6, 8, 84, 1, shade(b, 0.4)); p.rect(0, 16, 96, 10, shade(b, 0.14)); p.rect(0, 25, 96, 2, shade(b, -0.28));
  for (const x of [22, 69]) { p.ellipse(x, 20, 15, 3, "#23242e"); p.ellipse(x, 20, 10, 2, on && x > 50 ? "#f07a24" : "#4a4d58"); for (const d of [-12, 0, 11]) p.rect(x + d, 18, 2, 5, "#15151c"); }
  for (const x of [10, 22, 34, 78]) { p.ellipse(x, 34, 4, 4, "#23242e"); p.ellipse(x, 33, 3, 3, "#5d6273"); p.rect(x, 31, 1, 3, "#f4f1ea"); } p.rect(44, 30, 24, 8, "#16352c"); for (const x of [48, 53, 59, 64]) p.rect(x, 32, 2, 4, "#7dff9d");            // knobs, a little clock
  p.rect(8, 46, 80, 74, shade(b, -0.28)); p.rect(10, 48, 76, 70, shade(b, 0.04)); p.rect(10, 48, 76, 1, shade(b, 0.4)); p.rect(16, 53, 64, 4, "#aab0bc"); p.rect(16, 53, 64, 1, "#f4f7fb"); p.rect(16, 57, 64, 1, shade(b, -0.35));
  p.rect(18, 64, 60, 38, "#4a4d58"); p.rect(20, 66, 56, 34, on ? "#f0913a" : "#262833"); for (const y of [78, 90]) p.rect(20, y, 56, 1, on ? "#b85a1c" : "#4a4d58");
  if (on) { p.rect(20, 94, 56, 6, "#ffd35a"); p.ellipse(48, 86, 14, 6, "#c07a3a"); p.ellipse(47, 84, 11, 4, "#e0a45c"); for (const x of [40, 47, 54]) p.rect(x, 82, 2, 4, "#8f5426"); }           // a loaf in the oven
  for (let i = 0; i < 16; i++) { p.px(26 + i, 82 - i, "rgba(255,255,255,.45)"); p.px(30 + i, 82 - i, "rgba(255,255,255,.25)"); }
  p.rect(26, 54, 18, 26, "#f4f1ea"); for (let y = 57; y < 78; y += 5) p.rect(26, y, 18, 2, "#5aa0d8"); p.rect(26, 78, 18, 2, "#d8d0bd");                       // a tea towel on the handle
  p.rect(10, 124, 76, 12, shade(b, -0.05)); p.rect(10, 124, 76, 1, shade(b, -0.35)); p.rect(38, 129, 20, 2, "#aab0bc"); p.rect(0, 138, 96, 6, shade(b, -0.45));
  p.rect(54, 7, 29, 13, c.pot); p.rect(54, 7, 4, 13, shade(c.pot, 0.3)); p.rect(78, 7, 5, 13, shade(c.pot, -0.28)); p.rect(52, 5, 33, 3, shade(c.pot, 0.15)); p.rect(66, 2, 6, 3, "#23242e"); for (const x of [49, 83]) p.rect(x, 10, 5, 3, "#23242e");
  if (on) for (const [x, y] of [[58, 2], [75, 1], [62, 0], [79, 3]]) p.rect(x, y, 2, 2, "rgba(255,255,255,.8)"); p.outline();
});

redraw("piano", (p, c) => {              // 160 x 128
  const w = c.wood; p.rect(0, 14, 160, 64, w); p.rect(0, 14, 160, 3, "rgba(0,0,0,.35)"); p.rect(0, 4, 160, 11, shade(w, 0.18)); p.rect(0, 4, 160, 2, shade(w, 0.5)); p.rect(0, 14, 4, 64, shade(w, 0.2)); p.rect(155, 14, 5, 64, shade(w, -0.3));
  for (const x of [8, 108]) { p.rect(x, 22, 44, 44, shade(w, -0.3)); p.rect(x + 1, 23, 42, 42, shade(w, 0.06)); p.rect(x + 4, 26, 36, 36, shade(w, -0.12)); p.rect(x + 4, 61, 36, 1, shade(w, 0.35)); for (let i = 0; i < 16; i++) p.px(x + 8 + i, 46 - i, shade(w, 0.35)); }   // polished panels
  p.rect(54, 20, 51, 37, "#d8ccb0"); for (const x of [55, 80]) { p.rect(x, 20, 24, 35, "#fffaf0"); for (let y = 25; y < 52; y += 9) { for (let k = 0; k < 3; k++) p.rect(x + 2, y + k * 2, 20, 1, "#b8b0a0"); for (let i = 0; i < 4; i++) { const ny = y + Math.floor(hash(x + y + i) * 4); p.rect(x + 4 + i * 5, ny, 2, 2, "#23242e"); p.rect(x + 5 + i * 5, ny - 3, 1, 3, "#23242e"); } } } p.rect(79, 20, 1, 35, "#c8bca0"); p.rect(50, 56, 60, 3, shade(w, 0.35));   // the song
  p.rect(0, 76, 160, 8, shade(w, 0.22)); p.rect(0, 76, 160, 1, shade(w, 0.55)); p.rect(4, 82, 152, 2, "#a8323a"); p.rect(4, 84, 152, 17, "#fffaf0"); p.rect(4, 98, 152, 3, "#d8d0bd"); for (let x = 4; x < 156; x += 8) p.rect(x, 84, 1, 17, "#b8b0a0");
  for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) { p.rect(9 + i * 8, 84, 5, 10, "#15151c"); p.rect(10 + i * 8, 84, 1, 8, "#5d6273"); } p.rect(0, 101, 160, 4, shade(w, 0.1));
  p.rect(8, 105, 144, 15, shade(w, -0.2)); p.rect(60, 107, 40, 11, shade(w, -0.32)); for (const x of [70, 78, 86]) { p.rect(x, 115, 5, 5, "#d4a017"); p.rect(x, 115, 5, 1, "#ffe9a8"); } for (const x of [3, 145]) { p.rect(x, 84, 4, 40, shade(w, 0.1)); p.rect(x - 1, 120, 13, 8, shade(w, -0.4)); p.ellipse(x + 5, 126, 2, 2, "#c08a1c"); }
  p.rect(138, 0, 3, 5, "#f4f1ea"); p.rect(18, 0, 9, 5, "#c8573f"); p.ellipse(22, 0, 5, 2, "#7cab4a"); p.outline();
});

redraw("monstera", (p, c) => {           // 88 x 136
  // Each leaf: where its stem begins, where it points (an angle), how long. Back ones first.
  const leaves = [[38, 66, 2.75, 34, -0.16], [51, 64, 0.35, 34, -0.12], [36, 42, 3.75, 36, -0.04], [52, 38, -0.75, 38, 0], [43, 58, -1.75, 44, 0.08]];
  for (const [x, y] of leaves) for (let i = 0; i < 30; i++) { const t = i / 29; p.rect(Math.round(x + (44 - x) * t), Math.round(y + (94 - y) * t), 2, 3, shade(c.leaves, -0.25)); }
  for (const [x0, y0, turn, long, tone] of leaves) {
    const cos = Math.cos(turn), sin = Math.sin(turn), l = shade(c.leaves, tone);
    for (const edge of [1, 0]) for (let y = 0; y < 92; y++) for (let x = 0; x < 88; x++) {
      const along = ((x - x0) * cos + (y - y0) * sin) / long, side = (-(x - x0) * sin + (y - y0) * cos) / long, far = Math.abs(side);
      if (along < -0.12 || along > 1) continue;
      const half = 0.5 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, (along + 0.14) / 1.14) ** 0.75))), rib = (along - far * 0.55) * 5.2;
      if (far > half + (edge ? 0.035 : 0) || (along < 0 && far < 0.05)) continue;                     // a heart...
      if (far > half * 0.5 && rib > 0 && rib - Math.floor(rib) < 0.3) continue;                        // ...with the famous cuts
      if (edge) { p.px(x, y, shade(l, -0.45)); continue; }
      const vein = far < 0.02 || (rib > 0 && Math.abs(rib - Math.floor(rib) - 0.66) < 0.09);
      p.px(x, y, vein ? shade(l, 0.34) : shade(l, side * 0.3 * (cos < 0 ? 1 : -1) * -1 + (half - far) * 0.12));
    }
  }
  p.rect(20, 96, 48, 36, c.pot); p.rect(20, 96, 6, 36, shade(c.pot, 0.22)); p.rect(61, 96, 7, 36, shade(c.pot, -0.2)); p.rect(16, 91, 56, 8, shade(c.pot, 0.12)); p.rect(16, 91, 56, 1, shade(c.pot, 0.4)); p.rect(16, 98, 56, 2, shade(c.pot, -0.3));
  for (let x = 22; x < 66; x += 8) for (let i = 0; i < 4; i++) { p.rect(x + i, 114 - i, 1, 2, "#c8573f"); p.rect(x + 7 - i, 114 - i, 1, 2, "#c8573f"); } p.rect(20, 120, 48, 1, "#5aa0a8"); p.rect(20, 130, 48, 4, shade(c.pot, -0.25)); p.outline();
});

redraw("hangingPlant", (p, c) => {       // 60 x 104
  for (const s of [-1, 1]) for (let y = 0; y < 42; y++) { const x = 30 + s * Math.round(y * 0.42); p.rect(x, y, 2, 1, y % 4 < 2 ? "#e9dcc0" : "#c9b68e"); } p.ellipse(30, 2, 3, 2, "#d4a017"); for (const x of [23, 36]) p.ellipse(x, 18, 2, 2, "#f4ead2");
  fineLeaves(p, 30, 40, 24, 11, c.leaves, 6, 4); p.rect(15, 44, 30, 17, c.pot); p.rect(15, 44, 4, 17, shade(c.pot, 0.25)); p.rect(41, 44, 4, 17, shade(c.pot, -0.22)); p.rect(13, 42, 34, 4, shade(c.pot, 0.18)); for (let x = 18; x < 44; x += 5) { p.rect(x, 51, 3, 1, shade(c.pot, -0.28)); p.rect(x + 2, 53, 3, 1, shade(c.pot, 0.35)); } p.rect(18, 61, 24, 2, shade(c.pot, -0.3));
  for (const [x0, len, bend] of [[9, 42, -5], [16, 30, 3], [26, 34, -4], [36, 24, 4], [43, 40, 5], [51, 50, 3]]) for (let i = 0; i < len; i++) { const x = Math.round(x0 + Math.sin(i / 10) * bend * 0.6), y = 42 + i; p.px(x, y, shade(c.leaves, -0.35)); if (i % 6 === 3) { const s = i % 12 === 3 ? -1 : 1; p.ellipse(x + s * 3, y, 3, 2, shade(c.leaves, s > 0 ? 0.02 : 0.14)); p.rect(x + s * 3 - 1, y - 1, 2, 1, shade(c.leaves, 0.38)); } }   // long vines
  p.outline(-0.5);
});

redraw("teapot", (p, c) => {             // 32 x 28
  const t = c.pot; for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.5 + i / 12); p.rect(Math.round(5 + Math.cos(a) * 4), Math.round(16 - Math.sin(a) * 6), 2, 2, shade(t, -0.2)); } for (let i = 0; i < 9; i++) p.rect(24 + Math.round(i * 0.7), 18 - i, 4, 3, shade(t, -0.05)); p.rect(29, 8, 3, 2, shade(t, 0.3));
  p.ellipse(15, 17, 11, 9, shade(t, -0.18)); p.ellipse(14, 16, 10, 8, t); p.ellipse(11, 12, 5, 3, shade(t, 0.32)); p.rect(8, 11, 3, 2, "#ffffff"); p.ellipse(15, 8, 7, 2, shade(t, -0.3)); p.ellipse(15, 6, 6, 2, shade(t, 0.14)); p.ellipse(15, 3, 2, 2, "#ffd35a"); p.rect(9, 25, 13, 2, shade(t, -0.4));
  for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) p.ellipse(15 + dx, 19 + dy, 1, 1, "#ffffff"); p.px(15, 19, "#ffb52e"); p.rect(19, 21, 3, 1, "#cdeac0"); p.rect(8, 21, 3, 1, "#cdeac0"); p.outline();   // a painted daisy
});

redraw("typewriter", (p, c) => {         // 52 x 36
  const b = c.body; p.rect(12, 0, 28, 12, "#fffaf0"); p.rect(12, 0, 28, 1, "#ffffff"); for (const [y, w] of [[3, 20], [6, 22], [9, 12]]) for (let x = 0; x < w; x += 4) p.rect(15 + x, y, 3, 1, "#5d6273"); p.rect(2, 10, 48, 7, "#23242e"); p.rect(2, 10, 48, 1, "#6d7480"); for (const x of [0, 48]) p.rect(x, 9, 4, 8, "#8a8f9c"); p.rect(0, 6, 2, 6, "#aab0bc");
  p.rect(6, 15, 40, 6, b); p.rect(6, 15, 40, 1, shade(b, 0.4)); p.rect(18, 16, 16, 3, "#d4a017"); p.rect(20, 17, 12, 1, "#fff3c0"); p.rect(2, 20, 48, 15, b); p.rect(0, 24, 52, 11, b); p.rect(0, 33, 52, 3, shade(b, -0.35)); p.rect(2, 20, 48, 1, shade(b, 0.25));
  for (let r = 0; r < 3; r++) for (let x = 5 + r; x < 46; x += 4) { p.rect(x, 22 + r * 4, 3, 3, "#23242e"); p.rect(x, 22 + r * 4, 3, 2, "#f4f1ea"); } p.rect(14, 34, 24, 1, "#f4f1ea"); p.outline();
});

redraw("lavaLamp", (p, c, variant) => {  // 24 x 48
  const on = variant === "on", liquid = on ? shade(c.liquid, 0.3) : c.liquid; p.rect(8, 0, 8, 3, "#c9ced6"); p.rect(7, 3, 10, 2, "#8a8f9c");
  for (let y = 5; y < 33; y++) { const half = Math.round(4 + Math.sin((y - 5) / 28 * Math.PI * 0.85) * 4); p.rect(12 - half, y, half * 2, 1, shade(liquid, (y - 18) / 90)); p.rect(12 - half + 1, y, 1, 1, shade(liquid, 0.5)); p.px(11 + half, y, shade(liquid, -0.3)); }
  for (const [x, y, rx, ry] of [[12, 11, 3, 4], [10, 20, 4, 3], [15, 25, 3, 3], [12, 31, 6, 3]]) { p.ellipse(x, y, rx, ry, c.blob); p.rect(x - 1, y - ry + 1, 2, 1, shade(c.blob, 0.5)); }
  p.rect(4, 33, 16, 3, "#c9ced6"); for (let y = 36; y < 46; y++) { const half = 6 + Math.round(Math.abs(y - 40) * 0.5); p.rect(12 - half, y, half * 2, 1, "#8a8f9c"); p.rect(12 - half + 1, y, 2, 1, "#e6e9f2"); p.rect(11 + half - 2, y, 2, 1, "#5d6273"); } p.rect(3, 45, 18, 3, "#6d7480"); p.outline();
});

redraw("ball", (p, c, variant) => {      // 32 x 32
  p.ellipse(16, 16, 14, 14, shade(c.color, -0.32)); p.ellipse(15, 15, 13, 13, c.color); const roll = variant === "roll";
  for (let i = -13; i <= 13; i++) { const half = Math.round(Math.sqrt(169 - i * i)), bend = Math.round((i * i) / 34) - 3; for (let k = 0; k < 5; k++) { const a = bend + k; if (Math.abs(a) < half) roll ? p.px(15 + i, 15 + a, k > 3 ? "#d8dde6" : "#ffffff") : p.px(15 + a, 15 + i, k > 3 ? "#d8dde6" : "#ffffff"); } for (const k of [-8, 8]) if (Math.abs(k) < half) roll ? p.px(15 + i, 15 + k, "#ffd35a") : p.px(15 + k, 15 + i, "#ffd35a"); }
  p.ellipse(9, 8, 3, 2, "rgba(255,255,255,.75)"); p.rect(20, 25, 5, 1, shade(c.color, 0.25)); p.outline();
});

redraw("blanketLadder", (p, c) => {      // 60 x 152
  for (const x of [4, 48]) { fineWood(p, x, 0, 8, 152, c.wood, x); p.rect(x, 0, 2, 152, shade(c.wood, 0.3)); p.rect(x + 6, 0, 2, 152, shade(c.wood, -0.25)); } for (let y = 14; y < 144; y += 28) { p.rect(12, y, 36, 5, shade(c.wood, -0.08)); p.rect(12, y, 36, 1, shade(c.wood, 0.3)); for (const x of [8, 51]) p.ellipse(x, y + 2, 1, 1, "#4a3020"); }
  const blanket = (y, h, color, seed) => { p.rect(7, y, 46, h, color); p.rect(7, y, 46, 3, shade(color, 0.3)); for (let yy = y + 6; yy < y + h - 4; yy += 3) for (let x = 8 + (yy % 2); x < 52; x += 3) p.rect(x, yy, 2, 1, shade(color, 0.12)); p.rect(22, y, 1, h, shade(color, -0.2)); p.rect(38, y, 1, h, shade(color, -0.2)); for (let x = 8; x < 52; x += 3) p.rect(x, y + h, 1, 4 + (x + seed) % 2, shade(color, 0.2)); };   // knitted, with fringe
  blanket(10, 40, c.blanket1, 0); for (const y of [32, 40]) { p.rect(7, y, 46, 3, "#fff3dc"); for (let x = 9; x < 52; x += 4) p.rect(x, y + 1, 2, 1, shade(c.blanket1, -0.2)); }
  blanket(68, 32, c.blanket2, 1); for (let x = 11; x < 50; x += 9) for (let i = 0; i < 4; i++) { p.rect(x + i, 85 - i, 1, 2, "#fff3dc"); p.rect(x + 7 - i, 85 - i, 1, 2, "#fff3dc"); } p.outline();
});

redraw("lantern", (p, c, variant) => {   // 28 x 44
  const m = c.metal, on = variant === "on"; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; p.rect(Math.round(13 - Math.cos(a) * 6), Math.round(7 - Math.sin(a) * 7), 2, 2, shade(m, 0.2)); }
  p.rect(10, 5, 8, 3, shade(m, 0.25)); for (let i = 0; i < 5; i++) p.rect(9 - i, 7 + i, 10 + i * 2, 1, shade(m, 0.3 - i * 0.08)); p.rect(6, 12, 16, 24, on ? "#ffe8a3" : "#c9d6df"); if (on) { p.ellipse(14, 24, 7, 9, "#fff3c8"); }
  p.rect(11, 27, 6, 9, "#f7f1e0"); p.rect(11, 27, 2, 9, "#ffffff"); p.rect(14, 25, 1, 3, "#3a2a1a"); if (on) { p.ellipse(14, 22, 2, 4, "#f8a531"); p.ellipse(14, 23, 1, 2, "#fff1b0"); p.px(14, 17, "#f07a24"); }
  for (let i = 0; i < 8; i++) p.px(8 + Math.floor(i / 2), 21 - i, "rgba(255,255,255,.8)"); for (const x of [4, 13, 22]) if (x !== 13) { p.rect(x, 12, 2, 25, m); p.px(x, 14, shade(m, 0.4)); } p.rect(6, 12, 16, 1, shade(m, 0.2)); p.rect(3, 36, 22, 3, shade(m, 0.2)); p.rect(5, 39, 18, 3, m); p.rect(3, 42, 22, 2, shade(m, -0.2)); p.outline();
});

redraw("gnome", (p, c) => {              // 40 x 64
  p.ellipse(20, 44, 14, 12, "#3d5a80"); p.ellipse(18, 43, 10, 10, "#4d6f9c"); for (const [x, s] of [[6, 1], [34, -1]]) { p.ellipse(x, 44, 4, 7, "#34507a"); p.ellipse(x + s, 50, 3, 3, "#f1c27d"); }
  p.rect(7, 50, 26, 5, "#4a3428"); p.rect(16, 49, 8, 7, "#d4a017"); p.rect(18, 51, 4, 3, "#4a3428"); for (const x of [8, 21]) { p.rect(x, 55, 11, 7, "#6d4c33"); p.rect(x, 55, 11, 2, "#a97a52"); p.rect(x - 1, 60, 13, 3, "#4a3020"); }
  p.ellipse(20, 32, 10, 7, "#f1c27d"); for (let y = 33; y < 54; y++) { const half = Math.round(11 - Math.max(0, y - 40) * 0.75); p.rect(20 - half, y, half * 2, 1, "#f4f1ea"); } for (let i = 0; i < 16; i++) { const x = 11 + Math.floor(hash(i * 3) * 18), y = 36 + Math.floor(hash(i * 5) * 11); if (Math.abs(x - 20) < 11 - Math.max(0, y - 36) * 0.7) p.rect(x, y, 1, 4, "#cfc8ba"); }
  p.ellipse(15, 35, 5, 2, "#ffffff"); p.ellipse(25, 35, 5, 2, "#ffffff"); p.ellipse(20, 32, 3, 3, "#f28b82"); p.px(19, 31, "#ffd0c8"); for (const x of [13, 26]) { p.rect(x, 29, 2, 3, "#23181a"); p.px(x, 29, "#ffffff"); p.ellipse(x, 33, 2, 1, "#f5a08e"); }
  for (let y = 1; y < 27; y++) { const half = Math.round(1 + y * 0.46), lean = Math.round(Math.max(0, 9 - y) * 0.7); p.rect(20 - half + lean, y, half * 2, 1, c.hat); p.rect(20 - half + lean, y, 2, 1, shade(c.hat, 0.3)); p.rect(20 + half - 3 + lean, y, 3, 1, shade(c.hat, -0.25)); } p.rect(14, 18, 9, 1, shade(c.hat, -0.28)); p.rect(17, 11, 6, 1, shade(c.hat, -0.28)); p.rect(6, 25, 28, 4, shade(c.hat, -0.2)); p.rect(6, 25, 28, 1, shade(c.hat, 0.2));
  for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) p.ellipse(28 + dx, 24 + dy, 1, 1, "#ffffff"); p.px(28, 24, "#ffd35a"); p.outline(); fineShadow(p, 20, 62, 15, 2);     // a daisy in the hat
});

redraw("bench", (p, c) => {              // 128 x 72
  for (const x of [10, 110]) { p.rect(x, 2, 6, 40, "#33343e"); p.rect(x, 2, 1, 40, "#7a7e8c"); p.rect(x, 44, 6, 26, "#33343e"); p.rect(x, 44, 1, 26, "#7a7e8c"); p.rect(x - 3, 68, 12, 3, "#23242e"); for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; p.rect(Math.round(x + 2 - Math.cos(a) * 7), Math.round(34 - Math.sin(a) * 8), 3, 3, "#454855"); } }   // curly iron arms
  for (const y of [0, 10, 20]) { fineWood(p, 6, y, 116, 8, c.wood, y + 3); for (const x of [13, 113]) { p.ellipse(x, y + 4, 1, 1, "#e8ecf2"); } }
  for (const [y, k] of [[36, 0.16], [43, 0.08]]) { fineWood(p, 2, y, 124, 7, shade(c.wood, k), y); for (const x of [13, 113]) p.ellipse(x, y + 3, 1, 1, "#e8ecf2"); } p.rect(2, 50, 124, 4, shade(c.wood, -0.32)); p.rect(16, 60, 94, 2, "#33343e"); p.outline();
  fineLeaves(p, 8, 66, 7, 4, "#6ba84c", 2, 2); fineLeaves(p, 120, 67, 6, 3, "#6ba84c", 5, 2); for (const [x, y, k] of [[5, 63, "#ffffff"], [121, 65, "#f5a3c0"]]) { p.ellipse(x, y, 1, 1, k); }
});

redraw("fence", (p, c) => {              // 128 x 48
  for (const y of [15, 32]) { p.rect(0, y, 128, 6, shade(c.paint, -0.14)); p.rect(0, y, 128, 1, shade(c.paint, 0.2)); p.rect(0, y + 5, 128, 1, shade(c.paint, -0.35)); }
  for (let x = 4; x < 124; x += 20) { for (let i = 0; i < 6; i++) p.rect(x + 6 - i, i, i * 2 + 1, 1, c.paint); p.rect(x, 6, 12, 42, c.paint); p.rect(x, 6, 2, 42, shade(c.paint, 0.3)); p.rect(x + 10, 6, 2, 42, shade(c.paint, -0.22)); for (let i = 0; i < 5; i++) p.rect(x + 3 + Math.floor(hash(x + i * 3) * 5), 9 + Math.floor(hash(x * 2 + i) * 30), 1, 4, shade(c.paint, -0.1)); for (const y of [17, 34]) { p.px(x + 4, y, "#8a8f9c"); p.px(x + 7, y, "#8a8f9c"); } }
  p.outline(); for (let x = 1; x < 126; x += 3) { const h = 3 + Math.floor(hash(x) * 6); p.rect(x, 48 - h, 1, h, x % 2 ? "#6ba84c" : "#4f8a3c"); } for (const [x, k] of [[20, "#ffffff"], [63, "#ffd35a"], [102, "#f5a3c0"]]) { p.ellipse(x, 40, 2, 2, k); p.px(x, 40, "#e8a020"); }
});

redraw("gardenArch", (p, c) => {         // 132 x 168
  for (const x of [4, 116]) { p.rect(x, 56, 12, 112, c.wood); p.rect(x, 56, 2, 112, shade(c.wood, 0.3)); p.rect(x + 9, 56, 3, 112, shade(c.wood, -0.2)); for (let y = 62; y < 164; y += 10) { for (let i = 0; i < 6; i++) p.px(x + 3 + i, y + i, shade(c.wood, -0.28)); for (let i = 0; i < 6; i++) p.px(x + 8 - i, y + i, shade(c.wood, -0.28)); } }
  for (let a = 0; a <= 160; a++) { const t = a / 160 * Math.PI; for (const [r, k] of [[0, 0.1], [8, -0.12]]) p.rect(Math.round(64 - Math.cos(t) * (58 - r)), Math.round(58 - Math.sin(t) * (54 - r)), 4, 4, shade(c.wood, k)); if (a % 10 === 0) for (let r = 0; r < 8; r++) p.rect(Math.round(65 - Math.cos(t) * (58 - r)), Math.round(59 - Math.sin(t) * (54 - r)), 2, 2, c.wood); }
  const at = (i) => { const u = i / 60; if (u < 0.28) return [9, 166 - u / 0.28 * 108]; if (u > 0.72) return [122, 58 + (u - 0.72) / 0.28 * 108]; const t = (u - 0.28) / 0.44 * Math.PI; return [65 - Math.cos(t) * 56, 59 - Math.sin(t) * 52]; };     // one long climbing rose
  for (let i = 0; i <= 60; i++) { const [x, y] = at(i), j = hash(i * 3.3) * 8 - 4; fineLeaves(p, Math.round(x + j), Math.max(5, Math.round(y)), 6, 4, i % 2 ? "#4c9a4c" : "#5fae58", i, 3); }
  for (let i = 1; i < 60; i += 3) { const [x, y] = at(i), j = hash(i * 7.1) * 10 - 5; fineRose(p, Math.round(x + j), Math.max(6, Math.round(y)), i % 2 ? 4 : 5, c.roses); } p.outline(-0.5);
});

redraw("hammock", (p, c) => {            // 184 x 104
  for (const x of [4, 168]) { fineWood(p, x, 0, 12, 104, c.wood, x); p.rect(x, 0, 3, 104, shade(c.wood, 0.25)); p.rect(x + 9, 0, 3, 104, shade(c.wood, -0.28)); p.rect(x - 1, 19, 14, 4, "#e9dcc0"); p.rect(x - 1, 21, 14, 1, "#b8a678"); fineLeaves(p, x + 5, 101, 8, 3, "#6ba84c", x, 2); }
  const sag = (x) => Math.round(Math.sin((x - 16) / 152 * Math.PI) * 32); for (const [s, x0] of [[1, 16], [-1, 167]]) for (let k = 0; k < 5; k++) for (let i = 0; i < 18; i++) { const x = x0 + s * i; p.px(x, Math.round(21 + (sag(x0 + s * 18) + 1 + k * 4) * i / 18), "#d9c9a0"); }     // the ropes
  for (let x = 34; x < 151; x++) { const y = 22 + sag(x), stripe = Math.floor((x - 34) / 9) % 2, k = stripe ? c.cloth : shade(c.cloth, 0.42); p.rect(x, y, 1, 17, k); p.rect(x, y, 1, 2, shade(k, 0.3)); p.rect(x, y + 13, 1, 4, shade(k, -0.22)); if (x % 4 === 0) p.rect(x, y + 17, 1, 6, "#f4ead2"); else if (x % 4 === 1) p.rect(x, y + 17, 1, 2, shade(k, -0.1)); }       // the cloth and its fringe
  p.ellipse(60, 43, 16, 7, "#d8ccb0"); p.ellipse(59, 41, 16, 7, "#fffaf0"); p.ellipse(57, 39, 11, 3, "#ffffff"); for (const x of [52, 60, 68]) p.ellipse(x, 42, 1, 1, "#e0708a"); for (let i = 0; i < 16; i++) p.rect(104 + i, 46 - Math.round(i * 0.3), 1, 4, i < 8 ? "#3f7fae" : "#5aa0d8"); p.rect(104, 45, 16, 1, "#ffffff"); p.outline();       // a pillow, a book left open
});

redraw("fireworks", (p, c) => {          // 72 x 64
  for (const [x, color, y] of [[12, "#e63946", 6], [26, "#4ea8de", 2], [40, "#9b5de5", 7], [54, "#2a9d8f", 3]]) { for (let i = 0; i < 7; i++) p.rect(x + 4 - Math.round(i * 0.6), y + i, 1 + Math.round(i * 1.2), 1, "#ffd35a"); p.rect(x, y + 7, 9, 26, color); p.rect(x, y + 7, 2, 26, shade(color, 0.4)); p.rect(x + 7, y + 7, 2, 26, shade(color, -0.28)); for (const k of [11, 17, 23]) p.rect(x, y + k, 9, 2, "#fff6e0"); p.rect(x + 4, Math.max(0, y - 3), 1, 4, "#f4f1ea"); }
  p.rect(4, 30, 64, 32, c.box); p.rect(4, 30, 64, 4, shade(c.box, 0.35)); p.rect(4, 55, 64, 7, shade(c.box, -0.28)); p.rect(4, 30, 3, 32, shade(c.box, 0.2)); p.rect(16, 38, 40, 14, "#ffd93d"); p.rect(16, 38, 40, 1, "#fff3b0"); p.rect(16, 51, 40, 1, "#c79a1c");
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (const r of [3, 5]) p.rect(Math.round(36 + Math.cos(a) * r), Math.round(45 + Math.sin(a) * r), 1, 1, "#e63946"); } p.rect(35, 44, 3, 3, "#e63946"); for (const x of [21, 49]) { p.rect(x - 2, 45, 5, 1, "#4ea8de"); p.rect(x, 43, 1, 5, "#4ea8de"); } for (const [x, y] of [[9, 40], [62, 46], [60, 36], [10, 50]]) p.rect(x, y, 2, 2, "#fff6e0"); p.outline(); fineShadow(p, 36, 62, 32, 3);
});

redraw("stocking", (p, c) => {           // 40 x 64
  const s = c.sock; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; p.rect(Math.round(13 - Math.cos(a) * 4), Math.round(5 - Math.sin(a) * 5), 3, 2, i % 3 ? "#ffffff" : "#e0414c"); } p.rect(16, 4, 3, 6, "#e0414c"); p.rect(25, 1, 7, 8, "#7cc46a"); p.rect(28, 1, 1, 8, "#ffd35a");                       // a candy cane, a gift
  p.rect(10, 12, 20, 34, s); p.ellipse(19, 48, 10, 8, s); p.ellipse(30, 51, 8, 7, s); p.rect(18, 42, 14, 14, s); p.rect(10, 12, 4, 34, shade(s, 0.22)); p.rect(26, 12, 4, 30, shade(s, -0.18)); p.ellipse(13, 51, 5, 5, "#f4f1ea"); p.ellipse(34, 51, 4, 6, "#f4f1ea"); p.rect(18, 55, 14, 2, shade(s, -0.25));
  for (const [y, k] of [[20, "#f4f1ea"], [36, "#2a9d8f"]]) { p.rect(10, y, 20, 3, k); for (let x = 11; x < 30; x += 4) p.rect(x, y + 1, 2, 1, s); } for (const [x, y] of [[20, 25], [20, 33], [16, 29], [24, 29], [17, 26], [23, 26], [17, 32], [23, 32]]) p.rect(x, y, 2, 1, "#ffffff"); p.rect(20, 25, 1, 9, "#ffffff"); p.rect(16, 29, 9, 1, "#ffffff");   // a snowflake
  p.ellipse(20, 11, 13, 5, "#e2dccf"); for (let i = 0; i < 12; i++) p.ellipse(9 + i * 2, 9 + (i * 5) % 5, 2, 2, i % 2 ? "#ffffff" : "#f4f1ea"); p.outline();
});

redraw("topiary", (p, c) => {            // 68 x 120
  p.rect(32, 40, 6, 52, "#7a5236"); p.rect(32, 40, 1, 52, "#b08a5c"); fineLeaves(p, 34, 28, 25, 24, c.leaves, 3, 4); fineLeaves(p, 34, 71, 18, 15, c.leaves, 8, 4); for (const [x, y] of [[21, 22], [42, 16], [46, 36], [29, 40], [27, 68], [43, 76]]) { p.ellipse(x, y, 2, 2, "#ffffff"); p.px(x, y, "#ffd35a"); }
  p.rect(14, 92, 40, 26, c.pot); p.rect(14, 92, 4, 26, shade(c.pot, 0.25)); p.rect(50, 92, 4, 26, shade(c.pot, -0.25)); p.rect(10, 87, 48, 7, shade(c.pot, 0.18)); p.rect(10, 87, 48, 1, shade(c.pot, 0.45)); p.rect(10, 94, 48, 1, shade(c.pot, -0.3)); p.rect(22, 99, 24, 13, shade(c.pot, -0.12)); p.rect(22, 111, 24, 1, shade(c.pot, 0.35)); p.ellipse(34, 105, 4, 3, shade(c.pot, 0.25)); p.outline(-0.5);
});
