// =========================================================
// FRIENDS AS SPECIALISTS (2026-12-18, players' feedback)
// "When a friend requests a specialist, allow other players to help." A job you post in
// Craft › Find a helper (hire.js) now reaches real people too:
//   - your FRIENDS (on any street) and your street neighbors see "Maya needs Carpentry 5":
//     a toast, the Porch app (Needs), Quests › Neighbors, and in Maya's own house.
//   - someone with the level presses "Start building": their character goes to Maya's room and
//     builds it there (help-jobs.js: it's their activity, they get the tip, XP and hearts).
//   - if Maya is at home with them, it goes 20% faster, and they see each other.
//   - nobody in time? The job comes off the board and a made-up neighbor builds it, as before.
// Everything else about a job (materials, tip, timers) stays in hire.js and help-jobs.js.
//
// SECURITY (supabase/19-helpers-street-visits.sql): the SERVER gives a job to ONE person, only a
// friend or a neighbor of the asker, and the furniture is handed over once. A friend's job is data
// from another browser: we keep only real recipes and rooms, and cap the tip. Names: escapeHtml.
// HONEST LIMIT: your skill level is in your own save, so an edited game could claim a level.
// =========================================================

let friendJobs = [];            // open jobs of friends: { id, from, recipe, room, tip, invitedMe }
let knownFriendJobs = null;     // ids we already told you about (null = not loaded yet)
let friendJobsOff = false;      // true = the database doesn't know helper jobs yet (19 wasn't run)
let takingFriendJob = false;    // one click, one job

const REAL_ID = /^u-[0-9a-f-]{36}$/;
const isRealId = (id) => typeof id === "string" && REAL_ID.test(id);

// Whoever helps or asks: a made-up neighbor, a real friend, or (gone from our lists) just a name
function helperPerson(id, name) {
  const person = PLAYERS.find((p) => p.id === id) || (isRealId(id) ? findRealPerson(id) : null);   // real-friends.js
  if (person) return person;
  return id ? { id, name: typeof name === "string" && checkName(name) === "" ? name : "A friend", real: true, look: cleanLook(null) } : null;
}

// Do real people see our jobs? (signed in, with a friend or a street neighbor)
const hasRealHelpers = () => realFriendsOn() && !friendJobsOff && (realFriends.friends.length > 0 || street.friends.length > 0);

// Friends and neighbors whose BEST skill is the one this recipe needs, at the level (hire.js: "Who")
// (others may have it too: we only know everyone's best one)
function realHireCandidates(recipeId) {
  if (!hasRealHelpers()) return [];
  const recipe = RULES.crafting.recipes[recipeId];
  const everyone = [...street.friends, ...realFriends.friends.filter((f) => !street.friends.some((s) => s.id === f.id))];
  return everyone.filter((f) => f.specialty === recipe.trait && f.skillLevel >= recipe.level).sort((a, b) => b.skillLevel - a.skillLevel);
}

// Tells the friends who are online now: "something new for you" (live.js). Only a nudge, no data.
function pingHelpers(ids = Object.keys(live.others)) {
  for (const id of ids.slice(0, 20)) sendToFriend(id, "news", { from: myUserId() });
}
let lastJobPing = 0;
function onHelperPing() {
  if (Date.now() - lastJobPing < 2000) return;   // (a friend's browser could send a thousand)
  lastJobPing = Date.now();
  refreshMyHire();
  refreshFriendJobs();
  refreshGardenHelp();                           // garden-friends.js: they watered for us
  refreshStand();                                // farm-stand.js: they swapped with us
  refreshStreetInvites();                        // street-visit.js
}

// ---------------------------------------------------------
// MY job (state.hire) on the friends' board. hire.js calls these.
// ---------------------------------------------------------
async function postHireOnline(hire) {
  if (!hasRealHelpers()) return;
  try {
    const invited = isRealId(hire.invite) ? userIdOf(hire.invite) : null;
    const id = Number(await online.backend.postHelperJob(hire.recipe, hire.room, hire.tip, invited));
    if (state.hire !== hire) return void online.backend.cancelHelperJob(id);   // cancelled while it was on its way
    hire.serverId = id;
    saveState();
    pingHelpers();
    if (openAppId) refreshPhone();
  } catch (error) {
    friendJobsOff = missingInDatabase(error);   // my-street.js. A made-up neighbor builds it, like before
  }
}

// Off the board, so a made-up neighbor can take it (or you cancel). true = nobody real had it.
async function takeHireOffBoard(hire) {
  if (!hire.serverId) return true;
  const cancelled = await online.backend.cancelHelperJob(hire.serverId);
  if (cancelled) { hire.serverId = null; saveState(); }
  else await refreshMyHire();                   // somebody just took it!
  return cancelled;
}

