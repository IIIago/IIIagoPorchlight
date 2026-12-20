// =========================================================
// ELECTIONS (phone app "Elections")
// Two roles are elected:
//   Mayor            -> runs the city (the whole city votes)
//   Community Leader -> speaks for a neighborhood (only its people vote)
//
// The calendar is the same for EVERY player, because it comes from the
// clock (like the weather):
//
//   |------------- mandate #5 (14 days) -------------|---- mandate #6 ...
//                                  |-- campaign #6 --|
//                                    (last 3 days: apply and vote)
//
// - During the campaign anyone can apply for ONE role, with a message
//   (up to 256 characters) saying why people should vote for them.
// - Each player votes once per role.
// - When the new mandate starts, the votes are counted: most votes wins.
//   A tie goes to whoever applied first.
// - The winner's profession becomes that role (no longer a Freelancer).
//   They can still work from home, and earn a bit more (game-rules.js).
//
// For now the other candidates and voters are the made-up players, and
// their votes come from hash() (always the same). Helpful players (with
// more hearts) get picked a little more often.
//
// SECURITY: all of this must move to the SERVER. In the browser a player
// could edit the votes, the clock or their profession in the save.
// The server will count the votes, and allow one vote per account.
// =========================================================

// The day the first mandate started (the calendar counts from here)
const ELECTION_EPOCH = Date.UTC(2026, 11, 1);

// How many made-up candidates run for each role
const NPC_CANDIDATES = { mayor: 3, leader: 2 };

// Made-up campaign messages
const CAMPAIGN_MESSAGES = {
  mayor: [
    "A hospital first, then a park. A city that takes care of its people!",
    "Lower taxes and more buildings. I will use every coin of the storage for you.",
    "I fixed more houses after storms than anyone. Let me fix the whole city.",
    "Schools! A city that studies is a city that grows.",
    "More jobs for everyone: teachers, firefighters, doctors, chefs.",
    "I'll publish every coin I spend. No secrets in City Hall.",
  ],
  leader: [
    "I clean everyone's leaves. Now let me ask the mayor for what our street needs.",
    "Our neighborhood deserves storm repairs paid by the city. I'll fight for it.",
    "I know all of you. I'll take your requests straight to City Hall.",
    "Parties every week and a cleaner street. Vote for me!",
  ],
};

// ---------------------------------------------------------
// The calendar
// ---------------------------------------------------------
function gameDayMs() { return 24 * RULES.secondsPerGameHour * 1000; }
function mandateMs() { return RULES.elections.mandateDays * gameDayMs(); }
function campaignMs() { return RULES.elections.campaignDays * gameDayMs(); }

// "Now" for elections (the dev panel can move it forward to test)
function electionNow() { return Date.now() + (state.election.devOffset || 0); }

// The number of the mandate running right now: #0, #1, #2...
function currentTerm(now = electionNow()) { return Math.floor((now - ELECTION_EPOCH) / mandateMs()); }
function termStart(term) { return ELECTION_EPOCH + term * mandateMs(); }
function campaignStart(term) { return termStart(term) - campaignMs(); }
function nextTerm() { return currentTerm() + 1; }

// Is the campaign for the next mandate open (can you apply and vote)?
function campaignOpen() {
  return electionNow() >= campaignStart(nextTerm());
}

// Seconds until a moment on the election clock (for the countdowns)
function secondsUntil(time) {
  return Math.max(0, Math.ceil((time - electionNow()) / 1000));
}

// ---------------------------------------------------------
// Candidates and votes
// ---------------------------------------------------------

