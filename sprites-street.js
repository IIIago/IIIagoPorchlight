// =========================================================
// PARK SPRITES (street projects, park.js)
// Two pictures that change with every stage the street finishes:
//   drawParkStrip(p, stage, dark) -> the park at the bottom of the neighborhood map
//   drawParkScene(stage, dark)    -> the park you can walk in (640 × 400)
// stage = how many stages are done: 0 = the junk lot ... 5 = the whole park.
// =========================================================

// A few junk piles for the empty lot (tires, boxes, trash bags)
function drawJunk(p, x, y, big) {
  const s = big ? 2 : 1;
  p.ellipse(x, y, 5 * s, 3 * s, "#2b2d42");          // a tire
  p.ellipse(x, y, 2 * s, 1 * s, "#6b705c");
  p.rect(x + 6 * s, y - 6 * s, 7 * s, 6 * s, "#a47148");   // a box
  p.rect(x + 6 * s, y - 6 * s, 7 * s, 1 * s, "#c08552");
  p.ellipse(x - 7 * s, y - 1 * s, 3 * s, 3 * s, "#3d405b");   // a trash bag
  p.px(x - 7 * s, y - 4 * s, "#e9c46a");
}

// A round tree seen from the side
function drawParkTree(p, x, y, size, dark) {
  const green = dark ? "#3a6e2c" : "#3f7d32";
  p.rect(x - size / 6, y - size / 2, size / 3, size / 1.4, "#6d4c33");
  p.ellipse(x, y - size, size, size * 0.85, green);
  p.ellipse(x - size / 3, y - size * 1.25, size / 2.4, size / 3, shade(green, 0.18));
}

// A bench (w wide)
function drawBench(p, x, y, w) {
  p.rect(x, y, w, Math.max(2, w / 7), "#8b5a2b");
  p.rect(x, y + w / 7 + 2, w, Math.max(3, w / 6), "#a0673a");
  p.rect(x + 2, y + w / 7 + 2 + w / 6, Math.max(2, w / 11), w / 5, "#3d3d3d");
  p.rect(x + w - 2 - w / 11, y + w / 7 + 2 + w / 6, Math.max(2, w / 11), w / 5, "#3d3d3d");
}

// ---------------------------------------------------------
// The strip at the bottom of the neighborhood map (y 340-400)
// ---------------------------------------------------------
function drawParkStrip(p, stage, dark) {
  if (stage === 0) {   // the junk lot: dirt, weeds, a sign
    p.rect(0, 346, 640, 54, "#a68a64");
    for (let i = 0; i < 60; i++) p.px(Math.floor(hash(i * 2.3) * 640), 348 + Math.floor(hash(i * 5.7) * 50), "#8c7350");
    for (const x of [70, 220, 380, 520]) drawJunk(p, x, 380, false);
    for (let i = 0; i < 14; i++) grassTuft(p, Math.floor(hash(i * 9.1) * 630), 352 + Math.floor(hash(i * 4.4) * 44), "#6a8f3c");
    p.rect(300, 352, 2, 14, "#6d4c33");                        // the sign: "a park, soon!"
    p.rect(292, 346, 18, 9, "#e9c46a");
    p.rect(294, 349, 14, 1, "#6d4c33");
    p.rect(294, 351, 10, 1, "#6d4c33");
    return;
  }
  // 1+: clean grass and a few trees. (The map's corners are under the buttons and the chat,
  // so everything new goes in the middle, x 170-470, where you can see it change.)
  for (const x of [40, 175, 470, 610]) {
    p.rect(x - 2, 378, 4, 12, "#6d4c33");
    p.ellipse(x, 372, 12, 10, dark ? "#3a6e2c" : "#3f7d32");
    p.ellipse(x - 4, 368, 5, 4, "#5ea04a");
  }
  if (stage >= 2) {   // a path and benches
    p.rect(0, 388, 640, 6, "#d9c9a3");
    p.rect(0, 388, 640, 1, "#c4b48e");
    for (const x of [250, 352]) drawBench(p, x, 372, 18);
  }
  if (stage >= 3) {   // the playground: a slide and swings
    p.rect(190, 370, 3, 16, "#e63946");
    for (let i = 0; i < 14; i++) p.rect(193 + i, 370 + i, 2, 1, "#f4a261");
    p.rect(212, 368, 2, 18, "#457b9d"); p.rect(236, 368, 2, 18, "#457b9d"); p.rect(212, 368, 26, 2, "#457b9d");
    p.rect(219, 370, 1, 9, "#6c757d"); p.rect(231, 370, 1, 9, "#6c757d");
    p.rect(217, 379, 5, 2, "#e9c46a"); p.rect(229, 379, 5, 2, "#e9c46a");
  }
  if (stage >= 4) {   // the pond and its fountain
    p.ellipse(310, 380, 30, 9, "#3f88c5");
    p.ellipse(310, 379, 27, 7, dark ? "#5b8fb8" : "#5fa8d3");
    p.rect(308, 366, 4, 12, "#adb5bd");
    p.rect(306, 362, 8, 3, "#a9def9");
  }
  if (stage >= 5) {   // the dog park's fence
    for (let x = 386; x <= 450; x += 6) p.rect(x, 368, 2, 10, "#f4f1ea");
    p.rect(386, 370, 66, 1, "#f4f1ea");
    p.rect(430, 374, 12, 10, "#b5523b");   // a dog house
    p.ellipse(408, 382, 4, 3, "#a47148");  // a dog
  }
}