// One question to the server at a time, and not again for a while if it fails
let hireAsking = false;
function askAboutHire(question) {
  if (hireAsking || !online.user) return;
  hireAsking = true;
  question().catch(() => {}).finally(() => { setTimeout(() => { hireAsking = false; }, 3000); });
}

// What happened to my job? (with every street refresh, and when a friend pings)
async function refreshMyHire() {
  const hire = state.hire;
  if (!hire || !hire.serverId || !online.user) return;
  let job;
  try { job = await online.backend.myHelperJob(hire.serverId); } catch (error) { return; }
  if (state.hire !== hire) return;
  if (!job || (job.status === "closed" && !job.taken_at)) {           // not on the board any more
    hire.serverId = null;
    if (!isRealId(hire.helper)) hire.helper = null;
  } else if (job.status === "open") {
    if (hire.helper) {
      notify("🏠 " + helperPerson(hire.helper, hire.helperName).name + " had to go home early. Your job is open again.");
      Object.assign(hire, { helper: null, helperName: null, startedAt: null, endsAt: null, togetherMs: 0 });
    }
  } else {
    const isNew = !hire.helper;
    hire.helper = job.helper ? "u-" + job.helper : hire.helper || "u-00000000-0000-0000-0000-000000000000";   // (they deleted their account: still done)
    hire.helperName = helperPerson(hire.helper, job.name).name;
    hire.startedAt = Date.parse(job.taken_at) - online.clockOffset;    // in this device's clock
    hire.endsAt = Math.max(hire.startedAt + 1, Date.parse(job.ends_at) - online.clockOffset);
    if (isNew) {
      const recipe = RULES.crafting.recipes[hire.recipe];
      notify("🔧 " + hire.helperName + " is building your " + recipe.name.toLowerCase() + " in your " + RULES.house.rooms[hire.room].name.toLowerCase() + "!");
      smallToasts.push({ icon: "house", text: hire.helperName + " came to build for you!" });   // street-social.js
      playSound("ding");
      track("hire:friend");   // metrics.js
    }
  }
  saveState();
  redrawHireRoom();
  if (openAppId) refreshPhone();
}

// A friend's work is done: the server hands it over once, then hire.js puts the furniture in the room
async function settleHire() {
  const hire = state.hire;
  const job = await online.backend.myHelperJob(hire.serverId);
  const before = job && job.status === "closed" && job.taken_at;       // handed over, but the game closed before saving it
  const done = before || (await online.backend.settleHelperJob(hire.serverId));
  if (state.hire !== hire) return;
  if (done) finishHire();
  else await refreshMyHire();
}

// A real friend in my room: their own character is there if they're online here, else a picture of them
function drawRealHelper(roomEl, person, x, y) {
  const el = document.createElement("div");
  el.className = "scene-extra neighbor-standing hire-helper real-helper";
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.style.width = worldX(32);
  el.style.height = worldY(48);
  el.style.zIndex = depthInFront(x, y, 32, 48);   // room.js
  el.style.backgroundImage = "url(" + getCharacterPicture("down", "stand", false, person.look, "healthy") + ")";
  el.title = person.name;
  el.innerHTML = `<span class="neighbor-bubble">🔨</span><span class="visitor-tag" data-no-translate>${escapeHtml(person.name)}</span>`;
  roomEl.appendChild(el);
}
function helperIsHere() {
  const hire = state.hire;
  return !!hire && isRealId(hire.helper) && !!live.ghosts[userIdOf(hire.helper)];
}