// The made-up candidates for one role in one mandate's election.
// Mayor candidates come from the whole city, leaders from your neighborhood.
// Nobody runs for both roles.
function npcCandidates(term, role) {
  // Shuffle the players the same way every time, using hash()
  const shuffled = (people, salt) => people
    .map((p) => ({ p: p, r: hash(term * 7.77 + p.playerId * 0.913 + salt) }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.p);
  const living = PLAYERS.filter((p) => !isMovedOut(p));
  const mayors = shuffled(living, 1).slice(0, NPC_CANDIDATES.mayor);
  const people = role === "mayor" ? mayors
    : shuffled(living.filter((p) => p.neighborhood === MY_NEIGHBORHOOD && !mayors.includes(p)), 2).slice(0, NPC_CANDIDATES.leader);

  const messages = CAMPAIGN_MESSAGES[role];
  return people.map((p) => ({
    id: p.id,
    name: p.name,
    look: p.look,
    hearts: p.hearts,
    message: messages[Math.floor(hash(term * 3.1 + p.playerId) * messages.length)],
    at: campaignStart(term) + hash(term + p.playerId * 1.7) * campaignMs() * 0.5,   // applied in the first half
    mine: false,
  }));
}

// Everyone running for a role at the moment "now" (you too, if you applied),
// in the order they applied
function candidates(term, role, now = electionNow()) {
  const list = npcCandidates(term, role).filter((c) => c.at <= now);   // only who applied already
  const el = state.election;
  if (el.term === term && el.applied && el.applied.role === role) {
    list.push({ id: "me", name: state.name, look: state.character.look, hearts: state.friendship,
      message: el.applied.message, at: el.applied.at, mine: true });
  }
  return list.sort((a, b) => a.at - b.at);
}

// Who votes: the whole city for mayor, your neighborhood for leader (made-up players only:
// YOUR vote is added separately)
function voters(role) {
  return PLAYERS.filter((p) => !isMovedOut(p) && (role === "mayor" || p.neighborhood === MY_NEIGHBORHOOD));
}

// Picks one candidate, where players with more hearts are a bit more likely.
// roll = a number from 0 to 1
function weightedPick(list, roll) {
  const weight = (c) => 1 + c.hearts / RULES.elections.heartsPerVoteWeight;
  let left = roll * list.reduce((sum, c) => sum + weight(c), 0);
  for (const c of list) {
    left -= weight(c);
    if (left < 0) return c;
  }
  return list[list.length - 1];
}

// Counts the votes of one role's election, as they are at the moment "now".
// Returns the candidates with their votes, winner first.
function tally(term, role, now = electionNow()) {
  const until = Math.min(now, termStart(term));   // voting stops when the mandate starts
  const list = candidates(term, role, until);
  const votes = new Map(list.map((c) => [c.id, 0]));
  const salt = role === "mayor" ? 0.31 : 0.67;

  // Each made-up voter votes at their own moment during the campaign,
  // for one of the candidates who had applied by then
  for (const voter of voters(role)) {
    const when = campaignStart(term) + hash(term * 1.3 + voter.playerId * 2.9 + salt) * campaignMs();
    if (when > until) continue;                   // hasn't voted yet
    const running = list.filter((c) => c.at <= when);
    if (!running.length) continue;
    const choice = running.find((c) => c.id === voter.id)      // candidates vote for themselves
      || weightedPick(running, hash(term * 5.7 + voter.playerId * 0.77 + salt));
    votes.set(choice.id, votes.get(choice.id) + 1);
  }

  // Your vote (Object.hasOwn: the saved votes could be edited)
  const el = state.election;
  if (el.term === term && Object.hasOwn(el.votes, role) && votes.has(el.votes[role])) {
    votes.set(el.votes[role], votes.get(el.votes[role]) + 1);
  }
  // Dev panel: extra votes for you
  if (el.term === term && votes.has("me")) votes.set("me", votes.get("me") + (el.devVotes || 0));

  return list
    .map((c) => ({ ...c, votes: votes.get(c.id) }))
    .sort((a, b) => b.votes - a.votes || a.at - b.at);   // most votes; a tie: who applied first
}

// ---------------------------------------------------------
// Who holds each role now
// ---------------------------------------------------------
function currentMayorName() {
  const r = state.election.results;
  return r && r.mayor ? r.mayor.name : "nobody";
}
function currentLeaderName() {
  const r = state.election.results;
  return r && r.leader ? r.leader.name : "nobody";
}

// A player's profession: an elected role, or Freelancer
function professionOf(player) {
  if (player.mine) return state.profession;
  const r = RULES.elections.open ? state.election.results : null;
  if (r && r.mayor && r.mayor.id === player.id) return "mayor";
  if (r && r.leader && r.leader.id === player.id) return "leader";
  return "freelancer";
}

// main.js calls this every second. When a new mandate starts, count the
// votes of its election and give the roles to the winners.
function checkElections() {
  const el = state.election;
  const term = currentTerm();
  if (el.resolved === term) return;
  if (!RULES.elections.open) return restElections(term);

  const results = { term: term };
  for (const role of Object.keys(RULES.elections.roles)) {
    const winner = tally(term, role, termStart(term))[0];
    results[role] = winner ? { id: winner.id, name: winner.name, votes: winner.votes, mine: winner.mine } : null;
  }
  const firstTime = el.resolved === null;   // a new save: no "you lost" messages
  const ranFor = el.term === term && el.applied ? el.applied.role : null;
  el.results = results;
  el.resolved = term;

  // Your new profession
  const won = results.mayor && results.mayor.mine ? "mayor"
    : results.leader && results.leader.mine ? "leader" : null;
  const before = state.profession;
  if (won) state.profession = won;
  else if (before === "mayor" || before === "leader") state.profession = "freelancer";

  if (!firstTime) {
    if (won) notify("🎉 You won the election! You are now " + RULES.professions[won].name + ".");
    else if (ranFor) notify(results[ranFor].name + " won the election for " + RULES.elections.roles[ranFor].name + ".");
    else if (before !== state.profession) notify("Your mandate ended. You are a Freelancer again.");
    // Everyone hears who's in charge now (the playtest saw the mayor change with no notice)
    if (!won && isUnlocked("city")) {
      notify("🏛️ Mandate #" + term + " started: Mayor " + currentMayorName() + ", Community Leader " + currentLeaderName() + ".");
    }
  }

  // The campaign is over: forget your candidacy and votes
  if (el.term !== null && el.term <= term) clearCampaign();
  saveState();
  updateHud();
  devLog("Election #" + term + ": mayor " + (results.mayor && results.mayor.name) + ", leader " + (results.leader && results.leader.name));
}

// No elections for now (RULES.elections.open): whoever was elected keeps the role until their
// mandate ends on its day. After that nobody holds it, and everyone is a Freelancer.
function restElections(term) {
  const el = state.election;
  if (state.profession === "mayor" || state.profession === "leader") {
    state.profession = "freelancer";
    notify("Your mandate ended: thank you for taking care of everyone! 💛 Elections are taking a break until the town has more people.");
  }
  el.resolved = term;
  el.results = null;
  clearCampaign();
  saveState();
  updateHud();
}

function clearCampaign() {
  const el = state.election;
  el.term = null;
  el.applied = null;
  el.votes = {};
  el.devVotes = 0;
}

// Your candidacy and votes always belong to the NEXT mandate's election
function joinCampaign() {
  if (state.election.term !== nextTerm()) {
    clearCampaign();
    state.election.term = nextTerm();
  }
}

// ---------------------------------------------------------
// Applying and voting
// SECURITY: "never trust the click": every check happens again here.
// ---------------------------------------------------------

// A campaign message: no invisible control characters, trimmed, at most 256 characters
function cleanMessage(text) {
  return String(text).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, RULES.elections.messageMax);
}

