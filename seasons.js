// =========================================================
// SEASONS AND HOLIDAY EVENTS (fun pass F6)
// Both follow the REAL calendar (like the real world), so every
// player has the same season and the same holiday at the same time.
//
//   SEASONS (3 months each): outside looks different (snow in winter,
//     orange trees in fall, blossoms in spring), rain becomes SNOW in
//     winter, and one kind of trip brings +25% materials.
//   EVENTS (Halloween, Christmas, New Year): a few days a year.
//     - collect the event's TOKENS: on every trip, a daily gift,
//       and from neighbors who visit
//     - spend them in Quests › Events on LIMITED furniture and decorations
//     - GOALS for the tokens you earned: gold, special materials and a trophy
//     - neighbors say holiday things, and the yards get decorated
//     - when the event ends, tokens you didn't spend become gold
// The rules (dates, prices, goals) are in game-rules.js (RULES.seasons, RULES.events).
//
// SECURITY NOTE: the date comes from the player's computer clock, and
// a player can change it to get event items any time ("time travel").
// That's OK while the game is single-player. When the server arrives,
// IT says what day it is, keeps the tokens and checks every purchase.
// =========================================================

// The dev panel can force a season or an event to test them (null = the real one).
// devEvent = "none" forces "no event".
let devSeason = null;
let devEvent = null;

// What we last drew, to notice a change (a new season or event)
let shownSeasonLook = null;

// Today, from the computer's clock
function today() {
  return new Date();
}

// Today's GAME day (the same day as the quest board: game-rules.js getQuestDay),
// to know if you already claimed the daily gift
function todayKey() {
  return "day-" + getQuestDay(Date.now());
}

// ---------------------------------------------------------
// Which season and event is it?
// ---------------------------------------------------------

// "spring", "summer", "fall" or "winter"
function currentSeason() {
  return devSeason || getSeason(today().getMonth() + 1);   // game-rules.js
}

// The event on today: { id, key } or null (key = "christmas-2026")
function currentEvent() {
  if (devEvent === "none") return null;
  if (devEvent) return { id: devEvent, key: devEvent + "-" + today().getFullYear() };   // same key as the real one
  const d = today();
  return getActiveEvent(d.getFullYear(), d.getMonth() + 1, d.getDate());   // game-rules.js
}

// Just the event's id ("halloween") or null
function currentEventId() {
  const event = currentEvent();
  return event ? event.id : null;
}

// The weather as we DRAW it: in winter, rain falls as snow
function weatherLook() {
  const weather = currentWeather();   // weather.js
  return weather === "rainy" && currentSeason() === "winter" ? "snowy" : weather;
}

// The season's bonus for a trip: 0.25 on the season's place, else 0
function seasonBonus(traitId) {
  return RULES.seasons.list[currentSeason()].bonus === traitId ? RULES.seasons.bonus : 0;
}

// "Oct 17 – Nov 2"
function eventDates(id) {
  const event = RULES.events.list[id];
  const day = ([m, d]) => new Date(2000, m - 1, d).toLocaleDateString("en", { month: "short", day: "numeric" });
  return day(event.start) + " – " + day(event.end);
}

// The token's pixel icon: "token_candy"
function tokenIcon(id) {
  return pixelIcon("token_" + RULES.events.list[id].token.id);
}

// For the Collection app: where an event item comes from
function eventItemHint(itemId, eventId) {
  if (eventId === "street") return "A gift for helping your street (Quests › Weekly)";   // weekly-goal.js
  const event = RULES.events.list[eventId];
  const trophy = event.goals.some((goal) => goal.item === itemId);
  return event.icon + " " + event.name + " (" + eventDates(eventId) + "): " + (trophy ? "the event's last goal" : "Quests › Events");
}

