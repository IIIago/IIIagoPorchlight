// =========================================================
// MOBILE (2026-12-16): the game on a phone
// The same game and the same page as on a computer. On a small screen
// <body> gets the class "mobile" and mobile.css moves things around.
// This file does what CSS can't:
//   1. Is this a phone? Upright or sideways?
//   2. THE CAMERA: the room is wider than the screen. It follows your
//      character, and you can swipe to look around.
//   3. Tap the floor to walk there (phones have no W A S D keys).
//   4. The top bar: the important things stay, the rest goes in the ☰ menu.
//   5. Press and hold = the little hints a mouse shows when it hovers.
//   6. The phone's "back" button closes the open window.
//   7. The keyboard never covers what you're typing.
//   8. Turning the phone sideways and back.
//   9. "Put Porchlight on your home screen".
// =========================================================

// Which layout does this screen need? Measured again every time it's asked (2026-12-29). Before, we asked the
// browser once ("tell me when the screen changes"), and an iPhone playing from the home screen icon could stop
// telling us after a turn: the computer's layout stayed on an upright phone, and nobody could play.
function screenMode() {
  // A small touch screen is ALWAYS a phone, however it's held and whatever else the browser says.
  // (screen = the device itself, not the window: turning it can't make its short side long)
  const touch = navigator.maxTouchPoints > 0 || "ontouchstart" in window;
  const phone = touch && Math.min(screen.width, screen.height) <= 500;
  // Not a phone: a narrow window, or a finger ("pointer: coarse") on a low screen or a tablet held upright
  const wide = window.innerWidth, high = window.innerHeight;
  const finger = window.matchMedia("(pointer: coarse)").matches;
  const mobile = phone || wide <= 700 || (finger && (high <= 500 || (wide <= 1100 && high >= wide)));
  // Sideways: from the size of the page as it's really drawn
  const page = document.documentElement;
  return { mobile, sideways: mobile && page.clientWidth > page.clientHeight && page.clientHeight <= 500 };
}

function isMobile() { return document.body.classList.contains("mobile"); }

function applyMobile(mode = screenMode()) {
  document.body.classList.toggle("mobile", mode.mobile);
  document.body.classList.toggle("sideways", mode.sideways);
  arrangeHud();
  camera.place = null;   // the next frame looks at the character again
}

// Is the layout still the right one? If not, fix it. Called when the screen changes AND every second
// (mobileTick), so a wrong layout can never stay, even if the phone never told us it turned.
function checkMobile() {
  const mode = screenMode(), now = document.body.classList;
  if (mode.mobile !== now.contains("mobile") || mode.sideways !== now.contains("sideways")) applyMobile(mode);
}

// ---------------------------------------------------------
// THE CAMERA
// The stage (index.html) scrolls sideways by itself when you swipe: the
// browser does that, smoothly. We only move it to follow the character.
// ---------------------------------------------------------
const CAMERA_REST = 0.2;         // the character can be this far from the middle (part of the screen) before we follow
const CAMERA_HOLD_MS = 6000;     // you swiped: the camera stays where YOU put it this long
const CAMERA_EDGE = 48;          // dragging furniture this close to the screen's edge (pixels) scrolls the room...
const CAMERA_EDGE_SPEED = 260;   // ...this fast (pixels per second)

const camera = {
  x: 0,              // where the camera is (pixels from the room's left side)
  place: null,       // the scene it's looking at: a new one = jump there
  holdUntil: 0,      // your swipe wins until then
  following: false,  // on its way to the character?
  lastTime: 0,
  dragPoint: null,   // where your finger is while dragging furniture
  newPiece: null,    // a new piece to show you once (it can land off the screen's side)
};

// crafting.js: edit mode opened for a new piece. Go there, until you touch the room.
function cameraShowPiece(id) {
  camera.newPiece = id;
  camera.holdUntil = 0;
}

// The place on screen, e.g. "room:bedroom:null"
function cameraPlace() { return [currentScene, currentRoomId, visitingId].join(":"); }

