// =========================================================
// LIVE: playing TOGETHER (multiplayer M5, 2026-12-12)
//
// While you play, the game joins your street's private live channel
// (supabase/05-live.sql) and shares:
//   - PRESENCE: that you're online, and your "place" (your yard, a room
//     of your house, a friend's yard...). Friends get a green dot, and
//     "Maya is visiting your yard!" when someone comes over.
//   - MOVES: where your character walks, twice a second, only while a
//     friend is in the SAME place (they see you walking there).
//   - EMOTES: 👋 ❤️ ... (from a fixed list: no free text, nothing to moderate)
//   - COOK: the messages of the Cook Together game (cook-together.js checks them)
//   - ROW: "our Four in a Row game changed, ask the server" (four-in-a-row.js)
//   - NEWS: "something new for you, ask the server" (friend-helpers.js, street-visit.js)
//   - SAY: "I wrote in the local chat, ask the server" (chat.js: the text itself never travels here)
//   - PARK: the merry-go-round was pushed / built (park-together.js). In the park, your pet
//     comes along in your moves, so friends see it play.
//
// Friends from ANOTHER street meet you too (2026-12-16): every house has its own
// channel ("home:<owner id>", supabase/11-visits-accounts.sql). You're in the channel
// of your own house, and of the far friend you're visiting.
//
// TOGETHER = REALLY THERE (2026-12-16): with a timer running (a trip, crafting) your
// character is "away", so visits looked frozen. With company, or on a visit, it's here
// and you can walk: canMoveFreely(). The timer just goes on.
//
// Places look like:  "yard:<user id>"           someone's yard
//                    "garden:<user id>"         someone's back garden (garden-friends.js)
//                    "room:<user id>:<room id>"  a room in someone's house
//                    "park:<visit id>"           a street's park (park-together.js; guests come too: street-visit.js)
//                    "street:<visit id>"         the street seen from above, the map (street-people.js)
//                    "away"                      the city, a job...
//
// SAME PLACE = WE SEE EACH OTHER, ALWAYS (2026-12-19). Everyone who enters a house joins THAT
// house's channel, whatever street they live on. Every place comes with the time we got there (t):
// the newest one wins, so an old message can't put you back where you were. And we check that our
// place arrived (tellPlace): if not, we say it again, and then connect again.
//
// SECURITY: a live message comes from another player's browser, so it
// could say anything. We only SHOW them: every value is checked (a known
// friend, a real place, numbers on the screen, an emote from the list),
// names come from the friend's cleaned profile (real-neighbors.js), and
// nothing here ever gives gold or items. (Cook Together's food has a small limit per day.)
// =========================================================

const LIVE_EVENTS = ["move", "emote", "look", "cook", "row", "park", "news", "say"];        // the broadcast messages we listen to (online.js)
const LIVE_TICK_MS = 100;                     // how often we check (and draw friends)
const GHOST_SPEED = 90;                       // friends' characters walk this fast to catch up (pixels/second)
const PLACE_PATTERN = /^((yard|garden):[0-9a-f-]{36}|room:[0-9a-f-]{36}:[a-zA-Z]{1,20}|(park|street):[A-Za-z0-9-]{4,36}|away)$/;
const STILL_HERE_MS = 5000;                   // standing still with a friend: say where we are again this often
const SLEPT_MS = 20000;                       // hidden longer than this (a locked phone): connect again
const HOME_RETRY_MS = 60000;                  // a house's channel refused us: try again this much later
const LOST_RETRY_MS = 5000;                   // a channel closed by itself: join again after this
const ARRIVED_MS = 8000;                      // our place should be in the channel's list by now (tellPlace)
const UNKNOWN_WAIT_MS = 15000;                // someone new is online: load the street again, not more often than this

const live = {
  channel: null,        // { track, send, leave } from the backend, or null
  code: null,           // the street we're live on
  link: null,           // what we told the street: { api, place, at, tries } (tellPlace)
  connecting: false,
  others: {},           // friends online now: user id -> { place, x, y, dir, facing, doing }
  lists: {},            // who each channel says is here: "street" or a house owner's id -> [{ id, place }]
  homes: {},            // the houses' channels we're in: owner id -> { api, place, at, tries } (api: null = connecting)
  homeWait: {},         // owner id -> don't try again before this time
  lastUnknown: 0,       // when we last loaded the street because of someone new
  greeted: null,        // a visitor who just came: the phone's camera looks at them { id, until }
  place: null,          // our place, last time we told the others
  placeAt: 0,           // when we got there
  sent: null,           // our last sent move: { x, y, at }
  ghosts: {},           // friends drawn in our scene: user id -> { el, x, y }
  knocked: {},          // user id -> when we last said "X is visiting you" (not every minute)
  lastEmote: 0,
};

