// =========================================================
// STREET PROJECTS, part 1: THE PARK (social core step S3)
//
// The empty lot at the bottom of your street becomes a park, built by the whole street
// in 5 stages: clean the lot -> paths and benches -> playground -> pond and fountain -> dog park.
//   - Each stage needs materials (Street app › Park, "Give 5" / "Give 20").
//     Your neighbors chip in over time, but only up to 60% of each material: the rest needs you.
//   - Stages 2-5 also need a specialist to BUILD them: you (if you have the level: it's an
//     activity, like a trip), or you ask a neighbor with the level.
//   - A stage done: a celebration, gold back for what you gave (not all of it), hearts,
//     and the map and the park change for everyone. The plaque remembers who helped.
//   - Visit the park once a day: the neighbors there say hi (+friendship, +hearts).
// The rules are in game-rules.js (RULES.streetProjects). The pictures: sprites-park.js.
//
// Saved: state.park = { stage: 1, startedAt, given: { wood: 20 }, points: 340, stagePoints: 120,
//                       builders: ["street", "me"], npcBuild: null or { by, startedAt, endsAt }, visitDay }
//   given       -> what YOU gave to the current stage
//   points      -> everything you ever gave (a point = what it costs in the Market), for the plaque
//   builders    -> who finished each stage: "street" (everyone), "me", or a neighbor's id
//
// SECURITY NOTE: the save can be edited (a finished park, a huge "points"...). We check it on
// load. Later the SERVER keeps the street's project: it's shared by everyone on the street.
// =========================================================

const PARK_BUILD_SPOT = { x: 330, y: 290 };   // where you hammer when you build a stage
const PARK = () => RULES.streetProjects.park;

// The stage being built now, or null when the park is finished
function parkStage() {
  return PARK().stages[state.park.stage] || null;
}

function parkFinished() {
  return state.park.stage >= PARK().stages.length;
}

// What one unit is worth in points: its Market price (special materials: like quests)
function thingValue(thing) {
  return RULES.market.prices[thing] ? RULES.market.prices[thing][0] : RULES.quests.specialValue;
}

// How much the neighbors gave to the current stage: it grows with time, up to their share
function parkNpcGiven(thing) {
  const stage = parkStage();
  if (!stage || !Object.hasOwn(stage.needs, thing)) return 0;
  const sp = RULES.streetProjects;
  const hours = (Date.now() - state.park.startedAt) / (RULES.secondsPerGameHour * 1000);
  return Math.floor(stage.needs[thing] * sp.npcShare * Math.min(1, Math.max(0, hours / sp.npcFillHours)));
}

// How much of a material the stage has (yours + the neighbors'), never more than it needs
function parkHave(thing) {
  const stage = parkStage();
  return Math.min(stage.needs[thing], parkNpcGiven(thing) + (state.park.given[thing] || 0));
}

function parkMaterialsDone() {
  const stage = parkStage();
  return !!stage && Object.keys(stage.needs).every((thing) => parkHave(thing) >= stage.needs[thing]);
}

// 0-100: how far the current stage's materials are
function parkPercent() {
  const stage = parkStage();
  if (!stage) return 100;
  const needs = Object.entries(stage.needs);
  return Math.floor(needs.reduce((sum, [thing, n]) => sum + parkHave(thing) / n, 0) / needs.length * 100);
}

// Give materials to the park. SECURITY: check the thing and the amount again.
function giveToPark(thing, amount) {
  const stage = parkStage();
  if (!stage || !isUnlocked("street") || !Object.hasOwn(stage.needs, thing)) return;
  if (!RULES.streetProjects.giveSteps.includes(amount)) return;
  const give = Math.min(amount, amountOwned(thing), stage.needs[thing] - parkHave(thing));
  if (give <= 0) return showMessage(amountOwned(thing) <= 0 ? "You don't have any " + thingName(thing) + "." : "The park has enough " + thingName(thing) + "!");
  addResource(thing, -give);
  state.park.given[thing] = (state.park.given[thing] || 0) + give;
  const points = give * thingValue(thing);
  state.park.points += points;
  state.park.stagePoints += points;
  saveState();
  updateHud();
  showMessage("🌳 You gave " + give + " " + thingName(thing) + " to the park. Thank you!");
  checkParkMaterials();
}

// The materials are all in: a stage without a build is done; with a build, say who's needed
function checkParkMaterials() {
  const stage = parkStage();
  if (!stage || !parkMaterialsDone()) return;
  if (!stage.build) return completeParkStage("street");
  if (!state.park.told) {
    state.park.told = true;
    saveState();
    notify("🌳 The park has all it needs for \"" + stage.name + "\"! Now a " + getTrait(stage.build.trait).name + " " + stage.build.level + " has to build it (Street app).");
  }
}

