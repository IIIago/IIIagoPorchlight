// =========================================================
// FOUR IN A ROW (2026-12-17): the versus game for two friends
//
// One piece at a time into a board of 7 columns and 6 rows. Four of yours in a line
// (across, up or diagonal) wins. The one who starts is the sun, the other one the moon.
//
// You don't have to be online together: play your move, close the game, and your friend
// answers later ("Your turn!", with a red number). If you're both here, it goes live.
//
// Where:
//   - Friends app › Games: every game, and "Challenge" for each friend
//   - 🎮 Play next to the emotes, when you're together (cook-together.js draws that window)
//   - a friend's profile, and your Chess table
//
// THE SERVER KEEPS THE GAME (supabase/12-four-in-a-row.sql): it checks whose turn it is, if the
// column has space, and who won. The browser only shows it. A game is one text, the columns
// played so far ("3324"): the board and the turn always come from it (game-rules.js: rowBoard).
//
// "Live" = after a move we send our friend a little message, "look again" (live.js, the event
// "row"). It says nothing else: they ask the SERVER what happened. So a fake message does nothing.
//
// Saved: state.fourRow = { day, paid, seen: [ids of the ended games we told you about] }
// SECURITY NOTE: the small daily prize is paid in the browser, like the others, for now.
// =========================================================

const fourRow = {
  games: [],        // from the server, checked (cleanRowGame), newest first
  wins: 0,          // your trophies
  loaded: false,
  notReady: false,  // the database doesn't know the game yet (12 not run)
  openId: null,     // the game on screen
  pick: null,       // phone: the column you tapped once (tap again to drop)
  sending: false,   // our move is on its way
  loading: null,    // the request running now (one at a time)
  again: false,     // something changed while it ran: ask once more
  asked: 0,         // when we last asked the server
  told: {},         // game id -> how many moves we already told you about ("Your turn!")
};

// How often to ask the server while the board is open and it's their turn (when they're
// online the "look again" message is faster; this is for a lost one)
const ROW_POLL_MS = 6000;

// The two pieces, 16 × 16: a sun and a moon. Different shapes too, not only colors.
Object.assign(PIXEL_ICONS, {
  rowSun(p) {
    p.ellipse(8, 8, 7, 7, "#c9741c"); p.ellipse(8, 8, 6, 6, "#ffc93a"); p.ellipse(8, 8, 3, 3, "#fff0a8");
    for (const [x, y] of [[7, 2], [7, 12], [2, 7], [12, 7]]) p.rect(x, y, 2, 2, "#e8952a");
  },
  rowMoon(p) {
    p.ellipse(8, 8, 7, 7, "#27305c"); p.ellipse(8, 8, 6, 6, "#5b6fc4");
    p.ellipse(7, 8, 4, 4, "#e9eeff"); p.ellipse(9, 7, 3, 3, "#5b6fc4"); p.rect(11, 10, 1, 1, "#e9eeff"); p.rect(10, 4, 1, 1, "#e9eeff");
  },
  rowBoard(p) {    // the game's icon: a little board
    p.rect(1, 2, 14, 12, "#8a5528"); p.rect(2, 3, 12, 10, "#b8763c");
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) p.rect(3 + x * 3, 4 + y * 3, 2, 2, "#5b3a1e");
    p.rect(3, 10, 2, 2, "#ffc93a"); p.rect(6, 10, 2, 2, "#8ea2f0"); p.rect(6, 7, 2, 2, "#ffc93a"); p.rect(9, 10, 2, 2, "#8ea2f0"); p.rect(9, 4, 2, 2, "#ffc93a");
  },
});

