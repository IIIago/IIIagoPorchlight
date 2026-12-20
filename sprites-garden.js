// =========================================================
// THE BACK GARDEN'S PICTURES (2026-12-19): the little farm behind your house (garden.js, garden-scene.js).
// The world here is 760 x 400: a bit wider than the yard. On the left your house and the 12 beds,
// on the right the barn, the hens, the pond, the pig and the cow.
//
// Everything is drawn with the same tools as the rest of the game (pixel-art.js), once, and kept.
// Plants, animals and things are drawn at double size (2 pixels = 1 world pixel), like the pets.
// GARDEN_ART at the end has every picture: GARDEN_ART.crop("carrots", 2), GARDEN_ART.house(look, ...)
// =========================================================

// ---------------------------------------------------------
// Your character's new actions (sprites-actions.js draws the rest): throw seeds or food, pick, use the hoe
// ---------------------------------------------------------
const gardenBasket = (p) => { p.rect(16, 28, 10, 6, "#b98350"); p.rect(16, 28, 10, 1, "#e0b27c"); p.rect(16, 31, 10, 1, "#8a5c36"); p.rect(17, 26, 8, 2, "#e8cf7a"); };
ACTION_POSES.scatter = { legs: "stand", arms(p, b, f) {   // throwing seeds or food from a basket
  bentArm(p, b, [12, 22], [13, 27], [17, 28], -0.12); gardenBasket(p);
  if (f) bentArm(p, b, [15, 22], [21, 22], [26, 20]); else bentArm(p, b, [15, 22], [18, 25], [21, 25]);
} };
ACTION_POSES.pick = { legs: "stand", arms(p, b, f) {             // down to the plant, then up with it
  if (f) { bentArm(p, b, [12, 22], [16, 17], [19, 11], -0.12); bentArm(p, b, [15, 22], [20, 18], [22, 12]); }
  else { bentArm(p, b, [12, 22], [15, 28], [20, 33], -0.12); bentArm(p, b, [15, 22], [19, 28], [24, 33]); }
} };
ACTION_POSES.hoe = { legs: "stand", arms(p, b, f) {
  const t = f ? [14, 30, 30, 41] : [10, 27, 28, 10];
  armLine(p, ...t, 1, "#8a5c36"); armLine(p, t[0], t[1] + 1, t[2], t[3] + 1, 1, "#b98350");
  if (f) p.rect(27, 40, 5, 4, "#9aa3ad"); else p.rect(26, 7, 5, 4, "#9aa3ad");
  if (f) { bentArm(p, b, [12, 22], [14, 28], [19, 33], -0.12); bentArm(p, b, [15, 22], [18, 27], [22, 35]); }
  else { bentArm(p, b, [12, 22], [14, 26], [17, 22], -0.12); bentArm(p, b, [15, 22], [20, 22], [22, 17]); }
} };


