// =========================================================
// FRIENDS (phone app "Friends")
// To be friends, one player sends a REQUEST and the other ACCEPTS it.
//   - "Add friend" on a profile sends a request (it waits in "Sent")
//   - requests you receive wait in "Requests": Accept or Decline
//   - if you add someone who already asked you, you're friends at once
// Friends' direct messages go to your main inbox; everybody else's go
// to the quiet "Requests" folder (messages.js).
//
// For now the other players are made up: active players accept your
// request after a few seconds, away players sometimes, inactive never.
// Now and then (at most every RULES.friends.npcRequestHours) a made-up NEIGHBOR from your street sends
// YOU a request: one at a time, and never again after you said no.
//
// SECURITY: player ids come from buttons (editable!), so every id is
// checked against the real players. Later the SERVER keeps the requests,
// so nobody can make themselves someone's friend without their OK.
// =========================================================

// Made-up players say so after their name, so you always know who is a real person (the owner, 2026-12-20)
const isBot = (player) => !!player && !player.real && !player.mine;
const botName = (player) => player.name + (isBot(player) ? " (bot)" : "");                              // as text
const botTag = (player) => (isBot(player) ? ` <span class="bot-tag" data-no-translate>(bot)</span>` : "");   // in HTML

function isFriend(id) {
  return state.friends.includes(id);
}
function requestSentTo(id) {
  return Object.hasOwn(state.friendRequests.sent, id);
}
function requestFrom(id) {
  return Object.hasOwn(state.friendRequests.received, id);
}
function pendingRequests() {
  return Object.keys(state.friendRequests.received).length;
}

// ---------------------------------------------------------
// Sending, accepting, declining
// ---------------------------------------------------------
function whyCantRequest(id) {
  if (!messagePlayer(id)) return "Unknown player";                 // messages.js: real players only
  if (isFriend(id)) return "Already friends";
  if (requestSentTo(id)) return "Request already sent";
  if (state.friends.length >= RULES.friends.max) return "Your friends list is full";
  if (Object.keys(state.friendRequests.sent).length >= RULES.friends.maxPendingSent) return "Too many requests waiting";
  return "";
}

function sendFriendRequest(id) {
  const reason = whyCantRequest(id);
  if (reason) return showMessage(reason);
  if (requestFrom(id)) return acceptFriend(id);                    // they asked first: friends now
  state.friendRequests.sent[id] = Date.now();
  saveState();
  showMessage("Friend request sent to " + messagePlayer(id).name + ".");
  scheduleFriendAnswer(id);
  devLog("Friend request sent: " + id);
}

function cancelFriendRequest(id) {
  if (!requestSentTo(id)) return;
  delete state.friendRequests.sent[id];
  saveState();
}

// Becomes friends (from a request you received, or when they accept yours)
function makeFriends(id) {
  delete state.friendRequests.sent[id];
  delete state.friendRequests.received[id];
  if (!isFriend(id)) state.friends.push(id);
  saveState();
  updateMessageBadges();
}

function acceptFriend(id) {
  if (!requestFrom(id) || !messagePlayer(id)) return;
  if (state.friends.length >= RULES.friends.max) return showMessage("Your friends list is full.");
  makeFriends(id);
  notify("You and " + messagePlayer(id).name + " are friends now!");
}

function declineFriend(id) {
  if (!requestFrom(id)) return;
  delete state.friendRequests.received[id];   // (they are not told: no hard feelings)
  if (!state.friendRequests.no.includes(id)) state.friendRequests.no.push(id);   // and they won't ask again
  saveState();
  updateMessageBadges();
}

function removeFriend(id) {
  if (!isFriend(id)) return;
  state.friends = state.friends.filter((f) => f !== id);
  saveState();
  notify(messagePlayer(id).name + " is no longer your friend.");
}

// ---------------------------------------------------------
// Made-up players
// ---------------------------------------------------------

// They answer your request (or not, if they don't play much)
function scheduleFriendAnswer(id) {
  const player = messagePlayer(id);
  const status = activityStatus(player.lastLogin);
  if (isMovedOut(player) || status === "inactive") return;        // stays waiting
  if (status === "away" && Math.random() < 0.5) return;
  const [min, max] = RULES.friends.answerSeconds;
  setTimeout(() => {
    if (!requestSentTo(id)) return;                                // you cancelled it
    makeFriends(id);
    notify("🤝 " + botName(player) + " accepted your friend request!");
    refreshPhone();
  }, (min + Math.random() * (max - min)) * 1000);
}

// A made-up player asks to be YOUR friend
function receiveFriendRequest(id) {
  if (!messagePlayer(id) || isFriend(id) || requestFrom(id) || requestSentTo(id)) return;
  state.friendRequests.received[id] = Date.now();
  saveState();
  notify("🤝 " + botName(messagePlayer(id)) + " wants to be your friend!");
  updateMessageBadges();
  refreshPhone();
}

// Someone who asked and then moved out (a real person has their house now): their request goes too
function dropOldRequests() {
  const box = state.friendRequests, gone = Object.keys(box.received).filter((id) => !isStreetNeighbor(id));   // neighbors.js
  if (!gone.length) return;
  gone.forEach((id) => { delete box.received[id]; });
  saveState();
  updateMessageBadges();
}

