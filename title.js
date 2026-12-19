// =========================================================
// THE TITLE SCREEN (multiplayer M1, 2026-12-12)
// The first thing you see: a house at dusk with its porch light on,
// fireflies (snow in winter), smoke from the chimney, you waving on
// the porch and a dog trotting on the lawn. Then: sign in, create an
// account, or play as a guest.
//
// It's the game's own yard picture (sprites-yard.js), so it always
// matches the game: your house colors, the season, the holiday.
// Shown once per browser tab (a reload goes straight to the game).
//
// GUESTS (2026-12-18): "Play as a guest" first says what a guest can't do (nothing online),
// and suggests an account. A guest can come back here any time, even in the middle of Ana's
// tour (the door button at the top, goToFirstScreen), and then go on without her.
//
// SECURITY: the email is put in with textContent (never HTML).
// =========================================================

const TITLE_SEEN_KEY = "porchlight-entered";   // sessionStorage: this tab already went in
const GUEST_KEY = "porchlight-guest";          // localStorage: this guest read what a guest can't do
const TITLE_SKY = 110;                         // extra sky above the yard picture (world pixels), room for the name
const TITLE_HEIGHT = WORLD.height + TITLE_SKY; // the scene is 640 x 510

let titleTimers = [];

// World pixels (the yard picture) -> % of the title scene
const titleX = (x) => (x / WORLD.width) * 100 + "%";
const titleY = (y) => ((y + TITLE_SKY) / TITLE_HEIGHT) * 100 + "%";

// Puts a picture (or an empty div) in the scene at world pixels x, y
function titleSprite(scene, className, x, y, w, h, src) {
  const el = document.createElement(src ? "img" : "div");
  el.className = className;
  if (src) { el.src = src; el.alt = ""; }
  el.style.left = titleX(x);
  el.style.top = titleY(y);
  el.style.width = (w / WORLD.width) * 100 + "%";
  el.style.height = (h / TITLE_HEIGHT) * 100 + "%";
  scene.appendChild(el);
  return el;
}

// The porch lamp next to the door: a little lantern
function porchLampPicture() {
  return cachedPicture("title-lamp", 8, 12, (p) => {
    p.rect(3, 0, 2, 2, "#2b2d42");          // the hook
    p.rect(1, 2, 6, 1, "#2b2d42");          // the cap
    p.rect(1, 3, 6, 7, "#2b2d42");
    p.rect(2, 4, 4, 5, "#ffe9a8");          // the warm glass
    p.rect(3, 5, 2, 3, "#fff8d6");
    p.rect(2, 10, 4, 1, "#2b2d42");
  });
}

// ---------------------------------------------------------
// The scene
// ---------------------------------------------------------
function drawTitleScene(scene) {
  scene.innerHTML = "";
  const season = currentSeason();                       // seasons.js
  // Your house, but at least level 4 so it has a PORCH (the game's name!)
  const house = { ...myHouseLook(), level: Math.max(4, myHouseLook().level), building: false };
  scene.style.background = SKY_TIMES.dusk.bands[0];     // the extra sky on top
  const yard = drawYardPicture(house, "sunny", null, season, currentEventId(), "dusk");
  const lights = lastPictureLights;                     // pixel-art.js: the lit windows
  titleSprite(scene, "title-yard", 0, 0, WORLD.width, WORLD.height, yard);
  // The evening light over everything (like the game's dusk tint), so the lamps can shine
  titleSprite(scene, "title-tint", 0, -TITLE_SKY, WORLD.width, TITLE_HEIGHT);

  // Warm glows over the lit windows, and a bigger one for the porch lamp (it "breathes")
  for (const l of lights) titleSprite(scene, "title-glow", l.x - l.w * 0.6, l.y - l.h * 0.6, l.w * 2.2, l.h * 2.2);
  titleSprite(scene, "title-glow porch", 286, 100, 140, 130);
  titleSprite(scene, "title-lamp", 352, 150, 8, 12, porchLampPicture());

  // Chimney smoke: three soft puffs that rise and fade, one after the other
  for (let i = 0; i < 3; i++) {
    const puff = titleSprite(scene, "title-smoke", 396, 20, 14, 14);
    puff.style.animationDelay = i * 1.6 + "s";
  }

  // You, on the porch, waving now and then
  const me = titleSprite(scene, "title-me", 268, 180, 32, 48, getCharacterPicture("down", "stand"));
  let tick = 0;
  titleTimers.push(setInterval(() => {
    tick = (tick + 1) % 16;                             // wave for 8 frames, then rest for 8
    me.src = tick < 8 ? getCharacterPicture("down", "wave:" + (tick % 2)) : getCharacterPicture("down", "stand");
  }, 350));

  // A dog trotting back and forth on the lawn (on the left: the card covers the middle)
  const dog = { species: "dog", coat: "golden" };
  const dogEl = titleSprite(scene, "title-dog", 60, 262, 28 * 1.3, 20 * 1.3, petImage(dog));
  let dogX = 60, dogDir = 1, step = 0;
  titleTimers.push(setInterval(() => {
    dogX += dogDir * 2;
    if (dogX > 200 || dogX < 40) dogDir = -dogDir;
    step = (step + 1) % 2;
    dogEl.src = petImage(dog, step);
    dogEl.style.left = titleX(dogX);
    dogEl.style.transform = dogDir < 0 ? "scaleX(-1)" : "";
  }, 160));

  // Snow in winter, fireflies the rest of the year
  const winter = season === "winter";
  for (let i = 0; i < (winter ? 46 : 18); i++) {
    const x = Math.floor(hash(i * 5.7) * 620) + 10;
    const y = winter ? -TITLE_SKY - 10 : 140 + Math.floor(hash(i * 2.3) * 190);
    const bit = titleSprite(scene, winter ? "title-snow" : "title-firefly", x, y, 3, 3);
    bit.style.animationDelay = -(hash(i * 9.1) * 8).toFixed(2) + "s";       // already moving when you arrive
    bit.style.animationDuration = (5 + hash(i * 3.3) * 5).toFixed(2) + "s";
  }
}

