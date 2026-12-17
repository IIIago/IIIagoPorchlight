// =========================================================
// PHONE HOME SCREEN: pages of apps, and arranging them
// - The apps that fit on the screen make one page. Arrows (or the
//   dots) go to the other pages, so the screen never scrolls.
// - EDIT MODE (the pencil at the top of the phone): the apps wiggle and
//   clicking them doesn't open them. Then you can:
//     * drag an app onto another one to move it there, or
//     * click one app, then another one, to swap them,
//     * drag an app onto an arrow and wait a moment to take it to another page.
//   The check button (or closing the phone) ends edit mode. "Reset" = default order.
// The order is saved in state.phoneApps (just app ids, checked on load).
// Apps you haven't unlocked yet are hidden (unlocks.js). While there's a free
// row, the level bar shows under the apps: your level and what opens next.
// =========================================================

const APP_ROW_HEIGHT = 70;   // one row of icons (icon + name + gap), in pixels. 5 rows fit: all 14 apps on one page
// On a phone the menu fills the screen: bigger icons, in taller rows (mobile.css reads --app-row).
// 14 apps = 5 rows: as tall as fits, between 78 and 104 pixels.
function appRowHeight() {
  if (!isMobile()) return APP_ROW_HEIGHT;   // mobile.js
  const height = document.getElementById("phone-screen").clientHeight - 8 - APP_PAGE_BAR;
  return Math.max(78, Math.min(104, Math.floor((height + 6) / 5)));
}
const APP_PAGE_BAR = 34;     // the arrows and dots under the icons

// Raise this number when the DEFAULT order changes (phone.js PHONE_APPS):
// saves with an older number get the new default order once.
const PHONE_LAYOUT_VERSION = 3;   // 3: the Porch app (real friends)

let phonePage = 0;           // the page you're looking at
let arrangingApps = false;   // edit mode on?
let pickedApp = null;        // edit mode: the app clicked first (click another one to swap)
let appDrag = null;          // the app being dragged: { id, x, y, moving, ghost, arrow, arrowSince }

// Apps with a red number on their icon
const APPS_WITH_BADGE = ["messages", "friends", "porch", "quests", "notifications", "collection"];

// How many apps fit on one page (3 per row, as many rows as fit)
function appsPerPage() {
  const height = document.getElementById("phone-screen").clientHeight - 8 - APP_PAGE_BAR;
  const rows = Math.max(2, Math.floor((height + 6) / appRowHeight()));
  return rows * 3;
}

// Draws the current page of apps (phone.js showHomeScreen calls this)
// The apps you can see: the open ones, in your order
function visibleApps() {
  return state.phoneApps.filter((id) => isUnlocked(PHONE_APPS.find((a) => a.id === id).unlock));
}

// Does the app (or one of its tabs) have a "NEW" tag? (unlocks.js)
function appIsNew(app) {
  if (app.id === "looks" && state.newLooks.some((key) => !/^(style|recipe|house|decor|paint):/.test(key))) return true;   // a new hat or top
  if (app.id === "craft" && (hasNewLook("recipe:") || hasNewLook("decor:"))) return true;              // new furniture or yard things
  const ids = [app.unlock, ...(app.tabs || []).map((tab) => tab.unlock)];
  return ids.some((id) => id && isNewUnlock(id) && isUnlocked(id));
}

