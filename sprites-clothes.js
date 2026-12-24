// =========================================================
// CLOTHES (pixel art, on the 64 × 96 character of sprites-character.js)
//
// Friends' feedback (2026-12-23): "the clothes look too similar" and "I have goth friends... and the
// opposite, like a fairy tale". So every piece here has its own SHAPE, not only another line on the
// same box: puffy sleeves, long coats, corsets, big skirts, wings, bunny slippers...
//
//   TOPS, BOTTOMS -> in the player's colors (c.S = the top's 5 tones, c.P = the bottom's)
//   SHOES, HATS, BACKS -> fixed colors
// Black pieces (c.N) keep the player's color as the accent: ribbons, stripes, the lining.
//
// The ids are saved: never rename one. New styles go at the END of a list (see sprites-character.js).
// What needs a level or a collection is in RULES.lockedLooks (game-rules.js).
// =========================================================

// ---------------------------------------------------------
// Little tools
// ---------------------------------------------------------
// The skin that shows at the neck.  box: the torso (drawTorso)   kind: "crew", "v", "scoop", "square"
function neckline(L, box, c, kind, trim) {
  if (box.back) { if (trim) L.rect(26, 42, 12, 2, trim); return; }
  const deep = { crew: 2, v: 9, scoop: 5, square: 6 }[kind], mid = box.side ? 36 : 32;
  for (let i = 0; i < deep; i++) {
    const half = kind === "v" ? Math.round(6 - i * 0.65) : kind === "square" ? 7 : Math.round(7 * Math.sqrt(1 - Math.pow(i / (deep + 0.5), 2)));
    if (trim) L.span(42 + i, mid - half - 2, mid + half + 2, trim);
    L.span(42 + i, mid - half, mid + half, i < 2 ? c.K.d : c.K.m);
  }
  if (trim) L.span(42 + deep, mid - (kind === "v" ? 1 : 5), mid + (kind === "v" ? 1 : 5), trim);
}
const buttons = (L, x, y1, y2, step, color = GOLD) => { for (let y = y1; y <= y2; y += step) { L.rect(x, y, 2, 2, color); L.px(x + 1, y + 1, shade(color, -0.3)); } };
// A checked cloth on an area
function plaid(L, x, y, w, h, T, line = CREAM) {
  for (let i = 0; i < w; i += 8) { L.rect(x + i, y, 3, h, T.d); L.rect(x + i + 5, y, 1, h, line); }
  for (let j = 0; j < h; j += 8) { L.rect(x, y + j, w, 3, T.d); L.rect(x, y + j + 5, w, 1, line); for (let i = 0; i < w; i += 8) L.rect(x + i, y + j, 3, 3, T.d2); }
}
const flower = (L, x, y, petal, heart = GOLD) => { L.rect(x - 1, y, 4, 2, petal); L.rect(x, y - 1, 2, 4, petal); L.rect(x, y, 2, 2, heart); };
const star = (L, x, y, color = GOLD) => { L.rect(x, y - 1, 1, 3, color); L.rect(x - 1, y, 3, 1, color); };
// A ribbon bow, (x, y) = its middle
function ribbon(L, x, y, T, size = 4) {
  L.poly([[x, y], [x - size - 1, y - size + 1], [x - size - 1, y + size]], T.m); L.poly([[x + 1, y], [x + size + 2, y - size + 1], [x + size + 2, y + size]], T.d);
  L.rect(x - 1, y - 1, 3, 3, T.l);
}
// A hem of little arches (lace) or points along the bottom of a skirt
function laceHem(L, box, color, wide = 4, high = 3, y = box.end) {
  const [l, r] = box.span(y);
  for (let x = l; x < r; x++) L.rect(x, y, 1, 1 + Math.round(high - zigzag(x - l, wide, high)), color);
}

