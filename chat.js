// =========================================================
// CHAT: talk with other players, in 4 channels
//   Local        -> people in the same place: a house and its yard and garden, or a street's park
//   Neighborhood -> your street
//   City         -> everyone in your city
//   Global       -> every city
//
// The chat box sits on the right of the screen. Closed, it shows only
// the last 3 messages; click it to open it and write. The phone has a
// Messages app too (its Chat tab), with the same messages.
//
// Signed in (playtest 2, 2026-12-12): the Neighborhood (your street) and
// Global channels are REAL players, through the server (supabase/07-social.sql,
// "Real chat" at the bottom of this file). Local too since 2026-12-23 (27-same-street.sql). City stays made up:
// the made-up players say random things from the lists below, and
// sometimes answer you.
//
// SECURITY: messages are PLAYER TEXT, the most dangerous kind:
// - they are always shown with textContent / escapeHtml, never as HTML
// - they are cleaned (no invisible characters) and cut to 200 characters
// - you must wait 2 seconds between messages (no spam)
// Later the SERVER must do the same checks (the browser can be edited),
// plus a bad-words filter, reports and mutes.
// =========================================================

const CHAT_CHANNELS = {
  local:        { name: "Local" },
  neighborhood: { name: "Neighborhood" },
  city:         { name: "City" },
  global:       { name: "Global" },
};

// Made-up players from OTHER cities, for the global channel
const GLOBAL_PEOPLE = [["Yuki", "Pine Harbor"], ["Omar", "Red Rock"], ["Lena", "Silver Lake"], ["Kai", "Pine Harbor"],
  ["Nina", "Sunny Hills"], ["Leo", "Red Rock"], ["Ava", "Silver Lake"], ["Ravi", "Sunny Hills"]];

// What made-up players say. {nh} = your neighborhood, {city} = your city, {me} = your name
const CHAT_LINES = {
  local: [
    "Make yourself at home!", "Do you like my garden?", "I just finished crafting a new chair.",
    "Careful with the leaves, I haven't cleaned yet :)", "Want something to drink?", "Thanks for visiting, {me}!",
  ],
  neighborhood: [
    "{greet}, {nh}!", "Anyone needs help with leaves? I have time.", "{weatherLine}",
    "Who wants to trade wood for herbs?", "My garden finally has every flower color.", "Hi {me}, welcome to the street!",
    "Our leader should ask the mayor for a park.", "Who's running in the next election?",
  ],
  city: [
    "{city} needs a hospital. Donate to the storage!", "Selling 50 metal, message me.", "Did you see the new building?",
    "Taxes paid, my wallet cries.", "Anyone knows a good carpenter?", "Vote in the election, it matters!",
    "The fish at the pier are huge today.", "Looking for friends in {city}!",
  ],
  global: [
    "Hello from {from}!", "Which city has the best mayor?", "Just hit level 10 in Fishing!", "{from} is looking for new neighbors.",
    "Any tips for new players?", "Rare find on a thrift trip today!", "What's the weather in your city?", "GG everyone, good night!",
  ],
};
// No elections for now? Then nobody talks about them (election.js)
const quietLines = (lines) => (RULES.elections.open ? lines : lines.filter((line) => !/mayor|election|leader/i.test(line)));
for (const channel in CHAT_LINES) CHAT_LINES[channel] = quietLines(CHAT_LINES[channel]);
const CHAT_REPLIES = ["Haha, true!", "Nice one, {me}!", "I agree.", "Hi {me}!", "Same here.", "Good idea!", "Really? Tell me more.", ":)"];

let chatChannel = "neighborhood";   // the channel you're looking at (not saved)
let chatOpen = false;               // is the chat box open?
const chatLog = { local: [], neighborhood: [], city: [], global: [] };   // messages, not saved
let lastChatSent = 0;
const nextNpcChat = {};             // channel -> when a made-up player talks next
let lastChatPlace = null;           // to notice when you walk into another house
let lastPhoneChatCount = -1;        // to scroll the phone chat down only when there's something new

// The place you're in, for local chat ("place:<id>" with real players, "house:me", "house:n3"), or null on the city map
function chatPlace() {
  if (localArea()) return "place:" + localArea();
  if (["room", "yard", "garden"].includes(currentScene)) return "house:me";
  if ((currentScene === "visit" || currentScene === "friendGarden") && visitingId) return "house:" + visitingId;
  return null;
}

