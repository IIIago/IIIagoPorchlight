// =========================================================
// VISITING A FRIEND'S STREET (2026-12-18, players' idea)
// "You are not my neighbor, but you are welcome here!" A friend who lives on ANOTHER street can
// see yours: the map with everyone's houses, their yards from outside, and your park, where you
// swing, ride, picnic and wave together, live. They are GUESTS:
//   - they can't give to the street's projects, and they don't move in
//   - they see the neighbors' houses from outside; going IN (and using the furniture) is for friends
//   - "Invite" sends a friend a little invitation; friends can also come by without one.
//   - since 2026-12-21 every street is in the same city: ANYBODY can look at any street from the city
//     map (visitCityStreet), also without a friend there
// Where: the city map, Porch › My street ("Visits between streets"), a friend's row in the Friends app, a
// friend's yard (the wooden sign).
//
// How it works: "guestStreet" holds the street we're visiting (null = we're at home). The map and the
// park (neighborhood.js, street.js, park-together.js) draw it instead of ours, and it's forgotten as
// soon as we go anywhere else (scenes.js calls leaveGuestStreet).
//
// SECURITY (supabase/19-helpers-street-visits.sql and 26-city-careers.sql): the server never sends
// the street's invite CODE (who has it can move in) nor the rooms, "About me" and gardens of people who
// aren't our friends. Someone the host removed can't come.
// Houses are other players' data: cleanFriend rebuilds them, like always.
// =========================================================

const GUEST_STREET = "guest";     // its id on the map, next to the NEIGHBORHOODS (neighborhood.js)

let guestStreet = null;           // { host, visitId, name, merry, projects, houses, bots, city } or null (city: we came from the city map)
let goingToGuestPark = false;     // the park scene is for both: this says "theirs"
let streetInvites = [];           // friends who invited us: { from (id), name, street } (not saved)

// The street's name, or a friendly one (it goes into HTML: cleanStreetName keeps only safe letters)
const guestStreetName = () => (guestStreet && guestStreet.name) || (guestStreet && guestStreet.city ? "A street in the city" : "Your friend's street");

// A house on the street we're visiting (a player's, or a made-up neighbor's)
const guestHouse = (id) => (guestStreet && [...guestStreet.houses, ...guestStreet.bots].find((house) => house.id === id)) || null;
// ...whose owner isn't our friend (nor our neighbor): look from outside only
const isGuestNeighbor = (id) => !!guestHouse(id) && !findFriend(id);

// The houses on their map. A friend's house is the full one we already know.
function guestHouses() {
  return [...guestStreet.houses, ...guestStreet.bots].map((house) => {
    const friend = findFriend(house.id);
    return friend ? { ...withHouseInfo(friend), lot: house.lot } : guestHouseInfo(house);
  });
}
// (neighborhood.js withHouseInfo would start leaves and likes in our save for a stranger)
const guestHouseInfo = (house) => ({ ...house, leaves: 0, damage: null, visits: 0, likes: 0, liked: false });

// How much of a project is built, on the street we're looking at (ours or theirs)
const shownProgress = (id) => (guestStreet ? guestStreet.projects[id] || 0 : projectProgress(id));   // street.js

// The park's id for the live channel (live.js): everyone there uses the same, neighbors and guests
function parkPlaceId() {
  if (guestStreet) return guestStreet.visitId;
  if (!online.user || !street.code) return null;
  return (street.info && street.info.visitId) || (onFriendStreet() ? street.code : null);   // (19 not run: neighbors only, like before)
}

// ---------------------------------------------------------
// Going there and leaving
// ---------------------------------------------------------
function cleanGuestStreet(raw, host) {
  if (!isObject(raw) || !/^[0-9a-f-]{36}$/.test(raw.visit_id)) return null;
  const rows = (Array.isArray(raw.houses) ? raw.houses : []).filter(isObject).slice(0, RULES.neighborhood.houses - 1);
  // Everybody in the same place as on their own map, and the same made-up neighbors in the other lots
  const lots = lotsOf(rows);                                               // real-neighbors.js
  const houses = rows.map((row) => cleanFriend(row, lots[row.user_id])).filter(Boolean);
  houses.forEach((house) => Object.assign(house, { replaces: null, neighborhood: GUEST_STREET }));
  const bots = streetBots(houses.map((house) => house.lot), raw.born, GUEST_STREET);   // neighborhood.js
  for (const row of rows) meetPerson(cleanPerson(row.user_id, row.snapshot, row.updated_at));   // real-friends.js: their profiles open
  // What's built in their park, as THEY see it: the server tells it (raw.progress). Before 27 was run it
  // only did that for the city map: then our friend's copy, from their snapshot.
  // Bug fix (friends, 2026-12-23): "nothing built yet" was read as "we don't know, show a finished park".
  const mine = rows.find((row) => row.user_id === userIdOf(host));
  const seen = isObject(raw.progress) ? raw.progress : mine && isObject(mine.snapshot) && isObject(mine.snapshot.projects) ? mine.snapshot.projects : {};
  const projects = {};
  for (const [id, project] of Object.entries(RULES.streetProjects.projects)) {
    projects[id] = clampNumber(seen[id], 0, project.stages.length, 0);
  }
  return { host, visitId: raw.visit_id, name: cleanStreetName(raw.name), merry: raw.merry === true, projects, houses, bots };
}

