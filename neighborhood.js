// =========================================================
// NEIGHBORHOODS
// The city has neighborhoods of 10 lots each (5 for now, see city-map.js).
// A neighborhood seen from above shows its houses; click one to visit.
// You can clean a neighbor's leaves, repair storm damage, and "like" houses.
//
// For now every other player is MADE UP (always the same ones), and
// their leaves, damage, visits and likes live in YOUR save. Later
// they'll be real players and the server will keep everyone's houses.
//
// PLAYERS WHO STOP PLAYING: after 30 days without logging in, their
// house leaves the map and the lot shows a "Free" sign. Their data is
// kept; when they come back they get a lot again (IDEAS.md).
//
// SECURITY NOTE: names are shown with textContent or escapeHtml,
// never as raw HTML, so a name like "<script>" can't run code.
// =========================================================

// The neighborhoods of the city. Yours is the first one.
const NEIGHBORHOODS = [
  { id: "nh0", name: "Maple Street" },
  { id: "nh1", name: "Oak Avenue" },
  { id: "nh2", name: "Pine Road" },
  { id: "nh3", name: "Cedar Lane" },
  { id: "nh4", name: "Birch Way" },
];
const MY_NEIGHBORHOOD = "nh0";
const MY_LOT = 2;   // the first lot of a street (0-4 = top row, 5-9 = bottom row): yours when you play alone
// Your lot: on a real street the server gives everybody one, the same on every map (real-neighbors.js).
// It's in the save, so your house doesn't jump around while the street loads.
const myLot = () => (LOT_ORDER.includes(state.neighborhood.myLot) ? state.neighborhood.myLot : MY_LOT);

// The neighborhood shown on the map right now, and the house being visited
let currentNeighborhood = MY_NEIGHBORHOOD;
let visitingId = null;

const PAGE_OPENED = Date.now();

// Names for the made-up players. Your street keeps its 9 neighbors
// (with the same ids as before, so old saves still match).
const MY_STREET = [
  // [name, hours since the last login]: online, active, away, inactive, moved out
  ["Ana", 0.05], ["Bruno", 5], ["Carla", 30], ["Diego", 1], ["Elena", 90],
  ["Felipe", 12], ["Gabi", 400], ["Hugo", 800], ["Iris", 2],
];
// Your street's specialists: [trait, level]. Fixed (not random), so your street always has
// someone who can build anything up to level 6 for you (hire.js). Same order as MY_STREET.
// Each neighbor's house level when you move in (1 Cottage ... 5 Mansion, house-look.js).
// A mix, so there's always a bigger house to look up to. They grow over the days (npcs.js).
const STREET_HOUSES = [3, 2, 1, 2, 4, 1, 2, 1, 5];

const STREET_SKILLS = [
  ["gardening", 4], ["carpentry", 7], ["tailoring", 7], ["engineering", 6], ["engineering", 8],
  ["cooking", 6], ["tailoring", 5], ["fishing", 3], ["farming", 5],
];
const OTHER_NAMES = ["Lucas", "Sofia", "Mateus", "Julia", "Rafael", "Bia", "Theo", "Laura", "Pedro",
  "Nina", "Leo", "Clara", "Davi", "Lia", "Enzo", "Maya", "Caio", "Alice", "Noah", "Vitoria", "Omar",
  "Yuki", "Priya", "Kofi", "Zara", "Mei", "Sam", "Ivy", "Max", "Luna", "Kai", "Tomas", "Ines", "Ravi"];

// A look for a made-up player, the same every time (hash instead of random).
// Their FACE only uses the first styles of each list (how many there were before 2026-12-23), so
// neighbors you already know keep their face when we add new ones.
const FIRST_LOOKS = { face: 10, eyes: 10, nose: 5, mouth: 5, hairStyle: 10, beard: 6, accessory: 11, skin: 6, hair: 6 };
function lookFromSeed(seed) {
  let look = {};
  let k = 0;
  for (const field in LOOK_OPTIONS) {
    const options = LOOK_OPTIONS[field];
    const list = (Array.isArray(options) ? options : Object.keys(options)).slice(0, FIRST_LOOKS[field]);
    look[field] = list[Math.floor(hash(seed * 3.3 + k++) * list.length)];
  }
  if (hash(seed + 0.77) < 0.6) look.beard = "none";
  if (hash(seed + 0.41) < 0.5) look.accessory = "none";   // decorations are less common
  if (hash(seed + 0.19) < 0.7) look.hat = "none";
  if (hash(seed + 0.29) < 0.9) look.back = "none";
  // Half of them have a STYLE: a whole outfit (appearance.js). Goth, fairy tale, sporty...
  const sets = Object.values(OUTFITS);
  if (hash(seed + 0.63) < 0.5) look = { ...look, ...sets[Math.floor(hash(seed * 1.7 + 0.5) * sets.length)].look };
  return look;
}

