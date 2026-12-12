// =========================================================
// JUICE (graphics pass G3, 2026-12-12)
// "Juice" = small extra movement that makes the game feel alive when something
// good happens. None of it changes the game: it is only drawing.
//   flyCoins(n)        -> gold coins fly from the character to the gold counter
//   confetti()         -> pixel confetti rains down (level up!)
//   sparkleAround(el)  -> little stars twinkle around something new (a crafted piece)
//   fadeInScene()      -> the scene fades in softly when you change places
// People who ask their computer for less motion (an OS setting) get none of it.
// =========================================================

// The OS setting "reduce motion": then we skip the effects
function calmMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Where things fly from: the character on screen, or the middle of the scene (maps, trips)
function characterScreenSpot() {
  const el = character.el;
  const box = (el && !el.hidden && character.state !== "away" ? el : document.getElementById("room")).getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 3 };
}

// ---------------------------------------------------------
// Coins flying to the HUD (hud.js floatChanges calls it when gold comes in)
// ---------------------------------------------------------
function flyCoins(amount) {
  if (calmMotion()) return;
  const target = document.getElementById("gold-icon").getBoundingClientRect();
  const start = characterScreenSpot();
  const count = Math.min(8, 2 + Math.floor(amount / 25));   // more gold, more coins (but never a flood)
  for (let i = 0; i < count; i++) {
    const coin = document.createElement("span");
    coin.className = "fly-coin";
    coin.innerHTML = pixelIcon("gold");
    // Each coin starts a little apart and flies in a curve (CSS: --dx, --dy = the trip, --lift = the arc)
    const sx = start.x + (Math.random() * 60 - 30), sy = start.y + (Math.random() * 30 - 15);
    coin.style.left = sx + "px";
    coin.style.top = sy + "px";
    coin.style.setProperty("--dx", target.left + target.width / 2 - sx + "px");
    coin.style.setProperty("--dy", target.top + target.height / 2 - sy + "px");
    coin.style.setProperty("--lift", -40 - Math.random() * 60 + "px");
    coin.style.animationDelay = i * 0.07 + "s";
    document.body.appendChild(coin);
    setTimeout(() => coin.remove(), 900 + i * 70);
  }
  // When they land, the counter does a little jump
  setTimeout(() => replay(document.getElementById("gold-box"), "bump"), 650);
}

// Plays a CSS animation again: takes the class away and puts it back
function replay(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;   // makes the browser notice the class was removed (restarts the animation)
  el.classList.add(className);
}

// ---------------------------------------------------------
// Confetti (notifications.js showReport: a level up)
// ---------------------------------------------------------
const CONFETTI_COLORS = ["#ffcf40", "#e63946", "#4cc9f0", "#80c060", "#c77dff", "#ff9f1c", "#ffffff"];

function confetti() {
  if (calmMotion()) return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  for (let i = 0; i < 70; i++) {
    const bit = document.createElement("i");
    bit.style.left = Math.random() * 100 + "%";
    bit.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    bit.style.setProperty("--drift", Math.random() * 160 - 80 + "px");   // sideways while falling
    bit.style.setProperty("--spin", Math.random() * 1080 - 540 + "deg");
    bit.style.animationDelay = Math.random() * 0.6 + "s";
    bit.style.animationDuration = 1.8 + Math.random() * 1.4 + "s";
    if (i % 3 === 0) bit.style.height = "6px";   // some are long ribbons
    layer.appendChild(bit);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 4000);
}

// ---------------------------------------------------------
// Sparkles around a new piece of furniture (crafting.js placeFurniture)
// ---------------------------------------------------------
let sparkleNext = null;   // the id of the piece that just arrived (room.js sparkles it when drawn)

function sparkleAround(el) {
  if (calmMotion() || !el) return;
  const room = document.getElementById("room");
  const box = el.getBoundingClientRect(), roomBox = room.getBoundingClientRect();
  for (let i = 0; i < 10; i++) {
    const star = document.createElement("img");
    star.className = "fx sparkle";
    star.src = effectPicture("sparkle");   // sprites-actions.js
    // Around the edges of the piece, in % of the room (so it stays put if the window resizes)
    const x = box.left - roomBox.left + Math.random() * box.width;
    const y = box.top - roomBox.top + Math.random() * box.height;
    star.style.left = (x / roomBox.width) * 100 + "%";
    star.style.top = (y / roomBox.height) * 100 + "%";
    star.style.zIndex = 900;
    star.style.animationDelay = i * 0.12 + "s";
    room.appendChild(star);
    setTimeout(() => star.remove(), 1400 + i * 120);
  }
}

// room.js drawRoom calls this after the furniture is drawn
function sparkleNewFurniture() {
  if (!sparkleNext || currentScene !== "room") return;
  const el = document.querySelector(`#room .object[data-id="${CSS.escape(sparkleNext)}"]`);   // escape: ids come from the save
  if (!el) return;   // it's in another room: it will sparkle when you go there
  sparkleNext = null;
  sparkleAround(el);
  playSound("pop");
}

// ---------------------------------------------------------
// A soft fade when you change scenes (scenes.js enterScene)
// ---------------------------------------------------------
let fadeTimer = null;
function fadeInScene() {
  if (calmMotion()) return;
  const room = document.getElementById("room");
  replay(room, "scene-in");
  // Safety net: take the class away after the fade, so the room can never stay dim
  // (e.g. if the browser pauses animations in a hidden tab)
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => room.classList.remove("scene-in"), 400);
}
