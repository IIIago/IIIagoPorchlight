// =========================================================
// PARK SPRITES (street projects, park.js)
// Two pictures that change with every stage the street finishes:
//   drawParkStrip(p, stage, dark) -> the park at the bottom of the neighborhood map
//   drawParkScene(stage, weather, season, time) -> the park you can walk in (640 × 400)
// stage = how many stages are done: 0 = the junk lot ... 5 = the whole park.
// =========================================================

// ---------------------------------------------------------
// Little things for the walk-in park (art pass 4, 2026-12-18): they were flat blocks
// ---------------------------------------------------------

// Junk on the empty lot. kind: 0 tires, 1 crates, 2 trash bags, 3 a plank pile, 4 a stump, 5 an old cart
function parkJunk(p, x, y, kind) {
  p.ellipse(x + 3, y + 2, 16, 4, "rgba(30, 25, 15, 0.25)");                 // its shadow
  if (kind === 0) {
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -7]]) {
      p.ellipse(x + dx, y + dy, 9, 5, "#26262b"); p.ellipse(x + dx, y + dy - 1, 8, 4, "#3a3a42");
      p.ellipse(x + dx, y + dy - 1, 4, 2, "#18181c"); p.rect(x + dx - 6, y + dy - 4, 5, 1, "#5a5a64");
    }
  } else if (kind === 1) {
    const crate = (cx, cy, w, h) => {
      p.rect(cx, cy, w, h, "#a8723f"); p.rect(cx, cy, w, 2, "#c99a62");
      for (let k = 4; k < h; k += 4) p.rect(cx, cy + k, w, 1, "#7d5532");
      p.rect(cx, cy, 2, h, "#8a5a33"); p.rect(cx + w - 2, cy, 2, h, "#8a5a33");
      for (let k = 0; k < Math.min(w, h); k++) p.px(cx + k, cy + k, "#8a5a33");
    };
    crate(x - 12, y - 14, 16, 14); crate(x + 5, y - 10, 13, 10); crate(x - 7, y - 25, 13, 11);
  } else if (kind === 2) {
    for (const [dx, r] of [[-7, 7], [6, 8], [0, 6]]) {
      const cy = y - r + (dx === 0 ? -6 : 0);
      p.ellipse(x + dx, cy, r, r, "#2f3b35"); p.ellipse(x + dx - 2, cy - 2, r - 3, r - 3, "#3f4f46");
      p.px(x + dx - 3, cy - 4, "#6b7f74"); p.rect(x + dx - 1, cy - r - 2, 2, 3, "#e9c46a");
    }
  } else if (kind === 3) {
    for (let k = 0; k < 4; k++) {
      const py = y - 4 - k * 3, px = x - 16 + (k % 2) * 4;
      p.rect(px, py, 30, 3, k % 2 ? "#c99a62" : "#b07a45"); p.rect(px, py, 30, 1, "#ddb47e");
      p.px(px + 4, py + 1, "#6b6b75"); p.px(px + 24, py + 1, "#6b6b75");   // old nails
    }
  } else if (kind === 4) {
    p.rect(x - 9, y - 8, 18, 9, "#6d4c33"); p.rect(x - 9, y - 8, 3, 9, "#8a6040");
    p.ellipse(x, y - 9, 9, 3, "#c99a62"); p.ellipse(x, y - 9, 6, 2, "#b5854f"); p.ellipse(x, y - 9, 2, 1, "#9a6b3f");
    p.rect(x - 12, y - 1, 4, 2, "#6d4c33"); p.rect(x + 8, y - 1, 5, 2, "#6d4c33");   // roots
    p.rect(x + 4, y - 14, 1, 5, "#5a7f36"); p.px(x + 5, y - 15, "#7a9a3c");       // a new shoot
  } else {
    for (let k = 0; k < 18; k++) p.rect(x - 10 + k, y - 16 + Math.floor(k / 6), 1, 10, k % 2 ? "#aab1bb" : "#7d848f");
    p.rect(x - 10, y - 16, 18, 1, "#d3d8de"); p.rect(x - 12, y - 20, 2, 6, "#7d848f"); p.px(x - 13, y - 20, "#c0392b");
    p.ellipse(x - 7, y - 2, 2, 2, "#26262b"); p.ellipse(x + 6, y - 1, 2, 2, "#26262b");
    p.rect(x + 6, y - 8, 4, 1, "#5a7f36");                                     // a weed growing through it
  }
}

// A park bench (w wide), y = the top of its back
function parkBench(p, x, y, w) {
  const wood = "#b07a45";
  p.ellipse(x + w / 2 + 4, y + 20, w / 2 + 3, 3, "rgba(30, 40, 20, 0.25)");
  for (const lx of [x + 3, x + w - 6]) { p.rect(lx, y + 2, 3, 18, "#34343c"); p.px(lx, y + 2, "#5a5a64"); p.rect(lx - 1, y + 19, 5, 1, "#34343c"); }
  for (const k of [0, 5]) {                                                    // the back's slats
    p.rect(x, y + k, w, 3, wood); p.rect(x, y + k, w, 1, shade(wood, 0.25)); p.rect(x, y + k + 2, w, 1, shade(wood, -0.22));
  }
  p.rect(x - 1, y + 11, w + 2, 4, shade(wood, 0.05));                          // the seat
  p.rect(x - 1, y + 11, w + 2, 1, shade(wood, 0.3)); p.rect(x - 1, y + 14, w + 2, 1, shade(wood, -0.3));
  for (let k = 6; k < w; k += 10) p.px(x + k, y + 12, shade(wood, -0.12));     // wood grain
  p.rect(x - 3, y + 8, 4, 2, "#34343c"); p.rect(x + w - 1, y + 8, 4, 2, "#34343c");   // armrests
}

