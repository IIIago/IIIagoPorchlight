// =========================================================
// TUTORIAL: your first 5 minutes (fun pass F2, 2026-12-11; shorter since 2026-12-18)
// Your next-door neighbor shows you around, one small step at a time:
//   hello (your name) -> dressUp (your clothes, 2026-12-23) -> housewarming gifts (you place one) -> go out (door, bus stop) -> first trip (30 s)
//   -> first craft (a poster) -> study Tailoring at the computer (level 1!)
//   -> My Home (the crate) -> Quests: claim the "tour" goal (an armchair)
//   -> sweep Ana's leaves (another goal: level 4!) -> bye (+50 gold, and her friend request).
//   Then her pets tip: your first pet, free.
// SHORTER (2026-12-18, "too long and boring"): 31 steps became 19. Each idea is taught ONCE:
//   moving furniture (only Ana's plant: the rest of the day's furniture finds its own spot),
//   crafting (no second craft), the crate (comfort and the Furniture tab are one sentence there).
//   Gone: accepting her request, the Messages lesson, the Appearance and Visit hints.
//   A save waiting on a step that's gone continues at the next one (MOVED_STEPS).
// A speech bubble (bottom left) says what to do, a pulsing ring and a
// bouncing RED ARROW show WHERE to click. Most steps finish by themselves
// when you do the thing; some have a "Next" button.
//
// PLAYTEST 2b (2026-12-13): "people skipped Ana because Skip was the only
// button, then felt lost". Now:
//   - THE LOCK: while Ana talks, ONLY her bubble and the thing she points
//     at can be clicked (see "The lock" below). No Skip in the first day.
//   - Her tips (each new feature) work the same way, with no Skip either:
//     the 💡 button at the top turns tips on or off (on for everybody).
//   - She explains what furniture is FOR (comfort + things it makes every
//     hour) and shows My Home › Furniture.
// The first trip and the first craft are extra quick (RULES.tutorial).
//
// Ana asks your name first, and every step has a ring. After the first day,
// her TIPS (ana-tips.js) explain each new thing when it opens.
//
// Saved: state.tutorial = { step: "craft", named, quest, tips, tip, seen }
//   step  -> the first day's step ("done" = finished or skipped)
//   named -> you told Ana your name    quest -> your first daily request is done
//   tips  -> Ana's tips on (dev panel can turn them off)    tip, seen -> see below
// SECURITY NOTE: the gift and the reward are given in the browser, once,
// when the step changes. Later the server keeps the tutorial step.
// =========================================================

// Your guide: the first neighbor on your street (neighborhood.js), always the same
const tutorialGuide = () => PLAYERS[0];

// Where to click to go out: the room's door, then the yard's bus stop
function goOutTarget() {
  if (!document.getElementById("popup").hidden) return tripTarget();
  if (currentScene === "room") return '.hotspot[data-hotspot="Go to the yard"]';
  if (currentScene === "yard") return '.hotspot[data-hotspot="Go out into the city"]';
  return "#view-button";   // somewhere else: back home first
}

// Inside the "Go out" window: the Thrift market, then the 2h trip
function tripTarget() {
  if (document.getElementById("popup").hidden) return goOutTarget();
  return gatherTraitId ? `[data-trip="${RULES.tutorial.firstTrip.hours}"]` : '[data-gather="thrifting"]';   // outside.js
}

// The way to an app: the phone button, the app's icon, or "back" first
function appTarget(appId) {
  if (document.getElementById("phone").hidden) return "#phone-button";
  if (openAppId === null) return `[data-app="${appId}"]`;
  if (openAppId !== appId) return "[data-back]";
  return null;
}

// The way home to your room (windows closed first): crafting happens in your room,
// so you see the hammer (playtest: "we crafted from the street and missed it")
function homeTarget() {
  if (currentScene === "room") return null;
  if (!document.getElementById("phone").hidden) return "#phone-close";
  if (!document.getElementById("popup").hidden) return "#popup-close";
  if (!document.getElementById("shelter-popup").hidden) {
    return document.querySelector("[data-shelter-close]") ? "[data-shelter-close]" : "#shelter-close";   // pets.js: the big Close, if it's there
  }
  if (currentScene === "yard") return '.hotspot[data-hotspot="Go inside"]';
  return "#view-button";   // somewhere else: to your yard first
}

// "Let's go home" words for a step that needs your room
const goHomeText = () => (currentScene === "yard"
  ? "Let's go <b>home</b> first: click your <b>door</b>."
  : "Let's go <b>home</b> first: click the <b>house button</b> at the bottom.");

// The way to a recipe's Craft button: home, phone, Craft, Room tab, its section, the button
function craftTarget(recipeId = "poster") {
  const home = homeTarget();
  if (home) return home;
  const toApp = appTarget("craft");
  if (toApp) return toApp;
  const section = RULES.crafting.recipes[recipeId].section;
  if (appTabs.craft !== "room") return '[data-app-tab="room"]';
  if (appSection === null) return `[data-section="${section}"]`;
  if (appSection !== section) return "[data-back]";
  return `[data-craft="${recipeId}"]`;
}

// The way to the study button: home, the computer, Study, the trait, the session
function studyTarget() {
  if (!document.getElementById("phone").hidden) return "#phone-button";   // close the phone first
  if (document.getElementById("computer-popup").hidden) {
    if (currentScene === "yard") return '.hotspot[data-hotspot="Go inside"]';
    if (currentScene !== "room") return "#view-button";
    const desk = homeRoom().objects.find((item) => item.type === "desk");
    return desk ? "#" + desk.id : null;
  }
  if (computerTab !== "study") return '[data-computer-tab="study"]';
  if (!studyTraitId) return `[data-trait="${RULES.tutorial.study.trait}"]`;
  if (studyTraitId !== RULES.tutorial.study.trait) return "[data-computer-back]";
  return `[data-study="${RULES.tutorial.study.hours}"]`;
}

// Gives the things in a gift ({ cloth: 15 }) and says who gave them
function giveTutorialGift(gift) {
  for (const [thing, amount] of Object.entries(gift)) addResource(thing, amount);
  updateHud();
  notify("🎁 " + tutorialGuide().name + " gave you " + Object.entries(gift).map(([t, n]) => n + " " + thingName(t)).join(", ") + ".");
}

