// =========================================================
// THE OWNER'S PANEL (2026-12-12): for you, the game owner
//
// In the ☁️ menu, "🛠 Owner panel" shows only when the SERVER says you're
// an admin (supabase/06-admin.sql: you add yourself to the "admins" table
// from the Supabase dashboard). From it you can:
//   - see every player: name, email, street, when they last played
//   - send gold or a material, with a message, to ONE player or EVERYONE
//   - read the feedback (the Feedback app) and mark it as done
//   - see who came back the next day, and after a week (supabase/09-feedback-returns.sql)
// Players get it as a wrapped present: "🏮 A gift from the Porchlight team!"
//
// SECURITY: hiding the button is only for looks. Anyone can open their
// browser's tools and call these functions, so the SERVER checks is_admin()
// in every one of them. Without being in "admins", they just get an error.
// =========================================================

const OWNER_NEWS_SECONDS = 300;        // look for new feedback this often (only the owner's game asks)
const ADMIN_GIFT_CHECK_SECONDS = 60;   // look for gifts from the owner this often (a technical timer)

let adminPlayers = [];                 // the list from the server (only for an admin)
let adminChoice = { target: "", item: "gold", amount: 100, message: "" };   // "" = everyone
let adminStatus = "";
let adminTab = "players";              // "players" | "feedback" | "returns"
let adminFeedback = null;              // the messages (null = not loaded yet)
let adminReturns = null;               // each player's days

// ---------------------------------------------------------
// Are we the owner? (online.js afterSignIn calls this)
// ---------------------------------------------------------
async function checkAdmin() {
  try {
    online.isAdmin = await online.backend.isAdmin();
  } catch (error) {
    online.isAdmin = false;            // 06-admin.sql not run yet, or no internet
  }
  if (online.isAdmin) loadOwnerNews();
  if (!document.getElementById("account-panel").hidden) drawAccountPanel();
}

// The red number: feedback you didn't mark as done. On Online and the Owner panel button
// (computer), and on ☰ and its Owner panel button (phone, mobile.js).
async function loadOwnerNews() {
  if (!online.isAdmin) return;
  try { adminFeedback = await online.backend.adminFeedback(); } catch (error) { return; }   // 09 not run, or no internet
  showOwnerNews();
}