function myCandidacy() {
  const el = state.election;
  return el.term === nextTerm() ? el.applied : null;
}

function whyCantApply(role, message) {
  if (!RULES.elections.open) return "No elections for now";
  if (!Object.hasOwn(RULES.elections.roles, role)) return "Unknown role";
  if (!campaignOpen()) return "The election isn't open yet";
  if (myCandidacy()) return "You can only run for one role";
  if (!message) return "Write why people should vote for you";
  return "";
}

function applyForRole(role, rawMessage) {
  const message = cleanMessage(rawMessage);
  const reason = whyCantApply(role, message);
  if (reason) return showMessage(reason);
  joinCampaign();
  state.election.applied = { role: role, message: message, at: electionNow() };
  saveState();
  notify("You're running for " + RULES.elections.roles[role].name + "! Good luck.");
  devLog("Election: applied for " + role);
}

// Stop running. (Applying again later puts you at the end of the line for ties.)
function withdrawCandidacy() {
  if (!myCandidacy()) return;
  const el = state.election;
  el.applied = null;
  for (const role in el.votes) if (el.votes[role] === "me") delete el.votes[role];   // that vote is gone
  saveState();
  showMessage("You withdrew your candidacy.");
}

function myVote(role) {
  const el = state.election;
  return el.term === nextTerm() && Object.hasOwn(el.votes, role) ? el.votes[role] : null;
}