// The 9 neighbors of your street have looks we CHOSE (2026-12-23): they are the first people everybody
// meets, and the random mix gave Ana a mustache and angry eyes. Each fits their job and personality.
// Same order as MY_STREET. What isn't here (nothing now) would come from lookFromSeed.
const STREET_LOOKS = [
  // Ana, cheerful gardener, your guide
  { skin: "#5c3a21", face: "round", eyes: "happy", nose: "button", mouth: "smile", hairStyle: "afro", hair: "#2b1d14", beard: "none", accessory: "hoops", hat: "flowerCrown",
    top: "sundress", shirt: "#e9c46a", bottom: "skirt", pants: "#e9c46a", shoes: "sandals", back: "none", eyeColor: "#5b3a24" },
  // Bruno, grumpy carpenter with a big heart
  { skin: "#c68642", face: "square", eyes: "angry", nose: "wide", mouth: "flat", hairStyle: "short", hair: "#4a2c1a", beard: "full", accessory: "none", hat: "beanie",
    top: "shirt", shirt: "#e76f51", bottom: "jeans", pants: "#3d5a80", shoes: "boots", back: "none", eyeColor: "#8a5a2b" },
  // Carla, artsy, hunts treasures at the thrift market
  { skin: "#ffdbac", face: "heart", eyes: "lashes", nose: "dot", mouth: "lips", hairStyle: "wavy", hair: "#d64545", beard: "none", accessory: "freckles", hat: "beret",
    top: "cardigan", shirt: "#2a9d8f", bottom: "longSkirt", pants: "#8a5a3b", shoes: "leather", back: "none", eyeColor: "#4f8a4a" },
  // Diego, sporty, up early to fish
  { skin: "#8d5524", face: "oval", eyes: "normal", nose: "long", mouth: "grin", hairStyle: "buzz", hair: "#2b1d14", beard: "stubble", accessory: "none", hat: "cap",
    top: "jersey", shirt: "#3d5a80", bottom: "shorts", pants: "#264653", shoes: "sneakers", back: "none", eyeColor: "#5b3a24" },
  // Elena, nerdy engineer with the big house
  { skin: "#5c3a21", face: "oval", eyes: "big", nose: "button", mouth: "smirk", hairStyle: "locs", hair: "#2b1d14", beard: "none", accessory: "roundGlasses", hat: "none",
    top: "sweater", shirt: "#9b5de5", bottom: "cargo", pants: "#8a5a3b", shoes: "boots", back: "none", eyeColor: "#5b3a24" },
  // Felipe, shy cook
  { skin: "#e0ac69", face: "long", eyes: "sleepy", nose: "pointy", mouth: "smile", hairStyle: "curly", hair: "#2b1d14", beard: "mustache", accessory: "none", hat: "none",
    top: "chefJacket", shirt: "#e76f51", bottom: "pants", pants: "#264653", shoes: "leather", back: "none", eyeColor: "#8a5a2b" },
  // Gabi, artsy: the street's goth, and the sweetest person on it
  { skin: "#fbe6d4", face: "round", eyes: "smoky", nose: "dot", mouth: "smile", hairStyle: "spaceBuns", hair: "#8a5bd1", beard: "none", accessory: "choker", hat: "none",
    top: "corset", shirt: "#9b5de5", bottom: "laceSkirt", pants: "#9b5de5", shoes: "platforms", back: "none", eyeColor: "#8a5bd1" },
  // Hugo, grumpy old fisherman
  { skin: "#c68642", face: "wide", eyes: "small", nose: "wide", mouth: "flat", hairStyle: "bald", hair: "#8e9aaf", beard: "braided", accessory: "none", hat: "bucketHat",
    top: "puffer", shirt: "#3f6b45", bottom: "overalls", pants: "#3d5a80", shoes: "rain", back: "none", eyeColor: "#7b8794" },
  // Iris, sporty farmer in the mansion
  { skin: "#c68642", face: "diamond", eyes: "sparkly", nose: "button", mouth: "grin", hairStyle: "braids", hair: "#e0762f", beard: "none", accessory: "none", hat: "strawHat",
    top: "crop", shirt: "#ef476f", bottom: "overalls", pants: "#3d5a80", shoes: "rain", back: "none", eyeColor: "#4f8a4a" },
];

// Made-up "About me" texts, so every player has their own personality
const PLAYER_BIOS = [
  "Coffee first, crafting second. Ask me about chairs!",
  "I fish every morning at the pier. Best spot in the city, don't tell anyone.",
  "New here! Looking for friends to help with leaves and storms.",
  "My garden is my pride. Visit and leave a like :)",
  "Saving gold for the biggest sofa in Maple Bay.",
  "Thrift store hunter. One day I'll find something legendary.",
  "I help everyone in my neighborhood. Hearts > gold.",
  "Night owl. If my lights are on, come say hi.",
  "Future mayor? Maybe. First I need a better desk.",
  "Recycling is life. I turn scrap into treasure.",
  "Quiet neighbor, loud music. Sorry!",
  "I collect flowers of every color. Still missing purple.",
  "Working from home and loving it.",
  "Back after a long break! Did I miss anything?",
  "Farmer at heart. Fresh crops every week.",
];

