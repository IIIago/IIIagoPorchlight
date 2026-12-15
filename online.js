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

let online = {
  backend: null,        // null = offline only (no settings in online-config.js)
  user: null,           // the signed-in player ({ id, email }), or null for a guest
  clockOffset: 0,       // server clock - device clock, in ms
  lastUploaded: "",     // the save text we sent last (don't send the same twice)
  lastUploadAt: 0,
  busy: false,
  status: "",           // a short line in the panel ("Wrong password", ...)
  choice: null,         // the cloud save waiting for the player to choose (see askWhichGame)
  isAdmin: false,       // the game owner (the SERVER says so: supabase/06-admin.sql). Only shows the panel.
};

// ---------------------------------------------------------
// The real backend: Supabase (lib/supabase.js, a pinned copy of supabase-js)
// ---------------------------------------------------------
function makeSupabaseBackend(config) {
  const client = supabase.createClient(config.url, config.key);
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
    async writeSave(userId, save) { check(await client.from("saves").upsert({ user_id: userId, data: save })); },
    async serverTime() { return Date.parse(check(await client.rpc("server_now"))); },
    // Streets (M2, supabase/02-streets.sql). Writing goes through the server's functions.
    async saveProfile(snapshot) { check(await client.rpc("save_profile", { new_snapshot: snapshot })); },
    async myStreet(userId) {
      const row = check(await client.from("profiles").select("street").eq("user_id", userId).maybeSingle());
      return row ? row.street : null;
    },
    // The database only answers with profiles on OUR street (Row Level Security)
    async loadStreet(code) {
      return check(await client.from("profiles").select("user_id, snapshot, updated_at, joined_at").eq("street", code).order("joined_at"));
    },
    async createStreet() { return check(await client.rpc("create_street")); },
    async joinStreet(code) { return check(await client.rpc("join_street", { street_code: code })); },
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
    // Live (M5, supabase/05-live.sql): one PRIVATE channel per street. The server's
    // rules only let players of that street in. on = { presence(list), message(event, payload) }
    async joinLive(code, userId, on) {
      await client.realtime.setAuth();   // hand our sign-in to Realtime: the private channel checks it
      const channel = client.channel("street:" + code, { config: { private: true, presence: { key: userId }, broadcast: { self: false } } });
      // Who is here: { "<user id>": [ { place } ] } -> [ { id, place } ]
      channel.on("presence", { event: "sync" }, () => {
        on.presence(Object.entries(channel.presenceState()).map(([id, metas]) => ({ id, place: metas[metas.length - 1].place })));
      });
      for (const event of LIVE_EVENTS) channel.on("broadcast", { event }, (msg) => on.message(event, msg.payload));
      channel.subscribe();
      return {
        track: (info) => channel.track(info),
        send: (event, payload) => channel.send({ type: "broadcast", event, payload }),
        leave: () => client.removeChannel(channel),
      };
    },
    // The owner's panel (supabase/06-admin.sql): the SERVER checks who is an admin
    async isAdmin() { return check(await client.rpc("is_admin")) === true; },
    async adminPlayers() { return check(await client.rpc("admin_players")); },
    async adminSendGift(target, item, amount, message) {
      return check(await client.rpc("admin_send_gift", { target, gift_item: item, gift_amount: amount, gift_message: message }));
    },
    async claimAdminGifts() { return check(await client.rpc("claim_admin_gifts")); },
    // Friends and chat (07-social.sql)
    async searchPlayers(text) { return check(await client.rpc("search_players", { search_text: text })); },
    async sendFriendRequest(userId) { return check(await client.rpc("send_friend_request", { target: userId })); },
    async answerFriendRequest(userId, accept) { check(await client.rpc("answer_friend_request", { other: userId, accept })); },
    async removeFriend(userId) { check(await client.rpc("remove_friend", { other: userId })); },
    async myFriends() { return check(await client.rpc("my_friends")); },
    async sendChat(channel, body) { check(await client.rpc("send_chat", { chat_channel: channel, chat_body: body })); },
    async recentChat(afterId) { return check(await client.rpc("recent_chat", { after_id: afterId })); },
    // Rankings (08-rankings.sql)
    async submitScores(scores) { check(await client.rpc("submit_scores", { new_scores: scores })); },
    async topScores(board) { return check(await client.rpc("top_scores", { which_board: board })); },
  };
}

