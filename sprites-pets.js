// =========================================================
// PET SPRITES (dogs, cats, fish, parrots, little birds)
// and the inside of the Adoption Center.
//
// A pet's look = its species + its COAT + its EYES (game-rules.js: RULES.pets).
// Each species is drawn ONCE, facing right, with a "coat brush":
// the brush decides the color of every pixel from the coat's pattern,
// so the same drawing works for all 10 coats:
//   plain    -> one color (a lighter belly)
//   belly    -> second color on the belly / chest
//   points   -> second color on ears, tail, paws, wings, fins
//   stripes  -> wavy tabby stripes in the second color
//   spots    -> round spots in the second color
//   patches  -> big soft patches in the second (and third) color
//   sparkle  -> legendary: little star sparkles all over
//
// PET ART PASS (2026-12-18): pets are drawn at DOUBLE detail (PET_FINE). The shapes below are
// still written in "world pixels" (a dog is 28 x 20), but the brush paints every world pixel as
// 2 x 2 finer ones. So patterns (stripes, spots) and the EYES can have real shapes, and players
// can tell their pet apart from anyone else's. The picture on screen keeps the same size.
// =========================================================

const PET_FINE = 2;

// Patterns use "fine" pixels (x, y): a dog's body is about 30 fine pixels tall.
// "part" = which part of the body the brush is painting:
//   "body"  -> the main fur / feathers / scales
//   "belly" -> belly, chest, muzzle
//   "point" -> ears, tail, paws, fins
//   "wing"  -> a wing (a bit darker, with feather lines)
function coatColor(coat, x, y, part) {
  const [main, second = shade(main, 0.35), third] = coat.colors;
  const lighter = shade(main, 0.25);
  const pattern = coat.pattern;

  if (part === "wing") {
    const wing = coatColor(coat, x, y, "point");
    return shade(wing, y % 4 === 0 ? -0.28 : -0.12);   // feather lines
  }
  if (pattern === "belly") return part === "belly" ? second : furTexture(main, x, y);
  if (pattern === "points") return part === "point" ? second : part === "belly" ? lighter : furTexture(main, x, y);
  if (part === "belly") return lighter;   // every other pattern: a lighter belly

  if (pattern === "stripes") {
    // Tabby stripes: 2 fine pixels wide, every 7, a little wavy
    const wave = Math.round(Math.sin(y * 0.5) * 1.5);
    return (((x + wave) % 7) + 7) % 7 < 2 ? second : furTexture(main, x, y);
  }
  if (pattern === "spots") {
    // The picture is split in 7 x 7 squares; about half of them get one round spot
    const cx = Math.floor(x / 7), cy = Math.floor(y / 7);
    const h = hash(cx * 7.1 + cy * 13.7 + 0.5);
    if (h > 0.45) {
      const sx = cx * 7 + 2.5 + hash(h * 91) * 2, sy = cy * 7 + 2.5 + hash(h * 37) * 2;
      const r = 1.5 + hash(h * 53);
      if ((x + 0.5 - sx) ** 2 + (y + 0.5 - sy) ** 2 <= r * r) return second;
    }
    return furTexture(main, x, y);
  }
  if (pattern === "patches") {
    if (part === "point") return second;          // colored ears and tail
    const n = petNoise(x, y, 9, coat.colors.length * 3.7);
    if (n > 0.56) return second;
    if (third && n < 0.3) return third;
    return furTexture(main, x, y);
  }
  if (pattern === "sparkle") {
    // Little 4-point stars in the second color, on soft shiny bands
    const cx = Math.floor(x / 8), cy = Math.floor(y / 8);
    if (hash(cx * 5.3 + cy * 17.9) > 0.55) {
      const sx = cx * 8 + 4, sy = cy * 8 + 4;
      if (x === sx && y === sy) return "#ffffff";
      if ((x === sx && Math.abs(y - sy) === 1) || (y === sy && Math.abs(x - sx) === 1)) return second;
    }
    return (x + y) % 10 < 3 ? shade(main, 0.12) : main;
  }
  return furTexture(main, x, y);   // plain
}

// A little fur texture, so no coat is one flat color: short darker and lighter strokes
function furTexture(color, x, y) {
  const h = hash(x * 3.1 + y * 7.7);
  if (h > 0.93) return shade(color, -0.08);
  if (h < 0.05) return shade(color, 0.07);
  return color;
}

