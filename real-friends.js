// =========================================================
// REAL FRIENDS (playtest 2, 2026-12-12): "It's not possible to add friends,
// not by name nor with #id"
//
// A STREET (real-neighbors.js) is a small group that shares a map.
// A FRIEND can be anyone: find them by name or #id, send a request, they
// accept. Friends can visit each other's house, like it and send gifts,
// even when they live on different streets.
//
// Where you see it:
//   - the Friends app: your friends, the requests, Find people (everything about friends is there)
//   - click a name in the chat: their profile, with "Add friend"
//
// SECURITY: the server (supabase/07-social.sql) keeps the requests and
// checks every rule. Names come from other players: always escapeHtml,
// and cleanFriend / cleanPerson keep only safe data.
// =========================================================

const realFriends = {
  friends: [],       // players (like street friends: you can visit their house)
  sent: [],          // { id, name, playerId, look, lastLogin }
  received: [],
  results: null,     // the last search (null = no search yet)
  query: "",
  error: "",         // why the last search didn't work ("" = it did)
  announced: {},     // requests we already told you about (not saved)
  people: {},        // everyone we've met (search, chat), to open their profile
};

// Is the online part ready? (signed in)
function realFriendsOn() {
  return !!(online.backend && online.user);
}

// A short "person" from the server (search, requests, chat): name, #id, look
function cleanPerson(userId, raw, lastSeen) {
  if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/.test(userId)) return null;
  const s = isObject(raw) ? raw : {};
  return {
    id: "u-" + userId,
    real: true,
    name: typeof s.name === "string" && checkName(s.name) === "" ? s.name : "Player",
    playerId: clampNumber(Number(s.playerId), 0, 99999999, 0),
    look: cleanLook(s.look),                                   // real-neighbors.js
    lastLogin: Date.parse(lastSeen) - online.clockOffset || Date.now(),
    onlyName: !isObject(s.look),                               // from the chat: we don't know their clothes yet (live.js asks)
  };
}

// Remembers a person, so a click on their name can open their profile
function meetPerson(person) {
  if (!person) return person;
  const known = realFriends.people[person.id];
  if (known && person.onlyName && !known.onlyName) return known;   // we already know more than this
  return (realFriends.people[person.id] = person);
}

// Someone real we know about: a friend (full) or just a person (short)
function findRealPerson(id) {
  return findFriend(id) || realFriends.people[id] || null;
}

// ---------------------------------------------------------
// Loading (with the street, every STREET_REFRESH_SECONDS)
// ---------------------------------------------------------
async function refreshRealFriends() {
  if (!realFriendsOn()) {
    realFriends.friends = []; realFriends.sent = []; realFriends.received = [];
    return;
  }
  const rows = await online.backend.myFriends();
  const friends = [], sent = [], received = [];
  (Array.isArray(rows) ? rows : []).slice(0, 200).forEach((row, i) => {
    if (row.status === "friend") {
      const friend = cleanFriend(row);                         // real-neighbors.js: their whole house, cleaned
      if (friend) friends.push({ ...friend, replaces: null, far: true });   // far: not a lot on your map
    } else {
      const person = meetPerson(cleanPerson(row.user_id, row.snapshot, row.updated_at));
      if (person && row.status === "sent") sent.push(person);
      if (person && row.status === "received") received.push(person);
    }
  });
  realFriends.friends = friends;
  realFriends.sent = sent;
  realFriends.received = received;
  // "Maya wants to be your friend!" (once per request)
  for (const person of received) {
    if (realFriends.announced[person.id]) continue;
    realFriends.announced[person.id] = true;
    notify(person.name + " wants to be your friend! Answer in the Friends app.");
  }
  updateMessageBadges();   // messages.js: the red number on Friends
}

// ---------------------------------------------------------
// Actions (the server checks each one)
// ---------------------------------------------------------
async function realFriendAction(action, id) {
  if (!realFriendsOn() || typeof id !== "string" || !id.startsWith("u-")) return;
  const userId = id.slice(2);
  const person = findRealPerson(id);
  const name = person ? person.name : "them";
  try {
    if (action === "add") {
      const result = await online.backend.sendFriendRequest(userId);
      showMessage(result === "friends" ? "You and " + name + " are friends now!" : "Friend request sent to " + name + ".");
    }
    if (action === "accept") {
      await online.backend.answerFriendRequest(userId, true);
      showMessage("You and " + name + " are friends now!");
    }
    if (action === "decline") await online.backend.answerFriendRequest(userId, false);
    if (action === "cancel" || action === "remove") {
      if (action === "remove" && !(await askPlayer("Remove " + name + " from your friends?", { yes: "Remove friend", no: "Stay friends", danger: true }))) return;
      await online.backend.removeFriend(userId);
    }
    await refreshRealFriends();
  } catch (error) {
    showMessage(String(error.message || error));
  }
  refreshPhone();
}

// Searches the server (name or #id)
async function searchRealPlayers(text) {
  realFriends.query = String(text).slice(0, SEARCH_MAX_LENGTH).trim();   // search.js
  if (!realFriendsOn() || !realFriends.query) { realFriends.results = null; return; }
  try {
    const rows = await online.backend.searchPlayers(realFriends.query);
    realFriends.error = "";
    realFriends.results = (Array.isArray(rows) ? rows : []).slice(0, 10)
      .map((r) => meetPerson(cleanPerson(r.user_id, { name: r.name, playerId: r.player_id, look: r.look }, r.last_seen)))
      .filter(Boolean);
  } catch (error) {
    realFriends.results = [];
    // On the screen too: "Nobody found" made players think their friend doesn't exist.
    // (Error PGRST202 = the server doesn't know the function: run supabase/07-social.sql.)
    realFriends.error = "Friend search isn't working right now. It's not you: try again later.";
    console.error("Friend search failed. Was supabase/07-social.sql run?", error);
  }
}

