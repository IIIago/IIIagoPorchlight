// =========================================================
// FALLEN LEAVES
// Leaves fall on the lawns over time (faster when it's windy).
// Click a leaf to clean it up:
//   - in your yard: sometimes a little herbs or wood
//   - in a NEIGHBOR's yard: a better reward, because you're helping!
// Later, friends will clean YOUR yard too, and each yard will be on the server.
//
// SECURITY NOTE: today the browser decides where leaves fall and pays the
// reward, so a cheater could click forever by editing the game. The server
// will keep the real leaves and only pay for leaves that really exist.
// =========================================================

// Where a house's leaves are saved: { leaves: [...], lastLeaf: time }
//   "me" -> your yard (state.yard)
//   a neighbor's id -> state.neighborhood.yards[id] (made the first time)
function leafPlace(houseId) {
  if (houseId === "me") return state.yard;
  const yards = state.neighborhood.yards;
  if (!Object.hasOwn(yards, houseId)) yards[houseId] = { leaves: [], lastLeaf: Date.now() };
  return yards[houseId];
}

// Drops the leaves that fell since the last time we checked (even while
// the game was closed), up to the maximum. Returns true if any fell.
function growLeaves(houseId) {
  const place = leafPlace(houseId);
  const rules = RULES.leaves;
  const faster = currentWeather() === "windy" ? rules.windyFaster : 1;
  const everyMs = (rules.hours * RULES.secondsPerGameHour * 1000) / faster;   // GAME hours (F7)
  const now = Date.now();

  const fallen = Math.floor((now - place.lastLeaf) / everyMs);
  if (fallen <= 0) return false;
  place.lastLeaf += fallen * everyMs;

  const room = rules.max - place.leaves.length;            // how many still fit
  for (let i = 0; i < Math.min(fallen, room); i++) place.leaves.push(newLeaf(i));
  if (place.leaves.length >= rules.max) place.lastLeaf = now;   // full: start counting again
  saveState();
  return room > 0;
}

// One fallen leaf, somewhere on the lawn (fromX, toX: a narrower strip, e.g. the middle)
function newLeaf(i, fromX = 30, toX = 600) {
  // Never on the bus stop (the way out of the yard, scenes.js): a leaf there hid it in the
  // phone tutorial, and the tap swept the leaf instead (pre-launch check). A leaf is 10 wide.
  toX = Math.min(toX, BUS_STOP.x - 14);
  return {
    id: "leaf-" + Date.now() + "-" + i + "-" + Math.floor(Math.random() * 1000),
    x: Math.round(randomBetween(fromX, toX)),
    y: Math.round(randomBetween(246, 314)),
    kind: Math.floor(Math.random() * LEAF_COLORS.length),
  };
}

// At least "count" leaves in a yard (Ana's tour: her yard needs you!). They land in the
// middle of the lawn, away from the buttons and the chat at the screen's corners.
function fillLeaves(houseId, count) {
  const place = leafPlace(houseId);
  for (let i = place.leaves.length; i < Math.min(count, RULES.leaves.max); i++) place.leaves.push(newLeaf(i, 160, 460));
  saveState();
}

// The house whose yard is on screen ("me", a neighbor's id) or null
function shownYardId() {
  if (currentScene === "yard") return "me";
  if (currentScene === "visit") return isGuestNeighbor(visitingId) ? null : visitingId;   // street-visit.js
  return null;
}

// Draws the leaves of the yard on screen. room.js calls this.
function drawLeaves(roomEl) {
  roomEl.querySelectorAll(".leaf").forEach((el) => el.remove());
  const houseId = shownYardId();
  if (!houseId) return;

  for (const leaf of leafPlace(houseId).leaves) {
    const el = document.createElement("img");
    el.className = "scene-extra leaf";
    el.src = leafPicture(leaf.kind);
    el.title = "Clean up";
    el.dataset.leaf = leaf.id;   // (Ana's arrow points at one leaf: tutorial.js)
    el.style.left = worldX(leaf.x);
    el.style.top = worldY(leaf.y);
    el.addEventListener("click", () => cleanLeaf(houseId, leaf.id, el));
    roomEl.appendChild(el);
  }
}

// ---------------------------------------------------------
// A LEAF ALWAYS WINS THE CLICK (playtest 2c, critical: the tour got stuck).
// A picture's box is bigger than what you see: a mailbox's transparent corner can sit on top of
// a leaf you can SEE, and your click went to the mailbox. Now a click anywhere on a visible
// leaf's spot in the scene sweeps that leaf, whatever is on top of it.
// ---------------------------------------------------------

// The leaf under a point on the screen (a few pixels of slack), or null
function leafUnder(x, y) {
  if (!shownYardId() || editingLayout || !Number.isFinite(x)) return null;
  for (const el of document.querySelectorAll("#room .leaf:not(.swept)")) {
    const box = el.getBoundingClientRect();
    if (x >= box.left - 4 && x <= box.right + 4 && y >= box.top - 4 && y <= box.bottom + 4) return el;
  }
  return null;
}

