// =========================================================
// COOK TOGETHER (2026-12-17): the first game for TWO players, a co-op
//
// One order at a time, like "Veggie soup", and ONE pot. The 12 ingredients are split:
// 6 on your shelf, 6 on your friend's. And here's the trick: you only see what YOUR FRIEND
// has to add. They only see what you have to add. So you must tell each other!
//   - tap a card      -> your friend sees a bubble: "Fish!" (no voice needed)
//   - tap your shelf  -> that ingredient goes in the pot
//   - a wrong ingredient costs a few seconds
// The orders grow. When the time is up you both win the same food.
//
// How it starts:
//   - together in a house: the 🎮 Play button next to the emotes
//   - a friend online somewhere else: "Invite to cook" (Friends app, or their profile).
//     They say yes, and the game brings them to your house.
//
// How two browsers play ONE game: the player who asked is the HOST. The host's browser keeps
// the order, the pot and the clock, and sends them (a "state"). The other one sends only
// its taps. So both always see the same pot, even on a slow connection.
// The messages go through the live channels (live.js), as the event "cook":
//   ask, yes, no, cancel          the invitation
//   state                         from the host: everything on the screen
//   tap, want                     "I add the fish", "please add the egg"
//   hi, bye                       "still here", "I'm leaving"
//
// Saved: state.cookTogether = { day, foods, best, games }  (foods = the food you won today)
//
// SECURITY: a message comes from another player's browser, so it could say anything. Every
// value is checked (cleanCoopState), only a friend who's online can send one, and the prize
// doesn't depend on trust: a few dishes a day at most, whatever the messages say.
// The numbers are in game-rules.js (RULES.coop).
// =========================================================

const coop = {
  ask: null,       // our invitation: { id, to, until }
  invite: null,    // an invitation for us: { id, from, until }
  game: null,      // the game we're playing (see coopStart)
  end: null,       // the result on screen: { partner, dishes, won, best, why }
  choosing: false, // the Play window is open: who do you want to play with?
  quiet: {},       // user id -> don't show their invitations until this time (you just said no)
  count: 0,        // numbers our messages, so one that arrives twice counts once
  leaveAt: 0,      // ✕ during a game: press it twice
};

