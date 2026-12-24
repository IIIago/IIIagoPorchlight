// =========================================================
// CHARACTER SPRITES (pixel art, 64 × 96 pixels: double detail since 2026-12-23)
//
// Friends' feedback: "some clothes look too similar". Before, every top was the same box with a
// small line on it. Now the character has real detail, and clothes have different SHAPES:
// puffy sleeves, long coats, corsets, capes, wings...
//
// The files:
//   sprites-character.js (this one) -> the body, the face, and how the layers are put together
//   sprites-hair.js                 -> hair
//   sprites-clothes.js              -> tops, bottoms, shoes, hats and things on the back
//   sprites-actions.js              -> arms and things in the hands (typing, reading, watering...)
//
// LAYERS: each part (legs, top, arms, head, hair...) is drawn on its own see-through sheet, gets a
// thin dark outline, and goes on top of the others. So a new style is only a small entry in a list.
// The Appearance app (appearance.js) shows these lists.
//
// Three directions: "down" (facing us), "up" (back), "side"
// (facing right; facing left is the same picture, flipped).
// Light comes from the top-left: left edges lighter, right darker.
//
// Where things are (x 0-63, y 0-95): the head is rows 9-41, the body 42-65, the legs 66-85, the
// shoes 86-93. Facing us, the middle is between columns 31 and 32, so the mirror of x is 63 - x.
// The poses in sprites-actions.js use HALF of these numbers (the old 32 × 48 size): see "coarse".
// =========================================================

const CHAR_W = 64, CHAR_H = 96;
const EYE_COLOR = "#2d2238";
const MOUTH_COLOR = "#b5534a";
const METAL = "#d9dde3";        // piercings, zips, studs
const GOLD = "#ffd35a";         // earrings, buttons
const INK = "#2b2735";          // black clothes (not pure black: shadows still show)
const CREAM = "#f6f0e2";        // white clothes

// A rectangle with its corners cut off: looks round in pixel art (the poses use it)
function roundRect(p, x, y, w, h, color) {
  p.rect(x + 1, y, w - 2, h, color);
  p.rect(x, y + 1, w, h - 2, color);
}

// ---------------------------------------------------------
// COLORS: 5 tones of one color, like a painter does: shadows get a little purple, lights a little
// yellow. (Only darker and lighter would look grey.)   mixColor: sprites-yard.js
// ---------------------------------------------------------
const tones = {};
function ramp(color) {
  return (tones[color] ||= {
    l2: mixColor(color, "#fff6da", 0.42), l: mixColor(color, "#fff1cf", 0.2), m: color,
    d: mixColor(color, "#2a1744", 0.2), d2: mixColor(color, "#241238", 0.4),
  });
}

// ---------------------------------------------------------
// A LAYER: the tools of pixel-art.js, and a few more
//   F.span(y, l, r, color)     one row, from column l to r (r not included)
//   F.form(y1, y2, span, ramp) a round shape, row by row: light on the left, shadow on the right
//   F.poly(points, color)      any shape with corners, filled
//   F.line(x1, y1, x2, y2, color, thick)
//   F.atop(fn)                 paint only over what is already on this layer (stripes stay inside the shirt)
//   F.mirror(fn)               draws fn twice: as it is, and mirrored (two eyes, two sleeves)
//   F.coarse(fn)               the old 32 × 48 size, made bigger and smooth (Scale2x): the poses
// ---------------------------------------------------------
function characterLayer() {
  const canvas = newCanvas(CHAR_W, CHAR_H), ctx = canvas.getContext("2d", { willReadFrequently: true });
  const F = makePainter(canvas);
  F.canvas = canvas;
  F.span = (y, l, r, color) => { if (r > l) F.rect(l, y, r - l, 1, color); };
  F.form = (y1, y2, span, tone, light = 2, dark = 3) => {
    for (let y = y1; y <= y2; y++) {
      const [l, r] = span(y);
      if (r <= l) continue;
      F.span(y, l, r, tone.m);
      F.span(y, l, Math.min(r, l + light), tone.l);
      F.span(y, Math.max(l, r - dark), r, tone.d);
    }
  };
  F.poly = (points, color) => {
    const ys = points.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cuts = [];
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length], at = y + 0.5;
        if ((y1 <= at && y2 > at) || (y2 <= at && y1 > at)) cuts.push(x1 + ((at - y1) / (y2 - y1)) * (x2 - x1));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) F.span(y, Math.round(cuts[i]), Math.round(cuts[i + 1]), color);
    }
  };
  F.line = (x1, y1, x2, y2, color, thick = 1) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) F.rect(Math.round(x1 + ((x2 - x1) * i) / steps), Math.round(y1 + ((y2 - y1) * i) / steps), thick, thick, color);
  };
  F.atop = (fn) => { ctx.globalCompositeOperation = "source-atop"; fn(); ctx.globalCompositeOperation = "source-over"; };
  F.mirror = (fn) => {
    fn(1);
    ctx.save();
    ctx.translate(CHAR_W, 0);
    ctx.scale(-1, 1);
    fn(-1);
    ctx.restore();
  };
  F.coarse = (fn) => {
    const small = newCanvas(CHAR_W / 2, CHAR_H / 2);
    fn(makePainter(small));
    const image = scale2x(small.getContext("2d").getImageData(0, 0, CHAR_W / 2, CHAR_H / 2), CHAR_W / 2, CHAR_H / 2);
    const big = newCanvas(CHAR_W, CHAR_H);
    big.getContext("2d").putImageData(image, 0, 0);
    ctx.drawImage(big, 0, 0);
  };
  return F;
}

// =========================================================
// THE STYLE LISTS
// Every list is { id: { name, ...settings, draw? } }. The ids are saved,
// so never rename one (old saves would fall back to the default). New styles go at the END: the
// made-up neighbors' faces are picked by their place in the list (neighborhood.js).
// =========================================================

// ---------------------------------------------------------
// FACE SHAPES: half of the face's width at the cheeks, the jaw and the chin.   extra = a longer chin
// ---------------------------------------------------------
const FACES = {
  round:   { name: "Round",   cheek: 18, jaw: 16, chin: 9 },
  oval:    { name: "Oval",    cheek: 17, jaw: 13, chin: 7 },
  square:  { name: "Square",  cheek: 18, jaw: 18, chin: 14 },
  heart:   { name: "Heart",   cheek: 18, jaw: 12, chin: 4 },
  long:    { name: "Long",    cheek: 16, jaw: 14, chin: 8, extra: 2 },
  chubby:  { name: "Chubby",  cheek: 19, jaw: 19, chin: 11 },
  diamond: { name: "Diamond", cheek: 19, jaw: 13, chin: 5 },
  pear:    { name: "Pear",    cheek: 17, jaw: 19, chin: 14 },
  narrow:  { name: "Narrow",  cheek: 15, jaw: 13, chin: 7 },
  wide:    { name: "Wide",    cheek: 20, jaw: 18, chin: 11 },
};

