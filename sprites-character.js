// =========================================================
// CHARACTER SPRITES (pixel art, 16 × 24 pixels)
// Drawn as TEXT: each letter is one pixel of a color.
//   .  transparent       o  outline / eyes
//   S  skin   s skin shade    M  mouth
//   T  shirt  t shirt shade   P  pants   p pants shade (belt)
//   F  shoes  H  hair  h hair shade   W white   R red   K blush
//   L  light skin (a bald head's shine)
//
// The character is built in LAYERS, drawn one over the other:
//   1. body (with clothes)  2. skirt  3. beard + hair  4. extras (bandage, blush)
// That's what makes customization possible: a new hairstyle is
// just a new hair layer; new clothes will be new layers too.
//
// Three directions: "down" (facing us), "up" (back), "side"
// (facing right; facing left is the same picture, flipped).
// =========================================================

// ---------- BODY: the top part (head + torso), rows 0 to 18 ----------
const BODY_TOP = {
  down: [
    "................",
    ".....oooooo.....",
    "....oSSSSSSo....",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSoSSSSoSo...",   // eyes (row 6)
    "...oSoSSSSoSo...",
    "...osSSSSSSso...",
    "....osSMMSso....",   // mouth
    ".....oossoo.....",
    "...otTTSSTTto...",   // collar
    "..otTTTTTTTTto..",
    "..otTTTTTTTTto..",
    "..otTTTTTTTTto..",
    "..oSoTTTTTToSo..",   // hands
    "....oppppppo....",   // belt
    "....oPPPPPPo....",
    "....oPPPPPPo....",
  ],
  up: [
    "................",
    ".....oooooo.....",
    "....oSSSSSSo....",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...osSSSSSSso...",
    "....osSSSSso....",
    ".....oossoo.....",
    "...otTTTTTTto...",
    "..otTTTTTTTTto..",
    "..otTTTTTTTTto..",
    "..otTTTTTTTTto..",
    "..oSoTTTTTToSo..",
    "....oppppppo....",
    "....oPPPPPPo....",
    "....oPPPPPPo....",
  ],
  side: [
    "................",
    ".....oooooo.....",
    "....oSSSSSSo....",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSSSSSSSSo...",
    "...oSSSSSSoSo...",   // one eye, near the front
    "...oSSSSSSoSo...",
    "...osSSSSSSSo...",
    "....osSSSSMo....",
    ".....ooosso.....",
    "....otTTTTTo....",
    "....otTTTTTo....",
    "....otTtTTTo....",   // the arm
    "....otTtTTTo....",
    "....otTSTTTo....",   // the hand
    "....opppppo.....",
    ".....oPPPPo.....",
    ".....oPPPPo.....",
  ],
};

// ---------- LEGS: rows 19 to 23, one set per pose ----------
// Walking = switching between poses quickly (that's all animation is!)
const LEGS = {
  down: {
    stand: ["....oPPooPPo....", "....oPPooPPo....", "....oPPooPPo....", "....oFFooFFo....", "....ooo..ooo...."],
    walkA: ["....oPPooPPo....", "....oPPooPPo....", "....oFFooPPo....", "....ooo.oFFo....", ".........ooo...."],
    walkB: ["....oPPooPPo....", "....oPPooPPo....", "....oPPooFFo....", "....oFFo.ooo....", "....ooo........."],
    sit:   ["....oPPPPPPo....", "....oPPooPPo....", "....oFFooFFo....", "....ooo..ooo....", "................"],
  },
  side: {
    stand: [".....oPPPPo.....", ".....oPPPPo.....", ".....oPPPPo.....", ".....oFFFFFo....", ".....ooooooo...."],
    walkA: ["....oPPooPPo....", "...oPPo..oPPo...", "...oPPo..oPPo...", "..oFFFo..oFFFo..", "..ooooo..ooooo.."],
  },
};
LEGS.up = LEGS.down;   // from behind, legs look the same as from the front

