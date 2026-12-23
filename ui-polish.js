// =========================================================
// UI POLISH (graphics pass G5, 2026-12-12)
// Emoji look different on every computer (and clash with the pixel art).
// This file swaps the emoji the UI uses most for our own PIXEL ICONS (ui-pixel.js),
// everywhere on the page, without changing the code that writes the text:
//   - a "MutationObserver" (a browser helper) tells us when new text appears,
//   - we split the text and put a little <img> where the emoji was.
// The emoji stays in the page as hidden text, so screen readers (and our tests)
// still read it. We only ever add <img> elements we made: player text is never
// turned into HTML (that would be a security hole: see escapeHtml in notifications.js).
// =========================================================

// ---------------------------------------------------------
// New icons (16 × 16), added to the PIXEL_ICONS list in ui-pixel.js
// ---------------------------------------------------------
Object.assign(PIXEL_ICONS, {
  gift(p) {        // a present with a bow
    p.rect(2, 7, 12, 8, "#e63946");
    p.rect(1, 5, 14, 3, "#ff6b7a");
    p.rect(7, 5, 2, 10, "#ffd35a");
    p.rect(4, 2, 3, 3, "#ffd35a"); p.rect(9, 2, 3, 3, "#ffd35a");
    p.rect(6, 4, 4, 1, "#e8a427");
  },
  party(p) {       // a party popper with confetti
    for (let i = 0; i < 7; i++) p.rect(2 + i, 13 - i, 8 - i, 1, i % 2 ? "#c77dff" : "#9b5de5");
    p.px(10, 2, "#ffd35a"); p.px(13, 4, "#e63946"); p.px(12, 8, "#4cc9f0");
    p.px(8, 1, "#80c060"); p.px(14, 1, "#ff9f1c"); p.rect(11, 5, 1, 1, "#ffffff");
  },
  sparkle(p) {     // a four-point star, plus a tiny one
    p.rect(6, 1, 2, 12, "#ffd35a");
    p.rect(1, 6, 12, 2, "#ffd35a");
    p.rect(5, 5, 4, 4, "#fff1a8");
    p.rect(12, 11, 1, 3, "#ffd35a"); p.rect(11, 12, 3, 1, "#ffd35a");
  },
  star(p) {        // a fat gold star
    p.rect(7, 1, 2, 3, "#ffd35a");
    p.rect(6, 4, 4, 2, "#ffd35a");
    p.rect(1, 6, 14, 2, "#ffd35a");
    p.rect(3, 8, 10, 2, "#ffd35a");
    p.rect(4, 10, 8, 2, "#ffd35a");
    p.rect(3, 12, 3, 2, "#e8a427"); p.rect(10, 12, 3, 2, "#e8a427");
    p.rect(7, 6, 1, 2, "#fff1a8");
  },
  cake(p) {        // a birthday cake with a candle
    p.rect(7, 1, 2, 2, "#ff9f1c");
    p.rect(7, 3, 2, 4, "#f4f1ea");
    p.rect(2, 7, 12, 3, "#ffb5c5");
    p.rect(2, 10, 12, 4, "#c97b4a");
    p.rect(2, 9, 12, 1, "#f4f1ea");
    p.rect(1, 14, 14, 1, "#d8d0c0");
  },
  question(p) {    // a big "?"
    p.rect(4, 2, 8, 2, "#4a90d9");
    p.rect(10, 3, 3, 4, "#4a90d9");
    p.rect(7, 7, 4, 2, "#4a90d9");
    p.rect(7, 9, 3, 2, "#4a90d9");
    p.rect(7, 12, 3, 3, "#4a90d9");
    p.rect(3, 3, 3, 2, "#4a90d9");
  },
  door(p) {        // a wooden door
    p.rect(3, 1, 10, 14, "#9a6233");
    p.rect(4, 2, 8, 12, "#c98b4f");
    p.rect(5, 3, 6, 4, "#9a6233"); p.rect(5, 8, 6, 5, "#9a6233");
    p.rect(10, 8, 1, 1, "#ffd35a");
  },
  bulb(p) {        // a light bulb: an idea, a tip
    p.ellipse(8, 6, 5, 5, "#ffd35a");
    p.rect(6, 3, 2, 2, "#fff6c8");
    p.rect(6, 11, 4, 2, "#8d99ae");
    p.rect(6, 13, 4, 1, "#5c6678");
  },
  heartEmpty(p) {  // an empty heart (friendship not reached yet)
    PIXEL_ICONS.heart(p);
    p.ellipse(5, 6, 1, 1, "#f4f1ea");
    p.ellipse(11, 6, 1, 1, "#f4f1ea");
    for (let y = 7; y < 12; y++) p.rect(4 + (y - 7), y, 9 - (y - 7) * 2 - 1, 1, "#f4f1ea");
  },
  wave(p) {        // a waving hand
    p.rect(4, 5, 8, 9, "#f2c27b");
    for (const x of [4, 6, 8, 10]) p.rect(x, 1 + (x === 4 || x === 10 ? 2 : 0), 2, 6, "#f2c27b");
    p.rect(1, 7, 3, 2, "#f2c27b"); p.rect(2, 9, 2, 2, "#f2c27b");
    p.rect(13, 2, 1, 3, "#8d99ae"); p.rect(14, 6, 1, 2, "#8d99ae");   // motion lines
  },
});

