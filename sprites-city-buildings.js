// =========================================================
// CITY BUILDINGS AT DOUBLE DETAIL (art pass 4, 2026-12-18)
// The owner: the city "looks like a bad drawing in Paint" next to the cozy house.
// So every building is now drawn on a 180 × 156 picture (twice the block's 90 × 78), like the
// pets: walls have real bricks, boards or stones, windows have frames, glass and sills, shops have
// striped awnings, and every block has its own lawn, paths, trees, lamps, cars and tiny people.
//
// How a building is drawn (cbFinish):
//   1. the building and its things, on a see-through picture
//   2. a soft dark outline around all of it (p.outline)
//   3. the ground UNDER it (p.under): lawn, paving, parking, and the buildings' shadows
// Light comes from the upper left, so shadows fall to the lower right.
// =========================================================

const CB_W = 180, CB_H = 156;          // a building picture (one city block at double detail)
let cbShadows = [];                    // building shadows to lay on the ground: [x, y, w, h]

// The season's colors for one picture
function cbSeason(seasonId) {
  const season = SEASON_YARDS[seasonId] || SEASON_YARDS.summer;   // sprites-yard.js
  const plant = SEASON_PLANTS[seasonId] || SEASON_PLANTS.summer;  // house-look.js
  return { seasonId, season, plant, lawn: season.lawn, snow: season.snow, leaf: (i) => season.trees[i % season.trees.length] };
}

// Outline the building, then put the ground (and the shadows) underneath
function cbFinish(p, ground) {
  p.outline(-0.55);
  const shadows = cbShadows;
  cbShadows = [];
  p.under(() => {
    ground();
    for (const [x, y, w, h] of shadows) p.rect(x, y, w, h, "rgba(25, 30, 45, 0.26)");
  });
}

// ---------------------------------------------------------
// GROUND
// ---------------------------------------------------------
function cbLawn(p, s, seed = 0, flowers = 36) {
  mapGrass(p, 0, 0, CB_W, CB_H, s.lawn, seed);                    // sprites-map-kit.js
  mapMeadow(p, 2, 2, CB_W - 4, CB_H - 6, s.seasonId, flowers, seed);
}

// Stone tiles in rows (plazas, walks). size = a tile's size.
function cbPaving(p, x, y, w, h, stone = "#dcd4c4", size = 8, seed = 0) {
  p.field(x, y, w, h, (px, py) => {
    const row = Math.floor((py - y) / size), off = (row % 2) * Math.floor(size / 2);
    if ((py - y) % size === 0 || (px - x + off) % size === 0) return shade(stone, -0.13);   // the joints
    const t = (hash(row * 7.3 + Math.floor((px - x + off) / size) * 3.1 + seed) - 0.5) * 0.1;
    return hash(px * 5.3 + py * 9.1) > 0.95 ? shade(stone, t - 0.07) : shade(stone, t);
  });
  p.rect(x, y, w, 1, shade(stone, 0.12));
}

// Asphalt with grain (parking lots, driveways)
function cbAsphalt(p, x, y, w, h, seed = 0) {
  const base = "#55555e", tones = [shade(base, -0.1), base, shade(base, 0.08)];
  p.field(x, y, w, h, (px, py) => {
    const t = 1 + (valueNoise(px, py, 12, seed) - 0.5) * 1.6 + (BAYER4[py & 3][px & 3] / 16 - 0.5) * 0.7 + (hash(px * 1.7 + py * 3.3) > 0.93 ? 1 : 0);
    return tones[Math.max(0, Math.min(2, Math.floor(t)))];
  });
  p.rect(x, y, w, 1, "#a19b90");                                  // the curb
}

// White parking lines going down from y, every "step" pixels
function cbParkingLines(p, x0, x1, y, h, step) {
  for (let x = x0; x <= x1; x += step) for (let k = 0; k < h; k++) if (hash(x * 3 + k) > 0.08) p.px(x, y + k, "#ece8dd");
}

// Bare gravel (prison yard)
function cbGravel(p, x, y, w, h) {
  const tones = ["#a8a196", "#b7b0a4", "#c6bfb2"];
  p.field(x, y, w, h, (px, py) => tones[Math.floor(hash(px * 3.7 + py * 1.9) * 2.2 + valueNoise(px, py, 9, 4) * 0.9)] || tones[2]);
}

// ---------------------------------------------------------
// WALLS AND BLOCKS
// ---------------------------------------------------------
// A wall with a texture: "brick", "siding" (wood boards), "stone", "panel" (modern), "stucco"
function cbWall(p, x, y, w, h, base, texture = "stucco", seed = 0) {
  const mortar = shade(base, texture === "brick" ? 0.22 : -0.15);
  p.field(x, y, w, h, (px, py) => {
    const lx = px - x, ly = py - y;
    let c = base;
    if (texture === "brick") {
      const row = Math.floor(ly / 4), off = (row % 2) * 4;
      if (ly % 4 === 3 || (lx + off) % 8 === 7) return mortar;
      c = shade(base, (hash(row * 13.1 + Math.floor((lx + off) / 8) * 7.3 + seed) - 0.5) * 0.16);
    } else if (texture === "siding") {
      const r = ly % 5;
      if (r === 4) return shade(base, -0.22);
      if (r === 0) c = shade(base, 0.1);
    } else if (texture === "stone") {
      const row = Math.floor(ly / 7), off = (row % 2) * 7;
      if (ly % 7 === 6 || (lx + off) % 14 === 13) return mortar;
      c = shade(base, (hash(row * 5.1 + Math.floor((lx + off) / 14) * 9.7 + seed) - 0.5) * 0.1);
    } else if (texture === "panel") {
      if (lx % 16 === 15 || ly % 12 === 11) return shade(base, -0.09);
    } else {
      c = shade(base, (valueNoise(px, py, 5, seed) - 0.5) * 0.08);
    }
    return hash(px * 3.7 + py * 5.9 + seed) > 0.965 ? shade(c, -0.07) : c;
  });
  p.rect(x, y, 2, h, "rgba(255, 255, 255, 0.12)");               // lit on the left
  p.rect(x + w - 3, y, 3, h, "rgba(30, 20, 40, 0.12)");          // and a bit darker on the right
}

// A building seen from the front and a bit from above: a flat roof with a parapet, a lit cornice,
// a textured front wall and a stone base. Its shadow falls on the lawn (lower right).
//   o = { wall, roof, texture, roofDepth, trim, base }
function cbBlock(p, x, y, w, h, o) {
  const d = o.roofDepth ?? 12, roof = o.roof, wall = o.wall;
  if (d > 0) {
    p.field(x, y, w, d, (px, py) => { const n = hash(px * 1.31 + py * 7.17 + x); return n > 0.88 ? shade(roof, -0.07) : n < 0.1 ? shade(roof, 0.07) : roof; });
    p.rect(x, y, w, 2, shade(roof, 0.28));                         // the parapet, lit
    p.rect(x, y, 2, d, shade(roof, 0.18));
    p.rect(x + w - 2, y, 2, d, shade(roof, -0.14));
    p.rect(x + 2, y + 2, w - 4, 1, shade(roof, -0.16));            // its shadow on the roof
  }
  const trim = o.trim || shade(wall, 0.3);
  p.rect(x - 1, y + d, w + 2, 3, trim);                            // the cornice
  p.rect(x - 1, y + d, w + 2, 1, shade(trim, 0.25));
  p.rect(x - 1, y + d + 2, w + 2, 1, shade(trim, -0.2));
  cbWall(p, x, y + d + 3, w, h - d - 3, wall, o.texture, x + y);
  p.rect(x, y + d + 3, w, 2, "rgba(30, 20, 40, 0.2)");             // shade under the cornice
  const base = o.base || shade(wall, -0.32);
  p.rect(x, y + h - 4, w, 4, base);
  p.rect(x, y + h - 4, w, 1, shade(base, 0.25));
  cbShadows.push([x + w, y + d + 4, 7, h - d - 4], [x + 5, y + h, w + 2, 4]);
}

// A wall under a pitched roof (cottages, the school tower): the roof is drawn after (drawRoof)
function cbHouseWall(p, x, y, w, h, wall, texture, base) {
  cbWall(p, x, y, w, h, wall, texture, x);
  p.rect(x, y, w, 3, "rgba(30, 20, 40, 0.22)");                   // the eaves' shadow
  p.rect(x, y + h - 3, w, 3, base || shade(wall, -0.3));
  cbShadows.push([x + w, y + 4, 7, h - 4], [x + 5, y + h, w + 2, 4]);
}

// ---------------------------------------------------------
// WINDOWS, DOORS, AWNINGS, SIGNS
// ---------------------------------------------------------
// o = { frame, lit, cross, arch, curtain, shutters, box (flower colors), sill }
function cbWindow(p, x, y, w, h, o = {}) {
  const frame = o.frame || "#f4f1ea";
  const top = o.lit ? "#ffeeb5" : "#d2f0fb", bottom = o.lit ? "#f2b04c" : "#5b98c8";
  const cx = x + Math.floor(w / 2);
  if (o.arch) {
    p.ellipse(cx, y, Math.ceil(w / 2) + 1, Math.ceil(w / 3) + 1, frame);
    p.ellipse(cx, y, Math.ceil(w / 2), Math.ceil(w / 3), top);
  }
  if (o.shutters) for (const sx of [x - 5, x + w + 2]) {
    p.rect(sx, y - 1, 3, h + 2, o.shutters);
    for (let k = 1; k < h; k += 2) p.rect(sx, y + k, 3, 1, shade(o.shutters, -0.18));
  }
  p.rect(x - 1, y - 1, w + 2, h + 2, frame);
  for (let i = 0; i < h; i++) p.rect(x, y + i, w, 1, mixColor(top, bottom, h > 1 ? i / (h - 1) : 0));
  if (!o.lit) for (let i = 0; i < h; i++) {                        // a diagonal reflection
    const rx = x + 1 + Math.floor((h - 1 - i) * 0.6);
    if (rx < x + w - 1) p.px(rx, y + i, "rgba(255, 255, 255, 0.55)");
    if (rx + 2 < x + w - 1) p.px(rx + 2, y + i, "rgba(255, 255, 255, 0.25)");
  }
  if (o.curtain) { p.rect(x, y, 2, h - 1, o.curtain); p.rect(x + w - 2, y, 2, h - 1, o.curtain); p.rect(x, y, w, 1, shade(o.curtain, -0.15)); }
  if (o.cross !== false && w >= 7) p.rect(cx, y, 1, h, frame);
  if (o.cross !== false && h >= 11) p.rect(x, y + Math.floor(h / 2), w, 1, frame);
  p.rect(x - 2, y + h + 1, w + 4, 2, o.sill || shade(frame, -0.06));   // the sill
  p.rect(x - 2, y + h + 1, w + 4, 1, shade(o.sill || frame, 0.2));
  p.rect(x - 1, y + h + 3, w + 3, 1, "rgba(30, 20, 40, 0.22)");
  if (o.box) {                                                      // a flower box
    p.rect(x - 1, y + h + 3, w + 2, 3, "#9a6b3f");
    p.rect(x - 1, y + h + 3, w + 2, 1, "#b7834f");
    for (let k = 0; k < w + 2; k += 2) { p.px(x - 1 + k, y + h + 2, "#4f8a3c"); if (o.box.length) p.px(x - 1 + k, y + h + 1, o.box[(k / 2) % o.box.length]); }
  }
}