// The middle of something in the room, in world pixels
function middleOf(el) {
  const box = el.getBoundingClientRect(), room = document.getElementById("room").getBoundingClientRect();
  return { x: ((box.left + box.width / 2 - room.left) / room.width) * WORLD.view };
}

// What to look at, in world pixels (0-640). null = stay here.
function cameraTarget() {
  // Ana points at something in the room: that wins, so you always find it (tutorial.js)
  const pointed = lastRingTarget && lastRingTarget.isConnected && lastRingTarget.closest("#room") ? lastRingTarget : null;
  if (pointed) return middleOf(pointed);
  const piece = editingLayout && camera.newPiece && document.getElementById(camera.newPiece);
  if (piece) return middleOf(piece);
  const gain = document.querySelector("#room .gain-tag");     // purpose.js: what your new piece gives
  if (gain && !editingLayout) return middleOf(gain);
  // Someone came to visit: look at them for a moment (live.js)
  const guest = live.greeted && Date.now() < live.greeted.until && live.ghosts[live.greeted.id];
  if (guest && !editingLayout) return { x: guest.x };
  if (editingLayout || character.el.hidden) return null;      // editing, or a map: you look around yourself
  return { x: character.x };
}

function cameraFrame(now) {
  requestAnimationFrame(cameraFrame);
  const seconds = Math.min(0.1, (now - camera.lastTime) / 1000);
  camera.lastTime = now;
  if (!isMobile()) return;
  const stage = document.getElementById("stage");
  const most = stage.scrollWidth - stage.clientWidth;         // how far it can scroll
  if (most <= 0) return;                                      // the whole room fits (sideways)

  const clamp = (x) => Math.max(0, Math.min(most, x));
  const goal = (target) => clamp((target.x / WORLD.view) * stage.scrollWidth - stage.clientWidth / 2);

  // A new scene: look at the character at once (a map: its middle)
  if (camera.place !== cameraPlace()) {
    camera.place = cameraPlace();
    camera.holdUntil = 0;
    camera.following = false;
    camera.x = goal(cameraTarget() || { x: character.el.hidden ? WORLD.view / 2 : character.x });
    stage.scrollLeft = camera.x;
    return;
  }

  // Dragging furniture to the edge of the screen: the room scrolls along
  if ((drag || bowlDrag || crateDrag) && camera.dragPoint) {  // layout.js, pets.js (fish), home.js (the crate)
    const x = camera.dragPoint.clientX;
    const way = x < CAMERA_EDGE ? -1 : x > window.innerWidth - CAMERA_EDGE ? 1 : 0;
    if (way) {
      stage.scrollLeft = camera.x = clamp(stage.scrollLeft + way * CAMERA_EDGE_SPEED * seconds);
      moveDrag(camera.dragPoint);                             // what you hold stays under your finger
      moveBowlDrag(camera.dragPoint);                         // (each one does nothing if it isn't being dragged)
      moveCrateDrag(camera.dragPoint);
    }
    return;
  }

  // Your finger decides: remember where you left it
  if (now < camera.holdUntil) { camera.x = stage.scrollLeft; camera.following = false; return; }

  const target = cameraTarget();
  if (!target) { camera.x = stage.scrollLeft; return; }
  const to = goal(target);
  const distance = to - camera.x;
  // Small steps near the middle don't move the camera: a calm picture
  if (Math.abs(distance) > stage.clientWidth * CAMERA_REST) camera.following = true;
  if (!camera.following) return;
  camera.x += distance * Math.min(1, seconds * 3.5);          // fast at first, then softly
  if (Math.abs(to - camera.x) < 1.5) camera.following = false;
  stage.scrollLeft = camera.x;
}

function setupCamera() {
  const stage = document.getElementById("stage");
  const hold = () => { camera.holdUntil = performance.now() + CAMERA_HOLD_MS; camera.newPiece = null; };
  stage.addEventListener("touchmove", hold, { passive: true });
  // A mouse wheel (a small window on a computer) moves it too
  stage.addEventListener("wheel", (event) => {
    if (!isMobile()) return;
    stage.scrollLeft += event.deltaX || event.deltaY;
    hold();
  }, { passive: true });
  // Ana's arrow stays on the thing while the room moves (tutorial.js draws it once a second)
  stage.addEventListener("scroll", () => { if (lastRingSelector) placeTutorialRing(lastRingSelector); }, { passive: true });
  // Where the finger is while you drag furniture
  stage.addEventListener("pointermove", (event) => { camera.dragPoint = { clientX: event.clientX, clientY: event.clientY }; });
  stage.addEventListener("pointerdown", () => { camera.dragPoint = null; camera.newPiece = null; });
  requestAnimationFrame(cameraFrame);
}

