// =========================================================
// TUTORIAL: your first 10 minutes (fun pass F2, 2026-12-11)
// Your next-door neighbor shows you around, one small step at a time:
//   hello -> go out (door, bus stop) -> first trip -> first craft (a poster)
//   -> comfort -> My Home (the crate) -> Quests -> bye (+50 gold)
// A speech bubble (bottom right) says what to do, and a pulsing ring
// shows WHERE to click. Most steps finish by themselves when you do
// the thing; some have a "Next" button. "Skip" ends it any time.
// The first trip and the first craft are extra quick (RULES.tutorial).
//
// Saved: state.tutorial = { step: "craft" } ("done" = finished or skipped).
// SECURITY NOTE: the gift and the reward are given in the browser, once,
// when the step changes. Later the server keeps the tutorial step.
// =========================================================

// Your guide: the first neighbor on your street (neighborhood.js), always the same
const tutorialGuide = () => PLAYERS[0];

// Where to click to go out: the room's door, then the yard's bus stop
function goOutTarget() {
  if (!document.getElementById("popup").hidden) return tripTarget();
  if (currentScene === "room") return '.hotspot[title="Go to the yard"]';
  if (currentScene === "yard") return '.hotspot[title="Go out into the city"]';
  return "#view-button";   // somewhere else: back home first
}

// Inside the "Go out" window: the Thrift market, then the 2h trip
function tripTarget() {
  if (document.getElementById("popup").hidden) return goOutTarget();
  return gatherTraitId ? '[data-trip="2"]' : '[data-gather="thrifting"]';   // outside.js
}

// The way to an app: the phone button, the app's icon, or "back" first
function appTarget(appId) {
  if (document.getElementById("phone").hidden) return "#phone-button";
  if (openAppId === null) return `[data-app="${appId}"]`;
  if (openAppId !== appId) return "[data-back]";
  return null;
}

// The way to the poster's Craft button: phone, Craft, Room tab, its section, the button
function craftTarget() {
  const toApp = appTarget("craft");
  if (toApp) return toApp;
  const section = RULES.crafting.recipes.poster.section;
  if (appTabs.craft !== "room") return '[data-app-tab="room"]';
  if (appSection === null) return `[data-section="${section}"]`;
  if (appSection !== section) return "[data-back]";
  return '[data-craft="poster"]';
}

const reportsClosed = () => document.getElementById("report-popup").hidden && document.getElementById("event-popup").hidden;

// The steps, in order.
//   text   -> what the neighbor says (can change while you do it)
//   target -> what to click (a CSS selector), or nothing
//   done   -> true when you did it (then the next step starts)
//   next   -> a button instead (for steps that just explain)
//   enter  -> runs once when the step starts
//   skipIf -> true = skip this step (e.g. Quests not open yet)
const TUTORIAL_STEPS = [
  { id: "hello", next: "Let's go!",
    text: () => `Hi ${escapeHtml(state.name)}! I'm ${tutorialGuide().name}, I live next door. Welcome to ${neighborhoodName(MY_NEIGHBORHOOD)}! Let me show you around, it only takes a few minutes.` },
  { id: "door",
    text: () => currentScene === "yard"
      ? "Everything you make needs materials, and materials come from the city. Click the <b>bus stop</b> to go out."
      : "Everything you make needs materials, and materials come from the city. Click your <b>door</b> to step outside.",
    target: goOutTarget,
    done: () => !document.getElementById("popup").hidden || (state.activity && state.activity.type === "gather") },
  { id: "trip",
    text: () => gatherTraitId
      ? "Pick the <b>2h</b> trip. Your first one is extra quick!"
      : "The <b>Thrift market</b> has cloth, perfect for your first decoration. Pick it!",
    target: tripTarget,
    done: () => state.activity && state.activity.type === "gather" },
  { id: "away",
    text: () => canPlayMinigame()
      ? "Off you go! While you wait, click <b>Help out</b> and pick a quick game: playing well brings back more!"
      : "The card at the bottom shows the time left. Your home keeps working while you're out.",
    target: () => (canPlayMinigame() ? "#minigame-button" : "#activity-card"),
    done: () => !state.activity && reportsClosed() },
  { id: "craft",
    enter: () => {
      for (const [thing, amount] of Object.entries(RULES.tutorial.gift)) addResource(thing, amount);
      updateHud();
      notify("🎁 " + tutorialGuide().name + " gave you " + Object.entries(RULES.tutorial.gift).map(([t, n]) => n + " " + thingName(t)).join(", ") + ".");
    },
    text: () => "Welcome back! I put some cloth in your bag 🎁. Let's decorate: open your <b>phone</b>, then <b>Craft</b>, and make a <b>Band poster</b> (in <b>" + RULES.crafting.recipes.poster.section + "</b>).",
    target: craftTarget,
    done: () => state.activity && state.activity.type === "craft" },
  { id: "crafting",
    text: () => "Hear that hammer? Crafting takes a little while. Your first one is quick!",
    target: () => "#activity-card",
    done: () => !state.activity && reportsClosed() },
  { id: "comfort", next: "Got it",
    text: () => "Looks great! Every new piece of furniture adds <b>Comfort</b> (up here). More comfort = your home makes more while you're away.",
    target: () => "#comfort" },
  { id: "home",
    text: () => "Now open <b>My Home</b>. Your storage crate fills up even when you're offline: come back to empty it!",
    target: () => appTarget("myhome"),
    done: () => openAppId === "myhome" },
  { id: "quests", skipIf: () => !isUnlocked("quests"),
    text: () => "Neighbors need help too! Open <b>Quests</b>: deliver what they ask for gold and hearts.",
    target: () => appTarget("quests"),
    done: () => openAppId === "quests" },
  { id: "bye", next: "Thanks!",
    text: () => `That's it! Work at your <b>computer</b> for gold, go on trips, craft, and level up: every level opens something new. Here are ${RULES.tutorial.reward.gold} gold for your next piece. See you around!` },
];

