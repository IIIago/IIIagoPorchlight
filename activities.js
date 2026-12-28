// =========================================================
// ACTIVITIES (timed actions: work now; study, craft... later)
//
// Only ONE activity runs at a time. It's saved in state.activity:
//   { type: "work", hours: 2, startedAt: <time>, endsAt: <time> }
//   { type: "study", trait: "cooking", hours: 1, startedAt: ..., endsAt: ... }
//   { type: "gather", trait: "recycling", hours: 2, startedAt: ..., endsAt: ... }
//   { type: "craft", recipe: "chair", hours: 1, startedAt: ..., endsAt: ... }
//   { type: "help", recipe: "arcade", from: "n2", tip: 70, ... }   (help-jobs.js: at a neighbor's)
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
  if (getTrait(traitId).career && !careerOpen(traitId)) return;   // careers.js: its building isn't open yet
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

// How many REAL seconds an activity of "hours" game hours takes for you now
// (faster while you're new: RULES.beginnerSpeed). Every timer on screen uses this too.
function activitySeconds(hours) {
  return (hours * RULES.secondsPerGameHour) / getBeginnerSpeed(playerLevel());   // unlocks.js: your level
}

// A small tag that says things are faster for now ("" when they aren't)
function beginnerSpeedTag() {
  const speed = getBeginnerSpeed(playerLevel());
  return speed > 1 ? `<p class="small beginner-tag">🌱 Beginner speed: everything is ${speed}× faster until level ${RULES.beginnerSpeed.find((s) => playerLevel() <= s.upToLevel).upToLevel + 1}!</p>` : "";
}

// Shared by every activity: set the times, save, send the character.
function startActivity(activity) {
  if (state.activity) return;   // already busy: one activity at a time

  const now = Date.now();   // milliseconds since 1970: the usual way to store time
  activity.startedAt = now;
  activity.health = state.health.status;   // health.js: the state when you START counts for the reward
  const dishes = activeDishIds();            // food.js: the dish you ate helps what you START now
  if (dishes.length) activity.food = dishes;
  // Faster while you're new; trips are faster with the bus stop upgrade (street.js)
  let seconds = activity.type === "gather" ? tripSeconds(activity.hours) : activitySeconds(activity.hours);
  if (activity.type === "craft") seconds *= 1 - foodEffect(activity, "craftSpeed");   // food.js: a Garden salad
  if (activity.type === "gather") seconds *= 1 - foodEffect(activity, "tripSpeed"); // food.js: a Strawberry cake
  activity.endsAt = now + seconds * 1000;
  // The tutorial's first craft and lesson are quick, its first trip has its own short time (tutorial.js)
  const cap = tutorialTimeCap(activity);
  if (cap) activity.endsAt = Math.min(activity.endsAt, now + cap * 1000);
  if (tutorialFirstTrip() && activity.type === "gather") {
    activity.endsAt = now + RULES.tutorial.firstTrip.seconds * 1000;   // 30 seconds...
    activity.firstTrip = true;                                          // ...with a big trip's haul (minigame.js)
  }

  state.activity = activity;
  saveState();
  if (activity.type === "gather") playSound("whoosh");   // sound.js: off you go
  devLog("Started " + activity.type + " (" + activity.hours + "h) " + (activity.trait || activity.recipe || ""));
  const kind = activity.type === "gather" ? "trip" : activity.type;   // metrics.js: what players choose to do
  track("start:" + kind);
  if (activity.trait) track("start:" + kind + ":" + activity.trait);
  track("hours:" + kind, activity.hours);
  rest();   // character.js: goes to the computer, or outside when gathering
  if (typeof maybeAskPush === "function") maybeAskPush((activity.endsAt - now) / 1000);   // push.js: asked once, at a long one
  setTimeout(() => offerMinigame(activity));   // minigame.js: the game first (after the phone closed and you walked there)
}

// Called every second by main.js: is the current activity done?
function checkActivity() {
  if (minigamePlaying()) return;   // minigame.js: playing? The trip waits until you're done
  if (state.activity && Date.now() >= state.activity.endsAt) {
    if (minigameOpen()) closeMinigame();   // you never pressed Start: the window must not hold the trip back
    finishActivity();
  }
}

