// =========================================================
// WHAT LIVES IN THE BACK GARDEN, AND THE DRAWING (2026-12-19)
// garden-scene.js runs this 30 times a second: gardenStep() moves everything a little,
// then drawGarden() draws it all again. Nothing here gives or takes anything: it's only for the eyes.
//   1. The animals, your pet, the crow, the ducks
//   2. One small step of time
//   3. Drawing: the sky, the land, the beds, everything that stands up, the light, the weather
// =========================================================

// ---------------------------------------------------------
// 1. WHAT LIVES HERE
// ---------------------------------------------------------
// [kind (RULES.garden.animals), picture, x, y, speed]
const HERD_PLACES = [["cow", "cow", 600, 266, 16], ["pig", "pig", 524, 318, 18], ["hens", "hen", 470, 296, 24], ["hens", "hen2", 486, 368, 24], ["hens", "hen", 552, 344, 24]];

function resetGardenLife() {
  const art = GARDEN_ART.living;
  gs.allHerd = HERD_PLACES.map(([kind, picture, x, y, speed]) => ({ kind, p: art[picture], x, y, speed, tx: x, ty: y, wait: randomBetween(1, 4), flip: Math.random() > 0.5, eat: 0, want: null }));
  gs.chicks = [0, 1].map((i) => ({ x: 462 + i * 8, y: 300, flip: false }));
  gs.crow = { x: 199, y: 354, z: 389, t: 5, mode: "perch", flip: true, hop: 0, treat: null, peck: 0, tx: null };
  Object.assign(gs, { herd: [], bits: [], rings: [], look: {}, pets: {}, jobs: [], now: null, swing: 0.04 });
}

const canGraze = (x, y) => x > 426 && x < GARDEN_W - 26 && y > 240 && y < 384 && !gardenSolid(x, y) && !inPond(x, y, 8);

function animalLives(a, seconds, rainy) {
  if (a.eat > 0) {
    a.eat -= seconds;
    if (a.eat <= 0) a.wait = randomBetween(1, 3);
    else if (Math.random() < seconds * 1.1) gardenBit({ x: a.x + randomBetween(-8, 8), y: a.y - a.p.h, vy: -16, life: 0.9, icon: "heart", s: 9 });
    return;
  }
  const dx = a.tx - a.x, dy = a.ty - a.y, distance = Math.hypot(dx, dy), step = a.speed * (a.want ? 2.6 : 1) * seconds;
  a.moving = distance > 1.5;
  if (a.moving) {
    let x = a.x + dx / distance * Math.min(distance, step), y = a.y + dy / distance * Math.min(distance, step);
    if (inPond(x, y, 4)) {                                // around the pond, not through it
      const sx = -(a.y - 341) * 9, sy = a.x - 655, length = Math.hypot(sx, sy) * (sx * dx + sy * dy < 0 ? -1 : 1) || 1;
      x = a.x + sx / length * step;
      y = a.y + sy / length * step;
    }
    if (!a.want && !canGraze(x, y)) { a.tx = a.x; a.ty = a.y; return; }
    a.x = x;
    a.y = y;
    if (Math.abs(dx) > 2) a.flip = dx < 0;
    return;
  }
  if (a.want) { a.flip = a.want.x < a.x; a.want = null; a.eat = 3; return; }
  a.wait -= seconds;
  if (a.wait > 0) return;
  a.wait = randomBetween(2, 6);
  const byCoop = rainy && a.kind === "hens";              // hens don't like the rain
  const x = byCoop ? randomBetween(434, 512) : a.x + randomBetween(-46, 46), y = byCoop ? randomBetween(352, 366) : a.y + randomBetween(-26, 26);
  if (canGraze(x, y)) { a.tx = x; a.ty = y; }
}

// Two chicks run after their mother
function chicksFollow(seconds) {
  const mother = gs.allHerd[2];
  gs.chicks.forEach((c, i) => {
    const dx = mother.x + (mother.flip ? 12 : -12) + i * 7 - 3 - c.x, dy = mother.y + 3 + i * 5 - c.y, d = Math.hypot(dx, dy);
    c.go = d > (c.go ? 3 : 14);
    if (!c.go) return;
    const step = Math.min(d, 34 * seconds);
    c.x += dx / d * step;
    c.y += dy / d * step;
    if (Math.abs(dx) > 2) c.flip = dx < 0;
  });
}

// Pets follow their people (park-together.js says which pet comes along; friends' pets are cleaned there)
function petsFollow(seconds) {
  const mine = parkPet(), wanted = mine ? { me: { pet: mine, owner: character } } : {};
  for (const [id, other] of Object.entries(live.others)) if (live.ghosts[id] && other.pet) wanted[id] = { pet: other.pet, owner: live.ghosts[id] };
  for (const id of Object.keys(gs.pets)) if (!wanted[id]) delete gs.pets[id];
  for (const [id, { pet, owner }] of Object.entries(wanted)) {
    const p = gs.pets[id] = gs.pets[id] || { x: keepBetween(owner.x - 26, 12, 740), y: owner.y + 2, walk: 0 };
    p.pet = pet;
    const d = Math.hypot(owner.x - p.x, owner.y + 3 - p.y);
    p.go = d > (p.go ? 26 : 40);
    if (!p.go) { p.path = null; continue; }
    if (!p.path || !p.path.length || gs.T > p.lookAgain) { p.path = gardenRoute(p, { x: owner.x, y: owner.y }); p.lookAgain = gs.T + 0.6; }
    const to = p.path[0], dx = to.x - p.x, dy = to.y - p.y, length = Math.hypot(dx, dy), step = (98 + Math.min(90, d * 0.6)) * seconds;
    if (Math.abs(dx) > 1) p.left = dx < 0;
    p.walk += seconds;
    if (length <= step) { p.x = to.x; p.y = to.y; p.path.shift(); }
    else { p.x += dx / length * step; p.y += dy / length * step; }
  }
}