// =========================================================
// TOPS
//   sleeves: "short", "puff", "elbow", "long", "bell", "lantern" or none (bare arms)
//   sleeveTone(c): sleeves of another color     sleeve(L, arm, c, S): details on the sleeves
//   tone(c): the top's tones, if not the player's color      waist: how thin the waist is
//   bareTorso: the torso starts as skin (straps, a crop top)
//   draw(L, box, c, b, T): details, only inside the torso     over(...): may stick out (a hood)
//   skirt: a dress or a coat's tail (drawSkirt)    collar(L, dir, c): a high collar, over the hair
// =========================================================
const TOPS = {
  tshirt: { name: "T-shirt", sleeves: "short", draw(L, box, c, b, T) {
    neckline(L, box, c, "crew", T.d);
    if (box.front) { L.rect(36, 49, 6, 6, T.l); L.rect(36, 49, 6, 1, T.d); L.rect(37, 55, 4, 1, T.d); }   // a chest pocket
  } },
  tank: { name: "Tank top", bareTorso: true, draw(L, box, c) {
    const { S } = c;
    L.rect(box.x, 48, box.w, 19, S.m); L.rect(box.x, 48, 3, 19, S.l); L.rect(box.x + box.w - 4, 48, 4, 19, S.d);
    if (box.side) { L.rect(29, 42, 6, 8, S.m); return; }
    L.mirror(() => L.rect(21, 42, 4, 7, S.m));
    if (box.front) { for (let i = 0; i < 4; i++) L.span(48 + i, 25 + i, 39 - i, c.K.m); L.rect(18, 58, 28, 3, CREAM); }   // a wide stripe
    else L.rect(28, 42, 8, 8, S.m);
  } },
  dress: { name: "Dress", sleeves: "puff", waist: 4, draw(L, box, c, b, T) {
    neckline(L, box, c, "crew");
    if (box.front) { L.mirror(() => { L.ellipse(27, 45, 5, 3, CREAM); L.span(48, 23, 31, c.W.d); }); buttons(L, 31, 50, 58, 4, CREAM); }   // a round white collar
    else L.rect(box.side ? 28 : 22, 42, box.side ? 12 : 20, 3, CREAM);
    L.rect(0, 61, 64, 4, T.d2); L.rect(0, 61, 64, 1, T.d);
  }, skirt: { len: 19, flare: 7, tone: (c) => c.S, draw(L, box) { L.rect(0, box.end - 3, 64, 1, CREAM); } } },
  hoodie: { name: "Hoodie", sleeves: "long", sleeve(L, a, c, S) { L.rect(a.x, a.top + a.end - 4, a.w, 4, S.d); },
    draw(L, box, c, b, T) {
      L.rect(box.x, 62, box.w, 5, T.d); for (let x = box.x; x < box.x + box.w; x += 3) L.rect(x, 63, 1, 4, T.d2);
      if (box.front) { L.poly([[24, 54], [40, 54], [44, 62], [20, 62]], T.d); L.line(24, 54, 20, 62, T.d2); L.line(40, 54, 43, 62, T.d2); L.rect(25, 54, 14, 1, T.l); }
      else if (box.side) { L.poly([[33, 54], [42, 54], [42, 62], [31, 62]], T.d); }
    },
    over(L, box, c, b, T) {
      if (box.back) { L.ellipse(32, 46, 12, 8, T.d); L.ellipse(32, 45, 10, 6, T.m); L.ellipse(32, 43, 7, 3, T.d2); return; }
      if (box.side) { L.ellipse(25, 44, 8, 5, T.m); L.ellipse(26, 43, 5, 2, T.d); L.rect(38, 46, 1, 7, CREAM); return; }
      L.ellipse(32, 44, 14, 5, T.m); L.ellipse(32, 43, 9, 3, T.d2); L.rect(27, 40, 10, 5, c.K.d);
      L.rect(27, 48, 1, 8, CREAM); L.rect(36, 48, 1, 7, CREAM);
    } },
  shirt: { name: "Plaid shirt", sleeves: "long", sleeve(L, a, c, S) { plaid(L, a.x - 2, a.top + 1, a.w + 4, 22, S); L.rect(a.x, a.top + a.end - 3, a.w, 3, S.d2); },
    draw(L, box, c, b, T) {
      plaid(L, box.x, 43, box.w, 24, T);
      neckline(L, box, c, "v");
      if (box.front) { L.rect(31, 50, 3, 17, T.m); buttons(L, 31, 52, 64, 4, CREAM); L.mirror(() => L.poly([[23, 42], [28, 42], [32, 51], [27, 50]], T.l)); }
    } },
  sweater: { name: "Striped sweater", sleeves: "long",
    sleeve(L, a) { for (let y = a.top + 4; y < a.top + 20; y += 8) L.rect(a.x - 2, y, a.w + 4, 4, CREAM); },
    draw(L, box, c, b, T) { for (let y = 48; y < 64; y += 8) { L.rect(box.x, y, box.w, 4, CREAM); L.rect(box.x + box.w - 3, y, 3, 4, c.W.d); } L.rect(box.x, 63, box.w, 4, T.d); },
    over(L, box, c, b, T) { L.rect(25, 40, 14, 5, T.m); L.rect(25, 40, 4, 5, T.l); L.rect(36, 40, 3, 5, T.d); L.rect(25, 44, 14, 1, T.d2); } },   // a turtleneck
  jacket: { name: "Varsity jacket", sleeves: "long", sleeveTone: (c) => c.W,
    sleeve(L, a, c) { L.rect(a.x, a.top + a.end - 5, a.w, 5, c.S.m); L.rect(a.x, a.top + a.end - 3, a.w, 1, CREAM); },
    draw(L, box, c, b, T) {
      if (box.front) { L.rect(27, 42, 10, 24, CREAM); L.rect(26, 42, 1, 24, T.d2); L.rect(37, 42, 1, 24, T.d2); neckline(L, box, c, "crew"); buttons(L, 23, 49, 60, 5, CREAM); L.rect(39, 48, 5, 7, CREAM); L.rect(41, 50, 1, 1, T.m); L.rect(41, 53, 3, 2, T.m); }
      if (box.back) { L.rect(26, 49, 12, 10, CREAM); L.rect(29, 51, 6, 2, T.m); L.rect(29, 55, 6, 2, T.m); }
      L.rect(box.x, 61, box.w, 6, T.d); L.rect(box.x, 63, box.w, 1, CREAM);
      if (!box.back) L.rect(24, 42, 3, 4, T.d2);
    } },
  crop: { name: "Knotted crop top", sleeves: "puff", bareTorso: true, waist: 3, draw(L, box, c) {
      const { S } = c;
      L.rect(box.x, 42, box.w, 13, S.m); L.rect(box.x, 42, 3, 13, S.l); L.rect(box.x + box.w - 5, 42, 5, 13, S.d); L.rect(box.x, 54, box.w, 1, S.d2);
      neckline(L, box, c, "v", S.d);
      if (box.front) L.rect(31, 61, 2, 2, c.K.d2);                       // the belly button
    }, over(L, box, c) { if (box.front) { ribbon(L, 31, 54, c.S, 5); L.rect(29, 56, 2, 5, c.S.m); L.rect(33, 56, 2, 4, c.S.d); } } },
  polo: { name: "Sailor top", sleeves: "elbow", tone: (c) => c.W, sleeve(L, a, c) { L.rect(a.x - 1, a.top + a.end - 4, a.w + 2, 4, c.S.m); L.rect(a.x - 1, a.top + a.end - 3, a.w + 2, 1, CREAM); },
    draw(L, box, c) {
      const { S } = c;
      if (box.back) { L.rect(20, 42, 24, 13, S.m); L.rect(22, 42, 20, 11, S.l); L.rect(23, 42, 18, 10, S.m); }
      else if (box.side) { L.poly([[22, 42], [42, 42], [40, 50], [22, 52]], S.m); L.line(23, 50, 40, 48, CREAM); }
      else { neckline(L, box, c, "v"); L.mirror(() => { L.poly([[19, 42], [27, 42], [32, 53], [28, 53], [19, 49]], S.m); L.line(20, 47, 29, 52, CREAM); }); }
      L.rect(box.x, 63, box.w, 4, S.m); L.rect(box.x, 64, box.w, 1, CREAM);
    }, over(L, box) { if (box.front) { ribbon(L, 31, 54, ramp("#d64545"), 5); L.rect(29, 56, 2, 5, "#d64545"); L.rect(33, 56, 2, 5, "#a83240"); } } },
  sundress: { name: "Flower dress", bareTorso: true, waist: 4, draw(L, box, c) {
      const { S } = c;
      L.rect(box.x, 49, box.w, 18, S.m); L.rect(box.x, 49, 5, 18, S.l); L.rect(box.x + box.w - 7, 49, 7, 18, S.d);
      if (box.side) L.line(31, 42, 34, 50, S.d); else L.mirror(() => L.line(23, 42, 25, 50, S.d, 2));
      for (const [x, y] of [[24, 53], [35, 55], [28, 59]]) flower(L, x, y, "#ffffff");
      L.rect(0, 62, 64, 2, CREAM);
    }, skirt: { len: 18, flare: 9, tone: (c) => c.S, draw(L, box) { for (const [x, y] of [[20, 69], [30, 67], [41, 69], [15, 76], [25, 75], [35, 76], [46, 75]]) flower(L, x, y, "#ffffff"); } } },
  // Locked ones (RULES.lockedLooks)
  cardigan: { name: "Cardigan", sleeves: "lantern", sleeve(L, a, c, S) { for (let y = a.top + 2; y < a.top + 18; y += 3) L.rect(a.x - 3, y, a.w + 6, 1, S.d); L.rect(a.x - 1, a.top + a.end - 4, a.w + 2, 4, S.d2); },
    draw(L, box, c, b, T) {
      for (let x = box.x; x < box.x + box.w; x += 4) for (let y = 44; y < 66; y += 4) { L.px(x + (y % 8 ? 2 : 0), y, T.d); L.px(x + 1 + (y % 8 ? 2 : 0), y + 1, T.d); }   // knitted
      if (box.front) { for (let y = 42; y < 67; y++) { const w = y < 54 ? 8 - Math.floor((y - 42) / 3) : 4 + Math.floor((y - 54) / 5); L.span(y, 32 - w, 32 + w, CREAM); L.span(y, 30 - w, 32 - w, T.d2); L.span(y, 32 + w, 34 + w, T.d2); } neckline(L, box, c, "scoop"); buttons(L, 24, 55, 63, 4, "#a8652f"); }
      L.rect(box.x, 64, box.w, 3, T.d2);
    } },
  trenchCoat: { name: "Trench coat", sleeves: "long", sleeve(L, a, c, S) { L.rect(a.x, a.top + a.end - 6, a.w, 2, S.d2); },
    draw(L, box, c, b, T) {
      if (box.front) { neckline(L, box, c, "v"); L.mirror(() => L.poly([[20, 42], [28, 42], [32, 52], [24, 53]], T.l)); L.line(32, 52, 32, 66, T.d2); buttons(L, 26, 55, 55, 5, "#5b3a24"); buttons(L, 36, 55, 55, 5, "#5b3a24"); }
      if (box.back) { L.rect(18, 42, 28, 10, T.d); L.rect(18, 51, 28, 1, T.d2); }
    }, skirt: { len: 23, flare: 5, tone: (c) => c.S, open: true, plain: true, draw(L, box, c) { L.line(box.side ? 36 : 32, box.top, 32, box.end, c.S.d2); if (!box.back) L.mirror(() => L.line(22, 71, 25, 77, c.S.d2, 2)); } },
    belt(L, dir) { const [x, w] = dir === "side" ? [22, 20] : [18, 28]; L.rect(x, 59, w, 4, "#6b4423"); L.rect(x, 59, w, 1, "#8f6238"); if (dir === "down") { L.rect(29, 58, 6, 6, GOLD); L.rect(31, 60, 2, 2, "#6b4423"); } } },
  chefJacket: { name: "Chef jacket", sleeves: "long", tone: (c) => c.W, sleeve(L, a, c) { L.rect(a.x, a.top + a.end - 3, a.w, 3, c.S.m); },
    draw(L, box, c, b, T) { if (box.front) { L.line(25, 44, 25, 66, T.d); buttons(L, 27, 49, 62, 5, INK); buttons(L, 35, 49, 62, 5, INK); } },
    over(L, box, c) { L.rect(25, 41, 14, 4, c.S.m); L.rect(25, 41, 14, 1, c.S.l); if (box.front) { L.poly([[28, 44], [36, 44], [32, 51]], c.S.m); L.line(32, 45, 32, 49, c.S.d); } } },

  // ---- New (2026-12-23): dark
  corset: { name: "Lace corset", sleeves: "lantern", sleeveTone: (c) => c.N, waist: 6, bareTorso: true,
    sleeve(L, a, c) { for (let y = a.top + 7; y < a.top + 19; y += 3) for (let x = a.x - 3 + (y % 2); x < a.x + a.w + 4; x += 3) L.px(x, y, c.K.d); L.rect(a.x - 1, a.top + a.end - 3, a.w + 2, 2, c.S.m); L.rect(a.x - 4, a.top, a.w + 8, 5, c.K.m); },
    draw(L, box, c) {
      const { N, S } = c;
      for (let y = 49; y < 67; y++) { L.span(y, box.x, box.x + box.w, N.m); L.span(y, box.x, box.x + 7, N.l); }
      if (box.front) { L.rect(28, 49, 8, 18, S.d); for (let y = 51; y < 66; y += 4) { L.line(28, y, 35, y + 3, S.l2); L.line(35, y, 28, y + 3, S.l2); } L.rect(27, 49, 1, 18, INK); L.rect(36, 49, 1, 18, INK); }
      for (let x = box.x; x < box.x + box.w; x += 4) L.rect(x, 48, 2, 2, S.m);
      L.rect(0, 65, 64, 2, S.d);
    } },
  bandTee: { name: "Band tee", sleeves: "long", tone: (c) => c.N, sleeve(L, a, c) { for (let y = a.top + 11; y < a.top + 22; y += 4) { L.rect(a.x, y, a.w, 2, c.S.m); } L.rect(a.x - 1, a.top + 10, a.w + 2, 1, c.N.d2); },
    draw(L, box, c, b, T) {
      neckline(L, box, c, "crew", T.d2);
      if (!box.front) { if (box.back) for (let y = 49; y < 60; y += 3) L.rect(26, y, 12, 1, c.S.m); return; }
      L.ellipse(32, 53, 5, 4, CREAM); L.rect(29, 56, 6, 4, CREAM); L.rect(29, 52, 2, 3, INK); L.rect(33, 52, 2, 3, INK); L.px(31, 56, INK); L.rect(30, 58, 1, 2, INK); L.rect(33, 58, 1, 2, INK);   // a skull
      L.line(22, 47, 27, 49, c.S.m); L.line(41, 47, 36, 49, c.S.m); L.rect(24, 62, 16, 2, c.S.m);
    } },
  leather: { name: "Leather jacket", sleeves: "long", tone: (c) => c.N, sleeve(L, a, c, S) { L.rect(a.x + 1, a.top + 2, 1, 14, "#6d6685"); L.rect(a.x, a.top + 16, a.w, 2, METAL); },
    draw(L, box, c, b, T) {
      if (box.front) {
        L.poly([[25, 42], [39, 42], [36, 67], [28, 67]], c.S.m); neckline(L, box, c, "crew", c.S.d);
        L.mirror(() => { L.poly([[20, 42], [26, 42], [29, 52], [22, 53]], "#4a445a"); L.line(22, 53, 29, 52, "#6d6685"); L.px(23, 45, METAL); L.px(24, 49, METAL); });
        L.line(28, 53, 26, 66, METAL); L.line(36, 53, 38, 66, METAL); L.line(40, 57, 44, 55, METAL);
      } else if (box.back) { L.line(20, 50, 44, 50, "#4a445a"); star(L, 32, 57, METAL); L.rect(31, 54, 2, 7, METAL); L.rect(28, 57, 8, 1, METAL); }
      L.rect(box.x, 62, box.w, 5, T.d2); for (let x = box.x + 1; x < box.x + box.w; x += 4) L.rect(x, 64, 2, 1, METAL);
    } },
  skeleton: { name: "Skeleton sweater", sleeves: "long", tone: (c) => c.N, sleeve(L, a) { const x = a.x + Math.floor(a.w / 2) - 1; L.rect(x, a.top + 3, 2, 7, CREAM); L.rect(x, a.top + 12, 2, 7, CREAM); for (const y of [3, 9, 12, 18]) L.rect(x - 1, a.top + y, 4, 1, CREAM); },
    draw(L, box, c) {
      if (box.side) { for (let y = 47; y < 58; y += 3) L.rect(30, y, 11, 1, CREAM); return; }
      L.rect(31, 45, 2, 20, CREAM); for (const [y, w] of [[47, 9], [50, 10], [53, 9], [56, 7]]) L.mirror(() => { L.rect(32 - w, y, w - 2, 2, CREAM); L.px(31 - w, y + 1, CREAM); });
      L.mirror(() => L.poly([[23, 61], [30, 63], [30, 66], [25, 66]], CREAM));
    } },
  gothDress: { name: "Gothic dress", sleeves: "bell", waist: 6, tone: (c) => c.N, sleeve(L, a, c) { L.rect(a.x - 6, a.top + a.end - 3, a.w + 12, 1, c.S.m); L.rect(a.x - 1, a.top + 8, a.w + 2, 1, c.S.d); },
    draw(L, box, c, b, T) {
      if (box.front) { L.poly([[26, 46], [38, 46], [35, 66], [29, 66]], c.S.d); for (let y = 48; y < 64; y += 4) { L.line(28, y, 35, y + 3, INK); L.line(35, y, 28, y + 3, INK); } }
      L.rect(0, 62, 64, 2, c.S.m);
    }, over(L, box, c, b, T) { L.rect(25, 40, 14, 5, T.m); for (let x = 25; x < 39; x += 2) L.px(x, 39, T.m); if (!box.back) { L.rect(box.side ? 37 : 30, 43, 4, 4, c.S.m); L.px(box.side ? 38 : 31, 44, c.S.l2); } },
    skirt: { len: 27, flare: 10, tone: (c) => c.N, draw(L, box, c) {
      if (box.front) { const e = box.end; L.poly([[29, 61], [35, 61], [41, e + 1], [23, e + 1]], c.S.d); for (let y = 68; y < e; y += 6) { L.rect(20, y, 24, 2, "rgba(20,14,30,0.45)"); } L.line(29, 61, 23, e, c.N.d2, 2); L.line(34, 61, 40, e, c.N.d2, 2); }
      L.rect(0, box.end - 4, 64, 1, c.S.m);
    }, hem(L, box, c) { laceHem(L, box, c.N.m, 4, 3); } } },

  // ---- New: fairy tale
  gown: { name: "Princess gown", sleeves: "puff", waist: 6, sleeve(L, a, c, S) { L.line(a.x + 1, a.top, a.x + 1, a.top + 10, S.l2); L.rect(a.x - 1, a.top + a.end - 2, a.w + 2, 2, GOLD); },
    draw(L, box, c, b, T) {
      neckline(L, box, c, "square", GOLD);
      if (box.front) { L.poly([[27, 49], [37, 49], [33, 66], [31, 66]], CREAM); L.line(27, 49, 31, 66, GOLD); L.line(36, 49, 32, 66, GOLD); L.rect(31, 50, 2, 3, "#ef476f"); }
    }, skirt: { len: 31, flare: 14, curve: 0.55, tone: (c) => c.S, draw(L, box, c) {
      if (box.front) { L.poly([[31, 61], [33, 61], [43, 93], [21, 93]], CREAM); L.line(31, 61, 21, 92, GOLD); L.line(32, 61, 42, 92, GOLD); for (let y = 72; y < 92; y += 7) L.line(27 - (y - 72) / 4, y, 36 + (y - 72) / 4, y, c.W.d); }
      L.rect(0, box.end - 4, 64, 2, GOLD); star(L, 18, 78); star(L, 47, 76); star(L, 14, 86); star(L, 50, 85);
    } } },
  fairyDress: { name: "Fairy dress", waist: 5, bareTorso: true,
    draw(L, box, c) {
      const { S } = c;
      for (let y = 48; y < 67; y++) { L.span(y, box.x, box.x + box.w, S.m); L.span(y, box.x, box.x + 6, S.l); L.span(y, box.x + box.w - 7, box.x + box.w, S.d); }
      for (let x = box.x; x < box.x + box.w; x += 6) L.poly([[x, 46], [x + 6, 46], [x + 3, 52]], "#7fbf6a");     // a leaf collar
      L.rect(0, 62, 64, 2, "#5e9e4f"); if (box.front) flower(L, 31, 62, "#ffffff");
    }, skirt: { len: 15, flare: 9, curve: 0.5, tone: (c) => c.S, draw(L, box, c) { L.rect(0, box.end - 6, 64, 1, c.S.l2); star(L, 22, 70, "#ffffff"); star(L, 38, 73, "#ffffff"); },
      hem(L, box, c) { const [l, r] = box.span(box.end), w = (r - l) / 5; for (let i = 0; i < 5; i++) L.poly([[l + w * i, box.end], [l + w * (i + 1), box.end], [l + w * (i + 0.5), box.end + 9]], i % 2 ? c.S.l : c.S.m); } } },
  prince: { name: "Prince coat", sleeves: "long", sleeve(L, a, c) { L.rect(a.x, a.top + a.end - 5, a.w, 5, CREAM); L.rect(a.x, a.top + a.end - 5, a.w, 1, GOLD); },
    draw(L, box, c, b, T) {
      if (box.front) { L.rect(31, 44, 2, 23, T.d2); for (let y = 47; y < 62; y += 5) { L.rect(25, y, 14, 1, GOLD); buttons(L, 24, y, y, 9); buttons(L, 38, y, y, 9); } L.line(19, 44, 42, 65, CREAM, 4); L.line(18, 44, 41, 65, GOLD); }
      if (box.back) L.line(32, 44, 32, 66, T.d2);
    }, over(L, box, c, b, T) {
      L.rect(25, 40, 14, 4, T.d); L.rect(25, 40, 14, 1, GOLD);
      if (box.side) { L.rect(27, 42, 10, 3, GOLD); return; }
      L.mirror(() => { L.rect(14, 42, 9, 3, GOLD); for (let x = 13; x < 22; x += 2) L.rect(x, 45, 1, 3, "#c98b2a"); });
    }, skirt: { len: 12, flare: 4, tone: (c) => c.S, open: true, plain: true, draw(L, box) { L.rect(0, box.end - 2, 64, 1, GOLD); } } },
  robe: { name: "Wizard robe", sleeves: "bell", sleeve(L, a) { L.rect(a.x - 6, a.top + a.end - 3, a.w + 12, 2, GOLD); star(L, a.x + 2, a.top + 8); },
    draw(L, box, c, b, T) { neckline(L, box, c, "v", GOLD); if (!box.side) { star(L, 23, 53); star(L, 41, 57); } },
    skirt: { len: 30, flare: 7, tone: (c) => c.S, draw(L, box, c) { L.rect(0, box.end - 4, 64, 2, GOLD); for (const [x, y] of [[22, 72], [40, 70], [30, 78], [18, 83], [44, 82]]) star(L, x, y); if (box.front) { L.ellipse(37, 85, 3, 3, GOLD); L.ellipse(38, 84, 2, 2, c.S.m); } } },
    belt(L, dir) { const [x, w] = dir === "side" ? [22, 20] : [18, 28]; L.rect(x, 60, w, 3, "#8a5a2b"); L.rect(x, 60, w, 1, "#b57f45"); if (dir === "down") { L.rect(35, 63, 2, 8, "#8a5a2b"); L.rect(34, 71, 4, 3, GOLD); } } },
  // ---- New: everyday
  suit: { name: "Suit and tie", sleeves: "long", sleeve(L, a) { L.rect(a.x, a.top + a.end - 2, a.w, 2, CREAM); },
    draw(L, box, c, b, T) {
      if (!box.front) return;
      L.poly([[25, 42], [39, 42], [32, 60]], CREAM); L.poly([[30, 43], [34, 43], [35, 55], [32, 59], [29, 55]], "#b3303f"); L.rect(30, 43, 4, 2, "#8c2333"); L.line(31, 48, 34, 50, "#e07a83"); L.line(30, 52, 34, 54, "#e07a83");
      L.mirror(() => { L.poly([[21, 42], [25, 42], [32, 60], [25, 53], [22, 50]], T.d); L.line(25, 42, 32, 60, T.d2); });
      L.line(32, 60, 32, 66, T.d2); buttons(L, 31, 62, 62, 9, INK); L.rect(38, 49, 5, 1, T.d2); L.poly([[39, 49], [41, 46], [43, 49]], CREAM);
    } },
  puffer: { name: "Puffer vest", sleeves: "long", sleeveTone: (c) => c.W, sleeve(L, a, c) { L.rect(a.x, a.top + a.end - 3, a.w, 3, c.W.d); },
    draw() {}, over(L, box, c, b, T) {
      const x = box.x - 2, w = box.w + 4;
      for (let y = 43; y < 67; y += 6) { L.rect(x, y + 1, w, 4, T.m); L.rect(x + 1, y, w - 2, 6, T.m); L.rect(x + 2, y + 1, w - 6, 2, T.l); L.rect(x + 1, y + 5, w - 2, 1, T.d2); L.rect(x + w - 4, y + 1, 4, 4, T.d); }
      if (box.front) L.rect(31, 43, 2, 24, METAL);
      L.rect(25, 39, 14, 5, T.d); L.rect(26, 39, 12, 2, T.l);
    } },
  jersey: { name: "Sports jersey", sleeves: "elbow", sleeve(L, a) { L.rect(a.x, a.top + 1, 2, 14, CREAM); L.rect(a.x - 1, a.top + a.end - 3, a.w + 2, 2, CREAM); },
    draw(L, box, c) {
      neckline(L, box, c, "v", CREAM);
      if (box.side) { L.rect(30, 48, 3, 19, CREAM); return; }
      L.mirror(() => L.rect(18, 48, 2, 19, CREAM));
      L.rect(27, 50 + 2, 10, 3, CREAM); L.poly([[34, 54], [37, 54], [32, 65], [29, 65]], CREAM);   // the number 7
    } },
  kimono: { name: "Kimono", sleeves: "bell", sleeve(L, a, c, S) { L.rect(a.x - 6, a.top + a.end - 2, a.w + 12, 2, CREAM); flower(L, a.x + 1, a.top + 13, "#ffffff", "#f28bb0"); },
    draw(L, box, c, b, T) { if (box.front) { L.poly([[28, 42], [36, 42], [32, 48]], c.K.m); L.line(37, 42, 28, 57, CREAM, 3); L.line(25, 42, 32, 50, CREAM, 3); } },
    skirt: { len: 27, flare: 1, tone: (c) => c.S, plain: true, draw(L, box, c) { if (box.front) L.line(28, 62, 35, 90, c.S.d2, 2); for (const [x, y] of [[21, 82], [27, 86], [40, 80], [42, 70], [38, 87]]) flower(L, x, y, "#ffffff", "#f28bb0"); } },
    belt(L, dir) { const [x, w] = dir === "side" ? [22, 20] : [18, 28], T = ramp("#b3303f"); L.rect(x, 55, w, 9, T.m); L.rect(x, 55, w, 1, T.l); L.rect(x, 59, w, 1, GOLD); L.rect(x, 63, w, 1, T.d2); if (dir === "up") { L.ellipse(27, 58, 6, 5, T.l); L.ellipse(38, 58, 6, 5, T.d); L.rect(31, 56, 3, 5, GOLD); } } },
};

