// =========================================================
// DIRECT MESSAGES (phone app "Messages", tabs Inbox and Requests)
// Private conversations with any player. Open someone's profile
// (Friends app, or click a name in the chat) and press "Message".
//
// Two folders, so famous players aren't flooded:
//   Inbox    -> conversations with your FRIENDS: red number + pop-up
//   Requests -> everybody else: quiet, no red number, no pop-up.
//               You read them when you want. Accept them as a friend
//               and the conversation moves to the Inbox.
//
// Made-up players answer after a few seconds (active players always,
// away players sometimes, inactive ones never). Conversations are saved.
//
// SECURITY: like the chat, messages are player text: always shown with
// escapeHtml, cleaned and cut to 300 characters. The player ids come from
// buttons (editable!), so every id is checked against the real players.
// Later the SERVER stores and delivers messages, and does the folders.
// =========================================================

// What made-up players answer. {me} = your name
const MESSAGE_REPLIES = quietLines([   // chat.js
  "Hey {me}! Good to hear from you :)", "Haha, sure!", "I'm crafting right now, talk later?",
  "Thanks for the message!", "We should clean leaves together sometime.", "Did you vote in the election?",
  "Come visit my yard sometime!", "Nice! Tell me more.",
]);
const QUESTION_REPLIES = ["Hmm, good question!", "I think so, yes.", "No idea, sorry :)", "Maybe! Let me check."];
const DM_FOLDERS = ["Inbox", "Requests"];

let lastMessageSent = 0;
let dmFolder = "Inbox";   // the folder you're looking at (not saved)

// A real player (not you) by id, or null. find(): only ids that really exist.
function messagePlayer(id) {
  return id === "me" ? null : PLAYERS.find((p) => p.id === id) || null;
}

// Friends' conversations are in the Inbox, everybody else's in Requests
function folderOf(id) {
  return isFriend(id) ? "Inbox" : "Requests";   // friends.js
}

// ---------------------------------------------------------
// Conversations
// ---------------------------------------------------------
function conversation(id) {
  return Object.hasOwn(state.messages, id) ? state.messages[id] : [];
}

function unreadFrom(id) {
  return Object.hasOwn(state.unread, id) ? Number(state.unread[id]) || 0 : 0;
}

// Unread messages in one folder
function unreadIn(folder) {
  return Object.keys(state.unread).filter((id) => folderOf(id) === folder).reduce((sum, id) => sum + unreadFrom(id), 0);
}