// ---------------------------------------------------------
// EYES: each draw() paints ONE eye in a box of 5 columns, rows 20-27.
//   e(k, y, color, w, h) paints in it: k = 0 is the side of the nose, 4 the outer side
//   x = the box's left column (the shine is always on the left, where the light comes from)
//   i = the eye color's tones     c = the character's colors
// Closed eyes (blinking) are always a soft line.
// ---------------------------------------------------------
const openEye = (F, x, e, i) => {
  F.rect(x, 21, 5, 6, EYE_COLOR); F.rect(x + 1, 20, 3, 8, EYE_COLOR);
  F.rect(x + 1, 24, 3, 3, i.m); F.rect(x + 1, 26, 3, 1, i.l2);
  F.rect(x + 2, 23, 1, 3, EYE_COLOR);
  F.rect(x + 1, 21, 2, 2, "#ffffff"); F.px(x + 3, 25, "#ffffff");
};
const eyebrow = (e, c, inner, outer) => { e(0, inner, c.H.d2, 2, 2); e(2, Math.round((inner + outer) / 2), c.H.d2, 2, 2); e(4, outer, c.H.d2, 2, 2); };
const EYES = {
  normal: { name: "Normal", draw: openEye },
  big: { name: "Big", draw(F, x, e, i) {
    F.rect(x - 1, 20, 7, 7, EYE_COLOR); F.rect(x, 19, 5, 9, EYE_COLOR);
    F.rect(x, 23, 5, 4, i.m); F.rect(x + 1, 26, 3, 1, i.l2); F.rect(x + 2, 22, 2, 4, EYE_COLOR);
    F.rect(x, 20, 2, 3, "#ffffff"); F.rect(x + 3, 25, 1, 1, "#ffffff");
  } },
  small: { name: "Small", draw(F, x) {
    F.rect(x + 1, 23, 3, 4, EYE_COLOR); F.px(x + 1, 23, "#ffffff");
  } },
  sleepy: { name: "Sleepy", draw(F, x, e, i, c) {
    F.rect(x, 24, 5, 3, EYE_COLOR); F.rect(x + 1, 25, 3, 1, i.m); F.px(x + 1, 24, "#ffffff");
    F.rect(x, 21, 5, 2, c.K.d); F.rect(x, 23, 5, 1, EYE_COLOR); e(5, 22, EYE_COLOR);
  } },
  happy: { name: "Happy", draw(F, x) {           // little arches: ^ ^
    F.rect(x, 24, 1, 2, EYE_COLOR); F.rect(x + 1, 22, 1, 2, EYE_COLOR); F.rect(x + 2, 22, 1, 1, EYE_COLOR);
    F.rect(x + 3, 22, 1, 2, EYE_COLOR); F.rect(x + 4, 24, 1, 2, EYE_COLOR);
  } },
  lashes: { name: "Lashes", draw(F, x, e, i, c) {
    openEye(F, x, e, i);
    e(0, 19, EYE_COLOR, 5, 1); e(5, 20, EYE_COLOR, 1, 2); e(6, 18, EYE_COLOR, 1, 2); e(4, 18, EYE_COLOR); e(7, 21, EYE_COLOR);
  } },
  angry: { name: "Angry", draw(F, x, e, i, c) { openEye(F, x, e, i); eyebrow(e, c, 19, 16); } },
  sad: { name: "Sad", draw(F, x, e, i, c) { openEye(F, x, e, i); eyebrow(e, c, 15, 18); } },
  sparkly: { name: "Sparkly", draw(F, x, e, i) {
    EYES.big.draw(F, x, e, i);
    F.rect(x, 22, 5, 5, i.m); F.rect(x + 1, 26, 3, 1, i.l2);
    F.rect(x + 1, 21, 1, 3, "#ffffff"); F.rect(x, 22, 3, 1, "#ffffff"); F.px(x + 3, 25, "#ffffff"); F.px(x + 4, 24, i.l2);
  } },
  cat: { name: "Cat", draw(F, x, e, i) {          // a bright eye with a thin pupil, tilted up outward
    e(0, 22, EYE_COLOR, 5, 6); e(1, 21, EYE_COLOR, 4, 1); e(4, 20, EYE_COLOR, 2, 2); e(6, 19, EYE_COLOR);
    F.rect(x, 23, 5, 3, i.l); F.rect(x + 1, 26, 3, 1, i.l); F.rect(x + 2, 22, 1, 5, EYE_COLOR); F.px(x + 1, 23, "#ffffff");
  } },
  // New (2026-12-23)
  smoky: { name: "Smoky", draw(F, x, e, i, c) {    // dark makeup all around
    F.rect(x - 1, 19, 7, 8, mixColor(c.skin, "#33203f", 0.72)); F.rect(x, 18, 5, 10, mixColor(c.skin, "#33203f", 0.55));
    openEye(F, x, e, i);
    e(5, 19, INK, 2, 2); e(7, 18, INK); e(2, 28, INK, 1, 2);
  } },
  wink: { name: "Wink", draw(F, x, e, i) { (x < 32 ? EYES.happy : EYES.normal).draw(F, x, e, i); } },
  dreamy: { name: "Dreamy", draw(F, x, e) {         // closed, with long lashes
    F.rect(x, 24, 5, 1, EYE_COLOR); F.rect(x + 1, 25, 3, 1, EYE_COLOR);
    e(5, 23, EYE_COLOR, 1, 1); e(4, 26, EYE_COLOR); e(5, 25, EYE_COLOR, 2, 1); e(2, 27, EYE_COLOR);
  } },
};
const EYE_COLORS = ["#5b3a24", "#8a5a2b", "#4f8a4a", "#3d7dd1", "#7b8794", "#8a5bd1", "#c23a4a", "#e0a52c"];