// What to say when the server says no
const visitProblem = (error) => (missingInDatabase(error) ? "Visiting other streets isn't ready yet. Try again later." : String(error.message || error));

let goingToStreet = false;
async function visitFriendStreet(friendId) {
  if (!realFriendsOn() || !findFriend(friendId) || goingToStreet) return;
  if (tutorialActive()) return showMessage("Let's finish the tutorial first!");
  goingToStreet = true;
  try {
    const there = cleanGuestStreet(await online.backend.visitStreet(userIdOf(friendId)), friendId);
    if (!there) throw new Error("Couldn't find that street. Try again later.");
    streetInvites = streetInvites.filter((invite) => invite.from !== friendId);
    closePhoneIfOpen();
    guestStreet = there;
    track("visit:street");   // metrics.js
    noteDaily("visit");      // daily.js
    showNeighborhood(GUEST_STREET, friendId);
  } catch (error) {
    if (/same street/.test(error.message)) { closePhoneIfOpen(); showNeighborhood(MY_NEIGHBORHOOD, friendId); }
    else showMessage(visitProblem(error));
  } finally {
    goingToStreet = false;
  }
}

// From the city map: any street, by its visit id. Its host's house goes in the middle.
const askCityStreet = async (visitId) => {
  const raw = await online.backend.visitCityStreet(visitId);
  const there = cleanGuestStreet(raw, isObject(raw) ? "u-" + raw.host : null);
  return there && { ...there, city: true };
};
async function visitCityStreet(visitId) {
  if (!realFriendsOn() || goingToStreet) return;
  if (tutorialActive()) return showMessage("Let's finish the tutorial first!");
  goingToStreet = true;
  try {
    const there = await askCityStreet(visitId);
    if (!there) throw new Error("Couldn't find that street. Try again later.");
    closePhoneIfOpen();
    guestStreet = there;
    track("visit:street");   // metrics.js
    noteDaily("visit");      // daily.js
    const friend = there.houses.find((house) => findFriend(house.id));   // a friend lives here: their house blinks
    showNeighborhood(GUEST_STREET, friend && friend.id);
  } catch (error) {
    showMessage(visitProblem(error));
  } finally {
    goingToStreet = false;
  }
}

// scenes.js: every time we go somewhere. Still on their street? Keep it. Anywhere else: we went home.
function leaveGuestStreet(scene) {
  if (!guestStreet) return;
  const stays = (scene === "park" && goingToGuestPark) || (scene === "neighborhood" && currentNeighborhood === GUEST_STREET)
    || (["visit", "tour", "friendGarden"].includes(scene) && guestHouse(visitingId));
  if (!stays) guestStreet = null;
}

function goToGuestPark() {
  if (!guestStreet) return;
  closePhoneIfOpen();
  goingToGuestPark = true;
  enterScene("park");
  goingToGuestPark = false;
  track("visit:park");
}

// With every street refresh: new neighbors, new houses, the merry-go-round was finished...
async function refreshGuestStreet() {
  if (!guestStreet) return;
  const before = guestStreet;
  let there;
  try { there = before.city ? await askCityStreet(before.visitId) : cleanGuestStreet(await online.backend.visitStreet(userIdOf(before.host)), before.host); }
  catch (error) { return; }                                    // (no internet for a moment: keep what we have)
  if (!there || guestStreet !== before) return;
  guestStreet = there;
  if (before.merry !== there.merry && currentScene === "park") drawRoom();
}

// ---------------------------------------------------------
// Invitations
// ---------------------------------------------------------
async function inviteToMyStreet(friendId) {
  const friend = findFriend(friendId);
  if (!friend || !realFriendsOn()) return;
  try {
    await online.backend.inviteToStreet(userIdOf(friendId));
    track("invite:park");
    pingHelpers([userIdOf(friendId)]);                         // friend-helpers.js: online now? They see it right away
    showMessage("💌 You invited " + friend.name + ". Wait for them in the park!");
  } catch (error) {
    showMessage(visitProblem(error));
  }
}

