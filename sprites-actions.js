// =========================================================
// ACTION POSES (graphics pass G1, 2026-12-12)
// The character really DOES things now, instead of standing still with an
// emoji balloon over the head: it types at the computer, holds a book,
// tilts a watering can, strums a guitar, lifts dumbbells, flips burgers...
//
// Each pose is drawn on the same 32 × 48 picture as the body
// (sprites-character.js), with 2 frames that take turns (character.js),
// so it looks animated. A pose name with its frame looks like "water:1".
//
//   legs  -> "stand" or "sit" (the legs drawn by sprites-character.js),
//            or "kick" (drawn here)
//   arms(p, b, f)  -> draws the arms (instead of the normal hanging arms)
//                     and anything held in the hands. f = the frame (0 or 1)
//   front(p, b, f) -> drawn LAST, on top of the face (a mug at the mouth,
//                     a book in bed)
//
// Coordinates: x 0-31, y 0-47. The head is rows 3-20, the body 21-32,
// the legs 33-46. Looking "down" the arms hang at x 6-8 and 23-25;
// looking "side" (to the right) the near arm is at x 14-17.
// This file only DRAWS: it has no game rules.
// =========================================================

// The colors of an arm: the sleeve near the shoulder, skin (or sleeve) below
function armColors(b) {
  const { c, top } = b, long = ["long", "bell", "lantern"].includes(top.sleeves);
  const cloth = (top.sleeveTone ? top.sleeveTone(c) : top.tone ? top.tone(c) : c.S).m;   // (sprites-clothes.js: some sleeves have their own color)
  return { upper: top.sleeves ? cloth : c.skin, lower: long ? cloth : c.skin };
}

// A straight piece of arm from (x1, y1) to (x2, y2), "thick" pixels wide.
// Steps along the longer side, so slanted arms have no holes.
function armLine(p, x1, y1, x2, y2, thick, color) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x1 + ((x2 - x1) * i) / steps);
    const y = Math.round(y1 + ((y2 - y1) * i) / steps);
    p.rect(x, y, thick, thick, color);
  }
}

// A whole arm: shoulder -> elbow (sleeve) -> hand (skin). dim < 0 = the far arm.
function bentArm(p, b, shoulder, elbow, hand, dim = 0) {
  const col = armColors(b);
  armLine(p, shoulder[0], shoulder[1], elbow[0], elbow[1], 3, shade(col.upper, dim));
  armLine(p, elbow[0], elbow[1], hand[0], hand[1], 3, shade(col.lower, dim));
  roundRect(p, hand[0], hand[1], 3, 3, shade(b.c.skin, dim));   // the hand
}

// Little helpers for props
const PROP = {
  book: ["#b5523b", "#7a3326", "#f4efe1"],   // cover, spine, pages
  metal: ["#dfe5ea", "#9aa3ad", "#6d747b"],
  wood: ["#c99a5c", "#9a6233", "#6b4423"],
  can: ["#5fa8a0", "#3f7d76", "#9fd3cc"],
  mug: ["#f4f1ea", "#c9c3b5"],
  phone: ["#2b2d42", "#8ecae6"],
  water: "#7fc8f8",
};

// An open book held in front, w × h
function drawBook(p, x, y, w, h, flip) {
  const [cover, spine, pages] = PROP.book;
  p.rect(x, y, w, h, cover);
  p.rect(x + 1, y, w - 2, h - 1, pages);
  p.rect(x + Math.floor(w / 2), y, 1, h, spine);                  // the middle of the book
  for (let r = y + 2; r < y + h - 2; r += 2) {                     // lines of text
    p.rect(x + 2, r, Math.floor(w / 2) - 3, 1, "#b9b2a1");
    p.rect(x + Math.floor(w / 2) + 2, r, Math.floor(w / 2) - 3, 1, "#b9b2a1");
  }
  if (flip) p.rect(x + Math.floor(w / 2) + 1, y - 1, 3, 2, pages);  // a page turning
}

