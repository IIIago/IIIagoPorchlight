// =========================================================
// STREET PROJECTS (social core steps S3-S4)
//
// The street builds things together, one project at a time:
//   🌳 the park (first) -> then the street VOTES for the next one:
//   💡 street lamps · 🌊 storm safety · 🥕 community garden · 🚏 bus stop upgrade · 🕰️ clock tower
// Each project has stages:
//   - Materials (Street app › Project, "Give 5" / "Give 20"). Your neighbors chip in over time,
//     but only up to 60% of each material: the rest needs you.
//   - Some stages also need a specialist to BUILD them: you (if you have the level: an
//     activity, you hammer in the park), or you ask a neighbor with the level.
//   - A stage done: a celebration, gold back for what you gave (not all of it), hearts,
//     and the world changes (the map, the park, your yard). The plaque remembers who helped.
//   - A project done: its EFFECT works for everyone (safer trips, fewer storms, free garden
//     things, faster trips, more hearts), and the street votes for the next one.
//   - Visit the park once a day: the neighbors there say hi (+friendship, +hearts).
// Rules: game-rules.js (RULES.streetProjects). Pictures: sprites-street.js.
//
// Saved: state.street = {
//   project: "lamps" (or null while voting / when all are done), stage: 1, startedAt,
//   given: { metal: 20 }, stagePoints: 120, builders: ["street"], npcBuild: null or { by, startedAt, endsAt },
//   finished: { park: ["street", "me", "n1", "n3", "n1"] },   // who built each stage of each done project
//   points: 900, visitDay, gardenDay, told, vote: null or { endsAt, mine: "garden" } }
//
// SECURITY NOTE: the save can be edited (a finished project, huge points...). We check it on
// load. On a street with a code, the SERVER keeps the projects, shared by everyone who lives there
// (shared-street.js, 2026-12-18): then state.street is only our copy of them.
// =========================================================

const PARK_BUILD_SPOT = { x: 330, y: 290 };   // where you hammer when you build a stage (in the park)
const SP = () => RULES.streetProjects;

function projectRules(id) {
  return Object.hasOwn(SP().projects, id) ? SP().projects[id] : null;
}

// The project being built now (its rules), or null
function currentProject() {
  return state.street.project ? projectRules(state.street.project) : null;
}

// The stage being built now, or null
function projectStage() {
  const project = currentProject();
  return project ? project.stages[state.street.stage] || null : null;
}

function projectDone(id) {
  return Object.hasOwn(state.street.finished, id);
}

// How many stages of a project are built (all of them when it's done)
function projectProgress(id) {
  if (projectDone(id)) return projectRules(id).stages.length;
  return state.street.project === id ? state.street.stage : (state.street.partial || {})[id] || 0;   // (partial: a neighbor had started it)
}

// The effect of every finished project added up: streetEffect("fasterTrips") -> 0.1
function streetEffect(name) {
  let total = 0;
  for (const id of Object.keys(state.street.finished)) {
    const value = projectRules(id) && projectRules(id).effect[name];
    if (typeof value === "number") total += value;
  }
  return total;
}

// What one unit is worth in points: its Market price (special materials: like quests)
function thingValue(thing) {
  return RULES.market.prices[thing] ? RULES.market.prices[thing][0] : RULES.quests.specialValue;
}

// Under a material: are the neighbors still giving, or is the rest up to you? (playtest 2026-12-12:
// "the project stayed at 24/40 for 6 days": the neighbors had given their whole part, 60%, and nobody said so)
function npcShareNote(npc, need, full, share = SP().npcShare) {
  if (full || share <= 0) return "";   // (a street full of friends: no made-up neighbors giving)
  const most = Math.floor(need * share);
  return npc >= most
    ? `<div class="small">🏘️ The neighbors gave all they can (${most}). <b>The rest is up to you!</b></div>`
    : `<div class="small">🏘️ The neighbors are still giving, slowly (up to ${most}).</div>`;
}

// The made-up neighbors' part of this stage: smaller on a street with real friends (shared-street.js)
const npcShareNow = () => (state.street.shared && Number.isFinite(state.street.npcShare) ? state.street.npcShare : SP().npcShare);

// How much the neighbors gave to the current stage: it grows with time, up to their share
function npcGiven(thing) {
  const stage = projectStage();
  if (!stage || !Object.hasOwn(stage.needs, thing)) return 0;
  const hours = (Date.now() - state.street.startedAt) / (RULES.secondsPerGameHour * 1000);
  return Math.floor(stage.needs[thing] * npcShareNow() * Math.min(1, Math.max(0, hours / SP().npcFillHours)));
}

// How much of a material the stage has (yours + the neighbors'), never more than it needs
function stageHave(thing) {
  const stage = projectStage();
  return Math.min(stage.needs[thing], npcGiven(thing) + (state.street.given[thing] || 0));
}

function materialsDone() {
  const stage = projectStage();
  return !!stage && Object.keys(stage.needs).every((thing) => stageHave(thing) >= stage.needs[thing]);
}

