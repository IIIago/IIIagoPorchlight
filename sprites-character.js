// =========================================================
// CHARACTER SPRITES (pixel art, 32 × 48 pixels)
// Drawn with simple shapes (rectangles), layer by layer:
//   1. legs + shoes   2. bottom (pants, shorts, skirt)
//   3. torso + top    4. arms    5. head: face shape, eyes, nose, mouth
//   6. facial hair    7. hair    8. decoration (piercings, glasses...)
//   9. extras for health (bandage, blush)
// Then a soft outline goes around everything (pixel-art.js).
//
// Layers are what make customization easy: every style below is a small
// entry in a list. To add a new eye style, add one entry to EYES.
// The Appearance app (appearance.js) shows these lists with arrows.
//
// Three directions: "down" (facing us), "up" (back), "side"
// (facing right; facing left is the same picture, flipped).
// Light comes from the top-left: left edges lighter, right darker.
// =========================================================

const EYE_COLOR = "#2d2238";
const MOUTH_COLOR = "#b5534a";
const LIPSTICK_COLOR = "#d1243d";
const METAL = "#d9dde3";        // piercings
const GOLD = "#ffd35a";         // earrings, buttons

// A rectangle with its corners cut off: looks round in pixel art
function roundRect(p, x, y, w, h, color) {
  p.rect(x + 1, y, w - 2, h, color);
  p.rect(x, y + 1, w, h - 2, color);
}

// =========================================================
// THE STYLE LISTS
// Every list is { id: { name, ...settings, draw? } }. The ids are saved,
// so never rename one (old saves would fall back to the default).
// =========================================================

// ---------------------------------------------------------
// FACE SHAPES: they change the lower half of the head (the hair covers the top)
//   jaw    -> how many pixels each row is cut on each side, from the chin UP
//   cheeks -> [from row, to row]: the face is 1 pixel wider there
//   narrow -> the whole face is thinner by this much on each side
//   extra  -> rows added to the chin (a longer face)
// ---------------------------------------------------------
const FACES = {
  round:   { name: "Round",   jaw: [2, 1] },
  oval:    { name: "Oval",    jaw: [3, 2, 1, 1] },
  square:  { name: "Square",  jaw: [1] },
  heart:   { name: "Heart",   jaw: [5, 4, 3, 2, 1, 1] },
  long:    { name: "Long",    jaw: [3, 2, 1], extra: 1 },
  chubby:  { name: "Chubby",  jaw: [3, 1], cheeks: [13, 18] },
  diamond: { name: "Diamond", jaw: [4, 3, 2, 1], cheeks: [10, 13] },
  pear:    { name: "Pear",    jaw: [1], cheeks: [15, 19] },
  narrow:  { name: "Narrow",  jaw: [2, 1], narrow: 1 },
  wide:    { name: "Wide",    jaw: [2, 1], cheeks: [8, 18] },
};

// ---------------------------------------------------------
// EYES: each draw() paints ONE eye. ex = its left column (11 or 19).
// out = the side away from the nose (-1 for the left eye, +1 for the right),
// for things like eyelashes and eyebrows that point outward.
// Closed eyes (blinking) are always a simple line.
// ---------------------------------------------------------
const EYES = {
  normal: { name: "Normal", draw(p, ex) {
    p.rect(ex, 11, 2, 3, EYE_COLOR);
    p.px(ex, 11, "#ffffff");                       // the shine that makes eyes look alive
  } },
  big: { name: "Big", draw(p, ex, out) {
    const x = out < 0 ? ex - 1 : ex;
    p.rect(x, 10, 3, 4, EYE_COLOR);
    p.px(x, 10, "#ffffff");
    p.px(x + 1, 11, "#ffffff");
  } },
  small: { name: "Small", draw(p, ex) {
    p.rect(ex, 12, 2, 2, EYE_COLOR);
  } },
  sleepy: { name: "Sleepy", draw(p, ex, out, c) {
    p.rect(ex, 12, 2, 2, EYE_COLOR);
    p.rect(ex, 11, 2, 1, c.skinDark);              // heavy eyelid
    p.px(ex, 12, "#ffffff");
  } },
  happy: { name: "Happy", draw(p, ex) {           // little arches: ^ ^
    p.px(ex - 1, 13, EYE_COLOR);
    p.rect(ex, 12, 2, 1, EYE_COLOR);
    p.px(ex + 2, 13, EYE_COLOR);
  } },
  lashes: { name: "Lashes", draw(p, ex, out) {
    EYES.normal.draw(p, ex);
    const lx = out < 0 ? ex - 1 : ex + 2;          // lashes on the outer corner
    p.px(lx, 11, EYE_COLOR);
    p.px(lx + out, 10, EYE_COLOR);
  } },
  angry: { name: "Angry", draw(p, ex, out, c) {
    EYES.normal.draw(p, ex);
    p.px(out < 0 ? ex : ex + 1, 9, c.hairDark);    // eyebrows pointing down to the nose
    p.px(out < 0 ? ex + 1 : ex, 10, c.hairDark);
  } },
  sad: { name: "Sad", draw(p, ex, out, c) {
    EYES.normal.draw(p, ex);
    p.px(out < 0 ? ex : ex + 1, 10, c.hairDark);   // eyebrows rising to the nose
    p.px(out < 0 ? ex + 1 : ex, 9, c.hairDark);
  } },
  sparkly: { name: "Sparkly", draw(p, ex) {
    p.rect(ex, 11, 2, 3, "#3d7dd1");               // a blue iris
    p.px(ex + 1, 13, EYE_COLOR);
    p.px(ex, 11, "#ffffff");
    p.px(ex + 1, 12, "#ffffff");
  } },
  cat: { name: "Cat", draw(p, ex, out) {          // thin and tilted up outward
    p.rect(ex, 12, 2, 2, EYE_COLOR);
    p.px(out < 0 ? ex - 1 : ex + 2, 11, EYE_COLOR);
    p.px(out < 0 ? ex + 1 : ex, 12, "#ffffff");
  } },
};

