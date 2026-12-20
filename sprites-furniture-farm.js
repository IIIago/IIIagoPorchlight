// =========================================================
// FARMHOUSE FURNITURE SPRITES (2026-12-19): 20 pieces made ONLY with what your back garden gives.
// So there's no plank or metal here: everything is straw, baskets, pumpkins, flowers and fruit.
// Same rules as sprites-furniture.js (w, h, flat, wall, surface, small, draw), plus:
//   fine: 2 -> drawn at double detail: the picture is 2 × w wide and 2 × h high (room.js)
// What moves on them (a chick, a mouse, a bee...) is in cozy-life.js.
// =========================================================

const FARM_STRAW = "#e3bd5c", FARM_WICKER = "#b98350", FARM_LEAF = "#5c9a46";

// ---------------------------------------------------------
// The small parts they share
// ---------------------------------------------------------
// Straw: thin strands, lighter and darker, in a box
function farmStraw(p, x, y, w, h, seed = 1, color = FARM_STRAW) {
  p.rect(x, y, w, h, color);
  for (let yy = y; yy < y + h; yy += 2) {
    for (let xx = x; xx < x + w;) {
      const long = Math.min(x + w - xx, 4 + Math.floor(hash(xx * 1.7 + yy * 3.1 + seed) * 10));
      const down = yy + 1 < y + h && hash(xx + yy + seed) > 0.5 ? 1 : 0;
      p.rect(xx, yy + down, long, 1, shade(color, (hash(xx * 3.3 + yy * 1.9 + seed) - 0.5) * 0.45));
      xx += long + 1;
    }
  }
}

// A bale of hay: a light top, the front with two strings, straws sticking out
function farmBale(p, x, y, w, top, front, seed = 1) {
  farmStraw(p, x + 2, y, w - 4, top, seed, "#f0d27a");
  farmStraw(p, x, y + top, w, front, seed + 5, "#d9ae4a");
  p.rect(x, y + top, w, 1, "#f8e3a0");
  p.rect(x, y + top + front - 3, w, 3, "rgba(110,70,20,.28)");
  for (const at of [0.25, 0.73]) {
    const sx = x + Math.round(w * at);
    p.rect(sx, y, 2, top + front, "#b5623a");
    p.rect(sx, y, 1, top + front, "#d98a5c");
  }
  for (let i = 0; i < w / 7; i++) p.rect(x + 2 + Math.floor(hash(i * 3.7 + seed) * (w - 5)), y - 1 - (i % 2), 1 + (i % 2), 2, "#f0d27a");
}

// Basket weave
function farmWeave(p, x, y, w, h, color = FARM_WICKER) {
  p.rect(x, y, w, h, color);
  for (let yy = 0; yy + 2 < h + 1; yy += 3) {
    for (let xx = 0; xx < w; xx += 6) {
      const odd = (yy / 3) % 2 ? 3 : 0, long = Math.min(4, w - xx - odd);
      if (long > 0) {
        p.rect(x + xx + odd, y + yy, long, 1, shade(color, 0.28));
        if (yy + 1 < h) p.rect(x + xx + odd, y + yy + 1, long, 1, shade(color, 0.1));
      }
      if (yy + 2 < h) p.rect(x + xx, y + yy + 2, Math.min(6, w - xx), 1, shade(color, -0.2));
    }
  }
}

// A basket with round sides (its rim is at y)
function farmBasket(p, x, y, w, h, color = FARM_WICKER) {
  for (let i = 0; i < h; i += 3) {
    const inset = Math.round((i / h) ** 2 * w * 0.14);
    farmWeave(p, x + inset, y + i, w - inset * 2, Math.min(3, h - i), i % 6 ? color : shade(color, -0.06));
  }
  p.rect(x - 1, y - 1, w + 2, 4, shade(color, 0.12));
  p.rect(x - 1, y - 1, w + 2, 1, shade(color, 0.4));
  for (let i = 0; i < w; i += 4) p.rect(x + i, y + 1, 2, 1, shade(color, -0.22));
}

// A sunflower seen from the front: two rings of petals, the seeds in a spiral
function farmSunflower(p, cx, cy, r, turn = 0) {
  const n = r > 12 ? 18 : 12, petal = Math.max(2, Math.round(r * 0.22));
  for (const [far, color] of [[0.78, "#e8992c"], [0.66, "#ffcb3d"]]) {
    for (let i = 0; i < n; i++) {
      const a = ((i + (far > 0.7 ? 0.5 : 0) + turn) / n) * Math.PI * 2;
      for (const k of [0.8, 1, 1.18]) {
        const size = Math.max(1, Math.round(petal * (1.25 - Math.abs(k - 1) * 2.4)));
        p.ellipse(Math.round(cx + Math.cos(a) * r * far * k), Math.round(cy + Math.sin(a) * r * far * k), size, size, k > 1.1 ? shade(color, 0.22) : color);
      }
    }
  }
  const c = Math.round(r * 0.46), small = Math.max(1, Math.round(c * 0.6));
  p.ellipse(cx, cy, c, c, "#6b4226");
  p.ellipse(cx, cy, small, small, "#4c2d1a");
  for (let i = 0; i < c * 3; i++) {
    const a = i * 2.4, d = Math.sqrt(i / (c * 3)) * c * 0.85;
    p.px(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), i % 3 ? "#8d5a33" : "#b57a45");
  }
}

