// =========================================================
// PHONE (main menu)
// The 📱 button opens a phone. Its home screen shows app icons.
// Tapping an app shows that app's screen.
//
// Each app is one entry in PHONE_APPS. To make an app real later,
// give it a "draw" function that returns the app's HTML.
// Apps without "draw" show a "coming soon" screen.
// =========================================================

// The DEFAULT order (players can arrange their own: phone-home.js).
// Grouped in rows of 3, most used first:
//   every day | your home (craft, market, pets) | friends, messages, city | you.
// 14 apps = one page (15 fit). (Work and Study are on the computer in your room: computer.js.
// Yard decorations are the Craft app's Yard tab.)
// If you change this order, raise PHONE_LAYOUT_VERSION in phone-home.js.
// unlock: the app (or tab) only shows from that player level on (RULES.unlocks, unlocks.js).
const PHONE_APPS = [
  { id: "myhome",   name: "My Home",  icon: "🏠", draw: drawHomeApp },   // the heart of the game
  { id: "quests",   name: "Quests",   icon: "📋", unlock: "quests", openOn: () => questsTabWaiting(), tabs: [   // the daily board
    { id: "steps",     name: "🌱 Goals", draw: drawFirstStepsTab,   // first-steps.js: "First steps", gone when all done
      hidden: firstStepsFinished, badge: () => redBadge(firstStepsReady()) },
    { id: "board",     name: "📋 Board",     draw: drawQuestsApp, badge: () => redBadge(boardWaiting()) },
    { id: "weekly",    name: "🗓️ Weekly",    draw: drawWeeklyTab, unlock: "street" },   // weekly-goal.js: the street's goal
    { id: "neighbors", name: "🏘️ Neighbors", draw: drawNeighborsTab },                // neighbors.js: friendship
    { id: "events",    name: "🎉 Events",    draw: drawEventsApp, unlock: "events",      // seasons.js: holidays
      badge: () => redBadge(eventsWaiting()) },
  ] },
  { id: "notifications", name: "Notifications", icon: "🔔", draw: drawNotificationsApp },   // last 50 events
  { id: "craft",    name: "Craft",    icon: "🔨", tabs: [                     // everything for your home
    { id: "room", name: "🏠 Room", draw: drawCraftApp },                        // furniture, built with a timer
    { id: "yard", name: "🌳 Yard", draw: drawCraftYard, unlock: "yard",                       // yard.js: decorations, placed right away
      badge: () => (hasNewLook("decor:") ? ` <span class="new-tag">NEW</span>` : "") },        // a bigger house opened one (unlocks.js)
    { id: "kitchen", name: "🍳 Kitchen", draw: drawKitchenTab, unlock: "food" },             // food.js: dishes that help on trips
  ] },
  { id: "market",   name: "Market",   icon: "🛒", unlock: "market", tabs: [                     // market.js
    { id: "materials", name: "Goods",     draw: drawMarketApp },
    { id: "swaps",     name: "Swaps",     draw: () => drawSwapsTab(), unlock: "stand",      // farm-stand.js: everybody's crates
      badge: () => redBadge(cratesToCollect()) },
    { id: "room",      name: "Room",      draw: drawShopRoom },                     // ready-made furniture
    { id: "yard",      name: "Yard",      draw: drawShopYard },                     // ready-made decorations
    { id: "pharmacy",  name: "Meds",      draw: drawPharmacy },
    { id: "drinks",    name: "Drinks",    draw: () => drawDrinksShop() },           // speedup.js: energy drinks
  ] },
  { id: "pets",     name: "Pets",     icon: "🐾", draw: drawPetsApp, unlock: "pets" },
  // Apps with TABS: several small apps in one (decided 2026-12-11, fewer icons)
  { id: "friends",  name: "Friends",  icon: "👥", tabs: [   // open from level 1: a social game (2026-12-12)
    { id: "list",     name: "Friends",     draw: drawFriendList },                     // friends.js
    { id: "games",    name: "Games",       draw: () => drawRowTab(), badge: () => redBadge(rowTurnsWaiting()) },   // four-in-a-row.js
    { id: "requests", name: "Requests",    draw: drawFriendRequests, badge: () => redBadge(pendingRequests() + realFriendBadge()) },
    { id: "search",   name: "Find people", draw: drawSearchApp },                      // search.js
  ] },
  // Real friends (online play): kept apart from the made-up neighbors (porch.js, 2026-12-12)
  // 2026-12-18: "My street" first. Make, join, invite, rename, the street's scores: all here
  // (it was in the ☁️ panel at the top, which friends didn't find).
  { id: "porch",    name: "Porch",    icon: "🏮", tabs: [
    { id: "street",  name: "🏘️ My street", draw: () => drawMyStreet() },              // my-street.js (friends are in the Friends app)
    { id: "needs",   name: "💌 Needs",   draw: () => drawPorchNeeds(),
      badge: () => redBadge(porchNeeds()) },
  ] },
  { id: "messages", name: "Messages", icon: "✉️", tabs: [
    { id: "Inbox",    name: "Inbox",    draw: () => drawMessagesApp("Inbox"),          // messages.js
      badge: () => redBadge(unreadIn("Inbox")) },
    { id: "Requests", name: "Requests", draw: () => drawMessagesApp("Requests"),
      badge: () => quietCount(unreadIn("Requests")) },                                // grey: never pushy
    { id: "chat",     name: "Chat",     draw: drawChatApp },                           // chat.js
  ] },
  // The Street app (decided 2026-12-12: was "City"; the id stays "city" so old saves match, and
  // the phone stays on one page). Street projects first; the city's tabs open later.
  { id: "city",     name: "Street",   icon: "🌳", pixelIcon: "street", unlock: "street", tabs: [
    { id: "park",      name: "🏗️ Projects", draw: drawStreetTab },                     // street.js: street projects
    { id: "plaque",    name: "🏆 Plaque", draw: drawPlaqueTab },
    { id: "city",      name: "City",      draw: drawCityApp, unlock: "city" },         // city.js
    { id: "elections", name: "Elections", draw: drawElectionsApp, unlock: "elections",
      hidden: () => !RULES.elections.open },                                           // election.js (resting: too few players)
  ] },
  { id: "ranking",  name: "Ranking",  icon: "🏆", draw: () => drawRankingApp(), unlock: "quests" },   // ranking.js: the top 10s (opens with Quests, level 2)
  { id: "collection", name: "Collection", icon: "📖", unlock: "collection", tabs: [    // collection.js: everything you collected
    { id: "room",  name: "🛋️ Room",  draw: drawCollectionRoom },
    { id: "yard",  name: "🌳 Yard",  draw: drawCollectionYard },
    { id: "pets",  name: "🐾 Pets",  draw: drawCollectionPets },
    { id: "finds", name: "✨ Finds", draw: drawCollectionFinds } ] },
  // "Me": your looks and your profile in one app (2026-12-12, so the Porch app fits on one page).
  // The id stays "looks" so the tutorial's arrow and old saves still find it.
  { id: "looks",    name: "Me",       icon: "👤", pixelIcon: "profile", tabs: [
    { id: "looks",   name: "👕 Looks",   draw: drawAppearanceApp },     // appearance.js
    { id: "profile", name: "👤 Profile", draw: drawProfileApp },
  ] },
  { id: "feedback", name: "Feedback", icon: "💌", draw: () => drawFeedbackApp() },   // feedback.js: ideas and problems, to the owner
];