// ---------------------------------------------------------
// NOSES: down = facing us, side = the bump that sticks out of the face in profile (columns 47-51)
// ---------------------------------------------------------
const noseBump = (F, c, y, h, w) => { F.rect(47, y, w, h, c.K.m); F.rect(47, y + h - 1, w, 1, c.K.d); };
const NOSES = {
  dot: { name: "Dot",
    down(F, c) { F.rect(31, 30, 2, 1, c.K.d2); },
    side(F, c) { noseBump(F, c, 27, 3, 2); } },
  button: { name: "Button",
    down(F, c) { F.rect(30, 30, 4, 2, c.K.d); F.rect(30, 29, 2, 1, c.K.l2); F.rect(31, 31, 3, 1, c.K.d2); },
    side(F, c) { noseBump(F, c, 27, 4, 3); } },
  long: { name: "Long",
    down(F, c) { F.rect(33, 24, 1, 6, c.K.d); F.rect(30, 30, 4, 1, c.K.d2); F.rect(31, 25, 1, 4, c.K.l); },
    side(F, c) { noseBump(F, c, 23, 7, 2); F.rect(49, 27, 1, 3, c.K.m); } },
  wide: { name: "Wide",
    down(F, c) { F.rect(28, 30, 2, 1, c.K.d2); F.rect(34, 30, 2, 1, c.K.d2); F.rect(30, 29, 3, 1, c.K.l); F.rect(30, 31, 4, 1, c.K.d); },
    side(F, c) { noseBump(F, c, 27, 4, 3); F.px(48, 30, c.K.d2); } },
  pointy: { name: "Pointy",
    down(F, c) { F.rect(33, 26, 1, 3, c.K.d); F.rect(31, 29, 3, 1, c.K.d); F.rect(30, 30, 3, 1, c.K.d2); },
    side(F, c) { noseBump(F, c, 25, 5, 2); F.rect(49, 27, 3, 2, c.K.m); } },
};

// ---------------------------------------------------------
// MOUTHS (lips = the mouth's tones: red or black with lipstick). Rows 32-37.
// ---------------------------------------------------------
const TOOTH = "#fffaf0";
const MOUTHS = {
  smile: { name: "Smile",
    down(F, c, lips) { F.rect(29, 35, 6, 1, lips.m); F.px(28, 34, lips.m); F.px(35, 34, lips.m); F.rect(30, 36, 4, 1, c.K.d); },
    side(F, c, lips) { F.rect(41, 35, 5, 1, lips.m); F.px(40, 34, lips.m); } },
  grin: { name: "Big grin",
    down(F, c, lips) { F.rect(27, 33, 10, 1, lips.d2); F.rect(28, 34, 8, 2, lips.d2); F.rect(29, 36, 6, 1, lips.d2); F.rect(28, 34, 8, 1, TOOTH); F.rect(30, 36, 4, 1, "#e58a86"); },
    side(F, c, lips) { F.rect(40, 33, 7, 1, lips.d2); F.rect(41, 34, 6, 2, lips.d2); F.rect(41, 34, 6, 1, TOOTH); } },
  open: { name: "Surprised",
    down(F, c, lips) { F.rect(30, 33, 4, 5, lips.d2); F.rect(29, 34, 6, 3, lips.d2); F.rect(30, 36, 4, 1, "#e58a86"); },
    side(F, c, lips) { F.rect(43, 33, 4, 4, lips.d2); } },
  flat: { name: "Serious",
    down(F, c, lips) { F.rect(28, 35, 8, 1, lips.d); F.rect(30, 37, 4, 1, c.K.d); },
    side(F, c, lips) { F.rect(41, 35, 6, 1, lips.d); } },
  smirk: { name: "Smirk",
    down(F, c, lips) { F.rect(29, 35, 5, 1, lips.m); F.rect(34, 34, 2, 1, lips.m); F.rect(36, 33, 1, 1, lips.m); F.px(37, 32, c.K.d2); },
    side(F, c, lips) { F.rect(41, 35, 4, 1, lips.m); F.rect(45, 34, 2, 1, lips.m); } },
  // New (2026-12-23)
  lips: { name: "Full lips",
    down(F, c, lips) { F.rect(29, 34, 2, 1, lips.m); F.rect(33, 34, 2, 1, lips.m); F.rect(28, 35, 8, 1, lips.d2); F.rect(29, 36, 6, 1, lips.m); F.rect(30, 37, 4, 1, lips.l); },
    side(F, c, lips) { F.rect(43, 34, 4, 1, lips.m); F.rect(42, 35, 5, 1, lips.d2); F.rect(43, 36, 4, 1, lips.m); } },
  fangs: { name: "Fangs",
    down(F, c, lips) { F.rect(28, 34, 8, 1, lips.d2); F.px(27, 33, lips.d2); F.px(36, 33, lips.d2); F.rect(29, 35, 1, 2, TOOTH); F.rect(34, 35, 1, 2, TOOTH); },
    side(F, c, lips) { F.rect(41, 34, 6, 1, lips.d2); F.rect(45, 35, 1, 2, TOOTH); } },
  catMouth: { name: "Cat smile",
    down(F, c, lips) { F.rect(28, 34, 1, 1, lips.d); F.rect(29, 35, 2, 1, lips.d); F.rect(31, 34, 2, 1, lips.d); F.rect(33, 35, 2, 1, lips.d); F.rect(35, 34, 1, 1, lips.d); F.rect(31, 33, 2, 1, "#e58a86"); },
    side(F, c, lips) { F.rect(41, 34, 1, 1, lips.d); F.rect(42, 35, 2, 1, lips.d); F.rect(44, 34, 2, 1, lips.d); } },
  tongue: { name: "Tongue out",
    down(F, c, lips) { F.rect(28, 34, 8, 1, lips.d2); F.rect(31, 35, 4, 2, "#ee7f86"); F.rect(32, 37, 2, 1, "#ee7f86"); F.rect(33, 35, 1, 2, "#c95560"); },
    side(F, c, lips) { F.rect(41, 34, 6, 1, lips.d2); F.rect(44, 35, 3, 2, "#ee7f86"); } },
};