// ---------------------------------------------------------
// NOSES: down = facing us (the middle of the face is columns 15-16),
// side = the bump that sticks out of the face in profile (column 24)
// ---------------------------------------------------------
const NOSES = {
  dot: { name: "Dot",
    down(p, c) { p.px(16, 15, c.skinDark); },
    side(p, c) { p.rect(24, 13, 1, 2, c.skin); } },
  button: { name: "Button",
    down(p, c) { p.rect(15, 15, 2, 1, c.skinDark); p.px(15, 14, c.skinLight); },
    side(p, c) { p.rect(24, 13, 1, 3, c.skin); p.px(25, 14, c.skin); } },
  long: { name: "Long",
    down(p, c) { p.rect(16, 12, 1, 3, c.skinDark); p.px(15, 15, c.skinDark); },
    side(p, c) { p.rect(24, 11, 1, 4, c.skin); p.px(25, 14, c.skin); } },
  wide: { name: "Wide",
    down(p, c) { p.px(14, 15, c.skinDark); p.px(17, 15, c.skinDark); p.rect(15, 14, 2, 1, c.skinLight); },
    side(p, c) { p.rect(24, 13, 2, 2, c.skin); } },
  pointy: { name: "Pointy",
    down(p, c) { p.rect(16, 13, 1, 2, c.skinDark); p.rect(15, 15, 2, 1, c.skinDark); },
    side(p, c) { p.rect(24, 12, 1, 3, c.skin); p.px(25, 13, c.skin); p.px(26, 13, c.skin); } },
};

// ---------------------------------------------------------
// MOUTHS (lips = the mouth color: red with lipstick)
// ---------------------------------------------------------
const MOUTHS = {
  smile: { name: "Smile",
    down(p, c, lips) { p.rect(15, 17, 2, 1, lips); p.px(14, 16, c.skinDark); p.px(17, 16, c.skinDark); },
    side(p, c, lips) { p.rect(21, 17, 2, 1, lips); p.px(23, 16, c.skinDark); } },
  grin: { name: "Big grin",
    down(p, c, lips) { p.rect(14, 16, 4, 2, lips); p.rect(15, 16, 2, 1, "#ffffff"); p.px(13, 16, c.skinDark); p.px(18, 16, c.skinDark); },
    side(p, c, lips) { p.rect(21, 16, 2, 2, lips); p.px(22, 16, "#ffffff"); } },
  open: { name: "Surprised",
    down(p, c, lips) { p.rect(15, 16, 2, 2, lips); p.px(16, 17, shade(lips, -0.4)); },
    side(p, c, lips) { p.rect(22, 16, 1, 2, lips); } },
  flat: { name: "Serious",
    down(p, c, lips) { p.rect(14, 17, 4, 1, shade(lips, -0.15)); },
    side(p, c, lips) { p.rect(21, 17, 3, 1, shade(lips, -0.15)); } },
  smirk: { name: "Smirk",
    down(p, c, lips) { p.rect(15, 17, 2, 1, lips); p.px(17, 16, lips); p.px(18, 16, c.skinDark); },
    side(p, c, lips) { p.rect(21, 17, 2, 1, lips); p.px(23, 16, lips); } },
};

// ---------------------------------------------------------
// FACIAL HAIR (in the hair color). They follow the face shape:
// b.face(y) gives the face's [left, right) columns on row y,
// and b.chin is the last row of the face.
// ---------------------------------------------------------
const BEARDS = {
  none: { name: "None" },
  stubble: { name: "Stubble", draw(p, b) {
    // Tiny dots on the jaw, every other pixel, not on the mouth
    for (let y = 15; y <= b.chin; y++) {
      const [x1, x2] = b.face(y);
      for (let x = Math.max(x1, b.side ? 16 : x1); x < x2; x++) {
        const onMouth = y >= 16 && y <= 17 && (b.side ? x >= 20 : x >= 13 && x <= 18);
        if ((x + y) % 2 === 0 && !onMouth && (y > 17 || x < x1 + 2 || x > x2 - 3)) p.px(x, y, b.c.hairDark);
      }
    }
  } },
  mustache: { name: "Mustache", draw(p, b) {
    const c = b.c;
    if (b.side) { p.rect(20, 15, 4, 2, c.hair); p.rect(20, 16, 4, 1, c.hairDark); p.px(20, 17, c.hairDark); return; }
    p.rect(12, 15, 8, 2, c.hair);                  // two pixels thick...
    p.rect(12, 16, 8, 1, c.hairDark);
    p.rect(12, 17, 1, 2, c.hairDark);              // ...with the ends drooping down
    p.rect(19, 17, 1, 2, c.hairDark);
  } },
  goatee: { name: "Goatee", draw(p, b) {
    const c = b.c;
    if (b.side) { p.rect(20, 15, 3, 1, c.hair); p.rect(20, 18, 3, b.chin - 16, c.hair); return; }
    p.rect(13, 15, 6, 1, c.hair);                  // a thin mustache
    p.rect(14, 18, 4, b.chin - 16, c.hair);        // and a little beard on the chin
    p.rect(14, b.chin + 1, 4, 1, c.hairDark);
  } },
  chinstrap: { name: "Chinstrap", draw(p, b) {
    const c = b.c;
    for (let y = 12; y <= b.chin; y++) {           // a thin line along the jaw
      const [x1, x2] = b.face(y);
      if (!b.side) p.px(x1, y, c.hair);
      p.px(x2 - 1, y, c.hairDark);
    }
    const [x1, x2] = b.face(b.chin);
    const left = b.side ? 16 : x1;
    p.rect(left, b.chin, x2 - left, 1, c.hair);
    p.rect(left + 1, b.chin + 1, x2 - left - 2, 1, c.hairDark);
  } },
  full: { name: "Full beard", draw(p, b) {
    const c = b.c;
    for (let y = 13; y <= b.chin + 2; y++) {
      // Below the chin the beard keeps going, 2 pixels narrower each row
      const [fx1, fx2] = b.face(y);
      const shrink = Math.max(0, y - b.chin) * 2;
      const x1 = (b.side ? 14 : fx1) + shrink, x2 = fx2 - shrink;
      if (y < 16) {                                // sideburns
        p.rect(x1, y, 2, 1, c.hair);
        if (!b.side) p.rect(x2 - 2, y, 2, 1, c.hairDark);
      } else {
        p.rect(x1, y, x2 - x1, 1, y > b.chin ? c.hairDark : c.hair);
      }
    }
    if (b.side) p.rect(21, 17, 2, 1, b.lips);
    else p.rect(14, 17, 4, 1, b.lips);             // the mouth shows through
    p.rect(b.side ? 16 : 10, 16, 3, 1, c.hairLight);
  } },
};

