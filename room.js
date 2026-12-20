// =========================================================
// ROOM
// Draws the scene on screen (the room or the yard, see scenes.js)
// with its furniture, and lets you click an item to select it.
// =========================================================

// The picture of one furniture, drawn with its own colors (sprites-furniture.js).
// "variant" = "normal", or "on" (lamp), "on1"/"on2" (TV), "roll" (ball)
function furniturePicture(item, variant = "normal") {
  const sprite = FURNITURE_SPRITES[item.type];
  const key = [item.type, variant, JSON.stringify(item.colors)].join("|");
  const fine = sprite.fine || 1;   // 2 = drawn at double detail (sprites-furniture-farm.js)
  return cachedPicture(key, sprite.w * fine, sprite.h * fine, (p) => sprite.draw(p, item.colors, variant));
}

// Shows a different variant of a furniture's picture (e.g. the lamp "on").
function showFurnitureVariant(item, variant) {
  const el = document.getElementById(item.id);
  if (el) el.style.backgroundImage = "url(" + furniturePicture(item, variant) + ")";
}

// Puts a furniture element at its item's position, with its size and depth.
// Edit layout (layout.js) calls this too, while you drag furniture.
function positionFurniture(el, item) {
  const sprite = FURNITURE_SPRITES[item.type];

  // Position (x, y = top-left corner) and size, in world pixels -> % of the room
  el.style.left = worldX(item.x);
  el.style.top = worldY(item.y);
  el.style.width = worldX(sprite.w);
  el.style.height = worldY(sprite.h);

  // DEPTH: things lower on the screen are drawn in front ("z-index").
  // We use the furniture's bottom edge. Flat things (the carpet) stay under all.
  el.style.zIndex = sprite.flat ? 1 : item.y + sprite.h;

  // A small thing ON a desk or table is drawn just in front of that table
  const table = tableUnder(item);   // crafting.js
  if (table) el.style.zIndex = table.y + FURNITURE_SPRITES[table.type].h + 1;
}

// The depth for someone you can click who stands still (Marlo, a visiting neighbor): in front
// of every piece that touches them. A decoration on top of them took the click, so "nothing
// happened" when you clicked Marlo. (x, y, w, h = their picture's box, in world pixels)
function depthInFront(x, y, w, h) {
  let depth = y + h;
  for (const item of sceneObjects()) {
    const sprite = FURNITURE_SPRITES[item.type];
    const touches = item.x < x + w && item.x + sprite.w > x && item.y < y + h && item.y + sprite.h > y;
    if (touches && !sprite.flat) depth = Math.max(depth, item.y + sprite.h + 1);
  }
  return depth;
}

// Builds ONE furniture element from its data and returns it.
function createFurnitureElement(item) {
  const el = document.createElement("div");
  el.className = "object " + item.type;   // e.g. "object desk"
  el.dataset.id = item.id;                // juice.js finds a new piece by its id, to sparkle it
  el.id = item.id;
  positionFurniture(el, item);

  // The window shows the weather outside (weather.js)
  // (the window: the weather AND the time of day, e.g. "sunny-night": game-clock.js)
  const variant = item.on ? "on" : item.type === "window" ? weatherLook() + "-" + skyTime() : "normal";   // seasons.js: snow in winter
  el.style.backgroundImage = "url(" + furniturePicture(item, variant) + ")";
  if (item.on) el.classList.add("on");   // a lamp left on stays on
  if (item.flip) el.classList.add("flipped");
  // A soft shadow on the floor under it (art pass): indoors, for things standing on the floor
  // (not on the wall, not flat like a rug, not on a table). Outside, the pictures draw their own.
  const sprite = FURNITURE_SPRITES[item.type];
  if (currentScene === "room" && sprite && !sprite.wall && !sprite.flat && !tableUnder(item)) el.classList.add("grounded");
  decorateCozy(el, item);   // cozy-life.js: swaying plants, flames, steam, the window's drifting clouds
  if (editingLayout && state.toPlace.includes(item.id)) el.classList.add("to-place");   // crafting.js: new, glowing   // turned to face the other way (layout.js)
  // Edit mode: the piece you touched last gets "↔" (turn it) and "📦" (put it away)
  if (editingLayout && item.id === pickedId) {
    el.classList.add("picked");
    el.insertAdjacentHTML("beforeend", pieceButtons(item));   // furniture-storage.js
  }

  el.addEventListener("click", () => selectFurniture(item));
  return el;
}

