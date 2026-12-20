// =========================================================
// DEVELOPER PANEL (cheats for testing)
// Only appears when the page address ends with ?dev
//   example: index.html?dev
//
// SECURITY NOTE: hiding this panel only stops players from
// using it BY ACCIDENT. Anyone can still change the game with
// the browser's developer tools. Real protection comes later:
// the server will only accept cheats from admin accounts.
// =========================================================

// true when the address has "?dev" in it AND the game runs on YOUR computer
// (opened as a file, or a local test server). On the public website (GitHub Pages)
// "?dev" does nothing, so friends can't open the cheats with one click (multiplayer M1).
const DEV_MODE = new URLSearchParams(window.location.search).has("dev")
  && (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname));

// Writes a line in the dev log, with the time.
// Safe to call from anywhere: it does nothing outside dev mode.
// Later, chance rolls will log here, e.g. "Sick roll: 0.42 vs 5% -> safe".
function devLog(message) {
  if (!DEV_MODE) return;
  console.log("[dev]", message);

  const line = document.createElement("li");
  line.textContent = new Date().toLocaleTimeString() + "  " + message;
  const log = document.getElementById("dev-log");
  if (log) log.prepend(line);   // newest on top (if the panel exists yet)
}

// Builds the panel. main.js calls this once at start.
function setupDevPanel() {
  if (!DEV_MODE) return;   // not in dev mode: no panel at all

  // Everything that comes in lists is a DROPDOWN (<select>), so the panel
  // stays small even with lots of resources, furniture and actions.
  // makeOptions turns a list of [value, label] pairs into <option>s.
  const makeOptions = (pairs) => pairs.map(([value, label]) => `<option value="${value}">${label}</option>`).join("");

  const resourceOptions = makeOptions(Object.keys(state.resources).map((name) => [name, name]));
  const traitOptions = makeOptions(RULES.traits.map((t) => [t.id, t.icon + " " + t.name]));
  const furnitureOptions = makeOptions(Object.entries(RULES.crafting.recipes).map(([id, r]) => [id, r.icon + " " + r.name]));
  const decorOptions = makeOptions(Object.entries(RULES.decorations.items).map(([id, d]) => [id, d.icon + " " + d.name]));
  const weatherOptions = makeOptions([["auto", "Auto (real)"]].concat(Object.entries(RULES.weather.types).map(([id, w]) => [id, w.name])));
  const seasonOptions = makeOptions([["auto", "Auto (real date)"]].concat(Object.entries(RULES.seasons.list).map(([id, s]) => [id, s.icon + " " + s.name])));
  const eventOptions = makeOptions([["auto", "Auto (real date)"], ["none", "No event"]].concat(Object.entries(RULES.events.list).map(([id, e]) => [id, e.icon + " " + e.name])));
  const disasterOptions = makeOptions(Object.entries(RULES.disasters).map(([id, d]) => [id, d.name]));
  const buildingOptions = makeOptions(Object.entries(RULES.cityBuildings)
    .filter(([id, b]) => id !== "cityHall" && !b.starter).map(([id, b]) => [id, b.name]));
  const petOptions = makeOptions(Object.entries(RULES.pets.species).map(([id, s]) => [id, s.name]));
  const healthOptions = makeOptions(Object.entries(RULES.health.states).map(([id, h]) => [id, h.icon + " " + h.name]));
  // Every furniture action (interactions.js), plus just walking around
  const actions = [...new Set(Object.values(FURNITURE_SPOTS).map((spot) => spot.action))];   // Set = no repeats
  const activityOptions = makeOptions(actions.concat("wander").map((a) => [a, a]));

  // The panel's HTML. "data-..." attributes store what each button does.
  const panel = document.createElement("div");
  panel.id = "dev-panel";
  panel.innerHTML = `
    <button id="dev-toggle">🛠 Dev</button>
    <div id="dev-content" hidden>
      <h3>Gold</h3>
      <div class="dev-row">
        <button data-gold="10">+10</button>
        <button data-gold="100">+100</button>
        <button data-gold="1000">+1000</button>
        <button data-gold="-100">-100</button>
      </div>

      <h3>Resources</h3>
      <div class="dev-row">
        <select id="dev-resource">${resourceOptions}</select>
        <button data-action="resource" data-amount="10">+10</button>
        <button data-action="resource" data-amount="100">+100</button>
      </div>
      <div class="dev-row">
        <button data-action="resource-all" data-amount="100">+100 of every material</button>
        <button data-action="resource-all" data-amount="1000">+1000 of every material</button>
      </div>

      <h3>Player level (unlocks)</h3>
      <div class="dev-row">
        <button data-action="player-level" title="Adds the missing XP to the trait chosen below">+1 player level</button>
        <button data-action="unlock-all">Unlock everything (on/off)</button>
        <button data-action="unlock-next" title="One new thing at a time: skip the minutes between two">Next new thing now</button>
      </div>

      <h3>Neighbors</h3>
      <div class="dev-row">
        <button data-action="nb-visit">A visit now</button>
        <button data-action="nb-points">+10 friendship (all)</button>
        <button data-action="nb-birthday">Birthday today (random)</button>
        <button data-action="nb-reset">Forget all friendships</button>
      </div>

      <h3>House &amp; collection</h3>
      <div class="dev-row">
        <button data-action="house-next" title="Builds the next room for free, ready in 5 seconds">Build next room</button>
        <button data-action="house-finish">Finish building now</button>
        <button data-action="house-reset" title="Back to just the bedroom">Remove extra rooms</button>
      </div>
      <div class="dev-row">
        <button data-action="find-now">A rare find now</button>
        <button data-action="collect-all">Collect everything</button>
        <button data-action="collect-reset">Reset collection</button>
      </div>

      <h3>Seasons &amp; events</h3>
      <div class="dev-row">
        <select id="dev-season">${seasonOptions}</select>
        <select id="dev-event">${eventOptions}</select>
        <button data-action="season-set">Set</button>
      </div>
      <div class="dev-row">
        <button data-action="event-tokens">+100 tokens</button>
        <button data-action="event-gift" title="The daily gift can be claimed again">Gift again</button>
        <button data-action="event-reset" title="Tokens, goals and gift back to zero">Reset event</button>
      </div>

      <h3>Tutorial</h3>
      <div class="dev-row">
        <button data-action="tutorial-restart">Restart tutorial</button>
        <button data-action="tutorial-next">Next step</button>
        <button data-action="tutorial-skip">Skip</button>
      </div>
      <div class="dev-row">
        <button data-action="tips-reset">Ana's tips: show all again</button>
        <button data-action="tips-toggle">Ana's tips on/off</button>
        <button data-action="tips-quest">Pretend 1st request done</button>
      </div>

      <h3>Back garden</h3>
      <div class="dev-row">
        <button data-action="garden-go">Open it and go there</button>
        <button data-action="garden-ready" title="The beds and the animals">Everything ready now</button>
        <button data-action="garden-goods">+10 of every good</button>
      </div>
      <div class="dev-row">
        <button data-action="garden-day" title="Apples, and watering for neighbors, again">A new day</button>
        <button data-action="garden-help" title="A neighbor waters 2 of your beds">A friend waters</button>
        <button data-action="garden-reset">Start the garden again</button>
        <button data-action="stand-go">Farm stand: open it</button>
        <button data-action="stand-bot">Farm stand: a bot swaps</button>
      </div>

      <h3>Traits</h3>
      <div class="dev-row">
        <select id="dev-trait">${traitOptions}</select>
        <button data-action="xp">+100 XP</button>
        <button data-action="level">+1 Lv</button>
      </div>

      <h3>Furniture</h3>
      <div class="dev-row">
        <select id="dev-furniture">${furnitureOptions}</select>
        <button data-action="place">Place</button>
        <button data-action="unfurnish" title="Remove all crafted furniture">Remove all</button>
      </div>

      <h3>Yard</h3>
      <div class="dev-row">
        <select id="dev-decor">${decorOptions}</select>
        <button data-action="decor">Place</button>
        <button data-action="undecorate" title="Remove all decorations">Remove all</button>
      </div>

      <h3>Weather & neighborhood</h3>
      <div class="dev-row">
        <select id="dev-weather">${weatherOptions}</select>
        <button data-action="weather">Set</button>
      </div>
      <div class="dev-row">
        <select id="dev-disaster">${disasterOptions}</select>
        <button data-action="disaster-me">Hit me</button>
        <button data-action="disaster-random">Hit a neighbor</button>
      </div>
      <div class="dev-row">
        <button data-action="clear-disasters">Clear all disasters</button>
        <button data-action="tax">Charge tax now</button>
      </div>
      <div class="dev-row">
        <button data-action="leaves">Fill all yards with leaves</button>
      </div>

      <h3>City buildings</h3>
      <div class="dev-row">
        <select id="dev-building">${buildingOptions}</select>
        <button data-action="build">Build</button>
        <button data-action="build-all">Build all</button>
      </div>
      <div class="dev-row">
        <button data-action="unbuild">Remove all buildings</button>
        <button data-action="mayor">Be the mayor (on/off)</button>
      </div>

      ${RULES.elections.open ? `<h3>Elections</h3>
      <div class="dev-row">
        <button data-action="election-open">Open election now</button>
        <button data-action="election-end">End election (count votes)</button>
      </div>
      <div class="dev-row">
        <button data-action="election-votes">+10 votes for me</button>
      </div>` : ""}

      <h3>Pets</h3>
      <div class="dev-row">
        <select id="dev-pet">${petOptions}</select>
        <button data-action="pet-free">Adopt free</button>
      </div>
      <div class="dev-row">
        <button data-action="pet-rare">Next is Rare</button>
        <button data-action="pet-clear">Remove all pets</button>
      </div>

      <h3>Blueprints</h3>
      <div class="dev-row">
        <button data-action="bp-all">All blueprints</button>
        <button data-action="bp-none">Forget all</button>
        <button data-action="bp-specials">+10 specials</button>
      </div>

      <h3>Trips</h3>
      <div class="dev-row">
        <button data-action="trip-event">Trip story now</button>
        <button data-action="minigame-again" title="Play the mini-game again on this trip">Mini-game again</button>
        <button data-action="pet-walks">+5 walks (all pets)</button>
      </div>

      <h3>Welcome week</h3>
      <div class="dev-row">
        <button data-action="welcome-next">Next day's gift now</button>
        <button data-action="welcome-reset">Restart the week</button>
      </div>
      <h3>First steps</h3>
      <div class="dev-row">
        <button data-action="steps-reset">Restart first steps</button>
        <button data-action="steps-request">+1 request done</button>
      </div>
      <h3>Neighbors who play</h3>
      <div class="dev-row">
        <button data-action="npc-grow">Neighbors: +6 days of growing</button>
        <button data-action="npc-gift">A gift tomorrow (sure)</button>
        <button data-action="npc-ask">Deliver my request now</button>
      </div>
      <h3>Street projects</h3>
      <div class="dev-row">
        <button data-action="park-share">Neighbors give their share</button>
        <button data-action="park-fill">Fill this stage</button>
        <button data-action="park-build">Finish the neighbor's build</button>
        <button data-action="park-vote">End the vote now</button>
        <button data-action="park-reset">Restart all projects</button>
      </div>
      <h3>Hire a helper</h3>
      <div class="dev-row">
        <button data-action="hire-accept">Someone takes my job now</button>
        <button data-action="hire-finish">Finish the helper's work now</button>
      </div>

      <h3>Food</h3>
      <div class="dev-row">
        <button data-action="food-all">+1 of every dish</button>
        <button data-action="food-cooked">+250 Cooking XP</button>
        <button data-action="food-clear">Stop the dish's bonus</button>
      </div>

      <h3>Cook Together</h3>
      <div class="dev-row">
        <button data-action="cook-robot">Play with a robot (no prize)</button>
        <button data-action="cook-reset">Win today's food again</button>
      </div>

      <h3>Wandering merchant</h3>
      <div class="dev-row">
        <button data-action="merchant-come">Merchant now (new deals)</button>
        <button data-action="merchant-leave">Merchant leaves</button>
      </div>

      <h3>Quests</h3>
      <div class="dev-row">
        <button data-action="quest-new">New quest board</button>
      </div>

      <h3>Home</h3>
      <div class="dev-row">
        <button data-action="crate-fill">Fill the crate</button>
        <button data-action="crate-level">Crate level +1</button>
      </div>

      <h3>Health</h3>
      <div class="dev-row">
        <select id="dev-health">${healthOptions}</select>
        <button data-action="health">Set</button>
      </div>

      <h3>Character</h3>
      <div class="dev-row">
        <select id="dev-activity">${activityOptions}</select>
        <button data-action="activity">Go</button>
      </div>

      <h3>Timers</h3>
      <div class="dev-row">
        <button data-action="finish">Finish timer now</button>
      </div>

      <h3>Save</h3>
      <div class="dev-row">
        <button data-action="print">Print state</button>
        <button data-action="reset">Reset save</button>
      </div>

      <h3>Log</h3>
      <ul id="dev-log"></ul>
    </div>`;
  document.body.appendChild(panel);

  // ONE click listener for the whole panel ("event delegation").
  // We check which button was clicked by reading its data- attributes.
  panel.addEventListener("click", (event) => {
    const data = event.target.dataset;

    if (event.target.id === "dev-toggle") {
      const content = document.getElementById("dev-content");
      content.hidden = !content.hidden;   // show/hide
      event.target.textContent = content.hidden ? "🛠 Dev" : "✖ Close dev";
    }
    else if (data.gold) {
      addGold(Number(data.gold));   // data- values are text, so convert to a number
      devLog("Gold " + data.gold + " -> " + state.gold);
    }
    else if (data.action === "resource") {
      const name = document.getElementById("dev-resource").value;   // the chosen resource
      addResource(name, Number(data.amount));
      devLog(name + " +" + data.amount + " -> " + state.resources[name]);
    }
    else if (data.action === "resource-all") {
      // Every common material at once (special materials: "+10 specials" under Blueprints)
      for (const name of Object.keys(state.resources)) addResource(name, Number(data.amount));
      devLog("Every material +" + data.amount);
    }
    else if (data.action === "activity") {
      const activity = document.getElementById("dev-activity").value;
      if (activity === "wander") wander();
      else forceActivity(activity);
    }
    else if (data.action === "xp" || data.action === "level") {
      const traitId = document.getElementById("dev-trait").value;   // the chosen trait
      const xp = state.traits[traitId];
      // +1 level = exactly the XP missing to reach the next level
      const next = getXpForLevel(getLevel(xp) + 1);   // Infinity at the max level
      const amount = data.action === "xp" || next === Infinity ? 100 : next - xp;
      addTraitXp(traitId, amount);
      devLog(traitId + " +" + amount + " XP -> level " + getLevel(state.traits[traitId]));
    }
    else if (data.action === "welcome-next") { state.welcome.lastDay = questDay() - 1; checkWelcomeWeek(); devLog("Welcome week: next gift"); }
    else if (data.action === "steps-reset") { state.firstSteps = { claimed: [], told: [], requests: 0, finished: false }; saveState(); devLog("First steps restarted"); }
    else if (data.action === "npc-grow") { state.npcs.firstDay -= RULES.npcs.levelUpDays; state.npcs.checkedDay = null; devLog("Neighbors grew 6 days"); }
    else if (data.action === "npc-gift") { state.npcs.giftDay = null; state.npcs.checkedDay = null; RULES.npcs.giftChance = 1; devLog("A gift on the next check"); }
    else if (data.action === "npc-ask" && state.npcs.ask) { state.npcs.ask.acceptAt = Date.now(); devLog("Request: delivering now"); }
    else if (data.action && data.action.startsWith("park-")) devStreet(data.action.slice(5));
    else if (data.action === "hire-accept" && state.hire && !state.hire.helper) { state.hire.acceptAt = Date.now(); devLog("Hire: accepting now"); }
    else if (data.action === "hire-finish" && state.hire && state.hire.helper) { state.hire.endsAt = Date.now(); devLog("Hire: finishing now"); }
    else if (data.action === "steps-request") { noteRequestDone(); saveState(); devLog("First steps: +1 request"); }
    else if (data.action === "welcome-reset") { state.welcome = { claimed: 0, lastDay: questDay() }; saveState(); devLog("Welcome week restarted"); }
    else if (data.action === "garden-go") { if (!state.unlocked.includes("garden")) state.unlocked.push("garden"); goToGarden(); }   // garden.js
    else if (data.action === "garden-ready" && state.garden) {
      state.garden.beds.forEach((bed) => { if (bed.crop) bed.ready = Date.now(); });
      for (const animal of Object.values(state.garden.animals)) if (animal.ready) animal.ready = Date.now();
      saveState();
    }
    else if (data.action === "garden-goods") { for (const thing of [...Object.keys(RULES.garden.prices), "fertilizer"]) addResource(thing, 10); updateHud(); }
    else if (data.action === "garden-day" && state.garden) { state.garden.trees.fill(null); state.garden.npc.beds = {}; state.garden.helpDay = null; saveState(); }
    else if (data.action === "garden-help" && state.garden) {
      const beds = state.garden.beds.filter((bed) => bedGrowing(bed) && !bed.help).slice(0, 2);
      beds.forEach((bed) => helpBed(bed, "Maya", Date.now()));
      if (beds.length) sayWhoWatered("Maya", beds.length);
      saveState();
    }
    else if (data.action === "stand-go") { for (const id of ["garden", "stand"]) if (!state.unlocked.includes(id)) state.unlocked.push(id); goToGarden(); }   // farm-stand.js
    else if (data.action === "stand-bot" && state.garden) state.garden.stand.crates.forEach((crate) => { crate.at = 0; });
    else if (data.action === "garden-reset" && state.garden) { state.garden = newGarden(); saveState(); }
    else if (data.action === "food-all") { for (const id in RULES.food.dishes) state.food.have[id] = dishCount(id) + 1; saveState(); devLog("Food: +1 of every dish"); }
    else if (data.action === "food-cooked") { addTraitXp("cooking", 250); saveState(); devLog("Cooking: level " + getLevel(state.traits.cooking)); }
    else if (data.action === "food-clear") { state.food.eaten = { meal: null, dessert: null }; saveState(); updateFoodChip(); devLog("Food: no bonus"); }
    else if (data.action === "cook-robot") { if (!coopBusy()) coopStart("robot", "robot"); }   // cook-together.js
    else if (data.action === "cook-reset") { coopSaved().foods = 0; saveState(); devLog("Cook Together: today's food is open again"); }
    else if (data.action === "merchant-come") { state.merchant = null; merchantArrives(); }
    else if (data.action === "merchant-leave") { merchantLeaves(); devLog("Merchant: left"); }
    else if (data.action === "minigame-again") {
      if (state.activity) delete state.activity.minigame;
      saveState();
      devLog(state.activity && state.activity.type === "gather" ? "Mini-game: you can play again" : "Mini-game: start a trip first");
    }
    else if (data.action === "house-next") {
      // house.js: the first room you don't have yet (free, ready in 5 seconds)
      const next = Object.keys(RULES.house.rooms).find((id) => !roomData(id));
      if (next && !state.house.building) state.house.building = { room: next, endsAt: Date.now() + 5000 };
      saveState();
      devLog("House: building " + next);
    }
    else if (data.action === "house-finish") {
      if (state.house.building) state.house.building.endsAt = Date.now();
      houseTick();
    }
    else if (data.action === "house-reset") {
      state.extraRooms = {};
      state.house.building = null;
      goToRoom("bedroom");
      saveState();
      devLog("House: back to just the bedroom");
    }
    else if (data.action === "find-now") {
      // collection.js: a trip to a random place with the pity counter full = a sure find
      state.collection.findLuck = RULES.finds.pityTrips;
      const report = { title: "✨ Dev find", gains: [], notes: [] };
      rollRareFind({ trait: pickRandom(Object.keys(RULES.finds.items)), hours: 1 }, report);
      showReport(report);
    }
    else if (data.action === "collect-all") {
      for (const [id, category] of Object.entries(catalog())) state.collection[id] = category.entries.map((e) => e.id);
      saveState();
      updateCollectionBadge();
      devLog("Collection: everything collected (rewards ready to claim)");
    }
    else if (data.action === "season-set") {
      const season = document.getElementById("dev-season").value;
      const eventId = document.getElementById("dev-event").value;
      devSeason = Object.hasOwn(RULES.seasons.list, season) ? season : null;                         // seasons.js
      devEvent = eventId === "none" || Object.hasOwn(RULES.events.list, eventId) ? eventId : null;
      seasonsTick();
      updateWeatherChip();
      drawRoom();
      refreshPhone();
      devLog("Season -> " + currentSeason() + ", event -> " + (currentEventId() || "none"));
    }
    else if (data.action === "event-tokens") {
      const got = addEventTokens(100);
      refreshPhone();
      devLog(got ? "Event: +100 tokens" : "Event: no event right now");
    }
    else if (data.action === "event-gift") {
      state.events.giftDay = null;
      saveState();
      refreshPhone();
      devLog("Event: daily gift ready again");
    }
    else if (data.action === "event-reset") {
      state.events = { key: state.events.key, tokens: 0, earned: 0, claimed: [], giftDay: null };
      saveState();
      refreshPhone();
      devLog("Event: reset");
    }
    else if (data.action === "collect-reset") {
      state.collection = null;
      setupCollection();   // starts again from what you own right now
      updateCollectionBadge();
      devLog("Collection: reset");
    }
    else if (data.action === "nb-visit") {
      if (state.visitor) endVisit();
      startVisit(pickRandom(streetNeighbors()).id);
    }
    else if (data.action === "nb-points") {
      for (const player of streetNeighbors()) addNeighborPoints(player.id, 10);
      devLog("Neighbors: +10 friendship each");
      refreshPhone();
    }
    else if (data.action === "nb-birthday") {
      devBirthdayId = pickRandom(streetNeighbors()).id;
      devLog("Birthday today: " + devBirthdayId);
      refreshPhone();
    }
    else if (data.action === "nb-reset") {
      state.neighbors = {};
      saveState();
      devLog("Neighbors: friendships forgotten");
      refreshPhone();
    }
    else if (data.action === "tutorial-restart") {
      state.tutorial.step = "hello";
      state.tutorial.named = false;   // Ana asks your name again
      state.tutorial.tip = null;
      saveState();
      drawTutorial();
      devLog("Tutorial restarted");
    }
    else if (data.action === "tutorial-next") {
      if (tutorialActive()) nextTutorialStep();
    }
    else if (data.action === "tutorial-skip") {
      if (tutorialActive()) endTutorial(false);
    }
    // Ana's tips (ana-tips.js): forget the ones told, turn them off, or start the first-request one
    else if (data.action === "tips-reset") {
      state.tutorial.seen = [];
      state.tutorial.tip = null;
      saveState();
      devLog("Ana's tips: all of them can show again");
    }
    else if (data.action === "tips-toggle") {
      state.tutorial.tips = !state.tutorial.tips;
      saveState();
      devLog("Ana's tips " + (state.tutorial.tips ? "ON" : "OFF"));
    }
    else if (data.action === "tips-quest") {
      state.tutorial.quest = true;
      saveState();
      devLog("Ana's tips: first request done");
    }
    else if (data.action === "player-level") {
      // The XP missing to the next player level goes to the trait picked under "Traits"
      const traitId = document.getElementById("dev-trait").value;
      addTraitXp(traitId, getPlayerLevelXp(playerLevel() + 1) - getPlayerXp(state.traits));
      updateHud();
      devLog("Player level -> " + playerLevel() + " (XP to " + traitId + ")");
    }
    else if (data.action === "unlock-next") { state.lastUnlock = { id: null, at: 0 }; openNextInLine(); }   // unlocks.js
    else if (data.action === "unlock-all") {
      state.devUnlockAll = !state.devUnlockAll;
      saveState();
      applyUnlocks();
      refreshPhone();
      devLog("Unlock everything: " + (state.devUnlockAll ? "on" : "off"));
    }
    else if (data.action === "weather") {
      setDevWeather(document.getElementById("dev-weather").value);
      devLog("Weather -> " + currentWeather());
    }
    else if (data.action === "disaster-me" || data.action === "disaster-random") {
      const type = document.getElementById("dev-disaster").value;
      const id = data.action === "disaster-me" ? "me" : pickRandom(myNeighbors()).id;
      hitHouse(id, type);
    }
    else if (data.action === "clear-disasters") {
      clearDisasters();
      devLog("All disasters cleared");
    }
    else if (data.action === "tax") {
      state.city.lastTax = Date.now() - taxPeriodMs();   // pretend a tax period passed
      checkTaxes();
    }
    else if (data.action === "leaves") {
      for (const id of housesIn(MY_NEIGHBORHOOD).map((h) => h.id)) {
        leafPlace(id).lastLeaf = 0;   // pretend a long time passed
        growLeaves(id);
      }
      drawRoom();
      devLog("Leaves everywhere!");
    }
    else if (data.action === "build") devBuild(document.getElementById("dev-building").value);   // city-map.js
    else if (data.action === "build-all") devBuildAll();
    else if (data.action === "pet-free") devAdoptFree(document.getElementById("dev-pet").value);   // pets.js
    else if (data.action === "pet-rare") devNextIsRare();
    else if (data.action === "pet-clear") devRemovePets();
    else if (data.action === "crate-fill") devFillCrate();   // home.js
    else if (data.action === "bp-all") devAllBlueprints();   // blueprints.js
    else if (data.action === "quest-new") devNewBoard();      // quests.js
    else if (data.action === "trip-event") devTripEvent();    // trip-events.js
    else if (data.action === "pet-walks") { state.pets.forEach((p) => (p.walks += 5)); saveState(); showMessage("Dev: +5 walks for every pet."); }
    else if (data.action === "bp-none") devForgetBlueprints();
    else if (data.action === "bp-specials") devSpecials();
    else if (data.action === "crate-level") devCrateLevel();
    else if (data.action === "unbuild") devRemoveBuildings();
    else if (data.action === "mayor") devToggleMayor();
    else if (data.action === "election-open") devOpenCampaign();   // election.js
    else if (data.action === "election-end") devEndCampaign();
    else if (data.action === "election-votes") devAddVotes();
    else if (data.action === "health") {
      setHealth(document.getElementById("dev-health").value);
    }
    else if (data.action === "place") {
      const id = document.getElementById("dev-furniture").value;
      placeFurniture(id);
      devLog("Placed " + id);
    }
    else if (data.action === "decor") {
      const id = document.getElementById("dev-decor").value;
      placeDecoration(id);
      devLog("Placed " + id + " in the yard");
    }
    else if (data.action === "undecorate") {
      removeDecorations();
      devLog("Removed all decorations");
    }
    else if (data.action === "unfurnish") {
      removeCraftedFurniture();
      devLog("Removed all crafted furniture");
    }
    else if (data.action === "finish" && state.activity) {
      state.activity.endsAt = Date.now();   // pretend the time is up
      checkActivity();
    }
    else if (data.action === "print") {
      devLog("Gold " + state.gold + ", resources " + JSON.stringify(state.resources));
      console.log(state);   // the FULL state goes to the browser console (press F12)
      devLog("Full state printed in the console (F12)");
    }
    else if (data.action === "reset") {
      askPlayer("Erase the save and start over?", { yes: "Erase it" }).then((yes) => {
        if (!yes) return;
        resetState();
        drawRoom();
        applyCharacterLook();
        devLog("Save reset. New game started.");
      });
    }

    updateHud();   // show the new numbers
  });

  devLog("Dev mode ON");
}