// ---------------------------------------------------------
// Building a stage: you, or a neighbor
// ---------------------------------------------------------

// Street neighbors who could build this stage (the best first)
function parkBuilders() {
  const build = parkStage() && parkStage().build;
  if (!build) return [];
  return PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p) && p.specialty === build.trait && p.skillLevel >= build.level)
    .sort((a, b) => b.skillLevel - a.skillLevel);
}

// Is someone building it right now?
function parkBeingBuilt() {
  return !!state.park.npcBuild || (!!state.activity && state.activity.type === "park");
}

// Why you can't build it yourself ("" = you can)
function whyCantBuildPark() {
  const stage = parkStage();
  if (!stage || !stage.build) return "Nothing to build";
  if (!parkMaterialsDone()) return "Materials first";
  if (parkBeingBuilt()) return "Someone is building it";
  const level = getLevel(state.traits[stage.build.trait] || 0);
  if (level < stage.build.level) return "Needs " + getTrait(stage.build.trait).name + " " + stage.build.level + " (you're " + level + ")";
  if (tutorialActive()) return "Finish the tutorial first";
  if (state.activity) return "Busy: one thing at a time";
  return "";
}

function startParkBuild() {
  const why = whyCantBuildPark();
  if (why) return showMessage(why);
  const build = parkStage().build;
  startActivity({ type: "park", stage: state.park.stage, trait: build.trait, hours: build.hours });   // activities.js
  closePhoneIfOpen();   // help-jobs.js
  enterScene("park");
}

// Ask a neighbor with the level (it takes them the stage's hours)
function askParkBuilder() {
  if (!parkMaterialsDone() || parkBeingBuilt()) return;
  const builder = parkBuilders()[0];
  if (!builder) return showMessage("Nobody on the street has that level yet.");
  const now = Date.now();
  state.park.npcBuild = { by: builder.id, startedAt: now, endsAt: now + parkStage().build.hours * RULES.secondsPerGameHour * 1000 };
  saveState();
  notify("🔨 " + builder.name + " is building the park's " + parkStage().name.toLowerCase() + "!");
  if (currentScene === "park") drawRoom();
}

// activities.js calls this when YOUR build ends. Fills the report, returns the message.
function finishParkBuild(activity, report, levelUp) {
  if (activity.stage !== state.park.stage || !parkMaterialsDone()) return "🌳 The park didn't need that anymore.";
  const xp = applyHealth(Math.round(activity.hours * RULES.streetProjects.buildXpPerHour), "xp");   // health.js
  report.xp = { amount: xp, trait: getTrait(activity.trait).name };
  state.park.points += RULES.streetProjects.buildPoints;
  state.park.stagePoints += RULES.streetProjects.buildPoints;
  const name = parkStage().name;
  completeParkStage("me", report);
  levelUp(activity.trait, addTraitXp(activity.trait, xp));
  return "🌳 You built the park's " + name.toLowerCase() + "! +" + xp + " XP.";
}

// A stage is done! Rewards for what you gave, and the next stage starts.
//   by     -> "street", "me" or a neighbor's id
//   report -> fill this report (your own build), or show a new one
function completeParkStage(by, report) {
  const stage = parkStage();
  const sp = RULES.streetProjects;
  const gold = Math.round(state.park.stagePoints * sp.rewardGold);
  const hearts = Math.min(sp.maxHearts, Math.floor(state.park.stagePoints / sp.heartsPer));
  addGold(gold);
  if (hearts) addFriendship(hearts);   // ranking.js
  state.park.builders.push(by);
  state.park.stage++;
  state.park.given = {};
  state.park.stagePoints = 0;
  state.park.startedAt = Date.now();
  state.park.npcBuild = null;
  state.park.told = false;
  saveState();
  updateHud();

  const who = by === "me" ? "you" : by === "street" ? "the whole street" : neighborName(by);
  const notes = [{ text: stage.icon + " Built by " + who + ". " + (parkFinished() ? "The park is finished! 🎉" : "Next: " + parkStage().icon + " " + parkStage().name + ".") }];
  notes.push({ text: gold || hearts ? "Thanks for helping: +" + gold + " gold" + (hearts ? ", +" + hearts + " hearts" : "") + "." : "Give materials to the next stage to get a thank-you gift and your name on the plaque." });
  if (report) {
    report.title = "🎉 The park: " + stage.name + " is done!";
    report.notes.push(...notes);
  } else {
    showReport({ title: "🎉 The park: " + stage.name + " is done!", gains: gold ? [["gold", gold]].concat(hearts ? [["hearts", hearts]] : []) : [], notes, sound: "levelup" });
  }
  notify("🎉 The park: " + stage.name + " is done! Built by " + who + ".");
  devLog("Park stage done: " + stage.id + " by " + by);
  if (currentScene === "park" || currentScene === "neighborhood") drawRoom();
  if (openAppId === "city") refreshPhone();
}