const reportsClosed = () => document.getElementById("report-popup").hidden && document.getElementById("event-popup").hidden;

// The way to a tab of an app (e.g. Craft › Kitchen)
function tabTarget(appId, tabId) {
  const toApp = appTarget(appId);
  if (toApp) return toApp;
  if (appSection) return "[data-back]";
  return appTabs[appId] === tabId ? null : `[data-app-tab="${tabId}"]`;
}

// The way to My Home › Sets
function setsTarget() {
  const toApp = appTarget("myhome");
  if (toApp) return toApp;
  return appSection === "Sets" ? ".set-card.complete" : '[data-home-tab="Sets"]';
}

// The way to a goal's Claim button: phone, Quests, the Goals tab, the button
function goalTarget(goalId) {
  return tabTarget("quests", "steps") || `[data-first-step="${goalId}"]`;
}

// Is Ana's tour done? (the "tour" goal in Quests › Goals: ready when she asks you to open Quests)
function tutorialTourDone() {
  if (!state.tutorial) return false;
  if (state.tutorial.step === "done") return true;
  const at = (id) => TUTORIAL_STEPS.findIndex((step) => step.id === id);
  return at(state.tutorial.step) >= at("quests");   // (from "open Quests": its Claim button is ready when you get there)
}

// The way to Ana's yard on the map: windows closed, the map, her house
function guideHouseTarget() {
  if (!document.getElementById("phone").hidden) return "#phone-close";
  if (currentScene !== "neighborhood") return "#map-button";
  return `.mini-house[data-house="${tutorialGuide().id}"]`;
}

const guideLeavesLeft = () => leafPlace(tutorialGuide().id).leaves.length;   // leaves.js
// How many she asks for: what the goal still needs (her yard may have more leaves than that:
// friends' feedback 2026-12-23, "she says 4 and the goal says 3")
const leavesGoal = () => RULES.firstSteps.goals.find((g) => g.id === "leaves").target;
const guideLeavesToGo = () => Math.max(0, Math.min(guideLeavesLeft(), leavesGoal() - state.firstSteps.leaves));

// The Adoption Center: Ana points at the pen under your mouse (any pen works, not only the dogs)
let hoveredPen = null;   // its data-hotspot, e.g. "Adopt: Cats"
function penTarget() {
  if (currentScene !== "shelter") return null;
  const pen = hoveredPen && document.querySelector(`.hotspot[data-hotspot="${CSS.escape(hoveredPen)}"]`);
  return pen ? `.hotspot[data-hotspot="${CSS.escape(hoveredPen)}"]` : '.hotspot[data-hotspot^="Adopt:"]';
}

// A leaf you can really click: nothing on top of it (a button, the chat, Ana's own bubble).
// Bug fix (playtest 2c): the arrow pointed at a leaf hidden behind a fountain and the tour got stuck.
// Things INSIDE the scene on top of a leaf don't matter (leaves.js: a leaf always wins the click),
// but a window, the chat or a button over it would: then the leaf moves to the middle of the lawn.
function clickableLeafTarget() {
  const room = document.getElementById("room");
  let covered = null;
  for (const el of document.querySelectorAll("#room .leaf:not(.swept)")) {
    const box = el.getBoundingClientRect();
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (top && room.contains(top)) return `#room .leaf[data-leaf="${el.dataset.leaf}"]`;
    covered = covered || el;
  }
  if (covered && currentScene === "visit") {   // every leaf is under something: bring one to the middle
    const leaf = leafPlace(visitingId).leaves.find((l) => l.id === covered.dataset.leaf);
    if (leaf) { leaf.x = Math.round(randomBetween(260, 380)); leaf.y = Math.round(randomBetween(270, 300)); saveState(); drawRoom(); }
  }
  return "#room .leaf:not(.swept)";
}

// "Place it yourself" (crafting.js): the way to the ✓ button with the new pieces in edit mode.
// Windows first (their ✕), then home, then the room (edit mode opens by itself there).
function placeTarget() {
  if (!document.getElementById("phone").hidden) return "#phone-close";
  if (!document.getElementById("popup").hidden) return "#popup-close";
  if (!document.getElementById("computer-popup").hidden) return "#computer-close";
  if (!document.getElementById("talk-popup").hidden) return "#talk-close";
  const where = yardPiecesToPlace() ? "yard" : "room";   // crafting.js: a yard decoration waits outside
  if (currentScene === where) return "#edit-button";
  if (currentScene === "yard") return '.hotspot[data-hotspot="Go inside"]';
  if (currentScene === "room") return '.hotspot[data-hotspot="Go to the yard"]';
  return "#view-button";   // somewhere else: to your yard first
}

// A "place it" step: Ana teaches it ONCE, with her first gift (2026-12-18).
//   place: true -> placeTick (crafting.js) may open edit mode during this step
//   allow       -> you can drag things in the room and use the edit bar
// Playtest 2c: "don't only say it, show it": the ring and the arrow point at the NEW piece
// until you drag it, then at the ✓ (you can also press ✓ right away if you like the spot).
function newestPieceTarget() {
  const pieces = piecesToPlace();   // crafting.js
  return pieces.length ? "#" + CSS.escape(pieces[pieces.length - 1]) : null;
}

function placeStep(id, what) {
  return {
    id, place: true, allow: ["#room", "#edit-colors", "#edit-button"],
    text: () => {
      if (!editingLayout || !piecesToPlace().length) {
        return yardPiecesToPlace() ? `${what} Let's go to your yard to place it.` : `${what} Let's go to your room to place it.`;
      }
      if (!placeDragged) return `${what} Drag ${piecesToPlace().length > 1 ? "them" : "it"} anywhere you like (<b>↔</b> turns it around).`;
      return "Looks good there! Happy? Press the <b>✓</b> to save!";
    },
    target: () => (editingLayout && piecesToPlace().length && !placeDragged ? newestPieceTarget() : placeTarget()),
    done: () => !editingLayout && state.toPlace.length === 0,
  };
}

