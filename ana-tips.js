// =========================================================
// ANA'S TIPS (new-player notes, 2026-12-12)
// After the first day, Ana keeps helping: every time something new
// opens, she shows the way to it (with the ring and the red arrow) and
// says what it's for, in a few cozy words. While she talks the game is
// locked (tutorial.js); the 💡 button at the top turns tips off. tutorial.js runs them, one at a time,
// in the same bubble. Each tip is told only once.
//
// A chapter:
//   when  -> true when its moment came (e.g. Pets just opened)
//   steps -> like TUTORIAL_STEPS: text, target, done / next, enter
// The ORDER below is the order they start in, when several are waiting.
//
// SECURITY NOTE: the gifts here are given in the browser, once
// (state.tutorial.seen). Later the server keeps the tips and gives the gifts.
// =========================================================

// A tip opens when its unlock is really yours (not the dev panel's "Unlock everything")
const openedFor = (id) => state.unlocked.includes(id);

// A simple tip: the ring leads to an app (or one of its tabs), then a few words.
//   unlockId -> the RULES.unlocks id     appId, tabId -> where it is
//   open     -> "Let's go" text          explain -> what it's for
function unlockTip(unlockId, appId, tabId, open, explain) {
  return {
    when: () => openedFor(unlockId),
    steps: [
      { id: "open", text: () => open,
        target: () => (tabId ? tabTarget(appId, tabId) : appTarget(appId)),
        done: () => openAppId === appId && (!tabId || appTabs[appId] === tabId) },
      { id: "explain", next: "Thanks!", text: () => explain },
    ],
  };
}

