// =========================================================
// LIKES AND GIFTS WITH FRIENDS (multiplayer M3, 2026-12-12)
// On a real friend's yard (a visit), the sign has:
//   - a LIKE button: once a day per house, the count is real (everyone sees it)
//   - a GIFT button: send materials to their mailbox, with a note from a list
// When you play, your mailbox opens: gifts arrive with a popup, and
// "Maya liked your house!" shows in your notifications.
// The rules (5 gifts a day, 1-20 of a material, the notes) are in
// RULES.online, and the SERVER checks them (supabase/03-likes-gifts.sql).
//
// SECURITY:
//   - A gift from the server is checked again here: a real material,
//     an amount in range, a note from OUR list. Anything else is ignored.
//   - The sender's name comes from their cleaned profile (real-neighbors.js).
//   - The server marks a gift taken in the same step it hands it over,
//     so the same gift can't be taken twice (even with two tabs).
// =========================================================

let streetLikes = {};          // user id -> { total, likedToday }
let giftTarget = null;         // the friend (house id "u-...") the gift window is for
let giftChoice = { item: null, amount: 1, note: 0 };

const userIdOf = (houseId) => houseId.slice(2);   // "u-<uuid>" -> "<uuid>"

// The likes and the mailbox: real-neighbors.js calls this after loading the street
async function refreshSocial() {
  if (!online.user || !street.code) return;
  try {
    const rows = await online.backend.streetLikes();
    streetLikes = {};
    for (const row of rows) streetLikes[row.user_id] = { total: Number(row.total) || 0, likedToday: row.liked_today === true };
    await checkNewLikes();
    if (await isNewestGame()) {    // online.js: the server hands a gift over ONCE: never into an old game
      await openMailbox();
      await claimDeliveries();   // street-requests.js: what friends brought you
    }
    await refreshRequests();     // street-requests.js: what friends need
  } catch (error) {
    // Not set up yet (03-likes-gifts.sql) or no internet: try again next time
  }
}

// A real friend's house: its likes come from the server
function friendLikes(house) {
  const info = streetLikes[userIdOf(house.id)] || { total: 0, likedToday: false };
  return { likes: info.total, liked: info.likedToday };
}

// ---------------------------------------------------------
// Likes
// ---------------------------------------------------------
async function likeFriendHouse(houseId) {
  const friend = findFriend(houseId);
  if (!friend || friendLikes(friend).liked) return;
  try {
    const total = await online.backend.likeHouse(userIdOf(houseId));
    streetLikes[userIdOf(houseId)] = { total: Number(total) || 0, likedToday: true };
    playSound("pop");
    noteDaily("like");   // daily.js
    showMessage("You liked " + friend.name + "'s house!");
  } catch (error) {
    showMessage(String(error.message || error));
  }
  drawScenePanel();   // neighborhood.js: the button shows "Liked"
}

// "Maya liked your house!" for every like since last time
async function checkNewLikes() {
  const since = new Date(state.likesSeenAt || 0).toISOString();
  const likes = await online.backend.newLikes(since);
  for (const like of likes) {
    const friend = findFriend("u-" + like.from_user);
    const name = friend ? friend.name : "A neighbor";
    notify(name + " liked your house!");                   // notifications.js (escapes the text)
    smallToasts.push({ icon: "heart", text: name + " liked your house!" });   // a little toast on screen too (below)
    // +1: the server keeps MICROseconds (…:00.123456), the browser only milliseconds (…:00.123).
    // Without it, "after .123" still matched this same like, so it popped up again forever (playtest).
    state.likesSeenAt = Math.max(state.likesSeenAt || 0, (Date.parse(like.created_at) || 0) + 1);
  }
  if (likes.length) saveState();
}

// ---------------------------------------------------------
// Gifts: your mailbox
// ---------------------------------------------------------
// Is this a gift we accept? (the server can't know our materials: we check)
// (A delivery, what a friend brought for your request, can be bigger: up to maxRequestAmount.)
function isGoodGift(gift) {
  if (gift && gift.kind === "admin") return isGoodAdminGift(gift);   // admin.js: from the game owner (gold too)
  const most = gift && gift.kind === "delivery" ? RULES.online.maxRequestAmount : RULES.online.maxGiftAmount;
  return !!gift && Object.hasOwn(RULES.startingResources, gift.item)
    && Number.isInteger(gift.amount) && gift.amount >= 1 && gift.amount <= most;
}

// Takes the gifts from the server. They wait WRAPPED in your save (state.mailbox)
// until you open them on screen: a reload never loses one.
async function openMailbox() {
  const gifts = (await online.backend.claimGifts()).filter(isGoodGift);
  if (!gifts.length) return;
  for (const gift of gifts) {
    const friend = findFriend("u-" + gift.from_user);
    const from = friend ? friend.name : "A neighbor";
    const note = Number.isInteger(gift.note) && gift.note >= 0 && gift.note < RULES.online.giftNotes.length ? gift.note : 0;
    state.mailbox.push({ from, item: gift.item, amount: gift.amount, note });
    notify(from + " sent you " + gift.amount + " " + thingName(gift.item) + "!");   // blueprints.js: the plain name
  }
  state.mailbox = state.mailbox.slice(-RULES.online.mailboxKept);
  markPlayed();   // online.js: upload it
  saveState();
}