// ---------------------------------------------------------
// DECORATIONS: piercings, makeup, glasses...
// (lipstick only changes the mouth color, see "lips")
// ---------------------------------------------------------
const ACCESSORIES = {
  none: { name: "None" },
  earrings: { name: "Earrings", draw(p, dir) {
    if (dir === "side") p.px(12, 15, GOLD);
    else { p.px(6, 15, GOLD); p.px(25, 15, GOLD); }
  } },
  hoops: { name: "Hoops", draw(p, dir) {
    const ring = (x) => { p.px(x, 15, GOLD); p.px(x - 1, 16, GOLD); p.px(x + 1, 16, GOLD); p.px(x, 17, GOLD); };
    if (dir === "side") ring(12);
    else { ring(6); ring(25); }
  } },
  nosePiercing: { name: "Nose piercing", draw(p, dir) {
    if (dir === "down") p.px(17, 15, METAL);
    else if (dir === "side") p.px(24, 15, METAL);
  } },
  eyebrowPiercing: { name: "Eyebrow piercing", draw(p, dir) {
    if (dir !== "up") { p.px(21, 9, METAL); p.px(21, 10, METAL); }
  } },
  eyeshadow: { name: "Eyeshadow", draw(p, dir) {
    if (dir === "down") { p.rect(10, 10, 4, 1, "#9b5de5"); p.rect(18, 10, 4, 1, "#9b5de5"); }
    else if (dir === "side") p.rect(18, 10, 4, 1, "#9b5de5");
  } },
  lipstick: { name: "Lipstick" },
  freckles: { name: "Freckles", draw(p, dir, c) {
    const dot = shade(c.skin, -0.3);
    if (dir === "down") for (const [x, y] of [[9, 14], [11, 15], [10, 16], [21, 14], [23, 15], [22, 16]]) p.px(x, y, dot);
    else if (dir === "side") for (const [x, y] of [[17, 14], [19, 15], [18, 16]]) p.px(x, y, dot);
  } },
  beautyMark: { name: "Beauty mark", draw(p, dir) {
    if (dir === "down") p.px(19, 16, "#4a2c1a");
    else if (dir === "side") p.px(22, 15, "#4a2c1a");
  } },
  glasses: { name: "Glasses", draw(p, dir) {
    const frame = "#2b2b2b";
    const lens = (x) => {                          // a hollow square: the eye shows inside
      p.rect(x, 10, 4, 1, frame); p.rect(x, 14, 4, 1, frame);
      p.rect(x, 10, 1, 5, frame); p.rect(x + 3, 10, 1, 5, frame);
    };
    if (dir === "down") { lens(10); lens(18); p.rect(14, 11, 4, 1, frame); p.rect(7, 11, 3, 1, frame); p.rect(22, 11, 3, 1, frame); }
    else if (dir === "side") { lens(18); p.rect(13, 11, 5, 1, frame); }
    else { p.px(6, 11, frame); p.px(25, 11, frame); }   // the arms, from behind
  } },
  sunglasses: { name: "Sunglasses", draw(p, dir) {
    const dark = "#1d1d2b";
    const lens = (x) => { p.rect(x, 11, 4, 3, dark); p.px(x + 1, 11, "#6d7a99"); };
    if (dir === "down") { lens(10); lens(18); p.rect(14, 11, 4, 1, dark); p.rect(7, 11, 3, 1, dark); p.rect(22, 11, 3, 1, dark); }
    else if (dir === "side") { lens(18); p.rect(13, 11, 5, 1, dark); }
  } },
};

// ---------------------------------------------------------
// TOPS
//   sleeves: "short", "long" or none (bare arms)
//   skirt:   a dress: a skirt in the TOP's color, this many rows long
//   straps:  bare shoulders     collar, buttons, stripes, hood, pocket
//   open:    an open jacket      crop: the belly shows
// ---------------------------------------------------------
const TOPS = {
  tshirt:   { name: "T-shirt",      sleeves: "short" },
  tank:     { name: "Tank top",     straps: true },
  dress:    { name: "Dress",        sleeves: "short", skirt: 9 },
  hoodie:   { name: "Hoodie",       sleeves: "long", hood: true, pocket: true },
  shirt:    { name: "Button shirt", sleeves: "long", collar: true, buttons: true },
  sweater:  { name: "Striped sweater", sleeves: "long", stripes: true },
  jacket:   { name: "Jacket",       sleeves: "long", open: true, collar: true },
  crop:     { name: "Crop top",     sleeves: "short", crop: true },
  polo:     { name: "Polo",         sleeves: "short", collar: true, buttons: true },
  sundress: { name: "Sundress",     straps: true, skirt: 8 },
  // Locked ones (2026-12-12, RULES.lockedLooks): they need a level or a Cooking level
  cardigan:   { name: "Cardigan",    sleeves: "long", open: true, buttons: true },
  trenchCoat: { name: "Trench coat", sleeves: "long", collar: true, buttons: true, skirt: 6 },   // the coat's tail covers the legs a bit
  chefJacket: { name: "Chef jacket", sleeves: "long", collar: true, buttons: true },
};

