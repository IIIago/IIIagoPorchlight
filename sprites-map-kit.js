// =========================================================
// MAP ART KIT (art pass 4, 2026-12-18)
// Shared drawing pieces for the maps seen from above: your street (neighborhood) and the city.
// The owner felt the maps looked like "a bad drawing in Paint" next to the cozy house. What was
// missing is what pixel artists use everywhere:
//   - TEXTURE: grass in soft light and dark patches with little blades, never one flat green
//   - LIGHT: everything lit from the upper left, with a shadow on the lower right
//   - DEPTH: curbs with a lit top and a dark face, trees made of leafy clumps
//   - DETAIL: tiny real decorations instead of colored blocks
// =========================================================

// ---------------------------------------------------------
// GRASS: 5 tones of the lawn color, mixed with soft noise and a dither pattern,
// plus short darker blades of grass with a lighter one here and there.
// ---------------------------------------------------------
function grassTones(lawn) {
  return [shade(lawn, -0.2), shade(lawn, -0.1), lawn, shade(lawn, 0.08), shade(lawn, 0.16)];
}
function mapGrassColor(x, y, tones, seed = 0) {
  const n = valueNoise(x, y, 26, seed) * 0.7 + valueNoise(x, y, 8, seed + 5) * 0.3;
  let t = 0.7 + n * 2.9 + (BAYER4[y & 3][x & 3] / 16 - 0.5) * 0.9;
  const blade = hash(x * 7.13 + Math.floor(y / 2) * 3.77 + seed);   // short 2-pixel strokes
  if (blade > 0.95) t -= 1.2;
  else if (blade < 0.025) t += 1;
  return tones[Math.max(0, Math.min(4, Math.floor(t)))];
}
function mapGrass(p, x, y, w, h, lawn, seed = 0) {
  const tones = grassTones(lawn);
  p.field(x, y, w, h, (px, py) => mapGrassColor(px, py, tones, seed));
}

// Wildflowers and clover in a box: little clusters with a stem (the season's flower colors)
function mapMeadow(p, x, y, w, h, seasonId, count, seed = 0) {
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;   // house-look.js
  for (let i = 0; i < count; i++) {
    const fx = x + Math.floor(hash(seed + i * 5.7) * w), fy = y + Math.floor(hash(seed + i * 9.3 + 1) * h);
    if (plant.flowers.length && hash(seed + i * 2.1) > 0.35) {
      const color = plant.flowers[i % plant.flowers.length];
      p.px(fx, fy + 1, shade(plant.leaf, -0.15));                    // the stem
      p.px(fx, fy, color);
      if (hash(seed + i) > 0.5) { p.px(fx + 2, fy + 1, color); p.px(fx + 2, fy + 2, shade(plant.leaf, -0.15)); }
    } else {
      p.px(fx, fy, shade(plant.leaf, 0.2));                          // clover
      p.px(fx + 1, fy, shade(plant.leaf, 0.12));
      p.px(fx, fy + 1, shade(plant.leaf, -0.1));
    }
  }
}