// Smooth "value noise" from 0 to 1: big soft blobs (used for patches like a calico's)
function petNoise(x, y, size, seed) {
  const gx = x / size, gy = y / size, x0 = Math.floor(gx), y0 = Math.floor(gy);
  const smooth = (t) => t * t * (3 - 2 * t);
  const u = smooth(gx - x0), w = smooth(gy - y0);
  const v = (a, b) => hash(a * 12.9898 + b * 78.233 + seed);
  const a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}

// Is a color dark? (then the eyes get a light ring, so they don't disappear on a black cat)
function isDarkColor(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 75;
}

// A brush that paints shapes (in world pixels) with the coat's colors, fine pixel by fine pixel.
// Round shapes get a light top and a darker bottom, so bodies look round and lit from above.
function coatBrush(p, coat, k = PET_FINE) {
  return {
    // Boxes (legs, ears, snouts) get soft corners: the 4 corner fine pixels are left out
    rect(x, y, w, h, part = "body") {
      const x0 = x * k, y0 = y * k, x1 = (x + w) * k - 1, y1 = (y + h) * k - 1;
      const round = x1 - x0 >= 2 && y1 - y0 >= 2;
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) {
          if (round && (xx === x0 || xx === x1) && (yy === y0 || yy === y1)) continue;
          p.px(xx, yy, coatColor(coat, xx, yy, part));
        }
      }
    },
    ellipse(cx, cy, rx, ry, part = "body") {
      const CX = cx * k, CY = cy * k + k / 2, RX = rx * k, RY = ry * k + k / 2;
      for (let yy = Math.floor(CY - RY); yy < CY + RY; yy++) {
        const t = (yy + 0.5 - CY) / RY;                   // -1 = top, 1 = bottom
        const half = RX * Math.sqrt(Math.max(0, 1 - t * t));
        for (let xx = Math.round(CX - half); xx < Math.round(CX + half); xx++) {
          let color = coatColor(coat, xx, yy, part);
          if (t < -0.6) color = shade(color, 0.1);        // light on top
          else if (t > 0.55) color = shade(color, -0.13); // shadow below
          p.px(xx, yy, color);
        }
      }
    },
  };
}

// ---------------------------------------------------------
// EYES: 6 styles, each with its own clear shape, drawn in fine pixels.
// Letters: i = iris (the eye color), p = pupil, w = white shine, l = light iris,
//          d = dark line (eyelid), c = closed eye (a darker eye color), b = pink blush
// "small" stamps are for the little bird (its head is tiny).
// ---------------------------------------------------------
const PET_EYE_STAMPS = {
  round:   [".ii.", "iwpi", "ippi", ".li."],
  big:     [".iiii.", "iwwpii", "iwwppi", "iipppi", "illiwi", ".llll."],
  sparkly: [".iiii.", "iiwpii", "iwwwpi", "iiwppi", "illlwi", ".llll."],
  wide:    [".wwii.", "wwiipi", "wwiipi", "wwwiii", ".wwww."],
  sleepy:  [".....d", "......", "dddddd", ".iipi.", "..ll.."],
  happy:   ["..cc..", ".c..c.", "c....c", "......", "..bbb."],
  closed:  ["......", "......", "c....c", ".cccc."],
};
const PET_EYE_STAMPS_SMALL = {
  round:   [".ii.", "iwpi", "ippi", ".li."],
  big:     [".ii.", "wwpi", "wppi", ".li."],
  sparkly: [".wi.", "wwwi", "iwpi", ".ii."],
  wide:    [".wi.", "wwpi", "wwpi", ".wi."],
  sleepy:  ["....", "dddd", ".ip.", "...."],
  happy:   [".cc.", "c..c", "....", "...."],
  closed:  ["....", "c..c", ".cc.", "...."],
};

// One eye, seen from the side. (x, y) = its top-left fine pixel. rim = a ring color for dark coats.
function drawPetEye(p, x, y, style, color, small, rim) {
  const stamp = (small ? PET_EYE_STAMPS_SMALL : PET_EYE_STAMPS)[style] || PET_EYE_STAMPS.round;
  const colors = {
    i: color, p: shade(color, -0.6), w: "#ffffff", l: shade(color, 0.4),
    d: shade(color, -0.55), c: shade(color, -0.35), b: "rgba(240, 120, 140, 0.45)",
  };
  const open = (ch) => "ipwl".includes(ch);
  // The light ring first (only around the open parts of the eye)
  if (rim) {
    stamp.forEach((row, dy) => [...row].forEach((ch, dx) => {
      if (!open(ch)) return;
      for (const [nx, ny] of [[dx - 1, dy], [dx + 1, dy], [dx, dy - 1], [dx, dy + 1]]) {
        if (!open((stamp[ny] || "")[nx] || ".")) p.px(x + nx, y + ny, rim);
      }
    }));
  }
  stamp.forEach((row, dy) => [...row].forEach((ch, dx) => { if (ch !== ".") p.px(x + dx, y + dy, colors[ch]); }));
  // Sparkly eyes: a little twinkle next to the eye too
  if (style === "sparkly" && !small) {
    p.px(x + 8, y - 1, "#fff3b0");
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.px(x + 8 + ox, y - 1 + oy, "rgba(255, 236, 150, 0.7)");
  }
}