// The messages to show for a channel (local: only the ones from this house)
function chatMessages(channel) {
  const list = chatLog[channel];
  return channel === "local" ? list.filter((m) => m.place === chatPlace()) : list;
}

// Adds a message to a channel and redraws the chat
//   who = { name, id } (id: a player id to open their profile, or null)
function addChat(channel, who, text, place = null) {
  const list = chatLog[channel];
  list.push({ name: who.name, id: who.id, text: text, place: place, at: Date.now(), real: isRealChat(channel) });
  if (list.length > RULES.chat.keep) list.shift();          // forget the oldest
  drawChatBox();
}

// A random line, but never the same one twice in a row in a channel
const lastNpcLine = {};
function freshLine(channel, list) {
  let line = pickRandom(list);
  if (line === lastNpcLine[channel] && list.length > 1) line = list[(list.indexOf(line) + 1) % list.length];
  lastNpcLine[channel] = line;
  return line;
}

// Lines that fit the moment (playtest: "Good morning" in the afternoon, "Storm coming" on a sunny day)
const GREETINGS = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Still up" };
function weatherLine() {
  const weather = currentWeather();   // weather.js
  if (weather === "windy") return "So windy! Check your roofs, storms can come with this.";
  if (weather === "rainy") return "Rainy day... perfect for crafting inside.";
  if (weather === "cloudy") return "Grey skies today. Good day to study!";
  return "What a nice day for a trip!";
}

// Fills in {nh}, {city}, {me}, {from}, {greet} (game-clock.js), {weatherLine}
function chatText(line, from) {
  return line.replaceAll("{nh}", neighborhoodName(MY_NEIGHBORHOOD)).replaceAll("{city}", CITY.name)
    .replaceAll("{me}", state.name).replaceAll("{from}", from || CITY.name)
    .replaceAll("{greet}", GREETINGS[partOfDay()]).replaceAll("{weatherLine}", weatherLine());
}

// A reply that answers what you SAID (playtest: "I asked about trading metal and got 'Haha, true!'").
// Simple word matching: a material, trading, a question, a hello or a thanks. Otherwise a friendly line.
function chatReplyFor(text) {
  const t = plainText(text);   // ana-chat.js: small letters, no accents. (Portuguese words too: 2026-12-23)
  const thing = Object.keys(state.resources).find((r) => t.includes(r) || t.includes(thingName(r).toLowerCase()) || t.includes(plainText(tr(thingName(r)))));
  const place = thing && Object.keys(SPECIALTY_GOODS).find((p) => SPECIALTY_GOODS[p] === thing && RULES.gathering.places[p]);   // npcs.js
  if (thing && /trade|swap|sell|buy|need|want|have|troc|vend|compr|precis|quero|tenho/.test(t)) {
    return "I could use some " + thingName(thing) + " too! Post it with \"Ask the street\" in Quests › Neighbors and a neighbor brings it.";
  }
  if (thing && place) return thingName(thing) + "? " + RULES.gathering.places[place].icon + " " + getTrait(place).name + " trips bring lots of it!";
  if (/trade|swap|sell|buy|troc|vend|compr/.test(t)) return "Check Quests › Neighbors: \"Ask the street\" is how we trade here. The merchant has deals too!";
  if (/\?|how|where|what|help|como|onde|ajuda/.test(t)) return "Good question! Ask Ana in Messages, she knows every corner of this town.";
  if (/thank|thx|ty\b|obrigad|valeu/.test(t)) return "Anytime, {me}!";
  if (/^(hi|hey|hello|yo|oi|ola|e ai|bom dia|boa tarde|boa noite)\b/.test(t)) return GREETINGS[partOfDay()] + ", {me}!";
  return pickRandom(CHAT_REPLIES);
}

