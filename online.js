// =========================================================
// ONLINE (multiplayer M1, 2026-12-12): accounts and the cloud save
//
// Without an account you play as a GUEST: the game lives in this
// browser only (localStorage), like before.
// With an account, the game is ALSO saved in the cloud (Supabase),
// so it follows you to any device, and (M2+) friends can visit you.
//
// The rest of the game never talks to Supabase directly: it all goes
// through "online.backend" below. Tests use a fake backend with the
// same functions, and changing service later = rewriting one object.
//
// SECURITY:
//   - The save is still edited in the browser, so a player could cheat
//     THEIR OWN game. The database only lets each player touch their own
//     row (supabase/01-saves.sql), so nobody can touch someone else's.
//     Moving the game rules to the server is roadmap step 9, part 2.
//   - Emails, passwords and error messages are shown as TEXT, never HTML.
//   - The password goes straight to Supabase (it stores only a hash);
//     the game never saves it.
// =========================================================

const CLOUD_SAVE_SECONDS = 30;   // upload the game at most this often (a technical timer, not a game rule)
const LOADED_FROM_CLOUD_KEY = "porchlight-loaded-from-cloud";   // a note for after the reload

let online = {
  backend: null,        // null = offline only (no settings in online-config.js)
  user: null,           // the signed-in player ({ id, email }), or null for a guest
  clockOffset: 0,       // server clock - device clock, in ms
  lastUploaded: "",     // the save text we sent last (don't send the same twice)
  lastUploadAt: 0,
  busy: false,
  status: "",           // a short line in the panel ("Wrong password", ...)
  choice: null,         // the cloud save waiting for the player to choose (see askWhichGame)
};

// ---------------------------------------------------------
// The real backend: Supabase (lib/supabase.js, a pinned copy of supabase-js)
// ---------------------------------------------------------
function makeSupabaseBackend(config) {
  const client = supabase.createClient(config.url, config.key);
  const check = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async currentUser() {
      const session = check(await client.auth.getSession()).session;
      return session ? session.user : null;
    },
    async signUp(email, password) {
      const data = check(await client.auth.signUp({ email, password }));
      // "Confirm email" turned on in Supabase = no session until they click the email
      if (!data.session) throw new Error("Check your email to confirm your account, then sign in.");
      return data.user;
    },
    async signIn(email, password) {
      return check(await client.auth.signInWithPassword({ email, password })).user;
    },
    async signOut() { await client.auth.signOut(); },
    // The database answers only with OUR row (Row Level Security), so no filter needed
    async loadSave() { return check(await client.from("saves").select("data, updated_at").maybeSingle()); },
    async writeSave(userId, save) { check(await client.from("saves").upsert({ user_id: userId, data: save })); },
    async serverTime() { return Date.parse(check(await client.rpc("server_now"))); },
  };
}

// A fake backend that keeps everything in memory, for tests (and to try the
// panel in dev mode without a database: index.html?dev&fakeonline).
function makeFakeBackend() {
  const fake = { users: {}, saves: {}, session: null, clockOffset: 0 };
  return {
    fake,
    async currentUser() { return fake.session; },
    async signUp(email, password) {
      if (fake.users[email]) throw new Error("User already registered");
      fake.users[email] = { id: "fake-" + Object.keys(fake.users).length, email, password };
      return (fake.session = { id: fake.users[email].id, email });
    },
    async signIn(email, password) {
      const user = fake.users[email];
      if (!user || user.password !== password) throw new Error("Invalid login credentials");
      return (fake.session = { id: user.id, email });
    },
    async signOut() { fake.session = null; },
    async loadSave() { return fake.saves[fake.session.id] || null; },
    async writeSave(userId, save) {
      if (!fake.session || userId !== fake.session.id) throw new Error("not allowed");   // like the RLS rule
      fake.saves[userId] = { data: JSON.parse(JSON.stringify(save)), updated_at: new Date(Date.now() + fake.clockOffset).toISOString() };
    },
    async serverTime() { return Date.now() + fake.clockOffset; },
  };
}

// SECURITY: refuse a SECRET key by mistake. It skips every security rule,
// so in the browser anyone could read or delete every player's game.
function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try { return JSON.parse(atob(key.split(".")[1])).role === "service_role"; }   // the old JWT keys
  catch (error) { return false; }
}

// ---------------------------------------------------------
// Signing in and out
// ---------------------------------------------------------
// The server's time (device time + the difference measured at sign-in)
function serverNow() {
  return Date.now() + online.clockOffset;
}

async function onlineSignIn(email, password, create) {
  online.status = create ? "Creating your account..." : "Signing in...";
  drawAccountPanel();
  try {
    const user = create ? await online.backend.signUp(email, password) : await online.backend.signIn(email, password);
    await afterSignIn(user);
  } catch (error) {
    online.status = String(error.message || error);
  }
  drawAccountPanel();
}