// ---------------------------------------------------------
// The event's progress, saved in state.events:
//   key     -> which event it belongs to ("christmas-2026"), null = no event
//   tokens  -> tokens you have now (spend them in the shop)
//   earned  -> tokens you got during this event (for the goals: spending doesn't lower it)
//   claimed -> the goals you claimed (their index: 0, 1, 2)
//   giftDay -> the last day you claimed the daily gift
// ---------------------------------------------------------

// A new event started (or one ended)? Leftover tokens become gold, then start fresh.
function syncEvent() {
  const event = currentEvent();
  const key = event ? event.key : null;
  const saved = state.events;
  if (saved.key === key) return;

  if (saved.key && saved.tokens > 0) {
    const gold = saved.tokens * RULES.events.leftoverGold;
    addGold(gold);
    updateHud();
    notify("🎉 The event ended. Your " + saved.tokens + " leftover tokens became " + gold + " gold!");
  }
  state.events = { key, tokens: 0, earned: 0, claimed: [], giftDay: null };
  saveState();
  if (event) notify(RULES.events.list[event.id].icon + " " + RULES.events.list[event.id].name + " started! See Quests › Events for limited items.");
  redrawSeasonLook();
}

// Gives tokens (only during an event). Returns how many.
function addEventTokens(amount) {
  if (!currentEvent() || amount <= 0) return 0;
  syncEvent();
  state.events.tokens += amount;
  state.events.earned += amount;
  saveState();
  updateEventsBadge();
  return amount;
}

// A trip during an event brings tokens (activities.js). Adds a note to the trip report.
function eventTripTokens(activity, report) {
  const id = currentEventId();
  if (!id) return "";
  const amount = addEventTokens(Math.round(activity.hours * RULES.events.tokensPerTripHour));
  const token = RULES.events.list[id].token;
  report.notes.push({ picture: tokenIcon(id), text: "+" + amount + " " + token.name + " for the " + RULES.events.list[id].name + " event!" });
  return " +" + amount + " " + token.name + ".";
}

// A neighbor visiting brings tokens too (neighbors.js). Returns the text, or "".
function eventVisitTokens() {
  const id = currentEventId();
  if (!id) return "";
  const amount = addEventTokens(RULES.events.visitTokens);
  return " and " + amount + " " + RULES.events.list[id].token.name;
}

// Sometimes a neighbor says a holiday line instead of hello (neighbors.js). null = no event.
function eventGreeting() {
  const id = currentEventId();
  if (!id || Math.random() < 0.5) return null;
  return pickRandom(RULES.events.list[id].greet).replaceAll("{you}", state.name);
}

// ---------------------------------------------------------
// The daily gift, the goals and the shop.
// SECURITY: every button checks everything again (a button can be faked).
// ---------------------------------------------------------
function canClaimGift() {
  return !!currentEvent() && state.events.giftDay !== todayKey();
}

function claimDailyGift() {
  syncEvent();
  if (!canClaimGift()) return;
  state.events.giftDay = todayKey();
  const id = currentEventId();
  const amount = addEventTokens(RULES.events.dailyGift);
  playSound("ding");
  notify("🎁 Daily gift: +" + amount + " " + RULES.events.list[id].token.name + "!");
}

// The goals you reached but didn't claim yet (their index)
function claimableGoals() {
  const id = currentEventId();
  if (!id) return [];
  return RULES.events.list[id].goals.map((goal, i) => i)
    .filter((i) => state.events.earned >= RULES.events.list[id].goals[i].tokens && !state.events.claimed.includes(i));
}

// Is there space for this item? "" = yes
function whyNoSpace(itemId) {
  if (RULES.crafting.recipes[itemId] && roomIsFull()) return "Room is full";                                  // crafting.js
  if (RULES.decorations.items[itemId] && yardDecorations().length >= RULES.decorations.max) return "Yard is full";   // yard.js
  return "";
}

// Puts an event item in the room you're in, or in the yard
function placeEventItem(itemId) {
  if (RULES.crafting.recipes[itemId]) placeFurniture(itemId);   // crafting.js
  else placeDecoration(itemId);                                 // yard.js
}

