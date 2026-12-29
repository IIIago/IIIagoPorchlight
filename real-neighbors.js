// =========================================================
// REAL NEIGHBORS (multiplayer M2, 2026-12-12)
// Friends move onto your street: make a STREET (you get an invite
// code like "K7QM2P"), friends type the code, and their real houses
// appear on your map. Click one to visit their yard, knock for a
// house tour of their real rooms.
//
// How a friend gets a house: the server gives every player a LOT (supabase/27-same-street.sql), so
// "I live in front of Ana" is true on everybody's map. The made-up neighbor who was there "moves out"
// (isMovedOut in neighborhood.js), so the made-up neighbor systems
// (chat, requests, birthdays) never put fake words in a friend's mouth.
// Ana stays: she's the guide.
//
// Each player publishes a SNAPSHOT (makeSnapshot): name, look, house,
// yard, rooms. Never the email, the gold or the bag.
//
// SECURITY: a friend's snapshot is written in THEIR browser, so it
// could be anything. cleanFriend() rebuilds it from scratch: only real
// furniture types, colors that are really colors, numbers in range,
// names that pass checkName, and NEW ids (a piece's id becomes an HTML
// id, so a friend could otherwise break our page). Text is shown with
// textContent / escapeHtml, as always.
// =========================================================

// Who gives their lot to a friend, in order: the least active first. Never Ana (n0).
// Iris (n8) is the last one to leave: her finished house shows new players what a home can become.
const REPLACE_ORDER = ["n7", "n6", "n4", "n2", "n5", "n1", "n3", "n8"];
// The lots in the order players get them: the free one in the middle, then those neighbors' lots.
// (The same order is in 27-same-street.sql: public.free_lot)
const LOT_ORDER = [MY_LOT, ...REPLACE_ORDER.map((id) => PLAYERS.find((p) => p.id === id).lot)];

// Who lives where: { user id: lot }. rows = the street's people, the first to move in first.
// The server tells the lots; before 27 is run there are none, and the order of moving in decides.
function lotsOf(rows) {
  const lots = {}, taken = new Set();
  const people = rows.filter((row) => isObject(row) && typeof row.user_id === "string");
  const give = (row, lot) => { if (lot !== undefined) { lots[row.user_id] = lot; taken.add(lot); } };
  for (const row of people) if (LOT_ORDER.includes(row.lot) && !taken.has(row.lot)) give(row, row.lot);
  for (const row of people) if (lots[row.user_id] === undefined) give(row, LOT_ORDER.find((lot) => !taken.has(lot)));
  return lots;
}
const STREET_REFRESH_SECONDS = 60;    // look for friends' changes this often (technical, not a game rule)
const PROFILE_REFRESH_MINUTES = 5;    // publish at least this often, so "last seen" stays true

let street = {
  code: null,           // your street's invite code, or null
  friends: [],          // real players on it (in the same shape as made-up players)
  lastPublished: "",    // the snapshot text sent last
  lastPublishAt: 0,
  info: null,           // { host, name, removed } from the server (my-street.js), or null if we don't know
  notReady: false,      // true = the database doesn't know hosts yet (10-street-moves.sql)
  loaded: false,        // do we know yet if you have a street?
  signature: "",        // to redraw only when something changed
};

// ---------------------------------------------------------
// Your snapshot: what friends see of you
// ---------------------------------------------------------
function makeSnapshot() {
  const piece = (o) => ({ type: o.type, x: o.x, y: o.y, colors: o.colors, on: !!o.on, flip: !!o.flip, front: o.front || 0 });
  const rooms = {};
  for (const id of builtRooms()) {                        // house.js
    const room = roomData(id);
    rooms[id] = { colors: room.colors, look: roomLook(room), objects: room.objects.map(piece) };
  }
  const best = bestTrait();                               // phone.js
  return {
    v: 1,
    name: state.name,
    playerId: state.playerId,
    look: state.character.look,
    bio: state.bio,
    specialty: best ? best.id : null,
    skill: best ? getLevel(state.traits[best.id]) : 0,
    hearts: state.friendship,
    house: { level: houseLevel(), style: state.yard.style, colors: state.yard.colors, secondFloor: hasSecondFloor(), building: !!state.house.building },
    yard: state.yard.objects.map(piece),
    projects: Object.fromEntries(Object.keys(RULES.streetProjects.projects).map((id) => [id, projectProgress(id)])),   // street.js: my park, for a friend's visit (street-visit.js)
    rooms,
    build: buildSnapshot(),                               // builders.js: the helper at work in my house, for visitors
    garden: gardenSnapshot(),                             // garden-friends.js: what grows, for friends who water it
  };
}