// A tall park lamp; its lantern glows at night (addLight: game-clock.js draws the glow)
function parkLamp(p, x, ground) {
  const iron = "#2f3d35";
  p.ellipse(x + 4, ground, 7, 2, "rgba(30, 40, 20, 0.25)");
  p.rect(x - 3, ground - 4, 8, 4, iron); p.rect(x - 3, ground - 4, 8, 1, "#4f6558");
  p.rect(x, ground - 44, 2, 40, iron); p.px(x, ground - 44, "#4f6558");
  p.rect(x - 1, ground - 30, 4, 2, iron);                                      // a little collar
  p.rect(x - 3, ground - 54, 8, 10, iron);                                     // the lantern
  p.rect(x - 2, ground - 53, 6, 8, lightsOn() ? "#ffd56a" : "#d8eef6");
  p.px(x - 2, ground - 53, lightsOn() ? "#fff4c8" : "#ffffff");
  p.rect(x - 4, ground - 56, 10, 2, iron); p.rect(x - 1, ground - 58, 4, 2, iron);
  addLight(x - 3, ground - 54, 8, 10);
}

// ---------------------------------------------------------
// The strip at the bottom of the neighborhood map (y 340-400)
// ---------------------------------------------------------
function drawParkStrip(p, stage, dark) {
  // ART PASS 4 (2026-12-18): textured ground, leafy trees and real little things (sprites-map-kit.js).
  // The lawn under it is already drawn (the whole map's grass).
  const leaf = dark ? "#3a6e2c" : "#3f7d32";
  if (stage === 0) {   // the junk lot: patchy dirt, weeds, a stump, a tire, a rope fence and a sign
    const dirt = ["#8f7551", "#a08460", "#ad9069", "#b99c74"];
    p.field(0, 346, 640, 54, (x, y) => {
      const n = valueNoise(x, y, 11, 4) * 0.75 + valueNoise(x, y, 4, 8) * 0.25;
      if (n < 0.6) return null;                                        // mostly wild grass, with a few bare patches
      const t = 1.2 + (n - 0.6) * 6 + (BAYER4[y & 3][x & 3] / 16 - 0.5) + (hash(x * 3.1 + y * 7.3) > 0.9 ? -1 : 0);
      return dirt[Math.max(0, Math.min(3, Math.floor(t)))];
    });
    for (let i = 0; i < 70; i++) {                                     // tall, wild grass
      const x = Math.floor(hash(i * 5.3 + 2) * 636), y = 358 + Math.floor(hash(i * 2.7 + 1) * 40);
      for (let k = 0; k < 3; k++) p.rect(x + k * 2, y - 3 - (k % 2), 1, 3 + (k % 2), k === 1 ? "#4f7a2c" : "#3f6b26");
    }
    for (let i = 0; i < 26; i++) {                                     // tall weeds
      const x = Math.floor(hash(i * 9.1) * 630), y = 356 + Math.floor(hash(i * 4.4) * 40);
      for (let k = 0; k < 4; k++) p.rect(x + k * 2, y - 2 - (k % 2) * 2, 1, 3 + (k % 2) * 2, k % 2 ? "#7a9a3c" : "#5f7f30");
    }
    for (const x of [120, 300, 500]) {                                 // little junk: a tire and a box
      p.ellipse(x, 384, 5, 3, "#2b2d42"); p.ellipse(x, 384, 2, 1, "#6b705c"); p.px(x - 3, 382, "#4a4d5e");
      p.rect(x + 8, 377, 7, 6, "#a47148"); p.rect(x + 8, 377, 7, 1, "#c08552"); p.rect(x + 14, 377, 1, 6, "#8a5a33");
    }
    p.ellipse(210, 386, 6, 3, "#6d4c33"); p.ellipse(210, 385, 5, 2, "#c99a62"); p.px(209, 385, "#a8723f");   // a stump
    for (let x = 10; x < 640; x += 30) { p.rect(x, 350, 2, 8, "#8a5a33"); p.px(x, 350, "#a8723f"); }        // a rope fence
    for (let x = 10; x < 630; x++) p.px(x, 352 + Math.round(Math.sin(((x - 10) % 30) / 30 * Math.PI) * 2), "#d8c49a");
    p.rect(300, 352, 2, 14, "#6d4c33");                                 // the sign: "a park, soon!"
    p.rect(290, 344, 22, 10, "#e9c46a");
    p.rect(290, 344, 22, 1, "#f4d58d");
    p.rect(293, 347, 16, 1, "#6d4c33");
    p.rect(293, 350, 11, 1, "#6d4c33");
    return;
  }
  // 1+: a clean lawn with leafy trees, wildflowers and a hedge along the sidewalk
  mapMeadow(p, 0, 350, 640, 46, "summer", 60, 41);
  for (const x of [40, 175, 470, 610]) mapTree(p, x, 392, 11, leaf, false, x);
  if (stage >= 2) {   // a gravel path and benches
    p.field(0, 388, 640, 7, (x, y) => (y === 388 ? "#c4b48e" : hash(x * 3.1 + y * 5.7) > 0.8 ? "#c9b88f" : hash(x + y * 9) > 0.85 ? "#ecdfbd" : "#dccca4"));
    for (const x of [250, 352]) {
      p.rect(x, 372, 18, 2, "#8b5a2b"); p.rect(x, 372, 18, 1, "#a8723f");   // the back
      p.rect(x, 377, 18, 3, "#a0673a"); p.rect(x, 377, 18, 1, "#c08850");   // the seat
      p.rect(x + 1, 380, 2, 4, "#3d3d3d"); p.rect(x + 15, 380, 2, 4, "#3d3d3d");
      p.rect(x + 1, 384, 18, 1, "rgba(30, 40, 20, 0.25)");
    }
  }
  if (stage >= 3) {   // the playground: a slide and swings on sand
    p.ellipse(214, 384, 34, 6, "#e9cf8a"); p.ellipse(214, 383, 32, 5, "#f1d998");
    p.rect(190, 368, 2, 16, "#c0392b");                                 // the slide's ladder
    for (let y = 370; y < 384; y += 3) p.rect(190, y, 5, 1, "#c0392b");
    for (let i = 0; i < 14; i++) { p.rect(193 + i, 368 + i, 3, 1, "#f4a261"); p.px(193 + i, 369 + i, "#d9822f"); }
    p.rect(212, 366, 2, 18, "#457b9d"); p.rect(238, 366, 2, 18, "#457b9d"); p.rect(212, 366, 28, 2, "#5b93b8");
    p.rect(219, 368, 1, 9, "#9aa3ad"); p.rect(231, 368, 1, 9, "#9aa3ad");
    p.rect(217, 377, 5, 2, "#e9c46a"); p.rect(229, 377, 5, 2, "#e9c46a");
  }
  if (stage >= 4) {   // the pond with a stone rim, lily pads and its fountain
    p.ellipse(310, 381, 32, 10, "#9a9488");
    for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; p.rect(310 + Math.round(Math.cos(t) * 31) - 1, 381 + Math.round(Math.sin(t) * 9), 3, 2, a % 2 ? "#c9c3b8" : "#b0a99c"); }
    p.ellipse(310, 381, 28, 7, dark ? "#4f86b0" : "#3f88c5");
    p.ellipse(306, 379, 22, 5, dark ? "#5b8fb8" : "#5fa8d3");
    p.rect(296, 378, 8, 1, "#d8eefa"); p.rect(318, 383, 6, 1, "#d8eefa");
    p.ellipse(326, 383, 3, 1, "#4f8a3c"); p.ellipse(292, 384, 3, 1, "#4f8a3c"); p.px(292, 383, "#ff9ec4");
    p.rect(308, 366, 4, 13, "#c9c3b8"); p.rect(308, 366, 1, 13, "#e2ddd3");
    p.ellipse(310, 366, 5, 2, "#c9c3b8"); p.rect(309, 361, 2, 4, "#a9def9");
  }
  if (stage >= 5) {   // the dog park: a white fence, a dog house and a dog
    for (let x = 386; x <= 450; x += 5) { p.rect(x, 368, 2, 10, "#f8f5ee"); p.px(x, 367, "#f8f5ee"); p.px(x + 1, 377, "#cfc7b8"); }
    p.rect(386, 370, 66, 1, "#ece6da"); p.rect(386, 375, 66, 1, "#ddd6c8");
    p.rect(430, 375, 12, 9, "#b5523b"); p.rect(428, 373, 16, 2, "#6d3d28"); p.rect(432, 371, 8, 2, "#6d3d28");
    p.rect(434, 378, 4, 6, "#2b1d14");
    p.ellipse(408, 382, 4, 3, "#c98a4b"); p.ellipse(412, 379, 2, 2, "#c98a4b"); p.px(413, 378, "#2b2b2b"); p.rect(403, 380, 2, 1, "#c98a4b");
  }
}