// STOP the current activity (the ✖ on the activity card). Playtest 2: people clicked a long
// trip by accident and were stuck. Work, study and trips pay the share already done;
// crafting gives everything back; helping or building for the street gives nothing.
// Both buttons say what they DO (2026-12-23: with "Come back" / "Keep going", people tapped "back" to close
// the question, and the trip was cancelled). type: [question, stop it, don't stop]
const STOP_TEXTS = {
  work:   ["Stop working?",      "Stop working",  "Continue working"],
  study:  ["Stop studying?",     "Stop studying", "Continue studying"],
  gather: ["End this trip now?", "End the trip",  "Continue the trip"],
  craft:  ["Stop crafting?",     "Stop crafting", "Continue crafting"],
  help:   ["Stop helping?",      "Stop helping",  "Continue helping"],
  street: ["Stop building?",     "Stop building", "Continue building"],
};
const STOP_DONE = { craft: "You stopped crafting: everything you paid is back.", help: "You stopped helping.", street: "You stopped building." };
async function stopActivity() {
  const activity = state.activity;
  if (!activity) return;
  if (tutorialActive()) return showMessage("Let's finish this step of the tutorial first!");   // tutorial.js
  if (minigamePlaying()) return;   // minigame.js: finish the game first
  if (minigameOpen()) closeMinigame();   // (only its first page: not playing yet)
  const share = activityPayShare(activity);
  const percent = Math.round(share * 100);
  const rules = RULES.stopActivity;
  const what = rules.paysShare.includes(activity.type)
    ? "You'll get " + percent + "% of the reward" + (activity.cut ? ". The time you skipped only counts if you finish." : " (the part you did).")
    : rules.refunds.includes(activity.type) ? "You'll get back everything you paid. Nothing is built."
    : "You won't get anything for it.";
  const [question, yes, no] = STOP_TEXTS[activity.type];
  if (!(await askPlayer(question + " " + what, { yes, no, danger: true }))) return;
  if (state.activity !== activity) return;   // (it ended by itself while you were reading)

  if (rules.paysShare.includes(activity.type)) {
    activity.share = share;
    finishActivity();   // the normal ending, with only "share" of the reward
    return;
  }
  if (rules.refunds.includes(activity.type)) {
    const paid = activity.paid || {};
    for (const thing in paid) {
      if (thing === "gold") addGold(paid[thing]);
      else addResource(thing, paid[thing]);
    }
    if (activity.usedBlueprint) state.blueprintCopies[activity.recipe] = blueprintCopies(activity.recipe) + 1;   // blueprints.js
  }
  if (activity.type === "street" && activity.shared) shareBuildEnd(false);   // shared-street.js: someone else can build it
  if (activity.type === "help") giveJobBack(activity);   // friend-helpers.js: a friend's job is open again
  state.activity = null;
  if (currentScene === "job" || currentScene === "park") enterScene("yard");   // walk home
  notify("⏹ " + STOP_DONE[activity.type]);   // notifications.js (also saves)
  updateHud();
  rest();   // character.js: free again
}

