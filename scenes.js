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
const ROOM_DOOR = { x: 198, y: 18, w: 28, h: 52 };
const YARD_DOOR = { x: 148, y: 76, w: 24, h: 40 };
const BUS_STOP = { x: 286, y: 126, w: 26, h: 50 };

const SCENES = {
  room: {
    picture: () => drawRoomPicture(state.room.colors),
    objects: () => state.room.objects,
    colors: () => state.room.colors,
    hotspots: [
      { ...ROOM_DOOR, title: "Go to the yard", click: () => enterScene("yard") },
    ],
    walkArea: { x1: 6, x2: 314, y1: 70, y2: 197 },
    wanderArea: { x1: 96, x2: 210, y1: 100, y2: 186 },
    entrySpot: { x: 212, y: 74 },    // just inside the door
    exitSpot: { x: 212, y: 70 },     // the doormat
  },
  yard: {
    picture: () => drawYardPicture(state.yard.colors),
    objects: () => state.yard.objects,
    colors: () => state.yard.colors,
    hotspots: [
      { ...YARD_DOOR, title: "Go inside", click: () => enterScene("room") },
      { ...BUS_STOP, title: "Go out into the city", click: () => openOutside() },
    ],
    walkArea: { x1: 6, x2: 314, y1: 118, y2: 174 },
    wanderArea: { x1: 30, x2: 290, y1: 122, y2: 156 },
    entrySpot: { x: 160, y: 120 },   // on the front step
    exitSpot: { x: 298, y: 172 },    // the bus stop
    doorSpot: { x: 160, y: 117 },    // going back inside (busy at home)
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

  document.getElementById("view-button").textContent = name === "yard" ? "🛏️" : "🏡";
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