// THE CROW sits on something, flies down, hops and pecks, and leaves when you come close.
// [x, y, depth]: the scarecrow, the oak, the fence, the trough, the barn, the pump / places on the ground
const CROW_PERCH = [[199, 354, 389], [352, 189, 210], [394, 291, 330], [524, 229, 262], [579, 78, 79], [362, 231, 265]];
const CROW_GROUND = [[232, 284], [300, 285], [232, 336], [470, 262], [604, 292], [580, 376]];

function crowFlies(x, y, z, next) {
  const c = gs.crow;
  Object.assign(c, { mode: "fly", k: 0, x0: c.x, y0: c.y, x1: x, y1: y, z1: z, next, flip: x < c.x, far: Math.max(50, Math.hypot(x - c.x, y - c.y)) });
}
function crowLeaves(scared = false) {
  const c = gs.crow;
  if (scared) playSound("caw", 0.7);
  if (scared) gardenBit({ x: c.x, y: c.y - 22, vy: -20, life: 1.5, text: "Caw!", top: true });
  const away = CROW_PERCH.filter((p) => Math.hypot(p[0] - character.x, p[2] - character.y) > 60 && Math.hypot(p[0] - c.x, p[1] - c.y) > 20);
  crowFlies(...pickRandom(away.length ? away : CROW_PERCH), "perch");
}
function crowLives(seconds) {
  const c = gs.crow;
  if (c.mode === "fly") {
    c.k += seconds * 105 / c.far;
    const k = Math.min(1, c.k), e = k * k * (3 - 2 * k);   // slow, fast, slow
    c.x = c.x0 + (c.x1 - c.x0) * e;
    c.y = c.y0 + (c.y1 - c.y0) * e - Math.sin(Math.PI * k) * Math.min(60, c.far * 0.35);
    if (k === 1) { c.mode = c.next; c.z = c.z1; c.t = c.mode === "perch" ? randomBetween(10, 18) : randomBetween(6, 10); c.hop = 1; }
    return;
  }
  const ground = c.mode === "ground", sitting = !!GARDEN_SEATS[character.state];
  if (!sitting && Math.hypot(character.x - c.x, character.y - c.z) < 34) return crowLeaves(Math.random() < 0.6);
  if (c.treat && gs.T > c.treat.at) {
    const t = c.treat;
    c.treat = null;
    if (Math.hypot(character.x - t.x, character.y - t.y) > 38) return crowFlies(t.x, t.y + 6, t.y + 6, "ground");
  }
  c.hop -= seconds;
  if (ground && c.hop < 0) {
    c.hop = randomBetween(0.8, 2);
    if (Math.random() < 0.55) {
      c.tx = c.x + randomBetween(-22, 22);
      c.ty = c.y + randomBetween(-8, 8);
      if (gardenSolid(c.tx, c.ty)) c.tx = null; else c.flip = c.tx < c.x;
    } else c.peck = 0.7;
  }
  if (c.tx !== null) {
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), step = Math.min(d, 26 * seconds);
    if (d < 1) c.tx = null; else { c.x += dx / d * step; c.y += dy / d * step; c.z = c.y; }
  }
  c.peck = Math.max(0, c.peck - seconds);
  c.t -= seconds;
  if (c.t > 0) return;
  c.tx = null;
  const g = pickRandom(CROW_GROUND);
  if (ground || Math.random() < 0.2 || Math.hypot(g[0] - character.x, g[1] - character.y) < 50) crowLeaves(); else crowFlies(g[0], g[1], g[1], "ground");
}

// Ducks swim in an eight, or come to the food. late = the ducklings are a bit behind
function duckAt(i, late) {
  const t = (gs.T - late) * 0.16, k = gs.ducks.k, x = 655 + Math.sin(t) * 44, y = 346 + Math.sin(t * 2) * 4;
  return { x: x + (676 + i * 11 - x) * k, y: y + ([344, 349, 346][i] - y) * k, flip: k > 0.5 ? false : Math.cos(t) < 0 };
}

// THEIR VOICES: one animal calls now and then, softly. First the ones that need you (hungry, or with
// something to give), so a "moo" means "come here". Nobody calls at night.
const ANIMAL_VOICES = { hens: "cluck", ducks: "quack", pig: "oink", cow: "moo" };
function animalsCall(seconds, view) {
  gs.callIn -= seconds;
  if (gs.callIn > 0) return;
  gs.callIn = randomBetween(9, 18);
  const kinds = Object.keys(ANIMAL_VOICES).filter((kind) => view.animals[kind]);
  if (!kinds.length || skyTime() === "night") return;
  const needy = view.mine ? kinds.filter((kind) => view.animals[kind] !== "making") : [];
  const kind = pickRandom(needy.length ? needy : kinds);
  const a = kind === "ducks" ? { x: gs.ducks.x, y: gs.ducks.y, h: 16 } : pickRandom(gs.herd.filter((h) => h.kind === kind).map((h) => ({ x: h.x, y: h.y, h: h.p.h })));
  if (!a) return;
  const near = keepBetween(1 - Math.abs(a.x - character.x) / 620, 0.3, 0.75);   // far away = softer
  playSound(kind === "hens" && Math.random() < 0.3 ? "peep" : ANIMAL_VOICES[kind], near);
  if (!CALM_MOTION.matches) gardenBit({ x: a.x, y: a.y - a.h - 2, vy: -12, life: 1.3, text: "♪", top: true });   // who was it?
}