// The 12 ingredients and the pot, 16 × 16 like every icon (ui-pixel.js)
Object.assign(PIXEL_ICONS, {
  cookCarrot(p) {
    for (let i = 0; i < 8; i++) p.rect(5 + Math.floor(i / 3), 6 + i, 6 - Math.floor(i * 0.7), 1, "#ee8434");
    p.rect(6, 8, 3, 1, "#c9601c"); p.rect(7, 11, 2, 1, "#c9601c");
    p.rect(7, 1, 2, 5, "#4f9d4f"); p.rect(4, 3, 2, 2, "#6cbf5f"); p.rect(10, 3, 2, 2, "#6cbf5f");
  },
  cookTomato(p) {
    p.ellipse(8, 9, 6, 5, "#d8392f"); p.rect(4, 6, 3, 2, "#f2766b");
    p.rect(5, 3, 6, 2, "#4f9d4f"); p.rect(7, 2, 2, 2, "#2f7a3d");
  },
  cookFish(p) {
    p.ellipse(9, 8, 5, 4, "#5aa0c8"); p.ellipse(9, 10, 4, 1, "#cfe6f0");
    p.rect(1, 4, 2, 8, "#3d7fa8"); p.rect(3, 6, 2, 4, "#3d7fa8"); p.rect(11, 6, 2, 2, "#1b1c2e");
  },
  cookMushroom(p) {
    p.ellipse(8, 6, 6, 4, "#b5523b");
    p.rect(4, 4, 2, 2, "#f4e6d0"); p.rect(9, 3, 2, 2, "#f4e6d0"); p.rect(11, 6, 2, 1, "#f4e6d0");
    p.rect(6, 9, 4, 5, "#f4e6d0"); p.rect(9, 9, 1, 5, "#d2bd9c");
  },
  cookEgg(p) {
    p.ellipse(8, 9, 5, 5, "#d9c7a3"); p.ellipse(8, 8, 4, 5, "#fbf3e2"); p.rect(6, 4, 2, 3, "#ffffff");
  },
  cookCheese(p) {
    for (let i = 0; i < 6; i++) p.rect(12 - i * 2, 3 + i, i * 2 + 2, 1, "#ffe08a");
    p.rect(2, 8, 12, 5, "#f5bd3d"); p.rect(4, 9, 2, 2, "#d9962a"); p.rect(9, 10, 3, 2, "#d9962a");
  },
  cookOnion(p) {
    p.ellipse(8, 9, 5, 4, "#a85a9c"); p.rect(7, 3, 2, 4, "#c98fc0"); p.rect(8, 1, 1, 3, "#8fae5a");
    p.rect(5, 7, 1, 5, "#cf8cc4"); p.rect(10, 7, 1, 5, "#7c3d73"); p.rect(7, 13, 2, 1, "#e8d5b5");
  },
  cookPotato(p) {
    p.ellipse(8, 8, 6, 4, "#b98a4e"); p.ellipse(7, 7, 4, 2, "#d1a468");
    p.px(5, 9, "#7c5628"); p.px(10, 7, "#7c5628"); p.px(8, 11, "#7c5628");
  },
  cookPepper(p) {
    p.rect(3, 4, 9, 3, "#7bbf3a"); p.rect(2, 6, 11, 6, "#5aa02c");
    p.rect(4, 12, 3, 2, "#5aa02c"); p.rect(8, 12, 3, 2, "#5aa02c");
    p.rect(4, 6, 1, 5, "#a5dd6a"); p.rect(7, 1, 2, 3, "#8b5a2b");
  },
  cookCorn(p) {
    p.ellipse(8, 6, 3, 5, "#ffd35a");
    for (let y = 2; y < 11; y += 2) { p.px(7, y, "#d99a22"); p.px(9, y + 1, "#d99a22"); }
    p.rect(3, 8, 3, 6, "#5aa02c"); p.rect(10, 8, 3, 6, "#5aa02c"); p.rect(5, 11, 6, 4, "#7bbf3a");
  },
  cookLemon(p) {
    p.ellipse(8, 8, 5, 4, "#f4dd3c"); p.rect(2, 7, 2, 2, "#f4dd3c"); p.rect(12, 7, 2, 2, "#d6b722");
    p.rect(5, 6, 3, 1, "#fff6b0"); p.rect(12, 3, 3, 2, "#5aa02c");
  },
  cookHerbs(p) {
    p.rect(7, 3, 2, 12, "#2f7a3d");
    p.ellipse(4, 5, 2, 2, "#5aa96a"); p.ellipse(12, 5, 2, 2, "#5aa96a");
    p.ellipse(4, 10, 2, 2, "#4f9d4f"); p.ellipse(12, 10, 2, 2, "#4f9d4f"); p.ellipse(8, 2, 2, 2, "#7fce8c");
  },
  cookPot(p) {
    p.rect(2, 6, 12, 8, "#4a5066"); p.rect(3, 14, 10, 1, "#2b3148"); p.rect(3, 7, 2, 6, "#6a7699");
    p.rect(0, 7, 2, 3, "#2b3148"); p.rect(14, 7, 2, 3, "#2b3148");
    p.ellipse(8, 5, 7, 2, "#2b3148"); p.ellipse(8, 5, 5, 1, "#e8a427");
    p.rect(5, 4, 2, 1, "#ffd98a"); p.rect(9, 5, 2, 1, "#c9601c");
  },
});

// ---------------------------------------------------------
// Who can we play with?
// ---------------------------------------------------------
// Friends in the same place as us: [user id]
function coopFriendsHere() {
  const place = myPlace();   // live.js
  return place === "away" ? [] : Object.keys(live.others).filter((id) => live.others[id].place === place && findFriend("u-" + id));   // (not someone we only met in the park)
}

function coopName(userId) {
  if (userId === "robot") return "Robot";                    // dev panel
  const friend = findFriend("u-" + userId);
  return friend ? friend.name : "Your friend";
}

// live.js asks: whose house channel do we need? (we asked them, they asked us, or we're playing)
function coopPartner() {
  return (coop.game && coop.game.partner) || (coop.ask && coop.ask.to) || (coop.invite && coop.invite.from) || null;
}

// "Invite to cook" for a friend who's online (real-friends.js: the Friends app and the profile)
function coopInviteButton(houseId) {
  return isOnlineNow(houseId) ? `<button class="craft-button" data-coop-invite="${houseId}">🍲 Invite to cook</button>` : "";
}