// A door with a trim, panels or glass, a knob and a step. o = { trim, glass, double, arch }
function cbDoor(p, x, y, w, h, color, o = {}) {
  const trim = o.trim || "#f4f1ea";
  if (o.arch) { p.ellipse(x + w / 2, y, w / 2 + 2, Math.ceil(w / 3) + 2, trim); p.ellipse(x + w / 2, y, w / 2, Math.ceil(w / 3), o.glass ? "#a8d8ee" : shade(color, -0.1)); }
  p.rect(x - 2, y - 2, w + 4, h + 2, trim);
  p.rect(x - 2, y - 2, w + 4, 1, shade(trim, 0.2));
  if (o.glass) {
    for (let i = 0; i < h; i++) p.rect(x, y + i, w, 1, mixColor("#cdeefa", "#4f8cbc", i / (h - 1)));
    for (let i = 0; i < h; i++) { const rx = x + 2 + Math.floor((h - 1 - i) * 0.4); if (rx < x + w - 1) p.px(rx, y + i, "rgba(255, 255, 255, 0.5)"); }
    p.rect(x, y, 1, h, color); p.rect(x + w - 1, y, 1, h, color); p.rect(x, y, w, 1, color);
  } else {
    p.rect(x, y, w, h, color);
    const leaves = o.double ? 2 : 1, lw = Math.floor(w / leaves);
    for (let l = 0; l < leaves; l++) {                              // two panels per leaf
      const lx = x + l * lw + 2, pw = lw - 4;
      for (const [py, ph] of [[y + 3, Math.floor(h / 2) - 4], [y + Math.floor(h / 2) + 1, Math.floor(h / 2) - 4]]) {
        p.rect(lx, py, pw, ph, shade(color, -0.12));
        p.rect(lx + 1, py + 1, pw - 1, ph - 1, shade(color, 0.06));
      }
    }
    p.px(o.double ? x + lw - 2 : x + w - 3, y + Math.floor(h / 2) + 1, "#ffd76a");   // the knob
    if (o.double) p.px(x + lw + 1, y + Math.floor(h / 2) + 1, "#ffd76a");
  }
  if (o.double) p.rect(x + Math.floor(w / 2), y, 1, h, shade(color, -0.35));
  p.rect(x, y, w, 2, "rgba(30, 20, 40, 0.22)");
  p.rect(x - 4, y + h, w + 8, 2, "#d6cfc2");                        // the step
  p.rect(x - 4, y + h, w + 8, 1, "#eee8dc");
}

// A striped awning with a scalloped edge and its shadow
function cbAwning(p, x, y, w, h, c1, c2 = "#f6f1e6") {
  for (let lx = 0; lx < w; lx++) {
    const c = Math.floor(lx / 5) % 2 ? c2 : c1;
    p.rect(x + lx, y, 1, h - 2, c);
    p.px(x + lx, y, shade(c, 0.25));
    p.rect(x + lx, y + h - 5, 1, 3, shade(c, -0.12));
    if (lx % 5 !== 0 && lx % 5 !== 4) p.rect(x + lx, y + h - 2, 1, 2, shade(c, -0.18));
  }
  p.rect(x - 1, y - 1, w + 2, 1, shade(c1, -0.35));                 // its rail
  p.rect(x, y + h, w, 2, "rgba(30, 20, 40, 0.25)");
}

// A board for a sign: a frame, the face, a lit top
function cbBoard(p, x, y, w, h, face, frame) {
  p.rect(x, y, w, h, frame);
  p.rect(x + 1, y + 1, w - 2, h - 2, face);
  p.rect(x + 1, y + 1, w - 2, 1, shade(face, 0.3));
  p.rect(x + 1, y + h - 2, w - 2, 1, shade(face, -0.12));
}

// Pixel letters at k times their size (TINY_FONT, sprites-city.js)
function bigText(p, text, x, y, color, k = 2) {
  [...text].forEach((ch, i) => {
    const rows = TINY_FONT[ch];
    if (rows) rows.forEach((row, ry) => { for (let rx = 0; rx < 3; rx++) if (row[rx] === "1") p.rect(x + (i * 4 + rx) * k, y + ry * k, k, k, color); });
  });
}

// A five-pointed star, 7 × 7
function cbStar(p, cx, cy, color) {
  p.grid(["...o...", "...o...", "ooooooo", ".ooooo.", "..ooo..", ".oo.oo.", "oo...oo"], { o: color }, cx - 3, cy - 3);
  p.px(cx - 1, cy - 1, shade(color, 0.4));
}

// ---------------------------------------------------------
// LITTLE THINGS: trees, bushes, lamps, benches, cars, people, pets
// ---------------------------------------------------------
function cbTree(p, s, x, ground, r, seed = 0) { mapTree(p, x, ground, r, s.leaf(seed), s.snow, seed); }
function cbHedge(p, s, x, ground, w, seed = 0) { for (let i = 0; i + 6 <= w; i += 8) drawBush(p, x + i + 5, ground, 6, s.seasonId, seed + i); }

function cbLamp(p, x, ground) {
  p.rect(x - 1, ground - 2, 4, 2, "#2e2e35");
  p.rect(x, ground - 22, 2, 20, "#3a3a42");
  p.px(x, ground - 22, "#62626c");
  p.rect(x - 2, ground - 27, 6, 5, "#2e2e35");
  p.rect(x - 1, ground - 26, 4, 3, "#ffe08a");
  p.px(x - 1, ground - 26, "#fff6cf");
  p.rect(x - 1, ground - 28, 4, 1, "#2e2e35");
}

function cbBench(p, x, ground, wood = "#b07a45") {
  p.rect(x, ground - 10, 16, 2, wood); p.rect(x, ground - 10, 16, 1, shade(wood, 0.2));   // the back
  p.rect(x, ground - 6, 16, 2, wood); p.rect(x, ground - 6, 16, 1, shade(wood, 0.25));    // the seat
  for (const lx of [x + 1, x + 14]) p.rect(lx, ground - 10, 1, 10, "#3d3d45");
}

function cbFlag(p, x, ground, h, c1, c2 = "#f4f1ea") {
  p.rect(x, ground - h, 1, h, "#c9c9cf");
  p.px(x, ground - h - 1, "#ffd76a");
  for (let i = 0; i < 12; i++) {
    const wave = Math.round(Math.sin(i / 2) * 1);
    p.rect(x + 1 + i, ground - h + 1 + wave, 1, 3, c1);
    p.rect(x + 1 + i, ground - h + 4 + wave, 1, 2, c2);
    p.rect(x + 1 + i, ground - h + 6 + wave, 1, 2, c1);
  }
  p.rect(x - 1, ground - 1, 3, 1, "#8d8d95");
}

// A car seen from the side (26 × 13). The headlight is on the "front" side.
function cbCar(p, x, ground, color, faceLeft = false) {
  p.ellipse(x + 14, ground, 14, 2, "rgba(25, 30, 45, 0.28)");
  p.rect(x + 6, ground - 13, 14, 6, color);                                   // the cabin
  p.rect(x + 6, ground - 13, 14, 1, shade(color, 0.3));
  p.rect(x + 8, ground - 12, 5, 4, "#a9d9ee"); p.rect(x + 14, ground - 12, 5, 4, "#a9d9ee");
  p.px(x + 8, ground - 12, "#e6f7fd"); p.px(x + 14, ground - 12, "#e6f7fd");
  p.rect(x, ground - 8, 27, 5, color);                                        // the body
  p.rect(x, ground - 8, 27, 1, shade(color, 0.3));
  p.rect(x, ground - 4, 27, 1, shade(color, -0.25));
  p.rect(x + 13, ground - 7, 1, 3, shade(color, -0.2));                       // the doors
  p.rect(faceLeft ? x : x + 25, ground - 7, 2, 1, "#fff2b0");                 // headlight
  p.rect(faceLeft ? x + 25 : x, ground - 7, 2, 1, "#e63946");                 // tail light
  p.rect(x - 1, ground - 5, 29, 1, "#b8b8bf");                                // bumpers
  for (const wx of [x + 3, x + 18]) { p.rect(wx, ground - 4, 6, 4, "#26262b"); p.rect(wx + 2, ground - 3, 2, 2, "#9a9aa2"); }
}

// A tiny person (5 × 13). seed picks the skin and hair.
function cbPerson(p, x, ground, shirt, seed = 0, pants = "#3d4a66") {
  const skin = ["#f1c7a1", "#d9a27a", "#a8714e", "#7a4b32"][seed % 4];
  const hair = ["#3b2a20", "#8a5a33", "#e0c070", "#2b2b2b", "#b5523b"][(seed * 3) % 5];
  p.ellipse(x + 2, ground, 3, 1, "rgba(25, 30, 45, 0.25)");
  p.rect(x + 1, ground - 4, 1, 4, pants); p.rect(x + 3, ground - 4, 1, 4, pants);
  p.rect(x, ground - 9, 5, 5, shirt);
  p.rect(x, ground - 9, 5, 1, shade(shirt, 0.25));
  p.px(x - 1, ground - 8, shirt); p.px(x + 5, ground - 8, shirt);
  p.px(x - 1, ground - 6, skin); p.px(x + 5, ground - 6, skin);               // hands
  p.rect(x + 1, ground - 12, 3, 3, skin);
  p.rect(x + 1, ground - 13, 3, 1, hair); p.px(x + 1, ground - 12, hair);
}

