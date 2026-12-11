// =========================================================
// TRIP EVENTS and PET WALKS
//
// TRIP EVENTS: when a trip ends, sometimes a little story happens on the
// way home ("A lost kitten is crying under the pier...") with 2 choices.
// Some choices are safe, some cost something, some are a gamble.
// The story waits for your answer, even if you close the game.
//
// PET WALKS: bring a pet on a trip (not fish!). Each species helps
// in its own way (RULES.trips.petWalk), and every walk makes your
// BOND stronger: higher bond = the pet's job at home makes more.
// Care makes pets better, never luck.
//
// The stories and numbers are in game-rules.js (RULES.trips).
// SECURITY NOTE: the browser rolls the dice for now; later the SERVER.
// =========================================================

// The pet picked in the trip menu ("" = no pet). Not saved: pick it each trip.
let walkPetId = "";

// Pets that can come on a walk (fish stay home!)
function walkablePets() {
  return state.pets.filter((pet) => pet.species !== "fish");
}

// Is this pet out on a walk right now? (then it's not in your room)
function isOnWalk(pet) {
  return !!(state.activity && state.activity.type === "gather" && state.activity.pet === pet.id);
}

function petById(id) {
  return state.pets.find((pet) => pet.id === id);
}

function eventById(id) {
  return RULES.trips.events.find((e) => e.id === id);
}

// ---------------------------------------------------------
// Pet walks
// ---------------------------------------------------------

// The pet that may come on a trip (checked again: never trust the button)
function validWalkPet(petId) {
  const pet = petById(petId);
  return pet && pet.species !== "fish" ? pet.id : null;
}

// When a trip with a pet ends: its help, and one more walk. Returns a text.
function finishPetWalk(activity) {
  const pet = petById(activity.pet);
  if (!pet) return "";
  const help = RULES.trips.petWalk[pet.species] || {};
  let text = " 🐾 " + pet.name + " came along";
  // Per trip HOUR (F7): the decimals are a chance (1.8 = 1, and 80% chance of one more)
  const perHour = (rate) => { const x = rate * activity.hours; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); };
  if (help.specialPerHour) {
    const material = RULES.special.materials[activity.trait];
    const amount = perHour(help.specialPerHour);
    if (amount > 0) {
      addResource(material.id, amount);
      text += " and sniffed out +" + amount + " " + material.name.toLowerCase();
    }
  }
  if (help.goldPerHour) {
    const gold = perHour(help.goldPerHour);
    addGold(gold);
    text += " and found +" + gold + " shiny gold";
  }
  const bondBefore = getPetBond(pet.walks);
  pet.walks++;
  const bondNow = getPetBond(pet.walks);
  text += "." + (bondNow > bondBefore ? " 💕 Bond level " + bondNow + "! " + pet.name + " works " + Math.round(bondNow * RULES.trips.bond.productionPerLevel * 100) + "% better at home." : "");
  return text;
}

// Extra chances from the pet on this trip (the bird spots blueprints, the cat finds stories)
function walkBonus(activity, kind) {
  const pet = petById(activity.pet);
  return pet ? (RULES.trips.petWalk[pet.species] || {})[kind] || 0 : 0;
}

// ---------------------------------------------------------
// Trip events
// ---------------------------------------------------------

// When a trip ends: maybe a story happens. Returns a text for the message.
function maybeStartTripEvent(activity) {
  if (tutorialActive()) return "";   // tutorial.js: no surprise stories during your first steps
  const chance = RULES.trips.eventChance + walkBonus(activity, "eventChance");
  const roll = Math.random();
  devLog("Trip event roll " + roll.toFixed(2) + " vs " + Math.round(chance * 100) + "%");
  if (roll >= chance) return "";
  const pet = petById(activity.pet);
  const possible = RULES.trips.events.filter((e) =>
    e.where === activity.trait || e.where === "any" || (e.where === "pet" && pet));
  const event = possible[Math.floor(Math.random() * possible.length)];
  state.tripEvent = { id: event.id, place: activity.trait, pet: pet ? pet.id : null };
  // The story shows when you close the report popup (notifications.js)
  return " 📜 Something happened on the way home...";
}

