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

// The way to a yard decoration's Build button: phone, Craft › Yard, its section, the button
function decorTarget(decorId) {
  const toApp = appTarget("craft");
  if (toApp) return toApp;
  const section = RULES.decorations.items[decorId].section;
  if (appTabs.craft !== "yard") return '[data-app-tab="yard"]';
  if (appSection === null) return `[data-section="${section}"]`;
  if (appSection !== section) return "[data-back]";
  return `[data-decor="${decorId}"]`;
}

// Ana's gift for the yard tip: what a flower bed still needs (gold and flowers)
function giveYardGift() {
  const gift = {};
  for (const [thing, amount] of Object.entries(decorCost(RULES.tutorial.yardGift))) {   // yard.js
    const missing = amount - amountOwned(thing);
    if (missing > 0) gift[thing] = missing;
  }
  for (const [thing, amount] of Object.entries(gift)) thing === "gold" ? addGold(amount) : addResource(thing, amount);
  updateHud();
  if (Object.keys(gift).length) notify("🎁 " + tutorialGuide().name + " gave you " + Object.entries(gift).map(([t, n]) => n + " " + thingName(t)).join(", ") + ".");
}

// What Ana says about your new pet: one line for its kind, one more if it's rare
const PET_COMMENTS = {
  dog: "A dog! Loyal, playful, and the best trip buddy in town.",
  cat: "A cat! Independent, cozy... and secretly very cuddly.",
  fish: "A fish! So calm. Watching it swim makes the whole house relax.",
  parrot: "A parrot! Chatty, clever, and it loves shiny things.",
  bird: "A little bird! Your mornings will have music now.",
};
function petComment(pet) {
  const coat = coatOfPet(pet);   // pets.js
  const rare = coat.rarity === "rare" || coat.rarity === "legendary";
  return PET_COMMENTS[pet.species] + (rare ? ` And a <b>${RULES.pets.rarities[coat.rarity].name}</b> coat? Lucky you! ✨` : "");
}
const newestPet = () => state.pets[state.pets.length - 1];

// The medicine for how you feel now (once you're cured, any name will do: the step is ending)
function medicineForMe() {
  return Object.keys(RULES.pharmacy).find((id) => RULES.pharmacy[id].cures === state.health.status) || "medicine";
}

