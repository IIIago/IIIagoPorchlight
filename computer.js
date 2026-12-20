// =========================================================
// THE COMPUTER (in your room)
// Click the computer on your desk to work or study: a little
// computer screen with three tabs: Work, Study and Career (careers.js). (They used to be
// phone apps; decided 2026-12-11: your room matters more, the
// phone has fewer apps.) The character walks to the desk and types.
// The rules (shifts, rewards, XP) stay in game-rules.js.
// =========================================================

const COMPUTER_TABS = { work: "💼 Work", study: "📚 Study", career: "🎓 Career" };
let computerTab = "work";   // the tab open on the screen (remembered while you play)
let studyTraitId = null;    // the trait picked in Study (null = the list of traits)

// Opens the computer, on a tab ("work" or "study") or the last one used
function openComputer(tab) {
  if (Object.hasOwn(COMPUTER_TABS, tab)) computerTab = tab;
  if (!isUnlocked(computerTab)) computerTab = "work";   // unlocks.js: Study opens at level 2
  document.getElementById("computer-popup").hidden = false;
  devLog("Computer: opened " + computerTab);
  refreshComputer();
}

function closeComputer() {
  document.getElementById("computer-popup").hidden = true;
}

// Draws the screen (main.js also calls this every second, for the timers)
function refreshComputer() {
  if (document.getElementById("computer-popup").hidden) return;

  // The back button only shows on a trait's page in Study
  const back = document.getElementById("computer-back");
  const backHtml = (computerTab === "study" && studyTraitId && !state.activity) || (computerTab === "career" && careerPick)
    ? `<button class="round-back" data-computer-back title="Back to the list">${pixelIcon("arrow")}${pixelIcon("study")}</button>`
    : "";
  if (back.innerHTML !== backHtml) back.innerHTML = backHtml;

  // A locked tab (Study before level 2) shows a lock; clicking it says the level (unlocks.js)
  const tabs = Object.entries(COMPUTER_TABS).map(([id, name]) => isUnlocked(id)
    ? `<button class="look-tab ${id === computerTab ? "chosen" : ""}" data-computer-tab="${id}">${name}${isNewUnlock(id) ? ` <span class="new-tag">NEW</span>` : ""}</button>`
    : `<button class="look-tab locked" data-computer-locked="${id}" title="${lockedText(id)}">🔒 ${name}</button>`).join("");
  markUnlockSeen(computerTab);
  const html = `<div class="look-tabs">${tabs}</div>` + (computerTab === "study" ? drawStudyApp() : computerTab === "career" ? drawCareerTab() : drawWorkApp());

  const content = document.getElementById("computer-content");
  if (content.dataset.lastHtml !== html) {   // only redraw if something changed
    content.innerHTML = html;
    content.dataset.lastHtml = html;
  }
}