// WALK CYCLE (graphics pass G4): dogs and cats move their legs while walking.
// petStep says which frame is being drawn: 0 = standing, 1 = legs apart, 2 = legs together.
// Each list = the x of the 4 legs (back-outer, back-inner, front-inner, front-outer).
// petPose (pet art pass): "" = normal, "wag" = the tail (or wing) in its other spot.
let petStep = 0;
let petPose = "";
const DOG_LEGS = [[6, 9, 15, 18], [5, 10, 14, 19], [7, 8, 16, 17]];
const CAT_LEGS = [[5, 8, 12, 15], [4, 9, 11, 16], [6, 7, 13, 14]];

// Each species: its picture size (world pixels), how to draw the body, where the eye goes
// and the middle of its body (for the close-ups in the Pets app). Bodies face RIGHT.
// "after" draws small details in FINE pixels (f), after the outline.
const PET_SPRITES = {
  dog: {
    w: 28, h: 20, eye: [22, 4], body: [11, 10],
    draw(p, b) {
      if (petPose === "wag") {                 // the tail, wagging to the back
        b.rect(0, 4, 3, 2, "point");
        b.rect(2, 6, 3, 2, "point");
      } else {                                 // the tail, up
        b.rect(1, 3, 2, 4, "point");
        b.rect(2, 6, 3, 2, "point");
      }
      const [l1, l2, l3, l4] = DOG_LEGS[petStep];   // legs (they move when walking)
      const lift = petStep ? 1 : 0;            // walking: the inner legs are lifted a little
      b.rect(l1, 13, 3, 6);
      b.rect(l2, 14, 2, 5 - lift);
      b.rect(l3, 14, 2, 5 - lift);
      b.rect(l4, 13, 3, 6);
      b.ellipse(12, 11, 8, 5);                 // the body
      b.ellipse(12, 14, 6, 2, "belly");
      for (const x of [l1, l4]) b.rect(x, 18, 3, 1, "point");             // paws
      for (const x of [l2, l3]) b.rect(x, 18 - lift, 2, 1, "point");
      b.ellipse(21, 7, 5, 5);                  // the head
      b.rect(24, 7, 4, 4, "belly");            // the snout
      b.rect(17, 3, 3, 7, "point");            // a floppy ear
    },
    after(f) {
      f.rect(40, 7, 1, 13, "rgba(0, 0, 0, 0.2)");     // the ear's shadow on the head
      f.rect(34, 20, 6, 1, "rgba(0, 0, 0, 0.2)");
      f.rect(53, 13, 3, 4, "#2b2b2b");                // nose, with a shine
      f.px(53, 13, "#6a6a7a");
      f.px(50, 20, "#5a2a2a");                        // a little smile
      f.rect(51, 21, 2, 1, "#5a2a2a");
      f.px(53, 20, "#5a2a2a");
      f.rect(46, 17, 2, 1, "rgba(240, 120, 140, 0.4)");   // a pink cheek
    },
  },
  cat: {
    w: 24, h: 18, eye: [19, 5], body: [9, 11],
    draw(p, b) {
      if (petPose === "wag") {                 // the tail, flicking
        b.rect(0, 1, 2, 5, "point");
        b.rect(1, 5, 2, 5, "point");
      } else {                                 // the tail, curled up
        b.rect(1, 2, 2, 8, "point");
      }
      b.rect(2, 9, 3, 2, "point");
      const [l1, l2, l3, l4] = CAT_LEGS[petStep];   // legs (they move when walking)
      const lift = petStep ? 1 : 0;
      b.rect(l1, 12, 2, 5);
      b.rect(l2, 13, 2, 4 - lift);
      b.rect(l3, 13, 2, 4 - lift);
      b.rect(l4, 12, 2, 5);
      b.ellipse(10, 11, 7, 4);                 // the body
      b.ellipse(10, 13, 5, 2, "belly");
      for (const x of [l1, l4]) b.rect(x, 16, 2, 1, "point");             // paws
      for (const x of [l2, l3]) b.rect(x, 16 - lift, 2, 1, "point");
      b.ellipse(18, 7, 5, 4);                  // the head
      b.rect(15, 1, 2, 3, "point");            // ears
      b.rect(16, 0, 1, 1, "point");
      b.rect(19, 1, 2, 3, "point");
      b.rect(20, 0, 1, 1, "point");
      b.rect(20, 8, 3, 2, "belly");            // muzzle
    },
    after(f) {
      f.rect(31, 3, 2, 4, "rgba(240, 140, 160, 0.6)");   // pink inside the ears
      f.rect(39, 3, 2, 4, "rgba(240, 140, 160, 0.6)");
      f.rect(44, 16, 2, 2, "#e88a9a");                // pink nose
      f.px(44, 18, "#7a4a4a");                        // the mouth
      f.px(43, 19, "#7a4a4a");
      f.px(45, 19, "#7a4a4a");
      f.rect(45, 17, 3, 1, "rgba(255, 255, 255, 0.75)");   // whiskers
      f.rect(45, 19, 3, 1, "rgba(255, 255, 255, 0.6)");
    },
  },
  fish: {
    w: 14, h: 9, eye: [9, 3], body: [7, 4],
    draw(p, b) {
      if (petPose === "wag") {                 // the tail fin, swishing
        b.rect(0, 2, 1, 5, "point");
        b.rect(1, 1, 1, 7, "point");
      } else {
        b.rect(0, 1, 1, 7, "point");           // the tail fin
        b.rect(1, 2, 1, 5, "point");
      }
      b.rect(2, 3, 1, 3, "point");
      b.ellipse(8, 4, 5, 3);                   // the body
      b.ellipse(8, 6, 3, 1, "belly");
      b.rect(6, 0, 4, 1, "point");             // the top fin
    },
    after(f) {
      f.rect(15, 5, 1, 8, "rgba(0, 0, 0, 0.18)");     // the gill
      f.rect(1, 4, 1, 10, "rgba(255, 255, 255, 0.3)");   // lines in the fin
      f.rect(26, 10, 2, 1, shade("#e88a9a", -0.2));  // mouth
    },
  },
  parrot: {
    w: 16, h: 22, eye: [9, 3], body: [8, 12],
    draw(p, b) {
      b.rect(4, 15, 4, 7, "point");            // the long tail
      b.ellipse(8, 11, 5, 6);                  // the body
      b.ellipse(9, 13, 3, 4, "belly");
      b.ellipse(6, petPose === "wag" ? 9 : 11, 3, 5, "wing");   // a wing (up when it flaps)
      b.ellipse(9, 5, 4, 4);                   // the head
    },
    after(f) {
      f.rect(24, 8, 5, 3, "#e8dcc0");                 // the hooked beak
      f.rect(25, 8, 2, 1, "#f6eedc");
      f.rect(27, 11, 3, 3, "#b8ac90");
      f.px(28, 14, "#9a8e74");
      f.rect(24, 11, 3, 2, "#a89c80");
      f.px(25, 9, "#7a6e5a");                         // nostril
      f.rect(12, 34, 4, 2, "#7a6a5a");                // feet with toes
      f.rect(20, 34, 4, 2, "#7a6a5a");
      f.px(11, 35, "#7a6a5a");
      f.px(24, 35, "#7a6a5a");
    },
  },
  bird: {
    w: 13, h: 11, eye: [9, 2], body: [5, 6],
    small: true,
    draw(p, b) {
      b.rect(0, petPose === "wag" ? 4 : 5, 3, 2, "point");   // the tail (flicks up)
      b.ellipse(5, 6, 4, 3);                   // the body
      b.ellipse(6, 8, 3, 1, "belly");
      b.ellipse(4, petPose === "wag" ? 5 : 6, 2, 2, "wing");   // a wing
      b.ellipse(8, 3, 3, 3);                   // the head
    },
    after(f) {
      f.rect(22, 6, 4, 2, "#f2a024");                 // the beak
      f.rect(22, 8, 3, 1, "#d9861a");
      f.rect(10, 20, 1, 2, "#8a6a4a");                // legs
      f.rect(14, 20, 1, 2, "#8a6a4a");
      f.px(11, 21, "#8a6a4a");
      f.px(15, 21, "#8a6a4a");
    },
  },
};

