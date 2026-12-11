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
  const everyMs = (rules.seconds * 1000) / faster;
  const now = Date.now();

  const fallen = Math.floor((now - place.lastLeaf) / everyMs);
  if (fallen <= 0) return false;
  place.lastLeaf += fallen * everyMs;

  const room = rules.max - place.leaves.length;            // how many still fit
  for (let i = 0; i < Math.min(fallen, room); i++) {
    place.leaves.push({
      id: "leaf-" + now + "-" + i + "-" + Math.floor(Math.random() * 1000),
      x: Math.round(randomBetween(30, 600)),               // somewhere on the lawn
      y: Math.round(randomBetween(246, 314)),
      kind: Math.floor(Math.random() * LEAF_COLORS.length),
    });
  }
  if (place.leaves.length >= rules.max) place.lastLeaf = now;   // full: start counting again
  saveState();
  return room > 0;
}

// The house whose yard is on screen ("me", a neighbor's id) or null
function shownYardId() {
  if (currentScene === "yard") return "me";
  if (currentScene === "visit") return visitingId;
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
    el.style.left = worldX(leaf.x);
    el.style.top = worldY(leaf.y);
    el.addEventListener("click", () => cleanLeaf(houseId, leaf.id, el));
    roomEl.appendChild(el);
  }
}

// Cleans one leaf and maybe gives a reward.
function cleanLeaf(houseId, leafId, el) {
  if (editingLayout) return;
  const place = leafPlace(houseId);
  const index = place.leaves.findIndex((leaf) => leaf.id === leafId);
  if (index === -1) return;                                // already cleaned
  place.leaves.splice(index, 1);

  // Roll each possible reward: [thing, amount, chance]
  const table = houseId === "me" ? RULES.leaves.reward.own : RULES.leaves.reward.neighbor;
  const got = [];
  for (const [thing, amount, chance] of table) {
    if (Math.random() >= chance) continue;
    if (thing === "gold") addGold(amount);
    else addResource(thing, amount);
    got.push("+" + amount + " " + thing);
  }
  saveState();
  updateHud();
  showMessage(got.length ? "Cleaned! " + got.join(", ") : "Cleaned!");

  // The leaf flies away (style.css), then disappears
  el.classList.add("swept");
  setTimeout(() => el.remove(), 400);
  drawScenePanel();          // "the yard is clean" (neighborhood.js)
}

// Every second (main.js): leaves fall in every yard. Redraw the ones on screen.
function tickLeaves() {
  const changed = [];
  for (const house of ["me", ...NEIGHBORS.map((n) => n.id)]) {
    if (growLeaves(house)) changed.push(house);
  }
  const shown = shownYardId();
  if (shown && changed.includes(shown)) drawLeaves(document.getElementById("room"));
  if (changed.length) refreshNeighborhood();
}