// Gives the reward and frees the character.
// It builds two things: a one-line message (kept in the Notifications app)
// and a report popup with everything you got (notifications.js).
function finishActivity() {
  const activity = state.activity;
  const before = ownedSnapshot();         // notifications.js: to see what went up
  tripBlueprintsFound = [];               // blueprints.js fills it during the trip
  const report = { title: "", notes: [] };
  let message = "";

  // Stopped early (stopActivity below)? Only the share you did: 0.4 = 40%
  const share = Number.isFinite(activity.share) ? activity.share : 1;
  const early = share < 1;
  const kind = activity.type === "gather" ? "trip" : activity.type;    // metrics.js
  track((early ? "stopped:" : "done:") + kind);
  if (activityGame(activity)) track(activity.minigame ? "minigame:played" : "minigame:skipped");   // minigame.js
  if (activity.minigame) track("minigame:played:" + activityGame(activity));
  if (early) report.notes.push({ text: "⏹ You stopped early: you got " + Math.round(share * 100) + "% of it." });

  // XP with the dish you ate (food.js: a Harvest pie gives more), and the beginner bonus (unlocks.js)
  // and for a Teacher, trips and crafting teach more (careers.js)
  const practice = ["gather", "craft"].includes(activity.type) ? 1 + careerEffect("practice") : 1;
  const withFood = (xp) => Math.round(xp * share * practice * (1 + foodEffect(activity, "xp")) * getBeginnerXp(playerLevel()));

  // Level up? Adds a note to the report and text to the message.
  const levelUp = (traitId, levelsGained) => {
    if (levelsGained <= 0) return;
    const text = "🎉 Level up! " + getTrait(traitId).name + " is now level " + getLevel(state.traits[traitId]) + ".";
    report.notes.push({ text });
    message += " " + text;
  };

  if (activity.type === "work") {
    const gold = applyHealth(Math.round(myWorkReward(activity.hours) * share * (1 + foodEffect(activity, "gold"))), "gold");   // health.js, food.js (an Apple pie)
    addGold(gold);
    report.title = "💼 Work done!";
    message = "💼 Work done! +" + gold + " gold.";
    const xp = withFood(jobXp(activity.hours));   // careers.js: you learn on the job
    if (xp) {
      report.xp = { amount: xp, trait: getTrait(myCareer()).name };
      message += " +" + xp + " " + getTrait(myCareer()).name + " XP.";
      levelUp(myCareer(), addTraitXp(myCareer(), xp));
    }
  }

  if (activity.type === "study") {
    const xp = withFood(applyHealth(myStudyXp(activity.hours), "xp"));
    const trait = getTrait(activity.trait);
    report.title = "📚 Study done!";
    report.xp = { amount: xp, trait: trait.name };
    message = "📚 " + trait.name + " +" + xp + " XP.";
    levelUp(activity.trait, addTraitXp(activity.trait, xp));
  }

  if (activity.type === "gather") {
    const trait = getTrait(activity.trait);
    const haul = tripHaul(activity);            // minigame.js: your health + the mini-game bonus
    for (const resource in haul) haul[resource] = Math.round(haul[resource] * share);
    const xp = withFood(applyHealth(getGatherXp(activity.hours), "xp"));
    for (const resource in haul) addResource(resource, haul[resource]);
    report.title = trait.icon + " Back from " + thePlace(activity.trait);   // blueprints.js
    report.xp = { amount: xp, trait: trait.name };
    message = trait.icon + " Back home with " + haulText(haul) + "! +" + xp + " " + trait.name + " XP.";
    levelUp(activity.trait, addTraitXp(activity.trait, xp));
    const help = finishMinigame(activity);      // minigame.js: did you play? (a perfect run = a gift)
    if (help) { report.notes.push({ text: help.text }); message += " " + help.text; }
    if (!early) {   // the surprises need the whole trip
      message += rollTripFinds(activity.trait, haulHours(activity), walkBonus(activity, "blueprintChance"), 1 + foodEffect(activity, "luck"));   // blueprints.js
      message += rollRareFind(activity, report);   // collection.js: maybe a rare find for your collection
      message += eventTripTokens(activity, report);   // seasons.js: holiday tokens (only during an event)
      const pet = petById(activity.pet);
      const petText = finishPetWalk(activity);    // trip-events.js: the pet's help and +1 walk
      if (pet) report.notes.push({ picture: `<img class="report-pet" src="${petImage(pet)}" alt="">`, text: petText.trim() });
      message += petText;
      message += maybeStartTripEvent(activity);   // trip-events.js: maybe a little story
    }
  }

  if (activity.type === "craft") {
    const recipe = RULES.crafting.recipes[activity.recipe];
    const place = placeFurniture(activity.recipe);   // crafting.js: this room, or another place if it's full
    const where = place === currentRoomId ? "It's in your room." : placedElsewhereText(place);
    report.title = recipe.icon + " " + recipe.name + " crafted!";
    report.notes.push({ picture: furnitureThumb(activity.recipe), text: where });
    message = recipe.icon + " " + recipe.name + " crafted! " + where;
    if (recipe.trait && recipe.xp > 0) {
      const xp = withFood(applyHealth(recipe.xp, "xp"));
      report.xp = { amount: xp, trait: getTrait(recipe.trait).name };
      message += " +" + xp + " " + getTrait(recipe.trait).name + " XP.";
      levelUp(recipe.trait, addTraitXp(recipe.trait, xp));
    }
  }

  if (activity.type === "street") {
    message = finishStageBuild(activity, report, levelUp);   // street.js: a stage of a street project
  }

  if (activity.type === "help") {
    message = finishHelpJob(activity, report, levelUp);   // help-jobs.js: tip, XP, a thank-you
  }

  const foodNote = foodReportNote(activity);   // food.js: what the dish you ate did
  if (foodNote) report.notes.push({ text: foodNote });

  // A blueprint found on this trip? Show its furniture.
  for (const found of tripBlueprintsFound) {
    const name = RULES.crafting.recipes[found.recipeId].name;
    report.notes.push({ picture: furnitureThumb(found.recipeId), text: "📘 " + (found.isNew ? "New blueprint: " : "Blueprint: ") + name + "! You can craft one (you have " + blueprintCopies(found.recipeId) + ")." });
  }

  // Chance rolls for the health state (health.js), AFTER the reward,
  // so a new state only affects the NEXT activities.
  const healthNews = rollHealth(activity);
  if (healthNews) {
    report.notes.push({ text: healthNews });
    message += " " + healthNews;
  }

  if (!early) noteDaily(activity.type === "gather" ? "trip" : activity.type);   // daily.js: "Go on a trip", "Craft..."

  state.activity = null;
  if (currentScene === "job") enterScene("yard");   // help-jobs.js: the job is done, walk home
  if (currentScene === "tour" && activity.type === "help") drawRoom();   // (at a friend's: you're still visiting)
  notify(message);                     // notifications.js: the line + the app (also saves)
  devLog("Activity finished: " + message);
  report.gains = gainsSince(before);
  // New furniture: straight to edit mode (crafting.js placeTick). An open phone would block it,
  // so close it, unless you're typing something in it (players' feedback 2026-12-15).
  const typing = document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName);
  if (activity.type === "craft" && !typing) {
    closePhoneIfOpen();     // help-jobs.js
    if (currentScene === "yard" && !editingLayout) enterScene("room");   // it's in your room: go in
  }
  showReport(report);                  // notifications.js: the popup
  updateHud();
  rest();   // character.js: free again (comes back inside after gathering)
}

