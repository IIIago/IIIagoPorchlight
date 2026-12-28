// =========================================================
// HELP WANTED: neighbors hire YOU as a specialist (social core step S2, part 1)
//
// Every day, 3 neighbors post a job (Quests › Neighbors, shown one at a time):
//   "Could you build my arcade? I need Engineering 5."
// THEY pay the materials. You bring your trait LEVEL and your TIME:
//   - you accept only when you're free; the job is your one activity (like a trip)
//   - your character walks to their house and builds it there (the "job" scene)
//   - it takes as long as the craft (faster if your level is higher than needed)
//   - done: XP in that trait, their tip, hearts and friendship, +1 "Neighbors helped"
//   - "Go home early" any time: you get the part you did, the job stays on the board
// Part 2 (later): YOU post jobs and neighbors come to build in your house.
//
// The jobs come from the day (game-rules.js: getHelpJob), like the quests: no rerolling.
// Saved: state.help = { day: 20431, done: [false, true, false], helped: 4 }
//   helped -> how many jobs you finished, ever (on your Profile)
// The job you're doing is state.activity = { type: "help", slot, from, recipe, trait, hours, tip, ... }
//
// SECURITY NOTE: today the browser decides when a job ends and what it pays, so a save
// could be edited. We check the save on load and cap the tip at what the rules allow.
// With multiplayer, the SERVER holds the materials and the tip and picks who got the job.
// =========================================================

// A new day? New jobs (the "helped" count stays).
function checkHelpDay() {
  if (state.help.day === questDay()) return;   // quests.js: the same game day as the requests
  state.help = { day: questDay(), done: [false, false, false], helped: state.help.helped };
  saveState();
}

// Today's jobs (always the same for the same day)
function todaysHelpJobs() {
  checkHelpDay();
  let neighbors = myNeighbors().map((n) => ({ id: n.id, specialty: n.specialty }));   // neighborhood.js
  return RULES.helpJobs.tiers.map((tier, slot) => {
    const job = getHelpJob(state.help.day, state.playerId, slot, neighbors);
    if (job) neighbors = neighbors.filter((n) => n.id !== job.from);   // one job per neighbor a day
    return job && { slot, ...job, done: state.help.done[slot] };
  }).filter(Boolean);
}

// Your level in the job's trait
function myLevelFor(job) {
  return getLevel(state.traits[job.trait] || 0);
}

// How many game hours the job takes for you (game-rules.js: faster above the level needed)
function helpHours(job) {
  return getHelpHours(job.hours, myLevelFor(job), job.level);
}

// Is this job the one you're doing right now?
function isMyCurrentJob(job) {
  const a = state.activity;
  return !!a && a.type === "help" && a.slot === job.slot && a.day === state.help.day;
}

// Why you can't take a job ("" = you can)
function whyCantHelp(job) {
  if (job.done) return "Done";
  if (!job.from) return "Nobody needs it";
  if (isMyCurrentJob(job)) return "You're on it!";
  const trait = getTrait(job.trait);
  if (myLevelFor(job) < job.level) return "Needs " + trait.name + " " + job.level + " (you're " + myLevelFor(job) + ")";
  if (tutorialActive()) return "Finish the tutorial first";
  if (state.activity) return "Busy: " + activityLabel(state.activity);   // activities.js
  return "";
}

// Takes job number "slot". SECURITY: check everything again, never trust the button.
function startHelpJob(slot) {
  const job = todaysHelpJobs().find((j) => j.slot === slot);
  if (!job) return;
  const why = whyCantHelp(job);
  if (why) return showMessage(why);
  startActivity({
    type: "help", slot: job.slot, day: state.help.day, from: job.from,
    recipe: job.recipe, trait: job.trait, hours: helpHours(job), tip: job.tip,
  });
  closePhoneIfOpen();
  enterScene("job");   // walk to their house
  const player = PLAYERS.find((p) => p.id === job.from);
  showMessage("🔧 Off to " + player.name + "'s house to build the " + RULES.crafting.recipes[job.recipe].name.toLowerCase() + "!");
  devLog("Help job started: " + job.recipe + " for " + job.from);
}

// The phone covers the scene: close it when you leave for a job
function closePhoneIfOpen() {
  if (!document.getElementById("phone").hidden) togglePhone();
}

