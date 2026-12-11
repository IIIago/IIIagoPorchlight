// =========================================================
// PHONE HOME SCREEN: pages of apps, and moving apps around
// - The apps that fit on the screen make one page. Arrows (or the
//   dots) go to the other pages, so the screen never scrolls.
// - Drag an app onto another one to swap places: it's YOUR phone.
//   Drag it onto an arrow and wait a moment to take it to another page.
// The order is saved in state.phoneApps (just app ids, checked on load).
// =========================================================

const APP_ROW_HEIGHT = 88;   // one row of icons (icon + 2 lines of name + gap), in pixels
const APP_PAGE_BAR = 34;     // the arrows and dots under the icons

let phonePage = 0;           // the page you're looking at
let appDrag = null;          // the app being dragged: { id, x, y, moving, ghost, arrow, arrowSince }
let justDraggedApp = false;  // true for a moment after a drag, so it doesn't also open the app

// Apps with a red number on their icon
const APPS_WITH_BADGE = ["messages", "friends", "quests", "notifications"];

// How many apps fit on one page (3 per row, as many rows as fit)
function appsPerPage() {
  const height = document.getElementById("phone-screen").clientHeight - 8 - APP_PAGE_BAR;
  const rows = Math.max(2, Math.floor((height + 6) / APP_ROW_HEIGHT));
  return rows * 3;
}

// Draws the current page of apps (phone.js showHomeScreen calls this)
function drawAppPages() {
  const perPage = appsPerPage();
  const pages = Math.max(1, Math.ceil(state.phoneApps.length / perPage));
  phonePage = Math.min(Math.max(phonePage, 0), pages - 1);

  const icons = state.phoneApps.slice(phonePage * perPage, (phonePage + 1) * perPage).map((id) => {
    const app = PHONE_APPS.find((a) => a.id === id);
    const dragging = appDrag && appDrag.moving && appDrag.id === id ? "dragging" : "";
    return `
      <button class="app-icon ${dragging}" data-app="${id}">
        <span class="emoji">${pixelIcon(id, "big")}</span>
        ${APPS_WITH_BADGE.includes(id) ? `<span class="badge" hidden></span>` : ""}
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
    <div class="app-grid">${icons}</div>
    <div class="app-pages">
      ${arrow(-1, "", phonePage === 0)}
      <span class="page-dots">${dots}</span>
      ${arrow(1, "flip", phonePage === pages - 1)}
    </div>`;

  updateMessageBadges();      // messages.js: the unread numbers
  updateQuestBadge();         // quests.js: requests you can deliver now
  updateNotificationBadge();  // notifications.js: ones you haven't seen
}

// Clicks on the arrows and dots (phone.js sends every click here)
function phoneHomeClick(event) {
  const step = event.target.closest("[data-page-step]");
  const dot = event.target.closest("[data-page]");
  if (!step && !dot) return;
  phonePage = dot ? Number(dot.dataset.page) : phonePage + Number(step.dataset.pageStep);
  drawAppPages();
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
// Dragging (pointer events work for the mouse AND for touch)
// ---------------------------------------------------------
function startAppDrag(event) {
  const icon = event.target.closest(".app-grid .app-icon");
  if (!icon || event.button !== 0) return;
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
  if (!wasMoving) return;
  saveState();
  drawAppPages();
  devLog("Phone: apps arranged: " + state.phoneApps.join(", "));
  // The browser sends a "click" right after letting go: ignore that one
  justDraggedApp = true;
  setTimeout(() => (justDraggedApp = false), 0);
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
// SECURITY: the save can be edited. Keep only real app ids, once each,
// and add apps that are new since the last time (at the end).
function setupPhoneHome() {
  const known = PHONE_APPS.map((app) => app.id);
  const saved = Array.isArray(state.phoneApps) ? state.phoneApps : [];
  const order = saved.filter((id, i) => known.includes(id) && saved.indexOf(id) === i);
  for (const id of known) if (!order.includes(id)) order.push(id);
  state.phoneApps = order;

  document.getElementById("phone-screen").addEventListener("pointerdown", startAppDrag);
  document.addEventListener("pointermove", moveAppDrag);
  document.addEventListener("pointerup", endAppDrag);
  document.addEventListener("pointercancel", endAppDrag);
  // A different window size = a different number of apps per page
  window.addEventListener("resize", () => {
    if (!document.getElementById("phone").hidden && openAppId === null) drawAppPages();
  });
}
