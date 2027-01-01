// =========================================================
// CAREERS (2026-12-21): the computer's Career tab
// A building of the city opens a career: the Hospital opens Doctor, the High School opens Teacher...
// (RULES.careers, city.js). You study it on the computer like a skill, and from level 3 on you can
// work as it:
//   - work pays more, and more with every level: a Doctor +36% at level 3, +120% at level 10 (getCareerPay).
//     Each career has its own pay, and your Cooking skill makes a Chef's pay even better.
//   - each career has its own benefit while it's yours (careerEffect)
//   - working teaches you your career a little
//   - once a day you can help one friend or neighbor in your own way. Real players really get it.
// ONE career at a time. You can change every 7 days, and what you studied stays.
// Carpentry, Fishing, Cooking... stay normal skills, for crafting and gathering.
//
// Saved: state.career = { job: "doctor" or null, since: <time>, helpDay: <the day of your last help> }
// The XP of a career is in state.traits, like every skill (it counts for your player level too).
//
// SECURITY: career levels live in each browser (like all skills), so the server can't check them. It does
// check who you help (friends and neighbors only) and how often (once a day): supabase/26-city-careers.sql.
// A gift from a player is only a career's NAME: what it gives comes from OUR rules.
// =========================================================

const careerJob = (id) => (typeof id === "string" && Object.hasOwn(RULES.careers.jobs, id) ? RULES.careers.jobs[id] : null);
const careerIds = () => Object.keys(RULES.careers.jobs);
const careerLevel = (id) => getLevel(state.traits[id] || 0);
const careerOpen = (id) => cityHas(careerJob(id).building);      // city.js: does its building stand?

// The career you work as, or null
const myCareer = () => (state.career && careerJob(state.career.job) ? state.career.job : null);

// What your career does for you: careerEffect("study") -> 0.25 for a Scientist, else 0
function careerEffect(name) {
  const id = myCareer();
  return (id && careerJob(id).effect[name]) || 0;
}

// What a career pays YOU, at your level (or at another one): 0.36 = work pays 36% more
const careerSkillLevel = (id) => (careerJob(id).skill ? getLevel(state.traits[careerJob(id).skill.id] || 0) : 0);   // a Chef: your Cooking
const myCareerPay = (id, level = careerLevel(id)) => getCareerPay(id, level, careerSkillLevel(id));
const payPercent = (id, level) => Math.round(myCareerPay(id, level) * 100);
// What a work shift pays YOU: your career + the city's Hotel
const myWorkReward = (hours) => getWorkReward(hours, state.profession, (myCareer() ? myCareerPay(myCareer()) : 0) + cityEffect("work"));
// What a lesson teaches YOU: the city's College + a Scientist
const myStudyXp = (hours) => getStudyXp(hours, cityEffect("study") + careerEffect("study"));

// Your job in words, for your profile: "Doctor" or "Freelancer"
const myJobName = () => (myCareer() ? getTrait(myCareer()).name : RULES.professions[state.profession].name);

// ---------------------------------------------------------
// Choosing your career
// ---------------------------------------------------------
const careerDaysLeft = () => (myCareer() ? Math.max(0, Math.ceil(RULES.careers.changeDays - (Date.now() - state.career.since) / 86400000)) : 0);

// Why you can't work as it now ("" = you can)
function whyCantTakeCareer(id) {
  if (!careerJob(id)) return "Unknown";
  if (!careerOpen(id)) return "Needs the " + cityBuilding(careerJob(id).building).name;
  if (careerLevel(id) < RULES.careers.level) return "Needs level " + RULES.careers.level;
  const days = careerDaysLeft();
  return days ? "You can change in " + days + " day" + (days === 1 ? "" : "s") : "";
}

async function takeCareer(id) {
  if (id === myCareer() || whyCantTakeCareer(id)) return;
  const trait = getTrait(id);
  if (!(await askPlayer("Work as " + trait.name + "? You can change your career again in " + RULES.careers.changeDays + " days.", { yes: "Yes!", no: "Not now" }))) return;
  if (id === myCareer() || whyCantTakeCareer(id)) return;   // (something changed while you were reading)
  state.career.job = id;
  state.career.since = Date.now();
  saveState();
  track("career:" + id);                                 // metrics.js
  playSound("levelup");
  const text = trait.icon + " You work as " + trait.name + " now! Work pays " + payPercent(id) + "% more.";
  notify(text);
  showMessage(text);
  careerPick = null;                                     // back to the first page, with your career on top
  refreshComputer();
  updateHud();
}

// After a work shift (activities.js): you learn on the job
function jobXp(hours) {
  return myCareer() ? Math.round(hours * RULES.careers.workXp) : 0;
}