// ---------------------------------------------------------
// TAP THE FLOOR TO WALK THERE
// ---------------------------------------------------------
function setupTapWalking() {
  const room = document.getElementById("room");
  room.addEventListener("click", (event) => {
    if (!isMobile() || event.defaultPrevented) return;
    // Only the floor itself, or a rug: a tap on anything else already does something
    const item = event.target.closest(".object");
    const rug = item && sceneObjects().some((o) => o.id === item.id && FURNITURE_SPRITES[o.type].flat && !getSpot(o));
    if (event.target !== room && !rug) return;
    if (!canWalkWithKeys(event)) return;                      // character.js: not while busy, editing or on a map
    const point = toWorld(event);                             // layout.js: screen -> world pixels
    const a = SCENES[currentScene].walkArea;
    if (point.y < a.y1 - 30) return;                          // the wall or the sky
    camera.holdUntil = 0;                                     // you gave an order: follow again
    walkTo(Math.max(a.x1, Math.min(a.x2, point.x)), Math.max(a.y1, Math.min(a.y2, point.y)), () => {
      setCharacterState("idle");
      waitThen(KEYS_IDLE_SECONDS, rest);                      // the same as letting go of the keys
    });
  });
}

// ---------------------------------------------------------
// THE TOP BAR: what stays and what goes in the ☰ menu
// ---------------------------------------------------------
function arrangeHud() {
  const left = document.querySelector("#hud .hud-left"), right = document.querySelector("#hud .hud-right");
  const strip = document.getElementById("hud-strip"), get = (id) => document.getElementById(id);
  if (isMobile()) {
    left.append(get("bag-button"));
    strip.append(get("health"), get("food-chip"));
  } else {
    // Back to the computer's order (index.html)
    get("clock-chip").after(get("health"), get("food-chip"));
    right.append(get("bag-button"));
    closeHudMenu();
  }
}

function closeHudMenu() { document.getElementById("hud").classList.remove("menu-open"); }

function setupHudMenu() {
  const strip = document.createElement("div");
  strip.id = "hud-strip";
  document.getElementById("hud").after(strip);
  // Icons without a word get one in the menu (CSS shows data-label)
  document.getElementById("sound-button").dataset.label = LANG === "pt" ? "Música e sons" : "Music and sounds";
  document.getElementById("tips-button").dataset.label = LANG === "pt" ? "Dicas da Ana" : "Ana's tips";

  document.getElementById("hud-menu-button").addEventListener("click", () => {
    document.getElementById("hud").classList.toggle("menu-open");
  });
  // A tap anywhere else, or on a button of the menu, closes it
  document.addEventListener("click", (event) => {
    if (event.target.closest("#hud-menu-button")) return;
    if (event.target.closest(".hud-right") && !event.target.closest("button")) return;   // the clock, the weather: just info
    closeHudMenu();
  }, true);   // "true": before the buttons, because some of them stop the click from going further
}

// The owner's panel, straight from ☰ (it's also in ☰ › Online). Only looks: the SERVER checks
// who the owner is, in every admin function (supabase/06-admin.sql).
function setupAdminButton() {
  const button = document.createElement("button");
  button.id = "admin-button";
  button.className = "hud-chip";
  button.hidden = true;
  button.textContent = "🛠 Owner panel";
  button.addEventListener("click", openAdminPanel);           // admin.js
  document.querySelector("#hud .hud-right").append(button);
}

// The 💬 button: the chat has no room to stay on screen
function setupChatButton() {
  const button = document.getElementById("chat-button");
  button.innerHTML = pixelIcon("chat");
  button.addEventListener("click", () => { chatOpen = !chatOpen; drawChatBox(); });   // chat.js
}

