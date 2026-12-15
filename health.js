// =========================================================
// HEALTH
// The character is always in ONE health state (saved in state.health):
//   { status: "sick", until: <time when it ends> }
// Healthy has no end ("until" is null).
//
// When an activity ends, we make CHANCE ROLLS (game-rules.js: risks).
// A roll = Math.random() gives a number from 0 to 1. If it's below
// the chance (e.g. 0.25 for 25%), it happens.
// Every roll is written in the dev log with its odds, to spot bugs.
//
// SECURITY NOTE: the browser makes the rolls, so a cheater could
// force good results. Later the SERVER will roll.
// =========================================================

// The current state's info, e.g. getHealth().name -> "Sick"
function getHealth() {
  return RULES.health.states[state.health.status];
}

// Sick, exhausted or injured: medicine can help (market.js)
function isFeelingBad() {
  return Object.values(RULES.pharmacy).some((medicine) => medicine.cures === state.health.status);
}

// The state that counts for an activity's reward: the one you had when it STARTED (F7).
// Before, a 12h trip could "skip" a 4h state, and a state that began when you came back
// spoiled a trip it had nothing to do with. Not doing anything? Your state now.
function rewardHealth() {
  const started = state.activity && state.activity.health;
  return started && Object.hasOwn(RULES.health.states, started) ? RULES.health.states[started] : getHealth();
}

// Changes a reward by the health state's effect (see rewardHealth).
//   applyHealth(100, "xp") while Sick (xp 0.8) -> 80
// It also adds your home's SET bonuses (home.js), e.g. the Home office: +10% work pay.
function applyHealth(amount, kind) {
  const effect = (rewardHealth().effects[kind] || 1) * homeEffect(kind);
  return effect !== 1 ? Math.round(amount * effect) : amount;
}

// Describes a state's effects as text, e.g. "-10% gold, -20% XP"
function healthEffectsText(status) {
  const effects = RULES.health.states[status].effects;
  const parts = [];
  for (const kind in effects) {
    const percent = Math.round((effects[kind] - 1) * 100);   // 0.8 -> -20
    parts.push((percent > 0 ? "+" : "") + percent + "% " + (kind === "xp" ? "XP" : kind));
  }
  return parts.join(", ") || "no effects";
}

// Puts the character in a health state, for as long as the rules say.
function setHealth(status) {
  const info = RULES.health.states[status];
  state.health = {
    status: status,
    until: info.hours > 0 ? Date.now() + info.hours * RULES.secondsPerGameHour * 1000 : null,
  };
  saveState();
  updateHealthLook();
  updateHud();
  devLog("Health: " + info.icon + " " + info.name);
}

// Called every second by main.js: has the state run out?
function checkHealth() {
  if (state.health.until && Date.now() >= state.health.until) {
    setHealth("healthy");
    notify("🙂 You feel healthy again!");
  }
}

// The chance rolls after an activity. Returns a message, or "" if nothing happened.
function rollHealth(activity) {
  // No surprises during the first-day tutorial (2026-12-12, real time): a Sick roll lasts
  // 3 REAL hours now, and it would cut the lesson's XP so Tailoring missed level 1 (stuck tutorial)
  if (tutorialActive()) return "";   // tutorial.js
  const risks = RULES.health.risks;
  let rolls = [];
  let traitId = activity.trait;   // the trait used lowers the bad risks

  if (activity.type === "gather") {
    rolls = risks.gather[activity.trait];
  } else {
    rolls = risks[activity.type] || [];
    if (activity.type === "craft") traitId = RULES.crafting.recipes[activity.recipe].trait;
  }
  const level = traitId ? getLevel(state.traits[traitId]) : 0;

  for (const [status, baseChance] of rolls) {
    // No bad surprises before you can buy medicine (the Market, level 4): players' feedback 2026-12-15
    if (status !== "motivated" && !isUnlocked("market")) continue;   // unlocks.js
    // You only get Motivated when you're Healthy (it can't cure Sick)
    if (status === "motivated" && state.health.status !== "healthy") continue;

    // Street lamps (street.js): fewer bad surprises on trips
    const safer = (activity.type === "gather" && status !== "motivated" ? 1 - streetEffect("safeTrips") : 1)
      * (status !== "motivated" ? 1 - foodEffect(activity, "safe") : 1);   // food.js: a Scrapper's sandwich
    const chance = getRiskChance(status, baseChance, level) * safer;
    const roll = Math.random();
    const happened = roll < chance;
    devLog("🎲 " + status + ": rolled " + roll.toFixed(2) + " vs " + (chance * 100).toFixed(1) + "% → " + (happened ? "YES" : "no"));

    if (happened) {
      setHealth(status);
      const info = getHealth();
      return info.icon + " You're " + info.name + "! (" + healthEffectsText(status) + ")";
    }
  }
  return "";
}

// The character's pixel art reads state.health every frame and draws
// the green face, bandage... (sprites-character.js). We still mark the
// element with data-health="sick", handy to inspect with F12.
function updateHealthLook() {
  character.el.dataset.health = state.health.status;
}