const ANA_CHAPTERS = {
  // Your first daily request: a gift that completes your first SET, then a blueprint
  firstQuest: {
    when: () => state.tutorial.quest,
    steps: [
      { id: "gift", next: "A set?",
        enter: () => {
          placeFurniture(RULES.tutorial.questGift);   // crafting.js: in the room you're in
          playSound("pop");
          notify("🎁 " + tutorialGuide().name + " gave you a " + RULES.crafting.recipes[RULES.tutorial.questGift].name + "!");
        },
        text: () => `You finished your first request! 🎉 As promised, a gift: a <b>${RULES.crafting.recipes[RULES.tutorial.questGift].name}</b> for your room. And look: with your poster and your carpet, that's a whole <b>set</b>!` },
      placeStep("place", "First, let's find it a spot!"),   // tutorial.js: edit mode, then ✓
      { id: "sets",
        text: () => "Let me show you. Open <b>My Home</b>, then <b>Sets</b>.",
        target: setsTarget,
        done: () => openAppId === "myhome" && appSection === "Sets" },
      { id: "setExplain", next: "So cozy!",
        text: () => {
          const set = RULES.home.sets[RULES.tutorial.questSet];
          return `Your <b>${set.name}</b> is complete ✅! Furniture that belongs together makes your home feel just right: a complete set adds <b>comfort</b> and a little bonus (${setEffectsText(set) || "+comfort"}). There are lots of sets to finish, so mix and match!`;
        },
        target: () => ".set-card.complete" },
      { id: "blueprint", next: "Where do I find more?",
        enter: () => {
          const id = RULES.tutorial.blueprintGift;
          if (!state.blueprints.includes(id)) state.blueprints.push(id);   // blueprints.js
          state.blueprintCopies[id] = blueprintCopies(id) + 1;
          saveState();
          notify("📘 " + tutorialGuide().name + " gave you a blueprint: " + RULES.crafting.recipes[id].name + "!");
        },
        text: () => `One more thing: a <b>blueprint</b> 📘! Blueprints are rare plans for <b>exclusive furniture</b>. You can only find them on <b>trips</b>, and each one is used up when you craft. Here's my old <b>${RULES.crafting.recipes[RULES.tutorial.blueprintGift].name}</b> blueprint.` },
      { id: "blueprintWhere",
        text: () => `Every place in the city hides its own blueprints: at the bus stop, tap <b>ⓘ</b> on a place to see them. In <b>Craft</b>, the 📘 count is at the top. Let's find your ${RULES.crafting.recipes[RULES.tutorial.blueprintGift].name}!`,
        target: () => craftTarget(RULES.tutorial.blueprintGift),
        done: () => openAppId === "craft" && appSection === RULES.crafting.recipes[RULES.tutorial.blueprintGift].section },
      { id: "blueprintBye", next: "Thanks!",
        text: () => `There it is! It also needs <b>wool</b>, a special material from the <b>farm</b>. Happy crafting 💛`,
        target: () => `[data-craft="${RULES.tutorial.blueprintGift}"]` },
    ],
  },

  // A new thing opened: Ana shows the way (in the order of RULES.unlocks)
  quests: unlockTip("quests", "quests", "board",
    "Neighbors need you! Open <b>Quests</b> › <b>Board</b>.",
    "Every day, neighbors post <b>3 requests</b> here. Bring what they ask for: gold for you, hearts for them. Some come later in the day, so peek in now and then!"),
  study: {
    when: () => openedFor("study"),
    steps: [{ id: "explain", next: "Got it",
      text: () => "Your <b>computer</b> has a new tab: <b>Study</b>! Learn a skill without going out. Every skill level opens new furniture.",
      target: studyTarget }],
  },
  collection: unlockTip("collection", "collection", null,
    "Have you seen your <b>Collection</b>? Open it!",
    "Everything you ever made, found or adopted lands here: furniture, yard things, pets and rare finds. Filling it opens special looks and room styles. No rush, just enjoy it 📖"),
  food: unlockTip("food", "craft", "kitchen",
    "Hungry? Open <b>Craft</b> › <b>Kitchen</b>.",
    "Every dish helps in its own way for a few hours: pancakes for a big haul, chowder for luck, a sandwich to stay safe, salad to craft faster, pie for XP, tea for hearts. Pick what you need today!"),
  yard: unlockTip("yard", "craft", "yard",
    "Your yard could use some love! Open <b>Craft</b> › <b>Yard</b>.",
    "Flowers, trees, a bench... Yard decorations go in front of your house, where the whole street can see them. Some even make things for you!"),
  events: unlockTip("events", "quests", "events",
    "Something's happening in town! Open <b>Quests</b> › <b>Events</b>.",
    "Seasons and holidays live here. During Halloween, Christmas and New Year, collect tokens for things you can only get then 🎉"),
  market: unlockTip("market", "market", null,
    "The <b>Market</b> is open! Take a look.",
    "Sell what you have too much of, buy what you're missing. Saving up? It even sells ready-made furniture."),
  pets: {
    when: () => openedFor("pets") && state.pets.length === 0,   // already adopted? no "you can adopt" tip
    steps: [
      { id: "open", text: () => "Guess what? You can adopt a <b>pet</b> now! 🐾 Open <b>Pets</b>.",
        target: () => appTarget("pets"),
        done: () => openAppId === "pets" },
      { id: "go", skipIf: () => state.pets.length > 0,
        text: () => "Let's visit the <b>Adoption Center</b> together!",
        target: () => appTarget("pets") || "[data-pet-go]",
        done: () => currentScene === "shelter" },
      { id: "pen", skipIf: () => state.pets.length > 0, allow: ['.hotspot[data-hotspot^="Adopt:"]'],   // any pen
        text: () => "Each pen is a kind of pet, and each kind has its own job at home: cats, dogs, fish, birds... Click a <b>pen</b> to meet them.",
        target: () => (currentScene === "shelter" ? '.hotspot[data-hotspot^="Adopt:"]' : null),
        done: () => { const popup = document.getElementById("shelter-popup"); return !!popup && !popup.hidden; } },
      { id: "wish", next: "I'll pick one!",
        text: () => "A little secret: the shelter picks the pet for you, so it's always a surprise! Tap a coat to <b>wish</b> for it: its chance goes up. Dogs, cats, parrots and birds can even come along on your trips 💕" },
    ],
  },
  merchant: {
    when: () => openedFor("merchant"),
    steps: [{ id: "explain", next: "Ooh!",
      text: () => "Psst! Now and then a <b>wandering merchant</b> stops at your door with deals. Trade what you have too much of for what you need!" }],
  },
  street: unlockTip("street", "city", "park",
    "The neighbors are planning something big! Open <b>Street</b>.",
    "We build things together here: first a <b>park</b>, then whatever the street votes for. Give materials, help build, and your name goes on the plaque 🏆"),
  city: unlockTip("city", "city", "city",
    "The <b>City</b> opened! Open <b>Street</b> › <b>City</b>.",
    "The city map, the city storage, taxes and the ranking. This is where our whole town comes together."),
  // Level 6: your first new room (house.js). The ring: My Home, then its House tab
  house: {
    when: () => openedFor("house"),
    steps: [
      { id: "open", text: () => "You can make your house <b>bigger</b> now! Open <b>My Home</b>.",
        target: () => appTarget("myhome"), done: () => openAppId === "myhome" },
      { id: "tab", text: () => "Then the <b>House</b> tab.",
        target: () => '[data-home-tab="House"]', done: () => openAppId === "myhome" && appSection === "House" },
      { id: "explain", next: "So cool!",
        text: () => "Each room makes your house one level bigger: Cottage, Family house, Big house, Villa... and a <b>Mansion</b>! 🏡 Everyone sees it grow from the street and the map, and each level opens new walls, roofs and yard things." },
    ],
  },
  pet2: {
    when: () => openedFor("pet2") && state.pets.length < 2,
    steps: [{ id: "explain", next: "Yay!",
      text: () => "Your home has room for <b>one more pet</b> now! 🐾 Visit the Adoption Center whenever you feel like it.",
      target: () => appTarget("pets") }],
  },
  // More pet slots later on (playtest 2b: Ana talks about EVERY new thing)
  pet3: { when: () => openedFor("pet3"), steps: [{ id: "explain", next: "Yay!",
    text: () => "Your home has room for a <b>3rd pet</b> now! 🐾 More pets, more comfort, and more things made at home.",
    target: () => appTarget("pets") }] },
  pet4: { when: () => openedFor("pet4"), steps: [{ id: "explain", next: "Yay!",
    text: () => "Room for a <b>4th pet</b>! 🐾 Your house is getting lively.",
    target: () => appTarget("pets") }] },
  pet5: { when: () => openedFor("pet5"), steps: [{ id: "explain", next: "Yay!",
    text: () => "Room for a <b>5th pet</b>: a full house! 🐾",
    target: () => appTarget("pets") }] },
  elections: unlockTip("elections", "city", "elections",
    "Election time! Open <b>Street</b> › <b>Elections</b>.",
    "Run for Mayor or Community Leader, or vote for a neighbor. Leaders help the whole town grow!"),
};