// A fake backend that keeps everything in memory, for tests (and to try the
// panel in dev mode without a database: index.html?dev&fakeonline).
function makeFakeBackend() {
  const fake = { users: {}, saves: {}, profiles: {}, streets: {}, likes: [], gifts: [], requests: [], admins: [], adminGifts: [], friendships: [], chat: [], scores: {}, session: null, clockOffset: 0 };
  const me = () => { if (!fake.session) throw new Error("Sign in first"); return fake.session.id; };
  const now = () => new Date(Date.now() + fake.clockOffset).toISOString();
  const isFriend = (other) => fake.friendships.some((f) => f.accepted && ((f.from === me() && f.to === other) || (f.from === other && f.to === me())));
  const friendCount = (who) => fake.friendships.filter((f) => f.accepted && (f.from === who || f.to === who)).length;
  const sameStreet = (other) => { const a = fake.profiles[me()], b = fake.profiles[other]; return isFriend(other) || !!(a && b && a.street && a.street === b.street); };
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
    async writeSave(userId, save) {
      if (!fake.session || userId !== fake.session.id) throw new Error("not allowed");   // like the RLS rule
      fake.saves[userId] = { data: JSON.parse(JSON.stringify(save)), updated_at: new Date(Date.now() + fake.clockOffset).toISOString() };
    },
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
        .map(([user_id, p]) => ({ user_id, snapshot: p.snapshot || {}, updated_at: p.updated_at, joined_at: p.joined_at }));
    },
    async createStreet() {
      const id = me();
      if (Object.values(fake.streets).filter((by) => by === id).length >= 3) throw new Error("You already made 3 streets");
      const code = "ST" + String(Object.keys(fake.streets).length).padStart(4, "0");
      fake.streets[code] = id;
      fake.profiles[id] = { snapshot: {}, updated_at: now(), ...fake.profiles[id], street: code, joined_at: now() };
      return code;
    },
    async joinStreet(code) {
      const id = me(), clean = code.trim().toUpperCase();
      if (!Object.hasOwn(fake.streets, clean)) throw new Error("No street with that code");
      if (Object.entries(fake.profiles).filter(([u, p]) => p.street === clean && u !== id).length >= 9) throw new Error("That street is full (9 players)");
      const old = fake.profiles[id] || { snapshot: {}, updated_at: now() };
      fake.profiles[id] = { ...old, street: clean, joined_at: old.street === clean ? old.joined_at : now() };
      return clean;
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
        const n = scores[id];
        if (typeof n !== "number" || n < 0 || n > board.most) continue;
        if (!mine[id] || (board.group === "games" ? n > mine[id].score : n !== mine[id].score)) mine[id] = { score: Math.floor(n), at: Date.now() };
      }
    },
    async topScores(board) {
      const id = me();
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

async function onlineSignIn(email, password, create) {
  online.status = create ? "Creating your account..." : "Signing in...";
  drawAccountPanel();
  try {
    const user = create ? await online.backend.signUp(email, password) : await online.backend.signIn(email, password);
    await afterSignIn(user);
  } catch (error) {
    online.status = String(error.message || error);
  }
  drawAccountPanel();
}

async function onlineSignOut() {
  await uploadSave(false);   // the last changes first
  await online.backend.signOut();
  online.user = null;
  online.isAdmin = false;                // admin.js: the owner's panel goes away too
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
  checkAdminGifts();    // admin.js: gifts from the Porchlight team
  const cloud = await online.backend.loadSave();
  online.status = "";
  updateAccountButton();

  // 1. No game in the cloud yet (or one from before a big reset, state.js GAME_RESET):
  //    this device's game becomes your online game
  if (!cloud || isOldGame(cloud.data)) return claimThisGame();   // (it loads the street too)

  // 2. This device's game is ANOTHER account's or a guest game: never overwrite
  //    something silently, ask (unless this device's game is brand new)
  if (state.cloudUserId !== user.id) {
    if (isFreshGame()) return loadCloudGame(cloud);
    online.choice = cloud;
    document.getElementById("account-panel").hidden = false;
    drawAccountPanel();
    return;
  }

  // 3. The same account: the newest game wins (both times in the server's clock)
  const cloudTime = Date.parse(cloud.updated_at);
  const localTime = (state.savedAt || 0) + online.clockOffset;
  if (cloudTime > localTime + 5000) return loadCloudGame(cloud);
  await uploadSave(true);
  return refreshStreet();               // real-neighbors.js: your friends' houses
}

// A game that's barely started (a new device): nothing to lose
function isFreshGame() {
  return state.tutorial && state.tutorial.step !== "done" && playerLevel() <= 1;
}

async function claimThisGame() {
  state.cloudUserId = online.user.id;
  saveState();
  online.choice = null;
  await uploadSave(true);
  return refreshStreet();               // real-neighbors.js
}

// Puts the cloud game in this browser and restarts the page, so every
// part of the game starts fresh from it (loadState checks it like any save).
function loadCloudGame(cloud) {
  savesPaused = true;   // state.js: the old game must not save over it while the page reloads
  const save = cloud.data;
  save.cloudUserId = online.user.id;
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  sessionStorage.setItem(LOADED_FROM_CLOUD_KEY, "1");
  location.reload();
}

// ---------------------------------------------------------
// The cloud save: every 30 seconds (if something changed) and when you leave the tab
// ---------------------------------------------------------
async function uploadSave(force) {
  if (!online.user || online.busy || online.choice || state.cloudUserId !== online.user.id) return;
  const text = JSON.stringify(state);
  if (!force && text === online.lastUploaded) return;
  online.busy = true;
  try {
    await online.backend.writeSave(online.user.id, state);
    online.lastUploaded = text;
    online.lastUploadAt = Date.now();
    if (online.status.startsWith("Couldn't")) online.status = "";
  } catch (error) {
    online.status = "Couldn't save online (no internet?). Your game is safe on this device; trying again soon.";
  }
  // What friends see of you (real-neighbors.js). Its own message: the save itself worked.
  if (online.lastUploaded === text) {
    try { await publishProfile(); }
    catch (error) { online.status = "Saved, but couldn't update your street profile: " + (error.message || error); }
    try { await publishScores(); }   // ranking.js
    catch (error) { console.warn("Couldn't send the scores. Was supabase/08-rankings.sql run?", error); }
  }
  online.busy = false;
  if (!document.getElementById("account-panel").hidden) drawAccountPanel();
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
  button.innerHTML = pixelIcon("profile") + `<span class="account-label">${online.user ? "Online" : "Sign in"}</span>`;
  button.classList.toggle("signed-in", !!online.user);
  button.title = online.user ? "Signed in: your game is saved online" : "Play online: sign in";
}

// Builds the panel from fixed HTML, then puts every player text in with textContent
function drawAccountPanel() {
  const panel = document.getElementById("account-panel");
  if (online.choice) return drawChoice(panel);
  if (online.user) {
    const ago = online.lastUploadAt ? timeAgo(online.lastUploadAt) : "not yet";
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloudOn")} Online</b></div>
      <p>Signed in as <b class="account-email"></b></p>
      <p class="small">Your game is saved online every ${CLOUD_SAVE_SECONDS} seconds. Last save: <span class="account-ago"></span></p>
      <div class="account-street"></div>
      <p class="account-status small"></p>
      <div class="account-buttons"><button type="button" data-account="save">Save now</button><button type="button" data-account="signout">Sign out</button></div>
      ${online.isAdmin ? `<button type="button" class="account-admin" data-account="admin">🛠 Owner panel</button>` : ""}`;
    panel.querySelector(".account-email").textContent = online.user.email;
    panel.querySelector(".account-ago").textContent = ago;
    drawStreetBox(panel.querySelector(".account-street"));   // real-neighbors.js
  } else {
    panel.innerHTML = `
      <div class="popup-top"><b class="popup-title">${pixelIcon("cloud")} Play online</b></div>
      <p class="small">With an account your game is saved online (play on any device), and soon your friends can visit you.</p>
      <form class="account-form">
        <input name="email" type="email" placeholder="Email" autocomplete="email" required maxlength="200">
        <input name="password" type="password" placeholder="Password (8+ letters)" autocomplete="current-password" required minlength="8" maxlength="72">
        <div class="account-buttons">
          <button type="submit" data-account="signin">Sign in</button>
          <button type="submit" data-account="create">Create account</button>
        </div>
      </form>
      <p class="account-status small"></p>`;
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
    // Clicks outside close it (but not while it asks which game to keep)
    if (!panel.hidden && !online.choice && !panel.contains(event.target) && event.target.isConnected) panel.hidden = true;
  });
  panel.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.classList.contains("street-form")) return joinStreet(form.code.value);   // real-neighbors.js
    const create = event.submitter && event.submitter.dataset.account === "create";
    onlineSignIn(form.email.value.trim(), form.password.value, create);
  });
  panel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-account]");
    if (!button || button.type === "submit") return;
    const action = button.dataset.account;
    if (action === "save") uploadSave(true).then(drawAccountPanel);
    if (action === "signout") onlineSignOut();
    if (action === "makestreet") makeStreet();          // real-neighbors.js
    if (action === "copycode") copyStreetCode();
    if (action === "usecloud") loadCloudGame(online.choice);
    if (action === "usedevice") claimThisGame().then(() => { panel.hidden = true; });
    if (action === "admin") { panel.hidden = true; openAdminPanel(); }   // admin.js
  });

  setInterval(() => uploadSave(false), CLOUD_SAVE_SECONDS * 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) uploadSave(false); });

  // Just loaded the online game (loadCloudGame reloaded the page)? Say so.
  if (sessionStorage.getItem(LOADED_FROM_CLOUD_KEY)) {
    sessionStorage.removeItem(LOADED_FROM_CLOUD_KEY);
    showMessage("Loaded your online game.");
  }
  // Still signed in from last time? (Supabase keeps the session in this browser)
  try {
    const user = await online.backend.currentUser();
    if (user) await afterSignIn(user);
  } catch (error) {
    online.status = "Couldn't reach the online save. Playing on this device for now.";
  }
}