// The steps, in order.
//   text   -> what the neighbor says (can change while you do it)
//   target -> what to click (a CSS selector), or nothing
//   done   -> true when you did it (then the next step starts)
//   next   -> a button instead (for steps that just explain)
//   enter  -> runs once when the step starts
//   skipIf -> true = skip this step (e.g. Quests not open yet)
//   ask    -> shows a text box (the name step)
// Keep it SHORT: one idea per step, each idea once (2026-12-18).
const TUTORIAL_STEPS = [
  { id: "hello", ask: "name",
    // The story goes on from the arrival (arrival.js): how did I get here? (the rest comes in "welcome" and "bye")
    text: () => `Welcome home! 🏮 This house has been dark for years, I'm so happy you're here! I'm ${tutorialGuide().name}, from next door. How should I call you?`,
    done: () => state.tutorial.named === true },   // the box is focused: just type (no ring over the text)
  // Your look comes right after your name (friends' feedback 2026-12-23): it's the first thing that makes
  // this character YOU. The Looks page opens by itself; closing the phone also goes on.
  { id: "dressUp", next: "I feel at home! 🏠", allow: ["#phone-screen"], overPhone: true,
    enter: () => {
      state.tutorial.dressed = JSON.stringify(state.character.look);   // to notice your first change
      lookTab = "Clothes";                     // appearance.js: whole outfits first (one tap = a new you)
      lookPart.Clothes = "outfit";
      openAppTab("looks", "looks");            // phone.js
    },
    // (short after the first change: on a phone screen you want to see the clothes, not her words)
    text: () => state.tutorial.dressed !== JSON.stringify(state.character.look) ? "That's so <b>you</b>! Try everything 💛" : `Nice to meet you, <b>${escapeHtml(state.name)}</b>! That was a long trip 🧳 Want to change into something that feels like <b>you</b>? Pick an outfit, or mix your own.`,
    done: () => document.getElementById("phone").hidden || openAppId !== "looks" },
  { id: "welcome", next: "Thank you! 🎁",
    enter: () => {
      closePhoneIfOpen();                      // help-jobs.js: see your room, and the gifts in it
      const gift = RULES.tutorial.houseGift;   // piece #1: placed in your room right away
      placeFurniture(gift, true);              // crafting.js: true = YOU choose its spot (the next step)
      const piece = homeRoom().objects[homeRoom().objects.length - 1];
      if (piece && piece.type === gift) {      // in the middle, where you see it (not behind the chat)
        Object.assign(piece, RULES.tutorial.houseGiftSpot);
        saveState();
        drawRoom();
      }
      RULES.tutorial.houseGifts.forEach((type) => placeFurniture(type));   // and a lamp and a plant, already in place
      playSound("pop");
      const names = [gift, ...RULES.tutorial.houseGifts].map((type) => RULES.crafting.recipes[type].name);
      notify("🎁 " + tutorialGuide().name + " gave you: " + names.join(", ") + ".");
    },
    text: () => `Look at you, <b>right at home</b>! You can change again any time: <b>Me</b>, on your phone. This street used to be full of life, before people moved away. And now <b>your light is on</b> 💛 I brought you some gifts! Just follow my <b>red arrow</b>.` },
  // The ONLY time Ana teaches moving things: new furniture opens EDIT MODE, ✓ saves
  placeStep("placeGifts", "This <b>easel</b> sells paintings: it makes <b>gold every hour</b>, even when you're away!"),
  { id: "door",
    text: () => currentScene === "yard"
      ? "Everything you make needs materials, and materials come from the city. Click the <b>bus stop</b> to go out."
      : "See? Your home <b>earns for you</b> now! To make more things like that you need <b>materials</b>, and they come from the city. Click your <b>door</b>.",
    target: goOutTarget,
    done: () => !document.getElementById("popup").hidden || (state.activity && state.activity.type === "gather") },
  { id: "trip",
    text: () => gatherTraitId
      ? `Your first trip takes just <b>${formatTime(RULES.tutorial.firstTrip.seconds)}</b>. Click <b>First trip</b>!`
      : "The <b>Thrift market</b> has cloth, perfect for your first decoration. Choose it!",
    target: tripTarget,
    done: () => state.activity && state.activity.type === "gather" },
  { id: "away",
    enter: () => closeOutside(),   // outside.js: the lock would keep the bus stop window open
    text: () => canPlayMinigame()
      ? "Off you go! While you wait, click <b>Help out</b> for a quick game: playing well brings back more!"
      : "The card at the bottom shows the time left. Your home keeps working while you're out.",
    target: () => (canPlayMinigame() ? "#minigame-button" : "#activity-card"),
    done: () => !state.activity && reportsClosed() },
  { id: "craft",
    enter: () => { closeOutside(); giveTutorialGift(RULES.tutorial.gift); },   // the bus stop window closes
    text: () => currentScene !== "room"
      ? "Welcome back! I put some cloth in your bag 🎁. Let's make your first piece of furniture! " + goHomeText()
      : "Let's make your first piece of furniture! Open your <b>phone</b>, then <b>Craft</b>, and make a <b>Band poster</b> (in <b>" + RULES.crafting.recipes.poster.section + "</b>).",
    target: craftTarget,
    done: () => state.activity && state.activity.type === "craft" },
  { id: "crafting", wait: true,
    enter: () => closePhoneIfOpen(),   // on a small screen it hid the room, the hammer and the timer she points at
    text: () => "Hear that hammer? Crafting takes a little while. Your first one is quick!",
    target: () => "#activity-card",
    done: () => !state.activity && reportsClosed() },
  { id: "study",
    enter: () => {
      closePhoneIfOpen();              // help-jobs.js: the computer is in your room, not in the phone
      const poster = homeRoom().objects.filter((item) => item.type === "poster").pop();
      if (poster && currentScene === "room") showGain(poster);   // purpose.js: "+2 comfort" over it
    },
    text: () => {
      const trait = getTrait(RULES.tutorial.study.trait);
      if (!document.getElementById("computer-popup").hidden) {
        return `Now open <b>Study</b>, pick <b>${trait.icon} ${trait.name}</b> and the <b>${RULES.tutorial.study.hours}h</b> lesson. Your first lesson is quick!`;
      }
      return `Your poster is up! A <b>cozier</b> home makes everything faster. Better furniture needs <b>skills</b>. Click your <b>computer</b> (the glowing ring) to study <b>${trait.icon} ${trait.name}</b>.`;
    },
    target: studyTarget,
    done: () => state.activity && state.activity.type === "study" },
  { id: "studying", wait: true,
    enter: () => closeComputer(),  // computer.js: same, the computer window
    text: () => "Studying... Every level of a skill opens new furniture to craft.",
    target: () => "#activity-card",
    done: () => !state.activity && reportsClosed() },
  { id: "home",
    enter: () => closePhoneIfOpen(),
    text: () => `${getTrait(RULES.tutorial.study.trait).name} <b>level 1</b>! 🎉 Now let's see what your furniture made while we were busy. Open <b>My Home</b>!`,
    target: () => (appTarget("myhome") || (appSection && appSection !== "Home" ? '[data-home-tab="Home"]' : null)),
    done: () => openAppId === "myhome" && (!appSection || appSection === "Home") },
  { id: "crate",
    enter: () => {   // a few coins in the crate, so there's always something to collect the first time
      if (!Object.keys(readyToCollect()).length) state.home.stored.gold = (state.home.stored.gold || 0) + RULES.tutorial.crateGold;
      saveState();
      refreshPhone();
    },
    text: () => "It all waits in this <b>crate</b>, also while you're offline. Below it you see <b>who makes what</b>: more furniture, more things! Click <b>Collect</b>.",
    target: () => (appTarget("myhome") || "[data-home-collect]"),
    // Done after ONE collect (the playtest: the crate refills every second, so "empty" never lasted)
    done: () => lastHomeCollect > 0 && reportsClosed() },
  // Playtest 2c: the end of the tour is a GOAL you claim in Quests (like any other), with a
  // furniture gift. Then Ana's yard: sweep her leaves (another goal: the XP that brings you to
  // level 4, where pets open), and that's it.
  { id: "quests", skipIf: () => !isUnlocked("quests"),
    enter: () => closePhoneIfOpen(),   // it was on My Home: start from the phone's button, not from another app
    text: () => "Last stop: open <b>Quests</b>. Your <b>goals</b> live here, and neighbors post requests on the <b>Board</b>.",
    target: () => appTarget("quests"),
    done: () => openAppId === "quests" },
  { id: "tourClaim", skipIf: () => !isUnlocked("quests"),
    text: () => "See your first goal? <i>Finish Ana's tour</i> is ready. Click <b>Claim</b> for my gift 🎁",
    target: () => goalTarget("tour"),
    done: () => state.firstSteps.claimed.includes("tour") && reportsClosed() },
  { id: "leavesMap",
    enter: () => { closePhoneIfOpen(); fillLeaves(tutorialGuide().id, RULES.tutorial.guideLeaves); },   // leaves.js: my yard needs you
    text: () => "Oh no, with all this touring my yard is full of <b>leaves</b> 🍂 Neighbors help each other here! Open the <b>map</b> (bottom).",
    target: guideHouseTarget,
    done: () => currentScene === "neighborhood" || (currentScene === "visit" && visitingId === tutorialGuide().id) },
  { id: "leavesVisit",
    text: () => "That's our street! Click <b>my house</b> to visit.",
    target: guideHouseTarget,
    done: () => currentScene === "visit" && visitingId === tutorialGuide().id },
  { id: "sweep", allow: [".leaf"],
    text: () => `Click the leaves to sweep them up (${guideLeavesToGo()} left). Helping a neighbor gives gold, materials and <b>hearts</b> 💛`,
    target: () => (currentScene === "visit" ? clickableLeafTarget() : guideHouseTarget()),
    // (or enough leaves for the goal: one hiding somewhere can never block the tour)
    done: () => guideLeavesToGo() === 0 },
  { id: "leavesClaim",
    text: () => "Thank you!! 💛 That was a goal too: open <b>Quests</b> and claim it.",
    target: () => goalTarget("leaves"),
    done: () => state.firstSteps.claimed.includes("leaves") && reportsClosed() },
  { id: "bye", next: "Thanks!",
    enter: () => closePhoneIfOpen(),
    // (her real goodbye, with the 💡 button, comes after her last tip: ANA_CHAPTERS.farewell)
    text: () => `That's my tour! Your home <b>earns for you</b>, and together we'll bring this <b>street back to life</b>: that old junk lot will be our park one day 🌳 Not sure what to do? The 🌱 <b>Next</b> button always knows. Here's ${RULES.tutorial.reward.gold} gold, and I'm one message away 💛` },
];

