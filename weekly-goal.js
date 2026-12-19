// =========================================================
// THE WEEKLY MISSION, TOGETHER (2026-12-18)
// A bigger quest you do with your street: "donate 120 materials". Made to be fun, never a worry:
//   - It counts the HELP: a material = 1, helping a neighbor = 5 (3 times a day), building a stage = 20.
//   - YOUR gifts come from YOUR effort, whatever the neighbors do: at 10, at 20, and the week's decoration
//     at 30. Want to do more? A little gold for every 20 more.
//   - The street reached its number: one more gift for everyone who helped, and flags until Monday.
//   - Not reached? You keep your gifts, and the materials stay in the project. Nothing is lost.
//   - We show who helped, never how much, never who didn't. Only YOU see your part.
//   - Every project done already? Then it's helping each other (one good deed = 5).
// The first version ("finish 4 stages") was all or nothing: 0/4 all week (the owner's feedback).
// The server counts (supabase/22-weekly-together.sql); only for shared streets (shared-street.js).
// The numbers: game-rules.js (RULES.weekly). The decorations' pictures: sprites-weekly.js.
//
// Saved: state.weekSeen = the week we already told you about.
// SECURITY: the answer is checked; names go through checkName and escapeHtml; each gift is handed over once.
// =========================================================

const weekly = {
  info: null,        // { code, week, ends, kind, goal, done, reached, helpers: [{ id, name }], mine, hands }
  helping: false,    // a helping hand on its way
};
const weekGoal = () => (streetShared() && weekly.info && weekly.info.code === street.code && Date.now() < weekly.info.ends ? weekly.info : null);
// Good deeds are shown as "times", not as materials: 5 = once
const weekCounts = (info, n) => (info.kind === "deeds" ? Math.floor(n / RULES.weekly.helpGives) : n);

// Asks the server (shared-street.js calls this after it looked at the projects)
async function loadWeek() {
  if (!online.backend.streetWeek) return;
  const code = street.code;
  let raw;
  try { raw = await online.backend.streetWeek(); }
  catch (error) { if (missingInDatabase(error)) weekly.info = null; return; }   // (22 wasn't run: no mission yet)
  if (street.code !== code || !isObject(raw) || !/^\d{4}-\d\d-\d\d$/.test(raw.week)) return;
  const was = weekly.info;
  weekly.info = {
    code, week: raw.week, ends: Date.parse(raw.ends) - online.clockOffset || 0, kind: raw.kind === "deeds" ? "deeds" : "things",
    goal: clampNumber(raw.goal, 1, 9999, 1), done: clampNumber(raw.done, 0, 1000000, 0), mine: clampNumber(raw.mine, 0, 1000000, 0), reached: raw.reached === true, hands: clampNumber(raw.hands, 0, 99, 0),
    helpers: (Array.isArray(raw.helpers) ? raw.helpers : []).filter(isObject).slice(0, 20)
      .map((h) => ({ id: sharedBuilder(h.id), name: typeof h.name === "string" && checkName(h.name) === "" ? h.name : "Neighbor" })),
  };
  const now = weekly.info;
  if (state.weekSeen !== now.week) {
    state.weekSeen = now.week;
    if (!now.reached && isUnlocked("street")) notify("🗓️ This week, together: " + weekMissionText(now) + "! (Quests › Weekly)");
    saveState();
  }
  if (!was || was.reached !== now.reached) redrawStreetScenes();       // the flags
  else if (openAppId === "quests" && JSON.stringify(was) !== JSON.stringify(now)) refreshPhone();
  if (Number(raw.gifts) > 0 && (await isNewestGame())) await takeWeekGifts();
}

// "donate 120 materials" / "help your neighbors 24 times"
function weekMissionText(info) {
  return info.kind === "deeds" ? "help your neighbors " + weekCounts(info, info.goal) + " times" : "donate " + info.goal + " materials";
}

// ---------------------------------------------------------
// The gifts
// ---------------------------------------------------------
// Each week has its own decoration; they take turns
function weekPrize(week) {
  const prizes = RULES.weekly.prizes;
  return prizes[Math.floor(Date.parse(week) / (7 * 86400000)) % prizes.length];
}

// Gold for my gifts number "from + 1" to "to" (after the steps: the extras)
function weekStepsGold(from, to) {
  const W = RULES.weekly;
  let gold = 0;
  for (let step = from; step < to; step++) gold += step < W.steps.length ? W.stepGold[step] : W.extraGold;
  return gold;
}