// The tab open in each app with tabs, e.g. { city: "ranking" }.
// Remembered while you play: an app opens on the tab you used last.
const appTabs = {};

// The open tab of an app (the first one if none yet)
// (a locked tab can't be open: then the first open one)
function currentTab(app) {
  const open = app.tabs.filter((t) => isUnlocked(t.unlock) && !(t.hidden && t.hidden()));   // unlocks.js; hidden = not now
  const tab = open.find((t) => t.id === appTabs[app.id]) || open[0];
  appTabs[app.id] = tab.id;
  return tab;
}

// The row of tab buttons under the app's top bar
function drawAppTabs(app, open) {
  // A locked tab shows a lock (clicking it says the level). A new one says NEW.
  const buttons = app.tabs.filter((tab) => !(tab.hidden && tab.hidden())).map((tab) => isUnlocked(tab.unlock) ? `
    <button class="look-tab ${tab === open ? "chosen" : ""}" data-app-tab="${tab.id}">
      ${tab.name}${tab.badge ? tab.badge() : ""}${tab.unlock && isNewUnlock(tab.unlock) ? ` <span class="new-tag">NEW</span>` : ""}
    </button>` : `
    <button class="look-tab locked" data-locked="${tab.unlock}" title="${lockedText(tab.unlock)}">🔒 ${tab.name}</button>`).join("");
  return `<div class="look-tabs app-tabs">${buttons}</div>`;
}