// SECURITY: the save can be edited. Keep only real, wrapped gifts (state.js calls this on load).
function cleanMailbox(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((g) => isGoodGift(g) && typeof g.from === "string")
    .map((g) => ({ from: g.from.slice(0, RULES.playerName.maxLength), item: g.item, amount: g.amount,
      note: Number.isInteger(g.note) && g.note >= 0 && g.note < RULES.online.giftNotes.length ? g.note : 0,
      ...(g.kind === "delivery" ? { kind: "delivery" } : {}),
      ...(g.kind === "admin" ? { kind: "admin", message: String(g.message || "").slice(0, RULES.online.adminMessageLength) } : {}) }))
    .slice(-RULES.online.mailboxKept);
}

// ---------------------------------------------------------
// The gift toast: a present that wiggles under the top bar until you open it
// ---------------------------------------------------------
let smallToasts = [];     // short toasts: { icon, text } (likes, a friend's new request)
let toastBusy = false;    // a toast is on screen

// Can a toast show now? Not over the title screen, the tutorial's first steps, a report or edit mode.
function toastCanShow() {
  return !editingLayout && document.getElementById("title-screen").hidden && document.getElementById("report-popup").hidden;
}

// main.js-style tick (every half second): show the next toast when the screen is free
function toastTick() {
  if (toastBusy || !toastCanShow()) return;
  if (state.mailbox.length) showGiftToast();
  else if (smallToasts.length) showSmallToast(smallToasts.shift());
}

function showGiftToast() {
  const toast = document.getElementById("gift-toast");
  const gift = state.mailbox[0];
  const more = state.mailbox.length - 1;
  toastBusy = true;
  toast.className = "gift-toast wrapped";
  toast.innerHTML = `
    <div class="toast-present">${pixelIcon("gift")}</div>
    <div class="toast-text"><b class="toast-title"></b><small class="toast-more"></small></div>
    <button type="button" class="craft-button" data-toast-open>Open</button>`;
  toast.querySelector(".toast-title").textContent = gift.kind === "admin" ? "🏮 A gift from the Porchlight team!"
    : gift.from + (gift.kind === "delivery" ? " brought what you asked for!" : " sent you a gift!");   // a name: text only
  toast.querySelector(".toast-more").textContent = more ? "and " + more + " more waiting" : "Click to unwrap it";
  toast.hidden = false;
  playSound("jingle");
}

// Open it: the present shakes, bursts, and what's inside goes to your bag
function openGiftToast() {
  const toast = document.getElementById("gift-toast");
  if (!toast.classList.contains("wrapped") || !state.mailbox.length) return;
  const gift = state.mailbox.shift();
  if (gift.item === "gold") addGold(gift.amount);           // only the owner's gifts can be gold
  else addResource(gift.item, gift.amount);                // state.js: NOW it's yours
  saveState();
  toast.classList.remove("wrapped");
  toast.classList.add("opening");                          // style.css: shake, then burst
  playSound("rustle");
  setTimeout(() => {
    toast.classList.replace("opening", "opened");
    toast.innerHTML = `
      <div class="toast-present">${pixelIcon(gift.item, "big")}</div>
      <div class="toast-text"><b>+${gift.amount} ${gift.item === "gold" ? "gold" : thingName(gift.item)}</b><small class="toast-note"></small></div>`;
    const note = gift.kind === "admin" ? (gift.message || "Thanks for playing!")
      : gift.kind === "delivery" ? "Here you go, neighbor!" : RULES.online.giftNotes[gift.note];
    toast.querySelector(".toast-note").textContent = gift.from + ": \"" + note + "\"";
    sparkleAround(toast.querySelector(".toast-present"));  // juice.js
    playSound("reward");
    updateHud();
    setTimeout(() => closeToast(toast), 4500);
  }, 700);
}

// A short toast that fades by itself: a like, a friend's new request
function showSmallToast({ icon, text, open = null }) {   // open: what a tap on it does
  const toast = document.getElementById("gift-toast");
  toastBusy = true;
  toast.className = "gift-toast like";
  toast.innerHTML = `<div class="toast-present">${pixelIcon(icon)}</div><div class="toast-text"><b class="toast-title"></b></div>`;
  toast.querySelector(".toast-title").textContent = text;   // has a player name: text only
  toast.classList.toggle("can-open", !!open);
  toast.onclick = open && (() => { toast.onclick = null; toast.hidden = true; open(); });
  toast.hidden = false;
  playSound("pop");
  setTimeout(() => closeToast(toast), 3500);
}

