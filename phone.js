// =========================================================
// PHONE (main menu)
// The 📱 button opens a phone. Its home screen shows app icons.
// Tapping an app shows that app's screen.
//
// Each app is one entry in PHONE_APPS. To make an app real later,
// give it a "draw" function that returns the app's HTML.
// Apps without "draw" show a "coming soon" screen.
// =========================================================

const PHONE_APPS = [
  { id: "work",     name: "Work",     icon: "💼", draw: drawWorkApp },
  { id: "study",    name: "Study",    icon: "📚", comingInStep: 6 },
  { id: "craft",    name: "Craft",    icon: "🔨", comingInStep: 6 },
  { id: "market",   name: "Market",   icon: "🛒", comingInStep: 6 },
  { id: "friends",  name: "Friends",  icon: "👥", comingInStep: 11 },
  { id: "city",     name: "City",     icon: "🏙️", comingInStep: 13 },
  { id: "pharmacy", name: "Pharmacy", icon: "💊", comingInStep: 13 },
  { id: "profile",  name: "Profile",  icon: "👤", draw: drawProfileApp },
];

// Which app is open right now (null = home screen)
let openAppId = null;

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
    const appButton = event.target.closest("[data-app]");
    const shiftButton = event.target.closest("[data-shift]");

    if (appButton) {
      devLog("Phone: opened " + appButton.dataset.app);
      openApp(appButton.dataset.app);
    }
    if (shiftButton) {
      startWork(Number(shiftButton.dataset.shift));
      refreshPhone();
    }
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
}

// The home screen: a grid with one button per app.
function showHomeScreen() {
  openAppId = null;
  updatePhoneClock();

  let icons = "";
  for (const app of PHONE_APPS) {
    icons += `
      <button class="app-icon" data-app="${app.id}">
        <span class="emoji">${app.icon}</span>
        <span>${app.name}</span>
      </button>`;
  }

  const screen = document.getElementById("phone-screen");
  screen.innerHTML = `<div class="app-grid">${icons}</div>`;
  screen.dataset.lastHtml = "";   // forget the last app screen
}

// Shows one app's screen.
function openApp(appId) {
  const app = PHONE_APPS.find((a) => a.id === appId);
  openAppId = appId;
  updatePhoneClock();

  // If the app has a draw function, use it. Otherwise: "coming soon".
  const content = app.draw ? app.draw() : `
    <p class="coming-soon">
      Coming soon!<br>
      <small>Roadmap step ${app.comingInStep}</small>
    </p>`;

  const html = `<h2 class="app-title">${app.icon} ${app.name}</h2>${content}`;

  // Only replace the screen if something changed. Replacing it destroys
  // the buttons, so a click at that exact moment would get lost.
  const screen = document.getElementById("phone-screen");
  if (screen.dataset.lastHtml !== html) {
    screen.innerHTML = html;
    screen.dataset.lastHtml = html;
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

// WORK: pick a shift, or watch the current one.
function drawWorkApp() {
  // Already working: show the progress
  if (state.activity && state.activity.type === "work") {
    return `
      <p>Working a ${state.activity.hours}h shift at the computer...</p>
      <div class="progress"><div style="width: ${activityProgress()}%"></div></div>
      <p class="time-left">⏳ ${formatTime(secondsLeft())} left</p>
      <p>You'll earn <b>🪙 ${getWorkReward(state.activity.hours)}</b></p>`;
  }

  // Free: one button per shift length from the rules
  let buttons = "";
  for (const hours of RULES.work.shifts) {
    const realSeconds = hours * RULES.secondsPerGameHour;
    buttons += `
      <button class="shift" data-shift="${hours}">
        <b>${hours}h shift</b>
        <span>🪙 +${getWorkReward(hours)} · ${formatTime(realSeconds)}</span>
      </button>`;
  }
  return `<p>You're a freelancer. Pick a shift:</p>${buttons}`;
}

// PROFILE: everything the game tracks about you.
// It grows as the game grows (traits, health, house...).
function drawProfileApp() {
  let resources = "";
  for (const name in state.resources) {
    resources += `<li><span>${name}</span> <b>${state.resources[name]}</b></li>`;
  }

  return `
    <ul class="profile-list">
      <li><span>🪙 Gold</span> <b>${state.gold}</b></li>
    </ul>
    <h3>Resources</h3>
    <ul class="profile-list">${resources}</ul>
    <h3>Traits</h3>
    <p class="coming-soon"><small>Roadmap step 6</small></p>`;
}