// ---------------------------------------------------------
// The park you walk in (the "park" scene)
// ---------------------------------------------------------
function drawParkScene(stage, dark) {
  return cachedPicture("park|" + stage + "|" + dark, WORLD.width, WORLD.height, (p) => {
    const grass = dark ? "#6a9c4f" : "#7cb35b";
    // Sky and the backs of the houses on your street
    p.rect(0, 0, 640, 170, dark ? "#8da9c4" : "#a8dadc");
    for (let i = 0; i < 6; i++) {
      const x = i * 112 + 10;
      p.rect(x, 90, 90, 80, ["#f4e1c1", "#f7f3e9", "#ffd6a5", "#c8d5b9", "#f4a6a6", "#a8dadc"][i]);
      for (let k = 0; k < 6; k++) p.rect(x - 6 + k * 3, 90 - k * 7, 102 - k * 6, 7, ["#b5523b", "#5d6d7e", "#3d405b", "#6b4f3a", "#2a9d8f", "#b5523b"][i]);
      p.rect(x + 20, 120, 16, 14, "#cfe8ef");
      p.rect(x + 56, 120, 16, 14, "#cfe8ef");
    }
    // A hedge, then the ground
    p.rect(0, 160, 640, 24, "#4f8a3c");
    for (let x = 0; x < 640; x += 10) p.ellipse(x + 5, 162, 7, 5, "#5c9a46");
    if (stage === 0) {   // the junk lot
      p.rect(0, 184, 640, 216, "#a68a64");
      for (let i = 0; i < 400; i++) p.px(Math.floor(hash(i * 2.3) * 640), 186 + Math.floor(hash(i * 5.7) * 212), "#8c7350");
      for (let i = 0; i < 30; i++) grassTuft(p, Math.floor(hash(i * 9.1) * 630), 190 + Math.floor(hash(i * 4.4) * 200), "#6a8f3c");
      for (const [x, y] of [[90, 260], [250, 330], [430, 240], [560, 320], [150, 370]]) drawJunk(p, x, y, true);
      p.rect(316, 204, 6, 40, "#6d4c33");    // the sign
      p.rect(286, 188, 66, 26, "#e9c46a");
      p.rect(290, 192, 58, 18, "#f4d58d");
      for (let i = 0; i < 4; i++) p.rect(296 + i * 12, 198, 8, 2, "#6d4c33");
      p.rect(300, 204, 38, 2, "#6d4c33");
      return;
    }
    // 1+: a clean lawn with trees and flowers
    p.rect(0, 184, 640, 216, grass);
    for (let y = 188; y < 400; y += 16) p.rect(0, y, 640, 8, shade(grass, 0.05));
    for (let i = 0; i < 120; i++) grassTuft(p, Math.floor(hash(i * 3.3) * 636), 186 + Math.floor(hash(i * 8.1) * 210), shade(grass, -0.2));
    for (const [x, y, s] of [[30, 230, 26], [610, 236, 24], [200, 214, 18], [470, 210, 18]]) drawParkTree(p, x, y, s, dark);
    for (let i = 0; i < 20; i++) p.px(Math.floor(hash(i * 7.7) * 640), 200 + Math.floor(hash(i * 1.9) * 190), ["#e63946", "#ffd93d", "#f4a6a6"][i % 3]);
    if (stage >= 2) {   // stone paths + benches
      p.rect(0, 300, 640, 28, "#d9c9a3");
      p.rect(0, 300, 640, 2, "#c4b48e");
      p.rect(0, 326, 640, 2, "#c4b48e");
      for (let x = 6; x < 640; x += 24) p.rect(x, 308, 14, 1, "#c4b48e");
      p.rect(300, 184, 30, 116, "#d9c9a3");
      for (const x of [120, 380, 520]) drawBench(p, x, 268, 44);
    }
    if (stage >= 3) {   // the playground (left)
      p.rect(40, 330, 140, 60, "#e9c46a");          // sand
      p.rect(56, 340, 6, 44, "#e63946");            // slide ladder + slide
      for (let i = 0; i < 40; i++) p.rect(62 + i, 340 + i, 4, 2, "#f4a261");
      p.rect(118, 336, 4, 50, "#457b9d"); p.rect(168, 336, 4, 50, "#457b9d"); p.rect(118, 334, 54, 4, "#457b9d");
      p.rect(132, 338, 1, 26, "#6c757d"); p.rect(156, 338, 1, 26, "#6c757d");
      p.rect(128, 364, 10, 3, "#2a9d8f"); p.rect(152, 364, 10, 3, "#2a9d8f");
    }
    if (stage >= 4) {   // the pond and the fountain (right)
      p.ellipse(500, 362, 96, 28, "#3f88c5");
      p.ellipse(500, 360, 90, 24, dark ? "#5b8fb8" : "#5fa8d3");
      p.ellipse(500, 352, 18, 6, "#adb5bd");
      p.rect(496, 326, 8, 26, "#adb5bd");
      p.rect(490, 322, 20, 5, "#ced4da");
      for (const [x, h] of [[497, 14], [502, 18], [507, 12]]) p.rect(x, 322 - h, 2, h, "#a9def9");
      for (const x of [450, 545]) { p.ellipse(x, 366, 5, 2, "#f4a261"); p.px(x + 5, 366, "#e76f51"); }   // fish
    }
    if (stage >= 5) {   // the dog park (back, middle-right)
      p.rect(360, 196, 120, 64, shade(grass, -0.06));
      for (let x = 360; x <= 480; x += 8) p.rect(x, 192, 3, 22, "#f4f1ea");
      p.rect(360, 198, 122, 2, "#f4f1ea");
      p.rect(360, 206, 122, 2, "#f4f1ea");
      p.rect(446, 222, 26, 20, "#b5523b");          // a dog house
      for (let k = 0; k < 4; k++) p.rect(442 + k * 2, 214 + k * 2, 34 - k * 4, 3, "#6b4f3a");
      p.rect(454, 230, 10, 12, "#2b2d42");
      p.ellipse(400, 246, 6, 3, "#ffffff"); p.rect(398, 244, 2, 2, "#e63946");   // a ball and a bone
    }
  });
}

