// =========================================================
// PLAYER LEVEL AND GRADUAL UNLOCKS (decided 2026-12-11)
// A new player sees only the basics: the room, trips, crafting,
// work and My Home. Every player level opens something new
// (RULES.unlocks in game-rules.js), with a "Level up!" popup.
// Fewer buttons at the start = easier to learn, and every level
// is a little surprise (successful cozy games all do this).
//
// The level is CALCULATED from your trait XP (never saved), so
// the two can't disagree. What we save:
//   state.unlocked   -> unlocks already opened (they stay open,
//                       even if your XP ever goes down)
//   state.levelSeen  -> the highest level we celebrated already
//   state.newUnlocks -> opened but not tried yet ("NEW" tag)
//   state.lastUnlock -> { id, at }: the last thing that opened, and when
//
// ONE NEW THING AT A TIME (2026-12-19): a level EARNS things, but they
// wait in line and open one by one, with a small toast: the next one comes
// when you've looked at the last one and had some minutes to enjoy it
// (RULES.unlockPace). Nothing to save for the line itself: it's simply
// "earned by level, but not in state.unlocked yet".
// A fast player can't outrun the line: what is "maxLevelsLate" levels late opens right away (isOverdue).
//
// SECURITY NOTE: the save can be edited, so a cheater can open
// everything. That's harmless here: unlocks only HIDE things.
// Later the server decides the level and what's open.
// =========================================================

// Your player level right now
function playerLevel() {
  return getPlayerLevel(getPlayerXp(state.traits));   // game-rules.js
}

// Is this part of the game open? Ids that aren't in RULES.unlocks are always open.
function isUnlocked(id) {
  const unlock = getUnlock(id);
  if (!unlock) return true;
  if (DEV_MODE && state.devUnlockAll) return true;            // dev panel: "Unlock everything"
  if (id === "pets" && state.pets.length > 0) return true;    // a trip story gave you a pet early
  return state.unlocked.includes(id) || (!!unlock.atOnce && isEarned(unlock)) || isOverdue(unlock);   // the others wait in line (below)
}

// Is your level high enough? (It may still be waiting in line)
const isEarned = (unlock) => playerLevel() >= unlock.level;
// It waited long enough: your level is well past it, so it's open whatever else is going on
const isOverdue = (unlock) => playerLevel() >= Math.max(RULES.unlockPace.lateFrom, unlock.level + RULES.unlockPace.maxLevelsLate);
// Earned, and opening soon
const isWaiting = (id) => !isUnlocked(id) && isEarned(getUnlock(id));

// Is a style / look locked? (RULES.roomStyles, RULES.lockedLooks: a "need")
// Returns "" when you can use it, or what it needs: "Level 5", "Collection 20%", "Cook 5 dishes".
function whyLocked(need) {
  if (!need || (DEV_MODE && state.devUnlockAll)) return "";
  if (need.level && playerLevel() < need.level) return "Level " + need.level;
  if (need.collection && collectionProgress().percent < need.collection) return "Collection " + need.collection + "%";   // collection.js
  if (need.cooking && getLevel(state.traits.cooking) < need.cooking) return "Cooking level " + need.cooking;             // cook dishes (food.js) or study
  if (need.welcome && welcomeDaysClaimed() < need.welcome) return "Welcome week, day " + need.welcome;                // welcome-week.js
  if (need.house && houseLevel() < need.house) return "A " + houseLevelName(need.house) + " (" + need.house + " rooms)";   // house.js
  return "";
}

// The next thing you'll unlock (or null when everything is open)
function nextUnlock() {
  return RULES.unlocks.find((unlock) => !isUnlocked(unlock.id)) || null;
}

// "🔒 Market opens at level 3": for buttons you click too early
function lockedText(id) {
  const unlock = getUnlock(id);
  if (isWaiting(id)) return "🔒 " + unlock.name + " opens in a little while. One new thing at a time!";
  return "🔒 " + unlock.name + " opens at level " + unlock.level + ". Play to earn XP!";
}