// Player text: no invisible control characters, trimmed, not too long
function cleanChatText(text, max) {
  return String(text).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

// ---------------------------------------------------------
// Sending (you)
// ---------------------------------------------------------
function whyCantChat(channel, text) {
  if (!Object.hasOwn(CHAT_CHANNELS, channel)) return "Unknown channel";
  if (!text) return "Write something first";
  if (channel === "local" && !chatPlace()) return "Go to a house or a park to use the local chat";
  if (Date.now() - lastChatSent < RULES.chat.cooldownSeconds * 1000) return "Slow down a little!";
  return "";
}

function sendChat(channel, rawText) {
  const text = cleanChatText(rawText, RULES.chat.maxLength);
  const reason = whyCantChat(channel, text);
  if (reason) { showMessage(reason); return false; }
  lastChatSent = Date.now();
  track("chat:" + channel);   // metrics.js
  noteDaily("chat");   // daily.js
  if (isRealChat(channel)) { sendRealChat(channel, text); return true; }   // real players: the server
  addChat(channel, { name: state.name, id: "me" }, text, channel === "local" ? chatPlace() : null);
  devLog("Chat " + channel + ": " + text);
  maybeChatReply(channel, text);
  return true;
}

// Sometimes somebody answers you (always the host, in their own house)
function maybeChatReply(channel, said = "") {
  const place = chatPlace();
  const host = channel === "local" && currentScene === "visit" ? botHost() : null;
  if (channel === "local" && !host) return;                  // nobody else in your house
  const answer = chatReplyFor(said);
  if (!host && answer === null) return;
  if (!host && CHAT_REPLIES.includes(answer) && Math.random() > 0.4) return;   // small talk: not always an answer
  const who = host || pickChatter(channel);
  if (!who) return;
  setTimeout(() => {
    if (channel === "local" && chatPlace() !== place) return;   // you left
    addChat(channel, who, chatText(answer), place);
  }, 2000 + Math.random() * 3000);
}

// ---------------------------------------------------------
// Made-up players talking
// ---------------------------------------------------------

// Somebody who could talk in a channel: { name, id, from? }
function pickChatter(channel) {
  if (channel === "global") {
    const [name, from] = pickRandom(GLOBAL_PEOPLE);
    return { name: name, id: null, from: from };
  }
  const people = channel === "neighborhood" ? myNeighbors() : PLAYERS.filter((p) => !isMovedOut(p));
  const online = people.filter((p) => activityStatus(p.lastLogin) === "active");
  if (!online.length) return null;
  const p = pickRandom(online);
  return { name: p.name, id: p.id };
}

// The made-up neighbor we're visiting. (Never a real player: we don't put words in their mouth.)
function botHost() {
  const house = visitedHouse();
  return house && !isRealId(house.id) ? house : null;
}

// main.js calls this every second
function chatTick() {
  const now = Date.now();
  // You moved to another house (or a map): local chat shows other messages
  if (chatPlace() !== lastChatPlace) {
    lastChatPlace = chatPlace();
    if (currentScene === "visit") nextNpcChat.local = now + 1500;   // the host says hi soon
    drawChatBox();
  }
  pollRealChat();                                            // real players (bottom of this file)
  pollLocalChat();
  for (const channel of Object.keys(CHAT_CHANNELS)) {
    if (isRealChat(channel)) continue;                       // real players here: no made-up lines
    if (nextNpcChat[channel] === undefined) nextNpcChat[channel] = now + Math.random() * 6000;   // first lines come fast
    if (now < nextNpcChat[channel]) continue;
    nextNpcChat[channel] = now + RULES.chat.npcSeconds[channel] * 1000 * (0.5 + Math.random());

    if (channel === "local") {
      // Only the host talks, when you visit an active player's house
      const host = currentScene === "visit" ? botHost() : null;
      if (host && activityStatus(host.lastLogin) === "active") {
        addChat("local", { name: host.name, id: host.id }, chatText(freshLine("local", CHAT_LINES.local)), chatPlace());
      }
      continue;
    }
    const who = pickChatter(channel);
    if (who) addChat(channel, who, chatText(freshLine(channel, CHAT_LINES[channel]), who.from));
  }
}

// ---------------------------------------------------------
// The chat box (right side of the screen)
// ---------------------------------------------------------

// One message line, built with textContent: a name or message can never become HTML
function chatLine(message) {
  const line = document.createElement("div");
  line.className = "chat-line" + (message.id === "me" ? " mine" : "");
  if (message.real) line.dataset.noTranslate = "";           // a real player's words stay as they wrote them (i18n.js)
  const name = document.createElement(message.id ? "button" : "b");
  name.className = "chat-name";
  name.textContent = message.name;
  if (message.id) { name.dataset.chatProfile = message.id; name.title = "Open profile"; }
  line.append(name, ": " + message.text);
  return line;
}

// Redraws the messages and tabs (not the text box, so typing is never lost)
function drawChatBox() {
  const box = document.getElementById("chat");
  if (!box) return;
  box.classList.toggle("open", chatOpen);
  box.querySelector(".chat-title").textContent = CHAT_CHANNELS[chatChannel].name;
  if (chatOpen && chatChannel === "local") localNews = false;
  box.querySelectorAll("[data-chat-tab]").forEach((tab) => {
    tab.classList.toggle("chosen", tab.dataset.chatTab === chatChannel);
    tab.classList.toggle("news", tab.dataset.chatTab === "local" && localNews);
  });

  const log = box.querySelector(".chat-log");
  const messages = chatMessages(chatChannel);
  const shown = chatOpen ? messages : messages.slice(-RULES.chat.collapsedLines);
  log.replaceChildren(...shown.map(chatLine));
  if (!shown.length) log.textContent = chatChannel === "local" && !chatPlace()
    ? "Go to a house or a park to use the local chat." : "No messages yet. Say hi!";
  log.scrollTop = log.scrollHeight;                         // newest at the bottom
  if (openAppId === "messages") refreshPhone();   // the Chat tab is in the Messages app
}

function setChatChannel(channel) {
  if (!Object.hasOwn(CHAT_CHANNELS, channel)) return;
  chatChannel = channel;
  drawChatBox();
}

// Opens someone's profile in the phone (Friends app, "Find people" tab)
function openPlayerProfile(id) {
  openAppTab("friends", "search", "player:" + id);          // phone.js (search.js checks the id)
}

// Builds the box once. main.js calls this.
function setupChat() {
  const box = document.createElement("div");
  box.id = "chat";
  const tabs = Object.entries(CHAT_CHANNELS).map(([id, c]) => `<button data-chat-tab="${id}">${c.name}</button>`).join("");
  box.innerHTML = `
    <div class="chat-head">
      ${pixelIcon("chat")} <b class="chat-title"></b>
      <button class="chat-toggle" title="Open / close the chat"></button>
    </div>
    <div class="chat-tabs">${tabs}</div>
    <div class="chat-log"></div>
    <form class="chat-form">
      <input class="chat-input" maxlength="${RULES.chat.maxLength}" placeholder="Say something..." autocomplete="off" aria-label="Chat message">
      <button class="craft-button">Send</button>
    </form>`;
  document.body.appendChild(box);

  box.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-chat-tab]");
    const profile = event.target.closest("[data-chat-profile]");
    if (tab) return setChatChannel(tab.dataset.chatTab);
    if (profile) return openPlayerProfile(profile.dataset.chatProfile);
    if (event.target.closest(".chat-toggle")) { chatOpen = !chatOpen; drawChatBox(); return; }
    if (!chatOpen) { chatOpen = true; drawChatBox(); if (!isMobile()) box.querySelector(".chat-input").focus(); }   // click the closed box to open it
  });
  box.querySelector(".chat-form").addEventListener("submit", (event) => {
    event.preventDefault();                                  // a form would reload the page
    const input = box.querySelector(".chat-input");
    if (sendChat(chatChannel, input.value)) input.value = "";
  });
  // Typing in the chat must not move the character or trigger shortcuts
  box.addEventListener("keydown", (event) => event.stopPropagation());
  drawChatBox();
}