async function refreshStreetInvites() {
  if (!realFriendsOn() || tutorialActive()) return;            // (the server tells each one once: not during the tour)
  let rows;
  try { rows = await online.backend.myStreetInvites(); } catch (error) { return; }
  for (const row of (Array.isArray(rows) ? rows : []).slice(0, 10)) {
    const friend = findFriend("u-" + row.from_user);
    if (!friend) continue;
    const where = cleanStreetName(row.street_name);
    streetInvites = [{ from: friend.id, name: friend.name, street: where }, ...streetInvites.filter((invite) => invite.from !== friend.id)];
    const text = friend.name + " invites you to visit " + (where || "their street") + "!";
    notify("💌 " + text + " Go from the 🏮 Porch app.");
    smallToasts.push({ icon: "house", text, open: () => visitFriendStreet(friend.id) });   // street-social.js
  }
  if (rows && rows.length && openAppId === "porch") refreshPhone();
}

// ---------------------------------------------------------
// Drawing
// ---------------------------------------------------------
// Friends who live somewhere else (a neighbor doesn't need an invitation)
const farFriends = () => realFriends.friends.filter((f) => !street.friends.some((s) => s.id === f.id));

// Porch › My street (my-street.js)
function drawStreetVisits() {
  if (!realFriendsOn()) return "";
  const invites = streetInvites.map((invite) => `
    <div class="quest-card friend-request">
      <b>💌 ${escapeHtml(invite.name)} invites you to visit ${invite.street || "their street"}!</b>
      <button class="craft-button" data-street-visit="${invite.from}">🏘️ Let's go!</button>
    </div>`).join("");
  const rows = farFriends().map((f) => `
    <div class="friend-row">
      <img class="dm-face" src="${getCharacterPicture("down", "stand", false, f.look, "healthy")}" alt="">
      <div class="dm-text"><b data-no-translate>${escapeHtml(f.name)}</b>
        <div class="friend-buttons">
          <button class="craft-button" data-street-visit="${f.id}">🏘️ See their street</button>
          ${street.code ? `<button class="craft-button" data-street-invite="${f.id}">💌 Invite to ours</button>` : ""}
        </div></div>
    </div>`).join("");
  return `
    <h3>👋 Visits between streets</h3>
    ${invites}
    <p class="small">Friends from other streets are welcome! They see the houses and play in the park with you. Building the projects is for the people who live there.</p>
    ${rows || `<p class="small">Friends who live on another street show up here.</p>`}`;
}

// One button more in the Friends app and in a friend's yard
function friendStreetButton(houseId) {
  return farFriends().some((f) => f.id === houseId) ? `<button class="craft-button" data-street-visit="${houseId}">🏘️ Their street</button>` : "";
}

// The wooden sign: on their map...
function drawGuestMapPanel(panel) {
  const count = guestStreet.houses.length + guestStreet.bots.length;
  const signature = ["guestmap", guestStreet.visitId, guestStreet.name, count].join("|");
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  panel.innerHTML = `
    <b>${pixelIcon("map")} <span ${guestStreet.name ? "data-no-translate" : ""}>${guestStreetName()}</span></b>
    <div class="small">💛 You're a guest: welcome!</div>
    <button class="craft-button" data-guest-park>🌳 Go to their park</button>
    ${guestStreet.city ? `<button class="craft-button soft" data-guest-city>🗺️ Back to the city</button>` : ""}`;
}
// ...in their park...
function drawGuestParkPanel(panel) {
  const signature = "guestpark|" + guestStreet.visitId;
  if (panel.dataset.signature === signature) return;
  panel.dataset.signature = signature;
  panel.innerHTML = `
    <b>🌳 <span ${guestStreet.name ? "data-no-translate" : ""}>${guestStreetName()}</span></b>
    <div class="small">💛 You're a guest: swing, ride and have a picnic with everyone!</div>
    <button class="craft-button soft" data-guest-map>🏘️ See the houses</button>`;
}
// ...and in a yard: the way back to their street (and "Add friend" for someone new)
function guestYardHtml(houseId) {
  return (guestStreet ? `<button class="craft-button soft" data-guest-map>🏘️ Back to the street</button>` : friendStreetButton(houseId))
    + (isGuestNeighbor(houseId) && isRealId(houseId) ? realFriendButton(houseId) : "");   // real-friends.js
}

function streetVisitClick(event) {
  const visit = event.target.closest("[data-street-visit]");
  const invite = event.target.closest("[data-street-invite]");
  if (visit) visitFriendStreet(visit.dataset.streetVisit);
  if (invite) { invite.disabled = true; inviteToMyStreet(invite.dataset.streetInvite); }
  if (event.target.closest("[data-guest-park]")) goToGuestPark();
  if (event.target.closest("[data-guest-city]")) enterScene("city");
  if (event.target.closest("[data-guest-map]") && guestStreet) showNeighborhood(GUEST_STREET);
}

// main.js calls this once
function setupStreetVisits() {
  document.getElementById("phone-screen").addEventListener("click", streetVisitClick);
  const panel = document.getElementById("scene-panel");
  panel.addEventListener("click", streetVisitClick);
  panel.addEventListener("click", (event) => {                 // "Add friend" on the sign
    if (event.target.closest("[data-real-friend]")) realFriendsClick(event);
  });
}
