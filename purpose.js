// =========================================================
// PURPOSE (2026-12-18, players: "people don't understand their purpose")
// The game answers three questions, always in the same simple way:
//   How did I get here?   Ana tells it in two sentences (tutorial.js): the street went dark, you moved in.
//   What do I do here?    Your home earns for you, and with it we bring the street back to life.
//   What do I do next?    The little "Next" button at the bottom of the screen.
//
// This file SHOWS it, instead of one more text:
//   1. A new piece of furniture says what it gives, right where you put it: "+0.5 gold / hour".
//   2. My Home lists what each piece makes, under the crate.
//   3. The "Next" button: your next goal (first-steps.js), one tap away.
// Nothing here changes the save or gives anything: it only shows numbers from game-rules.js.
// =========================================================

const GAIN_TAG_MS = 5000;        // how long "+0.5 gold / hour" stays over a new piece
const MAKERS_SHOWN = 6;          // rows under the crate (My Home > Furniture has all of them)

// ---------------------------------------------------------
// 1. "+0.5 gold / hour" over a new piece
// ---------------------------------------------------------

// What ONE MORE piece of this type gives, with "count" of them at home (this one too).
// The same rules as game-rules.js: copies give less comfort, and only a few of each make things.
function whatOneMoreGives(type, count) {
  const h = RULES.home;
  return {
    makes: count <= h.maxCopies && type !== "house" ? h.production[type] || {} : {},
    comfort: (h.comfort[type] || 0) * (h.comfortCopies[count - 1] || 0),
  };
}

function showGain(item) {
  const sprite = FURNITURE_SPRITES[item.type] || { w: 40 };
  const count = [...allRoomObjects(), ...state.yard.objects].filter((other) => other.type === item.type).length;
  const { makes, comfort } = whatOneMoreGives(item.type, count);
  const lines = Object.entries(makes).map(([res, n]) =>
    `<div class="gain-makes">${pixelIcon(res)} <span>+${shortNumber(n)} ${thingName(res)} / hour</span></div>`);
  if (comfort) lines.push(`<div>${pixelIcon("myhome")} <span>+${shortNumber(comfort)} comfort</span></div>`);
  if (!lines.length) return;
  const tag = document.createElement("div");
  tag.className = "gain-tag";
  tag.innerHTML = lines.join("");
  // Over the piece, but never past the sides of the room
  tag.style.left = worldX(Math.max(60, Math.min(WORLD.width - 60, item.x + sprite.w / 2)));
  tag.style.top = worldY(Math.max(52, item.y));
  document.getElementById("room").appendChild(tag);
  if (Object.keys(makes).length) playSound("coin");
  setTimeout(() => tag.remove(), GAIN_TAG_MS);
}

// layout.js: you pressed the check button, these new pieces are in place now
function showGains(ids) {
  placeableHere().filter((item) => ids.has(item.id)).slice(-3).forEach(showGain);   // crafting.js
}

// ---------------------------------------------------------
// 2. My Home: who makes what (home.js, under the crate)
// ---------------------------------------------------------
function drawMakers() {
  const h = RULES.home;
  const counts = countTypes([...allRoomObjects(), ...state.yard.objects].map((item) => item.type));
  const amounts = (makes, times) => Object.entries(makes)
    .map(([res, n]) => `<span class="cost">${pixelIcon(res)}${shortNumber(n * times)} ${thingName(res)}</span>`).join(" ");
  const makers = Object.entries(counts).filter(([type]) => type !== "house" && h.production[type] && thingTypeName(type));
  const total = ([type, count]) => Object.values(h.production[type]).reduce((a, b) => a + b, 0) * Math.min(count, h.maxCopies);
  makers.sort((a, b) => total(b) - total(a));
  const rows = makers.slice(0, MAKERS_SHOWN).map(([type, count]) => `
    <div class="idea-row maker-row">${furnitureThumb(type)}
      <span>${thingTypeName(type)}${count > 1 ? " ×" + count : ""}</span>
      <div>${amounts(h.production[type], Math.min(count, h.maxCopies))}</div></div>`).join("");
  return `
    <h3>Who makes what (per hour)</h3>
    <div class="idea-row maker-row">${pixelIcon("myhome", "big")}<span>The house itself</span>
      <div>${amounts(h.production.house, 1)}</div></div>
    ${rows}
    ${makers.length > MAKERS_SHOWN ? `<button class="link-button" data-home-tab="Furniture">See them all</button>` : ""}`;
}

// ---------------------------------------------------------
// 3. The "Next" button
// ---------------------------------------------------------

// The goal to show: a reward waiting first, else the first one you can do now
function nextGoal() {
  if (firstStepsFinished() || !isUnlocked("quests")) return null;
  const open = RULES.firstSteps.goals.filter((goal) => !state.firstSteps.claimed.includes(goal.id) && isUnlocked(goal.unlock));
  return open.find(firstStepReady) || open[0] || null;
}

// Only when you're at home with nothing going on: it sits where the activity card goes
function nextGoalFits() {
  return !tutorialActive() && !state.tutorial.tip && !state.activity && !editingLayout && !anyWindowOpen()
    && ["room", "yard"].includes(currentScene) && document.getElementById("emote-bar").hidden;
}

const NEXT_HELLO_SECONDS = 8;
const nextHello = { news: "", until: 0 };   // what it last told you, and until when it stays

// main.js calls this every second
function updateNextGoal() {
  const button = document.getElementById("next-goal");
  const goal = nextGoalFits() ? nextGoal() : null;
  const ready = !!goal && firstStepReady(goal);
  // A short hello when there's something new, then it goes away (nothing permanent on the screen).
  // The goals are always in Quests.
  const news = goal ? goal.id + (ready ? "!" : "") : "";
  if (goal && nextHello.news !== news) Object.assign(nextHello, { news, until: Date.now() + NEXT_HELLO_SECONDS * 1000 });
  button.hidden = !goal || Date.now() > nextHello.until;
  if (button.hidden) return;
  const text = goal.text.replace(/ \(.*\)$/, "");   // the tip in brackets stays in Quests
  drawNextButton(button, ready, ready ? "🎁 Claim your reward!" : "🌱 Next:", text,
    goal.target > 1 && !ready ? firstStepProgress(goal) + " / " + goal.target : "");
}

// Writes it only when something changed (it's asked every second)
function drawNextButton(button, ready, label, text, progress) {
  const signature = [ready, label, text, progress].join("|");
  if (button.dataset.signature === signature) return;
  button.dataset.signature = signature;
  button.classList.toggle("ready", ready);
  button.innerHTML = `<span class="next-label">${label}</span>
    <span>${text}</span>${progress ? ` <b>${progress}</b>` : ""}`;
}

// main.js calls this once
function setupPurpose() {
  document.getElementById("next-goal").addEventListener("click", () => {
    track("next:goal");                // metrics.js: does anybody use it?
    openAppTab("quests", "steps");
    updateNextGoal();
  });
}
