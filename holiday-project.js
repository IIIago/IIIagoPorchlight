// =========================================================
// HOLIDAY DECORATIONS: a street project for each holiday (S4 leftover, 2026-12-12)
// During Halloween, Christmas and New Year (seasons.js), the street decorates
// TOGETHER, next to the normal street project (street.js):
//   🎃 Spooky street · 🎄 Winter lights · 🎆 New Year's party
// It works like a project stage: neighbors give their share over time
// (up to RULES.holidayProject.npcShare of each material), the rest needs you.
// When it's done, the whole street lights up: a garland over both streets on
// the map and over the sidewalk in every yard. Everyone who gave gets event
// tokens and hearts. Each event (and each year) starts fresh.
//
// Saved: state.holiday = { key: "christmas-2026", startedAt, given: { wood: 20 }, done: false }
//
// SECURITY NOTE: the save can be edited (a finished project, huge gifts...): it's
// checked on load. Later the SERVER keeps it: the whole street shares it.
// =========================================================

const HP = () => RULES.holidayProject;

// This event's holiday project (its rules), or null when there's no holiday now
function holidayProject() {
  const id = currentEventId();   // seasons.js
  return id && Object.hasOwn(HP().events, id) ? HP().events[id] : null;
}

// A new event (or a new year)? Start fresh. Returns the saved progress, or null.
function holidayState() {
  const event = currentEvent();   // seasons.js: { id, key }
  if (!event || !holidayProject()) return null;
  if (!state.holiday || state.holiday.key !== event.key) {
    state.holiday = { key: event.key, startedAt: Date.now(), given: {}, done: false };
    saveState();
  }
  return state.holiday;
}

// The neighbors' share of a material: it grows with time, up to npcShare
function holidayNpcGiven(thing) {
  const project = holidayProject(), h = holidayState();
  if (!project || !h) return 0;
  const hours = (Date.now() - h.startedAt) / (RULES.secondsPerGameHour * 1000);
  return Math.floor(project.needs[thing] * HP().npcShare * Math.min(1, Math.max(0, hours / HP().npcFillHours)));
}

function holidayHave(thing) {
  const project = holidayProject(), h = holidayState();
  return Math.min(project.needs[thing], holidayNpcGiven(thing) + (h.given[thing] || 0));
}

// Is the street decorated for this holiday?
function holidayDone() {
  const h = holidayProject() ? holidayState() : null;
  return !!h && h.done;
}

// Give materials. SECURITY: check the thing and the amount again.
function giveToHoliday(thing, amount) {
  const project = holidayProject(), h = holidayState();
  if (!project || h.done || !isUnlocked("street") || !Object.hasOwn(project.needs, thing) || !HP().giveSteps.includes(amount)) return;
  const give = Math.min(amount, amountOwned(thing), project.needs[thing] - holidayHave(thing));
  if (give <= 0) return showMessage(amountOwned(thing) <= 0 ? "You don't have any " + thingName(thing) + "." : "It has enough " + thingName(thing) + "!");
  addResource(thing, -give);
  h.given[thing] = (h.given[thing] || 0) + give;
  saveState();
  updateHud();
  showMessage(project.icon + " You gave " + give + " " + thingName(thing) + " for the decorations!");
  checkHoliday();
}

// Everything in? The street lights up! (also checked every few seconds: the neighbors give too)
function checkHoliday() {
  const project = holidayProject();
  if (!project || holidayState().done) return;
  if (!Object.keys(project.needs).every((thing) => holidayHave(thing) >= project.needs[thing])) return;
  const h = holidayState();
  h.done = true;
  const gave = Object.values(h.given).some((n) => n > 0);
  let tokens = 0;
  if (gave) {   // only people who helped get the reward
    tokens = addEventTokens(HP().reward.tokens);   // seasons.js
    addFriendship(HP().reward.hearts);
  }
  saveState();
  updateHud();
  showReport({ title: project.icon + " " + project.name + ": the street is decorated!", gains: [], sound: "levelup",
    notes: [{ text: project.text + " Look at the map and your yard!" },
      ...(gave ? [{ text: "Thanks for helping: +" + tokens + " " + RULES.events.list[currentEventId()].token.name + " and +" + HP().reward.hearts + " hearts." }] : [])] });
  notify(project.icon + " The street is decorated for " + RULES.events.list[currentEventId()].name + "!");
  if (["yard", "visit", "neighborhood"].includes(currentScene)) drawRoom();
}