// ---------------------------------------------------------
// The games
// ---------------------------------------------------------
// SECURITY: a game has another player's name and look in it: keep only safe data. null = broken
function cleanRowGame(raw) {
  if (!isObject(raw) || !Number.isInteger(raw.id) || typeof raw.moves !== "string" || !/^[0-6]{0,42}$/.test(raw.moves)) return null;
  if ([0, 1, 2, 3, 4, 5, 6].some((col) => raw.moves.split(String(col)).length - 1 > 6)) return null;
  const person = cleanPerson(raw.other, { name: raw.name, playerId: raw.player_id, look: raw.look }, raw.last_seen);   // real-friends.js
  if (!person) return null;
  const count = (v) => clampNumber(Number(v), 0, 1e6, 0);
  return {
    id: raw.id, other: raw.other, person, iStart: raw.i_start === true, moves: raw.moves,
    result: ["playing", "four", "draw", "gave_up", "late"].includes(raw.result) ? raw.result : "playing",
    iWon: raw.i_won === true, myWins: count(raw.my_wins), theirWins: count(raw.their_wins),
    movedAt: Date.parse(raw.moved_at) - online.clockOffset || Date.now(),
  };
}

const rowGame = (id) => fourRow.games.find((g) => g.id === id) || null;
const rowGameWith = (userId) => fourRow.games.find((g) => g.other === userId && g.result === "playing") || null;
const rowMyTurn = (g) => g.result === "playing" && (g.moves.length % 2 === 0) === g.iStart;
const rowIsLate = (g) => g.result === "playing" && !rowMyTurn(g) && Date.now() - g.movedAt > RULES.fourRow.lateDays * 86400000;

// The red number: games that wait for you (messages.js, phone.js)
function rowTurnsWaiting() {
  return online.user ? fourRow.games.filter(rowMyTurn).length : 0;
}

// Asks the server. One request at a time: a change in the middle asks once more at the end.
async function refreshRowGames() {
  if (!realFriendsOn()) { fourRow.games = []; fourRow.loaded = false; return closeRow(); }
  if (fourRow.loading) { fourRow.again = true; return fourRow.loading; }
  fourRow.loading = (async () => {
    do {
      fourRow.again = false;
      fourRow.asked = Date.now();
      const user = myUserId();
      try {
        const data = await online.backend.myRowGames();
        if (myUserId() !== user) return;                        // signed out while we were asking
        if (fourRow.sending || fourRow.again) continue;         // we played meanwhile: this answer is old already
        fourRow.notReady = false;
        fourRow.error = "";
        fourRow.wins = clampNumber(Number(data && data.wins), 0, 1e6, 0);
        fourRow.games = (Array.isArray(data && data.games) ? data.games : []).slice(0, 40).map(cleanRowGame).filter(Boolean);
        rowNews(!fourRow.loaded);
        fourRow.loaded = true;
      } catch (error) {
        fourRow.notReady = missingInDatabase(error);             // my-street.js (else: no internet for a moment)
        fourRow.error = fourRow.notReady ? "" : "Couldn't load your games. Check your internet and try again.";
        continue;
      }
    } while (fourRow.again);
  })();
  try { await fourRow.loading; } finally { fourRow.loading = null; }
  updateMessageBadges();
  if (openAppId === "friends") refreshPhone();
  drawRow();
}

// What changed since the last time: "your turn", and games that ended
function rowNews(first) {
  const saved = rowSaved();
  for (const g of fourRow.games) {
    const onScreen = fourRow.openId === g.id;
    if (g.result === "playing") {
      const told = fourRow.told[g.id];
      fourRow.told[g.id] = g.moves.length;
      if (!rowMyTurn(g) || onScreen || told === g.moves.length) continue;
      if (first) continue;                                       // (opening the game: the red number is enough)
      const text = g.moves.length > 1 ? g.person.name + " played. Your turn!" : g.person.name + " wants to play Four in a Row!";
      smallToasts.push({ icon: "rowBoard", text, open: () => openRow(g.id) });             // street-social.js
      playSound("knock");
      rowOpenIfTogether(g);
    } else if (!saved.seen.includes(g.id)) {
      saved.seen = [...saved.seen, g.id].slice(-RULES.fourRow.seenKept);
      const paid = rowPrize(g);
      const how = g.result === "draw" ? "It's a draw with " + g.person.name : g.iWon ? "You won against " + g.person.name : g.person.name + " won";
      notify("Four in a Row: " + how + "." + (paid ? " +" + RULES.fourRow.prizeGold + " gold for playing today!" : ""));
      if (!onScreen && !first) smallToasts.push({ icon: "rowBoard", text: how + "!", open: () => openRow(g.id) });
      g.paid = paid;
      saveState();
    }
  }
}