function claimEventGoal(index) {
  syncEvent();
  const id = currentEventId();
  if (!claimableGoals().includes(index)) return;
  const goal = RULES.events.list[id].goals[index];
  if (goal.item && whyNoSpace(goal.item)) return notify("Make some room first: " + whyNoSpace(goal.item) + ".");

  state.events.claimed.push(index);
  const got = [];
  if (goal.gold) { addGold(goal.gold); got.push(goal.gold + " gold"); }
  for (let i = 0; i < (goal.specials || 0); i++) {
    const material = pickRandom(Object.values(RULES.special.materials));
    addResource(material.id, 1);
    got.push("1 " + thingName(material.id));
  }
  if (goal.item) {
    placeEventItem(goal.item);
    got.push("the " + itemName(goal.item) + " (only from this goal!)");
  }
  saveState();
  updateHud();
  showReport({ title: RULES.events.list[id].icon + " Event goal reached!", gains: [], sound: "levelup",
    notes: [{ picture: goal.item ? furnitureThumb(goal.item) : "", text: "You got " + got.join(", ") + "." }] });
  notify(RULES.events.list[id].icon + " Event goal: " + got.join(", ") + ".");
  updateEventsBadge();
}

// A furniture or decoration's name
function itemName(itemId) {
  return (RULES.crafting.recipes[itemId] || RULES.decorations.items[itemId]).name;
}

// Why you can't buy this event item, or "" if you can
function whyCantBuyEventItem(itemId) {
  const id = currentEventId();
  if (!id || !Object.hasOwn(RULES.events.list[id].shop, itemId)) return "Not on sale";
  const price = RULES.events.list[id].shop[itemId];
  if (state.events.tokens < price) return "Need " + (price - state.events.tokens) + " more";
  return whyNoSpace(itemId);
}

function buyEventItem(itemId) {
  syncEvent();
  if (whyCantBuyEventItem(itemId) !== "") return;
  const id = currentEventId();
  state.events.tokens -= RULES.events.list[id].shop[itemId];
  placeEventItem(itemId);
  saveState();
  playSound("ding");
  notify(RULES.events.list[id].icon + " " + itemName(itemId) + " is in your " + (RULES.crafting.recipes[itemId] ? "room" : "yard") + "!");
  updateEventsBadge();
}

// How many of this item you have (every room + the yard)
function eventItemCount(itemId) {
  return [...allRoomObjects(), ...state.yard.objects, ...state.stored].filter((o) => o.type === itemId).length;   // house.js
}

// How many things wait in the Events tab: a daily gift + goals to claim (0 if it's not open yet)
function eventsWaiting() {
  if (!isUnlocked("events")) return 0;   // unlocks.js
  return (canClaimGift() ? 1 : 0) + claimableGoals().length;
}

// The red number on the Quests app (the Events tab is inside it)
function updateEventsBadge() {
  updateQuestBadge();   // quests.js counts eventsWaiting() too
}

