// =========================================================
// THE PARK, TOGETHER (2026-12-18): a place to meet your friends, live.
// Friends on your street who are in the park see each other there (live.js, place "park:<code>"),
// and there are things to do TOGETHER:
//   - A SWING FOR TWO: sit, swing. Both seats swing to the same clock, on every screen.
//   - THE MERRY-GO-ROUND: the street builds it together, for real (supabase/17-park-together.sql):
//     one player gives at most half of each material. Then up to 4 ride it; anyone pushes, and it
//     spins on every screen at the same time (a "park" live message with the server's time).
//   - A PICNIC BLANKET: sit down together.
//   - PETS: your pet comes along, and plays with your friends' pets.
//   - Once a day, doing one of these WITH a friend gives Street hearts (RULES.park).
// Every friend sees the same: where you sit is in your "doing" ("swing0", "ride2", "picnic1"),
// so their screen puts you on the right seat (live.js asks parkGhostSpot).
//
// The park itself (paths, pond...) is the same for everyone on the street too: shared-street.js.
//
// SECURITY: live messages come from another player's browser. A spin is only a time (checked: near
// now) and an angle (a number); a pet is checked against the real lists. Nothing here gives gold or
// items except the small daily hearts, counted in OUR save. The merry-go-round's pot is on the server.
// =========================================================

// Where things are in the park (world pixels)
const PARK_SWING = { x: 226, y: 196, w: 64, h: 66, barY: 201, seats: [{ x: 244, y: 262 }, { x: 272, y: 262 }] };
const PARK_MERRY = { cx: 292, cy: 344, rx: 46, ry: 14 };
const PARK_PICNIC = { x: 498, y: 216, w: 72, h: 28, spots: [{ x: 510, y: 240 }, { x: 534, y: 248 }, { x: 558, y: 240 }, { x: 534, y: 236 }] };
const SWING_PERIOD_MS = 2600;
const SWING_DEGREES = 14;

const park = {
  info: null,          // the server: { merry: { given, mine, done, givers } } (null = not loaded / offline)
  loadedAt: 0,
  loop: null,          // the animation frame while we're in the park
  merry: { angle: 0, spinAt: null, from: 0 },   // spinAt = the server time the last push started
  lastPush: 0,
  together: 0,         // seconds together with a friend today (this visit)
  pets: {},            // the pets drawn in the park: "me" or a friend's id -> { el, x, y, tx, ty, key }
  lastHeart: 0,
};

// Seats: our "doing" says which one
const PARK_DOINGS = {
  swing0: "swing", swing1: "swing",
  ride0: "ride", ride1: "ride", ride2: "ride", ride3: "ride",
  picnic0: "picnic", picnic1: "picnic", picnic2: "picnic", picnic3: "picnic",
};
const parkKind = (doing) => PARK_DOINGS[doing] || null;
const parkSeatOf = (doing) => Number(String(doing).slice(-1));

// The server's time (the same on every screen, online.js), or this device's
const parkNow = () => (typeof serverNow === "function" && online.user ? serverNow() : Date.now());

// ---------------------------------------------------------
// Where a seat is (also used for friends: live.js drawGhosts)
// ---------------------------------------------------------
function merryAngle(now = parkNow()) {
  const m = park.merry;
  if (!m.spinAt) return m.angle;
  const t = (now - m.spinAt) / 1000, T = RULES.park.merry.spinSeconds;
  if (t >= T) { m.angle = m.from + Math.PI * 2 * 1.5; m.spinAt = null; return m.angle; }   // 1.5 turns, then still
  const ease = 1 - Math.pow(1 - Math.max(0, t) / T, 3);                                    // fast, then slower and slower
  return m.from + Math.PI * 2 * 1.5 * ease;
}
const merrySpinning = () => { merryAngle(); return !!park.merry.spinAt; };   // (merryAngle ends a finished spin)

function merrySeat(i, angle = merryAngle()) {
  const a = angle + (i * Math.PI) / 2;
  return { x: PARK_MERRY.cx + Math.cos(a) * PARK_MERRY.rx * 0.8, y: PARK_MERRY.cy + Math.sin(a) * PARK_MERRY.ry * 0.8 + 2 };
}