// THE SCARECROW waves at you: soon after you come in, then rarely. He knows how the garden works
// (tap him), so he waves a bit more until you asked him once.
const WAVE_SECONDS = 1.9;
function scarecrowPicture(art) {
  const w = gs.wave;
  if (CALM_MOTION.matches || w.t > 0 || w.t < -WAVE_SECONDS) return art.scarecrow.a;
  return art[Math.floor(-w.t / 0.27) % 2 ? "scarecrowWave2" : "scarecrowWave1"].a;
}
function scarecrowWaves(seconds) {
  gs.wave.t -= seconds;
  if (gs.wave.t < -WAVE_SECONDS) gs.wave.t = gs.wave.asked ? randomBetween(45, 70) : randomBetween(16, 24);
}

// Small things in the air: { x, y, vx, vy, g (falls), life, color + s (a square) | icon | text | star,
//   top (over everyone), lie (stays on the ground this long) }
function gardenBit(bit) { if (gs.bits.length < 240) gs.bits.push({ t: 0, life: 1, vx: 0, vy: 0, g: 0, ...bit }); }
function throwBit(x, y, toX, toY, bit) {                  // in a curve, landing exactly there
  const time = bit.life || 0.55, fall = 260;
  gardenBit({ x, y, vx: (toX - x) / time, vy: (toY - y) / time - fall * time / 2, g: fall, life: time, ...bit });
}

// ---------------------------------------------------------
// 2. ONE SMALL STEP OF TIME
// ---------------------------------------------------------
const gardenWind = () => ({ windy: 3, rainy: 1.6 }[weatherLook()] || 1);   // seasons.js

function gardenStep(seconds, view) {
  const weather = weatherLook(), rainy = weather === "rainy", season = currentSeason();
  gs.T += seconds;
  stepGardenJob(seconds);                                 // garden-scene.js
  gs.herd = gs.allHerd.filter((a) => view.animals[a.kind]);   // only the animals that live here
  gs.herd.forEach((a) => animalLives(a, seconds, rainy));
  chicksFollow(seconds);
  petsFollow(seconds);
  crowLives(seconds);
  animalsCall(seconds, view);
  scarecrowWaves(seconds);
  const ducks = gs.ducks, swim = duckAt(0, 0);
  ducks.x = swim.x;
  ducks.y = swim.y;
  if (ducks.eat > 0) { ducks.eat -= seconds; if (Math.random() < seconds) gardenBit({ x: ducks.x + randomBetween(0, 20), y: ducks.y - 16, vy: -16, life: 0.9, icon: "heart", s: 9 }); }
  ducks.k += ((ducks.eat > 0 ? 1 : 0) - ducks.k) * Math.min(1, seconds * 1.6);
  gs.swing += ((character.state === "gardenSwing" ? 0.24 : 0.02 * gardenWind()) - gs.swing) * seconds * 0.8;
  gs.wheel += seconds * 3 * gardenWind();
  gs.mark.t = Math.max(0, gs.mark.t - seconds * 2);
  // How wet each bed looks, and a little "pop" when its plants get bigger
  const watering = gs.now && gs.now.started && gs.now.job.state === "gardenWater";
  view.beds.forEach((bed, i) => {
    const look = bedLook(i), wet = bed.crop && (bed.water || bed.help) ? 1 : 0;
    if (!watering) look.wet += keepBetween(wet - look.wet, -seconds * 0.5, seconds * 0.8);
    const age = bed.crop ? bedAge(bed) : 0;
    if (age === look.age) return;
    look.grewAt = gs.T;
    if (age === 3 && look.age) twinkles(BED_PLACES[i].x, BED_PLACES[i].y, 5);
    look.age = age;
  });
  // The pond: circles, rain on the water, a fish that jumps
  gs.rings.forEach((r) => { r.t += seconds; });
  gs.rings = gs.rings.filter((r) => r.t < 1.6);
  gs.fishIn -= seconds;
  if (season !== "winter" && gs.fishIn < 0) {
    gs.fishIn = randomBetween(12, 22);
    const x = randomBetween(606, 622), y = randomBetween(342, 348), way = Math.random() > 0.5 ? 16 : -16;
    throwBit(x, y, x + way, y, { fish: true, life: 0.8, flip: way < 0 });
    gs.rings.push({ x, y, t: 0 }, { x: x + way, y, t: -0.8 });
  }
  if (rainy && Math.random() < seconds * 14) gs.rings.push({ x: 655 + randomBetween(-50, 50), y: 341 + randomBetween(-9, 11), t: 0.7 });
  if (weather === "windy" && Math.random() < seconds * 2.5) {
    gardenBit({ x: gs.cam - 10, y: randomBetween(90, 330), vx: randomBetween(90, 150), vy: randomBetween(5, 25), life: 6, color: { spring: "#f7bfd0", summer: "#8dbb5c", fall: "#d9772b", winter: "#ffffff" }[season], s: 2.5, top: true });
  }
  for (const b of gs.bits) {
    b.t += seconds;
    if (b.lying) continue;
    b.vy += b.g * seconds;
    b.x += b.vx * seconds;
    b.y += b.vy * seconds;
    if (b.lie && b.t >= b.life) { b.lying = true; b.life += b.lie; }
  }
  gs.bits = gs.bits.filter((b) => b.t < b.life);
  // The part on the screen (on a phone the stage scrolls: mobile.js)
  const stage = document.getElementById("stage"), room = document.getElementById("room");
  const narrow = isMobile() && stage.clientWidth < room.clientWidth;
  gs.vw = narrow ? stage.clientWidth / room.clientWidth * GARDEN_W : GARDEN_W;
  gs.cam = narrow ? stage.scrollLeft / room.clientWidth * GARDEN_W : 0;
  placeGardenBubble();
}

