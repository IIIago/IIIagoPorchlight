// =========================================================
// NEIGHBORS WITH PERSONALITY (fun pass F4, 2026-12-11)
// Every made-up neighbor is a little character, not just a name:
//   personality -> cheerful, grumpy, shy, sporty, artsy or nerdy:
//                  how they talk, their "voice" (blips), what they like
//   loves       -> 2 materials they love (you DISCOVER them: chatting, gifts)
//   dislikes    -> 1 material they don't like
//   birthday    -> a day of the year (gifts and chats count double)
// And YOU have a friendship with each one (0 to 5), that grows by
// chatting (once a day), giving gifts (once a day) and doing their quests.
// Each new level: they send you a letter with a gift. Friends pay more
// for quests, and sometimes drop by your yard with a present.
//
// Where you meet them: their face on a quest card, the Neighbors tab
// in the Quests app, a neighbor visiting your yard, or their own yard.
//
// This file loads BEFORE neighborhood.js: makePlayer() uses the
// personalities to make each made-up player.
// Saved: state.neighbors = { n3: { points, talked, gifted, known: ["wood"] } },
//        state.visitor = { id, until, gave } or null.
// The rules (points, gifts, visits) are in game-rules.js (RULES.neighbors).
// SECURITY NOTE: friendship is counted in the browser for now (a save can
// be edited). Later the server keeps it.
// =========================================================