// The picture of one pet: { species, coat, eyes, eyeColor }.
// "coat" is a coat object from getPetCoats() (game-rules.js).
// step = the walk frame (0 standing, 1 and 2 walking: only dogs and cats have legs to move)
// pose = "" normal, "wag" tail wagging (or wing up), "blink" eyes closed
// The picture is PET_FINE times bigger than the sprite's w × h (double detail).
function petPicture(species, coat, eyes = "round", eyeColor = "#1d1d2b", step = 0, pose = "") {
  const sprite = PET_SPRITES[species];
  if (species !== "dog" && species !== "cat") step = 0;
  const key = ["pet2", species, coat.id, eyes, eyeColor, step, pose].join("|");
  const k = PET_FINE;
  return cachedPicture(key, sprite.w * k, sprite.h * k, (p) => {
    petStep = step;
    petPose = pose === "wag" ? "wag" : "";
    try { sprite.draw(p, coatBrush(p, coat, k)); } finally { petStep = 0; petPose = ""; }
    p.outline(-0.55);
    sprite.after(p);
    const rim = isDarkColor(coat.colors[0]) ? shade(coat.colors[0], 0.45) : null;
    const style = pose === "blink" && eyes !== "happy" ? "closed" : eyes;
    // Bigger eyes sit one fine pixel up and left, so they stay centered on the old spot
    const wide = !sprite.small && (PET_EYE_STAMPS[style] || [""])[0].length > 4;
    drawPetEye(p, sprite.eye[0] * k - (wide ? 1 : 0), sprite.eye[1] * k - (wide ? 1 : 0), style, eyeColor, sprite.small, rim);
  });
}

