// =========================================================
// BUILDERS (2026-12-24, players' feedback): someone building in a house, as everybody there sees it
//   "Show how long it takes", "the hammer doesn't move", "only the owner sees the specialist"
// Three places show it:
//   - your room, with the helper you hired (hire.js)
//   - a friend's room you visit, with THEIR helper: it comes in their profile (buildSnapshot)
//   - the house where YOU build for someone (help-jobs.js)
// Each one has: the helper hammering, the piece getting more solid, and a small timer at their feet.
//
// SECURITY: a friend's job comes from another browser: cleanBuild keeps only real recipes, rooms, looks
// and times. It's only a picture: nothing here gives gold or furniture.
// =========================================================

const HELPER_SPOT = { x: 136, y: 312 };   // a made-up helper's feet: on the left, away from your own craft spot, over the bottom buttons
const BUILD_MOST_MS = 7 * 86400000;       // a friend's job can't say it takes longer than this

// ---------------------------------------------------------
// Which job is in the room on screen? null, or
//   { recipe, startedAt, endsAt, helper: a person (null = you), spot: their feet }
// ---------------------------------------------------------
function buildOnScreen() {
  const a = state.activity;
  if (currentScene === "job" || (currentScene === "tour" && helpingHere())) {          // help-jobs.js: you're the builder
    return a && a.type === "help" ? { recipe: a.recipe, startedAt: a.startedAt, endsAt: a.endsAt, helper: null, spot: CRAFT_SPOT } : null;
  }
  const hire = currentScene === "room" ? state.hire : null;
  if (hire) {
    if (!hire.helper || hire.room !== currentRoomId) return null;
    return { recipe: hire.recipe, startedAt: hire.startedAt, endsAt: hire.endsAt, helper: helperPerson(hire.helper, hire.helperName),   // friend-helpers.js
      spot: isRealId(hire.helper) ? CRAFT_SPOT : HELPER_SPOT };                        // (a friend stands where they stand in their own game)
  }
  const build = currentScene === "tour" && visitedHouse() ? visitedHouse().build : null;
  if (!build || build.room !== tourRoomId || Date.now() >= build.endsAt || build.helper.id === "u-" + myUserId()) return null;
  return { ...build, spot: build.helper.real ? CRAFT_SPOT : HELPER_SPOT };
}

// ---------------------------------------------------------
// Drawing
// ---------------------------------------------------------

// A person hammering: the same moving hammer as your own character (style.css .crafting)
function drawWorker(roomEl, person, x, y) {
  const el = document.createElement("div");
  el.className = "scene-extra character crafting hire-helper" + (person.real ? " real-helper" : "");
  el.innerHTML = characterTemplate + `<div class="live-name" data-no-translate></div>`;   // character.js
  el.querySelector(".sprite").style.backgroundImage = "url(" + getCharacterPicture("side", "stand", false, person.look, "healthy") + ")";
  el.querySelector(".craft-hammer").src = hammerPicture();
  el.querySelector(".craft-piece").src = workPiecePicture();
  el.querySelector(".live-name").textContent = person.name;   // maybe a player's name: as TEXT
  el.style.left = worldX(x);
  el.style.top = worldY(y);
  el.style.zIndex = depthInFront(x - 16, y - 48, 32, 48);     // room.js
  roomEl.appendChild(el);
  return el;
}

// The helper and the half-built piece (hire.js in your room, house-tour.js in a friend's)
function drawBuildJob(roomEl) {
  const job = buildOnScreen();
  if (!job) return;
  if (job.helper) {
    const sprite = FURNITURE_SPRITES[job.recipe], looks = FURNITURE_LOOKS[job.recipe], { x, y } = job.spot;
    if (sprite && looks) {
      // A friend's piece is on their left, like on their own screen (drawJobBuild); a made-up helper's on the right
      const item = { type: job.recipe, colors: looks.colors, x: job.spot === CRAFT_SPOT ? Math.max(16, x - 24 - sprite.w) : x + 32,
        y: sprite.wall ? looks.y : job.spot === CRAFT_SPOT ? y + 40 - sprite.h : y - sprite.h };
      const el = document.createElement("div");
      el.className = "scene-extra hire-build";
      positionFurniture(el, item);                            // room.js
      el.style.backgroundImage = "url(" + furniturePicture(item) + ")";
      roomEl.appendChild(el);
    }
    const worker = drawWorker(roomEl, job.helper, x, y);
    if (currentScene === "room" && !job.helper.real) {        // your own helper: click to talk
      worker.classList.add("can-talk");
      worker.title = "Talk to " + job.helper.name;
      worker.addEventListener("click", () => { if (!editingLayout) openNeighborTalk(job.helper.id); });
    }
  }
  const timer = document.createElement("div");
  timer.className = "scene-extra build-timer";
  timer.dataset.noTranslate = "";
  timer.style.left = worldX(job.spot.x + 8);
  timer.style.top = worldY(job.spot.y + 5);
  roomEl.appendChild(timer);
  updateBuildJob();
}