// ---------------------------------------------------------
// FACIAL HAIR (in the hair color). It follows the face shape: b.face(y) gives the
// face's [left, right) columns on row y, and b.chin is the last row of the face.
// ---------------------------------------------------------
const BEARDS = {
  none: { name: "None" },
  stubble: { name: "Stubble", draw(F, b) {
    for (let y = 30; y <= b.chin; y++) {
      const [l, r] = b.face(y);
      for (let x = b.side ? 30 : l; x < r; x++) {
        const mouth = y >= 32 && y <= 37 && (b.side ? x > 39 : x > 25 && x < 38);
        if ((x + y) % 2 === 0 && !mouth && (y > 36 || x < l + 5 || x > r - 6)) F.px(x, y, mixColor(b.c.skin, b.c.H.d2, 0.55));
      }
    }
  } },
  mustache: { name: "Mustache", draw(F, b) {
    const H = b.c.H;
    if (b.side) { F.rect(40, 31, 9, 3, H.m); F.rect(40, 33, 8, 1, H.d2); F.rect(39, 33, 2, 3, H.d); return; }
    F.mirror(() => { F.rect(24, 31, 8, 3, H.m); F.rect(25, 31, 6, 1, H.l); F.rect(24, 33, 7, 1, H.d2); F.rect(23, 32, 2, 4, H.d); F.px(22, 35, H.d); });
  } },
  goatee: { name: "Goatee", draw(F, b) {
    const H = b.c.H, end = b.chin + 3;
    if (b.side) { F.rect(40, 31, 7, 2, H.m); F.form(37, end, (y) => [39 + Math.max(0, y - b.chin), 47], H, 1, 2); return; }
    F.rect(26, 31, 12, 2, H.m); F.rect(26, 33, 2, 4, H.d); F.rect(36, 33, 2, 4, H.d);
    F.form(37, end, (y) => [27 + Math.max(0, y - b.chin + 1), 37 - Math.max(0, y - b.chin + 1)], H, 2, 3);
  } },
  chinstrap: { name: "Chinstrap", draw(F, b) {
    const H = b.c.H;
    for (let y = 23; y <= b.chin + 1; y++) {
      const [l, r] = b.face(y), low = y > b.chin - 3;
      if (low) F.span(y, b.side ? 30 : l, r, H.m);
      else { if (!b.side) F.rect(l, y, 2, 1, H.m); else F.rect(27, y, 3, 1, H.m); if (!b.side || y > 36) F.rect(r - 2, y, 2, 1, H.d); }
    }
  } },
  full: { name: "Full beard", draw(F, b) {
    const H = b.c.H, end = b.chin + 6;
    for (let y = 26; y <= end; y++) {
      const [l, r] = b.face(y), cut = Math.max(0, y - b.chin) * 2;
      const x1 = (b.side ? 28 : l) + cut, x2 = r - cut;
      if (y < 31) { F.rect(x1, y, 3 + Math.max(0, y - 28), 1, H.m); if (!b.side) F.rect(x2 - 3 - Math.max(0, y - 28), y, 3 + Math.max(0, y - 28), 1, H.d); }
      else { F.span(y, x1, x2, y > b.chin + 2 ? H.d : H.m); F.span(y, x2 - 4, x2, H.d); }
    }
    for (let x = b.side ? 31 : 17; x < 47; x += 4) F.line(x, 38, x + (x < 32 ? 1 : -1), b.chin + 2, H.d);
    if (b.side) { F.rect(41, 34, 6, 2, b.lips.d); return; }
    F.rect(27, 34, 10, 3, H.d2); F.rect(28, 34, 8, 1, TOOTH); F.rect(29, 35, 6, 1, b.lips.m); F.rect(22, 31, 8, 1, H.l); F.rect(34, 31, 6, 1, H.l);
  } },
  braided: { name: "Braided beard", draw(F, b) {   // New (2026-12-23): a fairy-tale one
    BEARDS.full.draw(F, b);
    const H = b.c.H, x = b.side ? 38 : 29;
    for (let y = b.chin + 4, k = 0; y < b.chin + 18; y += 4, k++) { F.rect(x, y, 6, 4, k % 2 ? H.m : H.l); F.rect(x + 4, y, 2, 4, H.d); F.rect(x, y + 3, 6, 1, H.d2); }
    F.rect(x, b.chin + 18, 6, 2, GOLD); F.rect(x + 1, b.chin + 20, 4, 3, H.m);
  } },
};