// Makes one made-up player and their house.
//   i = a number that makes everything about them different (and always the same)
function makePlayer(i, id, name, neighborhood, lot, hoursAway) {
  const street = id.startsWith("n");   // one of your 9 street neighbors
  const pick = (list, salt) => list[Math.floor(hash(i * 13.7 + salt) * list.length)];
  const choices = SCENE_COLOR_CHOICES.yard;   // the same colors players can pick (scenes.js)
  const types = Object.keys(DECORATION_LOOKS).filter((id) => RULES.decorations.items[id].event !== "street");   // (weekly prizes: only real streets win them)
  const decorations = [];
  const count = 2 + Math.floor(hash(i + 0.3) * 5);     // 2 to 6 decorations
  for (let d = 0; d < count; d++) {
    const type = pick(types, d * 3.1);
    const looks = DECORATION_LOOKS[type];
    const colors = { ...looks.colors };
    if (type === "flowers") colors.petals = pick(PETAL_COLORS, d);
    decorations.push({
      id: id + "-" + d,                                 // unique, like every object
      name: RULES.decorations.items[type].name,
      type: type,
      x: Math.max(0, Math.min(WORLD.width - FURNITURE_SPRITES[type].w, looks.x + Math.round((hash(i * 7 + d) - 0.5) * 300))),
      y: looks.y,
      colors: colors,
    });
  }
  decorations.push({ id: id + "-mail", name: "Mailbox", type: "mailbox", x: 356, y: 272,
    colors: { box: pick(["#3d5a80", "#2b2d42", "#9c3d3d"], 5), flag: "#e63946" } });

  return {
    id: id,                                   // used in the save (leaves, damage, visits)
    playerId: 1000 + i,                       // the number you can search for
    name: name,
    neighborhood: neighborhood,
    lot: lot,
    lastLogin: PAGE_OPENED - hoursAway * 3600000,
    look: street ? { ...STREET_LOOKS[i] } : lookFromSeed(i),
    bio: PLAYER_BIOS[Math.floor(hash(i * 3.3 + 7) * PLAYER_BIOS.length)],
    // Their best trait and their level in it (hire.js). Your street: fixed; the rest of the city: random.
    // (13 = how many skills there were at first: so nobody's specialty changes. The last 3 are all Commerce now)
    specialty: street ? STREET_SKILLS[i][0] : RULES.traits[Math.min(10, Math.floor(hash(i * 6.1 + 4) * 13))].id,
    baseSkill: street ? STREET_SKILLS[i][1] : RULES.hiring.npcLevels[0] + Math.floor(hash(i * 8.3 + 5) * (RULES.hiring.npcLevels[1] - RULES.hiring.npcLevels[0] + 1)),
    get skillLevel() { return npcSkillLevel(this); },   // npcs.js: it grows over the days
    // Their house level (1-5): your street fixed, the rest of the city random. It grows too (npcs.js)
    baseHouse: street ? STREET_HOUSES[i] : 1 + Math.floor(hash(i * 2.7 + 9) * 4),
    get houseLevel() { return npcHouseLevel(this); },
    get houseStyle() { return npcHouseStyle(this); },   // house-look.js: walls and roof that fit their house
    get secondFloor() { return this.houseLevel >= 5 && hash(this.playerId * 1.7) > 0.5; },   // some mansions have one
    hearts: 4 + Math.floor(hash(i * 5.1 + 2) * 60),
    baseVisits: 3 + Math.floor(hash(i * 2.2 + 1) * 80),   // visits from other (made-up) players
    baseLikes: Math.floor(hash(i * 4.4 + 3) * 30),
    colors: { walls: pick(choices.walls, 1), roof: pick(choices.roof, 2), door: pick(choices.door, 3) },
    decorations: decorations,
    // Personality, loves, dislikes, birthday (neighbors.js). Your street gets a fixed mix.
    ...makePersonality(i, id.startsWith("n"), pick),
  };
}

// Every made-up player in the city
const PLAYERS = [];
MY_STREET.forEach(([name, hours], i) => {
  PLAYERS.push(makePlayer(i, "n" + i, name, MY_NEIGHBORHOOD, i < MY_LOT ? i : i + 1, hours));
});
NEIGHBORHOODS.slice(1).forEach((nh, k) => {
  for (let lot = 0; lot < RULES.neighborhood.houses; lot++) {
    const i = 20 + k * 10 + lot;
    if (hash(i + 0.1) < 0.25) continue;                       // an empty lot
    // Most played recently; some are away, a few left long ago
    const roll = hash(i * 9.9);
    const hours = roll < 0.7 ? hash(i) * 40 : roll < 0.85 ? 80 + hash(i) * 200 : roll < 0.93 ? 400 : 900;
    PLAYERS.push(makePlayer(i, "h" + (k + 1) + "-" + lot, OTHER_NAMES[(k * 10 + lot) % OTHER_NAMES.length], nh.id, lot, hours));
  }
});

// ---------------------------------------------------------
// Players and houses
// ---------------------------------------------------------