// 0-100: how far the current stage's materials are
function stagePercent() {
  const stage = projectStage();
  if (!stage) return 100;
  const needs = Object.entries(stage.needs);
  return Math.floor(needs.reduce((sum, [thing, n]) => sum + stageHave(thing) / n, 0) / needs.length * 100);
}

// Give materials. SECURITY: check the thing and the amount again.
function giveToProject(thing, amount) {
  const stage = projectStage();
  if (!stage || !isUnlocked("street") || !Object.hasOwn(stage.needs, thing)) return;
  if (!SP().giveSteps.includes(amount)) return;
  const give = Math.min(amount, amountOwned(thing), stage.needs[thing] - stageHave(thing));
  if (give <= 0) return showMessage(amountOwned(thing) <= 0 ? "You don't have any " + thingName(thing) + "." : "It has enough " + thingName(thing) + "!");
  if (streetFrozen()) return showMessage(streetFrozenText());   // shared-street.js
  if (streetShared()) return shareGive(thing, give);            // ...the street's pot, on the server
  addResource(thing, -give);
  state.street.given[thing] = (state.street.given[thing] || 0) + give;
  const points = give * thingValue(thing);
  state.street.points += points;
  state.street.stagePoints += points;
  saveState();
  updateHud();
  showMessage(currentProject().icon + " You gave " + give + " " + thingName(thing) + ". Thank you!");
  checkMaterials();
}

// The materials are all in: a stage without a build is done; with a build, say who's needed
function checkMaterials() {
  const stage = projectStage();
  if (!stage || !materialsDone()) return;
  if (!stage.build) return state.street.shared ? undefined : completeStage("street");   // (shared: the server does it)
  if (!state.street.told) {
    state.street.told = true;
    saveState();
    notify(currentProject().icon + " " + currentProject().name + " has all it needs for \"" + stage.name + "\"! Now a " + getTrait(stage.build.trait).name + " " + stage.build.level + " has to build it (Street app).");
  }
}

// ---------------------------------------------------------
// Building a stage: you, or a neighbor
// ---------------------------------------------------------

// Street neighbors who could build this stage (the best first)
function stageBuilders() {
  const build = projectStage() && projectStage().build;
  if (!build) return [];
  return PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p) && p.specialty === build.trait && p.skillLevel >= build.level)
    .sort((a, b) => b.skillLevel - a.skillLevel);
}

// Is someone building it right now?
function beingBuilt() {
  return !!state.street.npcBuild || (!!state.activity && state.activity.type === "street");
}

// Why you can't build it yourself ("" = you can)
function whyCantBuildStage() {
  const stage = projectStage();
  if (!stage || !stage.build) return "Nothing to build";
  if (streetFrozen()) return streetFrozenText();   // shared-street.js
  if (!materialsDone()) return "Materials first";
  if (beingBuilt()) return "Someone is building it";
  const level = getLevel(state.traits[stage.build.trait] || 0);
  if (level < stage.build.level) return "Needs " + getTrait(stage.build.trait).name + " " + stage.build.level + " (you're " + level + ")";
  if (tutorialActive()) return "Finish the tutorial first";
  if (state.activity) return "Busy: " + activityLabel(state.activity);   // activities.js
  return "";
}

function startStageBuild() {
  const why = whyCantBuildStage();
  if (why) return showMessage(why);
  if (streetShared()) return shareBuild();   // shared-street.js: the server says yes first
  const build = projectStage().build;
  startActivity({ type: "street", project: state.street.project, stage: state.street.stage, trait: build.trait, hours: build.hours });   // activities.js
  closePhoneIfOpen();   // help-jobs.js
  enterScene("park");
}

// Ask a neighbor with the level (it takes them the stage's hours)
function askStageBuilder() {
  if (!materialsDone() || beingBuilt()) return;
  const builder = stageBuilders()[0];
  if (!builder) return showMessage("Nobody on the street has that level yet.");
  if (streetFrozen()) return showMessage(streetFrozenText());
  if (streetShared()) return shareAskBuilder(builder);   // shared-street.js
  const now = Date.now();
  state.street.npcBuild = { by: builder.id, startedAt: now, endsAt: now + projectStage().build.hours * RULES.secondsPerGameHour * 1000 };
  saveState();
  notify("🔨 " + builder.name + " is building: " + currentProject().name + " (" + projectStage().name.toLowerCase() + ")!");
  if (currentScene === "park") drawRoom();
}

// activities.js calls this when YOUR build ends. Fills the report, returns the message.
function finishStageBuild(activity, report, levelUp) {
  if (activity.shared) return finishSharedBuild(activity, report, levelUp);
  if (activity.project !== state.street.project || activity.stage !== state.street.stage || !materialsDone()) return "🔨 The street didn't need that anymore.";
  const xp = applyHealth(Math.round(activity.hours * SP().buildXpPerHour), "xp");   // health.js
  report.xp = { amount: xp, trait: getTrait(activity.trait).name };
  state.street.points += SP().buildPoints;
  state.street.stagePoints += SP().buildPoints;
  const name = projectStage().name;
  completeStage("me", report);
  levelUp(activity.trait, addTraitXp(activity.trait, xp));
  return "🔨 You built: " + name + "! +" + xp + " XP.";
}