// ---------- HAIR layers: one per style and direction ----------
const HAIR_STYLES = {
  short: {
    down: [
      "....oooooooo....",
      "...oHHHHHHHHo...",
      "..oHHHHHHHHHHo..",
      "..oHHhHHHHhHHo..",
      "..oHhHH..HHhHo..",
      "..oh........ho..",
    ],
    up: [
      "....oooooooo....",
      "...oHHHHHHHHo...",
      "..oHHHHHHHHHHo..",
      "..oHHHHhHHHHHo..",
      "..oHHHHHHHhHHo..",
      "..oHhHHHHHHHHo..",
      "..oHHHHHHHHHHo..",
      "..ohHHHHHHHHho..",
      "...ohHHHHHHho...",
      "....ohhhhhho....",
    ],
    side: [
      "....ooooooo.....",
      "...oHHHHHHHo....",
      "..oHHHHHHHHHo...",
      "..oHHHhHHHHHHo..",
      "..oHHHHHhHH.o...",
      "..oHHHH.........",
      "..oHHHh.........",
      "..ohHHo.........",
      "...ooo..........",
    ],
  },
  long: {
    down: [
      "....oooooooo....",
      "...oHHHHHHHHo...",
      "..oHHHHHHHHHHo..",
      "..oHHhHHHHhHHo..",
      "..oHhHH..HHhHo..",
      "..ohH......Hho..",
      "..oHH......HHo..",
      "..oHH......HHo..",
      "..oHh......hHo..",
      "..ohH......Hho..",
      "..oHHo....oHHo..",
      "..oHHo....oHHo..",
      "...oo......oo...",
    ],
    up: [
      "....oooooooo....",
      "...oHHHHHHHHo...",
      "..oHHHHHHHHHHo..",
      "..oHHHHhHHHHHo..",
      "..oHHHHHHHhHHo..",
      "..oHhHHHHHHHHo..",
      "..oHHHHHHHHHHo..",
      "..ohHHHHHHHHho..",
      "..oHHHHHHHHHHo..",
      "..oHHHHHHHHHHo..",
      "..oHHHHHHHHHHo..",
      "..ohHHHHHHHHho..",
      "...ohhhhhhhho...",
      "....oooooooo....",
    ],
    side: [
      "....ooooooo.....",
      "...oHHHHHHHo....",
      "..oHHHHHHHHHo...",
      "..oHHHhHHHHHHo..",
      "..oHHHHHhHH.o...",
      "..oHHHH.........",
      "..oHHHH.........",
      "..oHHHh.........",
      "..oHHHH.........",
      "..oHHHo.........",
      "..ohHo..........",
      "...oo...........",
    ],
  },
};

// Bald: no hair layer at all, just a little shine on the head (L = light skin)
HAIR_STYLES.bald = {
  down: ["", "", ".......LL.......", "......L........."],
  up:   ["", "", ".......LL.......", "......L........."],
  side: ["", "", "......LL........", ".....L.........."],
};

// The name shown in the Appearance app for each style
const HAIR_NAMES = { short: "Short", long: "Long", bald: "Bald" };

// ---------- BEARD layers (drawn with the hair color) ----------
// From the back ("up") you can't see a beard, so it's empty.
const BEARDS = {
  none: { name: "None", down: [], up: [], side: [] },
  stubble: {
    name: "Stubble",
    down: ["", "", "", "", "", "", "", "", "....h......h....", ".....h....h.....", "......h..h......"],
    up: [],
    side: ["", "", "", "", "", "", "", "", "........h.h.....", ".........h......"],
  },
  mustache: {
    name: "Mustache",
    down: ["", "", "", "", "", "", "", "", "......HHHH......", ".....h....h....."],
    up: [],
    side: ["", "", "", "", "", "", "", "", ".........HHo....", "..........h....."],
  },
  full: {
    name: "Full beard",
    down: ["", "", "", "", "", "", "", "", "...oH......Ho...", "...oHHH..HHHo...", "....oHHHHHHo....", ".....ohhhho....."],
    up: [],
    side: ["", "", "", "", "", "", "", "", "......HHHHHo....", ".......HHH.o....", "......ohHHo.....", ".......ooo......"],
  },
};

// ---------- TOPS ----------
// The body grid already wears a T-shirt (letters T / t).
// Other tops CHANGE that grid a little ("edit"), or add a layer on top.
const TOPS = {
  tshirt: { name: "T-shirt" },
  tank:   { name: "Tank top", bareArms: true },   // arms show skin
  dress:  { name: "Dress", skirt: "T" },          // a skirt in the TOP's color
};

// ---------- BOTTOMS ----------
//   bareLegs: how many leg rows (from row 20) show skin instead of pants
//   skirt:    draw the skirt layer in the bottom's color
const BOTTOMS = {
  pants:  { name: "Pants" },
  shorts: { name: "Shorts", bareLegs: 2 },
  skirt:  { name: "Skirt", skirt: "P" },
};

// The skirt layer (rows 16 to 20, so the knees show below it). Used by the skirt AND the dress.
// "X" / "x" become the skirt's color and its darker shade.
const SKIRT = {
  down: [
    "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "",
    "....oXXXXXXo....",
    "...oXXxXXxXXo...",
    "...oXXXXXXXXo...",
    "..oxxxxxxxxxxo..",
    "..oooooooooooo..",
  ],
  side: [
    "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "",
    "....oXXXXXo.....",
    "....oXXxXXXo....",
    "...oXXXXXXXo....",
    "...oxxxxxxxxo...",
    "...oooooooooo...",
  ],
};
SKIRT.up = SKIRT.down;