// ---------------------------------------------------------
// My FRIENDS' jobs
// ---------------------------------------------------------
async function refreshFriendJobs() {
  if (!realFriendsOn()) { friendJobs = []; knownFriendJobs = null; return; }
  let rows;
  try { rows = await online.backend.helperBoard(); friendJobsOff = false; }
  catch (error) { friendJobsOff = missingInDatabase(error); return; }
  friendJobs = (Array.isArray(rows) ? rows : []).slice(0, 50).map((row) => {
    const from = findFriend("u-" + row.from_user);
    const recipe = Object.hasOwn(RULES.crafting.recipes, row.recipe) ? RULES.crafting.recipes[row.recipe] : null;
    if (!from || !recipe || !recipe.trait || !Object.hasOwn(RULES.house.rooms, row.room)) return null;   // real things only
    return { id: Number(row.id), from, recipe: row.recipe, trait: recipe.trait, level: recipe.level, hours: recipe.hours,
      room: row.room, tip: fairTip(row.recipe, row.tip), invitedMe: row.invited_me === true };
  }).filter(Boolean);
  // New ones: tell you, if you could do it or they asked for you
  if (knownFriendJobs) {
    for (const job of friendJobs) {
      if (knownFriendJobs.has(job.id) || (!job.invitedMe && myLevelFor(job) < job.level)) continue;
      const what = getTrait(job.trait).name + " " + job.level;
      notify("🔧 " + job.from.name + (job.invitedMe ? " asked YOU to build their " : " needs help to build their ") + RULES.crafting.recipes[job.recipe].name.toLowerCase() + " (" + what + "). Open the 🏮 Porch app or visit them!");
      smallToasts.push({ icon: "porch", text: job.from.name + " needs a specialist: " + what, open: () => openAppTab("porch", "needs") });
    }
  }
  knownFriendJobs = new Set(friendJobs.map((job) => job.id));
  updatePorchBadge();
  if (["porch", "quests", "friends"].includes(openAppId)) refreshPhone();
}

// The most a real friend's tip can be: the highest step of the form (hire.js)
function fairTip(recipeId, tip) {
  return Math.max(0, Math.min(Math.round(Number(tip)) || 0, hireTip(recipeId, RULES.hiring.tipSteps.length - 1)));
}

const friendJobFrom = (houseId) => friendJobs.find((job) => job.from.id === houseId) || null;
const doableFriendJobs = () => friendJobs.filter((job) => !whyCantFriendJob(job)).length;

function whyCantFriendJob(job) {
  const trait = getTrait(job.trait);
  if (myLevelFor(job) < job.level) return "Needs " + trait.name + " " + job.level + " (you're " + myLevelFor(job) + ")";   // help-jobs.js
  if (tutorialActive()) return "Finish the tutorial first";
  if (state.activity) return "Busy: " + activityLabel(state.activity);   // activities.js
  return "";
}

// Are we both at their house right now? Then the work starts with a good push
function inPersonWith(houseId) {
  if (visitingId !== houseId || !onVisit()) return false;                 // interactions.js
  const owner = live.others[userIdOf(houseId)];
  return !!owner && owner.place.split(":")[1] === userIdOf(houseId);
}

function friendJobHours(job) {
  const faster = inPersonWith(job.from.id) ? 1 - RULES.hiring.inPersonFaster : 1;
  return Math.round(helpHours(job) * faster * 100) / 100;                 // help-jobs.js: faster above the level
}

// Take it: the server says if we were the first. SECURITY: everything is checked again here.
async function takeFriendJob(id) {
  const job = friendJobs.find((j) => j.id === id);
  if (!job || takingFriendJob) return;
  const why = whyCantFriendJob(job);
  if (why) return showMessage(why);
  takingFriendJob = true;
  const together = inPersonWith(job.from.id), hours = friendJobHours(job);
  try {
    const rows = await online.backend.takeHelperJob(id, Math.max(1, Math.ceil(activitySeconds(hours))));
    const row = rows && rows[0];
    if (!row || row.recipe !== job.recipe || state.activity) {            // it changed, or you started something meanwhile
      await online.backend.leaveHelperJob(id);
      throw new Error("That job changed. Try again.");
    }
    startActivity({ type: "help", from: job.from.id, fromName: job.from.name, serverId: id, room: job.room,
      recipe: job.recipe, trait: job.trait, hours, tip: fairTip(job.recipe, row.tip) });
    track("help:friend" + (together ? ":inperson" : ""));   // metrics.js
    pingHelpers([userIdOf(job.from.id)]);
    closePhoneIfOpen();
    goToHelpJob();                                          // help-jobs.js: into their room
    showMessage("🔧 You're building " + job.from.name + "'s " + RULES.crafting.recipes[job.recipe].name.toLowerCase() + "!" + (together ? " Together it's 20% faster." : ""));
  } catch (error) {
    showMessage(String(error.message || error));
  } finally {
    takingFriendJob = false;
  }
  friendJobs = friendJobs.filter((j) => j.id !== id);
  updatePorchBadge();
  drawScenePanel();
  if (openAppId) refreshPhone();
}

// The work is done (help-jobs.js): maybe sooner than planned, the mini-game saves time
function tellFriendItsDone(activity) {
  if (!online.user) return;   // (signed out: their game still gets it when the time is over)
  online.backend.finishHelperJob(activity.serverId).then(() => pingHelpers([userIdOf(activity.from)])).catch(() => {});
}

