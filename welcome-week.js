// =========================================================
// WELCOME WEEK (2026-12-12)
// The first days decide if a player comes back. So: a gift for each of the
// first 7 days you come back after your first day. Day 7 = the Party hat,
// a hat nobody can get any other way.
// Gifts, never punishment: a missed day doesn't reset anything, the next
// gift just waits for you. The gifts are in game-rules.js (RULES.welcomeWeek).
// A "day" is the quest day (quests.js: it starts at 4:00 at night).
//
// Saved: state.welcome = { claimed: 3, lastDay: 20434 }   (lastDay = the day of the last gift)
//
// SECURITY NOTE: the day comes from the device's clock, so a player could
// change the clock to get the 7 gifts faster. They're small, and later
// the server decides the day.
// =========================================================

// How many welcome gifts you got (0 to 7). unlocks.js asks this for the Party hat.
function welcomeDaysClaimed() {
  return state.welcome ? state.welcome.claimed : 0;
}

// A gift in words, for "Tomorrow: ..." (e.g. "60 gold", "a Floor lamp", "the Party hat")
function welcomeGiftText(gift) {
  return Object.entries(gift).map(([key, value]) => {
    if (key === "furniture") return "a " + RULES.crafting.recipes[value].name;
    if (key === "xp") return value + " XP for your best skill";
    if (key === "levelUp") return "XP up to level " + value;
    if (key === "hat") return "the " + HATS[value].name + " (only from the welcome week!)";
    return value + " " + (key === "gold" ? "gold" : thingName(key));
  }).join(", ");
}

// A reward with icons, for the Goals tab (playtest 2c: "30 [gold] 20 [wood]", no 🎁)
function rewardHtml(gift) {
  return Object.entries(gift).map(([key, value]) => {
    if (key === "furniture") return "🛋️ " + RULES.crafting.recipes[value].name;
    if (key === "xp") return "+" + value + " XP";
    if (key === "levelUp") return "XP up to level " + value;
    if (key === "drink") return "⚡ " + RULES.speedUp.drinks[value].name;
    if (key === "hat") return "🎉 " + HATS[value].name;
    return `<span class="reward-part">${value}${pixelIcon(key)}</span>`;
  }).join(" ");
}

// The 7 days as little boxes: ✓ = got it, the gift of today shines
function welcomeStripHtml() {
  const claimed = welcomeDaysClaimed();
  return `<div class="welcome-strip">${RULES.welcomeWeek.map((gift, i) => {
    const icon = gift.hat ? "🎉" : gift.furniture ? "🛋️" : gift.xp ? "📚" : gift.gold ? "🪙" : "🎁";
    const kind = i < claimed - 1 ? "got" : i === claimed - 1 ? "today" : "";
    return `<span class="welcome-day ${kind}"><small>Day ${i + 1}</small>${i < claimed - 1 ? "✓" : icon}</span>`;
  }).join("")}</div>`;
}

// Gives one gift. Gold and materials show as tiles in the report; the rest as notes.
// (first-steps.js uses it too, for its rewards)
function giveRewards(gift) {
  const gains = [];
  const notes = [];
  for (const [key, value] of Object.entries(gift)) {
    if (key === "furniture") {
      const place = placeFurniture(value);   // crafting.js: in the room you're in, or another place if it's full
      notes.push("🛋️ A " + RULES.crafting.recipes[value].name + " for your room!" + (place === currentRoomId ? "" : " " + placedElsewhereText(place)));
    } else if (key === "xp") {
      const trait = bestTrait() || getTrait(RULES.tutorial.study.trait);   // phone.js: your best skill
      addTraitXp(trait.id, value);
      notes.push("📚 +" + value + " " + trait.name + " XP");
    } else if (key === "levelUp") {
      // Just the XP you still need to reach that level (nothing if you're already there)
      const need = getPlayerLevelXp(value) - getPlayerXp(state.traits);   // game-rules.js
      if (need > 0) {
        const trait = bestTrait() || getTrait(RULES.tutorial.study.trait);
        addTraitXp(trait.id, need);
        notes.push("📚 +" + need + " " + trait.name + " XP");
      }
    } else if (key === "drink") {
      addDrink(value, 1);   // speedup.js
      notes.push("⚡ " + RULES.speedUp.drinks[value].name + " (-" + durationText(drinkSeconds(value)) + "): use it to speed up what you're doing.");
    } else if (key === "hat") {
      notes.push("🎉 The " + HATS[value].name + " is yours: wear it in the Me app!");
    } else if (key === "gold") {
      addGold(value);
      gains.push(["gold", value]);
    } else {
      addResource(key, value);
      gains.push([key, value]);
    }
  }
  return { gains, notes };
}

// Is there a gift waiting? (a new day, the tutorial is over, no popup in the way)
function checkWelcomeWeek() {
  const w = state.welcome;
  if (tutorialActive() || w.claimed >= RULES.welcomeWeek.length || questDay() <= w.lastDay) return;
  if (!document.getElementById("report-popup").hidden || !document.getElementById("event-popup").hidden) return;

  const gift = RULES.welcomeWeek[w.claimed];
  w.claimed++;
  w.lastDay = questDay();
  const { gains, notes } = giveRewards(gift);
  saveState();
  updateHud();

  const next = RULES.welcomeWeek[w.claimed];
  notes.push(next ? "Tomorrow: " + welcomeGiftText(next) + "." : "That was the whole week. Thanks for coming back! 💛");
  showReport({
    title: "🎁 Welcome week: day " + w.claimed + " of " + RULES.welcomeWeek.length,
    gains,
    notes: [{ picture: welcomeStripHtml(), text: "" }, ...notes.map((text) => ({ text }))],
    sound: "levelup",
  });
  notify("🎁 Welcome week, day " + w.claimed + ": " + welcomeGiftText(gift) + ".");
  devLog("Welcome week: day " + w.claimed);
}

// Setup (main.js): check the save. A new save starts today, so the first gift comes TOMORROW.
function setupWelcomeWeek() {
  const w = state.welcome && typeof state.welcome === "object" ? state.welcome : {};
  const today = questDay();
  state.welcome = {
    claimed: Number.isInteger(w.claimed) ? Math.min(Math.max(w.claimed, 0), RULES.welcomeWeek.length) : 0,
    lastDay: Number.isInteger(w.lastDay) && w.lastDay <= today ? w.lastDay : today,   // not a day in the future
  };
  saveState();
}