// Sends a message to our partner
function coopSend(to, t, info = {}) {
  if (to === "robot") return;
  sendToFriend(to, "cook", { from: myUserId(), to, t, i: ++coop.count, ...info });   // live.js
}

// ---------------------------------------------------------
// The invitation
// ---------------------------------------------------------
const coopBusy = () => !!(coop.game || coop.ask || coop.invite);

function coopAsk(userId) {
  if (coopBusy() || !online.user) return;
  if (!live.others[userId]) return showMessage("They just left. Try again when they're online.");
  coop.choosing = false;
  coop.end = null;
  coop.ask = { id: Math.random().toString(36).slice(2, 10), to: userId, until: Date.now() + RULES.coop.answerSeconds * 1000 };
  coopSend(userId, "ask", { id: coop.ask.id });
  playSound("knock");
  drawCoop();
}

function coopCancelAsk(text) {
  if (!coop.ask) return;
  coopSend(coop.ask.to, "cancel", { id: coop.ask.id });
  coop.ask = null;
  if (text) showMessage(text);
  drawCoop();
}

// Someone asks us
function coopAsked(from, id) {
  if (coop.ask && coop.ask.to === from) {
    // We asked each other at the same time ("Cook again"): one invitation wins, the same for both
    if (myUserId() < from) return;
    coop.ask = null;
    coop.invite = { id, from, until: Date.now() + 5000 };
    return coopAnswer(true);
  }
  if (Date.now() < (coop.quiet[from] || 0)) return coopSend(from, "no", { id });
  const title = document.getElementById("title-screen");
  if (coopBusy() || tutorialLocked() || (title && !title.hidden)) return coopSend(from, "no", { id, busy: true });
  coop.choosing = false;
  coop.end = null;
  coop.invite = { id, from, until: Date.now() + RULES.coop.answerSeconds * 1000 };
  playSound("knock");
  drawCoop();
}

function coopAnswer(yes) {
  const invite = coop.invite;
  if (!invite) return;
  coop.invite = null;
  if (!yes) coop.quiet[invite.from] = Date.now() + RULES.coop.quietSeconds * 1000;   // (no invitation again and again)
  coopSend(invite.from, yes ? "yes" : "no", { id: invite.id });
  // The host sends the game in a moment
  if (yes) coop.game = { id: invite.id, partner: invite.from, host: false, heard: Date.now(), said: Date.now(), last: 0, data: null, bubble: null };
  drawCoop();
}

// ---------------------------------------------------------
// The host's side: the game itself
// ---------------------------------------------------------
// Is there a stove in the house we're in? (a few more seconds)
function coopStoveHere() {
  const owner = myPlace().split(":")[1];
  const friend = owner && owner !== myUserId() && findFriend("u-" + owner);
  const rooms = friend ? Object.values(friend.rooms || {}) : builtRooms().map(roomData);
  return rooms.some((room) => room.objects.some((item) => item.type === "stove"));
}

function coopStart(partner, id) {
  // Not in the same house? We go to our kitchen (or bedroom), and the state tells them to come
  let room = null;
  if (partner !== "robot" && !coopFriendsHere().includes(partner)) {
    room = roomData("kitchen") ? "kitchen" : "bedroom";
    goToRoom(room);   // house.js
  }
  if (editingLayout) toggleEditLayout();
  const startsAt = Date.now() + RULES.coop.countdownSeconds * 1000;
  const seconds = RULES.coop.seconds + (coopStoveHere() ? RULES.coop.stoveSeconds : 0);
  coop.game = {
    id, partner, host: true, heard: Date.now(), said: 0, last: 0, bubble: null,
    data: { n: 0, dishes: 0, startsAt, endsAt: startsAt + seconds * 1000, shelves: dealCoopShelves(), order: null,
      food: Math.floor(Math.random() * Object.values(RULES.food.dishes).filter((d) => !d.unlock).length), room, over: false, oops: 0 },
  };
  coop.ask = null;
  coop.end = null;
  coopNextOrder();
  drawCoop();
}

function coopNextOrder() {
  const d = coop.game.data;
  // After a few dishes the shelves change each time: you can't play from memory
  if (d.dishes >= RULES.coop.shuffleFrom) d.shelves = dealCoopShelves();
  d.n++;
  d.order = makeCoopOrder(d.dishes, d.shelves);
  coopSendState();
}