// =========================================================
// BOTTOMS
//   tone(c, y, end): the cloth's tones, if not the player's color
//   bareFrom: the legs show skin from this row down (shorts)     tights(c, y, end): ...or stockings
//   wide: how much wider at the end (flares)
//   leg(L, leg, c, b): details on one leg     hips(L, l, r, c): the belt area     bib: overalls
//   skirt: drawSkirt's settings
// =========================================================
const belt = (color, buckle) => (L, l, r, c, b) => { L.rect(l, 64, r - l, 3, color); if (b.dir === "down") L.rect(30, 64, 4, 3, buckle); };
const BOTTOMS = {
  pants: { name: "Pants", leg(L, a, c) { L.rect(a.x + Math.floor(a.w / 2), a.top + 5, 1, a.end - a.top - 5, c.P.d); }, hips: belt("#5b3a24", GOLD) },
  jeans: { name: "Jeans", leg(L, a, c) {
    L.rect(a.left ? a.x + 1 : a.x + a.w - 2, a.top, 1, 30, "#e0a83a"); L.rect(a.x, a.end - 4, a.w, 4, c.P.l2); L.rect(a.x, a.end - 4, a.w, 1, c.P.d);   // orange stitches, folded ends
    L.rect(a.x + 3, a.top + 8, 4, 6, c.P.l);
  }, hips(L, l, r, c, b) { L.rect(l, 66, r - l, 1, "#e0a83a"); if (b.dir === "down") { L.rect(31, 65, 2, 2, GOLD); } } },
  cargo: { name: "Cargo pants", wide: 1, leg(L, a, c) {
    const x = a.left ? a.x - 1 : a.x + a.w - 5;
    L.rect(x, a.top + 8, 6, 8, c.P.l); L.rect(x, a.top + 8, 6, 2, c.P.d2); L.rect(x, a.top + 16, 6, 1, c.P.d2); L.px(x + 3, a.top + 11, GOLD); L.rect(a.x - 2, a.end - 2, a.w + 4, 2, c.P.d2);
  }, hips: belt("#4a4a3a", METAL) },
  joggers: { name: "Joggers", leg(L, a, c) {
    L.rect(a.left ? a.x : a.x + a.w - 3, a.top, 1, 22, CREAM); L.rect(a.left ? a.x + 2 : a.x + a.w - 1, a.top, 1, 22, CREAM);
    L.rect(a.x, a.end - 4, a.w, 5, c.P.d); L.clear(a.x, a.end - 3, 1, 4); L.clear(a.x + a.w - 1, a.end - 3, 1, 4);
  }, hips(L, l, r, c, b) { L.rect(l, 63, r - l, 3, c.P.d); if (b.dir === "down") { L.rect(30, 65, 1, 4, CREAM); L.rect(33, 65, 1, 4, CREAM); } } },
  shorts: { name: "Shorts", bareFrom: 75, wide: 1, leg(L, a, c) { L.rect(a.x - 2, 73, a.w + 4, 2, c.P.l); L.rect(a.x - 2, 72, a.w + 4, 1, c.P.d); }, hips: belt("#f6f0e2", METAL) },
  capri: { name: "Plaid pants", leg(L, a, c) { plaid(L, a.x - 1, a.top, a.w + 2, a.end - a.top + 1, c.P, "#ffd35a"); }, hips: belt(INK, METAL) },
  overalls: { name: "Overalls", wide: 1, leg(L, a, c) { L.rect(a.x - 1, a.end - 4, a.w + 2, 4, c.P.l2); if (a.left) { L.rect(a.x + 1, a.top + 10, 6, 6, "#e76f51"); L.rect(a.x + 2, a.top + 11, 4, 4, "#f4a261"); } },
    bib(L, dir, c) {
      const P = c.P;
      if (dir === "side") { L.rect(31, 50, 11, 14, P.m); L.line(26, 43, 34, 50, P.d, 3); L.rect(22, 60, 20, 4, P.d); return; }
      L.mirror(() => L.line(22, 42, 24, 50, P.d, 3));
      L.rect(23, 50, 18, 14, P.m); L.rect(23, 50, 18, 1, P.l2); L.rect(38, 50, 3, 14, P.d); L.rect(18, 61, 28, 4, P.d);
      if (dir === "down") { L.rect(27, 53, 10, 7, P.l); L.rect(27, 53, 10, 1, P.d2); L.mirror(() => L.rect(23, 50, 3, 3, GOLD)); }
    } },
  skirt: { name: "Pleated skirt", tights: (c, y, end) => (y > end - 10 ? c.W : null), skirt: { len: 15, flare: 6, draw(L, box, c) { L.rect(0, 61, 64, 3, c.P.d2); L.rect(0, box.end - 3, 64, 1, CREAM); } } },
  miniSkirt: { name: "Mini skirt", skirt: { len: 11, flare: 3, plain: true, draw(L, box, c) { L.rect(0, 61, 64, 3, INK); if (box.front) { L.rect(30, 61, 4, 3, METAL); buttons(L, 31, 66, 70, 4, METAL); } L.rect(0, 70, 64, 1, c.P.l); } } },
  longSkirt: { name: "Boho skirt", skirt: { len: 28, flare: 8, draw(L, box, c) { L.rect(0, 70, 64, 1, c.P.d2); L.rect(0, 71, 64, 1, c.P.l2); L.rect(0, 80, 64, 1, c.P.d2); L.rect(0, 81, 64, 1, c.P.l2); for (let x = 8; x < 56; x += 5) { L.rect(x, 75, 2, 2, GOLD); L.rect(x + 2, 85, 2, 2, CREAM); } } } },
  // ---- New (2026-12-23)
  ripped: { name: "Ripped jeans", tone: (c) => c.N, leg(L, a, c) {
    const hole = (x, y, w, h) => { L.rect(x, y, w, h, c.K.m); for (let i = 0; i < h; i += 2) for (let k = i % 4 ? 1 : 0; k < w; k += 3) L.px(x + k, y + i, INK); L.rect(x - 1, y, 1, h, c.N.l2); L.rect(x, y + h, w, 1, c.N.l2); };
    hole(a.x + 2, a.top + (a.left ? 5 : 9), 6, 4); hole(a.x + 2, a.top + (a.left ? 14 : 16), 5, 3);
  }, hips: belt("#17131f", METAL) },
  leatherPants: { name: "Chain pants", tone: (c) => c.N, leg(L, a, c) {
    L.rect(a.x + 2, a.top + 4, 1, 16, "#7a7391"); L.rect(a.x, a.top + 13, a.w, 1, c.P.m); L.rect(a.x, a.top + 16, a.w, 1, c.P.m); L.rect(a.x + a.w - 4, a.top + 12, 2, 6, METAL);
    if (!a.left) for (let i = 0; i < 9; i++) L.px(a.x + a.w - 1 - i, a.top + 3 + Math.round(4 * Math.sin((i / 8) * Math.PI)), METAL);
  }, hips(L, l, r) { L.rect(l, 64, r - l, 3, "#17131f"); for (let x = l + 1; x < r; x += 3) L.px(x, 65, METAL); } },
  laceSkirt: { name: "Lace skirt", tights: (c, y) => (y % 6 < 3 ? c.N : c.P), skirt: { len: 15, flare: 8, tone: (c) => c.N, draw(L, box, c) { L.rect(0, 61, 64, 2, c.P.m); L.rect(0, 70, 64, 1, c.P.m); }, hem(L, box, c) { laceHem(L, box, c.P.m, 5, 4); } } },
  tutu: { name: "Tutu", skirt: { len: 11, flare: 13, curve: 0.45, tone: (c) => c.P, draw(L, box, c) { for (let x = 4; x < 60; x += 3) L.line(32 + (x - 32) * 0.5, 62, x, 74, x % 2 ? c.P.l2 : c.P.l); L.rect(0, 61, 64, 2, c.P.d); star(L, 20, 68, "#ffffff"); star(L, 42, 69, "#ffffff"); }, hem(L, box, c) { laceHem(L, box, c.P.l2, 6, 3); } } },
  petalSkirt: { name: "Petal skirt", skirt: { len: 10, flare: 6, tone: (c) => c.P, plain: true, draw(L) { L.rect(0, 61, 64, 2, "#5e9e4f"); },
    hem(L, box, c) { const [l, r] = box.span(box.end), w = (r - l) / 4; for (let i = 3; i >= 0; i--) { const x = l + w * i; L.poly([[x + w / 2, 62], [x + w, box.end + 2], [x + w / 2, box.end + 13], [x, box.end + 2]], i % 2 ? c.P.d : c.P.m); L.line(x + w / 2, 66, x + w / 2, box.end + 8, c.P.l); } } } },
  stripedTights: { name: "Shorts and tights", bareFrom: 72, tone: (c) => c.N, tights: (c, y) => (y % 6 < 3 ? c.P : c.W), leg(L, a, c) { L.rect(a.x, 71, a.w, 1, c.N.l2); }, hips: belt("#17131f", METAL) },
  flares: { name: "Flared pants", wide: 4, leg(L, a, c) { L.line(a.x + 5, a.top + 4, a.x + 5, a.end, c.P.d); for (let x = a.x - 4; x < a.x + a.w + 4; x += 5) flower(L, x + 1, a.end - 3, CREAM); }, hips: belt("#8a5a2b", GOLD) },
  breeches: { name: "Royal breeches", bareFrom: 77, tights: (c) => c.W, wide: 1, leg(L, a, c) { L.rect(a.x - 1, 75, a.w + 2, 2, GOLD); L.rect(a.left ? a.x : a.x + a.w - 2, a.top, 1, 11, GOLD); }, hips: belt(CREAM, GOLD) },
};

