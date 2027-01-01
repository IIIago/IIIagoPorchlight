// =========================================================
// GAME STATE
// "State" = everything about the player's game right now:
// gold, resources, and how their room looks.
//
// We save it in the browser's localStorage, so a page
// refresh doesn't erase your progress.
//
// SECURITY NOTE: localStorage can be edited by anyone with
// the browser's developer tools. That's fine for a prototype.
// Later the real state will live on the server.
// =========================================================

// The name our save uses inside localStorage
const SAVE_KEY = "porchlight-save";
// The game's old name. Saves made before the rename move to the new key once.
const OLD_SAVE_KEY = "iiiago-first-game-save";

// Change this number when the shape of the state changes.
// Old saves with a different version get replaced by a fresh game,
// so they can't break the new code.
const SAVE_VERSION = 5;   // 2: character. 3: pixel-art room. 4: present day. 5: 640 × 400 world

// THE BIG RESET: raise this number to make EVERY player start over (tutorial,
// level 1, a fresh room), in their browser AND in the cloud. Their account,
// friends and street stay (those live on the server, not in the save).
//   1 = 2026-12-13, before playtest 3 (the new locked tutorial)
// A save with a smaller number is thrown away when it loads (here and in online.js).
const GAME_RESET = 2;
function isOldGame(save) {
  return !save || !(save.gameReset >= GAME_RESET);
}

// The game's current state. Every other file reads and changes this.
let state;

