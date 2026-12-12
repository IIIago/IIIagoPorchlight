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
//   stripes  -> slanted stripes in the second color
//   spots    -> little spots in the second color
//   patches  -> big patches in the second (and third) color
//   sparkle  -> legendary: tiny sparkles all over
// =========================================================

// The parts of a body the brush knows about
//   "body"  -> the main fur / feathers / scales
//   "belly" -> belly, chest, muzzle
//   "point" -> ears, tail, paws, fins
//   "wing"  -> a wing (a bit darker so it shows)
function coatColor(coat, x, y, part) {
  const [main, second = shade(main, 0.35), third] = coat.colors;
  const lighter = shade(main, 0.25);
  const pattern = coat.pattern;

  if (part === "wing") return shade(coatColor(coat, x, y, "point"), -0.15);
  if (pattern === "belly") return part === "belly" ? second : main;
  if (pattern === "points") return part === "point" ? second : part === "belly" ? lighter : main;
  if (part === "belly") return lighter;   // every other pattern: a lighter belly

  if (pattern === "stripes") return (x + Math.floor(y / 3)) % 4 === 0 ? second : main;
  if (pattern === "spots") {
    // the picture is split in 3 × 3 squares; some squares get a 2 × 2 spot
    const spotted = hash(Math.floor(x / 3) * 7.1 + Math.floor(y / 3) * 13.7) > 0.66;
    return spotted && x % 3 !== 2 && y % 3 !== 2 ? second : main;
  }
  if (pattern === "patches") {
    const h = hash(Math.floor(x / 6) * 3.3 + Math.floor((y + (x >> 3)) / 5) * 9.1);
    if (part === "point" || h > 0.55) return second;
    if (third && h < 0.22) return third;
    return main;
  }
  if (pattern === "sparkle") {
    if (hash(x * 3.7 + y * 11.3) > 0.9) return second;
    return y % 6 < 2 ? shade(main, 0.12) : main;   // soft shiny bands
  }
  return main;   // plain
}

// A brush that paints shapes with the coat's colors, pixel by pixel.
// The bottom of round shapes is a bit darker, so bodies look round.
function coatBrush(p, coat) {
  return {
    rect(x, y, w, h, part = "body") {
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) p.px(xx, yy, coatColor(coat, xx, yy, part));
      }
    },
    ellipse(cx, cy, rx, ry, part = "body") {
      for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
        for (let xx = cx - half; xx < cx + half; xx++) {
          const color = coatColor(coat, xx, cy + dy, part);
          p.px(xx, cy + dy, dy > ry * 0.5 ? shade(color, -0.12) : color);
        }
      }
    },
  };
}

// One eye, seen from the side. (x, y) = its top-left pixel.
// "small" = for the little bird: big eyes are drawn smaller.
function drawPetEye(p, x, y, style, color, small) {
  const white = "#ffffff";
  if (style === "big" && !small) {
    p.rect(x, y, 3, 3, color);
    p.px(x, y, white);
    p.px(x + 2, y + 2, shade(color, 0.45));
  } else if (style === "sleepy") {
    p.rect(x, y + 1, 2, 1, color);
    p.rect(x, y, 2, 1, shade(color, -0.5));   // the eyelid
  } else if (style === "happy") {             // ^ shape
    p.px(x, y + 1, color);
    p.px(x + 1, y, color);
    if (!small) p.px(x + 2, y + 1, color);
  } else if (style === "sparkly") {
    p.rect(x, y, 2, small ? 2 : 3, color);
    p.px(x, y, white);
    if (!small) p.px(x + 1, y + 2, white);
  } else if (style === "wide" && !small) {    // white around a looking-forward pupil
    p.rect(x, y, 3, 2, white);
    p.rect(x + 2, y, 1, 2, color);
  } else {                                    // round (and the small versions)
    p.rect(x, y, 2, 2, color);
    p.px(x, y, white);
  }
}