function whyCantVote(role, candidateId) {
  if (!RULES.elections.open) return "No elections for now";
  if (!Object.hasOwn(RULES.elections.roles, role)) return "Unknown role";
  if (!campaignOpen()) return "The election isn't open yet";
  if (myVote(role)) return "You already voted";
  if (!candidates(nextTerm(), role).some((c) => c.id === candidateId)) return "Not a candidate";
  return "";
}

function voteFor(role, candidateId) {
  const reason = whyCantVote(role, candidateId);
  if (reason) return showMessage(reason);
  joinCampaign();
  state.election.votes[role] = candidateId;
  saveState();
  showMessage("Vote saved. Thank you for voting!");
  devLog("Election: voted " + candidateId + " for " + role);
}

// ---------------------------------------------------------
// The phone app
// ---------------------------------------------------------

// The section names in the app are the role names ("Mayor", "Community Leader")
function roleOfSection(section) {
  return Object.keys(RULES.elections.roles).find((id) => RULES.elections.roles[id].name === section) || null;
}

function drawElectionsApp() {
  const role = roleOfSection(appSection);
  return drawElectionStatus() + (role ? drawRolePage(role) : drawElectionHome());
}

// The countdown at the top
function drawElectionStatus() {
  const next = nextTerm();
  if (campaignOpen()) {
    return `<p class="election-status open">${pixelIcon("elections")} <b>Election for mandate #${next} is open!</b><br>
      <span class="small">Apply and vote. Closes in ${formatTime(secondsUntil(termStart(next)))}</span></p>`;
  }
  return `<p class="election-status">${pixelIcon("elections")} Mandate #${currentTerm()}<br>
    <span class="small">Next election opens in ${formatTime(secondsUntil(campaignStart(next)))}</span></p>`;
}

