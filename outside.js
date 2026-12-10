// =========================================================
// OUTSIDE (the window menu)
// Clicking the window opens a popup to go outside and gather.
// Gathering traits (logging, mining...) are trained only here.
//
// It reuses pieces from phone.js: drawTimer(), drawBusy()
// and the same "only redraw when something changed" trick.
// =========================================================

// The gathering trait picked in the menu (null = show the list)
let gatherTraitId = null;

// Connects the popup's buttons. main.js calls this once.
function setupOutside() {
  document.getElementById("popup-close").addEventListener("click", closeOutside);

  // One listener for everything inside the popup (event delegation)
  document.getElementById("popup-content").addEventListener("click", (event) => {
    const traitButton = event.target.closest("[data-gather]");
    const tripButton = event.target.closest("[data-trip]");
    const backButton = event.target.closest("[data-back]");

    if (traitButton) gatherTraitId = traitButton.dataset.gather;
    if (tripButton) startGather(gatherTraitId, Number(tripButton.dataset.trip));
    if (backButton) gatherTraitId = null;
    refreshOutside();
  });

  // Escape closes it, like the phone
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeOutside();
  });
}

function openOutside() {
  document.getElementById("popup").hidden = false;
  devLog("Window: opened the outside menu");
  refreshOutside();
}

function closeOutside() {
  document.getElementById("popup").hidden = true;
}

// Draws the popup's content (main.js also calls this every second).
function refreshOutside() {
  if (document.getElementById("popup").hidden) return;   // closed: nothing to do

  const html = drawOutsideMenu();
  const content = document.getElementById("popup-content");
  if (content.dataset.lastHtml !== html) {   // only redraw if something changed
    content.innerHTML = html;
    content.dataset.lastHtml = html;
  }
}

// What the popup shows, depending on the situation.
function drawOutsideMenu() {
  const activity = state.activity;

  // 1. Outside right now: show the trip's progress
  if (activity && activity.type === "gather") {
    const trait = getTrait(activity.trait);
    const resource = RULES.gathering.resources[trait.id];
    const amount = applyHealth(getGatherAmount(getLevel(state.traits[trait.id]), activity.hours), "resources");
    return `
      <p>${trait.icon} Out <span class="cap">${trait.id}</span> for ${activity.hours}h...</p>
      ${drawTimer()}
      <p>Bringing back <b>${amount} ${resource}</b> and <b>${applyHealth(getGatherXp(activity.hours), "xp")} XP</b></p>`;
  }
  if (activity) return drawBusy();   // working or studying: can't go out

  // 2. Nothing picked: one button per gathering trait
  if (!gatherTraitId) {
    let buttons = "";
    for (const traitId in RULES.gathering.resources) {
      const trait = getTrait(traitId);
      buttons += `
        <button class="trait-row" data-gather="${traitId}">
          <span>${trait.icon} ${traitId} → ${RULES.gathering.resources[traitId]}</span>
          <b>Lv ${getLevel(state.traits[traitId])}</b>
        </button>`;
    }
    return `<p>What do you want to do outside?</p>${buttons}`;
  }

  // 3. A trait is picked: one button per trip length
  const trait = getTrait(gatherTraitId);
  const level = getLevel(state.traits[trait.id]);
  const resource = RULES.gathering.resources[trait.id];

  let trips = "";
  for (const trip of RULES.gathering.trips) {
    const realSeconds = trip.hours * RULES.secondsPerGameHour;
    trips += `
      <button class="shift" data-trip="${trip.hours}">
        <b>${trip.hours}h</b>
        <span>+${applyHealth(getGatherAmount(level, trip.hours), "resources")} ${resource} · +${applyHealth(getGatherXp(trip.hours), "xp")} XP · ${formatTime(realSeconds)}</span>
      </button>`;
  }

  return `
    <button class="back" data-back>← All activities</button>
    <h3>${trait.icon} <span class="cap">${trait.id}</span> · Level ${level}</h3>
    <p class="small">Each level brings +${RULES.gathering.bonusPerLevel * 100}% ${resource}.
      Short trips give more per hour!</p>
    ${trips}`;
}