// Opens an app on one of its tabs, e.g. openAppTab("friends", "search").
// section: a page inside it (like "player:n3"), or null for the tab's first page.
function openAppTab(appId, tabId, section = null) {
  const app = PHONE_APPS.find((a) => a.id === appId);
  const tab = app && app.tabs && app.tabs.find((t) => t.id === tabId);
  if (!isUnlocked(app.unlock) || (tab && !isUnlocked(tab.unlock))) {   // unlocks.js: not open yet
    return showLocked((isUnlocked(app.unlock) ? tab.unlock : app.unlock));
  }
  if (document.getElementById("phone").hidden) togglePhone();
  appTabs[appId] = tabId;
  appSection = section;
  openApp(appId);
}

// Small numbers for the tabs
const redBadge = (n) => (n ? ` <span class="badge">${n}</span>` : "");
const quietCount = (n) => (n ? ` <span class="quiet-count">${n}</span>` : "");

// Which app is open right now (null = home screen)
let openAppId = null;
let lastPhonePage = "";   // the page drawn last (for the NEW tags, unlocks.js)


// The SECTION open in the Craft or Market app
// (null = show the list of sections). Long lists stay easy to browse.
let appSection = null;

// ---------------------------------------------------------
// Opening, closing, navigating
// ---------------------------------------------------------

// Connects the phone's buttons. main.js calls this once.
function setupPhone() {
  setupPhonePress();
  document.getElementById("phone-button").addEventListener("click", togglePhone);
  document.getElementById("phone-close").addEventListener("click", togglePhone);
  document.getElementById("phone-home").addEventListener("click", showHomeScreen);

  // ONE click listener for everything inside the screen (event delegation).
  // The screen's content is replaced often, but this listener stays.
  // closest() finds the button even if you click the emoji inside it.
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    if (phoneHomeClick(event)) return;   // phone-home.js: page arrows, and edit mode (no app opens)
    if (levelsClick(event)) return;      // levels-page.js: the level bar opens the Levels page
    const appButton = event.target.closest("[data-app]");
    const backButton = event.target.closest("[data-back]");
    const craftButton = event.target.closest("[data-craft]");
    const lookButton = event.target.closest("[data-look]");
    const decorButton = event.target.closest("[data-decor]");
    const sceneButton = event.target.closest("[data-scene]");
    const renameButton = event.target.closest("[data-rename]");

    if (renameButton) renameFromProfile();
    if (event.target.closest("[data-save-bio]")) saveBioFromProfile();
    electionClick(event);                                                   // election.js
    appearanceClick(event);                                                 // appearance.js: arrows and tabs
    chatPhoneClick(event);                                                  // chat.js
    messagesClick(event);                                                   // messages.js
    friendsClick(event);                                                    // friends.js
    if (openAppId === "friends") realFriendsClick(event);                   // real-friends.js: real players in Find people
    petsClick(event);                                                       // pets.js
    homeClick(event);                                                       // home.js
    houseClick(event);                                                      // house.js: build rooms
    collectionClick(event);                                                 // collection.js: claim rewards
    eventsClick(event);                                                     // seasons.js: gift, goals, limited items
    questsClick(event);                                                     // quests.js
    if (openAppId === "porch") porchClick(event);                           // porch.js: real friends
    if (openAppId === "feedback") feedbackClick(event);                     // feedback.js
    notificationsClick(event);                                              // notifications.js
    marketClick(event);                                                     // market.js: the shop
    const medicineButton = event.target.closest("[data-medicine]");
    if (medicineButton) {
      buyMedicine(medicineButton.dataset.medicine);                         // market.js
      refreshPhone();
    }
    const profileButton = event.target.closest("[data-profile]");
    if (profileButton) openPlayerProfile(profileButton.dataset.profile);    // chat.js: Friends > Find people shows it
    const lockedButton = event.target.closest("[data-locked]");
    if (lockedButton) showLocked((lockedButton.dataset.locked));   // unlocks.js
    const tabButton = event.target.closest("[data-app-tab]");
    if (tabButton && openAppId) {
      appTabs[openAppId] = tabButton.dataset.appTab;   // currentTab() checks it's a real tab
      appSection = null;                               // each tab starts on its first page
      refreshPhone();
    }
    if (event.target.closest("[data-search]")) runSearch();                 // search.js
    const visitButton = event.target.closest("[data-visit-nh]");
    if (visitButton) visitFromSearch(visitButton.dataset.visitNh, visitButton.dataset.visitHouse);
    const sectionButton = event.target.closest("[data-section]");
    const buyButton = event.target.closest("[data-buy]");
    const sellButton = event.target.closest("[data-sell]");

    if (sectionButton) {
      appSection = sectionButton.dataset.section;  // open this section
      refreshPhone();
    }
    const filterChip = event.target.closest("[data-craft-filter]");
    if (filterChip && Object.hasOwn(CRAFT_FILTERS, filterChip.dataset.craftFilter)) {
      craftFilter = filterChip.dataset.craftFilter;   // only real filters
      refreshPhone();
    }
    if (buyButton) {
      buyResource(buyButton.dataset.buy);          // market.js
      refreshPhone();
    }
    if (sellButton) {
      sellResource(sellButton.dataset.sell);
      refreshPhone();
    }

    if (decorButton) {
      buyDecoration(decorButton.dataset.decor);   // yard.js
      refreshPhone();
    }
    if (sceneButton) {
      enterScene(sceneButton.dataset.scene);      // scenes.js
      refreshPhone();
    }

    if (lookButton) {
      setLook(lookButton.dataset.look, lookButton.dataset.value);   // appearance.js
      refreshPhone();
    }

    if (craftButton) {
      startCraft(craftButton.dataset.craft);
      refreshPhone();
    }

    if (appButton) {
      devLog("Phone: opened " + appButton.dataset.app);
      appSection = null;
      const app = PHONE_APPS.find((a) => a.id === appButton.dataset.app);
      const waiting = app && app.openOn ? app.openOn() : null;   // a reward waiting in one of its tabs?
      if (waiting) appTabs[app.id] = waiting;
      openApp(appButton.dataset.app);
    }
    if (backButton) goBack();
  });

  // Enter in the name box = the Save button
  document.getElementById("phone-screen").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.id === "name-input") renameFromProfile();
    if (event.key === "Enter" && event.target.id === "search-input") runSearch();
    if (event.key === "Enter" && event.target.id === "chat-input-phone") sendChatFromPhone();      // chat.js
    if (event.key === "Enter" && event.target.id === "dm-input") sendMessageFromPhone(appSection.slice(3));   // messages.js
  });

  // The Escape key closes the phone too
  document.addEventListener("keydown", (event) => {
    const phone = document.getElementById("phone");
    if (event.key === "Escape" && !phone.hidden) togglePhone();
  });
}