// Steps that don't exist anymore (2026-12-18) -> where a player who stopped there goes on
const MOVED_STEPS = {
  placePoster: "study", craft2: "home", crafting2: "home", placeMat: "home", comfort: "home",
  furniture: "quests", furnitureExplain: "quests", friend: "quests", messages: "quests", ask: "quests", looks: "quests",
  placeArmchair: "leavesMap", quickVisit: "bye",
};

// ---------------------------------------------------------
// ANA'S TIPS (2026-12-12): after the first day, Ana keeps helping.
// A "chapter" starts by itself when its moment comes (your first request
// done, a new feature opened...) and uses the same bubble, ring and arrow.
// Playtest 2b: a tip locks the game like the first day (a few clicks);
// the 💡 button at the top turns tips off (and ends the one running).
//   state.tutorial.tip  -> { chapter, step } running now, or null
//   state.tutorial.seen -> chapters already told (each one only once)
// The chapters live in ana-tips.js (ANA_CHAPTERS).
// ---------------------------------------------------------

// The step showing in the bubble now: the first day's, or a tip's (or null)
function tutorialStep() {
  if (!state.tutorial) return null;   // not set up yet (setupTutorial runs late in main.js)
  if (state.tutorial.step !== "done") return TUTORIAL_STEPS.find((step) => step.id === state.tutorial.step) || null;
  const tip = state.tutorial.tip;
  if (!tip || !Object.hasOwn(ANA_CHAPTERS, tip.chapter)) return null;
  return ANA_CHAPTERS[tip.chapter].steps.find((step) => step.id === tip.step) || null;
}

// Is the FIRST DAY tutorial still running? (Tips don't count: they never lock anything.)
function tutorialActive() {
  return !!state.tutorial && state.tutorial.step !== "done" && tutorialStep() !== null;
}

// The tutorial's first trip: the bus stop shows one "First trip" button (outside.js)
function tutorialFirstTrip() {
  return state.tutorial.step === "door" || state.tutorial.step === "trip";
}