// ---------------------------------------------------------
// Where are we?
// ---------------------------------------------------------
const myUserId = () => (online.user ? online.user.id : null);

// Our place, from the scene we're in (scenes.js)
function myPlace() {
  const me = myUserId();
  const friend = visitingId && isRealId(visitingId) && (findRealPerson(visitingId) || guestHouse(visitingId));   // visiting a REAL player?
  if (currentScene === "yard") return "yard:" + me;
  if (currentScene === "room") return "room:" + me + ":" + currentRoomId;                 // house.js
  if (currentScene === "visit" && friend) return "yard:" + userIdOf(friend.id);
  if (currentScene === "garden") return "garden:" + me;
  if (currentScene === "friendGarden" && friend) return "garden:" + userIdOf(friend.id);
  if (currentScene === "tour" && friend) return "room:" + userIdOf(friend.id) + ":" + tourRoomId;   // house-tour.js
  if (currentScene === "park" && parkPlaceId()) return "park:" + parkPlaceId();   // street-visit.js: ours or a friend's
  if (currentScene === "neighborhood" && parkPlaceId() && [MY_NEIGHBORHOOD, GUEST_STREET].includes(currentNeighborhood)) return "street:" + parkPlaceId();
  return "away";
}

// Someone in a live channel: a friend or neighbor, or (in a park) someone we just met (real-friends.js)
function livePerson(userId) {
  return findRealPerson("u-" + userId);
}

// Is a friend in the same place as us right now?
function companyHere() {
  const place = myPlace();
  return place !== "away" && !place.startsWith("street:") && Object.values(live.others).some((other) => other.place === place);
}
// Building for the street, in the park? Then you ARE the builder, on every screen (street.js)
const buildingInPark = () => !!state.activity && state.activity.type === "street" && currentScene === "park";

// Can your character walk around? Not while it's busy with a timer, except when you're
// visiting someone or someone is with you (character.js, scenes.js, room.js ask this)
function canMoveFreely() {
  if (buildingInPark()) return false;
  return !state.activity || ["visit", "tour", "garden", "friendGarden"].includes(currentScene) || companyHere();   // (you can look after your garden during a trip)
}

// A friend online right now? (house id "u-<user id>")
function isOnlineNow(houseId) {
  return Object.hasOwn(live.others, userIdOf(houseId));
}

// "in their yard", "visiting you!"... for the Porch app
function placeText(place) {
  if (!place || place === "away") return "out and about";
  if (place.startsWith("park:")) return [street.code, street.info && street.info.visitId].includes(place.slice(5)) ? "in the park" : "visiting another street";
  if (place.startsWith("street:")) return [street.code, street.info && street.info.visitId].includes(place.slice(7)) ? "walking down the street" : "visiting another street";
  const [kind, owner] = place.split(":");
  const whose = owner === myUserId() ? "your" : findFriend("u-" + owner) ? findFriend("u-" + owner).name + "'s" : "a";
  if (owner === myUserId()) return kind === "garden" ? "in your back garden!" : kind === "yard" ? "visiting your yard!" : "touring your house!";
  if (kind === "garden") return "in " + whose + " back garden";
  return kind === "yard" ? "in " + whose + " yard" : "in " + whose + " house";
}

// ---------------------------------------------------------
// Joining and leaving the street's channel
// ---------------------------------------------------------
async function connectLive() {
  live.connecting = true;
  const code = street.code;
  try {
    const channel = await online.backend.joinLive(code, myUserId(), {
      presence: (list) => onLivePresence(list, "street"), message: onLiveMessage,
      ready: () => { if (live.link) live.link.place = null; },          // connected (again): say where we are
      lost: () => { if (live.code === code) { leaveLive(); retryStreet(code); } },
    });
    if (street.code !== code || !onFriendStreet()) { channel.leave(); return; }   // moved while we were connecting
    live.channel = channel;
    live.code = code;
    live.link = { api: channel, place: null, at: 0, tries: 0 };   // say where we are on the next tick
  } catch (error) {
    // Not set up yet (05-live.sql), or no internet: the game works without it. Try again later.
    retryStreet(code, 15000);
  } finally {
    live.connecting = false;
  }
}

