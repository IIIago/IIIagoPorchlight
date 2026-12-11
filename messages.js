// =========================================================
// MESSAGES and FRIENDS (phone app "Messages")
// Private conversations with any player. Open someone's profile
// (Search app, or click a name in the chat) and press "Message".
// "Add friend" puts them at the top of your Messages list.
//
// Made-up players answer after a few seconds (active players always,
// away players sometimes, inactive ones never). Conversations are saved.
//
// SECURITY: like the chat, messages are player text: always shown with
// escapeHtml, cleaned and cut to 300 characters. The player ids come from
// buttons (editable!), so every id is checked against the real players.
// Later the SERVER stores and delivers messages, and checks blocks/reports.
// =========================================================

// What made-up players answer. {me} = your name
const MESSAGE_REPLIES = [
  "Hey {me}! Good to hear from you :)", "Haha, sure!", "I'm crafting right now, talk later?",
  "Thanks for the message!", "Want to be neighbors-friends? I clean leaves fast.", "Did you vote in the election?",
  "Come visit my yard sometime!", "Nice! Tell me more.",
];
const QUESTION_REPLIES = ["Hmm, good question!", "I think so, yes.", "No idea, sorry :)", "Maybe! Let me check."];

let lastMessageSent = 0;

// A real player (not you) by id, or null. find(): only ids that really exist.
function messagePlayer(id) {
  return id === "me" ? null : PLAYERS.find((p) => p.id === id) || null;
}

// ---------------------------------------------------------
// Friends
// ---------------------------------------------------------
function isFriend(id) {
  return state.friends.includes(id);
}

function toggleFriend(id) {
  const player = messagePlayer(id);
  if (!player) return;
  if (isFriend(id)) {
    state.friends = state.friends.filter((f) => f !== id);
    showMessage(player.name + " is no longer in your friends.");
  } else {
    if (state.friends.length >= RULES.messages.friendsMax) return showMessage("Your friends list is full.");
    state.friends.push(id);
    showMessage(player.name + " is your friend now!");
  }
  saveState();
}

// ---------------------------------------------------------
// Conversations
// ---------------------------------------------------------
function conversation(id) {
  return Object.hasOwn(state.messages, id) ? state.messages[id] : [];
}

function totalUnread() {
  return Object.values(state.unread).reduce((sum, n) => sum + (Number(n) || 0), 0);
}

// Adds one message to a conversation (and forgets the oldest ones)
function addMessage(id, from, text) {
  if (!Object.hasOwn(state.messages, id)) state.messages[id] = [];
  const list = state.messages[id];
  list.push({ from: from, text: text, at: Date.now() });
  if (list.length > RULES.messages.keep) list.shift();
}

function whyCantMessage(id, text) {
  if (!messagePlayer(id)) return "Unknown player";
  if (!text) return "Write something first";
  if (Date.now() - lastMessageSent < RULES.messages.cooldownSeconds * 1000) return "Slow down a little!";
  return "";
}

function sendMessage(id, rawText) {
  const text = cleanChatText(rawText, RULES.messages.maxLength);   // chat.js
  const reason = whyCantMessage(id, text);
  if (reason) { showMessage(reason); return false; }
  lastMessageSent = Date.now();
  addMessage(id, "me", text);
  saveState();
  scheduleReply(id, text);
  devLog("Message to " + id + ": " + text);
  return true;
}

// A made-up player answers (or not, if they're away or gone)
function scheduleReply(id, yourText) {
  const player = messagePlayer(id);
  const status = activityStatus(player.lastLogin);
  if (isMovedOut(player) || status === "inactive") return;   // they don't play anymore
  if (status === "away" && Math.random() < 0.5) return;       // they'll see it some day...
  const [min, max] = RULES.messages.replySeconds;
  const list = yourText.includes("?") ? QUESTION_REPLIES : MESSAGE_REPLIES;
  setTimeout(() => receiveMessage(id, pickRandom(list).replaceAll("{me}", state.name)),
    (min + Math.random() * (max - min)) * 1000);
}

// A message arrives: save it, count it as unread (unless you're reading
// that conversation right now), and tell the player
function receiveMessage(id, text) {
  const player = messagePlayer(id);
  if (!player) return;
  addMessage(id, "them", text);
  const reading = openAppId === "messages" && appSection === "dm:" + id && !document.getElementById("phone").hidden;
  if (!reading) {
    state.unread[id] = (Object.hasOwn(state.unread, id) ? state.unread[id] : 0) + 1;
    showMessage("📩 " + player.name + ": " + text);         // showMessage uses textContent: safe
  }
  saveState();
  updateMessageBadges();
  refreshPhone();
}

// The red number on the phone button and on the Messages app icon
function updateMessageBadges() {
  const count = totalUnread();
  const button = document.getElementById("phone-button");
  let badge = button.querySelector(".badge");
  if (!badge) {
    badge = document.createElement("span");
    badge.className = "badge";
    button.appendChild(badge);
  }
  badge.textContent = count > 9 ? "9+" : count;
  badge.hidden = count === 0;
  const icon = document.querySelector('.app-icon[data-app="messages"] .badge');
  if (icon) { icon.textContent = badge.textContent; icon.hidden = count === 0; }
}