// ---------------------------------------------------------
// HATS (2026-12-12): drawn on top of the hair. Fixed colors (no color picker).
// The head is about x 6-26, y 1-20 (facing you); x 7-24 from the side.
// Some need something (RULES.lockedLooks.hat): straw hat, headphones, flower crown...
// ---------------------------------------------------------
const HATS = {
  none: { name: "None" },
  beanie: { name: "Beanie", draw(p, dir) {
    const red = "#d64545", light = "#e86a6a";
    roundRect(p, 6, 0, 20, 8, red);
    p.rect(6, 6, 20, 3, light);                                        // the folded edge
    for (let x = 8; x < 25; x += 3) p.rect(x, 1, 1, 5, shade(red, -0.2));   // knit lines
    p.rect(14, 0, 4, 1, "#f1faee");                                    // the pompom
  } },
  cap: { name: "Cap", draw(p, dir) {
    const blue = "#3d5a80";
    roundRect(p, 6, 0, 20, 8, blue);
    p.rect(15, 1, 2, 1, shade(blue, 0.3));                             // the button on top
    if (dir === "side") p.rect(20, 6, 9, 2, shade(blue, -0.25));       // the visor sticks out in front
    else if (dir === "down") p.rect(7, 7, 18, 2, shade(blue, -0.25));
  } },
  strawHat: { name: "Straw hat", draw(p, dir) {
    const straw = "#e9c46a";
    p.rect(1, 6, 30, 3, straw); p.rect(1, 8, 30, 1, shade(straw, -0.25));   // the wide brim
    roundRect(p, 8, 0, 16, 7, straw);
    p.rect(8, 4, 16, 2, "#c0392b");                                    // the red band
    for (let x = 3; x < 30; x += 4) p.px(x, 7, shade(straw, -0.15));   // woven
  } },
  headphones: { name: "Headphones", draw(p, dir) {
    const dark = "#2b2d42", pad = "#e76f51";
    p.rect(8, 0, 16, 2, dark); p.rect(6, 1, 2, 4, dark); p.rect(24, 1, 2, 4, dark);   // the band
    if (dir === "side") { p.rect(12, 8, 5, 7, dark); p.rect(13, 9, 3, 5, pad); }
    else { p.rect(3, 8, 4, 8, dark); p.rect(25, 8, 4, 8, dark); p.rect(4, 9, 2, 6, pad); p.rect(26, 9, 2, 6, pad); }
  } },
  flowerCrown: { name: "Flower crown", draw(p, dir) {
    p.rect(6, 3, 20, 2, "#6a994e");                                    // the green ring
    const flowers = ["#ef476f", "#ffd166", "#f1faee", "#9b5de5", "#ef476f", "#ffd166"];
    flowers.forEach((color, i) => {
      const x = 7 + i * 3;
      p.rect(x, 2, 2, 2, color); p.px(x, 1, color);
    });
  } },
  chefHat: { name: "Chef hat", draw(p, dir) {
    const white = "#fbfbf8", grey = "#d9d9d2";
    p.ellipse(11, 3, 5, 3, white); p.ellipse(21, 3, 5, 3, white); p.ellipse(16, 2, 5, 3, white);   // the puffy top
    p.rect(8, 4, 16, 4, white);
    p.rect(8, 7, 16, 2, grey);                                         // the band
    p.px(12, 3, grey); p.px(19, 2, grey);
  } },
  crown: { name: "Crown", draw(p, dir) {
    const gold = "#e9c46a", dark = "#b8860b";
    p.rect(9, 3, 14, 4, gold); p.rect(9, 6, 14, 1, dark);
    for (const x of [9, 15, 21]) p.rect(x, 0, 2, 3, gold);             // the points
    p.px(12, 4, "#ef476f"); p.px(16, 4, "#3d5a80"); p.px(19, 4, "#2a9d8f");   // jewels
  } },
  partyHat: { name: "Party hat", draw(p, dir) {   // the welcome week's day 7 gift
    const colors = ["#9b5de5", "#ffd166", "#ef476f"];
    for (let y = 0; y < 8; y++) {                                      // a cone: wider row by row
      const half = 1 + Math.floor(y * 0.75);
      p.rect(16 - half, y + 1, half * 2, 1, colors[Math.floor(y / 3) % 3]);
    }
    p.rect(13, 0, 6, 2, "#f1faee");                                     // the pompom
    p.px(12, 5, "#f1faee"); p.px(18, 7, "#f1faee"); p.px(15, 3, "#f1faee");   // confetti dots
  } },
};

// ---------------------------------------------------------
// BOTTOMS
//   bareFrom: legs show skin from this row down (shorts)
//   skirt:    a skirt in the BOTTOM's color, this many rows long
//   seams, pockets, cuffs: details on the legs     bib: overalls
// ---------------------------------------------------------
const BOTTOMS = {
  pants:     { name: "Pants" },
  jeans:     { name: "Jeans", seams: true },
  cargo:     { name: "Cargo pants", pockets: true },
  joggers:   { name: "Joggers", cuffs: true },
  shorts:    { name: "Shorts", bareFrom: 38 },
  capri:     { name: "Capri pants", bareFrom: 40 },
  overalls:  { name: "Overalls", bib: true },
  skirt:     { name: "Skirt", skirt: 7 },
  miniSkirt: { name: "Mini skirt", skirt: 4 },
  longSkirt: { name: "Long skirt", skirt: 11 },
};