// Not every 100 ms: wait a little, then the next tick connects
function retryStreet(code, ms = LOST_RETRY_MS) {
  live.code = code;
  setTimeout(() => { if (!live.channel && !live.connecting) live.code = null; }, ms);
}

function leaveLive() {
  if (live.channel) live.channel.leave();
  live.channel = null;
  live.link = null;
  live.code = null;
  forgetList("street");
}

// Everything: closing the tab, or coming back after the phone slept (the next tick connects again)
function leaveAllLive() {
  leaveLive();
  for (const owner of Object.keys(live.homes)) leaveHome(owner);
  removeGhosts();
}

// ---------------------------------------------------------
// The houses' channels: friends who live on other streets
// ---------------------------------------------------------
// Which houses should we listen to? Always yours, and the one you're in: whoever is inside is in
// that channel too, from any street (before, people from different streets didn't see each other).
// While the Friends app is open, your far friends' houses too: that's how you see who is online
// and can be invited to cook. (With an invitation or a game, the partner's house stays open.)
const FAR_LOOK_MAX = 10;
function wantedHomes() {
  if (!online.user || !online.backend.joinHomeLive) return [];
  const far = realFriends.friends.filter((f) => !street.friends.some((s) => s.id === f.id)).map((f) => userIdOf(f.id));
  const homes = new Set();
  if (far.length || onFriendStreet()) homes.add(myUserId());                  // (nobody who could come? No channel)
  // Where we are: "yard:<owner>", "room:<owner>:..." or the park and its street, which share one channel
  // (for neighbors and guests: like a house whose "owner" is the park's id)
  const owner = myPlace().split(":")[1];
  if (owner && owner.length > 20) homes.add(owner);
  const board = rowGame(fourRow.openId);                                     // four-in-a-row.js: the board on screen
  for (const partner of [coopPartner(), board && board.other]) if (far.includes(partner)) homes.add(partner);   // cook-together.js
  if (openAppId === "friends" && !document.getElementById("phone").hidden) far.slice(0, FAR_LOOK_MAX).forEach((id) => homes.add(id));
  return [...homes];
}

function homesTick() {
  const wanted = wantedHomes();
  for (const owner of Object.keys(live.homes)) if (!wanted.includes(owner)) leaveHome(owner);
  for (const owner of wanted) {
    if (!live.homes[owner] && Date.now() >= (live.homeWait[owner] || 0)) joinHome(owner);
  }
  // Tell each house if we're in it. Anywhere else is "away": they don't need to know more.
  const place = myPlace();
  for (const [owner, home] of Object.entries(live.homes)) {
    const here = place.split(":")[1] === owner ? place : "away";
    if (home.api) tellPlace(home, owner, here, () => { leaveHome(owner); });   // (the next tick joins again)
  }
}

// Tell ONE channel where we are, and make sure it knows. link = { api, place, at, tries }.
// Our own line in the channel's list must show it a few seconds later. It doesn't? Say it again,
// and after 3 times connect again: that's how "my friend is here but I don't see them" heals itself.
function tellPlace(link, from, here, connectAgain) {
  const now = Date.now();
  if (link.place === here) {
    if (!link.api.heals || now - link.at < ARRIVED_MS) return;
    const mine = (live.lists[from] || []).find((e) => e && e.id === myUserId());
    if (mine && mine.t >= live.placeAt) { link.tries = 0; link.at = now; return; }   // it arrived (or our other device is newer)
    link.tries = (link.tries || 0) + 1;
    if (link.tries > 3) return connectAgain();
  }
  link.place = here;
  link.at = now;
  link.api.track({ place: here, t: live.placeAt, x: Math.round(character.x), y: Math.round(character.y) });
}

async function joinHome(owner) {
  const home = live.homes[owner] = { api: null, place: null };
  const failed = () => {
    if (live.homes[owner] !== home) return;
    live.homeWait[owner] = Date.now() + HOME_RETRY_MS;        // (11 or 23 not run, or not friends any more)
    leaveHome(owner);
  };
  const lost = () => {
    if (live.homes[owner] !== home) return;
    live.homeWait[owner] = Date.now() + LOST_RETRY_MS;
    leaveHome(owner);
  };
  try {
    const isPark = owner === parkPlaceId();
    if (isPark) live.parkJoinedAt = Date.now();
    const api = await online.backend[isPark ? "joinParkLive" : "joinHomeLive"](owner, myUserId(), {
      presence: (list) => { if (live.homes[owner] === home) onLivePresence(list, owner); },
      message: onLiveMessage, ready: () => { home.place = null; }, refused: failed, lost,
    });
    if (live.homes[owner] !== home) return void api.leave();   // we left while connecting
    home.api = api;
  } catch (error) { failed(); }
}