// Builds a brand new game (a new object every time it's called).
function createNewState() {
  return {
    mailbox: [],   // gifts from friends, still wrapped (street-social.js)
    version: SAVE_VERSION,
    gameReset: GAME_RESET,   // see GAME_RESET above
    stored: [],              // furniture you put away (furniture-storage.js): it gives nothing there
    toPlace: [],             // new furniture you haven't placed yet (crafting.js)
    gold: RULES.startingGold,
    resources: { ...RULES.startingResources },   // "..." copies the object

    // Health state (see health.js). "until" = when it ends (null = never).
    health: { status: "healthy", until: null },

    // The timed activity running right now (see activities.js), or null.
    activity: null,

    // XP for each trait, e.g. { carpentry: 0, recycling: 0, ... }.
    // We only save XP: the level is calculated from it (getLevel),
    // so the two can never disagree.
    traits: createStartingTraits(),

    // How the character looks (sprites-character.js draws it with these).
    // The Appearance app (appearance.js) changes these.
    //   hairStyle, beard, top, bottom -> which style (sprites-character.js)
    //   skin, hair, shirt, pants      -> colors (shirt = the top's color, pants = the bottom's)
    character: {
      look: {
        hairStyle: "short", beard: "none", top: "tshirt", bottom: "pants",
        face: "round", eyes: "normal", nose: "dot", mouth: "smile", accessory: "none", hat: "none",
        skin: "#f1c27d", hair: "#4a2c1a", shirt: "#e9c46a", pants: "#3d5a80",
        shoes: "leather", back: "none", eyeColor: "#5b3a24",   // new in 2026-12-23 (an old save gets these: checkLook)
      },
    },

    // Your job (RULES.professions). Everyone starts as a freelancer.
    // Winning an election changes it to "mayor" or "leader" (election.js).
    profession: "freelancer",

    // "About me": a few words at the bottom of your profile (anyone can read it)
    bio: "",

    // Friends and private messages (messages.js)
    //   friends  -> player ids, e.g. ["n0", "h2-4"] (both accepted)
    //   friendRequests -> waiting requests: { sent: { n3: time }, received: { h1-2: time } }
    //   messages -> one conversation per player: { n0: [{ from: "me" | "them", text, at }] }
    //   unread   -> how many new messages from each player: { n0: 2 }
    //   welcomed -> a neighbor already sent you the welcome message
    friends: [],
    friendRequests: { sent: {}, received: {}, no: [], nextBot: 0 },   // no: bots you declined, nextBot: when one may ask
    messages: {},
    unread: {},
    welcomed: false,

    // Pets (pets.js). Each pet: { id, species, coat, eyes, eyeColor, name, adoptedAt }
    //   petLuck -> adoptions: how many in total, sinceRare: adoptions since the last Rare or better (pity)
    //              again: the prices (RULES.pets.costs: 0 = the first) where your next pet costs 25% less
    pets: [],
    petLuck: { adoptions: 0, sinceRare: 0, again: [] },

    // Today's quest board (quests.js). The requests themselves come from the day,
    // so only YOUR progress is saved:
    //   day -> which game day   done -> [easy, medium, hard] delivered?
    //   variants -> how many times each was swapped   swaps -> swaps used   bonus -> daily bonus claimed
    quests: { day: null },

    // A story from a trip waiting for your choice (trip-events.js): { id, place, pet } or null
    tripEvent: null,
    notifications: [],       // notifications.js: the last 50 { text, time }
    notificationsSeen: 0,    // time of the newest one you saw

    // A bigger house (house.js): the rooms you built (the bedroom is "room" below)
    //   extraRooms -> { living: { colors, objects } }   house -> { building: { room, endsAt } or null }
    extraRooms: {},
    house: { building: null },

    // The collection (collection.js): everything you ever got, and the rewards you claimed
    //   furniture, decor, pets ("dog:golden"), finds, stories -> lists of ids
    //   claimed -> milestone percents and finished categories    findLuck -> trips without a find (pity)
    collection: null,

    // Holiday events (seasons.js): { key: "christmas-2026", tokens, earned, claimed: [0, 1], giftDay }
    events: null,

    // Neighbors (neighbors.js): your friendship with each one, and who's visiting
    //   neighbors -> { n3: { points, talked: day, gifted: day, known: ["wood"] } }
    //   visitor   -> { id, until, gave } or null    birthdaysSeen -> the day we said "birthday today"
    neighbors: {},
    visitor: null,
    birthdaysSeen: null,

    // The tutorial (tutorial.js): { step: "door" }, "done" = finished or skipped.
    // null = decide on load (players who already played skip it)
    tutorial: null,
    // "NEW" tags for looks and room styles that opened (unlocks.js). null = set up on load.
    openedLooks: null,
    newLooks: [],

    // Gradual unlocks (unlocks.js). Your player LEVEL comes from your trait XP.
    //   unlocked   -> parts of the game already opened, e.g. ["quests", "study"]
    //   newUnlocks -> opened but not tried yet (they get a "NEW" tag)
    //   levelSeen  -> the highest level we celebrated (null = set it on load)
    //   devUnlockAll -> dev panel only: open everything
    unlocked: [],
    newUnlocks: [],
    gardenSales: null,  // today's gold from selling the garden's harvest: { day, gold } (market.js)
    lastUnlock: null,   // the last new thing that opened: { id, at } (one new thing at a time, unlocks.js)
    levelSeen: null,
    devUnlockAll: false,

    // Your phone's apps in YOUR order (phone-home.js fills it in)
    phoneApps: [],
    phoneAppsVersion: 0,     // which default order it started from (phone-home.js)

    // Blueprints you found on trips (blueprints.js), e.g. ["piano", "tv"]
    //   blueprintLuck -> trips to each place without finding one (pity): { woodworking: 2 }
    blueprints: [],
    blueprintCopies: undefined,   // copies you have now (used up when you craft): { piano: 2 }.
                                  // Left undefined: setupBlueprints sees "an old save" and fills it in.
    drinks: {},              // speedup.js: your energy drinks { small: 2, mega: 1 }
    bests: {},               // ranking.js: your best score in each mini-game { match: 48 }
    clicks: 0,               // speedup.js: every click that sped something up (a ranking)
    daily: null,             // daily.js: today's 3 missions { day, ids, counts, claimed, bonus }
    food: null,              // food.js: { have: { pancakes: 2 }, cooked, eaten: { dish, until } or null }
    welcome: null,           // welcome-week.js: { claimed: 3, lastDay } (the first 7 days' gifts)
    firstSteps: null,        // first-steps.js: { claimed: [], requests, told: [], finished } (first goals)
    npcs: null,              // npcs.js: neighbors who play { firstDay, levels, giftDay, trades, ask }
    street: null,            // street.js: the street's projects { project, stage, given, finished, vote... }
    hire: null,              // hire.js: the job you posted (a helper builds in your room), or null
    help: null,              // help-jobs.js: { day, done: [false, true, false], helped: 4 } (help wanted)
    cookTogether: null,      // cook-together.js: { day, foods, best, games } (the food you won today, your record)
    startedAt: null,         // metrics.js: when this game began (for "days since they started")
    fourRow: null,           // four-in-a-row.js: { day, paid, seen } (the games are on the server)
    merchant: null,          // merchant.js: the wandering merchant at your door: { until, deals, line }
    merchantRolledHour: null, // merchant.js: the last game hour we rolled for a visit
    leafHelp: null,          // leaves.js: neighbors' leaves that paid today: { day, count }
    blueprintLuck: {},

    // Your home's production (home.js): the storage crate in your room (crateSpot: where you moved it)
    //   stored       -> what's in it, with fractions: { gold: 12.4, herbs: 3.1 }
    //   filledHours  -> how many game hours of production are in it (full = its size)
    //   lastUpdate   -> when we last filled it (it keeps filling while you're away)
    //   storageLevel -> 0 = the first crate; upgrades hold more hours
    home: { stored: {}, filledHours: 0, lastUpdate: Date.now(), storageLevel: 0 },

    // Elections (election.js). Only YOUR part is saved here:
    //   term       -> the mandate your candidacy and votes are for (null = none)
    //   applied    -> your candidacy: { role, message, at } (null = not running)
    //   votes      -> who you voted for: { mayor: candidateId, leader: candidateId }
    //   resolved   -> the last mandate whose votes were counted
    //   results    -> who won it: { term, mayor: {...}, leader: {...} }
    //   devOffset  -> dev panel only: moves the election clock forward (ms)
    //   devVotes   -> dev panel only: extra votes for you
    election: { term: null, applied: null, votes: {}, resolved: null, results: null, devOffset: 0, devVotes: 0 },

    // Your name, shown over your house in the neighborhood (change it in Profile)
    name: "Player",
    // Your player number, to find you with Friends > Find people. Later the
    // SERVER gives each player a unique id; for now it's random.
    playerId: 10000 + Math.floor(Math.random() * 90000),

    // The neighborhood (neighborhood.js, leaves.js). For now the neighbors
    // are made up, so their leaves and storm damage are kept here.
    //   damage -> { houseId: "flood" | "hurricane" }   ("me" = your house)
    //   yards  -> { neighborId: { leaves: [...], lastLeaf: time } }
    //   visits -> { houseId: how many times YOU visited it }
    //   likes  -> { houseId: true } the houses you liked
    garden: null,            // the back garden (garden.js): made when it opens, at level 7
    neighborhood: { damage: {}, yards: {}, visits: {}, likes: {} },

    // Friendship points (hearts), earned by helping others (ranking.js)
    friendship: 0,

    // When you opened the game, newest first (the Profile shows them).
    // Later the SERVER records logins: a save can be edited.
    loginLog: [],

    // The city (city.js). The city itself is on the server, the same for everybody.
    //   donated -> what YOU gave to its buildings
    //   taxPaid -> all the taxes you paid       taxDebt -> taxes you still owe
    //   lastTax -> when the last tax period started
    city: {
      donated: {},
      taxPaid: 0,
      taxDebt: 0,
      lastTax: Date.now(),
      // What stands in the city, a copy of the server's answer: { type: cell } (city-map.js)
      buildings: { cityHall: "r1c2" },
      seen: null,   // what you knew about the city last time, to tell you the news
    },

    // Your career (careers.js): { job: "doctor" or null, since, helpDay }
    career: { job: null, since: 0, helpDay: 0 },

    room: createStartingRoom(),
    yard: createStartingYard(),
  };
}