async function onlineSignOut() {
  await uploadSave(false);   // the last changes first
  await online.backend.signOut();
  online.user = null;
  online.status = "Signed out. You can keep playing on this device.";
  updateAccountButton();
  drawAccountPanel();
}

// Right after signing in (or on load, if still signed in):
// which game is the real one, this device's or the cloud's?
async function afterSignIn(user) {
  online.user = user;
  online.clockOffset = (await online.backend.serverTime()) - Date.now();
  const cloud = await online.backend.loadSave();
  online.status = "";
  updateAccountButton();

  // 1. No game in the cloud yet: this device's game becomes your online game
  if (!cloud) return claimThisGame();

  // 2. This device's game is ANOTHER account's or a guest game: never overwrite
  //    something silently, ask (unless this device's game is brand new)
  if (state.cloudUserId !== user.id) {
    if (isFreshGame()) return loadCloudGame(cloud);
    online.choice = cloud;
    document.getElementById("account-panel").hidden = false;
    drawAccountPanel();
    return;
  }

  // 3. The same account: the newest game wins (both times in the server's clock)
  const cloudTime = Date.parse(cloud.updated_at);
  const localTime = (state.savedAt || 0) + online.clockOffset;
  if (cloudTime > localTime + 5000) return loadCloudGame(cloud);
  return uploadSave(true);
}

// A game that's barely started (a new device): nothing to lose
function isFreshGame() {
  return state.tutorial && state.tutorial.step !== "done" && playerLevel() <= 1;
}

function claimThisGame() {
  state.cloudUserId = online.user.id;
  saveState();
  online.choice = null;
  return uploadSave(true);
}

// Puts the cloud game in this browser and restarts the page, so every
// part of the game starts fresh from it (loadState checks it like any save).
function loadCloudGame(cloud) {
  savesPaused = true;   // state.js: the old game must not save over it while the page reloads
  const save = cloud.data;
  save.cloudUserId = online.user.id;
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  sessionStorage.setItem(LOADED_FROM_CLOUD_KEY, "1");
  location.reload();
}

// ---------------------------------------------------------
// The cloud save: every 30 seconds (if something changed) and when you leave the tab
// ---------------------------------------------------------
async function uploadSave(force) {
  if (!online.user || online.busy || online.choice || state.cloudUserId !== online.user.id) return;
  const text = JSON.stringify(state);
  if (!force && text === online.lastUploaded) return;
  online.busy = true;
  try {
    await online.backend.writeSave(online.user.id, state);
    online.lastUploaded = text;
    online.lastUploadAt = Date.now();
    if (online.status.startsWith("Couldn't")) online.status = "";
  } catch (error) {
    online.status = "Couldn't save online (no internet?). Your game is safe on this device; trying again soon.";
  }
  online.busy = false;
  if (!document.getElementById("account-panel").hidden) drawAccountPanel();
}

// ---------------------------------------------------------
// The account button (HUD) and its panel
// ---------------------------------------------------------
Object.assign(PIXEL_ICONS, {
  // A white cloud (guest)...
  cloud(p) {
    p.ellipse(6, 9, 4, 3, "#c9d6e3");
    p.ellipse(10, 8, 4, 4, "#c9d6e3");
    p.ellipse(6, 8, 3, 3, "#ffffff");
    p.ellipse(10, 7, 3, 3, "#ffffff");
    p.rect(3, 9, 10, 3, "#ffffff");
    p.rect(3, 12, 10, 1, "#9fb2c6");
  },
  // ...with a green check (signed in, saved online)
  cloudOn(p) {
    PIXEL_ICONS.cloud(p);
    p.rect(6, 9, 1, 2, "#3f9a4a");
    p.rect(7, 10, 1, 2, "#3f9a4a");
    p.rect(8, 8, 1, 3, "#3f9a4a");
    p.rect(9, 7, 1, 2, "#3f9a4a");
  },
});

function updateAccountButton() {
  const button = document.getElementById("account-button");
  button.hidden = !online.backend;
  button.innerHTML = pixelIcon(online.user ? "cloudOn" : "cloud");
  button.title = online.user ? "Signed in: your game is saved online" : "Play online: sign in";
}