function showOwnerNews() {
  updateAccountButton();                 // online.js
  const n = online.isAdmin ? newFeedback() : 0;
  for (const id of ["admin-button", "hud-menu-button"]) {
    const button = document.getElementById(id);
    if (!button) continue;
    const old = button.querySelector(".badge");
    if (old) old.remove();
    if (n) button.insertAdjacentHTML("beforeend", redBadge(n));
  }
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
  if (!(await isNewestGame())) return;                            // online.js: never into an old game (it would be lost)
  try {
    const rows = await online.backend.claimAdminGifts();
    const gifts = rows.map((row) => ({ kind: "admin", from: "Porchlight team", item: row.item, amount: row.amount,
      note: 0, message: String(row.message || "").slice(0, RULES.online.adminMessageLength) })).filter(isGoodAdminGift);
    if (!gifts.length) return;
    for (const gift of gifts) {
      state.mailbox.push(gift);                                   // street-social.js shows the toast
      notify("🏮 The Porchlight team sent you " + gift.amount + " " + (gift.item === "gold" ? "gold" : thingName(gift.item)) + "!");
    }
    markPlayed();                                                 // online.js: upload it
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
  await loadAdminExtras();
}

// Feedback and returns come from 09: without it, the gifts and the players still work
async function loadAdminExtras() {
  try {
    [adminFeedback, adminReturns] = await Promise.all([online.backend.adminFeedback(), online.backend.adminReturns()]);
  } catch (error) {
    adminFeedback = adminReturns = null;
    adminStatus = "Feedback and returns need supabase/09-feedback-returns.sql (run it in the SQL Editor). " + (error.message || error);
  }
  showOwnerNews();
  // Already filling in a gift? Don't draw over it: only the tabs' number waits
  if (!document.querySelector("#admin-panel .admin-form:focus-within")) drawAdminPanel();
}

// ---------------------------------------------------------
// Who came back? (a game people like = they come back the next day, and after a week)
// ---------------------------------------------------------
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

// One player -> { next, week }: true = came back, false = no, null = too early to know
function returnOf(player) {
  const played = player.days.map((day) => daysBetween(player.joined, day));
  const age = daysBetween(player.joined, player.today);
  const next = played.includes(1), week = played.some((n) => n >= 7);
  return { next: next || (age > 1 ? false : null), week: week || (age > 7 ? false : null) };
}

// "6 of 10 (60%)", counting only players we can know about
function returnRate(players, which) {
  const known = players.filter((p) => p.counted).map((p) => returnOf(p)[which]).filter((r) => r !== null);
  if (!known.length) return "too early to know";
  const back = known.filter(Boolean).length;
  return `${back} of ${known.length} (${Math.round((back / known.length) * 100)}%)`;
}

function drawAdminReturns() {
  if (!adminReturns) return `<p class="small">Nothing to show yet.</p>`;
  const mark = (p, r) => (!p.counted ? "—" : r === null ? "…" : r ? "✅" : "❌");
  const rows = adminReturns.map((p) => {
    const back = returnOf(p);
    const last = p.days[p.days.length - 1];
    const ago = last ? daysBetween(last, p.today) : null;
    return `<tr><td data-no-translate>${escapeHtml(p.name || p.email || "?")}</td>
      <td>${daysBetween(p.joined, p.today)}</td><td>${p.days.length}</td>
      <td>${mark(p, back.next)}</td><td>${mark(p, back.week)}</td>
      <td class="small">${ago === null ? "—" : ago === 0 ? "today" : ago + " days ago"}</td></tr>`;
  }).join("");
  return `
    <p>Came back the next day: <b class="return-next">${returnRate(adminReturns, "next")}</b></p>
    <p>Came back after a week: <b class="return-week">${returnRate(adminReturns, "week")}</b></p>
    <div class="admin-players"><table><tr><th>Name</th><th>Joined (days ago)</th><th>Days played</th><th>Next day</th><th>Week</th><th>Last</th></tr>${rows}</table></div>
    <p class="small">… = too early to know. — = you, or an account from before we counted days.</p>`;
}

// ---------------------------------------------------------
// Feedback
// ---------------------------------------------------------
const newFeedback = () => (adminFeedback || []).filter((f) => !f.done).length;

function drawAdminFeedback() {
  if (!adminFeedback || !adminFeedback.length) return `<p class="small">No feedback yet.</p>`;
  return adminFeedback.map((f) => `
    <div class="admin-feedback ${f.done ? "done" : ""}">
      <div class="small"><span>${Object.hasOwn(FEEDBACK_KINDS, f.kind) ? FEEDBACK_KINDS[f.kind].name : "?"}</span> ·
        <b data-no-translate>${escapeHtml(f.name || f.email || "?")}</b> · <span>${timeAgo(Date.parse(f.sent_at))}</span> · <span data-no-translate>${escapeHtml(f.info || "")}</span></div>
      <p data-no-translate>${escapeHtml(f.body)}</p>
      <button type="button" class="link-button" data-admin-done="${Number(f.id)}">${f.done ? "Not done" : "Mark as done"}</button>
    </div>`).join("");
}

async function toggleFeedbackDone(id) {
  const message = (adminFeedback || []).find((f) => Number(f.id) === id);
  if (!message) return;
  try {
    await online.backend.adminFeedbackDone(id, !message.done);   // the server checks you're the owner
    message.done = !message.done;
    adminStatus = "";
  } catch (error) { adminStatus = String(error.message || error); }
  showOwnerNews();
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

  const tabs = [["players", "👥 Players"], ["feedback", "💌 Feedback"], ["returns", "📅 Who came back?"]].map(([id, name]) =>
    `<button type="button" class="look-tab ${id === adminTab ? "chosen" : ""}" data-admin-tab="${id}"><span>${name}</span>${id === "feedback" ? redBadge(newFeedback()) : ""}</button>`).join("");
  const top = `
    <div class="popup-top"><b class="popup-title">🛠 Owner panel</b>
      <button type="button" class="gift-close" data-admin="close">×</button></div>
    <div class="look-tabs">${tabs}</div>`;
  if (adminTab !== "players") {
    panel.innerHTML = top + `<p class="admin-status small"></p>` + (adminTab === "feedback" ? drawAdminFeedback() : drawAdminReturns())
      + `<button type="button" class="link-button" data-admin="refresh">Refresh</button>`;
    panel.querySelector(".admin-status").textContent = adminStatus;
    return;
  }
  panel.innerHTML = top + `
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
    const tab = event.target.closest("[data-admin-tab]");
    const done = event.target.closest("[data-admin-done]");
    if (tab) { adminTab = tab.dataset.adminTab; drawAdminPanel(); }
    if (done) toggleFeedbackDone(Number(done.dataset.adminDone));
    if (!button) return;
    if (button.dataset.admin === "close") closeAdminPanel();
    if (button.dataset.admin === "refresh") loadAdminPlayers();
  });
  setInterval(checkAdminGifts, ADMIN_GIFT_CHECK_SECONDS * 1000);
  setInterval(loadOwnerNews, OWNER_NEWS_SECONDS * 1000);
}