// The yard, seen from the street (scenes.js, sprites-yard.js).
// It starts with only the house (its colors) and a mailbox.
// Decorations bought in the Craft app (Yard tab) join "objects".
function createStartingYard() {
  return {
    colors: { walls: "#f4e1c1", roof: "#b5523b", door: "#9c3d3d" },
    style: { siding: "boards", roof: "shingles" },   // the outside's materials (house-look.js)
    leaves: [],              // fallen leaves on the lawn (leaves.js)
    lastLeaf: Date.now(),    // when the last leaf fell
    objects: [
      { id: "mailbox1", name: "Mailbox", type: "mailbox", x: 356, y: 272, colors: { box: "#3d5a80", flag: "#e63946" } },
    ],
  };
}

// The starting bedroom. Positions are in WORLD PIXELS: the room is
// 640 × 400 (pixel-art.js). The wall is the top 128 pixels.
//
// Each furniture item:
//   id     -> unique name, to find this exact item
//   type   -> kind of furniture (its picture in sprites-furniture.js)
//   x, y   -> top-left corner of its picture (the size comes from the picture)
//   colors -> the colors its picture is drawn with
// Where the character stands to use each one is in FURNITURE_SPOTS
// (interactions.js), measured from the furniture, so it follows it
// when you move the furniture in "Edit layout".
function createStartingRoom() {
  return {
    colors: { wall: "#9fc5c8", floor: "#b07a4f" },
    objects: [
      {
        id: "window1", name: "Window", type: "window", x: 272, y: 16,
        colors: { frame: "#f4f1ea", glass: "#8fd3ff", sun: "#ffd93d", curtain: "#e07a5f" },
      },
      {
        id: "carpet1", name: "Carpet", type: "carpet", x: 240, y: 224,
        colors: { rug: "#ff7eb6", dots: "#ffe066" },
      },
      {
        id: "desk1", name: "Desk with Computer", type: "desk", x: 464, y: 80,
        colors: { wood: "#9c6b3f", computer: "#3a3f4b", screen: "#3a7bd5" },
      },
      {
        id: "bed1", name: "Bed", type: "bed", x: 32, y: 88,
        colors: { frame: "#7a4b2a", blanket: "#e63946", pillow: "#ffffff" },
      },
    ],
  };
}

