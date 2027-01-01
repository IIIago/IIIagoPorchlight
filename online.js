// =========================================================
// ONLINE (multiplayer M1, 2026-12-12): accounts and the cloud save
//
// Without an account you play as a GUEST: the game lives in this
// browser only (localStorage), like before.
// With an account, the game is ALSO saved in the cloud (Supabase),
// so it follows you to any device, and (M2+) friends can visit you.
//
// The rest of the game never talks to Supabase directly: it all goes
// through "online.backend" below. Tests use a fake backend with the
// same functions, and changing service later = rewriting one object.
//
// SECURITY:
//   - The save is still edited in the browser, so a player could cheat
//     THEIR OWN game. The database only lets each player touch their own
//     row (supabase/01-saves.sql), so nobody can touch someone else's.
//     Moving the game rules to the server is roadmap step 9, part 2.
//   - Emails, passwords and error messages are shown as TEXT, never HTML.
//   - The password goes straight to Supabase (it stores only a hash);
//     the game never saves it.
// =========================================================

const CLOUD_SAVE_SECONDS = 30;   // upload the game at most this often (a technical timer, not a game rule)
const LOADED_FROM_CLOUD_KEY = "porchlight-loaded-from-cloud";   // a note for after the reload
const AWAY_MS = 60 * 1000;             // no click for this long = you were away: look for a newer game first
const ASK_AFTER_PLAY_MS = 2 * 60 * 1000;   // played this much without internet, and another device saved too? Ask.

let online = {
  backend: null,        // null = offline only (no settings in online-config.js)
  user: null,           // the signed-in player ({ id, email }), or null for a guest
  clockOffset: 0,       // server clock - device clock, in ms
  lastUploadAt: 0,
  busy: false,
  status: "",           // a short line in the panel ("Wrong password", ...)
  choice: null,         // the cloud save waiting for the player to choose (see askWhichGame)
  creating: false,      // the signed-out form: false = sign in, true = create an account
  changingPassword: false,   // the "Change password" form is open
  deletingAccount: false,    // the "Delete my account" form is open
  isAdmin: false,       // the game owner (the SERVER says so: supabase/06-admin.sql). Only shows the panel.
};

// ---------------------------------------------------------
// The real backend: Supabase (lib/supabase.js, a pinned copy of supabase-js)
// ---------------------------------------------------------
function makeSupabaseBackend(config) {
  const client = supabase.createClient(config.url, config.key);
  // Joins one live channel. The library connects again by itself after a short cut; "ready" runs each time.
  // "refused" = the server said no. "lost" = the server closed it (our sign-in got old): join again.
  const openTopics = new Map();        // topic -> what we gave for it
  async function openLive(topic, userId, on) {
    await client.realtime.setAuth();   // hand our sign-in to Realtime: the private channel checks it
    // Only ONE channel per topic: an old one must be completely gone first. (Coming back to a
    // house right after leaving got the dying channel, and nobody saw anybody for minutes.)
    while (openTopics.has(topic)) await openTopics.get(topic).leave();
    let leaving = null;
    const channel = client.channel(topic, { config: { private: true, presence: { key: userId }, broadcast: { self: false } } });
    const api = {
      heals: true,                     // live.js checks that our place really arrived
      track: (info) => channel.track(info).catch(() => {}),
      send: (event, payload) => channel.send({ type: "broadcast", event, payload }),
      leave: () => leaving = leaving || client.removeChannel(channel).catch(() => {}).then(() => {
        if (openTopics.get(topic) === api) openTopics.delete(topic);
      }),
    };
    openTopics.set(topic, api);
    // Who is here: { "<user id>": [ { place, t, x, y } ] } -> [ { id, place, t, x, y } ]
    // Two entries for one person (their connection came back)? The newest one (t) is true.
    channel.on("presence", { event: "sync" }, () => {
      on.presence(Object.entries(channel.presenceState()).map(([id, metas]) => {
        const { place, t, x, y } = metas.reduce((best, meta) => ((meta.t || 0) >= (best.t || 0) ? meta : best));
        return { id, place, t, x, y };
      }));
    });
    for (const event of LIVE_EVENTS) channel.on("broadcast", { event }, (msg) => on.message(event, msg.payload));
    channel.subscribe((status, error) => {
      if (leaving) return;                                       // (it's us, closing the door)
      if (status === "SUBSCRIBED" && on.ready) on.ready();
      if (status === "CHANNEL_ERROR") {
        const why = error ? error.message : "no connection";
        console.warn("Live channel " + topic.split(":")[0] + ":", why);
        if (/unauthori[sz]ed|permission/i.test(why) && on.refused) on.refused();   // anything else: the library tries again
      }
      if (status === "CLOSED" && on.lost) on.lost();
    });
    return api;
  }
  const check = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async currentUser() {
      const session = check(await client.auth.getSession()).session;
      return session ? session.user : null;
    },
    async signUp(email, password) {
      const data = check(await client.auth.signUp({ email, password }));
      // "Confirm email" turned on in Supabase = no session until they click the email
      if (!data.session) throw new Error("Check your email to confirm your account, then sign in.");
      return data.user;
    },
    async signIn(email, password) {
      return check(await client.auth.signInWithPassword({ email, password })).user;
    },
    async signOut() { await client.auth.signOut(); },
    // The database answers only with OUR row (Row Level Security), so no filter needed
    async loadSave() { return check(await client.from("saves").select("data, updated_at").maybeSingle()); },
    // Writes ONLY over the save we know (version = its updated_at): the database checks and writes in
    // one step. Returns the new version, or null when another device saved in the meantime.
    async writeSave(userId, save, version) {
      if (!version) {   // no save yet
        const { data, error } = await client.from("saves").insert({ user_id: userId, data: save }).select("updated_at").maybeSingle();
        if (error && error.code === "23505") return null;   // "already exists": another device was faster
        if (error) throw error;
        return data.updated_at;
      }
      const row = check(await client.from("saves").update({ data: save }).eq("user_id", userId).eq("updated_at", version).select("updated_at").maybeSingle());
      return row ? row.updated_at : null;
    },
    // Which save is in the cloud now? (small: not the whole game)
    async saveInfo() { return check(await client.from("saves").select("updated_at, save_id:data->>triedSaveId").maybeSingle()); },
    // A new password. The old one is checked first: someone who finds your phone unlocked can't take your account.
    async changePassword(email, current, next) {
      const { error } = await client.auth.signInWithPassword({ email, password: current });
      if (error) throw /invalid login/i.test(error.message) ? new Error("Your current password isn't right.") : error;
      check(await client.auth.updateUser({ password: next }));
      await client.auth.signOut({ scope: "others" }).catch(() => {});   // other devices must sign in again
    },
    // DELETE MY ACCOUNT (15-account-push.sql): the password is checked first (like above), then the
    // server deletes the account and EVERYTHING of it (save, house, friends, games, messages).
    async deleteMyAccount(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw /invalid login/i.test(error.message) ? new Error("That password isn't right.") : error;
      check(await client.rpc("delete_my_account"));
      await client.auth.signOut({ scope: "local" }).catch(() => {});
    },
    // NOTIFICATIONS (push.js, 15-account-push.sql)
    async pushSubscribe(sub, want, lang, tz) {
      check(await client.rpc("push_subscribe", { sub_endpoint: sub.endpoint, sub_p256dh: sub.keys.p256dh, sub_auth: sub.keys.auth, want, sub_lang: lang, sub_tz: tz }));
    },
    async pushUnsubscribe(endpoint) { check(await client.rpc("push_unsubscribe", { sub_endpoint: endpoint })); },
    async pushPlan(kind, seconds, detail) { check(await client.rpc("push_plan", { plan_kind: kind, seconds, plan_detail: detail || "" })); },
    async pushCancel(kinds) { check(await client.rpc("push_cancel", { kinds })); },
    // THE PARK (17-park-together.sql): the street's merry-go-round pot
    async parkState() { return check(await client.rpc("park_state")); },
    async parkGive(which, item, amount) { return check(await client.rpc("park_give", { which, item, amount })); },
    // THE STREET'S PROJECTS (shared-street.js, 20-shared-street.sql)
    async streetState(bring) { return check(await client.rpc("street_state", { bring })); },
    async streetGive(for_project, for_stage, item, amount) { return check(await client.rpc("street_give", { for_project, for_stage, item, amount })); },
    async streetBuild(for_project, for_stage, seconds, npc) { check(await client.rpc("street_build", { for_project, for_stage, seconds, npc })); },
    async streetBuildEnd(finished) { check(await client.rpc("street_build_end", { finished })); },
    async streetVote(for_project) { check(await client.rpc("street_vote", { for_project })); },
    async streetThanks() { return check(await client.rpc("street_thanks")); },
    // The weekly goal (weekly-goal.js, 22-weekly-together.sql)
    async streetWeek() { return check(await client.rpc("street_week_mission")); },
    async streetHelp() { return check(await client.rpc("street_help")); },
    async streetWeekGifts() { return check(await client.rpc("street_week_gifts")); },
    async serverTime() { return Date.parse(check(await client.rpc("server_now"))); },
    // Streets (M2, supabase/02-streets.sql). Writing goes through the server's functions.
    async saveProfile(snapshot) { check(await client.rpc("save_profile", { new_snapshot: snapshot })); },
    async myStreet(userId) {
      const row = check(await client.from("profiles").select("street").eq("user_id", userId).maybeSingle());
      return row ? row.street : null;
    },
    // The database only answers with profiles on OUR street (Row Level Security)
    async loadStreet(code) {
      const read = (columns) => client.from("profiles").select(columns).eq("street", code).order("joined_at");
      const rows = await read("user_id, snapshot, updated_at, joined_at, lot");
      // "42703" = the column doesn't exist yet (27-same-street.sql wasn't run): ask without it
      return check(rows.error && rows.error.code === "42703" ? await read("user_id, snapshot, updated_at, joined_at") : rows);
    },
    async createStreet() { return check(await client.rpc("create_street")); },
    async joinStreet(code) { return check(await client.rpc("join_street", { street_code: code })); },
    // Leaving and removing (10-street-moves.sql): the server knows who the host is
    async streetInfo() { return check(await client.rpc("street_info")); },
    async renameStreet(name) { return check(await client.rpc("rename_street", { new_name: name })); },          // 18-street-names-scores.sql
    async streetRankings(board) { return check(await client.rpc("street_rankings", { which_board: board })); },
    async leaveStreet() { check(await client.rpc("leave_street")); },
    async removeFromStreet(userId) { check(await client.rpc("remove_from_street", { target: userId })); },
    async letBack(userId) { check(await client.rpc("let_back", { target: userId })); },
    // Likes and gifts (M3, supabase/03-likes-gifts.sql)
    async likeHouse(userId) { return check(await client.rpc("like_house", { target: userId })); },
    async streetLikes() { return check(await client.rpc("street_likes")); },
    async newLikes(since) { return check(await client.rpc("my_new_likes", { since })); },
    async sendGift(userId, item, amount, note) {
      check(await client.rpc("send_gift", { target: userId, gift_item: item, gift_amount: amount, gift_note: note }));
    },
    async claimGifts() { return check(await client.rpc("claim_gifts")); },
    // The shared request board (M4, supabase/04-requests.sql)
    async postRequest(item, amount, reward) { return check(await client.rpc("post_request", { req_item: item, req_amount: amount, req_reward: reward })); },
    async streetRequests() { return check(await client.rpc("street_requests")); },
    async fillRequest(id) { return check(await client.rpc("fill_request", { req_id: id })); },
    async cancelRequest(id) { return check(await client.rpc("cancel_request", { req_id: id })); },
    async claimDeliveries() { return check(await client.rpc("claim_deliveries")); },
    // Live (M5, supabase/05-live.sql): one PRIVATE channel per street, and one per house for friends
    // from other streets (11-visits-accounts.sql). The server's rules decide who gets in.
    // on = { presence(list), message(event, payload), ready(), refused() }
    async joinLive(code, userId, on) { return openLive("street:" + code, userId, on); },
    async joinHomeLive(owner, userId, on) { return openLive("home:" + owner, userId, on); },
    async joinParkLive(visitId, userId, on) { return openLive("park:" + visitId, userId, on); },   // 19: the park, with guests
    // Friends as specialists (19-helpers-street-visits.sql, friend-helpers.js)
    async postHelperJob(recipe, room, tip, invited) { return check(await client.rpc("post_helper_job", { job_recipe: recipe, job_room: room, job_tip: tip, job_invited: invited })); },
    async helperBoard() { return check(await client.rpc("helper_board")); },
    async takeHelperJob(id, seconds) { return check(await client.rpc("take_helper_job", { job_id: id, work_seconds: seconds })); },
    async finishHelperJob(id) { check(await client.rpc("finish_helper_job", { job_id: id })); },
    async leaveHelperJob(id) { check(await client.rpc("leave_helper_job", { job_id: id })); },
    async myHelperJob(id) { return check(await client.rpc("my_helper_job", { job_id: id })); },
    async cancelHelperJob(id) { return check(await client.rpc("cancel_helper_job", { job_id: id })); },
    async settleHelperJob(id) { return check(await client.rpc("settle_helper_job", { job_id: id })); },
    // Visiting a friend's street (19, street-visit.js)
    // Back gardens (24-back-garden.sql)
    async gardenVisit(userId) { return check(await client.rpc("garden_visit", { garden_owner: userId })); },
    async waterGarden(userId, bed, planted) { return check(await client.rpc("water_garden", { garden_owner: userId, garden_bed: bed, bed_planted: planted })); },
    async myGardenHelp() { return check(await client.rpc("my_garden_help")); },
    // The farm stand (25-farm-stand.sql): one line for each crate, so it's swapped only once
    async marketCrates() { return check(await client.rpc("market_crates")); },   // 29-market-and-restaurant.sql
    async standLook(userId) { return check(await client.rpc("stand_look", { stand_owner: userId })); },
    async standSwap(userId, crate, give, want, size) { return check(await client.rpc("stand_swap", { stand_owner: userId, crate_id: crate, crate_give: give, crate_want: want, crate_size: size })); },
    async standClose(crate) { return check(await client.rpc("stand_close", { crate_id: crate })); },
    async myStandSwaps() { return check(await client.rpc("my_stand_swaps")); },
    async visitStreet(userId) { return check(await client.rpc("visit_street", { friend: userId })); },
    // The shared city and careers (26-city-careers.sql: city.js, careers.js)
    async visitCityStreet(visit) { return check(await client.rpc("visit_city_street", { visit })); },
    async cityState() { return check(await client.rpc("city_state")); },
    async cityGive(for_building, item, amount) { return check(await client.rpc("city_give", { for_building, item, amount })); },
    async cityVaultGive(item, amount) { return check(await client.rpc("city_vault_give", { item, amount })); },   // 28-city-week.sql
    async cityVote(for_building) { check(await client.rpc("city_vote", { for_building })); },
    async cityThanks() { return check(await client.rpc("city_thanks")); },
    async careerHelp(userId, career) { check(await client.rpc("career_help", { target: userId, my_career: career })); },
    async myCareerHelp() { return check(await client.rpc("my_career_help")); },
    async inviteToStreet(userId) { check(await client.rpc("invite_to_street", { friend: userId })); },
    async myStreetInvites() { return check(await client.rpc("my_street_invites")); },
    async peopleCards(ids) { return check(await client.rpc("people_cards", { people: ids })); },
    // The owner's panel (supabase/06-admin.sql): the SERVER checks who is an admin
    async isAdmin() { return check(await client.rpc("is_admin")) === true; },
    async adminPlayers() { return check(await client.rpc("admin_players")); },
    async adminSendGift(target, item, amount, message) {
      return check(await client.rpc("admin_send_gift", { target, gift_item: item, gift_amount: amount, gift_message: message }));
    },
    async claimAdminGifts() { return check(await client.rpc("claim_admin_gifts")); },
    // Feedback and "who came back?" (09-feedback-returns.sql)
    async sendFeedback(kind, body, info) { check(await client.rpc("send_feedback", { feedback_kind: kind, feedback_body: body, feedback_info: info })); },
    async adminFeedback() { return check(await client.rpc("admin_feedback")); },
    async adminFeedbackDone(id, done) { check(await client.rpc("admin_feedback_done", { feedback_id: id, is_done: done })); },
    async adminReturns() { return check(await client.rpc("admin_returns")); },
    // Metrics (14-metrics.sql): add my counts of today; the owner's summary
    async addStats(counts, info) { check(await client.rpc("add_stats", { new_counts: counts, new_info: info })); },
    async statsOverview(days) { return check(await client.rpc("stats_overview", { days })); },
    // Four in a Row (12-four-in-a-row.sql): the server keeps the games and checks every move
    async myRowGames() { return check(await client.rpc("my_row_games")); },
    async startRowGame(userId) { return check(await client.rpc("row_start", { target: userId })); },
    async moveRowGame(id, col, moveNumber) { check(await client.rpc("row_move", { game_id: id, col, move_number: moveNumber })); },
    async stopRowGame(id, tooLate) { check(await client.rpc("row_stop", { game_id: id, too_late: tooLate })); },
    // Friends and chat (07-social.sql)
    async searchPlayers(text) { return check(await client.rpc("search_players", { search_text: text })); },
    async sendFriendRequest(userId) { return check(await client.rpc("send_friend_request", { target: userId })); },
    async answerFriendRequest(userId, accept) { check(await client.rpc("answer_friend_request", { other: userId, accept })); },
    async removeFriend(userId) { check(await client.rpc("remove_friend", { other: userId })); },
    async myFriends() { return check(await client.rpc("my_friends")); },
    async sendChat(channel, body) { check(await client.rpc("send_chat", { chat_channel: channel, chat_body: body })); },
    async recentChat(afterId) { return check(await client.rpc("recent_chat", { after_id: afterId })); },
    // Local chat (27-same-street.sql): place = the id of the house's owner, or of the park
    async sendLocalChat(place, body) { check(await client.rpc("send_local_chat", { place, chat_body: body })); },
    async recentLocalChat(place, afterId) { return check(await client.rpc("recent_local_chat", { place, after_id: afterId })); },
    // Rankings (08-rankings.sql)
    async submitScores(scores) { check(await client.rpc("submit_scores", { new_scores: scores })); },
    async topScores(board) { return check(await client.rpc("top_scores", { which_board: board })); },
  };
}