function tutorialStep() {
  return TUTORIAL_STEPS.find((step) => step.id === state.tutorial.step) || null;
}

// Is the tutorial still running?
function tutorialActive() {
  return tutorialStep() !== null;
}

// The first trip and the first craft are quick (activities.js asks this):
// the most seconds the activity may take, or null = the normal time
function tutorialTimeCap(activity) {
  const step = state.tutorial.step;
  if ((step === "door" || step === "trip") && activity.type === "gather") return RULES.tutorial.maxSeconds;
  if (step === "craft" && activity.type === "craft") return RULES.tutorial.maxSeconds;
  return null;
}

// Goes to the step after this one (skipping the ones that don't apply)
function nextTutorialStep() {
  let i = TUTORIAL_STEPS.findIndex((step) => step.id === state.tutorial.step) + 1;
  while (i < TUTORIAL_STEPS.length && TUTORIAL_STEPS[i].skipIf && TUTORIAL_STEPS[i].skipIf()) i++;
  if (i >= TUTORIAL_STEPS.length) return endTutorial(true);
  state.tutorial.step = TUTORIAL_STEPS[i].id;
  saveState();
  devLog("Tutorial: " + state.tutorial.step);
  if (TUTORIAL_STEPS[i].enter) TUTORIAL_STEPS[i].enter();
  playVoice(tutorialGuide());   // neighbors.js: your neighbor "talks" in her own voice
  drawTutorial();
}

// The end: finished (with the reward) or skipped
function endTutorial(finished) {
  state.tutorial.step = "done";
  if (finished) {
    addGold(RULES.tutorial.reward.gold);
    updateHud();
    notify("🎉 Tutorial done! " + tutorialGuide().name + " gave you " + RULES.tutorial.reward.gold + " gold.");
  }
  saveState();
  devLog("Tutorial " + (finished ? "finished" : "skipped"));
  drawTutorial();
}

// ---------------------------------------------------------
// Drawing: the speech bubble and the ring
// ---------------------------------------------------------
function drawTutorial() {
  const box = document.getElementById("tutorial");
  const step = tutorialStep();
  // Hidden when it's over, and while a report or a story is open (one thing at a time)
  if (!step || !reportsClosed()) {
    box.hidden = true;
    placeTutorialRing(null);
    return;
  }
  const guide = tutorialGuide();
  const html = `
    <img class="tutorial-face" src="${getCharacterPicture("down", "stand", false, guide.look, "healthy")}" alt="">
    <div class="tutorial-talk">
      <b>${guide.name}</b>
      <p>${step.text()}</p>
      <div class="tutorial-buttons">
        <button class="tutorial-skip" data-tutorial-skip>Skip tutorial</button>
        ${step.next ? `<button class="craft-button" data-tutorial-next>${step.next}</button>` : ""}
      </div>
    </div>`;
  if (box.dataset.lastHtml !== html) {   // only redraw if something changed (clicks stay safe)
    box.innerHTML = html;
    box.dataset.lastHtml = html;
  }
  box.hidden = false;
  placeTutorialRing(step.target ? step.target() : null);
}

// Puts the pulsing ring around the thing to click (or hides it).
// When the thing changes, it's scrolled into view once (e.g. the poster
// far down the list). Only once: you can still scroll yourself.
let lastRingTarget = null;
function placeTutorialRing(selector) {
  const ring = document.getElementById("tutorial-ring");
  const target = selector ? document.querySelector(selector) : null;
  if (target && target !== lastRingTarget) target.scrollIntoView({ block: "nearest" });
  lastRingTarget = target;
  const box = target ? target.getBoundingClientRect() : null;
  if (!box || box.width === 0) {
    ring.hidden = true;
    return;
  }
  ring.hidden = false;
  ring.style.left = box.left - 6 + "px";
  ring.style.top = box.top - 6 + "px";
  ring.style.width = box.width + 12 + "px";
  ring.style.height = box.height + 12 + "px";
}

// 4 times a second: did you do the step? Where's the thing to click now?
function tutorialTick() {
  const step = tutorialStep();
  if (step && step.done && reportsClosed() && step.done()) return nextTutorialStep();
  drawTutorial();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited: an unknown step = done.
function setupTutorial() {
  if (!state.tutorial || typeof state.tutorial !== "object") {
    // A save from before the tutorial existed: players who already played skip it
    state.tutorial = { step: getPlayerXp(state.traits) > 0 ? "done" : "hello" };
  }
  if (!TUTORIAL_STEPS.some((step) => step.id === state.tutorial.step)) state.tutorial.step = "done";
  saveState();

  const box = document.createElement("div");
  box.id = "tutorial";
  box.hidden = true;
  document.body.appendChild(box);
  const ring = document.createElement("div");
  ring.id = "tutorial-ring";
  ring.hidden = true;
  document.body.appendChild(ring);

  box.addEventListener("click", (event) => {
    if (event.target.closest("[data-tutorial-next]")) nextTutorialStep();
    if (event.target.closest("[data-tutorial-skip]")) endTutorial(false);
  });
  setInterval(tutorialTick, 250);
  drawTutorial();
}
