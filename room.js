// =========================================================
// ROOM
// Draws the room and its furniture from state.room,
// and lets you click an item to select it.
// =========================================================

// The inner parts (HTML) of each type of furniture.
// style.css gives each part its shape and color.
const furnitureTemplates = {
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

  // Crafted furniture (see crafting.js)
  ball: ``,   // just a circle: style.css draws it on the element itself

  chair: `
    <div class="back"></div>
    <div class="seat"></div>
    <div class="leg left"></div>
    <div class="leg right"></div>`,

  lamp: `
    <div class="shade"></div>
    <div class="pole"></div>
    <div class="base"></div>`,

  sofa: `
    <div class="back"></div>
    <div class="arm left"></div>
    <div class="arm right"></div>
    <div class="seat"></div>
    <div class="leg left"></div>
    <div class="leg right"></div>`,

  tv: `
    <div class="screen"></div>`,

  carpet: `
    <div class="eye left"></div>
    <div class="eye right"></div>
    <div class="mouth"></div>`,
};

// Builds ONE furniture element from its data and returns it.
function createFurnitureElement(item) {
  const el = document.createElement("div");

  el.className = "object " + item.type;   // e.g. "object desk"
  el.id = item.id;
  el.innerHTML = furnitureTemplates[item.type];

  // Position and size (in % so it scales with the room)
  el.style.left = item.x + "%";
  el.style.top = item.y + "%";
  el.style.width = item.width + "%";
  el.style.height = item.height + "%";

  // Every color becomes a CSS variable: { frame: "#fff" } -> --frame: #fff
  for (const colorName in item.colors) {
    el.style.setProperty("--" + colorName, item.colors[colorName]);
  }

  if (item.on) el.classList.add("on");   // a lamp left on stays on

  el.addEventListener("click", () => selectFurniture(item));
  return el;
}

// Draws the whole room from state.room.
function drawRoom() {
  const roomEl = document.getElementById("room");

  roomEl.style.setProperty("--wall", state.room.colors.wall);
  roomEl.style.setProperty("--floor", state.room.colors.floor);

  // Remove old furniture, then add every item again
  roomEl.querySelectorAll(".object").forEach((el) => el.remove());
  state.room.objects.forEach((item) => roomEl.appendChild(createFurnitureElement(item)));
}

// Highlights the clicked item and shows its name.
function selectFurniture(item) {
  document.querySelectorAll(".object.selected")
    .forEach((el) => el.classList.remove("selected"));

  document.getElementById(item.id).classList.add("selected");
  document.getElementById("info").textContent = "Selected: " + item.name;

  // The window is the way outside: open the gathering menu (outside.js)
  if (item.type === "window") {
    openOutside();
    return;
  }

  // If the furniture can be used, send the character to use it (character.js)
  // (not while it's busy with a timed activity, like work or study)
  if (getSpot(item) && state.activity) {
    document.getElementById("info").textContent = "Busy! Wait for the timer.";
  } else if (getSpot(item)) {
    goUse(item);
  }
}