// The fake backend's shared street projects: the same rules as supabase/20-shared-street.sql.
//   fake.projects[code] = { progress, builders, project, given, share, started, build: { by, started, ends }, vote: ends, votes, helpers }
function fakeStreetProjects(fake, me) {
  const S = RULES.streetProjects, ids = Object.keys(S.projects), HOUR = 3600000;
  const now = () => Date.now() + fake.clockOffset;
  const members = (code) => Object.keys(fake.profiles).filter((id) => fake.profiles[id].street === code);
  const count = (id) => S.projects[id].stages.length;
  const options = (p) => ids.filter((id) => (p.progress[id] || 0) < count(id));
  const stageOf = (p) => S.projects[p.project].stages[p.progress[p.project] || 0];
  const npcGave = (p, need) => Math.floor(need * p.share * Math.min(1, Math.max(0, (now() - p.started) / HOUR / S.npcFillHours)));
  const helper = (p, id) => (p.helpers[id] ||= { points: 0, stage: 0 });
  const start = (code, p, id) => Object.assign(p, { project: id, given: {}, started: now(), build: null, vote: null, votes: {},
    share: Math.max(0, S.npcShare - S.npcShareLess * (members(code).length - 1)) });
  const thank = (p, project, stage, by) => {
    for (const [id, h] of Object.entries(p.helpers)) if (h.stage > 0) { (fake.streetThanks ||= []).push({ user: id, project, stage, points: h.stage, built_by: by }); h.stage = 0; }
  };
  const materialsIn = (p) => Object.entries(stageOf(p).needs).every(([k, n]) => (p.given[k] || 0) + npcGave(p, n) >= n);
  // The weekly mission: the same rules as 22-weekly-together.sql.
  // p.weeks[monday] = { kind, goal, done, reached, helpers: { id: { things, day, hands, steps, together } } }
  const W = RULES.weekly, DAY = 24 * HOUR;
  const gameDay = () => Math.floor((now() - 7 * HOUR) / DAY);
  const monday = () => gameDay() - ((gameDay() + 3) % 7);              // (day 0 was a Thursday)
  const dateOf = (day) => new Date(day * DAY).toISOString().slice(0, 10);
  function week(code, p) {
    const weeks = (p.weeks ||= {}), before = weeks[monday() - 7];
    const helped = Object.keys(weeks).some((day) => day < monday())
      ? Object.values((before && before.helpers) || {}).filter((h) => h.things > 0).length
      : Object.values(p.helpers).filter((h) => h.points > 0).length;
    return (weeks[monday()] ||= { helpers: {}, done: 0, reached: false, kind: options(p).length ? "things" : "deeds",
      goal: Math.min(W.maxGoal, W.perHelper * Math.max(1, helped)) });
  }
  const weekHelper = (code, p, id = me()) => (week(code, p).helpers[id] ||= { things: 0, day: 0, hands: 0, steps: 0, together: false });
  function weekCount(code, p, id, n) {
    const w = week(code, p);
    weekHelper(code, p, id).things += n;
    w.done += n;
    if (w.done >= w.goal) w.reached = true;
  }
  const weekSteps = (things) => W.steps.filter((s) => things >= s).length
    + Math.max(0, Math.min(W.maxExtras, Math.floor((things - W.steps.at(-1)) / W.extraEvery)));
  const weekGifts = (p) => Object.entries((p && p.weeks) || {}).map(([day, w]) => ({ day, w, h: w.helpers[me()] }))
    .filter(({ w, h }) => h && h.things > 0 && (weekSteps(h.things) > h.steps || (w.reached && !h.together)));
  function complete(code, p, by) {
    const id = p.project, stage = p.progress[id] || 0;
    if (fake.profiles[by]) {
      helper(p, by).points += S.buildPoints; helper(p, by).stage += S.buildPoints;
      weekCount(code, p, by, W.buildCounts);
    }
    thank(p, id, stage, by);
    p.progress[id] = stage + 1;
    (p.builders[id] ||= []).push(by);
    start(code, p, stage + 1 < count(id) ? id : null);
  }
  function advance(code, p) {
    for (let i = 0; i < 10; i++) {
      if (!p.project) {
        const left = options(p);
        if (!left.length) return;
        if (!p.vote) { p.vote = now() + S.voteHours * HOUR; return; }
        if (now() < p.vote && members(code).some((id) => !p.votes[id])) return;
        const votes = (id) => members(code).filter((m) => p.votes[m] === id).length;
        start(code, p, left.reduce((best, id) => (votes(id) > votes(best) ? id : best)));
      } else if (p.build) {
        if (now() < p.build.ends) return;
        complete(code, p, p.build.by);
      } else if (!materialsIn(p) || stageOf(p).build) return;
      else complete(code, p, "street");
    }
  }
  function merge(code, p, theirs) {
    for (const id of ids) {
      const have = p.progress[id] || 0, n = Math.min(count(id), Math.floor(Number(theirs && theirs[id]) || 0));
      if (n <= have) continue;
      if (id === p.project) thank(p, id, have, "street");
      p.progress[id] = n;
      p.builders[id] = [...(p.builders[id] || []), ...Array(n - have).fill("street")];
      if (id === p.project) start(code, p, n < count(id) ? id : null);
    }
    if (p.project || p.vote) return;
    const begun = options(p).filter((id) => id === S.first || p.progress[id] > 0)
      .sort((a, b) => (b === S.first) - (a === S.first) || p.progress[b] - p.progress[a]);
    if (begun.length) start(code, p, begun[0]);
  }
  function open() {
    const code = fake.profiles[me()]?.street;
    if (!code) throw new Error("Join a street first");
    let p = fake.projects[code];
    if (!p) {
      p = fake.projects[code] = { progress: {}, builders: {}, helpers: {}, project: null, vote: null, votes: {}, given: {} };
      merge(code, p, {});
      for (const id of members(code)) merge(code, p, fake.profiles[id].snapshot?.projects);
    }
    week(code, p);
    advance(code, p);
    return [code, p];
  }
  const here = (p, project, stage) => p.project === project && (p.progress[project] || 0) === stage;
  const iso = (t) => new Date(t).toISOString();
  return {
    async streetState(bring) {
      const [code, p] = open(), brought = (fake.brought ||= new Set());
      if (bring && !brought.has(me())) {
        brought.add(me());
        merge(code, p, bring.progress);
        helper(p, me()).points += Math.min(20000, Math.max(0, bring.points || 0));
        advance(code, p);
      }
      const mine = p.helpers[me()] || { points: 0, stage: 0 }, votes = {};
      for (const id of members(code)) if (p.votes[id]) votes[p.votes[id]] = (votes[p.votes[id]] || 0) + 1;
      return JSON.parse(JSON.stringify({
        progress: p.progress, builders: p.builders, project: p.project, given: p.given, npc_share: p.share, stage_started: iso(p.started || now()),
        build: p.build ? { by: p.build.by, started: iso(p.build.started), ends: iso(p.build.ends) } : null,
        vote: p.vote ? { ends: iso(p.vote), mine: p.votes[me()] || null, votes } : null,
        mine: { points: mine.points, stage_points: mine.stage },
        helpers: Object.entries(p.helpers).filter(([, h]) => h.points > 0).map(([id, h]) => ({ id, points: h.points })).sort((a, b) => b.points - a.points),
        names: Object.fromEntries(Object.keys(p.helpers).map((id) => [id, fake.profiles[id]?.snapshot?.name || null])),
        thanks: (fake.streetThanks || []).filter((t) => t.user === me()).length,
      }));
    },
    async streetGive(project, stage, item, amount) {
      const [code, p] = open();
      if (!Number.isInteger(amount) || amount < 1 || amount > 100) throw new Error("Bad amount");
      if (!here(p, project, stage)) return 0;
      const need = stageOf(p).needs[item];
      if (!need) throw new Error("Not needed");
      const take = Math.max(0, Math.min(amount, need - (p.given[item] || 0) - npcGave(p, need)));
      if (!take) return 0;
      p.given[item] = (p.given[item] || 0) + take;
      const points = take * RULES.market.prices[item][0];
      helper(p, me()).points += points;
      helper(p, me()).stage += points;
      weekCount(code, p, me(), take);
      advance(code, p);
      return take;
    },
    async streetWeek() {
      const [code, p] = open(), w = week(code, p), mine = w.helpers[me()];
      return { week: dateOf(monday()), ends: new Date((monday() + 7) * DAY + 7 * HOUR).toISOString(), kind: w.kind, goal: w.goal, done: w.done, reached: w.reached,
        helpers: Object.entries(w.helpers).filter(([, h]) => h.things > 0).map(([id]) => ({ id, name: fake.profiles[id]?.snapshot?.name || null })),
        mine: mine ? mine.things : 0, hands: mine && mine.day === gameDay() ? mine.hands : 0, gifts: weekGifts(p).length };
    },
    async streetHelp() {
      const [code, p] = open(), h = weekHelper(code, p);
      if (h.day !== gameDay()) { h.day = gameDay(); h.hands = 0; }
      if (h.hands >= W.helpsPerDay) return null;
      h.hands++;
      weekCount(code, p, me(), W.helpGives);
      if (!p.project) return { item: null, amount: 0 };
      const [item, missing] = Object.entries(stageOf(p).needs).map(([k, n]) => [k, n - (p.given[k] || 0) - npcGave(p, n)]).sort((a, b) => b[1] - a[1])[0];
      const take = Math.max(0, Math.min(W.helpGives, missing));
      if (!take) return { item: null, amount: 0 };
      p.given[item] = (p.given[item] || 0) + take;
      const points = take * RULES.market.prices[item][0];
      helper(p, me()).points += points; helper(p, me()).stage += points;
      advance(code, p);
      return { item, amount: take };
    },
    async streetWeekGifts() {
      return weekGifts(fake.projects[fake.profiles[me()]?.street]).map(({ day, w, h }) => {
        const gift = { week: dateOf(day), from: h.steps, to: weekSteps(h.things), together: w.reached && !h.together };
        h.steps = gift.to;
        if (gift.together) h.together = true;
        return gift;
      });
    },
    async streetBuild(project, stage, seconds, npc) {
      const [, p] = open();
      if (!here(p, project, stage)) throw new Error("The street already moved on");
      if (p.build) throw new Error("Someone is building it already");
      const build = stageOf(p).build;
      if (!build || !materialsIn(p)) throw new Error("Materials first");
      p.build = { by: npc || me(), started: now(), ends: now() + (npc ? build.hours * HOUR : Math.min(Math.max(1, seconds), build.hours * 3600) * 1000) };
    },
    async streetBuildEnd(finished) {
      const [code, p] = open();
      if (!p.build || p.build.by !== me()) return;
      if (finished) { p.build.ends = now(); advance(code, p); } else p.build = null;
    },
    async streetVote(id) {
      const [code, p] = open();
      if (!p.vote) throw new Error("The vote is over");
      if (!options(p).includes(id)) throw new Error("Not an option");
      p.votes[me()] = id;
      advance(code, p);
    },
    async streetThanks() {
      const mine = (fake.streetThanks || []).filter((t) => t.user === me());
      fake.streetThanks = (fake.streetThanks || []).filter((t) => t.user !== me());
      return mine.map(({ user, ...t }) => t);
    },
  };
}