// ---------------------------------------------------------
// HAIR: one function per style. Each draws all 3 directions.
// ---------------------------------------------------------
const HAIR_DRAW = {
  short(p, dir, c) {
    if (dir === "up") {
      roundRect(p, 6, 1, 20, 18, c.hair);                     // covers the whole head
      for (let x = 7; x < 25; x += 3) p.px(x, 19, c.hair);    // ends at the neck
      p.rect(9, 3, 8, 1, c.hairLight);
      p.rect(8, 4, 4, 1, c.hairLight);
      p.rect(22, 5, 2, 12, c.hairDark);
      p.px(15, 6, c.hairDark); p.px(16, 7, c.hairDark);       // the swirl on top
      return;
    }
    if (dir === "side") {
      roundRect(p, 7, 1, 17, 8, c.hair);                      // top
      p.rect(7, 8, 5, 10, c.hair);                            // back of the head
      p.rect(7, 16, 4, 2, c.hairDark);
      p.rect(14, 9, 2, 4, c.hair);                            // sideburn
      for (const x of [18, 19, 21, 22]) p.px(x, 9, c.hair);   // fringe
      p.rect(10, 2, 7, 1, c.hairLight);
      p.rect(9, 3, 3, 1, c.hairLight);
      return;
    }
    roundRect(p, 6, 1, 20, 8, c.hair);                        // top
    p.rect(6, 8, 2, 6, c.hair);                               // sides
    p.rect(24, 8, 2, 6, c.hairDark);
    for (let x = 8; x < 24; x++) if (x % 5 !== 2) p.px(x, 9, c.hair);          // fringe
    for (const x of [8, 9, 13, 14, 18, 19, 23]) p.px(x, 10, c.hair);
    p.rect(10, 2, 8, 1, c.hairLight);
    p.rect(9, 3, 4, 1, c.hairLight);
    p.rect(22, 3, 2, 5, c.hairDark);
  },

  long(p, dir, c) {
    if (dir === "up") {
      roundRect(p, 5, 1, 22, 30, c.hair);
      for (let x = 8; x < 25; x += 4) p.rect(x, 8, 1, 21, c.hairDark);   // strands
      p.rect(9, 3, 8, 1, c.hairLight);
      p.rect(7, 31, 18, 1, c.hairDark);
      return;
    }
    // Long locks first, then the short cut on top of them
    if (dir === "side") {
      p.rect(5, 8, 8, 21, c.hair);
      p.rect(6, 29, 6, 2, c.hairDark);
      p.rect(8, 10, 1, 18, c.hairDark);
    } else {
      p.rect(4, 8, 5, 22, c.hair);
      p.rect(23, 8, 5, 22, c.hairDark);
      p.rect(5, 30, 3, 2, c.hair);
      p.rect(24, 30, 3, 2, c.hairDark);
      p.rect(6, 12, 1, 16, c.hairLight);
    }
    HAIR_DRAW.short(p, dir, c);
  },

  bald(p, dir, c) {
    // No hair: just a shine on the head
    const x = dir === "side" ? 11 : 10;
    p.rect(x, 5, 3, 1, c.skinLight);
    p.rect(x - 1, 6, 2, 1, c.skinLight);
  },

  buzz(p, dir, c) {
    // Very short: a thin cap with dotted texture
    const dots = (x1, y1, x2, y2) => {
      for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) if ((x + y) % 3 === 0) p.px(x, y, c.hairDark);
    };
    if (dir === "up") { roundRect(p, 6, 2, 20, 15, c.hair); dots(7, 3, 25, 16); return; }
    if (dir === "side") {
      roundRect(p, 8, 2, 15, 5, c.hair);                      // the cap on top
      p.rect(8, 6, 5, 9, c.hair);                             // the back of the head
      dots(9, 3, 22, 6);                                      // texture only on the hair
      dots(8, 6, 13, 15);
      return;
    }
    roundRect(p, 7, 2, 18, 5, c.hair);
    p.rect(7, 6, 1, 5, c.hair);
    p.rect(24, 6, 1, 5, c.hairDark);
    dots(8, 3, 24, 6);
  },

  ponytail(p, dir, c) {
    if (dir === "up") {
      HAIR_DRAW.short(p, dir, c);
      p.rect(14, 8, 4, 2, "#e63946");                         // the hair tie
      p.rect(13, 10, 6, 14, c.hair);                          // the tail
      p.rect(14, 24, 4, 3, c.hairDark);
      p.rect(15, 11, 1, 12, c.hairLight);
      return;
    }
    if (dir === "side") {
      p.rect(2, 7, 5, 14, c.hair);                            // the tail behind the head
      p.rect(3, 21, 3, 3, c.hairDark);
      HAIR_DRAW.short(p, dir, c);
      p.rect(6, 6, 2, 3, "#e63946");
      return;
    }
    p.rect(26, 6, 3, 14, c.hairDark);                         // the tail, peeking out on the side
    p.rect(26, 5, 2, 2, "#e63946");
    HAIR_DRAW.short(p, dir, c);
  },

  bun(p, dir, c) {
    HAIR_DRAW.short(p, dir, c);
    if (dir === "side") { roundRect(p, 4, 0, 8, 7, c.hair); p.rect(6, 1, 3, 1, c.hairLight); return; }
    roundRect(p, 11, 0, 10, 5, c.hair);                       // the bun on top
    p.rect(13, 0, 4, 1, c.hairLight);
    p.rect(12, 4, 8, 1, c.hairDark);
  },

  afro(p, dir, c) {
    const texture = (x1, y1, x2, y2) => {
      for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) {
        if ((x * 3 + y * 5) % 7 === 0) p.px(x, y, c.hairLight);
        else if ((x * 5 + y * 3) % 9 === 0) p.px(x, y, c.hairDark);
      }
    };
    if (dir === "up") { roundRect(p, 2, 0, 28, 22, c.hair); texture(3, 1, 29, 21); return; }
    if (dir === "side") {
      roundRect(p, 3, 0, 23, 10, c.hair);
      roundRect(p, 2, 5, 12, 15, c.hair);
      texture(3, 1, 25, 18);
      return;
    }
    roundRect(p, 2, 0, 28, 10, c.hair);                       // a big round cloud of hair
    roundRect(p, 2, 6, 6, 13, c.hair);
    roundRect(p, 24, 6, 6, 13, c.hairDark);
    texture(3, 1, 29, 9);
  },

  mohawk(p, dir, c) {
    HAIR_DRAW.bald(p, dir, c);
    if (dir === "up") { p.rect(14, 0, 4, 18, c.hair); p.rect(15, 0, 1, 18, c.hairLight); return; }
    if (dir === "side") {
      for (let x = 9; x < 22; x += 3) { p.rect(x, 1, 3, 3, c.hair); p.px(x + 1, 0, c.hair); }   // spikes along the top
      p.rect(9, 3, 13, 1, c.hairDark);
      return;
    }
    p.rect(14, 0, 4, 6, c.hair);                              // a tall strip in the middle
    p.px(15, 0, c.hairLight);
    p.rect(17, 1, 1, 5, c.hairDark);
  },

  bob(p, dir, c) {
    if (dir === "up") { roundRect(p, 5, 1, 22, 19, c.hair); p.rect(5, 19, 22, 1, c.hairDark); p.rect(9, 3, 8, 1, c.hairLight); return; }
    if (dir === "side") {
      roundRect(p, 6, 1, 18, 9, c.hair);
      p.rect(6, 8, 9, 12, c.hair);                            // down to the chin
      p.rect(6, 19, 9, 1, c.hairDark);
      p.rect(19, 9, 5, 1, c.hair);                            // straight fringe
      p.rect(9, 2, 7, 1, c.hairLight);
      return;
    }
    roundRect(p, 5, 1, 22, 9, c.hair);
    p.rect(5, 8, 4, 12, c.hair);                              // straight sides to the chin
    p.rect(23, 8, 4, 12, c.hairDark);
    p.rect(5, 19, 4, 1, shade(c.hair, -0.15));
    p.rect(8, 9, 16, 1, c.hair);                              // a straight fringe
    p.rect(10, 2, 8, 1, c.hairLight);
  },

  spiky(p, dir, c) {
    HAIR_DRAW.short(p, dir, c);
    const spikes = dir === "side" ? [9, 13, 17, 21] : [7, 11, 15, 19, 23];
    for (const x of spikes) {                                 // little triangles on top
      p.rect(x, 0, 2, 2, c.hair);
      p.px(x, 0, c.hairLight);
    }
  },
};

