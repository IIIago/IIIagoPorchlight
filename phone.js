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
//   every day | earn and make | home and shopping | friends | then the city and the rest.
// If you change this order, raise PHONE_LAYOUT_VERSION in phone-home.js.
const PHONE_APPS = [
  { id: "myhome",   name: "My Home",  icon: "🏠", draw: drawHomeApp },   // the heart of the game
  { id: "quests",   name: "Quests",   icon: "📋", draw: drawQuestsApp },   // the daily board
  { id: "notifications", name: "Notifications", icon: "🔔", draw: drawNotificationsApp },   // last 50 events
  { id: "work",     name: "Work",     icon: "💼", draw: drawWorkApp },
  { id: "study",    name: "Study",    icon: "📚", draw: drawStudyApp },
  { id: "craft",    name: "Craft",    icon: "🔨", draw: drawCraftApp },
  { id: "garden",   name: "Garden",   icon: "🌷", draw: drawGardenApp },
  { id: "market",   name: "Market",   icon: "🛒", draw: drawMarketApp },
  { id: "pets",     name: "Pets",     icon: "🐾", draw: drawPetsApp },
  // Apps with TABS: several small apps in one (decided 2026-12-11, fewer icons)
  { id: "friends",  name: "Friends",  icon: "👥", tabs: [
    { id: "list",     name: "Friends",     draw: drawFriendList },                     // friends.js
    { id: "requests", name: "Requests",    draw: drawFriendRequests, badge: () => redBadge(pendingRequests()) },
    { id: "search",   name: "Find people", draw: drawSearchApp },                      // search.js
  ] },
  { id: "messages", name: "Messages", icon: "✉️", tabs: [
    { id: "Inbox",    name: "Inbox",    draw: () => drawMessagesApp("Inbox"),          // messages.js
      badge: () => redBadge(unreadIn("Inbox")) },
    { id: "Requests", name: "Requests", draw: () => drawMessagesApp("Requests"),
      badge: () => quietCount(unreadIn("Requests")) },                                // grey: never pushy
    { id: "chat",     name: "Chat",     draw: drawChatApp },                           // chat.js
  ] },
  { id: "city",     name: "City",     icon: "🏙️", tabs: [
    { id: "city",      name: "City",      draw: drawCityApp },                         // city.js
    { id: "elections", name: "Elections", draw: drawElectionsApp },                    // election.js
    { id: "ranking",   name: "Ranking",   draw: drawRankingApp },                      // ranking.js
  ] },
  { id: "looks",    name: "Appearance", icon: "👕", draw: drawAppearanceApp },
  { id: "profile",  name: "Profile",  icon: "👤", draw: drawProfileApp },
];

// The tab open in each app with tabs, e.g. { city: "ranking" }.
// Remembered while you play: an app opens on the tab you used last.
const appTabs = {};

// The open tab of an app (the first one if none yet)
function currentTab(app) {
  const tab = app.tabs.find((t) => t.id === appTabs[app.id]) || app.tabs[0];
  appTabs[app.id] = tab.id;
  return tab;
}

// The row of tab buttons under the app's top bar
function drawAppTabs(app, open) {
  const buttons = app.tabs.map((tab) => `
    <button class="look-tab ${tab === open ? "chosen" : ""}" data-app-tab="${tab.id}">
      ${tab.name}${tab.badge ? tab.badge() : ""}
    </button>`).join("");
  return `<div class="look-tabs app-tabs">${buttons}</div>`;
}