// The fake backend's shared city: the same rules as supabase/26-city-careers.sql and 28-city-week.sql.
//   fake.city = { built: [types], project, given, vault, share, started, fundEnds, voteFrom, build: { started, ends }, vote: ends, votes, helpers, thanks }
function fakeCity(fake, me) {
  const R = RULES.cityProject, HOUR = 3600000;
  const now = () => Date.now() + fake.clockOffset, iso = (t) => new Date(t).toISOString();
  const c = (fake.city ||= { built: [], project: null, given: {}, vault: {}, share: 0, started: 0, fundEnds: 0, voteFrom: 0, build: null, vote: null, votes: {}, helpers: {}, thanks: [] });
  const options = () => R.order.filter((id) => id !== c.project && !c.built.some((b) => b.type === id)).slice(0, R.choices);
  const needs = () => getCityNeeds(c.project, c.built.length);
  const npcGave = (need, upto = now()) => Math.floor(need * c.share * Math.min(1, Math.max(0, (upto - c.started) / HOUR / R.npcFillHours)));
  const isWeekend = () => now() >= getCityWeek(now()).weekend;
  const addPoints = (item, n) => { const h = (c.helpers[me()] ||= { points: 0, stage: 0 }); h.points += n * R.values[item]; h.stage += n * R.values[item]; };
  function advance() {
    for (let i = 0; i < 8; i++) {
      const week = getCityWeek(now());
      if (!c.project) {
        if (!options().length || now() < c.voteFrom) { c.vote = null; return; }
        if (isWeekend()) { c.vote = week.monday; return; }
        if (!Object.keys(c.votes).length) { c.vote = week.monday - 7 * 24 * HOUR; return; }   // the first vote decides
        const votes = (id) => Object.values(c.votes).filter((v) => v === id).length;
        const project = options().reduce((best, id) => (votes(id) > votes(best) ? id : best));
        const players = Object.values(fake.profiles).filter((p) => now() - Date.parse(p.updated_at) < 7 * 24 * HOUR).length;
        Object.assign(c, { project, given: {}, started: now(), fundEnds: week.weekend, voteFrom: 0, vote: null, votes: {}, share: Math.max(R.npcShareLeast, R.npcShare - R.npcShareLess * Math.max(0, players - 1)) });
        for (const [thing, need] of Object.entries(needs())) {                                // the vault pays what it can
          const pay = Math.min(need, c.vault[thing] || 0);
          if (pay) { c.given[thing] = pay; c.vault[thing] -= pay; }
        }
      } else if (c.build) {
        if (now() < c.build.ends) { c.vote = isWeekend() && options().length ? week.monday : null; return; }
        for (const [user, h] of Object.entries(c.helpers)) if (h.stage) { c.thanks.push({ user, building: c.project, points: h.stage }); h.stage = 0; }
        c.built.push({ type: c.project, at: iso(c.build.ends) });
        Object.assign(c, { project: null, given: {}, voteFrom: getCityWeek(c.build.started).weekend, build: null });
      } else {
        const upto = Math.min(now(), c.fundEnds), have = (thing, need) => Math.min(need, (c.given[thing] || 0) + npcGave(need, upto));
        if (Object.entries(needs()).every(([thing, need]) => have(thing, need) >= need)) {
          const days = R.days[Math.min(c.built.length, R.days.length - 1)];
          c.build = { started: upto, ends: Math.min(getCityWeek(upto).monday, upto + days * 24 * HOUR) };
        } else if (now() < c.fundEnds) { c.vote = null; return; }
        else {                                                                                // the week is over: into the vault
          for (const [thing, need] of Object.entries(needs())) c.vault[thing] = (c.vault[thing] || 0) + have(thing, need);
          Object.assign(c, { project: null, given: {}, voteFrom: c.fundEnds });
        }
      }
    }
  }
  const open = () => { me(); advance(); };
  return {
    async cityState() {
      open();
      const mine = c.helpers[me()] || { points: 0, stage: 0 }, votes = {};
      for (const v of Object.values(c.votes)) votes[v] = (votes[v] || 0) + 1;
      const streets = Object.entries(fake.citySlots).map(([code, slot]) => ({ code, slot,
        people: Object.entries(fake.profiles).filter(([, p]) => p.street === code).sort((a, b) => a[1].joined_at.localeCompare(b[1].joined_at)) }))
        .filter((s) => s.people.length).map(({ code, slot, people }) => ({ slot, visit_id: fake.visitIdOf(code), name: fake.streetNames[code] || null, mine: fake.profiles[me()]?.street === code,
          host: (fake.profiles[fake.streets[code]]?.street === code ? fake.profiles[fake.streets[code]] : people[0][1]).snapshot?.name || null,
          friends: people.filter(([id]) => fake.isFriendOf(id)).length, born: people[0][1].joined_at, houses: people.map(([id, p]) => ({ ...(p.snapshot?.house || {}), lot: fake.lotsOn(code)[id] })) }));
      return JSON.parse(JSON.stringify({ built: c.built, project: c.project, given: c.given, npc_share: c.share, stage_started: iso(c.started),
        vault: c.vault, fund_ends: c.project && !c.build ? iso(c.fundEnds) : null, vote_from: c.voteFrom > now() ? iso(c.voteFrom) : null,
        build: c.build && { started: iso(c.build.started), ends: iso(c.build.ends) },
        vote: c.vote && { ends: iso(c.vote), options: options(), mine: c.votes[me()] || null, votes },
        mine: { points: mine.points, stage_points: mine.stage }, thanks: c.thanks.filter((t) => t.user === me()).length, streets,
        helpers: Object.entries(c.helpers).sort((a, b) => b[1].points - a[1].points).slice(0, 10).map(([id, h]) => ({ id, points: h.points, name: fake.profiles[id]?.snapshot?.name || null })) }));
    },
    async cityGive(building, item, amount) {
      open();
      if (!(amount >= 1 && amount <= 100)) throw new Error("Bad amount");
      if (!c.project || c.project !== building || c.build) return 0;
      const need = needs()[item];
      if (!need) throw new Error("Not needed");
      const take = Math.max(0, Math.min(amount, need - (c.given[item] || 0) - npcGave(need)));
      if (!take) return 0;
      c.given[item] = (c.given[item] || 0) + take;
      addPoints(item, take);
      advance();
      return take;
    },
    async cityVaultGive(item, amount) {
      open();
      if (!(amount >= 1 && amount <= 100)) throw new Error("Bad amount");
      if (!Object.hasOwn(R.values, item)) throw new Error("Not needed");
      if ((c.project && !c.build) || isWeekend() || !options().length) return 0;
      c.vault[item] = (c.vault[item] || 0) + amount;
      addPoints(item, amount);
      return amount;
    },
    async cityVote(building) {
      open();
      if (!c.vote) throw new Error("The vote is over");
      if (!options().includes(building)) throw new Error("Not an option");
      c.votes[me()] = building;
      advance();
    },
    async cityThanks() {
      const mine = c.thanks.filter((t) => t.user === me());
      c.thanks = c.thanks.filter((t) => t.user !== me());
      return mine.map(({ building, points }) => ({ building, points }));
    },
  };
}

