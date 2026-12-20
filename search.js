// =========================================================
// SEARCH (phone app): find any player by name or id
// Type part of a name ("ana") or an id ("1004" or "#1004").
// Each result shows the character, where they live and their last login,
// with a button to go to their neighborhood. There, their house blinks:
// click it to visit. Click the character to open their profile.
//
// Players who moved out (away 30+ days) still show up: their data is kept,
// but they have no house on the map until they come back.
//
// Later the SERVER will do the search (it has every player). Then this
// file only sends the text and shows what comes back.
// =========================================================

const SEARCH_MAX_LENGTH = 20;   // longer text is cut
const SEARCH_MAX_RESULTS = 10;  // don't fill the phone with 100 results

// What was searched last (not saved)
let searchQuery = "";

// Every player you can find: the made-up ones, and you
function everyPlayer() {
  return [myPlayer(), ...PLAYERS];
}

// The players that match a text: by id (digits) or by name (part of it, any case)
function searchPlayers(text) {
  const query = text.trim().toLowerCase();
  if (!query) return [];
  const digits = query.replace(/^#/, "");
  if (/^\d+$/.test(digits)) {
    return everyPlayer().filter((p) => String(p.playerId) === digits);
  }
  return everyPlayer().filter((p) => p.name.toLowerCase().includes(query)).slice(0, SEARCH_MAX_RESULTS);
}

// Reads the search box and searches (Search button or Enter)
function runSearch() {
  const input = document.getElementById("search-input");
  if (!input) return;
  searchQuery = input.value.slice(0, SEARCH_MAX_LENGTH);
  input.blur();          // stop typing, so the phone can redraw (phone.js)
  refreshPhone();
  if (realFriendsOn()) searchRealPlayers(searchQuery).then(refreshPhone);   // real-friends.js: the server searches
}

// One result: portrait, name, id, where, last login, visit button
function drawSearchResult(player) {
  const portrait = getCharacterPicture("down", "stand", false, player.look, "healthy");
  const movedOut = !player.mine && isMovedOut(player);
  const status = player.mine ? "active" : activityStatus(player.lastLogin);
  const seen = player.mine ? "online" : timeAgo(player.lastLogin);
  const button = player.mine
    ? `<button class="craft-button" data-visit-nh="${player.neighborhood}" data-visit-house="me">Your neighborhood</button>`
    : movedOut
      ? `<p class="small">Moved out · data stored. Their house comes back when they do.</p>`
      : `<button class="craft-button" data-visit-nh="${player.neighborhood}" data-visit-house="${player.id}">Visit neighborhood</button>`;

  // escapeHtml: a name is player text, so it must never become HTML (phone.js)
  return `
    <div class="search-result ${movedOut ? "moved-out" : ""}">
      <button class="portrait-button" data-profile="${player.id}" title="Open profile">
        <img class="search-portrait" src="${portrait}" alt="">
      </button>
      <div class="search-info">
        <b>${escapeHtml(player.name)}${player.mine ? " (you)" : ""}</b>${botTag(player)} <span class="small">#${player.playerId}</span>
        <div class="small">${pixelIcon("map")} ${neighborhoodName(player.neighborhood)}</div>
        <div class="small"><span class="status-dot ${status}"></span> Last login: ${seen}</div>
        ${button}
      </div>
    </div>`;
}

// The app's screen (phone.js calls this)
function drawSearchApp() {
  // A player's profile is open? ("player:n3", set by the click in phone.js)
  if (appSection && appSection.startsWith("player:")) {
    const id = appSection.slice(7);
    const player = everyPlayer().find((p) => p.id === id);   // find(): only real ids
    if (player) return drawPlayerProfile(player);
    const person = findRealPerson(id);                         // real-friends.js: a real player
    if (person) return drawRealProfile(person);
  }
  const results = searchPlayers(searchQuery);
  let list;
  if (!searchQuery.trim()) list = `<p class="small">Type a name or an id, like "Ana" or "#1003".</p>`;
  else if (!results.length) list = `<p class="small">Nobody found for "${escapeHtml(searchQuery)}".</p>`;
  else list = results.map(drawSearchResult).join("");
  // Signed in: real players from the server too (real-friends.js)
  if (realFriendsOn() && realFriends.results && realFriends.results.length && searchQuery.trim()) {
    const town = results.length ? `<h3>🏘️ In town</h3>` + list : "";
    list = `<h3>🌍 Real players</h3>` + realFriends.results.map((p) => realPersonRow(p)).join("") + town;
  }

  // Not signed in: real players can't show up. Say so (players' feedback 2026-12-15: "I can't find my friends")
  const offline = online.backend && !online.user
    ? `<p class="small"><b>Looking for a real friend?</b> Sign in first (the cloud button at the top).</p>` : "";
  const failed = realFriendsOn() && realFriends.error && searchQuery.trim() ? `<p class="small search-error">${realFriends.error}</p>` : "";
  return `
    ${offline}
    <div class="name-row">
      <input id="search-input" maxlength="${SEARCH_MAX_LENGTH}" value="${escapeHtml(searchQuery)}"
        placeholder="Name or #id" aria-label="Search players" autocomplete="off">
      <button class="craft-button" data-search>${pixelIcon("search")}</button>
    </div>
    ${realFriendsOn() ? `<p class="small">Your id is <b>#${state.playerId}</b>: tell it to your friends!</p>` : ""}
    ${failed}
    ${list}`;
}

// The "Visit neighborhood" button: close the phone, show the map, make the house blink
function visitFromSearch(neighborhoodId, houseId) {
  if (houseId !== "me" && !findHouse(houseId)) return;   // moved out (or a fake id)
  togglePhone();
  showNeighborhood(neighborhoodId, houseId);              // neighborhood.js checks the id
  if (houseId !== "me") showMessage("Their house is blinking: click it to visit!");
}

// Someone's public profile: like your Profile app, but only what others may see
// (no gold, no health). escapeHtml: names and "About me" are player text.
function drawPlayerProfile(player) {
  const house = withHouseInfo(player);                   // visits and likes
  const trait = RULES.traits.find((t) => t.id === player.specialty);
  const job = RULES.professions[professionOf(player)];   // election.js
  const movedOut = !player.mine && isMovedOut(player);
  const status = player.mine ? "active" : activityStatus(player.lastLogin);
  return `
    <h3>${escapeHtml(player.name)}${player.mine ? " (you)" : ""}${botTag(player)}</h3>
    ${profileCard(getCharacterPicture("down", "stand", false, player.look, "healthy"), `
      <li><span>${pixelIcon("profession")} Profession</span> <b>${job.name}</b></li>
      <li><span>⭐ Specialty</span> <b>${trait ? trait.icon + " " + trait.name : "None yet"}</b></li>
      <li><span>${pixelIcon("profile")} Player id</span> <b>#${player.playerId}</b></li>
      <li><span>${pixelIcon("map")} Lives in</span> <b>${movedOut ? "Moved out" : neighborhoodName(player.neighborhood)}</b></li>
      <li><span><span class="status-dot ${status}"></span> Last login</span> <b>${player.mine ? "online" : timeAgo(player.lastLogin)}</b></li>
      <li><span>${pixelIcon("visits")} Visits</span> <b>${house.visits}</b></li>
      <li><span>${pixelIcon("like")} Likes</span> <b>${house.likes}</b></li>
      <li><span>${pixelIcon("heart")} Hearts</span> <b>${player.hearts}</b></li>
      ${player.personality ? `<li><span>${PERSONALITIES[player.personality].icon} Personality</span> <b>${PERSONALITIES[player.personality].name}</b></li>
      <li><span>🎂 Birthday</span> <b>${birthdayText(player)}</b></li>` : ""}`)}
    ${!player.mine && isStreetNeighbor(player.id) ? `<button class="craft-button" data-talk="${player.id}">💬 Talk · ${friendshipHearts(player.id)}</button>` : ""}
    ${movedOut ? `<p class="small">Moved out · data stored.</p>`
      : `<button class="craft-button" data-visit-nh="${player.neighborhood}" data-visit-house="${player.id}">Visit neighborhood</button>`}
    ${player.mine ? "" : `
      <div class="profile-actions">
        <button class="craft-button" data-dm-open="${player.id}">${pixelIcon("messages")} Message</button>
        ${friendButton(player.id)}
      </div>`}
    <h3>About me</h3>
    <p class="about-me">${player.bio ? escapeHtml(player.bio) : "<i>Nothing here yet.</i>"}</p>`;
}
