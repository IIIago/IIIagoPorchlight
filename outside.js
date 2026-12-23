// =========================================================
// OUTSIDE (the bus stop menu)
// Clicking the bus stop (in the yard) opens a popup to go out into the city and gather.
// Each gathering trait is a PLACE in the city (game-rules.js):
// the lumber yard, the scrapyard, the park, the pier...
// Gathering traits are trained only here.
//
// It reuses pieces from phone.js: drawTimer(), drawBusy()
// and the same "only redraw when something changed" trick.
// =========================================================

// The gathering trait picked in the menu (null = show the list)
let gatherTraitId = null;
// Is the "ⓘ" details box open? (kept while the popup redraws)
let tripInfoOpen = false;

// Connects the popup's buttons. main.js calls this once.
function setupOutside() {
  document.getElementById("popup-close").addEventListener("click", closeOutside);

  // One listener for everything inside the popup (event delegation),
  // including the back button in its top bar
  document.getElementById("popup").addEventListener("click", (event) => {
    const traitButton = event.target.closest("[data-gather]");
    const tripButton = event.target.closest("[data-trip]");
    const backButton = event.target.closest("[data-back]");
    const walkButton = event.target.closest("[data-walk-pet]");
    if (event.target.closest("[data-stop-activity]")) { stopActivity().then(refreshOutside); return refreshOutside(); }   // activities.js

    if (!traitButton && !tripButton && !backButton && !walkButton) return;   // a click on nothing special
    if (walkButton) walkPetId = walkButton.dataset.walkPet;   // trip-events.js: the pet coming along
    if (traitButton) gatherTraitId = traitButton.dataset.gather;
    if (tripButton) startGather(gatherTraitId, Number(tripButton.dataset.trip), walkPetId);
    if (backButton) gatherTraitId = null;
    refreshOutside();
  });

  // Remember if the "ⓘ" details are open (the popup redraws when something changes)
  document.getElementById("popup").addEventListener("toggle", (event) => {
    if (event.target.classList.contains("trip-info")) tripInfoOpen = event.target.open;
  }, true);   // "toggle" doesn't bubble: listen on the way down

  // Escape closes it, like the phone
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeOutside();
  });
}

function openOutside() {
  document.getElementById("popup").hidden = false;
  gatherTraitId = null;   // always start on the list of places (not the last trip you picked)
  devLog("Bus stop: opened the city menu");
  refreshOutside();
}

function closeOutside() {
  document.getElementById("popup").hidden = true;
}

// Draws the popup's content (main.js also calls this every second).
function refreshOutside() {
  if (document.getElementById("popup").hidden) return;   // closed: nothing to do

  // The back button shows only on a place's page (back to the list of places)
  const placePage = gatherTraitId && !state.activity;
  const back = document.getElementById("popup-back");
  const backHtml = placePage
    ? `<button class="round-back" data-back title="Back to all places">${pixelIcon("arrow")}${pixelIcon("city")}</button>`
    : "";
  if (back.innerHTML !== backHtml) back.innerHTML = backHtml;

  const html = drawOutsideMenu();
  const content = document.getElementById("popup-content");
  if (content.dataset.lastHtml !== html) {   // only redraw if something changed
    content.innerHTML = html;
    content.dataset.lastHtml = html;
    drawAllTripScenes();                     // trip-scenes.js: draw the new canvas right away (no flicker)
  }
  // On a trip, the popup is wider to show the animation
  document.getElementById("popup").classList.toggle("wide", !!state.activity && state.activity.type === "gather");
}

// What the popup shows, depending on the situation.
// A warning about the health risk of this place (the playtest got Exhausted with no warning)
function tripRiskHtml(traitId, level) {
  return (RULES.health.risks.gather[traitId] || []).map(([status, chance]) => {
    const info = RULES.health.states[status];
    const percent = Math.round(getRiskChance(status, chance, level) * 100);
    return `<p class="small">⚠️ ${percent}% chance to come back ${info.icon} ${info.name} (${healthEffectsText(status)} for ${info.hours}h). Higher levels are safer.</p>`;
  }).join("");
}

// " · ❄️ Winter +25%" on the season's place (seasons.js), or nothing
function seasonTag(traitId) {
  const season = RULES.seasons.list[currentSeason()];
  // food.js: the dishes you ate that help on trips
  const dishes = activeDishIds().map(getDish).filter((dish) => ["haul", "luck", "safe", "xp", "tripSpeed"].includes(dish.effect));
  const food = dishes.map((dish) => ` <b class="season-tag" title="${dish.name}">${dish.icon} ${dish.short}</b>`).join("");
  return (seasonBonus(traitId) ? ` <b class="season-tag">${season.icon} ${season.name} +${Math.round(seasonBonus(traitId) * 100)}%</b>` : "") + food;
}