// Where an event happened (a touch has its point in "touches")
function eventPoint(event) {
  const touch = event.touches && event.touches[0];
  return touch ? { x: touch.clientX, y: touch.clientY } : { x: event.clientX, y: event.clientY };
}

// "capture" on window: we see the click before the thing on top of the leaf does.
// Real buttons (and windows) keep their clicks: only things inside the scene are skipped.
window.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element) || target.closest(".leaf, button") || !target.closest("#room")) return;
  const { x, y } = eventPoint(event);
  const leaf = leafUnder(x, y);
  if (!leaf) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  leaf.click();   // the leaf's own click: cleanLeaf
}, true);

// How many neighbors' leaves paid a reward today (a new count every game day: quests.js's day)
function leafHelpToday() {
  const day = getQuestDay(Date.now());
  if (!state.leafHelp || state.leafHelp.day !== day || !Number.isInteger(state.leafHelp.count)) state.leafHelp = { day, count: 0 };   // (a save can be edited)
  return state.leafHelp.count;
}

// Cleans one leaf and maybe gives a reward.
function cleanLeaf(houseId, leafId, el) {
  if (editingLayout) return;
  const place = leafPlace(houseId);
  const index = place.leaves.findIndex((leaf) => leaf.id === leafId);
  if (index === -1) return;                                // already cleaned
  track(houseId === "me" ? "leaf:mine" : "leaf:neighbor");   // metrics.js
  const leaf = place.leaves[index];
  place.leaves.splice(index, 1);
  playSound("rustle");   // sound.js
  noteDaily("leaf");     // daily.js

  // Roll each possible reward: [thing, amount, chance]
  // Neighbors' leaves only pay RULES.leaves.dailyHelp times a day (F7): after that, it's just kind.
  const helping = houseId !== "me";
  const paid = !helping || leafHelpToday() < RULES.leaves.dailyHelp;
  if (helping && paid) state.leafHelp.count++;
  if (helping) noteLeafSwept();   // first-steps.js: the "sweep a neighbor's leaves" goal
  const table = !paid ? [] : helping ? RULES.leaves.reward.neighbor : RULES.leaves.reward.own;
  const got = [];   // what you got, e.g. [["flowers", 2], ["wood", 1]]
  for (const [thing, amount, chance] of table) {
    if (Math.random() >= chance) continue;
    if (thing === "gold") addGold(amount);
    else addResource(thing, amount);
    got.push([thing, amount]);
  }
  // Helping a neighbor gives hearts too (ranking.js). Your own yard doesn't.
  if (helping && paid) {
    addFriendship(RULES.friendship.leaf);
    got.push(["heart", RULES.friendship.leaf]);
  }
  if (helping && !paid && leafHelpToday() === RULES.leaves.dailyHelp) {
    state.leafHelp.count++;   // say it only once a day
    notify("🍂 You helped a lot today! Neighbors' leaves give rewards again tomorrow.");
  }
  saveState();
  updateHud();
  // (no notification for every leaf: the playtest got 20 "Cleaned!" lines in a row.
  //  The little "+2 🌸" floating over the leaf is enough.)
  showFloatingReward(leaf.x, leaf.y, got);

  // The leaf flies away (style.css), then disappears
  el.classList.add("swept");
  setTimeout(() => el.remove(), 400);
  drawScenePanel();          // "the yard is clean" (neighborhood.js)
}

// A little "+2 [flower] +1 [heart]" that floats up from where you clicked, then fades.
// got = [["flowers", 2], ["heart", 1]]. Nothing? It says "clean!".
function showFloatingReward(x, y, got) {
  const el = document.createElement("div");
  el.className = "scene-extra float-reward";
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.innerHTML = got.length
    ? got.map(([thing, n]) => `<span>+${n}${pixelIcon(thing)}</span>`).join("")
    : "<span>clean!</span>";
  document.getElementById("room").appendChild(el);
  setTimeout(() => el.remove(), 1400);   // the animation (style.css) lasts 1.4 s
}

// Every second (main.js): leaves fall in the yards of your neighborhood, the
// neighborhood on the map, and the yard you're visiting. Redraw the ones on screen.
// (Other neighborhoods catch up when you look at them: growLeaves counts the time.)
function tickLeaves() {
  const ids = new Set(housesIn(MY_NEIGHBORHOOD).map((h) => h.id));
  if (currentScene === "neighborhood" && !guestStreet) housesIn(currentNeighborhood).forEach((h) => ids.add(h.id));
  if (visitingId) ids.add(visitingId);
  const changed = [];
  for (const house of ids) {
    if (growLeaves(house)) changed.push(house);
  }
  const shown = shownYardId();
  if (shown && changed.includes(shown)) drawLeaves(document.getElementById("room"));
  if (changed.length) refreshNeighborhood();
}
