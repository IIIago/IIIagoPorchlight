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
//
// Places look like:  "yard:<user id>"           someone's yard
//                    "room:<user id>:<room id>"  a room in someone's house
//                    "away"                      the map, the city...
//
// SECURITY: a live message comes from another player's browser, so it
// could say anything. We only SHOW them: every value is checked (a known
// friend, a real place, numbers on the screen, an emote from the list),
// names come from the friend's cleaned profile (real-neighbors.js), and
// nothing here ever gives gold or items.
// =========================================================

const LIVE_EVENTS = ["move", "emote", "look"];        // the broadcast messages we listen to (online.js)
const LIVE_TICK_MS = 100;                     // how often we check (and draw friends)
const GHOST_SPEED = 90;                       // friends' characters walk this fast to catch up (pixels/second)
const PLACE_PATTERN = /^(yard:[0-9a-f-]{36}|room:[0-9a-f-]{36}:[a-z]{1,20}|away)$/;

const live = {
  channel: null,        // { track, send, leave } from the backend, or null
  code: null,           // the street we're live on
  connecting: false,
  others: {},           // friends online now: user id -> { place, x, y, dir, facing }
  place: null,          // our place, last time we told the others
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
  const friend = visitingId && findFriend(visitingId);    // visiting a REAL friend?
  if (currentScene === "yard") return "yard:" + me;
  if (currentScene === "room") return "room:" + me + ":" + currentRoomId;                 // house.js
  if (currentScene === "visit" && friend) return "yard:" + userIdOf(friend.id);
  if (currentScene === "tour" && friend) return "room:" + userIdOf(friend.id) + ":" + tourRoomId;   // house-tour.js
  return "away";
}

// A friend online right now? (house id "u-<user id>")
function isOnlineNow(houseId) {
  return Object.hasOwn(live.others, userIdOf(houseId));
}

// "in their yard", "visiting you!"... for the Porch app
function placeText(place) {
  if (!place || place === "away") return "out and about";
  const [kind, owner] = place.split(":");
  const whose = owner === myUserId() ? "your" : findFriend("u-" + owner) ? findFriend("u-" + owner).name + "'s" : "a";
  if (owner === myUserId()) return kind === "yard" ? "visiting your yard!" : "touring your house!";
  return kind === "yard" ? "in " + whose + " yard" : "in " + whose + " house";
}

// ---------------------------------------------------------
// Joining and leaving the street's channel
// ---------------------------------------------------------
async function connectLive() {
  live.connecting = true;
  const code = street.code;
  try {
    const channel = await online.backend.joinLive(code, myUserId(), { presence: onLivePresence, message: onLiveMessage });
    if (street.code !== code || !onFriendStreet()) { channel.leave(); return; }   // moved while we were connecting
    live.channel = channel;
    live.code = code;
    live.place = null;            // say where we are on the next tick
  } catch (error) {
    // Not set up yet (05-live.sql), or no internet: the game works without it. Try again later.
    live.code = code;             // (don't retry every 100 ms: the street refresh resets it)
    setTimeout(() => { if (!live.channel) live.code = null; }, 60000);
  } finally {
    live.connecting = false;
  }
}

function leaveLive() {
  if (live.channel) live.channel.leave();
  live.channel = null;
  live.code = null;
  live.others = {};
  removeGhosts();
}

// ---------------------------------------------------------
// Receiving
// ---------------------------------------------------------
// Presence: the list of everyone online on the street ([{ id, place }])
function onLivePresence(list) {
  const before = live.others;
  const now = {};
  for (const entry of list) {
    if (!entry || entry.id === myUserId() || !findFriend("u-" + entry.id)) continue;   // only real friends
    const place = PLACE_PATTERN.test(entry.place) ? entry.place : "away";
    now[entry.id] = { ...(before[entry.id] || {}), place };
    if (!before[entry.id] || before[entry.id].place !== place) knockKnock(entry.id, place);
  }
  live.others = now;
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
    other.place = payload.place;
    other.x = clampNumber(payload.x, 0, WORLD.width, 320);
    other.y = clampNumber(payload.y, 0, WORLD.height, 300);
    other.dir = ["down", "up", "side"].includes(payload.dir) ? payload.dir : "down";
    other.facing = payload.facing === -1 ? -1 : 1;
  }
  if (event === "look") {
    // New clothes! cleanLook (real-neighbors.js) keeps only real options: never trust their data
    const friend = findFriend("u-" + payload.from);
    if (friend) friend.look = cleanLook(payload.look);
  }
  if (event === "emote") {
    const emote = RULES.online.emotes[payload.e];      // an index into OUR list: never their text
    const ghost = live.ghosts[payload.from];
    if (emote && ghost) showEmote(ghost.el, emote);
  }
}

// "Maya is visiting your yard!" (once in a while, not every time they step in and out)
function knockKnock(userId, place) {
  if (!place.startsWith("yard:" + myUserId()) && !place.startsWith("room:" + myUserId())) return;
  if (Date.now() - (live.knocked[userId] || 0) < RULES.online.knockMinutes * 60000) return;
  live.knocked[userId] = Date.now();
  const friend = findFriend("u-" + userId);
  smallToasts.push({ icon: "house", text: friend.name + " is " + placeText(place) });   // street-social.js
  playSound("knock");
}