// The same, for the whole street: the server completes the stage, and the thank-you comes from there
function finishSharedBuild(activity, report, levelUp) {
  const stage = projectRules(activity.project).stages[activity.stage];
  const xp = applyHealth(Math.round(activity.hours * SP().buildXpPerHour), "xp");
  report.xp = { amount: xp, trait: getTrait(activity.trait).name };
  report.title = "🔨 You built: " + stage.name + "!";
  report.notes.push({ text: "Everyone on your street sees it now, with your name on the plaque." });
  shareBuildEnd(true);   // shared-street.js
  levelUp(activity.trait, addTraitXp(activity.trait, xp));
  return "🔨 You built: " + stage.name + "! +" + xp + " XP.";
}

// A stage is done! Rewards for what you gave, then the next stage (or the vote).
//   by     -> "street", "me" or a neighbor's id
//   report -> fill this report (your own build), or show a new one
function completeStage(by, report) {
  const project = currentProject();
  const projectId = state.street.project;
  const stage = projectStage();
  const gold = Math.round(state.street.stagePoints * SP().rewardGold);
  const hearts = Math.min(SP().maxHearts, Math.floor(state.street.stagePoints / SP().heartsPer));
  addGold(gold);
  if (hearts) addFriendship(hearts);   // ranking.js
  state.street.builders.push(by);
  state.street.stage++;
  state.street.given = {};
  state.street.stagePoints = 0;
  state.street.startedAt = Date.now();
  state.street.npcBuild = null;
  state.street.told = false;

  const who = by === "me" ? "you" : by === "street" ? "the whole street" : neighborName(by);
  const notes = [{ text: stage.icon + " Built by " + who + "." }];
  const projectFinished = state.street.stage >= project.stages.length;
  if (projectFinished) {   // the whole project: its effect starts, and the street votes for the next
    state.street.finished[projectId] = state.street.builders;
    state.street.project = null;
    state.street.stage = 0;
    state.street.builders = [];
    notes.push({ text: "🎉 " + project.name + " is finished! " + project.effectText });
    startVote();
    notes.push({ text: state.street.vote ? "🗳️ The street is voting for the next project (Street app)." : "🏆 Every street project is done. What a street!" });
  } else {
    notes.push({ text: "Next: " + projectStage().icon + " " + projectStage().name + "." });
  }
  notes.push({ text: gold || hearts ? "Thanks for helping: +" + gold + " gold" + (hearts ? ", +" + hearts + " hearts" : "") + "." : "Give materials to the next stage to get a thank-you gift and your name on the plaque." });
  saveState();
  updateHud();

  const title = "🎉 " + project.name + ": " + stage.name + " is done!";
  if (report) {
    report.title = title;
    report.notes.push(...notes);
  } else {
    showReport({ title, gains: gold ? [["gold", gold]].concat(hearts ? [["hearts", hearts]] : []) : [], notes, sound: "levelup" });
  }
  notify("🎉 " + project.name + ": " + stage.name + " is done! Built by " + who + ".");
  devLog("Street stage done: " + projectId + "/" + stage.id + " by " + by);
  redrawStreetScenes();
}

function redrawStreetScenes() {
  if (["park", "neighborhood", "yard"].includes(currentScene)) drawRoom();
  if (openAppId === "city") refreshPhone();
}

// ---------------------------------------------------------
// The vote for the next project
// ---------------------------------------------------------

// The projects still to build (not done, not being built)
function voteOptions() {
  return Object.keys(SP().projects).filter((id) => !projectDone(id) && id !== state.street.project);
}

function startVote() {
  const options = voteOptions();
  state.street.vote = options.length ? { endsAt: Date.now() + SP().voteHours * RULES.secondsPerGameHour * 1000, mine: null } : null;
}

// How the made-up neighbors vote (always the same for the same neighbor and round)
function npcVotes() {
  const options = voteOptions();
  const round = Object.keys(state.street.finished).length;
  const votes = {};
  for (const id of options) votes[id] = 0;
  for (const p of PLAYERS.filter((n) => isStreetNeighbor(n.id) && !isMovedOut(n))) {
    const seed = [...p.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) * 3.7 + round * 11.3;
    votes[options[Math.floor(hash(seed) * options.length)]]++;
  }
  return votes;
}

// All the votes, with yours
function voteTally() {
  // A shared street: the real votes only
  if (state.street.shared) return Object.fromEntries(voteOptions().map((id) => [id, ((state.street.vote && state.street.vote.votes) || {})[id] || 0]));
  const votes = npcVotes();
  const mine = state.street.vote && state.street.vote.mine;
  if (mine && Object.hasOwn(votes, mine)) votes[mine]++;
  return votes;
}

// Your vote. SECURITY: only a real option.
function castVote(id) {
  if (!state.street.vote || !voteOptions().includes(id)) return;
  if (streetFrozen()) return showMessage(streetFrozenText());
  if (streetShared()) return void shareVote(id).then((ok) => ok && showMessage("🗳️ You voted for " + projectRules(id).name + "!"));   // shared-street.js
  state.street.vote.mine = id;
  saveState();
  showMessage("🗳️ You voted for " + projectRules(id).name + "!");
}

