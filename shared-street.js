// =========================================================
// SHARED STREET PROJECTS (2026-12-18): one street, ONE park.
// Before this, every player had their own copy of the street's projects (street.js): you finished the
// playground, and your neighbor still saw a junk lot. Now, on a street with a code (real-neighbors.js),
// the SERVER keeps the projects (supabase/20-shared-street.sql) and everybody builds the same ones.
//
// How it works:
//   - loadSharedStreet() asks the server how the street is, and COPIES the answer into state.street
//     (mirrorStreet). So everything that draws a project (the map, the park, your yard, its effects)
//     works as before, also while you're offline.
//   - Giving, building and voting go to the server (shareGive, shareBuild...), then we ask again.
//   - state.street.shared = the code of the street we copied. Shared, but the server doesn't answer?
//     "frozen": you see the last copy, and nothing moves on by itself.
//   - The first time, the server gets what we built alone: the most advanced neighbor counts.
//     What we had given to a half-full stage comes back to our bag.
//   - A stage done while you were away: your thank-you waits on the server.
// No street with a code (guests, playing alone)? Nothing changes: street.js with the made-up neighbors.
//
// SECURITY: the answer is checked piece by piece (real projects, numbers in range, real ids). Player
// names are shown with escapeHtml. The server only lets you change the street you live on.
// =========================================================

const shared = {
  info: null,        // { code, helpers: [{ id, name, points }], names: { id: name } } from the last answer
  loadedAt: 0,
  loading: null,     // the question on its way
  busy: false,       // a gift, a vote... on its way (no double taps)
  notReady: false,   // the database doesn't know this yet (20 wasn't run): like before
};
const SHARED_EVERY_MS = 8000;     // don't ask more often than this, unless something just happened

// Is the server keeping our street's projects, and do we know how they are?
const streetShared = () => !!(online.user && street.code && shared.info && shared.info.code === street.code && state.street.shared === street.code);
// We have a copy of a shared street, but no answer (no internet, signed out, still loading): look, don't touch
const streetFrozen = () => !!state.street.shared && !streetShared();

function streetFrozenText() {
  return online.user ? "Connecting to your street..." : "Sign in (☁️) to build with your street.";
}

// ---------------------------------------------------------
// Asking the server
// ---------------------------------------------------------
function loadSharedStreet(force = false) {
  if (!online.user || !street.loaded || !online.backend || !online.backend.streetState) return Promise.resolve();
  if (!street.code) return Promise.resolve(leaveSharedStreet());
  if (shared.loading) return shared.loading;
  if (!force && Date.now() - shared.loadedAt < SHARED_EVERY_MS) return Promise.resolve();
  shared.loadedAt = Date.now();
  shared.loading = askSharedStreet().finally(() => { shared.loading = null; });
  return shared.loading;
}

async function askSharedStreet() {
  const code = street.code;
  const first = !state.street.shared;
  try {
    // What we built alone counts once: only from the newest game (an old one on another device has less)
    if (first && !(await isNewestGame())) return;                      // online.js
    const raw = await online.backend.streetState(first ? whatIBuiltAlone() : null);
    if (street.code !== code || !isObject(raw)) return;                // moved while we were asking
    shared.notReady = false;
    const before = state.street.shared === code ? { ...state.street } : null;
    const gotBack = first && giveBackMyPart();
    mirrorStreet(raw, code);
    saveState();
    tellWhatChanged(before, first, gotBack);
    if (Number(raw.thanks) > 0 && (await isNewestGame())) await takeStreetThanks();
    await loadWeek();                                                  // weekly-goal.js
  } catch (error) {
    shared.notReady = missingInDatabase(error);                        // my-street.js (else: no internet for a moment)
  }
}

// My progress on my own copy: { progress: { park: 2 }, points }
function whatIBuiltAlone() {
  const progress = {};
  for (const id of Object.keys(SP().projects)) if (projectProgress(id)) progress[id] = projectProgress(id);
  return { progress, points: Math.max(0, state.street.points - state.street.stagePoints) };
}

// The stage I was filling alone is now the street's: my materials come back, to put in the shared pot
function giveBackMyPart() {
  const some = Object.values(state.street.given).some((n) => n > 0);
  for (const [thing, n] of Object.entries(state.street.given)) if (n > 0) addResource(thing, n);
  updateHud();
  return some;
}

// We don't live on a street any more: keep a copy of what it built, and go on alone
function leaveSharedStreet() {
  shared.info = null;
  if (!state.street.shared) return;
  Object.assign(state.street, { shared: null, npcShare: null, npcBuild: null, given: {}, stagePoints: 0, startedAt: Date.now(), told: false });
  if (state.street.vote) state.street.vote.votes = null;
  saveState();
  redrawStreetScenes();
}