// Opens the phone if it's closed, closes it if it's open.
function togglePhone() {
  const phone = document.getElementById("phone");
  phone.hidden = !phone.hidden;
  playSound(phone.hidden ? "close" : "open");   // sound.js
  if (!phone.hidden) { showHomeScreen(); track("phone:open"); }   // always open on the home screen; metrics.js
  else {
    stopArrangingApps();                 // phone-home.js: closing ends edit mode
    flushSeen();                         // unlocks.js: the NEW things you looked at are seen
    lastPhonePage = "";
  }
}

// The home screen: a grid with one button per app.
function showHomeScreen() {
  openAppId = null;
  flushSeen();            // unlocks.js: back home, the NEW things you looked at are seen
  lastPhonePage = "";
  updatePhoneClock();

  document.getElementById("phone-screen").dataset.lastHtml = "";   // forget the last app screen
  drawAppPages();   // phone-home.js: the apps in YOUR order, one page at a time (and the badges)
}

// Shows one app's screen.
function openApp(appId) {
  const app = PHONE_APPS.find((a) => a.id === appId);
  if (!app || !isUnlocked(app.unlock)) return showHomeScreen();   // unlocks.js: not open yet
  if (openAppId !== appId) track("app:" + appId);   // metrics.js (openApp also redraws the open app)
  openAppId = appId;
  stopArrangingApps();   // phone-home.js: the edit buttons only show on the home screen
  updatePhoneClock();

  // An app with tabs: the tabs (not on an inner page, which has its back button) + the open tab.
  // Otherwise the app's draw function, or "coming soon".
  const tab = app.tabs ? currentTab(app) : null;
  // Another page than last time? The NEW things you saw there are seen now (unlocks.js)
  const page = [appId, tab && tab.id, appSection, lookTab, lookPart[lookTab]].join("|");
  if (page !== lastPhonePage) flushSeen();
  lastPhonePage = page;
  markUnlockSeen(app.unlock);              // unlocks.js: you tried it, no more "NEW"
  if (tab) markUnlockSeen(tab.unlock);
  if (appId === "myhome" && appSection === "House") markUnlockSeen("house");   // (not a tab of PHONE_APPS)
  const content = tab ? (onInnerPage() ? "" : drawAppTabs(app, tab)) + tab.draw() : app.draw ? app.draw() : `
    <p class="coming-soon">
      Coming soon!<br>
      <small>Roadmap step ${app.comingInStep}</small>
    </p>`;

  // The top bar: a back button and the app's name. It stays at the top
  // even when you scroll down (position: sticky in style.css).
  const html = `
    <div class="app-bar">
      ${drawBackButton(app)}
      <h2 class="app-title">${pixelIcon(app.pixelIcon || app.id)} ${app.name}</h2>
    </div>
    ${content}`;

  // Only replace the screen if something changed. Replacing it destroys
  // the buttons, so a click at that exact moment would get lost.
  const screen = document.getElementById("phone-screen");
  // Typing in a box (your name, a message)? Don't redraw, or what you typed would vanish
  const typing = document.activeElement;
  if (typing && screen.contains(typing) && (typing.tagName === "INPUT" || typing.tagName === "TEXTAREA")) return;
  // A finger (or the mouse) is pressing something on the screen: wait. Bug (friends' feedback
  // 2026-12-18, "tapping the level sometimes doesn't work"): the open app redraws every second
  // (main.js), and a tap that started on the old button and ended on the new one was lost.
  if (phonePressing) { phoneRedrawWaiting = true; return; }
  if (screen.dataset.lastHtml !== html) {
    screen.innerHTML = html;
    screen.dataset.lastHtml = html;
    keepThumbsMoving(screen);   // cozy-life.js
  }
}

