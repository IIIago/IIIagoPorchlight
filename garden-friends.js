// =========================================================
// OTHER PEOPLE'S BACK GARDENS (2026-12-19)
// Go through the gate in a friend's or a neighbor's front yard. You can walk around, sit on the swing,
// say hi to the animals, and WATER their beds: it saves them time, and you get a heart for each.
//
//   - a real friend or street neighbor: their garden comes with their house (real-neighbors.js), and the
//     server counts the watering (supabase/24-back-garden.sql). They hear about it the next time they play,
//     or right away if they're online ("Maya watered 3 of your beds!").
//   - a made-up neighbor: everyone has their own garden, always the same for the same moment (no server).
//
// The scene is the same one as yours (garden-scene.js); friendGardenView() tells it what to draw.
//
// SECURITY: a friend's garden is data from another browser: cleanGarden() keeps only real crops, real
// animals and sane times. Nothing of theirs can be taken. The server checks every watering: friends and
// neighbors only, the bed really grows, 3 beds in a garden and 12 in all per day.
// =========================================================

const friendGarden = {
  id: null,           // whose: "u-..." or "n3"
  garden: null,       // { beds, animals } in this device's clock
  left: null,         // how many beds we can still water here today (null = asking)
  loadedAt: 0,
  notReady: false,    // true = 24-back-garden.sql wasn't run yet
};
const FRIEND_GARDEN_REFRESH_MS = 30000;

// ---------------------------------------------------------
// MY garden, small, for my friends (real-neighbors.js makeSnapshot)
//   beds: 0 = wild, 1 = empty, or [crop, planting number, ready (server seconds), watered, helped]
// ---------------------------------------------------------
function gardenSnapshot() {
  if (!gardenOpen()) return null;
  return {
    beds: state.garden.beds.map((bed) => (!bed.own ? 0 : !bed.crop ? 1
      : [bed.crop, bed.id, Math.round((bed.ready + online.clockOffset) / 10000) * 10, bed.water ? 1 : 0, bed.help ? 1 : 0])),
    animals: GARDEN_ANIMALS.filter((id) => state.garden.animals[id].own),
    fav: favoriteCrop(),                                                 // farm-stand.js
    stand: standSnapshot(),
  };
}

// A friend's garden, rebuilt: only real things. Returns { beds, animals, fav, stand } or null (they don't have one yet)
function cleanGarden(raw) {
  if (!isObject(raw) || !Array.isArray(raw.beds)) return null;   // real-neighbors.js
  const now = Date.now();
  const beds = Array.from({ length: RULES.garden.beds }, (_, i) => {
    const bed = raw.beds[i];
    if (!Array.isArray(bed)) return emptyBed(bed === 1 || i < RULES.garden.startBeds);
    const [crop, id, readyAt, water, help] = bed;
    if (!GARDEN_CROPS.includes(crop) || !Number.isSafeInteger(id) || !Number.isFinite(readyAt)) return emptyBed(true);
    const ready = Math.min(readyAt * 1000 - online.clockOffset, now + getGrowMs(crop, 0));
    return { ...emptyBed(true), crop, id, ready, planted: ready - getGrowMs(crop, 0), water: water === 1, help: help === 1 ? "?" : null };
  });
  return { beds, animals: GARDEN_ANIMALS.filter((id) => Array.isArray(raw.animals) && raw.animals.includes(id)),
    fav: GARDEN_CROPS.includes(raw.fav) ? raw.fav : null, stand: cleanFriendStand(raw.stand) };   // farm-stand.js
}

// A garden never closes again. If a copy of a friend's house comes without it (an old game open on their
// other device, a short answer from the server), keep the one we saw before.
const seenGardens = {};
function keepGarden(userId, garden) {
  if (garden) seenGardens[userId] = garden;
  return garden || (Object.hasOwn(seenGardens, userId) ? seenGardens[userId] : null);
}