// ---------------------------------------------------------
// The Chat tab of the Messages app (same messages, bigger)
// ---------------------------------------------------------
function drawChatApp() {
  const chips = Object.entries(CHAT_CHANNELS).map(([id, c]) =>
    `<button class="look-chip ${id === chatChannel ? "chosen" : ""}" data-chat-channel="${id}">${c.name}</button>`).join("");
  const messages = chatMessages(chatChannel);
  // escapeHtml: player names and messages must never become HTML
  const lines = messages.map((m) => `
    <div class="chat-line ${m.id === "me" ? "mine" : ""}" ${m.real ? "data-no-translate" : ""}>
      ${m.id ? `<button class="chat-name" data-profile-chat="${escapeHtml(m.id)}">${escapeHtml(m.name)}</button>` : `<b class="chat-name">${escapeHtml(m.name)}</b>`}:
      ${escapeHtml(m.text)}
    </div>`).join("");
  if (messages.length !== lastPhoneChatCount) {             // something new: scroll to the bottom
    lastPhoneChatCount = messages.length;
    setTimeout(() => {
      const log = document.querySelector(".phone-chat-log");
      if (log) log.scrollTop = log.scrollHeight;
    }, 0);
  }
  return `
    <div class="look-chips">${chips}</div>
    <div class="phone-chat-log">${lines || `<p class="small">No messages yet. Say hi!</p>`}</div>
    <div class="name-row">
      <input id="chat-input-phone" maxlength="${RULES.chat.maxLength}" placeholder="Say something..." autocomplete="off" aria-label="Chat message">
      <button class="craft-button" data-chat-send>Send</button>
    </div>`;
}