// A little dog or cat (about 10 × 8) for the Adoption Center
function cbDog(p, x, ground, coat, faceLeft = false) {
  const hx = faceLeft ? x - 1 : x + 6;
  p.ellipse(x + 4, ground, 5, 1, "rgba(25, 30, 45, 0.25)");
  p.rect(x, ground - 6, 7, 4, coat); p.rect(x, ground - 6, 7, 1, shade(coat, 0.2));
  for (const lx of [x, x + 2, x + 4, x + 6]) p.rect(lx, ground - 2, 1, 2, shade(coat, -0.25));
  p.rect(hx, ground - 9, 4, 4, coat);
  p.px(hx + (faceLeft ? 0 : 3), ground - 7, "#2b2b2b");                      // nose
  p.px(hx + (faceLeft ? 1 : 2), ground - 8, "#1d1d1d");                      // eye
  p.rect(hx + (faceLeft ? 3 : 0), ground - 10, 1, 3, shade(coat, -0.3));     // ear
  p.rect(faceLeft ? x + 7 : x - 1, ground - 8, 1, 3, coat);                 // tail up
}
function cbCat(p, x, ground, coat) {
  p.ellipse(x + 3, ground, 4, 1, "rgba(25, 30, 45, 0.25)");
  p.rect(x, ground - 5, 6, 5, coat); p.rect(x, ground - 5, 6, 1, shade(coat, 0.2));
  p.rect(x + 1, ground - 9, 5, 4, coat);
  p.px(x + 1, ground - 10, coat); p.px(x + 5, ground - 10, coat);           // ears
  p.px(x + 2, ground - 8, "#3a7d32"); p.px(x + 4, ground - 8, "#3a7d32");   // green eyes
  p.rect(x + 6, ground - 6, 1, 3, coat); p.px(x + 7, ground - 7, coat);      // tail
}

// A shopping cart (9 × 8)
function cbCart(p, x, ground) {
  for (let i = 0; i < 7; i++) p.rect(x + 1 + i, ground - 7, 1, 4, i % 2 ? "#c7ccd4" : "#9aa1ac");
  p.rect(x + 1, ground - 7, 7, 1, "#dfe3e8");
  p.rect(x, ground - 9, 1, 3, "#9aa1ac"); p.px(x - 1, ground - 9, "#e63946");
  p.px(x + 2, ground - 1, "#2b2b2b"); p.px(x + 7, ground - 1, "#2b2b2b");
  p.rect(x + 1, ground - 3, 7, 1, "#9aa1ac");
}