// Has this player been away so long that their house left the map?
// (Or a real player took their lot, a friend or you: real-neighbors.js. Then they're gone too.)
const stoppedPlaying = (player) => (Date.now() - player.lastLogin) / 86400000 >= RULES.activity.freeLotDays;
function isMovedOut(player) {
  return stoppedPlaying(player) || isReplacedByFriend(player);
}

// The made-up neighbors of ANY real street, as everybody sees them (street-visit.js, city.js):
// the ones whose lot no player took. born = when the street started: their houses grow with its age.
function streetBots(takenLots, born, neighborhood) {
  return PLAYERS.filter((p) => p.neighborhood === MY_NEIGHBORHOOD && !stoppedPlaying(p) && !takenLots.includes(p.lot)).map((p) => {
    const bot = { ...p, neighborhood, bot: true, houseLevel: npcHouseLevel(p, bornDay(born)) };   // npcs.js
    return { ...bot, houseStyle: npcHouseStyle(bot), secondFloor: bot.houseLevel >= 5 && hash(p.playerId * 1.7) > 0.5 };
  });
}

// YOU, in the same shape as the made-up players
function myPlayer() {
  return {
    id: "me",
    playerId: state.playerId,
    name: state.name,
    neighborhood: MY_NEIGHBORHOOD,
    lot: myLot(),
    lastLogin: state.loginLog[0] || Date.now(),
    look: state.character.look,
    bio: state.bio,
    specialty: bestTrait() ? bestTrait().id : null,      // phone.js
    hearts: state.friendship,
    baseVisits: 0,
    baseLikes: 0,
    colors: state.yard.colors,
    houseLevel: houseLevel(),                    // house.js: 1 Cottage ... 5 Mansion
    houseStyle: state.yard.style,                // house-look.js: walls and roof
    building: !!state.house.building,            // scaffolding while a room is built
    secondFloor: hasSecondFloor(),               // house.js: upstairs rooms
    decorations: state.yard.objects,
    mine: true,
  };
}

// Adds what changes over time to a player's house: leaves, damage, visits, likes
function withHouseInfo(player) {
  return {
    ...player,
    leaves: leafPlace(player.id).leaves.length,   // leaves.js
    damage: damageOf(player.id),
    visits: player.baseVisits + (state.neighborhood.visits[player.id] || 0),
    likes: player.baseLikes + (state.neighborhood.likes[player.id] ? 1 : 0),
    liked: !!state.neighborhood.likes[player.id],
    ...(player.real ? friendLikes(player) : {}),   // a real friend: the real likes (street-social.js)
  };
}

// The houses on a neighborhood's map (players who moved out aren't there)
function housesIn(neighborhoodId) {
  const people = PLAYERS.filter((p) => p.neighborhood === neighborhoodId && !isMovedOut(p));
  if (neighborhoodId === GUEST_STREET) return guestStreet ? guestHouses() : [];   // street-visit.js
  if (neighborhoodId === MY_NEIGHBORHOOD) people.unshift(myPlayer(), ...street.friends);   // + real friends (real-neighbors.js)
  return people.map(withHouseInfo);
}

// Your MADE-UP neighbors (not you, not real friends): the neighbor systems use this
// (requests, chat, quests), and they must never speak for a real friend
function myNeighbors() {
  return housesIn(MY_NEIGHBORHOOD).filter((house) => !house.mine && !house.real);
}

// Any house in the city by its id (or undefined)
function findHouse(id) {
  if (id === "me") return withHouseInfo(myPlayer());
  const friend = findFriend(id);                      // real-neighbors.js
  if (friend) return withHouseInfo(friend);
  if (guestHouse(id)) return guestHouseInfo(guestHouse(id));   // street-visit.js: a neighbor of our friend
  const player = PLAYERS.find((p) => p.id === id && !isMovedOut(p));
  return player ? withHouseInfo(player) : undefined;
}

// The house being visited (or null)
function visitedHouse() {
  return visitingId ? findHouse(visitingId) || null : null;
}

function neighborhoodName(id) {
  if (id === MY_NEIGHBORHOOD && typeof myCustomStreetName === "function" && myCustomStreetName()) return myCustomStreetName();   // real-neighbors.js: the name your street picked
  const nh = NEIGHBORHOODS.find((n) => n.id === id);
  return nh ? nh.name : "?";
}

// Where a lot's mini house goes on the map (top-left corner, world pixels)
function lotPosition(lot) {
  return { x: (lot % 5) * 128 + 20, y: lot < 5 ? 52 : 206 };
}

// ---------------------------------------------------------
// The neighborhood scene (scenes.js calls this to draw the extras)
// ---------------------------------------------------------

// Shows a neighborhood's map. highlightId = a house to make blink (search)
function showNeighborhood(neighborhoodId, highlightId) {
  if (!NEIGHBORHOODS.some((n) => n.id === neighborhoodId) && !(neighborhoodId === GUEST_STREET && guestStreet)) return;
  currentNeighborhood = neighborhoodId;
  if (currentScene === "neighborhood") currentScene = null;   // so enterScene redraws
  enterScene("neighborhood");
  if (highlightId) {
    const el = document.querySelector(`[data-house="${CSS.escape(highlightId)}"]`);
    if (el) el.classList.add("highlight");   // blinks (style.css)
  }
}

