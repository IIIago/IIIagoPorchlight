// =========================================================
// CHARACTER SPRITES (pixel art, 32 × 48 pixels)
// Drawn with simple shapes (rectangles), layer by layer:
//   1. legs + shoes   2. bottom (pants, shorts, skirt)
//   3. torso + top    4. arms    5. head + face
//   6. beard          7. hair    8. extras (bandage, blush)
// Then a soft outline goes around everything (pixel-art.js).
//
// Layers are what make customization easy: a new hairstyle is
// one new function in HAIR_DRAW, new clothes are a new entry in
// TOPS or BOTTOMS.
//
// Three directions: "down" (facing us), "up" (back), "side"
// (facing right; facing left is the same picture, flipped).
// Light comes from the top-left: left edges lighter, right darker.
// =========================================================

// The names shown in the Appearance app (appearance.js)
const HAIR_NAMES = { short: "Short", long: "Long", bald: "Bald" };
const HAIR_STYLES = HAIR_NAMES;   // the list of styles (same keys)

const BEARDS = {
  none: { name: "None" },
  stubble: { name: "Stubble" },
  mustache: { name: "Mustache" },
  full: { name: "Full beard" },
};

//   sleeves: short sleeves in the top's color (else bare arms)
//   skirt:   a skirt in the TOP's color (a dress)
const TOPS = {
  tshirt: { name: "T-shirt", sleeves: true },
  tank:   { name: "Tank top" },
  dress:  { name: "Dress", sleeves: true, skirt: true },
};

//   bareFrom: legs show skin from this row down (shorts)
//   skirt:    a skirt in the BOTTOM's color
const BOTTOMS = {
  pants:  { name: "Pants" },
  shorts: { name: "Shorts", bareFrom: 38 },
  skirt:  { name: "Skirt", skirt: true },
};

const EYE_COLOR = "#2d2238";
const MOUTH_COLOR = "#b5534a";