// ---------------------------------------------------------
// THE PARK YOU WALK IN (640 × 400). Art pass 4 (2026-12-18): it was flat blocks; now it has the
// yard's sky (weather, dawn, dusk, night), the backs of your street's houses behind a wooden fence,
// textured grass that follows the season, leafy trees, a gravel path, real benches and lamps
// (they glow at night), a sandy playground, a pond with a fountain and a fenced dog park.
// The swing, the picnic blanket and the merry-go-round are on top (park-together.js).
// ---------------------------------------------------------
const PARK_BACK_HOUSES = [["#f4e1c1", "#b5523b"], ["#dfe8d8", "#5d6d7e"], ["#ffd6a5", "#3d405b"], ["#c8d5b9", "#6b4f3a"], ["#f4c6c6", "#2a9d8f"]];

function drawParkScene(stage, weather = "sunny", seasonId = "summer", time = "day") {
  const s = cbSeason(seasonId);                                               // sprites-city-buildings.js
  return timedPicture(["park2", stage, weather, seasonId].join("|"), WORLD.width, WORLD.height, time, (p) => {
    drawYardSky(p, weather, time);                                            // sprites-yard.js
    for (let i = 0; i < 20; i++) mapTree(p, 6 + i * 34, 128, 14, shade(s.leaf(i), -0.14), s.snow, i * 3.1);   // far trees

    // The backs of the street's houses, with lit windows at night
    PARK_BACK_HOUSES.forEach(([walls, roof], i) => {
      const x = 14 + i * 128;
      p.rect(x + 70, 64, 9, 20, "#a65a3c"); p.rect(x + 69, 62, 11, 3, "#7d4029");
      cbWall(p, x, 104, 100, 62, walls, "siding", i);
      drawRoof(p, x + 50, 72, 106, 12, 58, roof);
      p.rect(x, 104, 100, 3, "rgba(30, 20, 40, 0.25)");
      for (const wx of [x + 14, x + 70]) {
        cbWindow(p, wx, 118, 16, 14, { lit: lightsOn(), curtain: ["#e9a5a0", "#f4d58d", "#a5c9e9"][i % 3] });
        addLight(wx, 118, 16, 14);
      }
      p.rect(x + 42, 130, 14, 26, shade(roof, -0.1)); p.rect(x + 42, 130, 14, 1, shade(roof, 0.2));   // the back door
      p.px(x + 53, 143, "#ffd76a");
    });
    for (let x = 120; x < 136; x++) p.px(x, 134 + Math.round(Math.sin((x - 120) / 16 * Math.PI) * 3), "#e8e4d8");   // a clothesline
    for (const [cx, c] of [[123, "#e76f51"], [129, "#5fa8d3"]]) p.rect(cx, 136, 4, 6, c);

    // A wooden fence, and a hedge in front of it
    for (let x = 0; x < 640; x += 8) {
      const top = 146 + (hash(x) > 0.85 ? 1 : 0);
      p.rect(x, top, 7, 32, "#b98a5a"); p.rect(x, top, 7, 1, "#d6a874"); p.px(x + 3, top - 1, "#b98a5a");
      p.rect(x + 6, top, 1, 32, "#8a5f3a");
      if (hash(x * 1.7) > 0.8) p.rect(x + 2, top + 10 + Math.floor(hash(x) * 10), 1, 3, "#8a5f3a");   // knots
    }
    p.rect(0, 154, 640, 2, "#8a5f3a"); p.rect(0, 168, 640, 2, "#8a5f3a");
    for (let x = 4; x < 650; x += 15) drawBush(p, x, 190, 9 + Math.floor(hash(x) * 3), seasonId, x);   // house-look.js

    if (stage === 0) {                                                       // THE JUNK LOT
      const dirt = ["#8f7551", "#a08460", "#ad9069", "#b99c74"], tones = grassTones(s.lawn);
      p.field(0, 184, 640, 216, (x, y) => {
        const n = valueNoise(x, y, 20, 6) * 0.6 + valueNoise(x, y, 5, 2) * 0.4;
        if (n < 0.34 + (BAYER4[y & 3][x & 3] / 16 - 0.5) * 0.06) return mapGrassColor(x, y, tones, 5);   // wild grass coming back, soft edges
        const t = 1.3 + (n - 0.4) * 3.4 + (BAYER4[y & 3][x & 3] / 16 - 0.5) + (hash(x * 3.1 + y * 7.3) > 0.9 ? -1 : 0);
        return dirt[Math.max(0, Math.min(3, Math.floor(t)))];
      });
      for (let i = 0; i < 90; i++) {                                         // tall weeds
        const x = Math.floor(hash(i * 9.1) * 632), y = 196 + Math.floor(hash(i * 4.4) * 200);
        for (let k = 0; k < 4; k++) p.rect(x + k * 2, y - 3 - (k % 2) * 3, 1, 4 + (k % 2) * 3, k % 2 ? "#7a9a3c" : "#5f7f30");
        if (i % 7 === 0) p.px(x + 2, y - 7, "#f2e36b");                      // a dandelion
      }
      for (const [x, y, kind] of [[90, 262, 0], [180, 336, 1], [420, 262, 2], [600, 310, 3], [130, 384, 4], [470, 384, 5], [380, 340, 0]]) parkJunk(p, x, y, kind);
      p.rect(327, 206, 5, 40, "#6d4c33"); p.rect(330, 206, 2, 40, "#4f3524");  // the sign: "a park, soon!"
      cbBoard(p, 298, 186, 64, 28, "#f4d58d", "#a8723f");
      mapTree(p, 312, 208, 7, "#52b788");                                     // a painted tree and a bench on it
      p.rect(326, 200, 28, 2, "#6d4c33"); p.rect(326, 204, 22, 2, "#6d4c33");
      p.ellipse(332, 248, 8, 2, "rgba(30, 25, 15, 0.3)");
      return;
    }

    // 1+: A LAWN with flowers, a notice board and leafy trees
    mapGrass(p, 0, 184, 640, 216, s.lawn, 9);
    mapMeadow(p, 0, 192, 640, 204, seasonId, 160, 3);
    mapMeadow(p, 0, 186, 640, 12, seasonId, 120, 8);                         // flowers along the hedge
    if (stage >= 2) {                                                        // gravel paths
      const gravel = ["#cbb98f", "#d9c9a3", "#e6d8b6"];
      const path = (x, y, w, h) => p.field(x, y, w, h, (px, py) => gravel[Math.floor(hash(px * 3.1 + py * 5.7) * 2.4 + valueNoise(px, py, 6, 1) * 0.8)] || gravel[2]);
      path(0, 302, 640, 26); path(300, 184, 30, 118);
      p.rect(0, 301, 300, 1, "#b0a07a"); p.rect(330, 301, 310, 1, "#b0a07a"); p.rect(0, 328, 640, 2, "#a8987a");
      p.rect(299, 184, 1, 118, "#b0a07a"); p.rect(330, 184, 1, 118, "#b0a07a");
      for (let x = 4; x < 640; x += 16) { p.ellipse(x, 330, 3, 1, "#b8b1a4"); }   // edge stones
    }
    p.rect(301, 186, 28, 2, "#6d4c33");                                       // the street's notice board
    cbBoard(p, 296, 192, 38, 26, "#c99a62", "#7d5532");
    for (const [nx, ny, c] of [[300, 196, "#fff4dc"], [312, 198, "#ffe1ee"], [322, 195, "#d9f0fa"], [306, 207, "#fffbe0"], [319, 208, "#fff4dc"]]) {
      p.rect(nx, ny, 9, 8, c); p.rect(nx + 1, ny + 2, 6, 1, "#b8a890"); p.rect(nx + 1, ny + 4, 5, 1, "#b8a890"); p.px(nx + 4, ny, "#e63946");
    }
    p.rect(300, 218, 3, 18, "#6d4c33"); p.rect(327, 218, 3, 18, "#6d4c33");
    p.ellipse(316, 238, 16, 2, "rgba(30, 40, 20, 0.25)");

    if (stage >= 5) {                                                        // THE DOG PARK (back)
      p.field(362, 200, 118, 58, (x, y) => (valueNoise(x, y, 8, 4) > 0.62 ? (hash(x + y * 3) > 0.5 ? "#a08460" : "#ad9069") : null));   // worn spots
      const picket = (x0, x1, y) => { for (let x = x0; x <= x1; x += 6) { p.rect(x, y - 14, 3, 14, "#fbf8f2"); p.px(x + 1, y - 15, "#fbf8f2"); p.rect(x + 2, y - 14, 1, 14, "#d8d2c6"); } p.rect(x0, y - 11, x1 - x0 + 3, 2, "#e6e0d4"); p.rect(x0, y - 5, x1 - x0 + 3, 2, "#e6e0d4"); };
      picket(360, 480, 206);
      p.rect(446, 214, 28, 20, "#b5523b"); p.rect(446, 214, 28, 1, "#d06a52");   // the doghouse
      for (let i = 0; i < 8; i++) p.rect(443 + i, 214 - i, 34 - i * 2, 1, i % 3 === 2 ? "#4f3524" : "#6d4c33");
      p.rect(455, 222, 10, 12, "#2b1d14"); p.ellipse(460, 222, 5, 3, "#2b1d14");
      p.rect(384, 224, 2, 16, "#f4f1ea"); p.rect(412, 224, 2, 16, "#f4f1ea");   // a jump bar
      for (let k = 0; k < 28; k++) p.px(385 + k, 230, k % 6 < 3 ? "#e63946" : "#f4f1ea");
      p.rect(385, 231, 28, 1, "#c9c3b8");
      p.ellipse(426, 246, 3, 3, "#e9c46a"); p.px(425, 245, "#fff3b0");           // a ball, a bone, a bowl
      p.rect(398, 250, 8, 2, "#f4f1ea"); p.rect(397, 249, 2, 4, "#f4f1ea"); p.rect(405, 249, 2, 4, "#f4f1ea");
      p.ellipse(440, 250, 5, 2, "#5fa8d3"); p.ellipse(440, 249, 4, 1, "#9fd4f0");
      for (let y = 206; y < 260; y += 6) { p.rect(360, y, 3, 6, "#fbf8f2"); p.rect(480, y, 3, 6, "#fbf8f2"); }
      picket(360, 380, 262); picket(408, 480, 262);                           // the front, with a gate
      p.rect(384, 250, 20, 2, "#f4f1ea");
    }

    // Trees at the back and the sides
    for (const [x, ground, r, seed] of [[30, 262, 24, 1], [206, 228, 14, 2], [492, 214, 15, 3], [626, 204, 14, 4]]) mapTree(p, x, ground, r, s.leaf(seed), s.snow, seed);
    if (stage >= 2) {
      for (const x of [120, 380, 520]) parkBench(p, x, 268, 44);
      for (const x of [96, 560]) parkLamp(p, x, 300);
    }

    if (stage >= 3) {                                                        // THE PLAYGROUND (front left)
      p.field(38, 334, 146, 58, (x, y) => (hash(x * 2.3 + y * 5.1) > 0.85 ? "#e2c47a" : hash(x * 1.1 + y * 3.7) > 0.9 ? "#f8e4ae" : "#f0d898"));
      p.rect(36, 332, 150, 3, "#a8723f"); p.rect(36, 332, 150, 1, "#c99a62"); p.rect(36, 391, 150, 3, "#8a5a33");
      p.rect(36, 332, 3, 62, "#a8723f"); p.rect(183, 332, 3, 62, "#8a5a33");
      p.rect(54, 336, 3, 48, "#c0392b"); p.rect(64, 336, 3, 48, "#c0392b");     // the slide: a ladder,
      for (let y = 340; y < 384; y += 5) p.rect(54, y, 13, 2, "#e85a4a");
      p.rect(52, 334, 18, 4, "#457b9d"); p.rect(52, 334, 18, 1, "#6a9cc4");     // a platform,
      for (let i = 0; i < 40; i++) {                                         // and the slope
        p.rect(68 + i, 338 + i, 5, 2, "#f4a261"); p.px(68 + i, 338 + i, "#ffd0a0"); p.px(72 + i, 339 + i, "#d9822f");
      }
      p.rect(108, 376, 10, 4, "#d9822f");
      p.ellipse(152, 382, 4, 1, "rgba(30, 25, 15, 0.3)");                     // a spring rider (a little horse)
      for (let k = 0; k < 4; k++) p.rect(150, 368 + k * 3, 4, 2, "#8d99ae");
      p.rect(144, 356, 16, 9, "#52b788"); p.rect(144, 356, 16, 2, "#7fd0a5"); p.rect(156, 350, 6, 8, "#52b788");
      p.px(160, 352, "#1d1d1d"); p.rect(146, 360, 3, 2, "#2a7a5a"); p.rect(156, 348, 2, 3, "#2a7a5a");
      p.ellipse(120, 352, 8, 2, "#e2c47a"); p.rect(116, 348, 9, 4, "#e63946"); p.rect(118, 346, 4, 2, "#e63946");   // a bucket
    }

    if (stage >= 4) {                                                        // THE POND with a fountain (front right)
      const water = s.snow ? "#cfe3ee" : "#4f93c9", light = s.snow ? "#e6f1f7" : "#7fbbe2";
      p.ellipse(502, 364, 100, 30, "#8f897d");
      for (let a = 0; a < 56; a++) {                                         // the stone rim
        const t = (a / 56) * Math.PI * 2, rx = 502 + Math.round(Math.cos(t) * 97), ry = 364 + Math.round(Math.sin(t) * 28);
        p.ellipse(rx, ry, 4, 2, a % 3 ? "#c9c3b8" : "#b0a99c"); p.px(rx - 2, ry - 1, "#e2ddd3");
      }
      p.ellipse(502, 364, 92, 24, shade(water, -0.12));
      p.ellipse(502, 365, 90, 22, water);
      p.ellipse(490, 358, 62, 11, light);
      if (!s.snow) {
        for (const [rx, ry, rw] of [[440, 362, 14], [532, 372, 18], [470, 376, 10], [560, 358, 12]]) p.rect(rx, ry, rw, 1, "#d8eefa");
        for (const [lx, ly] of [[436, 372], [574, 368], [548, 380]]) { p.ellipse(lx, ly, 6, 3, "#3f7d32"); p.ellipse(lx - 1, ly - 1, 5, 2, "#5c9a46"); p.rect(lx + 1, ly - 2, 4, 2, water); }
        p.rect(573, 365, 3, 2, "#ff9ec4"); p.px(574, 364, "#ffffff");
        for (const [fx, fy] of [[460, 368], [546, 362]]) { p.ellipse(fx, fy, 4, 1, "#f4a261"); p.px(fx + 4, fy, "#e76f51"); }   // fish
        p.rect(590, 352, 9, 5, "#f8f6f0"); p.rect(596, 348, 4, 4, "#3f8a4a"); p.px(600, 350, "#f2a93b"); p.px(597, 349, "#1d1d1d");   // a duck
      }
      for (const rx of [404, 407, 410, 413, 590, 594]) { const h = 14 + Math.floor(hash(rx) * 8); p.rect(rx, 360 - h, 1, h, "#5a7f36"); p.rect(rx, 360 - h - 1, 2, 5, "#8a5a33"); }
      p.ellipse(502, 360, 16, 5, "#b0a99c"); p.ellipse(502, 359, 14, 4, "#d6d0c4"); p.ellipse(502, 359, 11, 3, s.snow ? "#cfe3ee" : "#5fa8d3");   // the fountain
      p.rect(499, 334, 6, 25, "#d6d0c4"); p.rect(499, 334, 2, 25, "#ece7dd"); p.rect(504, 334, 1, 25, "#b0a99c");
      p.ellipse(502, 334, 9, 3, "#b0a99c"); p.ellipse(502, 333, 8, 2, "#d6d0c4");
      if (!s.snow) {
        p.rect(501, 318, 2, 15, "#d8f1ff"); p.px(501, 317, "#ffffff");
        for (const [dx, dy] of [[-6, 322], [6, 323], [-9, 328], [9, 329], [-11, 336], [11, 337]]) p.px(502 + dx, dy, "#d8f1ff");
      }
    }
  });
}