// Everything on the screen, for our friend. Times as "how long", not "when": clocks differ.
function coopSendState() {
  const game = coop.game, d = game.data, now = Date.now();
  game.said = now;
  coopSend(game.partner, "state", {
    id: game.id, n: d.n, dishes: d.dishes, startsIn: Math.max(0, d.startsAt - now), left: Math.max(0, d.endsAt - now),
    shelves: d.shelves, dish: d.order.dish, need: d.order.need, done: d.order.done, food: d.food, room: d.room, over: d.over, oops: d.oops,
  });
}

// Someone adds an ingredient (side 0 = the host, 1 = the friend). n = the order they were looking at
function coopAdd(side, ingredient, n) {
  const d = coop.game.data, now = Date.now();
  if (d.over || now < d.startsAt || n !== d.n || !d.shelves[side].includes(ingredient)) return;   // (an old tap: the order just changed)
  const spot = d.order.need.indexOf(ingredient);
  if (spot >= 0 && d.order.done[spot]) return;                 // it's in already
  if (spot < 0) {
    d.oops++;
    d.endsAt -= RULES.coop.oopsSeconds * 1000;
    playSound("locked");
    coopSendState();
    return drawCoop();
  }
  d.order.done[spot] = true;
  playSound("pop");
  if (d.order.done.every(Boolean)) {
    d.dishes = Math.min(d.dishes + 1, RULES.coop.maxDishes);
    coop.game.bubble = null;
    playSound("good");
    coopNextOrder();
  } else coopSendState();
  drawCoop();
}

// ---------------------------------------------------------
// The friend's side: what the host sent, checked
// ---------------------------------------------------------
// SECURITY: only whole numbers from OUR lists, shelves of the right size, nothing twice. null = ignore it
function cleanCoopState(m) {
  const all = RULES.coop.ingredients.length;
  const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const list = (v, size) => Array.isArray(v) && v.length === size && v.every((k) => whole(k, all - 1)) && new Set(v).size === size;
  const maxMs = (RULES.coop.seconds + RULES.coop.stoveSeconds + RULES.coop.countdownSeconds) * 1000;
  if (!whole(m.n, 1000) || !whole(m.dishes, RULES.coop.maxDishes) || !whole(m.oops, 1000)) return null;
  if (!whole(m.startsIn, maxMs) || !whole(m.left, maxMs) || !whole(m.dish, RULES.coop.dishes.length - 1)) return null;
  if (!Array.isArray(m.shelves) || m.shelves.length !== 2 || !m.shelves.every((s) => list(s, all / 2)) || !list(m.shelves.flat(), all)) return null;
  if (!Array.isArray(m.need) || m.need.length < 2 || !list(m.need, m.need.length)) return null;
  if (!Array.isArray(m.done) || m.done.length !== m.need.length) return null;
  if (!whole(m.food, Object.keys(RULES.food.dishes).length - 1)) return null;
  const now = Date.now();
  return {
    n: m.n, dishes: m.dishes, startsAt: now + m.startsIn, endsAt: now + m.left, shelves: m.shelves.map((s) => [...s]),
    order: { dish: m.dish, need: [...m.need], done: m.done.map((v) => v === true) }, food: m.food,
    room: typeof m.room === "string" && Object.hasOwn(RULES.house.rooms, m.room) ? m.room : null, over: m.over === true, oops: m.oops,
  };
}

function coopGotState(message) {
  const game = coop.game, data = cleanCoopState(message);
  if (!data) return;
  const before = game.data;
  const inPot = (d) => d.order.done.filter(Boolean).length;
  game.data = data;
  if (!before && data.room) coopVisitHost(game.partner, data.room);
  if (before) {
    if (data.dishes > before.dishes) playSound("good");
    else if (data.oops > before.oops) playSound("locked");
    else if (inPot(data) > inPot(before)) playSound("pop");
    if (data.n !== before.n) game.bubble = null;
  }
  if (data.over) return coopFinish();
  drawCoop();
}

// We said yes from somewhere else: go to their house, to the room where they are
function coopVisitHost(userId, room) {
  visitHouse("u-" + userId);    // neighborhood.js
  if (visitingId !== "u-" + userId) return;
  startTour();                  // house-tour.js
  goToTourRoom(room);           // (only if they have it)
}