// The finger on the phone's screen (see above). After it lifts, the click runs first, then
// the redraw that waited.
let phonePressing = false, phoneRedrawWaiting = false;
function setupPhonePress() {
  const screen = document.getElementById("phone-screen");
  screen.addEventListener("pointerdown", () => { phonePressing = true; });
  screen.addEventListener("click", () => { phonePressing = false; }, true);   // the tap itself may redraw right away
  const lift = () => {
    if (!phonePressing) return;
    setTimeout(() => {                                   // after the click
      phonePressing = false;
      if (phoneRedrawWaiting) { phoneRedrawWaiting = false; refreshPhone(); }
    }, 60);
  };
  for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, lift);
  window.addEventListener("blur", lift);
}

// Is the app showing a page INSIDE it (a section, a trait)?
function onInnerPage() {
  return appSection !== null;
}

// The back button: an arrow plus the icon of WHERE it takes you.
//   inside a section -> the app's icon (back to the app's first page)
//   on the first page -> the menu icon (back to the home screen)
function drawBackButton(app) {
  const where = onInnerPage() ? app.name : "menu";
  const icon = onInnerPage() ? app.id : "home";
  return `
    <button class="round-back" data-back title="Back to ${where}">
      ${pixelIcon("arrow")}${pixelIcon(icon)}
    </button>`;
}

// One step back: from a section to the app's first page,
// or from the app's first page to the home screen.
function goBack() {
  if (onInnerPage()) {
    appSection = null;
    refreshPhone();
  } else {
    showHomeScreen();
  }
}

// Draws the open app again, so numbers and timers stay up to date.
// main.js calls this every second.
function refreshPhone() {
  const phoneIsOpen = !document.getElementById("phone").hidden;
  if (phoneIsOpen && openAppId) openApp(openAppId);
}

// Shows the GAME time at the top of the phone (game-clock.js), like the HUD clock
function updatePhoneClock() {
  document.getElementById("phone-clock").textContent = "Day " + gameDayNumber() + " · " + gameClockText();
}

// ---------------------------------------------------------
// Apps
// ---------------------------------------------------------

// Pieces shared by several apps ------------------------------

// The NAME next to a material's icon (playtest 2026-12-12: "I had to guess wool, pearls and parts").
// Gold's coin needs no word. Used everywhere things are listed with amounts.
function thingLabel(thing) {
  return thing === "gold" ? "" : ` <span class="cost-name">${thingName(thing)}</span>`;   // blueprints.js
}

// A cost as icons, numbers and names, e.g. { wood: 30, gold: 10 } -> [wood] 30 wood [coin] 10
function costHtml(cost) {
  const parts = [];
  for (const thing in cost) {
    const name = thing === "gold" ? "gold" : thingName(thing);   // blueprints.js: "oak" -> "oak planks"
    parts.push(`<span class="cost" title="${cost[thing]} ${name}">${pixelIcon(thing)}${cost[thing]}${thingLabel(thing)}</span>`);
  }
  return parts.join(" ");
}