// A fake backend that keeps everything in memory, for tests (and to try the
// panel in dev mode without a database: index.html?dev&fakeonline).
function makeFakeBackend() {
  const fake = { users: {}, saves: {}, profiles: {}, streets: {}, likes: [], gifts: [], requests: [], admins: [], adminGifts: [], friendships: [], removed: [], feedback: [], playDays: {}, chat: [], row: { rev: 0, games: [] }, stats: {}, scores: {}, push: { subs: {}, queue: {} }, park: {}, projects: {}, streetNames: {}, helperJobs: [], gardenHelp: [], standSwaps: [], citySlots: {}, careerHelps: [], visitIds: {}, invites: [], session: null, clockOffset: 0 };
  const me = () => { if (!fake.session) throw new Error("Sign in first"); return fake.session.id; };
  // The street's host: who made it while they live there, else who lives there the longest
  const fakeHost = () => {
    const code = fake.profiles[me()]?.street;
    if (!code) return null;
    const here = Object.entries(fake.profiles).filter(([, p]) => p.street === code).sort((a, b) => a[1].joined_at.localeCompare(b[1].joined_at)).map(([id]) => id);
    return here.includes(fake.streets[code]) ? fake.streets[code] : here[0];
  };
  const now = () => new Date(Date.now() + fake.clockOffset).toISOString();
  const isFriend = (other) => fake.friendships.some((f) => f.accepted && ((f.from === me() && f.to === other) || (f.from === other && f.to === me())));
  const friendCount = (who) => fake.friendships.filter((f) => f.accepted && (f.from === who || f.to === who)).length;
  // A street's id for guests (never its code): the same for everybody
  const fakeVisitId = (code) => (fake.visitIds[code] ||= "99999999-0000-4000-8000-" + String(Object.keys(fake.visitIds).length + 1).padStart(12, "0"));
  const isStreetGuest = (code) => Object.hasOwn(fake.streets, code) && !fake.removed.some((r) => r.street === code && r.id === me());   // 26: everybody in the city
  fake.visitIdOf = fakeVisitId;
  // Everybody's lot on a street: { user id: lot }, given once, like the trigger in 27-same-street.sql
  const fakeLots = (code) => {
    const people = Object.entries(fake.profiles).filter(([, p]) => p.street === code).sort((a, b) => a[1].joined_at.localeCompare(b[1].joined_at));
    const lots = {};
    for (const [id, p] of people) if (p.lotOn === code && !Object.values(lots).includes(p.lot)) lots[id] = p.lot;
    for (const [id, p] of people) if (lots[id] === undefined) { lots[id] = p.lot = LOT_ORDER.find((lot) => !Object.values(lots).includes(lot)); p.lotOn = code; }
    return lots;
  };
  fake.lotsOn = fakeLots;
  // What a guest sees of a street (27-same-street.sql: public.street_seen)
  const streetSeen = (code) => {
    const people = Object.entries(fake.profiles).filter(([, p]) => p.street === code).sort((a, b) => a[1].joined_at.localeCompare(b[1].joined_at));
    return { visit_id: fakeVisitId(code), name: fake.streetNames[code] || null, born: people[0] && people[0][1].joined_at,
      merry: !!fake.park[code]?.merry?.done, progress: { ...(fake.projects[code]?.progress || {}) },
      host: people.some(([id]) => id === fake.streets[code]) ? fake.streets[code] : people[0] && people[0][0],
      houses: people.map(([id, p]) => {
        const { rooms, bio, garden, ...outside } = JSON.parse(JSON.stringify(p.snapshot || {}));   // from outside only
        return { user_id: id, lot: fakeLots(code)[id], snapshot: outside, updated_at: p.updated_at };
      }) };
  };
  // May I be in this place: a house (its owner's id) or a park (its visit id)?
  const canBeIn = (place) => {
    const code = Object.keys(fake.visitIds).find((c) => fake.visitIds[c] === place);
    if (code) return fake.profiles[me()]?.street === code || isStreetGuest(code);
    return place === me() || sameStreet(place) || isStreetGuest(fake.profiles[place]?.street);
  };
  fake.isFriendOf = isFriend;
  // The first free place in the city (26-city-careers.sql). Empty streets give theirs back.
  const freeSlot = () => {
    for (const code of Object.keys(fake.citySlots)) if (!Object.values(fake.profiles).some((p) => p.street === code)) delete fake.citySlots[code];
    const slot = Array.from({ length: RULES.cityStreets }, (_, i) => i).find((i) => !Object.values(fake.citySlots).includes(i));
    if (slot === undefined) throw new Error("The city is full: it has 10 streets. Ask a friend for their street's code!");
    return slot;
  };
  const sameStreet = (other) => { const a = fake.profiles[me()], b = fake.profiles[other]; return isFriend(other) || !!(a && b && a.street && a.street === b.street); };
  const standLeft = () => Math.max(0, RULES.stand.swapsPerDay - fake.standSwaps.filter((s) => s.taker === me() && Date.now() + fake.clockOffset - Date.parse(s.at) < 86400000).length);
  const gardenLeft = (owner) => {
    const mine = fake.gardenHelp.filter((h) => h.helper === me() && Date.now() + fake.clockOffset - Date.parse(h.at) < 86400000), g = RULES.garden.friends;
    return Math.max(0, Math.min(g.bedsPerGarden - mine.filter((h) => h.owner === owner).length, g.bedsPerDay - mine.length));
  };
  return {
    fake,
    async currentUser() { return fake.session; },
    async signUp(email, password) {
      if (fake.users[email]) throw new Error("User already registered");
      const n = String(Object.keys(fake.users).length).padStart(12, "0");
      fake.users[email] = { id: "00000000-0000-4000-8000-" + n, email, password };   // shaped like a real id
      return (fake.session = { id: fake.users[email].id, email });
    },
    async signIn(email, password) {
      const user = fake.users[email];
      if (!user || user.password !== password) throw new Error("Invalid login credentials");
      return (fake.session = { id: user.id, email });
    },
    async signOut() { fake.session = null; },
    async loadSave() { return fake.saves[fake.session.id] || null; },
    async writeSave(userId, save, version) {   // (a test that leaves out "version" = another device, always writes)
      if (!fake.session || userId !== fake.session.id) throw new Error("not allowed");   // like the RLS rule
      const old = fake.saves[userId];
      if (version !== undefined && (old ? old.updated_at : null) !== version) return null;
      const time = Math.max(Date.now() + fake.clockOffset, old ? Date.parse(old.updated_at) + 1 : 0);   // two saves never share a version
      fake.saves[userId] = { data: JSON.parse(JSON.stringify(save)), updated_at: new Date(time).toISOString() };
      return fake.saves[userId].updated_at;
    },
    async saveInfo() {
      const row = fake.saves[fake.session.id];
      return row ? { updated_at: row.updated_at, save_id: row.data.triedSaveId || null } : null;
    },
    async changePassword(email, current, next) {
      if (fake.users[email].password !== current) throw new Error("Your current password isn't right.");
      if (next === current) throw new Error("New password should be different from the old password.");
      fake.users[email].password = next;
    },
    async deleteMyAccount(email, password) {
      if (!fake.users[email] || fake.users[email].password !== password) throw new Error("That password isn't right.");
      const id = me();
      delete fake.users[email];
      delete fake.saves[id];
      delete fake.profiles[id];
      delete fake.stats[id];
      delete fake.push.queue[id];
      for (const [endpoint, sub] of Object.entries(fake.push.subs)) if (sub.user_id === id) delete fake.push.subs[endpoint];
      fake.friendships = fake.friendships.filter((f) => f.from !== id && f.to !== id);
      fake.row.games = fake.row.games.filter((g) => g.starter !== id && g.second !== id);
      fake.session = null;
    },
    async pushSubscribe(sub, want, lang, tz) {
      const mine = Object.entries(fake.push.subs).filter(([endpoint, s]) => s.user_id === me() && endpoint !== sub.endpoint);
      if (mine.length >= 5) delete fake.push.subs[mine[0][0]];   // at most 5 phones: the oldest goes
      fake.push.subs[sub.endpoint] = { user_id: me(), kinds: { activity: true, storage: true, row: true, ...want }, lang: lang === "pt" ? "pt" : "en", tz };
    },
    async pushUnsubscribe(endpoint) { if (fake.push.subs[endpoint]?.user_id === me()) delete fake.push.subs[endpoint]; },
    async pushPlan(kind, seconds, detail) {
      if (!Object.values(fake.push.subs).some((s) => s.user_id === me())) return;   // nobody to ping
      (fake.push.queue[me()] ||= {})[kind] = { detail: detail || "", seconds: Math.max(0, Math.min(3 * 86400, Math.round(seconds))) };
    },
    async pushCancel(kinds) { for (const kind of kinds) delete (fake.push.queue[me()] || {})[kind]; },
    // The park: the same rules as 17-park-together.sql (half of each material at most per player)
    async parkState() {
      const code = fake.profiles[me()]?.street;
      if (!code) return {};
      const b = fake.park[code]?.merry || { given: {}, gifts: {}, done: false };
      return { merry: { given: { ...b.given }, mine: { ...(b.gifts[me()] || {}) }, done: b.done, givers: Object.keys(b.gifts).length } };
    },
    async parkGive(which, item, amount) {
      const code = fake.profiles[me()]?.street;
      if (!code) throw new Error("Join a street first");
      const need = RULES.park.merry.needs[item];
      if (which !== "merry" || !need) throw new Error("Not needed");
      if (!Number.isInteger(amount) || amount < 1 || amount > 1000) throw new Error("Bad amount");
      const b = ((fake.park[code] ||= {}).merry ||= { given: {}, gifts: {}, done: false });
      if (b.done) return 0;
      const mine = (b.gifts[me()] ||= {});
      const take = Math.max(0, Math.min(amount, need - (b.given[item] || 0), Math.ceil(need / 2) - (mine[item] || 0)));
      if (!take) return 0;
      b.given[item] = (b.given[item] || 0) + take;
      mine[item] = (mine[item] || 0) + take;
      b.done = Object.entries(RULES.park.merry.needs).every(([k, n]) => (b.given[k] || 0) >= n);
      return take;
    },
    // The street's projects: the same rules as 20-shared-street.sql (fakeStreetProjects, below)
    ...fakeStreetProjects(fake, me),
    async serverTime() { return Date.now() + fake.clockOffset; },
    // Streets: the same rules as supabase/02-streets.sql
    async saveProfile(snapshot) {
      const id = me();
      fake.profiles[id] = { street: null, joined_at: null, ...fake.profiles[id], snapshot: JSON.parse(JSON.stringify(snapshot)), updated_at: now() };
    },
    async myStreet() { const p = fake.profiles[me()]; return p ? p.street : null; },
    async loadStreet(code) {
      const mine = fake.profiles[me()];
      if (!mine || mine.street !== code) return [];                       // like the read rule
      return Object.entries(fake.profiles).filter(([, p]) => p.street === code)
        .sort((a, b) => a[1].joined_at.localeCompare(b[1].joined_at))
        .map(([user_id, p]) => ({ user_id, snapshot: p.snapshot || {}, updated_at: p.updated_at, joined_at: p.joined_at, lot: fakeLots(code)[user_id] }));
    },
    async createStreet() {
      const id = me();
      if (Object.values(fake.streets).filter((by) => by === id).length >= 3) throw new Error("You already made 3 streets");
      const old = fake.profiles[id]?.street;
      if (old) fake.profiles[id].street = null;                           // I move out first: alone there = its place is free
      let slot;
      try { slot = freeSlot(); } catch (error) { if (old) { fake.profiles[id].street = old; } throw error; }
      const code = "ST" + String(Object.keys(fake.streets).length).padStart(4, "0");
      fake.streets[code] = id;
      fake.citySlots[code] = slot;
      fake.profiles[id] = { snapshot: {}, updated_at: now(), ...fake.profiles[id], street: code, joined_at: now() };
      return code;
    },
    async joinStreet(code) {
      const id = me(), clean = code.trim().toUpperCase();
      if (!Object.hasOwn(fake.streets, clean)) throw new Error("No street with that code");
      if (fake.removed.some((r) => r.street === clean && r.id === id)) throw new Error("You can't move back there unless its host lets you");
      if (Object.entries(fake.profiles).filter(([u, p]) => p.street === clean && u !== id).length >= 9) throw new Error("That street is full (9 players)");
      const old = fake.profiles[id] || { snapshot: {}, updated_at: now() };
      fake.profiles[id] = { ...old, street: clean, joined_at: old.street === clean ? old.joined_at : now() };
      if (!Object.hasOwn(fake.citySlots, clean)) {                        // it was empty: it needs a place again
        try { fake.citySlots[clean] = freeSlot(); } catch (error) { fake.profiles[id] = old; throw error; }
      }
      return clean;
    },
    // Leaving and removing: the same rules as supabase/10-street-moves.sql
    async streetInfo() {
      const host = fakeHost(), code = fake.profiles[me()]?.street;
      return { host, name: fake.streetNames[code] || null, visit_id: code ? fakeVisitId(code) : null, removed: host === me() ? fake.removed.filter((r) => r.street === code).map((r) => ({ id: r.id, name: fake.profiles[r.id]?.snapshot?.name || null })) : [] };
    },
    async leaveStreet() { Object.assign(fake.profiles[me()], { street: null, joined_at: null }); },
    // Street names and street scores: the same rules as supabase/18-street-names-scores.sql
    async renameStreet(name) {
      const code = fake.profiles[me()]?.street, clean = String(name || "").trim().replace(/\s+/g, " ");
      if (!code) throw new Error("Join a street first");
      if (fakeHost() !== me()) throw new Error("Only the street's host can do that");
      if (clean.length < 3 || clean.length > 24) throw new Error("A street name has 3 to 24 letters");
      if (!/^[\p{L}\p{N} .-]+$/u.test(clean)) throw new Error("Only letters, numbers, spaces, - and .");
      return (fake.streetNames[code] = clean);
    },
    async streetRankings(board) {
      if (board !== "streetCozy" && board !== "streetHearts") return [];
      const mine = fake.profiles[me()]?.street, by = {};
      for (const [u, p] of Object.entries(fake.profiles)) if (p.street) (by[p.street] ||= []).push(u);
      const score = (u, b) => fake.scores[u]?.[b]?.score || 0;
      return Object.entries(by).map(([code, people]) => {
        const b = fake.park[code]?.merry, needs = RULES.park.merry.needs;
        const park = b ? Object.entries(needs).reduce((s, [k, n]) => s + Math.min(b.given[k] || 0, n), 0) / Object.values(needs).reduce((s, n) => s + n, 0) : 0;
        const total = board === "streetCozy" ? Math.round(people.reduce((s, u) => s + score(u, "comfort"), 0) / people.length + park * RULES.streetNames.parkPoints)
          : people.reduce((s, u) => s + score(u, "hearts"), 0);
        const host = people.includes(fake.streets[code]) ? fake.streets[code] : people[0];
        return { code, name: fake.streetNames[code] || null, host_name: fake.profiles[host]?.snapshot?.name || null, players: people.length, score: total, park, mine: code === mine };
      }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score)
        .map(({ code, ...r }, i) => ({ place: i + 1, ...r })).filter((r) => r.place <= 10 || r.mine);
    },
    async removeFromStreet(target) {
      if (fakeHost() !== me()) throw new Error("Only the street's host can do that");
      if (target === me()) throw new Error("That is you! Use Leave instead");
      const code = fake.profiles[me()].street, p = fake.profiles[target];
      if (!p || p.street !== code) throw new Error("They are not on your street");
      Object.assign(p, { street: null, joined_at: null });
      fake.removed.push({ street: code, id: target });
    },
    async letBack(target) {
      if (fakeHost() !== me()) throw new Error("Only the street's host can do that");
      fake.removed = fake.removed.filter((r) => !(r.id === target && r.street === fake.profiles[me()].street));
    },
    // Likes and gifts: the same rules as supabase/03-likes-gifts.sql
    async likeHouse(target) {
      const id = me(), day = now().slice(0, 10);
      if (target === id) throw new Error("That is your own house");
      if (!sameStreet(target)) throw new Error("They are not on your street");
      if (!fake.likes.some((l) => l.from === id && l.to === target && l.day === day)) fake.likes.push({ from: id, to: target, day, at: now() });
      return fake.likes.filter((l) => l.to === target).length;
    },
    async streetLikes() {
      const id = me(), code = fake.profiles[id] && fake.profiles[id].street, day = now().slice(0, 10);
      return Object.entries(fake.profiles).filter(([, p]) => code && p.street === code).map(([user_id]) => ({
        user_id, total: fake.likes.filter((l) => l.to === user_id).length,
        liked_today: fake.likes.some((l) => l.to === user_id && l.from === id && l.day === day) }));
    },
    async newLikes(since) {
      const id = me();
      return fake.likes.filter((l) => l.to === id && l.at > since).map((l) => ({ from_user: l.from, created_at: l.at }));
    },
    async sendGift(target, item, amount, note) {
      const id = me();
      if (target === id) throw new Error("You can't send a gift to yourself");
      if (!sameStreet(target)) throw new Error("They are not on your street");
      if (fake.gifts.filter((g) => g.from_user === id && Date.now() - g.sent < 86400000).length >= 5) throw new Error("You already sent 5 gifts today. More tomorrow!");
      if (!/^[a-z]{1,20}$/.test(item) || !(amount >= 1 && amount <= 20) || !(note >= 0 && note <= 9)) throw new Error("check constraint");
      fake.gifts.push({ id: fake.gifts.length + 1, from_user: id, to_user: target, item, amount, note, sent: Date.now(), claimed: false });
    },
    async claimGifts() {
      const id = me();
      const mine = fake.gifts.filter((g) => g.to_user === id && !g.claimed);
      mine.forEach((g) => { g.claimed = true; });
      return mine.map(({ id: giftId, from_user, item, amount, note }) => ({ id: giftId, from_user, item, amount, note }));
    },
    // The request board: the same rules as supabase/04-requests.sql
    async postRequest(item, amount, reward) {
      const id = me(), code = fake.profiles[id] && fake.profiles[id].street;
      if (!code) throw new Error("Join a street first");
      if (fake.requests.some((r) => r.from_user === id && !r.filled_by && !r.cancelled)) throw new Error("You already asked for something");
      if (!/^[a-z]{1,20}$/.test(item) || !(amount >= 1 && amount <= 40) || !(reward >= 0 && reward <= 10000)) throw new Error("check constraint");
      const request = { id: fake.requests.length + 1, street: code, from_user: id, item, amount, reward, posted_at: now(), filled_by: null, filled: 0, delivered: false, cancelled: false };
      fake.requests.push(request);
      return request.id;
    },
    async streetRequests() {
      const code = fake.profiles[me()] && fake.profiles[me()].street;
      return fake.requests.filter((r) => r.street === code && !r.filled_by && !r.cancelled)
        .map(({ id, from_user, item, amount, reward, posted_at }) => ({ id, from_user, item, amount, reward, posted_at }));
    },
    async fillRequest(reqId) {
      const id = me(), code = fake.profiles[id] && fake.profiles[id].street;
      if (fake.requests.filter((r) => r.filled_by === id && Date.now() - r.filled < 86400000).length >= 10) throw new Error("You helped 10 times today. Rest a little!");
      const r = fake.requests.find((x) => x.id === reqId && x.street === code && x.from_user !== id && !x.filled_by && !x.cancelled);
      if (!r) throw new Error("Someone already brought it (or it was cancelled)");
      r.filled_by = id;
      r.filled = Date.now();
      return [{ item: r.item, amount: r.amount, reward: r.reward, from_user: r.from_user }];
    },
    async cancelRequest(reqId) {
      const r = fake.requests.find((x) => x.id === reqId && x.from_user === me() && !x.filled_by && !x.cancelled);
      if (r) r.cancelled = true;
      return !!r;
    },
    async claimDeliveries() {
      const mine = fake.requests.filter((r) => r.from_user === me() && r.filled_by && !r.delivered);
      mine.forEach((r) => { r.delivered = true; });
      return mine.map(({ id, filled_by, item, amount }) => ({ id, filled_by, item, amount }));
    },
    // Live: tests play the friends by calling fake.live.on.presence(...) / .message(...)
    async joinLive(code, userId, on) {
      if (fake.profiles[me()]?.street !== code) throw new Error("not on that street");   // like the channel's rules
      fake.live = { code, userId, on, tracked: null, sent: [], left: false };
      const mine = fake.live;
      return {
        track: async (info) => { mine.tracked = info; },
        send: async (event, payload) => { mine.sent.push({ event, payload }); },
        leave: async () => { mine.left = true; },
      };
    },
    async joinHomeLive(owner, userId, on) {
      if (owner !== me() && !sameStreet(owner) && !isStreetGuest(fake.profiles[owner]?.street)) throw new Error("not a friend");   // 23-same-place.sql
      const mine = { owner, userId, on, tracked: null, sent: [], left: false };
      (fake.homeLive = fake.homeLive || {})[owner] = mine;
      return {
        track: async (info) => { mine.tracked = info; },
        send: async (event, payload) => { mine.sent.push({ event, payload }); },
        leave: async () => { mine.left = true; },
      };
    },
    async joinParkLive(visitId, userId, on) {
      const code = Object.keys(fake.visitIds).find((c) => fake.visitIds[c] === visitId);
      if (!code || (fake.profiles[me()]?.street !== code && !isStreetGuest(code))) throw new Error("not a guest");
      const mine = fake.parkLive = { visitId, userId, on, tracked: null, sent: [], left: false };
      return {
        track: async (info) => { mine.tracked = info; },
        send: async (event, payload) => { mine.sent.push({ event, payload }); },
        leave: async () => { mine.left = true; },
      };
    },
    // Friends as specialists: the same rules as supabase/19-helpers-street-visits.sql
    async postHelperJob(recipe, room, tip, invited) {
      fake.helperJobs.forEach((j) => { if (j.from_user === me() && !j.taken) j.closed = true; });   // a new one replaces it
      if (fake.helperJobs.some((j) => j.from_user === me() && !j.closed)) throw new Error("You already have a job posted");
      const job = { id: fake.helperJobs.length + 1, from_user: me(), recipe, room, tip, invited: invited && sameStreet(invited) ? invited : null, posted_at: now(), helper: null, taken: 0, ends: 0, closed: false };
      fake.helperJobs.push(job);
      return job.id;
    },
    async helperBoard() {
      return fake.helperJobs.filter((j) => j.from_user !== me() && !j.taken && !j.closed && sameStreet(j.from_user))
        .map((j) => ({ id: j.id, from_user: j.from_user, recipe: j.recipe, room: j.room, tip: j.tip, invited_me: j.invited === me(), posted_at: j.posted_at }));
    },
    async takeHelperJob(jobId, seconds) {
      if (!(seconds >= 1 && seconds <= 604800)) throw new Error("Bad time");
      if (fake.helperJobs.some((j) => j.helper === me() && !j.closed && j.ends > Date.now())) throw new Error("You are already helping someone");
      const j = fake.helperJobs.find((x) => x.id === jobId && !x.taken && !x.closed && x.from_user !== me() && sameStreet(x.from_user));
      if (!j) throw new Error("Someone already took it (or it was cancelled)");
      Object.assign(j, { helper: me(), taken: Date.now(), ends: Date.now() + seconds * 1000 });
      return [{ from_user: j.from_user, recipe: j.recipe, room: j.room, tip: j.tip, ends_at: new Date(j.ends).toISOString() }];
    },
    async finishHelperJob(jobId) { const j = fake.helperJobs.find((x) => x.id === jobId && x.helper === me() && !x.closed); if (j) j.ends = Math.min(j.ends, Date.now()); },
    async leaveHelperJob(jobId) { const j = fake.helperJobs.find((x) => x.id === jobId && x.helper === me() && !x.closed && x.ends > Date.now()); if (j) Object.assign(j, { helper: null, taken: 0, ends: 0 }); },
    async myHelperJob(jobId) {
      const j = fake.helperJobs.find((x) => x.id === jobId && x.from_user === me());
      return j ? { status: j.closed ? "closed" : !j.taken ? "open" : j.ends <= Date.now() ? "done" : "taken", helper: j.helper, name: fake.profiles[j.helper]?.snapshot?.name || null,
        taken_at: j.taken ? new Date(j.taken).toISOString() : null, ends_at: j.taken ? new Date(j.ends).toISOString() : null } : null;
    },
    async cancelHelperJob(jobId) { const j = fake.helperJobs.find((x) => x.id === jobId && x.from_user === me() && !x.taken && !x.closed); if (j) j.closed = true; return !!j; },
    async settleHelperJob(jobId) { const j = fake.helperJobs.find((x) => x.id === jobId && x.from_user === me() && x.taken && x.ends <= Date.now() && !x.closed); if (j) j.closed = true; return !!j; },
    // Back gardens: the same rules as supabase/24-back-garden.sql
    async gardenVisit(owner) {
      if (owner === me() || !sameStreet(owner)) throw new Error("You can only visit the gardens of friends and neighbors");
      return { garden: JSON.parse(JSON.stringify(fake.profiles[owner]?.snapshot?.garden || null)), helped: fake.gardenHelp.filter((h) => h.owner === owner).map((h) => [h.bed, h.planted]), left: gardenLeft(owner) };
    },
    async waterGarden(owner, bed, planted) {
      if (owner === me() || !sameStreet(owner)) throw new Error("You can only water the gardens of friends and neighbors");
      if (gardenLeft(owner) <= 0) throw new Error("You watered enough here for today");
      const there = fake.profiles[owner]?.snapshot?.garden?.beds?.[bed];
      if (!Array.isArray(there)) throw new Error("Nothing is growing here");
      if (there[1] !== planted || there[2] * 1000 <= Date.now() + fake.clockOffset) throw new Error("It is ready already");
      if (fake.gardenHelp.some((h) => h.owner === owner && h.bed === bed && h.planted === planted)) throw new Error("Somebody watered it already");
      fake.gardenHelp.push({ owner, helper: me(), bed, planted, at: now(), claimed: false });
      return gardenLeft(owner);
    },
    async myGardenHelp() {
      const mine = fake.gardenHelp.filter((h) => h.owner === me() && !h.claimed);
      mine.forEach((h) => { h.claimed = true; });
      return mine.map((h) => ({ helper: h.helper, name: fake.profiles[h.helper]?.snapshot?.name || null, bed: h.bed, planted: h.planted, at: h.at }));
    },
    // The farm stand: the same rules as supabase/25-farm-stand.sql
    async standLook(owner) {
      if (owner === me() || !sameStreet(owner)) throw new Error("You can only swap with friends and neighbors");
      return { gone: fake.standSwaps.filter((s) => s.owner === owner).map((s) => s.crate), left: standLeft() };
    },
    // Every open crate of the city, and a swap with anybody: supabase/29-market-and-restaurant.sql
    async marketCrates() {
      const crates = Object.entries(fake.profiles).filter(([id]) => id !== me()).flatMap(([id, p]) => {
        const stand = p.snapshot?.garden?.stand;
        return (Array.isArray(stand) ? stand : []).slice(0, 3).filter((c) => !fake.standSwaps.some((s) => s.owner === id && s.crate === c[0]))
          .map((crate) => ({ owner: id, name: p.snapshot.name, crate }));
      });
      return { left: standLeft(), crates: crates.slice(0, 60) };
    },
    async standSwap(owner, crate, give, want, size) {
      if (owner === me()) throw new Error("You can only swap with other players");
      if (standLeft() <= 0) throw new Error("That was enough swapping for today");
      const there = (fake.profiles[owner]?.snapshot?.garden?.stand || []).some((c) => JSON.stringify(c) === JSON.stringify([crate, give, want, size]));
      if (!there || fake.standSwaps.some((s) => s.owner === owner && s.crate === crate)) throw new Error("This crate is gone");
      fake.standSwaps.push({ owner, crate, taker: me(), give, want, size, at: now(), claimed: false });
      return standLeft();
    },
    async standClose(crate) {
      const there = fake.standSwaps.find((s) => s.owner === me() && s.crate === crate);
      if (!there) fake.standSwaps.push({ owner: me(), crate, taker: null, at: now(), claimed: true });
      return !there || !there.taker;
    },
    async myStandSwaps() {
      const mine = fake.standSwaps.filter((s) => s.owner === me() && s.taker && !s.claimed);
      mine.forEach((s) => { s.claimed = true; });
      return mine.map((s) => ({ crate: s.crate, taker: s.taker, name: fake.profiles[s.taker]?.snapshot?.name || null }));
    },
    async visitStreet(friend) {
      if (!isFriend(friend)) throw new Error("Only friends can visit your street");
      const code = fake.profiles[friend]?.street;
      if (!code) throw new Error("Your friend doesn't live on a street yet");
      if (code === fake.profiles[me()]?.street) throw new Error("You live on the same street");
      if (!isStreetGuest(code)) throw new Error("You can't visit this street");
      return streetSeen(code);
    },
    // The shared city and careers: the same rules as supabase/26-city-careers.sql
    ...fakeCity(fake, me),
    async visitCityStreet(visit) {
      const code = Object.keys(fake.visitIds).find((c) => fake.visitIds[c] === visit);
      if (!code) throw new Error("Couldn't find that street. Try again later.");
      if (code === fake.profiles[me()]?.street) throw new Error("You live on the same street");
      if (!isStreetGuest(code)) throw new Error("You can't visit this street");
      return streetSeen(code);
    },
    async careerHelp(target, career) {
      if (target === me() || !sameStreet(target)) throw new Error("You can only help friends and neighbors");
      if (fake.careerHelps.some((h) => h.from === me() && Date.now() - h.at < 18 * 3600000)) throw new Error("You already helped today");
      fake.careerHelps.push({ from: me(), to: target, career, at: Date.now(), claimed: false });
    },
    async myCareerHelp() {
      const mine = fake.careerHelps.filter((h) => h.to === me() && !h.claimed);
      mine.forEach((h) => { h.claimed = true; });
      return mine.map((h) => ({ from_user: h.from, name: fake.profiles[h.from]?.snapshot?.name || null, career: h.career }));
    },
    async inviteToStreet(friend) {
      if (!fake.profiles[me()]?.street) throw new Error("Join a street first");
      if (!isFriend(friend)) throw new Error("Only friends can visit your street");
      if (fake.invites.some((i) => i.from === me() && i.to === friend && Date.now() - i.at < 600000)) throw new Error("You invited them a moment ago. Give them a little time!");
      fake.invites.push({ from: me(), to: friend, at: Date.now(), seen: false });
    },
    async myStreetInvites() {
      const mine = fake.invites.filter((i) => i.to === me() && !i.seen && isFriend(i.from));
      mine.forEach((i) => { i.seen = true; });
      return mine.map((i) => ({ from_user: i.from, street_name: fake.streetNames[fake.profiles[i.from]?.street] || null }));
    },
    async peopleCards(ids) {
      return ids.slice(0, 20).filter((id) => fake.profiles[id]).map((id) => {
        const s = fake.profiles[id].snapshot || {};
        return { user_id: id, snapshot: { name: s.name, playerId: s.playerId, look: s.look }, updated_at: fake.profiles[id].updated_at };
      });
    },
    // The owner's panel: the same rules as supabase/06-admin.sql (tests put ids in fake.admins)
    async isAdmin() { return fake.admins.includes(me()); },
    async adminPlayers() {
      if (!fake.admins.includes(me())) throw new Error("Only the game owner can do that");
      return Object.entries(fake.users).map(([email, u]) => ({ user_id: u.id, email,
        name: fake.profiles[u.id]?.snapshot?.name || null, street: fake.profiles[u.id]?.street || null,
        last_played: fake.saves[u.id]?.updated_at || null }));
    },
    async adminSendGift(target, item, amount, message) {
      if (!fake.admins.includes(me())) throw new Error("Only the game owner can do that");
      if (!/^[a-z]{1,20}$/.test(item) || !(amount >= 1 && amount <= 100000) || String(message).length > 200) throw new Error("check constraint");
      const to = target === null ? Object.values(fake.users).map((u) => u.id) : [target];
      for (const id of to) fake.adminGifts.push({ id: fake.adminGifts.length + 1, to_user: id, item, amount, message: message || "", claimed: false });
      return to.length;
    },
    async claimAdminGifts() {
      const mine = fake.adminGifts.filter((g) => g.to_user === me() && !g.claimed);
      mine.forEach((g) => { g.claimed = true; });
      return mine.map(({ id, item, amount, message }) => ({ id, item, amount, message }));
    },
    // Feedback and returns: the same rules as supabase/09-feedback-returns.sql
    async sendFeedback(kind, body, info) {
      const id = me(), clean = String(body).trim();
      if (!["idea", "bug", "love"].includes(kind)) throw new Error("Pick what it is first");
      if (clean.length < 3) throw new Error("Write a little more");
      if (clean.length > 1000) throw new Error("That is too long");
      if (fake.feedback.filter((f) => f.from === id && Date.now() - Date.parse(f.sent_at) < 86400000).length >= 10) throw new Error("You already sent 10 today. Thank you! More tomorrow.");
      fake.feedback.push({ id: fake.feedback.length + 1, from: id, kind, body: clean, info: String(info).slice(0, 100), sent_at: now(), done: false });
    },
    async adminFeedback() {
      if (!fake.admins.includes(me())) throw new Error("Only the game owner can do that");
      return fake.feedback.map(({ from, ...f }) => ({ ...f, name: fake.profiles[from]?.snapshot?.name || null, email: Object.values(fake.users).find((u) => u.id === from)?.email }))
        .sort((a, b) => a.done - b.done || b.id - a.id);
    },
    async adminFeedbackDone(id, done) {
      if (!fake.admins.includes(me())) throw new Error("Only the game owner can do that");
      fake.feedback.find((f) => f.id === id).done = done;
    },
    async adminReturns() {   // (tests fill fake.playDays: { id: { joined, days } })
      if (!fake.admins.includes(me())) throw new Error("Only the game owner can do that");
      const today = now().slice(0, 10);
      return Object.values(fake.users).map((u) => ({ user_id: u.id, email: u.email, name: fake.profiles[u.id]?.snapshot?.name || null,
        joined: today, days: [], ...fake.playDays[u.id], today, counted: !fake.admins.includes(u.id) }));
    },
    // Metrics: the same rules as supabase/14-metrics.sql
    async addStats(counts) {
      const day = (fake.stats[me()] = fake.stats[me()] || {});
      for (const [k, n] of Object.entries(counts)) if (/^[a-z0-9:_-]{1,60}$/.test(k) && n >= 1 && n <= 20000) day[k] = Math.min((day[k] || 0) + Math.floor(n), 20000);
    },
    async statsOverview() {
      if (!fake.admins.includes(me())) throw new Error("Only the game owner can do that");
      const rows = {};
      for (const counts of Object.values(fake.stats)) for (const [k, n] of Object.entries(counts)) {
        const r = (rows[k] = rows[k] || { name: k, players: 0, total: 0, most: 0 });
        r.players++; r.total += n; r.most = Math.max(r.most, n);
      }
      return [{ name: "players:all", players: Object.keys(fake.stats).length, total: Object.keys(fake.stats).length, most: 1 }, ...Object.values(rows).sort((a, b) => b.players - a.players)];
    },
    // Four in a Row: the same rules as supabase/12-four-in-a-row.sql and 13-games-ranking.sql
    async myRowGames() {
      const id = me(), all = fake.row.games, between = (g, a, b) => (g.starter === a && g.second === b) || (g.starter === b && g.second === a);
      const games = all.filter((g) => (g.starter === id || g.second === id) && (g.result === "playing" || Date.now() - g.moved_at < 3 * 86400000)).sort((a, b) => b.id - a.id);
      return { wins: all.filter((g) => g.winner === id && g.moves.length >= 7).length, games: games.map((g) => {
        const other = g.starter === id ? g.second : g.starter, p = fake.profiles[other], s = (p && p.snapshot) || {};
        return { id: g.id, other, i_start: g.starter === id, moves: g.moves, result: g.result, i_won: g.winner === id, moved_at: new Date(g.moved_at).toISOString(),
          name: s.name, player_id: s.playerId, look: s.look, last_seen: p && p.updated_at,
          my_wins: all.filter((x) => between(x, id, other) && x.winner === id).length, their_wins: all.filter((x) => between(x, id, other) && x.winner === other).length };
      }) };
    },
    async startRowGame(target) {
      const id = me(), between = fake.row.games.filter((g) => (g.starter === id && g.second === target) || (g.starter === target && g.second === id));
      if (target === id) throw new Error("That is you!");
      if (!sameStreet(target)) throw new Error("You can only play with friends");
      const going = between.find((g) => g.result === "playing");
      if (going) return going.id;
      const starter = between.length && between.at(-1).starter === id ? target : id;
      const game = { id: ++fake.row.rev * 10 + Number(id.at(-1)), starter, second: starter === id ? target : id, moves: "", result: "playing", winner: null, moved_at: Date.now() };
      fake.row.games.push(game);
      return game.id;
    },
    async moveRowGame(gameId, col, moveNumber) {
      const id = me(), g = fake.row.games.find((x) => x.id === gameId && (x.starter === id || x.second === id));
      if (!g) throw new Error("That game is gone");
      if (g.result !== "playing") throw new Error("This game is over");
      if (moveNumber !== g.moves.length) throw new Error("The board changed");
      if ((g.moves.length % 2 ? g.second : g.starter) !== id) throw new Error("It is not your turn");
      if (!Number.isInteger(col) || col < 0 || col > 6) throw new Error("Pick a column");
      if (rowSpot(g.moves, col) < 0) throw new Error("That column is full");
      g.moves += col;
      g.moved_at = Date.now();
      if (rowLine(g.moves)) { g.result = "four"; g.winner = id; } else if (g.moves.length === 42) g.result = "draw";
      fake.row.rev++;
    },
    async stopRowGame(gameId, tooLate) {
      const id = me(), g = fake.row.games.find((x) => x.id === gameId && (x.starter === id || x.second === id));
      if (!g || g.result !== "playing") return;
      if (tooLate && (g.moves.length % 2 ? g.second : g.starter) === id) throw new Error("It is your turn");
      if (tooLate && Date.now() - g.moved_at < 3 * 86400000) throw new Error("They still have time");
      fake.row.rev++;
      Object.assign(g, { result: tooLate ? "late" : "gave_up", winner: tooLate ? id : g.starter === id ? g.second : g.starter, moved_at: Date.now() });
    },
    // Friends and chat: the same rules as supabase/07-social.sql
    async searchPlayers(text) {
      const id = me(), q = String(text).trim();
      if (!q || q.length > 20) return [];
      const row = ([user_id, p]) => ({ user_id, name: p.snapshot.name, player_id: String(p.snapshot.playerId), look: p.snapshot.look, last_seen: p.updated_at });
      const others = Object.entries(fake.profiles).filter(([u, p]) => u !== id && p.snapshot);
      if (/^#?\d{1,9}$/.test(q)) return others.filter(([, p]) => String(p.snapshot.playerId) === q.replace("#", "")).slice(0, 10).map(row);
      return others.filter(([, p]) => String(p.snapshot.name || "").toLowerCase().includes(q.toLowerCase())).slice(0, 10).map(row);
    },
    async sendFriendRequest(target) {
      const id = me();
      if (target === id) throw new Error("That is you!");
      if (!fake.profiles[target]) throw new Error("Unknown player");
      if (isFriend(target)) return "friends";
      if (friendCount(id) >= 100) throw new Error("Your friends list is full");
      const theirs = fake.friendships.find((f) => f.from === target && f.to === id);
      if (theirs) { theirs.accepted = true; return "friends"; }
      if (fake.friendships.filter((f) => f.from === id && !f.accepted).length >= 20) throw new Error("Too many requests waiting");
      if (!fake.friendships.some((f) => f.from === id && f.to === target)) fake.friendships.push({ from: id, to: target, accepted: false });
      return "sent";
    },
    async answerFriendRequest(other, accept) {
      const id = me(), i = fake.friendships.findIndex((f) => f.from === other && f.to === id && !f.accepted);
      if (i < 0) return;
      if (accept) fake.friendships[i].accepted = true; else fake.friendships.splice(i, 1);
    },
    async removeFriend(other) {
      const id = me();
      fake.friendships = fake.friendships.filter((f) => !((f.from === id && f.to === other) || (f.from === other && f.to === id)));
    },
    async myFriends() {
      const id = me();
      return fake.friendships.filter((f) => f.from === id || f.to === id).map((f) => {
        const other = f.from === id ? f.to : f.from, p = fake.profiles[other] || { snapshot: {} };
        const s = p.snapshot || {};
        return { user_id: other, status: f.accepted ? "friend" : f.from === id ? "sent" : "received",
          snapshot: f.accepted ? s : { name: s.name, playerId: s.playerId, look: s.look }, updated_at: p.updated_at || now() };
      });
    },
    // Rankings: the same rules as supabase/08-rankings.sql
    async submitScores(scores) {
      const mine = (fake.scores[me()] = fake.scores[me()] || {});
      for (const [id, board] of Object.entries(RULES.rankings.boards)) {
        if (board.server) continue;
        const n = scores[id];
        if (typeof n !== "number" || n < 0 || n > board.most) continue;
        if (!mine[id] || (board.group === "games" ? n > mine[id].score : n !== mine[id].score)) mine[id] = { score: Math.floor(n), at: Date.now() };
      }
    },
    async topScores(board) {
      const id = me();
      if (board === "fourRow") {     // counted from the games
        const wins = {};
        for (const g of fake.row.games) if (g.winner && g.moves.length >= 7) wins[g.winner] = { score: (wins[g.winner] ? wins[g.winner].score : 0) + 1, at: g.moved_at };
        for (const [u, w] of Object.entries(wins)) (fake.scores[u] = fake.scores[u] || {}).fourRow = w;
      }
      return Object.entries(fake.scores).filter(([u, s]) => s[board] && s[board].score > 0 && fake.profiles[u])
        .sort(([, a], [, b]) => b[board].score - a[board].score || a[board].at - b[board].at)
        .map(([user_id, s], i) => { const p = fake.profiles[user_id]; return { place: i + 1, user_id, name: p.snapshot.name, player_id: String(p.snapshot.playerId), look: p.snapshot.look, last_seen: p.updated_at, score: s[board].score }; })
        .filter((row) => row.place <= 10 || row.user_id === id);
    },
    async sendChat(channel, body) {
      const id = me(), text = String(body).trim(), code = fake.profiles[id] && fake.profiles[id].street;
      if (!text || text.length > 200) throw new Error("Too long");
      if (channel !== "global" && channel !== "street") throw new Error("Unknown channel");
      if (channel === "street" && !code) throw new Error("Join a street first");
      const last = fake.chat.filter((m) => m.from_user === id).pop();
      if (last && Date.now() - last.at < 2000) throw new Error("Slow down a little");
      const name = (fake.profiles[id] && fake.profiles[id].snapshot && fake.profiles[id].snapshot.name) || "Player";
      fake.chat.push({ id: fake.chat.length + 1, where: channel === "global" ? "global" : "street:" + code, from_user: id, name, body: text, at: Date.now(), sent_at: now() });
    },
    async recentChat(afterId) {
      const id = me(), code = fake.profiles[id] && fake.profiles[id].street;
      return fake.chat.filter((m) => m.id > (afterId || 0) && (m.where === "global" || m.where === "street:" + code)).slice(-40)
        .map((m) => ({ id: m.id, channel: m.where === "global" ? "global" : "street", from_user: m.from_user, name: m.name, body: m.body, sent_at: m.sent_at }));
    },
    async sendLocalChat(place, body) {
      const id = me(), text = String(body).trim();
      if (!text || text.length > 200) throw new Error("Too long");
      if (!canBeIn(place)) throw new Error("You can't talk there");
      const last = fake.chat.filter((m) => m.from_user === id).pop();
      if (last && Date.now() - last.at < 2000) throw new Error("Slow down a little");
      fake.chat.push({ id: fake.chat.length + 1, where: "local:" + place, from_user: id, name: fake.profiles[id]?.snapshot?.name || "Player", body: text, at: Date.now(), sent_at: now() });
    },
    async recentLocalChat(place, afterId) {
      if (!canBeIn(place)) return [];
      return fake.chat.filter((m) => m.where === "local:" + place && m.id > (afterId || 0) && (afterId || Date.now() - m.at < 120000)).slice(-40)
        .map((m) => ({ id: m.id, from_user: m.from_user, name: m.name, body: m.body, sent_at: m.sent_at }));
    },
  };
}

// SECURITY: refuse a SECRET key by mistake. It skips every security rule,
// so in the browser anyone could read or delete every player's game.
function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try { return JSON.parse(atob(key.split(".")[1])).role === "service_role"; }   // the old JWT keys
  catch (error) { return false; }
}