// ---------------------------------------------------------
// EXTRAS: piercings, makeup, glasses, a choker...
// draw(F, dir, c, b): over the hair.   face(F, dir, c, b): on the skin, under the hair.
// lips: another mouth color
// ---------------------------------------------------------
const ACCESSORIES = {
  none: { name: "None" },
  earrings: { name: "Earrings", draw(F, dir) {
    const stud = (x) => { F.rect(x, 30, 2, 2, GOLD); F.px(x, 30, "#fff6da"); };
    if (dir === "side") stud(27); else { stud(12); stud(50); }
  } },
  hoops: { name: "Hoops", draw(F, dir) {
    const ring = (x) => { F.rect(x + 1, 30, 4, 1, GOLD); F.rect(x, 31, 1, 4, GOLD); F.rect(x + 5, 31, 1, 4, GOLD); F.rect(x + 1, 35, 4, 1, "#c98b2a"); };
    if (dir === "side") ring(24); else { ring(9); ring(49); }
  } },
  nosePiercing: { name: "Nose ring", face(F, dir) {
    if (dir === "down") { F.rect(31, 32, 2, 1, METAL); F.px(30, 31, METAL); F.px(33, 31, METAL); }
    else if (dir === "side") F.rect(47, 30, 1, 2, METAL);
  } },
  eyebrowPiercing: { name: "Eyebrow piercing", face(F, dir) {
    if (dir !== "up") { F.rect(43, 18, 1, 2, METAL); F.rect(45, 18, 1, 2, METAL); }
  } },
  eyeshadow: { name: "Eyeshadow", face(F, dir) {
    if (dir === "up") return;
    for (const x of dir === "down" ? [19, 37] : [37]) { F.rect(x, 17, 8, 3, "#b07ae8"); F.rect(x + 1, 17, 6, 1, "#d6b3ff"); }
  } },
  lipstick: { name: "Red lipstick", lips: "#d1243d" },
  freckles: { name: "Freckles", face(F, dir, c) {
    const dots = dir === "down" ? [[17, 29], [20, 30], [23, 29], [19, 32], [45, 29], [42, 30], [39, 29], [43, 32]] : dir === "side" ? [[35, 29], [38, 30], [41, 29], [37, 32]] : [];
    for (const [x, y] of dots) F.px(x, y, c.K.d2);
  } },
  beautyMark: { name: "Beauty mark", face(F, dir) {
    if (dir !== "up") F.rect(dir === "down" ? 39 : 39, 33, 2, 2, "#4a2c1a");
  } },
  glasses: { name: "Glasses", draw(F, dir) {
    const frame = "#33303f";
    const lens = (x) => { F.rect(x + 1, 18, 7, 1, frame); F.rect(x + 1, 29, 7, 1, frame); F.rect(x, 19, 1, 10, frame); F.rect(x + 8, 19, 1, 10, frame); F.px(x + 1, 19, "#ffffff"); };
    if (dir === "down") { lens(19); lens(36); F.rect(28, 21, 8, 1, frame); F.rect(13, 21, 6, 1, frame); F.rect(45, 21, 6, 1, frame); }
    else if (dir === "side") { lens(36); F.rect(26, 21, 10, 1, frame); }
  } },
  sunglasses: { name: "Sunglasses", draw(F, dir) {
    const dark = "#1d1d2b";
    const lens = (x) => { F.rect(x, 20, 10, 6, dark); F.rect(x + 1, 26, 8, 2, dark); F.line(x + 2, 24, x + 5, 21, "#7d8bb0"); };
    if (dir === "down") { lens(18); lens(36); F.rect(28, 20, 8, 2, dark); F.rect(13, 21, 5, 1, dark); F.rect(46, 21, 5, 1, dark); }
    else if (dir === "side") { lens(37); F.rect(26, 21, 11, 1, dark); }
  } },
  // New (2026-12-23)
  blackLips: { name: "Black lipstick", lips: "#3a2338" },
  choker: { name: "Choker", neck(F, dir) {
    F.rect(26, 42, 12, 2, INK);
    if (dir === "down") { F.rect(31, 44, 2, 3, "#c23a4a"); F.px(31, 44, "#ff9aa2"); }
  } },
  roundGlasses: { name: "Round glasses", draw(F, dir) {
    const lens = (x) => { F.rect(x + 2, 18, 5, 1, "#b8860b"); F.rect(x + 2, 28, 5, 1, "#b8860b"); F.rect(x, 20, 1, 6, GOLD); F.rect(x + 8, 20, 1, 6, "#b8860b"); for (const [a, b] of [[1, 19], [7, 19], [1, 26], [7, 26]]) F.rect(x + a, b, 1, 2, GOLD); };
    if (dir === "down") { lens(19); lens(36); F.rect(28, 22, 8, 1, GOLD); }
    else if (dir === "side") { lens(36); F.rect(26, 22, 10, 1, GOLD); }
  } },
  eyepatch: { name: "Eyepatch", draw(F, dir) {
    if (dir === "up") { F.line(14, 14, 49, 24, INK); return; }
    const x = 36;
    F.line(dir === "side" ? 18 : 14, 25, 50, 15, INK);
    F.rect(x, 19, 9, 8, INK); F.rect(x + 1, 27, 7, 2, INK); F.rect(x + 2, 20, 3, 1, "#5a5470");
  } },
  stars: { name: "Star stickers", face(F, dir) {
    const star = (x, y, color) => { F.rect(x + 1, y, 1, 3, color); F.rect(x, y + 1, 3, 1, color); };
    if (dir === "down") { star(16, 28, GOLD); star(20, 31, "#ff9ecb"); star(45, 28, "#8fd3ff"); star(41, 31, GOLD); }
    else if (dir === "side") { star(35, 29, GOLD); star(39, 31, "#ff9ecb"); }
  } },
  tears: { name: "Doll makeup", face(F, dir) {     // two dark lines under the eyes, and pink cheeks
    if (dir === "up") return;
    for (const x of dir === "down" ? [23, 40] : [40]) { F.rect(x, 28, 1, 5, INK); F.px(x, 34, INK); }
    for (const x of dir === "down" ? [15, 44] : [34]) F.rect(x, 30, 5, 3, "#f08a9a");
  } },
};

// =========================================================
// DRAWING THE BODY
// =========================================================

// ---------------------------------------------------------
// LEGS and SHOES. A leg: { x, w, top, end (where the shoe starts), dim (the far leg), left }
// ---------------------------------------------------------
function legPositions(dir, pose) {
  const leg = (x, w, lift = 0, dim = 0) => ({ x, w, top: 64, end: 86 - lift, dim, left: x < 32 });
  if (dir === "side") {
    if (pose === "walkA") return [leg(20, 10, 3, 1), leg(33, 10)];
    return [leg(26, 12)];
  }
  const lift = pose === "walkA" ? [4, 0] : pose === "walkB" ? [0, 4] : [0, 0];
  return [leg(20, 10, lift[0]), leg(34, 10, lift[1])];
}

// The tones of the leg on row y: skin where the bottom is short (shorts, a skirt), else the bottom's
function legTone(b, y, end) {
  const bottom = b.bottom;
  const bare = b.skirt || (bottom.bareFrom && y >= bottom.bareFrom);
  if (!bare) return bottom.tone ? bottom.tone(b.c, y, end) : b.c.P;
  const under = b.top.tights || bottom.tights;                   // stockings, stripes...
  return (under && under(b.c, y, end)) || b.c.K;
}