// The same, short, for small buttons: "🔒 Level 3"
const lockedShort = (id) => (isWaiting(id) ? "🔒 Opens soon" : "🔒 Level " + getUnlock(id).level);
// "Next: Market at level 4" (the level popup, the level bar)
const nextText = (unlock) => "Next: " + unlock.name + (isWaiting(unlock.id) ? ", in a little while" : " at level " + unlock.level);

// Says it's locked: the toast + a soft "bonk" (sound.js)
function showLocked(id) {
  showMessage(lockedText(id));
  playSound("locked");
}

// Does this thing still have its "NEW" tag? Opening it removes the tag.
function isNewUnlock(id) {
  return state.newUnlocks.includes(id);
}
function markUnlockSeen(id) {
  if (!isNewUnlock(id)) return;
  state.newUnlocks = state.newUnlocks.filter((other) => other !== id);
  track("tried:" + id);   // metrics.js: how many players look at each new thing?
  saveState();
}

// ---------------------------------------------------------
// Level up! (main.js checks every second)
// ---------------------------------------------------------
function checkPlayerLevel() {
  // ONE level at a time (playtest 2026-12-12: a trip jumped level 2 -> 4 and one popup opened 6 things).
  // Jumped two levels? Level 3's popup first; level 4's comes when you close it.
  const level = Math.min(playerLevel(), state.levelSeen + 1);
  if (level <= state.levelSeen) return openNextInLine();
  if (editingLayout) return;   // not over the room while you place things: right after ✓ (layout.js)
  // One popup at a time: wait until the trip report or a trip story is closed
  if (!document.getElementById("report-popup").hidden || !document.getElementById("event-popup").hidden) return;

  // What opens now: the things that don't wait, or else the first in line (if it's time)
  const earned = RULES.unlocks.filter((unlock) => unlock.level <= level && !state.unlocked.includes(unlock.id));
  let opened = earned.filter((unlock) => unlock.atOnce);
  if (!opened.length && readyForNext()) opened = earned.slice(0, 1);
  const speedBefore = getBeginnerSpeed(state.levelSeen);   // game-rules.js: beginner speed (×10, ×5...)
  state.levelSeen = level;
  opened.forEach(openUnlock);
  saveState();
  applyUnlocks();

  // The popup (notifications.js): what opened, and what's next
  const notes = opened.map((unlock) => ({ picture: pixelIcon(unlock.icon, "big"), text: "New: " + unlock.name + "! " + unlock.text }));
  // Beginner speed going down: say it kindly, so slower timers feel like growing up, not a punishment
  const speedNow = getBeginnerSpeed(level);
  if (speedNow < speedBefore) {
    notes.push({ text: speedNow > 1
      ? "🌱 Beginner speed is now ×" + speedNow + ": things take a bit longer as you grow."
      : "🌳 You're all settled in! Beginner speed is over: from now on, timers are normal." });
  }
  const next = nextUnlock();
  if (next) notes.push({ text: nextText(next) + "." });
  showReport({ title: "⭐ Level " + level + "!", gains: [], notes, sound: "levelup" });
  notify("⭐ You reached level " + level + "!" + (opened.length ? " New: " + opened.map((u) => u.name).join(", ") + "." : ""));
  devLog("Player level " + level + (opened.length ? ", opened " + opened.map((u) => u.id).join(", ") : ""));
}

// Opens one thing: saved, tagged "NEW", counted
function openUnlock(unlock) {
  state.unlocked.push(unlock.id);
  const tag = newTagOf(unlock.id);
  if (tag && !state.newUnlocks.includes(tag)) state.newUnlocks.push(tag);
  state.lastUnlock = { id: unlock.id, at: Date.now() };
  track("unlock:" + unlock.id);   // metrics.js
}
// Which thing gets the "NEW" tag: a pet slot tags the Pets app (room for one more!), the merchant has no app
const newTagOf = (id) => (/^pet\d$/.test(id) ? "pets" : id === "merchant" ? null : id);

