// =========================================================
// HUD ("heads-up display")
// The bar at the top of the screen that is always visible:
// gold and resources.
// Call updateHud() every time gold or resources change.
// =========================================================

function updateHud() {
  document.getElementById("gold").textContent = state.gold;

  // Build one small label per resource, e.g. "logs: 0"
  const list = document.getElementById("resources");
  list.innerHTML = "";
  for (const name in state.resources) {
    const item = document.createElement("span");
    item.className = "resource";
    item.textContent = name + ": " + state.resources[name];
    list.appendChild(item);
  }
}