// Seconds left in the current activity (0 if none).
function secondsLeft() {
  if (!state.activity) return 0;
  return Math.max(0, Math.ceil((state.activity.endsAt - Date.now()) / 1000));
}

// How far along the activity is, from 0 to 100 (%): the BAR. It compares the time left with the FULL time:
// 12 hours with 6 left = 50%, and it doesn't matter if you waited or clicked. (Before 2026-12-28 it only
// counted the time you waited, so clicks that took off 80% didn't move it.)
function activityProgress() {
  const full = fullActivityMs(state.activity);   // speedup.js: the time without any speed up
  if (!(full > 0)) return 100;
  return Math.max(0, Math.min(100, (1 - (state.activity.endsAt - Date.now()) / full) * 100));
}

// The part of the reward you get if you stop NOW, from 0 to 1. NOT the same as the bar: skipped time doesn't
// count here. If it did, 80% of clicks and "Stop" would pay 80% at once, again and again, without waiting.
function activityPayShare(activity) {
  return Math.min(1, Math.max(0, (Date.now() - activity.startedAt) / (activity.endsAt - activity.startedAt)));
}

// What you're busy with, in words, with the time left: "on a trip (0:40 left)".
// (playtest 2026-12-12: "one activity at a time is never explained": every "busy" message says it now)
const ACTIVITY_WORDS = { work: "working", study: "studying", gather: "on a trip", craft: "crafting",
  help: "helping a neighbor", street: "building for the street" };
function activityLabel(activity) {
  const left = Math.max(0, Math.ceil((activity.endsAt - Date.now()) / 1000));
  return (ACTIVITY_WORDS[activity.type] || "busy") + " (" + formatTime(left) + " left)";
}

// ONE way to say how long something takes, in REAL time (playtest 2026-12-12: "2h shift · 0:02",
// "Full in 2:00 · holds 12 game hours" mixed game hours and clock times). 20 -> "20 sec",
// 150 -> "2 min", 5400 -> "1h 30m", 7200 -> "2h". gameHoursText(2) = how long 2 game hours really take.
function durationText(seconds) {
  seconds = Math.max(0, Math.round(seconds));
  if (seconds < 60) return seconds + " sec";
  if (seconds < 3600) return Math.round(seconds / 60) + " min";
  const minutes = Math.round(seconds / 60), h = Math.floor(minutes / 60), m = minutes % 60;   // (round first: never "2h 60m")
  return m ? h + "h " + m + "m" : h + "h";
}
function gameHoursText(hours) {
  return durationText(hours * RULES.secondsPerGameHour);
}

// Turns seconds into a clock-like text: 75 -> "1:15", 3725 -> "1:02:05"
function formatTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const two = (n) => String(n).padStart(2, "0");   // 5 -> "05"
  return h > 0 ? h + ":" + two(m) + ":" + two(s) : m + ":" + two(s);
}

// Shows a short hint at the top for a few seconds ("Busy! Wait for the timer.").
// Things worth keeping use notify() instead (notifications.js).
let messageTimer = null;
function showMessage(text) {
  const toast = document.getElementById("info");
  toast.textContent = text;   // textContent: names stay text
  toast.classList.add("show");
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => toast.classList.remove("show"), 2500 + String(text).length * 40);   // longer text = more time
}

// What a trip brings back for YOU: your trait level, and your
// health state's effect on resources (health.js).
//   getHealthyHaul("recycling", 2) -> { metal: 6, parts: 4 }
function getHealthyHaul(traitId, hours) {
  const haul = getGatherHaul(traitId, getLevel(state.traits[traitId]), hours);   // game-rules.js
  const season = 1 + seasonBonus(traitId);   // seasons.js: +25% at the season's place
  for (const resource in haul) haul[resource] = applyHealth(Math.round(haul[resource] * season), "resources");
  return haul;
}

// A haul as text: { metal: 6, parts: 4 } -> "6 metal + 4 parts"
function haulText(haul) {
  return Object.entries(haul).map(([resource, amount]) => amount + " " + resource).join(" + ");
}