// ---------------------------------------------------------
// A MADE-UP neighbor's garden: worked out from their number and the clock, different for everyone
// ---------------------------------------------------------
function npcGarden(player) {
  const n = player.playerId, g = RULES.garden, now = Date.now();
  const level = Math.max(1, player.houseLevel || 1), owned = Math.min(g.beds, g.startBeds + Math.floor((level - 1) * 1.5 + hash(n * 2.3) * 2));
  const favorite = GARDEN_CROPS.indexOf(npcFavorite(player));            // most of their beds: the crop they love (farm-stand.js)
  const beds = Array.from({ length: g.beds }, (_, i) => {
    if (i >= owned) return emptyBed(false);
    const mix = hash(n * 1.7 + i * 3.3) < 0.55 ? favorite : Math.floor(hash(n * 9.1 + i * 7.7) * GARDEN_CROPS.length);
    const crop = GARDEN_CROPS[mix], grow = getGrowMs(crop, 0), round = grow * 1.5;   // it grows, waits a bit ready, then again
    const start = Math.floor(now / round + hash(n * 3.9 + i)) * round - hash(n * 3.9 + i) * round;
    if (now > start + round * 0.92) return emptyBed(true);
    const bed = { ...emptyBed(true), crop, planted: start, ready: start + grow, id: Math.round(start / 1000) };
    bed.water = hash(bed.id * 0.37 + i) < 0.4;                           // some they watered themselves
    if (watersOf(player.id).includes(i + ":" + bed.id)) bed.help = "You";
    return bed;
  });
  const animals = ["hens", ...["ducks", "pig", "cow"].filter((id, i) => hash(n * 4.7 + i * 2.9) < 0.25 + level * 0.12)];
  return { beds, animals, fav: GARDEN_CROPS[favorite], stand: standOpen() ? npcStand(player) : null };
}
// Today's beds we watered there: ["3:1790000000", ...]
const watersOf = (id) => (state.garden && state.garden.npc.day === questDay() && Object.hasOwn(state.garden.npc.beds, id) ? state.garden.npc.beds[id] : []);
const npcWatersToday = () => (state.garden.npc.day === questDay() ? Object.values(state.garden.npc.beds).flat().length : 0);
const npcLeft = (id) => Math.max(0, Math.min(RULES.garden.friends.bedsPerGarden - watersOf(id).length, RULES.garden.friends.npcBedsPerDay - npcWatersToday()));

// ---------------------------------------------------------
// Going there
// ---------------------------------------------------------
// Is there a gate in this yard? (scenes.js: the visit scene)
function hasGardenGate(house) {
  if (!house || isGuestNeighbor(house.id)) return false;                 // street-visit.js: a stranger's garden stays private
  return house.real ? !!house.garden : gardenOpen() && isStreetNeighbor(house.id);
}
function drawFriendGate(roomEl) {
  const house = visitedHouse();
  if (hasGardenGate(house)) drawGardenGate(roomEl, "Their back garden", goToFriendGarden);   // garden.js
}

function goToFriendGarden() {
  const house = visitedHouse();
  if (!hasGardenGate(house)) return;
  Object.assign(friendGarden, { id: house.id, garden: house.real ? house.garden : npcGarden(house), left: house.real ? null : npcLeft(house.id), loadedAt: 0 });
  enterScene("friendGarden");
  track("garden:visit");   // metrics.js
  loadFriendGarden();
  loadFriendStand(house.id);   // farm-stand.js
}