// The vote ends: the most votes wins (a tie: your vote decides, or the first)
function closeVote() {
  const votes = voteTally();
  const best = Math.max(...Object.values(votes));
  const tied = Object.keys(votes).filter((id) => votes[id] === best);
  const mine = state.street.vote.mine;
  const winner = tied.includes(mine) ? mine : tied[0];
  state.street.vote = null;
  startProject(winner);
  notify("🗳️ The street voted: next project is " + projectRules(winner).icon + " " + projectRules(winner).name + "! (" + best + " votes)");
  redrawStreetScenes();
}

function startProject(id) {
  const stage = (state.street.partial || {})[id] || 0;   // usually 0 (more: started on a shared street we left)
  Object.assign(state.street, { project: id, stage, startedAt: Date.now(), given: {}, stagePoints: 0, builders: Array(stage).fill("street"), npcBuild: null, told: false });
  saveState();
}

// main.js calls this every second
function streetTick() {
  const s = state.street;
  if (streetFrozen()) return;                                  // shared-street.js: no answer from the street yet
  if (streetShared()) { sharedTick(); return checkMaterials(); }   // ...the server moves it on
  if (s.vote && Date.now() >= s.vote.endsAt) return closeVote();
  if (!projectStage()) return;
  if (s.npcBuild && Date.now() >= s.npcBuild.endsAt) return completeStage(s.npcBuild.by);
  checkMaterials();   // the neighbors' share may finish it
}

// ---------------------------------------------------------
// The garden: free things once a day (when it's built)
// ---------------------------------------------------------
function gardenReady() {
  return projectDone("garden") && state.street.gardenDay !== questDay();
}

function pickGarden() {
  if (!gardenReady()) return;
  const gifts = projectRules("garden").effect.garden;
  for (const [thing, n] of Object.entries(gifts)) addResource(thing, n);
  state.street.gardenDay = questDay();
  saveState();
  updateHud();
  notify("🥕 You picked from the community garden: " + Object.entries(gifts).map(([t, n]) => "+" + n + " " + thingName(t)).join(", ") + ".");
  playSound("reward");
}

// ---------------------------------------------------------
// The park scene
// ---------------------------------------------------------

// Who's in the park today: a few active street neighbors (more when the park is bigger)
function parkVisitors() {
  const stage = projectProgress("park");
  if (stage < 1) return [];
  const here = PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p) && activityStatus(p.lastLogin) !== "inactive");
  const start = questDay() % Math.max(1, here.length);   // a different group each day
  return [...here.slice(start), ...here.slice(0, start)].slice(0, Math.min(here.length, stage + 1));
}

// Once a day: the neighbors in the park are happy to see you
function checkParkVisit() {
  if (projectProgress("park") < 1 || state.street.visitDay === questDay()) return;
  const visitors = parkVisitors();
  if (!visitors.length) return;
  state.street.visitDay = questDay();
  const v = SP().visit;
  const hearts = v.hearts + streetEffect("visitHearts");   // the clock tower: +1
  for (const p of visitors) addNeighborPoints(p.id, v.friendship);   // neighbors.js
  addFriendship(hearts);
  saveState();
  updateHud();
  notify("🌳 A nice time at the park with " + visitors.map((p) => p.name).join(", ") + ": +" + v.friendship + " friendship each, +" + hearts + " heart" + (hearts > 1 ? "s" : "") + ".");
}

// The neighbors, the garden, the clock tower and a builder at work
function drawParkExtras(roomEl) {
  drawGardenInPark(roomEl, shownProgress("garden"));     // sprites-street.js (shownProgress: ours, or the street we visit)
  drawTowerInPark(roomEl, shownProgress("monument"));
  if (guestStreet) return drawParkTogether(roomEl);      // street-visit.js: no made-up neighbors of ours there
  const spots = [[150, 300], [420, 296], [600, 330], [370, 380], [90, 250], [600, 270]];   // (not on the swing, the merry-go-round, the blanket)
  parkVisitors().forEach((p, i) => drawNeighborStanding(roomEl, p.id, spots[i][0], spots[i][1] - 48));
  drawParkTogether(roomEl);   // park-together.js: the swing, the merry-go-round, the picnic, pets
  const npcBuild = state.street.npcBuild;
  if (npcBuild) {
    // (a real neighbor: live.js draws them, always hammering. Two pictures of one person was a bug.)
    const el = isRealId(npcBuild.by) ? null : drawNeighborStanding(roomEl, npcBuild.by, PARK_BUILD_SPOT.x - 40, PARK_BUILD_SPOT.y - 48);
    if (el) { el.classList.add("hire-helper"); el.querySelector(".neighbor-bubble").textContent = "🔨"; }
  }
}

// The real neighbor building in our park now, while we're there: their user id, or null
function parkBuilderId() {
  const build = state.street.npcBuild;
  if (currentScene !== "park" || guestStreet || !build || !isRealId(build.by) || !livePerson(userIdOf(build.by))) return null;
  return userIdOf(build.by) === myUserId() ? null : userIdOf(build.by);
}