// A pumpkin with its ribs
function farmPumpkin(p, cx, cy, rx, ry, color = "#ea8529") {
  p.ellipse(cx, cy, rx, ry, shade(color, -0.16));
  const rib = Math.max(2, Math.round(rx * 0.34));
  for (const [dx, tone] of [[-0.66, -0.06], [0.66, -0.14], [-0.34, 0.06], [0.36, 0], [0, 0.14]]) {
    p.ellipse(Math.round(cx + dx * rx), cy, rib, Math.round(ry * (1 - Math.abs(dx) * 0.22)), shade(color, tone));
  }
  p.ellipse(Math.round(cx - rx * 0.38), Math.round(cy - ry * 0.45), Math.max(1, Math.round(rx * 0.14)), Math.max(1, Math.round(ry * 0.2)), shade(color, 0.42));
  p.rect(cx - 1, cy - ry - 4, 4, 6, "#5d7d33");
  p.rect(cx - 1, cy - ry - 4, 1, 6, "#86a854");
  p.rect(cx + 1, cy - ry - 5, 4, 2, "#5d7d33");
}

function farmStrawberry(p, cx, cy, r) {
  const top = cy - Math.round(r * 0.6);
  for (let i = 0; i <= r * 2; i++) {
    const t = i / (r * 2), half = Math.max(1, Math.round(r * Math.sqrt(Math.max(0, 1 - t ** 2.4))));
    p.rect(cx - half, top + i, half * 2, 1, shade("#e23b45", 0.08 - t * 0.25));
  }
  p.rect(cx - Math.round(r * 0.6), cy - Math.round(r * 0.2), Math.max(1, Math.round(r * 0.3)), Math.max(1, Math.round(r * 0.5)), "#ff8a8f");
  for (let i = 0; i < r; i++) p.px(cx - r + 2 + Math.floor(hash(i * 2.3 + cx) * (r * 2 - 4)), cy + Math.floor(hash(i * 5.1 + cy) * r * 0.8), "#ffe08a");
  p.rect(cx - Math.round(r * 0.7), top - 1, Math.round(r * 1.4), 2, FARM_LEAF);
  p.rect(cx, top - 3, 1, 3, "#3f7a30");
}

function farmApple(p, cx, cy, r, color = "#d8343c") {
  p.ellipse(cx, cy, r, r, shade(color, -0.12));
  p.ellipse(cx - 1, cy - 1, r - 1, r - 1, color);
  p.rect(cx - Math.round(r * 0.6), cy - Math.round(r * 0.6), 2, 2, "#ffb0a8");
  p.rect(cx, cy - r - 2, 1, 4, "#6b4226");
  p.rect(cx + 1, cy - r - 2, 3, 2, FARM_LEAF);
}

// A carrot, its leaves at the top (y = where the orange starts)
function farmCarrot(p, cx, y, h, w) {
  for (let i = -2; i <= 2; i++) for (let k = 0; k < 6; k++) p.px(cx + Math.round(i * k * 0.5), y - k, shade(FARM_LEAF, i % 2 ? 0.18 : 0));
  for (let i = 0; i < h; i++) {
    const half = Math.max(1, Math.round((w / 2) * (1 - (i / h) ** 1.6)));
    p.rect(cx - half, y + i, half * 2, 1, "#f08a2c");
    p.px(cx - half, y + i, "#ffb768");
    p.px(cx + half - 1, y + i, "#cf6d1b");
    if (i % 5 === 3 && half > 1) p.rect(cx - half + 1, y + i, half - 1, 1, "#d5701c");
  }
}

// One ear of wheat, from (x, y) up; lean = how far the tip goes to the side
function farmWheat(p, x, y, h, lean = 0) {
  for (let i = 0; i < h; i++) p.px(Math.round(x + lean * (i / h)), y - i, "#cf9f3a");
  for (let k = 0; k < 6; k++) {
    const i = h - 10 + k * 2, tx = Math.round(x + lean * (i / h));
    p.rect(tx - 2, y - i, 2, 2, "#f6d571");
    p.rect(tx + 1, y - i - 1, 2, 2, "#d9a63a");
  }
}

// A bow of ribbon
function farmBow(p, cx, cy, color) {
  for (const side of [-5, 5]) { p.ellipse(cx + side, cy, 4, 3, color); p.ellipse(cx + side, cy, 2, 1, shade(color, -0.3)); }
  p.rect(cx - 4, cy + 2, 3, 8, shade(color, -0.1));
  p.rect(cx + 2, cy + 2, 3, 7, shade(color, -0.1));
  p.rect(cx - 2, cy - 2, 4, 4, shade(color, 0.2));
}

// A glass jar with a cloth lid. inside = the color of what's in it
function farmJar(p, x, y, w, h, inside, cloth) {
  p.rect(x + 1, y + 6, w - 2, h - 6, inside);
  p.rect(x, y + 8, w, h - 10, inside);
  p.rect(x + 1, y + h - 5, w - 2, 4, shade(inside, -0.2));
  for (let i = 0; i < 4; i++) p.rect(x + 3 + Math.floor(hash(i * 3.1 + x) * (w - 7)), y + 10 + Math.floor(hash(i * 1.7 + y) * (h - 16)), 2, 2, shade(inside, 0.22));
  p.rect(x + 2, y + 8, 1, h - 12, "rgba(255,255,255,.75)");
  p.rect(x, y + 1, w, 4, cloth);
  p.rect(x - 1, y + 4, w + 2, 2, shade(cloth, -0.12));
  p.rect(x + 1, y, w - 2, 1, shade(cloth, 0.3));
  for (let i = 1; i < w; i += 4) p.rect(x + i, y + 1, 2, 2, "#ffffff");
}