function leaveHome(owner) {
  const home = live.homes[owner];
  delete live.homes[owner];
  if (home && home.api) home.api.leave();
  forgetList(owner);
}

function forgetList(from) {
  delete live.lists[from];
  mergeLive();
}

// Every open channel, or only the ones that reach the friends in our place:
// the place's own channel, and the street's if someone here is only in that one
function liveChannels(place = null) {
  const homes = Object.values(live.homes).filter((home) => home.api).map((home) => home.api);
  if (!place) return live.channel ? [live.channel, ...homes] : homes;
  const here = (from) => (live.lists[from] || []).map((e) => e && e.id).filter((id) => Object.hasOwn(live.others, id) && live.others[id].place === place);
  const owner = place.split(":")[1], home = live.homes[owner];
  const inside = home && home.api ? here(owner) : [];
  const list = inside.length ? [home.api] : [];
  if (live.channel && here("street").some((id) => !inside.includes(id))) list.push(live.channel);
  return list;
}

// A message for ONE friend, through ONE channel where they are (the two-player games)
function sendToFriend(userId, event, payload) {
  const inIt = (from) => (live.lists[from] || []).some((e) => e && e.id === userId);
  const house = Object.entries(live.homes).find(([owner, home]) => home.api && inIt(owner));
  const channel = live.channel && inIt("street") ? live.channel : house && house[1].api;
  if (channel) channel.send(event, payload);
}

// ---------------------------------------------------------
// Receiving
// ---------------------------------------------------------
// Presence: the list of everyone online on the street, or in a house ([{ id, place }])
function onLivePresence(list, from = "street") {
  live.lists[from] = (Array.isArray(list) ? list : []).slice(0, 60);
  // Someone we don't know yet (they just moved in)? Load the street, then look again
  const unknown = from === "street" && live.lists[from].some((e) => e && typeof e.id === "string" && e.id !== myUserId() && !findFriend("u-" + e.id));
  if (unknown && Date.now() - live.lastUnknown > UNKNOWN_WAIT_MS) {
    live.lastUnknown = Date.now();
    refreshStreet().then(mergeLive);                       // real-neighbors.js
  }
  if (from !== "street") meetParkPeople(live.lists[from]);
  mergeLive();
}

// Someone in the park we don't know (a neighbor's friend)? Ask the server for their name and look, once.
const askedPeople = new Set();
async function meetParkPeople(list) {
  const ids = list.map((e) => e && e.id).filter((id) => typeof id === "string" && /^[0-9a-f-]{36}$/.test(id)
    && id !== myUserId() && (!livePerson(id) || livePerson(id).onlyName) && !askedPeople.has(id)).slice(0, 20);
  if (!ids.length) return;
  ids.forEach((id) => askedPeople.add(id));
  try {
    for (const row of await online.backend.peopleCards(ids)) meetPerson(cleanPerson(row.user_id, row.snapshot, row.updated_at));   // real-friends.js
    mergeLive();
  } catch (error) { ids.forEach((id) => askedPeople.delete(id)); }
}

// All the channels together -> live.others
function mergeLive() {
  const before = live.others;
  const now = {};
  // Someone in two lists: the newest place is true (t). The same moment? "away" only means
  // "not in THIS house", so a real place wins.
  const time = (entry) => clampNumber(entry.t, 0, Number.MAX_SAFE_INTEGER, 0);
  const entries = Object.values(live.lists).flat().filter(Boolean)
    .sort((a, b) => time(a) - time(b) || (a.place !== "away" ? 1 : 0) - (b.place !== "away" ? 1 : 0));
  for (const entry of entries) {
    if (entry.id === myUserId() || !livePerson(entry.id)) continue;   // only people we know
    const old = before[entry.id];
    const place = PLACE_PATTERN.test(entry.place) ? entry.place : "away";
    if (old && (old.t > time(entry) || old.place === place)) { now[entry.id] = { ...old, t: Math.max(old.t || 0, time(entry)) }; continue; }   // their moves told us already
    // Just arrived: where they stood when they said so, until their first move comes
    now[entry.id] = { ...(old || {}), place, t: time(entry), doing: "idle", x: clampNumber(entry.x, 0, WORLD.widest, undefined), y: clampNumber(entry.y, 0, WORLD.height, undefined) };
  }
  live.others = now;
  for (const [id, other] of Object.entries(now)) if (!before[id] || before[id].place !== other.place) knockKnock(id, other.place);
  // Someone new, or someone moved to another place: send our position again (they may be here now)
  if (Object.keys(now).some((id) => !before[id] || before[id].place !== now[id].place)) live.sent = null;
  refreshLiveViews();
}