// Why the price isn't the normal one (crafting.js): your trait saves materials, or you own copies
function costNote(id, baseCost) {
  const notes = [];
  const level = RULES.crafting.recipes[id] ? recipeTraitLevel(id) : 0;
  const save = Math.round(Math.min(RULES.crafting.traitBonus.maxSave, level * RULES.crafting.traitBonus.savePerLevel) * 100);
  if (save > 0 && Object.keys(baseCost).some((t) => Object.hasOwn(RULES.market.prices, t))) notes.push("your level saves " + save + "%");
  const copies = ownedCount(id);
  if (isProducer(id) && copies > 0) notes.push("+" + Math.round(copies * RULES.crafting.copyCost * 100) + "%: you own " + copies);
  return notes.length ? ` <span class="cost-note">(${notes.join(", ")})</span>` : "";
}

// One button in a list of sections: a picture, the name, a small note.
function sectionButton(name, picture, note) {
  return `
    <button class="trait-row section-row" data-section="${name}">
      ${picture} <span class="section-info"><span>${name}</span> <span class="small">${note}</span></span>
    </button>`;
}

// The running timer: a progress bar and the time left.
function drawTimer() {
  return `
    <div class="progress"><div style="width: ${activityProgress()}%"></div></div>
    <p class="time-left">⏳ ${formatTime(secondsLeft())} left</p>`;
}

// The timer + the 👆 button, for the places where you wait (speedup.js)
function drawTimerAndSpeed() {
  return drawTimer() + speedButtonHtml();
}

// What the character is doing, for the "busy" screens
const BUSY_TEXT = {
  work: "working",
  study: "studying",
  gather: "out in the city",
  craft: "crafting",
  help: "helping a neighbor",
  street: "building for the street",
};

// Shown when the character is busy with a DIFFERENT activity.
function drawBusy() {
  return `
    <p class="coming-soon">
      Busy ${BUSY_TEXT[state.activity.type] || "with something"}.<br>
      <small>${formatTime(secondsLeft())} left</small><br>
      <small>You do one thing at a time: a trip, work, study, crafting or a job each take your time.
        Your home, pets and neighbors keep going meanwhile.</small>
    </p>`;
}

// All traits with their level, grouped. If "clickable" is true,
// each trait is a button (Study, on the computer). Otherwise just text (Profile).
// If "skipGathering" is true, gathering traits are left out
// (you can't study them: they're trained by going outside).
function drawTraitList(clickable, skipGathering) {
  let html = "";
  let currentGroup = "";

  for (const trait of openTraits()) {
    if (skipGathering && isGatheringTrait(trait.id)) continue;   // jump to the next trait

    // A title each time a new group starts
    if (trait.group !== currentGroup) {
      currentGroup = trait.group;
      html += `<h3>${currentGroup}</h3>`;
    }
    const level = getLevel(state.traits[trait.id]);
    const tag = clickable ? "button" : "div";
    const data = clickable ? `data-trait="${trait.id}"` : "";
    html += `
      <${tag} class="trait-row" ${data}>
        <span>${trait.icon} ${trait.name}</span> <b>Lv ${level}</b>
      </${tag}>`;
  }
  return html;
}

// With 100+ furniture, a section can be long on a small phone. These chips show only
// some of it (2026-12-12). The filter stays while you play (not saved).
const CRAFT_FILTERS = {
  all:   { name: "All",      keep: () => true },
  ready: { name: "✅ Can craft", keep: (id) => whyCantCraft(id) === "" },   // you can craft it now
  new:   { name: "✨ Don't own", keep: (id) => ownedCount(id) === 0 },   // you have none, in any room (crafting.js)
};
let craftFilter = "all";