function parkSpotFor(doing) {
  const kind = parkKind(doing), i = parkSeatOf(doing);
  if (kind === "swing") return PARK_SWING.seats[i];
  if (kind === "ride") return merrySeat(i);
  if (kind === "picnic") return PARK_PICNIC.spots[i];
  return null;
}

// live.js: where a friend's character goes (their seat), or null (walk where they say)
function parkGhostSpot(doing) {
  return currentScene === "park" ? parkSpotFor(doing) : null;
}

// live.js: what we send as our position while riding (it moves every frame: send the middle, not 30 messages)
function parkSendSpot() {
  return parkKind(character.state) === "ride" ? { x: PARK_MERRY.cx, y: PARK_MERRY.cy } : null;
}

// Which seats friends use now
function seatsTaken(kind) {
  const taken = new Set();
  for (const other of Object.values(live.others)) {
    if (other.place === live.place && parkKind(other.doing) === kind) taken.add(parkSeatOf(other.doing));
  }
  return taken;
}

// ---------------------------------------------------------
// Sitting down
// ---------------------------------------------------------
// seats: the places (for the merry-go-round, where they are NOW). tries: a friend took ours on the way
function sitAt(kind, seats, tries = 2) {
  if (editingLayout) return;
  if (parkKind(character.state) === kind) return kind === "ride" ? pushMerry() : null;   // already there (riding: push!)
  const taken = seatsTaken(kind);
  const free = seats.map((_, i) => i).filter((i) => !taken.has(i));
  if (!free.length) return showMessage(kind === "swing" ? "Both seats are taken. Wait for your turn!" : "It's full right now!");
  // The nearest free seat
  const pick = free.sort((a, b) => Math.hypot(seats[a].x - character.x, seats[a].y - character.y) - Math.hypot(seats[b].x - character.x, seats[b].y - character.y))[0];
  const seat = kind === "ride" ? merrySeat(pick) : seats[pick];
  walkTo(Math.round(seat.x), Math.round(seat.y), () => {
    if (seatsTaken(kind).has(pick)) {   // a friend was faster: the next free one (or give up kindly)
      if (tries > 0) return sitAt(kind, kind === "ride" ? [0, 1, 2, 3].map((i) => merrySeat(i)) : seats, tries - 1);
      return rest();
    }
    setCharacterState(kind + pick);
    character.dir = "down";
    track("park:" + kind);   // metrics.js
    if (kind === "ride" && !merrySpinning()) showMessage("🎠 Tap the merry-go-round again to push it!");
  });
}

function sitOnSwing() { sitAt("swing", PARK_SWING.seats); }
function sitOnPicnic() { sitAt("picnic", PARK_PICNIC.spots); }
function rideMerry() {
  if (!merryBuilt()) return openMerryPopup();
  sitAt("ride", [0, 1, 2, 3].map((i) => merrySeat(i)));
}

// PUSH: it spins on every screen (the start time is the server's)
function pushMerry() {
  if (!merryBuilt() || Date.now() - park.lastPush < RULES.park.merry.pushEverySeconds * 1000) return;
  park.lastPush = Date.now();
  startSpin(parkNow(), merryAngle());
  playSound("whoosh");
  track("park:push");
  for (const channel of liveChannels(live.place)) channel.send("park", { from: myUserId(), spin: Math.round(park.merry.spinAt), angle: Number(park.merry.from.toFixed(3)) });
}

function startSpin(at, from) {
  park.merry.from = from;
  park.merry.spinAt = at;
}

// A friend's message (live.js)
function onParkMessage(payload) {
  if (payload.projects === 1) return onSharedPing();   // shared-street.js: they gave, built or voted
  const other = live.others[payload.from];
  if (!other || other.place !== live.place || currentScene !== "park") return;
  if (Number.isFinite(payload.spin) && Number.isFinite(payload.angle) && Math.abs(payload.spin - parkNow()) < 30000) {
    startSpin(payload.spin, payload.angle % (Math.PI * 200));
  }
  if (payload.built === 1) loadParkInfo(true);   // they gave the last wood: look again
}

// ---------------------------------------------------------
// The merry-go-round's pot (the server)
// ---------------------------------------------------------
const merryBuilt = () => (guestStreet ? guestStreet.merry : !!(park.info && park.info.merry && park.info.merry.done));   // (a guest sees THEIR street's: street-visit.js)
const parkOnline = () => !!(online.user && online.backend && online.backend.parkState && street.code);