// ---------------------------------------------------------
// THE 16 BUILDINGS (180 × 156 each). s = cbSeason(...)
// ---------------------------------------------------------
const CITY_BUILDING_SPRITES = {
  // A white stone hall with a green dome, columns, a clock, wide steps and a fountain plaza
  cityHall(p, s) {
    p.ellipse(90, 25, 19, 15, "#4f9a92");                                    // the dome
    for (const rx of [80, 90, 100]) for (let y = 13; y < 25; y++) if (Math.abs(rx - 90) < 17 - (25 - y) * 0.6) p.px(rx, y, "#3f8079");
    p.ellipse(84, 19, 6, 4, "#7cc4b9");
    p.px(82, 17, "#bfe8e1");
    p.rect(87, 6, 7, 7, "#efe5d2"); p.rect(88, 8, 2, 3, "#6b8fa0");          // the lantern
    p.ellipse(90, 6, 4, 2, "#4f9a92"); p.rect(90, 1, 1, 4, "#ffd76a");
    p.rect(72, 24, 37, 3, "#fff8ea");                                        // the drum under it
    cbWall(p, 73, 27, 35, 18, "#efe5d2", "stone", 5);
    for (const wx of [78, 88, 98]) cbWindow(p, wx, 31, 5, 8, { arch: true, cross: false });
    cbBlock(p, 20, 50, 140, 64, { wall: "#efe5d2", roof: "#b9ae9c", texture: "stone", trim: "#fffaf0", base: "#bdb19c" });
    p.rect(58, 65, 64, 46, "#d6c9b2");                                       // the porch, in the shade
    p.rect(58, 65, 64, 4, "rgba(30, 20, 40, 0.22)");
    cbDoor(p, 84, 86, 12, 25, "#7a4a2a", { double: true, trim: "#e8dcc4", arch: true });
    for (const cx of [60, 69, 78, 98, 107, 116]) {                           // the columns
      p.rect(cx, 70, 5, 38, "#fbf7ee");
      p.rect(cx, 70, 1, 38, "#ffffff");
      p.rect(cx + 3, 70, 2, 38, "#ddd3c0");
      p.rect(cx - 1, 67, 7, 3, "#f4ecdc"); p.rect(cx - 1, 107, 7, 3, "#e3d9c6");
    }
    for (let y = 0; y < 19; y++) {                                           // the pediment and its clock
      const half = 4 + y * 2;
      p.rect(90 - half, 46 + y, half * 2, 1, "#f8f1e2");
      if (y > 3) p.rect(90 - half + 5, 46 + y, half * 2 - 10, 1, "#e8dcc6");
    }
    p.rect(52, 64, 76, 3, "#fffaf0"); p.rect(52, 66, 76, 1, "#d6cab4");
    p.ellipse(90, 57, 5, 5, "#e2a62f"); p.ellipse(90, 57, 4, 4, "#fff8e0");
    p.rect(90, 54, 1, 3, "#3b3b40"); p.rect(90, 57, 3, 1, "#3b3b40");
    for (const [wx, wy] of [[30, 72], [44, 72], [30, 92], [44, 92], [128, 72], [142, 72], [128, 92], [142, 92]]) {
      cbWindow(p, wx, wy, 8, 12, { arch: true, box: wy > 80 ? s.plant.flowers : null });
    }
    for (let i = 0; i < 4; i++) p.rect(56 - i * 3, 111 + i * 2, 68 + i * 6, 2, i % 2 ? "#e6ddcd" : "#f4ecdc");   // wide steps
    cbHedge(p, s, 21, 116, 32, 1); cbHedge(p, s, 127, 116, 32, 2);
    p.ellipse(90, 138, 19, 7, "#b9b0a0"); p.ellipse(90, 137, 18, 6, "#d8cfbf");   // the fountain
    p.ellipse(90, 138, 15, 4, s.snow ? "#d7e9f2" : "#5fa8d3"); p.ellipse(86, 137, 7, 2, s.snow ? "#eef6fa" : "#8fcbe8");
    p.rect(89, 128, 3, 10, "#e6ddcd"); p.ellipse(90, 128, 6, 2, "#d8cfbf");
    if (!s.snow) { p.rect(90, 120, 1, 8, "#d8f1ff"); p.px(87, 123, "#d8f1ff"); p.px(93, 124, "#d8f1ff"); p.px(85, 127, "#d8f1ff"); p.px(95, 126, "#d8f1ff"); }
    cbLamp(p, 50, 130); cbLamp(p, 130, 130);
    cbTree(p, s, 9, 134, 11, 1); cbTree(p, s, 172, 136, 11, 2);
    cbFlag(p, 150, 150, 30, "#2a9d8f", "#ffd76a");
    cbPerson(p, 62, 144, "#e76f51", 1); cbPerson(p, 116, 150, "#2a9d8f", 2); cbPerson(p, 122, 150, "#f4a261", 3, "#5c4033");
    cbFinish(p, () => { cbLawn(p, s, 1); cbPaving(p, 34, 116, 112, 40, "#ddd3c2", 8, 1); });
  },

  // A stone station with a blue band, a gold star, blue lamps and two patrol cars
  police(p, s) {
    p.rect(146, 12, 1, 24, "#55555d"); for (const y of [16, 22]) p.rect(143, y, 7, 1, "#55555d");   // the radio mast
    p.px(146, 11, "#e63946");
    cbBlock(p, 16, 34, 148, 78, { wall: "#e8e4dc", roof: "#6c7484", texture: "stone", trim: "#f6f4ef", base: "#6c7484" });
    p.rect(28, 37, 16, 8, "#b8bec8"); for (let x = 30; x < 43; x += 3) p.rect(x, 39, 1, 5, "#8d95a1");   // a fan box on the roof
    p.rect(84, 38, 6, 4, "#e63946"); p.rect(90, 38, 6, 4, "#3d7be0"); p.px(85, 38, "#ffb3b8"); p.px(91, 38, "#b3d1ff");
    p.rect(16, 50, 148, 9, "#2f5fb3"); p.rect(16, 50, 148, 1, "#5b86d6"); p.rect(16, 58, 148, 1, "#1f3f7a");   // the blue band
    p.ellipse(90, 54, 6, 6, "#1f3f7a"); cbStar(p, 90, 54, "#ffd93d");
    for (const wx of [26, 42, 58, 112, 128, 144]) for (const wy of [64, 84]) cbWindow(p, wx, wy, 10, 12, { frame: "#f6f4ef", sill: "#c9ced8" });
    p.rect(72, 80, 36, 4, "#2f5fb3"); p.rect(72, 80, 36, 1, "#5b86d6"); p.rect(72, 84, 36, 2, "rgba(30, 20, 40, 0.25)");   // the door's canopy
    cbDoor(p, 80, 88, 20, 20, "#c9ced8", { glass: true, double: true, trim: "#9aa3b2" });
    for (const lx of [73, 104]) { p.rect(lx, 90, 4, 6, "#3d7be0"); p.rect(lx, 90, 4, 1, "#9cc2ff"); p.px(lx + 1, 92, "#d9e8ff"); p.rect(lx + 1, 96, 2, 2, "#2e2e35"); }
    cbHedge(p, s, 18, 116, 50, 3); cbHedge(p, s, 112, 116, 52, 3);
    cbFlag(p, 24, 146, 30, "#2f5fb3", "#f4f1ea");
    cbTree(p, s, 52, 150, 10, 4);
    for (const cx of [112, 144]) {                                           // the patrol cars
      cbCar(p, cx, 150, "#f4f5f7");
      p.rect(cx, 145, 27, 2, "#2f5fb3");
      p.rect(cx + 9, 135, 4, 2, "#e63946"); p.rect(cx + 13, 135, 4, 2, "#3d7be0");
    }
    cbPerson(p, 72, 136, "#2f4f8f", 5, "#1f2b44");
    cbFinish(p, () => {
      cbLawn(p, s, 2);
      cbPaving(p, 76, 112, 28, 44, "#dcd4c4", 7, 2);
      cbAsphalt(p, 108, 122, 72, 34, 2);
      cbParkingLines(p, 109, 175, 124, 30, 32);
    });
  },

  // Red brick with two big doors (one open: the fire truck peeks out), a bell tower and a spotted dog
  fire(p, s) {
    cbBlock(p, 130, 6, 36, 110, { wall: "#b5432f", roof: "#5e2b24", texture: "brick", trim: "#ece1cf", base: "#5e2b24" });
    p.rect(136, 22, 24, 14, "#2b2226"); p.rect(136, 22, 24, 2, "#1a1416");   // the bell's opening
    p.ellipse(148, 30, 5, 4, "#e2a62f"); p.rect(143, 30, 11, 3, "#e2a62f"); p.px(146, 28, "#ffe08a"); p.px(148, 34, "#8a5a1a");
    p.rect(134, 36, 28, 2, "#ece1cf");
    for (const wy of [46, 66, 86]) cbWindow(p, 142, wy, 12, 11, { frame: "#ece1cf" });
    cbBlock(p, 8, 40, 122, 76, { wall: "#b5432f", roof: "#5e2b24", texture: "brick", trim: "#ece1cf", base: "#5e2b24" });
    p.ellipse(69, 62, 7, 7, "#ece1cf"); p.ellipse(69, 62, 6, 6, "#e2a62f");  // the station's badge
    p.rect(68, 58, 3, 9, "#c0392b"); p.rect(65, 61, 9, 3, "#c0392b");
    for (const dx of [16, 76]) { p.rect(dx - 3, 70, 46, 3, "#ece1cf"); p.rect(dx - 3, 70, 3, 46, "#ece1cf"); p.rect(dx + 40, 70, 3, 46, "#ece1cf"); }
    p.rect(16, 73, 40, 43, "#2b2226");                                     // the open door: the truck inside
    p.rect(18, 84, 36, 30, "#d63a2f"); p.rect(18, 84, 36, 1, "#f06a5c");
    p.rect(21, 87, 30, 10, "#a9d9ee"); p.rect(21, 87, 30, 2, "#e0f4fb"); p.rect(36, 87, 1, 10, "#d63a2f");
    p.rect(18, 99, 36, 4, "#c9ccd2"); for (let x = 20; x < 52; x += 3) p.rect(x, 100, 1, 2, "#8d939c");   // the grille
    p.rect(19, 104, 5, 3, "#fff2b0"); p.rect(48, 104, 5, 3, "#fff2b0");
    p.rect(26, 80, 20, 4, "#e63946"); p.rect(30, 80, 4, 2, "#ffb3b8"); p.rect(38, 80, 4, 2, "#ffb3b8");   // its lights
    p.rect(20, 75, 32, 2, "#b8bcc4"); for (let x = 22; x < 52; x += 4) p.px(x, 76, "#7d838d");           // the ladder
    p.rect(18, 110, 36, 4, "#26262b");
    p.rect(76, 73, 40, 43, "#ece6da");                                     // the closed door
    for (let y = 76; y < 116; y += 5) { p.rect(76, y, 40, 1, "#c9c1b2"); p.rect(76, y + 1, 40, 1, "#f8f4ec"); }
    for (let x = 80; x < 114; x += 8) p.rect(x, 82, 6, 3, "#a9d9ee");
    p.rect(120, 124, 5, 9, "#d63a2f"); p.rect(119, 126, 7, 2, "#d63a2f"); p.rect(120, 123, 5, 1, "#f06a5c"); p.px(121, 125, "#f06a5c");   // a hydrant
    p.ellipse(122, 133, 4, 1, "rgba(25, 30, 45, 0.25)");
    p.rect(8, 132, 9, 6, "#f8f6f0"); p.rect(15, 128, 5, 5, "#f8f6f0"); p.px(19, 130, "#2b2b2b");   // the spotted dog
    for (const [dx, dy] of [[9, 133], [12, 135], [14, 132], [16, 129]]) p.px(dx, dy, "#2b2b2b");
    p.rect(8, 138, 1, 2, "#f8f6f0"); p.rect(15, 138, 1, 2, "#f8f6f0"); p.rect(7, 130, 1, 3, "#f8f6f0");
    p.rect(17, 127, 2, 1, "#c0392b");                                      // its red collar
    cbTree(p, s, 162, 146, 11, 5);
    cbPerson(p, 140, 140, "#e2a62f", 6, "#5c4033");
    cbFinish(p, () => {
      cbLawn(p, s, 3);
      cbPaving(p, 10, 116, 112, 40, "#cfcac0", 20, 3);
      for (let x = 14; x < 120; x += 6) p.rect(x, 152, 3, 2, "#e2c44a");   // the yellow "keep clear" line
    });
  },

  // Grey stone, barred windows, a fence with barbed wire, a watchtower and a little yard
  prison(p, s) {
    const fence = (x0, x1, top, h) => {
      for (let x = x0; x <= x1; x++) for (let y = top; y < top + h; y++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) p.px(x, y, "#9aa0a6");
      for (let x = x0; x <= x1; x += 14) { p.rect(x, top - 3, 2, h + 3, "#6d7279"); p.px(x, top - 3, "#9aa0a6"); }
      for (let x = x0; x <= x1; x += 3) { p.px(x, top - 5, "#c9ced4"); p.px(x + 1, top - 4, "#8d939c"); }   // the barbed wire
      p.rect(x0, top, x1 - x0 + 1, 1, "#7d838d");
    };
    fence(4, 176, 20, 12);                                                    // the back fence
    p.rect(150, 40, 2, 76, "#6d7279"); p.rect(166, 40, 2, 76, "#6d7279");      // the watchtower's legs
    for (let y = 48; y < 112; y += 16) { for (let i = 0; i < 16; i++) p.px(151 + i, y + i, "#7d838d"); }
    p.rect(144, 22, 30, 18, "#8d8a84"); p.rect(144, 22, 30, 1, "#aaa7a0");
    p.rect(147, 27, 24, 6, "#ffe08a"); p.rect(147, 27, 24, 1, "#fff4c8");
    p.rect(141, 17, 36, 5, "#4f4f55"); p.rect(141, 17, 36, 1, "#6d6d73");
    cbBlock(p, 24, 36, 112, 76, { wall: "#aaa7a0", roof: "#6d6d73", texture: "stone", trim: "#c3c0b9", base: "#6d6a64" });
    for (let c = 0; c < 7; c++) for (const wy of [58, 80]) {
      const wx = 32 + c * 14;
      if (c === 3 && wy === 80) continue;
      p.rect(wx - 1, wy - 1, 8, 12, "#7d7a74"); p.rect(wx, wy, 6, 10, "#2f3238");
      for (let k = 1; k < 6; k += 2) p.rect(wx + k, wy, 1, 10, "#c9ced4");
      p.rect(wx - 2, wy + 11, 10, 1, "#c3c0b9");
    }
    p.rect(73, 86, 16, 26, "#5c6068"); p.rect(73, 86, 16, 1, "#7d838d");     // the steel door
    for (const [rx, ry] of [[75, 89], [86, 89], [75, 108], [86, 108]]) p.px(rx, ry, "#9aa0a6");
    p.rect(79, 92, 4, 3, "#2f3238");
    p.rect(14, 104, 2, 30, "#6d7279"); p.rect(10, 100, 10, 7, "#f4f1ea"); p.rect(13, 103, 4, 3, "#e63946");   // a basketball hoop
    p.ellipse(15, 108, 3, 1, "#e07a3a"); p.ellipse(26, 130, 2, 2, "#e07a3a");
    p.rect(120, 132, 22, 14, "#b9b5ad"); p.rect(120, 132, 22, 2, "#6d6d73"); p.rect(124, 136, 14, 5, "#a9d9ee");   // the guard booth
    fence(4, 104, 144, 10); fence(146, 176, 144, 10);                         // the front fence, with the gate open
    for (let y = 22; y < 154; y += 2) { p.px(4, y, "#7d838d"); p.px(176, y, "#7d838d"); }
    cbPerson(p, 112, 140, "#2f4f8f", 7, "#1f2b44");
    cbFinish(p, () => {
      cbLawn(p, s, 4, 20);
      cbGravel(p, 5, 30, 171, 114);
      cbPaving(p, 104, 112, 42, 44, "#c9c4ba", 8, 4);
    });
  },

  // Red brick with white trim, a clock tower, a yellow school bus, bikes and a flag
  highSchool(p, s) {
    cbHouseWall(p, 74, 30, 32, 84, "#c0613b", "brick", "#7d4a35");
    drawRoof(p, 90, 2, 31, 1, 20, "#4f5d75");
    p.rect(70, 30, 40, 3, "#f1e6d4");
    cbBlock(p, 10, 52, 64, 62, { wall: "#c0613b", roof: "#6e3a2a", texture: "brick", trim: "#f1e6d4", base: "#7d4a35" });
    cbBlock(p, 106, 52, 64, 62, { wall: "#c0613b", roof: "#6e3a2a", texture: "brick", trim: "#f1e6d4", base: "#7d4a35" });
    p.ellipse(90, 44, 8, 8, "#3b3b40"); p.ellipse(90, 44, 7, 7, "#fbf6e8");   // the clock
    for (const [tx, ty] of [[90, 38], [96, 44], [90, 50], [84, 44]]) p.px(tx, ty, "#3b3b40");
    p.rect(90, 40, 1, 4, "#3b3b40"); p.rect(90, 44, 4, 1, "#3b3b40");
    cbWindow(p, 85, 60, 10, 14, { arch: true, frame: "#f1e6d4" });
    cbDoor(p, 82, 90, 16, 24, "#6d4c33", { double: true, trim: "#f1e6d4", arch: true });
    for (const wx of [18, 32, 46, 60, 112, 126, 140, 154]) for (const wy of [70, 92]) cbWindow(p, wx - 2, wy, 9, 12, { frame: "#f1e6d4" });
    for (const wx of [20, 104]) cbHedge(p, s, wx, 118, 56, 5);
    p.ellipse(32, 152, 26, 2, "rgba(25, 30, 45, 0.28)");                       // the school bus
    p.rect(6, 130, 50, 18, "#f6c12c"); p.rect(6, 130, 50, 1, "#ffe07a"); p.rect(8, 128, 46, 2, "#f6c12c");
    for (let x = 10; x < 50; x += 7) { p.rect(x, 133, 5, 5, "#a9d9ee"); p.px(x, 133, "#e6f7fd"); }
    p.rect(6, 140, 50, 2, "#2b2b2b"); p.rect(52, 133, 4, 7, "#a9d9ee");
    p.rect(55, 143, 2, 2, "#fff2b0"); p.rect(5, 143, 2, 2, "#e63946");
    p.rect(2, 135, 4, 4, "#e63946");                                           // the stop sign
    for (const wx of [12, 44]) { p.rect(wx, 146, 7, 6, "#26262b"); p.rect(wx + 2, 148, 3, 2, "#9a9aa2"); }
    for (const bx of [122, 134]) {                                             // bikes in a rack
      for (const wx of [bx, bx + 8]) { p.ellipse(wx, 136, 3, 3, "#3d3d45"); p.clear(wx - 1, 135, 2, 2); }
      p.rect(bx, 133, 8, 1, bx === 122 ? "#2a9d8f" : "#e76f51"); p.rect(bx + 3, 131, 3, 1, "#2b2b2b");
    }
    p.rect(120, 138, 26, 1, "#8d939c");
    cbFlag(p, 164, 150, 32, "#2f6fd1", "#f4f1ea");
    cbPerson(p, 66, 140, "#e76f51", 8); cbPerson(p, 104, 146, "#9b5de5", 9); cbPerson(p, 110, 147, "#52b788", 10);
    cbFinish(p, () => {
      cbLawn(p, s, 5);
      cbPaving(p, 78, 116, 24, 40, "#dcd4c4", 6, 5);
      cbAsphalt(p, 0, 124, 64, 32, 5);
    });
  },

  // A sandstone college: a long hall under a tiled roof, a spire with a round stained-glass window, ivy
  college(p, s) {
    cbHouseWall(p, 72, 28, 36, 90, "#e3cfa9", "stone", "#a88c66");
    drawRoof(p, 90, 0, 29, 1, 22, "#5d6b7a");
    cbHouseWall(p, 6, 72, 66, 46, "#e3cfa9", "stone", "#a88c66");
    cbHouseWall(p, 108, 72, 66, 46, "#e3cfa9", "stone", "#a88c66");
    drawRoof(p, 39, 52, 73, 26, 36, "#7a4b35");
    drawRoof(p, 141, 52, 73, 26, 36, "#7a4b35");
    p.ellipse(90, 46, 9, 9, "#f6ead2"); p.ellipse(90, 46, 8, 8, "#6b8fb8");   // the round window
    const glass = ["#e63946", "#ffd93d", "#52b788", "#9b5de5", "#5fa8d3", "#f4a261"];
    for (let a = 0; a < 6; a++) {
      for (let r = 2; r < 8; r++) p.px(90 + Math.round(Math.cos(a * 1.047) * r), 46 + Math.round(Math.sin(a * 1.047) * r), "#f6ead2");
      p.px(90 + Math.round(Math.cos(a * 1.047 + 0.52) * 5), 46 + Math.round(Math.sin(a * 1.047 + 0.52) * 5), glass[a]);
    }
    p.ellipse(90, 46, 2, 2, "#ffd93d");
    cbWindow(p, 85, 64, 10, 14, { arch: true, frame: "#f6ead2" });
    cbDoor(p, 82, 94, 16, 24, "#6d4c33", { double: true, trim: "#f6ead2", arch: true });
    for (const wx of [14, 30, 46, 60, 114, 128, 144, 160]) cbWindow(p, wx - 2, 84, 8, 16, { arch: true, frame: "#f6ead2" });
    for (let i = 0; i < 70; i++) {                                             // ivy on the left wall
      const ix = 6 + Math.floor(hash(i * 3.3) * 26), iy = 76 + Math.floor(hash(i * 7.1) * 40);
      if (iy > 112 - (ix - 6) * 0.6 || hash(i) > 0.3) p.rect(ix, iy, 2, 2, hash(i * 1.7) > 0.5 ? s.leaf(0) : shade(s.leaf(0), -0.2));
    }
    cbHedge(p, s, 112, 122, 60, 6);
    cbTree(p, s, 24, 148, 12, 6); cbTree(p, s, 156, 152, 12, 7);
    cbBench(p, 120, 146); cbBench(p, 44, 146, "#8a5a33");
    cbPerson(p, 66, 138, "#7b2d3a", 11); cbPerson(p, 110, 142, "#3d5a80", 12); cbPerson(p, 72, 150, "#e9c46a", 13);
    cbFinish(p, () => {
      cbLawn(p, s, 6, 44);
      cbPaving(p, 78, 120, 24, 36, "#e2d7c1", 6, 6);
      cbPaving(p, 30, 136, 120, 8, "#e2d7c1", 6, 7);
    });
  },

  // White modern panels, glass bands, solar panels, a satellite dish and an observatory dome
  research(p, s) {
    p.ellipse(146, 66, 25, 22, "#c9d2dc");                                    // the observatory dome
    p.ellipse(140, 58, 12, 10, "#e1e8ef"); p.ellipse(136, 54, 4, 3, "#f6f9fb");
    p.ellipse(154, 72, 12, 8, "#b2bcc8");
    p.rect(144, 44, 6, 22, "#2b3140"); p.rect(146, 46, 2, 4, "#8d99ae");
    cbBlock(p, 120, 64, 52, 52, { wall: "#dfe6ec", roof: "#c9d2dc", texture: "panel", roofDepth: 0, trim: "#ffffff", base: "#8f9aa6" });
    cbWindow(p, 136, 84, 20, 10, { cross: false, frame: "#ffffff" });
    cbBlock(p, 8, 38, 112, 78, { wall: "#eef1f4", roof: "#a9b4c0", texture: "panel", trim: "#ffffff", base: "#8f9aa6" });
    for (let i = 0; i < 4; i++) {                                              // solar panels on the roof
      const sx = 14 + i * 13;
      p.rect(sx, 41, 11, 7, "#2f4a7a");
      for (let k = 0; k < 11; k += 3) p.rect(sx + k, 41, 1, 7, "#5a7ab3");
      p.rect(sx, 44, 11, 1, "#5a7ab3"); p.px(sx + 1, 41, "#9fbbe8");
    }
    p.rect(98, 30, 2, 16, "#8d99ae"); p.ellipse(99, 30, 9, 5, "#e1e8ef");    // the satellite dish
    p.ellipse(100, 31, 7, 3, "#c9d2dc"); p.rect(99, 23, 1, 8, "#55555d"); p.px(99, 22, "#e63946");
    for (const by of [60, 82]) {                                               // the glass bands
      for (let i = 0; i < 14; i++) p.rect(8, by + i, 112, 1, mixColor("#cdeefa", "#4f8cbc", i / 13));
      for (let x = 8; x < 120; x += 10) p.rect(x, by, 1, 14, "#ffffff");
      for (let i = 0; i < 14; i++) for (let x = 14; x < 118; x += 20) p.px(x + 13 - i, by + i, "rgba(255, 255, 255, 0.45)");
      p.rect(8, by + 14, 112, 1, "#c9d2dc");
    }
    p.rect(44, 98, 32, 3, "#ffffff"); p.rect(44, 101, 32, 2, "rgba(30, 20, 40, 0.25)");   // the entrance
    cbDoor(p, 50, 104, 20, 12, "#8f9aa6", { glass: true, double: true, trim: "#ffffff" });
    p.ellipse(28, 136, 7, 7, "#9aa3b2"); p.ellipse(28, 136, 7, 2, "#e63946");  // an atom sculpture
    p.ellipse(28, 136, 2, 7, "#5fa8d3"); p.ellipse(28, 136, 2, 2, "#ffd93d"); p.rect(26, 142, 5, 6, "#c9d2dc");
    cbTree(p, s, 166, 150, 10, 8);
    cbBench(p, 100, 146, "#8d99ae");
    cbPerson(p, 64, 140, "#f8f8f8", 14); cbPerson(p, 80, 146, "#f8f8f8", 15, "#5c4033"); cbPerson(p, 128, 136, "#5fa8d3", 16);
    cbFinish(p, () => { cbLawn(p, s, 7); cbPaving(p, 40, 116, 100, 40, "#e8ecef", 10, 8); });
  },

  // A tall white hospital: a red cross, rows of windows, a helipad on the roof, an ambulance
  hospital(p, s) {
    cbBlock(p, 22, 8, 136, 108, { wall: "#f6f7f8", roof: "#c3ccd6", texture: "panel", roofDepth: 22, trim: "#ffffff", base: "#9aa6b2" });
    p.ellipse(120, 19, 14, 7, "#8d99ae"); p.ellipse(120, 19, 12, 5, "#a5b0bf");   // the helipad
    p.rect(115, 16, 2, 7, "#f4f1ea"); p.rect(123, 16, 2, 7, "#f4f1ea"); p.rect(115, 19, 10, 1, "#f4f1ea");
    p.rect(36, 14, 18, 9, "#b8bec8"); for (let x = 38; x < 52; x += 3) p.rect(x, 16, 1, 6, "#8d95a1");
    p.rect(78, 36, 24, 22, "#ffffff"); p.rect(78, 36, 24, 1, "#e1e5ea");       // the red cross
    p.rect(86, 39, 8, 16, "#e63946"); p.rect(82, 43, 16, 8, "#e63946"); p.rect(86, 39, 8, 1, "#ff7a84"); p.rect(82, 43, 4, 1, "#ff7a84");
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
      const wx = 30 + c * 16;
      if (wx > 70 && wx < 104 && r < 2) continue;
      cbWindow(p, wx, 40 + r * 18, 10, 9, { frame: "#e1e5ea", sill: "#c9d2dc", cross: false, curtain: (r + c) % 3 === 0 ? "#bfe3d4" : null });
    }
    p.rect(58, 92, 64, 5, "#ffffff"); p.rect(58, 95, 64, 2, "#e63946"); p.rect(58, 97, 64, 2, "rgba(30, 20, 40, 0.25)");   // the canopy
    p.rect(60, 97, 2, 19, "#c9d2dc"); p.rect(118, 97, 2, 19, "#c9d2dc");
    cbDoor(p, 76, 100, 28, 16, "#9aa6b2", { glass: true, double: true, trim: "#e1e5ea" });
    p.ellipse(141, 151, 17, 2, "rgba(25, 30, 45, 0.28)");                     // the ambulance
    p.rect(124, 128, 34, 20, "#fbfbfc"); p.rect(124, 128, 34, 1, "#ffffff");
    p.rect(150, 132, 8, 7, "#a9d9ee"); p.rect(124, 140, 34, 3, "#e63946");
    p.rect(134, 131, 7, 2, "#e63946"); p.rect(136, 129, 3, 6, "#e63946");
    p.rect(138, 125, 4, 3, "#e63946"); p.rect(142, 125, 4, 3, "#3d7be0");
    for (const wx of [128, 148]) { p.rect(wx, 145, 7, 6, "#26262b"); p.rect(wx + 2, 147, 3, 2, "#9a9aa2"); }
    cbTree(p, s, 12, 142, 11, 9); cbTree(p, s, 36, 150, 9, 10);
    cbBench(p, 50, 140);
    cbPerson(p, 96, 134, "#5fa8d3", 17); cbPerson(p, 104, 140, "#bfe3d4", 18);
    cbFinish(p, () => {
      cbLawn(p, s, 8);
      cbAsphalt(p, 58, 120, 122, 36, 8);
      for (let x = 76; x < 104; x += 4) p.rect(x, 121, 2, 10, "#ece8dd");   // a crosswalk to the door
    });
  },

  // The Adoption Center: a cozy cottage with a paw sign, flower boxes and a play yard with pets
  shelter(p, s) {
    p.rect(84, 22, 9, 18, "#a65a3c"); p.rect(83, 20, 11, 3, "#7d4029");      // the chimney
    for (let y = 24; y < 40; y += 4) p.rect(84, y, 9, 1, "#8c4a30");
    cbHouseWall(p, 12, 56, 90, 60, "#f3d8ab", "siding", "#b88a5a");
    drawRoof(p, 57, 26, 58, 8, 52, "#c0604a");
    p.ellipse(57, 45, 10, 9, "#8a5a33"); p.ellipse(57, 45, 9, 8, "#fff4dc"); // the paw sign
    p.ellipse(57, 48, 4, 3, "#c0604a");
    for (const [tx, ty] of [[51, 43], [54, 40], [59, 40], [62, 43]]) p.rect(tx, ty, 3, 3, "#c0604a");
    cbWindow(p, 22, 70, 14, 14, { frame: "#ffffff", shutters: "#5a9a6a", box: s.plant.flowers, curtain: "#f4a0a0" });
    cbWindow(p, 78, 70, 14, 14, { frame: "#ffffff", shutters: "#5a9a6a", box: s.plant.flowers, curtain: "#f4a0a0" });
    cbDoor(p, 50, 84, 14, 32, "#8b5a3c", { trim: "#ffffff" });
    p.ellipse(57, 92, 3, 3, "#ffe9a8"); p.px(56, 91, "#ffffff");               // a round window in the door
    p.rect(44, 86, 2, 3, "#ffe08a"); p.rect(68, 86, 2, 3, "#ffe08a");         // porch lights
    drawBush(p, 40, 118, 6, s.seasonId, 3); drawBush(p, 74, 118, 6, s.seasonId, 4);
    const picket = (x0, x1, y) => {
      p.rect(x0, y - 6, x1 - x0, 1, "#e6e0d4"); p.rect(x0, y - 3, x1 - x0, 1, "#e6e0d4");
      for (let x = x0; x < x1; x += 4) { p.rect(x, y - 8, 2, 8, "#fbf8f2"); p.px(x, y - 9, "#fbf8f2"); p.px(x + 1, y - 8, "#d8d2c6"); }
    };
    picket(110, 176, 72);                                                     // the play yard's back fence
    p.rect(148, 76, 22, 16, "#b5523b"); p.rect(148, 76, 22, 1, "#d06a52");    // the doghouse
    for (let i = 0; i < 6; i++) p.rect(146 + i, 76 - i, 26 - i * 2, 1, "#6d4c33");
    p.rect(155, 82, 8, 10, "#2b1d14"); p.ellipse(159, 82, 4, 2, "#2b1d14");
    cbDog(p, 122, 104, "#d9a04e"); cbDog(p, 152, 118, "#5b4636", true); cbCat(p, 134, 90, "#9a9a9a");
    p.ellipse(140, 112, 2, 2, "#e63946"); p.px(139, 111, "#ff9aa2");          // a ball
    p.ellipse(166, 104, 4, 2, "#5fa8d3"); p.ellipse(166, 103, 3, 1, "#c98a4a");   // a food bowl
    for (let y = 72; y < 134; y += 4) { p.rect(110, y, 2, 4, "#fbf8f2"); p.rect(174, y, 2, 4, "#fbf8f2"); }
    picket(110, 176, 136);
    cbTree(p, s, 160, 52, 12, 11);
    cbPerson(p, 30, 142, "#e76f51", 19); cbDog(p, 38, 144, "#f2e6d0");        // someone taking a new friend home
    cbPerson(p, 84, 138, "#2a9d8f", 20);
    cbFinish(p, () => {
      cbLawn(p, s, 9, 50);
      for (let i = 0; i < 6; i++) { p.ellipse(57 + (i % 2) * 3, 122 + i * 6, 5, 2, "#d6cfc2"); p.ellipse(57 + (i % 2) * 3, 121 + i * 6, 4, 1, "#e8e2d6"); }
      p.field(111, 72, 64, 64, (x, y) => (hash(x * 1.3 + y * 2.9) > 0.92 ? "#b89a6a" : null));   // worn spots in the yard
    });
  },

  // A small white shop: a green cross sign, a striped awning, shelves in the window
  pharmacy(p, s) {
    p.rect(88, 18, 3, 26, "#6b6b75");                                         // the lit cross on the roof
    p.rect(82, 12, 15, 15, "#ffffff"); p.rect(82, 12, 15, 1, "#e1e5ea");
    p.rect(87, 14, 5, 11, "#2bb37a"); p.rect(84, 17, 11, 5, "#2bb37a"); p.rect(87, 14, 5, 1, "#7fe0b2");
    cbBlock(p, 24, 42, 132, 74, { wall: "#f4f1ea", roof: "#8fa69a", texture: "stucco", trim: "#2a9d8f", base: "#5f7f76" });
    for (const wx of [38, 62, 106, 130]) cbWindow(p, wx - 4, 60, 12, 10, { shutters: "#2a9d8f", box: s.plant.flowers });
    cbAwning(p, 26, 78, 128, 10, "#2a9d8f");
    for (const [wx, ww] of [[32, 50], [112, 38]]) {                           // shop windows with shelves
      cbWindow(p, wx, 92, ww, 20, { cross: false, frame: "#2a9d8f" });
      for (const sy of [98, 105]) {
        p.rect(wx, sy, ww, 1, "#d6cfc2");
        for (let k = 2; k < ww - 2; k += 3) p.rect(wx + k, sy - 3, 2, 3, ["#e63946", "#ffd93d", "#5fa8d3", "#ffffff", "#2bb37a", "#f4a0c0"][Math.floor(hash(k * 3.3 + sy + wx) * 6)]);
      }
    }
    cbDoor(p, 88, 92, 16, 24, "#2a9d8f", { glass: true });
    p.rect(158, 64, 8, 1, "#3d3d45"); p.rect(160, 65, 12, 12, "#ffffff");    // the hanging sign
    p.rect(164, 66, 4, 10, "#2bb37a"); p.rect(161, 69, 10, 4, "#2bb37a");
    cbTree(p, s, 12, 140, 11, 12); cbTree(p, s, 170, 148, 10, 13);
    cbBench(p, 120, 140);
    for (const px of [30, 140]) { p.rect(px, 124, 12, 7, "#c8c0b2"); p.rect(px, 124, 12, 1, "#ddd6ca"); drawBush(p, px + 6, 125, 5, s.seasonId, px); }
    cbPerson(p, 76, 134, "#f4a261", 21); cbPerson(p, 98, 146, "#9b5de5", 22);
    cbFinish(p, () => { cbLawn(p, s, 10); cbPaving(p, 20, 116, 140, 22, "#dcd4c4", 7, 10); cbPaving(p, 86, 138, 20, 18, "#dcd4c4", 7, 11); });
  },

  // A glass mall: a glass peak over the entrance, little shops with awnings, banners, a parking lot
  shopping(p, s) {
    for (const [bx, c] of [[16, "#e63946"], [40, "#ffd93d"], [136, "#2a9d8f"], [160, "#ff7eb6"]]) {   // banners
      p.rect(bx, 12, 1, 20, "#6b6b75"); p.px(bx, 11, "#ffd76a");
      for (let i = 0; i < 7; i++) p.rect(bx + 1, 13 + i, Math.max(1, 8 - i), 1, c);
    }
    cbBlock(p, 4, 30, 172, 84, { wall: "#d4dce6", roof: "#6c7686", texture: "panel", trim: "#f4f1ea", base: "#5c6678" });
    for (let y = 0; y < 30; y++) {                                            // the glass peak
      const half = 3 + Math.round(y * 0.9);
      for (let x = 90 - half; x < 90 + half; x++) p.px(x, 14 + y, (x - 90 + y) % 6 === 0 || (x - 90 - y) % 6 === 0 ? "#e6f6ff" : mixColor("#bfe6f5", "#6aa6cf", y / 29));
    }
    for (let i = 0; i < 64; i++) p.rect(64, 46 + i, 52, 1, mixColor("#cdeefa", "#4f8cbc", i / 63));   // the glass front
    for (let x = 64; x <= 116; x += 9) p.rect(x, 46, 1, 64, "#f4f8fb");
    for (let y = 46; y < 110; y += 14) p.rect(64, y, 52, 1, "#f4f8fb");
    for (let i = 0; i < 60; i++) p.px(70 + Math.floor(i * 0.6), 104 - i, "rgba(255, 255, 255, 0.45)");
    p.rect(60, 44, 60, 3, "#7b4fc9"); p.rect(60, 44, 60, 1, "#a07ae6");
    p.rect(78, 92, 24, 18, "#2b3148");                                       // the revolving door
    p.rect(80, 94, 20, 16, "#a9d9ee"); p.rect(89, 94, 2, 16, "#5c6678"); p.rect(80, 94, 20, 1, "#e6f7fd");
    const shops = [[8, "#ff7eb6", "#ffe1ee"], [34, "#ffd93d", "#fff6cf"], [120, "#2a9d8f", "#d9f5ef"], [146, "#f08a24", "#ffe6cc"]];
    for (const [sx, c, light] of shops) {                                     // the little shops
      cbBoard(p, sx, 50, 26, 8, light, c);
      for (let k = 4; k < 22; k += 4) p.rect(sx + k, 53, 2, 2, c);
      cbAwning(p, sx, 74, 26, 8, c);
      cbWindow(p, sx + 2, 86, 22, 20, { cross: false, frame: shade(c, -0.2) });
      for (let k = 0; k < 4; k++) p.rect(sx + 4 + k * 5, 98, 3, 6, ["#e63946", "#9b5de5", "#ffffff", "#5fa8d3"][(k + sx) % 4]);   // things on show
      cbWindow(p, sx + 3, 62, 8, 8, { frame: "#f4f1ea" }); cbWindow(p, sx + 15, 62, 8, 8, { frame: "#f4f1ea" });
    }
    cbCar(p, 8, 152, "#e63946"); cbCar(p, 74, 152, "#3d5a80", true); cbCar(p, 144, 152, "#ffd23d");
    cbPerson(p, 52, 130, "#9b5de5", 23); p.rect(57, 125, 3, 4, "#ff7eb6");   // shoppers with bags
    cbPerson(p, 112, 136, "#2a9d8f", 24); p.rect(117, 131, 3, 4, "#ffd93d");
    cbPerson(p, 120, 128, "#e76f51", 25);
    cbFinish(p, () => {
      cbLawn(p, s, 11, 14);
      cbPaving(p, 4, 114, 172, 14, "#dcd4c4", 7, 12);
      cbAsphalt(p, 0, 128, 180, 28, 11);
      cbParkingLines(p, 4, 176, 130, 24, 34);
    });
  },

  // A wooden market with a tall front, a striped awning and crates of fruit and vegetables
  grocery(p, s) {
    cbHouseWall(p, 22, 50, 136, 66, "#c48a52", "siding", "#7d5532");
    cbWall(p, 50, 30, 80, 20, "#c48a52", "siding", 3);                       // the tall front
    p.rect(48, 28, 84, 3, "#7d5532"); p.rect(48, 28, 84, 1, "#a8774a");
    p.rect(20, 48, 30, 3, "#7d5532"); p.rect(130, 48, 30, 3, "#7d5532");
    cbBoard(p, 58, 33, 64, 15, "#f4ead2", "#5c3d24");                         // the sign: an apple, a carrot, a bread
    p.ellipse(72, 41, 4, 4, "#e63946"); p.px(71, 38, "#ffb3b8"); p.rect(72, 35, 1, 2, "#5c3d24"); p.rect(73, 35, 3, 1, "#4f8a3c");
    for (let i = 0; i < 8; i++) p.rect(84 + i, 38 + Math.floor(i / 2), 2, 1, "#f08a24");
    p.rect(84, 36, 1, 2, "#4f8a3c"); p.rect(86, 35, 1, 3, "#4f8a3c");
    p.ellipse(108, 41, 7, 4, "#d9a04e"); p.ellipse(108, 40, 6, 3, "#e8b866");
    for (const x of [104, 108, 112]) p.rect(x, 39, 1, 2, "#b07a2e");
    cbAwning(p, 24, 62, 132, 11, "#52b788");
    for (const wx of [32, 106]) {                                             // windows with produce
      cbWindow(p, wx, 80, 42, 24, { cross: false, frame: "#7d5532" });
      for (let k = 0; k < 6; k++) p.ellipse(wx + 4 + k * 7, 100, 3, 2, ["#e63946", "#f08a24", "#6cbf4f", "#ffd93d"][(k + wx) % 4]);
      p.rect(wx, 102, 42, 2, "#8b5a2b");
    }
    cbDoor(p, 82, 80, 16, 36, "#3f7d5a", { glass: true, trim: "#7d5532" });
    const crate = (x, y, fruit, fruit2) => {
      p.rect(x, y, 16, 9, "#9a6b3f"); p.rect(x, y, 16, 1, "#b7834f"); p.rect(x, y + 4, 16, 1, "#7d5532");
      for (let k = 0; k < 4; k++) { p.ellipse(x + 2 + k * 4, y - 1, 2, 2, k % 2 ? fruit2 : fruit); p.px(x + 1 + k * 4, y - 2, "#ffffff"); }
    };
    const fall = s.seasonId === "fall";
    crate(28, 124, "#e63946", "#c92a3a"); crate(46, 124, "#f08a24", "#f6a94a"); crate(28, 136, "#6cbf4f", "#4f9a3a");
    crate(108, 124, fall ? "#e07a2a" : "#ffd93d", fall ? "#f09a4a" : "#f6e07a"); crate(126, 124, "#9b5de5", "#b07ae6");
    p.rect(150, 122, 2, 14, "#5c3d24"); p.rect(160, 122, 2, 14, "#5c3d24");   // the chalkboard
    p.rect(148, 118, 16, 12, "#2f3b35"); p.rect(148, 118, 16, 1, "#7d5532");
    for (const y of [121, 124, 127]) p.rect(150, y, 6 + (y % 3) * 2, 1, "#e8e4d8");
    cbCart(p, 72, 140);
    cbPerson(p, 64, 142, "#e9c46a", 26); cbPerson(p, 96, 138, "#3d5a80", 27);
    cbTree(p, s, 10, 146, 10, 14);
    cbFinish(p, () => {
      cbLawn(p, s, 12);
      p.field(20, 116, 140, 26, (x, y) => ((x - 20) % 14 === 0 || y === 116 ? "#7d5532" : hash(x * 0.7 + Math.floor((x - 20) / 14) * 13) > 0.9 ? "#a8774a" : "#b98656"));   // the wooden porch
      cbPaving(p, 82, 142, 16, 14, "#dcd4c4", 6, 13);
    });
  },

  // A stone bank with columns, a gold coin on the pediment, bronze doors and lamps
  bank(p, s) {
    cbBlock(p, 16, 50, 148, 66, { wall: "#e6dccb", roof: "#a69d8e", texture: "stone", trim: "#f6efe2", base: "#9c917f" });
    p.rect(50, 65, 80, 44, "#d6cab4"); p.rect(50, 65, 80, 4, "rgba(30, 20, 40, 0.22)");
    cbDoor(p, 82, 84, 16, 25, "#8a6a3a", { double: true, trim: "#e2a62f" });
    for (const cx of [53, 67, 106, 120]) {
      p.rect(cx, 70, 7, 38, "#fbf7ee"); p.rect(cx, 70, 1, 38, "#ffffff"); p.rect(cx + 5, 70, 2, 38, "#ddd3c0");
      for (let k = 2; k < 5; k += 2) p.rect(cx + k, 72, 1, 34, "#ece4d4");
      p.rect(cx - 1, 67, 9, 3, "#f4ecdc"); p.rect(cx - 1, 107, 9, 3, "#e3d9c6");
    }
    for (let y = 0; y < 18; y++) {                                            // the pediment
      const half = 6 + Math.round(y * 2.4);
      p.rect(90 - half, 48 + y, half * 2, 1, "#f8f1e2");
      if (y > 3) p.rect(90 - half + 6, 48 + y, half * 2 - 12, 1, "#e8dcc6");
    }
    p.rect(44, 65, 92, 3, "#fffaf0");
    p.ellipse(90, 58, 6, 6, "#b8841f"); p.ellipse(90, 58, 5, 5, "#f2c14e");   // the gold coin
    p.rect(89, 55, 2, 7, "#b8841f"); p.rect(88, 56, 4, 1, "#b8841f"); p.rect(88, 59, 4, 1, "#b8841f"); p.px(87, 55, "#fff0b0");
    for (const wx of [24, 38, 136, 150]) { cbWindow(p, wx - 2, 74, 9, 22, { frame: "#f6efe2", arch: true }); for (let k = 0; k < 9; k += 3) p.rect(wx - 2 + k, 90, 1, 6, "#3d3d45"); }
    for (let i = 0; i < 4; i++) p.rect(48 - i * 3, 109 + i * 2, 84 + i * 6, 2, i % 2 ? "#e6ddcd" : "#f4ecdc");
    cbLamp(p, 40, 128); cbLamp(p, 140, 128);
    for (const tx of [28, 152]) { p.rect(tx - 4, 124, 9, 6, "#9c917f"); p.ellipse(tx, 119, 5, 5, shade(s.leaf(1), -0.3)); p.ellipse(tx, 118, 4, 4, s.leaf(1)); p.px(tx - 2, 116, shade(s.leaf(1), 0.3)); }
    cbTree(p, s, 10, 150, 10, 15); cbTree(p, s, 170, 150, 10, 16);
    cbPerson(p, 72, 140, "#3d3d45", 28, "#2b2b2b"); cbPerson(p, 112, 146, "#e9c46a", 29);
    cbFinish(p, () => { cbLawn(p, s, 13); cbPaving(p, 30, 116, 120, 40, "#ddd3c2", 10, 14); });
  },

  // A tall purple hotel: balconies, warm windows with curtains, a glowing sign, a red carpet, a taxi
  hotel(p, s) {
    cbBlock(p, 42, 4, 96, 112, { wall: "#8a5c86", roof: "#4a3557", texture: "brick", trim: "#f1e3c8", base: "#4a3557" });
    p.rect(52, 7, 12, 6, "#6b4a70"); p.rect(52, 7, 12, 1, "#9a7aa0");        // a water tank on the roof
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const wx = 50 + c * 17, wy = 22 + r * 15;
      cbWindow(p, wx, wy, 10, 9, { frame: "#f1e3c8", lit: hash(r * 5.3 + c * 1.7) > 0.6, curtain: ["#e9a5a0", "#f4d58d", "#a5c9e9"][(r + c) % 3], cross: false });
      if (r % 2 === 1) {                                                     // balconies
        p.rect(wx - 3, wy + 10, 16, 1, "#2e2e35");
        for (let k = 0; k < 16; k += 2) p.rect(wx - 3 + k, wy + 7, 1, 4, "#3d3d45");
        p.rect(wx - 3, wy + 7, 16, 1, "#2e2e35");
      }
    }
    p.rect(140, 26, 2, 1, "#3d3d45"); p.rect(140, 74, 2, 1, "#3d3d45");      // the glowing sign
    cbBoard(p, 142, 18, 14, 64, "#ffd23d", "#b8841f");
    bigText(p, "H", 146, 22, "#8a2c5c"); bigText(p, "O", 146, 34, "#8a2c5c"); bigText(p, "T", 146, 46, "#8a2c5c");
    bigText(p, "E", 146, 58, "#8a2c5c"); bigText(p, "L", 146, 70, "#8a2c5c");
    p.rect(64, 96, 52, 5, "#c0392b"); for (let x = 64; x < 116; x += 4) p.rect(x, 101, 2, 2, "#c0392b");   // the canopy
    p.rect(64, 96, 52, 1, "#e85a4a"); p.rect(64, 103, 52, 2, "rgba(30, 20, 40, 0.25)");
    p.rect(66, 101, 2, 15, "#e2a62f"); p.rect(112, 101, 2, 15, "#e2a62f");
    cbDoor(p, 80, 104, 20, 12, "#e2a62f", { glass: true, double: true, trim: "#e2a62f" });
    for (const tx of [58, 120]) { p.rect(tx - 3, 124, 7, 6, "#e2a62f"); p.ellipse(tx, 115, 4, 4, shade(s.leaf(0), -0.3)); p.ellipse(tx, 121, 4, 3, shade(s.leaf(0), -0.3)); p.ellipse(tx, 114, 3, 3, s.leaf(0)); p.ellipse(tx, 120, 3, 2, s.leaf(0)); }
    p.rect(26, 126, 16, 2, "#e2a62f"); p.rect(26, 112, 1, 14, "#e2a62f"); p.rect(41, 112, 1, 14, "#e2a62f"); p.rect(26, 112, 16, 1, "#e2a62f");   // a luggage cart
    p.rect(28, 118, 8, 8, "#5fa8d3"); p.rect(36, 120, 5, 6, "#e9a5a0"); p.rect(29, 114, 6, 4, "#e9c46a");
    p.px(27, 129, "#2b2b2b"); p.px(40, 129, "#2b2b2b");
    cbCar(p, 132, 152, "#ffd23d", true);                                       // a taxi
    for (let k = 0; k < 27; k += 2) p.px(132 + k, 146, "#2b2b2b");
    p.rect(141, 137, 8, 2, "#2b2b2b");
    cbPerson(p, 104, 130, "#c0392b", 30, "#2b2b2b"); p.rect(105, 116, 3, 1, "#c0392b");   // the doorman
    cbPerson(p, 76, 138, "#f4f1ea", 31);
    cbTree(p, s, 14, 142, 12, 17); cbTree(p, s, 166, 118, 10, 18);
    cbFinish(p, () => {
      cbLawn(p, s, 14);
      cbPaving(p, 24, 116, 132, 40, "#d6cdbd", 8, 15);
      p.rect(80, 116, 20, 40, "#b8323b"); p.rect(80, 116, 1, 40, "#e2a62f"); p.rect(99, 116, 1, 40, "#e2a62f");   // the red carpet
    });
  },

  // A brick bistro: warm windows, a red awning, a patio with umbrellas and string lights
  restaurant(p, s) {
    p.rect(30, 24, 10, 20, "#7d3a2e"); p.rect(29, 22, 12, 3, "#4d2a24");     // the chimney and its smoke
    for (const [sx, sy, r] of [[36, 16, 4], [40, 10, 5], [46, 4, 4]]) p.ellipse(sx, sy, r, r - 1, "rgba(240, 240, 245, 0.55)");
    cbBlock(p, 10, 42, 112, 74, { wall: "#a84a3a", roof: "#4d2a24", texture: "brick", trim: "#f1e3c8", base: "#4d2a24" });
    for (const wx of [22, 46, 86, 106]) cbWindow(p, wx - 4, 60, 12, 10, { shutters: "#2f5a3a", box: s.plant.flowers, frame: "#f1e3c8" });
    cbAwning(p, 12, 76, 108, 11, "#c0392b", "#f6ead2");
    for (const wx of [18, 80]) {                                              // warm windows, with diners inside
      cbWindow(p, wx, 92, 34, 18, { lit: true, cross: false, frame: "#4d2a24" });
      for (const [dx, c] of [[6, "#2a9d8f"], [24, "#e9c46a"]]) { p.rect(wx + dx, 102, 4, 6, c); p.rect(wx + dx + 1, 99, 2, 3, "#d9a27a"); }
      p.rect(wx + 11, 104, 10, 2, "#f6ead2"); p.px(wx + 15, 102, "#ffd93d");
    }
    cbDoor(p, 60, 90, 14, 26, "#4d2a24", { trim: "#f1e3c8" });
    p.rect(124, 58, 8, 1, "#2e2e35"); p.ellipse(130, 66, 6, 6, "#2e2e35");    // the hanging chef-hat sign
    p.ellipse(130, 66, 5, 5, "#f6ead2"); p.ellipse(130, 64, 3, 2, "#ffffff"); p.rect(128, 66, 5, 3, "#ffffff");
    p.rect(172, 76, 2, 50, "#5c3d24");                                        // string lights over the patio
    for (let x = 120; x < 172; x++) { const y = 80 + Math.round(Math.sin(((x - 120) / 52) * Math.PI) * 6); p.px(x, y, "#3d3d45"); if (x % 5 === 0) p.px(x, y + 1, x % 10 ? "#ffd93d" : "#ff9a5a"); }
    for (const [tx, c] of [[136, "#ffd93d"], [160, "#2a9d8f"]]) {             // tables with umbrellas
      p.rect(tx, 110, 1, 20, "#6b6b75");
      for (let i = 0; i < 5; i++) p.rect(tx - 2 - i * 2, 106 + i, 5 + i * 4, 1, i % 2 ? shade(c, -0.15) : c);
      p.rect(tx - 7, 126, 15, 2, "#8b5a2b"); p.rect(tx - 6, 128, 1, 4, "#5c3d24"); p.rect(tx + 6, 128, 1, 4, "#5c3d24");
      p.rect(tx - 12, 124, 3, 8, "#3d3d45"); p.rect(tx + 11, 124, 3, 8, "#3d3d45");
      p.px(tx - 2, 125, "#f6ead2"); p.px(tx + 3, 125, "#c0392b");
    }
    cbPerson(p, 120, 132, "#9b5de5", 32); cbPerson(p, 146, 132, "#e76f51", 33);
    p.rect(80, 124, 2, 12, "#5c3d24"); p.rect(88, 124, 2, 12, "#5c3d24");    // the menu board
    p.rect(78, 118, 14, 12, "#2f3b35"); p.rect(78, 118, 14, 1, "#5c3d24");
    for (const y of [121, 124, 127]) p.rect(80, y, 5 + (y % 4), 1, "#e8e4d8");
    for (let x = 122; x < 176; x += 9) drawBush(p, x + 4, 146, 5, s.seasonId, x);
    cbTree(p, s, 12, 146, 10, 19);
    cbFinish(p, () => {
      cbLawn(p, s, 15);
      p.field(118, 100, 62, 42, (x, y) => ((y - 100) % 6 === 0 ? "#8a5f3a" : hash(Math.floor((x + (Math.floor((y - 100) / 6) % 2) * 9) / 18) * 7.1 + Math.floor((y - 100) / 6)) > 0.7 ? "#b5865a" : "#a87a4f"));   // the wooden deck
      cbPaving(p, 56, 116, 22, 40, "#dcd4c4", 6, 16);
    });
  },

  // A wide white supermarket: a red sign with a cart, posters in the windows, carts and a parking lot
  supermarket(p, s) {
    cbBlock(p, 6, 26, 168, 74, { wall: "#f2f0ea", roof: "#a5afba", texture: "panel", trim: "#e63946", base: "#7d8794" });
    for (let x = 20; x < 160; x += 30) { p.rect(x, 29, 10, 6, "#c9ced6"); p.rect(x, 29, 10, 1, "#e1e5ea"); }   // fans on the roof
    p.rect(6, 41, 168, 12, "#e63946"); p.rect(6, 41, 168, 1, "#ff7a84"); p.rect(6, 52, 168, 1, "#a82a33");   // the red sign band
    for (let x = 12; x < 174; x += 24) if (x < 72 || x > 104) p.rect(x, 46, 12, 2, "#ffffff");
    p.rect(76, 42, 28, 10, "#e63946");
    for (let i = 0; i < 7; i++) p.rect(85 + i, 44, 1, 4, "#ffffff");           // the cart logo
    p.rect(82, 43, 3, 1, "#ffffff"); p.rect(85, 48, 7, 1, "#ffffff"); p.px(86, 50, "#ffffff"); p.px(91, 50, "#ffffff");
    for (const wx of [14, 122]) {
      cbWindow(p, wx, 62, 44, 26, { cross: false, frame: "#c9ced6" });
      p.rect(wx + 4, 66, 14, 10, "#ffd93d"); p.rect(wx + 6, 69, 10, 2, "#e63946"); p.rect(wx + 6, 72, 6, 1, "#e63946");   // sale posters
      p.rect(wx + 24, 66, 14, 10, "#6cbf4f"); p.ellipse(wx + 31, 71, 3, 3, "#e63946"); p.px(wx + 31, 67, "#3f7d32");
    }
    p.rect(64, 56, 52, 4, "#e63946"); p.rect(64, 60, 52, 2, "rgba(30, 20, 40, 0.25)");
    cbDoor(p, 70, 64, 40, 32, "#9aa6b2", { glass: true, double: true, trim: "#c9ced6" });
    for (let i = 0; i < 4; i++) cbCart(p, 14 + i * 5, 112);
    p.rect(150, 118, 22, 1, "#c9ced6"); p.rect(150, 118, 1, 8, "#c9ced6"); p.rect(171, 118, 1, 8, "#c9ced6");   // the cart corral
    cbCart(p, 156, 126); cbCart(p, 161, 126);
    cbCar(p, 10, 150, "#2a9d8f"); cbCar(p, 46, 150, "#f4a261", true); cbCar(p, 116, 150, "#3d5a80");
    cbPerson(p, 92, 134, "#e76f51", 34); cbCart(p, 97, 135);
    cbPerson(p, 72, 116, "#52b788", 35);
    cbTree(p, s, 88, 152, 8, 20);
    cbFinish(p, () => {
      cbLawn(p, s, 16, 12);
      cbPaving(p, 6, 100, 168, 22, "#dcd4c4", 8, 17);
      cbAsphalt(p, 0, 122, 180, 34, 17);
      cbParkingLines(p, 4, 176, 124, 30, 36);
      p.ellipse(88, 146, 9, 4, "#c9c3b8"); p.ellipse(88, 145, 8, 3, shade(s.lawn, -0.05));   // a little island with a tree
    });
  },
};

// A building's picture (drawn once per season, then remembered)
function cityBuildingPicture(type, seasonId = "summer") {
  return cachedPicture("building2|" + type + "|" + seasonId, CB_W, CB_H, (p) => {
    cbShadows = [];
    CITY_BUILDING_SPRITES[type](p, cbSeason(seasonId));
  });
}