// =========================================================
// The other street projects (S4): small pictures put on top of the scenes
// =========================================================

// Adds one picture to a scene (world pixels). It can't be clicked.
function addStreetSprite(roomEl, key, w, h, draw, x, y, extraClass = "") {
  const el = document.createElement("div");
  el.className = "scene-extra street-sprite " + extraClass;
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.style.width = worldX(w);
  el.style.height = worldY(h);
  el.style.zIndex = y + h;
  el.style.backgroundImage = "url(" + cachedPicture(key, w, h, draw) + ")";
  roomEl.appendChild(el);
  return el;
}

// A street lamp (art pass 4): an iron post on a base, a curved arm and a hanging lantern.
// lit = the project is done (warm glass); tall = the one in your yard (10 × 64), else 10 × 26.
function lampPicture(lit, tall) {
  return (p) => {
    const h = tall ? 64 : 26, iron = "#2f3d35", hi = "#56705f";
    p.rect(1, h - 3, 6, 3, iron); p.rect(1, h - 3, 6, 1, hi);                  // the base
    p.rect(3, tall ? 8 : 5, 2, h - (tall ? 11 : 8), iron); p.px(3, tall ? 8 : 5, hi);   // the post
    if (tall) p.rect(2, 30, 4, 2, iron);                                       // a collar
    p.rect(4, tall ? 6 : 3, 4, 1, iron); p.px(8, tall ? 7 : 4, iron);           // the curved arm
    const ly = tall ? 8 : 5;                                                    // the lantern
    p.rect(6, ly, 4, 1, iron);
    p.rect(6, ly + 1, 4, tall ? 5 : 4, lit ? "#ffd56a" : "#c9d6df");
    p.px(6, ly + 1, lit ? "#fff4c8" : "#eef4f8");
    p.rect(6, ly + (tall ? 6 : 5), 4, 1, iron);
    p.px(5, ly + 1, iron); p.px(5, ly + (tall ? 5 : 4), iron);
  };
}