// =========================================================
// SHOES: rows "end" to end + 7 (boots go up the leg).
//   front(L, x, end, w, c, left, back)   one shoe, facing us (or from behind)
//   side(L, x, end, w, c)                the toes point right
// =========================================================
// Most shoes: colors, "up" = how high the boot goes, "sole" = how thick, and one more detail
function shoe(name, color, { sole = shade(color, -0.5), thick = 2, up = 0, extra, low = 0 } = {}) {
  const T = ramp(color);
  const paint = (L, x, end, w, side, left, back) => {
    const top = end - up + low, leg = side ? w - 4 : w;
    if (up) L.form(top, end + 1, () => [side ? x - 1 : x + 1, side ? x + leg + 1 : x + leg - 1], T, 2, 3);
    L.form(Math.max(end, top), end + 7 - thick, (y) => { const cut = y < end + 2 ? 1 : 0; return [x + (side ? 0 : cut), x + (side ? (y < end + 2 ? leg + 1 : w) : w - cut)]; }, T, 2, 3);
    L.rect(x, end + 8 - thick, w, thick, sole);
    if (extra) extra(L, x, end, w, T, side, left, back);
  };
  return { name, color, front: (L, x, end, w, c, left, back) => paint(L, x, end, w, false, left, back), side: (L, x, end, w) => paint(L, x, end, w, true) };
}
const SHOES = {
  leather: shoe("Brown shoes", "#7a4a2b", { extra(L, x, end, w, T, side, left, back) { if (!back) L.rect(side ? x + w - 7 : x + 4, end + 2, 4, 1, T.l2); } }),
  sneakers: shoe("Sneakers", "#e4572e", { sole: "#ffffff", thick: 3, extra(L, x, end, w, T, side, left, back) { L.rect(side ? x + w - 4 : x + 2, end + 3, side ? 4 : w - 4, 2, "#ffffff"); if (!back) for (let i = 0; i < 2; i++) L.rect(side ? x + w - 8 : x + 4, end + i * 2, 4, 1, "#ffffff"); } }),
  boots: shoe("Combat boots", INK, { up: 8, sole: "#17131f", thick: 3, extra(L, x, end, w, T, side, left, back) { L.rect(x + 1, end - 8, w - (side ? 6 : 2), 2, "#6d6685"); if (!back) for (let i = -5; i < 3; i += 2) L.rect(side ? x + w - 7 : x + 4, end + i, 4, 1, "#cfc8dd"); } }),
  rain: shoe("Rain boots", "#f2c230", { up: 7, sole: "#a8741c", extra(L, x, end, w, T, side) { L.rect(x + 1, end - 7, w - (side ? 6 : 2), 2, "#fff0b0"); L.rect(x + 2, end - 3, 2, 5, T.l2); } }),
  ballet: shoe("Ballet flats", "#f2a0b8", { low: 2, thick: 1, extra(L, x, end, w, T, side, left, back) { if (back) return; const m = side ? x + w - 5 : x + w / 2 - 1; L.rect(m - 2, end + 3, 2, 2, "#ffffff"); L.rect(m + 2, end + 3, 2, 2, "#ffffff"); L.rect(m, end + 3, 2, 2, T.d); } }),
  sandals: { name: "Sandals", color: "#a8652f",
    front(L, x, end, w, c, left, back) { L.form(end, end + 6, () => [x + 1, x + w - 1], c.K, 1, 2); L.rect(x, end + 6, w, 2, "#7a4a2b"); L.rect(x + 1, end + 1, w - 2, 1, "#a8652f"); if (!back) { L.line(x + 2, end + 2, x + w / 2, end + 5, "#a8652f"); L.line(x + w - 3, end + 2, x + w / 2, end + 5, "#a8652f"); } },
    side(L, x, end, w, c) { L.form(end, end + 5, (y) => [x, x + (y < end + 3 ? w - 4 : w - 1)], c.K, 1, 2); L.rect(x, end + 6, w, 2, "#7a4a2b"); L.rect(x, end + 1, w - 4, 1, "#a8652f"); L.line(x + w - 5, end + 2, x + w - 7, end + 5, "#a8652f"); } },
  bunny: { name: "Bunny slippers", color: "#fdf3f6",
    front(L, x, end, w, c, left, back) { const T = ramp("#fdf3f6"); L.rect(x + 2, end - 5, 3, 7, T.m); L.rect(x + w - 5, end - 5, 3, 7, T.m); if (!back) { L.rect(x + 3, end - 4, 1, 5, "#f7a8bd"); L.rect(x + w - 4, end - 4, 1, 5, "#f7a8bd"); } L.form(end + 1, end + 7, (y) => [x + (y < end + 2 ? 1 : 0), x + w - (y < end + 2 ? 1 : 0)], T, 2, 2); if (!back) { L.rect(x + 3, end + 3, 1, 2, INK); L.rect(x + w - 4, end + 3, 1, 2, INK); L.rect(x + w / 2 - 1, end + 5, 2, 1, "#f27a9a"); } },
    side(L, x, end, w) { const T = ramp("#fdf3f6"); L.rect(x + w - 7, end - 5, 3, 7, T.m); L.rect(x + w - 6, end - 4, 1, 5, "#f7a8bd"); L.form(end + 1, end + 7, () => [x, x + w], T, 2, 2); L.rect(x + w - 4, end + 3, 1, 2, INK); L.px(x + w - 1, end + 4, "#f27a9a"); } },
  platforms: shoe("Platform boots", INK, { up: 12, sole: "#4a445a", thick: 5, extra(L, x, end, w, T, side) { for (const y of [end - 10, end - 5, end]) { L.rect(x + 1, y, w - (side ? 6 : 2), 2, "#17131f"); L.rect(x + (side ? 5 : w / 2 - 1), y, 3, 2, METAL); } for (let i = 0; i < w; i += 3) L.rect(x + i, end + 5, 1, 3, "#17131f"); } }),
  glass: shoe("Glass slippers", "#a9dcf0", { low: 2, thick: 1, sole: "#6fb3d1", extra(L, x, end, w, T, side) { L.rect(x + 2, end + 3, 2, 1, "#ffffff"); star(L, side ? x + w - 3 : x + w - 4, end + 4, "#ffffff"); } }),
  elf: shoe("Elf boots", "#5e9e4f", { up: 5, sole: "#6b4423", extra(L, x, end, w, T, side, left) { for (let i = 0; i < w - (side ? 4 : 0); i += 4) L.poly([[x + i, end - 5], [x + i + 4, end - 5], [x + i + 2, end - 1]], "#c5e08a"); const tip = side ? x + w : left ? x - 1 : x + w - 1; L.rect(tip, end + 1, 2, 4, T.m); L.rect(tip, end, 2, 2, GOLD); } }),
};