function drawAppPages() {
  document.getElementById("phone-screen").style.setProperty("--app-row", appRowHeight() + "px");
  const perPage = appsPerPage();
  const apps = visibleApps();
  const pages = Math.max(1, Math.ceil(apps.length / perPage));
  phonePage = Math.min(Math.max(phonePage, 0), pages - 1);

  const icons = apps.slice(phonePage * perPage, (phonePage + 1) * perPage).map((id) => {
    const app = PHONE_APPS.find((a) => a.id === id);
    const classes = [
      appDrag && appDrag.moving && appDrag.id === id ? "dragging" : "",
      pickedApp === id ? "picked" : "",
    ].join(" ");
    return `
      <button class="app-icon ${classes}" data-app="${id}">
        <span class="emoji">${pixelIcon(app.pixelIcon || id, "big")}</span>
        ${APPS_WITH_BADGE.includes(id) ? `<span class="badge" hidden></span>` : ""}
        ${appIsNew(app) ? `<span class="new-tag">NEW</span>` : ""}
        <span class="app-name">${app.name}</span>
      </button>`;
  }).join("");

  let dots = "";
  for (let i = 0; i < pages; i++) {
    dots += `<button class="page-dot ${i === phonePage ? "on" : ""}" data-page="${i}" title="Page ${i + 1}"></button>`;
  }
  const arrow = (step, flip, off) =>
    `<button class="page-arrow" data-page-step="${step}" ${off ? "disabled" : ""} title="${step < 0 ? "Previous" : "Next"} page">${pixelIcon("arrow", flip)}</button>`;

  document.getElementById("phone-screen").innerHTML = `
    <div class="app-grid ${arrangingApps ? "arranging" : ""}">${icons}${levelBarFits(apps.length, perPage) ? drawLevelBar() : ""}</div>
    <div class="app-pages" ${pages === 1 ? 'style="visibility: hidden"' : ""}>
      ${arrow(-1, "", phonePage === 0)}
      <span class="page-dots">${dots}</span>
      ${arrow(1, "flip", phonePage === pages - 1)}
    </div>`;

  // The buttons at the top of the phone: pencil (edit), or check + Reset while editing
  document.getElementById("phone-arrange").hidden = false;
  document.getElementById("phone-arrange").innerHTML = pixelIcon(arrangingApps ? "check" : "pencil");
  document.getElementById("phone-arrange").title = arrangingApps ? "Done" : "Arrange apps";
  document.getElementById("phone-reset").hidden = !arrangingApps;

  updateMessageBadges();      // messages.js: the unread numbers
  updateQuestBadge();         // quests.js: requests you can deliver now
  updatePorchBadge();         // porch.js: friends' requests you can fill
  updateNotificationBadge();  // notifications.js: ones you haven't seen
  updateCollectionBadge();    // collection.js: rewards waiting to be claimed
}

// The level bar (unlocks.js) takes one row: only on a single page with a free row,
// and only while something is still locked (then it's also in the Profile)
function levelBarFits(appCount, perPage) {
  return nextUnlock() !== null && Math.ceil(appCount / 3) * 3 + 3 <= perPage;
}

// The pencil / check button
function toggleArrangeApps() {
  arrangingApps = !arrangingApps;
  pickedApp = null;
  if (arrangingApps) showMessage("Drag apps to move them, or click two apps to swap them. ✔ when you're done.");
  else {
    saveState();
    devLog("Phone: apps arranged: " + state.phoneApps.join(", "));
  }
  drawAppPages();
}

// Leaves edit mode without a redraw (the phone closed or an app opened)
function stopArrangingApps() {
  if (arrangingApps) saveState();
  arrangingApps = false;
  pickedApp = null;
  document.getElementById("phone-arrange").hidden = true;
  document.getElementById("phone-reset").hidden = true;
}

// "Reset": back to the default order
function resetAppOrder() {
  state.phoneApps = PHONE_APPS.map((app) => app.id);
  pickedApp = null;
  phonePage = 0;
  saveState();
  drawAppPages();
}

// Clicks on the home screen (phone.js sends every click here).
// Returns true if the click was used here (so phone.js won't open the app).
function phoneHomeClick(event) {
  const step = event.target.closest("[data-page-step]");
  const dot = event.target.closest("[data-page]");
  if (step || dot) {
    phonePage = dot ? Number(dot.dataset.page) : phonePage + Number(step.dataset.pageStep);
    drawAppPages();
    return true;
  }
  const icon = event.target.closest(".app-grid [data-app]");
  if (!arrangingApps || !icon) return false;

  // Edit mode: the first click picks an app, the second one swaps them
  const id = icon.dataset.app;
  if (!pickedApp) pickedApp = id;
  else if (pickedApp === id) pickedApp = null;    // clicked it again: never mind
  else {
    const order = state.phoneApps;
    const a = order.indexOf(pickedApp), b = order.indexOf(id);
    [order[a], order[b]] = [order[b], order[a]];
    pickedApp = null;
    saveState();
  }
  drawAppPages();
  return true;
}

