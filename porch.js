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
  // Friends from anywhere first (real-friends.js), then your street
  if (!onFriendStreet()) return drawRealFriends() + (realFriendsOn() ? "<h3>🏘️ Your street</h3>" : "") + drawPorchNoStreet();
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
      <button class="link-button" data-porch="copy">Copy invite</button></p>
    ${rows || `<p class="small">Nobody else lives here yet. Send the code to a friend: they type it in the ☁️ cloud menu.</p>`}`;
}

// Not signed in, or not on a street yet: say how to start
function drawPorchNoStreet() {
  if (!online.backend) return `<p class="small">Playing with friends needs the online version of the game.</p>`;
  return `
    <p>🏮 <b>Play with real friends</b></p>
    <p class="small">${online.user ? "Make a street, or type a friend's code to move onto theirs." : "Sign in first, then make a street (or join a friend's)."}</p>
    <button class="craft-button" data-porch="account">☁️ ${online.user ? "Make or join a street" : "Sign in"}</button>`;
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
  if (button.dataset.porch === "copy") {
    copyStreetCode();                                                  // real-neighbors.js
    showMessage((inviteLink() === street.code ? "Code " + street.code : "Invite link") + " copied: send it to your friends!");
  }
  if (button.dataset.porch === "account") {
    togglePhone();
    // After this click is done (or the "click outside" check would close it again)
    setTimeout(() => document.getElementById("account-button").click(), 0);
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