// Opens an app on one of its tabs, e.g. openAppTab("friends", "search").
// section: a page inside it (like "player:n3"), or null for the tab's first page.
function openAppTab(appId, tabId, section = null) {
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

// The trait picked in the Study app (null = show the list of traits)
let studyTraitId = null;

// The SECTION open in the Craft, Garden or Market app
// (null = show the list of sections). Long lists stay easy to browse.
let appSection = null;

// ---------------------------------------------------------
// Opening, closing, navigating
// ---------------------------------------------------------

// Connects the phone's buttons. main.js calls this once.
function setupPhone() {
  document.getElementById("phone-button").addEventListener("click", togglePhone);
  document.getElementById("phone-close").addEventListener("click", togglePhone);
  document.getElementById("phone-home").addEventListener("click", showHomeScreen);

  // ONE click listener for everything inside the screen (event delegation).
  // The screen's content is replaced often, but this listener stays.
  // closest() finds the button even if you click the emoji inside it.
  document.getElementById("phone-screen").addEventListener("click", (event) => {
    if (phoneHomeClick(event)) return;   // phone-home.js: page arrows, and edit mode (no app opens)
    const appButton = event.target.closest("[data-app]");
    const shiftButton = event.target.closest("[data-shift]");
    const traitButton = event.target.closest("[data-trait]");
    const studyButton = event.target.closest("[data-study]");
    const backButton = event.target.closest("[data-back]");
    const craftButton = event.target.closest("[data-craft]");
    const lookButton = event.target.closest("[data-look]");
    const decorButton = event.target.closest("[data-decor]");
    const sceneButton = event.target.closest("[data-scene]");
    const renameButton = event.target.closest("[data-rename]");
    const donateButton = event.target.closest("[data-donate]");

    if (donateButton) {
      donate(donateButton.dataset.donate, Number(donateButton.dataset.amount));   // city.js
      refreshPhone();
    }

    if (renameButton) renameFromProfile();
    if (event.target.closest("[data-save-bio]")) saveBioFromProfile();
    electionClick(event);                                                   // election.js
    appearanceClick(event);                                                 // appearance.js: arrows and tabs
    chatPhoneClick(event);                                                  // chat.js
    messagesClick(event);                                                   // messages.js
    friendsClick(event);                                                    // friends.js
    petsClick(event);                                                       // pets.js
    homeClick(event);                                                       // home.js
    questsClick(event);                                                     // quests.js
    notificationsClick(event);                                              // notifications.js
    const medicineButton = event.target.closest("[data-medicine]");
    if (medicineButton) {
      buyMedicine(medicineButton.dataset.medicine);                         // market.js
      refreshPhone();
    }
    const profileButton = event.target.closest("[data-profile]");
    if (profileButton) openPlayerProfile(profileButton.dataset.profile);    // chat.js: Friends > Find people shows it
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
      studyTraitId = null;                         // every app starts on its first page
      appSection = null;
      openApp(appButton.dataset.app);
    }
    if (shiftButton) {
      startWork(Number(shiftButton.dataset.shift));
      refreshPhone();
    }
    if (traitButton) {
      studyTraitId = traitButton.dataset.trait;   // open this trait's page
      refreshPhone();
    }
    if (studyButton) {
      startStudy(studyTraitId, Number(studyButton.dataset.study));
      refreshPhone();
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
  if (!phone.hidden) showHomeScreen();   // always open on the home screen
  else stopArrangingApps();              // phone-home.js: closing ends edit mode
}

// The home screen: a grid with one button per app.
function showHomeScreen() {
  openAppId = null;
  updatePhoneClock();

  document.getElementById("phone-screen").dataset.lastHtml = "";   // forget the last app screen
  drawAppPages();   // phone-home.js: the apps in YOUR order, one page at a time (and the badges)
}

// Shows one app's screen.
function openApp(appId) {
  const app = PHONE_APPS.find((a) => a.id === appId);
  openAppId = appId;
  stopArrangingApps();   // phone-home.js: the edit buttons only show on the home screen
  updatePhoneClock();

  // An app with tabs: the tabs (not on an inner page, which has its back button) + the open tab.
  // Otherwise the app's draw function, or "coming soon".
  const tab = app.tabs ? currentTab(app) : null;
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
      <h2 class="app-title">${pixelIcon(app.id)} ${app.name}</h2>
    </div>
    ${content}`;

  // Only replace the screen if something changed. Replacing it destroys
  // the buttons, so a click at that exact moment would get lost.
  const screen = document.getElementById("phone-screen");
  // Typing in a box (your name, a message)? Don't redraw, or what you typed would vanish
  const typing = document.activeElement;
  if (typing && screen.contains(typing) && (typing.tagName === "INPUT" || typing.tagName === "TEXTAREA")) return;
  if (screen.dataset.lastHtml !== html) {
    screen.innerHTML = html;
    screen.dataset.lastHtml = html;
  }
}

// Is the app showing a page INSIDE it (a section, a trait)?
function onInnerPage() {
  return appSection !== null || studyTraitId !== null;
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
    studyTraitId = null;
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

// Shows the real time at the top of the phone, like a real phone.
function updatePhoneClock() {
  const now = new Date();
  document.getElementById("phone-clock").textContent =
    now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ---------------------------------------------------------
// Apps
// ---------------------------------------------------------

// Pieces shared by several apps ------------------------------

// A cost as icons and numbers, e.g. { wood: 30, gold: 10 } -> [wood] 30 [coin] 10
function costHtml(cost) {
  const parts = [];
  for (const thing in cost) {
    parts.push(`<span class="cost" title="${thing}">${pixelIcon(thing)}${cost[thing]}</span>`);
  }
  return parts.join(" ");
}

// One button in a list of sections: a picture, the name, a small note.
function sectionButton(name, picture, note) {
  return `
    <button class="trait-row section-row" data-section="${name}">
      <span>${picture} ${name}</span> <span class="small">${note}</span>
    </button>`;
}

// The running timer: a progress bar and the time left.
function drawTimer() {
  return `
    <div class="progress"><div style="width: ${activityProgress()}%"></div></div>
    <p class="time-left">⏳ ${formatTime(secondsLeft())} left</p>`;
}

// What the character is doing, for the "busy" screens
const BUSY_TEXT = {
  work: "working",
  study: "studying",
  gather: "out in the city",
  craft: "crafting",
};

// Shown when the character is busy with a DIFFERENT activity.
function drawBusy() {
  return `
    <p class="coming-soon">
      Busy ${BUSY_TEXT[state.activity.type]}.<br>
      <small>${formatTime(secondsLeft())} left</small>
    </p>`;
}

// All traits with their level, grouped. If "clickable" is true,
// each trait is a button (Study app). Otherwise just text (Profile).
// If "skipGathering" is true, gathering traits are left out
// (you can't study them: they're trained by going outside).
function drawTraitList(clickable, skipGathering) {
  let html = "";
  let currentGroup = "";

  for (const trait of RULES.traits) {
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

// WORK: pick a shift, or watch the current one.
function drawWorkApp() {
  // Already working: show the progress
  if (state.activity && state.activity.type === "work") {
    return `
      <p>Working a ${state.activity.hours}h shift at the computer...</p>
      ${drawTimer()}
      <p>You'll earn <b>🪙 ${applyHealth(getWorkReward(state.activity.hours, state.profession), "gold")}</b></p>`;
  }
  if (state.activity) return drawBusy();

  // Free: one button per shift length from the rules
  let buttons = "";
  for (const hours of RULES.work.shifts) {
    const realSeconds = hours * RULES.secondsPerGameHour;
    buttons += `
      <button class="shift" data-shift="${hours}">
        <b>${hours}h shift</b>
        <span>🪙 +${applyHealth(getWorkReward(hours, state.profession), "gold")} · ${formatTime(realSeconds)}</span>
      </button>`;
  }
  return `<p>You're a ${RULES.professions[state.profession].name.toLowerCase()}. Pick a shift:</p>${buttons}`;
}

// STUDY: pick a trait, then a session length. Or watch the current one.
function drawStudyApp() {
  const activity = state.activity;

  // 1. Studying right now: show the progress
  if (activity && activity.type === "study") {
    const trait = getTrait(activity.trait);
    return `
      <p>Studying ${trait.icon} ${trait.name} for ${activity.hours}h...</p>
      ${drawTimer()}
      <p>You'll gain <b>${applyHealth(getStudyXp(activity.hours), "xp")} XP</b></p>`;
  }
  if (activity) return drawBusy();

  // 2. No trait picked yet: show the list
  if (!studyTraitId) {
    return `
      <p>What do you want to study?</p>
      ${drawTraitList(true, true)}
      <p class="small">Gathering traits are trained in the city: take the bus in front of your house.</p>`;
  }

  // 3. A trait is picked: its level, XP bar, and session buttons
  const trait = getTrait(studyTraitId);
  const xp = state.traits[trait.id];
  const level = getLevel(xp);
  const levelStart = getXpForLevel(level);       // XP where this level began
  const levelEnd = getXpForLevel(level + 1);     // XP needed for the next one
  const percent = ((xp - levelStart) / (levelEnd - levelStart)) * 100;

  let buttons = "";
  for (const hours of RULES.study.sessions) {
    const realSeconds = hours * RULES.secondsPerGameHour;
    buttons += `
      <button class="shift" data-study="${hours}">
        <b>${hours}h</b>
        <span>+${applyHealth(getStudyXp(hours), "xp")} XP · ${formatTime(realSeconds)}</span>
      </button>`;
  }

  return `
    <h3>${trait.icon} ${trait.name} · Level ${level}</h3>
    <div class="progress"><div style="width: ${percent}%"></div></div>
    <p class="small">${xp} / ${levelEnd} XP to level ${level + 1}</p>
    ${buttons}`;
}

// CRAFT: first the sections (Beds & seating, Kitchen...),
// then the recipes of the section you picked.
function drawCraftApp() {
  // Crafting right now: show the progress
  if (state.activity && state.activity.type === "craft") {
    const recipe = RULES.crafting.recipes[state.activity.recipe];
    return `<p>Building a ${recipe.name}...</p>${furnitureThumb(state.activity.recipe)}${drawTimer()}`;
  }

  const recipes = RULES.crafting.recipes;
  const inSection = (section) => Object.keys(recipes).filter((id) => recipes[id].section === section);
  const blueprints = blueprintCount();   // blueprints.js
  const roomCount = `<p class="small">Furniture in your room: ${state.room.objects.length} / ${RULES.room.maxFurniture}
    · ${pixelIcon("blueprint")} Blueprints: ${blueprints.found} / ${blueprints.total}</p>`;

  // 1. No section picked: the list of sections
  if (!appSection || !RULES.crafting.sections.includes(appSection)) {
    let html = roomCount;
    for (const section of RULES.crafting.sections) {
      const ids = inSection(section);
      html += sectionButton(section, furnitureThumb(ids[0]), ids.length + " items");
    }
    return html;
  }

  // 2. One section: its recipes
  let html = `<h3>${appSection}</h3>${roomCount}`;
  for (const id of inSection(appSection)) {
    const recipe = recipes[id];
    const level = recipe.trait ? ` · ${getTrait(recipe.trait).icon} Lv ${recipe.level}` : "";
    const owned = countFurniture(id);
    const reason = whyCantCraft(id);   // "" when you can craft it
    html += `
      <div class="recipe">
        <div class="recipe-top">
          ${furnitureThumb(id)}
          <div class="recipe-name">
            <b>${recipe.name}</b>
            <span class="small">⏱ ${formatTime(Math.round(craftHours(id) * RULES.secondsPerGameHour))}${level}${owned ? " · Owned " + owned : ""}</span>
          </div>
        </div>
        ${homeInfoLine(id)}
        ${blueprintLine(id)}
        <div class="small">${costHtml(recipe.cost)}</div>
        <button class="craft-button" data-craft="${id}" ${reason ? "disabled" : ""}>
          ${reason || "Craft"}
        </button>
      </div>`;
  }
  return html;
}

// PROFILE: everything the game tracks about you.
// It grows as the game grows (traits, health, house...).
function drawProfileApp() {
  const job = RULES.professions[state.profession];
  const best = bestTrait();
  const house = findHouse("me");

  return `
    <div class="name-row">
      <input id="name-input" maxlength="${RULES.playerName.maxLength}" value="${escapeHtml(state.name)}"
        aria-label="Your name" autocomplete="off">
      <button class="craft-button" data-rename>Save</button>
    </div>
    <p class="small">Your name shows over your house in the neighborhood.</p>
    ${profileCard(getCharacterPicture("down", "stand", false), `
      <li><span>${pixelIcon("profession")} Profession</span> <b>${job.name}</b></li>
      <li><span>⭐ Specialty</span> <b>${best ? best.icon + " " + best.name : "None yet"}</b></li>
      <li><span>${getHealth().icon} Health</span> <b>${getHealth().name}</b></li>
      <li><span>${pixelIcon("gold")} Gold</span> <b>${state.gold}</b></li>
      <li><span>${pixelIcon("profile")} Player id</span> <b>#${state.playerId}</b></li>
      <li><span>${pixelIcon("visits")} Visits</span> <b>${house.visits}</b></li>
      <li><span>${pixelIcon("like")} Likes</span> <b>${house.likes}</b></li>
      <li><span>${pixelIcon("heart")} Hearts</span> <b>${state.friendship} · #${myFriendRank()}</b></li>
      <li><span>${pixelIcon("profile")} Friends</span> <b>${state.friends.length}</b></li>`)}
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
    <p class="small">Anyone who finds you (Friends > Find people) can read this.</p>`;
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
  for (const trait of RULES.traits) {
    if (state.traits[trait.id] > 0 && (!best || state.traits[trait.id] > state.traits[best.id])) best = trait;
  }
  return best;
}
