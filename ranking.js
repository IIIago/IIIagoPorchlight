// =========================================================
// RANKINGS (the Ranking app) and FRIENDSHIP POINTS (hearts)
// Two kinds of rankings ("boards"), listed in game-rules.js (RULES.rankings):
//   - mini-games: your BEST score in each game (saved in state.bests). Also shown in the
//     mini-game window, before you start and when you finish.
//   - players: how you are NOW: level, gold, hearts, donations, comfort...
// Each one shows the top 10 of ALL real players, and your own place under it.
//
// Online: your scores go to the server with the cloud save (online.js) and right after a
// mini-game. The server keeps them and sorts them (supabase/08-rankings.sql).
// Not signed in: you see your own score and how to join.
//
// Hearts are earned ONLY by helping OTHERS (leaves, requests, repairs, gifts...). The hearts
// board also keeps the small ranking of your neighborhood (with the made-up neighbors).
//
// SECURITY NOTE: the browser counts the points, so a cheater can send a fake score. The
// server refuses impossible ones and only lets you write your own. A really safe ranking
// needs the server to run the games: later. Names come from other players: escapeHtml.
// =========================================================

// Gives hearts for helping someone, and shows it.
function addFriendship(points) {
  if (points > 0) points = Math.round(points * (1 + foodNow("hearts")));   // food.js: tea and cookies
  state.friendship += points;
  saveState();
}

// ---------------------------------------------------------
// Your scores
// ---------------------------------------------------------
function isBoard(id) {
  return Object.hasOwn(RULES.rankings.boards, id);
}

// How you are now on the "players" boards
const STAT_SCORES = {
  level:      () => getPlayerXp(state.traits),                  // game-rules.js (the level shown comes from the XP)
  gold:       () => state.gold,
  hearts:     () => state.friendship,
  // What you gave to the city, in gold: 10 wood count less than 10 gold
  donations:  () => Object.entries(state.city.donated).reduce((sum, [thing, n]) => sum + n * (thing === "gold" ? 1 : getThingValue(thing)), 0),
  comfort:    () => homeReport().comfort,                       // home.js
  collection: () => collectionProgress().found,                 // collection.js
  clicks:     () => state.clicks,                               // speedup.js counts them
  fourRow:    () => fourRow.wins,                               // four-in-a-row.js: from the server
};

// Your score on a board
function myScore(id) {
  const value = Object.hasOwn(STAT_SCORES, id) ? STAT_SCORES[id]() : state.bests[id];
  return Math.max(0, Math.floor(Number(value) || 0));
}

// A mini-game ended (minigame.js): is it your best? Returns true for a new record
// (not for your very first game: everything is a record then).
function noteBestScore(gameId, score) {
  if (!isBoard(gameId)) return false;
  const before = state.bests[gameId] || 0;
  const clean = Math.min(Math.max(0, Math.floor(score)), RULES.rankings.boards[gameId].most);
  if (clean <= before) return false;
  state.bests[gameId] = clean;
  saveState();
  return before > 0;
}

// Sends your scores to the server, if something changed. online.js calls this after the cloud
// save, so the score always belongs to the account this game belongs to.
let lastSentScores = "";
async function publishScores() {
  if (!online.user || state.cloudUserId !== online.user.id) return;
  const scores = {};
  for (const id of Object.keys(RULES.rankings.boards)) if (!RULES.rankings.boards[id].server) scores[id] = myScore(id);   // (fourRow: the server counts it)
  const text = online.user.id + JSON.stringify(scores);
  if (text === lastSentScores) return;
  await online.backend.submitScores(scores);
  lastSentScores = text;
}

// ---------------------------------------------------------
// The server's top 10
// ---------------------------------------------------------
// What we loaded: { match: { at: time, rows: [{ place, person, score }], error: "" } }. Not saved.
const rankings = {};

// Loads a board, unless we have it already and it's still fresh. fresh = true: load it anyway.
async function loadRanking(id, fresh = false) {
  if (!isBoard(id) || !realFriendsOn()) return;   // real-friends.js: signed in?
  const had = rankings[id];
  if (!fresh && had && Date.now() - had.at < RULES.rankings.refreshSeconds * 1000) return;
  rankings[id] = { rows: had ? had.rows : null, error: "", at: Date.now() };   // "at" now: we don't ask twice
  try {
    if (RULES.rankings.boards[id].street) {               // a ranking of STREETS, not players
      rankings[id].rows = await loadStreetRows(id);
      drawRankingBoxes();
      if (openAppId === "ranking" || openAppId === "porch") refreshPhone();
      return;
    }
    const rows = await online.backend.topScores(id);
    rankings[id].rows = (Array.isArray(rows) ? rows : []).slice(0, 11).map((row) => {
      // (real-friends.js: cleanPerson keeps only safe data, meetPerson = a click opens their profile)
      const person = meetPerson(cleanPerson(row.user_id, { name: row.name, playerId: row.player_id, look: row.look }, row.last_seen));
      return person && { place: Number(row.place) || 0, person, score: clampNumber(Number(row.score), 0, 1e9, 0), mine: row.user_id === online.user.id };
    }).filter(Boolean);
  } catch (error) {
    rankings[id].error = "The rankings aren't ready yet. Try again later.";
    console.warn("Ranking failed. Was supabase/08-rankings.sql run?", error);
  }
  drawRankingBoxes();
  if (openAppId === "ranking") refreshPhone();
}