// Version 3 measures the room in pixels instead of %, with a new layout.
// We keep gold, traits, health... and rebuild the room: the starting
// furniture in its new places, plus every crafted furniture you had.
// (This is called a "migration": changing old saved data to a new shape.)
function upgradeFromVersion2(saved) {
  saved.rebuildRoom = true;   // done at the END, so the room uses today's positions
  saved.version = 3;
}

// Rebuilds the room: starting furniture in its places, plus your crafted furniture.
function rebuildRoom(saved) {
  const crafted = saved.room.objects.filter((item) =>
    Object.hasOwn(RULES.crafting.recipes, item.type) && !STARTING_FURNITURE.includes(item.id));
  saved.room = createStartingRoom();
  for (const old of crafted) {
    const item = createFurnitureItem(old.type);   // crafting.js: default position and colors
    item.on = old.on;                              // a lamp that was on stays on
    saved.room.objects.push(item);
  }
  delete saved.rebuildRoom;
}

// Version 4 is the PRESENT-DAY concept: old medieval names get new ones.
// Your amounts and XP move to the new names, so nothing is lost.
const RENAMED_IN_VERSION_4 = {
  resources: { logs: "wood", ores: "metal", meat: "fish" },
  traits: { woodcraft: "carpentry", logging: "woodworking", mining: "recycling", herbalism: "gardening", hunting: "fishing" },
};

function upgradeFromVersion3(saved) {
  renameKeys(saved.resources, RENAMED_IN_VERSION_4.resources);
  renameKeys(saved.traits, RENAMED_IN_VERSION_4.traits);

  // A trip or study session that was running keeps going, under its new name
  const activity = saved.activity;
  if (activity && RENAMED_IN_VERSION_4.traits[activity.trait]) {
    activity.trait = RENAMED_IN_VERSION_4.traits[activity.trait];
  }
  saved.version = 4;
}

// Version 5 doubles the world (320 × 200 -> 640 × 400) for sharper pixel
// art, so every saved position doubles too. Your layout stays the same.
function upgradeFromVersion4(saved) {
  if (!saved.rebuildRoom) {
    const places = [saved.room, saved.yard].filter(Boolean);   // old saves may have no yard
    for (const place of places) {
      for (const item of place.objects) {
        item.x *= 2;
        item.y *= 2;
      }
    }
  }
  saved.version = 5;
}

// Moves values to new names: renameKeys({ logs: 5 }, { logs: "wood" }) -> { wood: 5 }
function renameKeys(object, newNames) {
  for (const oldName in newNames) {
    if (oldName in object) {
      const newName = newNames[oldName];
      object[newName] = (object[newName] || 0) + object[oldName];
      delete object[oldName];
    }
  }
}

// Everyone starts with 0 XP in every trait from the rules.
function createStartingTraits() {
  const traits = {};
  for (const trait of RULES.traits) {
    traits[trait.id] = 0;
  }
  return traits;
}

// The game was renamed to Porchlight: copies a save from its old key
// to the new one (only if the new one is empty), then removes the old one.
function moveOldKey(oldKey, newKey) {
  const old = localStorage.getItem(oldKey);
  if (old === null) return;
  if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, old);
  localStorage.removeItem(oldKey);
}

// true while the page reloads with the online game (online.js): stop saving the old one
let savesPaused = false;
let savedAtOnLoad = 0;   // when the game in this browser was last saved, before this visit (online.js)

