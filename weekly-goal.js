// =========================================================
// THE STREET'S WEEKLY GOAL (2026-12-18)
// Every week your street gets ONE goal, and it's the next step of what it's already building:
// "finish 2 stages this week". One purpose, not a second list of chores.
//   - Sized to who really plays (the server counts who came by in the last 7 days).
//   - Three ways to help: give materials, build a stage, or help a neighbor. Helping a neighbor
//     (a request, a job, a repair) puts a little of what's missing in the street's pot: noteNeighborHelped().
//   - Reached? Everyone who helped gets the week's decoration and gold (also if they were away),
//     and little flags hang over the street until Monday.
//   - Not reached? Nothing happens. We show who helped, never how much, never who didn't.
//   - Every project done already? The goal is helping each other.
// The server keeps it (supabase/21-weekly-goal.sql); only for shared streets (shared-street.js).
// The numbers: game-rules.js (RULES.weekly). The prizes' pictures: sprites-weekly.js.
//
// Saved: state.weekSeen = the week we already told you about, state.weekReached = the same, for "reached!".
// SECURITY: the answer is checked; names go through checkName and escapeHtml; the server hands each prize over once.
// =========================================================

const weekly = {
  info: null,        // { code, week, ends, kind, goal, done, reached, helpers: [{ id, name }], hands }
  helping: false,    // a helping hand on its way
};
const weekGoal = () => (streetShared() && weekly.info && weekly.info.code === street.code && Date.now() < weekly.info.ends ? weekly.info : null);
const iHelpedThisWeek = () => !!weekGoal() && weekGoal().helpers.some((h) => h.id === "me");

// Asks the server (shared-street.js calls this after it looked at the projects)
async function loadWeek() {
  if (!online.backend.streetWeek) return;
  const code = street.code;
  let raw;
  try { raw = await online.backend.streetWeek(); }
  catch (error) { if (missingInDatabase(error)) weekly.info = null; return; }   // (21 wasn't run: no weekly goal yet)
  if (street.code !== code || !isObject(raw) || !/^\d{4}-\d\d-\d\d$/.test(raw.week)) return;
  const was = weekly.info;
  weekly.info = {
    code, week: raw.week, ends: Date.parse(raw.ends) - online.clockOffset || 0, kind: raw.kind === "help" ? "help" : "stages",
    goal: clampNumber(raw.goal, 1, 999, 1), done: clampNumber(raw.done, 0, 9999, 0), reached: raw.reached === true, hands: clampNumber(raw.hands, 0, 99, 0),
    helpers: (Array.isArray(raw.helpers) ? raw.helpers : []).filter(isObject).slice(0, 20)
      .map((h) => ({ id: sharedBuilder(h.id), name: typeof h.name === "string" && checkName(h.name) === "" ? h.name : "Neighbor" })),
  };
  const now = weekly.info;
  if (state.weekSeen !== now.week) {
    state.weekSeen = now.week;
    if (!now.reached && isUnlocked("street")) notify("🗓️ A new goal for your street this week: " + weekGoalText(now) + "! (Street app)");
    saveState();
  }
  if (now.reached && state.weekReached !== now.week) {
    state.weekReached = now.week;
    notify("🎉 Your street reached this week's goal! Look at the flags over the street.");
    saveState();
  }
  if (!was || was.reached !== now.reached) redrawStreetScenes();       // the flags
  else if (openAppId === "city" && JSON.stringify(was) !== JSON.stringify(now)) refreshPhone();
  if (Number(raw.prizes) > 0 && (await isNewestGame())) await takeWeekPrizes();
}

// "finish 2 stages" / "help your neighbors 10 times"
function weekGoalText(info) {
  if (info.kind === "help") return "help your neighbors " + info.goal + " times";
  return info.goal === 1 ? "finish 1 stage" : "finish " + info.goal + " stages";
}

// 0-100, with the part of the stage being filled: the bar moves with every gift
function weekPercent(info) {
  const part = info.kind === "stages" && projectStage() ? stagePercent() / 100 * 0.9 : 0;   // (full, but not built yet: almost)
  return info.reached ? 100 : Math.min(99, Math.floor((info.done + part) / info.goal * 100));
}

// ---------------------------------------------------------
// The prize
// ---------------------------------------------------------
// Each week has its own decoration; they take turns
function weekPrize(week) {
  const prizes = RULES.weekly.prizes;
  return prizes[Math.floor(Date.parse(week) / (7 * 86400000)) % prizes.length];
}

async function takeWeekPrizes() {
  const weeks = (await online.backend.streetWeekPrizes() || []).filter((w) => /^\d{4}-\d\d-\d\d$/.test(w));
  if (!weeks.length) return;
  const notes = [], gold = RULES.weekly.prizeGold * weeks.length;
  for (const week of weeks) {
    const id = weekPrize(week);
    state.toPlace.push(placeDecoration(id));                           // yard.js (edit mode opens when you're in the yard)
    notes.push({ picture: furnitureThumb(id), text: RULES.decorations.items[id].name + ": it waits in your yard." });
  }
  addGold(gold);
  saveState();
  updateHud();
  notes.push({ text: "Thanks for helping your street this week!" });
  showReport({ title: "🎉 Your street reached its goal!", gains: [["gold", gold]], notes, sound: "levelup" });
}