// ---------------------------------------------------------
// Sending (every tick)
// ---------------------------------------------------------
function liveTick() {
  // Join or leave the channel when the street changes (signed out, moved...)
  if (!onFriendStreet()) { if (live.channel || live.code) leaveLive(); return; }
  if (live.code !== street.code && !live.connecting) { leaveLive(); connectLive(); return; }
  if (!live.channel) return;

  const place = myPlace();
  if (place !== live.place) {
    live.place = place;
    live.sent = null;
    live.channel.track({ place });                      // presence: where we are
    removeGhosts();                                     // a new scene: draw who's here
  }
  // Our position: only when a friend is HERE to see it, only when it changed, and at most
  // every RULES.online.liveSendMs. (The free plan counts every message: nobody watching = nothing sent.)
  const company = Object.values(live.others).some((other) => other.place === place);
  if (place !== "away" && company) {
    const s = live.sent;
    const moved = !s || Math.abs(s.x - character.x) > 1 || Math.abs(s.y - character.y) > 1;
    if (moved && (!s || Date.now() - s.at >= RULES.online.liveSendMs)) {
      live.sent = { x: character.x, y: character.y, at: Date.now() };
      live.channel.send("move", { from: myUserId(), place, x: Math.round(character.x), y: Math.round(character.y), dir: character.dir, facing: character.facing });
    }
  }
  drawGhosts();
}

// ---------------------------------------------------------
// Drawing friends in our scene ("ghosts" = other players' characters)
// ---------------------------------------------------------
function drawGhosts() {
  const here = live.place && live.place !== "away" ? live.place : null;
  for (const [id, other] of Object.entries(live.others)) {
    const friend = findFriend("u-" + id);
    const show = here && friend && other.place === here && other.x !== undefined;
    if (!show) { removeGhost(id); continue; }
    let ghost = live.ghosts[id];
    if (!ghost || !ghost.el.isConnected) ghost = live.ghosts[id] = makeGhost(friend, other);
    // Walk smoothly toward the last position they sent (far away? just appear there)
    const dx = other.x - ghost.x, dy = other.y - ghost.y, distance = Math.hypot(dx, dy);
    const step = GHOST_SPEED * (LIVE_TICK_MS / 1000) * 1.5;
    if (distance <= step || distance > 250) { ghost.x = other.x; ghost.y = other.y; }
    else { ghost.x += (dx / distance) * step; ghost.y += (dy / distance) * step; }
    const walking = distance > 1;
    const pose = walking && Math.floor(performance.now() / FRAME_MS) % 2 ? "walkA" : "stand";
    const dir = walking && Math.abs(dx) > Math.abs(dy) ? "side" : other.dir;
    const image = "url(" + getCharacterPicture(dir, pose, false, friend.look, "healthy") + ")";   // sprites-character.js
    const sprite = ghost.el.querySelector(".sprite");
    if (sprite.style.backgroundImage !== image) sprite.style.backgroundImage = image;
    sprite.classList.toggle("flip", (walking ? Math.sign(dx) || other.facing : other.facing) === -1);
    ghost.el.style.left = worldX(ghost.x);
    ghost.el.style.top = worldY(ghost.y);
    ghost.el.style.zIndex = Math.round(ghost.y);
  }
  updateEmoteBar();
}

function makeGhost(friend, other) {
  const el = document.createElement("div");
  el.className = "character live-friend";
  el.innerHTML = `<div class="sprite"></div><div class="live-name"></div>`;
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

// Tells friends online about our new look right away (they redraw us), see setLook in appearance.js
function sendLook() {
  if (live.channel) live.channel.send("look", { from: myUserId(), look: state.character.look });
}

function sendEmote(index) {
  const emote = RULES.online.emotes[index];
  if (!emote || !live.channel) return;
  if (Date.now() - live.lastEmote < RULES.online.emoteCooldownSeconds * 1000) return;   // no spamming
  live.lastEmote = Date.now();
  showEmote(character.el, emote);
  playSound("pop");
  live.channel.send("emote", { from: myUserId(), e: index });
}

// The emote buttons show only when a friend is HERE with you
function updateEmoteBar() {
  const bar = document.getElementById("emote-bar");
  const together = Object.keys(live.ghosts).length > 0;
  if (bar.hidden === together) bar.hidden = !together;
}

// ---------------------------------------------------------
// Other screens that show who's online
// ---------------------------------------------------------
let liveSignature = "";
function refreshLiveViews() {
  const signature = JSON.stringify(Object.entries(live.others).map(([id, o]) => [id, o.place]));
  if (signature === liveSignature) return;
  liveSignature = signature;
  if (currentScene === "neighborhood") {                  // the map: green dots (neighborhood.js)
    for (const friend of street.friends) {
      const label = document.querySelector(`[data-label="${CSS.escape(friend.id)}"]`);
      if (label) fillHouseLabel(label, withHouseInfo(friend));
    }
  }
  if (openAppId === "porch") refreshPhone();              // porch.js: "Online now"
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
    if (street.code && !confirm("Move to your friend's street (" + code + ")? You'll leave your street " + street.code + ".")) return;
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
  bar.innerHTML = RULES.online.emotes.map((e, i) => `<button type="button" data-emote="${i}" title="Send ${e}">${e}</button>`).join("");
  bar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-emote]");
    if (button) sendEmote(Number(button.dataset.emote));
  });
  setInterval(liveTick, LIVE_TICK_MS);
  // Closing the tab: leave right away, so friends don't see a ghost for a while
  window.addEventListener("pagehide", () => { if (live.channel) live.channel.leave(); });
}

// Read ?street=CODE right away (before the title screen draws)
readInviteLink();