// Builds the panel from fixed HTML, then puts every player text in with textContent
function drawAccountPanel() {
  const panel = document.getElementById("account-panel");
  if (online.choice) return drawChoice(panel);
  if (online.user) {
    const ago = online.lastUploadAt ? timeAgo(online.lastUploadAt) : "not yet";
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloudOn")} Online</b></div>
      <p>Signed in as <b class="account-email"></b></p>
      <p class="small">Your game is saved online every ${CLOUD_SAVE_SECONDS} seconds. Last save: <span class="account-ago"></span></p>
      <p class="account-status small"></p>
      <div class="account-buttons"><button type="button" data-account="save">Save now</button><button type="button" data-account="signout">Sign out</button></div>`;
    panel.querySelector(".account-email").textContent = online.user.email;
    panel.querySelector(".account-ago").textContent = ago;
  } else {
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloud")} Play online</b></div>
      <p class="small">With an account your game is saved online (play on any device), and soon your friends can visit you.</p>
      <form class="account-form">
        <input name="email" type="email" placeholder="Email" autocomplete="email" required maxlength="200">
        <input name="password" type="password" placeholder="Password (8+ letters)" autocomplete="current-password" required minlength="8" maxlength="72">
        <div class="account-buttons">
          <button type="submit" data-account="signin">Sign in</button>
          <button type="submit" data-account="create">Create account</button>
        </div>
      </form>
      <p class="account-status small"></p>`;
  }
  panel.querySelector(".account-status").textContent = online.status;
}

// This device has a game AND the account has another one: the player chooses
function drawChoice(panel) {
  const cloudLevel = levelOfSave(online.choice.data);
  panel.innerHTML = `
    <div class="popup-top"><b class="popup-title">${pixelIcon("cloud")} Which game?</b></div>
    <p>Your account already has a game online, and this device has another one.</p>
    <div class="account-buttons account-choice">
      <button type="button" data-account="usecloud">Load my online game<br><span class="small account-cloud"></span></button>
      <button type="button" data-account="usedevice">Keep this device's game<br><span class="small account-device"></span></button>
    </div>
    <p class="small">The one you don't pick is replaced.</p>`;
  panel.querySelector(".account-cloud").textContent = `Level ${cloudLevel}, saved ${timeAgo(Date.parse(online.choice.updated_at) - online.clockOffset)}`;
  panel.querySelector(".account-device").textContent = `Level ${playerLevel()}, here`;
}

// The player level of a save that isn't loaded (like playerLevel in unlocks.js).
// The cloud save is player data: check it's an object before reading it.
function levelOfSave(save) {
  const traits = save && save.traits && typeof save.traits === "object" ? save.traits : {};
  return getPlayerLevel(getPlayerXp(traits));   // game-rules.js
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
async function setupOnline() {
  const fakeForDev = DEV_MODE && new URLSearchParams(location.search).has("fakeonline");
  if (fakeForDev) online.backend = makeFakeBackend();
  else if (ONLINE_CONFIG.url && ONLINE_CONFIG.key && typeof supabase !== "undefined") {
    if (isSecretKey(ONLINE_CONFIG.key)) console.error("online-config.js has a SECRET key! Use the publishable (anon) key. Online is off.");
    else online.backend = makeSupabaseBackend(ONLINE_CONFIG);
  }
  updateAccountButton();
  if (!online.backend) return;   // offline only

  const panel = document.getElementById("account-panel");
  document.getElementById("account-button").addEventListener("click", (event) => {
    event.stopPropagation();
    panel.hidden = !panel.hidden;
    if (!panel.hidden) drawAccountPanel();
  });
  document.addEventListener("click", (event) => {
    // Clicks outside close it (but not while it asks which game to keep)
    if (!panel.hidden && !online.choice && !panel.contains(event.target) && event.target.isConnected) panel.hidden = true;
  });
  panel.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    const create = event.submitter && event.submitter.dataset.account === "create";
    onlineSignIn(form.email.value.trim(), form.password.value, create);
  });
  panel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-account]");
    if (!button || button.type === "submit") return;
    const action = button.dataset.account;
    if (action === "save") uploadSave(true).then(drawAccountPanel);
    if (action === "signout") onlineSignOut();
    if (action === "usecloud") loadCloudGame(online.choice);
    if (action === "usedevice") claimThisGame().then(() => { panel.hidden = true; });
  });

  setInterval(() => uploadSave(false), CLOUD_SAVE_SECONDS * 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) uploadSave(false); });

  // Just loaded the online game (loadCloudGame reloaded the page)? Say so.
  if (sessionStorage.getItem(LOADED_FROM_CLOUD_KEY)) {
    sessionStorage.removeItem(LOADED_FROM_CLOUD_KEY);
    showMessage("Loaded your online game.");
  }
  // Still signed in from last time? (Supabase keeps the session in this browser)
  try {
    const user = await online.backend.currentUser();
    if (user) await afterSignIn(user);
  } catch (error) {
    online.status = "Couldn't reach the online save. Playing on this device for now.";
  }
}
