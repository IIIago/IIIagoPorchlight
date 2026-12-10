// =========================================================
// GAME STATE
// "State" = everything about the player's game right now:
// gold, resources, and how their room looks.
//
// We save it in the browser's localStorage, so a page
// refresh doesn't erase your progress.
//
// SECURITY NOTE: localStorage can be edited by anyone with
// the browser's developer tools. That's fine for a prototype.
// Later the real state will live on the server.
// =========================================================

// The name our save uses inside localStorage
const SAVE_KEY = "iiiago-first-game-save";

// Change this number when the shape of the state changes.
// Old saves with a different version get replaced by a fresh game,
// so they can't break the new code.
const SAVE_VERSION = 2;   // 2: added the character

// The game's current state. Every other file reads and changes this.
let state;

// Builds a brand new game (a new object every time it's called).
function createNewState() {
  return {
    version: SAVE_VERSION,
    gold: RULES.startingGold,
    resources: { ...RULES.startingResources },   // "..." copies the object

    // Health state (see health.js). "until" = when it ends (null = never).
    health: { status: "healthy", until: null },

    // The timed activity running right now (see activities.js), or null.
    activity: null,

    // XP for each trait, e.g. { woodcraft: 0, mining: 0, ... }.
    // We only save XP: the level is calculated from it (getLevel),
    // so the two can never disagree.
    traits: createStartingTraits(),

    // How the character looks. Each color becomes a CSS variable,
    // just like furniture. Clothes customization will change these.
    character: {
      look: { skin: "#f1c27d", hair: "#4a2c1a", shirt: "#2a9d8f", pants: "#264653" },
    },

    room: {
      colors: { wall: "#f6d6a8", floor: "#b07a4f" },

      // Each furniture item:
      //   id     -> unique name, to find this exact item
      //   type   -> kind of furniture (matches a CSS class)
      //   x, y, width, height -> position and size, in % of the room
      //   colors -> each one becomes a CSS variable (e.g. --frame)
      //   spot   -> where the character stands to use it, in % of the room,
      //             and what it does there. The character uses this later.
      // Items are drawn in list order: later items appear on top.
      objects: [
        {
          id: "window1", name: "Window", type: "window",
          x: 41, y: 10, width: 18, height: 34,
          colors: { frame: "#ffffff", glass: "#9fd8ff", sun: "#ffd93d" },
          spot: { x: 50, y: 85, action: "lookOutside" },
        },
        {
          id: "carpet1", name: "Silly Carpet", type: "carpet",
          x: 34, y: 80, width: 30, height: 15,
          colors: { rug: "#ff7eb6", dots: "#ffe066" },
          spot: null,   // nothing to do with the carpet (yet!)
        },
        {
          id: "desk1", name: "Desk with Computer", type: "desk",
          x: 64, y: 40, width: 30, height: 46,
          colors: { wood: "#8b5a2b", computer: "#333333", screen: "#3a7bd5" },
          spot: { x: 76, y: 86, action: "useComputer" },
        },
        {
          id: "bed1", name: "Bed", type: "bed",
          x: 4, y: 55, width: 34, height: 33,
          colors: { frame: "#6b4226", blanket: "#e63946", pillow: "#ffffff" },
          spot: { x: 31, y: 66, action: "readInBed" },   // feet here, head on the pillow
        },
      ],
    },
  };
}

// Everyone starts with 0 XP in every trait from the rules.
function createStartingTraits() {
  const traits = {};
  for (const trait of RULES.traits) {
    traits[trait.id] = 0;
  }
  return traits;
}

// Writes the state into localStorage as text (JSON).
function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

// Reads the save. Starts a new game if there's no save,
// if it's broken, or if it's from an older version.
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && saved.version === SAVE_VERSION) {
      // Fill in fields that were added AFTER this save was made.
      // "..." copies fields: first all fields of a new game, then the
      // saved ones on top, so saved values win and missing ones get a default.
      // This way new features don't need to erase old saves.
      const fresh = createNewState();
      state = { ...fresh, ...saved };
      state.traits = { ...fresh.traits, ...saved.traits };            // new traits too
      state.resources = { ...fresh.resources, ...saved.resources };   // new resources too
      return;
    }
  } catch (error) {
    console.warn("Save was broken, starting a new game.", error);
  }
  state = createNewState();
  saveState();
}

// Adds gold (use a negative number to remove). Gold never goes below 0.
// All gold changes go through here, so the rules live in one place.
function addGold(amount) {
  state.gold = Math.max(0, state.gold + amount);
  saveState();
}

// Same idea for resources, e.g. addResource("logs", 10).
function addResource(name, amount) {
  state.resources[name] = Math.max(0, state.resources[name] + amount);
  saveState();
}

// Adds XP to a trait and returns how many levels were gained (usually 0).
function addTraitXp(traitId, amount) {
  const levelBefore = getLevel(state.traits[traitId]);
  state.traits[traitId] = Math.max(0, state.traits[traitId] + amount);
  saveState();
  return getLevel(state.traits[traitId]) - levelBefore;
}

// Throws away the save and starts over (the dev panel uses this).
function resetState() {
  state = createNewState();
  saveState();
}