const GARDEN_ART = (() => {
  const MILL = { x: 392, y: 96 };   // the middle of the wind pump's wheel, on the far hill
  // The same painter, moved: off(p, 10, 0) draws everything 10 pixels to the right
  const off = (p, dx, dy) => ({ ...p, px: (x, y, c) => p.px(x + dx, y + dy, c), rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c), ellipse: (x, y, a, b, c) => p.ellipse(x + dx, y + dy, a, b, c), field: (x, y, w, h, f) => p.field(x + dx, y + dy, w, h, (a, b) => f(a - dx, b - dy)) });
  const wood = "#b98350", woodL = "#dcab74", woodD = "#84572f";
  const post = (p, x, y, h) => { p.rect(x + 5, y + h - 1, 4, 2, "rgba(40,50,25,.25)"); p.rect(x, y, 6, h, wood); p.rect(x, y, 2, h, woodL); p.rect(x + 5, y, 1, h, woodD); p.rect(x, y, 6, 2, "#f0c894"); };

  // ---------------------------------------------------------
  // THE LAND: the far hills, the ground, the fences, the pond
  // ---------------------------------------------------------
  function drawHills(p, s, season) {
    const snow = s.snow;
    const hill = (base, amp, len, c, seed) => {
      for (let x = 0; x < 860; x++) {
        const y = Math.round(base + Math.sin(x / len + seed) * amp + Math.sin(x / (len * 0.37) + seed * 2) * amp * 0.25);
        p.rect(x, y, 1, 200 - y, c); p.px(x, y, shade(c, 0.14));
        if (hash(x * 1.3 + seed) > 0.6) p.px(x, y + 3 + Math.floor(hash(x) * 24), shade(c, hash(x * 2) > 0.5 ? 0.1 : -0.1));
      }
    };
    const far = snow ? "#cfdde6" : season === "fall" ? "#b4a45e" : "#8dbb7c", near = snow ? "#dde7ee" : season === "fall" ? "#a8a052" : "#7fb268";
    hill(138, 13, 74, shade(far, 0.12), 1.1);
    hill(158, 8, 51, near, 4.2);
    // The wind pump's tower: 4 wooden legs that meet at the top, crossed boards, a tank for the water.
    // (The wheel and its tail turn: garden-scene.js draws them at MILL.)
    const woodDark = "#6f4a2c", woodMid = "#9a6b40", woodLight = "#c08f5c";
    const line = (x1, y1, x2, y2, c) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let k = 0; k <= n; k++) p.px(Math.round(x1 + (x2 - x1) * k / n), Math.round(y1 + (y2 - y1) * k / n), c); };
    for (let y = 98; y < 164; y++) {
      const half = 2 + (y - 98) * 0.17, left = Math.round(MILL.x - half), right = Math.round(MILL.x + half);
      p.rect(left, y, 2, 1, woodLight); p.rect(right - 1, y, 2, 1, woodDark); p.px(Math.round(MILL.x - half * 0.35), y, woodDark);
    }
    for (const [y1, y2] of [[104, 118], [118, 134], [134, 150]]) {
      const a = 2 + (y1 - 98) * 0.17, b = 2 + (y2 - 98) * 0.17;
      line(MILL.x - a, y1, MILL.x + b, y2, woodMid); line(MILL.x + a, y1, MILL.x - b, y2, woodMid);
      p.rect(Math.round(MILL.x - b), y2, Math.round(b * 2), 1, woodLight);
    }
    p.rect(MILL.x - 5, 99, 11, 2, woodLight); p.rect(MILL.x - 5, 101, 11, 1, woodDark);                     // the little platform
    p.rect(MILL.x + 12, 148, 18, 15, "#8f9aa4"); p.rect(MILL.x + 12, 148, 4, 15, "#bcc6ce"); p.rect(MILL.x + 26, 148, 4, 15, "#69737d");   // the water tank
    p.rect(MILL.x + 12, 152, 18, 1, "#69737d"); p.rect(MILL.x + 12, 158, 18, 1, "#69737d"); p.rect(MILL.x + 11, 146, 20, 2, snow ? "#ffffff" : "#a7b1ba");
  }

  // The wind pump's metal wheel: 12 wide blades around a hub. 4 frames = one blade's turn (then it repeats).
  function drawWheel(p, frame) {
    const c = 22;
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
      const dx = x - c + 0.5, dy = y - c + 0.5, r = Math.hypot(dx, dy);
      if (r > 20) continue;
      const turn = (((Math.atan2(dy, dx) / (Math.PI * 2)) * 12 + frame / 4) % 1 + 1) % 1;
      if (r > 6 && r < 20 && turn < 0.62) p.px(x, y, shade("#b9c4cc", (turn < 0.2 ? 0.35 : turn > 0.48 ? -0.25 : 0) + (dy < 0 ? 0.08 : -0.08)));
      if (Math.abs(r - 12) < 0.6) p.px(x, y, "#7f8a94");
    }
    p.ellipse(c, c, 4, 4, "#6d7781"); p.ellipse(c - 1, c - 1, 2, 2, "#dfe6eb");
  }
  // Its tail: a plain metal fin that keeps the wheel facing the wind
  function drawWheelTail(p) {
    p.rect(0, 7, 24, 2, "#7f8a94");
    for (let x = 0; x < 14; x++) { const h = 7 - Math.round(x * 0.22); p.rect(22 + x, 8 - h, 1, h * 2, shade("#c9b58a", x % 5 === 4 ? -0.18 : 0.04)); }
    p.rect(22, 1, 1, 14, "#8d7a52");
  }

  function drawGround(p, s, season) {
    const snow = s.snow;
    mapGrass(p, 0, 186, 760, 214, s.lawn, 9);
    mapMeadow(p, 0, 196, 760, 200, season, 180, 3);
    const dirt = ["#a5845a", "#b5946a", "#c3a377", "#cfb288"];       // worn earth by the barn, the gate and the coop
    p.field(396, 212, 364, 184, (wx, y) => {
      const x = wx - 12;
      const d = Math.min(Math.hypot((x - 649) / 1.5, y - 214), Math.hypot((x - 396) / 1.3, y - 281), Math.hypot((x - 424) / 1.2, (y - 252) * 1.3));
      const n = valueNoise(x, y, 14, 7);
      return d < 14 + n * 24 && !snow ? dirt[Math.min(3, Math.floor(hash(x * 3.1 + y * 5.3) * 1.6 + n * 2.6))] : null;
    });
    const path = (x, y) => {
      const n = valueNoise(x, y, 9, 2) * 4, w = Math.sin(x / 31) * 1.6 + Math.sin(x / 13) * 0.7, v = Math.sin(y / 27) * 2;
      return (Math.abs(y - 230 - w) < 5 + n * 0.5 && x > 70 && x < 372) || (Math.abs(x - 184 - v) < 8 + n * 0.6 && y > 222 && y < 396)
        || (Math.abs(y - 281 - w) < 5 + n * 0.5 && x > 184 && x < 410) || (Math.abs(x - 150) < 13 + n && y > 205 && y < 232) || Math.hypot(x - 361, (y - 262) * 1.6) < 19 + n;
    };
    p.field(0, 204, 430, 196, (x, y) => {
      if (!path(x, y)) return null;
      const edge = !path(x - 2, y) || !path(x + 2, y) || !path(x, y - 2) || !path(x, y + 2);
      const c = snow ? ["#c9c2b4", "#d8d2c6", "#e6e1d8", "#f1eee8"] : ["#c4a273", "#d2b284", "#dcbf93", "#e6cda5"];
      return edge ? shade(c[0], -0.08) : c[Math.min(3, Math.floor(hash(x * 2.7 + y * 4.1) * 2 + valueNoise(x, y, 6, 5) * 2.4))];
    });
    for (let i = 0; i < 140; i++) {
      const x = 70 + Math.floor(hash(i * 3.3) * 330), y = 222 + Math.floor(hash(i * 7.1) * 170);
      if (path(x - 2, y) && path(x + 4, y)) { p.ellipse(x + 1, y + 1, 3, 1, "rgba(60,40,20,.25)"); p.ellipse(x, y, 3, 1, "#e8dcc4"); }
    }
    // the white fence at the back, with flowers
    const picket = (x0, x1, y) => {
      p.rect(x0, y + 1, x1 - x0, 2, "rgba(30,45,20,.22)"); p.rect(x0, y - 15, x1 - x0, 2, "#ddd6c8"); p.rect(x0, y - 7, x1 - x0, 2, "#ddd6c8");
      for (let x = x0; x < x1 - 3; x += 7) { p.rect(x, y - 19, 4, 19, "#fbf8f2"); p.rect(x + 1, y - 20, 2, 1, "#fbf8f2"); p.rect(x + 3, y - 19, 1, 19, "#d6cfc0"); }
    };
    picket(236, 578, 208); picket(732, 760, 208);
    if (!snow) for (let x = 240; x < 760; x += 9) {
      if (x > 568 && x < 736) continue;
      const h = hash(x * 1.9), c = s.plant.flowers[Math.floor(h * s.plant.flowers.length)], y = 198 - Math.floor(h * 5);
      p.rect(x, y, 1, 11, "#4a8238"); p.rect(x - 1, 204, 2, 1, "#5c9a46"); p.rect(x - 1, y - 2, 3, 3, c); p.px(x, y - 1, "#fff3b0");
    }
    for (const [x, r] of [[368, 9], [382, 7], [464, 8], [546, 8], [752, 7]]) drawBush(p, x, 212, r, season, x);
  }

  function drawHouseBack(p, s, season, look) {
    const snow = s.snow;
    for (let i = 0; i < 6; i++) p.rect(20 + i * 2, 200 + i * 2, 222 - i * 4, 2, `rgba(30,45,20,${0.2 - i * 0.03})`);
    drawSiding(p, 28, 92, 204, 102, look.walls, look.siding); wallLight(p, 28, 92, 204, 102);
    p.rect(28, 92, 5, 102, TRIM); p.rect(227, 92, 5, 102, "#e3ddd0");
    drawFoundation(off(p, 0, -26), 28, 204, look.walls);
    drawChimney(off(p, 0, -26), 182);
    drawStyledRoof(p, 130, 26, 94, 84, 118, look.roof, look.roofStyle); eaveShadow(p, 28, 100, 204);
    if (snow) { p.rect(48, 23, 164, 5, "#f4f8fb"); for (let x = 13; x < 246; x += 5) p.rect(x, 89 - Math.floor(hash(x) * 3), 5, 5, "#f4f8fb"); }
    if (look.level >= 2) drawYardDormer(p, { x: look.level >= 5 ? 112 : 50, y: 34, w: 46, h: 48 }, look, snow);
    drawHouseWindow(p, 46, 122, 46, 40, look.door); drawFlowerBox(p, 41, 169, 56, season);
    drawHouseWindow(p, 198, 128, 24, 32); drawAwning(p, 193, 116, 34, look.door); drawFlowerBox(p, 194, 167, 32, season);
    // the back door with its big glass, and the lantern
    for (let i = 0; i < 10; i++) p.rect(108, 117 + i, 84, 1, `rgba(40,20,50,${0.26 - i * 0.025})`);
    p.rect(131, 126, 42, 70, shade(TRIM, -0.4)); p.rect(132, 127, 40, 69, TRIM); p.rect(136, 131, 32, 65, look.door); p.rect(136, 131, 32, 1, shade(look.door, 0.25));
    p.rect(141, 136, 22, 32, shade(look.door, -0.3)); p.rect(142, 137, 20, 30, glassColor()); p.rect(142, 137, 20, 10, glassColor(true));
    p.rect(151, 137, 2, 30, look.door); p.rect(142, 151, 20, 2, look.door); addLight(140, 135, 24, 34);
    p.rect(141, 173, 22, 17, shade(look.door, -0.15)); p.rect(142, 174, 20, 15, shade(look.door, 0.06)); p.rect(164, 168, 2, 4, "#ffd35a");
    drawWallLantern(p, 119, 142);
    // a little gable over the door, on white posts, and the wooden porch
    for (const x of [106, 190]) { p.rect(x, 114, 7, 84, TRIM); p.rect(x, 114, 2, 84, "#ffffff"); p.rect(x + 5, 114, 2, 84, TRIM_DARK); }
    drawGable(p, 151, 92, 110, 44, look, snow); p.rect(103, 110, 97, 6, TRIM); p.rect(103, 115, 97, 1, TRIM_DARK);
    drawBasket(p, 121, 116, season); drawBasket(p, 182, 116, season);
    p.rect(100, 196, 102, 10, "#b98a5a"); for (let x = 100; x < 202; x += 9) p.rect(x, 196, 1, 10, "#8a5f3a");
    p.rect(100, 196, 102, 1, "#dcb483"); p.rect(100, 205, 102, 3, "#7d5534");
    p.rect(132, 208, 38, 5, "#c9995f"); p.rect(132, 208, 38, 1, "#e3bd88"); p.rect(128, 213, 46, 5, "#b98a5a"); p.rect(128, 213, 46, 1, "#dcb483"); p.rect(128, 218, 46, 2, "rgba(40,30,15,.3)");
    if (look.level >= 5) {                                                   // a mansion: the library tower
      const before = drawingLights.length; drawYardTower(off(p, -84, -11), YARD_HOUSE_PARTS.tower, look, snow, season);
      for (const l of drawingLights.slice(before)) { l.x -= 84; l.y -= 11; }
    }
    if (look.level >= 2 && look.level < 5) drawClimber(off(p, 0, -28), 30, 118, 5, season, 2); drawClimber(off(p, 0, -28), 229, 140, 4, season, 5);
    for (const [x, r] of [[42, 8], [60, 7], [78, 9], [94, 6], [210, 8], [226, 7]]) drawBush(p, x, 206, r, season, x * 0.13);
  }

  // ---- Trees: the trunks stay in the land picture, the crowns are separate pictures (they move in the wind)
  function drawTrunks(p) {
    const trunk = (x, top, ground, w, r) => {
      p.ellipse(x + 6, ground, r, 5, "rgba(30,40,20,.26)");
      for (let y = top; y < ground; y++) { const h = w + Math.max(0, Math.round((y - ground + 10) * 0.6)); p.rect(x - h, y, h * 2, 1, "#6d4c33"); p.rect(x - h, y, 2, 1, "#8a6344"); p.rect(x + h - 3, y, 3, 1, "#4f3524"); if (y % 5 === 0) p.rect(x - w + 2 + Math.floor(hash(y) * w), y, 1, 4, "#553a27"); }
    };
    trunk(304, 130, 216, 7, 46); trunk(428, 160, 218, 4, 26); trunk(500, 160, 218, 4, 26);
    for (const [x, c] of [[244, "#f4d27a"], [262, "#8fc3d8"]]) {           // two beehives
      p.ellipse(x + 7, 221, 9, 2, "rgba(30,40,20,.3)");
      for (let k = 0; k < 3; k++) { p.rect(x, 200 + k * 6, 14, 6, shade(c, k % 2 ? -0.06 : 0.06)); p.rect(x, 205 + k * 6, 14, 1, shade(c, -0.3)); p.rect(x + 11, 200 + k * 6, 3, 6, shade(c, -0.14)); }
      p.rect(x - 1, 197, 16, 3, "#f4f1ea"); p.rect(x + 4, 214, 6, 2, "#4a3020"); p.rect(x + 1, 218, 2, 3, woodD); p.rect(x + 11, 218, 2, 3, woodD);
    }
  }
  // each crown: 130 x 120, the trunk's middle at x 65
  const crown = {
    oak(p, s) {
      const leaf = s.leaf(1), lobes = [[65, 26, 20], [65, 46, 28], [37, 56, 23], [93, 56, 24], [20, 74, 17], [112, 74, 17], [50, 78, 21], [84, 80, 21], [67, 68, 25]];
      drawCanopy(p, lobes, leaf, 5); drawCanopy(p, [[50, 40, 13], [84, 38, 13], [32, 60, 11], [102, 62, 11], [67, 54, 14]], shade(leaf, 0.07), 9);
      if (s.snow) for (const [x, y, r] of lobes.slice(0, 6)) p.ellipse(x - 2, y - r + 4, r - 5, 3, "#f4f8fb");
    },
    // An apple tree, with fruit or already picked today
    apple(p, s, fruit) {
      const leaf = s.seasonId === "spring" ? "#f3b3c6" : s.leaf(0), lobes = [[65, 44, 15], [49, 56, 15], [81, 56, 15], [57, 68, 14], [74, 68, 14], [65, 58, 17]];
      drawCanopy(p, lobes, leaf, 8);
      if (s.snow) for (const [x, y, r] of lobes.slice(0, 3)) p.ellipse(x, y - r + 4, r - 4, 2, "#f4f8fb");
      if (fruit) for (const [x, y] of [[48, 52], [60, 42], [74, 50], [85, 60], [56, 66], [69, 70], [43, 63]]) { p.ellipse(x, y, 2, 2, "#d8343c"); p.px(x - 1, y - 1, "#ff9a94"); }
    },
  };

  function drawBarn(p, s, season) {
    const red = "#b8432f", bx = 470, bw = 136, cx = 538, snow = s.snow;
    p.ellipse(cx + 6, 213, 78, 5, "rgba(30,40,20,.28)");
    for (let x = 0; x < 30; x++) {                                          // the silo behind it, round
      const t = x / 30, c = shade("#e6ddc9", 0.12 - Math.abs(t - 0.3) * 0.55);
      p.rect(440 + x, 92, 1, 116, c); for (let y = 100; y < 206; y += 12) p.px(440 + x, y, shade(c, -0.2));
      const h = Math.round(Math.sqrt(1 - (t * 2 - 1) ** 2) * 15); p.rect(440 + x, 92 - h, 1, h, shade("#8f9aa5", 0.2 - Math.abs(t - 0.3) * 0.8));
    }
    p.rect(440, 92, 30, 2, "#6d747b"); for (let y = 100; y < 206; y += 5) p.rect(448, y, 6, 1, "#8d99a5"); p.rect(447, 98, 1, 110, "#8d99a5"); p.rect(454, 98, 1, 110, "#8d99a5");
    const half = (y) => (y < 72 ? Math.round(8 + (y - 44) * 1.36) : y < 112 ? Math.round(46 + (y - 72) * 0.56) : 68);   // the gambrel front
    for (let y = 44; y < 208; y++) { const h = half(y); for (let x = cx - h; x < cx + h; x++) { const k = (((x - bx) % 8) + 8) % 8, b = k === 0 ? -0.24 : k === 1 ? 0.1 : (hash(Math.floor((x - bx) / 8) * 3.7 + 9) - 0.5) * 0.1; p.px(x, y, shade(red, b - ((x - cx) / h) * 0.07)); } }
    for (let y = 38; y < 116; y++) {                                         // the roof's thick edge and its white board
      const h = y < 44 ? 8 - (44 - y) * 1.36 : half(y); if (h < 0) continue;
      for (const d of [-1, 1]) { const x = Math.round(cx + d * h); p.rect(d < 0 ? x + 1 : x - 4, y, 3, 1, TRIM); p.rect(d < 0 ? x - 8 : x, y, 9, 1, snow && y < 108 && hash(y) > 0.15 ? "#f4f8fb" : shade("#5c4a4a", (y % 4 === 3 ? -0.2 : 0.1) + (d < 0 ? 0.08 : -0.06))); }
    }
    p.rect(cx - 9, 36, 18, 4, snow ? "#f4f8fb" : "#6d5858");
    for (let i = 0; i < 6; i++) p.rect(bx, 118 + i, bw, 1, `rgba(40,20,50,${0.22 - i * 0.035})`);
    p.rect(bx, 114, bw, 4, TRIM); p.rect(bx, 117, bw, 1, TRIM_DARK); p.rect(bx, 114, 4, 94, TRIM); p.rect(bx + bw - 4, 114, 4, 94, "#e3ddd0");
    p.rect(cx - 17, 72, 34, 36, TRIM); p.rect(cx - 14, 75, 28, 31, lightsOn() ? "#a8662e" : "#3a241a"); addLight(cx - 14, 75, 28, 28);   // the hayloft
    for (let x = -14; x < 14; x++) { const h = 9 + Math.round(valueNoise(x + 50, 3, 6) * 8); p.rect(cx + x, 106 - h, 1, h, hash(x * 3 + 60) > 0.5 ? "#e8c95f" : "#d9b548"); if (hash(x * 7 + 110) > 0.6) p.px(cx + x, 105 - h, "#fff0a0"); if (hash(x * 5 + 80) > 0.7) p.rect(cx + x, 106, 1, 4, "#d9b548"); }
    p.rect(cx - 1, 62, 3, 10, "#6d4c33"); p.rect(cx - 7, 61, 14, 2, "#6d4c33");
    p.rect(cx - 31, 144, 62, 64, TRIM);                                     // the big doors
    for (const x of [cx - 28, cx + 1]) {
      p.rect(x, 148, 27, 60, shade(red, -0.06)); for (let i = 0; i < 27; i += 6) p.rect(x + i, 148, 1, 60, shade(red, -0.28));
      for (let i = 0; i < 26; i++) for (const y of [151, 180]) { p.rect(x + Math.round(i * 24 / 26), y + i, 3, 1, TRIM); p.rect(x + 24 - Math.round(i * 24 / 26), y + i, 3, 1, TRIM); }
      for (const y of [148, 177, 205]) p.rect(x, y, 27, 3, TRIM); p.rect(x, 148, 3, 60, TRIM); p.rect(x + 24, 148, 3, 60, TRIM_DARK);
    }
    p.rect(cx - 1, 148, 2, 60, "#4a1c14"); p.rect(cx - 5, 170, 2, 6, IRON); p.rect(cx + 4, 170, 2, 6, IRON);
    for (const x of [bx + 12, bx + bw - 30]) { drawHouseWindow(p, x, 150, 18, 20); drawFlowerBox(p, x - 3, 175, 24, season); }
    drawWallLantern(p, cx - 4, 123);
    p.rect(cx, 22, 1, 15, IRON); p.rect(cx - 6, 29, 13, 1, IRON); p.ellipse(cx - 1, 25, 5, 3, IRON); p.rect(cx + 2, 18, 3, 7, IRON); p.rect(cx + 2, 16, 4, 3, IRON); p.rect(cx + 6, 17, 2, 1, IRON); p.rect(cx + 2, 14, 1, 2, "#c8433a"); p.rect(cx + 4, 14, 1, 2, "#c8433a"); p.ellipse(cx - 7, 20, 2, 4, IRON); p.ellipse(cx - 5, 18, 2, 2, IRON);   // the rooster
    for (const [x, y] of [[624, 214], [614, 202]]) {                          // hay bales
      p.ellipse(x + 1, y + 1, 11, 3, "rgba(30,40,20,.25)"); p.rect(x - 9, y - 12, 19, 12, "#dcb94f"); p.rect(x - 9, y - 12, 19, 2, "#f3dc85"); p.rect(x - 9, y - 1, 19, 1, "#a98532");
      for (let i = 0; i < 14; i++) p.px(x - 8 + Math.floor(hash(x + i) * 17), y - 10 + Math.floor(hash(x * 2 + i) * 9), i % 2 ? "#f6e499" : "#b8943c"); p.rect(x - 4, y - 12, 1, 12, "#b5603a"); p.rect(x + 4, y - 12, 1, 12, "#b5603a");
    }
    p.ellipse(460, 215, 7, 2, "rgba(30,40,20,.3)"); p.rect(454, 200, 12, 14, "#b8c1ca"); p.rect(456, 200, 3, 14, "#e4eaef"); p.rect(463, 200, 3, 14, "#8b95a0"); p.rect(457, 195, 6, 5, "#b8c1ca"); p.rect(455, 194, 10, 2, "#dfe5ea");   // a milk can
  }

  function drawPasture(p, s) {
    const snow = s.snow, D = 12, real = p;
    const px = 655, py = 340;                                               // the pond, in the middle of the place
    p.ellipse(px, py + 1, 80, 27, snow ? "#dfe9ef" : "#6d9a4c");
    for (let a = 0; a < 62; a++) { const t = (a / 62) * Math.PI * 2, x = px + Math.round(Math.cos(t) * 74), y = py + Math.round(Math.sin(t) * 23); p.ellipse(x, y + 1, 4, 2, "rgba(40,40,30,.35)"); p.ellipse(x, y, 3 + (a % 3 === 0), 2, a % 3 ? "#bdb6a9" : "#a39b8d"); p.px(x - 2, y - 1, "#e2ddd3"); }
    const water = snow ? "#b9d6e6" : "#4a8fc4"; p.ellipse(px, py, 70, 20, shade(water, -0.16)); p.ellipse(px, py + 2, 67, 17, water); p.ellipse(px - 10, py - 3, 44, 9, shade(water, 0.12)); p.ellipse(px - 16, py - 6, 24, 4, shade(water, 0.24));
    if (!snow) { for (const [x, y, f] of [[604, 344, 1], [615, 350, 0], [704, 346, 1]]) { p.ellipse(x, y, 7, 3, "#3f7d32"); p.ellipse(x - 1, y - 1, 6, 2, "#5c9a46"); if (f) { p.rect(x - 2, y - 4, 4, 3, "#ff9ec4"); p.px(x - 1, y - 5, "#ffffff"); p.px(x, y - 3, "#ffe08a"); } } }
    for (const x of [584, 587, 591, 720, 724, 727]) { const h = 18 + Math.floor(hash(x) * 12); p.rect(x, 356 - h, 1, h, "#5a7f36"); p.rect(x, 352 - h, 2, 6, "#8a5a33"); }
    for (let y = 300; y < 334; y++) { p.rect(635, y, 28, 1, y % 5 === 4 ? "#8a5f3a" : shade("#c9995f", (hash(Math.floor(y / 5)) - 0.5) * 0.14)); p.px(635, y, "#e3bd88"); p.px(662, y, "#7d5534"); }   // the little pier
    p.rect(635, 334, 28, 3, "#7d5534"); for (const x of [634, 660]) for (const y of [312, 331]) { p.rect(x, y - 5, 4, 11, "#9a6a3e"); p.rect(x, y - 5, 4, 1, "#e3bd88"); }
    p.ellipse(524, 368, 26, 7, snow ? "#d3dde4" : "#8a6846"); p.ellipse(524, 369, 22, 5, snow ? "#c3d3dd" : "#70502f"); p.ellipse(519, 367, 10, 2, snow ? "#dfe9ef" : "#8f7152");   // the pig's mud
    p = off(real, D, 0);
    for (const [a, b] of [[214, 262], [302, 396]]) {                          // the fence on the left, with an open gate
      for (const x of [379, 384]) { p.rect(x, a, 2, b - a, woodL); p.rect(x + 2, a, 1, b - a, woodD); }
      for (let y = a - 8; y < b - 8; y += 18) post(p, 379, y, 18);
    }
    for (const y of [248, 294]) post(p, 378, y, 24);
    for (let i = 0; i < 26; i++) { const y = 256 - Math.round(i * 0.35); p.rect(385 + i, y, 1, 3, wood); p.px(385 + i, y, woodL); p.rect(385 + i, y + 9, 1, 3, wood); p.px(385 + i, y + 9, woodL); } p.rect(409, 243, 4, 21, wood); p.rect(409, 243, 1, 21, woodL);
  }

  // In front of everything: tall grass and flowers on the left, the pasture's rail on the right
  function drawFront(p, s, season) {
      const leaf = s.plant.leaf, fl = s.plant.flowers;
      for (let x = 2; x < 394; x += 5) { const h = 6 + Math.floor(hash(x) * 9); for (let i = 0; i < h; i++) p.rect(x + Math.round(Math.sin(i / 4 + x) * 1.2), 39 - i, hash(x * 3) > 0.5 ? 2 : 1, 1, shade(leaf, (i / h) * 0.35 - 0.1)); }
      for (let x = 8; x < 384; x += 24 + Math.floor(hash(x) * 70)) drawBush(p, x, 42, 6 + Math.floor(hash(x * 2) * 4), season, x);
      if (fl.length) for (let x = 14; x < 390; x += 19 + Math.floor(hash(x) * 14)) { const c = fl[Math.floor(hash(x) * fl.length)], y = 22 + Math.floor(hash(x * 2) * 9); p.rect(x, y, 1, 20, shade(leaf, 0.05)); p.rect(x - 2, y - 1, 5, 3, c); p.rect(x - 1, y - 2, 3, 5, c); p.px(x, y, "#ffd35a"); }
      for (const y of [16, 26]) { p.rect(392, y, 368, 4, wood); p.rect(392, y, 368, 1, s.snow ? "#f4f8fb" : woodL); p.rect(392, y + 3, 368, 1, woodD); }
      for (let x = 390; x < 760; x += 37) { p.rect(x, 9, 7, 31, wood); p.rect(x, 9, 2, 31, woodL); p.rect(x + 6, 9, 1, 31, woodD); p.rect(x, 9, 7, 2, s.snow ? "#ffffff" : "#f0c894"); }
      for (let x = 398; x < 760; x += 9) { const h = 3 + Math.floor(hash(x) * 7); p.rect(x, 40 - h, 1, h, s.season.tufts[0]); p.rect(x + 2, 40 - h + 2, 1, h, s.season.tufts[1]); }
  }

  // ---------------------------------------------------------
  // BEDS (72 x 32 in the world) and patches that are still wild
  // ---------------------------------------------------------
  function drawBed(p, wet, rich) {
    const a = wet ? "#5a3722" : "#8a5a38";
    p.rect(6, 58, 136, 5, "rgba(30,40,20,.3)");
    p.field(6, 6, 132, 46, (x, y) => {                              // soft rows of soil
      const r = (y - 6) % 16, n = (hash(x * 1.9 + y * 3.7) - 0.5) * 0.18, t = r < 3 ? 0.2 : r < 8 ? 0.06 : r < 12 ? -0.1 : -0.24;
      if (rich && hash(x * 5.1 + y * 9.7) > 0.965) return "#f0cf6a";
      return shade(a, t + n);
    });
    const board = (x, y, w, h) => { p.rect(x, y, w, h, wood); p.rect(x, y, w, 2, woodL); p.rect(x, y + h - 2, w, 2, woodD); for (let i = 0; i < w / 14; i++) p.rect(x + 4 + Math.floor(hash(i + x + y) * (w - 12)), y + 3 + Math.floor(hash(i * 3 + y) * (h - 6)), 7, 1, shade(wood, -0.16)); };
    board(2, 0, 140, 7); p.rect(2, 0, 6, 58, wood); p.rect(2, 0, 2, 58, woodL); p.rect(136, 0, 6, 58, shade(wood, -0.1)); p.rect(141, 0, 1, 58, woodD); p.rect(8, 7, 128, 3, "rgba(30,15,10,.35)"); board(2, 50, 140, 11);
    for (const x of [1, 134]) for (const y of [0, 48]) { p.rect(x, y, 9, 13, shade(wood, 0.1)); p.rect(x, y, 9, 2, "#f0c894"); p.rect(x + 7, y, 2, 13, woodD); p.rect(x + 3, y + 5, 2, 1, "#6d747b"); }
  }
  function drawWild(p, id) {
    const snow = id === "winter", grass = { spring: "#78b04c", summer: "#6a9a42", fall: "#a39a45", winter: "#a9b48f" }[id];                           // not yours yet: a wild patch
    p.ellipse(72, 54, 66, 20, snow ? "#f2f6f9" : "rgba(70,90,35,.3)");
    for (let i = 0; i < 190; i++) {
      const x = 10 + Math.floor(hash(i * 3.7) * 124), y = 34 + Math.floor(hash(i * 6.1) * 40), h = 6 + Math.floor(hash(i) * 13);
      if (((x - 72) / 64) ** 2 + ((y - 54) / 21) ** 2 > 1) continue;
      for (let k = 0; k < h; k++) p.rect(x + Math.round(Math.sin(k / 6 + i) * 2), y - k, 2, 1, shade(grass, (k / h) * 0.35 - 0.2 + (hash(i * 2) - 0.5) * 0.2));
    }
    for (const [x, y, r] of [[36, 64, 9], [50, 68, 6], [112, 60, 8]]) { p.ellipse(x + 2, y + 3, r + 1, Math.round(r * 0.6), "rgba(40,40,30,.3)"); p.ellipse(x, y, r, Math.round(r * 0.7), "#9d978c"); p.ellipse(x - 2, y - 2, Math.round(r * 0.6), Math.round(r * 0.35), snow ? "#ffffff" : "#c9c3b8"); }
    p.rect(72, 46, 22, 20, "#7a5738"); p.rect(72, 46, 5, 20, "#96704c"); p.ellipse(83, 46, 11, 5, "#c9a06a"); p.ellipse(83, 46, 7, 3, snow ? "#ffffff" : "#b58a55"); p.ellipse(83, 46, 3, 1, "#8a6238");
    if (!snow) for (const [x, y, c] of [[24, 44, "#ffd93d"], [60, 38, "#ffffff"], [124, 48, "#ff7eb6"], [104, 40, "#ffd93d"]]) { p.rect(x - 2, y, 5, 2, c); p.rect(x - 1, y - 1, 3, 4, c); }
  }

  // ---------------------------------------------------------
  // PLANTS: one plant, 3 ages (1 = just planted, 2 = growing, 3 = ready). Its feet are at 24,68 of 48 x 72
  // ---------------------------------------------------------
  const L = "#4f9a3d";
  const leafBlob = (p, x, y, rx, ry, c) => { p.ellipse(x + 1, y + 1, rx, ry, shade(c, -0.3)); p.ellipse(x, y, rx, ry, c); p.ellipse(x - Math.ceil(rx * 0.3), y - Math.ceil(ry * 0.3), Math.max(1, Math.round(rx * 0.5)), Math.max(1, Math.round(ry * 0.5)), shade(c, 0.22)); };
  const blade = (p, x, y, h, lean, c, w = 2) => { for (let i = 0; i < h; i++) p.rect(Math.round(x + lean * (i / h) ** 2), Math.round(y - i), w, 1, shade(c, (i / h) * 0.3 - 0.12)); };
  const sprout = (p, c = L) => { blade(p, 23, 67, 9, 0, c); leafBlob(p, 18, 58, 5, 3, c); leafBlob(p, 29, 56, 5, 3, shade(c, 0.1)); };
  const plant = {
    carrots(p, s) {
      if (s === 1) return sprout(p);
      const h = s === 2 ? 22 : 30, n = s === 2 ? 5 : 8;
      for (let i = 0; i < n; i++) {
        const l = (i - (n - 1) / 2) * 5, hh = h - Math.abs(l) * 0.5;
        blade(p, 23, 64, hh, l, shade(L, (hash(i) - 0.5) * 0.2));
        for (let k = 0.35; k < 1; k += 0.16) { const x = Math.round(23 + l * k * k), y = Math.round(64 - hh * k); p.rect(x - 3, y, 3, 1, shade(L, 0.16)); p.rect(x + 2, y - 1, 3, 1, shade(L, 0.05)); p.px(x - 4, y - 1, shade(L, 0.25)); }
      }
      if (s === 3) { p.rect(16, 62, 15, 7, "#f08a2c"); p.rect(17, 60, 13, 2, "#f79a42"); p.rect(17, 62, 4, 5, "#ffb768"); p.rect(27, 62, 4, 7, "#d5701c"); p.rect(19, 66, 8, 1, "#c9641a"); }
    },
    wheat(p, s) {
      const c = s === 3 ? "#dba63a" : "#7fae47";
      if (s === 1) { for (const x of [17, 22, 27, 31]) blade(p, x, 67, 12, (x - 24) * 0.3, c, 1); return; }
      const h = s === 2 ? 30 : 42;
      for (let i = 0; i < 7; i++) {
        const x = 11 + i * 4, l = (i - 3) * 1.6, hh = h - (i % 2) * 5, tx = Math.round(x + l), ty = 67 - hh;
        blade(p, x, 67, hh, l, c, 1); blade(p, x + 1, 67, Math.round(hh * 0.5), l - 5, shade(c, -0.1), 1);
        for (let k = 0; k < (s === 3 ? 6 : 3); k++) { const g = s === 3 ? "#f3c95a" : "#a9c96a"; p.rect(tx - 2, ty + k * 2, 2, 2, shade(g, 0.1)); p.rect(tx + 1, ty + k * 2 + 1, 2, 2, shade(g, -0.14)); p.rect(tx, ty + k * 2, 1, 2, g); }
        if (s === 3) { p.px(tx - 2, ty - 3, "#f6dc8a"); p.px(tx + 2, ty - 3, "#f6dc8a"); p.rect(tx, ty - 4, 1, 4, "#f6dc8a"); }
      }
    },
    strawberries(p, s) {
      if (s === 1) return sprout(p, "#58a045");
      const r = s === 2 ? 8 : 10;
      for (const [x, y] of [[14, 56], [33, 56], [24, 50], [17, 63], [31, 64]]) leafBlob(p, x, y, r - 1, Math.round(r * 0.6), shade("#4c9a40", (hash(x) - 0.5) * 0.2));
      for (const [x, y] of s === 2 ? [[14, 50], [30, 48], [36, 60]] : [[38, 48]]) { p.rect(x - 3, y - 1, 7, 3, "#ffffff"); p.rect(x - 1, y - 3, 3, 7, "#ffffff"); p.rect(x - 1, y - 1, 3, 3, "#ffd35a"); }
      if (s === 3) for (const [x, y] of [[10, 60], [23, 58], [37, 61], [17, 48], [29, 66]]) { p.ellipse(x, y, 5, 4, "#e23b45"); p.ellipse(x, y + 3, 3, 3, "#d22f3c"); p.ellipse(x - 2, y - 1, 2, 1, "#ff8a8f"); for (const [a, b] of [[-2, 2], [1, 0], [2, 3], [0, 5]]) p.px(x + a, y + b, "#ffe08a"); p.rect(x - 3, y - 5, 6, 2, "#3f8a35"); p.px(x, y - 6, "#3f8a35"); }
    },
    sunflowers(p, s) {
      if (s === 1) return sprout(p);
      const h = s === 2 ? 34 : 50, y = 67 - h;
      blade(p, 23, 67, h, 0, "#5a9a3f", 3); leafBlob(p, 15, 52, 7, 3, L); leafBlob(p, 33, 46, 7, 3, shade(L, 0.1)); if (s === 3) leafBlob(p, 15, 38, 6, 3, L);
      if (s === 2) { p.ellipse(24, y, 6, 6, "#5a9a3f"); p.ellipse(24, y, 3, 3, "#f2c230"); return; }
      fineSunflower(p, 24, y, 15, "#ffc62e", 0.2);   // sprites-fine.js
    },
    pumpkins(p, s) {
      if (s === 1) return sprout(p, "#5b9a42");
      for (const [x, y, r] of [[9, 58, 7], [38, 60, 7], [14, 65, 6], [34, 50, 6]]) leafBlob(p, x, y, r, Math.round(r * 0.65), "#4f8f3c");
      blade(p, 24, 62, 10, 8, "#5d7d33");
      if (s === 2) { for (const [x, y] of [[22, 54], [33, 63]]) { p.ellipse(x, y, 5, 4, "#f7b52e"); p.ellipse(x, y, 2, 2, "#fff0a0"); } return; }
      p.ellipse(24, 58, 16, 11, "#c9621a");
      for (const [x, r, c] of [[12, 6, "#d9701e"], [36, 6, "#cf671b"], [18, 7, "#ea8529"], [30, 7, "#e27a22"], [24, 7, "#f59a3c"]]) p.ellipse(x, 58, r, 11, c);
      p.ellipse(19, 53, 3, 5, "#ffbf7a"); p.rect(22, 43, 5, 6, "#5d7d33"); p.rect(25, 41, 5, 3, "#6f9340");
    },
  };

  // ---------------------------------------------------------
  // ICONS for the bag, the Market, the Kitchen... (40 x 40: ui-pixel.js iconPicture)
  // ---------------------------------------------------------
  const ICONS = {
    carrots: (p) => {                                     // one plump carrot, leaning, with a feathery top
      for (const [l, h] of [[-9, 11], [-4, 13], [2, 13], [8, 9]]) { blade(p, 26, 13, h, l, L, 3); for (const k of [0.45, 0.7, 0.95]) p.ellipse(Math.round(27 + l * k * k), Math.round(13 - h * k), 3, 1, shade(L, k * 0.35 - 0.1)); }
      for (let y = 9; y < 40; y++) for (let x = 2; x < 38; x++) {
        const along = ((x - 27) * -0.55 + (y - 13) * 0.835), side = (x - 27) * 0.835 + (y - 13) * 0.55, half = along < 0 ? 7 - along * along * 0.6 : 8 * (1 - (along / 29) ** 1.8);
        if (along < -2 || along > 28 || Math.abs(side) > half) continue;
        const ring = Math.round(along) % 7 === 4 && side > -half * 0.2 && side < half * 0.7;
        p.px(x, y, ring ? "#c9641a" : side < -half * 0.45 ? "#ffb768" : side > half * 0.55 ? "#d96f1c" : "#f08a2c");
      }
    },
    wheat: (p) => {                                       // three fat ears tied with a ribbon
      for (const [x, l, top] of [[15, -8, 12], [24, 8, 12], [19, 0, 6]]) {
        const t = x + l; blade(p, x, 39, 39 - top, l, "#c8922e", 2); p.rect(t, top - 5, 2, 5, "#f6dc8a");
        for (let k = 0; k < 4; k++) { const y = top + k * 5; p.ellipse(t - 2, y + 1, 2, 2, "#f7d066"); p.ellipse(t + 3, y + 1, 2, 2, "#dca235"); p.px(t - 3, y, "#fff3c0"); p.rect(t - 3, y + 4, 8, 1, "#a8741f"); }
      }
      p.rect(13, 30, 15, 4, "#c8433a"); p.rect(13, 30, 15, 1, "#f08a80"); p.rect(19, 29, 3, 6, "#8f2a24");
    },
    strawberries: (p) => { p.ellipse(20, 20, 12, 10, "#e23b45"); p.ellipse(20, 27, 8, 8, "#dc3540"); p.ellipse(15, 17, 4, 4, "#ff8a8f"); for (const [x, y] of [[18, 24], [25, 20], [22, 30], [14, 24], [26, 27], [20, 16]]) p.rect(x, y, 2, 2, "#ffe08a"); for (const l of [-8, -3, 3, 8]) leafBlob(p, 20 + l, 10, 4, 3, L); p.rect(19, 4, 3, 6, "#3f8a35"); },
    sunflowers: (p) => {                                  // pointed petals in two rings, a seedy heart, a stem (sprites-fine.js)
      p.rect(19, 28, 4, 12, "#4f8a3c"); p.rect(19, 28, 1, 12, "#84bc62"); leafBlob(p, 11, 35, 7, 3, L); leafBlob(p, 30, 36, 7, 3, shade(L, 0.1)); p.rect(5, 35, 13, 1, "#3f7a30"); p.rect(24, 36, 12, 1, "#3f7a30");
      fineSunflower(p, 20, 17, 16.5, "#ffc62e");
    },
    pumpkins: (p) => { for (const [x, r, c] of [[8, 6, "#d9701e"], [32, 6, "#cf671b"], [14, 7, "#ea8529"], [26, 7, "#e27a22"], [20, 7, "#f59a3c"]]) p.ellipse(x, 23, r, 12, c); p.ellipse(15, 18, 3, 5, "#ffbf7a"); p.rect(18, 6, 5, 7, "#5d7d33"); },
    apples: (p) => { p.ellipse(14, 22, 10, 12, "#d8343c"); p.ellipse(26, 22, 10, 12, "#c92c36"); p.ellipse(20, 23, 10, 12, "#dc3a42"); p.ellipse(13, 17, 3, 4, "#ff9a94"); p.rect(19, 5, 3, 8, "#6d4c33"); leafBlob(p, 27, 7, 5, 3, L); },
    eggs: (p) => { p.ellipse(20, 21, 10, 13, "#fff1da"); p.ellipse(17, 16, 4, 6, "#ffffff"); p.ellipse(23, 29, 6, 3, "#ead3ae"); },
    milk: (p) => { p.rect(12, 12, 16, 24, "#f7fbff"); p.rect(15, 5, 10, 8, "#f7fbff"); p.rect(13, 3, 14, 4, "#5aa0d8"); p.rect(25, 13, 3, 23, "#cfdcea"); p.rect(12, 20, 16, 9, "#5aa0d8"); p.ellipse(20, 24, 4, 3, "#ffffff"); },
    fertilizer: (p) => { p.ellipse(20, 27, 14, 10, "#b98350"); p.rect(12, 9, 16, 11, "#b98350"); p.rect(10, 14, 20, 3, "#e7c26b"); p.ellipse(16, 25, 6, 6, "#d19d68"); leafBlob(p, 17, 27, 4, 3, L); leafBlob(p, 24, 25, 4, 3, L); p.rect(20, 27, 2, 7, L); },
  };
  for (const name in ICONS) { ICONS[name].size = 40; PIXEL_ICONS_32[name] = ICONS[name]; }

  // ---------------------------------------------------------
  // ANIMALS: a and b = the walk, eat = head down, blink
  // ---------------------------------------------------------
  const shadow = (p, x, y, r) => p.ellipse(x, y, r, 3, "rgba(30,40,20,.26)");
  const fur = (p, x, y, rx, ry, c) => { p.ellipse(x, y, rx, ry, shade(c, -0.13)); p.ellipse(x - 1, y - 2, rx - 1, ry - 2, c); p.ellipse(x - Math.round(rx * 0.2), y - Math.round(ry * 0.45), Math.round(rx * 0.6), Math.max(1, Math.round(ry * 0.35)), shade(c, 0.14)); };
  const animal = (w, h, draw) => {
    const o = { w: w / 2, h: h / 2 };
    for (const [k, st, eat] of [["a", 0, 0], ["b", 1, 0], ["eat", 0, 1], ["blink", 0, 2]]) o[k] = makePicture(w, h, (p) => { draw(p, st, eat === 1, eat === 2); p.outline(-0.62); p.under(() => shadow(p, Math.round(w / 2), h - 4, Math.round(w * 0.4))); });
    return o;
  };
  const hen = (c, tail) => animal(48, 46, (p, st, eat, bl) => {
    const hx = eat ? 36 : 31, hy = eat ? 33 : 13;
    for (const [x, d] of [[17, st ? 3 : 0], [23, st ? -3 : 0]]) { p.rect(x + d, 33, 2, 8, "#e08a1e"); p.rect(x + d - 1, 40, 5, 1, "#e08a1e"); }
    for (let i = 0; i < 4; i++) p.ellipse(7 + i, 20 - i * 3 + 3, 4, 5, shade(tail, i * 0.08));
    fur(p, 19, 25, 13, 10, c); if (eat) p.ellipse(29, 28, 6, 6, c); else p.ellipse(28, 20, 6, 8, c);
    fur(p, hx, hy, 6, 6, c); p.ellipse(17, 26, 8, 5, shade(c, -0.1)); p.ellipse(15, 25, 6, 3, shade(c, 0.08)); for (const x of [11, 16, 21]) p.rect(x, 29, 4, 1, shade(c, -0.25));
    p.rect(hx - 3, hy - 9, 3, 4, "#e0413e"); p.rect(hx, hy - 10, 3, 5, "#e0413e"); p.rect(hx + 3, hy - 8, 2, 3, "#e0413e"); p.rect(hx + 5, hy, 5, 2, "#f3a52c"); p.rect(hx + 5, hy + 2, 3, 1, "#d8861c"); p.rect(hx + 3, hy + 3, 3, 4, "#e0413e");
    if (bl) p.rect(hx + 1, hy - 1, 3, 1, "#5a3a2a"); else { p.rect(hx + 1, hy - 2, 2, 3, "#2a1c16"); p.px(hx + 1, hy - 2, "#ffffff"); }
  });
  const makePig = () => animal(84, 58, (p, st, eat, bl) => {
    const c = "#f3a7b3", hx = eat ? 63 : 61, hy = eat ? 35 : 25;
    for (const [x, d] of [[18, st ? 3 : 0], [27, st ? -3 : 0], [45, st ? 3 : 0], [54, st ? -3 : 0]]) { p.rect(x + d, 40, 7, 12, shade(c, -0.14)); p.rect(x + d, 50, 7, 3, "#8f5560"); }
    for (const [a, b] of [[4, 24], [2, 22], [3, 19], [6, 19], [7, 22]]) p.rect(a, b, 3, 3, shade(c, -0.1));
    fur(p, 34, 30, 27, 16, c); p.ellipse(34, 42, 20, 4, shade(c, -0.2)); p.ellipse(27, 22, 6, 3, "#ffd0d8"); fur(p, hx, hy, 14, 13, shade(c, 0.04));
    for (const x of [hx - 11, hx + 3]) { p.rect(x, hy - 16, 8, 9, shade(c, -0.16)); p.rect(x + 2, hy - 14, 4, 6, "#d97f90"); }
    p.ellipse(hx + 8, hy + 4, 7, 5, "#e98a99"); p.ellipse(hx + 7, hy + 3, 5, 3, "#f29eac"); p.rect(hx + 5, hy + 3, 2, 4, "#a04e5d"); p.rect(hx + 10, hy + 3, 2, 4, "#a04e5d");
    for (const x of [hx - 3, hx + 6]) if (bl) p.rect(x - 1, hy - 3, 4, 1, "#5a2c36"); else { p.rect(x, hy - 5, 3, 4, "#33191f"); p.px(x, hy - 5, "#ffffff"); }
    p.ellipse(hx - 6, hy + 4, 3, 2, "#ff8fa2");
  });
  const makeCow = () => animal(124, 96, (p, st, eat, bl) => {
    const c = "#fffaf0", b = "#6b4a3a", hx = eat ? 98 : 96, hy = eat ? 56 : 30;
    for (const [x, d] of [[22, st ? 4 : 0], [34, st ? -4 : 0], [66, st ? 4 : 0], [78, st ? -4 : 0]]) { p.rect(x + d, 62, 9, 26, shade(c, -0.08)); p.rect(x + d + 6, 62, 3, 26, shade(c, -0.2)); p.rect(x + d, 84, 9, 5, "#4a382f"); }
    p.ellipse(58, 66, 9, 6, "#f2b6ae"); p.rect(53, 70, 3, 4, "#e59a92"); p.rect(61, 70, 3, 4, "#e59a92");
    for (let i = 0; i < 30; i++) p.rect(9 - Math.round(Math.sin(i / 9) * 4), 32 + i, 3, 1, shade(c, -0.12)); p.ellipse(7, 63, 3, 5, b);
    fur(p, 52, 44, 42, 23, c); p.ellipse(52, 62, 30, 5, shade(c, -0.16));
    for (const [x, y, rx, ry] of [[28, 34, 13, 10], [24, 42, 8, 8], [62, 30, 12, 7], [60, 52, 11, 8], [68, 48, 7, 6]]) p.ellipse(x, y, rx, ry, b);
    for (const [x, y, rx, ry] of [[26, 31, 8, 5], [60, 28, 8, 3], [58, 50, 6, 4]]) p.ellipse(x, y, rx, ry, shade(b, 0.14));
    p.ellipse(84, eat ? 48 : 37, 12, 14, c); fur(p, hx, hy, 14, 15, c); p.ellipse(hx - 6, hy - 5, 7, 8, b); p.ellipse(hx + 9, hy - 6, 4, 6, b); p.rect(hx - 1, hy - 13, 5, 14, c);
    p.ellipse(hx - 17, hy - 7, 6, 4, b); p.ellipse(hx - 17, hy - 6, 3, 2, "#f2b6ae"); p.ellipse(hx + 17, hy - 7, 5, 4, b);
    for (const x of [hx - 11, hx + 7]) { p.rect(x, hy - 20, 4, 7, "#ecdcb0"); p.rect(x + 1, hy - 22, 2, 3, "#cdb987"); }
    p.ellipse(hx + 2, hy + 10, 13, 8, "#f5bfb6"); p.ellipse(hx, hy + 8, 9, 4, "#ffd6cf"); p.rect(hx - 4, hy + 8, 3, 3, "#a8645c"); p.rect(hx + 6, hy + 8, 3, 3, "#a8645c"); p.rect(hx - 2, hy + 14, 8, 1, "#b9736a");
    for (const x of [hx - 7, hx + 6]) if (bl) p.rect(x - 1, hy - 2, 5, 1, "#ffffff"); else { p.rect(x, hy - 5, 4, 6, "#241813"); p.rect(x, hy - 5, 2, 2, "#ffffff"); }
    if (!eat) { p.rect(hx - 14, hy + 17, 20, 4, "#c8433a"); p.ellipse(hx - 4, hy + 24, 5, 5, "#e6ac2e"); p.ellipse(hx - 5, hy + 23, 2, 2, "#ffe9a0"); p.rect(hx - 5, hy + 27, 3, 2, "#7a5716"); }
  });
  const makeDuck = () => makePicture(40, 32, (p) => { fur(p, 17, 19, 12, 7, "#fdf8ea"); p.rect(3, 12, 6, 5, "#fdf8ea"); p.ellipse(27, 11, 6, 6, "#fdf8ea"); p.rect(32, 11, 6, 3, "#f2a02c"); p.rect(28, 8, 2, 3, "#241813"); p.ellipse(15, 18, 7, 4, "#e9dfc6"); p.outline(-0.62); });

  // The crow: stand, step, peck, and two wing beats (56 x 48, its feet at 24,42)
  const crowPic = (pose) => makePicture(56, 48, (p) => {
    const c = "#2f2c3d", hi = "#5a5878", fly = pose[0] === "f", peck = pose === "peck", hx = peck ? 37 : 34, hy = peck ? 33 : 20;
    if (!fly) for (const [x, d] of [[21, pose === "step" ? 3 : 0], [26, pose === "step" ? -3 : 0]]) { p.rect(x + d, 35, 1, 7, "#6b5a4a"); p.rect(x + d - 1, 42, 4, 1, "#6b5a4a"); }
    for (let i = 0; i < 11; i++) p.rect(4 + i, 29 + (fly ? -2 : 3) - Math.round(i * 0.3), 2, 4, shade(c, -0.1));      // tail
    p.ellipse(22, 29, 11, 7, c); p.ellipse(30, peck ? 30 : 25, 6, 6, c); p.ellipse(hx, hy, 6, 6, c); p.ellipse(hx - 1, hy - 2, 3, 2, hi); p.ellipse(27, 32, 5, 3, shade(c, 0.1));
    if (!fly) { p.ellipse(18, 28, 9, 5, shade(c, -0.15)); p.ellipse(17, 26, 7, 2, hi); for (const x of [11, 15, 19]) p.rect(x, 31, 3, 1, hi); }
    else for (let i = 0; i < 17; i++) { const up = pose === "fly0"; p.rect(13 + Math.round(i * (up ? -0.1 : 0.1)), up ? 26 - i : 28 + i, 14 - Math.round(i * 0.55), 1, i % 4 === 3 ? hi : shade(c, -0.12)); }
    if (peck) { p.rect(hx + 3, hy + 5, 3, 5, "#e0a13a"); } else { p.rect(hx + 5, hy - 1, 7, 2, "#e0a13a"); p.rect(hx + 5, hy + 1, 4, 1, "#b87c22"); }
    p.rect(hx + 1, hy - 2, 2, 2, "#ffffff"); p.px(hx + 2, hy - 2, "#15131d");
    p.outline(-0.5);
  });
  const makeChicks = () => [0, 1].map((st) => makePicture(24, 24, (p) => { p.rect(9 + st, 17, 1, 4, "#e08a1e"); p.rect(13 - st, 17, 1, 4, "#e08a1e"); p.ellipse(10, 13, 6, 5, "#f7cf4a"); p.ellipse(14, 8, 4, 4, "#fbdc6a"); p.ellipse(9, 13, 3, 2, "#e3b432"); p.rect(18, 8, 3, 2, "#f08a2c"); p.rect(15, 7, 1, 2, "#2a1c16"); p.outline(-0.55); }));
  const makeDuckling = () => makePicture(24, 20, (p) => { p.ellipse(10, 13, 7, 4, "#f7d75a"); p.ellipse(16, 8, 4, 4, "#fbe27a"); p.rect(19, 8, 4, 2, "#f2902c"); p.rect(17, 6, 1, 2, "#241813"); p.ellipse(9, 12, 4, 2, "#dfb838"); p.outline(-0.55); });
  const makeFish = () => makePicture(28, 18, (p) => { p.ellipse(15, 9, 8, 5, "#f0843a"); p.ellipse(14, 7, 6, 2, "#ffb070"); for (let i = 0; i < 6; i++) p.rect(2 + i, 4 + i * 0.6, 1, 10 - i * 1.2, "#e06a24"); p.rect(19, 7, 2, 2, "#241813"); p.outline(-0.55); });

  // ---------------------------------------------------------
  // THINGS that stand in the garden
  // ---------------------------------------------------------
  const thing = (w, h, f) => ({ w: w / 2, h: h / 2, a: makePicture(w, h, (p) => { f(p); p.outline(-0.55); p.under(() => shadow(p, Math.round(w / 2), h - 4, Math.round(w * 0.42))); }) });
  // The scarecrow: arms wide, or his left arm up in two heights (he waves now and then: garden-life.js)
  const scarecrowWith = (wave) => thing(72, 100, (p) => {
      p.rect(34, 40, 5, 56, "#8a5c36"); p.rect(34, 40, 2, 56, "#b98350"); p.rect(wave ? 30 : 6, 44, wave ? 36 : 60, 4, "#8a5c36");
      p.rect(wave ? 23 : 14, 40, wave ? 35 : 44, 12, "#3f7fae"); p.rect(23, 42, 26, 32, "#3f7fae"); p.rect(23, 42, 5, 32, "#5b9ac6"); for (const x of [29, 42]) p.rect(x, 42, 2, 32, "#2f6288"); for (const y of [52, 64]) p.rect(23, y, 26, 2, "#2f6288"); p.rect(40, 62, 9, 9, "#e0a83a");
      for (const x of wave ? [58, 61, 64] : [6, 9, 12, 58, 61, 64]) p.rect(x, 44 + (x % 2) * 2, 2, 9, "#ecd07a"); for (let i = 0; i < 9; i++) p.rect(22 + i * 3, 74, 2, 6 + (i % 3) * 3, "#ecd07a");
      p.ellipse(36, 28, 12, 12, "#f0d9a0"); p.ellipse(33, 25, 6, 6, "#f9e8bd"); p.rect(30, 26, 3, 3, "#33231a"); p.rect(40, 26, 3, 3, "#33231a"); p.rect(35, 30, 3, 3, "#e07a2e"); p.rect(30, 36, 13, 1, "#8a5a3a"); for (const x of [30, 34, 38, 42]) p.rect(x, 35, 1, 3, "#8a5a3a");
      p.rect(27, 41, 18, 3, "#c8433a"); p.ellipse(36, 17, 19, 4, "#c99a45"); p.rect(26, 4, 20, 13, "#dcb057"); p.rect(26, 4, 6, 13, "#f0cb7c"); p.rect(26, 12, 20, 4, "#b5432f");
      if (wave) {
        const hx = wave === 1 ? 8 : 14, hy = wave === 1 ? 24 : 18;
        for (let i = 0; i <= 14; i++) { const k = i / 14; p.ellipse(Math.round(26 + (hx + 2 - 26) * k), Math.round(46 + (hy + 8 - 46) * k), 5, 5, "#3f7fae"); }
        for (let i = 0; i <= 14; i++) { const k = i / 14; p.rect(Math.round(23 + (hx - 23) * k), Math.round(43 + (hy + 5 - 43) * k), 3, 2, "#5b9ac6"); }
        for (const d of [-4, -1, 2, 5]) for (let k = 0; k < 8; k++) p.rect(Math.round(hx + 1 + d * 0.5 + d * k * 0.08), hy + 5 - k, 2, 1, k > 5 ? "#f9e8a8" : "#ecd07a");   // a hand of straw
      }
    });
  const makeThings = () => ({
    scarecrow: scarecrowWith(0), scarecrowWave1: scarecrowWith(1), scarecrowWave2: scarecrowWith(2),
    pump: thing(56, 72, (p) => {
      p.rect(4, 50, 48, 16, "#a97445"); for (let x = 4; x < 52; x += 8) p.rect(x, 50, 1, 16, "#7d5230"); p.rect(4, 50, 48, 3, "#d6a06a"); p.ellipse(28, 51, 21, 4, "#3f7fae"); p.ellipse(26, 50, 15, 2, "#a6dcf5"); p.rect(4, 58, 48, 2, "#6d747b");
      p.rect(13, 16, 9, 34, "#3f8a6a"); p.rect(13, 16, 3, 34, "#68b592"); p.ellipse(17, 15, 7, 5, "#3f8a6a"); p.rect(22, 24, 12, 5, "#3f8a6a"); p.rect(31, 27, 4, 7, "#2f6b52"); p.rect(32, 36, 2, 12, "#a6dcf5"); armLine(p, 17, 12, 40, 4, 3, "#2f6b52"); p.ellipse(42, 5, 3, 3, "#c8433a");
    }),
    coop: thing(104, 92, (p) => {
      p.rect(14, 38, 74, 40, "#e6b24a"); for (let x = 14; x < 88; x += 9) p.rect(x, 38, 1, 40, "#c18c2c"); p.rect(14, 38, 74, 5, "rgba(60,30,10,.28)"); p.rect(14, 38, 4, 40, "#f4f1ea"); p.rect(84, 38, 4, 40, "#e3ddd0");
      for (let i = 0; i < 32; i++) { const h = Math.round(12 + i * 1.2); p.rect(51 - h, 8 + i, h * 2, 1, shade("#4f7f8f", i % 6 === 5 ? -0.24 : 0.08)); p.rect(51 - h, 8 + i, 3, 1, "#f4f1ea"); p.rect(51 + h - 3, 8 + i, 3, 1, "#e3ddd0"); }
      p.rect(24, 50, 20, 28, "#f4f1ea"); p.rect(27, 53, 14, 25, "#3a2418"); p.rect(54, 48, 24, 18, "#f4f1ea"); p.rect(57, 51, 18, 12, "#7fbfdc"); p.rect(57, 51, 18, 4, "#a8d8ee"); p.rect(65, 51, 2, 12, "#f4f1ea");
      p.rect(52, 66, 28, 5, "#8d5a35"); for (let x = 53; x < 79; x += 4) { p.rect(x, 63, 3, 4, L); p.rect(x, 62, 3, 2, x % 8 < 4 ? "#e63946" : "#ffffff"); }
      for (let i = 0; i < 12; i++) p.rect(28 - Math.round(i * 0.6), 78 + i, 13, 1, i % 4 === 0 ? "#7d5230" : "#b98350"); p.rect(50, 78, 4, 8, "#7d5230"); p.rect(82, 78, 4, 8, "#7d5230");
    }),
    barrow: thing(76, 52, (p) => {
      p.ellipse(60, 38, 9, 9, "#4a3428"); p.ellipse(60, 38, 5, 5, "#b98350");
      for (const [x, y, c] of [[22, 15, "#e27a22"], [38, 15, "#f59a3c"], [30, 10, "#ea8529"]]) { p.ellipse(x, y, 9, 8, c); p.ellipse(x - 3, y - 3, 3, 3, "#ffbf7a"); p.rect(x - 1, Math.max(0, y - 11), 3, 4, "#5d7d33"); }
      for (let i = 0; i < 18; i++) p.rect(12 + Math.round(i * 0.5), 18 + i, 44 - i, 1, i < 3 ? "#68b592" : "#3f8a6a"); p.rect(2, 20, 12, 3, "#b98350"); p.rect(18, 36, 4, 11, "#6d747b"); p.rect(36, 36, 20, 3, "#6d747b");
    }),
    trough: thing(88, 44, (p) => { for (let i = 0; i < 70; i++) { const h = 5 + Math.round(valueNoise(i, 2, 7) * 9); p.rect(9 + i, 20 - h, 1, h, hash(i) > 0.5 ? "#f0d271" : "#d9b548"); } p.rect(6, 20, 76, 14, wood); p.rect(6, 20, 76, 3, woodL); p.rect(6, 27, 76, 1, woodD); p.rect(12, 33, 5, 6, woodD); p.rect(70, 33, 5, 6, woodD); }),
  });

  // ---------------------------------------------------------
  // Asking for a picture. Each one is drawn the first time, then kept (pixel-art.js).
  // ---------------------------------------------------------
  const art = {
    MILL,
    // The sky WITHOUT its clouds (they drift: the scene moves them)
    sky(weather, time) {
      return cachedPicture("garden-sky|" + weather + "|" + time, 640, 200, (p) => {
        const sky = YARD_SKIES[weather], clouds = sky.clouds, at = SKY_TIMES[time];
        sky.clouds = [];
        try { drawYardSky(p, weather, time); } finally { sky.clouds = clouds; }
        p.rect(0, 180, 640, 20, at ? (sky.sun ? at.bands[2] : shade(at.bands[2], -0.16)) : sky.bands[2]);
      });
    },
    cloudSpots: (weather) => YARD_SKIES[weather].clouds,
    cloud(weather, time) {
      return cachedPicture("garden-cloud|" + weather + "|" + time, 100, 44, (p) => {
        const sky = YARD_SKIES[weather], at = SKY_TIMES[time], tint = at ? (sky.sun ? at.cloudTint : shade(at.cloudTint, -0.15)) : sky.cloud;
        for (const [x, y, a, b] of [[50, 26, 39, 10], [34, 21, 15, 10], [70, 17, 21, 12], [52, 14, 14, 10]]) p.ellipse(x, y, a, b, tint);
        p.rect(16, 33, 70, 2, shade(tint, -0.12)); p.ellipse(64, 12, 10, 5, shade(tint, 0.2)); p.ellipse(34, 17, 8, 4, shade(tint, 0.15));
      });
    },
    hills: (season) => cachedPicture("garden-hills|" + season, 760, 200, (p) => drawHills(p, cbSeason(season), season)),
    wheel: (frame) => cachedPicture("garden-wheel|" + frame, 44, 44, (p) => { drawWheel(p, frame); p.outline(-0.4); }),
    wheelTail: () => cachedPicture("garden-wheel-tail", 40, 18, (p) => { drawWheelTail(p); p.outline(-0.4); }),
    land: (season) => cachedPicture("garden-land|" + season, 760, 400, (p) => {
      const s = cbSeason(season);
      for (let i = 0; i < 33; i++) { const x = 224 + i * 17; mapTree(p, x, 186 + Math.floor(hash(i) * 4), 11 + Math.floor(hash(i * 3) * 5), shade(s.leaf(i), -0.1), s.snow, i * 2.7); }
      for (const x of [250, 384, 548, 750]) mapPine(p, x, 190, 40 + Math.floor(hash(x) * 12), "#4a7855", s.snow);
      drawGround(p, s, season); drawTrunks(p); drawPasture(p, s);
    }),
    tree: (kind, season, fruit = false) => cachedPicture(["garden-tree", kind, season, fruit].join("|"), 130, 120, (p) => crown[kind](p, cbSeason(season), fruit)),
    // The barn and the house light up in the evening: { picture, lights }
    barn(season, time) {
      const picture = timedPicture("garden-barn|" + season, 210, 225, time, (p) => drawBarn(off(p, -430, 0), cbSeason(season), season));
      return { picture, lights: lastPictureLights.map((l) => ({ ...l, x: l.x + 124 })) };
    },
    // YOUR house from behind: its colors, walls, roof and size (house-look.js houseLook)
    house(look, season, time) {
      const key = ["garden-house", season, look.level, look.walls, look.roof, look.door, look.siding, look.roofStyle].join("|");
      const picture = timedPicture(key, 260, 225, time, (p) => drawHouseBack(p, cbSeason(season), season, look));
      return { picture, lights: lastPictureLights.slice() };
    },
    front: (season) => cachedPicture("garden-front|" + season, 760, 40, (p) => drawFront(p, cbSeason(season), season)),
    bed: (wet, rich) => cachedPicture(["garden-bed", wet, rich].join("|"), 144, 64, (p) => drawBed(p, wet, rich)),
    wild: (season) => cachedPicture("garden-wild|" + season, 144, 80, (p) => drawWild(p, season)),
    crop: (id, age) => cachedPicture(["garden-crop", id, age].join("|"), 48, 72, (p) => { plant[id](p, age); p.outline(-0.55); }),
    // Once, all together: the animals, the crow and the things
    get living() {
      const living = {
        hen: hen("#fbf1dd", "#e6d3b2"), hen2: hen("#c9793f", "#7a4426"), pig: makePig(), cow: makeCow(),
        duck: makeDuck(), duckling: makeDuckling(), chicks: makeChicks(), fish: makeFish(),
        crow: Object.fromEntries(["stand", "step", "peck", "fly0", "fly1"].map((pose) => [pose, crowPic(pose)])),
        things: makeThings(),
      };
      Object.defineProperty(art, "living", { value: living });   // the next time: the same ones
      return living;
    },
    // The garden gate in your front yard: a white arch with roses, and a sign with a carrot
    gate: (season) => cachedPicture("garden-gate|" + season, 112, 136, (p) => {
      const s = cbSeason(season), white = "#fbf8f2", grey = "#d6cfc0";
      p.ellipse(56, 128, 50, 6, "rgba(30,40,20,.26)");
      for (const x of [8, 94]) { p.rect(x, 34, 10, 96, white); p.rect(x + 7, 34, 3, 96, grey); p.rect(x - 1, 34, 12, 3, "#ffffff"); }
      for (let x = 8; x < 104; x++) { const t = (x - 56) / 48, y = Math.round(6 + 30 * (1 - Math.sqrt(Math.max(0, 1 - t * t)))); p.rect(x, y, 1, 8, white); p.rect(x, y + 6, 1, 2, grey); }
      for (let x = 20; x < 92; x += 10) { p.rect(x, 78, 7, 50, white); p.rect(x + 5, 78, 2, 50, grey); p.rect(x + 1, 75, 5, 3, white); }
      for (const y of [88, 112]) { p.rect(18, y, 76, 5, "#efe9dd"); p.rect(18, y + 4, 76, 1, grey); }
      p.rect(84, 98, 4, 6, IRON);
      for (let i = 0; i < 44; i++) {                                        // leaves and flowers climb over the arch
        const x = 8 + Math.floor(hash(i * 3.7) * 96), t = (x - 56) / 48, y = Math.round(8 + 30 * (1 - Math.sqrt(Math.max(0, 1 - t * t)))) + Math.floor(hash(i * 1.9) * 7) - 3;
        p.ellipse(x, y, 4, 3, s.snow ? "#eef4f8" : shade(s.plant.leaf, (hash(i) - 0.5) * 0.3));
        if (!s.snow && i % 3 === 0 && s.plant.flowers.length) { const c = s.plant.flowers[i % s.plant.flowers.length]; p.ellipse(x, y, 3, 3, c); p.px(x - 1, y - 1, "#ffffff"); }
      }
      p.rect(40, 44, 32, 22, woodD); p.rect(41, 45, 30, 20, wood); p.rect(41, 45, 30, 2, woodL);   // the sign
      for (const x of [46, 65]) p.rect(x, 34, 1, 10, "#8a6a3e");
      for (let i = 0; i < 11; i++) p.rect(56 - Math.max(1, 4 - Math.floor(i * 0.35)), 52 + i, Math.max(2, 8 - Math.floor(i * 0.7)), 1, "#f08a2c");
      for (const l of [-3, 0, 3]) blade(p, 55, 52, 6, l, L);
      p.outline(-0.5);
    }),
  };
  return art;
})();
