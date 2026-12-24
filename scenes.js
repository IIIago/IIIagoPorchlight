// =========================================================
// SCENES (the screens you can look at)
// There are four, and only one is shown at a time, inside the same #room box:
//   "room"         your bedroom
//   "yard"         your house seen from the street
//   "neighborhood" your street seen from above (neighborhood.js)
//   "visit"        a neighbor's yard
//   "city"         the whole city seen from above (city-map.js)
//   "shelter"      inside the Adoption Center (pets.js)
//   "job"          inside a neighbor's house, while you help them (help-jobs.js adds it)
//   "park"         the street's park (street.js adds it)
//   "garden"       your back garden, "friendGarden" someone else's (garden-scene.js adds them).
//                  They draw themselves (canvas: true) and are wider (view: 760)
// The character goes where you look (except the two maps).
//
// Each scene says:
//   picture()   -> its background (wall/floor, or house/street)
//   objects()   -> its furniture or decorations (in the save)
//   colors()    -> its colors you can change in Edit layout
//   hotspots    -> clickable parts of the background (doors, bus stop)
//   walkArea    -> where the character can stand
//   wanderArea  -> where it walks around when bored
//   entrySpot   -> where it appears when you switch to this scene
//   exitSpot    -> where it leaves to go out into the city
//   doorSpot    -> where it goes when it's busy at home
//   extras(el)  -> (optional) draws more things: mini houses, cars...
//   outdoor     -> true = the weather shows (rain, wind)
//   editable    -> true = your own place: Edit layout works here
//   info()      -> the short hint shown when you arrive
// =========================================================

// Clickable parts of the backgrounds (world pixels)
const ROOM_DOOR = { x: 396, y: 36, w: 56, h: 106 };
const YARD_DOOR = { x: 296, y: 152, w: 48, h: 80 };
const BUS_STOP = { x: 572, y: 252, w: 52, h: 100 };