// =========================================================
// HATS: over the hair.   draw(L, dir, c, b)     behind(L, dir, c): behind the head
// (the head is columns 14-49 facing us, 13-48 from the side; the hair starts at row 5)
// covers: [row, left, right] -> a hat that sits over the whole head. The hair goes UNDER it: nothing above that
//   row, and just below it no wider than the hat (tuckHair). Without it a bun or an afro came out through the hat.
//   No covers = the hair stays free (a crown, ears, a bow, headphones...).
// =========================================================
const dome = (L, T, top, bottom, rx = 19, cx = 32) => L.form(top, bottom, (y) => { const w = Math.round(rx * Math.pow(1 - Math.pow((bottom + 4 - y) / (bottom + 5 - top), 2.6), 1 / 2.6)); return [cx - w, cx + w]; }, T, 4, 6);
const brim = (L, T, y, rx, ry, cx = 32) => { L.ellipse(cx, y + 1, rx, ry, T.d2); L.ellipse(cx, y, rx, ry, T.m); L.ellipse(cx - 3, y - 1, rx - 6, Math.max(1, ry - 2), T.l); };
function tuckHair(L, [row, left, right]) {
  const g = L.canvas.getContext("2d");
  g.clearRect(0, 0, CHAR_W, row);
  for (let y = row; y < row + 12; y++) {                   // big hair opens out again little by little
    const more = Math.round((y - row) * 1.6);
    g.clearRect(0, y, Math.max(0, left - more), 1);
    g.clearRect(right + more, y, CHAR_W, 1);
  }
}
const HATS = {
  none: { name: "None" },
  beanie: { name: "Beanie", covers: [14, 11, 53], draw(L) {
    const T = ramp("#d64545");
    dome(L, T, 3, 15, 20); for (let x = 16; x < 50; x += 4) L.atop(() => L.line(32 + (x - 32) * 0.7, 3, x, 12, T.d));
    L.rect(11, 12, 42, 6, T.l); for (let x = 13; x < 53; x += 3) L.rect(x, 13, 1, 4, T.d); L.rect(47, 12, 6, 6, T.d);
    L.ellipse(32, 3, 5, 3, CREAM); L.rect(29, 1, 3, 2, "#ffffff");
  } },
  cap: { name: "Cap", covers: [13, 12, 52], draw(L, dir) {
    const T = ramp("#3d6fb5");
    dome(L, T, 3, 14, 20); L.atop(() => { L.line(32, 3, 32, 14, T.d); L.line(24, 4, 19, 14, T.d); L.line(40, 4, 45, 14, T.d); });
    L.rect(30, 2, 4, 2, T.l2);
    if (dir === "side") { L.rect(44, 13, 17, 3, T.d); L.rect(44, 12, 15, 1, T.l); }
    else if (dir === "down") { L.ellipse(32, 16, 17, 3, T.d); L.rect(17, 14, 30, 1, T.l); L.ellipse(32, 9, 4, 3, CREAM); L.rect(31, 7, 2, 4, T.d); }
    else L.rect(25, 11, 14, 4, T.d2);
  } },
  strawHat: { name: "Straw hat", covers: [13, 4, 60], draw(L) {
    const T = ramp("#ecc763");
    brim(L, T, 14, 30, 4); dome(L, T, 1, 13, 16); L.rect(16, 9, 32, 4, "#c0392b"); L.rect(16, 9, 32, 1, "#e06a5c");
    L.atop(() => { for (let x = 3; x < 62; x += 4) { L.px(x, 14, T.d); L.px(x + 2, 16, T.d); } for (let x = 18; x < 46; x += 4) { L.px(x, 4, T.d); L.px(x + 2, 6, T.d); } });
  } },
  headphones: { name: "Headphones", draw(L, dir) {
    const D = ramp("#3b3f5c"), O = ramp("#e76f51");
    if (dir === "side") { L.rect(27, 3, 5, 18, D.m); L.rect(27, 3, 2, 18, D.l); L.ellipse(29, 26, 7, 8, D.d); L.ellipse(29, 26, 5, 6, O.m); L.ellipse(28, 24, 2, 3, O.l); return; }
    for (let x = 11; x < 53; x++) { const y = Math.round(15 - 13 * Math.sqrt(Math.max(0, 1 - Math.pow((x + 0.5 - 32) / 21, 2)))); L.rect(x, y, 1, 4, D.m); L.rect(x, y, 1, 1, D.l2); }
    L.mirror(() => { L.rect(8, 17, 6, 16, D.d); L.rect(9, 18, 4, 14, O.m); L.rect(9, 18, 2, 12, O.l); });
  } },
  flowerCrown: { name: "Flower crown", draw(L) {
    for (let x = 11; x < 53; x++) L.rect(x, 12 - Math.round(4 * Math.cos(((x - 32) / 21) * 1.5)), 1, 3, x % 3 ? "#6a994e" : "#8fc46a");
    [[13, 11, "#ef476f"], [20, 8, "#ffffff"], [27, 7, "#c77dff"], [34, 6, "#ffb3c6"], [41, 8, "#ffd166"], [48, 10, "#ef476f"]].forEach(([x, y, color]) => { L.ellipse(x, y, 4, 3, shade(color, -0.15)); L.ellipse(x, y - 1, 3, 2, color); L.rect(x - 1, y - 1, 2, 2, color === "#ffd166" ? "#e76f51" : GOLD); });
  } },
  chefHat: { name: "Chef hat", covers: [14, 14, 50], draw(L) {
    const T = ramp("#fbfbf8");
    for (const [x, y, r] of [[19, 6, 8], [45, 6, 8], [32, 4, 10]]) { L.ellipse(x, y, r, 5, T.d); L.ellipse(x - 1, y - 1, r - 1, 4, T.m); }
    L.rect(15, 8, 34, 8, T.m); L.rect(15, 13, 34, 4, T.d); L.rect(15, 13, 34, 1, "#c9c3b5"); for (let x = 19; x < 48; x += 6) L.rect(x, 6, 1, 7, T.d);
  } },
  crown: { name: "Crown", draw(L) {
    const T = ramp("#f0bf3c");
    L.rect(15, 9, 34, 7, T.m); L.rect(15, 9, 8, 7, T.l); L.rect(43, 9, 6, 7, T.d); L.rect(15, 15, 34, 2, T.d2);
    for (const x of [15, 24, 33, 42]) L.poly([[x, 10], [x + 3.5, 1], [x + 7, 10]], x < 30 ? T.l : T.m);
    for (const [x, color] of [[18, "#ef476f"], [27, "#4f8fe0"], [36, "#2fb47c"], [45, "#ef476f"]]) { L.rect(x - 1, 11, 3, 3, color); L.px(x - 1, 11, "#ffffff"); L.rect(x, 0, 2, 2, "#fff6da"); }
  } },
  partyHat: { name: "Party hat", draw(L) {
    const colors = ["#9b5de5", "#ffd166", "#ef476f"];
    for (let y = 2; y < 17; y++) { const w = Math.round((y - 1) * 0.75) + 1; L.span(y, 32 - w, 32 + w, colors[Math.floor((y + 1) / 4) % 3]); L.span(y, 32 + w - 3, 32 + w, shade(colors[Math.floor((y + 1) / 4) % 3], -0.2)); }
    L.ellipse(32, 2, 4, 2, CREAM); for (const [x, y] of [[28, 11], [35, 13], [31, 7], [24, 15]]) L.rect(x, y, 1, 1, "#ffffff");
  } },
  // ---- New (2026-12-23)
  catEars: { name: "Cat ears", draw(L, dir) {
    const T = ramp(INK);
    const ear = (x) => { L.poly([[x, 11], [x + 3, 0], [x + 13, 8]], T.m); L.poly([[x + 3, 9], [x + 4, 3], [x + 9, 8]], "#e88aa5"); L.line(x, 10, x + 3, 0, T.l2); };
    if (dir === "side") ear(24); else L.mirror(() => ear(15));
  } },
  bunnyEars: { name: "Bunny ears", draw(L, dir) {
    const ear = (x, bent) => { L.rect(x, 1, 7, 12, "#fdf3f6"); L.rect(x + 1, 0, 5, 1, "#fdf3f6"); L.rect(x + 2, 2, 3, 10, "#f7a8bd"); if (bent) { L.rect(x + 5, 0, 9, 6, "#fdf3f6"); L.rect(x + 12, 3, 4, 7, "#e6d6dd"); L.rect(x + 6, 2, 6, 2, "#f7a8bd"); } };
    if (dir === "side") ear(25); else { ear(20); ear(36, true); }
  } },
  bow: { name: "Big bow", draw(L, dir) { const x = dir === "side" ? 24 : 32; ribbon(L, x, 7, ramp("#ef476f"), 8); L.rect(x - 2, 4, 5, 6, "#ff8fab"); L.rect(x - 6, 5, 2, 1, "#ffc2d1"); } },
  beret: { name: "Beret", covers: [13, 9, 52], draw(L) { const T = ramp("#b3303f"); L.ellipse(28, 8, 22, 7, T.d); L.ellipse(27, 7, 21, 6, T.m); L.ellipse(21, 4, 10, 2, T.l); L.rect(13, 13, 37, 3, T.d2); L.rect(26, 0, 3, 3, T.d); } },
  bucketHat: { name: "Bucket hat", covers: [15, 7, 57], draw(L) { const T = ramp("#8fbf7a"); L.poly([[18, 2], [46, 2], [50, 13], [14, 13]], T.m); L.rect(18, 2, 28, 1, T.l2); L.poly([[13, 12], [51, 12], [58, 19], [6, 19]], T.d); L.poly([[13, 12], [40, 12], [42, 17], [8, 17]], T.m); L.rect(14, 12, 36, 1, T.d2); for (const x of [21, 38]) flower(L, x, 7, "#ffffff"); } },
  witchHat: { name: "Witch hat", covers: [13, 4, 60], draw(L) {
    const T = ramp("#3a2f52");
    brim(L, T, 14, 29, 4); L.poly([[17, 14], [27, 3], [40, 0], [49, 3], [41, 5], [47, 14]], T.m); L.poly([[17, 14], [27, 3], [33, 1], [25, 14]], T.l); L.poly([[41, 5], [47, 14], [41, 14], [37, 5]], T.d);
    L.poly([[18, 12], [21, 9], [44, 9], [47, 13], [17, 13]], "#9b5de5"); L.rect(29, 8, 7, 6, GOLD); L.rect(31, 10, 3, 2, "#9b5de5"); L.rect(48, 3, 2, 3, GOLD);
  } },
  horns: { name: "Little horns", draw(L, dir) {
    const T = ramp("#8c2333");
    const horn = (x) => { L.poly([[x, 12], [x - 3, 5], [x - 1, 0], [x + 3, 6], [x + 8, 9]], T.m); L.line(x - 2, 4, x + 1, 11, T.l2); L.line(x + 1, 6, x + 6, 9, T.d); };
    if (dir === "side") horn(29); else L.mirror(() => horn(18));
  } },
  topHat: { name: "Top hat", covers: [13, 8, 56], draw(L) { const T = ramp(INK); L.rect(18, 0, 28, 13, T.m); L.rect(20, 0, 4, 13, T.l2); L.rect(40, 0, 6, 13, T.d2); L.rect(18, 8, 28, 5, "#8c2333"); L.ellipse(32, 14, 24, 3, T.d2); L.ellipse(32, 13, 24, 2, T.l); L.rect(18, 8, 28, 4, "#8c2333"); L.ellipse(41, 8, 4, 3, "#d1243d"); L.px(40, 7, "#ff9aa2"); } },
  tiara: { name: "Tiara", draw(L, dir) {
    if (dir === "up") { L.rect(14, 12, 36, 2, METAL); return; }
    for (let x = 14; x < 50; x++) L.rect(x, 13 - Math.round(4 * Math.cos(((x - 32) / 19) * 1.5)), 1, 2, x < 32 ? "#ffffff" : METAL);
    for (const [x, h] of [[20, 4], [26, 6], [32, 9], [38, 6], [44, 4]]) { L.poly([[x - 3, 11], [x, 11 - h], [x + 3, 11]], "#eef4ff"); L.rect(x - 1, 9, 2, 2, x === 32 ? "#ff6fa3" : "#8fd3ff"); }
  } },
};