async function takeWeekGifts() {
  const W = RULES.weekly, most = W.steps.length + W.maxExtras;
  const gifts = (await online.backend.streetWeekGifts() || []).filter((g) => isObject(g) && /^\d{4}-\d\d-\d\d$/.test(g.week));
  if (!gifts.length) return;
  const notes = [];
  let gold = 0;
  for (const gift of gifts) {
    const from = clampNumber(gift.from, 0, most, 0), to = clampNumber(gift.to, 0, most, 0);
    gold += weekStepsGold(from, to) + (gift.together === true ? W.togetherGold : 0);
    if (from < W.steps.length && to >= W.steps.length) {               // the last step: the week's decoration
      const id = weekPrize(gift.week);
      state.toPlace.push(placeDecoration(id));                         // yard.js (edit mode opens when you're in the yard)
      notes.push({ picture: furnitureThumb(id), text: RULES.decorations.items[id].name + ": it waits in your yard." });
    }
    if (gift.together === true) notes.push({ text: "The whole street did it. Look at the flags!" });
  }
  if (gold) addGold(gold);
  saveState();
  updateHud();
  notes.push({ text: "Thanks for helping your street this week!" });
  const together = gifts.some((g) => g.together === true);
  showReport({ title: together ? "🎉 You did it together!" : "🎁 A gift for your help!", gains: gold ? [["gold", gold]] : [], notes, sound: "levelup" });
  track("week:gift");                                                  // metrics.js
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
      smallToasts.push({ icon: "street", open: () => openAppTab("quests", "weekly"),   // street-social.js
        text: amount && Object.hasOwn(RULES.market.prices, got.item) ? "Your kindness helps the street too: +" + amount + " " + thingName(got.item) + " for the project!"
          : "Your kindness counts for the week's mission!" });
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

// The Weekly tab in the Quests app (phone.js), next to the daily missions. The ONLY place with the goal:
// it lasts all week, so it must never sit on the screen while you play (the owner's wish, 2026-12-18).
function drawWeeklyTab() {
  if (!shared.notReady) loadSharedStreet();   // shared-street.js: look again
  return drawWeekCard();
}

function drawWeekCard() {
  const info = weekGoal(), W = RULES.weekly;
  if (!info) return `<p class="small">${street.code ? "Your street's mission isn't here yet. Look again in a moment."
    : "🏘️ Live on a street with friends to get a mission and gifts every week (Porch app)."}</p>`;
  const deeds = info.kind === "deeds", project = currentProject(), stage = projectStage();
  const n = (x) => weekCounts(info, x);
  const names = info.helpers.map((h) => (h.id === "me" ? "<b>You</b>" : `<span data-no-translate>${escapeHtml(h.name)}</span>`)).join(", ");
  return `
    <div class="week-card ${info.reached ? "reached" : ""}">
      <div><b>🗓️ This week, together</b> <span class="small">${info.reached ? "New one in" : "Ends in"} ${weekTimeLeft(info)}</span></div>
      <div class="week-title">${deeds ? `Help your neighbors ${n(info.goal)} times` : `Donate ${info.goal} materials`}</div>
      ${!deeds && project && stage ? `<div class="small">${project.icon} <span>${project.name}</span>: <span>${stage.name}</span></div>` : ""}
      <div class="progress"><div style="width: ${Math.min(100, Math.floor(info.done / info.goal * 100))}%"></div></div>
      <div class="small"><b>${n(info.done)} / ${n(info.goal)}</b></div>
      <div class="small">${info.reached ? "🎉 You did it together! The flags are up over your street."
        : `🎉 When the street gets there: flags, and ${W.togetherGold} gold for everyone who helped.`}</div>
      ${names ? `<div class="small">💛 <span>Helped this week:</span> ${names}</div>` : ""}
    </div>
    <div class="week-card mine">
      <div><b>🎁 Your gifts</b> <span class="small">You helped: ${n(info.mine)}</span></div>
      <div class="week-steps">${W.steps.map((at, step) => weekStepHtml(info, at, step)).join("")}</div>
      <div class="small">${weekNextText(info)}</div>
      <button class="craft-button" ${deeds ? 'data-app-tab="neighbors"' : "data-park-open"}>${deeds ? "🤝 See the neighbors" : "📦 Donate"}</button>
      <details class="small"><summary>Ways to help</summary>
        ${deeds ? "" : `<div>📦 Each material you donate counts 1.</div>
        <div>🔨 Building a stage counts ${W.buildCounts}.</div>`}
        <div>🤝 Helping a neighbor (a request, a job, a repair) counts ${n(W.helpGives)}.</div>
        <div>Helped today: ${info.hands} / ${W.helpsPerDay}</div>
      </details>
    </div>`;
}

// One of my gifts: what it is, and at how much help. Got it = a check.
function weekStepHtml(info, at, step) {
  const got = info.mine >= at, gold = RULES.weekly.stepGold[step], id = weekPrize(info.week);
  return `<div class="week-step ${got ? "got" : ""}" title="${gold ? "Gold" : RULES.decorations.items[id].name}">
    <div class="week-gift">${gold ? `${pixelIcon("gold")} ${gold}` : furnitureThumb(id)}</div>
    <b>${got ? "✓" : weekCounts(info, at)}</b></div>`;
}

// The line under my gifts: always what's next, never what's missing to the others
function weekNextText(info) {
  const W = RULES.weekly, last = W.steps.at(-1), next = W.steps.find((at) => info.mine < at);
  if (next) return weekCounts(info, next - info.mine + (info.kind === "deeds" ? W.helpGives - 1 : 0)) + " more for your next gift. It's yours whatever the street does!";
  if (info.mine >= last + W.extraEvery * W.maxExtras) return "💛 You got every gift. What a neighbor!";
  return "💛 All yours! Feel like doing more? Every " + weekCounts(info, W.extraEvery) + " more: +" + W.extraGold + " gold.";
}

// Reached: flags over the street until Monday (a holiday's garland goes first)
function drawWeekFlags(roomEl, ys) {
  const info = weekGoal();
  if (info && info.reached && !holidayDone()) addGarland(roomEl, ys, "week");   // holiday-project.js
}
