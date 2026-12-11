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
  // (present day: materials come from places in the city, see gathering)
  startingResources: {
    wood: 0,
    metal: 0,
    parts: 0,     // electronic parts
    herbs: 0,
    flowers: 0,
    fish: 0,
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

  // Gathering: go out into the city (through the door) and bring back materials.
  // Gathering traits get XP ONLY by gathering, never by studying.
  gathering: {
    // Each gathering trait is a PLACE in the city.
    //   gives -> what you bring back, as a share of the trip's total:
    //            { metal: 0.6, parts: 0.4 } = 60% metal, 40% parts
    places: {
      woodworking: { place: "Lumber yard",    icon: "🏗️", gives: { wood: 1 } },
      recycling:   { place: "Scrapyard",      icon: "🚛", gives: { metal: 0.6, parts: 0.4 } },
      gardening:   { place: "Park",           icon: "🌳", gives: { herbs: 0.6, flowers: 0.4 } },
      fishing:     { place: "The pier",       icon: "⚓", gives: { fish: 1 } },
      farming:     { place: "Community farm", icon: "🚜", gives: { crops: 1 } },
      thrifting:   { place: "Thrift market",  icon: "🏪", gives: { cloth: 1 } },
    },

    // Trip lengths and their "efficiency". Shorter trips pay more PER HOUR,
    // to reward active players. Long trips still exist for AFK players.
    // Example (level 0): 4 trips of 2h = 40 wood, one 8h trip = 30 wood.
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
    // Good recipes MIX materials from different gathering traits,
    // so specialists need each other (see IDEAS.md).
    recipes: {
      ball:  { name: "Ball",  icon: "⚽", cost: { cloth: 10, gold: 5 },               trait: null,          level: 0, hours: 1, xp: 0 },
      chair: { name: "Chair", icon: "🪑", cost: { wood: 30, gold: 10 },               trait: "carpentry",   level: 1, hours: 1, xp: 50 },
      lamp:  { name: "Lamp",  icon: "💡", cost: { metal: 10, parts: 5, gold: 20 },    trait: "engineering", level: 1, hours: 2, xp: 100 },
      sofa:  { name: "Sofa",  icon: "🛋️", cost: { wood: 40, cloth: 20, gold: 30 },    trait: "carpentry",   level: 2, hours: 4, xp: 200 },
      tv:    { name: "TV",    icon: "📺", cost: { metal: 20, parts: 15, gold: 50 },   trait: "engineering", level: 2, hours: 4, xp: 200 },
    },
  },

  // Yard decorations: bought in the Garden app, placed right away (no timer).
  // You can have many of each, up to "max" in total.
  // Plants need materials from Gardening, so gardeners have customers.
  decorations: {
    max: 20,
    items: {
      flowers: { name: "Flower bed", icon: "🌷", cost: { flowers: 8, gold: 10 } },
      bush:    { name: "Bush",       icon: "🌿", cost: { herbs: 6, gold: 15 } },
      tree:    { name: "Tree",       icon: "🌳", cost: { herbs: 10, wood: 10, gold: 60 } },
      gnome:   { name: "Gnome",      icon: "🧙", cost: { metal: 5, gold: 40 } },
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
        woodworking: [["exhausted", 0.25]],   // heavy lifting
        recycling:   [["injured", 0.20]],     // cuts from scrap metal
        gardening:   [["sick", 0.08]],
        fishing:     [["sick", 0.08]],        // cold and wet at the pier
        farming:     [["sick", 0.08]],
        thrifting:   [["sick", 0.03]],        // mostly indoors
      },
    },

    // Each level of the trait you used lowers BAD risks by 10%...
    riskDropPerLevel: 0.1,
    // ...but never below 20% of the normal risk.
    minRiskFactor: 0.2,
  },

  // XP needed for level 1 (see getLevel below)
  xpPerLevel: 100,

  // All the traits (skills). id = the name used in the save, name = what players see.
  traits: [
    { id: "carpentry",   name: "Carpentry",     icon: "🪚", group: "Crafting & Production" },
    { id: "engineering", name: "Engineering",   icon: "⚙️", group: "Crafting & Production" },
    { id: "tailoring",   name: "Tailoring",     icon: "🧵", group: "Crafting & Production" },
    { id: "cooking",     name: "Cooking",       icon: "🍳", group: "Crafting & Production" },
    { id: "woodworking", name: "Woodworking",   icon: "🪵", group: "Gathering & Resources" },
    { id: "recycling",   name: "Recycling",     icon: "♻️", group: "Gathering & Resources" },
    { id: "gardening",   name: "Gardening",     icon: "🌿", group: "Gathering & Resources" },
    { id: "fishing",     name: "Fishing",       icon: "🎣", group: "Gathering & Resources" },
    { id: "farming",     name: "Urban farming", icon: "🌾", group: "Gathering & Resources" },
    { id: "thrifting",   name: "Thrifting",     icon: "🛍️", group: "Gathering & Resources" },
    { id: "trading",     name: "Trading",       icon: "💰", group: "Knowledge & Utility" },
    { id: "negotiation", name: "Negotiation",   icon: "🤝", group: "Knowledge & Utility" },
    { id: "leadership",  name: "Leadership",    icon: "👑", group: "Knowledge & Utility" },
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

// Is this a gathering trait? (true for woodworking, recycling...)
function isGatheringTrait(traitId) {
  return traitId in RULES.gathering.places;
}

// Finds a trip's info by its length, e.g. getTrip(8).efficiency -> 0.75
function getTrip(hours) {
  return RULES.gathering.trips.find((trip) => trip.hours === hours);
}

// How many resources IN TOTAL a trip brings back, for a trait level.
//   hours × per hour × trip efficiency × level bonus, rounded
function getGatherAmount(level, hours) {
  const g = RULES.gathering;
  const levelBonus = 1 + level * g.bonusPerLevel;   // level 3 -> 1.3 (= +30%)
  return Math.round(hours * g.resourcesPerHour * getTrip(hours).efficiency * levelBonus);
}

// What a trip brings back, split between the place's materials.
//   getGatherHaul("recycling", 0, 2) -> { metal: 6, parts: 4 }
function getGatherHaul(traitId, level, hours) {
  const total = getGatherAmount(level, hours);
  const gives = RULES.gathering.places[traitId].gives;
  const haul = {};
  for (const resource in gives) haul[resource] = Math.round(total * gives[resource]);
  return haul;
}

// How much XP a trip gives. Same efficiency idea: short trips win.
function getGatherXp(hours) {
  return Math.round(hours * RULES.gathering.xpPerHour * getTrip(hours).efficiency);
}

// The real chance of a health roll, after the trait level discount.
// Example: exhausted 25%, woodworking level 3 -> 25% × (1 - 0.3) = 17.5%
// Good states (motivated) don't get smaller with level.
function getRiskChance(healthState, baseChance, traitLevel) {
  if (healthState === "motivated") return baseChance;
  const h = RULES.health;
  const factor = Math.max(h.minRiskFactor, 1 - traitLevel * h.riskDropPerLevel);
  return baseChance * factor;
}

// Finds a trait's info by its id, e.g. getTrait("recycling").icon -> "♻️"
function getTrait(id) {
  return RULES.traits.find((trait) => trait.id === id);
}