// A friend's job you stop: it's open again for everyone
function giveJobBack(activity) {
  if (!isRealId(activity.from) || !online.user) return;
  online.backend.leaveHelperJob(activity.serverId).then(() => { pingHelpers([userIdOf(activity.from)]); return refreshFriendJobs(); }).catch(() => {});
}

// ---------------------------------------------------------
// Drawing
// ---------------------------------------------------------
const friendJobButton = (job) => {
  const why = whyCantFriendJob(job);
  return `<button class="craft-button" data-friend-job="${job.id}" ${why ? "disabled" : ""}>${why || "🔨 Start building (" + formatTime(Math.round(activitySeconds(friendJobHours(job)))) + ")"}</button>`;
};

// The cards: Porch › Needs and Quests › Neighbors
function drawFriendJobsSection() {
  if (!friendJobs.length) return "";
  const cards = friendJobs.map((job) => {
    const recipe = RULES.crafting.recipes[job.recipe], trait = getTrait(job.trait);
    return `
      <div class="quest-card friend-request">
        <div class="quest-top">
          <img class="dm-face" src="${getCharacterPicture("down", "stand", false, job.from.look, "healthy")}" alt="">
          <div><b data-no-translate>${escapeHtml(job.from.name)}</b> <span class="quest-tier friend">Friend</span>
            <div class="small">${job.invitedMe ? "\"I'd love YOU to build my " + recipe.name.toLowerCase() + "!\"" : "\"Could you build my " + recipe.name.toLowerCase() + "? I have all the materials!\""}</div></div>
        </div>
        <div class="help-need">${furnitureThumb(job.recipe)} <span>Needs <b>${trait.icon} ${trait.name} ${job.level}</b> · you're ${myLevelFor(job)}</span></div>
        <div class="small">You get: ${pixelIcon("gold")} ${job.tip} tip · ${recipe.xp} ${trait.name} XP · ${pixelIcon("heart")} ${RULES.helpJobs.hearts}</div>
        ${friendJobButton(job)}
        <button class="craft-button soft" data-friend-job-visit="${job.from.id}">🏠 Visit first</button>
      </div>`;
  }).join("");
  return `<h3>🔧 Your friends need a specialist</h3>
    <p class="small">You go to their house and build it there. If they're home with you, it's 20% faster!</p>${cards}`;
}

// In their yard or their house: the wooden sign (neighborhood.js drawScenePanel)
function friendJobBoxHtml(houseId) {
  const job = friendJobFrom(houseId);
  if (!job) return "";
  const recipe = RULES.crafting.recipes[job.recipe], trait = getTrait(job.trait);
  return `
    <div class="repair-box friend-job-box">
      <div>🔧 <b>Looking for a specialist</b></div>
      <div class="small">To build: ${recipe.icon} ${recipe.name}. Needs ${trait.icon} ${trait.name} ${job.level} · ${pixelIcon("gold")} ${job.tip} tip</div>
      ${inPersonWith(houseId) ? `<div class="small">🏡 You're here together: 20% faster!</div>` : ""}
      ${friendJobButton(job)}
    </div>`;
}
// What can change in that box (drawScenePanel only redraws when this changes)
function friendJobSignature(houseId) {
  const job = friendJobFrom(houseId);
  return job ? [job.id, inPersonWith(houseId), whyCantFriendJob(job).replace(/\d+:\d+(:\d+)?/g, "")].join("/") : "";
}

// Inside a friend's house: their job, or the one you're doing there (no sign otherwise)
function drawTourPanel(panel) {
  const here = helpingHere();   // help-jobs.js
  const signature = "tour|" + visitingId + "|" + (here ? Math.floor(activityProgress()) : friendJobSignature(visitingId));
  panel.hidden = !here && !friendJobFrom(visitingId);
  updateJobBuild();
  if (panel.hidden || panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  panel.innerHTML = here ? jobPanelHtml(helpingAt()) : friendJobBoxHtml(visitingId);
}

// Clicks (the phone and the sign)
function friendJobsClick(event) {
  const take = event.target.closest("[data-friend-job]");
  const visit = event.target.closest("[data-friend-job-visit]");
  if (take) takeFriendJob(Number(take.dataset.friendJob));
  if (visit && findFriend(visit.dataset.friendJobVisit)) {
    closePhoneIfOpen();
    visitHouse(visit.dataset.friendJobVisit);   // neighborhood.js
  }
}

// main.js calls this once
function setupFriendHelpers() {
  document.getElementById("phone-screen").addEventListener("click", friendJobsClick);
  document.getElementById("scene-panel").addEventListener("click", friendJobsClick);
}