// The time left, and the piece gets more solid
function updateBuildJob() {
  const job = buildOnScreen();
  if (!job) return;
  const timer = document.querySelector(".build-timer"), piece = document.querySelector(".hire-build"), worker = document.querySelector(".real-helper");
  const text = "⏳ " + formatTime(Math.max(0, Math.ceil((job.endsAt - Date.now()) / 1000)));
  if (timer && timer.textContent !== text) timer.textContent = text;
  if (piece) piece.style.opacity = 0.2 + 0.8 * Math.min(1, Math.max(0, (Date.now() - job.startedAt) / (job.endsAt - job.startedAt)));
  // A real friend who is online in this very room: you see their own character instead (live.js)
  if (worker && job.helper) worker.hidden = !!live.ghosts[userIdOf(job.helper.id)];
}

// main.js, every second. In a friend's house: their helper came or left, or the new piece is there? Draw it again.
let buildDrawn = "";
function buildersTick() {
  updateBuildJob();
  if (currentScene !== "tour" || !visitedHouse()) { buildDrawn = ""; return; }
  const job = buildOnScreen();
  const now = [visitingId, tourRoomId, job ? job.recipe + job.startedAt : "", currentTourRoom().objects.length].join("|");
  if (buildDrawn && buildDrawn !== now && buildDrawn.startsWith(visitingId + "|" + tourRoomId + "|")) drawRoom();
  buildDrawn = now;
}

// ---------------------------------------------------------
// For the friends who visit you: your helper travels in your profile (real-neighbors.js)
// ---------------------------------------------------------
function buildSnapshot() {
  const hire = state.hire;
  if (!hire || !hire.helper || Date.now() >= hire.endsAt) return null;
  const seconds = (time, step = 1) => Math.round((time + online.clockOffset) / 1000 / step) * step;   // the server's clock
  const real = isRealId(hire.helper), person = real ? helperPerson(hire.helper, hire.helperName) : null;
  return { recipe: hire.recipe, room: hire.room, helper: hire.helper, ...(real ? { name: person.name, look: person.look } : {}),
    // (together at home it ends sooner every second: in steps of 30, so we don't publish all the time)
    started: seconds(hire.startedAt), ends: seconds(hire.endsAt, 30) };
}

function cleanBuild(raw) {
  if (!isObject(raw) || !Object.hasOwn(RULES.crafting.recipes, raw.recipe) || !Object.hasOwn(RULES.house.rooms, raw.room)) return null;
  if (!Number.isFinite(raw.started) || !Number.isFinite(raw.ends)) return null;
  const startedAt = raw.started * 1000 - online.clockOffset, endsAt = raw.ends * 1000 - online.clockOffset;
  if (endsAt <= startedAt || endsAt > Date.now() + BUILD_MOST_MS) return null;
  const helper = isRealId(raw.helper)
    ? { id: raw.helper, real: true, name: typeof raw.name === "string" && checkName(raw.name) === "" ? raw.name : "A friend", look: cleanLook(raw.look) }
    : PLAYERS.find((p) => p.id === raw.helper);
  return helper ? { recipe: raw.recipe, room: raw.room, startedAt, endsAt, helper } : null;
}

// My helper just came or finished: whoever is in my house sees it now, not in a minute
function tellMyVisitors() {
  const guests = Object.keys(live.others).filter((id) => live.others[id].place.startsWith("room:" + myUserId() + ":"));
  if (online.user && guests.length) publishProfile().then(() => pingHelpers(guests)).catch(() => {});   // friend-helpers.js
}