function drawLegs(F, b, layer) {
  const { bottom, shoes, c } = b;
  if (b.pose === "sit") {                       // sitting, seen from the front: thighs come toward us, then shins
    layer((L) => {
      for (const x of [20, 34]) {
        for (let y = 74; y < 87; y++) { const T = legTone(b, y, 87); L.form(y, y, () => [x, x + 10], T, 2, 3); }
        if (!b.skirt && bottom.leg) L.atop(() => bottom.leg(L, { x, w: 10, top: 66, end: 86, left: x < 32, sit: true }, c, b));
      }
    });
    layer((L) => {
      for (let y = 65; y < 77; y++) { const T = legTone(b, 66, 87); L.span(y, y > 74 ? 20 : 18, y > 74 ? 44 : 46, y < 68 ? T.l : y > 73 ? T.d : T.m); }
      L.rect(31, 67, 2, 10, legTone(b, 66, 87).d);
    });
    for (const x of [18, 34]) layer((L) => shoes.front(L, x, 86, 12, c, x < 32));
    return;
  }
  for (const leg of legPositions(b.dir, b.pose)) {
    layer((L) => {
      const wide = b.skirt ? 0 : bottom.wide || 0;
      for (let y = leg.top; y <= leg.end; y++) {
        const T = legTone(b, y, leg.end), grow = Math.round(wide * Math.min(1, (y - leg.top) / 12));
        const l = leg.x - (b.side || leg.left ? grow : 0), r = leg.x + leg.w + (b.side || !leg.left ? grow : 0);
        L.form(y, y, () => [l, r], leg.dim ? { ...T, m: T.d, l: T.d, d: T.d2 } : T, 2, 3);
      }
      if (!b.skirt && bottom.leg) L.atop(() => bottom.leg(L, leg, c, b));
      else if (b.skirt && (b.top.legs || bottom.legs)) L.atop(() => (b.top.legs || bottom.legs)(L, leg, c, b));
    });
    const draw = (L) => (b.side ? shoes.side(L, leg.x, leg.end, leg.w + 4, c) : shoes.front(L, leg.left ? leg.x - 2 : leg.x, leg.end, leg.w + 2, c, leg.left, b.dir === "up"));
    layer((L) => { draw(L); if (leg.dim) L.atop(() => L.rect(0, 0, 64, 96, "rgba(36,18,56,0.28)")); });
  }
  // The hips: the top of the pants, with a belt
  layer((L) => {
    const T = b.skirt ? c.K : legTone(b, 64, 86), [l, r] = b.side ? [22, 42] : [18, 46];
    L.form(62, 68, () => [l, r], T, 2, 4);
    if (!b.skirt && bottom.hips) L.atop(() => bottom.hips(L, l, r, c, b));
  }, false);
}

// ---------------------------------------------------------
// A SKIRT (or a dress from the waist down, or the tail of a coat)
//   s = { len, flare, tone, draw(L, box, c), open: true (a coat: the legs show in the middle) }
// ---------------------------------------------------------
function drawSkirt(F, b, s, layer) {
  const c = b.c, [x1, x2] = b.side ? [22, 42] : [18, 46], top = 61, end = Math.min(top + s.len, 92);
  const T = s.tone ? s.tone(c) : c.P, flare = b.side ? s.flare * 0.7 : s.flare;
  const sway = b.pose === "walkA" ? 1 : b.pose === "walkB" ? -1 : 0;
  const span = (y) => {
    const t = (y - top) / (end - top), grow = flare * Math.pow(t, s.curve || 0.75), move = Math.round(sway * t);
    return [Math.round(x1 - grow) + move, Math.round(x2 + grow) + move];
  };
  const box = { top, end, span, x1, x2, side: b.side, back: b.dir === "up", front: b.dir === "down" };
  layer((L) => {
    L.form(top, end, span, T, 3, 5);
    L.atop(() => {
      if (!s.plain) {                                              // folds: lines from the waist to the hem
        const n = Math.max(3, Math.round((x2 - x1) / 6)), [l, r] = span(end);
        for (let i = 1; i < n; i++) L.line(x1 + ((x2 - x1) * i) / n, top + 4, l + ((r - l) * i) / n, end, T.d);
        for (let i = 1; i < n; i++) L.line(x1 + ((x2 - x1) * i) / n + 1, top + 7, l + ((r - l) * i) / n + 1, end, T.l);
      }
      L.span(end, 0, 64, T.d2);
      if (s.draw) s.draw(L, box, c, b);
    });
    if (s.hem) s.hem(L, box, c, b);                                // lace, petals... outside the shape
    if (s.open && b.dir !== "up") for (let y = top + 3; y <= end; y++) { const half = Math.round(((y - top) / (end - top)) * 5) + 1; L.clear((b.side ? 38 : 32) - half, y, half * 2, 1); }
  });
}

// ---------------------------------------------------------
// TORSO and ARMS
// ---------------------------------------------------------
function drawTorso(F, b, layer) {
  const top = b.top, c = b.c, side = b.side, waist = top.waist || 0;
  const span = (y) => {
    const round = y === 42 ? 3 : y === 43 ? 1 : 0;                 // soft shoulders
    const thin = Math.round(waist * Math.sin(Math.max(0, Math.min(1, (y - 46) / 18)) * Math.PI * 0.62));
    return side ? [22 + round + Math.round(thin * 0.6), 42 - round - Math.round(thin * 0.6)] : [18 + round + thin, 46 - round - thin];
  };
  const box = { span, x: side ? 22 : 18, w: side ? 20 : 28, side, front: b.dir === "down", back: b.dir === "up", mid: side ? 40 : 32 };
  layer((L) => {
    const T = top.tone ? top.tone(c) : c.S;
    L.form(42, 66, span, top.bareTorso ? c.K : T, 2, 4);
    L.atop(() => {
      if (!top.bareTorso) L.rect(box.x, 65, box.w, 2, T.d);
      top.draw(L, box, c, b, T);
    });
    if (top.over) top.over(L, box, c, b, T);                       // things that stick out: a hood, shoulder pads
  });
}

// One hanging arm (normal poses). x = its left column, w = 6 (front) or 8 (side)
function drawArm(L, b, x, top, w) {
  const c = b.c, kind = b.top.sleeves, S = b.top.sleeveTone ? b.top.sleeveTone(c) : b.top.tone ? b.top.tone(c) : c.S;
  const end = { short: 11, puff: 11, elbow: 15, long: 21, bell: 20, lantern: 20 }[kind] || 0;
  L.form(top, top + 21, (y) => [x + (y === top ? 1 : 0), x + w - (y === top ? 1 : 0)], c.K, 1, 2);
  L.rect(x, top + 21, w, 3, c.K.m); L.rect(x + 1, top + 24, w - 2, 1, c.K.d); L.rect(x + w - 2, top + 21, 2, 3, c.K.d);   // the hand
  if (end) {
    const grow = (i) => kind === "puff" ? Math.round(3.4 * Math.sin((Math.min(i, 10) / 10) * Math.PI)) : kind === "bell" ? Math.max(0, Math.round((i - 9) * 0.45))
      : kind === "lantern" ? Math.round(3 * Math.sin(Math.max(0, (i - 6) / 13) * Math.PI)) : 0;
    L.form(top, top + end - 1, (y) => { const g = grow(y - top), r = y === top ? 1 : 0; return [x - g + r, x + w + Math.min(g, 2) - r]; }, S, 1, 2);
    L.atop(() => {
      if (kind !== "bell") L.rect(x - 4, top + end - 1, w + 8, 1, S.d2);                           // the edge of the sleeve
      if (b.top.sleeve) b.top.sleeve(L, { x, w, top, end, b }, c, S);
    });
  } else if (b.top.sleeve) L.atop(() => b.top.sleeve(L, { x, w, top, end: 22, b }, c, S));
}