// ---------------------------------------------------------
// TREES: a trunk, a crown made of leafy clumps (drawCanopy, sprites-yard-more.js: shadows, then
// middles, then lights), and a soft shadow on the ground to the lower right.
//   (x, ground) = the bottom of the trunk. r = the crown's size.
// ---------------------------------------------------------
function mapTree(p, x, ground, r, leaf, snow = false, seed = 0) {
  const trunkH = Math.max(3, Math.round(r * 0.55));
  const cy = ground - trunkH - Math.round(r * 0.75);
  p.ellipse(x + Math.round(r * 0.45), ground, r + 1, Math.max(2, Math.round(r * 0.32)), "rgba(30, 40, 20, 0.22)");
  p.rect(x - 1, ground - trunkH - 2, 3, trunkH + 2, "#6d4c33");
  p.rect(x + 1, ground - trunkH - 2, 1, trunkH + 2, "#4f3524");
  p.px(x - 2, ground - 1, "#6d4c33"); p.px(x + 2, ground - 1, "#5a3e2a");   // roots
  const lobes = [[x, cy - Math.round(r * 0.35), Math.round(r * 0.7)]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + hash(seed + i) * 0.6;
    lobes.push([x + Math.round(Math.cos(a) * r * 0.5), cy + Math.round(Math.sin(a) * r * 0.38), Math.round(r * (0.48 + hash(seed + i * 3) * 0.15))]);
  }
  lobes.sort((a, b) => a[1] - b[1]);
  drawCanopy(p, lobes.map(([lx, ly, lr]) => [lx, ly, Math.max(3, lr)]), leaf, seed);
  if (snow) for (const [lx, ly, lr] of lobes) if (ly < cy) p.ellipse(lx - 1, ly - lr + 2, Math.max(1, lr - 2), 1, "#f4f8fb");
}

// A pine: three tiers, darker underneath
function mapPine(p, x, ground, h, leaf, snow = false) {
  p.ellipse(x + 3, ground, Math.round(h / 3), 2, "rgba(30, 40, 20, 0.22)");
  p.rect(x - 1, ground - 4, 3, 4, "#5a3e2a");
  for (let t = 0; t < 3; t++) {
    const top = ground - h + t * Math.round(h / 4), tierH = Math.round(h / 2.4);
    for (let i = 0; i < tierH; i++) {
      const half = Math.round(1 + (i / tierH) * (h / 4 + t));
      p.rect(x - half, top + i, half * 2 + 1, 1, i > tierH - 3 ? shade(leaf, -0.25) : leaf);
      p.px(x - half, top + i, shade(leaf, 0.15));
    }
    if (snow) p.rect(x - 2, top + 1, 4, 1, "#f4f8fb");
  }
}

// ---------------------------------------------------------
// STREETS (horizontal), seen from above and a bit from the front:
//   sidewalk slabs, the far curb (a lit top and its dark face), the road with grain, tire tracks,
//   cracks, worn lane marks and a manhole, the near curb's lit edge, sidewalk slabs.
//   top = the first sidewalk's top. The whole street is 42 pixels tall (like before).
// ---------------------------------------------------------
function mapSidewalk(p, x, y, w, h, seed = 0) {
  const stone = "#d8d2c6";
  p.field(x, y, w, h, (px, py) => {
    const slab = Math.floor((px + (Math.floor((py - y) / 6) % 2) * 6) / 12);
    if ((px + (Math.floor((py - y) / 6) % 2) * 6) % 12 === 0) return "#b9b2a5";   // the joints
    const tone = (hash(slab * 3.1 + Math.floor((py - y) / 6) * 7.7 + seed) - 0.5) * 0.08;
    return hash(px * 5.3 + py * 9.1) > 0.94 ? shade(stone, tone - 0.07) : shade(stone, tone);
  });
}
function mapStreet(p, top, dark, lawn, x0 = 0, x1 = 640) {
  const w = x1 - x0;
  mapSidewalk(p, x0, top, w, 5, top);
  p.rect(x0, top + 5, w, 1, "#eeeae2");                               // far curb: lit top
  p.rect(x0, top + 6, w, 2, "#9a9488");                               // and its face
  const asphalt = dark ? "#414148" : "#4b4b53";
  const tones = [shade(asphalt, -0.12), shade(asphalt, -0.05), asphalt, shade(asphalt, 0.07)];
  p.field(x0, top + 8, w, 28, (x, y) => {
    let t = 1.4 + valueNoise(x, y, 14, top) * 1.4 + (BAYER4[y & 3][x & 3] / 16 - 0.5) * 0.8;
    const lane = (y - top - 8) % 14;
    if (lane === 4 || lane === 5 || lane === 9 || lane === 10) t -= 0.5;   // tire tracks
    if (hash(x * 1.7 + y * 3.3) > 0.93) t += 1;                           // grain
    return tones[Math.max(0, Math.min(3, Math.floor(t)))];
  });
  p.rect(x0, top + 8, w, 1, "rgba(15, 10, 25, 0.35)");                // the curb's shadow on the road
  for (let x = x0 + 8; x < x1; x += 40) {                              // worn lane marks
    for (let k = 0; k < 20; k++) {
      if (hash(x * 3 + k + top) > 0.07) p.px(x + k, top + 21, "#e8e4d8");
      if (hash(x * 5 + k + top) > 0.2) p.px(x + k, top + 22, "#d2cec2");
    }
  }
  for (let i = 0; i < 4; i++) {                                        // cracks
    let cx = x0 + Math.floor(hash(i * 7.7 + top) * w), cy = top + 10 + Math.floor(hash(i * 3.9 + top) * 22);
    for (let k = 0; k < 9; k++) { p.px(cx, cy, shade(asphalt, -0.28)); cx += 1; cy += hash(i + k * 1.3 + top) > 0.5 ? 1 : 0; if (cy > top + 34) break; }
  }
  const mx = x0 + 60 + Math.floor(hash(top) * (w - 120));             // a manhole cover
  p.ellipse(mx, top + 28, 5, 2, "#3a3a40");
  p.ellipse(mx, top + 28, 4, 1, "#5a5a62");
  p.rect(mx - 3, top + 28, 7, 1, "#3a3a40");
  p.rect(x0, top + 36, w, 1, "#eeeae2");                              // near curb: lit edge
  mapSidewalk(p, x0, top + 37, w, 5, top + 37);
  for (let x = x0 + 3; x < x1; x += 12) {                              // grass in a few joints
    if (hash(x + top) > 0.7) p.px(x, top + 1 + Math.floor(hash(x * 2) * 3), shade(lawn, -0.05));
    if (hash(x * 1.3 + top) > 0.75) p.px(x + 6, top + 38 + Math.floor(hash(x * 3) * 3), shade(lawn, -0.05));
  }
}