// ---------- EXTRA layers for health states ----------
const BANDAGE = {   // Injured: a bandage on the forehead (row 4)
  down: ["", "", "", "", "...WWWWWWWRWW..."],
  up:   ["", "", "", "", "...WWWWWWWWWW..."],
  side: ["", "", "", "", "...WWWWWWWWW...."],
};
const BLUSH = {     // Motivated: rosy cheeks (row 8)
  down: ["", "", "", "", "", "", "", "", "....K......K...."],
  up:   [],
  side: ["", "", "", "", "", "", "", "", "..........K....."],
};

// Changes one letter of a row: setLetter("abc", 1, "X") -> "aXc"
function setLetter(row, x, letter) {
  return row.slice(0, x) + letter + row.slice(x + 1);
}

// Builds one frame of the character with its current looks and health.
//   dir: "down" | "up" | "side"    pose: "stand" | "walkA" | "walkB" | "sit"
//   eyesClosed: true for blinking (or when exhausted)
//   look, health: YOUR character's by default. Neighbors walking by
//   in the yard (yard.js) pass their own look, with health "healthy".
function getCharacterPicture(dir, pose, eyesClosed, look = state.character.look, health = state.health.status) {
  // Unknown style names (an old or edited save) fall back to the default
  const hairStyle = HAIR_STYLES[look.hairStyle] ? look.hairStyle : "short";
  const beard = BEARDS[look.beard] || BEARDS.none;
  const top = TOPS[look.top] || TOPS.tshirt;
  // A dress covers the legs, so the bottom doesn't matter then
  const bottom = top.skirt ? {} : (BOTTOMS[look.bottom] || BOTTOMS.pants);
  const closed = eyesClosed || health === "exhausted";
  const skin = health === "sick" ? "#b5d99c" : look.skin;   // sick = green face

  const key = ["char", dir, pose, closed, health, hairStyle, look.beard, look.top, look.bottom,
    skin, look.hair, look.shirt, look.pants].join("|");

  return cachedPicture(key, 16, 24, (p) => {
    const colors = {
      o: OUTLINE, M: "#b5534a", F: "#4a3428", W: "#ffffff", R: "#d62828", K: "#f28b82",
      S: skin, s: shade(skin, -0.15), L: shade(skin, 0.35),
      T: look.shirt, t: shade(look.shirt, -0.2),
      P: look.pants, p: shade(look.pants, -0.25),
      H: look.hair, h: shade(look.hair, -0.25),
    };

    // 1. Body: top part + the legs for this pose
    const legs = LEGS[dir][pose] || LEGS[dir].stand;
    let body = BODY_TOP[dir].concat(legs);

    body = body.map((row, y) => {
      // Closed eyes: the top eye pixel becomes skin, leaving a thin line
      if (closed && y === 6) row = row.slice(0, 4) + row.slice(4, 12).replace(/o/g, "S") + row.slice(12);
      // Tank top: the arms (rows 12-14) show skin
      if (top.bareArms && y >= 12 && y <= 14) {
        if (dir === "side") row = y >= 13 ? setLetter(row, 7, "S") : row;   // the one arm we see
        else row = setLetter(setLetter(row, 3, "S"), 12, "S");             // both arms
      }
      // Skirt, dress or shorts: bare legs (skin instead of pants)
      const skirt = top.skirt || bottom.skirt;
      if (skirt && y >= 19 && y <= 21) row = row.replace(/P/g, "S");
      if (bottom.bareLegs && y >= 20 && y < 20 + bottom.bareLegs) row = row.replace(/P/g, "S");
      return row;
    });
    p.grid(body, colors);

    // 2. Skirt layer (skirt or dress), in the top's or bottom's color
    const skirtColor = top.skirt || bottom.skirt;
    if (skirtColor) {
      const lower = skirtColor.toLowerCase();   // "T" -> "t", the darker shade
      p.grid(SKIRT[dir], { ...colors, X: colors[skirtColor], x: colors[lower] });
    }

    // 3. Beard, then hair on top of the head
    p.grid(beard[dir], colors);
    p.grid(HAIR_STYLES[hairStyle][dir], colors);

    // 4. Extras
    if (health === "injured") p.grid(BANDAGE[dir], colors);
    if (health === "motivated") p.grid(BLUSH[dir], colors);
  });
}