// Writes the state into localStorage as text (JSON).
// savedAt = when (online.js compares it with the cloud save to find the newest game)
function saveState() {
  if (savesPaused) return;
  state.savedAt = Date.now();
  // A full or blocked storage must not stop the game: you go on playing (signed in, the cloud still saves)
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { noteProblem("saveState", error); }   // main.js
}

// Reads the save. Starts a new game if there's no save,
// if it's broken, or if it's from an older version.
function loadState() {
  try {
    moveOldKey(OLD_SAVE_KEY, SAVE_KEY);
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    // Old saves get upgraded step by step instead of erased: 2 -> 3 -> 4 -> 5
    if (saved && saved.version === 2) upgradeFromVersion2(saved);
    if (saved && saved.version === 3) upgradeFromVersion3(saved);
    if (saved && saved.version === 4) upgradeFromVersion4(saved);
    if (saved && saved.rebuildRoom) rebuildRoom(saved);

    if (saved && saved.version === SAVE_VERSION && !isOldGame(saved)) {
      // Fill in fields that were added AFTER this save was made.
      // "..." copies fields: first all fields of a new game, then the
      // saved ones on top, so saved values win and missing ones get a default.
      // This way new features don't need to erase old saves.
      const fresh = createNewState();
      state = { ...fresh, ...saved };
      state.traits = { ...fresh.traits, ...saved.traits };            // new traits too
      state.resources = { ...fresh.resources, ...saved.resources };   // new resources too
      state.character.look = { ...fresh.character.look, ...saved.character.look };  // new look fields
      state.yard.colors = { ...fresh.yard.colors, ...state.yard.colors };            // new yard colors
      // Spots used to be saved in each furniture; now they come from
      // FURNITURE_SPOTS (interactions.js), so throw the old ones away.
      state.room.objects.forEach((item) => delete item.spot);
      // The carpet lost its silly face: it's just "Carpet" now
      state.room.objects.forEach((item) => { if (item.name === "Silly Carpet") item.name = "Carpet"; });
      // Everyone has a profession (new field): start as a freelancer
      if (!Object.hasOwn(RULES.professions, state.profession)) state.profession = "freelancer";
      // New fields for the neighborhood and the leaves
      if (checkName(state.name) !== "") state.name = fresh.name;
      state.neighborhood = { ...fresh.neighborhood, ...state.neighborhood };
      if (!Array.isArray(state.yard.leaves)) state.yard.leaves = [];
      if (!state.yard.lastLeaf) state.yard.lastLeaf = Date.now();
      // New fields for the city and the ranking
      state.city = { ...fresh.city, ...state.city };
      if (typeof state.friendship !== "number") state.friendship = 0;
      if (!Array.isArray(state.loginLog)) state.loginLog = [];
      if (!Number.isInteger(state.playerId)) state.playerId = fresh.playerId;
      // New fields for elections and the profile
      if (typeof state.bio !== "string") state.bio = "";
      // Friends and messages (messages.js checks the ids again)
      if (!Array.isArray(state.friends)) state.friends = [];
      if (!state.friendRequests || typeof state.friendRequests !== "object") state.friendRequests = { sent: {}, received: {}, no: [], nextBot: 0 };
      for (const box of ["sent", "received"]) {
        const value = state.friendRequests[box];
        if (!value || typeof value !== "object" || Array.isArray(value)) state.friendRequests[box] = {};
      }
      for (const field of ["messages", "unread"]) {
        if (!state[field] || typeof state[field] !== "object" || Array.isArray(state[field])) state[field] = {};
      }
      // Pets (pets.js checks every pet again)
      if (!Array.isArray(state.pets)) state.pets = [];
      state.petLuck = { ...fresh.petLuck, ...state.petLuck };
      state.home = { ...fresh.home, ...state.home };   // (home.js checks the numbers)
      if (!state.quests || typeof state.quests !== "object" || Array.isArray(state.quests)) state.quests = { day: null };   // (quests.js checks the rest)
      // Blueprints (blueprints.js checks the ids)
      if (!Array.isArray(state.blueprints)) state.blueprints = [];
      if (!state.blueprintLuck || typeof state.blueprintLuck !== "object" || Array.isArray(state.blueprintLuck)) state.blueprintLuck = {};
      state.bio = state.bio.slice(0, RULES.bio.maxLength);
      state.election = { ...fresh.election, ...state.election };
      // Online (online.js): which account this game belongs to, and when it was saved
      if (typeof state.cloudUserId !== "string") delete state.cloudUserId;
      if (!Number.isFinite(state.savedAt)) state.savedAt = 0;
      savedAtOnLoad = state.savedAt;
      if (typeof state.streetCode !== "string") state.streetCode = null;   // my-street.js: where you lived last time
      // Two devices (online.js): which cloud save this game continues, and what's not uploaded yet
      if (typeof state.cloudVersion !== "string") state.cloudVersion = null;
      if (typeof state.triedSaveId !== "string") state.triedSaveId = null;
      if (!Number.isFinite(state.unsyncedPlay) || state.unsyncedPlay < 0) state.unsyncedPlay = 0;
      if (!Number.isFinite(state.likesSeenAt)) state.likesSeenAt = 0;
      if (!Array.isArray(state.toPlace)) state.toPlace = [];
      state.toPlace = state.toPlace.filter((id) => typeof id === "string").slice(0, 50);   // an edited save   // street-social.js: likes already told
      state.mailbox = cleanMailbox(state.mailbox);                        // street-social.js: wrapped gifts
      if (!state.election.votes || typeof state.election.votes !== "object") state.election.votes = {};
      return;
    }
  } catch (error) {
    console.warn("Save was broken, starting a new game.", error);
  }
  state = createNewState();
  saveState();
}