// Together in the same house with nothing else open? Show the board right away
function rowOpenIfTogether(g) {
  const other = live.others[g.other];
  const busy = editingLayout || tutorialLocked() || PLACE_BLOCKERS.some((id) => { const el = document.getElementById(id); return el && !el.hidden; });   // crafting.js
  if (!busy && other && other.place !== "away" && other.place === myPlace()) openRow(g.id);
}

// The prize: one small one a day, for a game that was really played. Win or lose: if only
// winning paid, friends could lose on purpose. (Winning counts for your trophies.)
function rowPrize(g) {
  const saved = rowSaved();
  if (saved.paid || g.moves.length < RULES.fourRow.prizeMoves) return false;
  saved.paid = true;
  addGold(RULES.fourRow.prizeGold);
  updateHud();
  return true;
}

// The saved part. A save can be edited: checked each time.
function rowSaved() {
  const day = getQuestDay(Date.now());
  const s = isObject(state.fourRow) ? state.fourRow : {};
  state.fourRow = { day, paid: s.day === day && s.paid === true, seen: (Array.isArray(s.seen) ? s.seen : []).filter(Number.isInteger).slice(-RULES.fourRow.seenKept) };
  return state.fourRow;
}

// ---------------------------------------------------------
// Playing (the server checks everything again)
// ---------------------------------------------------------
// "Look again": our friend's game asks the server now, not in a minute
const rowPing = (userId) => sendToFriend(userId, "row", { from: myUserId(), to: userId });   // live.js

// live.js: a friend who's online says something changed
function onRowPing(payload) {
  if (payload.to !== myUserId() || fourRow.pingTimer) return;    // (we're going to look in a moment already)
  // Many messages at once = one question to the server, but the last one is never lost
  const wait = clampNumber(RULES.fourRow.lookAgainMs - (Date.now() - (fourRow.pinged || 0)), 0, RULES.fourRow.lookAgainMs, 0);
  fourRow.pingTimer = setTimeout(() => {
    fourRow.pingTimer = null;
    fourRow.pinged = Date.now();
    refreshRowGames();
  }, wait);
}

async function rowChallenge(userId) {
  if (!realFriendsOn() || fourRow.sending || typeof userId !== "string") return;
  fourRow.sending = true;
  try {
    const id = await online.backend.startRowGame(userId);
    track("row:challenge");                                      // metrics.js
    fourRow.told[id] = 0;                                        // (our own challenge is no news)
    fourRow.sending = false;
    await refreshRowGames();
    rowPing(userId);
    if (!rowGame(Number(id))) return showMessage(fourRow.error || "Couldn't open the game. Try again in a moment.");
    openRow(Number(id));
  } catch (error) {
    fourRow.sending = false;
    showMessage(rowError(error));
  }
}

const rowError = (error) => (missingInDatabase(error) ? "Four in a Row isn't open yet. Please try again later." : String(error.message || error));

// Drop a piece in a column
async function rowDrop(col) {
  const g = rowGame(fourRow.openId);
  if (!g || fourRow.sending || !rowMyTurn(g) || rowSpot(g.moves, col) < 0) return;
  const before = g.moves;
  fourRow.sending = true;
  fourRow.pick = null;
  g.moves += String(col);                                        // show it at once; the server's answer comes next
  playSound("thud");
  drawRow();
  let problem = "";
  track("row:move");                                             // metrics.js
  try { await online.backend.moveRowGame(g.id, col, before.length); }
  catch (error) { problem = rowError(error); g.moves = before; }
  fourRow.sending = false;
  await refreshRowGames();
  if (problem) return showMessage(problem);
  rowPing(g.other);
}