// ---------------------------------------------------------
// TINY DECORATIONS: the owner's yard things, small but recognizable (they were colored blocks).
//   (x, y) = where it stands on the ground. c = the thing's colors (its first color if a key is missing).
// ---------------------------------------------------------
const TINY_DECOR = {
  flowers(p, x, y, c) { for (let i = 0; i < 3; i++) { p.rect(x + i * 2, y - 2, 1, 2, "#3f7d32"); p.px(x + i * 2, y - 3, c.petals); } },
  roses(p, x, y, c) { p.ellipse(x + 3, y - 2, 3, 2, "#3f7d32"); p.px(x + 1, y - 3, c.petals); p.px(x + 4, y - 3, c.petals); p.px(x + 3, y - 1, c.petals); },
  sunflowers(p, x, y, c) { for (const i of [0, 3]) { p.rect(x + i + 1, y - 5, 1, 5, "#3f7d32"); p.rect(x + i, y - 7, 3, 2, c.petals || "#ffd93d"); p.px(x + i + 1, y - 7, "#6d4c33"); } },
  lavender(p, x, y, c) { for (let i = 0; i < 4; i++) { p.rect(x + i * 2, y - 2, 1, 2, "#5a7f36"); p.rect(x + i * 2, y - 4, 1, 2, c.petals || "#9b7fd4"); } },
  bush(p, x, y, c) { p.ellipse(x + 3, y - 2, 4, 3, shade(c.leaves, -0.3)); p.ellipse(x + 3, y - 3, 3, 2, c.leaves); p.px(x + 2, y - 4, shade(c.leaves, 0.25)); },
  topiary(p, x, y, c) { p.rect(x + 1, y - 2, 4, 2, "#b8653a"); p.ellipse(x + 3, y - 4, 2, 2, c.leaves); p.ellipse(x + 3, y - 7, 2, 2, shade(c.leaves, 0.1)); },
  tree(p, x, y, c) { p.rect(x + 2, y - 4, 2, 4, c.trunk || "#6d4c33"); p.ellipse(x + 3, y - 7, 4, 4, shade(c.leaves, -0.3)); p.ellipse(x + 3, y - 8, 3, 3, c.leaves); p.px(x + 2, y - 9, shade(c.leaves, 0.3)); },
  appleTree(p, x, y, c) { TINY_DECOR.tree(p, x, y, c); p.px(x + 1, y - 7, "#e63946"); p.px(x + 4, y - 8, "#e63946"); },
  cherryTree(p, x, y, c) { TINY_DECOR.tree(p, x, y, { trunk: c.trunk, leaves: c.blossom || "#f7b6c8" }); },
  pineTree(p, x, y, c) { mapPine(p, x + 3, y, 11, c.leaves || "#2f6b3a"); },
  gnome(p, x, y) { p.rect(x + 1, y - 3, 3, 3, "#3d5a80"); p.rect(x + 1, y - 4, 3, 1, "#f4f1ea"); p.rect(x + 2, y - 6, 1, 2, "#e63946"); p.px(x + 1, y - 5, "#e63946"); p.px(x + 3, y - 5, "#e63946"); },
  flamingo(p, x, y) { p.rect(x + 2, y - 4, 1, 4, "#e85d8a"); p.ellipse(x + 3, y - 5, 2, 1, "#ff8fb5"); p.rect(x + 4, y - 8, 1, 3, "#ff8fb5"); p.px(x + 5, y - 8, "#2b2b2b"); },
  bench(p, x, y, c) { p.rect(x, y - 4, 8, 1, c.wood); p.rect(x, y - 3, 8, 1, shade(c.wood, -0.2)); p.px(x, y - 2, "#4a3a2a"); p.px(x + 7, y - 2, "#4a3a2a"); p.rect(x, y - 6, 8, 1, c.wood); },
  picnicTable(p, x, y, c) { p.rect(x, y - 5, 9, 2, c.cloth || "#e63946"); p.px(x + 2, y - 5, "#f4f1ea"); p.px(x + 6, y - 4, "#f4f1ea"); p.rect(x + 1, y - 3, 1, 3, "#6d4c33"); p.rect(x + 7, y - 3, 1, 3, "#6d4c33"); },
  sunLounger(p, x, y, c) { p.rect(x, y - 2, 8, 1, c.cushion || "#5fa8d3"); p.rect(x + 6, y - 4, 2, 2, c.cushion || "#5fa8d3"); p.px(x, y - 1, "#8d99ae"); p.px(x + 7, y - 1, "#8d99ae"); },
  hammock(p, x, y, c) { p.rect(x, y - 6, 1, 6, "#6d4c33"); p.rect(x + 9, y - 6, 1, 6, "#6d4c33"); p.rect(x + 1, y - 4, 8, 1, c.cloth || "#e9a5a0"); p.rect(x + 3, y - 3, 4, 1, c.cloth || "#e9a5a0"); },
  porchSwing(p, x, y, c) { p.rect(x, y - 8, 9, 1, c.wood); p.rect(x, y - 8, 1, 8, c.wood); p.rect(x + 8, y - 8, 1, 8, c.wood); p.rect(x + 2, y - 4, 5, 2, c.cushion || "#e9a5a0"); },
  swing(p, x, y, c) { p.rect(x, y - 8, 9, 1, c.frame || "#3d5a80"); p.rect(x, y - 8, 1, 8, c.frame || "#3d5a80"); p.rect(x + 8, y - 8, 1, 8, c.frame || "#3d5a80"); p.rect(x + 4, y - 7, 1, 4, "#8d99ae"); p.rect(x + 3, y - 3, 3, 1, c.seat || "#e9c46a"); },
  grill(p, x, y) { p.ellipse(x + 3, y - 4, 3, 2, "#2b2b2b"); p.px(x + 2, y - 5, "#6b6b6b"); p.px(x + 1, y - 1, "#2b2b2b"); p.px(x + 5, y - 1, "#2b2b2b"); p.rect(x + 3, y - 2, 1, 2, "#2b2b2b"); },
  firePit(p, x, y) { p.ellipse(x + 4, y - 1, 4, 2, "#8d8d8d"); p.ellipse(x + 4, y - 1, 2, 1, "#3a2a20"); p.rect(x + 3, y - 4, 2, 2, "#f4a261"); p.px(x + 4, y - 5, "#ffd93d"); },
  pond(p, x, y, c) { p.ellipse(x + 5, y - 2, 6, 2, "#9a9488"); p.ellipse(x + 5, y - 2, 5, 1, c.water || "#5fa8d3"); p.px(x + 3, y - 2, "#d8eefa"); },
  fountain(p, x, y, c) { p.ellipse(x + 4, y - 1, 4, 2, "#c9c3b8"); p.ellipse(x + 4, y - 1, 3, 1, c.water || "#5fa8d3"); p.rect(x + 4, y - 5, 1, 4, "#c9c3b8"); p.px(x + 4, y - 6, "#d8eefa"); },
  grandFountain(p, x, y, c) { p.ellipse(x + 6, y - 1, 6, 2, "#c9c3b8"); p.ellipse(x + 6, y - 1, 5, 1, c.water || "#5fa8d3"); p.rect(x + 5, y - 7, 2, 6, "#c9c3b8"); p.ellipse(x + 6, y - 7, 3, 1, "#c9c3b8"); p.px(x + 6, y - 9, "#d8eefa"); },
  birdbath(p, x, y) { p.rect(x + 2, y - 4, 2, 4, "#c9c3b8"); p.rect(x, y - 5, 6, 1, "#c9c3b8"); p.rect(x + 1, y - 5, 4, 1, "#5fa8d3"); },
  doghouse(p, x, y, c) { p.rect(x, y - 5, 7, 5, c.walls || "#b5523b"); p.rect(x - 1, y - 6, 9, 1, c.roof || "#6d4c33"); p.rect(x + 1, y - 7, 5, 1, c.roof || "#6d4c33"); p.rect(x + 2, y - 3, 3, 3, "#2b1d14"); },
  fence(p, x, y, c) { p.rect(x, y - 3, 10, 1, c.wood || "#f4f1ea"); for (let i = 0; i < 10; i += 3) p.rect(x + i, y - 4, 1, 4, c.wood || "#f4f1ea"); },
  stonePath(p, x, y) { for (let i = 0; i < 3; i++) p.ellipse(x + 2 + i * 4, y - 1, 1, 1, "#cfc8bb"); },
  gardenArch(p, x, y, c) { p.rect(x, y - 8, 1, 8, "#f4f1ea"); p.rect(x + 7, y - 8, 1, 8, "#f4f1ea"); p.rect(x + 1, y - 9, 6, 1, "#f4f1ea"); p.px(x, y - 6, c.flowers || "#e63946"); p.px(x + 7, y - 4, c.flowers || "#e63946"); p.px(x + 3, y - 9, "#3f7d32"); },
  lampPost(p, x, y) { p.rect(x + 1, y - 9, 1, 9, "#2e2e35"); p.rect(x, y - 11, 3, 2, "#2e2e35"); p.px(x + 1, y - 10, "#ffe08a"); },
  stringLights(p, x, y) { p.rect(x, y - 8, 1, 8, "#6d4c33"); p.rect(x + 10, y - 8, 1, 8, "#6d4c33"); for (let i = 1; i < 10; i++) p.px(x + i, y - 8 + (i > 2 && i < 8 ? 1 : 0), i % 2 ? "#ffd93d" : "#3d3d3d"); },
  partyLights(p, x, y) { TINY_DECOR.stringLights(p, x, y); p.px(x + 3, y - 7, "#e63946"); p.px(x + 7, y - 7, "#5fa8d3"); },
  windChime(p, x, y) { p.rect(x + 1, y - 8, 1, 8, "#6d4c33"); p.rect(x + 2, y - 8, 3, 1, "#6d4c33"); for (const i of [2, 4]) p.rect(x + i, y - 7, 1, 3, "#c9c9c9"); },
  birdhouse(p, x, y, c) { p.rect(x + 2, y - 5, 1, 5, "#6d4c33"); p.rect(x + 1, y - 8, 3, 3, c.walls || "#e9c46a"); p.rect(x, y - 9, 5, 1, c.roof || "#c0392b"); p.px(x + 2, y - 7, "#2b1d14"); },
  vegetablePatch(p, x, y) { p.rect(x, y - 4, 10, 4, "#8a5a33"); p.rect(x + 1, y - 3, 8, 2, "#5a3e2a"); for (let i = 1; i < 9; i += 2) { p.px(x + i, y - 4, "#6fbf5f"); p.px(x + i, y - 5, "#4c9a4c"); } },
  sandbox(p, x, y) { p.rect(x, y - 4, 8, 4, "#a8723f"); p.rect(x + 1, y - 3, 6, 2, "#f1d58a"); p.px(x + 2, y - 3, "#e63946"); },
  gazebo(p, x, y) { p.rect(x + 1, y - 5, 1, 5, "#f4f1ea"); p.rect(x + 8, y - 5, 1, 5, "#f4f1ea"); for (let i = 0; i < 4; i++) p.rect(x + 4 - i, y - 9 + i, 2 + i * 2, 1, "#7a5a4a"); p.rect(x, y - 1, 10, 1, "#d8d2c6"); },
  statue(p, x, y) { p.rect(x + 1, y - 2, 4, 2, "#b8b2a6"); p.rect(x + 2, y - 6, 2, 4, "#d6d0c4"); p.px(x + 2, y - 7, "#d6d0c4"); },
  scarecrow(p, x, y) { p.rect(x + 3, y - 7, 1, 7, "#6d4c33"); p.rect(x, y - 6, 7, 1, "#c0392b"); p.rect(x + 2, y - 9, 3, 2, "#f2c94c"); p.rect(x + 1, y - 10, 5, 1, "#6d4c33"); },
  snowman(p, x, y) { p.ellipse(x + 3, y - 2, 3, 2, "#f4f8fb"); p.ellipse(x + 3, y - 5, 2, 2, "#ffffff"); p.px(x + 4, y - 5, "#f4a261"); p.rect(x + 2, y - 8, 3, 1, "#2b2b2b"); },
  reindeer(p, x, y) { p.rect(x + 1, y - 4, 5, 2, "#a07850"); p.px(x + 1, y - 2, "#6d4c33"); p.px(x + 5, y - 2, "#6d4c33"); p.rect(x + 6, y - 6, 2, 2, "#a07850"); p.px(x + 8, y - 5, "#e63946"); p.px(x + 6, y - 7, "#6d4c33"); },
  fireworks(p, x, y) { p.rect(x + 1, y - 3, 5, 3, "#3d5a80"); p.px(x + 2, y - 5, "#e63946"); p.px(x + 4, y - 6, "#ffd93d"); },
};
// A thing on the map: its tiny drawing, or (for something new) a little pot with a plant
function drawTinyDecoration(p, type, x, y, colors = {}) {
  const first = Object.values(colors)[0] || "#8a8a8a";
  const c = new Proxy(colors, { get: (o, k) => (o[k] !== undefined ? o[k] : first) });   // a missing color: the first one
  const draw = TINY_DECOR[type];
  if (draw) return draw(p, x, y, c);
  if (type === "mailbox") return;
  p.rect(x + 1, y - 3, 4, 3, "#b8653a");
  p.ellipse(x + 3, y - 4, 2, 2, first);
}