SCENES.park = {
  outdoor: true,
  info: () => (guestStreet ? "The park on " + guestStreetName() + ". You're a guest: have fun!" : projectProgress("park") < 1 ? "The empty lot. The street wants a park here!" : "The park: " + projectProgress("park") + " of " + projectRules("park").stages.length + " stages built"),
  picture: () => drawParkScene(shownProgress("park"), weatherLook(), currentSeason(), skyTime()),   // the yard's sky and seasons
  objects: () => [],
  colors: () => ({}),
  hotspots: [
    { x: 280, y: 184, w: 80, h: 60, title: "The street's projects (Street app)",
      click: () => (guestStreet ? showMessage("The people who live here build this. You're a guest: just enjoy it!") : openAppTab("city", "park")) },
  ],
  extras: (roomEl) => drawParkExtras(roomEl),
  walkArea: { x1: 12, x2: 628, y1: 236, y2: 394 },
  wanderArea: { x1: 60, x2: 580, y1: 250, y2: 380 },
  entrySpot: { x: 20, y: 340 },
  exitSpot: { x: 20, y: 340 },
  doorSpot: { x: 20, y: 340 },
};

// Goes to the park (from the map or the app)
function visitPark() {
  if (!isUnlocked("street")) return showLocked("street");   // unlocks.js
  closePhoneIfOpen();
  enterScene("park");
  checkParkVisit();
}

// The map: the park strip (click to go), lamps, drains and trees, the clock tower (neighborhood.js)
function drawStreetOnMap(roomEl) {
  if (currentNeighborhood !== MY_NEIGHBORHOOD && !guestStreet) return;
  drawLampsOnMap(roomEl, shownProgress("lamps"), projectRules("lamps").stages.length);   // sprites-street.js
  drawDrainsOnMap(roomEl, shownProgress("drains"));
  drawTowerOnMap(roomEl, shownProgress("monument"));
  if (!guestStreet) drawHolidayGarland(roomEl, STREETS.map((s) => s.top - 4));   // holiday-project.js: the street is decorated
  if (!guestStreet) drawWeekFlags(roomEl, STREETS.map((s) => s.top - 4));        // weekly-goal.js: the week's goal is reached
  if (!isUnlocked("street") && !guestStreet) return;
  const el = document.createElement("button");
  el.className = "scene-extra park-area";
  el.style.left = worldX(0);
  el.style.top = worldY(342);
  el.style.width = worldX(640);
  el.style.height = worldY(58);
  el.title = "Go to the park";
  const park = shownProgress("park");
  el.innerHTML = `<span class="park-label">🌳 ${park >= projectRules("park").stages.length ? "The park" : "Park " + park + "/" + projectRules("park").stages.length}</span>`;
  el.addEventListener("click", () => (guestStreet ? goToGuestPark() : visitPark()));   // street-visit.js
  roomEl.appendChild(el);
}

// Your yard: the bus stop upgrade and your street lamp (scenes.js: the yard's extras)
function drawStreetInYard(roomEl) {
  drawBusStopUpgrade(roomEl, projectProgress("busStop"));          // sprites-street.js
  drawYardLamp(roomEl, projectProgress("lamps"), projectRules("lamps").stages.length);
  drawHolidayGarland(roomEl, [306]);   // holiday-project.js: over the sidewalk
  drawWeekFlags(roomEl, [306]);        // weekly-goal.js
}

// The park stage the map shows (scenes.js). Other neighborhoods have a whole park.
function mapParkStage() {
  if (guestStreet) return shownProgress("park");   // street-visit.js
  return currentNeighborhood === MY_NEIGHBORHOOD ? projectProgress("park") : projectRules("park").stages.length;
}

// Trips with the bus stop upgrade are shorter (activities.js, outside.js)
function tripSeconds(hours) {
  return activitySeconds(hours) * (1 - streetEffect("fasterTrips"));
}

// The panel in the park scene (neighborhood.js asks every second)
function drawParkPanel(panel) {
  panel.hidden = false;
  if (guestStreet) return drawGuestParkPanel(panel);   // street-visit.js
  const project = currentProject();
  const stage = projectStage();
  const signature = ["park", state.street.project, state.street.stage, stagePercent(), beingBuilt(), !!state.street.vote, gardenReady(), canInviteToPark()].join("|");
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  const now = state.street.vote ? "🗳️ The street is voting for the next project!"
    : project ? project.icon + " " + project.name + ": " + stage.name + " · " + stagePercent() + "%" + (beingBuilt() ? " · building..." : "")
    : "Every project is done! 🎉";
  panel.innerHTML = `
    <b>🌳 The street's projects</b>
    <div class="small">${now}</div>
    ${gardenReady() ? `<button class="link-button" data-garden-pick>🥕 Pick from the garden</button>` : ""}
    <button class="link-button" data-park-open>See the project</button>
    ${canInviteToPark() ? `<button class="link-button" data-park-invite>💌 Invite a friend from another street</button>` : ""}`;
}
const canInviteToPark = () => realFriendsOn() && !!street.code && farFriends().length > 0;   // street-visit.js