// A HOTSPOT: an invisible clickable box over part of the background
// picture, like a door or the bus stop (the list is in scenes.js).
function createHotspot(spot) {
  const el = document.createElement("div");
  el.className = "hotspot";
  el.title = spot.title;
  // The English name, never translated: Ana finds the door by it (in Portuguese the title changes)
  el.dataset.hotspot = spot.title;
  el.style.left = worldX(spot.x);
  el.style.top = worldY(spot.y);
  el.style.width = worldX(spot.w);
  el.style.height = worldY(spot.h);
  el.addEventListener("click", () => {
    if (!editingLayout) spot.click();   // can't use doors while editing (layout.js)
  });
  return el;
}

// Draws the scene on screen (scenes.js): the room, a yard or the neighborhood.
// (Still called drawRoom, because the #room box shows both.)
function drawRoom() {
  const roomEl = document.getElementById("room");
  const scene = SCENES[currentScene];

  // The background (wall and floor, or house and street) is one big picture
  lastPictureLights = [];   // pixel-art.js: the lit windows of a night picture (set by scene.picture)
  roomEl.style.backgroundImage = scene.canvas ? "none" : "url(" + scene.picture() + ")";
  const lights = lastPictureLights;

  // Remove the old objects, hotspots and extras, then add the scene's again
  roomEl.querySelectorAll(".object, .hotspot, .scene-extra").forEach((el) => el.remove());
  scene.objects().forEach((item) => roomEl.appendChild(createFurnitureElement(item)));
  scene.hotspots.forEach((spot) => roomEl.appendChild(createHotspot(spot)));
  if (scene.extras) scene.extras(roomEl);        // mini houses, cars (neighborhood.js)
  if (scene.canvas) { roomEl.classList.remove("windy"); return drawScenePanel(); }   // the back garden draws its own sky, weather and light
  drawLeaves(roomEl);                            // fallen leaves on a lawn (leaves.js)
  drawWeatherLayer(roomEl, !!scene.outdoor);     // rain, wind (weather.js)
  drawSeasonLayer(roomEl, !!scene.outdoor);      // snow, fireworks (seasons.js)
  drawCozyLife(roomEl);                          // cozy-life.js: sunbeams, drifting clouds, butterflies, fireflies
  drawLighting(roomEl, lights);                  // game-clock.js: day and night, lit windows, lamps
  drawScenePanel();                              // whose yard, repairs (neighborhood.js)
  sparkleNewFurniture();                         // juice.js: a piece that just arrived twinkles
}

// Highlights the clicked item and shows its name.
function selectFurniture(item) {
  if (editingLayout) return;   // while editing, clicks only move furniture (layout.js)

  document.querySelectorAll(".object.selected")
    .forEach((el) => el.classList.remove("selected"));

  document.getElementById(item.id).classList.add("selected");

  // Someone else's home (2026-12-18): friends and neighbors can try everything, to see what it does.
  // Only the ANIMATION: their computer and mail stay closed, and nothing of theirs changes
  // (our copy of their house is never sent anywhere).
  if (onVisit()) {   // interactions.js
    if (!canUseThingsHere()) return showMessage("🏠 " + item.name + ". Only friends and neighbors can use the things here.");
    if (!getSpot(item)) return showMessage("🏠 " + item.name);
    track("visit:use");   // metrics.js
    return goUse(item, true);   // character.js
  }

  // The computer: work and study happen there (computer.js).
  // While you work or study, it opens on that tab, with the timer.
  if (item.type === "desk") {
    const doing = state.activity && state.activity.type;
    openComputer(doing === "work" || doing === "study" ? doing : undefined);
    return;
  }

  // Built by a helper? Say who (hire.js)
  if (builtByText(item)) showMessage(builtByText(item));

  // If the furniture can be used, send the character to use it (character.js)
  // (not while it's busy with a timed activity, like work or study)
  // The mailbox is your mail: it opens Messages, busy or not (playtest: "the mailbox did nothing")
  if (item.type === "mailbox") {
    if (document.getElementById("phone").hidden) togglePhone();
    return openApp("messages");
  }
  // The chess table: your games with friends (four-in-a-row.js). Your character sits down too.
  if (item.type === "chessTable" && realFriendsOn() && !tutorialActive()) {
    if (getSpot(item) && canMoveFreely()) goUse(item, true);
    return openAppTab("friends", "games");
  }
  if (getSpot(item) && !canMoveFreely()) {   // live.js: with a visitor you can, even busy
    showMessage("Busy: " + activityLabel(state.activity) + ". You do one thing at a time; the card at the bottom shows the time left.");
  } else if (getSpot(item)) {
    goUse(item, true);
  }
}