// Editing: the colors bar is at the bottom, so you see the wall you're painting. A new piece may be
// hidden under it: then the bar goes to the top, until that piece is placed somewhere else.
function moveColorBar() {
  const bar = document.getElementById("edit-colors");
  if (bar.hidden || drag) return;                              // layout.js: not while something moves
  const selector = newestPieceTarget();                        // tutorial.js
  const piece = selector && document.querySelector(selector);
  bar.classList.remove("at-top");
  bar.classList.toggle("at-top", !!piece && overlapsBox(piece.getBoundingClientRect(), bar.getBoundingClientRect()));
}

// Every second (main.js): buttons that follow something else
function mobileTick() {
  checkMobile();                                               // the right layout for how the phone is held
  moveColorBar();                                              // (on a computer too)
  if (!isMobile()) return;
  document.getElementById("admin-button").hidden = !online.isAdmin;
  document.getElementById("chat-button").hidden = document.getElementById("chat").hidden;   // chat locked: no button
  document.getElementById("chat-button").classList.toggle("chosen", chatOpen);
  document.getElementById("chat-button").classList.toggle("news", localNews);   // someone spoke here (chat.js)
  document.body.classList.toggle("busy", !document.getElementById("activity-card").hidden);
}

// ---------------------------------------------------------
// PRESS AND HOLD: the hints ("title") a mouse shows when it hovers.
// Things that aren't buttons (the weather, a material in the bag) show theirs with a tap.
// ---------------------------------------------------------
const HINT_HOLD_MS = 500;

function setupTouchHints() {
  let timer = null, start = null, swallow = false;
  const hintOf = (target) => {
    const el = target instanceof Element ? target.closest("[title]") : null;
    return el && !el.closest("#minigame-popup, .app-grid.arranging") && !editingLayout ? el.title : "";
  };
  const cancel = () => clearTimeout(timer);
  // "touchstart", not "pointerdown": disabled buttons send it too, and their hint says WHY they're off
  document.addEventListener("touchstart", (event) => {
    cancel();
    swallow = false;
    const touch = event.touches[0], text = hintOf(event.target);
    if (!isMobile() || !text || event.touches.length > 1) return;
    start = { x: touch.clientX, y: touch.clientY };
    timer = setTimeout(() => { swallow = true; showMessage(text); }, HINT_HOLD_MS);
  }, { passive: true });
  document.addEventListener("touchmove", (event) => {
    const touch = event.touches[0];
    if (start && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 8) cancel();   // a swipe
  }, { passive: true });
  document.addEventListener("touchend", cancel);
  document.addEventListener("touchcancel", cancel);
  // The click that comes after a long press would also press the button: stop it
  window.addEventListener("click", (event) => {
    if (swallow) { swallow = false; event.preventDefault(); event.stopImmediatePropagation(); return; }
    // (a Collection thing opens Craft when tapped: no hint on top of it)
    if (!isMobile() || event.target.closest("button, a, input, select, #room, [data-collection-go]")) return;
    const text = hintOf(event.target);
    if (text) showMessage(text);
  }, true);
  // Android's own long-press menu
  document.addEventListener("contextmenu", (event) => {
    if (isMobile() && !event.target.closest("input, textarea")) event.preventDefault();
  });
}

// ---------------------------------------------------------
// THE PHONE'S "BACK" BUTTON (Android, or the swipe from the edge)
// With a window open it closes that window, like in any app. With nothing open it
// leaves the game as usual. How: we add one step to the browser's history; "back" uses
// that step, and we add it again while there was something to close.
// ---------------------------------------------------------
const BACK_CLOSES = [   // the window on top first: [window, its close button]
  ["ask-popup", "ask-no"], ["garden-popup", "garden-close"], ["stand-popup", "stand-close"], ["house-plan", "plan-close"], ["cook-popup", "cook-close"], ["row-popup", "row-close"],
  ["install-popup", "install-close"], ["merchant-popup", "merchant-close"], ["talk-popup", "talk-close"],
  ["minigame-popup", "minigame-close"], ["speed-popup", "speed-close"], ["popup", "popup-close"],
  ["shelter-popup", "shelter-close"], ["computer-popup", "computer-close"], ["park-popup", "park-close"],
];