// Sends your snapshot (with the cloud save, online.js), if it changed or it's been a while
async function publishProfile() {
  if (!online.user) return;
  const snapshot = makeSnapshot();
  const text = JSON.stringify(snapshot);
  const old = Date.now() - street.lastPublishAt > PROFILE_REFRESH_MINUTES * 60000;
  if (text === street.lastPublished && !old) return;
  await online.backend.saveProfile(snapshot);
  street.lastPublished = text;
  street.lastPublishAt = Date.now();
}

// ---------------------------------------------------------
// Cleaning a friend's snapshot (never trust it: see SECURITY above)
// ---------------------------------------------------------
const HEX_COLOR = /^#[0-9a-fA-F]{3,8}$/;
const clampNumber = (value, min, max, fallback) => (Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback);
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);

// Colors: the piece's default colors, replaced by the friend's only if they're real colors
function cleanColors(raw, defaults) {
  const colors = { ...defaults };
  if (!isObject(raw)) return colors;
  for (const key of Object.keys(raw).slice(0, 12)) {
    if (/^[a-zA-Z]{1,20}$/.test(key) && typeof raw[key] === "string" && HEX_COLOR.test(raw[key])) colors[key] = raw[key];
  }
  return colors;
}

// The name of a kind of furniture, from OUR rules (not from the friend)
function pieceName(type) {
  if (Object.hasOwn(RULES.crafting.recipes, type)) return RULES.crafting.recipes[type].name;
  if (Object.hasOwn(RULES.decorations.items, type)) return RULES.decorations.items[type].name;
  return type.charAt(0).toUpperCase() + type.slice(1);
}

// A list of furniture: real types only, inside the world, with new ids
function cleanPieces(list, max, idPrefix) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, max)
    .filter((o) => isObject(o) && typeof o.type === "string" && Object.hasOwn(FURNITURE_SPRITES, o.type))
    .map((o, n) => {
      const sprite = FURNITURE_SPRITES[o.type];
      // Every color a picture needs starts from a default (a missing one would break the drawing).
      // The mailbox is the only piece without a "looks" entry: it uses the starting yard's.
      const looks = (Object.hasOwn(FURNITURE_LOOKS, o.type) && FURNITURE_LOOKS[o.type])
        || (Object.hasOwn(DECORATION_LOOKS, o.type) && DECORATION_LOOKS[o.type])
        || createStartingYard().objects.find((start) => start.type === o.type) || { colors: {} };
      return {
        id: idPrefix + n,                                   // OUR id, never theirs
        name: pieceName(o.type),
        type: o.type,
        x: clampNumber(o.x, 0, WORLD.width - sprite.w, 0),
        y: clampNumber(o.y, 0, WORLD.height - sprite.h, 0),
        colors: cleanColors(o.colors, looks.colors),
        on: o.on === true,
        flip: o.flip === true,                              // turned around (layout.js)
        front: clampNumber(o.front, 0, 1e9, 0),             // who is in front (room.js pieceDepths)
      };
    });
}

// A look: each part must be a real option
function cleanLook(raw) {
  const look = {};
  for (const [field, options] of Object.entries(LOOK_OPTIONS)) {   // appearance.js
    const list = Array.isArray(options) ? options : Object.keys(options);
    look[field] = isObject(raw) && list.includes(raw[field]) ? raw[field] : list[0];
  }
  return look;
}

