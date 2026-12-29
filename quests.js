// =========================================================
// THE QUEST BOARD (the daily reason to log in)
// Every game day, 3 neighbors post a request on the board at the City Hall:
//   1 easy, 1 medium, 1 hard (the hard one needs a SPECIAL material from trips).
// Bring what they need: gold + hearts. Finish all 3: a daily bonus.
// You can swap one request a day.
//
// The board comes from the DAY and your player number (game-rules.js: getQuest),
// so refreshing the page gives the same board: no rerolling.
// Later, REAL players will post requests here (helping = trading).
//
// SECURITY NOTE: the browser decides the day from the computer's clock, so a
// player could change the clock to get new boards. Later the SERVER decides.
// =========================================================

// Why the neighbor needs it (just for fun: not a rule)
const QUEST_REASONS = {
  wood: ["to fix my fence", "for a new bookshelf", "to build a treehouse for my kids"],
  metal: ["to repair my gate", "for my bike", "to fix the mailbox"],
  parts: ["to fix my old radio", "for my robot project", "to repair the TV"],
  herbs: ["for a tea party", "to make soap", "for my grandma's soup"],
  flowers: ["for my wife's birthday", "to decorate the porch", "for the school play"],
  fish: ["for a family dinner", "to feed my cat", "for a barbecue"],
  crops: ["for a big salad", "to bake a carrot cake", "for the soup kitchen"],
  carrots: ["for a carrot cake", "for my rabbit", "for a hot soup"],
  wheat: ["to bake bread", "for my hens", "for a wreath"],
  strawberries: ["for jam", "for my daughter's birthday cake", "for a picnic"],
  sunflowers: ["to brighten my kitchen", "for the bird feeder", "for a friend in the hospital"],
  pumpkins: ["for a pumpkin pie", "to carve with my kids", "for the porch"],
  apples: ["for a pie", "for the school lunch", "for cider"],
  eggs: ["for pancakes on Sunday", "for a big omelette", "to bake cookies"],
  milk: ["for hot chocolate", "for my kittens", "to make cheese"],
  cloth: ["to sew curtains", "for a costume party", "to patch my jacket"],
};

// dev panel: "New board now" moves the day forward (not saved)
let questDayShift = 0;

function questDay() {
  return getQuestDay(Date.now()) + questDayShift;
}

// A new day? Clear yesterday's progress.
function checkQuestDay() {
  const q = state.quests;
  if (q.day === questDay()) return;
  try { if (Number.isInteger(q.day) && q.day < questDay()) deliverLeftQuests(q); } catch (error) { noteProblem("deliverLeftQuests", error); }   // playtest: don't lose a ready request
  state.quests = { day: questDay(), done: [false, false, false], variants: [0, 0, 0], swaps: 0, bonus: false };
  saveState();
}

// The day ended with requests you COULD deliver? They're delivered for you (playtest 2026-12-12:
// a player lost a 203-gold request because the board changed while they were in another app).
// Only requests that were posted and that you have everything for. No daily bonus for these.
function deliverLeftQuests(q) {
  const neighbors = myNeighbors().map((n) => n.id);
  RULES.quests.tiers.forEach((tier, slot) => {
    if (q.done[slot]) return;
    const quest = { slot, ...getQuest(q.day, state.playerId, slot, q.variants[slot], neighbors, gardenAsksOn(q.day)), done: false, posted: true };
    if (whyCantDeliver(quest)) return;
    const gold = payQuest(quest);
    notify("📦 The day ended, so you delivered " + neighborName(quest.from) + "'s request for them: +" + gold + " gold, +" + quest.hearts + " hearts.");
  });
}

// How many game hours since today's board started (the 4am reset)
function questHoursIntoDay() {
  const hourMs = RULES.secondsPerGameHour * 1000;
  const offset = new Date().getTimezoneOffset();
  const local = Date.now() - offset * 60000 - RULES.quests.resetHour * hourMs;
  const dayMs = RULES.quests.dayHours * hourMs;
  return (((local % dayMs) + dayMs) % dayMs) / hourMs;
}

// Neighbors post their requests during the day, like real players (npcs.js, RULES.npcs.requestHours)
function questPosted(slot) {
  return questHoursIntoDay() >= RULES.npcs.requestHours[slot];
}