function drawOutsideMenu() {
  const activity = state.activity;

  // 1. Out right now: show the trip's progress
  if (activity && activity.type === "gather") {
    const trait = getTrait(activity.trait);
    const place = RULES.gathering.places[trait.id];
    return `
      <p>${place.icon} At ${thePlace(trait.id)} (${trait.name}) for ${durationText((activity.endsAt - activity.startedAt) / 1000)}...</p>
      ${tripSceneHtml()}
      ${drawTimerAndSpeed()}
      ${canPlayMinigame() ? `<button class="craft-button" data-minigame>${activity.minigame ? "🎮 Continue your game (" + (RULES.minigame.rounds - minigamePlayed(activity)) + " rounds left)" : `🎮 Help out: ${MINIGAME_GAMES[placeGame(trait.id)].title} (up to +${Math.round(getMinigameBonus(getMinigameMaxPoints()) * 100)}%)`}</button>` : ""}
      ${activity.minigame ? `<p class="small">🎮 Your help: +${Math.round(getMinigameBonus(minigamePoints(activity)) * 100)}% materials.</p>` : ""}
      <p>Bringing back <b>${haulText(tripHaul(activity))}</b>,
        <b>${specialOnTrip(trait.id, activity.hours)}</b> ${thingName(RULES.special.materials[trait.id].id)}
        and <b>${Math.round(applyHealth(getGatherXp(activity.hours), "xp") * getBeginnerXp(playerLevel()))} XP</b>. Maybe a blueprint too!</p>
      ${activity.pet && petById(activity.pet) ? `<p class="small">🐾 ${escapeHtml(petById(activity.pet).name)} is with you.</p>` : ""}
      ${tutorialActive() ? "" : `<button class="link-button" data-stop-activity>⏹ End the trip now (you keep what you gathered so far)</button>`}`;
  }
  if (activity) return drawBusy();   // working or studying: can't go out

  // 2. Nothing picked: one button per place in the city (its name, level and what it gives)
  if (!gatherTraitId) {
    let buttons = "";
    for (const traitId in RULES.gathering.places) {
      const trait = getTrait(traitId);
      const place = RULES.gathering.places[traitId];
      const gives = Object.keys(place.gives).map(thingName).join(", ");   // e.g. "metal, parts"
      const special = RULES.special.materials[traitId];                   // blueprints.js: only from trips
      buttons += `
        <button class="trait-row place-row" data-gather="${traitId}">
          <span>${place.icon} <b>${place.place}</b>${seasonTag(traitId)}
            <small>${gives} · ${pixelIcon(special.id)}${special.name.toLowerCase()}</small></span>
          <b>${trait.icon} Lv ${getLevel(state.traits[traitId])}</b>
        </button>`;
    }
    return `<p>Where do you want to go?</p>${buttons}`;
  }

  // 3. A place is picked. UX (2026-12-12, "progressive disclosure"): the trips are the
  // main action, so they come first and stand out. The details (level bonus, risks,
  // blueprints...) wait behind "ⓘ" (one tap, never deeper). It sits right under your level, above the pets
  // (2026-12-23: at the very bottom nobody found it, and it decides which trip you want).
  const trait = getTrait(gatherTraitId);
  const place = RULES.gathering.places[trait.id];
  const level = getLevel(state.traits[trait.id]);
  // The health risk stays visible as a short chip (the playtest got Exhausted with no warning)
  const risks = (RULES.health.risks.gather[trait.id] || []).map(([status, chance]) =>
    `<span class="risk-chip" title="Higher levels are safer.">⚠️ ${Math.round(getRiskChance(status, chance, level) * 100)}% chance: ${RULES.health.states[status].icon} ${RULES.health.states[status].name.toLowerCase()}</span>`).join(" ");
  const header = `<h3>${place.icon} ${place.place} <span class="small">${trait.icon} ${trait.name} Lv ${level}</span> ${risks}</h3>`;

  // The tutorial's first trip: one button (tutorial.js), nothing else to read
  if (tutorialFirstTrip()) {
    return `${header}
      <button class="shift first-trip" data-trip="${RULES.tutorial.firstTrip.hours}">
        <b>First trip</b><span>${durationText(RULES.tutorial.firstTrip.seconds)} · a big bag of cloth, maybe a surprise</span>
      </button>`;
  }

  let trips = "";
  for (const trip of RULES.gathering.trips) {
    const realSeconds = tripSeconds(trip.hours) * (1 - foodNow("tripSpeed"));   // food.js: a Strawberry cake; street.js: faster while you're new, and with the bus stop upgrade
    trips += `
      <button class="shift" data-trip="${trip.hours}">
        <b>${durationText(realSeconds)}</b>
        <span>+${haulText(previewTripFood(getHealthyHaul(trait.id, trip.hours)))} + ${specialOnTrip(trait.id, trip.hours)} · ${Math.round(applyHealth(getGatherXp(trip.hours), "xp") * getBeginnerXp(playerLevel()))} XP <span class="trip-blueprint" title="Chance to find a blueprint">· ${pixelIcon("blueprint")}${blueprintPercent(trait.id, trip.hours)}</span></span>
      </button>`;
  }

  return `
    ${header}
    <details class="trip-info" ${tripInfoOpen ? "open" : ""}>
      <summary>ⓘ Level bonus, risks and blueprints</summary>
      <p class="small">Your level ${level}: ×${getLevelBonus(level).toFixed(2)} materials${level < maxTraitLevel() ? ` (level ${level + 1}: ×${getLevelBonus(level + 1).toFixed(2)})` : " (the max level!)"}.
        Short trips give a bit more per hour.</p>
      ${tripRiskHtml(trait.id, level)}
      ${placeFindsHtml(trait.id)}
    </details>
    ${petPickerHtml()}
    ${trips}
    ${beginnerSpeedTag()}`;
}