// The phone's click and Enter-key listeners send chat actions here
function chatPhoneClick(event) {
  const channel = event.target.closest("[data-chat-channel]");
  const profile = event.target.closest("[data-profile-chat]");
  if (channel) { setChatChannel(channel.dataset.chatChannel); refreshPhone(); }
  if (profile) openPlayerProfile(profile.dataset.profileChat);
  if (event.target.closest("[data-chat-send]")) sendChatFromPhone();
}
function sendChatFromPhone() {
  const input = document.getElementById("chat-input-phone");
  if (input && sendChat(chatChannel, input.value)) {
    input.value = "";
    input.blur();               // so the phone can redraw with the new message
    refreshPhone();
  }
}

// ---------------------------------------------------------
// Real chat (signed in): Neighborhood = your street, Global = everybody
// The server keeps the messages a day and checks the rules (length,
// 2 seconds between messages, your name). We ask for new ones every
// CHAT_POLL_SECONDS. (Polling is simple; a live channel would be faster
// but uses the free plan's message count much more.)
// ---------------------------------------------------------
const CHAT_POLL_SECONDS = 5;        // technical, not a game rule
const REAL_CHAT = { neighborhood: "street", global: "global" };   // our channel -> the server's
const realChat = { ready: false, lastId: 0, lastPoll: 0, polling: false, userId: null };

// Does this channel show real players right now?
function isRealChat(channel) {
  if (channel === "local") return localArea() !== null;
  if (!realChat.ready || !online.user || !Object.hasOwn(REAL_CHAT, channel)) return false;
  return channel === "global" || !!street.code;              // no street: the made-up one
}

async function sendRealChat(channel, text) {
  if (channel === "local") return sendLocalChat(text);
  try {
    await online.backend.sendChat(REAL_CHAT[channel], text);
    realChat.lastPoll = 0;                                    // show it right away
    pollRealChat();
  } catch (error) {
    showMessage(String(error.message || error));
  }
}

async function pollRealChat() {
  if (!online.backend || !online.user) { realChat.ready = false; return; }
  if (realChat.userId !== online.user.id) {                   // signed in (again): start over
    Object.assign(realChat, { ready: false, lastId: 0, lastPoll: 0, userId: online.user.id });
  }
  if (realChat.polling || document.hidden || Date.now() - realChat.lastPoll < CHAT_POLL_SECONDS * 1000) return;
  realChat.polling = true;
  realChat.lastPoll = Date.now();
  try {
    const rows = await online.backend.recentChat(realChat.lastId);
    if (!realChat.ready) {                                    // first time: the made-up lines go away
      realChat.ready = true;
      chatLog.global.length = 0;
      if (street.code) chatLog.neighborhood.length = 0;
    }
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!(Number(row.id) > realChat.lastId)) continue;
      realChat.lastId = Number(row.id);
      const channel = row.channel === "global" ? "global" : "neighborhood";
      const mine = row.from_user === online.user.id;
      const person = mine ? null : findRealPerson("u-" + row.from_user)          // real-friends.js: known already
        || meetPerson(cleanPerson(row.from_user, { name: row.name }, row.sent_at));
      if (!mine && !person) continue;
      // Player text: cleaned here, and chatLine shows it with textContent
      addChat(channel, { name: mine ? state.name : cleanChatText(row.name, 20) || "Player", id: mine ? "me" : person.id },
        cleanChatText(row.body, RULES.chat.maxLength));
    }
  } catch (error) {
    // 07-social.sql not run yet, or no internet: the made-up chat keeps going
  } finally {
    realChat.polling = false;
  }
}

