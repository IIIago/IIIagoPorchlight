// =========================================================
// THE OWNER'S PANEL (2026-12-12): for you, the game owner
//
// In the ☁️ menu, "🛠 Owner panel" shows only when the SERVER says you're
// an admin (supabase/06-admin.sql: you add yourself to the "admins" table
// from the Supabase dashboard). From it you can:
//   - see every player: name, email, street, when they last played
//   - send gold or a material, with a message, to ONE player or EVERYONE
// Players get it as a wrapped present: "🏮 A gift from the Porchlight team!"
//
// SECURITY: hiding the button is only for looks. Anyone can open their
// browser's tools and call these functions, so the SERVER checks is_admin()
// in every one of them. Without being in "admins", they just get an error.
// =========================================================

const ADMIN_GIFT_CHECK_SECONDS = 60;   // look for gifts from the owner this often (a technical timer)

let adminPlayers = [];                 // the list from the server (only for an admin)
let adminChoice = { target: "", item: "gold", amount: 100, message: "" };   // "" = everyone
let adminStatus = "";

// ---------------------------------------------------------
// Are we the owner? (online.js afterSignIn calls this)
// ---------------------------------------------------------
async function checkAdmin() {
  try {
    online.isAdmin = await online.backend.isAdmin();
  } catch (error) {
    online.isAdmin = false;            // 06-admin.sql not run yet, or no internet
  }
  if (!document.getElementById("account-panel").hidden) drawAccountPanel();
}

// ---------------------------------------------------------
// Receiving: every player checks for gifts from the owner
// ---------------------------------------------------------
// A real admin gift: gold or a material, a sane amount, a short message (shown as TEXT)
function isGoodAdminGift(gift) {
  return !!gift && (gift.item === "gold" || Object.hasOwn(RULES.startingResources, gift.item))
    && Number.isInteger(gift.amount) && gift.amount >= 1 && gift.amount <= RULES.online.adminMaxAmount
    && (gift.message === undefined || typeof gift.message === "string");
}

async function checkAdminGifts() {
  if (!online.user) return;
  try {
    const rows = await online.backend.claimAdminGifts();
    const gifts = rows.map((row) => ({ kind: "admin", from: "Porchlight team", item: row.item, amount: row.amount,
      note: 0, message: String(row.message || "").slice(0, RULES.online.adminMessageLength) })).filter(isGoodAdminGift);
    if (!gifts.length) return;
    for (const gift of gifts) {
      state.mailbox.push(gift);                                   // street-social.js shows the toast
      notify("🏮 The Porchlight team sent you " + gift.amount + " " + (gift.item === "gold" ? "gold" : thingName(gift.item)) + "!");
    }
    saveState();
  } catch (error) {
    // 06-admin.sql not run yet, or no internet: try again later
  }
}

// ---------------------------------------------------------
// The panel (only for the owner)
// ---------------------------------------------------------
async function openAdminPanel() {
  if (!online.isAdmin) return;
  document.getElementById("admin-panel").hidden = false;
  adminStatus = "Loading players...";
  drawAdminPanel();
  await loadAdminPlayers();
}

async function loadAdminPlayers() {
  try {
    adminPlayers = await online.backend.adminPlayers();
    adminStatus = "";
  } catch (error) {
    adminStatus = String(error.message || error);
  }
  drawAdminPanel();
}

function closeAdminPanel() {
  document.getElementById("admin-panel").hidden = true;
}

// Player text (names, emails) is put in with textContent / escapeHtml: never as HTML
function drawAdminPanel() {
  const panel = document.getElementById("admin-panel");
  if (panel.hidden) return;
  const items = ["gold", ...Object.keys(RULES.startingResources)];
  const itemOptions = items.map((id) =>
    `<option value="${id}" ${id === adminChoice.item ? "selected" : ""}>${id === "gold" ? "Gold" : escapeHtml(thingName(id))}</option>`).join("");
  const targetOptions = [`<option value="">🏮 Everyone (${adminPlayers.length} players)</option>`,
    ...adminPlayers.map((p) => `<option value="${escapeHtml(p.user_id)}" ${p.user_id === adminChoice.target ? "selected" : ""}>${escapeHtml(p.name || p.email || "?")}</option>`)].join("");
  const rows = adminPlayers.map((p) => `
    <tr><td>${escapeHtml(p.name || "—")}</td><td class="small">${escapeHtml(p.email || "")}</td>
      <td>${escapeHtml(p.street || "—")}</td><td class="small">${p.last_played ? timeAgo(Date.parse(p.last_played)) : "never"}</td></tr>`).join("");

  panel.innerHTML = `
    <div class="popup-top"><b class="popup-title">🛠 Owner panel</b>
      <button type="button" class="gift-close" data-admin="close">×</button></div>
    <h3>🎁 Send a gift</h3>
    <form class="admin-form">
      <label>To <select name="target">${targetOptions}</select></label>
      <label>What <select name="item">${itemOptions}</select></label>
      <label>How many <input name="amount" type="number" min="1" max="${RULES.online.adminMaxAmount}" value="${adminChoice.amount}" required></label>
      <label>Message <input name="message" maxlength="${RULES.online.adminMessageLength}" placeholder="Thanks for playing!" autocomplete="off"></label>
      <button type="submit" class="craft-button">Send</button>
    </form>
    <p class="admin-status small"></p>
    <h3>👥 Players <button type="button" class="link-button" data-admin="refresh">Refresh</button></h3>
    <div class="admin-players"><table><tr><th>Name</th><th>Email</th><th>Street</th><th>Played</th></tr>${rows}</table></div>`;
  panel.querySelector('[name="message"]').value = adminChoice.message;   // the owner's text: as a value, not HTML
  panel.querySelector(".admin-status").textContent = adminStatus;
}

async function sendAdminGift(form) {
  adminChoice = {
    target: form.target.value,
    item: form.item.value,
    amount: Math.floor(Number(form.amount.value)),
    message: form.message.value.trim().slice(0, RULES.online.adminMessageLength),
  };
  const { target, item, amount, message } = adminChoice;
  if (!(amount >= 1 && amount <= RULES.online.adminMaxAmount)) { adminStatus = "Pick an amount from 1 to " + RULES.online.adminMaxAmount; return drawAdminPanel(); }
  const who = target ? (adminPlayers.find((p) => p.user_id === target) || {}).name || "that player" : "EVERYONE";
  if (!confirm("Send " + amount + " " + item + " to " + who + "?")) return;
  try {
    const sent = await online.backend.adminSendGift(target || null, item, amount, message);   // the server checks you're the owner
    adminStatus = "✅ Sent to " + sent + " player" + (sent === 1 ? "" : "s") + ". They'll get it next time they play.";
    checkAdminGifts();                                          // (if you sent one to yourself)
  } catch (error) {
    adminStatus = "Couldn't send: " + (error.message || error);
  }
  drawAdminPanel();
}

// main.js calls this once
function setupAdmin() {
  const panel = document.getElementById("admin-panel");
  panel.addEventListener("submit", (event) => {
    event.preventDefault();
    sendAdminGift(event.target);
  });
  panel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-admin]");
    if (!button) return;
    if (button.dataset.admin === "close") closeAdminPanel();
    if (button.dataset.admin === "refresh") loadAdminPlayers();
  });
  setInterval(checkAdminGifts, ADMIN_GIFT_CHECK_SECONDS * 1000);
}