const ACTION_POSES = {
  // ---- Typing at the computer (also: piano, arcade): seen from behind, hands forward on the keys
  type: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [6, 26 + f], [9, 28 + f]);           // the hands go up and down, taking turns
      bentArm(p, b, [23, 22], [23, 27 - f], [20, 29 - f], -0.08);
    },
  },

  // ---- Reading a book, standing or sitting (chair, under a tree)
  read: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [7, 28], [11, 27]);
      bentArm(p, b, [23, 22], [23, 28], [19, 27], -0.08);
      drawBook(p, 10, 23, 12, 7, f === 1);
    },
  },
  sitRead: {
    legs: "sit",
    arms(p, b, f) { ACTION_POSES.read.arms(p, b, f); },
  },

  // ---- On the phone, sitting (sofa, bean bag, bench): the screen glows
  sitPhone: {
    legs: "sit",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [7, 28], [12, 27]);
      bentArm(p, b, [23, 22], [23, 28], [17, 27], -0.08);
      p.rect(13, 25, 6, 5, PROP.phone[0]);
      p.rect(14, 26, 4, 3, f ? shade(PROP.phone[1], 0.25) : PROP.phone[1]);   // the screen changes
    },
  },

  // ---- Just sitting back, hands on the knees
  sitRelax: {
    legs: "sit",
    arms(p, b) {
      bentArm(p, b, [6, 22], [6, 29], [9, 33]);
      bentArm(p, b, [23, 22], [23, 29], [20, 33], -0.08);
    },
  },

  // ---- Watering: side view, the can tilts and drops fall
  water: {
    legs: "stand",
    arms(p, b, f) {
      const [light, dark, shine] = PROP.can;
      bentArm(p, b, [14, 22], [15, 27], [20, 27]);
      const tilt = f;                                               // frame 1: tilted more
      p.rect(21, 25 + tilt, 7, 6, light);                           // the can's body
      p.rect(21, 30 + tilt, 7, 1, dark);
      p.rect(22, 26 + tilt, 2, 3, shine);
      p.rect(22, 23 + tilt, 5, 1, dark);                            // the handle on top
      p.px(21, 24 + tilt, dark); p.px(27, 24 + tilt, dark);
      armLine(p, 28, 27 + tilt, 30, 25 + tilt * 2, 1, dark);        // the spout
      // The water falling from the spout
      const drops = f ? [[31, 28], [30, 31], [31, 34]] : [[31, 27], [31, 30], [30, 33]];
      for (const [x, y] of drops) p.px(x, y, PROP.water);
    },
  },

  // ---- Coffee: facing you, the mug goes to the mouth, then down
  drink: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [6, 28], [7, 32]);                    // the other arm hangs
      if (f) bentArm(p, b, [23, 22], [22, 28], [19, 25], -0.08);  // frame 1: holding it at the chest
      else bentArm(p, b, [23, 22], [23, 26], [20, 20], -0.08);    // frame 0: drinking
    },
    front(p, b, f) {
      const [white, dark] = PROP.mug;
      const y = f ? 24 : 17;
      p.rect(15, y, 5, 5, white);
      p.rect(15, y + 4, 5, 1, dark);
      p.rect(20, y + 1, 1, 3, dark);                                // the handle
      p.rect(16, y, 3, 1, "#6b4423");                               // coffee inside
    },
  },

  // ---- Guitar: side view (the room flips it to face the guitar stand), the strumming hand moves
  guitar: {
    legs: "stand",
    arms(p, b, f) {
      const red = "#a4442a", rim = "#e9c46a", deep = "#4a2a17";
      armLine(p, 19, 29, 31, 22, 2, deep);                          // the neck
      p.rect(29, 20, 3, 3, "#6b4423");                              // the head of the guitar
      p.ellipse(16, 31, 6, 5, rim);                                 // the body: a light rim...
      p.ellipse(16, 31, 5, 4, red);                                 // ...a red top
      p.ellipse(16, 31, 2, 2, deep);                                // the sound hole
      p.rect(13, 30, 15, 1, "#f4efe1");                             // the strings
      bentArm(p, b, [17, 22], [22, 26], [25, 23]);                  // the hand on the neck
      bentArm(p, b, [13, 22], [11, 27], [13, 29 - f * 2], -0.1);    // strumming up and down
    },
  },

  // ---- Painting at the easel: side view, the brush goes up and down
  paint: {
    legs: "stand",
    arms(p, b, f) {
      const y = f ? 17 : 21;
      bentArm(p, b, [14, 22], [17, 25], [21, y]);
      armLine(p, 23, y, 28, y - 3, 1, PROP.wood[1]);                // the brush
      p.rect(28, y - 5, 2, 2, ["#e76f51", "#2a9d8f"][f]);          // paint on the tip
      // A little palette in the other hand
      p.ellipse(13, 30, 3, 2, "#e9c46a");
      p.px(12, 29, "#e76f51"); p.px(14, 30, "#2a9d8f"); p.px(13, 31, "#457b9d");
    },
  },

  // ---- Weights: facing you, the dumbbells go up and down
  lift: {
    legs: "stand",
    arms(p, b, f) {
      const handY = f ? 8 : 18;                                     // frame 1: arms up high
      bentArm(p, b, [6, 22], [4, f ? 15 : 22], [4, handY]);
      bentArm(p, b, [23, 22], [25, f ? 15 : 22], [25, handY], -0.08);
      const [light, mid, dark] = PROP.metal;
      for (const x of [2, 23]) {
        p.rect(x, handY + 1, 7, 1, mid);                            // the bar
        p.rect(x, handY - 1, 2, 5, dark); p.rect(x + 5, handY - 1, 2, 5, dark);   // the weights
        p.px(x, handY - 1, light); p.px(x + 5, handY - 1, light);
      }
    },
  },

  // ---- Yoga: sitting cross-legged; arms up high, then hands together at the chest
  yoga: {
    legs: "sit",
    arms(p, b, f) {
      if (f) {
        bentArm(p, b, [6, 22], [9, 27], [13, 24]);
        bentArm(p, b, [23, 22], [21, 27], [16, 24], -0.08);
      } else {
        bentArm(p, b, [6, 22], [4, 12], [12, 0]);
        bentArm(p, b, [23, 22], [25, 12], [17, 0], -0.08);
      }
    },
  },

  // ---- Grilling (and cooking): side view, the spatula flips
  grill: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [14, 22], [16, 27], [21, 26 - f]);
      const [light, mid] = PROP.metal;
      armLine(p, 23, 26 - f, 27, 25 - f * 2, 1, PROP.wood[2]);      // the handle
      p.rect(27, 22 - f * 2, 4, 3, mid);                            // the blade
      p.rect(27, 22 - f * 2, 4, 1, light);
    },
  },

  // ---- Raking leaves (or sweeping snow) in the yard (G4: neighbors at work), seen from the side.
  // Both hands on a long handle; the rake head scrapes the grass back and forth.
  rake: {
    legs: "stand",
    arms(p, b, f) {
      const reach = f ? 3 : 0;                                      // frame 1: pushed further
      armLine(p, 12, 18, 25 + reach, 45, 1, PROP.wood[1]);          // the long handle
      bentArm(p, b, [14, 22], [17, 26], [19 + reach, 28]);         // lower hand
      bentArm(p, b, [15, 22], [15, 24], [15 + reach, 23], -0.08);  // upper hand, near the chest
      const [, mid, dark] = PROP.metal;
      p.rect(23 + reach, 45, 6, 1, mid);                            // the rake head
      for (let x = 23 + reach; x < 29 + reach; x += 2) p.px(x, 46, dark);   // its teeth
    },
  },

  // ---- Waving hello (from the front): one arm up, the hand going left and right
  wave: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [6, 28], [7, 31]);
      bentArm(p, b, [24, 22], [28, 18], [27 + f * 2, 11], -0.08);
    },
  },

  // =========================================================
  // MORE FURNITURE ACTIONS (2026-12-12): every fun piece gets its own pose
  // =========================================================

  // ---- Drums: sitting behind the kit, the sticks hit in turns (the kit hides the legs)
  drums: {
    legs: "sit",
    arms(p, b, f) {
      const left = f ? 29 : 25, right = f ? 25 : 29;                // one hand up, one down
      bentArm(p, b, [6, 22], [4, 27], [6, left]);
      bentArm(p, b, [23, 22], [26, 27], [23, right], -0.08);
      armLine(p, 7, left + 2, 3, left + 7, 1, PROP.wood[0]);        // the sticks point at the drums
      armLine(p, 25, right + 2, 29, right + 7, 1, PROP.wood[0]);
    },
  },

  // ---- Running on the treadmill (side view): legs and arms pumping
  run: {
    legs: (f) => (f ? "walkA" : "stand"),
    arms(p, b, f) {
      if (f) bentArm(p, b, [14, 22], [12, 27], [15, 24]);           // arm back
      else bentArm(p, b, [14, 22], [17, 27], [20, 23]);             // arm forward
    },
  },

  // ---- Punching the bag (side view): guard up, then a straight punch with a red glove
  punch: {
    legs: "stand",
    arms(p, b, f) {
      const hand = f ? [27, 21] : [19, 20];
      if (f) bentArm(p, b, [14, 22], [20, 22], hand);
      else bentArm(p, b, [14, 22], [17, 27], hand);
      roundRect(p, hand[0] - 1, hand[1] - 1, 5, 5, "#d62828");      // the boxing glove
      p.rect(hand[0], hand[1] - 1, 3, 1, "#f07070");
    },
  },

  // ---- Pottery: sitting behind the wheel, both hands shaping a lump of clay
  pottery: {
    legs: "sit",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [8, 28], [11 + f, 30]);
      bentArm(p, b, [23, 22], [22, 28], [18 - f, 30], -0.08);
      p.rect(13, 30 - f, 6, 5 + f, "#b5764a");                      // the clay grows taller
      p.rect(14, 30 - f, 2, 4, "#cf946a");
    },
  },

  // ---- Warming the hands at the fireplace (from behind): hands held out to the fire
  warm: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [3, 26], [2, 22 - f]);
      bentArm(p, b, [23, 22], [27, 26], [27, 22 + f], -0.08);
    },
  },

  // ---- Eating at the table: the fork goes from the plate to the mouth (the table hides the legs)
  eat: {
    legs: "sit",
    arms(p, b) {
      bentArm(p, b, [6, 22], [6, 28], [10, 30]);                    // the other hand rests on the table
    },
    front(p, b, f) {
      const hand = f ? [20, 20] : [21, 28];                          // up to the mouth, down to the plate
      bentArm(p, b, [23, 22], [25, 26], hand, -0.18);
      armLine(p, hand[0] - 1, hand[1], hand[0] - 3, hand[1] - (f ? 2 : 4), 1, PROP.metal[1]);   // the fork
      if (!f) p.rect(hand[0] - 4, hand[1] - 5, 2, 2, "#e9c46a");    // a bite on the fork
    },
  },

  // ---- Chess: sitting, one hand on the knee, the other moves a piece on the board
  chess: {
    legs: "sit",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [6, 29], [9, 33]);
      const hand = f ? [18, 30] : [21, 28];
      bentArm(p, b, [23, 22], [25, 27], hand, -0.08);
      p.rect(hand[0], hand[1] - 4, 2, 4, "#2b2b2b");                // the chess piece
      p.rect(hand[0] - 1, hand[1] - 1, 4, 1, "#2b2b2b");
    },
  },

  // ---- Dancing: one arm points up to the sky, then the other (disco!)
  dance: {
    legs: "stand",
    arms(p, b, f) {
      if (f) {
        bentArm(p, b, [6, 22], [3, 16], [2, 9]);
        bentArm(p, b, [23, 22], [27, 27], [24, 29], -0.08);         // hand on the hip
      } else {
        bentArm(p, b, [6, 22], [3, 27], [7, 29]);
        bentArm(p, b, [23, 22], [27, 16], [28, 9], -0.08);
      }
    },
  },

  // ---- Shaking a present to guess what's inside
  gift: {
    legs: "stand",
    arms(p, b, f) {
      const x = 10 + f * 2;
      p.rect(x, 23, 12, 9, "#e63946");                              // the box
      p.rect(x + 5, 23, 2, 9, "#ffd35a");                           // the ribbon
      p.rect(x, 26, 12, 2, "#ffd35a");
      p.rect(x + 3, 21, 3, 2, "#ffd35a"); p.rect(x + 7, 21, 3, 2, "#ffd35a");   // the bow
      bentArm(p, b, [6, 22], [6, 28], [x - 1, 27]);
      bentArm(p, b, [23, 22], [24, 28], [x + 11, 27], -0.08);
    },
  },

  // ---- Shaking the snow globe: the snow swirls
  globe: {
    legs: "stand",
    arms(p, b, f) {
      const y = 24 - f;
      p.ellipse(16, y, 5, 5, "#cfefff");                            // the glass
      p.rect(15, y - 2, 2, 5, "#2d6a4f");                           // the tiny tree inside
      for (const [x, yy] of f ? [[13, -3], [18, -1], [14, 2], [19, 2]] : [[12, 0], [17, -4], [19, 1], [14, -2]]) p.px(x, y + yy, "#ffffff");
      p.rect(12, y + 5, 9, 2, "#8b5a2b");                           // the base
      bentArm(p, b, [6, 22], [7, 28], [11, y + 4]);
      bentArm(p, b, [23, 22], [24, 28], [19, y + 4], -0.08);
    },
  },

  // ---- Hugging the plush ghost
  hug: {
    legs: "stand",
    arms(p, b, f) {
      const x = 16 + (f ? 1 : -1);                                  // a little sway
      p.ellipse(x, 26, 6, 6, "#f4f1ea");                            // the plush
      p.rect(x - 6, 26, 12, 6, "#f4f1ea");
      p.px(x - 2, 25, "#2b2b2b"); p.px(x + 2, 25, "#2b2b2b");       // its eyes
      bentArm(p, b, [6, 22], [8, 29], [x + 3, 28]);
      bentArm(p, b, [23, 22], [23, 30], [x - 5, 30], -0.08);
    },
  },

  // ---- Reaching up: the mailbox, the bookshelf, the wardrobe, the fish food (seen from behind)
  reach: {
    legs: "stand",
    arms(p, b, f) {
      // The arms take turns reaching up
      if (f) { bentArm(p, b, [6, 22], [6, 28], [7, 32]); bentArm(p, b, [23, 22], [25, 17], [23, 11], -0.08); }
      else { bentArm(p, b, [6, 22], [4, 17], [6, 11]); bentArm(p, b, [23, 22], [23, 28], [22, 32], -0.08); }
    },
  },
  // The same with a letter in the hand (the mailbox)
  mail: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [6, 28], [7, 32]);
      bentArm(p, b, [23, 22], [25, 17], [23, 11 + f * 3], -0.08);
      p.rect(22, 7 + f * 3, 7, 5, "#fdfaf0");                       // the letter
      p.rect(22, 7 + f * 3, 7, 1, "#d9d4c7");
      p.px(25, 9 + f * 3, "#e63946");                               // a heart sticker
    },
  },

  // ---- Shading the eyes to watch the birds (or the view), side view: the hand is IN FRONT of the face
  watch: {
    legs: "stand",
    arms() {},
    front(p, b, f) {
      // a shade darker, so the hand stands out against the face
      bentArm(p, b, [16, 23], [21, 19], [22 + f, 9], -0.18);
      p.rect(21 + f, 8, 5, 1, shade(b.c.skin, -0.4));   // the edge of the hand over the eyes
    },
  },

  // ---- Petting the dog: facing it (from behind), one hand down and moving
  pet: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [6, 22], [6, 28], [7, 32]);
      bentArm(p, b, [23, 22], [25, 28], [24 + f * 2, 34], -0.08);
    },
  },

  // ---- Turning a lamp on: side view, the hand reaches out
  lamp: {
    legs: "stand",
    arms(p, b, f) {
      bentArm(p, b, [15, 22], [21, 22], [26, 18 + f]);   // out past the face, to the switch
    },
  },

  // ---- Kicking the ball: side view, one leg out
  kick: {
    legs: "kick",
    arms(p, b, f) {
      bentArm(p, b, [14, 22], [12 - f, 27], [10 - f, 30]);          // the arm swings back for balance
    },
  },

  // ---- In bed (only the top shows above the blanket, style.css): reading, or asleep at night
  bedRead: {
    legs: "stand",
    arms(p, b) {
      bentArm(p, b, [6, 22], [8, 21], [11, 19]);
      bentArm(p, b, [23, 22], [22, 21], [19, 19], -0.08);
    },
    front(p, b, f) { drawBook(p, 10, 15, 12, 7, f === 1); },
  },
  sleep: {
    legs: "stand",
    closedEyes: true,
    arms() {},   // under the blanket
  },
};