// ---------------------------------------------------------
// Both sides
// ---------------------------------------------------------
// A message from a friend (live.js checked that it's a friend who's online)
function onCoopMessage(m) {
  if (m.to !== myUserId() || typeof m.id !== "string" || m.id.length > 20) return;
  const from = m.from, game = coop.game;
  if (m.t === "ask") return coopAsked(from, m.id);
  if (m.t === "cancel" && coop.invite && coop.invite.id === m.id && coop.invite.from === from) {
    coop.invite = null;
    return drawCoop();
  }
  if (coop.ask && coop.ask.id === m.id && coop.ask.to === from) {
    if (m.t === "yes") return coopStart(from, m.id);
    if (m.t === "no") {
      coop.ask = null;
      showMessage(coopName(from) + (m.busy === true ? " is busy right now. Try again in a moment." : " can't cook right now."));
      return drawCoop();
    }
  }
  // From here: only our game, only our partner, and each message once
  if (!game || game.id !== m.id || game.partner !== from || !Number.isInteger(m.i) || m.i <= game.last) return;
  game.last = m.i;
  game.heard = Date.now();
  if (m.t === "bye") return coopFinish(coopName(from) + " left the kitchen.");
  if (m.t === "state" && !game.host) return coopGotState(m);
  if (!game.data) return;
  if (m.t === "tap" && game.host) return coopAdd(1, m.k, m.n);
  if (m.t === "want" && m.n === game.data.n) coopShowWant(m.k);
}

// Our shelf: 0 for the host, 1 for the friend
const coopSide = () => (coop.game.host ? 0 : 1);

// "Fish!" over the pot, for a few seconds. Only one at a time, so talk to each other!
function coopShowWant(ingredient) {
  const game = coop.game;
  if (!game.data.shelves[coopSide()].includes(ingredient)) return;   // (also: is it a real ingredient?)
  game.bubble = { k: ingredient, until: Date.now() + RULES.coop.bubbleSeconds * 1000 };
  playSound("blip");
  drawCoop();
}

// We tap our shelf
function coopTap(ingredient) {
  const game = coop.game;
  if (!game || !game.data) return;
  if (game.bubble && game.bubble.k === ingredient) game.bubble = null;
  if (game.host) return coopAdd(0, ingredient, game.data.n);
  coopSend(game.partner, "tap", { id: game.id, k: ingredient, n: game.data.n });
}

// We tap a card: ask our friend for it
function coopWant(ingredient) {
  const game = coop.game;
  if (!game || !game.data || Date.now() < game.data.startsAt) return;
  game.asked = ingredient;
  playSound("click");
  coopSend(game.partner, "want", { id: game.id, k: ingredient, n: game.data.n });
  drawCoop();
}

// The end: time's up, or someone left. What you cooked always counts.
function coopFinish(why = "") {
  const game = coop.game;
  if (!game) return;
  const dishes = game.data ? game.data.dishes : 0;
  if (game.host && !game.data.over) { game.data.over = true; coopSendState(); }
  coop.game = null;
  const result = game.partner === "robot" ? { won: 0 } : coopPrize(dishes, game.data ? game.data.food : 0);
  if (game.partner !== "robot") noteBestScore("cook", dishes);   // ranking.js: the "Best cooks" ranking
  track(game.partner === "robot" ? "coop:robot" : "coop:game");   // metrics.js
  coop.end = { partner: game.partner, dishes, why, ...result };
  playSound(result.won ? "reward" : "ding");
  drawCoop();
}

// The prize. Your BEST game of the day counts: a better one later pays only the difference.
// SECURITY: so a day can never give more than the last line of RULES.coop.prizes.
function coopPrize(dishes, food) {
  const mine = coopSaved();
  const dishId = Object.keys(RULES.food.dishes)[food];
  const won = Math.max(0, coopFoods(dishes) - mine.foods);
  mine.games++;
  const best = dishes > mine.best;
  if (best) mine.best = dishes;
  if (won) {
    mine.foods += won;
    state.food.have[dishId] = dishCount(dishId) + won;        // food.js
    addTraitXp("cooking", won * RULES.coop.xpPerFood);
    notify("🍲 You cooked " + dishes + " dishes together and won " + won + " × " + RULES.food.dishes[dishId].name + "!");
  }
  saveState();
  updateHud();
  return { won, dishId, best };
}