// The streets' rankings (2026-12-18, supabase/18-street-names-scores.sql). The server never
// sends the invite code: only the name, the host's name, how many live there and the score.
async function loadStreetRows(id) {
  const rows = await online.backend.streetRankings(id);
  return (Array.isArray(rows) ? rows : []).slice(0, 11).map((row) => ({
    place: Number(row.place) || 0,
    name: cleanStreetName(row.name),                                 // real-neighbors.js: safe letters only
    host: typeof row.host_name === "string" ? row.host_name.slice(0, 20) : "",
    players: clampNumber(Number(row.players), 0, 99, 0),
    score: clampNumber(Number(row.score), 0, 1e9, 0),
    park: clampNumber(Number(row.park), 0, 9, 0),
    mine: row.mine === true,
  }));
}

// A street's name for the rankings: its name, or "Ana's street" while it has none
function streetRowName(row) {
  const name = row.mine ? myCustomStreetName() || row.name : row.name;
  if (name) return `<span data-no-translate>${escapeHtml(name)}</span>`;                  // a name players chose: never translated
  return row.host ? `<span>${escapeHtml(row.host)}'s street</span>` : "<span>A street</span>";
}

// Your street's row on a street board (null = not loaded, or not on the list yet)
function myStreetRow(id) {
  const data = rankings[id];
  return data && data.rows ? data.rows.find((row) => row.mine) || null : null;
}

// ---------------------------------------------------------
// Drawing
// ---------------------------------------------------------
// "48 tiles", "Lvl: 12", "[gold] 500"
function scoreHtml(id, score) {
  if (id === "level") return "Lvl: " + getPlayerLevel(score);   // game-rules.js
  const board = RULES.rankings.boards[id];
  return board.icon ? `${pixelIcon(board.icon)} ${score}` : score + " " + board.unit;
}

// One line. name, note and score are ready HTML: escape the player's text before.
function rankRow(place, name, note, score, mine, mineText = " (you)") {
  const medal = ["", "gold", "silver", "bronze"][place] || "";
  return `
    <div class="rank-row ${mine ? "mine" : ""} ${medal}">
      <b class="rank-place">${place}</b>
      <span class="rank-name">${name}${mine ? mineText : ""}${note}</span>
      <span class="rank-score">${score}</span>
    </div>`;
}

// The top 10 of a board (or why there's none)
function topTenHtml(id) {
  if (RULES.rankings.boards[id].street) return streetTopTenHtml(id);
  const mine = myScore(id);
  const myLine = mine > 0 ? `<p class="small">Your score: <b>${scoreHtml(id, mine)}</b></p>` : "";
  if (!online.backend) return myLine;   // the offline game
  if (!realFriendsOn()) return myLine + `<p class="small">Sign in (the cloud button at the top) to see the top 10 and join it!</p>`;
  const data = rankings[id];
  if (data && data.error) return myLine + `<p class="small">${data.error}</p>`;
  if (!data || !data.rows) return `<p class="small">Loading...</p>`;
  if (!data.rows.length) return `<p class="small">Nobody is here yet. Be the first!</p>`;
  return data.rows.map((row) => {
    const face = `<button class="portrait-button" data-profile="${row.person.id}" title="Open profile">
      <img class="rank-face" src="${getCharacterPicture("down", "stand", false, row.person.look, "healthy")}" alt=""></button>`;
    const gap = row.place > 10 ? `<div class="rank-gap">· · ·</div>` : "";   // your own row, further down
    return gap + rankRow(row.place, (row.mine ? "" : face) + " " + `<span>${escapeHtml(row.person.name)}</span>`, "", scoreHtml(id, row.score), row.mine);
  }).join("");
}