// Closes one thing. Returns false if nothing was open.
function closeTopWindow() {
  if (online.choice) return true;   // online.js asks which game to keep: that needs an answer first
  for (const [id, button] of BACK_CLOSES) {
    if (!document.getElementById(id).hidden) { document.getElementById(button).click(); return true; }
  }
  for (const id of ["admin-panel", "bag-panel", "sound-panel", "account-panel", "gift-panel"]) {
    const panel = document.getElementById(id);
    if (!panel.hidden) { panel.hidden = true; return true; }
  }
  if (!document.getElementById("phone").hidden) {
    if (openAppId) goBack(); else togglePhone();               // phone.js: one page back, then close
    return true;
  }
  if (document.getElementById("hud").classList.contains("menu-open")) { closeHudMenu(); return true; }
  if (chatOpen) { chatOpen = false; drawChatBox(); return true; }
  if (editingLayout) { toggleEditLayout(); return true; }
  return false;
}

function setupBackButton() {
  let armed = false;
  const arm = () => { if (isMobile() && !armed) { armed = true; history.pushState({ porchlight: true }, ""); } };
  document.addEventListener("click", arm);   // (browsers only count steps made after a tap)
  window.addEventListener("popstate", () => {
    if (!armed) return;
    armed = false;
    // While Ana is teaching, back does nothing: closing windows could confuse the lesson
    if (tutorialLocked() || closeTopWindow()) arm();
    else history.back();                     // nothing to close: really leave
  });
}

// ---------------------------------------------------------
// THE KEYBOARD: iPhones put it OVER the page and don't tell the page its size.
// "visualViewport" is the part you still see; the rest is the keyboard.
// (Android makes the page smaller by itself: index.html, interactive-widget.)
// ---------------------------------------------------------
const keyboardUp = () => !!document.activeElement && document.activeElement.matches("input:not([type=range]):not([type=checkbox]), textarea");

// Not typing = no keyboard. (While the phone turns, its two sizes don't match for a moment, and that looked
// like a keyboard of 400 pixels that never went away.)
function measureKeyboard() {
  const view = window.visualViewport;
  const height = view && keyboardUp() ? Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)) : 0;
  document.body.style.setProperty("--kb", (height > 80 ? height : 0) + "px");
}

function setupKeyboard() {
  const view = window.visualViewport, typing = keyboardUp, update = measureKeyboard;
  if (view) { view.addEventListener("resize", update); view.addEventListener("scroll", update); }
  document.addEventListener("focusin", (event) => {
    update();
    // After the keyboard slid in: the box you're typing in comes into view
    if (isMobile() && typing()) setTimeout(() => event.target.isConnected && event.target.scrollIntoView({ block: "nearest" }), 350);
  });
  document.addEventListener("focusout", () => setTimeout(update, 50));
  // "Send" keeps the keyboard open, so you can write the next message. (Without this, the keyboard
  // closes when you touch the button, everything moves, and your tap misses it.)
  document.addEventListener("mousedown", (event) => {
    if (isMobile() && typing() && event.target.closest(".chat-form button, [data-chat-send]")) event.preventDefault();
  });
}

// ---------------------------------------------------------
// YOU TURNED THE PHONE (2026-12-28, a player: "after turning it sideways and back, the buttons don't work")
// While it turns, a phone can leave things half done: the finger that was touching never "lifts", the
// keyboard's height is measured with the old size, the page stays moved (iPhones), and then what
// you SEE and what you TOUCH are not in the same place. So, when it's done turning, everything starts clean.
// ---------------------------------------------------------
function settleAfterTurn(first) {
  // 0. The right layout: upright or sideways
  checkMobile();
  // 1. Nothing is being held any more (only the first time: later you may already be dragging again)
  if (first) releaseFingers();
  // 2. The page back in its corner (it never scrolls on a phone: mobile.css)
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = document.body.scrollTop = 0;
  // 3. The browser measures every fixed bar and window again (one pixel shorter for one frame)
  document.body.style.bottom = "1px";
  void document.body.offsetHeight;
  requestAnimationFrame(() => { document.body.style.bottom = ""; });
  // 4. The keyboard's space, with the new size
  measureKeyboard();
  camera.place = null;
}