// main.js calls this every second
function parkTick() {
  const stage = parkStage();
  if (!stage) return;
  if (state.park.npcBuild && Date.now() >= state.park.npcBuild.endsAt) return completeParkStage(state.park.npcBuild.by);
  checkParkMaterials();   // the neighbors' share may finish it
}

// ---------------------------------------------------------
// The park scene
// ---------------------------------------------------------

// Who's in the park today: a few active street neighbors (more when the park is bigger)
function parkVisitors() {
  if (state.park.stage < 1) return [];
  const here = PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p) && activityStatus(p.lastLogin) !== "inactive");
  const start = questDay() % Math.max(1, here.length);   // a different group each day
  return [...here.slice(start), ...here.slice(0, start)].slice(0, Math.min(here.length, state.park.stage + 1));
}

// Once a day: the neighbors in the park are happy to see you
function checkParkVisit() {
  if (state.park.stage < 1 || state.park.visitDay === questDay()) return;
  const visitors = parkVisitors();
  if (!visitors.length) return;
  state.park.visitDay = questDay();
  const v = RULES.streetProjects.visit;
  for (const p of visitors) addNeighborPoints(p.id, v.friendship);   // neighbors.js
  addFriendship(v.hearts);
  saveState();
  updateHud();
  notify("🌳 A nice time at the park with " + visitors.map((p) => p.name).join(", ") + ": +" + v.friendship + " friendship each, +" + v.hearts + " heart.");
}

// The neighbors in the park, and a builder at work
function drawParkExtras(roomEl) {
  const spots = [[150, 300], [420, 296], [560, 330], [240, 360], [90, 250], [500, 250]];
  parkVisitors().forEach((p, i) => drawNeighborStanding(roomEl, p.id, spots[i][0], spots[i][1] - 48));
  const npcBuild = state.park.npcBuild;
  if (npcBuild) {
    const el = drawNeighborStanding(roomEl, npcBuild.by, PARK_BUILD_SPOT.x - 40, PARK_BUILD_SPOT.y - 48);
    if (el) { el.classList.add("hire-helper"); el.querySelector(".neighbor-bubble").textContent = "🔨"; }
  }
}