const SCENES = {
  room: {
    editable: true,
    info: () => "Your " + RULES.house.rooms[currentRoomId].name.toLowerCase(),
    // The room you're in (house.js): your bedroom, or a room you built
    picture: () => drawRoomPicture(homeRoom().colors, roomLook(homeRoom())),   // + the wallpaper and floor (room-styles.js)
    objects: () => homeRoom().objects,
    colors: () => homeRoom().colors,
    hotspots: [
      { ...ROOM_DOOR, title: "Go to the yard", click: () => enterScene("yard") },
    ],
    walkArea: { x1: 12, x2: 628, y1: 140, y2: 394 },
    wanderArea: { x1: 192, x2: 420, y1: 200, y2: 372 },
    entrySpot: { x: 424, y: 148 },   // just inside the door
    exitSpot: { x: 424, y: 140 },    // the doormat
    doorSpot: { x: 424, y: 140 },
    extras: (roomEl) => { drawHomeCrate(roomEl); drawPetsAtHome(roomEl); drawBuildJob(roomEl); drawGuideInRoom(roomEl); },   // + the crate (home.js)   // your pets (pets.js), a helper at work (builders.js), Ana on your first day (arrival.js)
  },
  yard: {
    editable: true,
    outdoor: true,
    info: () => "Your yard",
    picture: () => drawYardPicture(myHouseLook(), weatherLook(), damageOf("me"), currentSeason(), currentEventId(), skyTime()),   // seasons.js
    objects: () => state.yard.objects,
    colors: () => state.yard.colors,
    hotspots: [
      { ...YARD_DOOR, title: "Go inside", click: () => enterScene("room") },
      { ...BUS_STOP, title: "Go out into the city", click: () => openOutside() },
    ],
    walkArea: { x1: 12, x2: 628, y1: 236, y2: 348 },
    wanderArea: { x1: 60, x2: 580, y1: 244, y2: 312 },
    entrySpot: { x: 320, y: 240 },   // on the front step
    exitSpot: { x: 596, y: 344 },    // the bus stop
    doorSpot: { x: 320, y: 234 },    // going back inside (busy at home)
    // the storage crate (home.js), a visiting neighbor (neighbors.js), the wandering merchant (merchant.js)
    extras: (roomEl) => { drawMyGardenGate(roomEl); drawVisitor(roomEl); drawMerchantInYard(roomEl); drawStreetInYard(roomEl); },   // + street.js: bus stop, lamp
  },
  neighborhood: {
    outdoor: true,
    info: () => (guestStreet ? "Welcome to " + guestStreetName() + "! Click a house to visit, or go to the park." : "Your neighborhood. Click a house to visit!"),
    picture: () => drawNeighborhoodPicture(currentWeather(), mapParkStage(), currentSeason()),   // street.js: how much park is built
    objects: () => [],
    colors: () => ({}),
    hotspots: [],
    // (an arrow function: neighborhood.js loads AFTER this file)
    extras: (roomEl) => drawNeighborhoodExtras(roomEl),   // houses, names, cars
    // (the character stays home: it isn't drawn on the map)
    walkArea: { x1: 0, x2: 640, y1: 0, y2: 400 },
    wanderArea: { x1: 300, x2: 340, y1: 200, y2: 220 },
    entrySpot: { x: 320, y: 210 },
    exitSpot: { x: 320, y: 210 },
    doorSpot: { x: 320, y: 210 },
  },
  city: {
    outdoor: true,
    info: () => "The city of " + CITY.name + ". Click a street or a building.",
    picture: () => drawCityPicture(currentWeather(), currentSeason()),
    objects: () => [],
    colors: () => ({}),
    hotspots: [],
    extras: (roomEl) => drawCityExtras(roomEl),   // buildings, neighborhoods, cars
    walkArea: { x1: 0, x2: 640, y1: 0, y2: 400 },
    wanderArea: { x1: 300, x2: 340, y1: 200, y2: 220 },
    entrySpot: { x: 320, y: 210 },
    exitSpot: { x: 320, y: 210 },
    doorSpot: { x: 320, y: 210 },
  },
  shelter: {
    info: () => "The Adoption Center. Click a pen to adopt a pet!",
    picture: () => drawShelterPicture(),
    objects: () => [],
    colors: () => ({}),
    // One clickable pen per species (sprites-pets.js draws them in the same boxes)
    hotspots: Object.keys(RULES.pets.species).map((species, i) => ({
      ...shelterPenBox(i),
      title: "Adopt: " + RULES.pets.species[species].pen,
      click: () => openShelter(species),
    })),
    extras: (roomEl) => drawShelterExtras(roomEl),   // signs and sample pets (pets.js)
    walkArea: { x1: 20, x2: 620, y1: 290, y2: 392 },
    wanderArea: { x1: 140, x2: 500, y1: 300, y2: 370 },
    entrySpot: { x: 320, y: 392 },   // just inside the front door
    exitSpot: { x: 320, y: 392 },
    doorSpot: { x: 320, y: 392 },
  },
  visit: {
    outdoor: true,
    info: () => "Visiting " + visitedHouse().name + "'s house",
    picture: () => drawYardPicture(houseLook(visitedHouse()), weatherLook(), visitedHouse().damage, currentSeason(), currentEventId(), skyTime()),
    objects: () => visitedHouse().decorations,
    colors: () => visitedHouse().colors,
    hotspots: [],
    walkArea: { x1: 12, x2: 628, y1: 236, y2: 348 },
    wanderArea: { x1: 60, x2: 580, y1: 244, y2: 312 },
    extras: (roomEl) => {
      drawFriendGate(roomEl);  // garden-friends.js: the way to their back garden
      drawYardOwner(roomEl);   // neighbors.js: the owner, if they're home
      if (visitedHouse().neighborhood === MY_NEIGHBORHOOD && !guestStreet) { drawHolidayGarland(roomEl, [306]); drawWeekFlags(roomEl, [306]); }   // your street's decorations
      if (!isGuestNeighbor(visitingId)) drawTourButton(roomEl);  // house-tour.js: look inside (not a stranger's)
    },
    entrySpot: { x: 20, y: 336 },    // walks in from the sidewalk
    exitSpot: { x: 630, y: 340 },
    doorSpot: { x: 630, y: 340 },    // busy at home? It's not here
  },
};