// A round fishbowl for fish at home (the fish swims in front of the water)
const FISHBOWL = { w: 30, h: 28 };
function fishbowlPicture() {
  return cachedPicture("fishbowl", FISHBOWL.w, FISHBOWL.h, (p) => {
    p.ellipse(15, 15, 14, 12, "#cfe9f5");      // the glass
    p.ellipse(15, 17, 13, 9, "#7cc4e4");       // the water
    p.rect(3, 9, 24, 2, "#a8daf0");            // the water's surface
    p.ellipse(15, 24, 10, 3, "#d9c08a");       // gravel
    for (let x = 7; x < 24; x += 3) p.px(x, 24 + (x % 2), "#b89a62");
    p.rect(19, 15, 1, 8, "#3fae4a");           // a water plant
    p.rect(20, 18, 1, 5, "#5fc86a");
    p.rect(6, 2, 18, 2, "#e4f4fa");            // the rim
    p.outline(-0.35);
    p.rect(7, 12, 1, 6, "#ffffff");            // a shine on the glass
  });
}

// ---------------------------------------------------------
// The inside of the Adoption Center (the "shelter" scene)
// Five pens on the back wall, one per species (left to right).
// ---------------------------------------------------------
const SHELTER_PEN = { x0: 22, y: 64, w: 108, h: 196, step: 122 };

// The box of pen number i (world pixels): used for drawing AND for clicks
function shelterPenBox(i) {
  return { x: SHELTER_PEN.x0 + i * SHELTER_PEN.step, y: SHELTER_PEN.y, w: SHELTER_PEN.w, h: SHELTER_PEN.h };
}