// Moves an app to where another app is (the others shift over)
function moveApp(id, targetId) {
  const order = state.phoneApps;
  const to = order.indexOf(targetId);
  order.splice(order.indexOf(id), 1);
  order.splice(to, 0, id);
  drawAppPages();
}

// ---------------------------------------------------------
// Dragging, only in edit mode (pointer events: mouse AND touch)
// ---------------------------------------------------------
function startAppDrag(event) {
  const icon = event.target.closest(".app-grid .app-icon");
  if (!arrangingApps || !icon || event.button !== 0) return;
  event.preventDefault();   // no text selection, no "drag the picture" from the browser
  appDrag = { id: icon.dataset.app, x: event.clientX, y: event.clientY, moving: false };
}

function moveAppDrag(event) {
  if (!appDrag) return;
  // Only a real move starts a drag (a small wobble is still a click)
  if (!appDrag.moving) {
    if (Math.hypot(event.clientX - appDrag.x, event.clientY - appDrag.y) < 6) return;
    const icon = document.querySelector(`.app-grid [data-app="${appDrag.id}"]`);
    if (!icon) return (appDrag = null);
    appDrag.moving = true;
    pickedApp = null;
    appDrag.ghost = icon.cloneNode(true);   // a copy of the icon follows the pointer
    appDrag.ghost.className = "app-icon app-ghost";
    appDrag.ghost.removeAttribute("data-app");
    document.body.appendChild(appDrag.ghost);
    drawAppPages();                          // the real icon fades (class "dragging")
  }
  appDrag.ghost.style.left = event.clientX - 37 + "px";
  appDrag.ghost.style.top = event.clientY - 30 + "px";

  // What's under the pointer? (the ghost has pointer-events: none)
  const under = document.elementFromPoint(event.clientX, event.clientY);
  const arrow = under && under.closest("[data-page-step]:not([disabled])");
  if (arrow) {
    // Wait half a second on an arrow, then turn the page
    if (appDrag.arrow !== arrow.dataset.pageStep) {
      appDrag.arrow = arrow.dataset.pageStep;
      appDrag.arrowSince = Date.now();
    } else if (Date.now() - appDrag.arrowSince > 500) {
      phonePage += Number(appDrag.arrow);
      appDrag.arrowSince = Date.now();
      drawAppPages();
    }
    return;
  }
  appDrag.arrow = null;
  const target = under && under.closest(".app-grid .app-icon");
  if (target && target.dataset.app !== appDrag.id) moveApp(appDrag.id, target.dataset.app);
}

function endAppDrag() {
  if (!appDrag) return;
  const wasMoving = appDrag.moving;
  if (appDrag.ghost) appDrag.ghost.remove();
  appDrag = null;
  if (!wasMoving) return;   // it was a click: phoneHomeClick picks / swaps
  saveState();
  drawAppPages();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real app ids, once each,
// and add apps that are new since the last time (at the end).
function setupPhoneHome() {
  const known = PHONE_APPS.map((app) => app.id);
  const oldLayout = state.phoneAppsVersion !== PHONE_LAYOUT_VERSION;
  const saved = Array.isArray(state.phoneApps) && !oldLayout ? state.phoneApps : [];
  const order = saved.filter((id, i) => known.includes(id) && saved.indexOf(id) === i);
  for (const id of known) if (!order.includes(id)) order.push(id);
  state.phoneApps = order;
  state.phoneAppsVersion = PHONE_LAYOUT_VERSION;

  document.getElementById("phone-arrange").addEventListener("click", toggleArrangeApps);
  document.getElementById("phone-reset").addEventListener("click", resetAppOrder);
  const screen = document.getElementById("phone-screen");
  screen.addEventListener("pointerdown", startAppDrag);
  screen.addEventListener("dragstart", (event) => event.preventDefault());   // never drag the pictures
  document.addEventListener("pointermove", moveAppDrag);
  document.addEventListener("pointerup", endAppDrag);
  document.addEventListener("pointercancel", endAppDrag);
  // A different window size = a different number of apps per page
  window.addEventListener("resize", () => {
    if (!document.getElementById("phone").hidden && openAppId === null) drawAppPages();
  });
}