// ---------------------------------------------------------
// The Street tab (street.js adds this under the project)
// ---------------------------------------------------------
function drawHolidayProjectHtml() {
  const project = holidayProject();
  if (!project) return "";
  const h = holidayState();
  const event = RULES.events.list[currentEventId()];
  if (h.done) {
    return `<h3>${project.icon} ${project.name}</h3><p class="small">✅ The street is decorated for ${event.name}! ${project.text}</p>`;
  }
  const rows = Object.entries(project.needs).map(([thing, need]) => {
    const have = holidayHave(thing);
    const full = have >= need;
    const buttons = HP().giveSteps.map((n) =>
      `<button class="look-chip" data-holiday-give="${thing}:${n}" ${full || amountOwned(thing) <= 0 ? "disabled" : ""}>Give ${n}</button>`).join("");
    return `
      <div class="park-need">
        <div>${pixelIcon(thing)} <b>${have} / ${need}</b> ${thingName(thing)} <span class="small">(neighbors gave ${holidayNpcGiven(thing)}, you gave ${h.given[thing] || 0}, you have ${amountOwned(thing)})</span></div>
        ${npcShareNote(holidayNpcGiven(thing), need, have >= need, HP().npcShare)}
        <div class="progress"><div style="width: ${(have / need) * 100}%"></div></div>
        ${full ? `<div class="small">✅ Enough!</div>` : `<div class="look-chips">${buttons}</div>`}
      </div>`;
  }).join("");
  return `
    <h3>${project.icon} Holiday project: ${project.name}</h3>
    <p class="small">${event.icon} Only during ${event.name}! ${project.text} Neighbors give a part; help finish it for
      +${HP().reward.tokens} ${event.token.name} and +${HP().reward.hearts} hearts.</p>
    ${rows}`;
}

function holidayClick(event) {
  const give = event.target.closest("[data-holiday-give]");
  if (!give) return;
  const [thing, amount] = give.dataset.holidayGive.split(":");
  giveToHoliday(thing, Number(amount));
  if (openAppId === "city") refreshPhone();
}

// ---------------------------------------------------------
// The decorations: a garland over the streets (map) and the sidewalk (yards)
// ---------------------------------------------------------
// A 640 × 14 garland for this holiday: lights, pumpkins or flags
function holidayGarlandPicture(eventId) {
  return cachedPicture("garland|" + eventId, 640, 14, (p) => {
    for (let x = 0; x < 640; x++) p.px(x, 3 + Math.round(Math.sin(x / 32) * 2), "#4a4a4a");   // the wire
    for (let x = 8; x < 640; x += 16) {
      const y = 4 + Math.round(Math.sin(x / 32) * 2);
      const k = Math.floor(x / 16) % 4;   // which color (0-3)
      if (eventId === "halloween") {          // little pumpkins and bats
        if (k % 2) { p.ellipse(x, y + 4, 3, 3, "#f77f00"); p.px(x, y, "#5a7d2c"); }
        else { p.rect(x - 3, y + 2, 7, 2, "#2d2238"); p.px(x - 4, y + 1, "#2d2238"); p.px(x + 4, y + 1, "#2d2238"); }
      } else if (eventId === "christmas") {   // colored bulbs
        p.rect(x - 1, y + 1, 3, 5, ["#e63946", "#ffd93d", "#2a9d8f", "#4ea8de"][k]);
        p.px(x, y + 1, "#ffffff");
      } else {                                 // New Year: party flags
        for (let r = 0; r < 6; r++) p.rect(x - 3 + Math.floor(r / 2), y + r, 7 - r, 1, ["#ffd93d", "#9b5de5", "#4ea8de", "#ff5d8f"][k]);
      }
    }
  });
}

// Adds the garland to a scene (only on your street, and only when it's done)
function drawHolidayGarland(roomEl, ys) {
  if (holidayDone()) addGarland(roomEl, ys, currentEventId());
}
function addGarland(roomEl, ys, kind) {   // kind: a holiday, or "week" (weekly-goal.js: party flags)
  for (const y of ys) {
    const img = document.createElement("img");
    img.className = "scene-extra holiday-garland";
    img.src = holidayGarlandPicture(kind);
    img.style.left = "0";
    img.style.top = worldY(y);
    img.style.width = "100%";
    img.style.zIndex = 900;
    roomEl.appendChild(img);
  }
}

// Setup (main.js): clean the save, and listen to the Give buttons
function setupHolidayProject() {
  const h = state.holiday;
  const ok = h && typeof h === "object" && typeof h.key === "string" && /^[a-z]+-\d{4}$/.test(h.key)
    && Number.isFinite(h.startedAt) && h.startedAt <= Date.now() && h.given && typeof h.given === "object";
  if (ok) {
    const given = {};
    for (const [thing, n] of Object.entries(h.given)) {
      if (Object.hasOwn(RULES.market.prices, thing) && Number.isInteger(n) && n > 0) given[thing] = Math.min(n, 9999);
    }
    state.holiday = { key: h.key, startedAt: h.startedAt, given, done: h.done === true };
  } else {
    state.holiday = null;
  }
  saveState();
  document.getElementById("phone-screen").addEventListener("click", holidayClick);
}