function closeToast(toast) {
  toast.onclick = null;
  toast.classList.add("leaving");
  setTimeout(() => { toast.hidden = true; toast.className = "gift-toast"; toastBusy = false; }, 400);
}

// ---------------------------------------------------------
// Gifts: sending one (the gift window)
// ---------------------------------------------------------
function openGiftPanel(houseId) {
  const friend = findFriend(houseId);
  if (!friend) return;
  giftTarget = houseId;
  const have = Object.keys(RULES.startingResources).filter((id) => state.resources[id] > 0);
  giftChoice = { item: have[0] || null, amount: 1, note: 0 };
  document.getElementById("gift-panel").hidden = false;
  drawGiftPanel();
}

function closeGiftPanel() {
  document.getElementById("gift-panel").hidden = true;
  giftTarget = null;
}

function drawGiftPanel() {
  const panel = document.getElementById("gift-panel");
  const friend = giftTarget && findFriend(giftTarget);
  if (!friend) return closeGiftPanel();
  const have = Object.keys(RULES.startingResources).filter((id) => state.resources[id] > 0);
  const most = giftChoice.item ? Math.min(state.resources[giftChoice.item], RULES.online.maxGiftAmount) : 0;
  giftChoice.amount = Math.max(1, Math.min(giftChoice.amount, most));

  const items = have.map((id) => `
    <button type="button" class="gift-item ${id === giftChoice.item ? "chosen" : ""}" data-gift-item="${id}" title="${thingName(id)}">
      ${pixelIcon(id)}<small>${state.resources[id]}</small>
    </button>`).join("");
  const amounts = [1, 5, 10, 20].filter((n) => n <= most).map((n) => `
    <button type="button" class="${n === giftChoice.amount ? "chosen" : ""}" data-gift-amount="${n}">${n}</button>`).join("");
  const notes = RULES.online.giftNotes.map((text, i) =>
    `<option value="${i}" ${i === giftChoice.note ? "selected" : ""}>${escapeHtml(text)}</option>`).join("");

  panel.innerHTML = `
    <div class="popup-top"><b class="popup-title">${pixelIcon("gift")} A gift for <span class="gift-name"></span></b>
      <button type="button" class="gift-close" data-gift-close>×</button></div>
    ${have.length ? `
      <p class="small">Pick a material from your bag:</p>
      <div class="gift-items">${items}</div>
      <p class="small">How many? <span class="gift-amounts">${amounts}</span></p>
      <p class="small">A note: <select class="gift-note">${notes}</select></p>
      <button type="button" class="craft-button" data-gift-send>Send ${giftChoice.amount} ${thingName(giftChoice.item)}</button>
      <p class="small">You can send ${RULES.online.giftsPerDay} gifts a day. They arrive in their mailbox next time they play.</p>`
    : `<p>Your bag is empty. Go on a trip first, then come back with a gift!</p>`}`;
  panel.querySelector(".gift-name").textContent = friend.name;   // a player name: text only
}

async function sendGift() {
  const friend = findFriend(giftTarget);
  const { item, amount, note } = giftChoice;
  if (!friend || !item || !(state.resources[item] >= amount)) return;   // you must have it (checked here)
  track("gift");   // metrics.js
  const button = document.querySelector("[data-gift-send]");
  button.disabled = true;
  try {
    await online.backend.sendGift(userIdOf(friend.id), item, amount, note);
    addResource(item, -amount);                            // only after the server said yes
    saveState();
    updateHud();
    playSound("mail");
    notify("You sent " + friend.name + " " + amount + " " + thingName(item) + ".");
    showMessage("Gift sent to " + friend.name + "!");
    closeGiftPanel();
  } catch (error) {
    button.disabled = false;
    showMessage(String(error.message || error));
  }
}

function setupStreetSocial() {
  setInterval(toastTick, 500);
  document.getElementById("gift-toast").addEventListener("click", (event) => {
    if (event.target.closest("[data-toast-open]") || event.target.closest(".gift-toast.wrapped .toast-present")) openGiftToast();
  });
  const panel = document.getElementById("gift-panel");
  panel.addEventListener("click", (event) => {
    const item = event.target.closest("[data-gift-item]");
    const amount = event.target.closest("[data-gift-amount]");
    if (item && Object.hasOwn(RULES.startingResources, item.dataset.giftItem)) { giftChoice.item = item.dataset.giftItem; drawGiftPanel(); }
    if (amount) { giftChoice.amount = Number(amount.dataset.giftAmount); drawGiftPanel(); }
    if (event.target.closest("[data-gift-send]")) sendGift();
    if (event.target.closest("[data-gift-close]")) closeGiftPanel();
  });
  panel.addEventListener("change", (event) => {
    if (event.target.matches(".gift-note")) giftChoice.note = Math.max(0, Math.min(RULES.online.giftNotes.length - 1, Number(event.target.value) || 0));
  });
}