// The first craft and lesson are quick (activities.js asks this; the first
// trip has its own fixed time): the most seconds it may take, or null = normal
function tutorialTimeCap(activity) {
  const step = state.tutorial.step;
  if (step === "craft" && activity.type === "craft") return RULES.tutorial.maxSeconds;
  if (step === "study" && activity.type === "study") return RULES.tutorial.maxSeconds;
  return null;
}

// Is the box over something you need to click? (the ring's target, or an open window)
function overlapsBox(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// The playtest found Ana's box covering the bus stop she asked you to click, and the trip list:
// clicks there went to her box. Now the box moves to the other side when it's in the way.
// Playtest 2c (second run): Ana stays on the RIGHT. With the phone open (bottom left) she moves
// right NEXT to it ("keep her close to the phone"). She never hides behind the
// chat: she sits just above it. Only when she covers what she points at does she move left.
function placeTutorialBox(box, selector) {
  if (isMobile()) return placeTutorialBoxOnPhone(box, selector);   // mobile.js
  box.classList.remove("at-top", "over-phone");
  box.classList.remove("tutorial-left");
  box.classList.toggle("by-phone", !document.getElementById("phone").hidden);
  const chat = document.getElementById("chat");
  const chatTop = chat && !chat.hidden ? chat.getBoundingClientRect().top : window.innerHeight;
  box.style.bottom = box.classList.contains("by-phone") ? "" : Math.max(84, window.innerHeight - chatTop + 8) + "px";
  // With the phone open: 12 pixels past its right edge (small screens: as far right as fits)
  const phone = document.getElementById("phone");
  box.style.left = phone.hidden ? "" : Math.max(4, Math.min(phone.getBoundingClientRect().right + 12, window.innerWidth - box.offsetWidth - 4)) + "px";
  const target = selector ? document.querySelector(selector) : null;
  const windows = ["popup", "phone", "computer-popup", "minigame-popup", "shelter-popup", "report-popup"]
    .map((id) => document.getElementById(id)).filter((el) => el && !el.hidden);
  const inTheWay = () => [target, ...windows].some((el) => el && overlapsBox(box.getBoundingClientRect(), el.getBoundingClientRect()));
  if (inTheWay()) box.classList.add("tutorial-left");
  if (inTheWay()) box.classList.remove("tutorial-left");   // in the way on both sides? the right is better known
}

// A step where you use the whole phone page while she talks (dressUp): the page gets some empty space
// at its end, as tall as her box, so you can always scroll the last thing out from under it.
function makeRoomForAna(box) {
  const step = tutorialStep();
  const room = isMobile() && step && step.overPhone ? box.offsetHeight + 24 + "px" : "";
  const page = document.getElementById("phone-screen");
  page.classList.toggle("dressing", !!room);   // mobile.css: only the clothes, more of them on screen
  if (page.style.paddingBottom !== room) page.style.paddingBottom = room;
}

// On a phone screen Ana is as wide as the screen: at the bottom, above the toolbar.
// If she covers the thing to tap there, she goes to the top.
function placeTutorialBoxOnPhone(box, selector) {
  const phoneOpen = !document.getElementById("phone").hidden;
  box.classList.remove("tutorial-left", "by-phone", "at-top");
  makeRoomForAna(box);
  box.classList.toggle("over-phone", phoneOpen);   // the game's phone covers the top bar: she can use that space
  box.style.left = box.style.bottom = "";          // mobile.css decides
  const target = selector ? document.querySelector(selector) : null;
  const covers = () => !!target && overlapsBox(box.getBoundingClientRect(), target.getBoundingClientRect());
  const card = document.getElementById("activity-card");   // the time left: you want to see it while you wait
  const coversCard = !card.hidden && !phoneOpen && overlapsBox(box.getBoundingClientRect(), card.getBoundingClientRect());
  if (!covers() && !coversCard) return;
  box.classList.add("at-top");
  if (covers()) box.classList.remove("at-top");
}

// Goes to the step after this one (skipping the ones that don't apply),
// in the first day or in the tip that's running
function nextTutorialStep() {
  const firstDay = state.tutorial.step !== "done";
  const steps = firstDay ? TUTORIAL_STEPS : state.tutorial.tip ? ANA_CHAPTERS[state.tutorial.tip.chapter].steps : [];
  const now = firstDay ? state.tutorial.step : state.tutorial.tip && state.tutorial.tip.step;
  let i = steps.findIndex((step) => step.id === now) + 1;
  while (i < steps.length && steps[i].skipIf && steps[i].skipIf()) i++;
  if (i >= steps.length) return firstDay ? endTutorial(true) : endTip();
  if (firstDay) { state.tutorial.step = steps[i].id; track("tutorial:" + steps[i].id); }   // metrics.js: where do people stop?
  else state.tutorial.tip.step = steps[i].id;
  saveState();
  devLog("Tutorial: " + steps[i].id);
  if (steps[i].enter) steps[i].enter();
  clearTheWay(steps[i]);
  playVoice(tutorialGuide());   // neighbors.js: your neighbor "talks" in her own voice
  drawTutorial();
}

// The end of the first day: finished (with the reward) or skipped
function endTutorial(finished) {
  if (state.tutorial.step !== "done") track(finished ? "tutorial:done" : "tutorial:skipped");   // metrics.js
  state.tutorial.step = "done";
  // What the first day already showed doesn't need a tip later
  for (const id of ["quests", "study"]) if (!state.tutorial.seen.includes(id) && isUnlocked(id)) state.tutorial.seen.push(id);
  if (finished) {
    addGold(RULES.tutorial.reward.gold);
    updateHud();
    notify("🎉 Tutorial done! " + tutorialGuide().name + " gave you " + RULES.tutorial.reward.gold + " gold.");
  }
  sendWelcome();   // messages.js: Ana's hello and her friend request (once)
  saveState();
  devLog("Tutorial " + (finished ? "finished" : "skipped"));
  drawTutorial();
}

// ---------------------------------------------------------
// A CLEAN SCREEN (friends' feedback 2026-12-23): "Ana showed me something while another app was open,
// and pointed at a different screen". Now she closes what's in the way before she points:
//   - a tip starts: every window closes (and she waits while you are busy, see busyForTips)
//   - a step starts: the windows that DON'T have the thing she points at close
// ---------------------------------------------------------
let anaIsClosing = false;   // our own clicks on the ✕ buttons go through the lock

// Closes every open window (and the phone), except the one with "keep" (an element) inside.
// Left alone: a question, the trip's game, and games with a friend (you are in the middle of them).
function closeWindowsExcept(keep) {
  const leave = ["ask-popup", "minigame-popup", "cook-popup", "row-popup"];
  const isKept = (el) => !!keep && el.contains(keep);
  anaIsClosing = true;
  for (const [id, button] of BACK_CLOSES) {   // mobile.js: [window, its ✕]
    const el = document.getElementById(id);
    if (!leave.includes(id) && el && !el.hidden && !isKept(el)) document.getElementById(button).click();
  }
  for (const id of ["bag-panel", "sound-panel", "gift-panel"]) {
    const el = document.getElementById(id);
    if (el && !isKept(el)) el.hidden = true;
  }
  if (!isKept(document.getElementById("phone"))) closePhoneIfOpen();
  if (isMobile() && chatOpen) { chatOpen = false; drawChatBox(); }   // chat.js: on a phone the chat covers the game
  anaIsClosing = false;
}

// A step starts: is the thing to click on another screen than the open one? Then close that one.
// (Steps with nothing to click keep the windows: Ana may be talking about what you see.)
function clearTheWay(step) {
  const selector = step.target ? step.target() : null;
  const target = selector ? document.querySelector(selector) : null;
  if (target) closeWindowsExcept(target);
}

// Not a good moment for a NEW tip: you're writing, moving furniture, playing, answering a question,
// or you tapped something in an open window a moment ago. The tip comes when you pause.
let lastTapAt = 0;
function busyForTips() {
  if (editingLayout) return true;
  if (["ask-popup", "minigame-popup", "cook-popup", "row-popup"].some((id) => !document.getElementById(id).hidden)) return true;
  if (document.activeElement && document.activeElement.matches("input, textarea, select")) return true;
  return anyWindowOpen() && Date.now() - lastTapAt < RULES.tutorial.quietSeconds * 1000;   // crafting.js
}

// A tip starts (its first step that applies)
function startTip(chapter) {
  const steps = ANA_CHAPTERS[chapter].steps;
  const first = steps.find((step) => !(step.skipIf && step.skipIf()));
  if (!first) return;
  closeWindowsExcept(null);   // a new lesson starts from a clean screen
  state.tutorial.tip = { chapter, step: first.id };
  saveState();
  devLog("Ana's tip: " + chapter);
  if (first.enter) first.enter();
  playVoice(tutorialGuide());
  drawTutorial();
}

// A tip ends (finished or skipped): it won't come back
function endTip() {
  const tip = state.tutorial.tip;
  if (tip && !state.tutorial.seen.includes(tip.chapter)) state.tutorial.seen.push(tip.chapter);
  state.tutorial.tip = null;
  state.tutorial.nextTipAt = Date.now() + RULES.tutorial.tipGapSeconds * 1000;   // a short break between tips
  saveState();
  drawTutorial();
}

// Is there a tip waiting to start? The first one in ANA_CHAPTERS order whose moment came.
function checkTips() {
  if (state.tutorial.step !== "done" || state.tutorial.tip || !state.tutorial.tips) return;
  if (Date.now() < state.tutorial.nextTipAt) return;   // a short break between two tips
  if (busyForTips()) return;
  if (DEV_MODE && state.devUnlockAll) return;   // "Unlock everything" would start them all
  const id = Object.keys(ANA_CHAPTERS).find((chapter) => !state.tutorial.seen.includes(chapter) && ANA_CHAPTERS[chapter].when());
  if (id) startTip(id);
}

// The name typed in the first bubble (state.js checks it, like the Profile)
function saveTutorialName() {
  const input = document.getElementById("tutorial-name");
  if (!input) return;
  const problem = setPlayerName(input.value);
  if (problem) return showMessage(problem);
  state.tutorial.named = true;
  saveState();
  refreshNeighborhoodLabels();   // neighborhood.js: your name over your house
  updateHud();
  tutorialTick();
}

// ---------------------------------------------------------
// Drawing: the speech bubble and the ring
// ---------------------------------------------------------
function drawTutorial() {
  const box = document.getElementById("tutorial");
  const step = tutorialStep();
  // Hidden when it's over, and while a report, a story or the trip's game is open (one thing at a time:
  // she kept pointing at the timer in the middle of the game)
  // (and under the title screen or the arrival: the name box would open a phone's keyboard there)
  if (!step || !document.getElementById("title-screen").hidden || !reportsClosed() || !document.getElementById("minigame-popup").hidden) {
    box.hidden = true;
    placeTutorialRing(null);
    return;
  }
  const guide = tutorialGuide();
  // The timer isn't something to tap: a soft ring around it, no arrow and no "follow the arrow"
  const target = step.target ? step.target() : null;
  const justLook = target === "#activity-card";
  const html = `
    <img class="tutorial-face" src="${getCharacterPicture("down", "stand", false, guide.look, "healthy")}" alt="">
    <div class="tutorial-talk">
      <b>${guide.name}</b>
      <p>${step.text()}</p>
      ${step.ask === "name" ? `<div class="name-row">
        <input id="tutorial-name" maxlength="${RULES.playerName.maxLength}" placeholder="Your name" autocomplete="off" aria-label="Your name">
        <button class="craft-button" data-tutorial-name>That's me!</button></div>` : ""}
      <div class="tutorial-buttons">
        ${step.next ? `<button class="craft-button" data-tutorial-next>${step.next}</button>`
          : step.ask || justLook ? "" : `<span class="small tutorial-hint">👉 Follow the red arrow</span>`}
      </div>
    </div>`;
  if (box.dataset.lastHtml !== html) {   // only redraw if something changed (clicks stay safe)
    box.innerHTML = html;
    box.dataset.lastHtml = html;
    const nameBox = document.getElementById("tutorial-name");
    if (nameBox) nameBox.focus();   // Ana asks your name: type right away
  }
  box.hidden = false;
  placeTutorialRing(target);
  if (justLook) document.getElementById("tutorial-arrow").hidden = true;
  placeTutorialBox(box, target);
}

// Is this a step where you click the thing (not a "Next" or a waiting step)?
function clickStep() {
  const step = tutorialStep();
  return !!step && !step.next && !step.wait;
}

// Is the element hidden by scrolling, in the list that scrolls around it (the phone's screen)?
// Returns { list, way: "up" | "down" } (scroll that way to find it), or null if you can see it.
function scrolledAway(el) {
  for (let list = el.parentElement; list && list !== document.body; list = list.parentElement) {
    const scroll = getComputedStyle(list).overflowY;
    if ((scroll !== "auto" && scroll !== "scroll") || list.scrollHeight <= list.clientHeight) continue;
    const a = el.getBoundingClientRect(), b = list.getBoundingClientRect();
    const middle = (a.top + a.bottom) / 2;
    if (middle < b.top + 8) return { list, way: "up" };
    if (middle > b.bottom - 8) return { list, way: "down" };
    return null;
  }
  return null;
}

// Puts the pulsing ring around the thing to click (or hides it).
// When the thing changes, it's scrolled into view once (e.g. the poster
// far down the list). Only once: you can still scroll yourself.
let lastRingTarget = null;
let lastRingSelector = null;   // the same thing as a CSS selector (see clickAllowed)
function placeTutorialRing(selector) {
  const ring = document.getElementById("tutorial-ring");
  const target = selector ? document.querySelector(selector) : null;
  lastRingSelector = target ? selector : null;
  if (target && target !== lastRingTarget) target.scrollIntoView({ block: "nearest" });
  lastRingTarget = target;
  const box = target ? target.getBoundingClientRect() : null;
  const arrow = document.getElementById("tutorial-arrow");
  // Playtest 2c: "I scrolled and the arrow pointed outside the phone". The thing is scrolled out
  // of its list: no ring, and the arrow waits INSIDE the list's edge, pointing the way to scroll.
  const away = box && box.width > 0 ? scrolledAway(target) : null;
  if (away) {
    const edge = away.list.getBoundingClientRect();
    ring.hidden = true;
    arrow.hidden = false;
    arrow.classList.toggle("up", away.way === "up");
    arrow.style.left = edge.left + edge.width / 2 - 22 + "px";
    arrow.style.top = (away.way === "up" ? edge.top + 6 : edge.bottom - 58) + "px";
    return;
  }
  if (!box || box.width === 0) {
    ring.hidden = true;
    arrow.hidden = true;
    if (!box || box.width === 0) { lastRingTarget = null; lastRingSelector = null; }   // not on screen: the lock doesn't wait for it
    return;
  }
  ring.hidden = false;
  ring.style.left = box.left - 6 + "px";
  ring.style.top = box.top - 6 + "px";
  ring.style.width = box.width + 12 + "px";
  ring.style.height = box.height + 12 + "px";
  // The red arrow: above the thing, pointing down (below it, pointing up, near the top of the screen)
  const below = box.top < 64;
  arrow.hidden = false;
  arrow.classList.toggle("up", below);
  arrow.style.left = Math.max(4, Math.min(window.innerWidth - 48, box.left + box.width / 2 - 22)) + "px";
  arrow.style.top = (below ? box.bottom + 8 : box.top - 62) + "px";
}

// ---------------------------------------------------------
// THE LOCK (playtest 2b): while Ana talks, only her bubble and the thing
// she points at work. Every other click or key does nothing, and the arrow
// wiggles ("over here!"). Always open: reports, the trip mini-game, the
// dev panel, and (during a tip) the 💡 button to turn tips off.
// Safety: if the thing she points at isn't on screen, nothing is locked,
// so a player can never get stuck.
//   step.wait  -> a waiting step: the ring shows the timer, nothing to click
//   step.allow -> more things you may click in that step (CSS selectors)
// ---------------------------------------------------------
// (Bug fix 2026-12-13: the title screen and signing in were locked too: a new player couldn't
// press Play or type, and a player on a new device couldn't sign in to load their game.)
const LOCK_ALWAYS_OPEN = ["#tutorial", "#report-popup", "#event-popup", "#minigame-popup", "#dev-panel",
  "#title-screen", "#account-button", "#account-panel", "#exit-button", "#hud-menu-button", "#ask-popup", "#admin-button", "#admin-panel",
  // Every window's ✕ works (playtest: "stuck with the bus stop window open"). Ana's steps
  // find the way again from wherever you are.
  "#popup-close", "#computer-close", "#phone-close", "#shelter-close", "#speed-close", "#merchant-close", "#talk-close"];

function tutorialLocked() {
  const step = tutorialStep();
  if (!step) return false;
  const title = document.getElementById("title-screen");
  if (title && !title.hidden) return false;               // the title screen first: nothing to lock yet
  if (state.tutorial.step === "done" && !state.tutorial.tips) return false;   // tips off
  if (!reportsClosed()) return true;                      // a report first (only it can be clicked)
  if (step.next || step.ask || step.wait) return true;    // a button in the bubble, or just waiting
  return !!lastRingTarget;                                // the thing to click is on screen
}

function clickAllowed(element) {
  if (!(element instanceof Element)) return true;
  const step = tutorialStep();
  if (lastRingTarget && !step.wait && lastRingTarget.contains(element)) return true;
  // Bug fix (playtest 2c: "my first 3 clicks on Collect failed"): the phone redraws its buttons
  // every second, so the button under your finger can be a NEW copy of the one Ana points at.
  if (lastRingSelector && !step.wait && element.closest(lastRingSelector)) return true;
  const open = [...LOCK_ALWAYS_OPEN, ...(step.allow || [])];
  if (state.tutorial.step === "done") open.push("#tips-button");   // a tip: you can turn tips off
  return open.some((selector) => element.closest(selector));
}

// A blocked click: the arrow and Ana's bubble wiggle
let lastNudge = 0;
function nudgeTutorial() {
  if (Date.now() - lastNudge < 700) return;
  lastNudge = Date.now();
  for (const id of ["tutorial-arrow", "tutorial"]) {
    const el = document.getElementById(id);
    el.classList.remove("nudge");
    void el.offsetWidth;                                 // restart the animation
    el.classList.add("nudge");
  }
}

function setupTutorialLock() {
  // "capture" on window: we see the click BEFORE anything else in the game does
  window.addEventListener("pointerdown", () => { lastTapAt = Date.now(); }, { capture: true });   // see busyForTips
  const block = (event) => {
    if (anaIsClosing) return;
    if (!state.tutorial || !tutorialLocked() || clickAllowed(event.target)) return;
    // A finger on the phone's list may scroll it (taps are still blocked: pointerdown and click)
    if (event.type === "touchstart" && event.target instanceof Element && event.target.closest("#phone-screen, #computer-popup, #shelter-popup, #popup, #stage")) return;
    // A step that wants leaves: a click on a leaf's spot always goes through (leaves.js leafUnder),
    // even when the transparent corner of a mailbox or a fountain is on top of it
    const step = tutorialStep();
    if (step && (step.allow || []).includes(".leaf") && event.type !== "keydown") {
      const { x, y } = eventPoint(event);
      if (leafUnder(x, y)) return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "pointerdown") nudgeTutorial();
  };
  for (const type of ["pointerdown", "mousedown", "mouseup", "click", "dblclick", "contextmenu", "touchstart"]) {
    window.addEventListener(type, block, { capture: true, passive: false });
  }
  window.addEventListener("keydown", block, { capture: true });   // no WASD, Esc or shortcuts either
}

// ---------------------------------------------------------
// The 💡 button at the top: Ana's tips on or off (everybody starts with them on)
// ---------------------------------------------------------
function updateTipsButton() {
  const button = document.getElementById("tips-button");
  if (!button) return;
  button.hidden = state.tutorial.step !== "done";          // the first day can't be turned off
  button.innerHTML = pixelIcon(state.tutorial.tips ? "tips" : "tipsOff");
  button.classList.toggle("off", !state.tutorial.tips);
  button.title = state.tutorial.tips ? "Ana's tips: on" : "Ana's tips: off";
}

function toggleTips() {
  if (state.tutorial.step !== "done") return;
  state.tutorial.tips = !state.tutorial.tips;
  if (!state.tutorial.tips && state.tutorial.tip) endTip();   // the tip running now ends
  state.tutorial.nextTipAt = 0;
  saveState();
  showMessage(state.tutorial.tips ? "💡 Ana's tips are on: she'll show you every new thing."
    : "💡 Ana's tips are off. Turn them on again any time!");
  updateTipsButton();
  drawTutorial();
}

// 4 times a second: did you do the step? Where's the thing to click now? A tip to start?
function tutorialTick() {
  placeTick();                    // crafting.js: new furniture? Edit mode right away (not up to 1 s later)
  const step = tutorialStep();
  if (step && step.done && reportsClosed() && step.done()) return nextTutorialStep();
  if (!step && reportsClosed()) checkTips();
  drawTutorial();
  updateTipsButton();             // the 💡 button shows once the first day is over
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited: an unknown step = done, only real chapters.
function setupTutorial() {
  if (!state.tutorial || typeof state.tutorial !== "object") {
    // A save from before the tutorial existed: players who already played skip it
    state.tutorial = { step: getPlayerXp(state.traits) > 0 ? "done" : "hello" };
  }
  const t = state.tutorial;
  const moved = Object.hasOwn(MOVED_STEPS, t.step);
  if (moved) t.step = MOVED_STEPS[t.step];   // a save from the longer tutorial
  if (!TUTORIAL_STEPS.some((step) => step.id === t.step)) t.step = "done";
  if (!Array.isArray(t.seen)) {
    // A save from before Ana's tips: what's already open needs no tip (no flood of bubbles)
    t.seen = t.step === "done" ? Object.keys(ANA_CHAPTERS).filter((id) => id === "firstQuest" || ANA_CHAPTERS[id].when()) : [];
  }
  t.seen = t.seen.filter((id, i, all) => Object.hasOwn(ANA_CHAPTERS, id) && all.indexOf(id) === i);
  const tipOk = t.tip && Object.hasOwn(ANA_CHAPTERS, t.tip.chapter) && ANA_CHAPTERS[t.tip.chapter].steps.some((step) => step.id === t.tip.step);
  if (!tipOk) t.tip = null;
  t.named = t.named === true || t.step !== "hello";
  t.quest = t.quest === true;   // your first daily request is done (quests.js)
  if (typeof t.tips !== "boolean") t.tips = true;
  t.nextTipAt = Number.isFinite(t.nextTipAt) ? t.nextTipAt : 0;             // the break between tips
  saveState();

  const box = document.createElement("div");
  box.id = "tutorial";
  box.hidden = true;
  document.body.appendChild(box);
  const ring = document.createElement("div");
  ring.id = "tutorial-ring";
  ring.hidden = true;
  document.body.appendChild(ring);
  // The red arrow (a little pixel drawing: an SVG made of plain shapes)
  const arrow = document.createElement("div");
  arrow.id = "tutorial-arrow";
  arrow.hidden = true;
  arrow.innerHTML = `<svg viewBox="0 0 12 14" width="44" height="52" shape-rendering="crispEdges" aria-hidden="true">
    <polygon points="4,1 8,1 8,7 11,7 6,13 1,7 4,7" fill="#e5484d" stroke="#7a1f2b" stroke-width="1" stroke-linejoin="round"/>
    <rect x="5" y="2" width="1" height="4" fill="#ff9da1"/></svg>`;
  document.body.appendChild(arrow);
  setupTutorialLock();
  const tipsButton = document.getElementById("tips-button");
  if (tipsButton) tipsButton.addEventListener("click", toggleTips);
  updateTipsButton();

  box.addEventListener("click", (event) => {
    if (event.target.closest("[data-tutorial-next]")) nextTutorialStep();
    if (event.target.closest("[data-tutorial-name]")) saveTutorialName();
  });
  box.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.id === "tutorial-name") saveTutorialName();
    event.stopPropagation();   // typing your name doesn't trigger game keys
  });
  if (moved) { const step = tutorialStep(); if (step && step.enter) step.enter(); }   // (e.g. the leaves in Ana's yard)
  setInterval(tutorialTick, 250);
  // Scrolling moves things: the ring and the arrow follow right away (not 250 ms later)
  document.addEventListener("scroll", () => { if (tutorialStep()) drawTutorial(); }, true);
  document.addEventListener("mouseover", (event) => {
    const pen = event.target instanceof Element && event.target.closest('.hotspot[data-hotspot^="Adopt:"]');
    if (pen) hoveredPen = pen.dataset.hotspot;
  });
  drawTutorial();
}