// Give up (or cancel a game that hasn't really started), or take the win after 3 days of waiting
async function rowStop(tooLate) {
  const g = rowGame(fourRow.openId);
  if (!g || g.result !== "playing" || fourRow.sending) return;
  // Always a real end (the first test: a "cancelled" game confused everyone). One game with each friend, until it ends.
  if (!tooLate && !(await askPlayer("Give up? " + g.person.name + " wins this game.", { yes: "Give up", no: "Keep playing", danger: true }))) return;
  if (!rowGame(g.id) || g.result !== "playing") return;          // (it ended while you were reading)
  fourRow.sending = true;
  try { await online.backend.stopRowGame(g.id, tooLate); } catch (error) { showMessage(rowError(error)); }
  fourRow.sending = false;
  await refreshRowGames();
  rowPing(g.other);
  if (!rowGame(g.id)) closeRow();
}

// ---------------------------------------------------------
// The board
// ---------------------------------------------------------
function openRow(id) {
  if (!rowGame(id)) return;
  fourRow.openId = id;
  fourRow.pick = null;
  if (editingLayout) toggleEditLayout();
  if (!document.getElementById("phone").hidden) togglePhone();
  playSound("open");
  drawRow();
}

function closeRow() {
  fourRow.openId = null;
  fourRow.pick = null;
  drawRow();
}

function drawRow() {
  const popup = document.getElementById("row-popup"), content = document.getElementById("row-content");
  const g = rowGame(fourRow.openId);
  popup.hidden = !g;
  document.body.classList.toggle("playing-row", !!g);
  if (!g) { content.innerHTML = ""; fourRow.drawn = ""; return; }
  const now = isOnlineNow("u-" + g.other), late = rowIsLate(g);
  // Draw again only when something changed: else the drop animation would start over
  const signature = JSON.stringify([g.id, g.moves, g.result, fourRow.pick, fourRow.sending, now, late, g.myWins, g.theirWins, LANG]);
  if (fourRow.drawn === signature) return;
  const dropped = fourRow.drawnMoves !== g.id + ":" + g.moves;   // a new piece: it falls
  fourRow.drawn = signature;
  fourRow.drawnMoves = g.id + ":" + g.moves;

  const name = escapeHtml(g.person.name), mine = g.iStart ? 0 : 1, myTurn = rowMyTurn(g) && !fourRow.sending;
  const line = rowLine(g.moves) || [], board = rowBoard(g.moves), last = g.moves.length ? Number(g.moves.at(-1)) : -1;
  const lastSpot = last < 0 ? -1 : rowSpot(g.moves.slice(0, -1), last) * 7 + last;
  const piece = (who) => pixelIcon(who === 0 ? "rowSun" : "rowMoon");
  const over = g.result !== "playing";
  const status = over ? rowResultText(g)
    : myTurn ? (fourRow.pick === null ? `<b>Your turn!</b>` : `<b>Tap the column again to drop it</b>`)
    : fourRow.sending ? `<span>Playing...</span>`
    : now ? `<span>${name} is thinking...</span>` : `<span>Waiting for ${name}. You can close this: we'll tell you.</span>`;

  let columns = "";
  for (let col = 0; col < 7; col++) {
    const spot = rowSpot(g.moves, col);                          // the row where a piece would land (-1 = full)
    let cells = "";
    for (let row = 5; row >= 0; row--) {
      const at = row * 7 + col, who = board[at];
      const ghost = who < 0 && myTurn && spot === row;
      cells += `<span class="row-cell ${line.includes(at) ? "line" : ""} ${at === lastSpot ? "last" : ""} ${at === lastSpot && dropped ? "drop" : ""}" style="--fall:${6 - row}">${
        who >= 0 ? piece(who) : ghost ? `<span class="row-ghost ${fourRow.pick === col ? "picked" : ""}">${piece(mine)}</span>` : ""}</span>`;
    }
    columns += `<button class="row-column ${fourRow.pick === col ? "picked" : ""}" data-row-col="${col}" ${myTurn && spot >= 0 ? "" : "disabled"} aria-label="${col + 1}">${cells}</button>`;
  }
  content.innerHTML = `
    <div class="row-players">
      <div class="row-player ${rowMyTurn(g) ? "turn" : ""}">${piece(mine)}<b>You</b><span class="row-score">${g.myWins}</span></div>
      <div class="row-player ${!over && !rowMyTurn(g) ? "turn" : ""}"><span class="row-score">${g.theirWins}</span><b data-no-translate>${name}</b>${piece(1 - mine)}</div>
    </div>
    <p class="row-status">${status}</p>
    <div class="row-board ${myTurn ? "my-turn" : ""}">${columns}</div>
    ${rowShortWin(g) ? `<p class="small row-paid">A short game (less than ${RULES.fourRow.prizeMoves} moves): it doesn't count for your trophies.</p>` : ""}
    ${over && g.paid ? `<p class="small row-paid">+${RULES.fourRow.prizeGold} gold for playing today!</p>` : ""}
    <div class="coop-answers">
      ${over ? `<button class="craft-button" data-row-again>Play again</button>`
        : late ? `<button class="craft-button" data-row-late>Take the win</button>` : ""}
      ${over ? "" : `<button class="craft-button soft" data-row-stop>Give up</button>`}
    </div>`;
}

function rowResultText(g) {
  const name = escapeHtml(g.person.name);
  if (g.result === "draw") return `<b>It's a draw! The board is full.</b>`;
  if (g.result === "gave_up") return g.iWon ? `<b>${name} gave up. You win!</b>` : `<b>You gave up. ${name} wins.</b>`;
  if (g.result === "late") return g.iWon ? `<b>${name} didn't come back. You win!</b>` : `<b>You were away for too long. ${name} wins.</b>`;
  return g.iWon ? `<b>Four in a row! You win! 🏆</b>` : `<b>${name} made four in a row. Good game!</b>`;
}