// garden-scene.js: what to draw. (Made-up gardens follow the clock: worked out again once a second)
function friendGardenView() {
  const house = visitedHouse();
  if (!house) return null;
  if (friendGarden.id !== house.id) Object.assign(friendGarden, { id: house.id, garden: house.real ? house.garden : npcGarden(house), left: house.real ? null : npcLeft(house.id), loadedAt: 0 });
  if (!friendGarden.garden) return null;
  return { mine: false, beds: friendGarden.garden.beds, look: friendGarden.look = friendGarden.look && friendGarden.lookOf === house.id ? friendGarden.look : lookOfFriend(house),
    animals: Object.fromEntries(friendGarden.garden.animals.map((id) => [id, "making"])), picked: Array(APPLE_TREES).fill(false),
    stand: friendGarden.garden.stand && standOpen() ? friendCrates() : null };   // farm-stand.js
}
function lookOfFriend(house) { friendGarden.lookOf = house.id; return houseLook(house); }   // house-look.js

// A fresh copy from the server: what grows now, what was watered, how much we can still do
async function loadFriendGarden() {
  const id = friendGarden.id;
  if (!isRealId(id) || !online.user) return;
  friendGarden.loadedAt = Date.now();
  try {
    const answer = await online.backend.gardenVisit(userIdOf(id));
    if (friendGarden.id !== id || !isObject(answer)) return;
    const garden = cleanGarden(answer.garden);
    if (garden) friendGarden.garden = garden;
    for (const pair of Array.isArray(answer.helped) ? answer.helped : []) {
      const bed = Array.isArray(pair) && friendGarden.garden.beds[pair[0]];
      if (bed && bed.crop && bed.id === Number(pair[1])) bed.help = bed.help || "?";
    }
    friendGarden.left = clampNumber(answer.left, 0, RULES.garden.friends.bedsPerGarden, 0);
    friendGarden.notReady = false;
  } catch (error) {
    friendGarden.notReady = missingInDatabase(error);                    // my-street.js
    friendGarden.left = 0;
  }
  drawScenePanel();
}

// main.js: every second
function friendGardenTick() {
  // In their front yard: their garden can arrive a moment after you (then the gate appears)
  if (currentScene === "visit" && !document.querySelector(".garden-gate")) drawFriendGate(document.getElementById("room"));
  if (currentScene !== "friendGarden" || !friendGarden.id) return;
  if (isRealId(friendGarden.id)) { if (Date.now() - friendGarden.loadedAt > FRIEND_GARDEN_REFRESH_MS && !gs.now) { loadFriendGarden(); loadFriendStand(friendGarden.id); } }
  else {
    friendGarden.garden = npcGarden(visitedHouse());
    friendGarden.left = npcLeft(friendGarden.id);
  }
}

// The sign at the top right (neighborhood.js): whose garden, and what you can do
function drawFriendGardenPanel(panel) {
  const house = visitedHouse(), left = friendGarden.left;
  panel.hidden = !house;
  if (panel.hidden) return;
  const signature = ["garden", house.id, left, friendGarden.notReady].join("|");
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  const text = friendGarden.notReady ? "Watering for friends isn't ready yet."
    : left === null ? "" : left > 0 ? `Tap a dry bed to water it for them. You can still water ${left} here today.` : "You watered all you can here today. Thank you!";
  panel.innerHTML = `<b>${pixelIcon("carrots")} <span data-no-translate></span></b><div class="small">${text}</div>`;
  panel.querySelector("[data-no-translate]").textContent = house.name;   // a player's name: as text
}

// The little sign by the house: back to the front yard
function drawFriendGardenExtras(roomEl) {
  const button = document.createElement("button");
  button.className = "scene-extra tour-button";
  button.innerHTML = pixelIcon("house") + " Front yard";
  button.style.left = worldX(12);
  button.style.top = worldY(196);
  button.addEventListener("click", () => enterScene("visit"));
  roomEl.appendChild(button);
}

// ---------------------------------------------------------
// Watering for them
// ---------------------------------------------------------
const canHelpBed = (bed) => bedGrowing(bed) && !bed.help;

