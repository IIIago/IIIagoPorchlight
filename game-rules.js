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
    herbs: 0,
    meat: 0,
    crops: 0,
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

  // Gathering: go outside (through the window menu) and bring back resources.
  // Gathering traits get XP ONLY by gathering, never by studying.
  gathering: {
    // Which trait gathers which resource
    resources: {
      logging: "logs",
      mining: "ores",
      herbalism: "herbs",
      hunting: "meat",
      farming: "crops",
    },

    // Trip lengths and their "efficiency". Shorter trips pay more PER HOUR,
    // to reward active players. Long trips still exist for AFK players.
    // Example (level 0): 4 trips of 2h = 40 logs, one 8h trip = 30 logs.
    trips: [
      { hours: 2,  efficiency: 1.0 },
      { hours: 4,  efficiency: 0.9 },
      { hours: 8,  efficiency: 0.75 },
      { hours: 12, efficiency: 0.65 },
    ],

    resourcesPerHour: 5,
    xpPerHour: 50,
    bonusPerLevel: 0.1,   // +10% resources for each trait level
  },

  // Crafting: spend gold and resources to build furniture, at home.
  //   cost   -> what you pay when you START ("gold" or any resource)
  //   trait / level -> the trait level you need (null = anyone can)
  //   hours  -> how long it takes, in game hours
  //   xp     -> XP for that trait when it's done
  crafting: {
    recipes: {
      ball:  { name: "Ball",  icon: "⚽", cost: { crops: 10, gold: 5 },             trait: null,          level: 0, hours: 1, xp: 0 },
      chair: { name: "Chair", icon: "🪑", cost: { logs: 30, gold: 10 },             trait: "woodcraft",   level: 1, hours: 1, xp: 50 },
      lamp:  { name: "Lamp",  icon: "💡", cost: { ores: 10, logs: 10, gold: 20 },   trait: "engineering", level: 1, hours: 2, xp: 100 },
      sofa:  { name: "Sofa",  icon: "🛋️", cost: { logs: 40, crops: 20, gold: 30 },  trait: "woodcraft",   level: 2, hours: 4, xp: 200 },
      tv:    { name: "TV",    icon: "📺", cost: { ores: 25, gold: 50 },             trait: "engineering", level: 2, hours: 4, xp: 200 },
    },
  },

  // Health: one state at a time. It lasts some game hours, then you're Healthy again.
  //   effects -> multiplies rewards: 1.2 = +20%, 0.8 = -20%
  //             (gold = work pay, xp = all XP, resources = gathering)
  health: {
    states: {
      healthy:   { icon: "🙂", name: "Healthy",   hours: 0, effects: {} },
      motivated: { icon: "🤩", name: "Motivated", hours: 4, effects: { gold: 1.2, xp: 1.2 } },
      sick:      { icon: "🤒", name: "Sick",      hours: 6, effects: { gold: 0.9, xp: 0.8 } },
      exhausted: { icon: "😩", name: "Exhausted", hours: 4, effects: { resources: 0.75 } },
      injured:   { icon: "🤕", name: "Injured",   hours: 8, effects: { resources: 0.75, xp: 0.75 } },
    },

    // The chance rolls made when an activity ENDS: [state, chance].
    // Outside is riskier than home. Gathering risks depend on the trait.
    risks: {
      work:  [["motivated", 0.30], ["sick", 0.03]],
      study: [["sick", 0.03]],
      craft: [["sick", 0.03]],
      gather: {
        logging:   [["exhausted", 0.25]],
        mining:    [["exhausted", 0.25]],
        hunting:   [["injured", 0.20]],
        herbalism: [["sick", 0.08]],
        farming:   [["sick", 0.08]],
      },
    },

    // Each level of the trait you used lowers BAD risks by 10%...
    riskDropPerLevel: 0.1,
    // ...but never below 20% of the normal risk.
    minRiskFactor: 0.2,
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

// Is this a gathering trait? (true for logging, mining...)
function isGatheringTrait(traitId) {
  return traitId in RULES.gathering.resources;
}

// Finds a trip's info by its length, e.g. getTrip(8).efficiency -> 0.75
function getTrip(hours) {
  return RULES.gathering.trips.find((trip) => trip.hours === hours);
}

// How many resources a trip brings back, for a trait level.
//   hours × per hour × trip efficiency × level bonus, rounded
function getGatherAmount(level, hours) {
  const g = RULES.gathering;
  const levelBonus = 1 + level * g.bonusPerLevel;   // level 3 -> 1.3 (= +30%)
  return Math.round(hours * g.resourcesPerHour * getTrip(hours).efficiency * levelBonus);
}

// How much XP a trip gives. Same efficiency idea: short trips win.
function getGatherXp(hours) {
  return Math.round(hours * RULES.gathering.xpPerHour * getTrip(hours).efficiency);
}

// The real chance of a health roll, after the trait level discount.
// Example: exhausted 25%, logging level 3 -> 25% × (1 - 0.3) = 17.5%
// Good states (motivated) don't get smaller with level.
function getRiskChance(healthState, baseChance, traitLevel) {
  if (healthState === "motivated") return baseChance;
  const h = RULES.health;
  const factor = Math.max(h.minRiskFactor, 1 - traitLevel * h.riskDropPerLevel);
  return baseChance * factor;
}

// Finds a trait's info by its id, e.g. getTrait("mining").icon -> "⛏️"
function getTrait(id) {
  return RULES.traits.find((trait) => trait.id === id);
}