// The hair names for the Appearance app (same ids as HAIR_DRAW)
const HAIRS = {
  short: { name: "Short" }, long: { name: "Long" }, bald: { name: "Bald" }, buzz: { name: "Buzz cut" },
  ponytail: { name: "Ponytail" }, bun: { name: "Bun" }, afro: { name: "Afro" }, mohawk: { name: "Mohawk" },
  bob: { name: "Bob" }, spiky: { name: "Spiky" },
};

// =========================================================
// DRAWING THE BODY
// =========================================================

// ---------------------------------------------------------
// 1-2. LEGS, SHOES and the BOTTOM
// ---------------------------------------------------------

// Where each leg is for a direction and pose: [x, top, width, footLift, which]
// (footLift = how many pixels the foot is raised, for walking)
function legPositions(dir, pose) {
  if (dir === "side") {
    if (pose === "walkA") return [[10, 33, 5, 1, "back"], [17, 33, 5, 0, "front"]];
    return [[13, 33, 6, 0, "front"]];
  }
  if (pose === "walkA") return [[10, 33, 5, 2], [17, 33, 5, 0]];
  if (pose === "walkB") return [[10, 33, 5, 0], [17, 33, 5, 2]];
  return [[10, 33, 5, 0], [17, 33, 5, 0]];
}

function drawLegs(p, b) {
  const c = b.c;
  const bottom = b.bottom;
  const legColor = (y) => {
    if (b.skirt) return c.skin;                                 // skirt or dress: bare legs
    if (bottom.bareFrom && y >= bottom.bareFrom) return c.skin; // shorts
    return c.pants;
  };

  if (b.pose === "sit") {
    // Sitting, seen from the front: thighs come toward us, then shins
    for (let y = 33; y < 38; y++) p.rect(9, y, 14, 1, y === 33 ? shade(legColor(36), 0.15) : legColor(36));
    for (const x of [10, 17]) {
      for (let y = 38; y < 43; y++) p.rect(x, y, 5, 1, legColor(40));
      p.rect(x + 4, 38, 1, 5, shade(legColor(40), -0.2));
      roundRect(p, x - (x === 10 ? 1 : 0), 43, 6, 4, c.shoes);
    }
    return;
  }

  for (const [x, top, w, lift, which] of legPositions(b.dir, b.pose)) {
    const end = 43 - lift;
    const dim = which === "back" ? -0.2 : 0;                   // the far leg is darker
    for (let y = top; y < end; y++) {
      const color = shade(legColor(y), dim);
      p.rect(x, y, w, 1, color);
      p.px(x + w - 1, y, shade(color, -0.2));                    // shadow side
    }
    // Details on the trousers
    if (!b.skirt) {
      const pants = shade(c.pants, dim);
      if (bottom.seams) { p.rect(x + 1, top + 1, 1, end - top - 2, shade(pants, 0.25)); p.rect(x, end - 1, w, 1, shade(pants, 0.2)); }
      if (bottom.pockets) p.rect(x + (x < 16 ? 0 : w - 2), 36, 2, 3, shade(pants, -0.25));
      if (bottom.cuffs) p.rect(x, end - 2, w, 2, shade(pants, -0.25));
    }
    // Shoe: pointing forward (right) in side view
    const shoeX = b.dir === "side" ? x : x - (x < 16 ? 1 : 0);
    const shoeW = b.dir === "side" ? w + 2 : w + 1;
    roundRect(p, shoeX, end, shoeW, 4, shade(c.shoes, dim));
    p.rect(shoeX + 1, end, shoeW - 2, 1, shade(c.shoesLight, dim));
  }

  // Hips: the top of the pants (or skin under a skirt)
  const hipX = b.dir === "side" ? 11 : 9, hipW = b.dir === "side" ? 10 : 14;
  p.rect(hipX, 32, hipW, 2, b.skirt ? c.skin : legColor(33));
}

// A skirt (or the bottom of a dress): wider at the bottom, with pleats
function drawSkirt(p, b, color, length) {
  const [startX, startW] = b.dir === "side" ? [11, 10] : [9, 14];
  for (let i = 0; i < length; i++) {
    const grow = Math.floor(i / 3);                     // 1 pixel wider every 3 rows
    const x = startX - grow, w = startW + grow * 2;
    const row = i === length - 1 ? shade(color, -0.25) : color;   // the hem
    p.rect(x, 32 + i, w, 1, row);
    p.px(x, 32 + i, shade(color, 0.15));                           // light side
    p.px(x + w - 1, 32 + i, shade(color, -0.2));                   // dark side
    if (i > 1 && i < length - 1) {                                 // pleats
      for (let px = x + 3; px < x + w - 2; px += 4) p.px(px, 32 + i, shade(color, -0.12));
    }
  }
}

// Overalls: the bib and straps go over the top
function drawBib(p, b) {
  const c = b.c;
  if (b.dir === "up") { p.rect(11, 21, 2, 11, c.pants); p.rect(19, 21, 2, 11, c.pants); return; }   // straps on the back
  if (b.dir === "side") { p.rect(13, 25, 7, 7, c.pants); p.rect(15, 21, 2, 4, c.pants); return; }
  p.rect(11, 25, 10, 7, c.pants);
  p.rect(14, 27, 4, 2, shade(c.pants, -0.2));          // the front pocket
  p.rect(11, 21, 2, 4, c.pants);                        // straps
  p.rect(19, 21, 2, 4, c.pants);
  p.px(12, 25, GOLD);                                   // buttons
  p.px(19, 25, GOLD);
}