// The personalities. {you} = your name, {love} = a thing they love,
// {thing} = the gift, {reason} = why they need a quest's things.
//   voice -> the blips when they talk (sound.js): a note and how fast
//   loves -> the materials this kind of person tends to love (one of them always)
const PERSONALITIES = {
  cheerful: {
    name: "Cheerful", icon: "😊", voice: { note: 79, gap: 0.06 }, loves: ["flowers", "crops"],
    greet: ["Hi {you}! What a lovely day!", "{you}! I was just thinking about you!", "Yay, a visitor! Hi hi!"],
    chat: ["My favorite thing in the whole world? {love}! Easy.", "Did you see the sky today? So pretty!",
      "Let's be best neighbors forever, okay?", "I'd do anything for some {love}, hehe."],
    love: "{thing}?! I LOVE {thing}! You're the best!", like: "Aww, thank you so much!",
    neutral: "Oh, how nice of you! Thanks!", dislike: "Oh! {thing}... um, it's the thought that counts! Hehe.",
    birthday: "It's my birthday today!! You remembered?!", ask: "Hi hi! Could you help me? I need this {reason}!",
    thanks: "Yay! Thank you, thank you!", visit: "Surprise! I just had to come say hi!",
    levelUp: "I'm so happy we're friends! Here, this is for you!", bye: "Bye bye! Come back soon!",
    reply: ["Hehe, yes!!", "That's awesome, {you}!", "Aww :)", "Yay!"],
  },
  grumpy: {
    name: "Grumpy", icon: "😤", voice: { note: 55, gap: 0.11 }, loves: ["wood", "metal"],
    greet: ["Hmph. Oh, it's you.", "What? ...Fine. Hello.", "You again? ...Good, actually."],
    chat: ["Nobody appreciates good {love} anymore.", "Back in my day, we fixed things ourselves.",
      "Too noisy around here. Except you. You're fine.", "{love}. Now THAT is a proper material."],
    love: "{thing}... Hmph. That's... actually perfect. Thanks.", like: "Not bad. Not bad at all.",
    neutral: "I suppose I'll find a use for it.", dislike: "{thing}? What am I supposed to do with {thing}?",
    birthday: "Yes, it's my birthday. No, I don't want a party. ...Is that a gift?",
    ask: "Hmph. I need this {reason}. If you're not busy.", thanks: "...Thanks. I owe you one.",
    visit: "Was in the area. Don't make it weird.",
    levelUp: "You're alright, {you}. Take this. And don't tell anyone I'm nice.", bye: "Yeah, yeah. See you.",
    reply: ["Hmph.", "Fine.", "...Okay, that's funny.", "Whatever you say."],
  },
  shy: {
    name: "Shy", icon: "🙈", voice: { note: 72, gap: 0.09 }, loves: ["herbs", "cloth"],
    greet: ["Oh! H-hi, {you}...", "Um... hello...", "Hi... I'm glad it's you."],
    chat: ["I like quiet mornings... and {love}.", "Sometimes I talk to my plants. Is that weird?",
      "Um... thanks for always saying hi.", "I'm making something with {love}... it's a secret."],
    love: "F-for me? {thing}? I... I love it. Thank you...", like: "Th-thank you... really.",
    neutral: "Oh... thank you.", dislike: "Oh... {thing}... um... thanks...",
    birthday: "Um... it's my birthday today... you knew?",
    ask: "Um... if it's not too much trouble... I need this {reason}...", thanks: "Th-thank you so much...",
    visit: "Um... I was walking by... h-hi.",
    levelUp: "I... I think you're my best friend. This is for you.", bye: "B-bye...",
    reply: ["Um... okay :)", "Thank you...", "Hehe...", "M-me too."],
  },
  sporty: {
    name: "Sporty", icon: "💪", voice: { note: 67, gap: 0.05 }, loves: ["fish", "crops"],
    greet: ["Yo {you}! Ready to move?", "Hey hey! Did you stretch today?", "{you}! Race you to the mailbox!"],
    chat: ["Nothing beats {love} after a workout!", "I ran around the block 12 times today!",
      "Teamwork makes the dream work!", "Fuel up with {love}, that's my secret."],
    love: "{thing}! Perfect for my training! You rock!", like: "Nice! Thanks, buddy!",
    neutral: "Cool, thanks!", dislike: "{thing}? Uh... I'll use it as a weight, I guess!",
    birthday: "Birthday workout today! Want to join?", ask: "Yo! Can you help? I need this {reason}!",
    thanks: "Awesome! High five!", visit: "Jogging by! Had to stop and say hi!",
    levelUp: "Teammates for life! Here's a little something!", bye: "Gotta run! Literally!",
    reply: ["Let's goooo!", "Nice!!", "Haha, yeah!", "Pumped!"],
  },
  artsy: {
    name: "Artsy", icon: "🎨", voice: { note: 76, gap: 0.12 }, loves: ["flowers", "cloth"],
    greet: ["Ah, {you}... the light suits you today.", "Hello, hello! I was just painting.", "Oh! A muse appears!"],
    chat: ["The color of {love}... so inspiring.", "Every house on this street is a painting, you know.",
      "I dream in colors you've never seen.", "My next piece will be all about {love}."],
    love: "{thing}! Oh, the possibilities! Thank you!", like: "How lovely! I'll make something with it.",
    neutral: "Interesting... thank you.", dislike: "{thing}... hmm. Very... modern.",
    birthday: "Another year, another masterpiece! It's my birthday!",
    ask: "Darling, could you help? I need this {reason}.", thanks: "Magnificent! Thank you!",
    visit: "I was out sketching and thought of you!",
    levelUp: "You're my favorite muse. Please, take this!", bye: "Ciao, darling!",
    reply: ["Lovely!", "How poetic.", "Ooh, inspiring!", "Divine."],
  },
  nerdy: {
    name: "Nerdy", icon: "🤓", voice: { note: 74, gap: 0.045 }, loves: ["parts", "metal"],
    greet: ["Greetings, {you}! Right on time.", "Oh, hi! I was just reading.", "Hello! Did you know honey never spoils?"],
    chat: ["I'm building a robot. It needs more {love}.", "Statistically, you're my favorite neighbor.",
      "Did you know octopuses have three hearts?", "{love} is fascinating, if you think about it."],
    love: "{thing}! Exactly what my project needed! Thank you!", like: "Useful! Thanks!",
    neutral: "Thank you. I'll catalog it.", dislike: "{thing}... not very efficient, but thanks.",
    birthday: "It's my birthday! Technically I'm one orbit older.",
    ask: "Hi! Quick question: could you help? I need this {reason}. I made a list!", thanks: "Excellent! My calculations about you were right.",
    visit: "I calculated you'd be home. I was right!",
    levelUp: "Our friendship is at 100%! Here, a gift!", bye: "Farewell! Stay curious!",
    reply: ["Fascinating!", "Interesting point.", "Agreed, logically.", "Noted!"],
  },
};

