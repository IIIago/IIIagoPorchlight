// =========================================================
// RANKING (phone app) and FRIENDSHIP POINTS (hearts)
// You earn hearts ONLY by helping OTHER players:
//   cleaning leaves in a neighbor's yard, repairing a neighbor's
//   house after a disaster... (later: crafting for friends, gifts)
// The "Neighborhood Friend" ranking sorts the neighborhood by hearts.
// More rankings will come (city donors, best crafters...).
//
// SECURITY NOTE: hearts are in your save, so they can be edited.
// Rankings only mean something once the server counts the points.
// =========================================================

// Gives hearts for helping someone, and shows it.
function addFriendship(points) {
  if (points > 0) points = Math.round(points * (1 + foodNow("hearts")));   // food.js: tea and cookies
  state.friendship += points;
  saveState();
}

// Everyone in the neighborhood, sorted by hearts (most first)
function friendRanking() {
  // Your neighborhood (players who moved out aren't in it anymore)
  const people = myNeighbors().map((n) => ({ name: n.name, hearts: n.hearts, lastLogin: n.lastLogin, mine: false }));
  people.push({ name: state.name, hearts: state.friendship, lastLogin: Date.now(), mine: true });
  return people.sort((a, b) => b.hearts - a.hearts);
}

// Your place in the ranking (1 = first)
function myFriendRank() {
  return friendRanking().findIndex((p) => p.mine) + 1;
}

// ---------------------------------------------------------
// The app: the list of rankings, then one ranking
// ---------------------------------------------------------
const RANKINGS = ["Neighborhood Friend"];

function drawRankingApp() {
  if (!RANKINGS.includes(appSection)) {
    return `<p class="small">Who's the best at what?</p>`
      + sectionButton("Neighborhood Friend", pixelIcon("heart"), "You: #" + myFriendRank());
  }

  let rows = "";
  friendRanking().forEach((person, i) => {
    const medal = i < 3 ? ["gold", "silver", "bronze"][i] : "";
    // escapeHtml: a name is player text, so it must never become HTML (phone.js)
    rows += `
      <div class="rank-row ${person.mine ? "mine" : ""} ${medal}">
        <b class="rank-place">${i + 1}</b>
        <span class="rank-name">
          <span class="status-dot ${activityStatus(person.lastLogin)}"></span>
          ${escapeHtml(person.name)}${person.mine ? " (you)" : ""}
          <span class="small seen">${person.mine ? "online" : timeAgo(person.lastLogin)}</span>
        </span>
        <span>${pixelIcon("heart")} ${person.hearts}</span>
      </div>`;
  });

  return `
    <h3>${pixelIcon("heart")} Neighborhood Friend</h3>
    <p class="small">Earn hearts by helping neighbors: clean their leaves
      (+${RULES.friendship.leaf}), repair their house after a disaster (+${RULES.friendship.repair}).
      Helping yourself doesn't count!</p>
    ${rows}
    <p class="small">Later: the #1 each week gets the title "Neighborhood Friend".</p>`;
}