// ---------------------------------------------------------
// The card: sign in / create account / play
// ---------------------------------------------------------
let titleCreating = false;   // the card's form: false = sign in, true = create an account (one more box)

function drawTitleCard(card) {
  if (!online.backend) {
    // No online settings: just play
    card.innerHTML = `<button type="button" class="title-play" data-title="play">Play</button>`;
    return;
  }
  if (online.user) {
    card.innerHTML = `
      <p class="title-hello">Welcome back,<br><b class="title-email"></b></p>
      <button type="button" class="title-play" data-title="play">Play</button>
      <button type="button" class="title-link" data-title="signout">Not you? Sign out</button>`;
    card.querySelector(".title-email").textContent = online.user.email;
    return;
  }
  // Came from a friend's invite link (live.js): say so, it's why you're here
  const invite = pendingInvite() ? `<p class="title-invite">🏮 A friend invited you to their street!<br>Create an account (or sign in) to move in.</p>` : "";
  card.innerHTML = `${invite}
    <form class="title-form">
      ${accountFields(titleCreating)}
      <div class="title-buttons">
        ${titleCreating ? `<button type="submit" class="title-play" data-title="create">Create account</button>
        <button type="button" data-title="havelogin">I have an account</button>`
        : `<button type="submit" class="title-play" data-title="signin">Sign in</button>
        <button type="button" data-title="newlogin">Create account</button>`}
      </div>
    </form>
    <p class="title-status"></p>
    <p class="title-privacy small">The game counts what players do (like trips and mini-games) to get better. Never your email or messages.</p>
    <button type="button" class="title-link" data-title="guest">Play as a guest <span class="small">(no online play)</span></button>`;
  card.querySelector(".title-status").textContent = online.status;
}