// ---------------------------------------------------------
// The Street app: 🏗️ Project and 🏆 Plaque
// ---------------------------------------------------------
function drawStreetTab() {
  if (!shared.notReady) loadSharedStreet();   // shared-street.js: look again (or for the first time)
  let html = `<p class="small">${state.street.shared ? "Your whole street builds this together: one pot, one park. Everyone who helps gets a thank-you!" : "The street builds things together. Neighbors give a part; the rest needs you!"}</p>
    ${streetFrozen() ? `<p class="small">⏳ ${streetFrozenText()}</p>` : ""}
    <button class="craft-button" data-park-visit>🌳 Go to the park</button>
    ${gardenReady() ? `<button class="craft-button" data-garden-pick>🥕 Pick from the garden (free, once a day)</button>` : ""}`;

  // Voting?
  const vote = state.street.vote;
  if (vote) {
    const votes = voteTally();
    const left = Math.max(0, Math.ceil((vote.endsAt - Date.now()) / 1000));
    html += `<h3>🗳️ Vote: what do we build next?</h3>
      <p class="small">The vote ends in <b>${formatTime(left)}</b>. ${vote.mine ? "You voted for " + projectRules(vote.mine).name + "." : "Your vote counts!"}</p>`;
    for (const id of voteOptions()) {
      const p = projectRules(id);
      html += `
        <div class="quest-card ${vote.mine === id ? "chosen-vote" : ""}">
          <b>${p.icon} ${p.name}</b> <span class="small">· ${votes[id]} vote${votes[id] === 1 ? "" : "s"}</span>
          <div class="small">${p.text}</div>
          <div class="small">✨ ${p.effectText}</div>
          <button class="craft-button" data-street-vote="${id}" ${vote.mine === id ? "disabled" : ""}>${vote.mine === id ? "✅ Your vote" : "Vote"}</button>
        </div>`;
    }
  }

  // The project being built
  const project = currentProject();
  const stage = projectStage();
  if (project && stage) {
    const strip = project.stages.map((s, i) => `<span class="park-step ${i < state.street.stage ? "done" : i === state.street.stage ? "now" : ""}" title="${s.name}">${i < state.street.stage ? "✅" : s.icon}</span>`).join("");
    const rows = Object.entries(stage.needs).map(([thing, need]) => {
      const have = stageHave(thing);
      const full = have >= need;
      const buttons = SP().giveSteps.map((n) =>
        `<button class="look-chip" data-park-give="${thing}:${n}" ${full || amountOwned(thing) <= 0 ? "disabled" : ""}>Give ${n}</button>`).join("");
      return `
        <div class="park-need">
          <div>${pixelIcon(thing)} <b>${have} / ${need}</b> ${thingName(thing)} <span class="small">${state.street.shared ? `(you have ${amountOwned(thing)})` : `(neighbors gave ${npcGiven(thing)}, you gave ${state.street.given[thing] || 0}, you have ${amountOwned(thing)})`}</span></div>
          ${state.street.shared ? "" : npcShareNote(npcGiven(thing), need, full)}
          <div class="progress"><div style="width: ${(have / need) * 100}%"></div></div>
          ${full ? `<div class="small">✅ Enough!</div>` : `<div class="look-chips">${buttons}</div>`}
        </div>`;
    }).join("");

    let build = "";
    if (stage.build) {
      const trait = getTrait(stage.build.trait);
      const npc = state.street.npcBuild;
      if (npc) {
        const pct = Math.min(100, Math.floor((Date.now() - npc.startedAt) / (npc.endsAt - npc.startedAt) * 100));
        build = `<p class="small">🔨 <b data-no-translate>${escapeHtml(streetBuilderName(npc.by))}</b> is building it: ${pct}%</p>`;
      } else if (state.activity && state.activity.type === "street") {
        build = `<p class="small">🔨 <b>You</b> are building it!</p><button class="craft-button" data-park-visit>Go there</button>`;
      } else {
        const why = whyCantBuildStage();
        const helper = stageBuilders()[0];
        build = `
          <p class="small">Then a <b>${trait.icon} ${trait.name} ${stage.build.level}</b> builds it (${stage.build.hours} hours).</p>
          <button class="craft-button" data-park-build ${why ? "disabled" : ""}>${why || "🔨 Build it yourself (+" + SP().buildPoints + " points, XP)"}</button>
          ${helper && materialsDone() ? `<button class="link-button" data-park-ask>Ask ${escapeHtml(helper.name)} (${trait.name} ${helper.skillLevel}) to build it</button>` : ""}`;
      }
    }
    html += `
      <h3>${project.icon} ${project.name}</h3>
      <p class="small">${project.text} When it's done: <b>${project.effectText}</b></p>
      <div class="park-steps">${strip}</div>
      <h3>${stage.icon} Stage ${state.street.stage + 1}: ${stage.name}</h3>
      <p class="small">${stage.text}</p>
      ${rows}
      ${build}
      <p class="small">You gave <b>${state.street.stagePoints}</b> points to this stage. When it's done:
        +${Math.round(state.street.stagePoints * SP().rewardGold)} gold back and +${Math.min(SP().maxHearts, Math.floor(state.street.stagePoints / SP().heartsPer))} hearts.</p>`;
  } else if (!vote) {
    html += `<p><b>🏆 Every street project is done!</b> What a street.</p>`;
  }
  html += drawHolidayProjectHtml();   // holiday-project.js: only during a holiday (your own, so it comes after the street's)

  // What the street already built
  const done = Object.keys(state.street.finished);
  if (done.length) {
    html += `<h3>✅ Built by the street</h3><ul class="profile-list">${done.map((id) =>
      `<li><span>${projectRules(id).icon} ${projectRules(id).name}</span> <b>${projectRules(id).effectText}</b></li>`).join("")}</ul>`;
  }
  return html;
}