// ---------------------------------------------------------
// The Events tab (in the Quests app: phone.js)
// ---------------------------------------------------------
function drawEventsApp() {
  syncEvent();
  const seasonId = currentSeason();
  const season = RULES.seasons.list[seasonId];
  const place = RULES.gathering.places[season.bonus];
  let html = `
    <div class="event-card season-${seasonId}">
      <b>${season.icon} ${season.name}</b>
      <span class="small">${season.why}: trips to ${place.icon} ${place.place} bring <b>+${RULES.seasons.bonus * 100}%</b> materials.</span>
    </div>`;

  const id = currentEventId();
  if (!id) {
    const next = getNextEvent(today());   // game-rules.js
    html += `<p>No holiday right now.${next ? ` Next: <b>${RULES.events.list[next.id].icon} ${RULES.events.list[next.id].name}</b> in ${next.days} days.` : ""}</p>`;
    return html + drawEventCalendar();
  }

  const event = RULES.events.list[id];
  const e = state.events;
  const daysLeft = getEventDaysLeft(id, today());   // game-rules.js

  // One goal. Claimed goals leave the list (their item is in your home)
  const goalCard = (i) => {
    const goal = event.goals[i];
    const reward = goal.item ? furnitureThumb(goal.item) + " " + itemName(goal.item) + " 🏆"
      : goal.gold ? pixelIcon("gold") + " " + goal.gold + " gold" : "⭐ " + goal.specials + " special materials";
    const percent = Math.min(100, Math.floor((e.earned / goal.tokens) * 100));
    return `
      <div class="event-goal">
        <span class="small">${goal.tokens} ${event.token.name} → ${reward}</span>
        ${claimableGoals().includes(i) ? `<button class="craft-button" data-event-goal="${i}">Claim!</button>`
          : `<span class="event-bar"><span style="width:${percent}%"></span></span>`}
      </div>`;
  };
  // What waits for you goes first, above everything (the same order as the other Quests tabs)
  const ready = (canClaimGift() ? `<button class="craft-button" data-event-gift>🎁 Daily gift: +${RULES.events.dailyGift} ${event.token.name}</button>` : "")
    + claimableGoals().map(goalCard).join("");
  if (ready) html = `<h3>🎁 Ready for you</h3>${ready}` + html;
  html += `
    <div class="event-card event-${id}">
      <b>${event.icon} ${event.name}</b>
      <span class="small">${daysLeft} day${daysLeft === 1 ? "" : "s"} left · Items come back next year</span>
      <span class="event-tokens">${tokenIcon(id)} <b>${e.tokens}</b> ${event.token.name}</span>
    </div>
    ${canClaimGift() ? "" : `<p class="small">🎁 Come back tomorrow for another gift</p>`}
    <p class="small">Every trip brings ${RULES.events.tokensPerTripHour} ${event.token.name} per hour. Visiting neighbors bring some too.</p>`;

  // The goals: tokens earned during the event
  const goalsLeft = event.goals.map((goal, i) => i).filter((i) => !e.claimed.includes(i) && !claimableGoals().includes(i));
  if (goalsLeft.length) html += `<h3>Goals (${event.token.name} earned: ${e.earned})</h3>` + goalsLeft.map(goalCard).join("");

  // The shop: limited items
  html += `<h3>Limited items</h3>`;
  for (const [itemId, price] of Object.entries(event.shop)) {
    const reason = whyCantBuyEventItem(itemId);
    const owned = eventItemCount(itemId);
    html += `
      <div class="recipe">
        <div class="recipe-top">
          ${furnitureThumb(itemId)}
          <div class="recipe-name"><b>${itemName(itemId)}</b>
            <span class="small">${RULES.crafting.recipes[itemId] ? "Room" : "Yard"}${owned ? " · Owned " + owned : ""}</span></div>
        </div>
        <button class="craft-button" data-event-buy="${itemId}" ${reason ? "disabled" : ""}>${reason || tokenIcon(id) + " " + price}</button>
      </div>`;
  }
  return html + drawEventCalendar();
}

// All the events of the year, with their dates
function drawEventCalendar() {
  const rows = Object.entries(RULES.events.list).map(([id, event]) =>
    `<div class="event-row">${event.icon} ${event.name} <span class="small">${eventDates(id)}</span></div>`).join("");
  return `<h3>📅 Holidays</h3>${rows}`;
}

// Clicks inside the Events tab (phone.js sends every click here)
function eventsClick(event) {
  if (event.target.closest("[data-event-gift]")) { claimDailyGift(); refreshPhone(); }
  const goal = event.target.closest("[data-event-goal]");
  if (goal) { claimEventGoal(Number(goal.dataset.eventGoal)); refreshPhone(); }
  const buy = event.target.closest("[data-event-buy]");
  if (buy) { buyEventItem(buy.dataset.eventBuy); refreshPhone(); }
}