// Can today's requests ask for garden things? Only if your back garden was open BEFORE this day began
// (garden.js), so the board never changes in the middle of a day.
function gardenAsksOn(day) {
  return !!state.garden && Number.isInteger(state.garden.openDay) && state.garden.openDay < day;
}

// Today's 3 requests (always the same for the same day)
function todaysQuests() {
  checkQuestDay();
  const neighbors = myNeighbors().map((n) => n.id);   // neighborhood.js
  return RULES.quests.tiers.map((tier, slot) => ({
    slot,
    ...getQuest(state.quests.day, state.playerId, slot, state.quests.variants[slot], neighbors, gardenAsksOn(state.quests.day)),
    done: state.quests.done[slot],
    posted: questPosted(slot),
  }));
}

// What's missing to deliver a request ("" = nothing, you can deliver)
function whyCantDeliver(quest) {
  if (quest.done) return "Done";
  if (!quest.posted) return "Not posted yet";
  for (const [thing, amount] of Object.entries(quest.needs)) {
    const missing = amount - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Need " + missing + " more " + thingName(thing);   // blueprints.js
  }
  return "";
}

// How many requests you can deliver right now (the app's badge)
function deliverableQuests() {
  return todaysQuests().filter((q) => !whyCantDeliver(q)).length;
}

// Delivers request number "slot".
// SECURITY: check everything again here, never trust the button.
function deliverQuest(slot) {
  if (![0, 1, 2].includes(slot)) return;
  const quest = todaysQuests()[slot];
  if (whyCantDeliver(quest)) return showMessage(whyCantDeliver(quest));
  track("quest:deliver");   // metrics.js

  const gold = payQuest(quest);
  state.quests.done[slot] = true;
  const name = neighborName(quest.from);
  const thanks = questDeliveredTo(quest.from);   // neighbors.js: their way of saying thanks (+ friendship)
  let message = "🤝 " + name + ": \"" + thanks + "\" +" + gold + " gold" + (gold > quest.gold ? " (friend bonus!)" : "") + ", +" + quest.hearts + " hearts.";

  // All 3 done today: the daily bonus
  if (state.quests.done.every(Boolean) && !state.quests.bonus) {
    state.quests.bonus = true;
    const b = RULES.quests.bonus;
    addGold(b.gold);
    const specials = Object.values(RULES.special.materials);
    const got = {};
    for (let i = 0; i < b.specials; i++) {
      const m = specials[Math.floor(Math.random() * specials.length)];
      got[m.id] = (got[m.id] || 0) + 1;
      addResource(m.id, 1);
    }
    message += " 🎁 Daily bonus: +" + b.gold + " gold and " + Object.entries(got).map(([id, n]) => n + " " + thingName(id)).join(", ") + "!";
  }
  saveState();
  updateHud();
  notify(message);
  devLog("Quest " + slot + " delivered to " + quest.from + ": " + JSON.stringify(quest.needs));
}

// Pays for a request: takes the things, gives gold (more from a friend) and hearts. Returns the gold.
function payQuest(quest) {
  for (const [thing, amount] of Object.entries(quest.needs)) {
    if (thing === "gold") addGold(-amount);
    else addResource(thing, -amount);
  }
  // A friend pays more: +10% per friendship level (neighbors.js, game-rules.js)
  const gold = getFriendQuestGold(quest.gold, friendshipLevel(quest.from));
  addGold(gold);
  addFriendship(quest.hearts);   // ranking.js: helping = hearts
  noteRequestDone();   // first-steps.js: "help a neighbor" counts it
  state.tutorial.quest = true;   // tutorial.js: Ana's gift for your first request (ana-tips.js)
  return gold;
}

// Swaps a request for a new one (once a day)
function swapQuest(slot) {
  const q = state.quests;
  if (![0, 1, 2].includes(slot) || q.done[slot] || !questPosted(slot)) return;
  if (q.swaps >= RULES.quests.swapsPerDay) return showMessage("No swaps left today.");
  q.variants[slot]++;
  q.swaps++;
  saveState();
}

function neighborName(id) {
  const house = id && findHouse(id);   // neighborhood.js
  return house ? house.name : "A neighbor";
}

