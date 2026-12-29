// =========================================================
// DAILY MISSIONS (players' feedback, 2026-12-15): a small reason to come back every day
// Each day you get 3 EASY missions about what YOU like to do, not about neighbors' shopping:
//   one to PLAY (trip, craft, mini-game...), one at HOME (decorate, pet...), one SOCIAL (visit...).
// Each one has a reward to claim. All 3: a bonus. They sit in Quests › Board (finished ones at the very top).
//
// The missions and rewards are in game-rules.js (RULES.dailyMissions).
// Saved: state.daily = { day, ids: ["trip", "look", "visit"], counts: { trip: 1 }, claimed: ["trip"], bonus }
// The ids are saved (not worked out again), so unlocking something at noon never changes
// the missions you're in the middle of.
//
// SECURITY NOTE: the browser counts and pays. Later the server checks the missions.
// =========================================================

// Every mission, with its group: [{ id, group, text, target... }]
function allMissions() {
  return Object.entries(RULES.dailyMissions.groups).flatMap(([group, list]) => list.map((m) => ({ ...m, group })));
}

function getMission(id) {
  return allMissions().find((m) => m.id === id);
}

// Can you do this one? (Kitchen not open yet = no cooking mission)
function missionOpen(mission) {
  if (mission.unlock && !isUnlocked(mission.unlock)) return false;   // unlocks.js
  return mission.id !== "pet" || state.pets.length > 0;
}

// A new day? Give yesterday's finished rewards, then pick 3 new missions.
let changingDay = false;   // paying a reward redraws things that ask for the missions again
function checkDaily() {
  const day = questDay();   // quests.js: the same 4:00 day as everything else
  if (changingDay || (state.daily && state.daily.day === day)) return;
  changingDay = true;
  // (a problem while paying yesterday must not take away today's missions)
  try { if (state.daily) claimLeftMissions(); } catch (error) { noteProblem("claimLeftMissions", error); }   // main.js
  const rng = makeRng(day * 9973 + state.playerId * 13 + 5);   // game-rules.js: the same day gives the same missions
  const ids = Object.values(RULES.dailyMissions.groups).map((list) => {
    const open = list.filter(missionOpen);
    return open[Math.floor(rng() * open.length)].id;
  });
  state.daily = { day, ids, counts: {}, claimed: [], bonus: false };
  changingDay = false;
  saveState();
}

// The game calls this when you do something a mission could count: noteDaily("trip")
function noteDaily(id, amount = 1) {
  checkDaily();
  if (!state.daily || !state.daily.ids.includes(id)) return;
  const mission = getMission(id);
  if (missionProgress(mission) >= mission.target) return;
  state.daily.counts[id] = missionProgress(mission) + amount;
  if (!missionReady(mission)) return;
  // Done! (During the first-day tutorial we count quietly: Ana hasn't shown the Board yet)
  if (tutorialActive()) return saveState();   // tutorial.js
  notify("☀️ Daily mission done: " + mission.text + "! Claim your reward in Quests › Board.");   // (also saves)
  updateQuestBadge();   // quests.js
}

function missionProgress(mission) {
  return Math.min(state.daily.counts[mission.id] || 0, mission.target);
}

// Done, and not claimed yet?
function missionReady(mission) {
  return missionProgress(mission) >= mission.target && !state.daily.claimed.includes(mission.id);
}

// How many rewards are waiting (the app's red badge)
function missionsReady() {
  checkDaily();
  return state.daily ? state.daily.ids.filter((id) => missionReady(getMission(id))).length : 0;
}

// Pays one mission (and the bonus with the last one). Returns { gains, notes } for the report.
function payMission(mission) {
  state.daily.claimed.push(mission.id);
  const { gains, notes } = giveRewards(RULES.dailyMissions.rewards[mission.group]);   // welcome-week.js
  if (state.daily.claimed.length === state.daily.ids.length && !state.daily.bonus) {
    state.daily.bonus = true;
    const bonus = giveRewards(RULES.dailyMissions.bonus);
    gains.push(...bonus.gains);
    notes.push("🎉 All 3 daily missions done: a bonus!", ...bonus.notes);
  }
  saveState();
  updateHud();
  return { gains, notes };
}

// The Claim button. SECURITY: the id comes from a button, so check it again.
function claimMission(id) {
  checkDaily();
  const mission = state.daily.ids.includes(id) && getMission(id);
  if (!mission || !missionReady(mission)) return;
  track("daily:claim");   // metrics.js
  const { gains, notes } = payMission(mission);
  // Two lots of gold (mission + bonus) show as one tile
  const total = {};
  for (const [thing, n] of gains) total[thing] = (total[thing] || 0) + n;
  showReport({ title: mission.icon + " " + mission.text, gains: Object.entries(total), notes: notes.map((text) => ({ text })) });
  updateQuestBadge();
  refreshPhone();
}

// The day ended with rewards you forgot to claim: they're yours anyway
function claimLeftMissions() {
  const ready = state.daily.ids.map(getMission).filter(missionReady);
  if (!ready.length) return;
  ready.forEach(payMission);
  notify("☀️ You forgot yesterday's daily mission rewards, so we added them for you.");
}

// ---------------------------------------------------------
// Its place in Quests › Board (quests.js puts the page together)
// ---------------------------------------------------------
// The missions you haven't claimed yet: ready = only the finished ones, or only the others
function missionCards(ready) {
  checkDaily();
  return state.daily.ids.map(getMission).filter((m) => !state.daily.claimed.includes(m.id) && missionReady(m) === ready).map((m) => `
    <div class="quest-card ${missionReady(m) ? "done" : ""}">
      <div><span class="mission-icon">${m.icon}</span> <b>${m.text}</b></div>
      <div class="mission-row">
        <span class="small">${rewardHtml(RULES.dailyMissions.rewards[m.group])}</span>
        <button class="craft-button" data-claim-mission="${m.id}" ${missionReady(m) ? "" : "disabled"}>${missionReady(m) ? "Claim!" : missionProgress(m) + " / " + m.target}</button>
      </div>
    </div>`).join("");
}

// What's still to do today. All 3 claimed: one quiet line (quests.js moves it to the bottom)
function drawDailySection() {
  checkDaily();
  const d = state.daily;
  const title = `<h3>☀️ Daily missions ${d.claimed.length} / ${d.ids.length}</h3>`;
  if (d.bonus) return title + `<p class="small">All done for today! New missions in <b>${timeToNextBoard()}</b>.</p>`;
  return `${title}${missionCards(false)}
    <p class="small"><span>Bonus for all 3:</span> <span>${rewardHtml(RULES.dailyMissions.bonus)}</span></p>`;
}

// ---------------------------------------------------------
// Setup (main.js calls this once, after setupQuests and setupPets)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Anything strange = new missions.
function setupDaily() {
  const d = state.daily;
  const good = d && typeof d === "object" && Number.isInteger(d.day) && typeof d.bonus === "boolean"
    && Array.isArray(d.ids) && d.ids.length === 3 && new Set(d.ids).size === 3 && d.ids.every((id) => getMission(id))
    && Array.isArray(d.claimed) && new Set(d.claimed).size === d.claimed.length && d.claimed.every((id) => d.ids.includes(id))
    && d.counts && typeof d.counts === "object" && Object.values(d.counts).every(Number.isFinite);
  if (!good) state.daily = null;
  checkDaily();
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    const claim = event.target.closest("[data-claim-mission]");
    if (claim) claimMission(claim.dataset.claimMission);
  });
}