// CRAFT, Room tab: first the sections (Beds & seats, Kitchen...),
// then the recipes of the section you picked.
function drawCraftApp() {
  // Crafting right now: show the progress
  if (state.activity && state.activity.type === "craft") {
    const recipe = RULES.crafting.recipes[state.activity.recipe];
    return `<p>Building a ${recipe.name}...</p>${furnitureThumb(state.activity.recipe)}${drawTimerAndSpeed()}`;
  }

  // The "Find a helper" form for one recipe (hire.js)
  if (appSection && appSection.startsWith("hire:")) return drawHireForm(appSection.slice(5));

  const recipes = RULES.crafting.recipes;
  // (the Farmhouse furniture needs crops: it shows when your back garden is open)
  const inSection = (section) => Object.keys(recipes).filter((id) => recipes[id].section === section && (!recipes[id].harvest || isUnlocked("garden")));
  const blueprints = blueprintCount();   // blueprints.js
  const roomCount = `<p class="small">Furniture in this room (${RULES.house.rooms[currentRoomId].name}): ${homeRoom().objects.length} / ${RULES.room.maxFurniture}
    · ${pixelIcon("blueprint")} Blueprints: ${blueprints.found} / ${blueprints.total}</p>
    ${roomIsFull() ? `<p class="small">This room is full. Store something first, or go to another room.</p>` : ""}
    <p class="small">Furniture helps your whole home, whatever room it's in.</p>`;

  // The filter chips (players' feedback 2026-12-15: also on the list of sections, so you can
  // look for "what don't I own?" everywhere at once). Ana needs to point at things: no filter then.
  if (tutorialStep()) craftFilter = "all";
  const chips = `<div class="look-chips">` + Object.entries(CRAFT_FILTERS).map(([id, f]) =>
    `<button class="look-chip ${id === craftFilter ? "chosen" : ""}" data-craft-filter="${id}">${f.name}</button>`).join("") + `</div>`;
  const filtered = (section) => inSection(section).filter((id) => CRAFT_FILTERS[craftFilter].keep(id));

  // 1. No section picked: the list of sections
  if (!appSection || !RULES.crafting.sections.includes(appSection)) {
    let html = drawHireStatus() + roomCount + chips;   // hire.js: your job post, if you have one
    const sections = RULES.crafting.sections.filter((section) => filtered(section).length);
    if (!sections.length) html += `<p class="small">Nothing here with this filter. Try "All".</p>`;
    for (const section of sections) {
      const ids = filtered(section);
      const ready = ids.filter((id) => whyCantCraft(id) === "").length;   // how many you could make now
      const fresh = ids.some((id) => isNewLook("recipe:" + id)) ? ` <span class="new-tag">NEW</span>` : "";   // unlocks.js
      html += sectionButton(section, furnitureThumb(ids[0]), ids.length + " items" + (ready ? ` · <b>✅ ${ready}</b>` : "") + fresh);
    }
    return html;
  }

  // 2. One section: the filter chips, then its recipes
  const shown = filtered(appSection);
  let html = `<h3>${appSection}</h3>${drawHireStatus()}${roomCount}${beginnerSpeedTag()}${chips}`;
  if (!shown.length) html += `<p class="small">Nothing here with this filter. Try "All".</p>`;
  // You saw the new furniture of this section: no more "NEW" next time (unlocks.js)
  shown.forEach((id) => seeLater("recipe:" + id));
  for (const id of shown) {
    const recipe = recipes[id];
    const level = recipe.trait ? ` · ${getTrait(recipe.trait).icon} Lv ${recipe.level}` : "";
    const owned = ownedCount(id);      // crafting.js: the whole house and the storage, not only this room
    const reason = whyCantCraft(id);   // "" when you can craft it
    html += `
      <div class="recipe" data-recipe="${id}">
        <div class="recipe-top">
          ${furnitureThumb(id)}
          <div class="recipe-name">
            <b>${recipe.name}${isNewLook("recipe:" + id) ? ` <span class="new-tag">NEW</span>` : ""}</b>
            <span class="small">⏱ ${formatTime(Math.round(activitySeconds(craftHours(id))))}${level}${owned ? " · Owned " + owned : ""}</span>
          </div>
        </div>
        ${homeInfoLine(id)}
        ${blueprintLine(id)}
        <div class="small">${costHtml(craftCost(id))}${costNote(id, recipe.cost)}</div>
        <button class="craft-button" data-craft="${id}" ${reason ? "disabled" : ""}>
          ${reason || "Craft"}
        </button>
        ${reason ? missingHelpHtml(id) : ""}
        ${hireButtonHtml(id)}
      </div>`;
  }
  return html;
}