// Lamps along both streets, on the near sidewalk: posts (stage 1+), lit when the project is done
function drawLampsOnMap(roomEl, progress, total) {
  if (progress < 1) return;
  const lit = progress >= total;
  for (const y of [162, 316]) {
    for (const x of [64, 192, 320, 448, 576]) {
      const el = addStreetSprite(roomEl, "lamp2|" + lit, 10, 26, lampPicture(lit, false), x, y, lit ? "lit" : "");
      el.title = lit ? "Street lamps" : "Street lamps (being built)";
    }
  }
}

// Your street lamp, on the sidewalk in front of your yard
function drawYardLamp(roomEl, progress, total) {
  if (progress < 1) return;
  const lit = progress >= total;
  addStreetSprite(roomEl, "lamp-tall2|" + lit, 10, 64, lampPicture(lit, true), 520, 284, lit ? "lit" : "");
}

// Storm safety: drain grates at the curb (1+), windbreak trees (2+), flowers under them (3)
function drawDrainsOnMap(roomEl, progress) {
  if (progress < 1) return;
  const grate = (p) => {
    p.rect(0, 0, 10, 4, "#26262b"); p.rect(0, 0, 10, 1, "#7d7a74");
    for (let x = 1; x < 10; x += 2) p.rect(x, 1, 1, 3, "#6b6b75");
    p.rect(0, 3, 10, 1, "#3a3a42");
  };
  for (const y of [154, 308]) for (const x of [100, 260, 420, 580]) addStreetSprite(roomEl, "grate2", 10, 4, grate, x, y);
  if (progress < 2) return;
  const tree = (flowers) => (p) => {
    mapTree(p, 9, 23, 8, "#3f7d32", false, 3);                                  // sprites-map-kit.js
    if (flowers) for (const [x, c] of [[2, "#e63946"], [14, "#ffd93d"], [5, "#f4a6a6"], [17, "#c77dff"]]) { p.px(x, 22, "#3f7d32"); p.rect(x, 21, 2, 1, c); }
  };
  for (const x of [119, 247, 375, 503]) addStreetSprite(roomEl, "windtree2|" + (progress >= 3), 20, 26, tree(progress >= 3), x, 274);
}

