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

function drawShelterPicture() {
  return cachedPicture("shelter-inside", WORLD.width, WORLD.height, (p) => {
    // The wall and a wooden floor
    p.rect(0, 0, 640, 236, "#f6e3c2");
    for (let x = 0; x < 640; x += 16) p.rect(x, 0, 8, 236, "#f2dcb6");        // wallpaper stripes
    p.rect(0, 226, 640, 10, "#c98a5a");                                       // skirting board
    p.rect(0, 236, 640, 164, "#d9a26a");
    for (let y = 236; y < 400; y += 14) {
      p.rect(0, y, 640, 1, "#c08a55");
      for (let x = (y / 14) % 2 ? 0 : 40; x < 640; x += 80) p.rect(x, y, 1, 14, "#c08a55");
    }
    p.rect(250, 330, 140, 70, "#e9c46a");                                     // a welcome rug
    p.rect(256, 336, 128, 58, "#f4d58d");

    // The five pens: what's inside matches the species
    const insides = ["#cfe8b8", "#f4c6c6", "#7cc4e4", "#bfe3d0", "#d6dcf5"];
    Object.keys(RULES.pets.species).forEach((species, i) => {
      const box = shelterPenBox(i);
      p.rect(box.x - 4, box.y - 4, box.w + 8, box.h + 4, "#9c5a3c");         // wooden frame
      p.rect(box.x, box.y, box.w, box.h, insides[i]);
      p.rect(box.x, box.y + box.h - 40, box.w, 40, shade(insides[i], -0.12)); // the pen's floor
      if (species === "fish") {                                               // an aquarium
        for (let y = box.y + 20; y < box.y + box.h - 40; y += 24) p.rect(box.x + 6, y, box.w - 12, 2, "#a8daf0");
        for (let x = box.x + 10; x < box.x + box.w; x += 22) p.rect(x, box.y + box.h - 70, 2, 30, "#3fae4a");
      }
      if (species === "parrot" || species === "bird") {                       // perches
        p.rect(box.x + 10, box.y + 70, box.w - 20, 4, "#8a5a33");
        p.rect(box.x + 10, box.y + 120, box.w - 20, 4, "#8a5a33");
      }
      if (species === "bird") {                                               // cage bars
        for (let x = box.x + 6; x < box.x + box.w; x += 10) p.rect(x, box.y, 1, box.h - 40, "#c8c8d0");
      }
      if (species === "dog" || species === "cat") {                           // a cushion
        p.ellipse(box.x + box.w / 2, box.y + box.h - 18, 30, 8, species === "dog" ? "#c0604a" : "#9b5de5");
      }
      p.rect(box.x, box.y + box.h - 12, box.w, 12, "#f4f1ea");               // a low gate
      for (let x = box.x + 4; x < box.x + box.w; x += 8) p.rect(x, box.y + box.h - 22, 3, 12, "#f4f1ea");
      p.rect(box.x - 4, box.y - 30, box.w + 8, 24, "#c0604a");                // the sign board
      p.rect(box.x - 4, box.y - 30, box.w + 8, 3, "#d9785f");
    });
  });
}