// The legs for "kick": one leg on the ground, one forward toward the ball
function drawKickLegs(p, b) {
  const c = b.c;
  const leg = b.skirt ? c.skin : b.bottom.tone ? b.bottom.tone(c, 70, 86).m : c.pants;
  p.rect(11, 32, 10, 2, leg);                                       // the hips
  p.rect(12, 33, 5, 10, shade(leg, -0.2));                          // the standing leg (behind)
  roundRect(p, 12, 43, 7, 4, c.shoes);
  armLine(p, 16, 33, 22, 39, 4, leg);                               // the kicking leg
  roundRect(p, 23, 39, 6, 4, c.shoes);
  p.rect(24, 39, 4, 1, c.shoesLight);
}

// Splits "water:1" into its pose and frame. Unknown -> null (a normal pose: stand, walk, sit)
function actionPose(pose) {
  const [name, frame] = String(pose).split(":");
  return Object.hasOwn(ACTION_POSES, name) ? { pose: ACTION_POSES[name], frame: frame === "1" ? 1 : 0 } : null;
}

// ---------------------------------------------------------
// LITTLE EFFECTS that float up from the character (they replaced the emoji
// balloons): music notes, hearts, Zzz, steam, sparkles. 9 × 9 pixel pictures.
// character.js lets one out every so often while the action goes on.
// ---------------------------------------------------------
function effectPicture(kind) {
  return cachedPicture("fx|" + kind, 9, 9, (p) => {
    if (kind === "note") {                    // ♪
      p.rect(5, 0, 1, 7, "#3d405b");                                 // the stem
      p.px(6, 1, "#3d405b"); p.px(7, 2, "#3d405b"); p.px(7, 3, "#3d405b");   // the flag
      p.rect(2, 6, 4, 2, "#3d405b"); p.rect(3, 5, 2, 1, "#3d405b");   // the round head
    } else if (kind === "heart") {            // ♥
      p.rect(1, 2, 3, 3, "#e63946"); p.rect(5, 2, 3, 3, "#e63946");
      p.rect(2, 1, 2, 1, "#e63946"); p.rect(5, 1, 2, 1, "#e63946");
      p.rect(2, 5, 5, 1, "#e63946"); p.rect(3, 6, 3, 1, "#e63946"); p.px(4, 7, "#e63946");
      p.px(2, 2, "#ff8fa3");
    } else if (kind === "zzz") {              // Z
      p.rect(1, 1, 6, 1, "#5d6d7e"); p.rect(1, 6, 6, 1, "#5d6d7e");
      for (let i = 0; i < 4; i++) p.px(5 - i, 2 + i, "#5d6d7e");
    } else if (kind === "steam") {            // a curl of steam
      for (let y = 0; y < 9; y++) p.px(4 + Math.round(Math.sin(y / 1.6) * 2), y, "#e8edf1");
    } else if (kind === "sparkle") {          // ✦
      p.rect(4, 0, 1, 9, "#ffd35a"); p.rect(0, 4, 9, 1, "#ffd35a");
      p.rect(3, 3, 3, 3, "#fff3b0");
    } else if (kind === "drop") {             // 💧 as a pixel
      p.px(4, 1, PROP.water); p.rect(3, 2, 3, 2, PROP.water); p.rect(2, 4, 5, 3, PROP.water); p.px(3, 4, "#ffffff");
    } else if (kind === "pixel") {            // a game pixel for the arcade
      p.rect(3, 3, 3, 3, "#ffd35a"); p.px(3, 3, "#ffffff");
    }
    p.outline(-0.35);
  });
}