// =========================================================
// The other street projects (S4): small pictures put on top of the scenes
// =========================================================

// Adds one picture to a scene (world pixels). It can't be clicked.
function addStreetSprite(roomEl, key, w, h, draw, x, y, extraClass = "") {
  const el = document.createElement("div");
  el.className = "scene-extra street-sprite " + extraClass;
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.style.width = worldX(w);
  el.style.height = worldY(h);
  el.style.zIndex = y + h;
  el.style.backgroundImage = "url(" + cachedPicture(key, w, h, draw) + ")";
  roomEl.appendChild(el);
  return el;
}

// A street lamp: a post, and a lit head when "lit"
function lampPicture(lit, tall) {
  return (p) => {
    const h = tall ? 60 : 22;
    const w = tall ? 4 : 2;
    p.rect(5 - w / 2, 4, w, h, "#2b2d42");
    p.rect(1, h + 2, 8, 2, "#2b2d42");
    p.rect(1, 0, 8, 5, lit ? "#ffd93d" : "#6c757d");
    p.rect(2, 1, 6, 2, lit ? "#fff3b0" : "#8d99ae");
  };
}

// Lamps along both streets: posts (stage 1+), lit when the project is done
function drawLampsOnMap(roomEl, progress, total) {
  if (progress < 1) return;
  const lit = progress >= total;
  for (const y of [164, 318]) {
    for (const x of [64, 192, 320, 448, 576]) {
      const el = addStreetSprite(roomEl, "lamp|" + lit, 10, 26, lampPicture(lit, false), x, y, lit ? "lit" : "");
      el.title = lit ? "Street lamps" : "Street lamps (being built)";
    }
  }
}

// Your street lamp, on the sidewalk in front of your yard
function drawYardLamp(roomEl, progress, total) {
  if (progress < 1) return;
  const lit = progress >= total;
  addStreetSprite(roomEl, "lamp-tall|" + lit, 10, 64, lampPicture(lit, true), 520, 284, lit ? "lit" : "");
}