// ---------------------------------------------------------
// 3. DRAWING
// ---------------------------------------------------------
// Pictures as <img> elements, ready to draw. (The same few hundred, kept.)
const gardenImages = new Map();
function gardenImg(url) {
  if (!url) return null;
  let img = gardenImages.get(url);
  if (!img) { img = new Image(); img.src = url; gardenImages.set(url, img); }
  return img.complete && img.naturalWidth ? img : null;
}

const gardenSnap = (v) => Math.round(v * 2) / 2;          // to the canvas's pixels, so nothing shimmers
const outOfView = (x, w, more) => x > gs.cam + gs.vw + more || x + w < gs.cam - more;

function putPicture(url, x, y, w, h, flip = false) {
  const img = gardenImg(url), g = gs.g;
  if (!img || outOfView(x, w, 30)) return;
  if (!flip) return void g.drawImage(img, x, y, w, h);
  g.save();
  g.translate(x + w, y);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0, w, h);
  g.restore();
}

// A picture that bends in the wind: thin slices, the top moves more
function putBending(url, x, y, w, h, amount, seed) {
  const img = gardenImg(url), g = gs.g;
  if (!img || outOfView(x, w, 10)) return;
  if (CALM_MOTION.matches) return void g.drawImage(img, x, y, w, h);
  const scaleX = img.naturalWidth / w, scaleY = img.naturalHeight / h, wind = gardenWind();
  for (let top = 0; top < h; top += 4) {
    const high = Math.min(4, h - top), t = 1 - top / h;
    const move = (Math.sin(gs.T * 1.3 + seed + top * 0.035) + Math.sin(gs.T * 2.9 + seed * 2 + top * 0.06) * 0.25 + (wind - 1) * 0.3) * amount * t;
    g.drawImage(img, 0, top * scaleY, w * scaleX, high * scaleY, x + Math.round(move * 4) / 4, y + top, w, high + 0.2);
  }
}

// The things that never move, together in one picture: hills, land, house, barn
function gardenBack(look, season, time) {
  const key = [season, time, JSON.stringify(look)].join("|");
  if (key === gs.backKey) return gs.back;
  const house = GARDEN_ART.house(look, season, time), barn = GARDEN_ART.barn(season, time);
  const parts = [[GARDEN_ART.hills(season), 0, 0, 760, 200], [GARDEN_ART.land(season), 0, 0, 760, 400], [house.picture, 0, 0, 260, 225], [barn.picture, 554, 0, 210, 225]];
  const images = parts.map(([url]) => gardenImg(url));
  if (!images.every(Boolean)) return gs.back;             // still loading: the old one, for a blink
  const back = document.createElement("canvas"), g = back.getContext("2d");
  back.width = GARDEN_W * 2;
  back.height = GARDEN_H * 2;
  g.imageSmoothingEnabled = false;
  g.scale(2, 2);
  parts.forEach(([, x, y, w, h], i) => g.drawImage(images[i], x, y, w, h));
  Object.assign(gs, { back, backKey: key, lights: house.lights.concat(barn.lights) });
  return back;
}

// The light of the hour, as a color to multiply with (white = no change). In between, they blend.
const GARDEN_LIGHT = [[0, 102, 119, 187], [5, 102, 119, 187], [6, 255, 226, 212], [8, 255, 255, 255], [16.5, 255, 255, 255], [18.5, 255, 210, 176], [19.5, 190, 160, 185], [21, 102, 119, 187], [24, 102, 119, 187]];
const GARDEN_GREY = { cloudy: "#e2e7ee", rainy: "#b4c0d2" };
function gardenLight() {
  const h = gameClockHours();   // game-clock.js
  let i = 0;
  while (i < GARDEN_LIGHT.length - 2 && GARDEN_LIGHT[i + 1][0] <= h) i++;
  const [h1, ...a] = GARDEN_LIGHT[i], [h2, ...b] = GARDEN_LIGHT[i + 1], t = keepBetween((h - h1) / (h2 - h1), 0, 1);
  return "rgb(" + a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(",") + ")";
}

function lightPool(x, y, r) {
  if (outOfView(x - r, r * 2, 0)) return;
  const g = gs.g, strength = skyTime() === "night" ? 0.85 : 0.4, light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, `rgba(255,196,100,${strength})`);
  light.addColorStop(0.45, `rgba(255,160,70,${strength * 0.38})`);
  light.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = light;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// The string lights: from the house to the trees to the barn
