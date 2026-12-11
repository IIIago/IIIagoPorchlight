// =========================================================
// ACTIVITIES (timed actions: work now; study, craft... later)
//
// Only ONE activity runs at a time. It's saved in state.activity:
//   { type: "work", hours: 2, startedAt: <time>, endsAt: <time> }
//   { type: "study", trait: "cooking", hours: 1, startedAt: ..., endsAt: ... }
//   { type: "gather", trait: "recycling", hours: 2, startedAt: ..., endsAt: ... }
//   { type: "craft", recipe: "chair", hours: 1, startedAt: ..., endsAt: ... }
// or null when the character is free.
//
// We save WHEN it ends (a timestamp), not "seconds left".
// That way the timer keeps going even if you close the page:
// when you come back, we just compare the end time with the clock.
//
// SECURITY NOTE: right now the browser decides when a timer ends
// and how much it pays, so a player could edit endsAt or change
// their computer's clock. Later the SERVER will keep the start
// time and decide the reward.
// =========================================================

// Starts a work shift of "hours" game hours.
function startWork(hours) {
  // Only accept the shift lengths from the rules. The server will do
  // this same check later, because the browser can't be trusted.
  if (!RULES.work.shifts.includes(hours)) return;
  startActivity({ type: "work", hours: hours });
}

// Starts studying one trait for "hours" game hours.
function startStudy(traitId, hours) {
  if (!getTrait(traitId)) return;                       // only real traits
  if (isGatheringTrait(traitId)) return;                // those are trained outside
  if (!RULES.study.sessions.includes(hours)) return;    // only allowed lengths
  startActivity({ type: "study", trait: traitId, hours: hours });
}

// Goes out into the city to gather with a gathering trait, e.g. startGather("recycling", 2).
// petId: a pet that comes along on the walk (trip-events.js), or nothing.
function startGather(traitId, hours, petId) {
  if (!isGatheringTrait(traitId)) return;   // only gathering traits
  if (!getTrip(hours)) return;              // only allowed trip lengths
  const activity = { type: "gather", trait: traitId, hours: hours };
  const pet = validWalkPet(petId);          // trip-events.js: a real pet, not a fish
  if (pet) activity.pet = pet;
  startActivity(activity);
}

// Shared by every activity: set the times, save, send the character.
function startActivity(activity) {
  if (state.activity) return;   // already busy: one activity at a time

  const now = Date.now();   // milliseconds since 1970: the usual way to store time
  activity.startedAt = now;
  activity.endsAt = now + activity.hours * RULES.secondsPerGameHour * 1000;

  state.activity = activity;
  saveState();
  devLog("Started " + activity.type + " (" + activity.hours + "h) " + (activity.trait || activity.recipe || ""));
  rest();   // character.js: goes to the computer, or outside when gathering
}

// Called every second by main.js: is the current activity done?
function checkActivity() {
  if (state.activity && Date.now() >= state.activity.endsAt) {
    finishActivity();
  }
}

// Gives the reward and frees the character.
function finishActivity() {
  const activity = state.activity;

  if (activity.type === "work") {
    const gold = applyHealth(getWorkReward(activity.hours, state.profession), "gold");   // health.js
    addGold(gold);
    showMessage("💼 Work done! +" + gold + " gold");
    devLog("Work finished: +" + gold + " gold");
  }

  if (activity.type === "study") {
    const xp = applyHealth(getStudyXp(activity.hours), "xp");
    const levelsGained = addTraitXp(activity.trait, xp);
    const level = getLevel(state.traits[activity.trait]);

    let message = "📚 " + getTrait(activity.trait).name + " +" + xp + " XP";
    if (levelsGained > 0) message += ". 🎉 Level up! Now level " + level;
    showMessage(message);
    devLog("Study finished: " + message);
  }

  if (activity.type === "gather") {
    const trait = getTrait(activity.trait);
    const haul = getHealthyHaul(activity.trait, activity.hours);
    const xp = applyHealth(getGatherXp(activity.hours), "xp");
    for (const resource in haul) addResource(resource, haul[resource]);
    const levelsGained = addTraitXp(activity.trait, xp);

    let message = trait.icon + " Back home with " + haulText(haul) + "! +" + xp + " " + trait.name + " XP";
    if (levelsGained > 0) message += ". 🎉 Level up! Now level " + getLevel(state.traits[activity.trait]);
    message += "." + rollTripFinds(activity.trait, activity.hours, walkBonus(activity, "blueprintChance"));   // blueprints.js
    message += finishPetWalk(activity);         // trip-events.js: the pet's help and +1 walk
    message += maybeStartTripEvent(activity);   // trip-events.js: maybe a little story
    showMessage(message);
    devLog("Gather finished: " + message);
  }

  if (activity.type === "craft") {
    const recipe = RULES.crafting.recipes[activity.recipe];
    placeFurniture(activity.recipe);   // crafting.js
    let message = recipe.icon + " " + recipe.name + " crafted! It's in your room.";
    if (recipe.trait && recipe.xp > 0) {
      const xp = applyHealth(recipe.xp, "xp");
      const levelsGained = addTraitXp(recipe.trait, xp);
      message += " +" + xp + " " + getTrait(recipe.trait).name + " XP";
      if (levelsGained > 0) message += ". 🎉 Level up!";
    }
    showMessage(message);
    devLog("Craft finished: " + message);
  }

  // Chance rolls for the health state (health.js), AFTER the reward,
  // so a new state only affects the NEXT activities.
  const healthNews = rollHealth(activity);
  if (healthNews) addToMessage(healthNews);

  state.activity = null;
  saveState();
  updateHud();
  rest();   // character.js: free again (comes back inside after gathering)
}

// Seconds left in the current activity (0 if none).
function secondsLeft() {
  if (!state.activity) return 0;
  return Math.max(0, Math.ceil((state.activity.endsAt - Date.now()) / 1000));
}

// How far along the activity is, from 0 to 100 (%).
function activityProgress() {
  const { startedAt, endsAt } = state.activity;   // shortcut to read two fields
  return Math.min(100, ((Date.now() - startedAt) / (endsAt - startedAt)) * 100);
}

// Turns seconds into a clock-like text: 75 -> "1:15", 3725 -> "1:02:05"
function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const two = (n) => String(n).padStart(2, "0");   // 5 -> "05"
  return h > 0 ? h + ":" + two(m) + ":" + two(s) : m + ":" + two(s);
}

// Adds more text to the message that's already showing.
function addToMessage(text) {
  document.getElementById("info").textContent += " " + text;
}

// Shows a short message under the room.
function showMessage(text) {
  document.getElementById("info").textContent = text;
}

// What a trip brings back for YOU: your trait level, and your
// health state's effect on resources (health.js).
//   getHealthyHaul("recycling", 2) -> { metal: 6, parts: 4 }
function getHealthyHaul(traitId, hours) {
  const haul = getGatherHaul(traitId, getLevel(state.traits[traitId]), hours);   // game-rules.js
  for (const resource in haul) haul[resource] = applyHealth(haul[resource], "resources");
  return haul;
}

// A haul as text: { metal: 6, parts: 4 } -> "6 metal + 4 parts"
function haulText(haul) {
  return Object.entries(haul).map(([resource, amount]) => amount + " " + resource).join(" + ");
}
