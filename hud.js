// =========================================================
// HUD ("heads-up display")
// The bar at the top of the screen that is always visible:
// gold, health and resources.
// Call updateHud() every time gold or resources change.
// =========================================================

function updateHud() {
  document.getElementById("gold").textContent = state.gold;
  updateHealthChip();

  // Your name (textContent: a name is player text, never HTML)
  const nameChip = document.getElementById("player-name");
  nameChip.innerHTML = pixelIcon("profile") + " ";
  nameChip.append(state.name);   // append(text) adds it as plain text
  nameChip.title = state.friendship + " hearts · #" + myFriendRank() + " Neighborhood Friend";

  // Your job, e.g. [laptop] Freelancer
  const job = RULES.professions[state.profession];
  document.getElementById("profession").innerHTML = pixelIcon("profession") + " " + job.name;

  // One small chip per resource: its pixel icon and the amount.
  // Hover a chip to see the name.
  const list = document.getElementById("resources");
  list.innerHTML = "";
  for (const name in state.resources) {
    if (isSpecial(name)) continue;   // special materials share one chip (below)
    const item = document.createElement("span");
    item.className = "resource";
    item.title = name;
    item.innerHTML = pixelIcon(name) + "<b>" + Number(state.resources[name]) + "</b>";
    list.appendChild(item);
  }
  list.insertAdjacentHTML("beforeend", specialChipHtml());   // blueprints.js: ✨ special materials
}

// The health chip, e.g. "🤒 Sick 0:45". main.js also calls this every
// second, so the time left counts down. Hover it to see the effects.
function updateHealthChip() {
  const chip = document.getElementById("health");
  const info = getHealth();
  const timeLeft = state.health.until
    ? " " + formatTime(Math.max(0, Math.ceil((state.health.until - Date.now()) / 1000)))
    : "";
  chip.textContent = info.icon + " " + info.name + timeLeft;
  chip.title = healthEffectsText(state.health.status);   // tooltip on hover
  chip.className = "health-chip " + state.health.status;  // colors in style.css
}