// Ends every drag or press as if the finger had lifted
function releaseFingers() {
  endDrag();                                         // layout.js: furniture
  endBowlDrag();                                     // pets.js
  endCrateDrag();                                    // home.js
  endAppDrag();                                      // phone-home.js
  window.dispatchEvent(new Event("pointercancel"));  // phone.js: a phone that thinks it's pressed never redraws
}

function setupTurning() {
  let wide = window.innerWidth > window.innerHeight, timers = [];
  const turned = () => {
    checkMobile();             // first: a phone that lost its layout must get it back, not be skipped as "a computer"
    if (!isMobile()) return;
    timers.forEach(clearTimeout);
    timers = [150, 600, 1500].map((ms, i) => setTimeout(() => settleAfterTurn(i === 0), ms));   // phones finish turning at different moments
  };
  window.addEventListener("orientationchange", turned);
  window.addEventListener("resize", () => {   // (browsers without that event. The keyboard also resizes, but it doesn't change the width)
    const now = window.innerWidth > window.innerHeight;
    if (now !== wide && !keyboardUp()) { wide = now; turned(); }
  });
}

// ---------------------------------------------------------
// PUT IT ON THE HOME SCREEN (a "PWA": an installed website)
// The first screen has a button for it (the user: "the game gives a very cozy vibe when it's
// installed"), and the game's top bar too. Android gives us its own "Install" question; the
// others get short steps, with pictures of the buttons to look for, for THEIR browser.
// Already opened from the icon? No button.
// ---------------------------------------------------------
let installEvent = null;   // Android's question, kept until you tap our button

// The buttons people must find, as small pictures (16 × 16)
Object.assign(PIXEL_ICONS, {
  shareBox(p) {   // iPhone's Share: a box with an arrow going up
    const c = "#2f6fd6";
    p.rect(7, 1, 2, 9, c); p.rect(5, 3, 2, 2, c); p.rect(9, 3, 2, 2, c); p.rect(4, 4, 1, 1, c); p.rect(11, 4, 1, 1, c);
    p.rect(2, 7, 4, 2, c); p.rect(10, 7, 4, 2, c); p.rect(2, 7, 2, 8, c); p.rect(12, 7, 2, 8, c); p.rect(2, 13, 12, 2, c);
  },
  addBox(p) {     // "Add to Home Screen": a box with a plus
    const c = "#4a2c17";
    p.rect(3, 3, 10, 10, "#ffffff");
    p.rect(2, 2, 12, 2, c); p.rect(2, 12, 12, 2, c); p.rect(2, 2, 2, 12, c); p.rect(12, 2, 2, 12, c);
    p.rect(7, 5, 2, 6, c); p.rect(5, 7, 6, 2, c);
  },
  dotsDown(p) {   // Android's menu: ⋮
    for (const y of [2, 7, 12]) p.rect(7, y, 3, 3, "#4a2c17");
  },
  dotsSide(p) {   // the "more" button: ⋯
    for (const x of [2, 7, 12]) p.rect(x, 7, 3, 3, "#4a2c17");
  },
});

// Which phone and browser: the steps are different for each
function installKind() {
  const ua = navigator.userAgent;
  const iPhone = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|musical_ly|TikTok/.test(ua)) return "inApp";   // a link opened inside an app
  if (iPhone) return /CriOS|EdgiOS|FxiOS/.test(ua) ? "iPhoneOther" : "iPhone";
  if (/Android/.test(ua)) return /SamsungBrowser/.test(ua) ? "samsung" : "android";
  return "computer";
}

const isInstalled = () => window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone === true;

// One step: a number, what to do, and a picture of the button to look for
const installStep = (n, text, icon) => `<li class="install-step"><b class="install-n">${n}</b><span class="install-text">${text}</span>${icon ? `<span class="install-icon">${pixelIcon(icon)}</span>` : ""}</li>`;