// Adds one message to a conversation (and forgets the oldest ones)
// open: a button under the message (only Ana's, ana-chat.js), or nothing
function addMessage(id, from, text, open = null) {
  if (!Object.hasOwn(state.messages, id)) state.messages[id] = [];
  const list = state.messages[id];
  const message = { from: from, text: text, at: Date.now() };
  if (open && Object.hasOwn(ANA_LINKS, open)) message.open = open;
  list.push(message);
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

// A made-up player answers (or not, if they're away or gone).
// Strangers see your message in THEIR requests folder, so they answer less often.
function scheduleReply(id, yourText) {
  if (isAna(id)) return scheduleAnaReply(yourText);   // ana-chat.js: your guide always answers
  const player = messagePlayer(id);
  const status = activityStatus(player.lastLogin);
  if (isMovedOut(player) || status === "inactive") return;   // they don't play anymore
  if (status === "away" && Math.random() < 0.5) return;       // they'll see it some day...
  if (!isFriend(id) && Math.random() < 0.3) return;           // a stranger's message: maybe never read
  const [min, max] = RULES.messages.replySeconds;
  // Half the time they answer in their own personality (neighbors.js)
  const own = PERSONALITIES[player.personality] && Math.random() < 0.5 ? PERSONALITIES[player.personality].reply.map((r) => r.replaceAll("{you}", "{me}")) : null;
  const list = yourText.includes("?") ? QUESTION_REPLIES : own || MESSAGE_REPLIES;
  setTimeout(() => receiveMessage(id, pickRandom(list).replaceAll("{me}", state.name)),
    (min + Math.random() * (max - min)) * 1000);
}

// A message arrives: save it, count it as unread (unless you're reading
// that conversation right now). Only FRIENDS get a pop-up and a red number.
function receiveMessage(id, text, open = null) {
  const player = messagePlayer(id);
  if (!player) return;
  addMessage(id, "them", text, open);
  const reading = openAppId === "messages" && appSection === "dm:" + id && !document.getElementById("phone").hidden;
  if (!reading) {
    state.unread[id] = unreadFrom(id) + 1;
    if (isFriend(id)) notify("📩 " + player.name + ": " + text);   // showMessage uses textContent: safe
  }
  saveState();
  updateMessageBadges();
  refreshPhone();
}

// The red numbers: on the phone button (everything new), the Direct
// Messages icon (friends' unread messages) and the Friends icon (requests).
// Messages in the Requests folder never make a red number.
function updateMessageBadges() {
  const counts = { messages: unreadIn("Inbox"), friends: pendingRequests() + realFriendBadge() + rowTurnsWaiting() };   // friends.js, four-in-a-row.js
  const total = counts.messages + counts.friends + unseenNotifications();   // notifications.js
  const button = document.getElementById("phone-button");
  let badge = button.querySelector(".badge");
  if (!badge) {
    badge = document.createElement("span");
    badge.className = "badge";
    button.appendChild(badge);
  }
  const text = (n) => (n > 9 ? "9+" : String(n));
  badge.textContent = text(total);
  badge.hidden = total === 0;
  for (const [app, n] of Object.entries(counts)) {
    const icon = document.querySelector(`.app-icon[data-app="${app}"] .badge`);
    if (icon) { icon.textContent = text(n); icon.hidden = n === 0; }
  }
}

// ---------------------------------------------------------
// The app
// ---------------------------------------------------------
function drawMessagesApp(folder) {
  dmFolder = folder;   // the tab: "Inbox" or "Requests" (phone.js)
  if (appSection && appSection.startsWith("dm:")) {
    const player = messagePlayer(appSection.slice(3));
    if (player) return drawConversation(player);
  }

  // This folder's conversations, newest first
  const last = (id) => { const list = conversation(id); return list.length ? list[list.length - 1].at : 0; };
  const ids = Object.keys(state.messages).filter((id) => messagePlayer(id) && folderOf(id) === dmFolder)
    .sort((a, b) => last(b) - last(a));

  const note = dmFolder === "Inbox"
    ? `<p class="small">Messages from your friends.</p>`
    : `<p class="small">Messages from people who aren't your friends. No pop-ups, no red numbers:
        read them when you want.</p>`;
  if (!ids.length) {
    return `${note}<p class="small">${dmFolder === "Inbox"
      ? "No messages yet. Open a friend in the Friends app and press \"Message\"."
      : "Nothing here."}</p>`;
  }
  return note + ids.map((id) => {
    const player = messagePlayer(id);
    const list = conversation(id);
    const msg = list[list.length - 1];
    const unread = unreadFrom(id);
    return `
      <button class="dm-row" data-dm="${id}">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, player.look, "healthy")}" alt="">
        <span class="dm-text">
          <b>${escapeHtml(player.name)}${botTag(player)}</b>
          <span class="small">${(msg.from === "me" ? "You: " : "") + escapeHtml(msg.text)}</span>
        </span>
        ${unread ? `<span class="${dmFolder === "Inbox" ? "badge" : "quiet-count"}">${unread}</span>` : ""}
      </button>`;
  }).join("");
}

function drawConversation(player) {
  // Reading it: nothing is unread anymore
  if (unreadFrom(player.id)) {
    delete state.unread[player.id];
    saveState();
    updateMessageBadges();                                 // the red number goes away now
  }
  const bubbles = conversation(player.id).map((m) => `
    <div class="bubble ${m.from === "me" ? "mine" : ""}">${escapeHtml(m.text)}
      ${m.open && Object.hasOwn(ANA_LINKS, m.open) ? `<button class="craft-button ana-link" data-ana-open="${m.open}">${ANA_LINKS[m.open].label}</button>` : ""}
      <span class="bubble-time">${new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
    </div>`).join("");
  setTimeout(() => {                                        // newest at the bottom
    const log = document.querySelector(".dm-log");
    if (log) log.scrollTop = log.scrollHeight;
  }, 0);
  // Not friends yet? Offer it right here (messages.js + friends.js)
  const friendBar = isFriend(player.id) ? "" : `
    <div class="dm-stranger small">Not your friend. ${friendButton(player.id)}</div>`;
  return `
    <h3>${escapeHtml(player.name)}${botTag(player)} <span class="small"><span class="status-dot ${activityStatus(player.lastLogin)}"></span>
      ${timeAgo(player.lastLogin)}</span></h3>
    ${friendBar}
    <div class="dm-log">${bubbles || `<p class="small">No messages yet. Say hi!</p>`}</div>
    <div class="name-row">
      <input id="dm-input" maxlength="${RULES.messages.maxLength}" placeholder="Message ${escapeHtml(player.name)}..." autocomplete="off" aria-label="Message">
      <button class="craft-button" data-dm-send="${player.id}">Send</button>
    </div>`;
}

// Opens a conversation (from a "Message" button)
function openConversation(id) {
  if (!messagePlayer(id)) return;
  openAppTab("messages", folderOf(id), "dm:" + id);         // phone.js: so "back" lands in the right folder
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
  if (row && messagePlayer(row.dataset.dm)) { appSection = "dm:" + row.dataset.dm; refreshPhone(); }
  if (send) sendMessageFromPhone(send.dataset.dmSend);
  if (open) openConversation(open.dataset.dmOpen);
  // A button under Ana's answer (ana-chat.js). SECURITY: only the keys in ANA_LINKS run.
  const link = event.target.closest("[data-ana-open]");
  if (link && Object.hasOwn(ANA_LINKS, link.dataset.anaOpen)) ANA_LINKS[link.dataset.anaOpen].go();
}

// main.js calls this once (after setupFriends)
function setupMessages() {
  // SECURITY: the save can be edited: keep only real player ids and clean messages
  for (const field of ["messages", "unread"]) {
    for (const id of Object.keys(state[field])) if (!messagePlayer(id)) delete state[field][id];
  }
  for (const id of Object.keys(state.messages)) {
    if (!Array.isArray(state.messages[id])) state.messages[id] = [];
    state.messages[id] = state.messages[id]
      .filter((m) => m && (m.from === "me" || m.from === "them") && typeof m.text === "string")
      .map((m) => ({ from: m.from, text: m.text.slice(0, RULES.messages.maxLength), at: Number(m.at) || 0,
        ...(typeof m.open === "string" && Object.hasOwn(ANA_LINKS, m.open) ? { open: m.open } : {}) }));
  }

  sendWelcome();
  saveState();
  updateMessageBadges();
}

// Ana (tutorial.js) welcomes you: a message and a friend request. Only once.
// tutorial.js calls it when her tour ends (finished or skipped); main.js for older saves.
function sendWelcome() {
  if (state.welcomed || !state.tutorial || tutorialActive()) return;   // a brand-new save: she does it when her tour ends
  state.welcomed = true;
  saveState();
  const neighbor = tutorialGuide();
  if (neighbor) setTimeout(() => {
    receiveMessage(neighbor.id, "Hi " + state.name + "! Welcome to " + neighborhoodName(MY_NEIGHBORHOOD)
      + ". I sent you a friend request :) Ask me anything about the game, anytime!");
    receiveFriendRequest(neighbor.id);                    // friends.js
  }, 4000);
}