async function loadParkInfo(force = false) {
  if (guestStreet || !parkOnline() || (!force && Date.now() - park.loadedAt < 30000)) return;
  park.loadedAt = Date.now();
  try {
    const before = merryBuilt();
    park.info = await online.backend.parkState();
    if (currentScene === "park" && before !== merryBuilt()) drawRoom();
    drawMerryPopup();
  } catch (error) {
    park.info = null;   // not set up yet (17-park-together.sql): the build site says so
  }
}

async function giveToMerry(item, amount) {
  const needs = RULES.park.merry.needs;
  if (guestStreet || !Object.hasOwn(needs, item) || !RULES.streetProjects.giveSteps.includes(amount)) return;
  const have = amountOwned(item);
  if (have <= 0) return showMessage("You don't have any " + thingName(item) + ".");
  try {
    const before = merryBuilt();
    const taken = await online.backend.parkGive("merry", item, Math.min(amount, have));
    if (taken > 0) {
      addResource(item, -taken);
      saveState();
      updateHud();
      track("park:give", taken);
    }
    await loadParkInfo(true);
    if (!taken) showMessage(merryHalfFull(item) ? "You gave your half of the " + thingName(item) + ". The rest is for your friends! 💛" : "It has enough " + thingName(item) + "!");
    else if (merryBuilt() && !before) {
      notify("🎠 The merry-go-round is built! Go for a ride with your friends.");
      for (const channel of liveChannels()) channel.send("park", { from: myUserId(), built: 1 });
    } else showMessage("🎠 You gave " + taken + " " + thingName(item) + ". Thank you!");
  } catch (error) {
    showMessage("Couldn't give it right now. Try again in a moment.");
  }
}

function merryHalfFull(item) {
  const mine = (park.info && park.info.merry && park.info.merry.mine[item]) || 0;
  return mine >= Math.ceil(RULES.park.merry.needs[item] / 2);
}

function openMerryPopup() {
  document.getElementById("park-popup").hidden = false;
  loadParkInfo(true);
  drawMerryPopup();
}
function closeMerryPopup() { document.getElementById("park-popup").hidden = true; }

function drawMerryPopup() {
  const popup = document.getElementById("park-popup");
  if (!popup || popup.hidden) return;
  const content = document.getElementById("park-content");
  if (guestStreet) return (content.innerHTML = `<p>🎠 The people who live here are still building their merry-go-round. Come back for a ride when it's done!</p>`);
  const intro = `<p class="small">The whole street builds it together. Each of you can give up to half of each material, so it takes at least two friends.</p>`;
  if (!online.user) return (content.innerHTML = intro + `<p>Sign in (☁️) and live on a street with friends to build it.</p>`);
  if (!street.code) return (content.innerHTML = intro + `<p>Live on a street with friends first (☁️ › Street).</p>`);
  if (!park.info || !park.info.merry) return (content.innerHTML = intro + `<p class="small">Loading...</p>`);
  const merry = park.info.merry;
  if (merry.done) {
    content.innerHTML = `<p>🎠 <b>Built by your street!</b> Tap it to sit down, then tap it again to push. Everyone in the park sees it spin.</p>`;
    return;
  }
  const rows = Object.entries(RULES.park.merry.needs).map(([item, need]) => {
    const have = merry.given[item] || 0, mine = merry.mine[item] || 0, half = Math.ceil(need / 2);
    const full = have >= need, myHalf = mine >= half;
    const buttons = RULES.streetProjects.giveSteps.map((n) => `<button class="look-chip" data-merry-give="${item}:${n}" ${full || myHalf || amountOwned(item) <= 0 ? "disabled" : ""}>Give ${n}</button>`).join("");
    return `
      <div class="park-need">
        <div>${pixelIcon(item)} <b>${have} / ${need}</b> ${thingName(item)} <span class="small">(you gave ${mine} of your ${half}, you have ${amountOwned(item)})</span></div>
        <div class="progress"><div style="width: ${(have / need) * 100}%"></div></div>
        ${full ? `<div class="small">✅ Enough!</div>` : myHalf ? `<div class="small">💛 Your half is in. Your friends give the rest.</div>` : `<div class="look-chips">${buttons}</div>`}
      </div>`;
  }).join("");
  content.innerHTML = intro + rows + `<p class="small">${merry.givers} ${merry.givers === 1 ? "neighbor has" : "neighbors have"} helped so far.</p>`;
}