function drawElectionHome() {
  const r = state.election.results;
  // These are the LAST election's winners (playtest: "Ana · 5 votes" next to a running count "Ana 2")
  const votes = (x) => (x ? " · won with " + x.votes + " votes" : "");
  const candidacy = myCandidacy();
  return `
    <p class="small">${CITY.name} · ${neighborhoodName(MY_NEIGHBORHOOD)}</p>
    <ul class="profile-list">
      <li><span>${pixelIcon("city")} Mayor</span> <b>${escapeHtml(currentMayorName())}${votes(r && r.mayor)}</b></li>
      <li><span>${pixelIcon("map")} Leader</span> <b>${escapeHtml(currentLeaderName())}${votes(r && r.leader)}</b></li>
      <li><span>${pixelIcon("profession")} Your role</span> <b>${RULES.professions[state.profession].name}</b></li>
    </ul>
    ${candidacy ? `<p class="small">You're running for ${RULES.elections.roles[candidacy.role].name}.</p>` : ""}
    ${campaignOpen() ? `<p class="small">🗳️ An election is running now: open a role to see this election's votes so far.</p>` : ""}
    ${Object.entries(RULES.elections.roles).map(([id, info]) =>
      sectionButton(info.name, pixelIcon(id === "mayor" ? "city" : "map"), campaignOpen() ? "Vote · Apply" : "Candidates")).join("")}
    <p class="small">Mandates last ${RULES.elections.mandateDays} game days. The election opens
      ${RULES.elections.campaignDays} days before each mandate. One vote per role. Most votes wins;
      a tie goes to whoever applied first.</p>`;
}

// One role: who's running, vote buttons, and the "apply" box
function drawRolePage(role) {
  const info = RULES.elections.roles[role];
  const job = RULES.professions[role];
  let html = `
    <p class="small">${info.description}</p>
    <p class="small">The winner's profession becomes ${job.name}. You still work from home,
      earning ${Math.round((job.pay - 1) * 100)}% more per hour.</p>`;

  if (!campaignOpen()) {
    const r = state.election.results;
    const winner = r && r[role];
    html += `<p class="small">Won the last election: <b>${winner ? escapeHtml(winner.name) + " (" + winner.votes + " votes)" : "nobody"}</b></p>
      <p class="small">Candidacy opens in ${formatTime(secondsUntil(campaignStart(nextTerm())))}.</p>`;
    return html;
  }

  // The candidates, winning first (escapeHtml: names and messages are player text)
  const voted = myVote(role);
  html += `<h3>Candidates</h3>`;
  const list = tally(nextTerm(), role);
  if (!list.length) html += `<p class="small">Nobody applied yet. Be the first!</p>`;
  for (const c of list) {
    const reason = whyCantVote(role, c.id);
    const button = voted === c.id ? `<button class="craft-button" disabled>Your vote ✓</button>`
      : `<button class="craft-button" data-vote="${c.id}" data-role="${role}" ${reason ? "disabled" : ""}>${reason || "Vote"}</button>`;
    html += `
      <div class="candidate ${c.mine ? "mine" : ""}">
        <img class="search-portrait" src="${getCharacterPicture("down", "stand", false, c.look, "healthy")}" alt="">
        <div class="search-info">
          <b>${escapeHtml(c.name)}${c.mine ? " (you)" : ""}</b>
          <span class="small">${c.votes} vote${c.votes === 1 ? "" : "s"}</span>
          <p class="campaign-message">"${escapeHtml(c.message)}"</p>
          ${button}
        </div>
      </div>`;
  }

  // Apply, or your candidacy
  const candidacy = myCandidacy();
  if (!candidacy) {
    html += `
      <h3>Run for ${info.name}</h3>
      <textarea id="campaign-message" maxlength="${RULES.elections.messageMax}" rows="4"
        placeholder="Why should people vote for you? (up to ${RULES.elections.messageMax} characters)"></textarea>
      <button class="craft-button" data-apply="${role}">Apply</button>`;
  } else if (candidacy.role === role) {
    html += `<p class="small">You're running! Applied at ${new Date(candidacy.at).toLocaleTimeString()}.</p>
      <button class="craft-button" data-withdraw>Withdraw</button>`;
  } else {
    html += `<p class="small">You're running for ${RULES.elections.roles[candidacy.role].name}. You can only run for one role.</p>`;
  }
  return html;
}

// The phone's click listener sends election clicks here
function electionClick(event) {
  const apply = event.target.closest("[data-apply]");
  const vote = event.target.closest("[data-vote]");
  if (apply) {
    const box = document.getElementById("campaign-message");
    applyForRole(apply.dataset.apply, box ? box.value : "");
  }
  if (vote) voteFor(vote.dataset.role, vote.dataset.vote);
  if (event.target.closest("[data-withdraw]")) withdrawCandidacy();
  if (apply || vote || event.target.closest("[data-withdraw]")) {
    document.activeElement.blur();   // so the phone can redraw
    refreshPhone();
  }
}

// ---------------------------------------------------------
// Dev cheats (dev-panel.js)
// ---------------------------------------------------------

// Moves the election clock so "now" becomes a chosen moment
function devJumpElectionClock(target) {
  state.election.devOffset += target - electionNow();
  saveState();
  checkElections();
  refreshPhone();
}
function devOpenCampaign() {
  if (campaignOpen()) return showMessage("The election is already open.");
  devJumpElectionClock(campaignStart(nextTerm()) + 1000);
}
function devEndCampaign() {
  devJumpElectionClock(termStart(nextTerm()) + 1000);   // the mandate starts: votes are counted
}
function devAddVotes() {
  state.election.devVotes = (state.election.devVotes || 0) + 10;
  saveState();
  refreshPhone();
  showMessage("+10 votes for you (only counts if you're running).");
}