// ---------------------------------------------------------
// Signing in and out
// ---------------------------------------------------------
// The server's time (device time + the difference measured at sign-in)
function serverNow() {
  return Date.now() + online.clockOffset;
}

// The sign-in form's boxes (here and on the title screen). A new account asks the password twice:
// a typo there would lock you out (there's no "forgot password" email yet).
function accountFields(create) {
  return `
    <input name="email" type="email" placeholder="Email" autocomplete="email" required maxlength="200">
    <input name="password" type="password" placeholder="Password (8+ letters)" autocomplete="${create ? "new-password" : "current-password"}" required minlength="8" maxlength="72">
    ${create ? `<input name="again" type="password" placeholder="Confirm password" autocomplete="new-password" required minlength="8" maxlength="72">` : ""}`;
}

// What's wrong with a filled-in form, or "" (a sign-in form has no second box)
function passwordTypo(form) {
  return form.again && form.again.value !== form.password.value ? "The two passwords are not the same." : "";
}

async function onlineSignIn(email, password, create) {
  online.status = create ? "Creating your account..." : "Signing in...";
  drawAccountPanel();
  try {
    const user = create ? await online.backend.signUp(email, password) : await online.backend.signIn(email, password);
    await afterSignIn(user);
    online.creating = false;   // next time: the sign-in form
  } catch (error) {
    online.status = /invalid login/i.test(error.message)
      ? "Wrong email or password. Forgot your password? Ask the game's owner for a new one."
      : String(error.message || error);
  }
  drawAccountPanel();
}

