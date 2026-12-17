// =========================================================
// MY STREET (2026-12-16): a page inside the Porch app
// Who lives here, invite, move to another street, leave. The street's HOST
// (who made it; if they moved away, who lives there the longest) can also remove
// someone, and let them back in.
//
// Big steps need TWO taps: the button first asks "Sure?" (no browser windows).
//
// SECURITY: supabase/10-street-moves.sql decides who the host is and who may join.
// Hiding the Remove button is only for looks.
// =========================================================

const STREET_PLAYERS = 9;            // the server's limit (02-streets.sql)

let streetSure = "";                 // the button waiting for its second tap ("leave", "remove:<id>"...)
let streetSureTimer = null;
let streetBusy = false;

const iAmHost = () => !!(online.user && street.info && street.info.host === online.user.id);

// The button that opens this page (porch.js shows it)
function myStreetButton() {
  return `<button class="craft-button soft" data-section="street">🏘️ <span>My street</span></button>`;
}

// A button that needs a second tap. Red the second time.
function sureButton(action, text, sure) {
  const asking = streetSure === action;
  return `<button class="craft-button ${asking ? "red" : "soft"}" data-street="${escapeHtml(action)}" ${streetBusy ? "disabled" : ""}>${asking ? sure : text}</button>`;
}

function drawMyStreet() {
  if (!street.code) return drawPorchNoStreet();   // porch.js (you just left)
  const host = street.info ? street.info.host : null;
  const crown = (id) => (id && id === host ? ` <span title="The street's host">👑</span>` : "");
  const rows = street.friends.map((f) => `
    <li><span data-no-translate>${escapeHtml(f.name)}</span>${crown(userIdOf(f.id))}
      ${iAmHost() ? sureButton("remove:" + userIdOf(f.id), "Remove", "Sure?") : ""}</li>`).join("");
  const removed = iAmHost() && street.info.removed.length ? `
    <h3>🚪 Removed</h3>
    <ul class="street-people">${street.info.removed.map((p) => `
      <li><span data-no-translate>${escapeHtml(p.name)}</span>
        <button class="craft-button soft" data-street="back:${escapeHtml(p.id)}" ${streetBusy ? "disabled" : ""}>Let back in</button></li>`).join("")}</ul>` : "";
  const full = street.friends.length + 1 >= STREET_PLAYERS;
  return `
    <h3>🏘️ <span>My street</span> · <span data-no-translate>${escapeHtml(street.code)}</span></h3>
    <p class="small">${street.friends.length + 1} of ${STREET_PLAYERS} players live here.</p>
    <ul class="street-people">
      <li><b data-no-translate>${escapeHtml(state.name)}</b>${crown(online.user.id)} <span class="small">(you)</span></li>${rows}</ul>
    ${host ? `<p class="small">👑 <span>= the street's host. Only the host can remove someone.</span></p>` : ""}
    ${full ? `<p class="small"><b>Your street is full.</b> Someone has to move out before a new friend can join.</p>`
      : `<button class="craft-button" data-porch="invite">💌 Invite friends</button>`}
    ${removed}
    <h3>🚚 Move to another street</h3>
    <p class="small">Open a friend's invite link, or type their code here. You live on one street at a time.</p>
    ${streetCodeBox("Move")}
    <h3>👋 Leave</h3>
    <p class="small">Your house, your things and your friends stay yours. To come back, use the code again.</p>
    ${sureButton("leave", "Leave this street", "Sure? Tap again to leave")}`;
}

// The box for a friend's code (here and in the guide, porch.js)
function streetCodeBox(word) {
  return `<div class="porch-join"><input id="porch-code" placeholder="Code (like K7QM2P)" maxlength="6" autocomplete="off" autocapitalize="characters">
    <button class="craft-button" data-porch="join">${word}</button></div>`;
}

// The database doesn't know the new functions yet (10 not run)? Say it in a way players understand.
function streetError(error) {
  const text = String(error.message || error);
  if (!/could not find the function|schema cache/i.test(text)) return text;
  console.warn("Run supabase/10-street-moves.sql", error);
  return "This isn't ready yet. Please try again later.";
}

// Does the thing, then loads the street again
async function streetAction(work, done) {
  streetBusy = true;
  refreshPhone();
  try {
    await work();
    showMessage(done);
  } catch (error) {
    showMessage(streetError(error));
  }
  streetBusy = false;
  await refreshStreet();             // real-neighbors.js
  refreshPhone();
}

// Clicks on this page (porch.js sends them)
function myStreetClick(event) {
  const button = event.target.closest("[data-street]");
  if (!button || streetBusy) return;
  const action = button.dataset.street, [what, id] = action.split(":");
  if (what === "back") return void streetAction(() => online.backend.letBack(id), "They can use the code again.");
  if (streetSure !== action) {       // the first tap only asks
    streetSure = action;
    clearTimeout(streetSureTimer);
    streetSureTimer = setTimeout(() => { streetSure = ""; refreshPhone(); }, 5000);
    return refreshPhone();
  }
  streetSure = "";
  if (what === "remove") streetAction(() => online.backend.removeFromStreet(id), "They don't live on your street any more.");
  if (what === "leave") {
    appSection = null;               // phone.js: back to the Porch's first page
    streetAction(async () => {
      await online.backend.leaveStreet();
      rememberStreet(null);
    }, "You moved out. Make a new street, or join a friend's.");
  }
}

// ---------------------------------------------------------
// Which street did you live on last time? (in your save)
// If it's suddenly gone without you leaving, the host removed you: say it kindly.
// ---------------------------------------------------------
function rememberStreet(code) {
  if ((state.streetCode || null) === code) return;
  state.streetCode = code;
  saveState();
}

function noticeStreetChange() {
  if (streetBusy) return;            // you're leaving right now
  if (state.streetCode && !street.code && !pendingInvite()) {
    const text = "You don't live on your old street any more. You can make your own, or join another one in the Porch app.";
    notify("🏘️ " + text);           // stays in the Notifications app
    showReport({ title: "🏘️ Time for a new street", gains: [], notes: [{ text }], button: "OK", sound: "pop" });
  }
  rememberStreet(street.code || null);
}

// An invite link that didn't work (the street is full, the code is gone...).
// A window, not a line that fades away: for a new player it's their first minute here.
function inviteFailed(error) {
  const text = streetError(error);
  const help = /full/.test(text) ? "Nine players already live there. Tell your friend: they can make room, or you can start a new street together."
    : /No street/.test(text) ? "Ask your friend for a new link."
    : /host/.test(text) ? "Ask your friend about it, or make your own street."
    : "Open the link again in a moment.";
  const more = street.code ? "You still live on your street." : "Until then you can play as usual. Make your own street any time in the Porch app.";
  notify("🏮 Couldn't join that street: " + text);
  showReport({ title: "🏮 You couldn't move in", gains: [], notes: [{ text }, { text: help }, { text: more }], button: "OK", sound: "pop" });
}