// Today's numbers (a new day: the prize is open again). A save can be edited: checked each time.
function coopSaved() {
  const day = getQuestDay(Date.now());
  const s = state.cookTogether && typeof state.cookTogether === "object" ? state.cookTogether : {};
  const whole = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);
  state.cookTogether = { day, foods: s.day === day ? whole(s.foods, 100) : 0, best: whole(s.best, RULES.coop.maxDishes), games: whole(s.games, 1e6) };
  return state.cookTogether;
}

// Several times a second: the clock, lost connections, invitations nobody answered
function coopTick() {
  const now = Date.now(), game = coop.game;
  if (coop.ask && now > coop.ask.until) coopCancelAsk(coopName(coop.ask.to) + " didn't answer.");
  if (coop.invite && now > coop.invite.until) { coop.invite = null; drawCoop(); }
  if (coop.choosing && !coopFriendsHere().length) { coop.choosing = false; drawCoop(); }
  if (!game) return coopTimes();
  if (game.partner === "robot") coopRobot();
  else {
    if (now - game.heard > RULES.coop.lostSeconds * 1000) return coopFinish("The connection was lost.");
    if (now - game.said > 2000) {
      if (game.host) coopSendState();
      else { game.said = now; coopSend(game.partner, "hi", { id: game.id }); }
    }
  }
  if (game.host && now >= game.data.endsAt) return coopFinish();
  if (game.bubble && now > game.bubble.until) { game.bubble = null; drawCoop(); }
  coopTimes();
}

// DEV PANEL: a robot friend, to try the game alone (it never gives a prize)
function coopRobot() {
  const game = coop.game, d = game.data, now = Date.now();
  if (now < d.startsAt || now < (game.robotAt || 0)) return;
  game.robotAt = now + 1600;
  const left = d.order.need.filter((k, i) => !d.order.done[i]);
  const its = left.find((k) => d.shelves[1].includes(k)), ours = left.find((k) => d.shelves[0].includes(k));
  if (ours !== undefined && (!game.bubble || its === undefined)) coopShowWant(ours);
  else if (its !== undefined) coopAdd(1, its, d.n);
}

// ---------------------------------------------------------
// The window
// ---------------------------------------------------------
function coopFace(userId) {
  const friend = findFriend("u-" + userId);
  return friend ? `<img class="dm-face" src="${getCharacterPicture("down", "stand", false, friend.look, "healthy")}" alt="">` : "";
}

const coopIcon = (k) => pixelIcon(RULES.coop.ingredients[k].icon);

function drawCoop() {
  const popup = document.getElementById("cook-popup");
  const open = !!(coop.game || coop.ask || coop.invite || coop.end || coop.choosing);
  popup.hidden = !open;
  const title = coop.choosing && !coop.game && !coop.ask && !coop.invite && !coop.end ? "🎮 Play together" : "🍲 Cook Together";
  const titleEl = popup.querySelector(".popup-title");
  if (titleEl.dataset.title !== title) { titleEl.dataset.title = title; titleEl.textContent = title; }
  document.body.classList.toggle("cooking-together", open);
  if (!open) return void (document.getElementById("cook-content").innerHTML = "");
  document.getElementById("cook-content").innerHTML =
    coop.game ? (coop.game.data ? coopGameHtml() : `<p class="coop-wait">Getting the kitchen ready...</p>`)
    : coop.invite ? coopInviteHtml() : coop.ask ? coopAskHtml() : coop.end ? coopEndHtml() : coopChooseHtml();
  coopTimes();
}

function coopChooseHtml() {
  const best = coopSaved().best;
  return `
    ${coopFriendsHere().map((id) => `
      <div class="coop-person">${coopFace(id)}<div class="coop-games"><b data-no-translate>${escapeHtml(coopName(id))}</b>
        <button class="craft-button" data-coop-ask="${id}">🍲 Cook Together</button>
        ${rowButton("u-" + id)}</div></div>`).join("")}
    <h3>🍲 <span>Cook Together</span></h3>
    <p class="small">One pot, two cooks! You see what your friend must add, and they see what you must add. Tell each other! You both win the same food. Your best game of the day counts:</p>
    <p class="small coop-prizes">${RULES.coop.prizes.map((p) => `<span>${p.dishes} dishes: ${p.foods} 🍲</span>`).join(" ")}</p>
    ${best ? `<p class="small">Your record: ${best} dishes</p>` : ""}
    ${fourRow.notReady ? "" : `<h3>${pixelIcon("rowBoard")} <span>Four in a Row</span></h3>
    <p class="small">One against the other: four of your pieces in a line wins. No hurry, you can finish it another day.</p>`}`;
}