// ---------------------------------------------------------
// The server's answer -> state.street (the same shape as always, so street.js can draw it)
// ---------------------------------------------------------
// Who built it: "street", "me", a made-up neighbor ("n3") or a real one ("u-<id>")
function sharedBuilder(by) {
  if (by === online.user.id) return "me";
  if (typeof by === "string" && /^[0-9a-f-]{36}$/.test(by)) return "u-" + by;
  return PLAYERS.some((p) => p.id === by) ? by : "street";
}

function mirrorStreet(raw, code) {
  const time = (text) => { const t = Date.parse(text); return Number.isFinite(t) ? t - online.clockOffset : Date.now(); };   // in this device's clock
  const object = (value) => (isObject(value) ? value : {});
  const progress = {}, builders = {}, finished = {}, partial = {};
  for (const [id, rules] of Object.entries(SP().projects)) {
    const n = clampNumber(object(raw.progress)[id], 0, rules.stages.length, 0);
    const list = Array.isArray(object(raw.builders)[id]) ? raw.builders[id] : [];
    progress[id] = n;
    builders[id] = Array.from({ length: n }, (_, i) => sharedBuilder(list[i]));
    if (n === rules.stages.length) finished[id] = builders[id];
    else if (n) partial[id] = n;
  }
  const project = typeof raw.project === "string" && projectRules(raw.project) && !finished[raw.project] ? raw.project : null;
  const stage = project ? progress[project] : 0;
  const given = {};
  if (project) {
    for (const [thing, need] of Object.entries(projectRules(project).stages[stage].needs)) given[thing] = clampNumber(object(raw.given)[thing], 0, need, 0);
  }
  const build = project && isObject(raw.build) ? { by: sharedBuilder(raw.build.by), startedAt: time(raw.build.started), endsAt: time(raw.build.ends) } : null;
  const vote = isObject(raw.vote) ? raw.vote : null;
  const votes = {};
  if (vote) for (const id of Object.keys(SP().projects)) votes[id] = clampNumber(object(vote.votes)[id], 0, 9, 0);
  const mine = object(raw.mine);
  const old = state.street;
  const sameStage = old.shared === code && old.project === project && old.stage === stage;
  state.street = {
    ...old,                                                            // (visitDay, gardenDay: mine alone)
    shared: code,
    project, stage, given, finished, partial,
    builders: project ? builders[project] : [],
    startedAt: time(raw.stage_started),
    npcShare: Number.isFinite(Number(raw.npc_share)) ? Math.max(0, Math.min(1, Number(raw.npc_share))) : 0,
    npcBuild: build,
    stagePoints: clampNumber(mine.stage_points, 0, 1e9, 0),
    points: clampNumber(mine.points, 0, 1e9, 0),
    told: sameStage && old.told === true,
    vote: vote ? { endsAt: time(vote.ends), mine: typeof vote.mine === "string" && projectRules(vote.mine) ? vote.mine : null, votes } : null,
  };
  const names = {};
  for (const [id, name] of Object.entries(object(raw.names))) if (typeof name === "string" && checkName(name) === "") names["u-" + id] = name;
  shared.info = {
    code, names,
    helpers: (Array.isArray(raw.helpers) ? raw.helpers : []).filter(isObject).slice(0, 20)
      .map((h) => ({ id: sharedBuilder(h.id), points: clampNumber(h.points, 0, 1e9, 0) }))
      .map((h) => ({ ...h, name: h.id === "me" ? "You" : sharedName(h.id, names) })),
  };
}

// A real neighbor's name, also if they moved out (then the server told us)
function sharedName(id, names = shared.info ? shared.info.names : {}) {
  const friend = findFriend(id);                                       // real-neighbors.js
  return friend ? friend.name : Object.hasOwn(names, id) ? names[id] : neighborName(id);
}

// "you", "the whole street" or a name (plain text: escape it in HTML)
function streetBuilderName(by) {
  return by === "me" ? "you" : by === "street" ? "the whole street" : sharedName(by);
}

// ---------------------------------------------------------
// What's new: the street did something since we looked
// ---------------------------------------------------------
function tellWhatChanged(before, first, gotBack) {
  if (first) {
    notify("🏘️ Your street builds everything together now: one park for all of you!" + (gotBack ? " What you had given to the last stage is back in your bag." : ""));
  } else if (before) {
    for (const [id, rules] of Object.entries(SP().projects)) {
      const was = before.finished[id] ? rules.stages.length : before.project === id ? before.stage : (before.partial || {})[id] || 0;
      for (let i = was; i < projectProgress(id); i++) {
        const by = (state.street.finished[id] || state.street.builders)[i] || "street";
        notify("🎉 " + rules.name + ": " + rules.stages[i].name + " is done! Built by " + streetBuilderName(by) + ".");
      }
    }
    if (state.street.vote && !before.vote) notify("🗳️ The street is voting for the next project (Street app).");
    if (before.vote && state.street.project) notify("🗳️ The street voted: next project is " + currentProject().icon + " " + currentProject().name + "!");
  }
  const look = (s) => JSON.stringify([s.project, s.stage, Object.keys(s.finished), s.partial, s.npcBuild && s.npcBuild.by]);
  if (!before || look(before) !== look(state.street)) redrawStreetScenes();
  else if (openAppId === "city") refreshPhone();                       // the bars
}

