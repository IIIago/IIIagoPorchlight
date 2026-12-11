// =========================================================
// SCENES (the screens you can look at)
// There are two: "room" (your bedroom) and "yard" (your house
// seen from the street). Only one is shown at a time, inside
// the same #room box. The character goes where you look.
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
// =========================================================

// Clickable parts of the backgrounds (world pixels)
const ROOM_DOOR = { x: 396, y: 36, w: 56, h: 106 };
const YARD_DOOR = { x: 296, y: 152, w: 48, h: 80 };
const BUS_STOP = { x: 572, y: 252, w: 52, h: 100 };

const SCENES = {
  room: {
    picture: () => drawRoomPicture(state.room.colors),
    objects: () => state.room.objects,
    colors: () => state.room.colors,
    hotspots: [
      { ...ROOM_DOOR, title: "Go to the yard", click: () => enterScene("yard") },
    ],
    walkArea: { x1: 12, x2: 628, y1: 140, y2: 394 },
    wanderArea: { x1: 192, x2: 420, y1: 200, y2: 372 },
    entrySpot: { x: 424, y: 148 },   // just inside the door
    exitSpot: { x: 424, y: 140 },    // the doormat
  },
  yard: {
    picture: () => drawYardPicture(state.yard.colors),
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
  },
};

// The colors you can pick for each scene's parts in Edit layout.
// SECURITY: like the Appearance app, only these values are accepted.
const SCENE_COLOR_CHOICES = {
  room: {
    wall: ["#9fc5c8", "#f2d0a9", "#cdb4db", "#b5d99c", "#f4f1ea", "#8e9aaf"],
    floor: ["#b07a4f", "#8d5a35", "#d4a373", "#6b705c", "#a5a58d"],
  },
  yard: {
    walls: ["#f4e1c1", "#f7f3e9", "#a8dadc", "#f4a6a6", "#c8d5b9", "#ffd6a5"],
    roof: ["#b5523b", "#5d6d7e", "#3d405b", "#6b4f3a", "#2a9d8f"],
    door: ["#9c3d3d", "#3d5a80", "#2b2d42", "#6b8f71", "#e9c46a"],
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
  if (!SCENES[name] || name === currentScene) return;
  if (editingLayout) toggleEditLayout();   // finish editing first (layout.js)

  currentScene = name;
  closeOutside();
  drawRoom();                              // room.js: draws the current scene
  startNeighbors(name === "yard");         // yard.js: people walking by

  // Where the character appears: out in the city, busy inside, or at the door
  const scene = SCENES[name];
  const activity = state.activity;
  let spot = scene.entrySpot;
  if (activity && activity.type === "gather") spot = scene.exitSpot;
  else if (activity && name === "yard") spot = scene.doorSpot;

  character.x = spot.x;
  character.y = spot.y;
  character.target = null;
  rest();                                  // character.js: decide what to do here
  placeCharacter();

  document.getElementById("view-button").innerHTML = pixelIcon(name === "yard" ? "bed" : "house");
  document.getElementById("info").textContent = name === "yard" ? "Your yard" : "Your room";
  devLog("Scene: " + name);
}

// Changes one color of the current scene (if it's allowed) and redraws.
function setSceneColor(part, color) {
  const choices = SCENE_COLOR_CHOICES[currentScene][part];
  if (!choices || !choices.includes(color)) return;
  SCENES[currentScene].colors()[part] = color;
  saveState();
  drawRoom();
}

// Connects the view button. main.js calls this once.
function setupScenes() {
  document.getElementById("view-button").addEventListener("click", () => {
    enterScene(currentScene === "room" ? "yard" : "room");
  });
}