const GARDEN_STRINGS = [[240, 100, 290, 108, 11], [318, 108, 420, 134, 20], [436, 134, 492, 134, 9], [508, 134, 596, 112, 15]];
function drawStrings(dark, glow) {
  const g = gs.g, wind = gardenWind(), still = CALM_MOTION.matches;
  for (const [x0, y0, x1, y1, sag] of GARDEN_STRINGS) {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0), y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * (sag + (still ? 0 : Math.sin(gs.T * 1.1 + x0) * wind * 0.8)), bulb = (x - x0) % 13 === 7;
      if (glow) { if (bulb) lightPool(x, y + 2, 13); continue; }
      g.fillStyle = "#4a3a35";
      g.fillRect(x, y, 1, 1);
      if (!bulb) continue;
      g.fillStyle = dark ? "#fff0b8" : ["#ffe08a", "#ffb0a0", "#ffe08a", "#a8dcc8"][Math.floor((x - x0) / 13) % 4];
      g.fillRect(x - 1, y + 1, 3, 3);
    }
  }
}

function gardenOval(x, y, rx, ry, color, line = false) {
  const g = gs.g;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 7);
  if (line) { g.strokeStyle = color; g.stroke(); } else { g.fillStyle = color; g.fill(); }
}
const gardenShadow = (x, y, r) => gardenOval(x, y, r, r * 0.28, "rgba(30,40,20,.25)");

// Everyone here, with the picture they show right now (character.js and live.js keep it up to date)
function gardenPeople() {
  const people = [{ el: character.el, x: character.x, y: character.y, doing: character.state }];
  for (const [id, ghost] of Object.entries(live.ghosts)) people.push({ el: ghost.el, x: ghost.x, y: ghost.y, ghost: true, doing: live.others[id] ? live.others[id].doing : "idle" });
  for (const p of people) {
    const sprite = p.el.querySelector(".sprite"), seat = GARDEN_SEATS[p.doing];
    p.url = sprite.style.backgroundImage.slice(5, -2);    // url("...")
    p.flip = sprite.classList.contains("flip");
    p.seat = seat && Math.hypot(p.x - seat.x, p.y - seat.y) < 3 ? p.doing : null;
  }
  return people;
}

function drawGardenSwing(people) {
  const g = gs.g, rider = people.find((p) => p.seat === "gardenSwing"), img = rider && gardenImg(rider.url);
  if (rider && rider.ghost) gs.swing = Math.max(gs.swing, 0.2);
  g.save();
  g.translate(335, 142);
  g.rotate(CALM_MOTION.matches ? 0 : Math.sin(gs.T * 2.1) * gs.swing);
  g.fillStyle = "#c8573f"; g.fillRect(-15, 54, 30, 4);
  g.fillStyle = "#e57a5e"; g.fillRect(-15, 54, 30, 1);
  if (img) g.drawImage(img, -16, 18, 32, 48);
  g.fillStyle = "#d9c49a"; g.fillRect(-14, 0, 1.5, 55); g.fillRect(12.5, 0, 1.5, 55);
  g.restore();
}

let gardenFontName = "";
function drawBit(b) {
  const g = gs.g, s = b.s || 14;
  g.globalAlpha = keepBetween((b.life - b.t) * 3, 0, 1);
  if (b.text) {
    gardenFontName = gardenFontName || getComputedStyle(document.body).fontFamily;
    if (b.icon) putPicture(iconPicture(b.icon), b.x - 16, b.y - 8, 15, 15);
    Object.assign(g, { font: "900 12px " + gardenFontName, lineWidth: 3, lineJoin: "round", strokeStyle: "#3c2615", fillStyle: "#fff", textAlign: b.icon ? "left" : "center" });
    g.strokeText(b.text, b.x + 1, b.y + 4);
    g.fillText(b.text, b.x + 1, b.y + 4);
  } else if (b.icon) putPicture(iconPicture(b.icon), b.x - s / 2, b.y - s / 2, s, s);
  else if (b.fish) putPicture(GARDEN_ART.living.fish, b.x - 7, b.y - 4.5, 14, 9, b.flip);
  else if (b.star) {
    const r = 2 + Math.sin(b.t * 9) * 0.8;
    g.fillStyle = "#fff3b0";
    g.fillRect(b.x - r, b.y - 0.5, r * 2, 1);
    g.fillRect(b.x - 0.5, b.y - r, 1, r * 2);
  } else { g.fillStyle = b.color; g.fillRect(b.x, b.y, s, s); }
  g.globalAlpha = 1;
}

// The small bubble over an animal: what it wants, or what it has for you (golden)
function drawAnimalWish(x, y, icon, ready) {
  const g = gs.g, edge = ready ? "#f3ab38" : "#8a5c36";
  y = gardenSnap(y + (CALM_MOTION.matches ? 0 : Math.sin(gs.T * 2.4 + x * 0.01) * (ready ? 1.5 : 0.6)));
  gardenOval(x, y, 10, 9.5, edge);
  g.fillRect(x - 2, y + 7, 4, 5);
  gardenOval(x, y, 8.8, 8.3, "#fff8e6");
  g.fillRect(x - 1, y + 7, 2, 4);
  putPicture(iconPicture(icon), x - 7, y - 7, 14, 14);
}