// ---------------------------------------------------------
// 3-4. TORSO and ARMS
// ---------------------------------------------------------
function drawTorso(p, b) {
  const c = b.c;
  const top = b.top;
  const side = b.dir === "side";
  const front = b.dir === "down";
  const x = side ? 11 : 9, w = side ? 10 : 14;

  for (let y = 21; y < 33; y++) {
    const stripe = top.stripes && y % 3 === 0;
    p.rect(x, y, w, 1, stripe ? shade(c.shirt, 0.45) : c.shirt);
    p.px(x, y, c.shirtLight);                     // light edge
    p.px(x + w - 1, y, c.shirtDark);              // dark edge
  }
  p.rect(x, 31, w, 2, c.shirtDark);               // shirt hem
  p.rect(x + 1, 22, w - 3, 1, c.shirtLight);      // light on the shoulders

  if (top.straps) {
    // Bare shoulders: only the straps cover them
    p.rect(x, 21, 2, 2, c.skin);
    p.rect(x + w - 2, 21, 2, 2, c.skinDark);
  }
  if (top.crop) {                                 // the belly shows
    p.rect(x, 28, w, 4, c.skin);
    p.rect(x, 27, w, 1, c.shirtDark);
    if (front) p.px(16, 30, c.skinDark);          // belly button
  }
  if (top.open && front) {                        // an open jacket: a white shirt inside
    p.rect(13, 21, 6, 10, "#f4f1ea");
    p.rect(13, 21, 1, 10, c.shirtDark);
    p.rect(18, 21, 1, 10, c.shirtDark);
  }
  if (front && top.buttons) {
    p.rect(16, 22, 1, 9, c.shirtDark);            // the button line
    for (let y = 24; y < 31; y += 3) p.px(16, y, shade(c.shirt, 0.5));
  }
  if (front && top.pocket) p.rect(12, 27, 8, 3, c.shirtDark);   // hoodie pocket
  if (top.hood) {
    if (front) {
      p.rect(10, 20, 12, 2, c.shirtDark);         // the hood around the neck
      p.rect(14, 22, 1, 3, "#f4f1ea");            // drawstrings
      p.rect(17, 22, 1, 3, "#f4f1ea");
    } else if (side) {
      p.rect(11, 20, 4, 5, c.shirtDark);
    } else {
      p.rect(10, 21, 12, 5, c.shirtDark);         // the hood on the back
      p.rect(11, 25, 10, 1, shade(c.shirtDark, -0.2));
    }
  }
  if (front && !top.hood && !top.open) {
    // Collar: the neck shows in a little V
    p.rect(14, 21, 4, 1, c.skin);
    p.rect(15, 22, 2, 1, c.skin);
  }
  if (front && top.collar) {                      // collar flaps
    p.rect(12, 21, 2, 2, c.shirtLight);
    p.rect(18, 21, 2, 2, c.shirtLight);
  }
}

// One arm: shoulder at (x, top), with a sleeve or bare
function drawArm(p, b, x, top, w, dim) {
  const c = b.c;
  const sleeves = b.top.sleeves;
  const sleeveEnd = sleeves === "long" ? top + 10 : sleeves === "short" ? top + 5 : top;
  for (let y = top; y < top + 11; y++) {
    const color = shade(y < sleeveEnd ? c.shirt : c.skin, dim);
    p.rect(x, y, w, 1, color);
    p.px(x + w - 1, y, shade(color, -0.18));
  }
  if (sleeves) p.rect(x, sleeveEnd - 1, w, 1, shade(c.shirtDark, dim));   // sleeve edge (or cuff)
  roundRect(p, x, top + 10, w, 3, shade(c.skin, dim));                     // hand
}

function drawArms(p, b) {
  // Walking makes the arms swing: one goes up a little, the other down
  const swing = b.pose === "walkA" ? 1 : b.pose === "walkB" ? -1 : 0;

  if (b.dir === "side") {
    // We only see the near arm, in front of the body
    const forward = b.pose === "walkA" ? 2 : 0;
    drawArm(p, b, 14 + forward, 22, 4, 0);
    p.rect(14 + forward, 22, 1, 10, shade(b.top.sleeves ? b.c.shirt : b.c.skin, -0.3));   // line between arm and body
    return;
  }
  drawArm(p, b, 6, 22 - swing, 3, 0);
  drawArm(p, b, 23, 22 + swing, 3, -0.08);
}

// ---------------------------------------------------------
// 5. HEAD and FACE
// ---------------------------------------------------------

// The face's [left, right) columns on row y, for a face shape.
// The beards use it too, so they follow the jaw.
function faceSpan(shape, dir, y) {
  const side = dir === "side";
  const x = side ? 8 : 7, w = side ? 16 : 18;
  const chin = 20 + (shape.extra || 0);
  const fromChin = chin - y;
  const jaw = fromChin < shape.jaw.length ? shape.jaw[fromChin] : 0;
  const cheek = shape.cheeks && y >= shape.cheeks[0] && y <= shape.cheeks[1] ? 1 : 0;
  const cut = jaw + (shape.narrow || 0) - cheek;
  let left = y === 3 ? 1 : 0, right = y === 3 ? 1 : 0;   // round top corners
  if (side) { left += fromChin === 0 ? 1 : 0; right += cut; }   // in profile the chin is on the right
  else { left += cut; right += cut; }
  return [x + left, x + w - right];
}

function drawHead(p, b, eyesClosed) {
  const c = b.c;
  const look = b.look;

  p.rect(14, 20, 4, 2 + (b.shape.extra || 0), c.skinDark);   // neck
  for (let y = 3; y <= b.chin; y++) {                        // the face, row by row
    const [x1, x2] = b.face(y);
    p.rect(x1, y, x2 - x1, 1, y === b.chin ? c.skinDark : c.skin);   // the chin row is in shadow
    if (y >= 6 && y < b.chin) p.px(x2 - 1, y, c.skinDark);           // shadow side
  }
  p.rect(b.face(4)[0] + 1, 4, 4, 2, c.skinLight);            // light on the forehead

  if (b.dir === "down") {
    const [ex1, ex2] = b.face(12);                           // ears, at the face's edges
    p.rect(ex1 - 1, 11, 1, 4, c.skin);
    p.rect(ex2, 11, 1, 4, c.skinDark);
    for (const [ex, out] of [[11, -1], [19, 1]]) {
      if (eyesClosed) p.rect(ex, 13, 2, 1, EYE_COLOR);
      else look.eyes.draw(p, ex, out, c);
    }
    look.nose.down(p, c);
    look.mouth.down(p, c, b.lips);
  } else if (b.dir === "side") {
    p.rect(12, 11, 2, 4, c.skinDark);                        // ear
    if (eyesClosed) p.rect(19, 13, 2, 1, EYE_COLOR);
    else look.eyes.draw(p, 19, 1, c);
    look.nose.side(p, c);
    look.mouth.side(p, c, b.lips);
  } else {
    p.rect(6, 11, 1, 4, c.skin);                             // ears, from behind
    p.rect(25, 11, 1, 4, c.skinDark);
  }
}