// The clock tower (art pass 4): the base (1), the tower (2), the plaque with the street's names (3).
// big = the park's tower (48 × 96), else the little one on the map (16 × 32).
function towerPicture(progress, big) {
  return (p) => {
    const w = big ? 48 : 16, h = big ? 96 : 32, k = big ? 3 : 1;
    const base = h - 6 * k;
    p.rect(0, base, w, 6 * k, "#b0a99c"); p.rect(0, base, w, k, "#d6d0c4"); p.rect(0, h - k, w, k, "#8f897d");   // the stone base
    if (big) for (let x = 6; x < w; x += 12) p.rect(x, base + 4, 1, 12, "#9a9488");
    if (progress < 2) {                                                         // a pile of bricks waiting
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) {
        const bx = (big ? 10 : 4) + c * 4 * k + r * 2 * k, by = base - (r + 1) * 2 * k;
        p.rect(bx, by, 4 * k - 1, 2 * k - (big ? 1 : 0), "#b5523b"); p.rect(bx, by, 4 * k - 1, 1, "#d06a52");
      }
      return;
    }
    const tx = 3 * k, tw = w - 6 * k, top = 8 * k;
    if (big) cbWall(p, tx, top, tw, base - top, "#b5523b", "brick", 7);        // sprites-city-buildings.js
    else { p.rect(tx, top, tw, base - top, "#b5523b"); for (let y = top + 2; y < base; y += 3) p.rect(tx, y, tw, 1, "#a04632"); p.rect(tx + tw - 1, top, 1, base - top, "#8a3a2a"); }
    p.rect(tx - k, top, tw + 2 * k, k, "#ece1cf");                              // a white band under the roof
    if (big) drawRoof(p, w / 2, 3, top + 1, 2, w / 2 - 1, "#4f5d75");             // the roof
    else for (let i = 0; i < 8; i++) p.rect(8 - Math.ceil(i * 0.9), i, Math.ceil(i * 0.9) * 2 + 1, 1, i % 3 === 2 ? "#3f4b60" : "#4f5d75");
    p.px(w / 2, 0, "#ffd76a");
    const cy = top + 6 * k, r = 3 * k;                                          // the clock
    p.ellipse(w / 2, cy, r + k, r + k, "#3b3b40"); p.ellipse(w / 2, cy, r, r, "#fbf6e8");
    if (big) for (const [dx, dy] of [[0, -7], [7, 0], [0, 7], [-7, 0]]) p.px(w / 2 + dx, cy + dy, "#3b3b40");
    p.rect(w / 2, cy - 2 * k, k, 2 * k, "#2b2d42"); p.rect(w / 2, cy, 2 * k, k, "#2b2d42");
    if (big) { cbWindow(p, w / 2 - 4, cy + 14, 8, 12, { arch: true, frame: "#ece1cf" }); cbDoor(p, w / 2 - 6, base - 18, 12, 18, "#6d4c33", { trim: "#ece1cf", arch: true }); }
    if (progress >= 3) {                                                        // the plaque with names
      const px = big ? 6 : 4, py = big ? base - 12 : base - 6;
      p.rect(px, py, big ? 8 : 3, big ? 8 : 3, "#c99a2a"); p.rect(px + 1, py + 1, big ? 6 : 1, big ? 6 : 1, "#f2c94c");
      if (big) for (let y = py + 2; y < py + 7; y += 2) p.rect(px + 1, y, 5, 1, "#b8841f");
    }
    p.outline(-0.45);
  };
}

