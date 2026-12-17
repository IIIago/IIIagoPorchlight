// =========================================================
// THE PORCH APP: everything about your REAL friends, in one place
// (decided 2026-12-12: kept apart from the made-up neighbors' Quests,
// so friends' requests don't hide at the bottom of a long Board)
//
// Two tabs (phone.js PHONE_APPS):
//   💌 Needs   - what your friends asked the street for ("Bring it"),
//                and what YOU asked (posted from the Board's market ask)
//   👥 Friends - your street code and who lives on it: visit, like, gift
//
// Nothing here is trusted: the server checks every fill, like and gift
// (supabase/*.sql). This file only draws and sends clicks.
// =========================================================

// ---------------------------------------------------------
// 💌 Needs
// ---------------------------------------------------------
function drawPorchNeeds() {
  if (!onFriendStreet()) return drawPorchNoStreet();
  return `
    ${drawFriendRequestsSection()}
    <h3>📌 Your request</h3>
    ${drawMyAskStatus()}`;
}

// Your own ask, in one line (you post it on the Quests Board, npcs.js)
function drawMyAskStatus() {
  const ask = state.npcs.ask;
  if (!ask) {
    return `<p class="small">Need something? Ask the street in Quests › Neighbors: your friends see it here first.</p>
      <button class="link-button" data-porch="ask">Ask the street</button>`;
  }
  const how = ask.friendTook ? "A friend is bringing it! 🎉"
    : ask.serverId ? "Your friends can see it now." : "Waiting for a neighbor...";
  return `<div class="quest-card"><b>${ask.amount} ${thingName(ask.thing)}</b>
    <div class="small">${how}</div></div>`;
}

// ---------------------------------------------------------
// 🏡 Friends
// ---------------------------------------------------------
function drawPorchFriends() {
  // No street yet: how to get one comes first. Then friends from anywhere (real-friends.js), then your street
  if (!onFriendStreet()) return drawPorchNoStreet() + drawRealFriends();
  const rows = street.friends.map((f) => {
    const likes = friendLikes(f);   // street-social.js: { likes, liked } (liked = today)
    return `
      <div class="quest-card porch-friend">
        <div class="quest-top">
          <img class="dm-face" src="${getCharacterPicture("down", "stand", false, f.look, "healthy")}" alt="">
          <div><b>${escapeHtml(f.name)}</b>
            <div class="small">${isOnlineNow(f.id) ? `<span class="status-dot online"></span> <b>Online now</b>, ${placeText(live.others[userIdOf(f.id)].place)}` : "Played " + timeAgo(f.lastLogin)}
              · ${pixelIcon("heart")} ${likes.likes || 0} likes</div></div>
        </div>
        <div class="porch-buttons">
          <button class="craft-button" data-porch-visit="${f.id}">🏠 Visit</button>
          <button class="craft-button" data-porch-like="${f.id}" ${likes.liked ? "disabled" : ""}>${likes.liked ? "❤️ Liked" : "🤍 Like"}</button>
          <button class="craft-button" data-porch-gift="${f.id}">🎁 Gift</button>
        </div>
      </div>`;
  }).join("");
  return drawRealFriends() + `
    <h3>🏘️ Your street</h3>
    <p class="small">Your street's code: <b>${escapeHtml(street.code)}</b>
      ${rows ? `<button class="link-button" data-porch="invite">Invite friends</button>` : ""}</p>
    ${rows || drawStreetGuide()}`;
}

// THE STREET GUIDE (2026-12-16): how to bring your friends, in 3 steps you can do right here.
// It's always in the Porch app until someone moves in. Ana points to it once (ana-tips.js "invite").
// (Why not a lesson in Study, like Leadership? Almost nobody would find it, and playing next to a
// friend is the best thing in the game: it must be open to everyone.)
function drawStreetGuide() {
  const steps = [
    { done: !!online.user, title: "Sign in", text: "So your street is saved online.",
      button: `<button class="craft-button" data-porch="account">☁️ Sign in</button>` },
    { done: !!street.code, title: "Make your street", text: "Up to 9 players live on one street.",
      button: `<button class="craft-button" data-porch="make">🏘️ Make my street</button>` },
    { done: false, title: "Invite your friends", text: "Send them your link. They open it, create an account, and their house is next to yours!",
      button: `<button class="craft-button" data-porch="invite">💌 Invite friends</button>` },
  ];
  const now = steps.findIndex((step) => !step.done);   // only the next step has its button
  const list = steps.map((step, i) => `
    <li class="${step.done ? "done" : i === now ? "now" : ""}">
      <b>${step.done ? "✅" : i + 1 + "."} <span>${step.title}</span></b>
      ${step.done ? "" : `<div class="small">${step.text}</div>`}
      ${i === now ? step.button : ""}
    </li>`).join("");
  return `
    <div class="street-guide">
      <p>🏮 <b>Live next to your friends</b></p>
      <ol>${list}</ol>
    </div>`;
}

