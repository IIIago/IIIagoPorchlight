// =========================================================
// THE HOUSE PLAN: going to another room (2026-12-19)
//
// Your house cut open, like a DOLL'S HOUSE: every room with its real
// wallpaper and furniture, and who is in it now. Tap a room to go there.
// It replaces the bar of room buttons that was always on the screen.
//
// It opens with the house button in the toolbar while you're inside (with
// 2 rooms or more). On a tour it shows THEIR house, and the way out.
// (The door in the room still goes straight outside.)
//
// Nothing here is saved. Friends' names come from their cleaned profile
// (real-neighbors.js) and are always shown escaped.
// =========================================================

// Whose plan can we open here? Ours (inside, with a room to go to) or the house we're touring
function planHere() {
  if (currentScene === "tour") return "tour";
  return currentScene === "room" && (builtRooms().length > 1 || state.house.building) ? "mine" : null;
}

// What the plan shows: the house's look, its rooms, the room we're in, and how to get a room's things
function planHouse() {
  if (planHere() === "tour") {
    const player = visitedHouse();
    return { title: player.name + "'s house", owner: isRealId(player.id) ? userIdOf(player.id) : null, colors: player.colors,
      rooms: tourRoomIds(player), here: tourRoomId, room: (id) => tourRoom(player, id), building: null, out: "🚪 Leave" };
  }
  return { title: "Your house", owner: myUserId(), colors: state.yard.colors,
    rooms: builtRooms(), here: currentRoomId, room: roomData, building: state.house.building, out: "🌳 Go to the yard" };
}

const planOpen = () => !document.getElementById("house-plan").hidden;

function openHousePlan() {
  if (!planHere()) return;
  document.getElementById("house-plan").hidden = false;
  localStorage.setItem("porchlight-plan-seen", "1");   // no more twinkle on the button
  document.getElementById("info").classList.remove("show");   // a hint from before would cover the roof
  refreshHousePlan();
  playSound("pop");
  track("house:plan");                                 // metrics.js
}

function closeHousePlan() {
  document.getElementById("house-plan").hidden = true;
}

// One room, small: its wall and floor, and its furniture where it really stands
function planRoomHtml(house, id, wide) {
  const room = house.room(id), name = RULES.house.rooms[id].name;
  const things = room.objects.filter((item) => FURNITURE_SPRITES[item.type]).map((item) => {
    const s = FURNITURE_SPRITES[item.type];
    const z = s.flat ? 1 : s.wall ? 2 : 10 + Math.round(item.y + s.h);   // rugs, then the wall, then front over back
    return `<i class="${item.flip ? "flipped" : ""}" style="left:${worldX(item.x)};top:${worldY(item.y)};width:${worldX(s.w)};height:${worldY(s.h)};z-index:${z};background-image:url(${furniturePicture(item)})"></i>`;
  }).join("");
  const faces = planPeople(house, id).map((p) => `<span class="plan-person ${p.me ? "me" : ""}"><img src="${getCharacterPicture("down", "stand", false, p.look, "healthy")}" alt=""><span${p.me ? "" : " data-no-translate"}>${escapeHtml(p.name)}</span></span>`).join("");
  return `<button class="plan-room ${id === house.here ? "here" : ""} ${wide ? "wide" : ""}" data-plan-room="${id}">
    <span class="plan-view" style="background-image:url(${drawRoomPicture(room.colors, roomLook(room))})">${things}</span>
    <span class="plan-people">${faces}</span>
    <span class="plan-name">${name}</span></button>`;
}

// Who is in this room right now? Us, and friends online (live.js)
function planPeople(house, roomId) {
  const people = roomId === house.here ? [{ name: "You", look: state.character.look, me: true }] : [];
  if (!house.owner) return people;
  for (const [id, other] of Object.entries(live.others)) {
    if (other.place === "room:" + house.owner + ":" + roomId) people.push(livePerson(id));
  }
  return people;
}

