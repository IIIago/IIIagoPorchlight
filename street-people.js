// =========================================================
// PEOPLE ON THE STREET (2026-12-19)
//
// The map shows your street from above. Now it shows who is OUT there too:
// every friend online is a little person in the place where they are: in
// front of the house they're visiting, at a door (they're inside), in the
// park, or walking on the sidewalk if they're looking at the street like you.
// Tap them: you go to the same place.
//
// The places come from live.js (checked there). Nothing here is saved.
// =========================================================

const STREET_PERSON = { w: 18, h: 27 };   // a character (32 × 48) made small

// Where a person stands on the map, or null: { x, y (their feet), inside, go }
function streetSpot(userId, place, houses) {
  const [kind, owner] = place.split(":");
  if (kind === "yard" || kind === "room" || kind === "garden") {
    const house = houses.find((h) => (owner === myUserId() ? h.mine : h.id === "u-" + owner));
    if (!house) return null;
    const lot = lotPosition(house.lot);
    const go = () => goToPlace(place, house);
    if (kind === "garden") return { x: lot.x + 8, y: lot.y + 78, go };   // by the side of the house
    return kind === "room" ? { x: lot.x + 58, y: lot.y + 82, inside: true, go } : { x: lot.x + 22, y: lot.y + 94, go };
  }
  if (place === "park:" + parkPlaceId()) return { x: 250, y: 388, go: () => (guestStreet ? goToGuestPark() : visitPark()) };
  if (place === "street:" + parkPlaceId()) {              // looking at the street, like us: on the sidewalk by their house
    const home = houses.find((h) => (userId === myUserId() ? h.mine : h.id === "u-" + userId));
    const lot = home ? lotPosition(home.lot) : { x: 470, y: 206 };
    return { x: lot.x + 88, y: lot.y + 100, go: () => openPlayerProfile("u-" + userId) };   // search.js
  }
  return null;
}

// Going where they are: our own yard or room, or a visit (neighborhood.js)
function goToPlace(place, house) {
  const room = place.split(":")[2];
  const garden = place.startsWith("garden:");
  if (house.mine && garden) return goToGarden();          // garden.js
  if (house.mine) return goHomeTo(room);                  // house.js
  visitHouse(house.id);
  if (garden && currentScene === "visit") return goToFriendGarden();   // garden-friends.js
  if (room && currentScene === "visit" && !isGuestNeighbor(house.id)) startTour();   // house-tour.js: it starts in the room where they are
}

// live.js calls this when someone moves to another place; neighborhood.js when the map is drawn
function drawStreetPeople() {
  document.querySelectorAll(".street-person").forEach((el) => el.remove());
  if (currentScene !== "neighborhood" || !online.user || !myPlace().startsWith("street:")) return;
  const houses = housesIn(currentNeighborhood), spots = {};
  const people = Object.entries(live.others).map(([id, other]) => ({ id, place: other.place, person: livePerson(id) }));
  // Us too, when someone is out on the street with us
  if (people.some((p) => p.place === myPlace())) people.push({ id: myUserId(), place: myPlace(), person: { name: "You", look: state.character.look }, me: true });
  for (const { id, place, person, me } of people) {
    const spot = streetSpot(id, place, houses);
    if (!spot || !person) continue;
    const key = spot.x + "," + spot.y, n = spots[key] = (spots[key] || 0) + 1;   // two in one place: side by side
    const el = document.createElement("button");
    el.className = "scene-extra street-person" + (me ? " me" : "");
    el.style.left = worldX(spot.x + (n - 1) * 20 - STREET_PERSON.w / 2);
    el.style.top = worldY(spot.y - STREET_PERSON.h);
    el.style.width = worldX(STREET_PERSON.w);
    el.style.height = worldY(STREET_PERSON.h);
    el.style.zIndex = 700;
    el.style.backgroundImage = "url(" + getCharacterPicture("down", "stand", false, person.look, "healthy") + ")";
    const name = document.createElement("span");
    name.className = "street-person-name";
    name.textContent = (spot.inside ? "🏠 " : "") + person.name;   // player text: as TEXT
    el.appendChild(name);
    el.title = person.name;
    if (!me) el.addEventListener("click", spot.go);
    document.getElementById("room").appendChild(el);
  }
}
