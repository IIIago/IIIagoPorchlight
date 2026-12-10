// =========================================================
// 1. ROOM DATA
// Everything about the room lives in plain objects.
// To customize the room later, we only need to change this data
// and draw the room again.
// =========================================================

const roomColors = {
  wall: "#f6d6a8",
  floor: "#b07a4f",
};

// Each furniture item is one object in this list.
//   id     -> unique name, so we can find this exact item later
//   type   -> which kind of furniture it is (matches a CSS class)
//   x, y   -> position of its top-left corner, in % of the room
//   width, height -> size, in % of the room
//   colors -> each color becomes a CSS variable (e.g. --frame)
// Items are drawn in list order: later items appear ON TOP.
const roomObjects = [
  {
    id: "window1", name: "Window", type: "window",
    x: 41, y: 10, width: 18, height: 34,
    colors: { frame: "#ffffff", glass: "#9fd8ff", sun: "#ffd93d" },
  },
  {
    id: "carpet1", name: "Silly Carpet", type: "carpet",
    x: 34, y: 80, width: 30, height: 15,
    colors: { rug: "#ff7eb6", dots: "#ffe066" },
  },
  {
    id: "desk1", name: "Desk with Computer", type: "desk",
    x: 64, y: 40, width: 30, height: 46,
    colors: { wood: "#8b5a2b", computer: "#333333", screen: "#3a7bd5" },
  },
  {
    id: "bed1", name: "Bed", type: "bed",
    x: 4, y: 55, width: 34, height: 33,
    colors: { frame: "#6b4226", blanket: "#e63946", pillow: "#ffffff" },
  },
];

// =========================================================
// 2. TEMPLATES
// The inner parts (HTML) of each type of furniture.
// style.css gives each part its shape and color.
// =========================================================

const templates = {
  window: `
    <div class="glass"><div class="sun"></div></div>
    <div class="bar-v"></div>
    <div class="bar-h"></div>
    <div class="sill"></div>`,

  desk: `
    <div class="monitor"><div class="screen"></div></div>
    <div class="stand"></div>
    <div class="keyboard"></div>
    <div class="top"></div>
    <div class="leg left"></div>
    <div class="leg right"></div>`,

  bed: `
    <div class="headboard"></div>
    <div class="mattress"></div>
    <div class="pillow"></div>
    <div class="blanket"></div>
    <div class="base"></div>
    <div class="leg left"></div>
    <div class="leg right"></div>`,

  carpet: `
    <div class="eye left"></div>
    <div class="eye right"></div>
    <div class="mouth"></div>`,
};

// =========================================================
// 3. DRAWING
// =========================================================

const roomElement = document.getElementById("room");
const infoElement = document.getElementById("info");

// Builds ONE furniture element from its data and returns it.
function createObjectElement(item) {
  const el = document.createElement("div");

  el.className = "object " + item.type;   // e.g. "object desk"
  el.id = item.id;
  el.innerHTML = templates[item.type];

  // Position and size (in % so it scales with the room)
  el.style.left = item.x + "%";
  el.style.top = item.y + "%";
  el.style.width = item.width + "%";
  el.style.height = item.height + "%";

  // Turn every color into a CSS variable: { frame: "#fff" } -> --frame: #fff
  for (const colorName in item.colors) {
    el.style.setProperty("--" + colorName, item.colors[colorName]);
  }

  // When clicked, select this item
  el.addEventListener("click", () => selectObject(item));

  return el;
}

// Draws the whole room from the data above.
function drawRoom() {
  // Wall and floor colors
  roomElement.style.setProperty("--wall", roomColors.wall);
  roomElement.style.setProperty("--floor", roomColors.floor);

  // Remove old furniture (if any), then add every item again
  roomElement.querySelectorAll(".object").forEach((el) => el.remove());
  roomObjects.forEach((item) => roomElement.appendChild(createObjectElement(item)));
}

// =========================================================
// 4. INTERACTION
// Selecting an item is the first step toward customizing it.
// =========================================================

function selectObject(item) {
  // Remove the highlight from every item...
  document.querySelectorAll(".object.selected")
    .forEach((el) => el.classList.remove("selected"));

  // ...and add it only to the clicked one
  document.getElementById(item.id).classList.add("selected");
  infoElement.textContent = "Selected: " + item.name;
}

// =========================================================
// 5. START THE GAME
// =========================================================
drawRoom();