function drawArms(F, b, layer) {
  // Walking makes the arms swing: one goes up a little, the other down
  const swing = b.pose === "walkA" ? 2 : b.pose === "walkB" ? -2 : 0;
  if (b.side) return layer((L) => drawArm(L, b, 28 + (b.pose === "walkA" ? 4 : 0), 44, 8));   // only the near arm
  layer((L) => drawArm(L, b, 12, 44 - swing, 6));
  layer((L) => L.mirror((way) => { if (way < 0) drawArm(L, b, 12, 44 + swing, 6); }));
}

// ---------------------------------------------------------
// HEAD and FACE
// ---------------------------------------------------------
// The face's [left, right) columns on row y. The beards use it too, so they follow the jaw.
function faceSpan(shape, dir, y) {
  const chin = 41 + (shape.extra || 0), ease = (t) => t * t * (3 - 2 * t);
  let half;
  if (y <= 26) half = shape.cheek * Math.pow(1 - Math.pow((26 - y) / 18, 2.5), 1 / 2.5);
  else if (y <= 34) half = shape.cheek + (shape.jaw - shape.cheek) * ease((y - 26) / 8);
  else half = shape.jaw + (shape.chin - shape.jaw) * Math.pow((y - 34) / (chin - 34), 1.7);
  half = Math.round(half);
  if (dir !== "side") return [32 - half, 32 + half];
  const back = y > 31 ? Math.round((y - 31) * 0.9) : 0;            // in profile the neck starts further forward
  return [32 - Math.round(Math.min(half, shape.cheek) * 0.9) + back - (y > 34 ? shape.jaw - half > 0 ? half - shape.jaw : 0 : 0), 32 + Math.round(half * 0.88)];
}

function drawHead(F, b, eyesClosed, layer) {
  const { c, look } = b, K = c.K;
  const extra = look.accessory;
  layer((L) => {                                                   // the neck
    L.form(39, 45, () => [27, 37], { m: K.d, l: K.d, d: K.d2 }, 0, 3);
    if (extra.neck && b.dir !== "up") extra.neck(L, b.dir);
  }, false);
  layer((L) => {
    if (!b.side) L.mirror((way) => { L.rect(11, 23, 5, 7, way > 0 ? K.m : K.d); L.rect(12, 22, 3, 9, way > 0 ? K.m : K.d); L.rect(13, 25, 2, 3, K.d2); });   // ears
    L.form(9, b.chin, b.face, K, 2, 3);
    L.atop(() => {
      L.rect(0, b.chin, 64, 1, K.d); L.ellipse(b.side ? 28 : 25, 15, 5, 3, K.l);   // the chin's shadow, light on the forehead
      if (b.dir === "up") return;
      if (b.side) { L.rect(25, 22, 5, 9, K.d); L.rect(26, 23, 3, 6, K.m); L.rect(27, 25, 2, 3, K.d2); }
      const blush = mixColor(c.skin, "#e8636a", 0.3);
      for (const x of b.side ? [34] : [16, 43]) L.rect(x, 30, 5, 2, blush);
      if (extra.face) extra.face(L, b.dir, c);
      const eyes = b.side ? [[38, 1]] : [[21, -1], [38, 1]];
      for (const [x, out] of eyes) {
        const e = (k, y, color, w = 1, h = 1) => L.rect(out > 0 ? x + k : x + 5 - k - w, y, w, h, color);
        if (eyesClosed) { L.rect(x, 25, 1, 1, EYE_COLOR); L.rect(x + 1, 26, 3, 1, EYE_COLOR); L.rect(x + 4, 25, 1, 1, EYE_COLOR); e(5, 24, EYE_COLOR); }
        else look.eyes.draw(L, x, e, c.I, c);
      }
      if (!b.side) look.nose.down(L, c);
      look.mouth[b.side ? "side" : "down"](L, c, b.lips);
    });
    if (b.side) look.nose.side(L, c);
  });
}

// ---------------------------------------------------------
// EXTRAS for health states
// ---------------------------------------------------------
function drawBandage(F, b) {
  for (let y = 12; y < 18; y++) { const [l, r] = b.face(y); F.span(y, l - 3, r + 3, y > 16 ? "#d9d4c7" : "#f4f1ea"); }
  if (b.dir !== "down") return;                 // a little red cross
  F.rect(39, 13, 2, 4, "#d62828"); F.rect(38, 14, 4, 2, "#d62828");
}
function drawBlush(F, dir) {
  if (dir !== "up") for (const x of dir === "down" ? [16, 43] : [34]) { F.rect(x, 30, 5, 2, "#f28b82"); F.rect(x + 1, 29, 3, 4, "#f28b82"); }
}

// A style id from a list, or the default for an unknown one
// (an old save, or one edited by hand). Object.hasOwn: not "__proto__"!
function styleOf(list, id, fallback) {
  return Object.hasOwn(list, id) ? id : fallback;
}

// ---------------------------------------------------------
// Builds one frame of a character.
//   dir: "down" | "up" | "side"    pose: "stand" | "walkA" | "walkB" | "sit",
//        or an ACTION pose with its frame, like "water:1" (sprites-actions.js)
//   eyesClosed: true for blinking (or when exhausted)
//   look, health: YOUR character's by default. Other players pass their
//   own look, with health "healthy".
// ---------------------------------------------------------
function getCharacterPicture(dir, pose, eyesClosed, look = state.character.look, health = state.health.status) {
  // Unknown style names fall back to the default
  const ids = {
    hair: styleOf(HAIRS, look.hairStyle, "short"),
    face: styleOf(FACES, look.face, "round"),
    eyes: styleOf(EYES, look.eyes, "normal"),
    nose: styleOf(NOSES, look.nose, "dot"),
    mouth: styleOf(MOUTHS, look.mouth, "smile"),
    beard: styleOf(BEARDS, look.beard, "none"),
    accessory: styleOf(ACCESSORIES, look.accessory, "none"),
    hat: styleOf(HATS, look.hat, "none"),
    top: styleOf(TOPS, look.top, "tshirt"),
    bottom: styleOf(BOTTOMS, look.bottom, "pants"),
    shoes: styleOf(SHOES, look.shoes, "leather"),
    back: styleOf(BACKS, look.back, "none"),
  };
  const top = TOPS[ids.top];
  const bottom = top.skirt && !top.skirt.open ? {} : BOTTOMS[ids.bottom];   // a dress covers it (an open coat doesn't)
  const action = actionPose(pose);   // sprites-actions.js: typing, reading, watering... or null
  const closed = eyesClosed || health === "exhausted" || !!(action && action.pose.closedEyes);
  const skin = health === "sick" ? "#b5d99c" : look.skin;        // sick = green face
  const iris = EYE_COLORS.includes(look.eyeColor) ? look.eyeColor : EYE_COLORS[0];

  const key = ["char2", dir, pose, closed, health, ...Object.values(ids),
    skin, look.hair, look.shirt, look.pants, iris].join("|");
  return (pictureCache[key] ||= drawCharacterPicture(dir, pose, closed, health, ids, top, bottom, action, { ...look, skin, iris }));
}