function drawGarden(view) {
  const g = gs.g, T = gs.T, still = CALM_MOTION.matches, season = currentSeason(), weather = weatherLook(), time = skyTime(), wind = gardenWind();
  const dark = time === "night" || time === "dusk", art = GARDEN_ART.living;
  const back = gardenBack(view.look, season, time);
  if (!back) return;                                      // the pictures are still loading (a blink)
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.imageSmoothingEnabled = false;
  g.save();
  g.beginPath();
  g.rect(gs.cam, 0, gs.vw, GARDEN_H);
  g.clip();                                               // only the part on the screen

  // Sky and clouds, then everything that stands still
  const sky = gardenImg(GARDEN_ART.sky(weather, time));
  if (sky) g.drawImage(sky, 0, 0, GARDEN_W, 200);
  GARDEN_ART.cloudSpots(weather).forEach(([x, y, size], i) => {
    const w = 75 * size;
    putPicture(GARDEN_ART.cloud(weather, time), gardenSnap((x * 1.4 + (still ? 0 : T) * (3 + i) * wind * 0.7) % (GARDEN_W + w) - w), y - 14, w, 33 * size);
  });
  g.drawImage(back, 0, 0, GARDEN_W, GARDEN_H);
  const mill = GARDEN_ART.MILL;
  putPicture(GARDEN_ART.wheelTail(), mill.x + 2, mill.y - 5, 20, 9);
  putPicture(GARDEN_ART.wheel(still ? 0 : Math.floor(gs.wheel) % 4), mill.x - 11, mill.y - 11, 22, 22);
  for (let i = 0; i < 5 && !still; i++) {                 // smoke from the chimney
    const t = (T * 0.16 + i / 5) % 1, r = 3 + t * 7;
    g.globalAlpha = (1 - t) * 0.55;
    gardenOval(194 + Math.sin(t * 6 + i) * 4 + t * 16 * wind, 8 - t * 26, r, r * 0.75, "#f4f1ee");
  }
  g.globalAlpha = 1;

  const people = gardenPeople();
  drawGardenSwing(people);
  putBending(GARDEN_ART.tree("oak", season), 239, 48, 130, 120, 1.5 * wind, 0);
  APPLE_TREE_X.forEach((x, i) => putBending(GARDEN_ART.tree("apple", season, !view.picked[i]), x - 65, 92, 130, 120, 1.3 * wind, 4 + i * 1.2));
  drawStrings(dark, false);
  g.lineWidth = 1;
  for (const r of gs.rings) {
    if (r.t < 0) continue;
    g.globalAlpha = keepBetween(1 - r.t / 1.6, 0, 1) * 0.8;
    gardenOval(r.x, r.y, 2 + r.t * 9, (2 + r.t * 9) * 0.32, "#dff1fb", true);
  }
  g.globalAlpha = 1;
  drawGardenBeds(view, season);
  gs.bits.forEach((b) => { if (b.lying) drawBit(b); });

  // Everything that stands up, from the back to the front
  const all = standingThings(view, people, art);
  all.sort((a, b) => a.y - b.y).forEach((thing) => thing.draw());

  // The flowers in front move in the wind; the fence on the right doesn't
  g.save(); g.beginPath(); g.rect(0, 340, 391, 60); g.clip();
  putBending(GARDEN_ART.front(season), 0, 361, GARDEN_W, 40, 1.2 * wind, 1);
  g.restore();
  g.save(); g.beginPath(); g.rect(390, 340, GARDEN_W, 60); g.clip();
  putPicture(GARDEN_ART.front(season), 0, 361, GARDEN_W, 40);
  g.restore();
  gs.bits.forEach((b) => { if (!b.lying && !b.top) drawBit(b); });

  // The light: the hour, the clouds, then the lamps
  g.globalCompositeOperation = "multiply";
  for (const color of [gardenLight(), GARDEN_GREY[weather]]) if (color) { g.fillStyle = color; g.fillRect(gs.cam, 0, gs.vw, GARDEN_H); }
  if (dark) {
    g.globalCompositeOperation = "screen";
    for (const l of gs.lights) lightPool(l.x + l.w / 2, l.y + l.h / 2, Math.max(l.w, l.h) * 1.25 + 4);
    drawStrings(dark, true);
  }
  g.globalCompositeOperation = "source-over";
  drawGardenAir(g, T, season, time, weather);

  // Over everyone: how long each bed needs, what the animals want, little texts, where you tapped
  view.beds.forEach((bed, i) => { if (bedGrowing(bed)) drawBedTime(bed, BED_PLACES[i]); });
  if (view.mine) GARDEN_ANIMALS.forEach((kind) => drawWishOf(kind, view.animals[kind]));
  if (view.mine && view.stand) {                          // somebody swapped with you? (a heart: it's new, come and see)
    const done = view.stand.find((crate) => crate.by);
    if (done || isNewUnlock("stand")) drawAnimalWish(STAND_PLACE.x, STAND_PLACE.y - 82, done ? done.want : "heart", true);
  }
  gs.bits.forEach((b) => { if (b.top) drawBit(b); });
  if (gs.mark.t > 0) {
    const m = gs.mark;
    g.globalAlpha = m.t;
    g.lineWidth = 1.5;
    gardenOval(m.x, m.y, 10 - m.t * 5, (10 - m.t * 5) * 0.4, "#fff8e0", true);
    g.globalAlpha = 1;
  }
  g.restore();
}

// The small sign on a bed that grows: the time left (2026-12-24, players' feedback). "2h05", "12m", "40s": the same in every language
function bedTimeText(ms) {
  const seconds = Math.max(1, Math.ceil(ms / 1000)), minutes = Math.ceil(seconds / 60);
  if (seconds < 60) return seconds + "s";
  return minutes < 60 ? minutes + "m" : Math.floor(minutes / 60) + "h" + String(minutes % 60).padStart(2, "0");
}
function drawBedTime(bed, place) {
  if (outOfView(place.x, 72, 4)) return;
  const g = gs.g, w = 38, h = 13, x = place.x + 36 - w / 2, y = place.y + 25;
  const grown = keepBetween((Date.now() - bed.planted) / (bed.ready - bed.planted), 0, 1);
  gardenFontName = gardenFontName || getComputedStyle(document.body).fontFamily;
  g.fillStyle = "#8a5c36"; g.fillRect(x - 1, y, w + 2, h); g.fillRect(x, y - 1, w, h + 2);
  g.fillStyle = "#fff6dc"; g.fillRect(x, y, w, h);
  g.fillStyle = "#cfe3a8"; g.fillRect(x, y + h - 2, w, 2);              // how far it is
  g.fillStyle = "#5e9e4f"; g.fillRect(x, y + h - 2, w * grown, 2);
  Object.assign(g, { font: "900 10px " + gardenFontName, fillStyle: "#4a2c17", textAlign: "center" });
  g.fillText(bedTimeText(bed.ready - Date.now()), x + w / 2, y + 9);
}