// The common materials neighbors can love or dislike (specials are always "liked": they're rare)
const GIFT_THINGS = ["wood", "metal", "parts", "herbs", "flowers", "fish", "crops", "cloth"];

// Your street's neighbors get a fixed mix, so every personality lives on your street.
// (Ana, the tutorial guide, is cheerful.) Everyone else gets one from their number.
const STREET_PERSONALITIES = ["cheerful", "grumpy", "artsy", "sporty", "nerdy", "shy", "artsy", "grumpy", "sporty"];

const FRIENDSHIP_NAMES = ["New neighbor", "Acquaintance", "Friendly", "Good friend", "Close friend", "Best friend"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// A made-up player's character (neighborhood.js makePlayer calls this).
//   i = their number, pick(list, salt) = a fixed "random" choice
function makePersonality(i, street, pick) {
  const personality = street ? STREET_PERSONALITIES[i % STREET_PERSONALITIES.length] : pick(Object.keys(PERSONALITIES), 8.8);
  const first = pick(PERSONALITIES[personality].loves, 9.1);                  // one from their kind
  const second = pick(GIFT_THINGS.filter((t) => t !== first), 9.7);           // one surprise
  const dislikes = pick(GIFT_THINGS.filter((t) => t !== first && t !== second), 10.3);
  const month = Math.floor(pick([...Array(12).keys()], 11.1));
  const day = 1 + Math.floor(pick([...Array(28).keys()], 12.7));
  return { personality, loves: [first, second], dislikes, birthday: { month, day } };
}

// ---------------------------------------------------------
// Friendship (saved per neighbor)
// ---------------------------------------------------------
// The street neighbors you can befriend (not the ones who moved out)
function streetNeighbors() {
  return myNeighbors().map((house) => PLAYERS.find((p) => p.id === house.id));   // neighborhood.js
}

function isStreetNeighbor(id) {
  return streetNeighbors().some((p) => p.id === id);
}

// Your friendship with a neighbor: { points, talked, gifted, known } (made if missing)
function friendshipWith(id) {
  if (!Object.hasOwn(state.neighbors, id)) state.neighbors[id] = { points: 0, talked: null, gifted: null, known: [] };
  return state.neighbors[id];
}

function friendshipLevel(id) {
  return Object.hasOwn(state.neighbors, id) ? getFriendshipLevel(state.neighbors[id].points) : 0;   // game-rules.js
}

// "♥♥♡♡♡"
function friendshipHearts(id) {
  const level = friendshipLevel(id);
  return "♥".repeat(level) + "♡".repeat(RULES.neighbors.levels.length - 1 - level);
}

// The hearts AND the way to the next one (playtest 2026-12-12: "after chat + gift the row stayed
// ♡♡♡♡♡, it looks like nothing happened"). A small bar shows the points toward the next heart.
// And ONE friendship idea: someone on your Friends list (friends.js) says so here too.
function friendshipRowHtml(id) {
  const level = friendshipLevel(id);
  const levels = RULES.neighbors.levels;
  const points = Object.hasOwn(state.neighbors, id) ? state.neighbors[id].points : 0;
  const next = levels[level + 1];
  const bar = next === undefined ? "" : `<span class="heart-bar" title="${points - levels[level]} / ${next - levels[level]} points to ${FRIENDSHIP_NAMES[level + 1]}"><span style="width: ${Math.round(((points - levels[level]) / (next - levels[level])) * 100)}%"></span></span>`;
  const listed = typeof isFriend === "function" && isFriend(id) ? " · 💛 on your Friends list" : "";
  return `<span class="talk-hearts" title="${FRIENDSHIP_NAMES[level]} (${points} points)">${friendshipHearts(id)} ${bar} <small>${FRIENDSHIP_NAMES[level]}${listed}</small></span>`;
}

// Is it their birthday today (the real date)? (dev panel: pretend it is)
let devBirthdayId = null;
function isBirthday(player) {
  if (player.id === devBirthdayId) return true;
  const today = new Date();
  return today.getMonth() === player.birthday.month && today.getDate() === player.birthday.day;
}

function birthdayText(player) {
  return MONTHS[player.birthday.month] + " " + player.birthday.day;
}

// Adds friendship points. A new level = a letter with a gift (+ a notification).
// Returns the text to show, or "".
function addNeighborPoints(id, points) {
  if (points <= 0) return "";
  const friend = friendshipWith(id);
  const before = getFriendshipLevel(friend.points);
  friend.points = Math.min(friend.points + points, RULES.neighbors.levels.at(-1) + 100);
  const after = getFriendshipLevel(friend.points);
  saveState();
  if (after <= before) return "";
  // The letter: their thank-you gift, more at each level
  const player = PLAYERS.find((p) => p.id === id);
  const thing = player.loves[0];
  const amount = RULES.neighbors.levelGift * after;
  addResource(thing, amount);
  let gift = amount + " " + thingName(thing);
  if (RULES.neighbors.levelGiftSpecial.includes(after)) {
    const special = pickRandom(Object.values(RULES.special.materials)).id;
    addResource(special, 1);
    gift += " and 1 " + thingName(special);
  }
  updateHud();
  const text = "💌 You and " + player.name + " are now: " + FRIENDSHIP_NAMES[after] + "! \"" + sayLine(player, "levelUp") + "\" +" + gift + ".";
  notify(text);
  playSound("levelup");
  return text;
}

// A line from their personality, with the blanks filled in
function sayLine(player, kind, extra = {}) {
  const lines = PERSONALITIES[player.personality][kind];
  const line = Array.isArray(lines) ? pickRandom(lines) : lines;
  const text = line
    .replaceAll("{you}", state.name)
    .replaceAll("{love}", thingName(player.loves[Math.floor(Math.random() * 2)]))
    .replaceAll("{thing}", extra.thing ? thingName(extra.thing) : "")
    .replaceAll("{reason}", extra.reason || "");
  return text.charAt(0).toUpperCase() + text.slice(1);   // "wood. Now THAT..." -> "Wood. Now THAT..."
}

// The likes you've discovered: "loves wood" shows only after you find out
function discover(id, thing) {
  const friend = friendshipWith(id);
  if (!friend.known.includes(thing)) {
    friend.known.push(thing);
    saveState();
    return true;
  }
  return false;
}

// How a neighbor feels about a thing: "love", "like", "neutral" or "dislike"
function giftFeeling(player, thing) {
  if (player.loves.includes(thing)) return "love";
  if (player.dislikes === thing) return "dislike";
  if (!GIFT_THINGS.includes(thing)) return "like";   // a special material: rare, so always liked
  return "neutral";
}

// ---------------------------------------------------------
// The talk window
// ---------------------------------------------------------
let talkingTo = null;     // the neighbor's id
let talkLine = "";        // what they're saying now (text, escaped when drawn)
let talkNote = "";        // a small note under it ("You learned: ...")
let talkPicking = false;  // choosing a gift?

// Opens the talk window with a neighbor (from a quest card, the Neighbors tab, a visit, their yard)
function openNeighborTalk(id) {
  const player = PLAYERS.find((p) => p.id === id);
  if (!player) return;
  // Not on your street any more (a real friend took the house): they can't chat, but a tap
  // never does "nothing" (2026-12-18: a visitor who had moved away ignored every tap)
  if (!isStreetNeighbor(id)) return showMessage("👋 " + player.name + " waves at you!");
  talkingTo = id;
  talkPicking = false;
  talkNote = "";
  talkLine = isBirthday(player) ? sayLine(player, "birthday") : visitorHere(id) ? sayLine(player, "visit")
    : eventGreeting() || sayLine(player, "greet");   // seasons.js: sometimes a holiday line
  // A friend who's visiting brings a present (once per visit)
  if (visitorHere(id) && !state.visitor.gave && friendshipLevel(id) >= 1) {
    state.visitor.gave = true;
    const thing = player.loves[1];
    addResource(thing, RULES.neighbors.visit.gift);
    updateHud();
    talkNote = "🎁 " + player.name + " brought you " + RULES.neighbors.visit.gift + " " + thingName(thing) + eventVisitTokens() + "!";   // seasons.js: + tokens
    saveState();
  }
  document.getElementById("talk-popup").hidden = false;
  playVoice(player);
  drawTalk();
  devLog("Talk: " + id + " (" + player.personality + ")");
}

let quickVisits = 0;   // 🏡 Visit clicks since the page opened (tutorial.js waits for one)

function closeTalk() {
  document.getElementById("talk-popup").hidden = true;
  if (talkingTo && visitorHere(talkingTo)) endVisit();   // a visitor leaves when you say bye
  talkingTo = null;
  drawSceneIfVisitor();
}

// The neighbor's blips (sound.js), in their personality's voice
function playVoice(player) {
  const voice = PERSONALITIES[player.personality].voice;
  playBlips(voice.note, voice.gap);
}

function drawTalk() {
  const player = PLAYERS.find((p) => p.id === talkingTo);
  if (!player) return;
  const p = PERSONALITIES[player.personality];
  const friend = friendshipWith(player.id);
  const day = questDay();   // quests.js: the game day (one chat and one gift a day)
  const level = friendshipLevel(player.id);
  const known = (thing) => friend.known.includes(thing);
  let actions;
  if (talkPicking) {
    // The gift picker: your materials (enough for one gift)
    const things = Object.keys(state.resources).filter((thing) => amountOwned(thing) >= giftSize(thing));
    actions = things.length ? `
      <p class="small">Give ${RULES.neighbors.gift.common} of a material (or 1 special one):</p>
      <div class="gift-grid">${things.map((thing) => `
        <button class="gift-option" data-gift="${thing}" title="${thingName(thing)}">${pixelIcon(thing)}<small>${giftSize(thing)} ${thingName(thing)}</small>
          ${known(thing) && player.loves.includes(thing) ? `<span class="gift-love">♥</span>` : ""}</button>`).join("")}</div>
      <button class="link-button" data-talk-back>Never mind</button>`
      : `<p class="small">You don't have enough of anything to give. Go on a trip!</p><button class="link-button" data-talk-back>OK</button>`;
  } else {
    actions = `
      <div class="talk-buttons">
        <button class="craft-button" data-talk-chat>💬 Chat${friend.talked === day ? "" : " (+♥)"}</button>
        <button class="craft-button" data-talk-gift ${friend.gifted === day ? "disabled" : ""}>🎁 ${friend.gifted === day ? "Gift given today" : "Give a gift"}</button>
        ${findHouse(player.id) ? `<button class="craft-button" data-talk-visit>🏡 Visit</button>` : ""}
        <button class="craft-button" data-talk-bye>👋 Bye</button>
      </div>`;
  }
  const likes = player.loves.map((t) => (known(t) ? pixelIcon(t) + " " + thingName(t) : "❓")).join(", ");
  document.getElementById("talk-content").innerHTML = `
    <div class="talk-top">
      <img class="talk-face" src="${getCharacterPicture("down", "stand", false, player.look, "healthy")}" alt="">
      <div>
        <b class="talk-name">${escapeHtml(player.name)}</b> <span class="talk-kind">${p.icon} ${p.name}</span>
        ${isBirthday(player) ? `<span class="talk-kind birthday">🎂 Birthday!</span>` : ""}
        <div>${friendshipRowHtml(player.id)}</div>
        <div class="small">Loves: ${likes} · 🎂 ${birthdayText(player)}</div>
      </div>
    </div>
    <p class="talk-line">"${escapeHtml(talkLine)}"</p>
    ${talkNote ? `<p class="talk-note">${escapeHtml(talkNote)}</p>` : ""}
    ${actions}`;
}

// One gift: 5 of a common material, 1 of a special one
function giftSize(thing) {
  return GIFT_THINGS.includes(thing) ? RULES.neighbors.gift.common : RULES.neighbors.gift.special;
}

// 💬 Chat: a line from their personality. The first chat of the day = friendship.
// A line about a thing they love teaches you that they love it.
function chatWithNeighbor() {
  const player = PLAYERS.find((p) => p.id === talkingTo);
  const friend = friendshipWith(player.id);
  const lines = PERSONALITIES[player.personality].chat;
  const line = pickRandom(lines);
  const love = player.loves[Math.floor(Math.random() * 2)];
  talkLine = line.replaceAll("{you}", state.name).replaceAll("{love}", thingName(love));
  talkNote = line.includes("{love}") && discover(player.id, love) ? "💡 You learned: " + player.name + " loves " + thingName(love) + "!" : "";
  if (friend.talked !== questDay()) {
    friend.talked = questDay();
    saveState();
    const points = RULES.neighbors.talk * (isBirthday(player) ? RULES.neighbors.birthday : 1);
    talkNote = (talkNote ? talkNote + " " : "") + (addNeighborPoints(player.id, points) || "+" + points + " friendship");
  }
  playVoice(player);
  drawTalk();
}

// 🎁 A gift. SECURITY: check everything again (the button can be edited).
function giveGift(thing) {
  const player = PLAYERS.find((p) => p.id === talkingTo);
  if (!player || !Object.hasOwn(state.resources, thing)) return;
  const friend = friendshipWith(player.id);
  if (friend.gifted === questDay()) return showMessage("One gift a day per neighbor.");
  const size = giftSize(thing);
  if (amountOwned(thing) < size) return showMessage("You need " + size + " " + thingName(thing) + ".");
  addResource(thing, -size);
  friend.gifted = questDay();
  const feeling = giftFeeling(player, thing);
  talkLine = sayLine(player, feeling, { thing });
  const learned = (feeling === "love" || feeling === "dislike") && discover(player.id, thing);
  const points = RULES.neighbors.gift.points[feeling] * (isBirthday(player) ? RULES.neighbors.birthday : 1);
  talkNote = (learned ? "💡 " + player.name + (feeling === "love" ? " loves " : " doesn't like ") + thingName(thing) + "! " : "")
    + (addNeighborPoints(player.id, points) || (points ? "+" + points + " friendship" : "No friendship this time."));
  talkPicking = false;
  saveState();
  updateHud();
  playSound(feeling === "love" ? "perfect" : feeling === "dislike" ? "locked" : "good");
  drawTalk();
  devLog("Gift: " + size + " " + thing + " to " + player.id + " (" + feeling + ", +" + points + ")");
}

// ---------------------------------------------------------
// Quests (quests.js asks these)
// ---------------------------------------------------------
// "Hmph. I need this to fix my fence. If you're not busy."
function questAskLine(id, reason) {
  const player = PLAYERS.find((p) => p.id === id);
  if (!player) return "I need this " + reason + "!";
  return PERSONALITIES[player.personality].ask.replaceAll("{reason}", reason);
}

// Delivering a request: friendship, and the friend's gold bonus. Returns the thank-you text.
function questDeliveredTo(id) {
  const player = PLAYERS.find((p) => p.id === id);
  if (!player) return "Thank you so much!";
  const levelUp = addNeighborPoints(id, RULES.neighbors.quest);
  return PERSONALITIES[player.personality].thanks + (levelUp ? " " + levelUp : "");
}

// ---------------------------------------------------------
// Visits: sometimes a neighbor drops by your yard
// ---------------------------------------------------------
function visitorHere(id) {
  return !!state.visitor && state.visitor.id === id && Date.now() < state.visitor.until;
}

// Once every game hour: maybe someone drops by (only after the tutorial, from level 2)
function neighborsTick() {
  if (state.visitor && Date.now() >= state.visitor.until) endVisit();
  const hour = Math.floor(Date.now() / (RULES.secondsPerGameHour * 1000));
  if (hour === lastVisitRoll) return;
  lastVisitRoll = hour;
  if (state.visitor || tutorialActive() || !isUnlocked("quests")) return;
  if (Math.random() >= RULES.neighbors.visit.chancePerGameHour) return;
  const home = streetNeighbors().filter((p) => activityStatus(p.lastLogin) === "active");
  if (home.length) startVisit(pickRandom(home).id);
}
let lastVisitRoll = null;

function startVisit(id) {
  const player = PLAYERS.find((p) => p.id === id);
  state.visitor = { id, until: Date.now() + RULES.neighbors.visit.stayGameHours * RULES.secondsPerGameHour * 1000, gave: false };
  saveState();
  notify("🚪 " + player.name + " dropped by! They're in your yard.");
  showMessage("🚪 " + player.name + " is at your door! Go to your yard to say hi.");
  playSound("knock");
  setTimeout(() => playSound("knock"), 250);
  drawSceneIfVisitor();
  devLog("Visit: " + id);
}

function endVisit() {
  state.visitor = null;
  saveState();
  drawSceneIfVisitor();
}

// Redraws your yard if you're looking at it (the visitor appears / leaves)
function drawSceneIfVisitor() {
  if (currentScene === "yard") drawRoom();   // room.js (it draws any scene)
}

// A neighbor standing in a scene: in your yard (a visitor) or in their own yard (scenes.js extras)
function drawNeighborStanding(roomEl, id, x, y) {
  const player = PLAYERS.find((p) => p.id === id);
  if (!player) return;
  const el = document.createElement("div");
  el.className = "scene-extra neighbor-standing";
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.style.width = worldX(32);
  el.style.height = worldY(48);
  el.style.zIndex = depthInFront(x, y, 32, 48);   // room.js: nothing on top of them
  el.style.backgroundImage = "url(" + getCharacterPicture("down", "stand", false, player.look, "healthy") + ")";
  el.title = "Talk to " + player.name;
  // A name tag at their feet (2026-12-18: a visitor without one looked like "the merchant")
  el.innerHTML = `<span class="neighbor-bubble">💬</span><span class="visitor-tag">${escapeHtml(player.name)}</span>`;
  el.addEventListener("click", () => {
    if (!editingLayout) openNeighborTalk(id);
  });
  roomEl.appendChild(el);
  return el;   // (hire.js changes the bubble to a hammer)
}

// Your yard: the visitor, near the mailbox
function drawVisitor(roomEl) {
  if (!state.visitor || !visitorHere(state.visitor.id)) return;
  if (!isStreetNeighbor(state.visitor.id)) { state.visitor = null; saveState(); return; }   // moved away: the visit ends
  const el = drawNeighborStanding(roomEl, state.visitor.id, 400, 252);
  startChore(el, PLAYERS.find((p) => p.id === state.visitor.id), "stand", 400, 252);   // street-life.js: waves hello
}

// Their yard: the owner is home if they played recently
function drawYardOwner(roomEl) {
  const house = visitedHouse();   // neighborhood.js
  if (!house || !isStreetNeighbor(house.id) || activityStatus(house.lastLogin) !== "active") return;
  const player = PLAYERS.find((p) => p.id === house.id);
  const el = drawNeighborStanding(roomEl, house.id, 260, 256);
  startChore(el, player, yardChore(player), 260, 256);   // street-life.js: waves, then waters, rakes, grills...
}

// ---------------------------------------------------------
// The Neighbors tab (in the Quests app)
// ---------------------------------------------------------
function drawNeighborsTab() {
  const rows = streetNeighbors().map((player) => {
    const p = PERSONALITIES[player.personality];
    const friend = state.neighbors[player.id];
    const known = friend ? friend.known.filter((t) => player.loves.includes(t)) : [];
    return `
      <button class="trait-row neighbor-row" data-talk="${player.id}">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, player.look, "healthy")}" alt="">
        <span class="neighbor-info">
          <b>${escapeHtml(player.name)}</b> <small>${p.icon} ${p.name}</small>${isBirthday(player) ? " 🎂" : ""}${visitorHere(player.id) ? " 🚪" : ""}
          ${friendshipRowHtml(player.id)}
          <small>Loves: ${known.length ? known.map((t) => pixelIcon(t) + thingLabel(t)).join(" ") : ""}${"❓".repeat(2 - known.length)} · 🎂 ${birthdayText(player)}</small>
        </span>
      </button>`;
  }).join("");
  return `
    <p class="small">Chat once a day, give one gift a day, and help with their requests. Friends send you
      letters with gifts, pay ${Math.round(RULES.neighbors.questGoldPerLevel * 100)}% more per level for quests, and drop by with presents.</p>
    ${rows}
    ${drawHelpJobsSection()}
    ${drawNpcBoardSection()}`;
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real neighbors and sane numbers.
function setupNeighbors() {
  const clean = {};
  const saved = state.neighbors && typeof state.neighbors === "object" ? state.neighbors : {};
  for (const player of PLAYERS) {
    if (!Object.hasOwn(saved, player.id)) continue;
    const f = saved[player.id] || {};
    clean[player.id] = {
      points: Number.isFinite(f.points) ? Math.min(Math.max(0, Math.floor(f.points)), RULES.neighbors.levels.at(-1) + 100) : 0,
      talked: Number.isInteger(f.talked) ? f.talked : null,
      gifted: Number.isInteger(f.gifted) ? f.gifted : null,
      known: Array.isArray(f.known) ? f.known.filter((t, i, all) => GIFT_THINGS.includes(t) && all.indexOf(t) === i) : [],
    };
  }
  state.neighbors = clean;
  const v = state.visitor;
  if (!v || typeof v !== "object" || !PLAYERS.some((p) => p.id === v.id) || !Number.isFinite(v.until)) state.visitor = null;
  else state.visitor = { id: v.id, until: Math.min(v.until, Date.now() + RULES.neighbors.visit.stayGameHours * RULES.secondsPerGameHour * 1000), gave: !!v.gave };
  saveState();

  // Birthdays today: a notification once a day
  const today = new Date().toDateString();
  if (state.birthdaysSeen !== today) {
    state.birthdaysSeen = today;
    for (const player of streetNeighbors()) if (isBirthday(player)) notify("🎂 Today is " + player.name + "'s birthday! A gift counts double.");
    saveState();
  }

  const popup = document.getElementById("talk-popup");
  document.getElementById("talk-close").addEventListener("click", closeTalk);
  popup.addEventListener("click", (event) => {
    const gift = event.target.closest("[data-gift]");
    if (event.target.closest("[data-talk-chat]")) chatWithNeighbor();
    if (event.target.closest("[data-talk-gift]")) { talkPicking = true; drawTalk(); }
    if (event.target.closest("[data-talk-back]")) { talkPicking = false; drawTalk(); }
    if (gift) giveGift(gift.dataset.gift);
    // 🏡 Visit (playtest 2c): straight to their yard, no map needed (neighborhood.js)
    if (event.target.closest("[data-talk-visit]")) {
      const id = talkingTo;
      closeTalk();
      closePhoneIfOpen();   // help-jobs.js
      if (PLAYERS.some((p) => p.id === id)) { quickVisits++; visitHouse(id); }   // (Ana's tour counts it)
    }
    if (event.target.closest("[data-talk-bye]")) {
      const player = PLAYERS.find((p) => p.id === talkingTo);
      if (player) showMessage(player.name + ": \"" + sayLine(player, "bye") + "\"");
      closeTalk();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !popup.hidden) closeTalk();
  });
  // Rows in the Neighbors tab, faces on quest cards (inside the phone)
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    const row = event.target.closest("[data-talk]");
    if (row) openNeighborTalk(row.dataset.talk);
  });
}