function drawTowerOnMap(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "tower2|" + progress, 16, 32, towerPicture(progress, false), 444, 342).title = "The clock tower";
}

// In the park: at the right end of the path (it stood on the swing before, art pass 4)
function drawTowerInPark(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "tower-big2|" + progress, 48, 96, towerPicture(progress, true), 584, 168);
}

// The community garden in the park (back left): beds (1), plants (2), the water barrel (3)
function drawGardenInPark(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "garden2|" + progress, 120, 48, (p) => {
    for (const x of [0, 40, 80]) {                                              // raised wooden beds with dark soil
      p.ellipse(x + 20, 44, 19, 2, "rgba(30, 40, 20, 0.25)");
      p.rect(x, 26, 34, 16, "#a8723f"); p.rect(x, 26, 34, 1, "#c99a62"); p.rect(x, 33, 34, 1, "#7d5532");
      p.rect(x + 33, 26, 1, 16, "#7d5532");
      p.field(x + 2, 22, 30, 5, (px, py) => (hash(px * 3.1 + py * 7.7) > 0.7 ? "#6b4a30" : "#4f3524"));
      p.rect(x, 21, 34, 2, "#8a5a33"); p.rect(x, 21, 34, 1, "#b07a45");
      if (progress >= 2) {
        const kind = x / 40;
        for (let c = 0; c < 4; c++) {
          const px = x + 5 + c * 8;
          if (kind === 0) { p.ellipse(px, 20, 4, 3, "#4f9a3a"); p.ellipse(px - 1, 19, 2, 2, "#7fcf5a"); }                 // lettuces
          else if (kind === 1) { p.rect(px, 6, 1, 15, "#a8723f"); p.ellipse(px, 12, 3, 5, "#3f7d32"); p.px(px - 2, 11, "#e63946"); p.px(px + 2, 14, "#e63946"); p.px(px, 9, "#f4a261"); }   // tomatoes on stakes
          else { p.rect(px, 4, 1, 17, "#4f8a3c"); p.ellipse(px, 4, 3, 3, "#ffd93d"); p.ellipse(px, 4, 1, 1, "#6d4c33"); p.px(px + 1, 12, "#5c9a46"); }   // sunflowers
        }
      }
    }
    if (progress >= 3) {                                                        // the water barrel and a watering can
      p.rect(106, 22, 12, 22, "#8a5a33"); p.rect(106, 22, 3, 22, "#a8723f");
      for (const y of [26, 36]) p.rect(105, y, 14, 2, "#6b6b75");
      p.ellipse(112, 22, 6, 2, "#5fa8d3");
      p.rect(96, 38, 7, 6, "#52b788"); p.rect(103, 39, 3, 1, "#52b788"); p.rect(97, 36, 4, 2, "#52b788");
    }
    p.outline(-0.45);
  }, 64, 196);
}

// The bus stop in your yard: a timetable sign (1), a bench (2), a roof (3)
function drawBusStopUpgrade(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "busstop|" + progress, 96, 110, (p) => {
    if (progress >= 3) {   // the roof on two posts
      p.rect(6, 30, 4, 76, "#5d6d7e"); p.rect(86, 30, 4, 76, "#5d6d7e");
      p.rect(0, 22, 96, 8, "#2a9d8f"); p.rect(0, 22, 96, 2, "#6fd3c4");
    }
    if (progress >= 2) {   // the bench with cushions
      p.rect(18, 84, 60, 6, "#a0673a"); p.rect(18, 76, 60, 4, "#8b5a2b");
      p.rect(22, 90, 4, 14, "#3d3d3d"); p.rect(70, 90, 4, 14, "#3d3d3d");
      p.rect(24, 80, 22, 4, "#e76f51"); p.rect(50, 80, 22, 4, "#457b9d");
    }
    p.rect(2, 48, 3, 58, "#6c757d");   // the timetable sign
    p.rect(0, 40, 14, 16, "#f4f1ea");
    for (let k = 0; k < 4; k++) p.rect(2, 43 + k * 3, 10, 1, "#3d405b");
  }, 540, 240);
}