async function onlineSignOut() {
  await uploadSave(false);   // the last changes first
  if (savesPaused || online.choice) return;   // another device has a newer game: that comes first
  if (typeof forgetPushHere === "function") await forgetPushHere();   // push.js: no pings for the old account here
  await online.backend.signOut();
  online.user = null;
  online.changingPassword = online.deletingAccount = false;
  online.isAdmin = false;                // admin.js: the owner's panel goes away too
  adminFeedback = adminReturns = null;   // the next player on this device must not see them
  showOwnerNews();
  document.getElementById("admin-panel").hidden = true;
  street.code = null;
  setFriends([]);                       // real-neighbors.js: friends' houses go back to the made-up neighbors
  online.status = "Signed out. You can keep playing on this device.";
  updateAccountButton();
  drawAccountPanel();
}

// Right after signing in (or on load, if still signed in):
// which game is the real one, this device's or the cloud's?
async function afterSignIn(user) {
  online.user = user;
  online.clockOffset = (await online.backend.serverTime()) - Date.now();
  checkAdmin();         // admin.js: the game owner? (the server decides) Then the owner's panel button
  const cloud = await online.backend.loadSave();
  online.status = "";
  updateAccountButton();

  // 1. No game in the cloud yet (or one from before a big reset, state.js GAME_RESET):
  //    this device's game becomes your online game
  if (!cloud || isOldGame(cloud.data)) return claimThisGame(cloud);   // (it loads the street too)

  // 2. This device's game is ANOTHER account's or a guest game: never overwrite
  //    something silently, ask (unless this device's game is brand new)
  if (state.cloudUserId !== user.id) {
    if (isFreshGame()) return loadCloudGame(cloud);
    online.choice = cloud;
    document.getElementById("account-panel").hidden = false;
    drawAccountPanel();
    return;
  }

  // 3. The same account: the newest game wins
  if (state.cloudVersion) {
    if (cloud.updated_at !== state.cloudVersion && !isOurSave(cloud.data.triedSaveId)) return takeNewerGame(cloud);
  } else if (Date.parse(cloud.updated_at) > savedAtOnLoad + online.clockOffset + 5000) {
    return takeNewerGame(cloud);        // a game from before 2026-12-16 has no version: compare the times
  }
  state.cloudVersion = cloud.updated_at;
  await uploadSave(true);
  return afterGameChosen();
}

