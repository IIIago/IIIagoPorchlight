// =========================================================
// FIRST STEPS (2026-12-12)
// After the tutorial, a new player must always know what to do next.
// So: a short list of goals in Quests › First steps, each with a reward
// you claim with a button. They lead you through the game (trips, crafting,
// neighbors, skills, sets, the yard, cooking) during your first day or two.
// All done: a last reward, and the tab goes away.
// The goals and rewards are in game-rules.js (RULES.firstSteps).
//
// Saved: state.firstSteps = { claimed: ["places"], requests: 1, leaves: 3, told: ["places"], finished: false }
//   requests -> requests you finished (the Board resets every day, so we count them here)
//   told     -> goals we already said "done!" about (said only once)
//
// SECURITY NOTE: the progress is read from your save, and rewards are claimed once.
// Later the server checks the goals and gives the rewards.
// =========================================================

// How far you are with each goal (read from the game, not saved, so it can't disagree)
const FIRST_STEP_PROGRESS = {
  tour:      () => (tutorialTourDone() ? 1 : 0),                                  // tutorial.js: Ana's tour
  leaves:    () => state.firstSteps.leaves || 0,                                  // leaves.js counts them
  places:    () => Object.keys(RULES.gathering.places).filter((place) => state.traits[place] > 0).length,
  furniture: () => allRoomObjects().length,                                       // house.js: every room
  request:   () => state.firstSteps.requests,
  skill:     () => Math.max(...Object.values(state.traits).map((xp) => getLevel(xp))),
  set:       () => homeReport().sets.length,                                      // home.js
  yard:      () => yardDecorations().length,                                      // yard.js
  cook:      () => dishesCooked(),                                                // food.js
  level:     () => playerLevel(),                                                 // unlocks.js
};

// One goal's progress, never more than its target
function firstStepProgress(goal) {
  return Math.min(FIRST_STEP_PROGRESS[goal.id](), goal.target);
}

// Is this goal done (and not claimed yet)?
function firstStepReady(goal) {
  return !state.firstSteps.claimed.includes(goal.id) && isUnlocked(goal.unlock) && firstStepProgress(goal) >= goal.target;
}

// How many rewards are waiting (the red badges)
function firstStepsReady() {
  return state.firstSteps.finished ? 0 : RULES.firstSteps.goals.filter(firstStepReady).length;
}

// The tab hides when everything is done (phone.js asks this)
function firstStepsFinished() {
  return state.firstSteps.finished;
}

// leaves.js calls this when you sweep a leaf in a NEIGHBOR's yard
function noteLeafSwept() {
  state.firstSteps.leaves++;
}

// quests.js calls this when you finish a request
function noteRequestDone() {
  noteNeighborHelped();   // weekly-goal.js: helping a neighbor helps the street too
  state.firstSteps.requests++;
}

// Claims a goal's reward. SECURITY: the id comes from a button, so check it again.
function claimFirstStep(goalId) {
  const goal = RULES.firstSteps.goals.find((g) => g.id === goalId);
  if (!goal || !firstStepReady(goal)) return;
  state.firstSteps.claimed.push(goal.id);
  const { gains, notes } = giveRewards(goal.reward);   // welcome-week.js
  const left = RULES.firstSteps.goals.length - state.firstSteps.claimed.length;

  if (left === 0) {   // all done: the last reward
    state.firstSteps.finished = true;
    const last = giveRewards(RULES.firstSteps.finalReward);
    gains.push(...last.gains);
    notes.push(...last.notes, "🎉 All your first steps are done! With the welcome week's candles and sheepskin, an armchair finishes the Hygge corner set.");
  } else {
    notes.push(left + " first step" + (left > 1 ? "s" : "") + " to go.");
  }
  saveState();
  updateHud();
  showReport({ title: "🌱 " + goal.text, gains, notes: notes.map((text) => ({ text })), sound: left === 0 ? "levelup" : "reward" });
  devLog("First step claimed: " + goal.id);
  refreshPhone();
}

// Quests › First steps: the goals, with a bar and a Claim button.
// The order (a friend's feedback 2026-12-19, "I had to scroll to collect"): rewards to claim first,
// then what you're doing, then the locked ones. Claimed goals leave the list (the count stays).
function drawFirstStepsTab() {
  const goals = RULES.firstSteps.goals;
  const claimed = state.firstSteps.claimed.length;
  let html = `<p class="small"><b>🌱 First steps</b>: your first goals in the neighborhood. Each one has a reward! (${claimed} / ${goals.length} done)</p>`;
  const place = (goal) => (firstStepReady(goal) ? 0 : isUnlocked(goal.unlock) ? 1 : 2);
  const list = goals.filter((goal) => !state.firstSteps.claimed.includes(goal.id)).sort((a, b) => place(a) - place(b));
  for (const goal of list) {
    const locked = !isUnlocked(goal.unlock);
    const progress = locked ? 0 : firstStepProgress(goal);
    const reward = rewardHtml(goal.reward);   // welcome-week.js: "30 [gold]"
    const button = locked ? `<span class="small">${lockedShort(goal.unlock)}</span>`
      : `<button class="craft-button" data-first-step="${goal.id}" ${firstStepReady(goal) ? "" : "disabled"}>${firstStepReady(goal) ? "Claim!" : progress + " / " + goal.target}</button>`;
    html += `
      <div class="recipe first-step ${firstStepReady(goal) ? "ready" : ""}">
        <b>${goal.text}</b>
        <div class="progress"><div style="width: ${(progress / goal.target) * 100}%"></div></div>
        <div class="first-step-row"><span class="small">Reward: ${reward}</span>${button}</div>
      </div>`;
  }
  html += `<p class="small">All done: ${rewardHtml(RULES.firstSteps.finalReward)}</p>`;
  return html;
}

// Every second (main.js): say once when a goal is done, so the player goes to claim it
function checkFirstSteps() {
  if (state.firstSteps.finished || tutorialActive()) return;
  for (const goal of RULES.firstSteps.goals) {
    if (firstStepReady(goal) && !state.firstSteps.told.includes(goal.id)) {
      state.firstSteps.told.push(goal.id);
      saveState();
      notify("🌱 First step done: " + goal.text + "! Claim your reward in Quests › Goals.");
      playSound("ding");
    }
  }
}

// Setup (main.js): check the save (a save can be edited: only real goals, real numbers)
function setupFirstSteps() {
  const f = state.firstSteps && typeof state.firstSteps === "object" ? state.firstSteps : {};
  const real = (list) => (Array.isArray(list) ? list : []).filter((id, i, all) =>
    RULES.firstSteps.goals.some((g) => g.id === id) && all.indexOf(id) === i);   // real goals, no repeats
  state.firstSteps = {
    claimed: real(f.claimed),
    told: real(f.told),
    requests: Number.isInteger(f.requests) && f.requests >= 0 ? f.requests : 0,
    leaves: Number.isInteger(f.leaves) && f.leaves >= 0 ? f.leaves : 0,   // neighbors' leaves you swept
    finished: false,
  };
  state.firstSteps.finished = state.firstSteps.claimed.length === RULES.firstSteps.goals.length;
  // The Claim buttons (one listener for the phone's screen)
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    const button = event.target.closest("[data-first-step]");
    if (button) claimFirstStep(button.dataset.firstStep);
  });
  saveState();
}