// ---------------------------------------------------------
// EXTRAS for health states
// ---------------------------------------------------------
function drawBandage(p, dir) {
  const [x, w] = dir === "side" ? [8, 16] : [6, 20];
  p.rect(x, 7, w, 3, "#f4f1ea");
  p.rect(x, 9, w, 1, "#d9d4c7");
  if (dir === "down") {                       // a little red cross
    p.rect(19, 7, 3, 3, "#ffffff");
    p.px(20, 7, "#d62828"); p.rect(19, 8, 3, 1, "#d62828"); p.px(20, 9, "#d62828");
  }
}

function drawBlush(p, dir) {
  if (dir === "down") {
    p.rect(9, 15, 2, 1, "#f28b82");
    p.rect(21, 15, 2, 1, "#f28b82");
  } else if (dir === "side") {
    p.rect(18, 15, 2, 1, "#f28b82");
  }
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
    hair: styleOf(HAIR_DRAW, look.hairStyle, "short"),
    face: styleOf(FACES, look.face, "round"),
    eyes: styleOf(EYES, look.eyes, "normal"),
    nose: styleOf(NOSES, look.nose, "dot"),
    mouth: styleOf(MOUTHS, look.mouth, "smile"),
    beard: styleOf(BEARDS, look.beard, "none"),
    accessory: styleOf(ACCESSORIES, look.accessory, "none"),
    hat: styleOf(HATS, look.hat, "none"),
    top: styleOf(TOPS, look.top, "tshirt"),
    bottom: styleOf(BOTTOMS, look.bottom, "pants"),
  };
  const top = TOPS[ids.top];
  const bottom = top.skirt ? {} : BOTTOMS[ids.bottom];          // a dress covers it
  const action = actionPose(pose);   // sprites-actions.js: typing, reading, watering... or null
  const closed = eyesClosed || health === "exhausted" || !!(action && action.pose.closedEyes);
  const skin = health === "sick" ? "#b5d99c" : look.skin;        // sick = green face

  const key = ["char", dir, pose, closed, health, ...Object.values(ids),
    skin, look.hair, look.shirt, look.pants].join("|");

  const draw = (p) => {
    // 3 shades of each color: light, normal, dark
    const c = {
      skin: skin, skinLight: shade(skin, 0.2), skinDark: shade(skin, -0.15),
      hair: look.hair, hairLight: shade(look.hair, 0.3), hairDark: shade(look.hair, -0.3),
      shirt: look.shirt, shirtLight: shade(look.shirt, 0.2), shirtDark: shade(look.shirt, -0.22),
      pants: look.pants,
      shoes: "#4a3428", shoesLight: "#6d4c3a",
    };
    const shape = FACES[ids.face];
    const chin = 20 + (shape.extra || 0);
    const b = {
      dir, c, top, bottom,
      // an action's legs: "stand", "sit", "kick", or a function of the frame (running: walkA / stand)
      pose: action ? (typeof action.pose.legs === "function" ? action.pose.legs(action.frame) : action.pose.legs) : pose,
      skirt: top.skirt || bottom.skirt,
      side: dir === "side",
      shape: shape,
      chin: chin,
      face: (y) => faceSpan(shape, dir, Math.max(3, Math.min(y, chin))),   // the face's columns on a row
      lips: ids.accessory === "lipstick" ? LIPSTICK_COLOR : MOUTH_COLOR,
      look: { eyes: EYES[ids.eyes], nose: NOSES[ids.nose], mouth: MOUTHS[ids.mouth] },
    };

    if (b.pose === "kick") drawKickLegs(p, b);   // sprites-actions.js
    else drawLegs(p, b);
    if (bottom.skirt) drawSkirt(p, b, c.pants, bottom.skirt);
    drawTorso(p, b);
    if (bottom.bib) drawBib(p, b);
    if (top.skirt) drawSkirt(p, b, c.shirt, top.skirt);
    if (action) action.pose.arms(p, b, action.frame);   // sprites-actions.js: arms + what's in the hands
    else drawArms(p, b);
    drawHead(p, b, closed);
    if (dir !== "up" && BEARDS[ids.beard].draw) BEARDS[ids.beard].draw(p, b);
    HAIR_DRAW[ids.hair](p, dir, c);
    if (ACCESSORIES[ids.accessory].draw) ACCESSORIES[ids.accessory].draw(p, dir, c);
    if (HATS[ids.hat].draw) HATS[ids.hat].draw(p, dir, c);   // a hat goes on top of the hair
    if (health === "injured") drawBandage(p, dir);
    if (health === "motivated") drawBlush(p, dir);
    if (action && action.pose.front) action.pose.front(p, b, action.frame);   // a mug at the mouth, a book in bed

    p.outline();   // the soft outline around the whole character
  };
  // SHARPER PIXELS (art pass 2): the character is doubled with Scale2x (pixel-art.js), then the
  // eyes get finer details at the new size, so blinking and looks read clearly.
  draw.after = (f) => drawFineEyes(f, dir, closed, ids, skin);
  return cachedPicture(key, 32, 48, draw, 1);
}

// The eyes at double size (f paints on the doubled picture). Eyes are at columns 11 and 19,
// rows 11-13 (doubled: 22-27). Sunglasses cover them: nothing to do.
const FINE_EYE_STYLES = ["normal", "lashes", "angry", "sad"];   // the round dark eyes
function drawFineEyes(f, dir, closed, ids, skin) {
  if (dir === "up" || ids.accessory === "sunglasses") return;
  const eyes = dir === "side" ? [[19, 1]] : [[11, -1], [19, 1]];
  for (const [ex, out] of eyes) {
    const x = ex * 2;
    if (closed) {
      // Closed: a soft curved line with a little lash, instead of a flat bar
      f.rect(x - 1, 25, 6, 3, skin);
      f.px(x, 26, EYE_COLOR); f.px(x + 1, 27, EYE_COLOR); f.px(x + 2, 27, EYE_COLOR); f.px(x + 3, 26, EYE_COLOR);
      f.px(out < 0 ? x - 1 : x + 4, 25, EYE_COLOR);
    } else if (FINE_EYE_STYLES.includes(ids.eyes)) {
      // Open: a rounded oval, a shine at the top and a soft glint at the bottom
      f.rect(x, 22, 4, 6, EYE_COLOR);
      for (const [cx, cy] of [[x, 22], [x + 3, 22], [x, 27], [x + 3, 27]]) f.px(cx, cy, skin);
      f.rect(x + 1, 23, 1, 2, "#ffffff");
      f.px(x + 2, 26, "#7d6c9c");
    }
  }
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