// This device's game is the real one: now friends and gifts can come in
function afterGameChosen() {
  if (savesPaused || online.choice) return;
  checkAdminGifts();                    // admin.js: gifts from the Porchlight team
  return refreshStreet();               // real-neighbors.js: your friends' houses
}

// A game that's barely started (a new device): nothing to lose
function isFreshGame() {
  return state.tutorial && state.tutorial.step !== "done" && playerLevel() <= 1;
}

// over = the cloud save it replaces (or nothing, if there's none yet)
async function claimThisGame(over) {
  state.cloudUserId = online.user.id;
  state.cloudVersion = over ? over.updated_at : null;
  saveState();
  online.choice = null;
  await uploadSave(true);
  return afterGameChosen();
}

// Puts the cloud game in this browser and restarts the page, so every
// part of the game starts fresh from it (loadState checks it like any save).
// note: what to say after the reload (LOADED_NOTES)
const LOADED_NOTES = {
  signin: "Loaded your online game.",
  newer: "You played on another device: this is your newest game.",
};
function loadCloudGame(cloud, note = "signin") {
  savesPaused = true;   // state.js: the old game must not save over it while the page reloads
  const save = cloud.data;
  save.cloudUserId = online.user.id;
  save.cloudVersion = cloud.updated_at;
  save.unsyncedPlay = 0;
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  sessionStorage.setItem(LOADED_FROM_CLOUD_KEY, note);
  location.reload();
}

// ---------------------------------------------------------
// TWO DEVICES, ONE ACCOUNT (2026-12-16): the newest game always wins
//
// The bug: a computer tab left open kept saving its OLD game over the one you
// just played on the phone. Now three rules protect your progress:
//   1. A device only uploads after you really PLAYED on it (a click or a key).
//      A forgotten tab stays quiet.
//   2. Every save in the cloud has a version (its time, written by the server).
//      This game remembers which one it continues (state.cloudVersion), and only
//      writes over that one. Another version there = another device played: we load it.
//   3. Back after a break (or back to this tab)? First look for a newer game.
// Played on BOTH without internet? Then neither is "the newest": we ask.
// These notes live in the save itself, so they always match the game next to them.
// ---------------------------------------------------------
let lastInputAt = Date.now();
let inputCount = 0;

// You did something: there's something to upload (clicks, keys, and gifts that arrive)
function markPlayed() {
  const now = Date.now(), away = now - lastInputAt;
  state.unsyncedPlay = (state.unsyncedPlay || 0) + Math.min(AWAY_MS, Math.max(1, away));   // a break doesn't count as play
  lastInputAt = now;
  inputCount++;
  return away;
}

// Signed in, with this account's game open, and nothing else going on
function canSync() {
  return !!online.user && !online.busy && !online.choice && !savesPaused && state.cloudUserId === online.user.id;
}

// Did THIS device write that save? (Phones often stop the page before it hears "saved!")
function isOurSave(saveId) {
  return typeof saveId === "string" && saveId === state.triedSaveId;
}

// Another device saved a newer game: load it (or ask, if this one has a lot of unsaved play too)
function takeNewerGame(cloud) {
  if (isOldGame(cloud.data)) { state.cloudVersion = cloud.updated_at; return; }   // state.js: from before a reset
  if ((state.unsyncedPlay || 0) <= ASK_AFTER_PLAY_MS) return loadCloudGame(cloud, "newer");
  online.choice = cloud;
  document.getElementById("account-panel").hidden = false;
  drawAccountPanel();
}

// Is this the newest game? If not, loads the newer one. False = not sure (no internet, or it's loading).
let newestCheck = null;   // the question on its way (two askers share one answer)
function isNewestGame() {
  if (!newestCheck) newestCheck = askIfNewest().finally(() => { newestCheck = null; });
  return newestCheck;
}
async function askIfNewest() {
  if (!canSync()) return false;
  online.busy = true;
  try {
    const info = await online.backend.saveInfo();
    if (!info || info.updated_at === state.cloudVersion) return true;
    if (isOurSave(info.save_id)) { state.cloudVersion = info.updated_at; return true; }
    takeNewerGame(await online.backend.loadSave());
    return false;
  } catch (error) {
    return false;
  } finally {
    online.busy = false;
  }
}

// Sends the game. True = saved, false = another device has a newer game.
async function sendSave() {
  const lastTry = state.triedSaveId;
  const write = () => {
    state.triedSaveId = crypto.getRandomValues(new Uint32Array(3)).join("-");   // this save's own name
    saveState();                                                                // remembered even if the page closes now
    return online.backend.writeSave(online.user.id, state, state.cloudVersion || null);
  };
  let version = await write();
  if (version === null) {
    const info = await online.backend.saveInfo();
    if (info && info.save_id !== lastTry) { takeNewerGame(await online.backend.loadSave()); return false; }
    state.cloudVersion = info ? info.updated_at : null;   // our own last save: go on from it
    version = await write();
    if (version === null) return false;                   // someone else just now: the next try will see it
  }
  state.cloudVersion = version;
  return true;
}

// Every 30 seconds (if you played) and when you leave the tab. force = "Save now", signing in
async function uploadSave(force) {
  if (!canSync() || (!force && !state.unsyncedPlay)) return;
  online.busy = true;
  const inputsBefore = inputCount;
  let saved = false;
  try {
    saved = await sendSave();
    if (saved) {
      if (inputCount === inputsBefore) state.unsyncedPlay = 0;
      else state.unsyncedPlay = Math.min(state.unsyncedPlay, CLOUD_SAVE_SECONDS * 1000);   // you clicked while it was sending
      saveState();
      online.lastUploadAt = Date.now();
      if (online.status.startsWith("Couldn't")) online.status = "";
    }
  } catch (error) {
    online.status = "Couldn't save online (no internet?). Your game is safe on this device; trying again soon.";
  }
  // What friends see of you (real-neighbors.js). Its own message: the save itself worked.
  if (saved) {
    try { await publishProfile(); }
    catch (error) { online.status = "Saved, but couldn't update your street profile: " + (error.message || error); }
    try { await publishScores(); }   // ranking.js
    catch (error) { console.warn("Couldn't send the scores. Was supabase/08-rankings.sql run?", error); }
  }
  online.busy = false;
  if (!document.getElementById("account-panel").hidden) drawAccountPanel();
}

// Listens to you playing (setupOnline calls this once)
function setupSync() {
  let lastCheck = 0;
  const lookForNewer = () => {
    if (Date.now() - lastCheck < 3000) return;   // "focus" and "visible" come together
    lastCheck = Date.now();
    isNewestGame();
  };
  for (const type of ["pointerdown", "click", "keydown"]) {
    document.addEventListener(type, () => { if (markPlayed() > AWAY_MS) lookForNewer(); }, true);
  }
  window.addEventListener("focus", lookForNewer);
  document.addEventListener("visibilitychange", () => (document.hidden ? uploadSave(false) : lookForNewer()));
  setInterval(() => uploadSave(false), CLOUD_SAVE_SECONDS * 1000);
}