// A rectangle with its corners cut off: looks round in pixel art
function roundRect(p, x, y, w, h, color) {
  p.rect(x + 1, y, w - 2, h, color);
  p.rect(x, y + 1, w, h - 2, color);
}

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
  const legColor = (y) => {
    if (b.skirt) return c.skin;                                     // skirt or dress: bare legs
    if (b.bottom.bareFrom && y >= b.bottom.bareFrom) return c.skin; // shorts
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
    const bottom = 43 - lift;
    const dim = which === "back" ? -0.2 : 0;                       // the far leg is darker
    for (let y = top; y < bottom; y++) {
      const color = shade(legColor(y), dim);
      p.rect(x, y, w, 1, color);
      p.px(x + w - 1, y, shade(color, -0.2));                        // shadow side
    }
    // Shoe: pointing forward (right) in side view
    const shoeX = b.dir === "side" ? x : x - (x < 16 ? 1 : 0);
    const shoeW = b.dir === "side" ? w + 2 : w + 1;
    roundRect(p, shoeX, bottom, shoeW, 4, shade(c.shoes, dim));
    p.rect(shoeX + 1, bottom, shoeW - 2, 1, shade(c.shoesLight, dim));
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

// ---------------------------------------------------------
// 3-4. TORSO and ARMS
// ---------------------------------------------------------
function drawTorso(p, b) {
  const c = b.c;
  const side = b.dir === "side";
  const x = side ? 11 : 9, w = side ? 10 : 14;

  for (let y = 21; y < 33; y++) {
    p.rect(x, y, w, 1, c.shirt);
    p.px(x, y, c.shirtLight);                     // light edge
    p.px(x + w - 1, y, c.shirtDark);              // dark edge
  }
  p.rect(x, 31, w, 2, c.shirtDark);               // shirt hem
  p.rect(x + 1, 22, w - 3, 1, c.shirtLight);      // light on the shoulders

  if (b.top === TOPS.tank) {
    // Tank top: the shoulders show skin, only the straps cover them
    p.rect(x, 21, 2, 2, c.skin);
    p.rect(x + w - 2, 21, 2, 2, c.skinDark);
  }
  if (b.dir === "down") {
    // Collar: the neck shows in a little V
    p.rect(14, 21, 4, 1, c.skin);
    p.rect(15, 22, 2, 1, c.skin);
  }
}

// One arm: shoulder at (x, top), with a sleeve or bare
function drawArm(p, b, x, top, w, dim) {
  const c = b.c;
  const sleeveEnd = b.top.sleeves ? top + 5 : top;
  for (let y = top; y < top + 11; y++) {
    const color = shade(y < sleeveEnd ? c.shirt : c.skin, dim);
    p.rect(x, y, w, 1, color);
    p.px(x + w - 1, y, shade(color, -0.18));
  }
  if (b.top.sleeves) p.rect(x, sleeveEnd - 1, w, 1, shade(c.shirtDark, dim));   // sleeve edge
  roundRect(p, x, top + 10, w, 3, shade(c.skin, dim));                           // hand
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
function drawHead(p, b, eyesClosed) {
  const c = b.c;
  const side = b.dir === "side";
  const x = side ? 8 : 7, w = side ? 16 : 18;

  p.rect(14, 20, 4, 2, c.skinDark);              // neck
  roundRect(p, x, 3, w, 18, c.skin);
  p.rect(x + 1, 4, 4, 2, c.skinLight);           // light on the forehead
  p.rect(x + w - 2, 6, 1, 13, c.skinDark);       // shadow side
  p.rect(x + 2, 19, w - 4, 1, c.skinDark);       // under the chin

  if (b.dir === "down") {
    p.rect(6, 11, 1, 4, c.skin);                 // ears
    p.rect(25, 11, 1, 4, c.skinDark);
    for (const ex of [11, 19]) {                 // eyes
      if (eyesClosed) {
        p.rect(ex, 13, 2, 1, EYE_COLOR);
      } else {
        p.rect(ex, 11, 2, 3, EYE_COLOR);
        p.px(ex, 11, "#ffffff");                 // the shine that makes eyes look alive
      }
    }
    p.rect(15, 17, 2, 1, MOUTH_COLOR);           // mouth
    p.px(14, 16, c.skinDark);                    // a tiny smile
    p.px(17, 16, c.skinDark);
  } else if (side) {
    p.rect(24, 12, 1, 3, c.skin);                // nose
    p.rect(12, 11, 2, 4, c.skinDark);            // ear
    if (eyesClosed) p.rect(19, 13, 2, 1, EYE_COLOR);
    else { p.rect(19, 11, 2, 3, EYE_COLOR); p.px(20, 11, "#ffffff"); }
    p.rect(21, 17, 2, 1, MOUTH_COLOR);
  } else {
    p.rect(6, 11, 1, 4, c.skin);                 // ears, from behind
    p.rect(25, 11, 1, 4, c.skinDark);
  }
}

// ---------------------------------------------------------
// 6. BEARDS (in the hair color)
// ---------------------------------------------------------
function drawBeard(p, dir, beard, c) {
  if (beard === "none" || dir === "up") return;   // can't see a beard from behind
  const side = dir === "side";

  if (beard === "stubble") {
    // Tiny dots on the jaw, every other pixel
    const [x1, x2] = side ? [16, 23] : [9, 23];
    for (let y = 15; y < 20; y++) {
      for (let x = x1; x < x2; x++) {
        const onMouth = y === 17 && (side ? x >= 21 : x >= 14 && x <= 17);
        if ((x + y) % 2 === 0 && !onMouth && (y > 16 || x < x1 + 2 || x > x2 - 3)) p.px(x, y, c.hairDark);
      }
    }
  }
  if (beard === "mustache") {
    // Two pixels thick, with the ends drooping down past the mouth
    if (side) { p.rect(20, 15, 4, 2, c.hair); p.rect(20, 16, 4, 1, c.hairDark); p.px(20, 17, c.hairDark); }
    else {
      p.rect(12, 15, 8, 2, c.hair);
      p.rect(12, 16, 8, 1, c.hairDark);
      p.rect(12, 17, 1, 2, c.hairDark);
      p.rect(19, 17, 1, 2, c.hairDark);
    }
  }
  if (beard === "full") {
    const x = side ? 14 : 8, w = side ? 10 : 16;
    p.rect(x, 13, 2, 4, c.hair);                              // sideburns
    if (!side) p.rect(x + w - 2, 13, 2, 4, c.hairDark);
    for (let y = 16; y < 23; y++) {
      const cut = Math.max(0, y - 19) * 2;                    // rounder at the bottom
      p.rect(x + cut, y, w - cut * 2, 1, y > 20 ? c.hairDark : c.hair);
    }
    if (side) p.rect(21, 17, 2, 1, MOUTH_COLOR);
    else p.rect(14, 17, 4, 1, MOUTH_COLOR);                   // the mouth shows through
    p.rect(x + 2, 16, 3, 1, c.hairLight);
  }
}

// ---------------------------------------------------------
// 7. HAIR: one function per style. Each draws all 3 directions.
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
};

// ---------------------------------------------------------
// 8. EXTRAS for health states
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

// ---------------------------------------------------------
// Builds one frame of a character.
//   dir: "down" | "up" | "side"    pose: "stand" | "walkA" | "walkB" | "sit"
//   eyesClosed: true for blinking (or when exhausted)
//   look, health: YOUR character's by default. Neighbors walking by
//   in the yard (yard.js) pass their own look, with health "healthy".
// ---------------------------------------------------------
function getCharacterPicture(dir, pose, eyesClosed, look = state.character.look, health = state.health.status) {
  // Unknown style names (an old or edited save) fall back to the default
  const hairStyle = HAIR_DRAW[look.hairStyle] ? look.hairStyle : "short";
  const beard = BEARDS[look.beard] ? look.beard : "none";
  const top = TOPS[look.top] || TOPS.tshirt;
  const bottom = top.skirt ? {} : (BOTTOMS[look.bottom] || BOTTOMS.pants);   // a dress covers it
  const closed = eyesClosed || health === "exhausted";
  const skin = health === "sick" ? "#b5d99c" : look.skin;                    // sick = green face

  const key = ["char", dir, pose, closed, health, hairStyle, beard, look.top, look.bottom,
    skin, look.hair, look.shirt, look.pants].join("|");

  return cachedPicture(key, 32, 48, (p) => {
    // 3 shades of each color: light, normal, dark
    const c = {
      skin: skin, skinLight: shade(skin, 0.2), skinDark: shade(skin, -0.15),
      hair: look.hair, hairLight: shade(look.hair, 0.3), hairDark: shade(look.hair, -0.3),
      shirt: look.shirt, shirtLight: shade(look.shirt, 0.2), shirtDark: shade(look.shirt, -0.22),
      pants: look.pants,
      shoes: "#4a3428", shoesLight: "#6d4c3a",
    };
    const b = { dir, pose, c, top, bottom, skirt: top.skirt || bottom.skirt };

    drawLegs(p, b);
    if (bottom.skirt) drawSkirt(p, b, c.pants, 7);
    drawTorso(p, b);
    if (top.skirt) drawSkirt(p, b, c.shirt, 9);
    drawArms(p, b);
    drawHead(p, b, closed);
    drawBeard(p, dir, beard, c);
    HAIR_DRAW[hairStyle](p, dir, c);
    if (health === "injured") drawBandage(p, dir);
    if (health === "motivated") drawBlush(p, dir);

    p.outline();   // the soft outline around the whole character
  });
}