// ---------------------------------------------------------
// Looks: snow, fireworks, and redrawing when the season or event changes
// ---------------------------------------------------------

// Redraws the scene if the season, the event or the snow changed
function redrawSeasonLook() {
  const look = currentSeason() + "|" + currentEventId() + "|" + weatherLook();
  if (look === shownSeasonLook) return;
  const firstTime = shownSeasonLook === null;
  shownSeasonLook = look;
  if (!firstTime) drawRoom();   // room.js
}

// Snow falling, or fireworks in the sky, over the outdoor scenes (room.js calls this).
// Fireworks fly during New Year, and in YOUR yard all year if you have a Fireworks box.
function drawSeasonLayer(roomEl, outdoor) {
  if (!outdoor) return;
  if (weatherLook() === "snowy") {
    const layer = document.createElement("div");
    layer.className = "scene-extra weather-layer snowy";
    layer.style.setProperty("--snow", "url(" + snowPicture() + ")");
    roomEl.appendChild(layer);
  }
  const ownFireworks = currentScene === "yard" && state.yard.objects.some((o) => o.type === "fireworks");
  if (currentEventId() === "newyear" || ownFireworks) {
    const layer = document.createElement("div");
    layer.className = "scene-extra fireworks-layer";
    const colors = ["#ff5d8f", "#ffd93d", "#4ea8de", "#9bf6ff", "#b388ff"];
    for (let i = 0; i < 5; i++) {
      const burst = document.createElement("img");
      burst.className = "firework";
      burst.src = fireworkPicture(colors[i]);
      burst.style.left = (8 + i * 19) + "%";
      burst.style.top = (4 + (i % 3) * 9) + "%";
      burst.style.animationDelay = (i * 0.7) + "s";   // they don't all pop together
      layer.appendChild(burst);
    }
    roomEl.appendChild(layer);
  }
}

// Snowflakes: 32 × 32 world pixels, repeated over the scene and moved down by style.css
function snowPicture() {
  return cachedPicture("snow", 32, 32, (p) => {
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(hash(i * 5.7) * 30), y = Math.floor(hash(i * 2.3) * 30);
      p.rect(x, y, 2, 2, "rgba(255, 255, 255, 0.9)");
    }
  });
}

// One firework burst: dots flying out in a circle
function fireworkPicture(color) {
  return cachedPicture("firework|" + color, 32, 32, (p) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      for (const r of [6, 10, 13]) p.px(16 + Math.round(Math.cos(a) * r), 16 + Math.round(Math.sin(a) * r), r === 13 ? shade(color, 0.4) : color);
    }
    p.rect(15, 15, 2, 2, "#ffffff");
  });
}

// Called every second (main.js): a new event? a new season?
function seasonsTick() {
  syncEvent();
  redrawSeasonLook();
  updateEventsBadge();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// SECURITY: the save can be edited. Keep only sane numbers.
// ---------------------------------------------------------
function setupSeasons() {
  const saved = state.events && typeof state.events === "object" ? state.events : {};
  const count = (n) => (Number.isInteger(n) && n >= 0 ? Math.min(n, 100000) : 0);
  const goals = Math.max(...Object.values(RULES.events.list).map((event) => event.goals.length));
  state.events = {
    key: typeof saved.key === "string" ? saved.key : null,
    tokens: count(saved.tokens),
    earned: count(saved.earned),
    claimed: Array.isArray(saved.claimed) ? saved.claimed.filter((i, n, all) => Number.isInteger(i) && i >= 0 && i < goals && all.indexOf(i) === n) : [],
    giftDay: typeof saved.giftDay === "string" ? saved.giftDay : null,
  };
  syncEvent();
  shownSeasonLook = null;
  redrawSeasonLook();
  saveState();
}