// ---------------------------------------------------------
// Helping a neighbor helps the street too (first-steps.js, street-requests.js, neighborhood.js call this)
// ---------------------------------------------------------
async function noteNeighborHelped() {
  const info = weekGoal();
  if (!info || weekly.helping || info.hands >= RULES.weekly.helpsPerDay) return;
  weekly.helping = true;
  try {
    const got = await online.backend.streetHelp();
    if (got) {
      const amount = clampNumber(got.amount, 0, 100, 0);
      smallToasts.push({ icon: "street", open: () => openAppTab("city", "park"),   // street-social.js
        text: amount && Object.hasOwn(RULES.market.prices, got.item) ? "Your kindness helps the street too: +" + amount + " " + thingName(got.item) + " for the project!"
          : "Your kindness counts for the street's weekly goal!" });
      track("week:hand");                                              // metrics.js
    }
  } catch (error) { /* no internet for a moment: the help itself already counted at home */ }
  weekly.helping = false;
  await loadSharedStreet(true);
}

// ---------------------------------------------------------
// Where you see it
// ---------------------------------------------------------
// "3 days" / "5 hours"
function weekTimeLeft(info) {
  const hours = Math.max(1, Math.ceil((info.ends - Date.now()) / 3600000));
  return hours >= 48 ? Math.floor(hours / 24) + " days" : hours === 1 ? "1 hour" : hours + " hours";
}

// The top of the Street app
function drawWeekCard() {
  const info = weekGoal();
  if (!info) return street.code || !online.user ? "" : `<p class="small">🏘️ Live on a street with friends to get a goal and a prize every week (Porch app).</p>`;
  const id = weekPrize(info.week);
  const names = info.helpers.map((h) => (h.id === "me" ? "<b>You</b>" : `<span data-no-translate>${escapeHtml(h.name)}</span>`)).join(", ");
  const stage = projectStage();
  const what = info.kind === "help" ? `Help your neighbors ${info.goal} times`
    : info.goal === 1 ? "Finish 1 stage together" : `Finish ${info.goal} stages together`;
  return `
    <div class="week-card ${info.reached ? "reached" : ""}">
      <div><b>🗓️ This week's goal</b> <span class="small">${info.reached ? "New one in" : "Ends in"} ${weekTimeLeft(info)}</span></div>
      <div>${info.reached ? "🎉 Reached! The flags are up over your street." : what}</div>
      <div class="progress"><div style="width: ${weekPercent(info)}%"></div></div>
      <div class="small"><b>${Math.min(info.done, info.goal)} / ${info.goal}</b>${!info.reached && info.kind === "stages" && stage ? ` · <span>${stage.name}</span>: ${stagePercent()}%` : ""}</div>
      <div class="week-prize">${furnitureThumb(id)}<div class="small"><span>For everyone who helps:</span> <b>${RULES.decorations.items[id].name}</b> + ${RULES.weekly.prizeGold} gold</div></div>
      ${names ? `<div class="small">💛 <span>Helped this week:</span> ${names}</div>` : ""}
      <div class="small">${!iHelpedThisWeek() ? "Help once, any way you like, and the prize is for you too."
        : info.reached ? "✅ You helped. Thank you!" : "✅ You helped: the prize is yours when the street gets there."}</div>
      <details class="small"><summary>Ways to help</summary>
        <div>📦 Give materials to the project below.</div>
        <div>🔨 Build a stage, if you have the level.</div>
        <div>🤝 Help a neighbor: a request, a job or a repair also gives the street ${RULES.weekly.helpGives} of what it needs.</div>
        <div>Today: ${info.hands} / ${RULES.weekly.helpsPerDay}</div>
      </details>
    </div>`;
}

// One line for the sign in the park and on the street's map (or "")
function weekLine() {
  const info = weekGoal();
  return !info ? "" : info.reached ? "🎉 This week's goal: reached!" : "🗓️ This week: " + info.done + " / " + info.goal;
}

// Reached: flags over the street until Monday (a holiday's garland goes first)
function drawWeekFlags(roomEl, ys) {
  const info = weekGoal();
  if (info && info.reached && !holidayDone()) addGarland(roomEl, ys, "week");   // holiday-project.js
}

// The "Next" button once your first goals are done (purpose.js): the street's next step, when YOU can do something
function nextStreetStep() {
  if (!isUnlocked("street") || streetFrozen()) return null;
  const info = weekGoal();
  if (info && info.reached) return null;
  const label = info ? "🗓️ This week:" : "🌱 Next:";
  const vote = state.street.vote, stage = projectStage();
  if (vote) return vote.mine ? null : { label: "🗳️ Vote:", text: "what do we build next?" };
  if (info && info.kind === "help") return { label, text: "Help your neighbors", progress: info.done + " / " + info.goal };
  if (!stage || beingBuilt()) return null;
  if (materialsDone()) return whyCantBuildStage() === "" ? { label: "🔨 Ready to build:", text: stage.name } : null;
  return { label, text: stage.name, progress: stagePercent() + "%" };
}