function coopAskHtml() {
  return `<div class="coop-wait">${coopFace(coop.ask.to)}<p>Waiting for ${escapeHtml(coopName(coop.ask.to))}...</p>
    <p class="small"><span class="coop-seconds"></span></p></div>
    <button class="craft-button" data-coop-cancel>Cancel the invitation</button>`;
}

function coopInviteHtml() {
  const here = coopFriendsHere().includes(coop.invite.from);
  return `<div class="coop-wait">${coopFace(coop.invite.from)}<p><b>${escapeHtml(coopName(coop.invite.from))} wants to cook with you!</b></p>
    <p class="small">A short game for two: one pot, two cooks.</p>
    ${here ? "" : `<p class="small">You'll visit their house. What you're doing now goes on.</p>`}
    <p class="small"><span class="coop-seconds"></span></p></div>
    <div class="coop-answers"><button class="craft-button" data-coop-yes>Yes, let's cook!</button>
      <button class="craft-button" data-coop-no>Not now</button></div>`;
}

function coopGameHtml() {
  const game = coop.game, d = game.data, name = escapeHtml(coopName(game.partner));
  const mine = d.shelves[coopSide()], dish = RULES.coop.dishes[d.order.dish];
  const thing = (k) => RULES.coop.ingredients[k].name;
  // The cards: only what our FRIEND must add
  const cards = d.order.need.map((k, i) => (mine.includes(k) ? "" : `
    <button class="coop-card ${d.order.done[i] ? "done" : ""} ${game.asked === k ? "asked" : ""}" data-coop-want="${k}" ${d.order.done[i] ? "disabled" : ""}>
      ${coopIcon(k)}<span>${thing(k)}</span></button>`)).join("");
  const inPot = d.order.need.filter((k, i) => d.order.done[i]);
  const ours = d.order.need.filter((k, i) => mine.includes(k) && !d.order.done[i]).length;   // how many, not which
  return `
    <div class="coop-top"><b class="coop-clock"></b><b class="coop-dish">${dish.icon} <span>${dish.name}</span></b><b class="coop-score">${pixelIcon("check")} ${d.dishes}</b></div>
    <div class="coop-bar"><div></div></div>
    <div class="coop-play">
      <div>
        <p class="coop-label">Tell ${name} to add:</p>
        <div class="coop-cards">${cards}</div>
        <div class="coop-pot">
          <div class="coop-bubble" ${game.bubble ? "" : "hidden"}>${game.bubble ? `<small data-no-translate>${name}</small>${coopIcon(game.bubble.k)}<b>${thing(game.bubble.k)}</b>` : ""}</div>
          <div class="coop-pot-picture">${pixelIcon("cookPot")}<span class="coop-steam"></span></div>
          <div class="coop-in">${inPot.map(coopIcon).join("")}${"<i>?</i>".repeat(ours)}</div>
        </div>
      </div>
      <div>
        <p class="coop-label">Your shelf: add what ${name} tells you</p>
        <div class="coop-shelf">${mine.map((k) => `
          <button class="coop-item" data-coop-add="${k}">${coopIcon(k)}<span>${thing(k)}</span></button>`).join("")}</div>
      </div>
    </div>
    <div class="coop-count" hidden><span></span></div>`;
}