// Is it time for the next new thing? (RULES.unlockPace)
function readyForNext() {
  const { id, at } = state.lastUnlock, minutes = (Date.now() - at) / 60000;
  const waits = id && !getUnlock(id).atOnce && isNewUnlock(newTagOf(id));   // you didn't look at the last one yet
  return minutes >= (waits ? RULES.unlockPace.waitMinutes : RULES.unlockPace.restMinutes);
}

// Every second: the first in line opens, quietly (a small toast; tap it to go there). Ana tells the rest.
function openNextInLine() {
  const line = RULES.unlocks.filter((unlock) => unlock.level <= state.levelSeen && !state.unlocked.includes(unlock.id));
  const next = line.find((unlock) => unlock.atOnce) || line[0];   // (atOnce: a save where it was still waiting)
  if (!next || editingLayout || tutorialActive()) return;
  if (!next.atOnce && !isOverdue(next) && (!readyForNext() || state.tutorial.tip)) return;   // not while Ana talks (but what's late doesn't wait for her)
  openUnlock(next);
  saveState();
  applyUnlocks();
  notify("🎉 New: " + next.name + "! " + next.text);
  smallToasts.push({ icon: next.icon, text: "New: " + next.name + "!", open: wayToUnlock(next.id) });   // street-social.js
  devLog("Opened " + next.id + " (one new thing at a time)");
}

// What a tap on the toast does: open that app or tab (null = nothing to open)
function wayToUnlock(id) {
  if (id === "garden" || id === "stand") return goToGarden;   // garden.js (the farm stand is there)
  if (id === "house") return () => openAppTab("myhome", null, "House");
  const own = PHONE_APPS.find((app) => app.unlock === newTagOf(id));   // phone.js: a whole app...
  if (own) return () => openAppTab(own.id, own.tabs ? own.tabs[0].id : null);
  for (const app of PHONE_APPS) {                                      // ...or one tab of an app
    const tab = (app.tabs || []).find((t) => t.unlock === id);
    if (tab) return () => openAppTab(app.id, tab.id);
  }
  return null;
}

// Shows or hides the buttons outside the phone, and redraws the phone's home screen
function applyUnlocks() {
  const show = (element, open) => { if (element) element.style.display = open ? "" : "none"; };
  show(document.getElementById("city-button"), isUnlocked("city"));
  updateFaceButton();   // hud.js: the level number on your face
  if (!document.getElementById("phone").hidden && openAppId === null) drawAppPages();
}

// ---------------------------------------------------------
// The level bar (phone home screen and Profile)
// ---------------------------------------------------------
// "⭐ Level 2  [=====     ]  140 / 300 XP" and the next unlock
function drawLevelBar() {
  const xp = getPlayerXp(state.traits);
  const level = playerLevel();
  const from = getPlayerLevelXp(level), to = getPlayerLevelXp(level + 1);
  const percent = Math.min(100, Math.round(((xp - from) / (to - from)) * 100));
  const next = nextUnlock();
  return `
    <div class="level-bar">
      <div class="level-row"><b>⭐ Level ${level}</b> <span class="small">${xp} / ${to} XP</span></div>
      <div class="level-track"><div class="level-fill" style="width: ${percent}%"></div></div>
      <div class="level-row">${next ? `<span class="small">${pixelIcon(next.icon)} <span>${nextText(next)}</span></span>` : "<span></span>"}
        <span class="small level-all">All levels ›</span></div>
    </div>`;   // tap it: levels-page.js
}