// ---------------------------------------------------------
// Helping someone, once a day
// ---------------------------------------------------------
const helpedToday = () => state.career.helpDay === questDay();   // quests.js: a new day starts at 4:00

// Who you can help: real neighbors and friends first, then the made-up neighbors
function peopleToHelp() {
  const real = [...street.friends, ...realFriends.friends.filter((f) => !street.friends.some((s) => s.id === f.id))];
  return [...real, ...streetNeighbors()];                // neighbors.js: the made-up ones who still live here
}

let careerHelping = false;
async function helpWithCareer(personId) {
  const id = myCareer(), person = peopleToHelp().find((p) => p.id === personId);
  if (!id || !person || helpedToday() || careerHelping) return;
  if (person.real) {
    careerHelping = true;
    refreshComputer();
    let problem = "";
    try { await online.backend.careerHelp(userIdOf(person.id), id); }
    catch (error) {
      problem = String(error.message || error);
      if (/already helped/i.test(problem)) { state.career.helpDay = questDay(); problem = "You already helped someone today. More tomorrow!"; }
      else problem = /waiting already/i.test(problem) ? "They have a lot of help already. Pick someone else!" : "Couldn't reach them. Try again in a moment.";
    }
    careerHelping = false;
    if (problem) { showMessage(problem); return refreshComputer(); }
  } else {
    addNeighborPoints(person.id, 2);                     // neighbors.js
  }
  const reward = RULES.careers.reward;
  state.career.helpDay = questDay();
  addGold(reward.gold);
  addFriendship(reward.hearts);                          // ranking.js
  noteNeighborHelped();                                  // weekly-goal.js: counts for the street
  saveState();
  updateHud();
  track("career:help");
  playSound("reward");
  const text = getTrait(id).icon + " " + person.name + " thanks you! +" + reward.gold + " gold, +" + reward.hearts + " hearts.";
  notify(text);
  showMessage(text);
  refreshComputer();
}

// Somebody helped YOU: real-neighbors.js asks with every street refresh
async function refreshCareerHelp() {
  if (!online.user || !online.backend.myCareerHelp || !(await isNewestGame())) return;   // (an old game must not take the gifts)
  let rows;
  try { rows = await online.backend.myCareerHelp(); } catch (error) { return; }           // (26 not run, or no internet)
  for (const row of (Array.isArray(rows) ? rows : []).slice(0, 20)) {
    const job = isObject(row) && careerJob(row.career);
    if (!job) continue;
    const name = typeof row.name === "string" && checkName(row.name) === "" ? row.name : "A neighbor";
    takeCareerGift(job.gift);
    const text = getTrait(row.career).icon + " " + name + " " + job.giftText;
    notify(text);
    smallToasts.push({ icon: "heart", text });             // street-social.js
  }
}

function takeCareerGift(gift) {
  if (gift.cure && isFeelingBad()) setHealth("healthy");   // health.js
  if (gift.repair && damageOf("me")) { delete state.neighborhood.damage.me; redrawIfShowing("me"); }   // neighborhood.js
  for (const [thing, n] of Object.entries(gift.things || {})) addResource(thing, n);
  if (gift.dish) state.food.have[gift.dish] = dishCount(gift.dish) + 1;              // food.js
  if (gift.xp) addTraitXp((bestTrait() || { id: "carpentry" }).id, gift.xp);
  saveState();
  updateHud();
}

// ---------------------------------------------------------
// The computer's Career tab (computer.js)
// ---------------------------------------------------------
let careerPick = null;   // the career whose page is open (null = the list)