// ---------------------------------------------------------
// Which emoji become which icon
// ---------------------------------------------------------
const EMOJI_ICONS = {
  "🎁": "gift", "🎉": "party", "✨": "sparkle", "⭐": "star", "★": "star", "🎂": "cake", "❓": "question",
  "🚪": "door", "💡": "bulb", "👋": "wave", "♥": "heart", "❤": "heart", "💛": "heart", "💕": "heart", "♡": "heartEmpty",
  "🏠": "house", "🏡": "home", "🌳": "garden", "🔒": "lock", "🐾": "pets", "🏆": "ranking", "🧳": "bag",
  "📚": "study", "📖": "study", "📘": "study", "🌱": "seeds", "💬": "chat", "✏": "pencil", "📜": "quests",
  "🪙": "gold", "🗳": "elections", "📦": "box", "💼": "work", "💻": "profession", "🛒": "market",
  "🐟": "fish", "🪵": "wood", "🌿": "herbs", "🌸": "flowers", "🌷": "flowers", "🥕": "crops", "🔨": "craft",
  "💌": "messages", "🔔": "notifications", "📱": "phone", "✅": "check", "✔": "check", "✓": "check",
  "👥": "friends", "👤": "profile", "🏮": "porch", "☀": "sunny", "❄": "snowy", "🔧": "gears", "🍲": "cookPot",
};
// One pattern that finds any of them (+ the invisible "show as emoji" mark ️ after some)
const EMOJI_PATTERN = new RegExp("(" + Object.keys(EMOJI_ICONS).join("|") + ")\\uFE0F?", "gu");

// Not inside these: typing boxes, the hidden copies we make, and scripts
const SKIP_EMOJI = "input, textarea, script, style, .emo, [data-keep-emoji]";

// Swaps the emoji in one text node for icons
function pixelizeTextNode(node) {
  const text = node.nodeValue;
  EMOJI_PATTERN.lastIndex = 0;
  if (!text || !EMOJI_PATTERN.test(text)) return;
  const parent = node.parentElement;
  if (!parent || parent.closest(SKIP_EMOJI)) return;

  const parts = document.createDocumentFragment();
  let last = 0;
  EMOJI_PATTERN.lastIndex = 0;
  for (const match of text.matchAll(EMOJI_PATTERN)) {
    parts.append(text.slice(last, match.index));
    parts.append(emojiIcon(match[0], EMOJI_ICONS[match[1]]));
    last = match.index + match[0].length;
  }
  parts.append(text.slice(last));
  node.replaceWith(parts);
}

// <span class="emo"><img ...><span class="emo-text">🎁</span></span>
function emojiIcon(emoji, iconName) {
  const span = document.createElement("span");
  span.className = "emo";
  const img = document.createElement("img");
  img.className = "px-icon emo-icon";
  img.src = iconPicture(iconName);   // ui-pixel.js (cached)
  img.alt = "";
  const hidden = document.createElement("span");
  hidden.className = "emo-text";
  hidden.textContent = emoji;        // textContent: plain text, never HTML
  span.append(img, hidden);
  return span;
}

// Every text node inside an element
function pixelizeEmoji(root) {
  if (root.nodeType === Node.TEXT_NODE) return pixelizeTextNode(root);
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP_EMOJI)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);   // collect first: we change the page while swapping
  nodes.forEach(pixelizeTextNode);
}

// main.js calls this once: swap what's there, then watch for new text
function setupEmojiIcons() {
  pixelizeEmoji(document.body);
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === "characterData") pixelizeTextNode(change.target);
      else change.addedNodes.forEach(pixelizeEmoji);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}

// ---------------------------------------------------------
// ASKING THE PLAYER (2026-12-18): "Are you sure?" in a cozy window of the game.
// The browser's own box (confirm) looks like a phone alarm and breaks the mood: never use it.
//   if (!(await askPlayer("Give up?", { yes: "Give up" }))) return;
// onYes (optional) runs INSIDE the tap on "yes": some browsers (iPhone) allow things like
// "may I send notifications?" only right in a tap, not a moment later.
// It answers true (yes) or false (no, ✕, the back button, a tap outside, or a new question).
// The text is put as text: a player's name in it is safe.
// ---------------------------------------------------------
let askDone = null;
let askOnYes = null;
function askPlayer(text, { yes = "Yes", no = "Not now", onYes = null, danger = false } = {}) {
  if (askDone) askDone(false);                                   // an older question: no
  const popup = document.getElementById("ask-popup");
  popup.querySelector(".ask-text").textContent = text;
  document.getElementById("ask-yes").textContent = yes;
  document.getElementById("ask-yes").classList.toggle("danger", danger);   // red: this one ends or deletes something
  document.getElementById("ask-no").textContent = no;
  popup.hidden = false;
  playSound("open");
  askOnYes = onYes;
  document.getElementById(danger ? "ask-no" : "ask-yes").focus();   // Enter never ends something by accident
  return new Promise((resolve) => {
    askDone = (answer) => { askDone = null; askOnYes = null; popup.hidden = true; resolve(answer); };
  });
}

function setupAsk() {
  const popup = document.getElementById("ask-popup");
  document.getElementById("ask-yes").addEventListener("click", () => { if (askDone) {
    playSound("click");
    const run = askOnYes;
    askDone(true);
    if (run) run();
  } });
  document.getElementById("ask-no").addEventListener("click", () => askDone && askDone(false));
  popup.addEventListener("click", (event) => { if (event.target === popup && askDone) askDone(false); });   // a tap outside
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && askDone) askDone(false); });
}