// WALK CYCLE (graphics pass G4): dogs and cats move their legs while walking.
// petStep says which frame is being drawn: 0 = standing, 1 = legs apart, 2 = legs together.
// Each list = the x of the 4 legs (back-outer, back-inner, front-inner, front-outer).
let petStep = 0;
const DOG_LEGS = [[6, 9, 15, 18], [5, 10, 14, 19], [7, 8, 16, 17]];
const CAT_LEGS = [[5, 8, 12, 15], [4, 9, 11, 16], [6, 7, 13, 14]];

// Each species: its picture size (world pixels), how to draw the body,
// and where the eye goes. Bodies face RIGHT.
const PET_SPRITES = {
  dog: {
    w: 28, h: 20, eye: [22, 4],
    draw(p, b) {
      b.rect(1, 3, 2, 4, "point");             // the tail, up
      b.rect(2, 6, 3, 2, "point");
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
    after(p) {
      p.rect(27, 7, 1, 2, "#2b2b2b");          // nose
      p.px(25, 10, "#7a3a3a");                 // mouth
    },
  },
  cat: {
    w: 24, h: 18, eye: [19, 5],
    draw(p, b) {
      b.rect(1, 2, 2, 8, "point");             // the tail, curled up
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
    after(p) {
      p.px(22, 8, "#e88a9a");                  // pink nose
      p.px(23, 9, "#d8d0c0");                  // a whisker
    },
  },
  fish: {
    w: 14, h: 9, eye: [9, 3],
    draw(p, b) {
      b.rect(0, 1, 1, 7, "point");             // the tail fin
      b.rect(1, 2, 1, 5, "point");
      b.rect(2, 3, 1, 3, "point");
      b.ellipse(8, 4, 5, 3);                   // the body
      b.ellipse(8, 6, 3, 1, "belly");
      b.rect(6, 0, 4, 1, "point");             // the top fin
    },
    after(p) {
      p.px(13, 5, shade("#e88a9a", -0.2));     // mouth
    },
  },
  parrot: {
    w: 16, h: 22, eye: [9, 3],
    draw(p, b) {
      b.rect(4, 15, 4, 7, "point");            // the long tail
      b.ellipse(8, 11, 5, 6);                  // the body
      b.ellipse(9, 13, 3, 4, "belly");
      b.ellipse(6, 11, 3, 5, "wing");          // a wing
      b.ellipse(9, 5, 4, 4);                   // the head
    },
    after(p) {
      p.rect(12, 4, 3, 2, "#e8dcc0");          // the hooked beak
      p.rect(13, 6, 2, 1, "#b8ac90");
      p.px(14, 7, "#b8ac90");
      p.rect(6, 17, 2, 1, "#7a6a5a");          // feet
      p.rect(10, 17, 2, 1, "#7a6a5a");
    },
  },
  bird: {
    w: 13, h: 11, eye: [9, 2],
    small: true,
    draw(p, b) {
      b.rect(0, 5, 3, 2, "point");             // the tail
      b.ellipse(5, 6, 4, 3);                   // the body
      b.ellipse(6, 8, 3, 1, "belly");
      b.ellipse(4, 6, 2, 2, "wing");           // a wing
      b.ellipse(8, 3, 3, 3);                   // the head
    },
    after(p) {
      p.rect(11, 3, 2, 1, "#f2a024");          // the beak
      p.px(11, 4, "#d9861a");
      p.px(5, 10, "#8a6a4a");                  // legs
      p.px(7, 10, "#8a6a4a");
    },
  },
};

// The picture of one pet: { species, coat, eyes, eyeColor }.
// "coat" is a coat object from getPetCoats() (game-rules.js).
// step = the walk frame (0 standing, 1 and 2 walking: only dogs and cats have legs to move)
function petPicture(species, coat, eyes = "round", eyeColor = "#1d1d2b", step = 0) {
  const sprite = PET_SPRITES[species];
  if (species !== "dog" && species !== "cat") step = 0;
  const key = ["pet", species, coat.id, eyes, eyeColor, step].join("|");
  return cachedPicture(key, sprite.w, sprite.h, (p) => {
    petStep = step;
    try { sprite.draw(p, coatBrush(p, coat)); } finally { petStep = 0; }
    p.outline();
    sprite.after(p);
    drawPetEye(p, sprite.eye[0], sprite.eye[1], eyes, eyeColor, sprite.small);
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