// ---------------------------------------------------------
// Drawing (street.js drawParkExtras calls this)
// ---------------------------------------------------------
function drawParkTogether(roomEl) {
  loadParkInfo();
  // The swing: the frame, and 2 seats that swing
  const frame = addStreetSprite(roomEl, "park-swing", PARK_SWING.w, PARK_SWING.h, swingFrameDraw, PARK_SWING.x, PARK_SWING.y, "park-thing");
  frame.addEventListener("click", sitOnSwing);
  frame.title = "Swing (for two)";
  PARK_SWING.seats.forEach((seat, i) => {
    const el = addStreetSprite(roomEl, "park-swing-seat", 14, seat.y - 10 - PARK_SWING.barY, swingSeatDraw(seat.y - 10 - PARK_SWING.barY), seat.x - 7, PARK_SWING.barY, "park-seat");
    el.dataset.seat = i;
    el.style.zIndex = seat.y - 1;
  });
  // The picnic blanket
  const blanket = addStreetSprite(roomEl, "park-picnic", PARK_PICNIC.w, PARK_PICNIC.h, picnicDraw, PARK_PICNIC.x, PARK_PICNIC.y, "park-thing flat");
  blanket.style.zIndex = PARK_PICNIC.y;
  blanket.addEventListener("click", sitOnPicnic);
  blanket.title = "Picnic blanket";
  // The merry-go-round, or the place where the street will build it
  const m = PARK_MERRY;
  if (merryBuilt()) {
    const base = addStreetSprite(roomEl, "park-merry", m.rx * 2 + 8, m.ry * 2 + 10, merryDraw, m.cx - m.rx - 4, m.cy - m.ry - 2, "park-thing");
    base.style.zIndex = m.cy - m.ry;
    base.addEventListener("click", rideMerry);
    base.title = "Merry-go-round";
    for (let k = 0; k < 8; k++) {
      const post = addStreetSprite(roomEl, "park-merry-post|" + (k % 4), 4, 18, merryPostDraw(k % 4), m.cx, m.cy, "park-merry-post");
      post.dataset.post = k;
    }
  } else {
    const site = addStreetSprite(roomEl, "park-merry-site", m.rx * 2 + 8, m.ry * 2 + 30, merrySiteDraw, m.cx - m.rx - 4, m.cy - m.ry - 22, "park-thing");
    site.style.zIndex = m.cy - m.ry;
    site.addEventListener("click", openMerryPopup);
    site.title = "The merry-go-round (the street builds it)";
    const label = document.createElement("div");
    label.className = "scene-extra park-site-label";
    const merry = park.info && park.info.merry;
    const total = Object.values(RULES.park.merry.needs).reduce((a, b) => a + b, 0);
    const have = merry ? Object.entries(RULES.park.merry.needs).reduce((sum, [item, need]) => sum + Math.min(need, merry.given[item] || 0), 0) : 0;
    label.textContent = guestStreet ? "🎠 🔨" : "🎠 " + Math.floor((have / total) * 100) + "%";
    label.style.left = worldX(m.cx);
    label.style.top = worldY(m.cy - m.ry - 26);
    label.addEventListener("click", openMerryPopup);
    roomEl.appendChild(label);
  }
  park.pets = {};
  if (!park.loop) park.loop = requestAnimationFrame(parkFrame);
}