// One row from the database -> a player, like the made-up ones (neighborhood.js makePlayer)
//   lot = where their house is on the map (lotsOf)
function cleanFriend(row, lot) {
  if (!isObject(row) || typeof row.user_id !== "string" || !/^[0-9a-f-]{36}$/.test(row.user_id)) return null;
  const s = isObject(row.snapshot) ? row.snapshot : {};
  if (!LOT_ORDER.includes(lot)) lot = LOT_ORDER[1];          // (never Ana's)
  const npc = PLAYERS.find((p) => p.neighborhood === MY_NEIGHBORHOOD && p.lot === lot);
  const house = isObject(s.house) ? s.house : {};
  const prefix = "fr" + lot + "-";
  const level = clampNumber(house.level, 1, 5, 1);

  const rooms = {};
  if (isObject(s.rooms)) {
    for (const id of Object.keys(RULES.house.rooms)) {
      const room = s.rooms[id];
      if (!isObject(room)) continue;
      const look = roomLook(room);                          // room-styles.js: only real styles
      const objects = cleanPieces(room.objects, RULES.room.maxFurniture, prefix + id + "-");
      objects.filter((o) => o.type === "window").forEach((w) => applyWindowLook(w, look));
      rooms[id] = { colors: cleanColors(room.colors, { wall: "#9fc5c8", floor: "#b07a4f" }), look, objects };
    }
  }
  if (!rooms.bedroom) rooms.bedroom = { colors: { wall: "#9fc5c8", floor: "#b07a4f" }, look: roomLook(null), objects: [] };

  return {
    id: "u-" + row.user_id,
    real: true,                                             // a real player (neighbor systems skip them)
    replaces: npc ? npc.id : null,                          // the made-up neighbor who moved out for them
    playerId: clampNumber(s.playerId, 0, 99999999, 0),
    name: typeof s.name === "string" && checkName(s.name) === "" ? s.name : "Neighbor",
    neighborhood: MY_NEIGHBORHOOD,
    lot,
    lastLogin: Date.parse(row.updated_at) - online.clockOffset || Date.now(),   // in this device's clock
    look: cleanLook(s.look),
    bio: typeof s.bio === "string" ? s.bio.slice(0, RULES.bio.maxLength) : "",
    specialty: RULES.traits.some((t) => t.id === s.specialty) ? s.specialty : null,
    skillLevel: clampNumber(s.skill, 0, maxTraitLevel(), 0),
    hearts: clampNumber(s.hearts, 0, 99999, 0),
    baseVisits: 0,
    baseLikes: 0,
    houseLevel: level,
    houseStyle: cleanHouseStyle(house.style),               // house-look.js
    secondFloor: house.secondFloor === true && level >= 5,
    building: house.building === true,
    colors: cleanColors(house.colors, createStartingYard().colors),
    decorations: cleanPieces(s.yard, 60, prefix + "yard-"),
    rooms,
    build: cleanBuild(s.build),                             // builders.js (null = nobody builds there)
    garden: keepGarden(row.user_id, cleanGarden(s.garden)),   // garden-friends.js (null = not open yet)
  };
}

// Is this made-up neighbor's lot taken by a player, a friend or you? (neighborhood.js isMovedOut)
function isReplacedByFriend(player) {
  if (player.neighborhood !== MY_NEIGHBORHOOD) return false;
  return player.lot === myLot() || street.friends.some((f) => f.lot === player.lot);
}

// A real friend: on your street, or a friend from anywhere (real-friends.js)
function findFriend(id) {
  return street.friends.find((f) => f.id === id) || realFriends.friends.find((f) => f.id === id);
}

// ---------------------------------------------------------
// Loading the street
// ---------------------------------------------------------
async function refreshStreet() {
  if (!online.user) { refreshRowGames(); return setFriends([]); }
  try {
    street.code = await online.backend.myStreet(online.user.id);
    street.loaded = true;
    street.notReady = false;
    const info = street.code ? await online.backend.streetInfo().catch((error) => {
      street.notReady = missingInDatabase(error);            // my-street.js: 10-street-moves.sql wasn't run
      return street.notReady ? null : street.info;           // only a bad connection: keep what we knew
    }) : null;
    street.info = info && info.host ? { host: String(info.host), name: cleanStreetName(info.name),
      visitId: /^[0-9a-f-]{36}$/.test(info.visit_id) ? info.visit_id : null,   // the park's live channel (street-visit.js)
      born: typeof info.born === "string" ? info.born : null,   // when the street started (npcs.js: how far the bots' houses are)
      removed: (Array.isArray(info.removed) ? info.removed : [])
      .map((p) => ({ id: String(p.id), name: String(p.name || "Player").slice(0, 20) })) } : null;
    noticeStreetChange();                                    // my-street.js: did the host remove you?
    const rows = street.code ? await online.backend.loadStreet(street.code) : [];
    const others = rows.filter((row) => row.user_id !== online.user.id).slice(0, REPLACE_ORDER.length);
    const lots = lotsOf(rows);
    state.neighborhood.myLot = lots[online.user.id] ?? MY_LOT;   // our own house: where everybody sees it
    setFriends(others.map((row) => cleanFriend(row, lots[row.user_id])).filter(Boolean));
    await refreshRealFriends().catch(() => {});              // real-friends.js (needs 07-social.sql). Early: nothing below may keep friends' houses away
    await loadSharedStreet(true);                            // shared-street.js: the street's projects (needs 20-shared-street.sql)
    if (pendingInvite()) useInvite();                        // live.js: came from a friend's invite link
    await refreshSocial();                                   // street-social.js: likes and your mailbox
    await refreshFriendJobs();                               // friend-helpers.js (needs 19-helpers-street-visits.sql)
    if (await isNewestGame()) await refreshMyHire();         // (an old game must not change the job)
    await refreshGardenHelp();                               // garden-friends.js (needs 24-back-garden.sql)
    await refreshStand();                                    // farm-stand.js (needs 25-farm-stand.sql)
    await loadCity(true);                                    // city.js: the shared city (needs 26-city-careers.sql)
    await refreshCareerHelp();                               // careers.js: did someone help me?
    await refreshStreetInvites();                            // street-visit.js
    await refreshGuestStreet();
    await refreshRowGames();                                 // four-in-a-row.js (needs 12-four-in-a-row.sql)
  } catch (error) {
    // No internet for a moment: keep the friends we had
  }
}