// My thank-yous: gold and hearts for what I gave to the stages that got done
async function takeStreetThanks() {
  const rows = (await online.backend.streetThanks() || []).filter((t) => isObject(t) && projectRules(t.project) && projectRules(t.project).stages[t.stage]);
  if (!rows.length) return;
  let gold = 0, hearts = 0;
  const notes = rows.map((t) => {
    const points = clampNumber(t.points, 0, 100000, 0), stage = projectRules(t.project).stages[t.stage];
    gold += Math.round(points * SP().rewardGold);
    hearts += Math.min(SP().maxHearts, Math.floor(points / SP().heartsPer));
    return { text: stage.icon + " " + stage.name + ": built by " + streetBuilderName(sharedBuilder(t.built_by)) + "." };
  });
  addGold(gold);
  if (hearts) addFriendship(hearts);                                   // ranking.js
  saveState();
  updateHud();
  notes.push({ text: "Thanks for helping: +" + gold + " gold" + (hearts ? ", +" + hearts + " hearts" : "") + "." });
  showReport({ title: "🎉 Your street did it together!", gains: [["gold", gold]].concat(hearts ? [["hearts", hearts]] : []), notes, sound: "levelup" });
}

// ---------------------------------------------------------
// Doing things: the server first, then we look again and tell the neighbors who are playing
// ---------------------------------------------------------
async function shareDo(work) {
  if (shared.busy) return false;
  shared.busy = true;
  let done = false;
  try {
    await work();
    done = true;
  } catch (error) {
    const text = String(error.message || error);
    showMessage(/already|moved on|over|Materials first/i.test(text) ? "Your neighbors were faster! Look again." : "Couldn't reach your street. Try again in a moment.");
  }
  shared.busy = false;
  if (shared.loading) await shared.loading;                            // (an answer from BEFORE this: ask again)
  await loadSharedStreet(true);
  if (done) for (const channel of liveChannels()) channel.send("park", { from: myUserId(), projects: 1 });   // live.js
  return done;
}

function shareGive(thing, amount) {
  const { project, stage } = state.street;
  return shareDo(async () => {
    const taken = Math.min(amount, Number(await online.backend.streetGive(project, stage, thing, amount)) || 0);
    if (taken <= 0) return showMessage("It has enough " + thingName(thing) + "!");
    addResource(thing, -Math.min(taken, amountOwned(thing)));
    saveState();
    updateHud();
    track("street:give", taken);                                       // metrics.js
    showMessage(projectRules(project).icon + " You gave " + taken + " " + thingName(thing) + ". Thank you!");
  });
}

// I build the stage: the server says yes first (nobody else can start), then I go to the park
async function shareBuild() {
  const { project, stage } = state.street, build = projectStage().build;
  const ok = await shareDo(() => online.backend.streetBuild(project, stage, Math.ceil(activitySeconds(build.hours)), null));
  if (!ok) return;
  if (state.activity) return void shareDo(() => online.backend.streetBuildEnd(false));   // (started something else meanwhile)
  startActivity({ type: "street", shared: true, project, stage, trait: build.trait, hours: build.hours });   // activities.js
  closePhoneIfOpen();
  enterScene("park");
}

function shareAskBuilder(builder) {
  const { project, stage } = state.street;
  return shareDo(() => online.backend.streetBuild(project, stage, 0, builder.id));
}

const shareVote = (id) => shareDo(() => online.backend.streetVote(id));
// My build is over (true) or I stopped (false). No internet? The server finishes it at its own time.
const shareBuildEnd = (finished) => shareDo(() => online.backend.streetBuildEnd(finished));

// A neighbor who's playing did something (park-together.js onParkMessage): look, at most every 3 seconds
let sharedPing = null;
function onSharedPing() {
  clearTimeout(sharedPing);
  sharedPing = setTimeout(() => loadSharedStreet(true), Math.max(200, 3000 - (Date.now() - shared.loadedAt)));
}

// Every second (street.js streetTick): is something due? Then the server has news.
function sharedTick() {
  const s = state.street, now = Date.now();
  if ((s.vote && now >= s.vote.endsAt) || (s.npcBuild && now >= s.npcBuild.endsAt)
    || (projectStage() && !projectStage().build && materialsDone())) loadSharedStreet();
}