// What a choice costs, as text: "2 fish"
function costText(costs) {
  return Object.entries(costs || {}).map(([thing, n]) => n + " " + (thing === "gold" ? "gold" : thingName(thing))).join(", ");
}

// Can you pay for this choice? ("" = yes)
function whyCantChoose(choice) {
  for (const [thing, n] of Object.entries(choice.costs || {})) {
    const missing = n - amountOwned(thing);   // crafting.js
    if (missing > 0) return "Needs " + missing + " more " + (thing === "gold" ? "gold" : thingName(thing));
  }
  return "";
}

// The story popup: the story and its 2 choices
function showTripEvent() {
  const pending = state.tripEvent;
  const popup = document.getElementById("event-popup");
  if (!pending) return (popup.hidden = true);
  const event = eventById(pending.id);
  const pet = petById(pending.pet);
  const petLine = pet ? `<img class="event-pet ${pet.species}" src="${petImage(pet)}" alt="">` : "";
  const choices = event.choices.map((choice, i) => {
    const reason = whyCantChoose(choice);
    const notes = [choice.costs ? "costs " + costText(choice.costs) : "", choice.chance ? "a gamble!" : ""].filter(Boolean).join(" · ");
    return `<button class="craft-button event-choice" data-event-choice="${i}" ${reason ? "disabled" : ""}>
      ${choice.label}${notes ? `<small>${notes}</small>` : ""}${reason ? `<small>${reason}</small>` : ""}</button>`;
  }).join("");
  document.getElementById("event-content").innerHTML = `
    <div class="event-story">${petLine}<p>${event.text}</p></div>
    ${choices}`;
  popup.hidden = false;
}

// Gives the rewards of a choice. Returns texts like ["+3 oak planks", "+4 hearts"].
function applyEventGives(gives, pending) {
  const got = [];
  const pet = petById(pending.pet);
  for (const [kind, value] of Object.entries(gives || {})) {
    if (kind === "gold") { addGold(value); got.push("+" + value + " gold"); }
    else if (kind === "hearts") { addFriendship(value); got.push("+" + value + " hearts"); }
    else if (kind === "xp") { addTraitXp(pending.place, value); got.push("+" + value + " " + getTrait(pending.place).name + " XP"); }
    else if (kind === "health") { setHealth(value); got.push(RULES.health.states[value].icon + " " + RULES.health.states[value].name); }
    else if (kind === "bond") {
      if (pet) { pet.walks += value; got.push("+" + value + " bond for " + pet.name); }
    }
    else if (kind === "clue") {
      // N trips closer to a blueprint here (the pity counter goes up)
      state.blueprintLuck[pending.place] = Math.min(RULES.special.pityTrips - 1, tripsWithout(pending.place) + value);
      got.push("📘 a blueprint is closer");
    }
    else if (kind === "pet") {
      const newPet = adoptPet(value, true);   // pets.js: free, if there's room
      if (newPet) { got.push("🐾 " + newPet.name + " joined your home!"); if (currentScene === "room") drawRoom(); }
      else { addFriendship(3); got.push("no room at home, so it found a family: +3 hearts"); }
    }
    else if (kind === "randomSpecial") {
      const specials = Object.values(RULES.special.materials);
      for (let i = 0; i < value; i++) {
        const m = specials[Math.floor(Math.random() * specials.length)];
        addResource(m.id, 1);
        got.push("+1 " + m.name.toLowerCase());
      }
    }
    else if (Object.hasOwn(state.resources, kind)) { addResource(kind, value); got.push("+" + value + " " + thingName(kind)); }
  }
  return got;
}