function tapFriendBed(i) {
  const garden = friendGarden.garden, bed = garden.beds[i], place = BED_PLACES[i];
  const say = (text) => showGardenBubble(place.x + 36, place.y - 4, () => text, 3);
  if (!bed.own) return say("A wild patch");
  if (!bed.crop) return say("An empty bed");
  if (bedReady(bed)) return say("Ready to harvest!");
  if (friendGarden.notReady) return say("Watering for friends isn't ready yet.");
  if (bed.help) return say("A friend watered it already");
  if (friendGarden.left === null) return;                                // still asking the server
  if (friendGarden.left <= 0) return say("That's all for today. Thank you!");
  const id = friendGarden.id;
  const beds = bedsLike(i, (n) => canHelpBed(garden.beds[n])).slice(0, friendGarden.left);
  addGardenJobs(beds.map((n) => waterJob(n, () => friendGarden.id === id && friendGarden.left > 0 && canHelpBed(friendGarden.garden.beds[n]), () => waterForFriend(id, n))));
}

async function waterForFriend(id, i) {
  const bed = friendGarden.garden.beds[i];
  if (friendGarden.id !== id || !canHelpBed(bed)) return;
  bed.help = "You";                                                      // it looks wet at once
  friendGarden.left = Math.max(0, friendGarden.left - 1);
  if (isRealId(id)) {
    try {
      friendGarden.left = clampNumber(await online.backend.waterGarden(userIdOf(id), i, bed.id), 0, RULES.garden.friends.bedsPerGarden, 0);
      pingHelpers([userIdOf(id)]);                                       // friend-helpers.js: online now? They see it right away
    } catch (error) {
      friendGarden.notReady = missingInDatabase(error);
      friendGarden.loadedAt = 0;                                         // look again
      if (!friendGarden.notReady) showMessage(String(error.message || error));
      return drawScenePanel();
    }
  } else {
    // SECURITY: the limit again, from the save (a made-up neighbor: only in this browser)
    if (!state.garden || npcLeft(id) <= 0) return;
    state.garden.npc.beds[id] = [...watersOf(id), i + ":" + bed.id];
    addNeighborPoints(id, 1);                                            // neighbors.js: they like you a bit more
    noteNeighborHelped();                                                // weekly-goal.js
  }
  const hearts = RULES.garden.friends.hearts;
  addFriendship(hearts);                                                 // ranking.js: Street hearts (also saves)
  noteDaily("waterFor");                                                 // daily.js
  track("garden:helped");
  updateHud();
  if (currentScene === "friendGarden") gardenBit({ x: character.x, y: character.y - 54, vy: -20, life: 1.6, icon: "heart", text: "+" + hearts, top: true });
  playSound("good");
  drawScenePanel();
}

// ---------------------------------------------------------
// Friends watered MY beds (with every street refresh, and when one of them pings: friend-helpers.js)
// ---------------------------------------------------------
let askingGardenHelp = false;
async function refreshGardenHelp() {
  if (!online.user || !state.garden || askingGardenHelp || !online.backend.myGardenHelp) return;
  askingGardenHelp = true;
  try {
    // The server tells each one ONCE: never into an old game on another device (online.js)
    if (!(await isNewestGame())) return;
    const rows = await online.backend.myGardenHelp();
    const count = {};
    for (const row of (Array.isArray(rows) ? rows : []).slice(0, 200)) {
      const friend = typeof row.helper === "string" && findRealPerson("u-" + row.helper);
      const name = friend ? friend.name : typeof row.name === "string" && checkName(row.name) === "" ? row.name : "A friend";
      const bed = state.garden.beds[Number(row.bed)];
      if (bed && bed.crop && bed.id === Number(row.planted)) helpBed(bed, name, Date.parse(row.at) - online.clockOffset || Date.now());
      count[name] = (count[name] || 0) + 1;
    }
    for (const [name, beds] of Object.entries(count)) sayWhoWatered(name, beds);   // garden.js
    if (rows.length) saveState();
  } catch (error) {
    // 24-back-garden.sql wasn't run yet, or no internet: next time
  } finally {
    askingGardenHelp = false;
  }
}