// main.js calls this every second
function friendsTick() {
  if (tutorialActive()) return;   // tutorial.js: Ana's request comes first, strangers wait
  // On a street with REAL players (real-neighbors.js), made-up people don't ask to be your friend:
  // your friends are the people who live there (the owner's feedback, 2026-12-18)
  if (street.code && street.friends.length) return;
  if (online.user && !street.loaded) return;   // still asking the server who lives here: wait, they may be real people
  dropOldRequests();
  const now = Date.now(), box = state.friendRequests, wait = RULES.friends.npcRequestHours * 3600000;
  if (!box.nextBot) { box.nextBot = now + wait / 4; saveState(); }  // saved: opening the game again doesn't bring another one
  if (now < box.nextBot) return;
  box.nextBot = now + wait;
  saveState();
  if (pendingRequests() > 0) return;                               // one at a time
  const candidates = streetNeighbors().filter((p) => activityStatus(p.lastLogin) === "active"   // neighbors.js: only your street
    && !isFriend(p.id) && !requestSentTo(p.id) && !box.no.includes(p.id));
  if (candidates.length) receiveFriendRequest(pickRandom(candidates).id);
}

// ---------------------------------------------------------
// Buttons on profiles (search.js)
// ---------------------------------------------------------
function friendButton(id) {
  if (isFriend(id)) return `<button class="craft-button" data-friend-remove="${id}">Remove friend</button>`;
  if (requestFrom(id)) return `<button class="craft-button" data-friend-accept="${id}">Accept request</button>`;
  if (requestSentTo(id)) return `<button class="craft-button" data-friend-cancel="${id}" title="Cancel the request">Request sent ✕</button>`;
  return `<button class="craft-button" data-friend-add="${id}">Add friend</button>`;
}

// ---------------------------------------------------------
// The Friends app: your friends, and the requests
// ---------------------------------------------------------
// Its tabs (Friends, Requests, Find people) are listed in phone.js PHONE_APPS.

// One row: face, name, status, and some buttons
function friendRow(player, buttons, note = "") {
  return `
    <div class="friend-row">
      <button class="portrait-button" data-friend-profile="${player.id}" title="Open profile">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, player.look, "healthy")}" alt="">
      </button>
      <div class="dm-text">
        <b>${escapeHtml(player.name)}${botTag(player)}</b>
        <span class="small"><span class="status-dot ${activityStatus(player.lastLogin)}"></span> ${note || timeAgo(player.lastLogin)}</span>
        <div class="friend-buttons">${buttons}</div>
      </div>
    </div>`;
}

function drawFriendList() {
  const friends = state.friends.map(messagePlayer).filter(Boolean)
    .sort((a, b) => b.lastLogin - a.lastLogin);                    // who played most recently first
  const real = drawRealFriends();                                  // real-friends.js: real players first
  const town = real ? "<h3>🏘️ Friends in town</h3>" : "";          // (the game's own neighbors)
  if (!friends.length) {
    return real + town + `<p class="small">No friends yet. Look someone up in "Find people" (or click a name in the chat),
      open their profile and press "Add friend". They must accept.</p>`;
  }
  return real + town + `<p class="small">${friends.length} / ${RULES.friends.max} friends</p>` + friends.map((p) => friendRow(p, `
    <button class="craft-button" data-dm-open="${p.id}">Message</button>
    <button class="craft-button" data-visit-nh="${p.neighborhood}" data-visit-house="${p.id}">Visit</button>`)).join("");
}

function drawFriendRequests() {
  const received = Object.keys(state.friendRequests.received).map(messagePlayer).filter(Boolean);
  const sent = Object.keys(state.friendRequests.sent).map(messagePlayer).filter(Boolean);
  const realReceived = drawRealReceived(), realSent = drawRealSent();   // real-friends.js: real players first
  let html = `<h3>Received</h3>` + realReceived;
  html += received.length ? received.map((p) => friendRow(p, `
      <button class="craft-button" data-friend-accept="${p.id}">Accept</button>
      <button class="craft-button" data-friend-decline="${p.id}">Decline</button>`, "wants to be your friend")).join("")
    : realReceived ? "" : `<p class="small">No requests.</p>`;
  html += `<h3>Sent</h3>` + realSent;
  html += sent.length ? sent.map((p) => friendRow(p, `
      <button class="craft-button" data-friend-cancel="${p.id}">Cancel</button>`, "waiting for an answer")).join("")
    : realSent ? "" : `<p class="small">No requests waiting.</p>`;
  return html;
}

// The phone's click listener sends friend actions here
function friendsClick(event) {
  const find = (name) => event.target.closest("[data-friend-" + name + "]");
  const actions = {
    add: sendFriendRequest, accept: acceptFriend, decline: declineFriend,
    cancel: cancelFriendRequest, remove: removeFriend, profile: openPlayerProfile,   // chat.js
  };
  for (const [name, action] of Object.entries(actions)) {
    const button = find(name);
    if (button) {
      action(button.dataset["friend" + name[0].toUpperCase() + name.slice(1)]);
      if (name !== "profile") refreshPhone();
    }
  }
}

// main.js calls this once
function setupFriends() {
  // SECURITY: the save can be edited: keep only real players
  state.friends = [...new Set(state.friends)].filter((id) => typeof id === "string" && messagePlayer(id)).slice(0, RULES.friends.max);
  for (const box of ["sent", "received"]) {
    for (const id of Object.keys(state.friendRequests[box])) {
      if (!messagePlayer(id) || isFriend(id)) delete state.friendRequests[box][id];
    }
  }
  // Strangers who asked before 2026-12-20 (only neighbors ask now): away with them
  const box = state.friendRequests;
  for (const id of Object.keys(box.received)) if (!isStreetNeighbor(id)) delete box.received[id];
  box.no = (Array.isArray(box.no) ? box.no : []).filter((id) => typeof id === "string" && messagePlayer(id)).slice(0, 50);
  box.nextBot = Number.isFinite(box.nextBot) ? Math.min(box.nextBot, Date.now() + RULES.friends.npcRequestHours * 3600000) : 0;
  // Requests you sent before closing the game still get an answer
  for (const id of Object.keys(state.friendRequests.sent)) scheduleFriendAnswer(id);
  saveState();
}
