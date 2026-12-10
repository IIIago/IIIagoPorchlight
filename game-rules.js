// =========================================================
// GAME RULES
// All the numbers that decide how the game plays live here:
// starting values, costs, timers, rewards, chances.
//
// Why a separate file? Rules must eventually run on a SERVER,
// because players can edit anything in their browser.
// Keeping them in one place makes that move easy later.
// =========================================================

const RULES = {
  // What a brand new player starts with
  startingGold: 50,
  startingResources: {
    logs: 0,
    ores: 0,
    cloth: 0,
  },

  // How many REAL seconds one GAME hour lasts.
  // 10 = fast, for testing (a 2h shift takes 20 seconds).
  // When the game is real, this becomes 3600 (one real hour).
  secondsPerGameHour: 10,

  // Work: everyone starts as a freelancer, working at the computer.
  work: {
    shifts: [2, 4, 8, 12],   // the shift lengths you can choose, in game hours
    goldPerHour: 10,
  },

  // Study: raises ONE trait's XP, at the computer.
  study: {
    sessions: [1, 2, 4, 8],  // the session lengths you can choose, in game hours
    xpPerHour: 50,
  },

  // XP needed for level 1 (see getLevel below)
  xpPerLevel: 100,

  // All the traits (skills). id = the name used in the save.
  traits: [
    { id: "woodcraft",   icon: "🪚", group: "Crafting & Production" },
    { id: "cooking",     icon: "🍳", group: "Crafting & Production" },
    { id: "engineering", icon: "⚙️", group: "Crafting & Production" },
    { id: "mining",      icon: "⛏️", group: "Gathering & Resources" },
    { id: "logging",     icon: "🪓", group: "Gathering & Resources" },
    { id: "herbalism",   icon: "🌿", group: "Gathering & Resources" },
    { id: "hunting",     icon: "🏹", group: "Gathering & Resources" },
    { id: "farming",     icon: "🌾", group: "Gathering & Resources" },
    { id: "trading",     icon: "💰", group: "Knowledge & Utility" },
    { id: "negotiation", icon: "🤝", group: "Knowledge & Utility" },
    { id: "leadership",  icon: "👑", group: "Knowledge & Utility" },
  ],
};

// How much gold a work shift pays.
// It's a function, so the formula can get smarter later
// (bonuses for long shifts, the "Motivated" health state...).
function getWorkReward(hours) {
  return hours * RULES.work.goldPerHour;
}

// How much XP a study session gives.
function getStudyXp(hours) {
  return hours * RULES.study.xpPerHour;
}

// Turns XP into a level. Each level costs MORE than the last:
//   level 1 = 100 XP, level 2 = 400 XP, level 3 = 900 XP ...
//   (the XP needed is 100 × level × level)
// Math.sqrt is the square root, the opposite of "level × level".
function getLevel(xp) {
  return Math.floor(Math.sqrt(xp / RULES.xpPerLevel));
}

// The total XP needed to reach a level (the opposite of getLevel).
function getXpForLevel(level) {
  return RULES.xpPerLevel * level * level;
}

// Finds a trait's info by its id, e.g. getTrait("mining").icon -> "⛏️"
function getTrait(id) {
  return RULES.traits.find((trait) => trait.id === id);
}