// The colors you can pick for each scene's parts in Edit layout.
// SECURITY: like the Appearance app, only these values are accepted.
const SCENE_COLOR_CHOICES = {
  room: {
    wall: ["#9fc5c8", "#f2d0a9", "#cdb4db", "#b5d99c", "#f4f1ea", "#8e9aaf",
      "#463f58", "#5b2a3c", "#2f4a47", "#f7c8d8", "#c5e8dc"],     // darker ones, and fairy tale ones (2026-12-23)
    floor: ["#b07a4f", "#8d5a35", "#d4a373", "#6b705c", "#a5a58d", "#3f3542", "#5a3040", "#e8c6d0", "#efe4d2"],
  },
  yard: {
    walls: ["#f4e1c1", "#f7f3e9", "#a8dadc", "#f4a6a6", "#c8d5b9", "#ffd6a5", "#4a4458", "#5b3344", "#f7c8d8", "#d9c7f0"],
    roof: ["#b5523b", "#5d6d7e", "#3d405b", "#6b4f3a", "#2a9d8f", "#2b2735", "#6b2437", "#e58fb0", "#8f7ac8"],
    door: ["#9c3d3d", "#3d5a80", "#2b2d42", "#6b8f71", "#e9c46a", "#8c2333", "#5b3a86", "#f2a0b8", "#7fc4c9"],
  },
};

// The scene on screen right now (not saved: the game opens in the room)
let currentScene = "room";

// The objects of the scene on screen
function sceneObjects() {
  return SCENES[currentScene].objects();
}

// Switches to another scene: redraws it and brings the character along.
function enterScene(name) {
  if (!Object.hasOwn(SCENES, name) || name === currentScene) return;
  const away = ["visit", "tour", "friendGarden"].includes(name);
  if (away && !visitedHouse()) return;   // visiting nobody
  if (editingLayout) toggleEditLayout();   // finish editing first (layout.js)
  leaveGuestStreet(name);                  // street-visit.js: going anywhere else = we left our friend's street
  leaveGardenScene();                      // garden-scene.js
  if (!away) visitingId = null;   // the tour is inside the visited house

  currentScene = name;
  WORLD.view = SCENES[name].view || WORLD.width;   // pixel-art.js: how wide this scene is
  document.getElementById("room").classList.toggle("wide-scene", WORLD.view > WORLD.width);   // style.css
  closeOutside();
  closeShelter();                          // pets.js: the adoption popup
  drawRoom();                              // room.js: draws the current scene
  fadeInScene();                           // juice.js: a soft fade in
  startNeighbors(name === "yard" || name === "visit");   // yard.js: people walking by
  startStreetCars(name === "yard" || name === "visit");  // street-life.js: cars on the road
  character.el.hidden = name === "neighborhood" || name === "city";   // the maps have no character

  // Where the character appears: out in the city, busy inside, or at the door
  const scene = SCENES[name];
  const activity = canMoveFreely() ? null : state.activity;   // live.js: on a visit you're really there
  let spot = scene.entrySpot;
  if (activity && (activity.type === "help" || activity.type === "street")) {   // at a neighbor's / building for the street
    spot = name === (activity.type === "help" ? "job" : "park") ? scene.entrySpot : scene.exitSpot;
  }
  else if (activity && activity.type === "gather") spot = scene.exitSpot;
  else if (activity && name !== "room") spot = scene.doorSpot;

  character.x = spot.x;
  character.y = spot.y;
  character.target = null;
  rest();                                  // character.js: decide what to do here
  placeCharacter();

  // The view button: from your yard it goes inside, from anywhere else to your yard
  // (inside, with 2 rooms or more: the plan of the house, house-plan.js)
  closeHousePlan();
  drawPlanButton();
  updateNewDots();                         // unlocks.js: the dot is about THIS place
  if (name !== "room" && scene.info()) showMessage(scene.info());   // a short hint about the place (not for your own room)
  devLog("Scene: " + name);
}

// Changes one color of the current scene (if it's allowed) and redraws.
function setSceneColor(part, color) {
  if (!SCENES[currentScene].editable) return;   // not someone else's house!
  // The yard has more colors as your house grows (house-look.js); locked ones are refused
  const choices = currentScene === "yard" ? (Object.hasOwn(SCENE_COLOR_CHOICES.yard, part) ? openYardColors(part) : null) : SCENE_COLOR_CHOICES[currentScene][part];
  if (!choices || !choices.includes(color)) return;
  SCENES[currentScene].colors()[part] = color;
  saveState();
  drawRoom();
}

// Connects the view button. main.js calls this once.
function setupScenes() {
  document.getElementById("view-button").addEventListener("click", () => {
    if (planHere()) return openHousePlan();           // house-plan.js: which room?
    enterScene(currentScene === "yard" ? "room" : "yard");
  });
}