// A made-up neighbor's share of what the street gave (always the same for the same neighbor)
function npcStreetPoints(player) {
  const street = PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p));
  const weight = (p) => 0.5 + hash(p.id.length * 7.3 + p.lastLogin % 97);
  const total = street.reduce((sum, p) => sum + weight(p), 0);
  const stagesBuilt = [];
  for (const id of Object.keys(state.street.finished)) stagesBuilt.push(...projectRules(id).stages);
  if (currentProject()) stagesBuilt.push(...currentProject().stages.slice(0, state.street.stage));
  let points = 0;
  for (const stage of stagesBuilt) {
    const value = Object.entries(stage.needs).reduce((sum, [thing, n]) => sum + n * thingValue(thing), 0);
    points += value * SP().npcShare * weight(player) / total;
  }
  return Math.round(points);
}

function drawPlaqueTab() {
  const who = (by) => escapeHtml(streetBuilderName(by));   // shared-street.js
  const lines = [];
  const projects = Object.entries(state.street.finished);
  if (state.street.project) projects.push([state.street.project, state.street.builders]);
  for (const [id, builders] of projects) {
    builders.forEach((by, i) => lines.push(`<li><span>${projectRules(id).stages[i].icon} ${projectRules(id).stages[i].name}</span> <b>built by ${who(by)}</b></li>`));
  }
  // A shared street: the real people who helped. Alone: the made-up neighbors, with their part
  const people = state.street.shared ? (shared.info ? shared.info.helpers.filter((h) => h.id !== "me") : [])
    : PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p)).map((p) => ({ name: p.name, points: npcStreetPoints(p) }));
  people.push({ name: "You", points: state.street.points, me: true });
  const ranked = people.filter((p) => p.points > 0 || p.me).sort((a, b) => b.points - a.points);
  const top = ranked.slice(0, 8);
  const myRank = ranked.findIndex((p) => p.me);
  if (myRank >= 8) top.push({ ...ranked[myRank], name: "You (#" + (myRank + 1) + ")" });   // you always see yourself
  return `
    <p class="small">🏆 The street's plaque: everyone who helped build it.</p>
    <h3>Who gave the most</h3>
    <ol class="park-plaque">${top.map((p) => `<li class="${p.me ? "me" : ""}">${escapeHtml(p.name)} <b>${p.points}</b></li>`).join("") || "<li>Nobody yet.</li>"}</ol>
    <h3>Built</h3>
    <ul class="profile-list">${lines.join("") || "<li><span>Nothing built yet. Be the first!</span></li>"}</ul>`;
}