function drawWishOf(kind, mood) {
  if (mood !== "gift" && mood !== "hungry") return;
  const a = gs.herd.find((other) => other.kind === kind);
  if (kind !== "ducks" && (!a || a.eat > 0 || a.want)) return;
  const at = kind === "ducks" ? { x: gs.ducks.x, y: gs.ducks.y - 26 } : { x: a.x, y: a.y - a.p.h - 11 };
  drawAnimalWish(at.x, at.y, (mood === "gift" ? animalGift : animalFood)(kind)[0], mood === "gift");
}

// The beds: dry or wet earth, or a wild patch (look.clear: being cleared, from left to right)
function drawGardenBeds(view, season) {
  const g = gs.g, part = (x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(); g.restore(); };
  view.beds.forEach((bed, i) => {
    const b = BED_PLACES[i], look = bedLook(i), rich = !!bed.fert;
    if (bed.own || look.clear) {
      putPicture(GARDEN_ART.bed(false, rich), b.x, b.y, 72, 32);
      if (look.wet > 0.01) part(b.x, b.y, 72 * Math.min(1, look.wet), 32, () => putPicture(GARDEN_ART.bed(true, rich), b.x, b.y, 72, 32));
    }
    if (!bed.own) part(b.x + 72 * look.clear, b.y - 10, 72, 46, () => putPicture(GARDEN_ART.wild(season), b.x, b.y - 6, 72, 40, i % 3 === 1));
  });
}

// [{ y (its feet: who is in front), draw() }]
function standingThings(view, people, art) {
  const g = gs.g, T = gs.T, still = CALM_MOTION.matches, all = [];
  for (const t of GARDEN_THINGS) { const p = art.things[t.kind], now = t.kind === "scarecrow" ? scarecrowPicture(art.things) : p.a; all.push({ y: t.y, draw: () => putPicture(now, t.x - p.w / 2, t.y - p.h + 2, p.w, p.h) }); }
  if (view.stand) all.push({ y: STAND_PLACE.y, draw: () => drawStand(view.stand) });   // farm-stand.js
  view.beds.forEach((bed, i) => {
    if (!bed.crop) return;
    const b = BED_PLACES[i], pop = keepBetween((T - bedLook(i).grewAt) / 0.4, 0.2, 1), img = gardenImg(GARDEN_ART.crop(bed.crop, bedAge(bed)));
    if (!img || outOfView(b.x, 72, 20)) return;
    PLANT_SPOTS.forEach(([x, y], n) => all.push({ y: b.y + y, draw: () => {
      g.save();
      g.translate(b.x + x, b.y + y);
      g.rotate(still ? 0 : Math.sin(T * 1.7 + b.x * 0.05 + n) * 0.035);
      g.scale(1, pop);
      g.drawImage(img, -12, -34, 24, 36);
      g.restore();
    } }));
  });
  for (const a of gs.herd) {
    const pose = a.eat > 0 ? (Math.floor(a.eat / 0.3) % 3 ? "eat" : "a") : a.moving ? (Math.floor(T / (a.want ? 0.1 : 0.2)) % 2 ? "a" : "b") : T % 5 + a.p.w % 3 > 6.8 ? "blink" : "a";
    all.push({ y: a.y, draw: () => putPicture(a.p[pose], gardenSnap(a.x - a.p.w / 2), gardenSnap(a.y - a.p.h + 2), a.p.w, a.p.h, a.flip) });
  }
  for (const p of people) {
    if (p.seat === "gardenSwing") continue;               // drawn on the swing
    all.push({ y: p.y, draw: () => { if (!p.seat) gardenShadow(p.x, p.y - 1, 11); putPicture(p.url, gardenSnap(p.x - 16), gardenSnap(p.y - 48), 32, 48, p.flip); } });
  }
  for (const p of Object.values(gs.pets)) {
    const sprite = PET_SPRITES[p.pet.species], w = sprite.w * PET_HOME_SCALE, h = sprite.h * PET_HOME_SCALE;
    const pose = p.go ? "" : T % 6 < 2 && Math.floor(T / 0.25) % 2 ? "wag" : T % 4 > 3.85 ? "blink" : "";
    const picture = petPicture(p.pet.species, getPetCoats(p.pet.species).find((c) => c.id === p.pet.coat), p.pet.eyes, p.pet.eyeColor, p.go ? 1 + Math.floor(p.walk / 0.12) % 2 : 0, pose);
    all.push({ y: p.y - 0.5, draw: () => { gardenShadow(p.x, p.y - 1, w * 0.36); putPicture(picture, gardenSnap(p.x - w / 2), gardenSnap(p.y - h), w, h, p.left); } });
  }
  if (view.animals.ducks) [0, 1.5, 2.5].forEach((late, i) => {
    const d = duckAt(i, late);
    all.push({ y: i ? d.y : d.y + 0.1, draw: () => {
      g.fillStyle = "rgba(230,245,255,.5)";
      g.fillRect(d.x - (i ? 5 : 9), d.y, i ? 10 : 18, 1);
      if (i) putPicture(art.duckling, gardenSnap(d.x - 6), gardenSnap(d.y - 8), 12, 10, d.flip);
      else putPicture(art.duck, gardenSnap(d.x - 10), gardenSnap(d.y - 14), 20, 16, d.flip);
    } });
  });
  if (view.animals.hens) gs.chicks.forEach((c) => all.push({ y: c.y, draw: () => putPicture(art.chicks[c.go ? Math.floor(T / 0.1) % 2 : 0], gardenSnap(c.x - 6), gardenSnap(c.y - 11), 12, 12, c.flip) }));
  const c = gs.crow;
  const pose = c.mode === "fly" ? (c.k > 0.75 && c.k < 0.9 ? "fly0" : "fly" + Math.floor(T / 0.11) % 2)
    : c.peck > 0 ? (Math.floor(c.peck / 0.18) % 2 ? "peck" : "stand") : c.tx !== null ? (Math.floor(T / 0.1) % 2 ? "step" : "stand") : "stand";
  all.push({ y: c.mode === "fly" ? 999 : c.z + 0.2, draw: () => {
    if (c.mode === "ground") gardenShadow(c.x, c.y - 1, 7);
    putPicture(art.crow[pose], gardenSnap(c.x - (c.flip ? 15 : 13)), gardenSnap(c.y - 22), 28, 24, c.flip);
  } });
  return all;
}