// Storm safety: drain grates on the roads (1+), windbreak trees (2+), flowers (3)
function drawDrainsOnMap(roomEl, progress) {
  if (progress < 1) return;
  const grate = (p) => { p.rect(0, 0, 8, 4, "#2b2d42"); for (let x = 1; x < 8; x += 2) p.rect(x, 1, 1, 2, "#6c757d"); };
  for (const y of [153, 307]) for (const x of [100, 260, 420, 580]) addStreetSprite(roomEl, "grate", 8, 4, grate, x, y);
  if (progress < 2) return;
  const tree = (flowers) => (p) => {
    p.rect(6, 12, 2, 8, "#6d4c33");
    p.ellipse(7, 8, 6, 7, "#2d6a4f");
    p.ellipse(5, 5, 2, 2, "#52b788");
    if (flowers) for (const [x, c] of [[0, "#e63946"], [11, "#ffd93d"], [3, "#f4a6a6"]]) p.rect(x, 18, 2, 2, c);
  };
  for (const x of [121, 249, 377, 505]) addStreetSprite(roomEl, "windtree|" + (progress >= 3), 14, 20, tree(progress >= 3), x, 278);
}

// The clock tower on the map (next to the park): the base (1), the tower (2), the plaque (3)
function towerPicture(progress, big) {
  const s = big ? 3 : 1;
  return (p) => {
    p.rect(0, 26 * s, 16 * s, 6 * s, "#adb5bd");                 // the base
    p.rect(1 * s, 25 * s, 14 * s, 1 * s, "#ced4da");
    if (progress < 2) { p.rect(5 * s, 20 * s, 6 * s, 6 * s, "#a47148"); return; }   // a pile of bricks
    p.rect(3 * s, 6 * s, 10 * s, 20 * s, "#b5523b");             // the tower
    for (let k = 0; k < 4; k++) p.rect(2 * s + k * s, 6 * s - k * 2 * s, 12 * s - k * 2 * s, 2 * s, "#6b4f3a");   // the roof
    p.ellipse(8 * s, 12 * s, 3 * s, 3 * s, "#f4f1ea");          // the clock
    p.rect(8 * s, 10 * s, 1 * s, 2 * s, "#2b2d42");
    p.rect(8 * s, 12 * s, 2 * s, 1 * s, "#2b2d42");
    if (progress >= 3) p.rect(5 * s, 19 * s, 6 * s, 4 * s, "#e9c46a");   // the plaque with names
  };
}

function drawTowerOnMap(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "tower|" + progress, 16, 32, towerPicture(progress, false), 444, 342).title = "The clock tower";
}

function drawTowerInPark(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "tower-big|" + progress, 48, 96, towerPicture(progress, true), 230, 140);
}

// The community garden in the park (back left): beds (1), plants (2), the water barrel (3)
function drawGardenInPark(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "garden|" + progress, 120, 48, (p) => {
    for (const x of [0, 42, 84]) {
      p.rect(x, 20, 36, 20, "#8b5a2b");
      p.rect(x + 2, 22, 32, 14, "#5c4033");
      if (progress >= 2) for (let k = 0; k < 4; k++) {
        p.rect(x + 5 + k * 8, 16, 2, 8, "#52b788");
        p.ellipse(x + 6 + k * 8, 15, 3, 2, ["#e63946", "#2d6a4f", "#ffd93d", "#f4a261"][(k + x) % 4]);
      }
    }
    if (progress >= 3) { p.rect(104, 4, 14, 20, "#5d6d7e"); p.rect(104, 8, 14, 2, "#3d405b"); p.rect(104, 16, 14, 2, "#3d405b"); }
  }, 70, 196);
}

// The bus stop in your yard: a timetable sign (1), a bench (2), a roof (3)
function drawBusStopUpgrade(roomEl, progress) {
  if (progress < 1) return;
  addStreetSprite(roomEl, "busstop|" + progress, 96, 110, (p) => {
    if (progress >= 3) {   // the roof on two posts
      p.rect(6, 30, 4, 76, "#5d6d7e"); p.rect(86, 30, 4, 76, "#5d6d7e");
      p.rect(0, 22, 96, 8, "#2a9d8f"); p.rect(0, 22, 96, 2, "#6fd3c4");
    }
    if (progress >= 2) {   // the bench with cushions
      p.rect(18, 84, 60, 6, "#a0673a"); p.rect(18, 76, 60, 4, "#8b5a2b");
      p.rect(22, 90, 4, 14, "#3d3d3d"); p.rect(70, 90, 4, 14, "#3d3d3d");
      p.rect(24, 80, 22, 4, "#e76f51"); p.rect(50, 80, 22, 4, "#457b9d");
    }
    p.rect(2, 48, 3, 58, "#6c757d");   // the timetable sign
    p.rect(0, 40, 14, 16, "#f4f1ea");
    for (let k = 0; k < 4; k++) p.rect(2, 43 + k * 3, 10, 1, "#3d405b");
  }, 540, 240);
}