function drawNeighborhoodExtras(roomEl) {
  const houses = housesIn(currentNeighborhood);
  for (let lot = 0; lot < RULES.neighborhood.houses; lot++) {
    const house = houses.find((h) => h.lot === lot);
    if (house) drawMiniHouse(roomEl, house);
    else drawFreeLot(roomEl, lot);
  }

  // Cars driving along both streets: 2 per street, one each way
  STREETS.forEach((street, s) => {
    for (let i = 0; i < 2; i++) {
      const goingLeft = i === 1;
      const car = carElement(carPicture(CAR_COLORS[(s * 2 + i) % CAR_COLORS.length]));   // street-life.js: headlights at night
      car.className += " scene-extra car" + (goingLeft ? " left" : "");
      const y = goingLeft ? street.road + 1 : street.road + 15;   // two lanes
      car.style.top = worldY(y);
      car.style.zIndex = y + 14;
      car.style.animationDuration = (7 + s * 2 + i * 3) + "s";
      car.style.animationDelay = (-(s * 3 + i * 5)) + "s";
      roomEl.appendChild(car);
    }
  });

  drawCloudShadows(roomEl);
  drawStreetOnMap(roomEl);   // street.js: the park (click to go there), lamps, drains, the clock tower
  drawStreetPeople();        // street-people.js: friends online, where they are
}

// One house on the map, with its owner's name and some chimney smoke
function drawMiniHouse(roomEl, house) {
  const pos = lotPosition(house.lot);
  const el = document.createElement("div");
  el.className = "scene-extra mini-house" + (house.mine ? " mine" : "");
  el.dataset.house = house.id;
  el.style.left = worldX(pos.x - MINI_OFFSET);   // house-look.js: room on both sides for wings
  el.style.top = worldY(pos.y);
  el.style.width = worldX(MINI_HOUSE.w);
  el.style.height = worldY(MINI_HOUSE.h);
  el.style.zIndex = pos.y + MINI_HOUSE.h;
  el.style.backgroundImage = "url(" + miniHousePicture(house) + ")";
  // At night its lit windows glow over the dark map (game-clock.js addGlow)
  if (lightsAreOn()) {
    for (const l of lastPictureLights) {
      addGlow(roomEl, pos.x - MINI_OFFSET + l.x - l.w, pos.y + l.y - l.h, l.w * 3, l.h * 3, "window");
    }
  }
  el.title = house.mine ? "Your house" : "Visit " + house.name + (house.real ? " (a real player)" : "") + " · last login " + timeAgo(house.lastLogin);
  el.addEventListener("click", () => (house.mine ? enterScene("yard") : visitHouse(house.id)));
  roomEl.appendChild(el);

  // The owner's name over the roof (textContent: never run a name as HTML)
  const label = document.createElement("div");
  label.className = "scene-extra house-label" + (house.mine ? " mine" : "") + (house.real ? " real" : "");   // real = a friend (mint)
  label.dataset.label = house.id;
  label.style.left = worldX(pos.x + 44);   // over the middle of the house
  label.style.top = worldY(pos.y - 4);
  label.style.zIndex = 800;
  roomEl.appendChild(label);
  fillHouseLabel(label, house);
  drawDamageBadge(roomEl, house);

  if (house.mine || hash(house.lot + 0.7) > 0.4) {
    const smoke = document.createElement("div");
    smoke.className = "scene-extra smoke";
    smoke.style.left = worldX(pos.x + 63);
    smoke.style.top = worldY(pos.y - 2);
    smoke.style.animationDelay = (-hash(house.lot) * 3) + "s";
    roomEl.appendChild(smoke);
  }
}

// An empty lot with a "FREE" sign: a new player can move in here
function drawFreeLot(roomEl, lot) {
  const pos = lotPosition(lot);
  const el = document.createElement("div");
  el.className = "scene-extra free-lot";
  el.style.left = worldX(pos.x);
  el.style.top = worldY(pos.y);
  el.style.width = worldX(FREE_LOT_W);
  el.style.height = worldY(MINI_HOUSE.h);
  el.style.zIndex = pos.y + MINI_HOUSE.h;
  el.style.backgroundImage = "url(" + freeLotPicture() + ")";
  el.title = guestStreet ? "A free lot" : "Free lot: a new neighbor can move in here";
  roomEl.appendChild(el);
}

// Big soft cloud shadows drifting by (the city map uses them too)
function drawCloudShadows(roomEl) {
  if (currentWeather() === "rainy") return;   // it's all grey in the rain
  for (let i = 0; i < 2; i++) {
    const cloud = document.createElement("div");
    cloud.className = "scene-extra cloud-shadow";
    cloud.style.top = (15 + i * 45) + "%";
    cloud.style.animationDelay = (-i * 14) + "s";
    cloud.style.animationDuration = (currentWeather() === "windy" ? 14 : 30) + "s";
    roomEl.appendChild(cloud);
  }
}