function drawCareerTab() {
  loadCity();                                              // city.js: is a new building open?
  const activity = state.activity;
  if (activity && activity.type === "study") return drawStudyApp();   // computer.js: the lesson's timer
  if (careerPick) return drawCareerPage(careerPick);

  const mine = myCareer();
  const rows = careerIds().map((id) => {
    const trait = getTrait(id), open = careerOpen(id);
    const note = id === mine ? "Your career" : open ? "Level " + careerLevel(id) + (careerLevel(id) >= RULES.careers.level ? ` · <b>+${payPercent(id)}%</b>` : "") : "Needs the " + cityBuilding(careerJob(id).building).name;
    return `<button class="trait-row career-row ${open ? "" : "closed"}" data-career="${id}">
      <span>${open ? trait.icon : "🔒"} <span>${trait.name}</span></span> <span class="small ${id === mine ? "career-mine" : ""}">${note}</span></button>`;
  }).join("");
  return `
    ${mine ? drawMyCareer(mine) : `<p>The city's buildings open careers. Study one to level ${RULES.careers.level}, then work as it for more gold.</p>`}
    <h3>${mine ? "All careers" : "Careers"}</h3>
    ${rows}
    ${careerIds().every(careerOpen) ? "" : `<button class="craft-button soft" data-career-city>🗳️ <span>Help the city build the next one</span></button>`}`;
}

// Your career at the top: pay, benefit, and today's help
function drawMyCareer(id) {
  const trait = getTrait(id), level = careerLevel(id), job = careerJob(id), reward = RULES.careers.reward;
  const help = helpedToday() ? `<div class="small">✅ <span>You helped someone today. More tomorrow!</span></div>`
    : `<div class="small">💛 <b>${job.help}</b>: <span>one person a day, +${reward.gold} gold and +${reward.hearts} hearts.</span></div>
      <div class="look-chips">${peopleToHelp().slice(0, 8).map((p) => `<button class="look-chip" data-career-help="${p.id}" ${careerHelping ? "disabled" : ""}>${p.real ? "💛 " : ""}<span data-no-translate>${escapeHtml(p.name)}</span>${botTag(p)}</button>`).join("")}</div>`;
  return `
    <div class="career-card">
      <b>${trait.icon} <span>${trait.name}</span> · <span>Level ${level}</span></b>
      <div class="small">💼 <span>Work pays ${payPercent(id)}% more.</span>${level < maxTraitLevel() ? ` <span>At level ${level + 1}: ${payPercent(id, level + 1)}%.</span>` : ""}</div>
      <div class="small">✨ <span>${job.effectText}</span></div>
      ${help}
    </div>`;
}

// What work pays at each level of a career (your level is lit)
function payTableHtml(id) {
  const first = RULES.careers.level, mine = careerLevel(id);
  const cells = Array.from({ length: maxTraitLevel() - first + 1 }, (_, i) => first + i).map((level) =>
    `<div class="${level === mine ? "mine" : ""}"><small>Level ${level}</small><b>+${payPercent(id, level)}%</b></div>`).join("");
  return `<div class="career-pay">${cells}</div>`;
}

// One career: what it gives, your level, the lessons, and "Work as this"
function drawCareerPage(id) {
  const trait = getTrait(id), job = careerJob(id), b = cityBuilding(job.building), open = careerOpen(id);
  const why = whyCantTakeCareer(id);
  const facts = `
    <ul class="career-facts small">
      <li>💼 <span>The more you study, the more work pays:</span>${payTableHtml(id)}</li>
      ${job.skill ? `<li>${getTrait(job.skill.id).icon} <span>Your ${getTrait(job.skill.id).name} skill counts too: +${Math.round(job.skill.perLevel * 100)}% for each level.</span> <span>You have level ${careerSkillLevel(id)}.</span></li>` : ""}
      <li>✨ <span>${job.effectText}</span></li>
      <li>💛 <span>Once a day:</span> <span>${job.help}</span></li>
    </ul>`;
  if (!open) return `
    <h3>${trait.icon} <span>${trait.name}</span></h3>${facts}
    <p>🔒 <span>It opens with the ${b.name}.</span></p>
    <button class="craft-button" data-career-city>🗳️ <span>Help the city build the next one</span></button>`;
  return `
    <h3>${trait.icon} <span>${trait.name}</span> · <span>Level ${careerLevel(id)}</span></h3>
    ${traitBarHtml(id)}
    ${facts}
    ${id === myCareer() ? `<p><b>✅ This is your career.</b></p>`
      : `<button class="craft-button" data-career-take="${id}" ${why ? "disabled" : ""}>${why || "Work as this"}</button>`}
    <h3>📚 <span>Study</span></h3>
    ${state.activity ? drawBusy() : beginnerSpeedTag() + lessonButtonsHtml()}`;
}

// From the city map: the computer, on this career
function openCareer(id) {
  if (!isUnlocked("career")) return showLocked("career");   // unlocks.js
  careerPick = careerJob(id) ? id : null;
  openComputer("career");
}

function careerClick(event) {
  const row = event.target.closest("[data-career]"), take = event.target.closest("[data-career-take]"), help = event.target.closest("[data-career-help]");
  if (row && careerJob(row.dataset.career)) careerPick = row.dataset.career;
  if (take) takeCareer(take.dataset.careerTake);
  if (help) helpWithCareer(help.dataset.careerHelp);
  if (event.target.closest("[data-career-city]")) { closeComputer(); openAppTab("city", "city"); }
}

// main.js calls this once. SECURITY: the save can be edited: keep only sane values.
function setupCareers() {
  const saved = isObject(state.career) ? state.career : {};
  const ok = careerJob(saved.job) && careerLevel(saved.job) >= RULES.careers.level;
  state.career = {
    job: ok ? saved.job : null,
    since: ok && Number.isFinite(saved.since) ? Math.min(saved.since, Date.now()) : 0,
    helpDay: Number.isInteger(saved.helpDay) && saved.helpDay <= questDay() ? saved.helpDay : 0,
  };
}