const ANA_CHAPTERS = {
  // Your first daily request: a gift that completes your first SET, then a blueprint
  firstQuest: {
    when: () => state.tutorial.quest,
    steps: [
      { id: "gift", next: "A set?",
        enter: () => {
          placeFurniture(RULES.tutorial.questGift, false);   // crafting.js: it finds its own spot
          playSound("pop");
          notify("🎁 " + tutorialGuide().name + " gave you a " + RULES.crafting.recipes[RULES.tutorial.questGift].name + "!");
        },
        text: () => `You finished your first request! 🎉 As promised, a gift: a <b>${RULES.crafting.recipes[RULES.tutorial.questGift].name}</b> for your room. And look: with your poster and your carpet, that's a whole <b>set</b>!` },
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
      { id: "blueprint", next: "Thanks!",
        enter: () => {
          const id = RULES.tutorial.blueprintGift;
          if (!state.blueprints.includes(id)) state.blueprints.push(id);   // blueprints.js
          state.blueprintCopies[id] = blueprintCopies(id) + 1;
          saveState();
          notify("📘 " + tutorialGuide().name + " gave you a blueprint: " + RULES.crafting.recipes[id].name + "!");
        },
        text: () => `One more thing: a <b>blueprint</b> 📘! Blueprints are rare plans for <b>exclusive furniture</b>. You find them on <b>trips</b> (tap <b>ⓘ</b> on a place to see which), and each one is used up when you craft. Here's my old <b>${RULES.crafting.recipes[RULES.tutorial.blueprintGift].name}</b> blueprint: it's waiting in <b>Craft</b> 💛` },
    ],
  },

  // The first time you feel bad (players' feedback 2026-12-15: "diseases are too punishing"):
  // Ana pays for your first medicine and shows where to buy it
  medicine: {
    when: () => isFeelingBad() && isUnlocked("market"),
    steps: [
      { id: "intro", next: "Thank you, Ana!",
        enter: () => {
          addGold(getMedicinePrice(medicineForMe(), medicineOff()));   // market.js
          updateHud();
        },
        text: () => "Oh no, you don't look so good! Don't worry, it goes away by itself in a few hours. But there's a faster way: the <b>Market</b> sells medicine. Here's the gold for your first one 🎁" },
      { id: "open", skipIf: () => !isFeelingBad(),
        text: () => "Open <b>Market</b> › <b>Meds</b>.",
        target: () => tabTarget("market", "pharmacy"),
        done: () => !isFeelingBad() || (openAppId === "market" && appTabs.market === "pharmacy") },
      { id: "buy", skipIf: () => !isFeelingBad(),
        text: () => `Here it is: <b>${RULES.pharmacy[medicineForMe()].name}</b>. Buy it and you'll feel better at once!`,
        target: () => tabTarget("market", "pharmacy") || `[data-medicine="${medicineForMe()}"]`,
        done: () => !isFeelingBad() },
      { id: "bye", next: "All better! 💛",
        text: () => "There you go, good as new! 🎉 Next time, just click your <b>health</b> at the top of the screen: it takes you straight to the medicine." },
    ],
  },

  // A new thing opened: Ana shows the way (in the order of RULES.unlocks)
  quests: unlockTip("quests", "quests", "board",
    "Neighbors need you! Open <b>Quests</b> › <b>Board</b>.",
    "Every day: <b>3 little missions</b> just for you, with rewards. Below them, neighbors post <b>requests</b>: bring what they ask for, and get gold and hearts. Some come later in the day, so peek in now and then!"),
  study: {
    when: () => openedFor("study"),
    steps: [{ id: "explain", next: "Got it",
      text: () => "Your <b>computer</b> has a new tab: <b>Study</b>! Learn a skill without going out. Every skill level opens new furniture.",
      target: studyTarget }],
  },
  // PLAYTEST 2c: the first day ends at level 4, where pets open. Ana's FIRST tip after it:
  // your first pet (free!), chosen by you, and home to see it.
  pets: {
    when: () => openedFor("pets") && state.pets.length === 0,   // already adopted? no "you can adopt" tip
    steps: [
      { id: "intro", next: "Let's go! 🐾",
        text: () => "Look at you, <b>level 4</b>! 🎉 I think you're ready to take care of your first <b>pet</b>. Let me take you to the <b>Adoption Center</b>... and your first pet is on me: it's <b>free</b> 💛" },
      { id: "open", text: () => "Open <b>Pets</b> on your phone.",
        target: () => (currentScene === "shelter" ? null : appTarget("pets")),
        done: () => openAppId === "pets" || currentScene === "shelter" },
      { id: "go", skipIf: () => state.pets.length > 0,
        text: () => "Now <b>Go to the Adoption Center</b>!",
        target: () => appTarget("pets") || "[data-pet-go]",
        done: () => currentScene === "shelter" },
      { id: "pen", skipIf: () => state.pets.length > 0, allow: ['.hotspot[data-hotspot^="Adopt:"]'],   // any pen
        text: () => "Here we are! Each pen is a kind of pet: dogs, cats, fish, parrots and little birds. Each kind has its own <b>job</b> at home. Click a <b>pen</b> to meet them!",
        target: () => penTarget() || "[data-pet-go]",   // tutorial.js: the pen under your mouse
        done: () => !document.getElementById("shelter-popup").hidden },
      { id: "choose", skipIf: () => state.pets.length > 0,
        allow: ["#shelter-popup", '.hotspot[data-hotspot^="Adopt:"]'],   // look, close, try another pen
        text: () => (document.getElementById("shelter-popup").hidden
          ? "Take your time: click any <b>pen</b> to meet that kind."
          : "Its coat and eyes are a surprise, and a rare coat makes your home cozier. Changed your mind? Tap <b>another pet</b> at the top. Ready? Click <b>Adopt</b>: this one's free!"),
        target: () => (document.getElementById("shelter-popup").hidden ? penTarget() : "[data-adopt]"),
        // pets.js: the "Meet your pet!" screen (or the window was closed during the shuffle)
        done: () => state.pets.length > 0 && (justAdopted !== null || document.getElementById("shelter-popup").hidden) },
      { id: "meet", next: "Hello! 💕",
        text: () => `Aww, meet <b>${escapeHtml(newestPet().name)}</b>! ${petComment(newestPet())} Every ${RULES.pets.species[newestPet().species].name.toLowerCase()} has a <b>job</b> at home: it ${PET_JOBS[newestPet().species]}.`,
        target: () => ".pet-reveal .home-line" },
      { id: "home", enter: () => { if (shelterSpecies) drawShelterPopup(); },   // pets.js: now the Close button comes
        text: () => `Let's take <b>${escapeHtml(newestPet().name)}</b> home! ` + (currentScene === "yard" ? "Click your <b>door</b>." : "Press <b>Close</b>, then the <b>house button</b> at the bottom."),
        target: homeTarget,   // tutorial.js
        done: () => currentScene === "room" },
      { id: "homeBye", next: "💛",
        text: () => `${escapeHtml(newestPet().name)} already feels at home! Click a pet to pet it.` +
          (newestPet().species === "fish" ? " The bowl stays where you put it: move it in <b>edit mode</b> (the pencil)." : " Pets wander around your room on their own.") },
    ],
  },
  // The yard (playtest 2c: "she asked me to decorate, but I had nothing to build with").
  // Ana brings what a flower bed costs; you build it, step outside and place it.
  yard: {
    when: () => openedFor("yard"),
    steps: [
      { id: "gift", next: "Let's decorate!",
        enter: giveYardGift,
        text: () => `Your yard could use some love! 🌷 I brought you what a <b>${RULES.decorations.items[RULES.tutorial.yardGift].name}</b> needs. Yard things go in front of your house, where the whole street can see them.` },
      { id: "build",
        text: () => `Open <b>Craft</b> › <b>Yard</b> and build the <b>${RULES.decorations.items[RULES.tutorial.yardGift].name}</b>. Then we go outside to put it in!`,
        target: () => decorTarget(RULES.tutorial.yardGift),
        done: () => yardPiecesToPlace() },   // crafting.js: it's waiting in your yard
      // (no "how to move it" again: edit mode opens by itself when this bubble closes)
      { id: "explain", next: "Let me place it!",
        text: () => "Here it is! 🌷 Put it wherever you like. Some yard things (plants, trees, a pond) even <b>make things</b> for you: find more in <b>Craft</b> › <b>Yard</b>." },
    ],
  },
  collection: unlockTip("collection", "collection", null,
    "Have you seen your <b>Collection</b>? Open it!",
    "Everything you ever made, found or adopted lands here: furniture, yard things, pets and rare finds. Filling it opens special looks and room styles. No rush, just enjoy it 📖"),
  // Kitchen: only one bubble (2026-12-18: players found the cooking lesson too long)
  food: {
    when: () => openedFor("food"),
    steps: [{ id: "explain", next: "Yum!",
      text: () => "Something smells good! Your <b>Kitchen</b> is open, in <b>Craft</b>. Cook a dish and eat it before a trip: each one helps in its own way.",
      target: () => appTarget("craft") }],
  },
  events: unlockTip("events", "quests", "events",
    "Something's happening in town! Open <b>Quests</b> › <b>Events</b>.",
    "Seasons and holidays live here. During Halloween, Christmas and New Year, collect tokens for things you can only get then 🎉"),
  market: unlockTip("market", "market", null,
    "The <b>Market</b> is open! Take a look.",
    "Sell what you have too much of, buy what you're missing. Saving up? It even sells ready-made furniture."),
  // The back garden (2026-12-19): through the gate in the yard (garden.js)
  garden: {
    when: () => openedFor("garden") && gardenOpen() && !onVisit(),
    steps: [
      { id: "open", text: () => "Have you seen what's behind your house? 🥕 Go out to your yard and through the white <b>gate</b>!",
        target: () => (currentScene === "yard" ? ".garden-gate" : planOpen() ? "[data-plan-garden]" : "#view-button"),
        done: () => currentScene === "garden" },
      { id: "explain", next: "It's beautiful!",
        text: () => "Your own <b>back garden</b>! Tap what's ripe to harvest it, and an empty bed to plant. Watering makes it grow faster, and the rain waters for you." },
      { id: "animals", next: "Thanks, Ana!",
        text: () => "The hens love <b>wheat</b> and thank you with eggs. Your harvest makes new dishes, and friends can come and water for you. Nothing here ever dies, so take your time 💛 Want to read it again? Tap the <b>scarecrow</b>." },
    ],
  },
  // The farm stand (2026-12-20): it stands in the back garden (farm-stand.js)
  stand: {
    when: () => openedFor("stand") && gardenOpen() && !onVisit(),
    steps: [{ id: "explain", next: "Let's swap!",
      text: () => "There's a <b>farm stand</b> in your back garden now! Pick a <b>favorite crop</b>: it gives more in every bed. Then fill a crate: everybody sees it in the <b>Market</b>, in <b>Swaps</b> 🧺" }],
  },
  merchant: {
    when: () => openedFor("merchant"),
    steps: [{ id: "explain", next: "Ooh!",
      text: () => "Psst! Now and then a <b>wandering merchant</b> stops at your door with deals. Trade what you have too much of for what you need!" }],
  },
  street: unlockTip("street", "city", "park",
    "The neighbors are planning something big! Open <b>Street</b>.",
    "Remember the junk lot? This is how we bring the street back to life: first a <b>park</b>, then whatever the street votes for. Give materials, help build, and your name goes on the plaque 🏆"),
  city: unlockTip("city", "city", "city",
    "The <b>City</b> opened! Open <b>Street</b> › <b>City</b>.",
    "Every street lives in one city, and we build it together 💛 Vote for the next building and give what you can. And on the map, tap any street to visit it!"),
  // Careers (2026-12-21): the computer's Career tab (careers.js)
  career: {
    when: () => openedFor("career"),
    steps: [{ id: "explain", next: "Good to know!",
      text: () => "Have you thought about a <b>career</b>? 🎓 When the city opens a new place, like a hospital or a school, you can study to work there. Look in your computer, in <b>Career</b>!",
      target: () => {   // the desk, when you're at home
        const desk = currentScene === "room" && homeRoom().objects.find((item) => item.type === "desk");
        return desk ? "#" + desk.id : null;
      } }],
  },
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

  // Real friends (2026-12-16): Ana shows where the street guide is (porch.js), once, to players who are
  // signed in and have no street yet. She only points: making a street is up to you.
  invite: {
    when: () => !!online.user && street.loaded && !street.code && !pendingInvite()
      && state.tutorial.seen.includes("farewell") && playerLevel() >= RULES.tutorial.inviteTipLevel,
    steps: [
      { id: "intro", next: "With my friends?",
        text: () => "You know what makes a street really cozy? <b>Your own friends</b> living on it! 🏮 You can make a street and invite them." },
      { id: "open", text: () => "Open <b>Porch</b> › <b>Street</b>.",
        target: () => tabTarget("porch", "street"),
        done: () => openAppId === "porch" && appTabs.porch === "street" },
      { id: "explain", next: "I'll invite someone!",
        text: () => "It's all here: make your street, then send your friends the <b>link</b>. They open it, create an account, and their house is right next to yours! Visit each other, send gifts and build the park together 💛",
        target: () => ".street-guide li.now" },
    ],
  },

  // Playtest 2c: Ana's GOODBYE comes after her last tip of the first day (pets, yard, Kitchen,
  // Market...), not at the end of the tour. It's LAST in this list, so it only starts when no
  // other tip is waiting. Here she explains the 💡 button.
  farewell: {
    when: () => (state.tutorial.seen || []).includes("pets") || state.pets.length > 0,   // (an old save: no list yet)
    steps: [{ id: "bye", next: "Bye, Ana! 💛",
      text: () => "That's everything for now! You know the basics: trips, crafting, your crate, helping neighbors and your first pet 🐾 Whenever something new opens, I'll pop by and show you. Prefer to explore on your own? The <b>💡</b> up here turns my tips off (and on again). Bye for now, and message me anytime 💛",
      target: () => "#tips-button" }],
  },
};