function coopEndHtml() {
  const end = coop.end, next = RULES.coop.prizes.find((p) => p.dishes > end.dishes);
  const prize = end.won ? RULES.food.dishes[end.dishId] : null;
  return `<div class="coop-wait">${pixelIcon("cookPot", "coop-big")}
      ${end.why ? `<p class="small">${escapeHtml(end.why)}</p>` : ""}
      <p class="coop-result"><b>${end.dishes} ${end.dishes === 1 ? "dish" : "dishes"}!</b></p>
      ${end.best ? `<p>⭐ New record!</p>` : ""}
      ${prize ? `<p><b>You won ${end.won} × ${prize.name}!</b> ${prize.icon}</p><p class="small">${isUnlocked("food") ? "Eat it in Craft › Kitchen." : isWaiting("food") ? "Eat it when your Kitchen opens, in a little while." : "Eat it when your Kitchen opens, at level " + getUnlock("food").level + "."}</p>`
        : end.partner !== "robot" && coopSaved().foods ? `<p class="small">You already won today's food. This one was for fun!</p>` : ""}
      ${next ? `<p class="small">Next prize: ${next.dishes} dishes</p>` : ""}</div>
    <div class="coop-answers">
      ${live.others[end.partner] ? `<button class="craft-button" data-coop-ask="${end.partner}">Cook again</button>` : ""}
      <button class="craft-button" data-coop-close>Close</button></div>`;
}

// Only what changes all the time: the clock, the countdown (the buttons stay put)
function coopTimes() {
  const popup = document.getElementById("cook-popup");
  if (popup.hidden) return;
  const now = Date.now(), find = (selector) => popup.querySelector(selector);
  const set = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const waiting = coop.ask || coop.invite;
  if (waiting) set(find(".coop-seconds"), Math.max(0, Math.ceil((waiting.until - now) / 1000)) + "s");
  const d = coop.game && coop.game.data;
  if (!d || !find(".coop-clock")) return;
  const left = Math.max(0, d.endsAt - Math.max(now, d.startsAt));
  set(find(".coop-clock"), Math.ceil(left / 1000) + "s");
  find(".coop-clock").classList.toggle("hurry", left < 15000);
  find(".coop-bar div").style.width = Math.min(100, left / (RULES.coop.seconds * 10)) + "%";
  const count = find(".coop-count");
  count.hidden = now >= d.startsAt;
  set(count.firstElementChild, String(Math.max(1, Math.ceil((d.startsAt - now) / 1000))));
}

// ✕ (or the phone's "back"): during a game, press it twice
function closeCoop() {
  if (coop.game) {
    if (Date.now() > coop.leaveAt) {
      coop.leaveAt = Date.now() + 3000;
      return showMessage("Leave the kitchen? Press ✕ again. The game ends for both of you.");
    }
    coopSend(coop.game.partner, "bye", { id: coop.game.id });
    return coopFinish("You left the kitchen.");
  }
  if (coop.ask) return coopCancelAsk();
  if (coop.invite) return coopAnswer(false);
  coop.choosing = false;
  coop.end = null;
  drawCoop();
}

// 🎮 Play, next to the emotes (live.js shows that bar only while a friend is with you)
function openCoopChoice() {
  if (coopBusy() || !coopFriendsHere().length) return;
  if (editingLayout) toggleEditLayout();
  coop.end = null;
  coop.choosing = true;
  playSound("open");
  drawCoop();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupCoop() {
  coopSaved();
  const popup = document.getElementById("cook-popup");
  const press = (target) => {
    const add = target.closest("[data-coop-add]"), want = target.closest("[data-coop-want]");
    if (add) coopTap(Number(add.dataset.coopAdd));
    if (want && !want.disabled) coopWant(Number(want.dataset.coopWant));
  };
  // The game's buttons work when you TOUCH them, not when you let go: the screen is drawn again
  // at every change, so a slow finger would lose its click. (A keyboard "click" has detail 0.)
  popup.addEventListener("pointerdown", (event) => { if (event.button === 0) press(event.target); });
  popup.addEventListener("click", (event) => {
    const t = event.target, ask = t.closest("[data-coop-ask]");
    if (event.detail === 0) press(t);
    if (ask) coopAsk(ask.dataset.coopAsk);
    if (t.closest("[data-coop-cancel]")) coopCancelAsk();
    if (t.closest("[data-coop-yes]")) coopAnswer(true);
    if (t.closest("[data-coop-no]")) coopAnswer(false);
    if (t.closest("[data-coop-close]")) closeCoop();
    if (rowClick(event)) { coop.choosing = false; drawCoop(); }          // four-in-a-row.js
  });
  document.getElementById("cook-close").addEventListener("click", closeCoop);
  // "Invite to cook" in the Friends app and on a profile
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    const button = event.target.closest("[data-coop-invite]");
    if (!button) return;
    if (!document.getElementById("phone").hidden) togglePhone();
    coopAsk(userIdOf(button.dataset.coopInvite));
  });
  setInterval(coopTick, 200);
}
