// =========================================================
// TUTORIAL: your first 10 minutes (fun pass F2, 2026-12-11)
// Your next-door neighbor shows you around, one small step at a time:
//   hello (a housewarming plant) -> go out (door, bus stop) -> first trip
//   -> first craft (a poster) -> study Tailoring at the computer (level 1!)
//   -> a craft that level opens (a yoga mat) -> comfort -> My Home (the crate)
//   -> Quests -> bye (+50 gold)
// THE FIRST DAY (2026-12-12): 3 pieces of furniture and a trait level in a few
// minutes. Gifts, not walls: the player should love the game from the start.
// A speech bubble (bottom right) says what to do, and a pulsing ring
// shows WHERE to click. Most steps finish by themselves when you do
// the thing; some have a "Next" button. "Skip" ends it any time.
// The first trip and the first craft are extra quick (RULES.tutorial).
//
// NEW-PLAYER NOTES (2026-12-12): Ana asks your name first, every step has a ring,
// the first trip is ONE 1-minute button, and she stays longer: the crate, her
// friend request, messages (ask her anything!), Appearance. After the first day,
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
  if (currentScene === "room") return '.hotspot[title="Go to the yard"]';
  if (currentScene === "yard") return '.hotspot[title="Go out into the city"]';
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

// The way to a recipe's Craft button: phone, Craft, Room tab, its section, the button
function craftTarget(recipeId = "poster") {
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
    if (currentScene === "yard") return '.hotspot[title="Go inside"]';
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

// Where to click to accept a friend request: phone, Friends, Requests, Accept
function friendTarget(id) {
  const toApp = appTarget("friends");
  if (toApp) return toApp;
  if (appTabs.friends !== "requests") return '[data-app-tab="requests"]';
  return `[data-friend-accept="${id}"]`;
}

// Where to click to open a conversation: phone, Messages, Inbox, the person
function messageTarget(id) {
  const toApp = appTarget("messages");
  if (toApp) return toApp;
  if (appSection === "dm:" + id) return "#dm-input";
  if (appSection) return "[data-back]";
  if (appTabs.messages !== "Inbox") return '[data-app-tab="Inbox"]';
  return `[data-dm="${id}"]`;
}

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

// The steps, in order.
//   text   -> what the neighbor says (can change while you do it)
//   target -> what to click (a CSS selector), or nothing
//   done   -> true when you did it (then the next step starts)
//   next   -> a button instead (for steps that just explain)
//   enter  -> runs once when the step starts
//   skipIf -> true = skip this step (e.g. Quests not open yet)
//   ask    -> shows a text box (the name step)
// New-player notes (2026-12-12): ask the name first, highlight EVERYTHING,
// one 1-minute first trip, and Ana stays longer (friends, messages, looks).
const TUTORIAL_STEPS = [
  { id: "hello", ask: "name",
    text: () => `Hi there! I'm ${tutorialGuide().name}, I live next door. Welcome to ${neighborhoodName(MY_NEIGHBORHOOD)}! How should I call you?`,
    done: () => state.tutorial.named === true },   // the box is focused: just type (no ring over the text)
  { id: "welcome", next: "Thank you! 🪴",
    enter: () => {
      const gift = RULES.tutorial.houseGift;   // piece #1: placed in your room right away
      placeFurniture(gift);                    // crafting.js
      const plant = homeRoom().objects[homeRoom().objects.length - 1];
      if (plant && plant.type === gift) {      // in the middle, where you see it (not behind the chat)
        Object.assign(plant, RULES.tutorial.houseGiftSpot);
        saveState();
        drawRoom();
      }
      playSound("pop");
      notify("🎁 " + tutorialGuide().name + " gave you a " + RULES.crafting.recipes[gift].name + " for your room.");
    },
    text: () => `Nice to meet you, <b>${escapeHtml(state.name)}</b>! I brought you a little housewarming gift: a <b>plant</b> for your room. Let me show you around, it only takes a few minutes.` },
  { id: "door",
    text: () => currentScene === "yard"
      ? "Everything you make needs materials, and materials come from the city. Click the <b>bus stop</b> to go out."
      : "Everything you make needs materials, and materials come from the city. Click your <b>door</b> to step outside.",
    target: goOutTarget,
    done: () => !document.getElementById("popup").hidden || (state.activity && state.activity.type === "gather") },
  { id: "trip",
    text: () => gatherTraitId
      ? `Your first trip takes just <b>${formatTime(RULES.tutorial.firstTrip.seconds)}</b>. Click <b>First trip</b>!`
      : "The <b>Thrift market</b> has cloth, perfect for your first decoration. Pick it!",
    target: tripTarget,
    done: () => state.activity && state.activity.type === "gather" },
  { id: "away",
    text: () => canPlayMinigame()
      ? "Off you go! While you wait, click <b>Help out</b> for a quick game: playing well brings back more!"
      : "The card at the bottom shows the time left. Your home keeps working while you're out.",
    target: () => (canPlayMinigame() ? "#minigame-button" : "#activity-card"),
    done: () => !state.activity && reportsClosed() },
  { id: "craft",
    enter: () => giveTutorialGift(RULES.tutorial.gift),
    text: () => "Welcome back! I put some cloth in your bag 🎁. Let's decorate: open your <b>phone</b>, then <b>Craft</b>, and make a <b>Band poster</b> (in <b>" + RULES.crafting.recipes.poster.section + "</b>).",
    target: craftTarget,
    done: () => state.activity && state.activity.type === "craft" },
  { id: "crafting",
    text: () => "Hear that hammer? Crafting takes a little while. Your first one is quick!",
    target: () => "#activity-card",
    done: () => !state.activity && reportsClosed() },
  { id: "study",
    enter: () => closePhoneIfOpen(),   // help-jobs.js: the computer is in your room, not in the phone
    text: () => {
      const trait = getTrait(RULES.tutorial.study.trait);
      if (!document.getElementById("computer-popup").hidden) {
        return `Now open <b>Study</b>, pick <b>${trait.icon} ${trait.name}</b> and the <b>${RULES.tutorial.study.hours}h</b> lesson. Your first lesson is quick!`;
      }
      return `Looks great! Bigger furniture needs <b>skills</b>. Click your <b>computer</b> (the glowing ring) to study <b>${trait.icon} ${trait.name}</b>.`;
    },
    target: studyTarget,
    done: () => state.activity && state.activity.type === "study" },
  { id: "studying",
    text: () => "Studying... Every level of a skill opens new furniture to craft.",
    target: () => "#activity-card",
    done: () => !state.activity && reportsClosed() },
  { id: "craft2",
    enter: () => giveTutorialGift(RULES.tutorial.gift2),
    text: () => {
      const recipe = RULES.crafting.recipes[RULES.tutorial.secondCraft];
      return `${getTrait(RULES.tutorial.study.trait).name} <b>level 1</b>! 🎉 That opens new furniture (look for the <b>NEW</b> tags). Here's more cloth 🎁: make a <b>${recipe.name}</b> (in <b>${recipe.section}</b>).`;
    },
    target: () => craftTarget(RULES.tutorial.secondCraft),
    done: () => state.activity && state.activity.type === "craft" },
  { id: "crafting2",
    text: () => "Three pieces of furniture on your first day. Your home is coming together!",
    target: () => "#activity-card",
    done: () => !state.activity && reportsClosed() },
  { id: "comfort", next: "Got it",
    enter: () => closePhoneIfOpen(),
    text: () => "Every new piece of furniture adds <b>Comfort</b> (up here). More comfort = your home makes more while you're away.",
    target: () => "#comfort" },
  { id: "home",
    text: () => "Your home makes things for you, even when you're offline. Open <b>My Home</b> to see them.",
    target: () => (appTarget("myhome") || (appSection && appSection !== "Home" ? '[data-home-tab="Home"]' : null)),
    done: () => openAppId === "myhome" && (!appSection || appSection === "Home") },
  { id: "crate",
    enter: () => {   // a few coins in the crate, so there's always something to collect the first time
      if (!Object.keys(readyToCollect()).length) state.home.stored.gold = (state.home.stored.gold || 0) + RULES.tutorial.crateGold;
      saveState();
      refreshPhone();
    },
    text: () => "This is your <b>storage crate</b>. It fills up by itself, so come back to empty it! Click <b>Collect</b>.",
    target: () => (appTarget("myhome") || "[data-home-collect]"),
    // Done after ONE collect (the playtest: the crate refills every second, so "empty" never lasted)
    done: () => lastHomeCollect > 0 && reportsClosed() },
  { id: "friend",
    enter: () => {
      state.welcomed = true;   // messages.js: Ana's request IS the welcome (no second one)
      receiveMessage(tutorialGuide().id, "Hi " + state.name + "! So happy you moved in 💛 Ask me anything about the game, anytime!");
      receiveFriendRequest(tutorialGuide().id);   // friends.js
    },
    text: () => `Oh, and I just sent you a <b>friend request</b>! Friends see each other in the Friends app and get a pop-up when you message them. Open <b>Friends</b> › <b>Requests</b> and accept me 💛`,
    target: () => friendTarget(tutorialGuide().id),
    done: () => isFriend(tutorialGuide().id) },
  { id: "messages",
    text: () => `Yay, we're friends! If you ever have a question about the game, <b>message me</b>: I know every corner of this town. Open <b>Messages</b> and click my name.`,
    target: () => messageTarget(tutorialGuide().id),
    done: () => openAppId === "messages" && appSection === "dm:" + tutorialGuide().id },
  { id: "ask", next: "Maybe later",
    text: () => `Try it: ask me something, like <i>"how do I get blueprints?"</i>. And the <b>Chat</b> tab is for the whole street: neighbors love to help too!`,
    target: () => messageTarget(tutorialGuide().id),
    done: () => conversation(tutorialGuide().id).some((m) => m.from === "me") },
  { id: "looks", next: "I will!",
    text: () => `What a busy first day! Whenever you like, try new clothes: the <b>Me</b> app changes your hair, face and outfit, and new styles open as you play (look for <b>NEW</b>).`,
    target: () => appTarget("looks") },
  { id: "quests", skipIf: () => !isUnlocked("quests"),
    text: () => "Last thing: open <b>Quests</b>. Neighbors post requests on the <b>Board</b>. Finish your <b>first request</b> and I'll have another gift for you 🎁",
    target: () => appTarget("quests"),
    done: () => openAppId === "quests" },
  { id: "bye", next: "Thanks!",
    text: () => `That's it for now! Work at your <b>computer</b> for gold, go on trips, craft, and level up: every level opens something new, and I'll tell you about each one. Here are ${RULES.tutorial.reward.gold} gold for your next piece. I'm one message away 💛` },
];

// ---------------------------------------------------------
// ANA'S TIPS (2026-12-12): after the first day, Ana keeps helping.
// A "chapter" starts by itself when its moment comes (your first request
// done, a new feature opened...) and uses the same bubble and ring.
// Tips never block the game: "Skip tip" ends one any time.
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
// trip has its own fixed minute): the most seconds it may take, or null = normal
function tutorialTimeCap(activity) {
  const step = state.tutorial.step;
  if ((step === "craft" || step === "craft2") && activity.type === "craft") return RULES.tutorial.maxSeconds;
  if (step === "study" && activity.type === "study") return RULES.tutorial.maxSeconds;
  return null;
}

// Is the box over something you need to click? (the ring's target, or an open window)
function overlapsBox(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// The playtest found Ana's box covering the bus stop she asked you to click, and the trip list:
// clicks there went to her box. Now the box moves to the other side when it's in the way.
function placeTutorialBox(box, selector) {
  box.classList.remove("tutorial-left");
  const target = selector ? document.querySelector(selector) : null;
  const windows = ["popup", "phone", "computer-popup", "minigame-popup", "shelter-popup", "report-popup"]
    .map((id) => document.getElementById(id)).filter((el) => el && !el.hidden);
  const inTheWay = () => [target, ...windows].some((el) => el && overlapsBox(box.getBoundingClientRect(), el.getBoundingClientRect()));
  if (inTheWay()) box.classList.add("tutorial-left");
  if (inTheWay()) box.classList.remove("tutorial-left");   // in the way on both sides? the right is better known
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
  if (firstDay) state.tutorial.step = steps[i].id;
  else state.tutorial.tip.step = steps[i].id;
  saveState();
  devLog("Tutorial: " + steps[i].id);
  if (steps[i].enter) steps[i].enter();
  playVoice(tutorialGuide());   // neighbors.js: your neighbor "talks" in her own voice
  drawTutorial();
}

// The end of the first day: finished (with the reward) or skipped
function endTutorial(finished) {
  state.tutorial.step = "done";
  // What the first day already showed doesn't need a tip later
  for (const id of ["quests", "study"]) if (!state.tutorial.seen.includes(id) && isUnlocked(id)) state.tutorial.seen.push(id);
  if (finished) {
    addGold(RULES.tutorial.reward.gold);
    updateHud();
    notify("🎉 Tutorial done! " + tutorialGuide().name + " gave you " + RULES.tutorial.reward.gold + " gold.");
  } else {
    sendWelcome();   // messages.js: skipped before Ana's friend request? She still says hi
  }
  saveState();
  devLog("Tutorial " + (finished ? "finished" : "skipped"));
  drawTutorial();
}

// A tip starts (its first step that applies)
function startTip(chapter) {
  const steps = ANA_CHAPTERS[chapter].steps;
  const first = steps.find((step) => !(step.skipIf && step.skipIf()));
  if (!first) return;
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
  state.tutorial.nextTipAt = Date.now() + RULES.tutorial.tipGapHours * RULES.secondsPerGameHour * 1000;   // a break between tips
  saveState();
  drawTutorial();
}

// Is there a tip waiting to start? The first one in ANA_CHAPTERS order whose moment came.
function checkTips() {
  if (state.tutorial.step !== "done" || state.tutorial.tip || !state.tutorial.tips) return;
  if (Date.now() < state.tutorial.nextTipAt || questDay() < state.tutorial.quietUntilDay) return;   // a break, or "Quiet for today"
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
  // Hidden when it's over, and while a report or a story is open (one thing at a time)
  if (!step || !reportsClosed()) {
    box.hidden = true;
    placeTutorialRing(null);
    return;
  }
  const guide = tutorialGuide();
  const html = `
    <img class="tutorial-face" src="${getCharacterPicture("down", "stand", false, guide.look, "healthy")}" alt="">
    <div class="tutorial-talk">
      <b>${guide.name}</b>
      <p>${step.text()}</p>
      ${step.ask === "name" ? `<div class="name-row">
        <input id="tutorial-name" maxlength="${RULES.playerName.maxLength}" placeholder="Your name" autocomplete="off" aria-label="Your name">
        <button class="craft-button" data-tutorial-name>That's me!</button></div>` : ""}
      <div class="tutorial-buttons">
        ${state.tutorial.step === "done" ? `<button class="tutorial-skip" data-tutorial-skip>Skip tip</button>` : ""}
        ${state.tutorial.step === "done" ? `<button class="tutorial-skip" data-tutorial-quiet title="No more tips until tomorrow (game day)">🔕 Quiet for today</button>` : ""}
        ${step.next ? `<button class="craft-button" data-tutorial-next>${step.next}</button>` : ""}
      </div>
    </div>`;
  if (box.dataset.lastHtml !== html) {   // only redraw if something changed (clicks stay safe)
    box.innerHTML = html;
    box.dataset.lastHtml = html;
    const nameBox = document.getElementById("tutorial-name");
    if (nameBox) nameBox.focus();   // Ana asks your name: type right away
  }
  box.hidden = false;
  const target = step.target ? step.target() : null;
  placeTutorialRing(target);
  placeTutorialBox(box, target);
}

// Puts the pulsing ring around the thing to click (or hides it).
// When the thing changes, it's scrolled into view once (e.g. the poster
// far down the list). Only once: you can still scroll yourself.
let lastRingTarget = null;
function placeTutorialRing(selector) {
  const ring = document.getElementById("tutorial-ring");
  const target = selector ? document.querySelector(selector) : null;
  if (target && target !== lastRingTarget) target.scrollIntoView({ block: "nearest" });
  lastRingTarget = target;
  const box = target ? target.getBoundingClientRect() : null;
  if (!box || box.width === 0) {
    ring.hidden = true;
    return;
  }
  ring.hidden = false;
  ring.style.left = box.left - 6 + "px";
  ring.style.top = box.top - 6 + "px";
  ring.style.width = box.width + 12 + "px";
  ring.style.height = box.height + 12 + "px";
}

// 4 times a second: did you do the step? Where's the thing to click now? A tip to start?
function tutorialTick() {
  const step = tutorialStep();
  if (step && step.done && reportsClosed() && step.done()) return nextTutorialStep();
  if (!step && reportsClosed()) checkTips();
  drawTutorial();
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
  t.quietUntilDay = Number.isInteger(t.quietUntilDay) ? t.quietUntilDay : 0;   // "Quiet for today"
  saveState();

  const box = document.createElement("div");
  box.id = "tutorial";
  box.hidden = true;
  document.body.appendChild(box);
  const ring = document.createElement("div");
  ring.id = "tutorial-ring";
  ring.hidden = true;
  document.body.appendChild(ring);

  box.addEventListener("click", (event) => {
    if (event.target.closest("[data-tutorial-next]")) nextTutorialStep();
    if (event.target.closest("[data-tutorial-name]")) saveTutorialName();
    if (event.target.closest("[data-tutorial-quiet]")) {   // no tips until the next game day
      state.tutorial.quietUntilDay = questDay() + 1;
      endTip();
      showMessage("🔕 " + tutorialGuide().name + " will be quiet until tomorrow. Ask her anything in Messages!");
    }
    if (event.target.closest("[data-tutorial-skip]")) {
      // Playtest 2: no skipping the first-day tutorial (players who skipped got lost). Tips can be skipped.
      if (state.tutorial.step === "done") endTip();
    }
  });
  box.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.id === "tutorial-name") saveTutorialName();
    event.stopPropagation();   // typing your name doesn't trigger game keys
  });
  setInterval(tutorialTick, 250);
  drawTutorial();
}