// main.js: every second (the countdown of a new room, friends moving around). Draws only what changed.
function refreshHousePlan() {
  if (!planOpen()) return;
  if (!planHere()) return closeHousePlan();
  const house = planHouse();
  const upstairs = house.rooms.filter((id) => RULES.house.rooms[id].floor === 2);
  const downstairs = house.rooms.filter((id) => !upstairs.includes(id));
  const cells = (ids) => ids.map((id) => planRoomHtml(house, id, false));
  const floor = (list) => {                                 // an odd one out takes the whole row
    if (list.length % 2) list[list.length - 1] = list[list.length - 1].replace("plan-room ", "plan-room wide ");
    return `<div class="plan-floor">${list.join("")}</div>`;
  };
  // The room being built: an empty one, with the time left
  const down = cells(downstairs), up = cells(upstairs);
  if (house.building) {
    const rules = RULES.house.rooms[house.building.room];
    const left = Math.max(0, Math.ceil((house.building.endsAt - Date.now()) / 1000));
    (rules.floor === 2 ? up : down).push(`<div class="plan-room building"><span class="plan-view"></span><span class="plan-work">🔨 ${formatTime(left)}</span><span class="plan-name">${rules.name}</span></div>`);
  }
  const html = `
    <div class="popup-top"><b class="popup-title">${escapeHtml(house.title)}</b><button id="plan-close" class="gift-close" title="Close">✕</button></div>
    <div class="plan-house" style="--roof:${house.colors.roof};--wall:${house.colors.walls}">
      <div class="plan-roof"></div>
      ${up.length ? floor(up) : ""}${floor(down)}
      <div class="plan-doors"><button class="plan-yard" data-plan-out>${house.out}</button>${planHere() === "mine" && gardenOpen()
        ? `<button class="plan-yard" data-plan-garden>${pixelIcon("carrots")} Back garden${gardenWaiting() ? " ✨" : ""}</button>` : ""}</div>
    </div>`;
  const el = document.getElementById("house-plan");
  if (el.lastHtml === html) return;
  const scroll = el.scrollTop;
  el.innerHTML = html;
  el.lastHtml = html;
  el.scrollTop = scroll;
}

// The house button (scenes.js): inside, with rooms to go to = the plan. Until the first time, it twinkles.
function drawPlanButton() {
  const button = document.getElementById("view-button");
  const plan = planHere();
  const icon = currentScene === "yard" ? "bed" : plan ? "rooms" : "house";
  if (button.dataset.icon !== icon) {
    button.dataset.icon = icon;
    button.innerHTML = pixelIcon(icon);
    updateMerchantBadge();                              // merchant.js: a small 🧳 on it while Marlo waits in your yard
  }
  button.classList.toggle("plan-new", !!plan && !localStorage.getItem("porchlight-plan-seen"));
}

Object.assign(PIXEL_ICONS, {
  rooms(p) {   // a house cut open: four little rooms under a roof
    for (let y = 0; y < 5; y++) p.rect(7 - y * 1.5 | 0, y + 1, 2 + y * 3, 1, y % 2 ? "#a83226" : "#d1483a");
    p.rect(1, 6, 14, 9, "#6d4320");
    p.rect(2, 7, 5, 3, "#ffd98a"); p.rect(9, 7, 5, 3, "#9fd0e6");
    p.rect(2, 11, 5, 3, "#b9dba0"); p.rect(9, 11, 5, 3, "#f0b7a4");
    p.rect(3, 9, 3, 1, "#8b5a2b"); p.rect(10, 8, 2, 2, "#5a7aa6"); p.rect(3, 13, 2, 1, "#8b5a2b"); p.rect(11, 12, 2, 2, "#8b5a2b");
  },
});

// main.js calls this once
function setupHousePlan() {
  const el = document.getElementById("house-plan");
  el.addEventListener("click", (event) => {
    if (event.target.closest("#plan-close")) return closeHousePlan();
    const tour = planHere() === "tour";
    if (event.target.closest("[data-plan-out]")) { closeHousePlan(); return enterScene(tour ? "visit" : "yard"); }
    if (event.target.closest("[data-plan-garden]")) { closeHousePlan(); return goToGarden(); }   // garden.js
    const room = event.target.closest("[data-plan-room]");
    if (!room) return;
    closeHousePlan();
    if (tour) goToTourRoom(room.dataset.planRoom);      // house-tour.js: only their real rooms
    else if (room.dataset.planRoom !== currentRoomId) goToRoom(room.dataset.planRoom);
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeHousePlan(); });
}