SCENES.park = {
  outdoor: true,
  info: () => (state.park.stage < 1 ? "The empty lot. The street wants a park here!" : "The park: " + state.park.stage + " of " + PARK().stages.length + " stages built"),
  picture: () => drawParkScene(state.park.stage, currentWeather() === "rainy"),
  objects: () => [],
  colors: () => ({}),
  hotspots: [
    { x: 280, y: 184, w: 80, h: 60, title: "The park's project (Street app)", click: () => openAppTab("city", "park") },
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

// The park on the neighborhood map: a clickable strip at the bottom (neighborhood.js)
function drawParkOnMap(roomEl) {
  if (currentNeighborhood !== MY_NEIGHBORHOOD || !isUnlocked("street")) return;
  const el = document.createElement("button");
  el.className = "scene-extra park-area";
  el.style.left = worldX(0);
  el.style.top = worldY(342);
  el.style.width = worldX(640);
  el.style.height = worldY(58);
  el.title = "Go to the park";
  el.innerHTML = `<span class="park-label">🌳 ${parkFinished() ? "The park" : "Park " + state.park.stage + "/" + PARK().stages.length}</span>`;
  el.addEventListener("click", visitPark);
  roomEl.appendChild(el);
}

// The stage the map shows (neighborhood.js / scenes.js)
function mapParkStage() {
  return currentNeighborhood === MY_NEIGHBORHOOD ? state.park.stage : PARK().stages.length;
}

// The panel in the park scene (neighborhood.js asks every second)
function drawParkPanel(panel) {
  panel.hidden = false;
  const stage = parkStage();
  const signature = "park|" + state.park.stage + "|" + parkPercent() + "|" + parkBeingBuilt();
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  panel.innerHTML = `
    <b>🌳 ${PARK().name}</b>
    <div class="small">${stage ? "Now: " + stage.icon + " " + stage.name + " · " + parkPercent() + "%" + (parkBeingBuilt() ? " · building..." : "") : "Finished! 🎉"}</div>
    <button class="link-button" data-park-open>See the project</button>`;
}

// ---------------------------------------------------------
// The Street app
// ---------------------------------------------------------
function drawParkTab() {
  const stages = PARK().stages;
  const strip = stages.map((s, i) => `<span class="park-step ${i < state.park.stage ? "done" : i === state.park.stage ? "now" : ""}" title="${s.name}">${i < state.park.stage ? "✅" : s.icon}</span>`).join("");
  let html = `
    <p class="small">The empty lot at the bottom of the street is becoming a park, and everyone helps.
      Neighbors give a part; the rest needs you!</p>
    <div class="park-steps">${strip}</div>
    <button class="craft-button" data-park-visit>🌳 Go to the park</button>`;
  const stage = parkStage();
  if (!stage) return html + `<p><b>🎉 The park is finished!</b> Visit it every day to meet your neighbors there.</p>`;

  const rows = Object.entries(stage.needs).map(([thing, need]) => {
    const have = parkHave(thing);
    const full = have >= need;
    const buttons = RULES.streetProjects.giveSteps.map((n) =>
      `<button class="look-chip" data-park-give="${thing}:${n}" ${full || amountOwned(thing) <= 0 ? "disabled" : ""}>Give ${n}</button>`).join("");
    return `
      <div class="park-need">
        <div>${pixelIcon(thing)} <b>${have} / ${need}</b> ${thingName(thing)} <span class="small">(you gave ${state.park.given[thing] || 0}, you have ${amountOwned(thing)})</span></div>
        <div class="progress"><div style="width: ${(have / need) * 100}%"></div></div>
        ${full ? `<div class="small">✅ Enough!</div>` : `<div class="look-chips">${buttons}</div>`}
      </div>`;
  }).join("");

  let build = "";
  if (stage.build) {
    const trait = getTrait(stage.build.trait);
    const npc = state.park.npcBuild;
    if (npc) {
      const pct = Math.min(100, Math.floor((Date.now() - npc.startedAt) / (npc.endsAt - npc.startedAt) * 100));
      build = `<p class="small">🔨 <b>${escapeHtml(neighborName(npc.by))}</b> is building it: ${pct}%</p>`;
    } else if (state.activity && state.activity.type === "park") {
      build = `<p class="small">🔨 <b>You</b> are building it!</p><button class="craft-button" data-park-visit>Go there</button>`;
    } else {
      const why = whyCantBuildPark();
      const helper = parkBuilders()[0];
      build = `
        <p class="small">Then a <b>${trait.icon} ${trait.name} ${stage.build.level}</b> builds it (${stage.build.hours} hours).</p>
        <button class="craft-button" data-park-build ${why ? "disabled" : ""}>${why || "🔨 Build it yourself (+" + RULES.streetProjects.buildPoints + " points, XP)"}</button>
        ${helper && parkMaterialsDone() ? `<button class="link-button" data-park-ask>Ask ${escapeHtml(helper.name)} (${trait.name} ${helper.skillLevel}) to build it</button>` : ""}`;
    }
  }
  const sp = RULES.streetProjects;
  return html + `
    <h3>${stage.icon} Stage ${state.park.stage + 1}: ${stage.name}</h3>
    <p class="small">${stage.text}</p>
    ${rows}
    ${build}
    <p class="small">You gave <b>${state.park.stagePoints}</b> points to this stage. When it's done:
      +${Math.round(state.park.stagePoints * sp.rewardGold)} gold back and +${Math.min(sp.maxHearts, Math.floor(state.park.stagePoints / sp.heartsPer))} hearts.</p>`;
}

// The plaque: who built each stage and who gave the most
function npcParkPoints(player) {
  // A made-up neighbor's share of what the street gave (always the same for the same neighbor)
  const street = PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p));
  const weight = (p) => 0.5 + hash(p.id.length * 7.3 + p.lastLogin % 97);
  const total = street.reduce((sum, p) => sum + weight(p), 0);
  let points = 0;
  PARK().stages.slice(0, state.park.stage).forEach((stage) => {
    const value = Object.entries(stage.needs).reduce((sum, [thing, n]) => sum + n * thingValue(thing), 0);
    points += value * RULES.streetProjects.npcShare * weight(player) / total;
  });
  return Math.round(points);
}