// Every frame in the park: the swing, the merry-go-round and its riders, the pets
function parkFrame() {
  if (currentScene !== "park") {
    park.loop = null;
    if (character.el) character.el.style.rotate = "";
    return;
  }
  park.loop = requestAnimationFrame(parkFrame);
  const now = parkNow();
  // THE SWING: the same clock for everyone, so seat and character swing together
  const swing = Math.sin((now % SWING_PERIOD_MS) / SWING_PERIOD_MS * Math.PI * 2) * SWING_DEGREES;
  const busy = new Set();
  const swingEl = (el, doing, feetY) => {
    const on = parkKind(doing) === "swing";
    if (on) {
      busy.add(parkSeatOf(doing));
      el.style.transformOrigin = "0 " + (-(feetY - PARK_SWING.barY) / 48 * 100) + "%";   // around the bar (the character box is 48 high)
      el.style.rotate = swing.toFixed(2) + "deg";
    } else if (el.style.rotate) el.style.rotate = "";
  };
  swingEl(character.el, character.state, character.y);
  for (const [id, ghost] of Object.entries(live.ghosts)) swingEl(ghost.el, (live.others[id] || {}).doing, ghost.y);
  document.querySelectorAll("#room .park-seat").forEach((el) => {
    el.style.rotate = busy.has(Number(el.dataset.seat)) ? swing.toFixed(2) + "deg" : "";
  });
  // THE MERRY-GO-ROUND: posts and riders go round
  if (merryBuilt()) {
    const angle = merryAngle(now);
    document.querySelectorAll("#room .park-merry-post").forEach((el) => {
      const a = angle + (Number(el.dataset.post) * Math.PI) / 4 + Math.PI / 4;
      const x = PARK_MERRY.cx + Math.cos(a) * PARK_MERRY.rx * 0.92, y = PARK_MERRY.cy + Math.sin(a) * PARK_MERRY.ry * 0.92;
      el.style.left = worldX(x - 2);
      el.style.top = worldY(y - 16);
      el.style.zIndex = Math.round(y);
    });
    if (parkKind(character.state) === "ride") {
      const seat = merrySeat(parkSeatOf(character.state), angle);
      character.x = seat.x;
      character.y = seat.y;
      placeCharacter();
    }
    // Friends riding: every frame too (live.js moves them only 10 times a second)
    for (const [id, ghost] of Object.entries(live.ghosts)) {
      const doing = (live.others[id] || {}).doing;
      if (parkKind(doing) !== "ride") continue;
      const seat = merrySeat(parkSeatOf(doing), angle);
      ghost.x = seat.x;
      ghost.y = seat.y;
      ghost.el.style.left = worldX(seat.x);
      ghost.el.style.top = worldY(seat.y);
      ghost.el.style.zIndex = Math.round(seat.y);
    }
  }
  parkPets(now);
}

// ---------------------------------------------------------
// Every second (main.js): together time, hearts
// ---------------------------------------------------------
function parkTick() {
  if (currentScene !== "park") { park.together = 0; return; }
  loadParkInfo();
  const mine = parkKind(character.state);
  const friendsWithUs = mine && Object.values(live.others).some((o) => o.place === live.place && parkKind(o.doing));
  if (!friendsWithUs) return;
  park.together++;
  if (Date.now() - park.lastHeart > 4000) { park.lastHeart = Date.now(); floatEffect("heart"); }   // character.js
  if (park.together >= RULES.park.togetherSeconds && state.street.togetherDay !== questDay()) {
    state.street.togetherDay = questDay();
    addFriendship(RULES.park.togetherHearts);   // ranking.js
    saveState();
    updateHud();
    const names = Object.keys(live.ghosts).map((id) => livePerson(id)).filter(Boolean).map((f) => f.name);
    notify("💛 A happy time in the park with " + names.join(", ") + ": +" + RULES.park.togetherHearts + " Street hearts.");
    track("park:together");
  }
}

// ---------------------------------------------------------
// PETS in the park: yours, and your friends' (their pet comes in their "move" message)
// ---------------------------------------------------------
// The pet that comes along: your first dog or cat (else a parrot or a bird). Fish stay home.
function parkPet() {
  const order = ["dog", "cat", "parrot", "bird"];
  return state.pets.filter((p) => order.includes(p.species) && !isOnWalk(p)).sort((a, b) => order.indexOf(a.species) - order.indexOf(b.species))[0] || null;
}
// What we send (live.js): only what draws it
function parkPetInfo() {
  const pet = currentScene === "park" || inGarden() ? parkPet() : null;
  return pet ? { species: pet.species, coat: pet.coat, eyes: pet.eyes, eyeColor: pet.eyeColor, name: String(pet.name || "").slice(0, 20) } : null;
}
// A friend's pet: only real species, coats and eyes (never trust their data)
function cleanPet(raw) {
  if (!raw || typeof raw !== "object" || !["dog", "cat", "parrot", "bird"].includes(raw.species)) return null;
  if (!getPetCoats(raw.species).some((c) => c.id === raw.coat)) return null;
  if (!RULES.pets.eyes.styles.includes(raw.eyes) || !RULES.pets.eyes.colors.includes(raw.eyeColor)) return null;
  return { species: raw.species, coat: raw.coat, eyes: raw.eyes, eyeColor: raw.eyeColor, name: typeof raw.name === "string" ? raw.name.slice(0, 20) : "" };
}