function drawCharacterPicture(dir, pose, closed, health, ids, top, bottom, action, look) {
  const c = {
    skin: look.skin, hair: look.hair, shirt: look.shirt, pants: look.pants,
    K: ramp(look.skin), H: ramp(look.hair), S: ramp(look.shirt), P: ramp(look.pants), I: ramp(look.iris), N: ramp(INK), W: ramp(CREAM), G: ramp("#e0a83a"),
    shoes: SHOES[ids.shoes].color, shoesLight: shade(SHOES[ids.shoes].color, 0.2),   // (the poses)
  };
  const shape = FACES[ids.face], chin = 41 + (shape.extra || 0), accessory = ACCESSORIES[ids.accessory];
  const b = {
    dir, c, top, bottom, shoes: SHOES[ids.shoes], hat: HATS[ids.hat],
    // an action's legs: "stand", "sit", "kick", or a function of the frame (running: walkA / stand)
    pose: action ? (typeof action.pose.legs === "function" ? action.pose.legs(action.frame) : action.pose.legs) : pose,
    skirt: (top.skirt && !top.skirt.open) || bottom.skirt,
    side: dir === "side", chin,
    face: (y) => faceSpan(shape, dir, Math.max(9, Math.min(y, chin))),   // the face's columns on a row
    lips: ramp(accessory.lips || MOUTH_COLOR),
    look: { eyes: EYES[ids.eyes], nose: NOSES[ids.nose], mouth: MOUTHS[ids.mouth], accessory },
  };
  const page = newCanvas(CHAR_W, CHAR_H), ctx = page.getContext("2d");
  // One part of the drawing: its own sheet, a dark outline, then on top of the rest
  const layer = (draw, outline = true) => {
    const L = characterLayer();
    draw(L);
    if (outline) L.outline(-0.62);
    ctx.drawImage(L.canvas, 0, 0);
  };
  const hair = HAIRS[ids.hair], back = BACKS[ids.back], hat = b.hat;
  const H = { dir, c, b, side: b.side, front: dir === "down", rear: dir === "up" };

  if (back.behind && dir !== "up") layer((L) => back.behind(L, dir, c, b));        // wings, a cape: behind you
  const tuck = (L) => { if (hat.covers) tuckHair(L, hat.covers); };                // sprites-clothes.js: hair goes under a hat
  if (hair.back && dir !== "up") layer((L) => { hair.back(L, H, c.H); tuck(L); });             // long hair, behind the body
  if (hat.behind) layer((L) => hat.behind(L, dir, c));
  if (b.pose === "kick") layer((L) => L.coarse((p) => drawKickLegs(p, b)));        // sprites-actions.js
  else drawLegs(null, b, layer);
  if (bottom.skirt) drawSkirt(null, b, bottom.skirt, layer);
  drawTorso(null, b, layer);
  if (bottom.bib) layer((L) => bottom.bib(L, dir, c));
  if (top.skirt) drawSkirt(null, b, top.skirt, layer);
  if (top.belt) layer((L) => top.belt(L, dir, c), false);
  if (action) layer((L) => L.coarse((p) => action.pose.arms(p, b, action.frame)));   // arms + what's in the hands
  else drawArms(null, b, layer);
  if (back.rear && dir === "up") layer((L) => back.rear(L, dir, c, b));            // from behind we see it best
  if (back.straps && dir !== "up") layer((L) => back.straps(L, dir, c, b));
  drawHead(null, b, closed, layer);
  if (dir !== "up" && BEARDS[ids.beard].draw) layer((L) => BEARDS[ids.beard].draw(L, b));
  if (hair.draw) layer((L) => { hair.draw(L, H, c.H); tuck(L); });                              // sprites-hair.js
  if (top.collar) layer((L) => top.collar(L, dir, c, b));                          // a high collar, over the hair
  if (accessory.draw) layer((L) => accessory.draw(L, dir, c, b), false);
  if (hat.draw) layer((L) => hat.draw(L, dir, c, b));                              // a hat goes on top of the hair
  if (health === "injured") layer((L) => drawBandage(L, b));
  if (health === "motivated") layer((L) => drawBlush(L, dir), false);
  if (action && action.pose.front) layer((L) => L.coarse((p) => action.pose.front(p, b, action.frame)));   // a mug at the mouth, a book in bed
  return page.toDataURL();
}

// ---------------------------------------------------------
// Crafting at home: the hammer in your hand and what you're building
// (character.js shows them in the "crafting" state, style.css swings the hammer)
// ---------------------------------------------------------
function hammerPicture() {
  return cachedPicture("craft-hammer", 10, 16, (p) => {
    p.rect(4, 4, 2, 12, "#8a5a33");    // the handle
    p.rect(4, 4, 1, 12, "#b07a45");
    p.rect(1, 1, 8, 4, "#9aa3ad");     // the metal head
    p.rect(1, 1, 8, 1, "#dfe5ea");
    p.rect(1, 4, 8, 1, "#6d747b");
    p.px(0, 2, "#6d747b");             // the claw at the back
    p.outline();
  });
}

function workPiecePicture() {
  return cachedPicture("craft-piece", 18, 11, (p) => {
    p.rect(1, 2, 16, 3, "#c99a5c");    // a plank on two legs: a little stool in the making
    p.rect(1, 2, 16, 1, "#e0b878");
    p.rect(2, 5, 2, 6, "#9a6233");
    p.rect(14, 5, 2, 6, "#9a6233");
    p.rect(4, 6, 10, 1, "#9a6233");
    p.px(9, 1, "#9aa3ad");             // the nail you're hitting
    p.px(9, 2, "#6d747b");
    p.outline();
  });
}