// A move or an emote from a friend
function onLiveMessage(event, payload) {
  if (!payload || typeof payload.from !== "string") return;
  const other = live.others[payload.from];
  if (!other) return;                                  // not a friend online (or ourselves)
  if (event === "move") {
    if (!PLACE_PATTERN.test(payload.place)) return;
    const t = clampNumber(payload.t, 0, Number.MAX_SAFE_INTEGER, 0);
    if (t < other.t) return;                          // an old message, late
    other.t = t;
    other.place = payload.place;
    other.x = clampNumber(payload.x, 0, WORLD.widest, 320);
    other.y = clampNumber(payload.y, 0, WORLD.height, 300);
    other.dir = ["down", "up", "side"].includes(payload.dir) ? payload.dir : "down";
    other.facing = payload.facing === -1 ? -1 : 1;
    other.doing = typeof payload.doing === "string" && Object.hasOwn(STATE_LOOKS, payload.doing) ? payload.doing : "idle";   // sitting, dancing... (character.js)
    other.pet = /^(park|garden):/.test(payload.place) ? cleanPet(payload.pet) : null;   // park-together.js: their pet came along
  }
  if (event === "look") {
    // New clothes! cleanLook (real-neighbors.js) keeps only real options: never trust their data
    const friend = livePerson(payload.from);
    if (friend) friend.look = cleanLook(payload.look);
  }
  const friendly = !!findFriend("u-" + payload.from);               // invitations and news: friends and neighbors only
  if (event === "cook" && friendly) onCoopMessage(payload);          // cook-together.js
  if (event === "row" && friendly) onRowPing(payload);               // four-in-a-row.js
  if (event === "news" && friendly) onHelperPing();                  // friend-helpers.js
  if (event === "park") onParkMessage(payload);          // park-together.js
  if (event === "say") onSayPing(payload);               // chat.js: they wrote in the local chat
  if (event === "emote") {
    const emote = RULES.online.emotes[payload.e];      // an index into OUR list: never their text
    const ghost = live.ghosts[payload.from];
    if (emote && ghost) showEmote(ghost.el, emote);
  }
}

// "Maya is visiting your yard!" (once in a while, not every time they step in and out)
function knockKnock(userId, place) {
  // A friend came to the park while we're there (park-together.js)
  if (place.startsWith("park:") && place === live.place) {
    if (Date.now() - (live.knocked[userId] || 0) < RULES.online.knockMinutes * 60000) return;
    live.knocked[userId] = Date.now();
    if (Date.now() - (live.parkJoinedAt || 0) < 4000) return;          // they were here before us
    const livesHere = guestStreet ? guestHouse("u-" + userId) : street.friends.some((f) => f.id === "u-" + userId);
    const name = livePerson(userId).name;
    smallToasts.push({ icon: "house", text: livesHere ? name + " came to the park 🌳" : name + " is visiting from another street. Say hi! 👋" });   // street-social.js
    return;
  }
  if (!place.startsWith("yard:" + myUserId()) && place !== "garden:" + myUserId() && !place.startsWith("room:" + myUserId())) return;
  live.greeted = { id: userId, until: Date.now() + 6000 };           // mobile.js: the camera shows who came
  if (Date.now() - (live.knocked[userId] || 0) < RULES.online.knockMinutes * 60000) return;
  live.knocked[userId] = Date.now();
  const friend = livePerson(userId);
  const room = place.split(":")[2];                                  // tap it: go and say hi (house.js)
  smallToasts.push({ icon: "house", text: friend.name + " is " + placeText(place), open: () => (place.startsWith("garden:") ? goToGarden() : goHomeTo(room)) });   // street-social.js
  playSound("knock");
}