// The top 10 streets: a little house, the name, how many live there
function streetTopTenHtml(id) {
  if (!online.backend) return `<p class="small">Streets are for the online game.</p>`;
  if (!realFriendsOn()) return `<p class="small">Sign in and join a street (Porch app) to see the streets' ranking!</p>`;
  const data = rankings[id];
  if (data && data.error) return `<p class="small">${data.error}</p>`;
  if (!data || !data.rows) return `<p class="small">Loading...</p>`;
  if (!data.rows.length) return `<p class="small">No street is here yet. Be the first!</p>`;
  return data.rows.map((row) => {
    const gap = row.place > 10 ? `<div class="rank-gap">· · ·</div>` : "";
    const who = `<span class="small seen">👥 ${row.players}${row.park >= 1 ? " · 🎠" : ""}</span>`;
    return gap + rankRow(row.place, pixelIcon("street") + " " + streetRowName(row), who, scoreHtml(id, row.score), row.mine, " (yours)");
  }).join("");
}

// The mini-game window's ranking (minigame.js puts this box in it)
function rankingBoxHtml(id) {
  return `<h4>🏆 Top 10</h4><div class="ranking-box" data-ranking-box="${id}">${topTenHtml(id)}</div>`;
}

// Fills the boxes on the screen again when the server answered
function drawRankingBoxes() {
  document.querySelectorAll("[data-ranking-box]").forEach((box) => { box.innerHTML = topTenHtml(box.dataset.rankingBox); });
}

// ---------------------------------------------------------
// Your neighborhood by hearts (the made-up neighbors too)
// ---------------------------------------------------------
// Everyone in the neighborhood, sorted by hearts (most first)
function friendRanking() {
  // Your neighborhood (players who moved out aren't in it anymore)
  const people = myNeighbors().map((n) => ({ name: n.name, hearts: n.hearts, lastLogin: n.lastLogin, mine: false }));
  people.push({ name: state.name, hearts: state.friendship, lastLogin: Date.now(), mine: true });
  return people.sort((a, b) => b.hearts - a.hearts);
}

// Your place in the neighborhood (1 = first)
function myFriendRank() {
  return friendRanking().findIndex((p) => p.mine) + 1;
}

function neighborhoodHeartsHtml() {
  const rows = friendRanking().map((person, i) => rankRow(i + 1,
    `<span class="status-dot ${activityStatus(person.lastLogin)}"></span> ${escapeHtml(person.name)}`,
    `<span class="small seen">${person.mine ? "online" : timeAgo(person.lastLogin)}</span>`,
    `${pixelIcon("heart")} ${person.hearts}`, person.mine)).join("");
  return `
    <h3>${pixelIcon("heart")} Neighborhood Friend</h3>
    <p class="small">Earn hearts by helping neighbors: clean their leaves
      (+${RULES.friendship.leaf}), repair their house after a disaster (+${RULES.friendship.repair}).
      Helping yourself doesn't count!</p>
    ${rows}`;
}

// ---------------------------------------------------------
// The Ranking app (phone.js): the list of boards, then one board
// ---------------------------------------------------------
function drawRankingApp() {
  const boards = RULES.rankings.boards;
  if (!isBoard(appSection)) {
    const list = (group) => Object.keys(boards).filter((id) => boards[id].group === group).map((id) => `
      <button class="trait-row section-row rank-board" data-section="${id}">
        ${pixelIcon(boards[id].picture)} <span class="section-info"><span>${boards[id].name}</span>
        <span class="small">${boards[id].street ? streetLineHtml(id) : "You: " + (myScore(id) > 0 ? scoreHtml(id, myScore(id)) : "-")}</span></span>
      </button>`).join("");
    return `
      <p class="small">Who's the best at what?</p>
      <h3>🏘️ Streets</h3>${list("streets")}
      <h3>👥 Players</h3>${list("players")}
      <h3>🎮 Mini-games</h3>${list("games")}
      <h3>🤝 With friends</h3>${list("together")}`;   // streets first: a community game (2026-12-18)
  }
  loadRanking(appSection);
  const board = boards[appSection];
  return `
    <h3>${pixelIcon(board.picture)} ${board.name}</h3>
    <p class="small">${board.how}</p>
    ${topTenHtml(appSection)}
    ${appSection === "hearts" ? neighborhoodHeartsHtml() : ""}`;
}

// "Your street: #2" on the list of boards (loads it the first time)
function streetLineHtml(id) {
  if (!street.code) return "Your street: -";
  loadRanking(id);
  const row = myStreetRow(id);
  return row ? `Your street: 🏅 ${row.place} · ${scoreHtml(id, row.score)}` : "Your street: -";
}

// SECURITY: the save can be edited. Keep only real boards and possible numbers (main.js calls this once).
function setupRankings() {
  const saved = state.bests && typeof state.bests === "object" ? state.bests : {};
  state.bests = {};
  for (const [id, board] of Object.entries(RULES.rankings.boards)) {
    if (board.group !== "players" && !board.server && Number.isInteger(saved[id]) && saved[id] > 0 && saved[id] <= board.most) state.bests[id] = saved[id];
  }
  if (!Number.isInteger(state.clicks) || state.clicks < 0) state.clicks = 0;
}
