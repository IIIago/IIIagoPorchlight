// =========================================================
// THE SHARED REQUEST BOARD (multiplayer M4, 2026-12-12)
// "Ask the street" (npcs.js) becomes real between friends:
//   1. You post "I need 20 cloth" (your gold is held, like before).
//   2. Your FRIENDS see it first, on their Board: "Maya needs 20 cloth".
//   3. The first friend who clicks "Bring it" gives the materials and
//      gets the reward (+ Street hearts). You get a wrapped delivery
//      in your mailbox (the gift toast, street-social.js).
//   4. Nobody in RULES.online.requestFriendsHours game hours? A made-up
//      neighbor brings it, like before (the game cancels it online first).
// So the street really needs each other, and the game never gets stuck
// when friends are away.
//
// SECURITY:
//   - The server gives a request to ONE friend only (fill_request).
//   - A friend's request is checked here: a real material, an amount in
//     range, and the reward is never more than the fair price (askPrice).
//   - Names come from friends' cleaned profiles (real-neighbors.js).
// =========================================================

let friendRequests = [];     // open requests from friends: { id, from, item, amount, reward }
let knownRequestIds = null;  // ids we already told you about (null = not loaded yet: don't announce old ones)

// Are you on a street with friends? (then your requests go to them first)
function onFriendStreet() {
  return !!(online.user && street.code && street.friends.length);
}

// The fair reward for bringing it: never more than "Ask the street" pays (npcs.js)
function fairReward(item, amount, reward) {
  return Math.max(0, Math.min(Number(reward) || 0, askPrice(item, amount)));
}

function isGoodRequest(row) {
  return !!row && Object.hasOwn(RULES.startingResources, row.item)
    && Number.isInteger(row.amount) && row.amount >= 1 && row.amount <= RULES.online.maxRequestAmount;
}

// ---------------------------------------------------------
// Your own request (npcs.js postAsk / checkAsk / cancelAsk call these)
// ---------------------------------------------------------
// Puts your new request on the street board. Friends get the first hours.
async function postAskOnline(ask) {
  if (!onFriendStreet()) return;
  try {
    ask.serverId = Number(await online.backend.postRequest(ask.thing, ask.amount, ask.price));
    ask.acceptAt = Math.max(ask.acceptAt, ask.postedAt + RULES.online.requestFriendsHours * RULES.secondsPerGameHour * 1000);
    saveState();
    if (openAppId === "quests" || openAppId === "porch") refreshPhone();
  } catch (error) {
    // Couldn't post online: a made-up neighbor brings it, like before
  }
}

// Time's up and no friend brought it: take it off the street board first.
// Returns true when a made-up neighbor may bring it now.
let cancellingAsk = false;
function readyForNeighbor(ask) {
  if (!ask.serverId) return true;
  if (!cancellingAsk && !ask.friendTook) {
    cancellingAsk = true;
    online.backend.cancelRequest(ask.serverId)
      .then((cancelled) => {
        if (cancelled) ask.serverId = null;                // off the board: a neighbor brings it next second
        else ask.friendTook = true;                        // a friend took it: the delivery is on its way
        saveState();
      })
      .catch(() => {})                                     // no internet: try again later
      .finally(() => { setTimeout(() => { cancellingAsk = false; }, 5000); });
  }
  return false;
}

// You cancel it: only if no friend took it already. true = cancelled (gold back).
async function cancelAskOnline(ask) {
  if (!ask.serverId) return true;
  try {
    const cancelled = await online.backend.cancelRequest(ask.serverId);
    if (!cancelled) { ask.friendTook = true; saveState(); }
    return cancelled;
  } catch (error) {
    showMessage("Couldn't reach the street board. Try again in a moment.");
    return false;
  }
}

// What friends brought you: wrapped deliveries in the mailbox (street-social.js shows them)
async function claimDeliveries() {
  const rows = (await online.backend.claimDeliveries()).filter(isGoodRequest);
  for (const row of rows) {
    const friend = findFriend("u-" + row.filled_by);
    const from = friend ? friend.name : "A neighbor";
    state.mailbox.push({ from, item: row.item, amount: row.amount, note: 0, kind: "delivery" });
    notify("📦 " + from + " brought you " + row.amount + " " + thingName(row.item) + "!");
    const ask = state.npcs.ask;
    if (ask && ask.serverId === Number(row.id)) state.npcs.ask = null;   // your request is done
  }
  if (rows.length) {
    state.mailbox = state.mailbox.slice(-RULES.online.mailboxKept);
    markPlayed();   // online.js: upload it
    saveState();
    if (openAppId === "quests" || openAppId === "porch") refreshPhone();
  }
}