// STORM DAMAGE (cozy art pass 3): a round bubble with the disaster's icon (flood, hurricane) floats
// over the roof of a damaged house, so you see at a glance who needs help. (It used to be painted
// on the house: water and holes, hard to read at this size.) Clicks go through to the house.
function drawDamageBadge(roomEl, house) {
  const old = roomEl.querySelector(`[data-badge="${CSS.escape(house.id)}"]`);
  if (old) old.remove();
  if (!house.damage) return;
  const pos = lotPosition(house.lot);
  const badge = document.createElement("div");
  badge.className = "scene-extra damage-badge " + house.damage;
  badge.dataset.badge = house.id;
  badge.innerHTML = pixelIcon(house.damage);   // a fixed icon, not player text
  badge.style.left = worldX(pos.x + 14);
  badge.style.top = worldY(pos.y + 10);
  badge.style.zIndex = 799;
  roomEl.appendChild(badge);
}

// The label: the name and "(you)" for your house
function fillHouseLabel(label, house) {
  label.textContent = house.name + (house.mine ? " (you)" : "");
  // A colored dot: green = active, yellow = away, grey = inactive (state.js)
  // (a real friend playing RIGHT NOW: a bright "online" dot, live.js)
  const status = house.real && isOnlineNow(house.id) ? "online" : activityStatus(house.lastLogin);
  label.insertAdjacentHTML("afterbegin", `<span class="status-dot ${status}"></span>`);
  label.classList.toggle("inactive", status === "inactive");
}

// Updates the mini houses and labels in place (leaves fell, a storm hit...),
// without restarting the cars' animations. main.js calls it every second.
function refreshNeighborhood() {
  if (currentScene !== "neighborhood") return;
  for (const house of housesIn(currentNeighborhood)) {
    const el = document.querySelector(`[data-house="${house.id}"]`);
    const image = "url(" + miniHousePicture(house) + ")";
    if (el && el.style.backgroundImage !== image) {
      el.style.backgroundImage = image;
      fillHouseLabel(document.querySelector(`[data-label="${house.id}"]`), house);
      drawDamageBadge(document.getElementById("room"), house);
    }
  }
}

// After you change your name (Profile app)
function refreshNeighborhoodLabels() {
  const label = document.querySelector('[data-label="me"]');
  if (label) fillHouseLabel(label, findHouse("me"));
}

// ---------------------------------------------------------
// Visiting, visit counts and likes
// ---------------------------------------------------------
function visitHouse(id) {
  if (id === "me" || !findHouse(id)) return;          // only real houses, not yours
  track(id.startsWith("u-") ? "visit:player" : "visit:neighbor");   // metrics.js
  visitingId = id;
  if (isGuestNeighbor(id)) {                          // street-visit.js: just looking, nothing to count in our save
    if (currentScene === "visit") currentScene = null;
    return enterScene("visit");
  }
  // Count the visit (just tracked for now; later: "most visited house" ranking)
  const visits = state.neighborhood.visits;
  visits[id] = (Object.hasOwn(visits, id) ? visits[id] : 0) + 1;
  saveState();
  noteDaily("visit");                                 // daily.js
  growLeaves(id);                                     // leaves fell while you were away (leaves.js)
  if (currentScene === "visit") currentScene = null;  // so enterScene redraws for the new house
  enterScene("visit");
}

// Like (or un-like) a house. One like per house per player.
function toggleLike(id) {
  if (id === "me" || !findHouse(id) || isGuestNeighbor(id)) return;   // you can't like your own house
  track("like");   // metrics.js
  if (findFriend(id)) return likeFriendHouse(id);     // a real friend: once a day, on the server (street-social.js)
  const likes = state.neighborhood.likes;
  if (Object.hasOwn(likes, id)) delete likes[id];
  else { likes[id] = true; noteDaily("like"); }   // daily.js
  saveState();
  drawScenePanel();
}

// ---------------------------------------------------------
// Natural disasters (they hit houses in YOUR neighborhood)
// ---------------------------------------------------------

// The damage on a house: null, "flood" or "hurricane"
function damageOf(houseId) {
  const damage = state.neighborhood.damage;
  return Object.hasOwn(damage, houseId) ? damage[houseId] : null;   // hasOwn: not "__proto__"!
}

// When the weather changes (weather.js): maybe a storm hits ONE house.
// SECURITY NOTE: this roll happens in the browser for now. With real
// neighbors, the server must roll it, or one player could break (or
// protect) houses by editing the game.
function rollDisaster(weather) {
  for (const type in RULES.disasters) {
    const disaster = RULES.disasters[type];
    // Storm safety (street.js): drains and windbreak trees make it rarer
    if (disaster.weather !== weather || Math.random() >= disaster.chance * (1 - streetEffect("fewerStorms"))) continue;
    // Not already damaged. Your house is safe until you meet the neighbors (level 5,
    // unlocks.js): a new player shouldn't need repairs before they know how.
    const safe = housesIn(MY_NEIGHBORHOOD).filter((house) => !house.damage && (!house.mine || isUnlocked("street")));
    if (safe.length === 0) return;
    hitHouse(pickRandom(safe).id, type);
    return;   // one disaster at a time
  }
}