// ---------------------------------------------------------
// Setup (main.js calls this right after loading the save, because other
// setups already ask isUnlocked(). main.js calls applyUnlocks() at the end.)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real unlock ids, once each.
function setupUnlocks() {
  const real = (list) => (Array.isArray(list) ? list : []).filter((id, i, all) => getUnlock(id) && all.indexOf(id) === i);
  state.unlocked = real(state.unlocked);
  state.newUnlocks = real(state.newUnlocks);
  // An old save (made before levels existed): don't celebrate every level at once
  if (!Number.isInteger(state.levelSeen)) {
    state.levelSeen = playerLevel();
    for (const unlock of RULES.unlocks) {
      if (unlock.level <= state.levelSeen && !state.unlocked.includes(unlock.id)) state.unlocked.push(unlock.id);
    }
  }
  // A save from before "one new thing at a time": whatever was open stays open. (late: true = it never had it)
  const last = state.lastUnlock;
  if (!last || typeof last !== "object" || !Number.isFinite(last.at)) {
    for (const unlock of RULES.unlocks) {
      if (unlock.level <= state.levelSeen && !unlock.late && !state.unlocked.includes(unlock.id)) state.unlocked.push(unlock.id);
    }
    state.lastUnlock = { id: null, at: 0 };
  } else {
    state.lastUnlock = { id: getUnlock(last.id) ? last.id : null, at: Math.min(last.at, Date.now()) };
  }
  // You already have a back garden? Then its gate is open. (An older game, still open on another device, didn't
  // know the garden and could save the game without it: the farm vanished, for you and for your friends)
  if (isObject(state.garden) && isEarned(getUnlock("garden")) && !state.unlocked.includes("garden")) state.unlocked.push("garden");   // isObject: real-neighbors.js
  if (typeof state.devUnlockAll !== "boolean") state.devUnlockAll = false;
  saveState();
}

// ---------------------------------------------------------
// NEW LOOKS AND ROOM STYLES (2026-12-12): every time something opens,
// a "NEW" tag shows the way to it (the Appearance app, its tab and part,
// the Edit button for room styles, the Craft app for new furniture).
// Things that open with a "need" (RULES.lockedLooks, RULES.roomStyles) or a
// skill level (furniture recipes) are checked every second.
//   state.openedLooks -> keys already open: "hat:partyHat", "style:wall:brick", "recipe:carpet"
//   state.newLooks    -> open but not looked at yet ("NEW")
// ---------------------------------------------------------

// Every thing that opens later: [{ key, open(), name, where }]
function needThings() {
  const list = [];
  for (const [field, looks] of Object.entries(RULES.lockedLooks)) {
    for (const [id, need] of Object.entries(looks)) {
      list.push({ key: field + ":" + id, open: () => !whyLocked(need), name: LOOK_OPTIONS[field][id], where: "Appearance" });   // appearance.js
    }
  }
  for (const field of Object.keys(ROOM_STYLE_FIELDS)) {   // room-styles.js
    for (const [id, style] of Object.entries(RULES.roomStyles[field])) {
      if (style.need) list.push({ key: "style:" + field + ":" + id, open: () => !whyLocked(style.need), name: style.name, where: "Edit layout ✏️" });
    }
  }
  // The outside of your house (house-look.js) and yard decorations for bigger houses
  for (const [field, styles] of Object.entries(RULES.houseStyles)) {
    for (const [id, style] of Object.entries(styles)) {
      if (style.need) list.push({ key: "house:" + field + ":" + id, open: () => !whyLocked(style.need), name: style.name + (field === "roof" ? " roof" : " walls"), where: "Edit layout ✏️ in your yard" });
    }
  }
  for (const [part, paints] of Object.entries(RULES.house.paints)) {   // house-look.js: paint colors
    for (const paint of paints) {
      list.push({ key: "paint:" + part + ":" + paint.color, open: () => !whyLocked({ house: paint.house }), name: "a new " + part + " color", where: "Edit layout ✏️ in your yard" });
    }
  }
  for (const [id, decor] of Object.entries(RULES.decorations.items)) {
    if (decor.need) list.push({ key: "decor:" + id, open: () => !whyLocked(decor.need), name: decor.name, where: "Craft › Yard" });
  }
  // Furniture that needs a skill level (crafting.js): open when your level is high enough
  for (const [id, recipe] of Object.entries(RULES.crafting.recipes)) {
    if (recipe.trait && recipe.level > 0) {
      list.push({ key: "recipe:" + id, open: () => getLevel(state.traits[recipe.trait]) >= recipe.level && (!recipe.harvest || isUnlocked("garden")), name: recipe.name, where: "Craft" });
    }
  }
  return list;
}