// ---------------------------------------------------------
// Drawing
// ---------------------------------------------------------
// The right button for a real person: Add / Sent / Accept / Friends
function realFriendButton(id) {
  if (id === "u-" + myUserId()) return "";
  if (realFriends.friends.some((f) => f.id === id)) {
    return `<button class="craft-button" data-real-visit="${id}">🏠 Visit</button>
      <button class="craft-button" data-real-friend="remove" data-id="${id}">Remove friend</button>`;
  }
  if (realFriends.received.some((p) => p.id === id)) {
    return `<button class="craft-button" data-real-friend="accept" data-id="${id}">Accept</button>
      <button class="craft-button" data-real-friend="decline" data-id="${id}">Decline</button>`;
  }
  if (realFriends.sent.some((p) => p.id === id)) {
    return `<button class="craft-button" data-real-friend="cancel" data-id="${id}" title="Cancel the request">Request sent ✕</button>`;
  }
  return `<button class="craft-button" data-real-friend="add" data-id="${id}">Add friend</button>`;
}

// One row: face, name, #id, last seen, buttons
function realPersonRow(person, note = "") {
  return `
    <div class="friend-row">
      <button class="portrait-button" data-profile="${person.id}" title="Open profile">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, person.look, "healthy")}" alt="">
      </button>
      <div class="dm-text">
        <b>${escapeHtml(person.name)}</b> <span class="small">#${person.playerId}</span>
        <span class="small"><span class="status-dot ${activityStatus(person.lastLogin)}"></span> ${note || "Played " + timeAgo(person.lastLogin)}</span>
        <div class="friend-buttons">${realFriendButton(person.id)}</div>
      </div>
    </div>`;
}

// Your real friends (Friends app › Friends, above the town's: friends.js)
function drawRealFriends() {
  if (!realFriendsOn()) return "";
  const rows = realFriends.friends.map((f) => {
    const likes = friendLikes(f);   // street-social.js
    const now = isOnlineNow(f.id) ? `<b>Online now</b>, ${escapeHtml(placeText(live.others[userIdOf(f.id)].place))}` : "";   // live.js
    const needs = friendJobFrom(f.id) ? `🔧 <b>Looking for a specialist</b>` : "";   // friend-helpers.js
    return realPersonRow(f, [now, needs].filter(Boolean).join(" · ")).replace(`<div class="friend-buttons">`, `<div class="friend-buttons">
      <button class="craft-button" data-porch-like="${f.id}" ${likes.liked ? "disabled" : ""}>${likes.liked ? "❤️ Liked" : "🤍 Like"}</button>
      <button class="craft-button" data-porch-gift="${f.id}">🎁 Gift</button>${friendStreetButton(f.id)}${coopInviteButton(f.id)}`);
  }).join("");
  return `
    <h3>👥 Your friends (${realFriends.friends.length})</h3>
    ${rows || `<p class="small">No friends yet. Look for them in Find people, by name or #id.</p>`}`;
}

// Real players' requests (Friends app › Requests, above the town's)
const drawRealReceived = () => (realFriendsOn() ? realFriends.received.map((p) => realPersonRow(p, "wants to be your friend")).join("") : "");
const drawRealSent = () => (realFriendsOn() ? realFriends.sent.map((p) => realPersonRow(p, "waiting for an answer")).join("") : "");

// A real player's profile (Friends app › Find people, or a click in the chat)
function drawRealProfile(person) {
  const friend = findFriend(person.id);
  return `
    <h3>${escapeHtml(person.name)}</h3>
    ${profileCard(getCharacterPicture("down", "stand", false, person.look, "healthy"), `
      <li><span>${pixelIcon("profile")} Player id</span> <b>#${person.playerId}</b></li>
      <li><span><span class="status-dot ${activityStatus(person.lastLogin)}"></span> Last login</span> <b>${timeAgo(person.lastLogin)}</b></li>
      ${friend ? `<li><span>${pixelIcon("heart")} Hearts</span> <b>${friend.hearts}</b></li>` : ""}`)}
    <div class="profile-actions">${coopInviteButton(person.id)}${rowButton(person.id)}${friendStreetButton(person.id)}${realFriendButton(person.id)}</div>
    ${friend ? `<h3>About me</h3><p class="about-me">${friend.bio ? escapeHtml(friend.bio) : "<i>Nothing here yet.</i>"}</p>`
      : `<p class="small">Friends can visit each other's houses, like them and send gifts.</p>`}`;
}

// The red badge on the Friends app: requests waiting for you (messages.js adds the town's)
function realFriendBadge() {
  return realFriendsOn() ? realFriends.received.length : 0;
}

// ---------------------------------------------------------
// Clicks (phone.js sends every phone click here)
// ---------------------------------------------------------
function realFriendsClick(event) {
  const action = event.target.closest("[data-real-friend]");
  const visit = event.target.closest("[data-real-visit]");
  if (action) realFriendAction(action.dataset.realFriend, action.dataset.id);
  if (visit && findFriend(visit.dataset.realVisit)) {
    togglePhone();
    visitHouse(visit.dataset.realVisit);                      // neighborhood.js
  }
  const like = event.target.closest("[data-porch-like]");
  const gift = event.target.closest("[data-porch-gift]");
  if (like) likeFriendHouse(like.dataset.porchLike).then(refreshPhone);   // street-social.js: the server counts it
  if (gift) openGiftPanel(gift.dataset.porchGift);                        // street-social.js
}