// ---------------------------------------------------------
// Sending (every tick)
// ---------------------------------------------------------
function liveTick() {
  // Join or leave the channel when the street changes (signed out, moved...)
  if (!onFriendStreet()) { if (live.channel || live.code) leaveLive(); }
  else if (live.code !== street.code && !live.connecting) { leaveLive(); connectLive(); }
  const place = myPlace();
  if (place !== live.place) {
    live.place = place;
    live.placeAt = Math.max(Date.now(), live.placeAt + 1);
    live.sent = null;
    removeGhosts();                                     // a new scene: draw who's here
  }
  homesTick();
  if (live.channel) tellPlace(live.link, "street", place, leaveLive);   // presence: where we are
  // Our position: only when a friend is HERE to see it, only when it changed, and at most
  // every RULES.online.liveSendMs. (The free plan counts every message: nobody watching = nothing sent.)
  if (companyHere()) {
    const s = live.sent, age = s ? Date.now() - s.at : Infinity;
    if (character.state === "away") rest();             // busy somewhere else? Come and say hi (canMoveFreely)
    const at = parkSendSpot() || character;               // park-together.js: riding the merry-go-round = its middle
    const moved = !s || Math.abs(s.x - at.x) > 1 || Math.abs(s.y - at.y) > 1 || s.doing !== character.state;
    if ((moved && age >= RULES.online.liveSendMs) || age >= STILL_HERE_MS) {   // (a lost message: they still see us soon)
      live.sent = { x: at.x, y: at.y, doing: character.state, at: Date.now() };
      const move = { from: myUserId(), place, t: live.placeAt, x: Math.round(at.x), y: Math.round(at.y), dir: character.dir, facing: character.facing, doing: character.state };
      const pet = parkPetInfo();                          // park-together.js: our pet, in the park
      if (pet) move.pet = pet;
      for (const channel of liveChannels(place)) channel.send("move", move);
    }
  }
  drawGhosts();
}

// ---------------------------------------------------------
// Drawing friends in our scene ("ghosts" = other players' characters)
// ---------------------------------------------------------
function drawGhosts() {
  const here = live.place && live.place !== "away" && !live.place.startsWith("street:") ? live.place : null;   // (the map draws them small: street-people.js)
  // A friend building in the park is ONE character, hammering there: online or not, on every screen
  const builder = parkBuilderId();                       // street.js
  const people = builder ? { ...live.others, [builder]: { place: here, ...PARK_BUILD_SPOT, dir: "down", facing: 1, doing: "crafting" } } : live.others;
  for (const id of Object.keys(live.ghosts)) if (!Object.hasOwn(people, id)) removeGhost(id);
  for (const [id, person] of Object.entries(people)) {
    const friend = livePerson(id);
    if (!here || !friend || person.place !== here) { removeGhost(id); continue; }
    // Their first move didn't come yet? They're at the door: we see them at once
    const other = person.x === undefined || person.y === undefined ? { ...person, ...SCENES[currentScene].entrySpot } : person;
    let ghost = live.ghosts[id];
    if (!ghost || !ghost.el.isConnected) ghost = live.ghosts[id] = makeGhost(friend, other);
    // Walk smoothly toward the last position they sent (far away? just appear there).
    // On a seat in the park (the swing, the merry-go-round...): right on it (park-together.js)
    const seat = parkGhostSpot(other.doing);
    const goal = seat || other;
    const dx = goal.x - ghost.x, dy = goal.y - ghost.y, distance = Math.hypot(dx, dy);
    const step = GHOST_SPEED * (LIVE_TICK_MS / 1000) * 1.5;
    if (seat || distance <= step || distance > 250) { ghost.x = goal.x; ghost.y = goal.y; }
    else { ghost.x += (dx / distance) * step; ghost.y += (dy / distance) * step; }
    const working = String(other.doing).startsWith("garden") && distance < 60;   // walking along a bed while watering it: not "walking"
    const walking = !seat && !working && distance > 1;
    let pose = walking && Math.floor(performance.now() / FRAME_MS) % 2 ? "walkA" : "stand";
    let dir = walking && Math.abs(dx) > Math.abs(dy) ? "side" : other.dir;
    let facing = walking ? Math.sign(dx) || other.facing : other.facing;
    // Standing there: do what they do (sit on the sofa, dance...), like our own character (character.js)
    const doing = !walking && !["idle", "walking", "away", undefined].includes(other.doing) ? other.doing : null;
    if (doing) {
      const look = STATE_LOOKS[doing];
      [dir, pose] = look;
      facing = look[2] || other.facing;
      if (actionPose(pose)) pose += ":" + (Math.floor(performance.now() / (look[3] || 500)) % 2);
    }
    const name = "character live-friend" + (doing ? " " + doing : "");
    if (ghost.el.className !== name) ghost.el.className = name;
    const image = "url(" + getCharacterPicture(dir, pose, false, friend.look, "healthy") + ")";   // sprites-character.js
    const sprite = ghost.el.querySelector(".sprite");
    if (sprite.style.backgroundImage !== image) sprite.style.backgroundImage = image;
    sprite.classList.toggle("flip", dir === "side" && facing === -1);
    ghost.el.style.left = worldX(ghost.x);
    ghost.el.style.top = worldY(ghost.y);
    ghost.el.style.zIndex = doing && ON_FURNITURE.includes(doing) ? 500 : Math.round(ghost.y);
  }
  updateEmoteBar();
}

