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
  return playerLevel() >= unlock.level || state.unlocked.includes(id);
}

// Is a style / look locked? (RULES.roomStyles, RULES.lockedLooks: a "need")
// Returns "" when you can use it, or what it needs: "Level 5", "Collection 20%", "Cook 5 dishes".
function whyLocked(need) {
  if (!need || (DEV_MODE && state.devUnlockAll)) return "";
  if (need.level && playerLevel() < need.level) return "Level " + need.level;
  if (need.collection && collectionProgress().percent < need.collection) return "Collection " + need.collection + "%";   // collection.js
  if (need.cooked && dishesCooked() < need.cooked) return "Cook " + need.cooked + " dishes";                              // food.js
  if (need.welcome && welcomeDaysClaimed() < need.welcome) return "Welcome week, day " + need.welcome;                // welcome-week.js
  return "";
}

// The next thing you'll unlock (or null when everything is open)
function nextUnlock() {
  return RULES.unlocks.find((unlock) => !isUnlocked(unlock.id)) || null;
}

// "🔒 Market opens at level 3": for buttons you click too early
function lockedText(id) {
  const unlock = getUnlock(id);
  return "🔒 " + unlock.name + " opens at level " + unlock.level + ". Play to earn XP!";
}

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
  saveState();
}

// ---------------------------------------------------------
// Level up! (main.js checks every second)
// ---------------------------------------------------------
function checkPlayerLevel() {
  const level = playerLevel();
  if (level <= state.levelSeen) return;
  // One popup at a time: wait until the trip report or a trip story is closed
  if (!document.getElementById("report-popup").hidden || !document.getElementById("event-popup").hidden) return;

  const opened = RULES.unlocks.filter((unlock) => unlock.level <= level && !state.unlocked.includes(unlock.id));
  const speedBefore = getBeginnerSpeed(state.levelSeen);   // game-rules.js: beginner speed (×10, ×5...)
  state.levelSeen = level;
  for (const unlock of opened) {
    state.unlocked.push(unlock.id);
    if (!/^(pet\d|merchant)$/.test(unlock.id)) state.newUnlocks.push(unlock.id);   // a pet slot or the merchant has no app to tag "NEW"
  }
  saveState();
  if (opened.some((unlock) => unlock.id === "social")) sendWelcome();   // messages.js: a neighbor says hi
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
  if (next) notes.push({ text: "Next: " + next.name + " at level " + next.level + "." });
  showReport({ title: "⭐ Level " + level + "!", gains: [], notes, sound: "levelup" });
  notify("⭐ You reached level " + level + "!" + (opened.length ? " New: " + opened.map((u) => u.name).join(", ") + "." : ""));
  devLog("Player level " + level + (opened.length ? ", opened " + opened.map((u) => u.id).join(", ") : ""));
}

// Shows or hides the buttons outside the phone, and redraws the phone's home screen
function applyUnlocks() {
  const show = (element, open) => { if (element) element.style.display = open ? "" : "none"; };
  show(document.getElementById("map-button"), isUnlocked("social"));
  show(document.getElementById("chat"), isUnlocked("social"));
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
    <div class="level-bar" title="Your player level: all your XP added up">
      <div class="level-row"><b>⭐ Level ${level}</b> <span class="small">${xp} / ${to} XP</span></div>
      <div class="level-track"><div class="level-fill" style="width: ${percent}%"></div></div>
      ${next ? `<span class="small">Next: ${pixelIcon(next.icon)} ${next.name} at level ${next.level}</span>` : ""}
    </div>`;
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
  if (typeof state.devUnlockAll !== "boolean") state.devUnlockAll = false;
  saveState();
}