// You picked choice number i.
// SECURITY: check everything again here, never trust the button.
function chooseTripEvent(i) {
  const pending = state.tripEvent;
  const event = pending && eventById(pending.id);
  const choice = event && event.choices[i];
  if (!choice || whyCantChoose(choice)) return;

  for (const [thing, n] of Object.entries(choice.costs || {})) {
    if (thing === "gold") addGold(-n);
    else addResource(thing, -n);
  }
  const roll = Math.random();
  const lucky = !choice.chance || roll < choice.chance;
  const got = applyEventGives(lucky ? choice.gives : choice.fail, pending);
  const result = lucky ? choice.result : choice.failResult;
  devLog("Trip event " + event.id + " choice " + i + (choice.chance ? " roll " + roll.toFixed(2) + " vs " + choice.chance : "") + " -> " + got.join(", "));

  state.tripEvent = null;
  notify("📜 " + result + (got.length ? " " + got.join(", ") + "." : ""));   // notifications.js (also saves)
  updateHud();
  document.getElementById("event-content").innerHTML = `
    <div class="event-story"><p><b>${result}</b></p><p class="small">${got.join(" · ") || "Nothing this time."}</p></div>
    <button class="craft-button" data-event-close>OK</button>`;
}

// ---------------------------------------------------------
// The pet picker in the trip menu (outside.js)
// ---------------------------------------------------------
function petPickerHtml() {
  const pets = walkablePets();
  if (!pets.length) return `<p class="small">🐾 Adopt a dog, cat, parrot or bird to bring it on walks!</p>`;
  if (!validWalkPet(walkPetId)) walkPetId = "";
  const chip = (id, inner, title) =>
    `<button class="walk-pet ${walkPetId === id ? "chosen" : ""}" data-walk-pet="${id}" title="${title}">${inner}</button>`;
  const chips = [chip("", "No pet", "Go alone")].concat(pets.map((pet) => {
    const bond = getPetBond(pet.walks);
    return chip(pet.id, `<img class="${pet.species}" src="${petImage(pet)}" alt=""> ${escapeHtml(pet.name)} <small>♥${bond}</small>`,
      RULES.trips.petWalk[pet.species].text);
  })).join("");
  const chosen = petById(walkPetId);
  return `
    <div class="walk-picker">
      <div class="small">🐾 Bring a pet along:</div>
      <div class="walk-pets">${chips}</div>
      ${chosen ? `<div class="small home-line">${escapeHtml(chosen.name)} ${RULES.trips.petWalk[chosen.species].text}, and gets +1 walk.</div>` : ""}
    </div>`;
}

// A pet's bond, for the Pets app: "Bond 2 · 9 walks · job +20%"
function bondText(pet) {
  const bond = getPetBond(pet.walks);
  const next = RULES.trips.bond.walks[bond];
  const walk = pet.species === "fish" ? "fish stay home" : pet.walks + " walks" + (next ? " (next at " + next + ")" : "");
  return "💕 Bond " + bond + " · " + walk + " · job +" + Math.round(bond * RULES.trips.bond.productionPerLevel * 100) + "%";
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupTripEvents() {
  // SECURITY: the save can be edited. A pending story must be real.
  const t = state.tripEvent;
  if (t && (typeof t !== "object" || !eventById(t.id) || !isGatheringTrait(t.place))) state.tripEvent = null;
  else if (t && !petById(t.pet)) t.pet = null;
  if (state.activity && state.activity.pet && !validWalkPet(state.activity.pet)) delete state.activity.pet;

  document.getElementById("event-popup").addEventListener("click", (event) => {
    const choice = event.target.closest("[data-event-choice]");
    if (choice) chooseTripEvent(Number(choice.dataset.eventChoice));
    if (event.target.closest("[data-event-close]")) document.getElementById("event-popup").hidden = true;
  });
  if (state.tripEvent) setTimeout(showTripEvent, 1000);   // a story was waiting for you
}

// Dev panel cheat: a story right now (from the place picked in the trip menu, or the pier)
function devTripEvent() {
  const place = gatherTraitId || "fishing";
  const pet = walkablePets()[0];
  const possible = RULES.trips.events.filter((e) => e.where === place || e.where === "any" || (e.where === "pet" && pet));
  const event = possible[Math.floor(Math.random() * possible.length)];
  state.tripEvent = { id: event.id, place, pet: pet ? pet.id : null };
  saveState();
  showTripEvent();
}
