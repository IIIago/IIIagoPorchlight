// =========================================================
// THE FEEDBACK APP (2026-12-16): tell the people who make Porchlight what you think
//
// An idea, a problem, or something you love. It goes to the server
// (supabase/09-feedback-returns.sql) and the owner reads it in the Owner panel (admin.js).
//
// SECURITY: the server checks everything again (signed in, length, 10 a day).
// Only the player's level, language and "phone or computer" go along, and the app says so.
// =========================================================

const FEEDBACK_KINDS = {
  idea: { name: "💡 Idea",      ask: "What would make the game better?" },
  bug:  { name: "🐛 Problem",   ask: "What happened? What were you doing just before?" },
  love: { name: "💛 I love it", ask: "What do you like the most?" },
};

let feedbackKind = "idea";
let feedbackDraft = "";      // what you typed, kept while you look at other apps
let feedbackShown = "";      // the text drawn in the box (see drawFeedbackApp)
let feedbackSending = false;
let feedbackNote = "";       // "Thank you!", or what went wrong

Object.assign(PIXEL_ICONS, {
  // A paper with lines, and a pencil
  feedback(p) {
    p.rect(2, 2, 10, 12, "#8a5a33");
    p.rect(3, 3, 8, 10, "#fff6dc");
    p.rect(4, 5, 6, 1, "#c98b4f");
    p.rect(4, 7, 5, 1, "#c98b4f");
    p.rect(4, 9, 3, 1, "#c98b4f");
    p.rect(12, 5, 2, 2, "#e2574c");
    p.rect(11, 7, 2, 2, "#f2b33d");
    p.rect(10, 9, 2, 2, "#f2b33d");
    p.rect(9, 11, 1, 1, "#4a2c17");
  },
});

function drawFeedbackApp() {
  if (!online.backend || !online.user) {
    return `<p>💌 <b>Tell us what you think!</b></p>
      <p class="small">Sign in first, so we know who to thank.</p>
      ${online.backend ? `<button class="craft-button" data-feedback="signin">☁️ Sign in</button>` : ""}`;
  }
  // The phone redraws every second, but only when its HTML changed. So the HTML keeps the text the box
  // had when it was drawn: if it followed your typing, the box would be replaced under your fingers.
  if (!document.getElementById("feedback-text")) feedbackShown = feedbackDraft;
  const kinds = Object.entries(FEEDBACK_KINDS).map(([id, kind]) =>
    `<button class="look-tab ${id === feedbackKind ? "chosen" : ""}" data-feedback-kind="${id}">${kind.name}</button>`).join("");
  return `
    <p>💌 <b>Tell us what you think!</b> <span>We read every message.</span></p>
    <div class="look-tabs">${kinds}</div>
    <textarea id="feedback-text" rows="6" maxlength="${RULES.online.feedbackLength}" placeholder="${FEEDBACK_KINDS[feedbackKind].ask}">${escapeHtml(feedbackShown)}</textarea>
    <button class="craft-button" data-feedback="send" ${feedbackSending ? "disabled" : ""}>${feedbackSending ? "Sending..." : "Send"}</button>
    ${feedbackNote ? `<p class="feedback-note">${escapeHtml(feedbackNote)}</p>` : ""}
    <p class="small">We also get your name, your level and if you play on a phone or a computer. Please don't write passwords here.</p>`;
}

async function sendFeedback() {
  const text = feedbackDraft.trim();
  if (feedbackSending) return;
  feedbackShown = feedbackDraft;   // a redraw is coming: keep what you typed
  if (text.length < RULES.online.feedbackMinLength) { feedbackNote = "Write a little more, please."; return refreshPhone(); }
  track("feedback");   // metrics.js
  feedbackSending = true;
  feedbackNote = "";
  refreshPhone();
  try {
    await online.backend.sendFeedback(feedbackKind, text, `level ${playerLevel()}, ${isMobile() ? "phone" : "computer"}, ${LANG}`);
    feedbackDraft = feedbackShown = "";
    feedbackNote = "Sent. Thank you so much! 💛";
    playSound("pop");
  } catch (error) {
    // The function doesn't exist yet (09 not run)? Say something a player understands; the text stays in the box.
    feedbackShown = feedbackDraft;
    const missing = /could not find the function|schema cache/i.test(error.message || "");
    feedbackNote = missing ? "Feedback isn't open yet. Please try again later." : "Couldn't send: " + (error.message || error);
    if (missing) console.warn("Run supabase/09-feedback-returns.sql", error);
  }
  feedbackSending = false;
  refreshPhone();
}

// Clicks in the app (phone.js sends them here)
function feedbackClick(event) {
  const kind = event.target.closest("[data-feedback-kind]");
  const button = event.target.closest("[data-feedback]");
  if (kind && Object.hasOwn(FEEDBACK_KINDS, kind.dataset.feedbackKind)) {
    feedbackKind = kind.dataset.feedbackKind;
    feedbackShown = feedbackDraft;
    feedbackNote = "";
    refreshPhone();
  }
  if (button && button.dataset.feedback === "send") sendFeedback();
  if (button && button.dataset.feedback === "signin") openAccountPanel();   // porch.js
}

// main.js calls this once
function setupFeedback() {
  document.getElementById("phone-screen").addEventListener("input", (event) => {
    if (event.target.id === "feedback-text") feedbackDraft = event.target.value;
  });
}