// ---------------------------------------------------------
// Local chat (2026-12-23): everybody in the same place reads you, whatever street they live on.
// Friends' feedback: "I was standing close to other players and their message didn't appear for me".
// Before this, a local message never left your own browser.
//
// The words go through the SERVER (supabase/27-same-street.sql), which checks that you may be there
// and writes your name itself: nobody can speak as somebody else. A live ping ("say", live.js) only
// tells the others to ask the server now. No live connection? They still ask every few seconds.
// ---------------------------------------------------------
const LOCAL_ALONE_SECONDS = 20;     // nobody else here (that we know of): ask less often
const SAY_PING_MS = 400;            // a ping could come a thousand times: not more often than this
const localChat = { area: null, lastId: 0, lastPoll: 0, polling: false, again: false, notReady: false };
let localNews = false;              // someone spoke here while you were looking at another channel

// The place we share with real players: the id of a house's owner or of a park (live.js myPlace), or null
function localArea() {
  if (!online.user || !realChat.ready || localChat.notReady) return null;
  const id = myPlace().split(":")[1];
  return /^[0-9a-f-]{36}$/.test(id) ? id : null;
}

// Real players in our place: in any room, the yard or the garden of this house
const localCompany = (area) => Object.values(live.others).some((other) => other.place.split(":")[1] === area);

async function sendLocalChat(text) {
  const area = localArea();
  try {
    await online.backend.sendLocalChat(area, text);
    for (const channel of liveChannels()) channel.send("say", { from: myUserId(), area });
    await pollLocalChat(true);                                // show it right away
  } catch (error) {
    if (missingInDatabase(error)) { localChat.notReady = true; return addChat("local", { name: state.name, id: "me" }, text, chatPlace()); }   // 27 not run: like before
    showMessage(String(error.message || error));
  }
}

// Someone in our place wrote (live.js). SECURITY: we only ask the server a little earlier.
function onSayPing(payload) {
  if (payload.area !== localArea()) return;
  if (Date.now() - localChat.lastPoll > SAY_PING_MS) pollLocalChat(true);
  else localChat.again = true;                                // (the next tick asks)
}

async function pollLocalChat(now = false) {
  const area = localArea();
  if (area !== localChat.area) Object.assign(localChat, { area, lastId: 0, lastPoll: 0, polling: false });
  if (!area || document.hidden) return;
  if (localChat.polling) { if (now) localChat.again = true; return; }
  const every = (localCompany(area) ? CHAT_POLL_SECONDS : LOCAL_ALONE_SECONDS) * 1000;
  if (!now && !localChat.again && Date.now() - localChat.lastPoll < every) return;
  Object.assign(localChat, { polling: true, again: false, lastPoll: Date.now() });
  const known = new Set(chatLog.local.map((m) => m.serverId));
  try {
    const rows = await online.backend.recentLocalChat(area, localChat.lastId);
    for (const row of Array.isArray(rows) ? rows : []) {
      if (localChat.area !== area) return;                    // we went somewhere else meanwhile
      if (!(Number(row.id) > localChat.lastId)) continue;
      localChat.lastId = Number(row.id);
      if (known.has(localChat.lastId)) continue;              // (we were here a moment ago)
      await showLocalMessage(row, area);
    }
  } catch (error) {
    if (missingInDatabase(error)) localChat.notReady = true;  // my-street.js: 27 wasn't run yet
  } finally {
    if (localChat.area === area) localChat.polling = false;
  }
}

async function showLocalMessage(row, area) {
  const mine = row.from_user === myUserId();
  if (!mine && !livePerson(row.from_user)) await meetParkPeople([{ id: row.from_user }]);   // live.js: who is this?
  const person = mine ? null : livePerson(row.from_user);
  if (localChat.area !== area) return;
  // Player text: cleaned here, and shown with textContent everywhere
  const text = cleanChatText(row.body, RULES.chat.maxLength);
  const name = mine ? state.name : cleanChatText(row.name, 20) || "Player";
  if (!mine && chatChannel !== "local") {
    if (chatOpen) localNews = true;                           // reading another channel: a dot on the Local tab
    else chatChannel = "local";
  }
  if (!mine && isMobile() && !chatOpen) localNews = true;     // (on a phone the closed chat is only a button)
  addChat("local", { name, id: mine ? "me" : person ? person.id : null }, text, "place:" + area);
  chatLog.local[chatLog.local.length - 1].serverId = Number(row.id);
  // A speech bubble over whoever said it, if it was just now
  const ghost = live.ghosts[row.from_user];
  const el = mine ? character.el : ghost && ghost.el;
  if (el && Date.now() + online.clockOffset - Date.parse(row.sent_at) < 15000) showSpeech(el, text);   // live.js
}