// The Adoption Center inside (art pass 4, 2026-12-18: it was flat colored boxes next to detailed pets).
// A cozy room: warm walls with a paw pattern and wood paneling, a plank floor, a braided rug,
// a front desk with a bell, plants and toys. Each pen is a little home for its species: a dog nook,
// a cat corner with a cat tree, a real aquarium, a leafy parrot perch, a bird cage with a swing.
// (The perches stay at the same heights: the birds sit on them, pets.js.)
function drawShelterPicture() {
  return cachedPicture("shelter-inside2", WORLD.width, WORLD.height, (p) => {
    cbWall(p, 0, 0, 640, 236, "#f6e3c2", "stucco", 2);                        // the wall (sprites-city-buildings.js)
    for (let y = 8; y < 196; y += 26) for (let x = 6 + ((y / 26) % 2) * 13; x < 640; x += 26) {   // a soft paw pattern
      p.ellipse(x, y + 3, 2, 2, "#efd6ae"); for (const [dx, dy] of [[-3, -1], [-1, -3], [1, -3], [3, -1]]) p.px(x + dx, y + dy, "#efd6ae");
    }
    cbWall(p, 0, 196, 640, 40, "#b98a5a", "siding", 4);                       // wood paneling
    for (let x = 0; x < 640; x += 32) p.rect(x, 196, 1, 40, "#8a5f3a");
    p.rect(0, 194, 640, 3, "#d6a874"); p.rect(0, 232, 640, 4, "#7d5532");
    const tones = ["#c08a55", "#cf9862", "#d9a26a", "#e2ad78"];               // the plank floor
    p.field(0, 236, 640, 164, (x, y) => {
      const row = Math.floor((y - 236) / 14), shift = (row % 3) * 37;
      if ((y - 236) % 14 === 0 || (x + shift) % 96 === 0) return "#a8743f";
      const plank = Math.floor((x + shift) / 96) + row * 7;
      let t = 1 + Math.floor(hash(plank * 3.7) * 2.6);
      if (hash(x * 0.37 + y * 5.1) > 0.93) t -= 1;                           // grain
      return tones[Math.max(0, Math.min(3, t))];
    });
    p.rect(0, 236, 640, 3, "rgba(60, 30, 10, 0.25)");
    for (const [rx, ry, colors] of [[320, 372, ["#e9c46a", "#f4a261", "#e76f51", "#f4d58d"]]]) {   // a braided rug
      colors.forEach((c, k) => p.ellipse(rx, ry, 84 - k * 16, 26 - k * 5, c));
      for (let a = 0; a < 40; a++) p.px(rx + Math.round(Math.cos(a / 40 * Math.PI * 2) * 76), ry + Math.round(Math.sin(a / 40 * Math.PI * 2) * 23), "#c98a3a");
    }

    const insides = { dog: "#cfe8b8", cat: "#f4c6c6", fish: "#7cc4e4", parrot: "#bfe3d0", bird: "#d6dcf5" };
    Object.keys(RULES.pets.species).forEach((species, i) => {
      const b = shelterPenBox(i), inside = insides[species] || "#e8e0d0", floorY = b.y + b.h - 40;
      p.rect(b.x + 4, b.y + b.h, b.w + 4, 6, "rgba(60, 30, 10, 0.22)");      // its shadow on the floor
      if (species === "fish") {                                               // AN AQUARIUM
        for (let y = b.y; y < b.y + b.h; y++) p.rect(b.x, y, b.w, 1, mixColor("#9fdcf4", "#3f88c5", (y - b.y) / b.h));
        p.field(b.x, b.y + b.h - 40, b.w, 40, (x, y) => (hash(x * 2.1 + y * 3.3) > 0.8 ? "#d9c08a" : hash(x + y * 7) > 0.9 ? "#b89a6a" : "#ead3a0"));   // sand
        for (const [px, c] of [[12, "#9aa1ac"], [40, "#c99a62"], [80, "#8d99ae"]]) p.ellipse(b.x + px, b.y + b.h - 34, 5, 3, c);
        for (let k = 0; k < 5; k++) {                                         // seaweed
          const sx = b.x + 8 + k * 22, h = 34 + Math.floor(hash(k + i) * 30);
          for (let y = 0; y < h; y++) p.rect(sx + Math.round(Math.sin(y / 5 + k) * 2), b.y + b.h - 38 - y, 2, 1, y % 6 < 3 ? "#3fae4a" : "#2f8f3a");
        }
        const cx = b.x + b.w - 30;                                            // a little castle
        p.rect(cx, b.y + b.h - 58, 20, 22, "#c9a26f"); p.rect(cx + 7, b.y + b.h - 50, 6, 14, "#5c3d24");
        for (let k = 0; k < 20; k += 6) p.rect(cx + k, b.y + b.h - 62, 3, 4, "#c9a26f");
        for (let k = 0; k < 10; k++) p.ellipse(b.x + 20 + (k % 2) * 4, b.y + b.h - 50 - k * 12, 2, 2, "#d8f1ff");   // bubbles
        for (let y = 0; y < b.h - 40; y++) if (y % 40 < 22) p.px(b.x + 8 + Math.round(y * 0.3), b.y + y, "rgba(255, 255, 255, 0.35)");   // the glass shine
        p.rect(b.x, b.y, b.w, 6, "#e6f6fd");
      } else {
        cbWall(p, b.x, b.y, b.w, b.h - 40, inside, species === "dog" ? "siding" : "stucco", i);
        p.rect(b.x, b.y, b.w, 6, "rgba(40, 20, 10, 0.2)");
        p.field(b.x, floorY, b.w, 40, (x, y) => (hash(x * 3.1 + y * 1.7) > 0.85 ? shade(inside, -0.25) : (y - floorY) % 8 === 0 ? shade(inside, -0.2) : shade(inside, -0.12)));
      }
      if (species === "dog") {                                                // a dog nook: a bone picture, a bed, a bowl, a rope toy
        cbBoard(p, b.x + 34, b.y + 30, 40, 28, "#fff4dc", "#8a5a33");
        p.rect(b.x + 44, b.y + 42, 20, 4, "#e8dcc4"); for (const [dx, dy] of [[42, 40], [42, 45], [63, 40], [63, 45]]) p.ellipse(b.x + dx, b.y + dy, 3, 2, "#e8dcc4");
        p.ellipse(b.x + 54, b.y + b.h - 18, 34, 10, "#a04a32"); p.ellipse(b.x + 54, b.y + b.h - 19, 28, 7, "#c0604a"); p.ellipse(b.x + 50, b.y + b.h - 20, 14, 3, "#d97a62");
        p.ellipse(b.x + 92, b.y + b.h - 10, 7, 3, "#5fa8d3"); p.ellipse(b.x + 92, b.y + b.h - 11, 5, 2, "#c98a4a");
        p.rect(b.x + 6, b.y + b.h - 10, 12, 3, "#e9c46a"); p.ellipse(b.x + 6, b.y + b.h - 9, 2, 2, "#e63946"); p.ellipse(b.x + 18, b.y + b.h - 9, 2, 2, "#e63946");
      } else if (species === "cat") {                                         // a cat corner: a window, a cat tree, a yarn ball
        cbWindow(p, b.x + 40, b.y + 24, 30, 26, { frame: "#ffffff", curtain: "#f4a0c0" });
        const tx = b.x + 10;
        p.rect(tx + 6, b.y + 70, 6, b.h - 110, "#d6b98c"); for (let y = b.y + 72; y < floorY; y += 3) p.rect(tx + 6, y, 6, 1, "#b8986a");   // rope post
        for (const [py, pw] of [[b.y + 66, 22], [b.y + 110, 18]]) { p.rect(tx, py, pw, 6, "#9b5de5"); p.rect(tx, py, pw, 2, "#b98af0"); }
        p.ellipse(b.x + 54, b.y + b.h - 18, 30, 8, "#7b3fc4"); p.ellipse(b.x + 54, b.y + b.h - 19, 25, 6, "#9b5de5");
        p.ellipse(b.x + 90, b.y + b.h - 10, 5, 5, "#ff8fab"); p.px(b.x + 88, b.y + b.h - 13, "#ffc2d1");
        for (let k = 0; k < 10; k++) p.px(b.x + 95 + k, b.y + b.h - 8 + Math.round(Math.sin(k) * 1), "#ff8fab");
      } else if (species === "parrot") {                                       // leafy plants and branch perches
        for (const [lx, side] of [[b.x + 5, 1], [b.x + b.w - 6, -1]]) {          // a vine down each side
          for (let y = b.y + 8; y < b.y + b.h - 44; y++) p.px(lx + Math.round(Math.sin(y / 9) * 2), y, "#3f6b2a");
          for (let k = 0; k < 14; k++) {
            const ly = b.y + 14 + k * 10, lx2 = lx + Math.round(Math.sin(ly / 9) * 2) + (k % 2 ? side * 4 : -side * 1);
            for (let j = 0; j < 5; j++) p.rect(lx2 + side * j, ly - Math.round(Math.sin(j / 4 * Math.PI) * 2), 1, 2 + (j > 0 && j < 4 ? 1 : 0), k % 3 ? "#4f9a4a" : "#3f8a3a");
            p.px(lx2 + side, ly, "#8fd88a");
          }
        }
      } else if (species === "bird") {                                        // a cage with thin bars, a ring swing and a nest
        p.ellipse(b.x + 30, b.y + b.h - 44, 12, 5, "#8a5a33"); p.ellipse(b.x + 30, b.y + b.h - 46, 9, 3, "#c99a62");
        p.ellipse(b.x + 82, b.y + 36, 8, 10, "#9aa1ac"); p.ellipse(b.x + 82, b.y + 36, 7, 9, inside); p.rect(b.x + 82, b.y, 1, 26, "#9aa1ac");
      }
      if (species === "parrot" || species === "bird") {                       // perches (same heights as before)
        for (const py of [b.y + 70, b.y + 120]) {
          p.rect(b.x + 10, py, b.w - 20, 4, "#8a5a33"); p.rect(b.x + 10, py, b.w - 20, 1, "#b07a45");
          for (let x = b.x + 14; x < b.x + b.w - 10; x += 13) p.px(x, py + 2, "#6b4226");
          p.ellipse(b.x + b.w - 24, py - 1, 5, 2, "#e8dcc4"); for (let k = 0; k < 4; k++) p.px(b.x + b.w - 27 + k * 2, py - 2, "#c9a26f");   // seeds
        }
      }
      if (species === "bird") for (let x = b.x + 6; x < b.x + b.w; x += 8) { p.rect(x, b.y, 1, b.h - 40, "#c8c8d0"); p.px(x, b.y + 6, "#e6e6ec"); }
      p.rect(b.x, b.y + b.h - 12, b.w, 12, "#fbf8f2");                        // a low picket gate
      for (let x = b.x + 4; x < b.x + b.w; x += 8) { p.rect(x, b.y + b.h - 24, 4, 14, "#fbf8f2"); p.px(x + 1, b.y + b.h - 25, "#fbf8f2"); p.rect(x + 3, b.y + b.h - 24, 1, 14, "#d8d2c6"); }
      p.rect(b.x, b.y + b.h - 12, b.w, 1, "#ffffff"); p.rect(b.x, b.y + b.h - 2, b.w, 2, "#d8d2c6");
      p.rect(b.x + b.w / 2 - 2, b.y + b.h - 9, 4, 3, "#c9a26f");               // the latch
      p.rect(b.x - 5, b.y - 4, 5, b.h + 4, "#9c5a3c"); p.rect(b.x - 5, b.y - 4, 2, b.h + 4, "#b8764f");   // the wooden frame
      p.rect(b.x + b.w, b.y - 4, 5, b.h + 4, "#9c5a3c"); p.rect(b.x + b.w + 3, b.y - 4, 2, b.h + 4, "#7d4029");
      p.rect(b.x - 5, b.y - 6, b.w + 10, 6, "#b8764f"); p.rect(b.x - 5, b.y - 6, b.w + 10, 1, "#d6946a");
      cbBoard(p, b.x - 4, b.y - 30, b.w + 8, 24, "#c0604a", "#8a3f2a");         // the sign board (its name is text on top)
      p.rect(b.x + 6, b.y - 6, 2, 2, "#6b6b75"); p.rect(b.x + b.w - 8, b.y - 6, 2, 2, "#6b6b75");
    });

    // The room's things: a front desk with a bell, plants, a toy basket, a bulletin board of adopted pets
    p.ellipse(560, 384, 52, 5, "rgba(60, 30, 10, 0.25)");
    cbWall(p, 506, 318, 108, 62, "#a8723f", "siding", 9); p.rect(500, 312, 120, 7, "#7d5532"); p.rect(500, 312, 120, 2, "#b07a45");
    p.rect(540, 326, 40, 20, "#fff4dc"); p.ellipse(556, 332, 4, 3, "#c0604a"); for (const [dx, dy] of [[-5, -3], [-2, -6], [2, -6], [5, -3]]) p.rect(556 + dx - 1, 332 + dy, 2, 2, "#c0604a");
    p.ellipse(596, 310, 6, 3, "#e2a62f"); p.ellipse(596, 308, 4, 3, "#f2c14e"); p.px(596, 304, "#e2a62f");   // the bell
    p.rect(520, 300, 14, 12, "#5fa8d3"); p.rect(520, 300, 14, 2, "#9fd4f0");                                // a mug of pens
    for (const [px, py] of [[16, 306], [486, 310]]) {                          // potted plants
      p.ellipse(px + 8, py + 30, 12, 3, "rgba(60, 30, 10, 0.25)");
      p.rect(px, py + 14, 16, 16, "#c0604a"); p.rect(px - 2, py + 12, 20, 4, "#d97a62");
      drawBush(p, px + 8, py + 14, 10, "summer", px);
    }
    p.ellipse(90, 384, 28, 4, "rgba(60, 30, 10, 0.25)");                      // a toy basket
    for (let y = 356; y < 382; y++) p.rect(66 + Math.floor((y - 356) / 8), y, 48 - Math.floor((y - 356) / 4), 1, y % 3 === 0 ? "#a0703f" : "#c99a5c");
    p.ellipse(78, 354, 6, 6, "#e63946"); p.ellipse(96, 352, 5, 5, "#52b788"); p.rect(84, 346, 4, 10, "#ffd93d"); p.ellipse(104, 356, 4, 4, "#5fa8d3");
    p.ellipse(214, 388, 24, 4, "rgba(60, 30, 10, 0.2)");                      // a water bowl and a ball on the floor
    p.ellipse(204, 384, 9, 4, "#3d7be0"); p.ellipse(204, 383, 7, 2, "#9fd4f0");
    p.ellipse(232, 386, 4, 4, "#ffd93d"); p.px(231, 384, "#fff3b0");
  });
}