// "for my grandma's soup": the reason, picked from the request itself (always the same)
function questReason(quest) {
  const thing = Object.keys(quest.needs)[0];
  const list = QUEST_REASONS[thing] || ["for a project"];
  return list[(state.quests.day + quest.slot + state.quests.variants[quest.slot]) % list.length];
}

// "2:31" until the next board
function timeToNextBoard() {
  // The same 4:00 reset as the board itself (the old count ignored your time zone and the 4:00)
  return formatTime(Math.ceil((RULES.quests.dayHours - questHoursIntoDay()) * RULES.secondsPerGameHour));
}

// ---------------------------------------------------------
// The Quests app
// ---------------------------------------------------------
function drawQuestsApp() {
  const quests = todaysQuests();
  const q = state.quests;
  const swapsLeft = RULES.quests.swapsPerDay - q.swaps;
  const doneCount = q.done.filter(Boolean).length;

  // Delivered requests leave the board (players' feedback 2026-12-15): only what's still to do
  const drawCard = (quest) => {
    if (!quest.posted) {   // someone will post it later today (npcs.js)
      const hours = Math.max(0, RULES.npcs.requestHours[quest.slot] - questHoursIntoDay());
      return `<div class="quest-card waiting"><span class="small">🕐 Another neighbor will post a request in about
        ${formatTime(Math.ceil(hours * RULES.secondsPerGameHour))}.</span></div>`;
    }
    const house = quest.from && findHouse(quest.from);
    const face = house ? `<button class="portrait-button" data-talk="${house.id}" title="Talk to ${escapeHtml(house.name)}">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, house.look, "healthy")}" alt=""></button>` : "";
    const needs = Object.entries(quest.needs).map(([thing, amount]) => {
      const have = amountOwned(thing);
      return `<span class="cost ${have >= amount ? "" : "short"}" title="${thingName(thing)}">${pixelIcon(thing)}${Math.min(have, amount) + "/" + amount}${thingLabel(thing)}</span>`;
    }).join(" ");
    const reason = whyCantDeliver(quest);
    const button = `<button class="craft-button" data-quest-deliver="${quest.slot}" ${reason ? "disabled" : ""}>${reason || "Deliver"}</button>
         ${swapsLeft > 0 ? `<button class="link-button" data-quest-swap="${quest.slot}">Swap for another request (${swapsLeft} left today)</button>` : ""}`;
    return `
      <div class="quest-card ${reason ? "" : "done"}">
        <div class="quest-top">
          ${face}
          <div><b>${escapeHtml(neighborName(quest.from))}</b> <span class="quest-tier ${quest.tier.toLowerCase()}">${quest.tier}</span>
            ${quest.from ? `<span class="talk-hearts">${friendshipHearts(quest.from)}</span>` : ""}
            <div class="small">"${escapeHtml(questAskLine(quest.from, questReason(quest)))}"</div></div>
        </div>
        <div class="quest-needs">${needs}</div>
        <div class="small">Reward: ${pixelIcon("gold")} ${getFriendQuestGold(quest.gold, friendshipLevel(quest.from))} · ${pixelIcon("heart")} ${quest.hearts}${friendshipLevel(quest.from) ? " · friend bonus!" : ""}</div>
        ${button}
      </div>`;
  };

  // THE ORDER (a friend's feedback 2026-12-19, "I had to scroll to collect"):
  //   1. ready: rewards to claim and requests you can deliver   2. in progress   3. finished for today
  const left = quests.filter((quest) => !quest.done);
  const ready = missionCards(true) + left.filter((quest) => !whyCantDeliver(quest)).map(drawCard).join("");   // daily.js
  const waiting = left.filter(whyCantDeliver).sort((a, b) => b.posted - a.posted).map(drawCard).join("");   // not posted yet: last
  const dailyDone = state.daily.bonus;

  const b = RULES.quests.bonus;
  // (real friends' requests have their own app: porch.js)
  // YOUR missions first, then real friends, then 3 short requests (players' feedback 2026-12-15:
  // "too many NPC tasks"). Jobs and trades moved to the Neighbors tab (neighbors.js).
  return `
    ${ready ? `<h3>🎁 Ready for you</h3>${ready}` : ""}
    ${dailyDone ? "" : drawDailySection()}
    ${dailyDone ? "" : drawFriendsOnBoard()}
    <h3>🏘️ Neighbors' requests</h3>
    ${q.bonus ? "" : `<p class="small">Today's requests from your neighbors. A new board in <b>${timeToNextBoard()}</b> (at 4:00 on the game clock). Ready requests are delivered for you if the day ends first.</p>`}
    ${waiting}
    <div class="quest-bonus ${q.bonus ? "claimed" : ""}">
      🎁 <b>Daily bonus</b> ${doneCount} / 3
      <div class="progress"><div style="width: ${(doneCount / 3) * 100}%"></div></div>
      <div class="small">${q.bonus ? "Claimed! Come back tomorrow for a new board." : "Finish all 3 for +" + b.gold + " gold and " + b.specials + " special materials."}</div>
    </div>
    ${dailyDone ? drawDailySection() : ""}`;
}

// How many things wait on the Board: rewards to claim + requests you can deliver
const boardWaiting = () => missionsReady() + deliverableQuests();

// The Quests app opens where something waits for you (phone.js), or on the tab you used last
function questsTabWaiting() {
  if (firstStepsReady()) return "steps";   // first-steps.js
  if (boardWaiting()) return "board";
  return eventsWaiting() ? "events" : null;   // seasons.js
}

// Real players on the Board: what your friends need, or a nudge to visit them.
// Not when today's missions are all done: it looked like one you forgot (the Porch app still shows what friends need).
function drawFriendsOnBoard() {
  if (!online.backend) return "";   // the offline game
  const n = onFriendStreet() ? fillableRequests() : 0;   // street-requests.js
  return `
    <h3>👥 With friends</h3>
    <div class="quest-card">
      <div class="small">${n ? `Your friends need things you have: ${n}` : "Visit a friend, send a gift or ask them for help."}</div>
      <button class="craft-button" data-board-friends="${n ? "needs" : "friends"}">${n ? "See what they need" : "My friends"}</button>
    </div>`;
}

function questsClick(event) {
  const deliver = event.target.closest("[data-quest-deliver]");
  const swap = event.target.closest("[data-quest-swap]");
  if (deliver) deliverQuest(Number(deliver.dataset.questDeliver));
  if (swap) swapQuest(Number(swap.dataset.questSwap));
  const friends = event.target.closest("[data-board-friends]");
  if (friends && friends.dataset.boardFriends === "needs") openAppTab("porch", "needs");   // porch.js
  else if (friends) openAppTab("friends", "list");                                        // friends.js
  if (deliver || swap) refreshPhone();
  // (a click on a face opens the talk window: neighbors.js)
}

// The City Hall's board opens the app (city-map.js)
function openQuestBoard() {
  openAppTab("quests", "board");   // phone.js: the Board tab (not First steps)
}

// The app icon's badge: requests you can deliver right now,
// + a daily gift or event goals waiting in the Events tab (seasons.js)
function updateQuestBadge() {
  const icon = document.querySelector('.app-icon[data-app="quests"] .badge');
  if (!icon) return;
  const n = boardWaiting() + eventsWaiting() + firstStepsReady();   // first-steps.js: rewards to claim
  icon.textContent = n;
  icon.hidden = n === 0;
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep the board's numbers sane.
function setupQuests() {
  const q = state.quests;
  const okList = (list, check) => Array.isArray(list) && list.length === 3 && list.every(check);
  const valid = Number.isInteger(q.day)
    && okList(q.done, (d) => typeof d === "boolean")
    && okList(q.variants, (v) => Number.isInteger(v) && v >= 0 && v <= RULES.quests.swapsPerDay)
    && Number.isInteger(q.swaps) && q.swaps >= 0 && q.swaps <= RULES.quests.swapsPerDay
    && q.variants.reduce((sum, v) => sum + v, 0) === q.swaps   // every swap was really counted
    && typeof q.bonus === "boolean";
  if (!valid) state.quests = { day: null };
  checkQuestDay();
}

// Dev panel cheat
function devNewBoard() {
  questDayShift++;
  checkQuestDay();
  showMessage("Dev: a new quest board.");
  if (openAppId === "quests") refreshPhone();
}