// Before playing as a guest: what you get, what you don't (2026-12-18)
function drawGuestCard(card) {
  // You left in the middle of Ana's tour? Then you can also go on without it
  const canSkip = tutorialActive() && state.tutorial.named;   // tutorial.js
  card.innerHTML = `
    <h2 class="guest-title">Playing as a guest</h2>
    <ul class="guest-list">
      <li>🏠 Your home, trips, crafting and pets: all yours to play.</li>
      <li class="no">🔒 <b>No online multiplayer</b>: no street with your friends, no visits, gifts or games together.</li>
      <li class="no">📱 Your game is saved on this device only.</li>
    </ul>
    <button type="button" class="title-play" data-title="account">Create a free account</button>
    <div class="title-buttons">
      <button type="button" data-title="guestplay">Continue as a guest</button>
      ${canSkip ? `<button type="button" data-title="guestskip">Continue, skip Ana's tour</button>` : ""}
    </div>
    <p class="small guest-later">Changed your mind later? Create an account any time: your game comes with you.</p>`;
}

// The door button (guests): back to the first screen, whatever you were doing. The game stays saved here.
async function goToFirstScreen() {
  const sure = await askPlayer((tutorialActive() ? "Leave Ana's tour and go back to the first screen? She'll wait for you right here. " : "Go back to the first screen? ")
    + "Your game stays saved on this device. Guests can't play online: to live next to your friends, create an account there.",
    { yes: "Go back", no: "Keep playing" });   // ui-polish.js
  if (!sure) return;
  track("guest:exit");   // metrics.js
  saveState();
  sessionStorage.removeItem(TITLE_SEEN_KEY);
  location.reload();
}

// Who sees the door button: guests only (an account has "Sign out")
function updateExitButton() {
  document.getElementById("exit-button").hidden = !online.backend || !!online.user;
}

function setupExitButton() {
  const button = document.getElementById("exit-button");
  button.innerHTML = pixelIcon("exit");
  button.dataset.label = LANG === "pt" ? "Voltar para a tela inicial" : "Back to the first screen";   // (phones show it: mobile.css)
  button.addEventListener("click", goToFirstScreen);
}
Object.assign(PIXEL_ICONS, {
  exit(p) {   // an open door and an arrow going out
    p.rect(1, 1, 8, 14, "#7a4a24"); p.rect(2, 2, 6, 12, "#c98b4f"); p.px(6, 8, "#ffd35a");
    p.rect(8, 7, 5, 2, "#3f9a4a"); p.rect(11, 5, 1, 6, "#3f9a4a"); p.rect(12, 6, 1, 4, "#3f9a4a"); p.rect(13, 7, 2, 2, "#3f9a4a");
  },
});

// Into the game: the title fades away and stops its animations
function enterGame() {
  const screen = document.getElementById("title-screen");
  sessionStorage.setItem(TITLE_SEEN_KEY, "1");
  titleTimers.forEach(clearInterval);
  titleTimers = [];
  if (arrivalWaiting()) return playArrival(screen, leaveTitle);   // arrival.js: a new player moves in first
  leaveTitle();
}

function leaveTitle() {
  const screen = document.getElementById("title-screen");
  screen.classList.add("leaving");
  setTimeout(() => {
    screen.hidden = true;
    screen.innerHTML = "";
    tutorialTick();   // tutorial.js: Ana starts talking right away
  }, 700);
}

// main.js calls this with setupOnline()'s promise: the card waits until we
// know if you're still signed in (no flash of the wrong buttons)
function setupTitle(onlineReady) {
  const screen = document.getElementById("title-screen");
  setupExitButton();
  // Already went in on this tab (a reload, or the online game just loaded)
  if (sessionStorage.getItem(TITLE_SEEN_KEY) || sessionStorage.getItem(LOADED_FROM_CLOUD_KEY)) {
    sessionStorage.setItem(TITLE_SEEN_KEY, "1");
    return;
  }
  screen.innerHTML = `
    <div class="title-scene"></div>
    <div class="title-top">
      <h1 class="title-name">Porchlight</h1>
      <p class="title-tagline">A cozy street where neighbors need each other</p>
      ${isMobile() && !isInstalled() ? `<button type="button" class="title-install">📲 <span>Put it on your phone</span></button>` : ""}
    </div>
    <div class="title-lang">${languagePickerHtml()}</div>
    <div class="title-card"><p class="title-hello">...</p></div>`;
  screen.hidden = false;
  drawTitleScene(screen.querySelector(".title-scene"));
  const card = screen.querySelector(".title-card");
  titleCreating = !!pendingInvite();   // came from a friend's link: you most likely need an account
  Promise.resolve(onlineReady).finally(() => drawTitleCard(card));

  // mobile.js: the steps to put the game on the home screen (above the title screen)
  const install = screen.querySelector(".title-install");
  if (install) install.addEventListener("click", openInstall);

  card.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const create = titleCreating, typo = passwordTypo(form);   // online.js
    card.querySelector(".title-status").textContent = typo;
    if (typo) return form.again.select();                // everything you typed stays there
    form.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    card.querySelector(".title-status").textContent = create ? "Creating your account..." : "Signing in...";
    await onlineSignIn(form.email.value.trim(), form.password.value, create);   // online.js
    if (online.user) return enterGame();
    drawTitleCard(card);                                 // shows what went wrong
    card.querySelector("[name=email]").value = form.email.value;
  });
  card.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-title]");
    if (!button || button.type === "submit") return;
    const action = button.dataset.title;
    if (action === "play") enterGame();
    // (you already know, and Ana's tour is over? Straight in)
    if (action === "guest") localStorage.getItem(GUEST_KEY) && !tutorialActive() ? enterGame() : drawGuestCard(card);
    if (["account", "newlogin", "havelogin"].includes(action)) {   // the form to sign in, or to create an account
      const old = card.querySelector("[name=email]"), email = old ? old.value : "";
      titleCreating = action !== "havelogin";
      online.status = "";
      drawTitleCard(card);
      card.querySelector("[name=email]").value = email;
      card.querySelector(email ? "[name=password]" : "[name=email]").focus();
    }
    if (action === "guestplay") { localStorage.setItem(GUEST_KEY, "1"); track("guest:play"); enterGame(); }
    if (action === "guestskip") { localStorage.setItem(GUEST_KEY, "1"); track("guest:skip"); endTutorial(false); enterGame(); }   // tutorial.js
    if (action === "signout") { await onlineSignOut(); online.status = ""; drawTitleCard(card); }
  });
}