function parkPets(now) {
  const wanted = {};
  const mine = parkPet();
  if (mine) wanted.me = { pet: mine, owner: character };
  for (const [id, other] of Object.entries(live.others)) {
    const ghost = live.ghosts[id];
    if (ghost && other.pet) wanted[id] = { pet: other.pet, owner: ghost };
  }
  const roomEl = document.getElementById("room");
  // Gone: remove. New: add next to its owner.
  for (const id of Object.keys(park.pets)) if (!wanted[id] || !park.pets[id].el.isConnected) { park.pets[id].el.remove(); delete park.pets[id]; }
  const ids = Object.keys(wanted);
  for (const id of ids) {
    const { pet, owner } = wanted[id];
    let p = park.pets[id];
    const key = [pet.species, pet.coat, pet.eyes, pet.eyeColor].join("|");
    if (!p || p.key !== key) {
      if (p) p.el.remove();
      const sprite = PET_SPRITES[pet.species];
      const el = document.createElement("div");
      el.className = "scene-extra pet park-pet " + pet.species;
      el.style.width = worldX(sprite.w * PET_HOME_SCALE);
      el.style.height = worldY(sprite.h * PET_HOME_SCALE);
      el.innerHTML = `<img alt="">`;
      el.title = pet.name || "";
      roomEl.appendChild(el);
      p = park.pets[id] = { el, x: owner.x + 24, y: owner.y + 4, tx: owner.x + 24, ty: owner.y + 4, key, pet, next: 0 };
    }
    // Now and then: a new place to run to. With another pet here: go play with it!
    if (now > p.next) {
      p.next = now + 1500 + Math.random() * 2500;
      const friend = ids.length > 1 && Math.random() < 0.6 ? park.pets[ids[(ids.indexOf(id) + 1) % ids.length]] : null;
      const a = SCENES.park.walkArea;
      const base = friend || { x: owner.x, y: owner.y };
      p.tx = Math.max(a.x1, Math.min(a.x2, base.x + (Math.random() - 0.5) * (friend ? 30 : 70)));
      p.ty = Math.max(a.y1, Math.min(a.y2, base.y + (Math.random() - 0.3) * 30));
    }
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), step = 1.2;
    const moving = d > step;
    if (moving) { p.x += (dx / d) * step; p.y += (dy / d) * step; p.left = dx < 0; }
    p.el.classList.toggle("left", !!p.left);
    p.el.classList.toggle("walking", moving);   // a little bounce while it runs (style.css)
    // Pet art pass: standing still it blinks now and then; happy, it wags its tail
    let pose = "";
    if (!moving && now < (p.wagUntil || 0)) pose = Math.floor(now / 130) % 2 ? "" : "wag";
    else if (!moving) {
      if (!p.blinkAt) p.blinkAt = now + 1500 + Math.random() * 3000;
      if (now >= p.blinkAt + 150) p.blinkAt = now + 2500 + Math.random() * 3500;
      else if (now >= p.blinkAt) pose = "blink";
    }
    const img = p.el.querySelector("img");
    const src = petPicture(p.pet.species, getPetCoats(p.pet.species).find((c) => c.id === p.pet.coat), p.pet.eyes, p.pet.eyeColor, moving ? 1 + (Math.floor(now / 150) % 2) : 0, pose);
    if (img.getAttribute("src") !== src) img.src = src;
    p.el.style.left = worldX(p.x);
    p.el.style.top = worldY(p.y);
    p.el.style.zIndex = Math.round(p.y);
  }
  parkPetsMeet(ids.map((id) => park.pets[id]), now);
}