// A storm hits a house (also used by the dev panel).
function hitHouse(houseId, type) {
  const house = findHouse(houseId);
  if (!house || !Object.hasOwn(RULES.disasters, type)) return;
  state.neighborhood.damage[houseId] = type;
  saveState();
  const who = house.mine ? "your house" : house.name + "'s house";
  // Say WHERE to repair (playtest: "the hurricane notification gave no button, I found Repair by chance")
  notify(RULES.disasters[type].name + " hit " + who + "! " + (house.mine
    ? "Go to your yard (🏠 button) and use the Repair panel at the top right."
    : "Visit their house on the map: the Repair panel there earns you hearts."));
  if (house.mine) showMessage("🌪️ " + RULES.disasters[type].name + " hit your house! Repair it from your yard.");
  devLog("Disaster: " + type + " -> " + houseId);
  redrawIfShowing(houseId);
}

// What a repair costs you: nothing for a Firefighter (careers.js)
const repairCost = (type) => (careerEffect("repair") ? {} : RULES.disasters[type].repair);

// Says why you can't repair a house, or "" if you can.
function whyCantRepair(houseId) {
  const type = damageOf(houseId);
  if (!type) return "Nothing to repair";
  const cost = repairCost(type);
  for (const thing in cost) {
    const missing = cost[thing] - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Needs " + missing + " more " + thing;
  }
  return "";
}

// Pays and repairs. Fixing a NEIGHBOR's house also gives you XP and hearts.
function repairHouse(houseId) {
  const house = findHouse(houseId);
  if (!house || whyCantRepair(houseId) !== "") return;   // check again: never trust the click
  track("repair");   // metrics.js

  const cost = repairCost(house.damage);
  for (const thing in cost) {
    if (thing === "gold") addGold(-cost[thing]);
    else addResource(thing, -cost[thing]);
  }
  delete state.neighborhood.damage[houseId];
  if (!house.mine) {
    addTraitXp(RULES.repairXp.trait, RULES.repairXp.xp);
    addFriendship(RULES.friendship.repair);   // helping a neighbor = hearts (ranking.js)
    noteNeighborHelped();                     // weekly-goal.js: counts for the street
  }
  saveState();
  updateHud();
  const text = house.mine
    ? "🔨 Repaired! Your house is as good as new."
    : "🔨 " + house.name + " thanks you! +" + RULES.repairXp.xp + " " + getTrait(RULES.repairXp.trait).name
      + " XP, +" + RULES.friendship.repair + " hearts";
  notify(text);
  showMessage(text);   // on screen too (the playtest: "repairing gave no feedback")
  playSound("coins");
  redrawIfShowing(houseId);
}

// Clears every disaster (dev panel)
function clearDisasters() {
  state.neighborhood.damage = {};
  saveState();
  drawRoom();
}

// Redraws the scene if it shows this house (its yard, or the neighborhood)
function redrawIfShowing(houseId) {
  const showing = currentScene === "neighborhood"
    || (currentScene === "yard" && houseId === "me")
    || (currentScene === "visit" && houseId === visitingId);
  if (showing) drawRoom();
}

// ---------------------------------------------------------
// The scene panel: a small wooden sign under the HUD.
//   neighborhood map -> its name and free lots
//   a yard           -> whose it is, last login, visits, likes, repairs
//   the city map     -> city-map.js draws it
// ---------------------------------------------------------
// On a phone the sign folds into a small tab after a moment: it covered half the sky.
// In the park it starts folded (the notice board says the same). Tap the tab: it opens again.
const PANEL_OPEN_MS = 8000;
const panelFold = { place: "", until: 0 };
function drawScenePanel() {
  const panel = document.getElementById("scene-panel"), tab = document.getElementById("scene-panel-tab");
  fillScenePanel(panel);
  const place = currentScene + "|" + visitingId;
  if (panelFold.place !== place) {
    panelFold.place = place;
    panelFold.until = currentScene === "park" ? 0 : Date.now() + PANEL_OPEN_MS;
  }
  const folded = isMobile() && !panel.hidden && ["park", "visit", "tour", "friendGarden"].includes(currentScene) && Date.now() > panelFold.until;
  panel.classList.toggle("folded", folded);
  tab.hidden = !folded;
  const icon = currentScene === "park" ? "🌳" : "📋";
  if (tab.dataset.icon !== icon) { tab.dataset.icon = icon; tab.textContent = icon; }
}