// ---------------------------------------------------------
// Change password (the ☁️ panel)
// ---------------------------------------------------------
async function changePassword(form) {
  const current = form.current.value, next = form.next.value;
  if (next !== form.again.value) { online.status = "The two new passwords are not the same."; return drawAccountPanel(); }
  if (next === current) { online.status = "Pick a password different from the old one."; return drawAccountPanel(); }
  const button = form.querySelector("[type=submit]");
  button.disabled = true;   // one click, one try
  online.status = "Changing your password...";
  drawAccountPanel();
  try {
    await online.backend.changePassword(online.user.email, current, next);
    online.changingPassword = false;
    online.status = "Password changed! Your other devices will ask for the new one.";
  } catch (error) {
    online.status = String(error.message || error);
    button.disabled = false;
  }
  drawAccountPanel();
}

// ---------------------------------------------------------
// Delete my account (the ☁️ panel). Asked twice (the panel, then "sure?"), with the password.
// Then this device forgets the game too, and the game starts again from the title.
// ---------------------------------------------------------
async function deleteMyAccount(form) {
  const password = form.password.value;
  const sure = await askPlayer("Delete your account and your whole game forever? This can't be undone.", { yes: "Delete forever", no: "Keep my account", danger: true });
  if (!sure) return;
  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  online.status = "Deleting...";
  drawAccountPanel();
  try {
    await online.backend.deleteMyAccount(online.user.email, password);
  } catch (error) {
    online.status = String(error.message || error);
    button.disabled = false;
    return drawAccountPanel();
  }
  if (typeof forgetPushHere === "function") await forgetPushHere();   // push.js: this phone forgets its ping address
  savesPaused = true;         // state.js: nothing may save the old game again
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(METRICS_KEY);
  sessionStorage.removeItem(TITLE_SEEN_KEY);   // title.js: back to the first screen
  online.status = "Your account is deleted. Thank you for playing! 🏮";
  online.deletingAccount = false;
  online.user = null;
  drawAccountPanel();
  setTimeout(() => location.reload(), 2500);
}

// ---------------------------------------------------------
// The account button (HUD) and its panel
// ---------------------------------------------------------
Object.assign(PIXEL_ICONS, {
  // A white cloud (guest)...
  cloud(p) {
    p.ellipse(6, 9, 4, 3, "#c9d6e3");
    p.ellipse(10, 8, 4, 4, "#c9d6e3");
    p.ellipse(6, 8, 3, 3, "#ffffff");
    p.ellipse(10, 7, 3, 3, "#ffffff");
    p.rect(3, 9, 10, 3, "#ffffff");
    p.rect(3, 12, 10, 1, "#9fb2c6");
  },
  // ...with a green check (signed in, saved online)
  cloudOn(p) {
    PIXEL_ICONS.cloud(p);
    p.rect(6, 9, 1, 2, "#3f9a4a");
    p.rect(7, 10, 1, 2, "#3f9a4a");
    p.rect(8, 8, 1, 3, "#3f9a4a");
    p.rect(9, 7, 1, 2, "#3f9a4a");
  },
});

function updateAccountButton() {
  const button = document.getElementById("account-button");
  button.hidden = !online.backend;
  // A word, not just an icon: the playtest saw "two clouds" (this one and the weather) and a "?"
  button.innerHTML = pixelIcon("profile") + `<span class="account-label">${online.user ? "Online" : "Sign in"}</span>${online.isAdmin ? redBadge(newFeedback()) : ""}`;
  button.classList.toggle("signed-in", !!online.user);
  button.title = online.user ? "Signed in: your game is saved online" : "Play online: sign in";
  updateExitButton();   // title.js: guests get a way back to the first screen
}

// Builds the panel from fixed HTML, then puts every player text in with textContent
function drawAccountPanel() {
  const panel = document.getElementById("account-panel");
  if (online.choice) return drawChoice(panel);
  // Typing a password? The panel redraws by itself after each save: only change the message then
  const typing = panel.querySelector(".password-form");
  if (online.user && online.deletingAccount && panel.querySelector(".delete-form")) {
    panel.querySelector(".account-status").textContent = online.status;
    return;
  }
  if (online.user && online.changingPassword && typing) {
    panel.querySelector(".account-status").textContent = online.status;
    return;
  }
  // Signing in or creating an account: same, so a wrong password doesn't empty the boxes
  const signin = panel.querySelector(".signin-form");
  if (!online.user && signin && !!signin.again === online.creating) {
    panel.querySelector(".account-status").textContent = online.status;
    return;
  }
  const codeBox = panel.querySelector(".street-form [name=code]");
  const typedCode = codeBox ? codeBox.value : "", codeFocus = document.activeElement === codeBox;   // a friend's code, half typed
  if (online.user && online.deletingAccount) {
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloudOn")} Delete my account</b></div>
      <p>This deletes your account and everything in it, for good:</p>
      <p class="small">your game, your house, your street, your friends, messages and games. Your friends' games stay as they are.</p>
      <p class="small">To be sure it's you, type your password.</p>
      <form class="account-form delete-form">
        <input name="email" type="email" autocomplete="username" hidden>
        <input name="password" type="password" placeholder="Your password" autocomplete="current-password" required maxlength="72">
        <div class="account-buttons"><button type="submit" class="red">Delete forever</button><button type="button" data-account="nodelete" class="main">Keep my account</button></div>
      </form>
      <p class="account-status small"></p>`;
    panel.querySelector("[name=email]").value = online.user.email;
  } else if (online.user && online.changingPassword) {
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloudOn")} Change password</b></div>
      <form class="account-form password-form">
        <input name="email" type="email" autocomplete="username" hidden>
        <input name="current" type="password" placeholder="Current password" autocomplete="current-password" required maxlength="72">
        <input name="next" type="password" placeholder="New password (8+ letters)" autocomplete="new-password" required minlength="8" maxlength="72">
        <input name="again" type="password" placeholder="New password again" autocomplete="new-password" required minlength="8" maxlength="72">
        <div class="account-buttons"><button type="submit" class="main">Change</button><button type="button" data-account="nopassword">Cancel</button></div>
      </form>
      <p class="account-status small"></p>`;
    panel.querySelector("[name=email]").value = online.user.email;   // (so the browser saves it for the right account)
  } else if (online.user) {
    const ago = online.lastUploadAt ? timeAgo(online.lastUploadAt) : "not yet";
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloudOn")} Online</b></div>
      <p>Signed in as <b class="account-email"></b></p>
      <p class="small">Your game is saved online every ${CLOUD_SAVE_SECONDS} seconds. Last save: <span class="account-ago"></span></p>
      <div class="account-street"></div>
      <p class="account-status small"></p>
      <div class="account-buttons"><button type="button" data-account="save">Save now</button><button type="button" data-account="signout">Sign out</button></div>
      <div class="account-links">
        <button type="button" class="link-button" data-account="password">Change password</button>
        <button type="button" class="link-button account-delete" data-account="delete">Delete my account</button>
      </div>
      ${online.isAdmin ? `<button type="button" class="account-admin" data-account="admin"><span>🛠 Owner panel</span>${redBadge(newFeedback())}</button>` : ""}`;
    panel.querySelector(".account-email").textContent = online.user.email;
    panel.querySelector(".account-ago").textContent = ago;
    drawStreetBox(panel.querySelector(".account-street"));   // real-neighbors.js
    const newBox = panel.querySelector(".street-form [name=code]");
    if (newBox && typedCode) { newBox.value = typedCode; if (codeFocus) newBox.focus(); }
  } else {
    const create = online.creating, email = signin ? signin.email.value : "";   // (keep the email when you switch)
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloud")} ${create ? "Create account" : "Play online"}</b></div>
      <p class="small">With an account your game is saved online (play on any device), and you can live next to your friends.</p>
      <p class="small account-guest">🔒 You're playing as a <b>guest</b>: no online multiplayer yet. Create an account and this game comes with you.</p>
      <form class="account-form signin-form">
        ${accountFields(create)}
        <div class="account-buttons">
          ${create ? `<button type="submit" class="main" data-account="create">Create account</button>
          <button type="button" data-account="havelogin">I have an account</button>`
          : `<button type="submit" class="main" data-account="signin">Sign in</button>
          <button type="button" data-account="newlogin">Create account</button>`}
        </div>
      </form>
      <p class="account-status small"></p>
      <button type="button" class="link-button" data-account="exit">Back to the first screen</button>`;
    panel.querySelector("[name=email]").value = email;
  }
  panel.querySelector(".account-status").textContent = online.status;
}

// This device has a game AND the account has another one: the player chooses
function drawChoice(panel) {
  const cloudLevel = levelOfSave(online.choice.data);
  panel.innerHTML = `
    <div class="popup-top"><b class="popup-title">${pixelIcon("cloud")} Which game?</b></div>
    <p>Your account already has a game online, and this device has another one.</p>
    <div class="account-buttons account-choice">
      <button type="button" data-account="usecloud">Load my online game<br><span class="small account-cloud"></span></button>
      <button type="button" data-account="usedevice">Keep this device's game<br><span class="small account-device"></span></button>
    </div>
    <p class="small">The one you don't pick is replaced.</p>`;
  panel.querySelector(".account-cloud").textContent = `Level ${cloudLevel}, saved ${timeAgo(Date.parse(online.choice.updated_at) - online.clockOffset)}`;
  panel.querySelector(".account-device").textContent = `Level ${playerLevel()}, here`;
}

// The player level of a save that isn't loaded (like playerLevel in unlocks.js).
// The cloud save is player data: check it's an object before reading it.
function levelOfSave(save) {
  const traits = save && save.traits && typeof save.traits === "object" ? save.traits : {};
  return getPlayerLevel(getPlayerXp(traits));   // game-rules.js
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
async function setupOnline() {
  const fakeForDev = DEV_MODE && new URLSearchParams(location.search).has("fakeonline");
  if (fakeForDev) online.backend = makeFakeBackend();
  else if (ONLINE_CONFIG.url && ONLINE_CONFIG.key && typeof supabase !== "undefined") {
    if (isSecretKey(ONLINE_CONFIG.key)) console.error("online-config.js has a SECRET key! Use the publishable (anon) key. Online is off.");
    else online.backend = makeSupabaseBackend(ONLINE_CONFIG);
  }
  updateAccountButton();
  if (!online.backend) return;   // offline only

  const panel = document.getElementById("account-panel");
  document.getElementById("account-button").addEventListener("click", (event) => {
    event.stopPropagation();
    panel.hidden = !panel.hidden;
    if (!panel.hidden) drawAccountPanel();
  });
  document.addEventListener("click", (event) => {
    // Clicks outside close it (but not while it asks which game to keep, nor an answer to "sure?")
    if (!panel.hidden && !online.choice && !panel.contains(event.target) && event.target.isConnected && !event.target.closest("#ask-popup")) panel.hidden = true;
  });
  panel.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.classList.contains("street-form")) return joinStreet(form.code.value);   // real-neighbors.js
    if (form.classList.contains("password-form")) return changePassword(form);
    if (form.classList.contains("delete-form")) return deleteMyAccount(form);
    online.status = passwordTypo(form);
    if (online.status) return drawAccountPanel();
    onlineSignIn(form.email.value.trim(), form.password.value, online.creating);
  });
  panel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-account]");
    if (!button || button.type === "submit") return;
    const action = button.dataset.account;
    if (action === "save") uploadSave(true).then(drawAccountPanel);
    if (action === "signout") onlineSignOut();
    if (action === "exit") goToFirstScreen();           // title.js
    if (action === "newlogin" || action === "havelogin") {
      online.creating = action === "newlogin";
      online.status = "";
      drawAccountPanel();
    }
    if (["password", "nopassword", "delete", "nodelete"].includes(action)) {
      online.changingPassword = action === "password";
      online.deletingAccount = action === "delete";
      online.status = "";
      panel.innerHTML = "";       // drop the old form (and what was typed in it)
      drawAccountPanel();
    }
    if (action === "makestreet") makeStreet();          // real-neighbors.js
    if (action === "copycode") copyStreetCode();
    if (action === "mystreet") { panel.hidden = true; openAppTab("porch", "street"); }   // my-street.js
    if (action === "usecloud") loadCloudGame(online.choice);
    if (action === "usedevice") claimThisGame(online.choice).then(() => { panel.hidden = true; });
    if (action === "admin") { panel.hidden = true; openAdminPanel(); }   // admin.js
  });

  setupSync();

  // Just loaded the online game (loadCloudGame reloaded the page)? Say so.
  const note = sessionStorage.getItem(LOADED_FROM_CLOUD_KEY);
  if (note) {
    sessionStorage.removeItem(LOADED_FROM_CLOUD_KEY);
    showMessage(Object.hasOwn(LOADED_NOTES, note) ? LOADED_NOTES[note] : LOADED_NOTES.signin);
  }
  // Still signed in from last time? (Supabase keeps the session in this browser)
  try {
    const user = await online.backend.currentUser();
    if (user) await afterSignIn(user);
  } catch (error) {
    online.status = "Couldn't reach the online save. Playing on this device for now.";
  }
}