function isNewLook(key) {
  return state.newLooks.includes(key);
}
// Shown on screen: the "NEW" goes away when you LEAVE this page (so it doesn't
// vanish while you read it). phone.js calls flushSeen() when the page changes.
const seenThisPage = new Set();
function seeLater(key) {
  if (isNewLook(key)) seenThisPage.add(key);
}
function flushSeen() {
  if (!seenThisPage.size) return;
  state.newLooks = state.newLooks.filter((key) => !seenThisPage.has(key));
  seenThisPage.clear();
  saveState();
  updateNewDots();
}

// Any NEW key starting with this ("hat:", "style:")?
function hasNewLook(prefix) {
  return state.newLooks.some((key) => key.startsWith(prefix));
}

// main.js calls this every second: did something just open?
function checkNewLooks() {
  if (DEV_MODE && state.devUnlockAll) return;   // "Unlock everything" would tag it all
  const opened = needThings().filter((thing) => !state.openedLooks.includes(thing.key) && thing.open());
  if (!opened.length) return;
  // Many looks or styles at once (an update brings new ones, a big level up): one message for all
  const isLook = (thing) => thing.where === "Appearance", isRecipe = (thing) => thing.key.startsWith("recipe:");
  const looks = opened.filter(isLook), styles = opened.filter((thing) => !isLook(thing) && !isRecipe(thing));
  if (looks.length > 2) notify("✨ " + looks.length + " new looks to wear! Find them in the Me app, in Looks.");
  if (styles.length > 2) notify("✨ " + styles.length + " new styles for your home! Tap Edit layout ✏️ to see them.");
  const together = [looks, styles].filter((group) => group.length > 2).flat();
  for (const thing of opened) {
    state.openedLooks.push(thing.key);
    state.newLooks.push(thing.key);
    if (!isRecipe(thing) && !together.includes(thing)) notify("✨ New: " + thing.name + "! Find it in " + thing.where + ".");
  }
  // New furniture comes in groups (a skill level opens several): one message for all
  const recipes = opened.filter((thing) => thing.key.startsWith("recipe:"));
  if (recipes.length) notify("✨ New furniture to craft: " + recipes.map((thing) => thing.name).join(", ") + "!");
  saveState();
  updateNewDots();
  if (!document.getElementById("phone").hidden && openAppId === null) drawAppPages();
}

// The little "NEW" dot on the Edit button (new room styles)
function updateNewDots() {
  const button = document.getElementById("edit-button");
  let dot = button.querySelector(".new-dot");
  if (!dot) {
    dot = document.createElement("span");
    dot.className = "new-dot";
    dot.textContent = "NEW";
    button.appendChild(dot);
  }
  // Only what THIS edit mode can show: room styles inside, walls, roof and paint in the yard
  // (before 2026-12-23 the dot stayed lit in the room for a new roof, and you found nothing new there)
  dot.hidden = currentScene === "yard" ? !hasNewLook("house:") && !hasNewLook("paint:") : !hasNewLook("style:");
}

// Setup (main.js, after setupUnlocks). SECURITY: only real keys, once each.
// An older save: what's already open counts as seen (no flood of NEW tags).
function setupNewLooks() {
  const real = needThings().map((thing) => thing.key);
  const clean = (list) => (Array.isArray(list) ? list : []).filter((key, i, all) => real.includes(key) && all.indexOf(key) === i);
  if (!Array.isArray(state.openedLooks)) {
    state.openedLooks = needThings().filter((thing) => thing.open()).map((thing) => thing.key);
  }
  state.openedLooks = clean(state.openedLooks);
  state.newLooks = clean(state.newLooks);
  saveState();
  updateNewDots();
}