// Two pets close together say hi: they stop, look at each other, wag and hop, and a heart
// pops up (pets.js petsSayHi). Then not again for a few seconds. Only on this screen (a friend's
// screen has its own pets running around), so it's just for fun: no rewards.
function parkPetsMeet(list, now) {
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) > 34 || now < (a.metAt || 0) || now < (b.metAt || 0)) continue;
      a.metAt = b.metAt = now + 6000 + Math.random() * 4000;
      a.wagUntil = b.wagUntil = now + 1600;
      for (const q of [a, b]) { q.tx = q.x; q.ty = q.y; q.next = now + 1700; }   // stop to say hi
      a.left = a.x > b.x;
      b.left = b.x > a.x;
      const top = Math.min(a.y - PET_SPRITES[a.pet.species].h * PET_HOME_SCALE, b.y - PET_SPRITES[b.pet.species].h * PET_HOME_SCALE);
      petsSayHi([[a.el, null], [b.el, null]], (a.x + b.x) / 2, top);
    }
  }
}

// ---------------------------------------------------------
// The pictures (art pass 4, 2026-12-18: wood grain, light and shadows, a real picnic)
// ---------------------------------------------------------
function swingFrameDraw(p) {
  const wood = "#a8723f", lit = "#c99a62", dark = "#7d5532";
  for (const [x0, dir] of [[4, 1], [57, -1]]) {        // two wooden A-frame legs (seen from the front: slanted posts)
    for (let y = 6; y < 64; y++) {
      const x = x0 + Math.round(((y - 6) / 58) * 3 * -dir);
      p.rect(x, y, 4, 1, wood); p.px(x, y, lit); p.px(x + 3, y, dark);
      if (y % 11 === 0) p.px(x + 1, y, dark);         // wood grain
    }
  }
  p.rect(0, 2, 64, 5, wood); p.rect(0, 2, 64, 1, lit); p.rect(0, 6, 64, 1, dark);   // the top beam
  for (let x = 6; x < 60; x += 9) p.px(x, 4, dark);
  for (const hx of [16, 20, 44, 48]) p.rect(hx, 7, 2, 2, "#6b6b75");              // hooks
  p.rect(0, 62, 10, 3, "#8f897d"); p.rect(54, 62, 10, 3, "#8f897d");             // stone feet
  p.rect(0, 62, 10, 1, "#b0a99c"); p.rect(54, 62, 10, 1, "#b0a99c");
  p.outline();
}
function swingSeatDraw(h) {
  return (p) => {
    for (let y = 0; y < h - 3; y++) { const c = y % 3 === 0 ? "#b8bec8" : "#7d848f"; p.px(1, y, c); p.px(12, y, c); }   // chains
    p.rect(0, h - 4, 14, 3, "#e07a3a"); p.rect(0, h - 4, 14, 1, "#f4a261"); p.rect(0, h - 1, 14, 1, "#a8501f");   // the seat
  };
}
function picnicDraw(p) {
  // A gingham blanket seen from above-front (a slanted rectangle), soft folds, a basket and a snack
  for (let y = 0; y < 22; y++) {
    const inset = Math.round((22 - y) * 0.25);
    for (let x = inset; x < 72 - inset; x++) {
      const a = Math.floor((x - inset) / 5) % 2, b = Math.floor(y / 4) % 2;
      let c = a && b ? "#c92a3a" : a || b ? "#ec8f96" : "#fbf3ec";
      if (y === 10 || y === 11) c = shade(c, -0.08);                          // a soft fold
      p.px(x, y + 3, c);
    }
  }
  p.rect(1, 25, 70, 1, "#a8202e");
  p.ellipse(36, 26, 36, 2, "rgba(30, 40, 20, 0.2)");
  p.rect(48, 0, 18, 11, "#b07d48"); p.rect(48, 0, 18, 2, "#d4a373");            // the basket, woven
  for (let x = 49; x < 66; x += 3) p.rect(x, 3, 1, 7, "#8a5a2b");
  p.rect(48, 6, 18, 1, "#8a5a2b"); p.rect(52, 0, 10, 1, "#e9c46a");
  p.rect(10, 10, 6, 8, "#f6e7a0"); p.rect(10, 10, 6, 2, "#ffffff"); p.rect(11, 8, 4, 2, "#e8e4d8");   // lemonade
  p.ellipse(24, 15, 3, 2, "#e63946"); p.px(23, 13, "#3f7d32");                    // an apple
  p.rect(30, 13, 9, 4, "#e8c27a"); p.rect(30, 13, 9, 1, "#f6dca0"); p.rect(30, 15, 9, 1, "#6aa84f");   // a sandwich
}
function merryDraw(p) {
  const w = PARK_MERRY.rx * 2 + 8, h = PARK_MERRY.ry * 2 + 10, cx = w / 2, cy = PARK_MERRY.ry + 2, rx = PARK_MERRY.rx, ry = PARK_MERRY.ry;
  p.ellipse(cx + 3, cy + 6, rx + 3, ry + 2, "rgba(30, 40, 20, 0.25)");
  p.ellipse(cx, cy + 4, rx + 2, ry + 2, "#6b6b75");                             // the base, under it
  p.ellipse(cx, cy, rx + 2, ry + 2, "#9aa1ac");
  const colors = ["#e63946", "#ffd93d", "#2a9d8f", "#457b9d"];
  for (let y = -ry; y <= ry; y++) {                                             // the platform in colored wedges
    const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
    for (let x = -half; x < half; x++) {
      const a = Math.atan2(y / ry, x / rx), k = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 4;
      p.px(cx + x, cy + y, y < -ry / 2 ? shade(colors[k], 0.15) : colors[k]);
    }
  }
  p.ellipse(cx, cy, 8, 3, "#d6d0c4"); p.ellipse(cx, cy - 1, 6, 2, "#ece7dd");    // the middle
  p.rect(cx - 2, cy - 7, 4, 7, "#c0392b"); p.rect(cx - 2, cy - 7, 1, 7, "#e85a4a");
  p.ellipse(cx, cy - 8, 3, 1, "#ffd93d");
  p.outline();
}
function merryPostDraw(k) {
  const color = ["#e63946", "#2a9d8f", "#457b9d", "#f4a261"][k];
  return (p) => {
    p.rect(1, 0, 2, 16, "#b8bec8"); p.px(1, 0, "#e1e5ea");                     // a shiny bar
    p.rect(0, 0, 4, 2, color); p.rect(0, 0, 4, 1, shade(color, 0.3));           // with a colored handle
    p.rect(1, 16, 2, 2, "#6b6b75");
  };
}
function merrySiteDraw(p) {
  const w = PARK_MERRY.rx * 2 + 8, cx = w / 2, cy = PARK_MERRY.ry + 22;
  // A string circle on stakes, a little sign, planks and a toolbox waiting
  for (let i = 0; i < 64; i++) {
    if (i % 4 > 1) continue;
    const a = (i / 64) * Math.PI * 2;
    p.rect(Math.round(cx + Math.cos(a) * PARK_MERRY.rx), Math.round(cy + Math.sin(a) * PARK_MERRY.ry), 2, 1, "#f4f1ea");
  }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.rect(Math.round(cx + Math.cos(a) * PARK_MERRY.rx), Math.round(cy + Math.sin(a) * PARK_MERRY.ry) - 4, 2, 5, "#8a5a33"); }
  p.rect(cx - 1, 6, 3, 18, "#6d4c33"); p.rect(cx + 1, 6, 1, 18, "#4f3524");
  p.rect(cx - 13, 0, 28, 12, "#a8723f"); p.rect(cx - 12, 1, 26, 10, "#f4d58d"); p.rect(cx - 12, 1, 26, 1, "#fff0b8");
  p.ellipse(cx + 1, 6, 5, 2, "#e63946"); p.rect(cx, 2, 2, 4, "#457b9d");          // a tiny merry-go-round on the sign
  for (const [x, y] of [[cx - 34, cy + 2], [cx + 22, cy - 2]]) {                 // planks waiting
    for (let k = 0; k < 3; k++) { p.rect(x + (k % 2) * 2, y - k * 2, 14, 2, k % 2 ? "#c99a62" : "#b07a45"); p.rect(x + (k % 2) * 2, y - k * 2, 14, 1, "#ddb47e"); }
  }
  p.rect(cx + 8, cy + 6, 12, 6, "#c0392b"); p.rect(cx + 8, cy + 6, 12, 1, "#e85a4a"); p.rect(cx + 12, cy + 4, 4, 2, "#6b6b75");   // a toolbox
  p.outline();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------
function setupParkTogether() {
  const popup = document.getElementById("park-popup");
  popup.addEventListener("click", (event) => {
    if (event.target.closest("#park-close")) return closeMerryPopup();
    const give = event.target.closest("[data-merry-give]");
    if (give) {
      const [item, amount] = give.dataset.merryGive.split(":");
      give.disabled = true;
      giveToMerry(item, Number(amount));
    }
  });
}