function makeGhost(friend, other) {
  const el = document.createElement("div");
  el.className = "character live-friend";
  el.innerHTML = characterTemplate + `<div class="live-name"></div>`;   // character.js: the hammer too, when they build for you
  el.querySelector(".craft-hammer").src = hammerPicture();
  el.querySelector(".craft-piece").src = workPiecePicture();
  el.querySelector(".live-name").textContent = friend.name;   // player text: as TEXT
  el.title = friend.name;
  // Playtest 2: click a friend's character to open their profile (search.js)
  el.addEventListener("click", () => { if (!editingLayout) openPlayerProfile(friend.id); });
  document.getElementById("room").appendChild(el);
  return { el, x: other.x, y: other.y };
}

function removeGhost(id) {
  if (live.ghosts[id]) live.ghosts[id].el.remove();
  delete live.ghosts[id];
}

function removeGhosts() {
  for (const id of Object.keys(live.ghosts)) removeGhost(id);
}

// ---------------------------------------------------------
// Emotes
// ---------------------------------------------------------
// A bubble over a character (yours or a friend's) for a moment
function showEmote(characterEl, emote) {
  const old = characterEl.querySelector(".emote-bubble");
  if (old) old.remove();
  const bubble = document.createElement("div");
  bubble.className = "emote-bubble";
  bubble.textContent = emote;
  characterEl.appendChild(bubble);
  setTimeout(() => bubble.remove(), 2500);
}

// What someone just said in the local chat (chat.js), over their head. Player text: textContent only.
const SPEECH_LETTERS = 80;   // longer? The rest is in the chat
function showSpeech(characterEl, text) {
  const old = characterEl.querySelector(".say-bubble");
  if (old) old.remove();
  const bubble = document.createElement("div");
  bubble.className = "say-bubble";
  bubble.dataset.noTranslate = "";
  bubble.textContent = text.length > SPEECH_LETTERS ? text.slice(0, SPEECH_LETTERS - 1) + "…" : text;
  characterEl.appendChild(bubble);
  setTimeout(() => bubble.remove(), 4000 + Math.min(text.length, SPEECH_LETTERS) * 50);
}

// Tells friends online about our new look right away (they redraw us), see setLook in appearance.js
function sendLook() {
  for (const channel of liveChannels()) channel.send("look", { from: myUserId(), look: state.character.look });
}

function sendEmote(index) {
  const emote = RULES.online.emotes[index];
  if (!emote || !liveChannels().length) return;
  if (Date.now() - live.lastEmote < RULES.online.emoteCooldownSeconds * 1000) return;   // no spamming
  live.lastEmote = Date.now();
  showEmote(character.el, emote);
  playSound("pop");
  for (const channel of liveChannels()) channel.send("emote", { from: myUserId(), e: index });
}

// The bar is one small button; a tap opens the emotes, and it closes by itself when you stop using it
let emoteCloseTimer = null;
const emotesOpen = () => document.getElementById("emote-bar").classList.contains("open");
function openEmotes(open) {
  const bar = document.getElementById("emote-bar");
  clearTimeout(emoteCloseTimer);
  bar.classList.toggle("open", open);
  bar.querySelector(".emote-toggle").setAttribute("aria-expanded", open);
  if (open) emoteCloseTimer = setTimeout(() => openEmotes(false), RULES.online.emoteBarSeconds * 1000);
}
Object.assign(PIXEL_ICONS, {
  emote(p) {   // a smiling face
    p.ellipse(8, 8, 7, 7, "#a86a1c"); p.ellipse(8, 8, 6, 6, "#ffd35a"); p.ellipse(7, 6, 3, 2, "#ffe89a");
    p.rect(5, 6, 2, 3, "#4a2c17"); p.rect(10, 6, 2, 3, "#4a2c17");
    p.px(4, 10, "#4a2c17"); p.rect(5, 11, 6, 1, "#4a2c17"); p.px(11, 10, "#4a2c17"); p.rect(6, 12, 4, 1, "#c9546a");
  },
});