// Not signed in, or not on a street yet: say how to start
function drawPorchNoStreet() {
  if (!online.backend) return `<p class="small">Playing with friends needs the online version of the game.</p>`;
  return drawStreetGuide() + (online.user && !street.code ? `
    <p class="small">Did a friend send you a code? Move onto their street:</p>
    <div class="porch-join"><input id="porch-code" placeholder="Code (like K7QM2P)" maxlength="6" autocomplete="off" autocapitalize="characters">
      <button class="craft-button" data-porch="join">Join</button></div>` : "");
}

// The ☁️ panel (sign in), from inside the phone
function openAccountPanel() {
  togglePhone();
  // After this click is done (or the "click outside" check would close it again)
  setTimeout(() => {
    document.getElementById("account-panel").hidden = false;
    drawAccountPanel();   // online.js
  }, 0);
}

// Phones open their own "Share" window (WhatsApp, messages...). Computers copy the link.
async function inviteFriends() {
  const link = inviteLink();   // live.js
  if (isMobile() && navigator.share && link !== street.code) {
    try {
      return await navigator.share({ title: "Porchlight", text: tr("Come live on my street in Porchlight! 🏮"), url: link });
    } catch (error) {
      if (error.name === "AbortError") return;   // they closed it
    }
  }
  copyStreetCode();            // real-neighbors.js
  showMessage((link === street.code ? "Code " + street.code : "Invite link") + " copied: send it to your friends!");
}

// ---------------------------------------------------------
// Clicks (phone.js sends every click in the phone here)
// ---------------------------------------------------------
function porchClick(event) {
  friendRequestsClick(event);   // street-requests.js: "Bring it"
  realFriendsClick(event);      // real-friends.js: add, accept, visit...
  const button = event.target.closest("[data-porch]");
  const visit = event.target.closest("[data-porch-visit]");
  const like = event.target.closest("[data-porch-like]");
  const gift = event.target.closest("[data-porch-gift]");
  if (visit && findFriend(visit.dataset.porchVisit)) {
    togglePhone();                                                     // close the phone
    visitHouse(visit.dataset.porchVisit);                              // neighborhood.js
  }
  if (like) likeFriendHouse(like.dataset.porchLike).then(refreshPhone);   // street-social.js: the server counts it
  if (gift) openGiftPanel(gift.dataset.porchGift);                    // street-social.js
  if (!button) return;
  if (button.dataset.porch === "ask") openAppTab("quests", "neighbors");   // npcs.js: "Ask the street"
  if (button.dataset.porch === "invite") inviteFriends();
  if (button.dataset.porch === "account") openAccountPanel();
  const join = button.dataset.porch === "join", code = document.getElementById("porch-code");
  if (join || button.dataset.porch === "make") {
    button.disabled = true;                                            // one click, one street
    if (code) code.blur();                                             // (the phone doesn't redraw while you type)
    (join ? joinStreet(code.value) : makeStreet()).then(() => {        // real-neighbors.js
      button.disabled = false;
      showMessage(online.status);
      refreshPhone();
    });
  }
}

// The app icon's badge: friends' requests you can fill right now
function updatePorchBadge() {
  const icon = document.querySelector('.app-icon[data-app="porch"] .badge');
  if (!icon) return;
  const n = (onFriendStreet() ? fillableRequests() : 0) + realFriendBadge();   // + friend requests (real-friends.js)
  icon.textContent = n;
  icon.hidden = n === 0;
}