// ---------------------------------------------------------
// Friends' requests (the Porch app, porch.js)
// ---------------------------------------------------------
async function refreshRequests() {
  const rows = await online.backend.streetRequests();
  friendRequests = rows.filter(isGoodRequest).map((row) => {
    const friend = findFriend("u-" + row.from_user);
    return friend ? { id: Number(row.id), from: friend, item: row.item, amount: row.amount, reward: fairReward(row.item, row.amount, row.reward) } : null;
  }).filter(Boolean);
  // A new request from a friend: tell you (not the ones that were there when you arrived)
  const ids = new Set(friendRequests.map((r) => r.id));
  if (knownRequestIds) {
    for (const r of friendRequests) {
      if (knownRequestIds.has(r.id)) continue;
      notify("📌 " + r.from.name + " asked the street for " + r.amount + " " + thingName(r.item) + ". Open the 🏮 Porch app to help!");
      smallToasts.push({ icon: "porch", text: r.from.name + " needs " + r.amount + " " + thingName(r.item) + "!" });
    }
  }
  knownRequestIds = ids;
  updatePorchBadge();                                      // porch.js
  if (openAppId === "quests" || openAppId === "porch") refreshPhone();
}

function whyCantFill(request) {
  if (amountOwned(request.item) < request.amount) return "Needs " + (request.amount - amountOwned(request.item)) + " more";
  return "";
}

// How many friends' requests you could fill right now (the Porch app's badge)
function fillableRequests() {
  return friendRequests.filter((r) => !whyCantFill(r)).length;
}

async function fillFriendRequest(id) {
  const request = friendRequests.find((r) => r.id === id);
  if (!request || whyCantFill(request)) return;
  try {
    const rows = await online.backend.fillRequest(id);
    const row = rows && rows[0];
    // The server says what we took: it must be what we saw (and still in our bag)
    if (!isGoodRequest(row) || row.item !== request.item || row.amount !== request.amount) throw new Error("That request changed. Try again.");
    addResource(row.item, -row.amount);
    const gold = fairReward(row.item, row.amount, row.reward);
    addGold(gold);
    addFriendship(RULES.online.fillHearts);                // ranking.js: Street hearts
    saveState();
    updateHud();
    playSound("reward");
    noteNeighborHelped();                                  // weekly-goal.js
    notify("📦 You brought " + request.from.name + " " + row.amount + " " + thingName(row.item) + ": +" + gold + " gold, +" + RULES.online.fillHearts + " hearts.");
    showMessage(request.from.name + " will be so happy!");
  } catch (error) {
    showMessage(String(error.message || error));
  }
  friendRequests = friendRequests.filter((r) => r.id !== id);
  updatePorchBadge();
  if (openAppId === "quests" || openAppId === "porch") refreshPhone();
  refreshRequests().catch(() => {});
}

// The "Your friends need" cards (the Porch app's Needs tab)
function drawFriendRequestsSection() {
  if (!onFriendStreet()) return "";
  const cards = friendRequests.map((r) => {
    const why = whyCantFill(r);
    return `
      <div class="quest-card friend-request">
        <div class="quest-top">
          <img class="dm-face" src="${getCharacterPicture("down", "stand", false, r.from.look, "healthy")}" alt="">
          <div><b>${escapeHtml(r.from.name)}</b> <span class="quest-tier friend">Friend</span>
            <div class="small">"Could someone bring me ${r.amount} ${thingName(r.item)}?"</div></div>
        </div>
        <div class="quest-needs"><span class="cost ${why ? "short" : ""}">${pixelIcon(r.item)}${Math.min(amountOwned(r.item), r.amount)}/${r.amount}${thingLabel(r.item)}</span></div>
        <div class="small">Reward: ${pixelIcon("gold")} ${r.reward} · ${pixelIcon("heart")} ${RULES.online.fillHearts}</div>
        <button class="craft-button" data-fill-request="${r.id}" ${why ? "disabled" : ""}>${why || "📦 Bring it"}</button>
      </div>`;
  }).join("");
  return `
    <h3>💌 Your friends need</h3>
    ${cards || `<p class="small">No requests from your friends right now.</p>`}`;
}

function friendRequestsClick(event) {
  const fill = event.target.closest("[data-fill-request]");
  if (fill) fillFriendRequest(Number(fill.dataset.fillRequest));
}