// ---------------------------------------------------------
// The app
// ---------------------------------------------------------
function drawMessagesApp() {
  if (appSection && appSection.startsWith("dm:")) {
    const player = messagePlayer(appSection.slice(3));
    if (player) return drawConversation(player);
  }

  // Friends first (even with no messages), then other conversations, newest first
  const ids = [...new Set([...state.friends, ...Object.keys(state.messages)])].filter(messagePlayer);
  const last = (id) => { const list = conversation(id); return list.length ? list[list.length - 1] : null; };
  ids.sort((a, b) => (isFriend(b) - isFriend(a)) || ((last(b) ? last(b).at : 0) - (last(a) ? last(a).at : 0)));

  if (!ids.length) {
    return `<p class="small">No messages yet. Find someone with the Search app (or click a name in the chat),
      open their profile and press "Message".</p>`;
  }
  return ids.map((id) => {
    const player = messagePlayer(id);
    const msg = last(id);
    const unread = Object.hasOwn(state.unread, id) ? state.unread[id] : 0;
    return `
      <button class="dm-row" data-dm="${id}">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, player.look, "healthy")}" alt="">
        <span class="dm-text">
          <b>${escapeHtml(player.name)}</b> ${isFriend(id) ? pixelIcon("heart") : ""}
          <span class="small">${msg ? (msg.from === "me" ? "You: " : "") + escapeHtml(msg.text) : "Say hi!"}</span>
        </span>
        ${unread ? `<span class="badge">${unread}</span>` : ""}
      </button>`;
  }).join("");
}

function drawConversation(player) {
  // Reading it: nothing is unread anymore
  if (Object.hasOwn(state.unread, player.id)) {
    delete state.unread[player.id];
    saveState();
    setTimeout(updateMessageBadges, 0);
  }
  const bubbles = conversation(player.id).map((m) => `
    <div class="bubble ${m.from === "me" ? "mine" : ""}">${escapeHtml(m.text)}
      <span class="bubble-time">${new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
    </div>`).join("");
  setTimeout(() => {                                        // newest at the bottom
    const log = document.querySelector(".dm-log");
    if (log) log.scrollTop = log.scrollHeight;
  }, 0);
  return `
    <h3>${escapeHtml(player.name)} <span class="small"><span class="status-dot ${activityStatus(player.lastLogin)}"></span>
      ${timeAgo(player.lastLogin)}</span></h3>
    <div class="dm-log">${bubbles || `<p class="small">No messages yet. Say hi!</p>`}</div>
    <div class="name-row">
      <input id="dm-input" maxlength="${RULES.messages.maxLength}" placeholder="Message ${escapeHtml(player.name)}..." autocomplete="off" aria-label="Message">
      <button class="craft-button" data-dm-send="${player.id}">Send</button>
    </div>`;
}

// Opens a conversation (from a profile's "Message" button)
function openConversation(id) {
  if (!messagePlayer(id)) return;
  appSection = "dm:" + id;
  openApp("messages");
}

function sendMessageFromPhone(id) {
  const input = document.getElementById("dm-input");
  if (input && sendMessage(id, input.value)) {
    input.value = "";
    input.blur();               // so the phone can redraw with the new message
    refreshPhone();
  }
}

// The phone's click listener sends message actions here
function messagesClick(event) {
  const row = event.target.closest("[data-dm]");
  const send = event.target.closest("[data-dm-send]");
  const open = event.target.closest("[data-dm-open]");
  const friend = event.target.closest("[data-friend]");
  if (row && messagePlayer(row.dataset.dm)) { appSection = "dm:" + row.dataset.dm; refreshPhone(); }
  if (send) sendMessageFromPhone(send.dataset.dmSend);
  if (open) openConversation(open.dataset.dmOpen);
  if (friend) { toggleFriend(friend.dataset.friend); refreshPhone(); }
}

// main.js calls this once
function setupMessages() {
  // SECURITY: the save can be edited: keep only real player ids
  state.friends = [...new Set(state.friends)].filter((id) => typeof id === "string" && messagePlayer(id)).slice(0, RULES.messages.friendsMax);
  for (const field of ["messages", "unread"]) {
    for (const id of Object.keys(state[field])) if (!messagePlayer(id)) delete state[field][id];
  }
  for (const id of Object.keys(state.messages)) {
    if (!Array.isArray(state.messages[id])) state.messages[id] = [];
    state.messages[id] = state.messages[id]
      .filter((m) => m && (m.from === "me" || m.from === "them") && typeof m.text === "string")
      .map((m) => ({ from: m.from, text: m.text.slice(0, RULES.messages.maxLength), at: Number(m.at) || 0 }));
  }

  // A neighbor welcomes new players
  if (!state.welcomed) {
    state.welcomed = true;
    const neighbor = myNeighbors().find((n) => activityStatus(n.lastLogin) === "active");
    if (neighbor) setTimeout(() => receiveMessage(neighbor.id,
      "Hi " + state.name + "! Welcome to " + neighborhoodName(MY_NEIGHBORHOOD) + ". Message me if you need anything :)"), 4000);
  }
  saveState();
  updateMessageBadges();
}
