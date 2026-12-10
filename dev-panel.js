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

// true when the address has "?dev" in it
const DEV_MODE = new URLSearchParams(window.location.search).has("dev");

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

  // One row of buttons per resource, e.g. "Logs +10 +100"
  let resourceRows = "";
  for (const name in state.resources) {
    resourceRows += `
      <div class="dev-row">
        <span>${name}</span>
        <button data-resource="${name}" data-amount="10">+10</button>
        <button data-resource="${name}" data-amount="100">+100</button>
      </div>`;
  }

  // One <option> per trait for the trait dropdown
  let traitOptions = "";
  for (const trait of RULES.traits) {
    traitOptions += `<option value="${trait.id}">${trait.icon} ${trait.id}</option>`;
  }

  // One button per craftable furniture, to place it instantly
  let furnitureButtons = "";
  for (const id in RULES.crafting.recipes) {
    furnitureButtons += `<button data-furniture="${id}" title="Place ${id}">${RULES.crafting.recipes[id].icon}</button>`;
  }

  // One button per health state, to force it
  let healthButtons = "";
  for (const status in RULES.health.states) {
    const info = RULES.health.states[status];
    healthButtons += `<button data-health="${status}" title="${info.name}">${info.icon}</button>`;
  }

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
      ${resourceRows}

      <h3>Traits</h3>
      <div class="dev-row">
        <select id="dev-trait">${traitOptions}</select>
        <button data-action="xp">+100 XP</button>
        <button data-action="level">+1 Lv</button>
      </div>

      <h3>Furniture</h3>
      <div class="dev-row">
        ${furnitureButtons}
        <button data-action="unfurnish">Remove</button>
      </div>

      <h3>Health</h3>
      <div class="dev-row">${healthButtons}</div>

      <h3>Timers</h3>
      <div class="dev-row">
        <button data-action="finish">Finish timer now</button>
      </div>

      <h3>Character</h3>
      <div class="dev-row">
        <button data-activity="lookOutside">Window</button>
        <button data-activity="useComputer">Computer</button>
        <button data-activity="readInBed">Bed</button>
        <button data-activity="wander">Wander</button>
        <button data-action="hair" title="Next hairstyle">💇</button>
      </div>
      <div class="dev-row">
        <button data-activity="readOnChair" title="Chair">🪑</button>
        <button data-activity="sitOnSofa" title="Sofa">🛋️</button>
        <button data-activity="watchTV" title="TV">📺</button>
        <button data-activity="useLamp" title="Lamp">💡</button>
        <button data-activity="kickBall" title="Ball">⚽</button>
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
    }
    else if (data.gold) {
      addGold(Number(data.gold));   // data- values are text, so convert to a number
      devLog("Gold " + data.gold + " -> " + state.gold);
    }
    else if (data.resource) {
      addResource(data.resource, Number(data.amount));
      devLog(data.resource + " +" + data.amount + " -> " + state.resources[data.resource]);
    }
    else if (data.activity === "wander") {
      wander();
    }
    else if (data.action === "hair") {
      // Switch to the next hairstyle (sprites-character.js)
      const styles = Object.keys(HAIR_STYLES);
      const now = styles.indexOf(state.character.look.hairStyle);
      state.character.look.hairStyle = styles[(now + 1) % styles.length];
      saveState();
      devLog("Hair: " + state.character.look.hairStyle);
    }
    else if (data.activity) {
      forceActivity(data.activity);
    }
    else if (data.action === "xp" || data.action === "level") {
      const traitId = document.getElementById("dev-trait").value;   // the chosen trait
      const xp = state.traits[traitId];
      // +1 level = exactly the XP missing to reach the next level
      const amount = data.action === "xp" ? 100 : getXpForLevel(getLevel(xp) + 1) - xp;
      addTraitXp(traitId, amount);
      devLog(traitId + " +" + amount + " XP -> level " + getLevel(state.traits[traitId]));
    }
    else if (data.health) {
      setHealth(data.health);
    }
    else if (data.furniture) {
      placeFurniture(data.furniture);
      devLog("Placed " + data.furniture);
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
    else if (data.action === "reset" && confirm("Erase the save and start over?")) {
      resetState();
      drawRoom();
      applyCharacterLook();
      devLog("Save reset. New game started.");
    }

    updateHud();   // show the new numbers
  });

  devLog("Dev mode ON");
}