// WORK: pick a shift, or watch the current one.
function drawWorkApp() {
  // Already working: show the progress
  if (state.activity && state.activity.type === "work") {
    return `
      <p>Working a shift at the computer...</p>
      ${drawTimerAndSpeed()}
      <p>You'll earn <b>🪙 ${applyHealth(myWorkReward(state.activity.hours), "gold")}</b></p>`;
  }
  if (state.activity) return drawBusy();

  // Free: one button per shift length from the rules
  let buttons = "";
  for (const hours of RULES.work.shifts) {
    const realSeconds = activitySeconds(hours);   // activities.js: faster while you're new
    buttons += `
      <button class="shift" data-shift="${hours}">
        <b>${durationText(realSeconds)} shift</b>
        <span>🪙 +${applyHealth(myWorkReward(hours), "gold")}</span>
      </button>`;
  }
  const mine = myCareer();   // careers.js
  return `<p>${mine ? `${getTrait(mine).icon} <span>You work as: <b>${getTrait(mine).name}</b>.</span> <span>Pick a shift:</span>`
    : `You're a ${RULES.professions[state.profession].name.toLowerCase()}. Pick a shift:`}</p>${beginnerSpeedTag()}${buttons}
    ${mine ? `<p class="small">You also learn on the job: +${RULES.careers.workXp} XP an hour in your career.</p>` : ""}`;
}

// STUDY: pick a trait, then a session length. Or watch the current one.
function drawStudyApp() {
  const activity = state.activity;

  // 1. Studying right now: show the progress
  if (activity && activity.type === "study") {
    const trait = getTrait(activity.trait);
    return `
      <p>Studying ${trait.icon} ${trait.name} for ${activity.hours}h...</p>
      ${drawTimerAndSpeed()}
      <p>You'll gain <b>${applyHealth(myStudyXp(activity.hours), "xp")} XP</b></p>`;
  }
  if (activity) return drawBusy();

  // 2. No trait picked yet: show the list
  if (!studyTraitId) {
    return `
      <p>What do you want to study?</p>
      ${drawTraitList(true, true)}
      <p class="small">Gathering traits are trained in the city: take the bus in front of your house.</p>`;
  }

  // 3. A trait is picked: its level, XP bar, and session buttons
  const trait = getTrait(studyTraitId);
  return `
    <h3>${trait.icon} ${trait.name} · Level ${getLevel(state.traits[trait.id])}</h3>
    ${traitBarHtml(trait.id)}
    ${trait.perk ? `<p class="small">${trait.perk}</p>` : ""}
    ${beginnerSpeedTag()}
    ${lessonButtonsHtml()}`;
}

// A trait's XP bar (careers.js uses these two as well)
function traitBarHtml(id) {
  const xp = state.traits[id];
  const level = getLevel(xp);
  const levelStart = getXpForLevel(level);       // XP where this level began
  const levelEnd = getXpForLevel(level + 1);     // XP needed for the next one
  const isMax = level >= maxTraitLevel();         // level 10: a master, no next level
  const percent = isMax ? 100 : ((xp - levelStart) / (levelEnd - levelStart)) * 100;
  return `<div class="progress"><div style="width: ${percent}%"></div></div>
    <p class="small">${isMax ? "🏆 Max level: you're a master! (XP still counts for your player level)" : `${xp} / ${levelEnd} XP to level ${level + 1}`}</p>`;
}

// One button per lesson length
function lessonButtonsHtml() {
  return RULES.study.sessions.map((hours) => `
      <button class="shift" data-study="${hours}">
        <b>${hours}h</b>
        <span>+${applyHealth(myStudyXp(hours), "xp")} XP · ${formatTime(activitySeconds(hours))}</span>
      </button>`).join("");   // (activitySeconds: faster while you're new)
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupComputer() {
  const popup = document.getElementById("computer-popup");
  document.getElementById("computer-close").addEventListener("click", closeComputer);

  // One listener for every button on the screen (event delegation)
  popup.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-computer-tab]");
    const shift = event.target.closest("[data-shift]");
    const trait = event.target.closest("[data-trait]");
    const study = event.target.closest("[data-study]");

    const locked = event.target.closest("[data-computer-locked]");
    if (locked) showLocked((locked.dataset.computerLocked));
    if (tab && Object.hasOwn(COMPUTER_TABS, tab.dataset.computerTab) && isUnlocked(tab.dataset.computerTab)) {
      computerTab = tab.dataset.computerTab;
      studyTraitId = careerPick = null;
    }
    if (event.target.closest("[data-computer-back]")) studyTraitId = careerPick = null;
    if (trait && openTraits().some((t) => t.id === trait.dataset.trait)) studyTraitId = trait.dataset.trait;   // only real traits
    // Starting work or study: activities.js checks the numbers again, then the
    // window closes so you can watch your character walk to the desk.
    if (shift) startWork(Number(shift.dataset.shift));
    if (study) startStudy(computerTab === "career" ? careerPick : studyTraitId, Number(study.dataset.study));
    if (computerTab === "career") careerClick(event);   // careers.js
    if ((shift || study) && state.activity) return closeComputer();
    refreshComputer();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeComputer();
  });
}