// The emote button shows only when a friend is HERE with you
function updateEmoteBar() {
  const bar = document.getElementById("emote-bar");
  const together = companyHere() && Object.keys(live.ghosts).length > 0;
  if (bar.hidden === together) { bar.hidden = !together; openEmotes(false); }
  document.body.classList.toggle("together", together);     // mobile.css: the activity card gets small, to see each other
}

// ---------------------------------------------------------
// Other screens that show who's online
// ---------------------------------------------------------
let liveSignature = "";
function refreshLiveViews() {
  const signature = JSON.stringify(Object.entries(live.others).map(([id, o]) => [id, o.place]));
  if (signature === liveSignature) return;
  liveSignature = signature;
  drawStreetPeople();                                     // the map: little people where they are (street-people.js)
  if (currentScene === "neighborhood") {                  // the map: green dots (neighborhood.js)
    for (const friend of street.friends) {
      const label = document.querySelector(`[data-label="${CSS.escape(friend.id)}"]`);
      if (label) fillHouseLabel(label, withHouseInfo(friend));
    }
  }
  if (openAppId === "porch" || openAppId === "friends") refreshPhone();              // porch.js: "Online now"
}

// ---------------------------------------------------------
// The invite link: index.html?street=K7QM2P
// ---------------------------------------------------------
const INVITE_KEY = "porchlight-invite";

// On load: remember the code (sessionStorage), and tidy the address bar
function readInviteLink() {
  const params = new URLSearchParams(location.search);
  const code = (params.get("street") || "").trim().toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(code)) sessionStorage.setItem(INVITE_KEY, code);
  if (params.has("street")) {
    params.delete("street");
    const rest = params.toString().replace(/=(&|$)/g, "$1");   // "dev=" -> "dev"
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : ""));
  }
}

function pendingInvite() {
  return sessionStorage.getItem(INVITE_KEY);
}

// After loading the street (real-neighbors.js): move onto the invited street
let usingInvite = false;
async function useInvite() {
  const code = pendingInvite();
  if (!code || !online.user || usingInvite) return;
  usingInvite = true;
  sessionStorage.removeItem(INVITE_KEY);                  // once, whatever happens
  try {
    if (street.code === code) return;
    if (street.code && !(await askPlayer("Move to your friend's street (" + code + ")? You'll leave your street " + street.code + ".", { yes: "Move", no: "Stay" }))) return;
    await online.backend.joinStreet(code);                // the server checks the code and the 9-player limit
    await refreshStreet();
    showMessage("🏮 Welcome to your friend's street! Open the Porch app to see who lives here.");
  } catch (error) {
    inviteFailed(error);                                  // my-street.js: full, gone, removed... what to do now
  } finally {
    usingInvite = false;
  }
}

// The link to send (on the website), or just the code (playing from a file)
function inviteLink() {
  return location.protocol.startsWith("http") ? location.origin + location.pathname + "?street=" + street.code : street.code;
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupLive() {
  const bar = document.getElementById("emote-bar");
  // Small by default (2026-12-18: "it takes too much screen"): one button that opens the rest
  bar.innerHTML = `<button type="button" class="emote-toggle" data-emote-toggle title="Emotes and games" aria-expanded="false">${pixelIcon("emote")}</button>` + RULES.online.emotes.map((e, i) => `<button type="button" data-emote="${i}" title="Send ${e}">${e}</button>`).join("")
    + `<button type="button" class="play-button" data-play-together title="Play a game together">🎮 Play</button>`;
  bar.addEventListener("click", (event) => {
    if (event.target.closest("[data-emote-toggle]")) return openEmotes(!emotesOpen());
    openEmotes(true);                                        // you're using it: it stays open a little longer
    const button = event.target.closest("[data-emote]");
    if (button) sendEmote(Number(button.dataset.emote));
    if (event.target.closest("[data-play-together]")) { openEmotes(false); openCoopChoice(); }   // cook-together.js
  });
  setInterval(liveTick, LIVE_TICK_MS);
  // Closing the tab: leave right away, so friends don't see a ghost for a while
  // (a phone can bring the same page back later: then the next tick connects again)
  window.addEventListener("pagehide", leaveAllLive);
  // A phone that slept lost the connection without telling us: start fresh
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > SLEPT_MS) leaveAllLive();
  });
}

// Read ?street=CODE right away (before the title screen draws)
readInviteLink();