Object.assign(FURNITURE_SPRITES, {

  // ================= ON THE WALL =================

  wheatWreath: {
    w: 34, h: 40, wall: true, fine: 2,
    draw(p, c) {
      for (let ring = 0; ring < 3; ring++) {                    // ears of wheat, round and round
        for (let i = 0; i < 34; i++) {
          const a = (i / 34) * Math.PI * 2 + ring * 0.09, r = 23 + (ring - 1) * 4, x = 34 + Math.cos(a) * r, y = 33 + Math.sin(a) * r;
          for (let k = -3; k <= 3; k++) p.rect(Math.round(x - Math.sin(a + 0.4) * k), Math.round(y + Math.cos(a + 0.4) * k), 2, 2, shade("#e3b64a", (hash(i * 3 + ring) - 0.4) * 0.4 + (k > 1 ? 0.18 : 0)));
        }
      }
      for (const [x, y] of [[14, 24], [52, 20], [20, 50], [47, 52]]) { p.ellipse(x, y, 3, 2, FARM_LEAF); p.ellipse(x + 4, y + 1, 2, 2, "#d8343c"); }
      farmBow(p, 34, 57, c.ribbon);
      p.outline(-0.5);
    },
  },

  harvestGarland: {
    w: 120, h: 30, wall: true, fine: 2,
    draw(p) {
      const sag = (x) => Math.round(6 + 22 * (1 - ((x - 120) / 116) ** 2));   // the rope hangs lower in the middle
      for (let x = 4; x < 236; x++) p.rect(x, sag(x), 1, 2, x % 4 < 2 ? "#e9c98a" : "#b98350");
      for (let i = 0; i < 11; i++) {
        const x = 15 + i * 21, y = sag(x) + 2;
        if (i % 4 === 0) farmCarrot(p, x, y + 5, 20, 9);
        else if (i % 4 === 2) farmPumpkin(p, x, y + 11, 10, 7);
        else {                                                                // a little bunch of wheat
          for (let k = -3; k <= 3; k++) for (let j = 0; j < 18; j++) p.rect(Math.round(x + k * (0.6 + Math.abs(j - 5) / 7)), y + j, 1, 1, shade("#e3bd5c", (hash(k * 3 + j) - 0.4) * 0.4));
          p.rect(x - 3, y + 4, 7, 3, "#c8433a");
        }
      }
      for (const x of [5, 234]) p.ellipse(x, sag(x) + 1, 3, 3, "#c8433a");
      p.outline(-0.5);
    },
  },

  sunflowerMirror: {
    w: 48, h: 48, wall: true, fine: 2,
    draw(p) {
      for (const [far, n, color, turn] of [[40, 22, "#e8992c", 0], [36, 20, "#ffcb3d", 0.15]]) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + turn;
          for (const k of [0.8, 0.92, 1.04]) p.ellipse(Math.round(48 + Math.cos(a) * far * k), Math.round(48 + Math.sin(a) * far * k), k > 1 ? 3 : 5, k > 1 ? 3 : 5, k > 1 ? shade(color, 0.25) : color);
        }
      }
      p.ellipse(48, 48, 30, 30, "#8d5a33");                       // a ring of seeds around the glass
      for (let i = 0; i < 70; i++) p.px(Math.round(48 + Math.cos(i * 0.09) * 28), Math.round(48 + Math.sin(i * 0.09) * 28), i % 2 ? "#b57a45" : "#6b4226");
      p.ellipse(48, 48, 25, 25, "#bfe0ea");
      p.ellipse(46, 46, 22, 22, "#d6eef4");
      p.ellipse(52, 58, 15, 10, "#b0d4e0");
      for (let i = 0; i < 16; i++) { p.rect(34 + i, 50 - i, 3, 1, "#ffffff"); if (i < 10) p.rect(44 + i, 52 - i, 2, 1, "#ffffff"); }
      p.outline(-0.5);
    },
  },

  dryingRack: {
    w: 66, h: 44, wall: true, fine: 2,
    draw(p) {
      for (const x of [20, 110]) { p.rect(x, 2, 2, 10, "#c9a05e"); p.ellipse(x + 1, 3, 3, 2, "#8a5c36"); }
      for (let x = 4; x < 128; x++) {                             // a thick braid of straw
        p.rect(x, 11, 1, 5, shade("#d9ae4a", x % 8 < 4 ? 0.12 : -0.12));
        if (x % 16 === 0) p.rect(x, 10, 2, 7, "#b5623a");
      }
      const bunch = (x, kind) => {                                // a bunch hanging upside down
        for (let k = -4; k <= 4; k++) for (let j = 0; j < 30; j++) p.px(Math.round(x + k * (0.35 + j * 0.052)), 18 + j, shade(kind === "wheat" ? "#d9ae4a" : "#6f9a4d", (hash(k * 5 + j * 0.7) - 0.5) * 0.4));
        p.rect(x - 3, 20, 6, 4, "#b5623a");
        if (kind === "sun") for (const [dx, y] of [[-9, 52], [9, 55], [0, 66]]) farmSunflower(p, x + dx, y, 11, dx);
        if (kind === "wheat") for (let k = -4; k <= 4; k++) for (let j = 0; j < 8; j++) p.rect(Math.round(x + k * (1.9 + j * 0.1)) - 1, 46 + j * 3 + (k % 2) * 2, 2, 2, j % 2 ? "#f6d571" : "#dba63a");
        if (kind === "berry") for (const [dx, y] of [[-9, 46], [8, 48], [-2, 56], [-13, 58], [12, 61], [3, 70]]) farmStrawberry(p, x + dx, y, 5);
      };
      bunch(25, "sun"); bunch(66, "wheat"); bunch(107, "berry");
      p.outline(-0.5);
    },
  },

  // ================= RUGS =================

  strawberryRug: {
    w: 66, h: 60, flat: true, fine: 2,
    draw(p) {
      // Half its width at each row: round shoulders at the top, then down to a soft point
      const wide = (y) => { const t = y / 100; return t < 0 || t > 1 ? 0 : t < 0.22 ? 34 + Math.sin((t / 0.22) * Math.PI / 2) * 28 : 62 * Math.cos(((t - 0.22) / 0.78) * Math.PI / 2) ** 0.72; };
      for (let y = 16; y < 116; y++) {
        const half = Math.round(wide(y - 16));
        if (half < 3) continue;
        p.rect(66 - half, y, half * 2, 1, y % 3 === 0 ? "#d63a45" : "#e5505a");
        p.rect(66 - half, y, 3, 1, "#f6949a");
        p.rect(66 + half - 3, y, 3, 1, "#b52c38");
      }
      for (let row = 0; row < 7; row++) {                         // the seeds
        for (let x = 0 + (row % 2) * 10; x < 132; x += 20) {
          const y = 38 + row * 11;
          if (Math.abs(x + 6 - 66) < wide(y - 16) - 7) { p.ellipse(x + 6, y, 2, 3, "#ffe08a"); p.rect(x + 5, y - 2, 1, 3, "#fff6cf"); }
        }
      }
      for (const [tx, ty] of [[22, 34], [44, 42], [66, 36], [88, 42], [110, 34], [34, 10], [98, 10]]) {   // a star of leaves, and a stem
        for (let k = 0; k <= 30; k++) { const t = k / 30, s = Math.max(1, Math.round(Math.sin(Math.PI * Math.min(1, t * 0.75 + 0.25)) * 8)); p.ellipse(Math.round(66 + (tx - 66) * t), Math.round(18 + (ty - 18) * t), s, Math.max(1, Math.round(s * 0.6)), t > 0.5 ? "#6aa84f" : "#5c9a46"); }
      }
      p.rect(62, 2, 8, 16, "#4a8238"); p.rect(62, 2, 3, 16, "#84bc62");
      p.outline(-0.4);
    },
  },

  strawRug: {
    w: 84, h: 50, flat: true, fine: 2,
    draw(p, c) {
      const tones = ["#d9ae4a", "#f0d27a", c.band, "#f0d27a", "#dcb45a", c.band, "#f0d27a", "#dcb45a"];   // a braid wound round and round
      tones.forEach((tone, r) => {
        const rx = 82 - r * 10, ry = 48 - r * 6, n = Math.round(rx * 1.1);
        p.ellipse(84, 50, rx, ry, tone);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          p.rect(Math.round(84 + Math.cos(a) * (rx - 4)), Math.round(50 + Math.sin(a) * (ry - 3)), 3, 1, shade(tone, i % 2 ? -0.16 : 0.2));
        }
      });
      p.outline(-0.4);
    },
  },

  // ================= SMALL THINGS (they stand on a table) =================

  sunflowerVase: {
    w: 24, h: 38, small: true, fine: 2,
    draw(p, c) {
      for (const [x, y, lean] of [[24, 26, 0], [14, 32, -8], [34, 32, 8]]) for (let i = 0; i < 24; i++) p.rect(Math.round(x - lean * (i / 24)), y + i, 2, 1, "#4f8a3c");
      for (const [x, y] of [[9, 46], [38, 46]]) { p.ellipse(x, y, 6, 3, FARM_LEAF); p.rect(x - 4, y, 8, 1, "#84bc62"); }
      farmSunflower(p, 12, 28, 11, 0.2);
      farmSunflower(p, 36, 29, 11, 0.6);
      farmSunflower(p, 24, 14, 13);
      farmBasket(p, 13, 52, 22, 22, c.pot);
      farmBow(p, 24, 60, "#f4f1ea");
      p.outline(-0.5);
    },
  },

  appleBasket: {
    w: 26, h: 26, small: true, fine: 2,
    draw(p) {
      for (let i = 0; i <= 40; i++) { const a = Math.PI * (i / 40); p.rect(Math.round(25 - Math.cos(a) * 20), Math.round(28 - Math.sin(a) * 25), 3, 3, i % 4 < 2 ? "#d6a06a" : "#9a6b40"); }   // the handle
      for (const [x, y, k] of [[12, 25, "#d8343c"], [40, 25, "#c92f38"], [20, 20, "#e2533f"], [32, 20, "#a9c04a"], [26, 26, "#d8343c"]]) farmApple(p, x, y, 6, k);
      farmBasket(p, 5, 29, 42, 20);
      p.rect(8, 28, 14, 9, "#f4f1ea");                            // a cloth over the side
      for (let i = 0; i < 14; i += 4) for (let j = 0; j < 8; j += 4) p.rect(8 + i, 28 + j, 2, 2, "#e0525a");
      for (let i = 0; i < 7; i++) p.rect(8 + i, 37 + i, 14 - i * 2, 1, i % 2 ? "#f4f1ea" : "#eab0b0");
      p.outline(-0.5);
    },
  },

  jamJars: {
    w: 28, h: 20, small: true, fine: 2,
    draw(p) {
      farmJar(p, 3, 8, 16, 30, "#c92f3c", "#f0c94a");
      farmJar(p, 37, 10, 16, 28, "#e8892c", "#6aa84f");
      farmJar(p, 19, 13, 18, 25, "#a3243a", "#e0525a");
      p.rect(22, 25, 12, 9, "#fffaf0");
      farmStrawberry(p, 28, 29, 3);
      p.outline(-0.5);
    },
  },

  eggBasket: {   // (the gap in the middle: a chick comes up there, cozy-life.js)
    w: 28, h: 24, small: true, fine: 2,
    draw(p) {
      farmStraw(p, 6, 17, 44, 12, 4);
      for (let i = 0; i < 16; i++) p.rect(3 + i * 3, 14 + Math.floor(hash(i * 2.1) * 7), 2, 5, i % 2 ? "#f0d27a" : "#d9ae4a");
      for (const [x, y, k] of [[13, 18, "#f7e6cf"], [44, 18, "#e2b48c"], [37, 14, "#fbf4e6"]]) { p.ellipse(x, y, 5, 6, k); p.ellipse(x - 1, y - 2, 2, 2, "#ffffff"); }
      farmBasket(p, 4, 24, 48, 20, "#c9995f");
      p.outline(-0.5);
    },
  },

  // A smiling carved pumpkin on a bed of straw. Lit: its face glows (and a flame moves in the mouth, cozy-life.js)
  pumpkinLamp: {
    w: 28, h: 30, small: true, fine: 2,
    draw(p, c, variant) {
      const on = variant === "on";
      farmPumpkin(p, 28, 32, 26, 21, on ? "#f7953a" : "#ea8529");
      // One carved shape: a dark cut edge, then the inside (bright when lit). rows = [y, from, to]
      const carve = (rows) => {
        for (const [y, a, b] of rows) p.rect(a - 1, y - 1, b - a + 3, 3, on ? "#b4520f" : "#8a4412");
        for (const [y, a, b] of rows) p.rect(a, y, b - a + 1, 1, on ? (y > 38 ? "#fff3b0" : "#ffe27a") : "#4a2410");
      };
      for (const x of [17, 39]) carve([[23, x - 2, x + 2], [24, x - 3, x + 3], [25, x - 4, x + 4], [26, x - 4, x + 4], [27, x - 4, x - 2], [27, x + 2, x + 4]]);   // happy closed eyes
      carve([[31, 28, 28], [32, 27, 29]]);                                         // a tiny nose
      const smile = [];
      for (let y = 36; y <= 45; y++) { const half = Math.round(14 * Math.sqrt(1 - ((y - 36) / 10) ** 2)); smile.push([y, 28 - half, 28 + half]); }
      carve(smile);
      for (const [x, y] of [[21, 36], [32, 36]]) p.rect(x, y, 4, 3, on ? "#f7953a" : "#ea8529");   // two teeth
      for (const x of [9, 44]) p.rect(x, 32, 4, 2, "#f2694a");                     // pink cheeks
      farmStraw(p, 6, 52, 44, 5, 3, "#e3bd5c");
      for (let i = 0; i < 12; i++) p.rect(5 + i * 4, 50 + (i % 3), 1, 3, "#f8e3a0");
      p.outline(-0.5);
    },
  },

  // ================= ON THE FLOOR =================

  haySofa: {
    w: 104, h: 60, fine: 2,
    draw(p, c) {
      farmBale(p, 14, 6, 88, 8, 44, 2); farmBale(p, 106, 6, 88, 8, 44, 9);        // the back: two bales
      farmBale(p, 10, 54, 94, 20, 38, 4); farmBale(p, 104, 54, 94, 20, 38, 7);    // the seat: two more
      for (const [x, k] of [[24, c.cushion1], [144, c.cushion2]]) {               // pillows with dots
        roundRectF(p, x, 24, 40, 34, k);
        p.rect(x + 2, 26, 34, 2, shade(k, 0.35)); p.rect(x + 2, 54, 36, 3, shade(k, -0.2));
        for (let i = 4; i < 36; i += 8) for (let j = 6; j < 28; j += 8) p.rect(x + i, 24 + j, 2, 2, shade(k, 0.45));
      }
      for (let y = 52; y < 98; y++) {                                             // a checkered blanket over the front
        for (let i = 0; i < 44; i++) p.px(82 + i, y, (Math.floor(i / 6) + Math.floor(y / 6)) % 2 ? "#f4f1ea" : shade(c.blanket, (Math.floor(y / 6) % 2) * 0.25));
        if (y === 74) p.rect(82, y, 44, 1, "rgba(40,30,60,.3)");
      }
      for (let i = 82; i < 126; i += 4) p.rect(i, 98, 2, 5, "#f4f1ea");
      for (let i = 0; i < 26; i++) p.rect(10 + Math.floor(hash(i * 4.4) * 184), 111 + Math.floor(hash(i * 2.2) * 5), 5, 1, i % 2 ? "#f0d27a" : "#c99a3a");
      p.outline(-0.5);
    },
  },

  pumpkinPouf: {
    w: 46, h: 36, fine: 2,
    draw(p) {
      farmPumpkin(p, 46, 42, 42, 26, "#e8873a");
      p.ellipse(46, 24, 27, 9, "#f3a45c"); p.ellipse(44, 22, 20, 5, "#f9bd80"); p.ellipse(46, 25, 5, 3, "#d97828");   // the soft dip where you sit
      for (const dx of [-30, -15, 15, 30]) for (let y = 34; y < 64; y += 4) p.rect(46 + Math.round(dx * (1 - ((y - 44) / 40) ** 2 * 0.5)), y, 1, 2, "#f9c796");   // stitches
      p.rect(45, 10, 4, 12, "#5d7d33"); p.rect(45, 10, 1, 12, "#86a854");
      p.ellipse(59, 11, 9, 4, FARM_LEAF); p.rect(52, 11, 14, 1, "#84bc62");
      p.outline(-0.5);
    },
  },

  harvestTable: {
    w: 112, h: 66, surface: { y1: 18, y2: 34 }, fine: 2,
    draw(p, c) {
      farmBale(p, 14, 66, 62, 4, 54, 3); farmBale(p, 148, 66, 62, 4, 54, 8);      // it stands on two bales
      farmWeave(p, 6, 34, 212, 36, "#dcb45a"); p.rect(6, 34, 212, 1, "#fbe9b0");   // a woven straw top
      p.rect(6, 70, 212, 6, "#b98a36"); p.rect(6, 70, 212, 1, "#e9c66a");
      for (let y = 34; y < 92; y++) {                                             // the cloth in the middle
        p.rect(82, y, 60, 1, y < 70 ? c.cloth : shade(c.cloth, -0.1));
        if (y % 10 < 2) p.rect(82, y, 60, 1, shade(c.cloth, 0.35));
        for (const x of [88, 98, 124, 134]) p.rect(x, y, 2, 1, shade(c.cloth, 0.5));
      }
      for (let i = 82; i < 142; i += 4) p.rect(i, 92, 2, 4, "#f4f1ea");
      // The harvest: a pie (its steam: cozy-life.js), pumpkins, carrots. The free places are for your small things.
      p.ellipse(112, 48, 20, 8, "#f4f1ea"); p.ellipse(112, 45, 17, 7, "#c98a3c"); p.ellipse(112, 43, 15, 6, "#e2ab54");
      for (let i = -12; i <= 12; i += 6) p.rect(112 + i, 39, 2, 8, "#f3cb7c");
      for (const y of [41, 45]) p.rect(99, y, 27, 1, "#f3cb7c");
      farmPumpkin(p, 28, 34, 16, 13); farmPumpkin(p, 50, 44, 9, 7, "#f0c04a");
      for (const [x, k] of [[176, 0], [185, 3], [194, 1], [202, 4]]) farmCarrot(p, x, 25 + k, 14, 9);
      farmBasket(p, 169, 36, 40, 17);
      p.outline(-0.5);
    },
  },

  farmBed: {
    w: 84, h: 132, fine: 2,
    draw(p, c) {
      farmStraw(p, 6, 14, 156, 60, 3, "#d9ae4a");                                 // the head: woven straw with sunflowers
      farmWeave(p, 6, 14, 156, 36, "#d6a548");
      p.rect(6, 10, 156, 5, "#e9c25c"); p.rect(6, 10, 156, 1, "#fbe9b0"); for (let x = 8; x < 160; x += 10) p.rect(x, 11, 4, 4, "#c99a3a");
      for (const [x, r] of [[84, 18], [52, 13], [116, 13], [28, 10], [140, 10]]) farmSunflower(p, x, 26, r, r * 0.1);
      farmStraw(p, 4, 226, 160, 30, 11, "#d9ae4a"); for (const x of [34, 128]) p.rect(x, 226, 3, 30, "#b5623a");   // the foot: a bale
      p.rect(8, 48, 152, 182, "#f4efe6"); p.rect(8, 48, 4, 182, "#ddd5c4"); p.rect(156, 48, 4, 182, "#ddd5c4");
      for (const x of [18, 86]) {                                                 // two pillows
        roundRectF(p, x, 54, 64, 38, "#ffffff"); p.rect(x + 3, 84, 58, 5, "#e6e0d4");
        farmStrawberry(p, x + 32, 70, 6);
      }
      p.rect(8, 104, 152, 10, "#ffffff"); p.rect(8, 113, 152, 3, "#ddd5c4");
      const tones = [c.quilt, "#f6e7c4", shade(c.quilt, 0.3), "#f3d27a", "#a9c98a"];
      for (let row = 0; row < 6; row++) {                                         // the quilt: garden patches
        for (let col = 0; col < 8; col++) {
          const x = 4 + col * 20, y = 116 + row * 19, kind = (row * 3 + col) % 5, tone = tones[kind];
          p.rect(x, y, 20, 19, tone); p.rect(x, y, 20, 1, shade(tone, 0.4)); p.rect(x + 19, y, 1, 19, shade(tone, -0.18));
          for (let i = 1; i < 19; i += 3) { p.px(x + 1, y + i, "#ffffff"); p.px(x + i, y + 1, "#ffffff"); }
          if (kind === 1) farmStrawberry(p, x + 10, y + 9, 4);
          if (kind === 3) farmSunflower(p, x + 10, y + 10, 8);
          if (kind === 4) farmCarrot(p, x + 10, y + 7, 9, 6);
        }
      }
      for (const [x, y, w] of [[18, 152, 50], [84, 186, 60], [24, 212, 44]]) { p.rect(x, y, w, 2, "rgba(60,20,40,.14)"); p.rect(x + 3, y + 2, w - 6, 1, "rgba(255,255,255,.3)"); }   // soft folds
      p.outline(-0.5);
    },
  },

  // A floor lamp: the shade is a big sunflower looking down, its petals hang around the bulb
  sunflowerLamp: {
    w: 36, h: 88, fine: 2,
    draw(p, c, variant) {
      const on = variant === "on";
      // The base (woven straw) and the pole (two stalks twisted together)
      p.ellipse(36, 167, 23, 6, "#a8772f"); p.ellipse(36, 164, 23, 6, "#e3bd5c"); p.ellipse(36, 163, 17, 4, "#c99a3a"); p.ellipse(36, 163, 11, 3, "#efcf78");
      for (let y = 60; y < 164; y++) {
        const twist = Math.round(Math.sin(y / 5) * 2);
        p.rect(34, y, 5, 1, "#4f8a3c");
        p.rect(35 + twist, y, 2, 1, "#8cc267");
        p.rect(38, y, 1, 1, "#386a2b");
      }
      for (const [x, y, side] of [[47, 112, 1], [25, 134, -1]]) {                  // two leaves that curl up
        for (let i = 0; i < 18; i++) {
          const half = Math.round(Math.sin((i / 17) * Math.PI) * 5), lx = x + side * (i - 9), ly = y - Math.round((i / 17) ** 2 * 9);
          p.rect(lx, ly - half, 1, half * 2 + 1, FARM_LEAF); p.rect(lx, ly - half, 1, half, "#7cb35b"); p.px(lx, ly, "#3f7a30");
        }
      }
      // The bulb looks out under the shade
      p.ellipse(36, 66, 8, 8, on ? "#fff6c8" : "#e9dcc0"); p.ellipse(34, 67, 3, 4, on ? "#ffffff" : "#fbf4e6");
      // The shade: a row of petals behind, a row in front
      const petals = (count, shift, bottom, color) => {
        for (let y = 16; y < 74; y++) {
          const half = 8 + Math.round(26 * Math.min(1, (y - 16) / 46) ** 0.7);
          for (let x = -half; x <= half; x++) {
            const around = (Math.asin(x / half) / Math.PI + 0.5) * count + shift;   // rounder at the sides
            const at = around - Math.floor(around), tip = bottom + Math.sin(at * Math.PI) * 11;
            if (y > tip) continue;
            const edge = at < 0.1 || at > 0.92, light = on ? 0.1 + ((y - 16) / 58) * 0.45 : 0;
            p.px(36 + x, y, shade(color, (edge ? -0.22 : at < 0.45 ? 0.16 : 0) + light - Math.abs(x / half) * 0.12));
          }
        }
      };
      petals(6, 0.5, 60, on ? "#f2a52f" : "#dd8f27");
      petals(6, 0, 55, on ? "#ffc933" : "#f7bd35");
      // The top: the green crown of the flower, and its little stem
      for (let i = 0; i < 5; i++) { const x = 24 + i * 6; p.ellipse(x, 18, 4, 5, i % 2 ? "#6fa851" : FARM_LEAF); }
      p.ellipse(36, 14, 11, 5, FARM_LEAF); p.ellipse(34, 12, 7, 2, "#7cb35b");
      p.rect(34, 4, 4, 7, "#4f8a3c"); p.rect(34, 4, 1, 7, "#8cc267");
      p.outline(-0.5);
    },
  },

  pottedApple: {
    w: 56, h: 92, fine: 2,
    draw(p) {
      for (let y = 78; y < 146; y++) { const x = 56 + Math.round(Math.sin(y / 16) * 2); p.rect(x - 4, y, 9, 1, "#6d4c33"); p.rect(x - 4, y, 2, 1, "#8a6344"); p.rect(x + 3, y, 2, 1, "#4f3524"); }
      for (const [x, y, r] of [[34, 64, 24], [78, 64, 24], [56, 34, 28], [56, 66, 26]]) p.ellipse(x, y, r, r - 2, "#4c8a3e");
      for (let i = 0; i < 130; i++) {                                             // its leaves, lighter at the top
        const a = hash(i * 1.3) * 6.28, d = Math.sqrt(hash(i * 2.7)), x = Math.round(56 + Math.cos(a) * d * 42), y = Math.round(52 + Math.sin(a) * d * 38);
        p.ellipse(x, y, 4, 2, shade("#5ea24a", (hash(i * 7.7) - 0.45) * 0.5 - (y - 50) * 0.004));
      }
      for (const [x, y] of [[34, 48], [58, 28], [78, 52], [50, 66], [28, 72], [72, 78], [86, 70], [44, 34]]) farmApple(p, x, y, 5);
      farmBasket(p, 30, 144, 52, 34, "#b98350"); p.rect(32, 141, 48, 3, "#6b4a2c"); farmBow(p, 56, 156, "#e0525a");
      p.outline(-0.5);
    },
  },

  preserveShelf: {
    w: 64, h: 92, fine: 2,
    draw(p) {
      p.rect(10, 12, 108, 160, "#8a6230"); for (let y = 12; y < 172; y += 3) p.rect(10, y, 108, 1, "#7a5528");
      for (const x of [2, 118]) { farmStraw(p, x, 8, 8, 172, x, "#cf9f3a"); for (let y = 14; y < 176; y += 22) p.rect(x - 1, y, 10, 3, "#b5623a"); }   // posts of tied straw
      for (const y of [56, 100, 144]) { p.rect(6, y, 116, 7, "#e3bd5c"); p.rect(6, y, 116, 2, "#f8e3a0"); p.rect(10, y + 7, 108, 4, "rgba(40,20,5,.35)"); }
      p.rect(2, 4, 124, 9, "#e3bd5c"); p.rect(2, 4, 124, 2, "#f8e3a0"); p.rect(4, 172, 120, 8, "#c99a3a");
      for (const [x, a, b] of [[14, "#c92f3c", "#f0c94a"], [34, "#e8892c", "#6aa84f"], [54, "#f3d27a", "#e0525a"]]) farmJar(p, x, 26, 16, 30, a, b);
      for (const [x, y] of [[82, 50], [94, 50], [106, 50], [88, 41], [100, 41]]) farmApple(p, x, y, 5);
      for (const [x, k] of [[20, 0], [29, 3], [38, 1], [46, 4]]) farmCarrot(p, x, 72 + k, 12, 8);
      farmBasket(p, 14, 82, 38, 18, "#c9995f");
      farmJar(p, 62, 70, 18, 30, "#f4f1ea", "#4ea8de"); farmJar(p, 84, 70, 18, 30, "#fdf8ea", "#4ea8de"); p.ellipse(110, 92, 5, 7, "#f7e6cf");   // milk, an egg
      farmPumpkin(p, 32, 133, 15, 11); farmPumpkin(p, 58, 136, 9, 7, "#f0c04a");
      for (const [x, a, b] of [[74, "#a3243a", "#f4f1ea"], [95, "#7fae47", "#e8892c"]]) farmJar(p, x, 114, 17, 30, a, b);
      for (let i = 0; i < 12; i++) farmWheat(p, 26 + i * 7, 162, 13 + (i % 3) * 2, (i % 3 - 1) * 2);
      farmBasket(p, 20, 158, 88, 14, "#b98350");
      p.outline(-0.5);
    },
  },

  henNest: {
    w: 44, h: 42, fine: 2,
    draw(p, c) {
      const f = c.feathers, tail = shade(f, -0.22);
      for (let i = 0; i < 4; i++) p.ellipse(15 + i * 3, 36 - i * 5, 7, 9, shade(tail, i * 0.07));   // a fluffy hen, sitting
      p.ellipse(42, 46, 28, 19, f); p.ellipse(40, 42, 24, 13, shade(f, 0.12)); p.ellipse(60, 30, 12, 16, f);
      for (let i = 0; i < 46; i++) p.rect(20 + Math.floor(hash(i * 2.3) * 42), 34 + Math.floor(hash(i * 5.7) * 22), 3, 1, shade(f, (hash(i) - 0.6) * 0.22));
      p.ellipse(36, 47, 16, 10, shade(f, -0.1)); p.ellipse(33, 45, 12, 6, shade(f, 0.05)); for (const x of [24, 33, 42]) p.rect(x, 52, 6, 2, shade(f, -0.24));   // the wing
      p.ellipse(64, 20, 11, 11, f); p.ellipse(62, 17, 7, 6, shade(f, 0.14));
      for (const [x, y, h] of [[57, 5, 8], [62, 2, 10], [68, 5, 7]]) p.rect(x, y, 5, h, "#e0413e");
      p.rect(74, 19, 8, 4, "#f3a52c"); p.rect(74, 23, 5, 2, "#d8861c"); p.rect(71, 25, 5, 7, "#e0413e");
      p.rect(66, 16, 4, 5, "#2a1c16"); p.rect(66, 16, 2, 2, "#ffffff"); p.ellipse(62, 24, 3, 2, "#f6b7a8");
      farmStraw(p, 8, 58, 70, 20, 6, "#dcb14e");                                  // the nest, with two eggs
      for (let i = 0; i < 46; i++) p.rect(3 + Math.floor(hash(i * 3.9) * 74), 54 + Math.floor(hash(i * 1.1) * 22), 8, 2, i % 3 ? "#f0d27a" : "#b98a36");
      p.ellipse(16, 62, 5, 6, "#f7e6cf"); p.ellipse(15, 60, 2, 2, "#ffffff"); p.ellipse(70, 64, 5, 6, "#e2b48c"); p.rect(4, 76, 78, 4, "#b98a36");
      p.outline(-0.5);
    },
  },

  carrotPlush: {
    w: 30, h: 52, fine: 2,
    draw(p) {
      for (const [x, lean] of [[30, 0], [22, -10], [38, 10], [26, -4], [34, 5]]) for (let i = 0; i < 24; i++) p.ellipse(Math.round(x + lean * (i / 24)), 28 - i, 3, 2, shade("#6aa84f", (i / 24) * 0.25 - 0.08));
      for (const x of [8, 46]) { p.rect(x, 62, 6, 14, "#f39a44"); p.rect(x, 74, 6, 2, "#dd7c26"); }   // two short arms
      for (let i = 0; i < 74; i++) {
        const t = i / 74, half = Math.round(i < 10 ? 13 + i * 0.9 : 22 * (1 - ((t - 0.13) / 0.87) ** 2.2 * 0.72));
        p.rect(30 - half, 26 + i, half * 2, 1, "#f39a44"); p.rect(30 - half, 26 + i, 5, 1, "#ffb768"); p.rect(30 + half - 5, 26 + i, 5, 1, "#dd7c26");
      }
      for (const [x, y, w] of [[11, 40, 9], [40, 46, 9], [16, 76, 8], [36, 84, 7]]) p.rect(x, y, w, 2, "#d5701c");
      for (const x of [22, 38]) { p.ellipse(x, 53, 2, 3, "#33231a"); p.px(x - 1, 51, "#ffffff"); }     // its face
      for (const x of [16, 44]) p.ellipse(x, 60, 3, 2, "#f6a08e");
      p.rect(27, 59, 2, 2, "#8a3f12"); p.rect(29, 61, 3, 2, "#8a3f12"); p.rect(32, 59, 2, 2, "#8a3f12");
      p.outline(-0.5);
    },
  },
});