// Go where you're building: a made-up neighbor's house, or your friend's real room (friend-helpers.js)
function goToHelpJob() {
  const a = state.activity;
  if (!a || a.type !== "help") return;
  closePhoneIfOpen();
  if (!isRealId(a.from)) return enterScene("job");
  const friend = findFriend(a.from);
  if (!friend) return showMessage("Your friend's house isn't loaded yet. Try again in a moment.");
  if (helpingHere()) return;                                                // already there
  if (editingLayout) toggleEditLayout();
  visitingId = a.from;
  tourRoomId = tourRoomIds(friend).includes(a.room) ? a.room : "bedroom";   // house-tour.js
  currentScene = null;                                                      // so enterScene draws the new room
  enterScene("tour");
}

// Are we in the friend's room where we're building right now?
function helpingHere() {
  const a = state.activity;
  if (!a || a.type !== "help" || !isRealId(a.from) || currentScene !== "tour" || visitingId !== a.from) return false;
  return tourRoomId === a.room || (tourRoomId === "bedroom" && !tourRoomIds(visitedHouse()).includes(a.room));
}

// The tip is never more than the rules allow (an edited save can't print gold)
function safeTip(activity) {
  if (isRealId(activity.from)) return fairTip(activity.recipe, activity.tip);   // friend-helpers.js
  const recipe = RULES.crafting.recipes[activity.recipe];
  const max = Math.round(recipe.hours * RULES.helpJobs.minTipPerHour * (1 + RULES.helpJobs.tipExtra));
  return Math.max(0, Math.min(Number(activity.tip) || 0, max));
}

// activities.js calls this when the job's timer ends. Fills the report, returns the message.
function finishHelpJob(activity, report, levelUp) {
  const recipe = RULES.crafting.recipes[activity.recipe];
  const real = isRealId(activity.from);                                    // a friend (friend-helpers.js)
  const player = helperPerson(activity.from, activity.fromName);
  const trait = getTrait(activity.trait);
  const xp = applyHealth(Math.round(recipe.xp * RULES.helpJobs.xpShare), "xp");   // health.js
  const tip = safeTip(activity);

  addGold(tip);
  addFriendship(RULES.helpJobs.hearts);                                    // ranking.js
  const letter = real ? null : addNeighborPoints(player.id, RULES.helpJobs.friendship);  // neighbors.js (maybe a level-up letter)
  if (real) tellFriendItsDone(activity);                                   // friend-helpers.js
  else if (activity.day === state.help.day) state.help.done[activity.slot] = true;
  state.help.helped++;
  noteRequestDone();   // first-steps.js: helping a neighbor counts

  report.title = "🔧 You built " + player.name + "'s " + recipe.name.toLowerCase() + "!";
  report.notes.push({ picture: furnitureThumb(activity.recipe), text: real ? "It's in " + player.name + "'s house now, signed with your name." : player.name + ": \"" + sayLine(player, "thanks") + "\"" });
  report.notes.push({ text: "🤝 Neighbors you've helped: " + state.help.helped + " · +" + RULES.helpJobs.hearts + " hearts." });
  if (letter) report.notes.push({ text: letter });
  report.xp = { amount: xp, trait: trait.name };
  const message = "🔧 You built " + player.name + "'s " + recipe.name + "! +" + tip + " gold tip, +" + xp + " " + trait.name + " XP.";
  levelUp(activity.trait, addTraitXp(activity.trait, xp));
  return message;
}

// "Go home early": you get the part you did; the job stays on the board.
function leaveHelpJob() {
  const activity = state.activity;
  if (!activity || activity.type !== "help") return;
  const done = activityPayShare(activity);   // 0 to 1 (activities.js: skipped time isn't paid)
  const recipe = RULES.crafting.recipes[activity.recipe];
  const real = isRealId(activity.from);
  const player = helperPerson(activity.from, activity.fromName);
  const xp = Math.floor(recipe.xp * RULES.helpJobs.xpShare * done);
  const tip = real ? 0 : Math.floor(safeTip(activity) * done);   // (a friend's tip waits for whoever finishes)
  giveJobBack(activity);   // friend-helpers.js
  addGold(tip);
  const levels = addTraitXp(activity.trait, xp);
  state.activity = null;
  saveState();
  updateHud();
  const notes = real ? [] : [{ text: player.name + ": \"No worries, thanks for the help so far!\"" }];
  if (levels > 0) notes.push({ text: "🎉 Level up! " + getTrait(activity.trait).name + " is now level " + getLevel(state.traits[activity.trait]) + "." });
  notes.push({ text: real ? player.name + "'s job is open again. The tip is for whoever finishes it." : "The job is back on the board: you can take it again." });
  showReport({ title: "🏠 You went home early (you got " + Math.round(done * 100) + "%)", gains: tip > 0 ? [["gold", tip]] : [], xp: { amount: xp, trait: getTrait(activity.trait).name }, notes });
  notify("🏠 You left " + player.name + "'s job early: +" + tip + " gold, +" + xp + " XP.");
  if (currentScene === "job") enterScene("yard");
  else if (currentScene === "tour") drawRoom();   // (still visiting: the half-built piece goes away)
  rest();
}

