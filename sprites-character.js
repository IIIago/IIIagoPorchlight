// =========================================================
// CHARACTER SPRITES (pixel art, 16 × 24 pixels)
// Drawn as TEXT: each letter is one pixel of a color.
//   .  transparent       o  outline / eyes
//   S  skin   s skin shade    M  mouth
//   T  shirt  t shirt shade   P  pants   p pants shade (belt)
//   F  shoes  H  hair  h hair shade   W white   R red   K blush
//
// The character is built in LAYERS, drawn one over the other:
//   1. body (with clothes)   2. hair   3. extras (bandage, blush)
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

// Builds one frame of the character with its current looks and health.
//   dir: "down" | "up" | "side"    pose: "stand" | "walkA" | "walkB" | "sit"
//   eyesClosed: true for blinking (or when exhausted)
function getCharacterPicture(dir, pose, eyesClosed) {
  const look = state.character.look;
  const health = state.health.status;
  const hairStyle = HAIR_STYLES[look.hairStyle] ? look.hairStyle : "short";
  const closed = eyesClosed || health === "exhausted";
  const skin = health === "sick" ? "#b5d99c" : look.skin;   // sick = green face

  const key = ["char", dir, pose, closed, health, hairStyle, skin, look.hair, look.shirt, look.pants].join("|");

  return cachedPicture(key, 16, 24, (p) => {
    const colors = {
      o: OUTLINE, M: "#b5534a", F: "#4a3428", W: "#ffffff", R: "#d62828", K: "#f28b82",
      S: skin, s: shade(skin, -0.15),
      T: look.shirt, t: shade(look.shirt, -0.2),
      P: look.pants, p: shade(look.pants, -0.25),
      H: look.hair, h: shade(look.hair, -0.25),
    };

    // 1. Body: top part + the legs for this pose
    const legs = LEGS[dir][pose] || LEGS[dir].stand;
    let body = BODY_TOP[dir].concat(legs);
    if (closed) {
      // Closed eyes: the top eye pixel becomes skin, leaving a thin line
      body = body.map((row, y) => (y === 6 ? row.slice(0, 4) + row.slice(4, 12).replace(/o/g, "S") + row.slice(12) : row));
    }
    p.grid(body, colors);

    // 2. Hair on top of the head
    p.grid(HAIR_STYLES[hairStyle][dir], colors);

    // 3. Extras
    if (health === "injured") p.grid(BANDAGE[dir], colors);
    if (health === "motivated") p.grid(BLUSH[dir], colors);
  });
}