// Adds gold (use a negative number to remove). Gold never goes below 0.
// All gold changes go through here, so the rules live in one place.
function addGold(amount) {
  state.gold = Math.max(0, state.gold + amount);
  saveState();
}

// Same idea for resources, e.g. addResource("wood", 10).
function addResource(name, amount) {
  state.resources[name] = Math.max(0, state.resources[name] + amount);
  saveState();
}

// Adds XP to a trait and returns how many levels were gained (usually 0).
function addTraitXp(traitId, amount) {
  const levelBefore = getLevel(state.traits[traitId]);
  state.traits[traitId] = Math.max(0, state.traits[traitId] + amount);
  saveState();
  return getLevel(state.traits[traitId]) - levelBefore;
}

// Writes down that you opened the game now (main.js calls it once).
// A reload within 30 minutes is the same visit, not a new login (the playtest saw every reload listed).
function recordLogin() {
  if (state.loginLog[0] && Date.now() - state.loginLog[0] < 30 * 60000) return;
  state.loginLog.unshift(Date.now());                          // add to the front
  state.loginLog = state.loginLog.slice(0, RULES.activity.logSize);   // keep the newest
  saveState();
}

// How long ago a time was, in words: "just now", "5 min ago", "3 hours ago", "2 days ago"
function timeAgo(time) {
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return hours + (hours === 1 ? " hour ago" : " hours ago");
  const days = Math.floor(hours / 24);
  return days + (days === 1 ? " day ago" : " days ago");
}

// "active", "away" or "inactive", from when a player last logged in
function activityStatus(lastLogin) {
  const days = (Date.now() - lastLogin) / 86400000;   // 86 400 000 ms = 1 day
  if (days >= RULES.activity.inactiveDays) return "inactive";
  if (days >= RULES.activity.awayDays) return "away";
  return "active";
}

// Checks a name. Returns "" if it's OK, or what's wrong with it.
// SECURITY: only letters (any language: \p{L}), numbers (\p{N}), spaces, "_" and "-".
// So a name can never contain HTML like <script>. We ALSO show names with
// textContent: two locks are better than one ("defense in depth").
// The server will check names again later (and filter bad words).
function checkName(name) {
  const rules = RULES.playerName;
  if (typeof name !== "string") return "Not a name";
  if (name.length < rules.minLength) return "At least " + rules.minLength + " letters";
  if (name.length > rules.maxLength) return "At most " + rules.maxLength + " letters";
  if (!/^[\p{L}\p{N} _-]+$/u.test(name)) return "Only letters, numbers, spaces, _ and -";
  return "";
}

// Changes your name. Returns "" if it worked, or what's wrong.
function setPlayerName(text) {
  const name = String(text).trim().replace(/\s+/g, " ");   // no extra spaces
  const problem = checkName(name);
  if (problem) return problem;
  state.name = name;
  saveState();
  return "";
}

// Throws away the save and starts over (the dev panel uses this).
function resetState() {
  state = createNewState();
  saveState();
}