// Puts the friends on the street and redraws what's on screen, only if something changed
function setFriends(friends) {
  street.friends = friends;
  const signature = street.code + "|" + myStreetName() + "|" + myLot() + "|" + friends.map((f) => f.id + f.lot + f.lastLogin + f.houseLevel + f.name).join(",");
  if (signature === street.signature) return;
  street.signature = signature;
  // Visiting a friend who left the street? Back home.
  if (onVisit() && visitingId && visitingId.startsWith("u-") && !findHouse(visitingId)) {
    enterScene("yard");
  } else if (currentScene === "neighborhood") {
    showNeighborhood(currentNeighborhood);                  // redraw the map with the new houses
  }
  if (!document.getElementById("account-panel").hidden) drawAccountPanel();
}

async function makeStreet() {
  online.status = "Making your street...";
  drawAccountPanel();
  try {
    street.code = await online.backend.createStreet();
    online.status = "Your street is ready! Now invite your friends.";
  } catch (error) { online.status = String(error.message || error); }
  await refreshStreet();
  drawAccountPanel();
}

async function joinStreet(code) {
  const clean = String(code).trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(clean)) { online.status = "A street code has 6 letters and numbers."; return drawAccountPanel(); }
  online.status = "Moving in...";
  drawAccountPanel();
  try {
    street.code = await online.backend.joinStreet(clean);
    online.status = "Welcome to the street! Open the map to see your neighbors.";
  } catch (error) { online.status = String(error.message || error); }
  await publishProfile().catch(() => {});
  await refreshStreet();
  drawAccountPanel();
}

// The street part of the account panel (online.js drawAccountPanel)
// The street part of the ☁️ panel. Since 2026-12-18 (friends' feedback: "the online button at the
// top isn't easy to find") everything about streets lives in the Porch app: here, only a door to it.
function drawStreetBox(box) {
  box.innerHTML = street.code ? `
      <p><b>Your street:</b> <span class="street-name"></span></p>
      <button type="button" class="main" data-account="mystreet">🏘️ Open my street</button>
      <p class="small">Invite friends, see your street's scores and more in the phone's Porch app.</p>`
    : `
      <p><b>Play with friends</b></p>
      <button type="button" class="main" data-account="mystreet">🏘️ Make or join a street</button>
      <p class="small">It's in the phone's Porch app.</p>`;
  const name = box.querySelector(".street-name");
  if (name) name.textContent = myStreetName();   // a name players wrote: textContent only
}

// ---------------------------------------------------------
// The street's name (2026-12-18): the host picks it (my-street.js), the server keeps it
// (supabase/18-street-names-scores.sql). No name yet = the old "Maple Street".
// SECURITY: the name comes from another player. Keep only letters, numbers, spaces, - and .
// (what the server allows), so it can never be HTML, wherever it's shown.
// ---------------------------------------------------------
function cleanStreetName(name) {
  const clean = typeof name === "string" ? name.replace(/[^\p{L}\p{N} .-]/gu, "").replace(/\s+/g, " ").trim().slice(0, RULES.streetNames.max) : "";
  return clean.length >= RULES.streetNames.min ? clean : null;
}

// Your street's name (or null: no real street, or no name yet)
function myCustomStreetName() {
  return street.code && street.info && street.info.name ? street.info.name : null;
}
function myStreetName() {
  return myCustomStreetName() || NEIGHBORHOODS[0].name;   // neighborhood.js
}

// Copies the invite link (live.js), or just the code when playing from a file
function copyStreetCode() {
  const text = inviteLink();
  const done = () => { online.status = (text === street.code ? "Code" : "Invite link") + " copied: send it to your friends."; drawAccountPanel(); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => { online.status = "Your code: " + street.code; drawAccountPanel(); });
}

// main.js: check for friends' changes now and then
function setupRealNeighbors() {
  setInterval(refreshStreet, STREET_REFRESH_SECONDS * 1000);
}