// PROFILE: everything the game tracks about you.
// It grows as the game grows (traits, health, house...).
function drawProfileApp() {
  if (appSection === "levels") return drawLevelsPage();   // levels-page.js
  const best = bestTrait();
  const house = findHouse("me");

  return `
    <div class="name-row">
      <input id="name-input" maxlength="${RULES.playerName.maxLength}" value="${escapeHtml(state.name)}"
        aria-label="Your name" autocomplete="off">
      <button class="craft-button" data-rename>Save</button>
    </div>
    <p class="small">Your name shows over your house in the neighborhood.</p>
    ${drawLevelBar()}
    ${profileCard(getCharacterPicture("down", "stand", false), `
      <li><span>${pixelIcon("profession")} Profession</span> <b>${myJobName()}</b></li>
      <li><span>⭐ Specialty</span> <b>${best ? best.icon + " " + best.name : "None yet"}</b></li>
      <li><span>${getHealth().icon} Health</span> <b>${getHealth().name}</b></li>
      <li><span>${pixelIcon("gold")} Gold</span> <b>${state.gold}</b></li>
      <li><span>${pixelIcon("profile")} Player id</span> <b>#${state.playerId}</b></li>
      <li class="profile-group">🏠 My home</li>
      <li><span>${pixelIcon("myhome")} House</span> <b>${houseLevelName(houseLevel())} · ${homeReport().comfort} comfort</b></li>
      <li><span>${pixelIcon("collection")} Collection</span> <b>${collectionProgress().found} / ${collectionProgress().total}${state.collection.claimed.includes("100") ? " · 🏆 " + RULES.collection.title : ""}</b></li>
      <li><span>${pixelIcon("visits")} Visits</span> <b>${house.visits}</b></li>
      <li><span>${pixelIcon("like")} Likes</span> <b>${house.likes}</b></li>
      <li class="profile-group">🏘️ My street</li>
      <li><span>${pixelIcon("heart")} Hearts</span> <b>${state.friendship} · #${myFriendRank()}</b></li>
      <li><span>${pixelIcon("profile")} Friends</span> <b>${state.friends.length}</b></li>
      <li><span>🔧 Neighbors helped</span> <b>${state.help.helped}</b></li>`)}
    <p class="small">Effects: ${healthEffectsText(state.health.status)}</p>
    <h3>Login history</h3>
    <p class="small">Other players can see your last login.</p>
    <ul class="profile-list login-log">${state.loginLog
      .map((time, i) => `<li><span>${new Date(time).toLocaleString()}</span> <b>${i === 0 ? "now" : timeAgo(time)}</b></li>`)
      .join("")}</ul>
    ${drawTraitList(false)}
    <h3>About me</h3>
    <textarea id="bio-input" maxlength="${RULES.bio.maxLength}" rows="4"
      placeholder="Tell other players about you (up to ${RULES.bio.maxLength} characters)">${escapeHtml(state.bio)}</textarea>
    <button class="craft-button" data-save-bio>Save</button>
    <p class="small">Anyone who finds you (Friends > Find people) can read this.</p>
    <h3>Language</h3>
    ${languagePickerHtml()}
    <p class="small game-version">Version <b data-no-translate>${typeof GAME_VERSION === "string" ? GAME_VERSION : "?"}</b></p>
    ${problems.length ? `<p class="small">Something didn't start well. Please send us a picture of this:</p><p class="small" data-no-translate>${problems.map(escapeHtml).join("<br>")}</p>` : ""}`;   // index.html, main.js
}

// A profile's top part: the character on the left, facts on the right.
// rows = <li> lines. Used by your Profile and by other players' profiles (search.js).
function profileCard(portrait, rows) {
  return `
    <div class="profile-card">
      <img class="profile-portrait" src="${portrait}" alt="">
      <ul class="profile-list">${rows}</ul>
    </div>`;
}

// Saves the "About me" text (state.js-style check: text only, limited length)
function saveBioFromProfile() {
  const box = document.getElementById("bio-input");
  if (!box) return;
  // No invisible control characters (new lines are OK), at most 256 characters
  state.bio = box.value.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, RULES.bio.maxLength);
  saveState();
  showMessage("About me saved!");
  box.blur();                      // stop typing, so the phone can redraw
  refreshPhone();
}

// Saves the name typed in the Profile app (state.js checks it).
function renameFromProfile() {
  const input = document.getElementById("name-input");
  if (!input) return;
  const problem = setPlayerName(input.value);
  showMessage(problem ? "Name not saved: " + problem : "Hi, " + state.name + "!");
  input.blur();                    // stop typing, so the phone can redraw
  refreshPhone();
  refreshNeighborhoodLabels();     // neighborhood.js: the new name over your house
  updateHud();                     // and in the top bar
}

// Makes text safe to put inside HTML: < > & " ' become harmless codes.
// Use it for ANY text a player typed, even after checking it.
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
}

// Your best trait (the one with the most XP), or null if you have no XP yet.
// It's your "specialty": a freelancer who loves Carpentry, for example.
function bestTrait() {
  let best = null;
  for (const trait of openTraits()) {
    if (state.traits[trait.id] > 0 && (!best || state.traits[trait.id] > state.traits[best.id])) best = trait;
  }
  return best;
}