function openInstall() {
  const popup = document.getElementById("install-popup");
  const kind = installKind();
  // On iPhone the icon gets its own, empty storage: a guest would start from zero there.
  // From the first screen, the best order is: install, open the icon, THEN make your account.
  const onTitle = !document.getElementById("title-screen").hidden;
  const guest = !onTitle && (typeof online === "undefined" || !online.user);
  const last = installStep("✓", onTitle ? "Open Porchlight from the new icon on your home screen, and make your account there."
    : "Open Porchlight from the new icon on your home screen.");
  const steps = {
    inApp: [installStep(1, "You opened the link inside an app. Tap the menu (at the top or bottom) and pick \"Open in browser\".", "dotsSide"),
      installStep(2, "In the browser, tap \"Put it on your phone\" again.")],
    iPhone: [installStep(1, "Tap the Share button at the bottom of the screen. (On some iPhones, tap ⋯ first.)", "shareBox"),
      installStep(2, "Scroll down and tap \"Add to Home Screen\".", "addBox"), installStep(3, "Tap \"Add\" at the top right."), last],
    iPhoneOther: [installStep(1, "Tap the Share button next to the address, at the top.", "shareBox"),
      installStep(2, "Tap \"Add to Home Screen\".", "addBox"), installStep(3, "Tap \"Add\"."), last],
    android: [installStep(1, "Tap the menu at the top right.", "dotsDown"),
      installStep(2, "Tap \"Add to Home screen\" or \"Install app\".", "addBox"), installStep(3, "Tap \"Install\" (or \"Add\")."), last],
    samsung: [installStep(1, "Tap the menu ☰ at the bottom right."), installStep(2, "Tap \"Add page to\", then \"Home screen\".", "addBox"), last],
    computer: [installStep(1, "Open this page on your phone to put it on the home screen."),
      installStep(2, "On this computer: click the install icon at the right of the address bar, or the browser's menu > \"Install Porchlight\".")],
  }[kind];
  popup.innerHTML = `
    <div class="popup-top"><b class="popup-title">📲 Porchlight on your phone</b><button id="install-close" class="gift-close" title="Close">✕</button></div>
    <p>Like an app: full screen, one tap away, cozy. It's free and takes almost no space.</p>
    ${guest ? `<p class="install-warning">Sign in first! Without an account, your progress may not come along.</p>` : ""}
    ${installEvent ? `<button id="install-now" class="craft-button">📲 Install Porchlight</button><p class="small">Or by hand:</p>` : ""}
    <ol class="install-steps">${steps.join("")}</ol>`;
  popup.hidden = false;
  track("install:open:" + kind);   // metrics.js: do people try? On which phones?
}

function setupInstall() {
  const popup = document.createElement("div");
  popup.id = "install-popup";
  popup.hidden = true;
  document.body.appendChild(popup);
  const button = document.createElement("button");
  button.id = "install-button";
  button.className = "hud-chip";
  button.textContent = "Install the game";
  document.querySelector("#hud .hud-right").append(button);
  button.hidden = isInstalled();

  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installEvent = event; });
  window.addEventListener("appinstalled", () => { button.hidden = true; popup.hidden = true; track("install:done"); document.querySelectorAll(".title-install").forEach((b) => b.remove()); });
  button.addEventListener("click", openInstall);
  popup.addEventListener("click", (event) => {
    if (event.target.closest("#install-close")) popup.hidden = true;
    if (event.target.closest("#install-now") && installEvent) {
      track("install:prompt");    // metrics.js
      installEvent.prompt();      // the phone asks "Install Porchlight?"
      installEvent = null;        // it can only be used once
      popup.hidden = true;
    }
  });
}

// ---------------------------------------------------------
// Setup (main.js calls this once, before Ana starts)
// ---------------------------------------------------------
function setupMobile() {
  setupHudMenu();
  setupChatButton();
  setupAdminButton();
  setupInstall();
  applyMobile();
  window.addEventListener("resize", () => { checkMobile(); camera.place = null; });
  setupCamera();
  setupTapWalking();
  setupTouchHints();
  setupBackButton();
  setupKeyboard();
  setupTurning();
}