// =========================================================
// ON THE BACK
//   behind(L, dir, c, b): facing us and from the side    rear(L, dir, c, b): from behind (over the arms)
//   straps(L, dir): on the shoulders
// =========================================================
// Wings: "wing" draws the left one (columns 0-26), open to the left
const wings = (name, wing) => ({ name,
  behind(L, dir) { if (dir === "side") wing(L, -2); else L.mirror(() => wing(L, 0)); },
  rear(L) { L.mirror(() => wing(L, 5)); } });
const BACKS = {
  none: { name: "None" },
  backpack: { name: "Backpack",
    behind(L, dir) { const T = ramp("#c8553d"); if (dir === "side") { L.form(43, 64, (y) => [y < 45 ? 13 : 11, 24], T, 3, 3); L.rect(8, 54, 6, 9, T.d); } },
    rear(L) { const T = ramp("#c8553d"); L.form(43, 66, (y) => [y < 45 ? 21 : 19, y < 45 ? 43 : 45], T, 3, 4); L.rect(19, 50, 26, 2, T.d2); L.rect(23, 55, 18, 9, T.l); L.rect(23, 55, 18, 1, T.d2); L.rect(30, 49, 4, 5, GOLD); L.rect(29, 40, 6, 3, T.d2); },
    straps(L, dir) { if (dir === "down") L.mirror(() => { L.rect(20, 42, 4, 18, "#8f3a2a"); L.rect(20, 42, 1, 18, "#c8553d"); }); else L.line(26, 43, 26, 58, "#8f3a2a", 3); } },
  cape: { name: "Cape",
    behind(L, dir) {
      const T = ramp("#8c2333"), side = dir === "side";
      L.form(43, 88, (y) => { const t = (y - 43) / 45; return side ? [Math.round(24 - 14 * t), 32] : [Math.round(17 - 9 * t), Math.round(47 + 9 * t)]; }, T, 3, 5);
      if (!side) { L.poly([[20, 43], [44, 43], [51, 89], [13, 89]], T.d2); }
    },
    rear(L) { const T = ramp("#8c2333"); L.form(42, 88, (y) => { const t = (y - 42) / 46; return [Math.round(17 - 7 * t), Math.round(47 + 7 * t)]; }, T, 4, 7); for (const x of [22, 28, 35, 41]) L.line(32 + (x - 32) * 0.8, 46, 32 + (x - 32) * 1.3, 88, T.d); L.rect(21, 41, 22, 4, T.l); L.rect(29, 41, 6, 3, GOLD); },
    straps(L, dir) { const T = ramp("#8c2333"); if (dir === "side") { L.poly([[22, 42], [40, 42], [38, 47], [22, 49]], T.m); L.rect(37, 43, 3, 3, GOLD); return; } L.mirror(() => L.poly([[14, 45], [20, 41], [32, 43], [32, 46], [22, 48]], T.m)); L.rect(30, 43, 4, 4, GOLD); } },
  fairyWings: wings("Fairy wings", (L, x) => {
    L.poly([[x + 24, 50], [x + 14, 34], [x + 4, 28], [x + 1, 33], [x + 3, 44], [x + 12, 52]], "#c9f2ec"); L.poly([[x + 22, 51], [x + 8, 54], [x + 3, 62], [x + 7, 68], [x + 14, 66]], "#e3d2ff");
    L.poly([[x + 20, 47], [x + 12, 37], [x + 5, 32], [x + 5, 41], [x + 12, 48]], "#effffb"); L.line(x + 22, 49, x + 5, 32, "#8fd8cc"); L.line(x + 20, 52, x + 7, 63, "#bfa3ee"); star(L, x + 5, 38, "#ffffff"); star(L, x + 9, 60, "#ffffff");
  }),
  batWings: wings("Bat wings", (L, x) => {
    const T = ramp("#3a2f52");
    L.poly([[x + 24, 52], [x + 17, 38], [x + 8, 30], [x + 5, 27], [x + 1, 38], [x + 1, 56], [x + 6, 51], [x + 9, 59], [x + 14, 53], [x + 18, 61]], T.m);
    L.line(x + 22, 48, x + 6, 29, T.l2, 2); L.line(x + 8, 32, x + 3, 52, T.l); L.line(x + 12, 36, x + 9, 56, T.l); L.line(x + 17, 41, x + 17, 58, T.l);
  }),
  butterfly: wings("Butterfly wings", (L, x) => {
    L.poly([[x + 24, 50], [x + 16, 33], [x + 5, 26], [x + 1, 30], [x + 1, 44], [x + 10, 52]], INK); L.poly([[x + 22, 49], [x + 15, 35], [x + 6, 29], [x + 3, 32], [x + 4, 43], [x + 12, 50]], "#f2852e"); L.poly([[x + 18, 45], [x + 12, 36], [x + 7, 33], [x + 8, 41]], "#ffc04d");
    L.poly([[x + 23, 51], [x + 8, 53], [x + 3, 60], [x + 6, 70], [x + 13, 68]], INK); L.poly([[x + 20, 53], [x + 9, 55], [x + 5, 61], [x + 8, 67], [x + 12, 65]], "#f2852e"); for (const [a, b] of [[2, 34], [2, 40], [5, 65], [4, 61]]) L.rect(x + a, b, 2, 1, "#ffffff"); L.line(x + 21, 48, x + 6, 36, INK);
  }),
  angel: wings("Angel wings", (L, x) => {
    const T = ramp("#ffffff");
    [[24, 36, 1, 32, 8], [24, 42, 0, 42, 8], [24, 47, 3, 52, 7], [24, 51, 8, 60, 6]].forEach(([x1, y1, x2, y2, w], i) => { L.poly([[x + x1, y1], [x + x2 + 5, y2 - w / 2], [x + x2, y2 + 1], [x + x2 + 3, y2 + w], [x + x1, y1 + w + 3]], i % 2 ? "#eef1fb" : T.m); L.line(x + x1, y1 + w, x + x2 + 3, y2 + w - 1, "#c4cbe3"); });
  }),
};
