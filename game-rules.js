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
};

// How much gold a work shift pays.
// It's a function, so the formula can get smarter later
// (bonuses for long shifts, the "Motivated" health state...).
function getWorkReward(hours) {
  return hours * RULES.work.goldPerHour;
}
