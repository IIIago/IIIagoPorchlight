// =========================================================
// THE LEVELS PAGE (2026-12-18): tap the level bar (phone home screen
// or Me › Profile) to see every level and what it opens. A goal to
// look forward to: "the next pet is at level 11, let's get there!"
//
// Nothing here is typed by hand: the page is built from the rules
// (game-rules.js), so a new unlock with a "level" shows up by itself:
//   RULES.unlocks          -> new parts of the game, pet slots
//   RULES.house.rooms      -> rooms you can build
//   RULES.roomStyles       -> wallpapers, floors, windows, curtains (need.level)
//   RULES.lockedLooks      -> hats and tops (need.level)
// =========================================================

// Every level that opens something: [{ level, items: [{ icon, name, text }] }], in level order
function levelSteps() {
  const steps = new Map();
  const add = (level, item) => {
    if (!steps.has(level)) steps.set(level, []);
    steps.get(level).push(item);
  };
  for (const unlock of RULES.unlocks) {
    add(unlock.level, { icon: pixelIcon(unlock.icon), name: unlock.name, text: unlock.text, soon: isWaiting(unlock.id) });
  }
  for (const room of Object.values(RULES.house.rooms)) {
    if (room.level > 1) add(room.level, { icon: room.icon, name: room.name, text: "A new room you can build: My Home › House." });
  }
  // Room styles and looks: one line per level ("Room styles: Brick, Carpet")
  const styles = {}, looks = {};
  for (const options of Object.values(RULES.roomStyles)) {
    for (const option of Object.values(options)) {
      if (option.need && option.need.level) (styles[option.need.level] ||= []).push(option.name);
    }
  }
  for (const [field, list] of Object.entries(RULES.lockedLooks)) {
    for (const [id, need] of Object.entries(list)) {
      if (need.level) (looks[need.level] ||= []).push(LOOK_OPTIONS[field][id]);   // appearance.js
    }
  }
  for (const [level, names] of Object.entries(styles)) add(Number(level), { icon: "🎨", name: "Room styles", text: names.join(", ") });
  for (const [level, names] of Object.entries(looks)) add(Number(level), { icon: "👕", name: "New looks", text: names.join(", ") });
  return [...steps.entries()].sort((a, b) => a[0] - b[0]).map(([level, items]) => ({ level, items }));
}

// The page (Me app › Profile, appSection "levels")
function drawLevelsPage() {
  const level = playerLevel();
  const xp = getPlayerXp(state.traits);
  const toNext = getPlayerLevelXp(level + 1) - xp;
  const steps = levelSteps();
  const next = steps.find((step) => step.level > level);
  const rows = steps.map((step) => {
    const mood = step.level <= level ? "done" : step === next ? "next" : "soon";
    const items = step.items.map((item) => `
      <li><span class="level-item-icon">${item.icon}</span>
        <span><b>${item.name}</b>${item.soon ? ` <span class="new-tag">Opens soon</span>` : ""}<br><span class="small">${item.text}</span></span></li>`).join("");
    return `
      <div class="level-step ${mood}" ${mood === "next" ? "data-next-level" : ""}>
        <div class="level-badge">${mood === "done" ? "✓" : step.level}</div>
        <div class="level-body">
          <div class="level-title"><b>Level ${step.level}</b>${mood === "next" ? ` <span class="new-tag">Next</span>` : ""}</div>
          <ul>${items}</ul>
        </div>
      </div>`;
  }).join("");
  return `
    <div class="levels-page">
      <button class="craft-button" data-levels-back>← Profile</button>
      ${drawLevelBar()}
      <p class="small">${toNext} XP to level ${level + 1}. Every trip, study, craft and dish gives XP.</p>
      ${rows}
      <p class="small levels-more">🌱 More is coming as Porchlight grows! Furniture opens with your skill levels: see Craft.</p>
    </div>`;
}

// Clicks: the level bar opens the page, "← Profile" closes it.
// (phone.js calls this from its one click listener)
function levelsClick(event) {
  if (event.target.closest(".level-bar") && appSection !== "levels") {
    openAppTab("looks", "profile", "levels");   // phone.js
    playSound("open");
    // Show the next level near the top, so the goal is the first thing you see
    requestAnimationFrame(() => {
      const next = document.querySelector("[data-next-level]");
      if (next) next.scrollIntoView({ block: "center" });
    });
    return true;
  }
  if (event.target.closest("[data-levels-back]")) {
    appSection = null;
    refreshPhone();
    return true;
  }
  return false;
}