function fillScenePanel(panel) {
  // On the map the panel sits over the first road, not over the top row's name labels (playtest)
  panel.classList.toggle("on-map", currentScene === "neighborhood");
  if (currentScene === "city") return drawCityPanel(panel);              // city-map.js
  if (currentScene === "neighborhood") return drawNeighborhoodPanel(panel);
  if (currentScene === "job") return drawJobPanel(panel);                 // help-jobs.js
  if (currentScene === "park") return drawParkPanel(panel);               // street.js
  if (currentScene === "friendGarden") return drawFriendGardenPanel(panel);   // garden-friends.js
  if (currentScene === "tour") return drawTourPanel(panel);               // friend-helpers.js: they need a specialist

  const house = currentScene === "visit" ? visitedHouse()
    : currentScene === "yard" ? findHouse("me") : null;
  panel.hidden = !house || (!house.damage && house.mine);
  if (panel.hidden) return;

  // main.js calls this every second: only rebuild when something changed,
  // so a click on a button never gets lost
  const signature = ["yard", house.id, house.leaves > 0, house.damage, whyCantRepair(house.id), house.liked, house.likes,
    house.mine ? "" : friendJobSignature(house.id), house.real || house.bot ? guestYardHtml(house.id) : ""].join("|");
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;

  panel.innerHTML = "";
  if (!house.mine) {
    const title = document.createElement("b");
    title.textContent = house.name + "'s house";   // a player name: textContent only
    panel.appendChild(title);
    const seen = document.createElement("div");
    seen.className = "small";
    seen.innerHTML = `<span class="status-dot ${activityStatus(house.lastLogin)}"></span> `;
    seen.append("Last login: " + timeAgo(house.lastLogin));
    panel.appendChild(seen);
    // Visits and likes, with the like button
    const guestNeighbor = isGuestNeighbor(house.id);   // street-visit.js: no likes or leaves, just hello
    const social = document.createElement("div");
    social.className = "social-row";
    social.innerHTML = `
      <span class="small">${pixelIcon("visits")} ${house.visits} visits</span>
      <button class="like-button ${house.liked ? "liked" : ""}" data-like="${house.id}"
        title="${house.real ? (house.liked ? "You liked it today" : "Like this house (once a day)") : house.liked ? "Remove your like" : "Like this house"}">${pixelIcon("like")} ${house.likes}</button>`;
    if (!guestNeighbor) panel.appendChild(social);
    // A real friend: send them a gift (street-social.js)
    if (house.real) social.insertAdjacentHTML("beforeend", `<button class="gift-button" data-gift="${house.id}" title="Send a gift">${pixelIcon("gift")}</button>`);
    const hint = document.createElement("div");
    hint.className = "small";
    hint.textContent = house.leaves ? "Click the leaves to help clean up!" : "The yard is clean.";
    if (!guestNeighbor) panel.appendChild(hint);
    if (house.real) panel.insertAdjacentHTML("beforeend", friendJobBoxHtml(house.id) + guestYardHtml(house.id));   // friend-helpers.js, street-visit.js
    else if (house.bot) panel.insertAdjacentHTML("beforeend", guestYardHtml(house.id));   // a bot on the street we visit: the way back
  }
  if (house.damage) {
    const reason = whyCantRepair(house.id);
    const box = document.createElement("div");
    box.className = "repair-box";
    box.innerHTML = `
      <div>${pixelIcon(house.damage)} <b>${RULES.disasters[house.damage].name} damage!</b></div>
      <div class="small">${careerEffect("repair") ? "🚒 You're a Firefighter: free!" : `Repair: ${costHtml(repairCost(house.damage))}`}</div>
      <button class="craft-button" data-repair="${house.id}" ${reason ? "disabled" : ""}>${reason || "Repair"}</button>`;
    panel.appendChild(box);
  }
}

// The neighborhood map's sign: its name and how many lots are free
function drawNeighborhoodPanel(panel) {
  if (guestStreet) { panel.hidden = false; return drawGuestMapPanel(panel); }   // street-visit.js
  const houses = housesIn(currentNeighborhood).length;
  const free = RULES.neighborhood.houses - houses;
  const signature = ["nh", currentNeighborhood, houses].join("|");
  panel.hidden = false;
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  panel.innerHTML = `
    <b>${pixelIcon("map")} ${neighborhoodName(currentNeighborhood)}</b>
    <div class="small">${houses} houses · ${free} free lot${free === 1 ? "" : "s"}</div>
    <div class="small">${currentNeighborhood === MY_NEIGHBORHOOD
      ? "Your neighborhood" + (RULES.elections.open ? " · Leader: " + escapeHtml(currentLeaderName()) : "")   // election.js
      : "Click a house to visit"}</div>`;
}

// Connects the panel's buttons and the map button. main.js calls this once.
function setupNeighborhood() {
  const keepOpen = () => { panelFold.until = Date.now() + PANEL_OPEN_MS * 2; drawScenePanel(); };
  document.getElementById("scene-panel-tab").addEventListener("click", keepOpen);
  document.getElementById("scene-panel").addEventListener("pointerdown", keepOpen);   // you're using it: a little longer
  document.getElementById("scene-panel").addEventListener("click", (event) => {
    const repair = event.target.closest("[data-repair]");
    const like = event.target.closest("[data-like]");
    if (repair) repairHouse(repair.dataset.repair);
    if (like) toggleLike(like.dataset.like);
    const gift = event.target.closest("[data-gift]");
    if (gift) openGiftPanel(gift.dataset.gift);   // street-social.js
    cityPanelClick(event);   // city-map.js: its own buttons
  });
  document.getElementById("map-button").addEventListener("click", () => showNeighborhood(MY_NEIGHBORHOOD));
  document.getElementById("map-button").innerHTML = pixelIcon("map");
}