function drawPlaqueTab() {
  const built = PARK().stages.slice(0, state.park.stage).map((stage, i) => {
    const by = state.park.builders[i];
    const who = by === "me" ? "you" : by === "street" ? "the whole street" : escapeHtml(neighborName(by));
    return `<li><span>${stage.icon} ${stage.name}</span> <b>built by ${who}</b></li>`;
  }).join("");
  const people = PLAYERS.filter((p) => isStreetNeighbor(p.id) && !isMovedOut(p))
    .map((p) => ({ name: p.name, points: npcParkPoints(p) }));
  people.push({ name: "You", points: state.park.points, me: true });
  const top = people.filter((p) => p.points > 0).sort((a, b) => b.points - a.points).slice(0, 8);
  return `
    <p class="small">🏆 The park's plaque: the names of everyone who helped build it.</p>
    <h3>Stages</h3>
    <ul class="profile-list">${built || "<li><span>Nothing built yet. Be the first!</span></li>"}</ul>
    <h3>Who gave the most</h3>
    <ol class="park-plaque">${top.map((p) => `<li class="${p.me ? "me" : ""}">${escapeHtml(p.name)} <b>${p.points}</b></li>`).join("") || "<li>Nobody yet.</li>"}</ol>`;
}

// Clicks in the phone and in the park's panel
function parkClick(event) {
  const give = event.target.closest("[data-park-give]");
  const build = event.target.closest("[data-park-build]");
  const ask = event.target.closest("[data-park-ask]");
  const visit = event.target.closest("[data-park-visit]");
  const open = event.target.closest("[data-park-open]");
  if (give) {
    const [thing, amount] = give.dataset.parkGive.split(":");
    giveToPark(thing, Number(amount));
  }
  if (build) startParkBuild();
  if (ask) askParkBuilder();
  if (visit) {
    if (state.activity && state.activity.type === "park") { closePhoneIfOpen(); enterScene("park"); }
    else visitPark();
  }
  if (open) openAppTab("city", "park");
  if ((give || ask) && openAppId === "city") refreshPhone();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// SECURITY: the save can be edited. Keep only sane values.
// ---------------------------------------------------------
function setupPark() {
  const s = state.park && typeof state.park === "object" ? state.park : {};
  const stages = PARK().stages;
  const stageIndex = Number.isInteger(s.stage) && s.stage >= 0 && s.stage <= stages.length ? s.stage : 0;
  const okInt = (n) => Number.isInteger(n) && n >= 0;
  const given = {};
  const stage = stages[stageIndex];
  if (stage && s.given && typeof s.given === "object") {
    for (const thing of Object.keys(stage.needs)) {
      if (Object.hasOwn(s.given, thing) && okInt(s.given[thing])) given[thing] = Math.min(s.given[thing], stage.needs[thing]);
    }
  }
  const builders = Array.isArray(s.builders) ? s.builders.filter((b) => b === "me" || b === "street" || PLAYERS.some((p) => p.id === b)) : [];
  const npc = s.npcBuild;
  const npcOk = npc && typeof npc === "object" && PLAYERS.some((p) => p.id === npc.by) && Number.isFinite(npc.startedAt) && Number.isFinite(npc.endsAt);
  state.park = {
    stage: builders.length === stageIndex ? stageIndex : 0,   // every built stage has a builder
    startedAt: Number.isFinite(s.startedAt) && s.startedAt <= Date.now() ? s.startedAt : Date.now(),
    given: builders.length === stageIndex ? given : {},
    points: okInt(s.points) ? s.points : 0,
    stagePoints: okInt(s.stagePoints) ? s.stagePoints : 0,
    builders: builders.length === stageIndex ? builders : [],
    npcBuild: npcOk && builders.length === stageIndex ? npc : null,
    visitDay: Number.isInteger(s.visitDay) ? s.visitDay : null,
    told: s.told === true,
  };
  // Your own build in the save must be for the stage now
  const a = state.activity;
  if (a && a.type === "park" && (a.stage !== state.park.stage || !parkStage() || !parkStage().build)) state.activity = null;
  document.getElementById("phone-screen").addEventListener("click", parkClick);
  document.getElementById("scene-panel").addEventListener("click", parkClick);
}

// Dev panel cheats
function devPark(action) {
  const stage = parkStage();
  if (action === "share") state.park.startedAt = Date.now() - RULES.streetProjects.npcFillHours * RULES.secondsPerGameHour * 1000;
  if (action === "fill" && stage) for (const thing in stage.needs) state.park.given[thing] = stage.needs[thing] - parkNpcGiven(thing);
  if (action === "build" && state.park.npcBuild) state.park.npcBuild.endsAt = Date.now();
  if (action === "reset") state.park = { stage: 0, startedAt: Date.now(), given: {}, points: 0, stagePoints: 0, builders: [], npcBuild: null, visitDay: null, told: false };
  saveState();
  if (currentScene === "park" || currentScene === "neighborhood") drawRoom();
  devLog("Park: " + action);
}