// ---------------------------------------------------------
// The "job" scene: inside the neighbor's house
// ---------------------------------------------------------

// Who you're helping right now (the player), or null
function helpingAt() {
  const a = state.activity;
  return a && a.type === "help" ? helperPerson(a.from, a.fromName) : null;   // friend-helpers.js: or a real friend
}

// Each neighbor's room has its own colors (always the same for the same neighbor)
function neighborRoomColors(player) {
  const choices = SCENE_COLOR_CHOICES.room;   // scenes.js
  const seed = [...player.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return { wall: choices.wall[seed % choices.wall.length], floor: choices.floor[(seed * 7) % choices.floor.length] };
}

// The furniture you're building: see-through at first, solid when it's done
function drawJobExtras(roomEl) {
  const player = helpingAt();
  if (!player) return;
  drawJobBuild(roomEl);
  drawBuildJob(roomEl);                               // builders.js: the timer
  drawNeighborStanding(roomEl, player.id, 470, 210);   // neighbors.js: click to talk
}

// Just the half-built piece (also in a friend's real room: house-tour.js)
function drawJobBuild(roomEl) {
  const recipeId = state.activity.recipe;
  const sprite = FURNITURE_SPRITES[recipeId];
  const looks = FURNITURE_LOOKS[recipeId];   // crafting.js: its default colors and height
  if (sprite && looks) {
    const item = { type: recipeId, colors: looks.colors, x: Math.max(16, CRAFT_SPOT.x - 24 - sprite.w), y: sprite.wall ? looks.y : CRAFT_SPOT.y + 40 - sprite.h };
    const el = document.createElement("div");
    el.className = "scene-extra job-build";
    positionFurniture(el, item);   // room.js
    el.style.backgroundImage = "url(" + furniturePicture(item) + ")";
    roomEl.appendChild(el);
  }
  updateJobBuild();
}

// Every second: the furniture gets more solid as the job goes on
function updateJobBuild() {
  const el = document.querySelector(".job-build");
  if (el && state.activity) el.style.opacity = 0.2 + 0.8 * (activityProgress() / 100);
}

SCENES.job = {
  info: () => (helpingAt() ? "At " + helpingAt().name + "'s house: building their " + RULES.crafting.recipes[state.activity.recipe].name.toLowerCase() : "A neighbor's house"),
  picture: () => drawRoomPicture(helpingAt() ? neighborRoomColors(helpingAt()) : { wall: "#f4f1ea", floor: "#b07a4f" }),
  objects: () => [],
  colors: () => ({}),
  hotspots: [
    { ...ROOM_DOOR, title: "Go to your house (the job keeps going)", click: () => enterScene("yard") },
  ],
  extras: (roomEl) => drawJobExtras(roomEl),
  walkArea: { x1: 12, x2: 628, y1: 140, y2: 394 },
  wanderArea: { x1: 192, x2: 420, y1: 200, y2: 372 },
  entrySpot: { x: 424, y: 148 },
  exitSpot: { x: 424, y: 140 },
  doorSpot: { x: 424, y: 140 },
};

// The panel in the job scene (neighborhood.js asks for it every second)
function drawJobPanel(panel) {
  const player = helpingAt();
  panel.hidden = !player;
  updateJobBuild();
  if (!player) return;
  const signature = "job|" + player.id + "|" + Math.floor(activityProgress());
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  panel.innerHTML = jobPanelHtml(player);
}

function jobPanelHtml(player) {
  const recipe = RULES.crafting.recipes[state.activity.recipe];
  return `
    <b>🔧 Helping ${escapeHtml(player.name)}</b>
    <div class="small">Building: ${recipe.icon} ${recipe.name} · ${Math.floor(activityProgress())}%</div>
    <div class="small">Tip when done: ${pixelIcon("gold")} ${safeTip(state.activity)}</div>
    <button class="link-button" data-help-leave>Go home early</button>`;
}

// ---------------------------------------------------------
// The Board: "Help wanted" under the requests (quests.js draws it)
// ---------------------------------------------------------
function drawHelpJobsSection() {
  // One job at a time (players' feedback 2026-12-15: too many NPC tasks). The one you're on,
  // else the first you can do, else the easiest one left. Done jobs leave the list.
  const open = todaysHelpJobs().filter((job) => !job.done);
  const next = open.find(isMyCurrentJob) || open.find((job) => !whyCantHelp(job)) || open[0];
  if (!next) return drawHireStatus() + drawFriendJobsSection() + `<h3>🔧 Help wanted</h3><p class="small">No more jobs today. Come back tomorrow!</p>`;
  const jobs = [next];
  const cards = jobs.map((job) => {
    const player = PLAYERS.find((p) => p.id === job.from);
    const recipe = RULES.crafting.recipes[job.recipe];
    const trait = getTrait(job.trait);
    const mine = isMyCurrentJob(job);
    const why = whyCantHelp(job);
    const face = player ? `<button class="portrait-button" data-talk="${player.id}" title="Talk to ${escapeHtml(player.name)}">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, player.look, "healthy")}" alt=""></button>` : "";
    const button = mine ? `<button class="craft-button" data-help-go>🔨 You're on it: go there</button>
               <button class="link-button" data-help-leave>Go home early</button>`
      : `<button class="craft-button" data-help-job="${job.slot}" ${why ? "disabled" : ""}>${why || "Go help! (" + formatTime(Math.round(activitySeconds(helpHours(job)))) + ")"}</button>`;
    return `
      <div class="quest-card help-card">
        <div class="quest-top">
          ${face}
          <div><b>${escapeHtml(player ? player.name : "A neighbor")}</b> <span class="quest-tier ${job.tier.toLowerCase()}">${job.tier}</span>
            <div class="small">"Could you build my ${recipe.name.toLowerCase()}? I have all the materials!"</div></div>
        </div>
        <div class="help-need">${furnitureThumb(job.recipe)} <span>Needs <b>${trait.icon} ${trait.name} ${job.level}</b> · you're ${myLevelFor(job)}</span></div>
        <div class="small">You get: ${pixelIcon("gold")} ${job.tip} tip · ${recipe.xp} ${trait.name} XP · ${pixelIcon("heart")} ${RULES.helpJobs.hearts}</div>
        ${button}
      </div>`;
  }).join("");
  return `
    ${drawHireStatus()}
    ${drawFriendJobsSection()}
    <h3>🔧 Help wanted</h3>
    <p class="small">Neighbors pay the materials; you bring your skill and your time. Higher level = faster.</p>
    ${cards}`;
}

// Clicks on the Board and in the job panel (one listener for both, set up below)
function helpJobsClick(event) {
  const take = event.target.closest("[data-help-job]");
  const go = event.target.closest("[data-help-go]");
  const leave = event.target.closest("[data-help-leave]");
  if (take) startHelpJob(Number(take.dataset.helpJob));
  if (go) goToHelpJob();
  if (leave) leaveHelpJob();
  if ((take || leave) && openAppId === "quests") refreshPhone();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// SECURITY: the save can be edited. Keep only sane values.
// ---------------------------------------------------------
function setupHelpJobs() {
  const h = state.help && typeof state.help === "object" ? state.help : {};
  const okDone = Array.isArray(h.done) && h.done.length === 3 && h.done.every((d) => typeof d === "boolean");
  state.help = {
    day: Number.isInteger(h.day) && okDone ? h.day : null,
    done: okDone ? h.done : [false, false, false],
    helped: Number.isInteger(h.helped) && h.helped >= 0 ? h.helped : 0,
  };
  // A help job in the save must be a real one, or it's dropped
  const a = state.activity;
  if (a && a.type === "help") {
    const from = isRealId(a.from) ? Number.isInteger(a.serverId) && Object.hasOwn(RULES.house.rooms, a.room)   // friend-helpers.js
      : [0, 1, 2].includes(a.slot) && PLAYERS.some((p) => p.id === a.from);
    const real = from && Object.hasOwn(RULES.crafting.recipes, a.recipe) && RULES.crafting.recipes[a.recipe].trait === a.trait
      && Number.isFinite(a.endsAt) && Number.isFinite(a.startedAt);
    if (!real) state.activity = null;
  }
  checkHelpDay();
  document.getElementById("phone-screen").addEventListener("click", helpJobsClick);
  document.getElementById("scene-panel").addEventListener("click", helpJobsClick);
}