// Trophies (and the ranking) only count real games: else two friends could give up again and again
const rowShortWin = (g) => g.iWon && g.result !== "playing" && g.moves.length < RULES.fourRow.prizeMoves;

// ---------------------------------------------------------
// Friends app › Games
// ---------------------------------------------------------
// Everyone you can challenge: your friends, and the real neighbors of your street
function rowOpponents() {
  const all = [...realFriends.friends, ...street.friends];
  return all.filter((p, i) => all.findIndex((x) => x.id === p.id) === i && !rowGameWith(userIdOf(p.id)));
}

// Looking at your games: ask the server now (the first test: a friend's challenge only showed a minute later)
function rowLookNow() {
  if (realFriendsOn() && !fourRow.loading && Date.now() - fourRow.asked > RULES.fourRow.lookAgainMs * 5) refreshRowGames();
}

function drawRowTab() {
  if (!realFriendsOn()) return `<p class="small">Sign in to play with your friends.</p>`;
  rowLookNow();
  if (fourRow.notReady) return online.isAdmin
    ? `<p class="small search-error">Only you see this: run supabase/12-four-in-a-row.sql in the Supabase SQL Editor. Then Four in a Row works.</p>`
    : `<p class="small">Four in a Row isn't open yet. Please try again later.</p>`;
  if (!fourRow.loaded) return fourRow.error ? `<p class="small search-error">${fourRow.error}</p><button class="craft-button" data-row-retry>Try again</button>` : `<p class="small">Loading your games...</p>`;
  const rows = (list, title, note, button) => (list.length ? `<h3>${title}</h3>` + list.map((g) => rowListRow(g.person, note(g), `
      <button class="craft-button" data-row-open="${g.id}">${button}</button>`)).join("") : "");
  const playing = fourRow.games.filter((g) => g.result === "playing");
  const opponents = rowOpponents();
  return `
    <h3 class="row-title">${pixelIcon("rowBoard")} <span>Four in a Row</span> <span class="small">🏆 Games you won: ${fourRow.wins}</span></h3>
    ${rows(playing.filter(rowMyTurn), "Your turn", (g) => (g.moves.length ? "Played " + timeAgo(g.movedAt) : "You start!"), "Play")}
    ${rows(playing.filter((g) => !rowMyTurn(g)), "Waiting for your friend", (g) => (rowIsLate(g) ? "No answer for 3 days: you can take the win" : "You played " + timeAgo(g.movedAt)), "See the board")}
    <h3>New game</h3>
    <p class="small">Four of your pieces in a line wins. One move at a time: your friend can answer later, so you don't need to be online together.</p>
    ${opponents.length ? opponents.map((p) => rowListRow(p, "", `
      <button class="craft-button" data-row-challenge="${userIdOf(p.id)}">Challenge</button>`)).join("")
      : playing.length ? `<p class="small">You're already playing with everyone!</p>`
      : `<p class="small">No friends yet. Look for them in Find people, by name or #id.</p>`}
    ${rows(fourRow.games.filter((g) => g.result !== "playing"), "Just finished", (g) => (g.result === "draw" ? "A draw" : g.iWon ? "You won" : "They won"), "See the board")}`;
}

function rowListRow(person, note, buttons) {
  const now = isOnlineNow(person.id);
  return `
    <div class="friend-row">
      <button class="portrait-button" data-profile="${person.id}" title="Open profile">
        <img class="dm-face" src="${getCharacterPicture("down", "stand", false, person.look, "healthy")}" alt="">
      </button>
      <div class="dm-text">
        <b data-no-translate>${escapeHtml(person.name)}</b>
        <span class="small"><span class="status-dot ${activityStatus(now ? Date.now() : person.lastLogin)}"></span> <span>${note || (now ? "Online now" : "Last seen " + timeAgo(person.lastLogin))}</span></span>
        <div class="friend-buttons">${buttons}</div>
      </div>
    </div>`;
}

// On a profile, and in the Play window: one button, a new game or the one going on
function rowButton(houseId) {
  const id = userIdOf(houseId);
  if (!realFriendsOn() || !findFriend(houseId) || fourRow.notReady) return "";
  rowLookNow();
  const g = rowGameWith(id);
  return g ? `<button class="craft-button" data-row-open="${g.id}">${pixelIcon("rowBoard")} Four in a Row${rowMyTurn(g) ? `: your turn` : ""}</button>`
    : `<button class="craft-button" data-row-challenge="${id}">${pixelIcon("rowBoard")} Four in a Row</button>`;
}

// Clicks on "Challenge" and "Play" anywhere (the phone, the Play window)
function rowClick(event) {
  if (event.target.closest("[data-row-retry]")) { fourRow.asked = 0; refreshRowGames(); return true; }
  const challenge = event.target.closest("[data-row-challenge]"), open = event.target.closest("[data-row-open]");
  if (challenge) rowChallenge(challenge.dataset.rowChallenge);
  if (open) openRow(Number(open.dataset.rowOpen));
  return !!(challenge || open);
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupFourRow() {
  rowSaved();
  const popup = document.getElementById("row-popup");
  popup.addEventListener("click", (event) => {
    const t = event.target, column = t.closest("[data-row-col]"), g = rowGame(fourRow.openId);
    if (column && !column.disabled) {
      const col = Number(column.dataset.rowCol);
      // A finger covers what it taps: the first tap only shows where the piece lands
      if (isMobile() && fourRow.pick !== col) { fourRow.pick = col; playSound("click"); drawRow(); }
      else rowDrop(col);
    }
    if (t.closest("[data-row-again]") && g) rowChallenge(g.other);
    if (t.closest("[data-row-stop]")) rowStop(false);
    if (t.closest("[data-row-late]")) rowStop(true);
  });
  document.getElementById("row-close").addEventListener("click", closeRow);
  document.getElementById("phone-screen").addEventListener("click", rowClick);
  setInterval(() => {
    if (!fourRow.openId || document.hidden) return;
    const g = rowGame(fourRow.openId);
    if (g && g.result === "playing" && !rowMyTurn(g) && !fourRow.sending && Date.now() - fourRow.asked > ROW_POLL_MS) refreshRowGames();
    else drawRow();                                              // (they came online, or it's too late now)
  }, 1000);
}