// Clicks in the phone and in the park's panel
function streetClick(event) {
  const give = event.target.closest("[data-park-give]");
  const build = event.target.closest("[data-park-build]");
  const ask = event.target.closest("[data-park-ask]");
  const visit = event.target.closest("[data-park-visit]");
  const open = event.target.closest("[data-park-open]");
  const vote = event.target.closest("[data-street-vote]");
  const garden = event.target.closest("[data-garden-pick]");
  if (give) {
    const [thing, amount] = give.dataset.parkGive.split(":");
    giveToProject(thing, Number(amount));
  }
  if (build) startStageBuild();
  if (ask) askStageBuilder();
  if (visit) {
    if (state.activity && state.activity.type === "street") { closePhoneIfOpen(); enterScene("park"); }
    else visitPark();
  }
  if (open) openAppTab("city", "park");
  if (event.target.closest("[data-park-invite]")) openAppTab("porch", "street");   // street-visit.js: "Visits between streets"
  if (vote) castVote(vote.dataset.streetVote);
  if (garden) pickGarden();
  if ((give || ask || vote || garden) && openAppId === "city") refreshPhone();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// SECURITY: the save can be edited. Keep only sane values.
// ---------------------------------------------------------
function setupStreet() {
  cleanStreetSave();
  document.getElementById("phone-screen").addEventListener("click", streetClick);
  document.getElementById("scene-panel").addEventListener("click", streetClick);
}

function cleanStreetSave() {
  // A save from the park-only version (state.park): move it over
  if (!state.street && state.park && typeof state.park === "object") {
    const p = state.park;
    const parkStages = SP().projects.park.stages.length;
    state.street = Number.isInteger(p.stage) && p.stage >= parkStages
      ? { project: null, finished: { park: p.builders }, points: p.points }
      : { project: "park", stage: p.stage, startedAt: p.startedAt, given: p.given, stagePoints: p.stagePoints, builders: p.builders, npcBuild: p.npcBuild, points: p.points };
  }
  delete state.park;

  const s = state.street && typeof state.street === "object" ? state.street : {};
  const okInt = (n) => Number.isInteger(n) && n >= 0;
  const okReal = (b) => typeof b === "string" && /^u-[0-9a-f-]{36}$/.test(b);   // a real neighbor (shared-street.js)
  const okBuilders = (list, count) => Array.isArray(list) && list.length === count
    && list.every((b) => b === "me" || b === "street" || okReal(b) || PLAYERS.some((p) => p.id === b));
  // Finished projects: real ids, with a builder for every stage
  const finished = {};
  if (s.finished && typeof s.finished === "object") {
    for (const id of Object.keys(SP().projects)) {
      if (Object.hasOwn(s.finished, id) && okBuilders(s.finished[id], SP().projects[id].stages.length)) finished[id] = s.finished[id];
    }
  }
  // The project being built: a real one, not done, and the park first
  let project = typeof s.project === "string" && projectRules(s.project) && !Object.hasOwn(finished, s.project) ? s.project : null;
  if (!Object.hasOwn(finished, SP().first)) project = SP().first;
  const stages = project ? SP().projects[project].stages : [];
  const stage = project && okInt(s.stage) && s.stage < stages.length && okBuilders(s.builders, s.stage) ? s.stage : 0;
  const sameProject = project === s.project && stage === s.stage;
  const given = {};
  if (sameProject && s.given && typeof s.given === "object") {
    for (const thing of Object.keys(stages[stage].needs)) {
      if (Object.hasOwn(s.given, thing) && okInt(s.given[thing])) given[thing] = Math.min(s.given[thing], stages[stage].needs[thing]);
    }
  }
  const npc = s.npcBuild;
  const npcOk = sameProject && npc && typeof npc === "object" && (npc.by === "me" || okReal(npc.by) || PLAYERS.some((p) => p.id === npc.by)) && Number.isFinite(npc.startedAt) && Number.isFinite(npc.endsAt);
  const vote = !project && s.vote && typeof s.vote === "object" && Number.isFinite(s.vote.endsAt) ? s.vote : null;
  // Our copy of a shared street (shared-street.js): the server's answer replaces it in a moment
  const sharedCode = typeof s.shared === "string" && /^[A-Z0-9]{6}$/.test(s.shared) ? s.shared : null;
  const partial = {}, votes = {};
  for (const [id, rules] of Object.entries(SP().projects)) {
    if (isObject(s.partial) && okInt(s.partial[id]) && s.partial[id] < rules.stages.length && !finished[id]) partial[id] = s.partial[id];
    if (sharedCode && vote && isObject(vote.votes) && okInt(vote.votes[id])) votes[id] = vote.votes[id];
  }
  state.street = {
    shared: sharedCode, partial,
    npcShare: sharedCode && Number.isFinite(s.npcShare) ? Math.max(0, Math.min(1, s.npcShare)) : null,
    togetherDay: Number.isInteger(s.togetherDay) ? s.togetherDay : null,   // park-together.js
    project, stage,
    startedAt: sameProject && Number.isFinite(s.startedAt) && s.startedAt <= Date.now() ? s.startedAt : Date.now(),
    given,
    stagePoints: sameProject && okInt(s.stagePoints) ? s.stagePoints : 0,
    builders: sameProject ? s.builders.slice() : [],
    npcBuild: npcOk ? npc : null,
    finished,
    points: okInt(s.points) ? s.points : 0,
    visitDay: Number.isInteger(s.visitDay) ? s.visitDay : null,
    gardenDay: Number.isInteger(s.gardenDay) ? s.gardenDay : null,
    told: sameProject && s.told === true,
    vote: vote ? { endsAt: vote.endsAt, mine: typeof vote.mine === "string" && projectRules(vote.mine) ? vote.mine : null, votes } : null,
  };
  // No project and no vote, but projects left? Start a vote.
  if (!sharedCode && !state.street.project && !state.street.vote && voteOptions().length) startVote();
  // Your own build in the save must be for the stage now
  const a = state.activity;
  if (a && a.type === "street" && a.shared && projectRules(a.project) && (projectRules(a.project).stages[a.stage] || {}).build) return;   // (the street may have moved on: you still get your XP)
  if (a && a.type === "street" && (a.project !== state.street.project || a.stage !== state.street.stage || !projectStage() || !projectStage().build)) state.activity = null;
}

// Dev panel cheats
function devStreet(action) {
  if (state.street.shared) return showMessage("This street is shared: its projects are on the server.");
  const stage = projectStage();
  if (action === "share") state.street.startedAt = Date.now() - SP().npcFillHours * RULES.secondsPerGameHour * 1000;
  if (action === "fill" && stage) for (const thing in stage.needs) state.street.given[thing] = stage.needs[thing] - npcGiven(thing);
  if (action === "build" && state.street.npcBuild) state.street.npcBuild.endsAt = Date.now();
  if (action === "vote" && state.street.vote) state.street.vote.endsAt = Date.now();
  if (action === "reset") { state.street = null; cleanStreetSave(); }
  saveState();
  redrawStreetScenes();
  devLog("Street: " + action);
}