// Rain, snow, fireflies, butterflies and bees, falling leaves
const GARDEN_BUGS = Array.from({ length: 14 }, (_, i) => ({ x: 20 + hash(i * 3.1) * 720, y: 220 + hash(i * 7.7) * 160, p: hash(i) * 9, c: ["#ffffff", "#ffd35a", "#ff9ec4", "#9fd0f5"][i % 4] }));
function drawGardenAir(g, T, season, time, weather) {
  const { cam, vw } = gs, wrap = (v, size) => ((v % size) + size) % size;
  const dot = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  if (weather === "snowy") {
    g.globalAlpha = 0.8;
    for (let i = 0; i < 190; i++) { const s = 1 + i % 3 * 0.5; dot("#ffffff", wrap(i * 97 + Math.sin(T * 0.7 + i) * 12 + T * 5, GARDEN_W), wrap(i * 53 + T * (16 + i % 5 * 4), GARDEN_H), s, s); }
  } else if (weather === "rainy") {
    g.strokeStyle = "rgba(215,230,248,.5)";
    g.lineWidth = 0.8;
    g.beginPath();
    for (let i = 0; i < 130; i++) { const x = cam + wrap(i * 71.3 - T * 60, vw), y = wrap(i * 47.7 + T * 330, GARDEN_H); g.moveTo(x, y); g.lineTo(x - 2, y + 10); }
    g.stroke();
    for (let i = 0; i < 26; i++) {                         // splashes on the ground
      const c = Math.floor(T * 3 + i * 0.37), x = cam + wrap(c * 137.5 + i * 91, vw), y = 214 + wrap(c * 53 + i * 37, 176), color = "rgba(230,240,252,.6)";
      dot(color, x - 2, y - 1, 1, 1); dot(color, x + 2, y - 1, 1, 1); dot(color, x - 1, y, 3, 0.7);
    }
  } else if (time === "night" && season !== "winter") {
    for (const b of GARDEN_BUGS) {                         // fireflies
      const x = b.x + Math.sin(T * 0.4 + b.p) * 16, y = b.y - 20 + Math.cos(T * 0.5 + b.p) * 9;
      g.globalAlpha = keepBetween(Math.sin(T * 1.6 + b.p) * 0.9, 0, 1);
      dot("rgba(230,255,120,.3)", x - 1.5, y - 1.5, 5, 5);
      dot("#f4ffb0", x, y, 2, 2);
    }
  } else if (time !== "night" && (season === "spring" || season === "summer")) {
    GARDEN_BUGS.slice(0, 4).forEach((b) => {               // butterflies
      const x = b.x + Math.sin(T * 0.5 + b.p) * 40, y = b.y - 24 + Math.sin(T * 1.3 + b.p) * 10, w = 1 + Math.abs(Math.sin(T * 9 + b.p)) * 2;
      dot(b.c, x - w, y - 1, w, 3); dot(b.c, x + 1, y - 1, w, 3); dot("#3a2a22", x, y - 1, 1, 3);
    });
    for (let i = 0; i < 3; i++) {                          // bees
      const x = 260 + Math.sin(T * 1.9 + i * 2) * (10 + i * 3), y = 196 + Math.cos(T * 2.6 + i * 1.7) * (6 + i * 2);
      dot("#e8b020", x, y, 2, 1.5); dot("#3a2a1a", x + 0.7, y, 0.6, 1.5); dot("rgba(255,255,255,.8)", x + 0.5, y - 1, 1.2, 1);
    }
  } else if (season === "fall") {
    for (let i = 0; i < 12; i++) dot(["#d9772b", "#e0a83a", "#b8482c"][i % 3], wrap(i * 83 + Math.sin(T + i) * 18 + T * 9, GARDEN_W), wrap(i * 61 + T * (13 + i % 4 * 3), GARDEN_H), 3, 2);
  }
  g.globalAlpha = 1;
}
