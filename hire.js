// =========================================================
// HIRE A HELPER: a specialist builds what you can't (social core step S2, part 2)
//
// A recipe needs Engineering 5 and you're level 3? In Craft, it shows "🔧 Find a helper":
//   1. You choose a tip (at least the minimum) and who: anyone on the street, or one specialist.
//   2. You POST: the materials and the tip are held right away (you can't post what you
//      can't pay, and the helper never works for nothing).
//   3. Someone with the level accepts after a little wait (an invite is faster).
//   4. They come to YOUR room and build it there: you see them hammering, the furniture
//      fades in. Your own character stays free: you can go on trips meanwhile.
//   5. At home together (you're in your house while they work): 20% faster, and if you
//      were home for a good part of it, +hearts and friendship.
//   6. Done: the furniture is yours, signed "🔧 Built with Bruno" (click it to see).
// Nobody came after a day? Cancel any time before someone accepts: everything comes back.
// Who comes: your real friends and street neighbors see the job first (friend-helpers.js, 2026-12-18);
// if nobody takes it, a made-up neighbor does (their specialty and level).
//
// Saved: state.hire = null, or
//   { recipe, room, cost: { wood: 40, gold: 30 }, tip, blueprint: true/false,
//     invite: "n2" or null, postedAt, acceptAt, expiresAt,
//     helper: null or "n2" or a real friend "u-...", startedAt, endsAt, togetherMs,
//     serverId, helperName }   <- only when real friends can see it (friend-helpers.js)
//
// SECURITY NOTE: the browser holds the materials and the timers, so a save can be edited.
// We check the save on load, and refunds give back only what the recipe costs at most.
// With multiplayer, the SERVER holds the materials and the tip, and picks the helper.
// =========================================================

// The form you're filling in (not saved: it's just the screen)
let hireTipStep = 0;      // which RULES.hiring.tipSteps
let hireInvite = null;    // a specialist's id, or null = anyone on the street

// The tip for a recipe at a tip step
function hireTip(recipeId, step) {
  const steps = RULES.hiring.tipSteps;
  const factor = steps[Math.max(0, Math.min(steps.length - 1, step))];
  return Math.round(getMinHelpTip(RULES.crafting.recipes[recipeId].hours) * factor);   // game-rules.js
}

// Could a helper build this for you? Only things you can't craft YOURSELF because of the level.
function canOfferHire(recipeId) {
  const recipe = RULES.crafting.recipes[recipeId];
  return !!recipe && !!recipe.trait && !recipe.event && hasBlueprint(recipeId)
    && getLevel(state.traits[recipe.trait] || 0) < recipe.level;
}

// Why you can't post this job ("" = you can)
function whyCantHire(recipeId, step = hireTipStep) {
  if (!canOfferHire(recipeId)) return "You can't hire for this";
  if (state.hire) return "You already have a job posted";
  if (tutorialActive()) return "Finish the tutorial first";
  if (roomIsFull()) return "Room is full";
  const cost = craftCost(recipeId);   // crafting.js: what it costs you
  const tip = hireTip(recipeId, step);
  for (const thing in cost) {
    const need = cost[thing] + (thing === "gold" ? tip : 0);
    if (amountOwned(thing) < need) return "Needs " + (need - amountOwned(thing)) + " more " + thingName(thing);
  }
  if (!cost.gold && state.gold < tip) return "Needs " + (tip - state.gold) + " more gold for the tip";
  return "";
}

// Who could build it: made-up neighbors with that specialty and the level (street first, then best)
function hireCandidates(recipeId) {
  const recipe = RULES.crafting.recipes[recipeId];
  return PLAYERS.filter((p) => !isMovedOut(p) && p.specialty === recipe.trait && p.skillLevel >= recipe.level)
    .sort((a, b) => (isStreetNeighbor(b.id) - isStreetNeighbor(a.id)) || (b.skillLevel - a.skillLevel));
}

// Posts the job. SECURITY: everything is checked again here.
function postHire(recipeId, step, inviteId) {
  if (!Object.hasOwn(RULES.crafting.recipes, recipeId)) return;
  if (![0, 1, 2, 3].includes(step) || step >= RULES.hiring.tipSteps.length) return;
  const why = whyCantHire(recipeId, step);
  if (why) return showMessage(why);
  const friends = realHireCandidates(recipeId);   // friend-helpers.js
  const invite = inviteId && [...friends, ...hireCandidates(recipeId)].some((p) => p.id === inviteId) ? inviteId : null;

  // Hold the materials and the tip (taken now, given back if nobody comes)
  const cost = craftCost(recipeId);
  const tip = hireTip(recipeId, step);
  for (const thing in cost) {
    if (thing === "gold") addGold(-cost[thing]);
    else addResource(thing, -cost[thing]);
  }
  addGold(-tip);
  const usedBlueprint = blueprintCopies(recipeId) > 0 && !!blueprintPlace(recipeId);
  useBlueprint(recipeId);   // blueprints.js

  const h = RULES.hiring;
  const now = Date.now();
  const hourMs = RULES.secondsPerGameHour * 1000;
  // A friend could do it? They get some hours first. (Invited a made-up neighbor? Then they come, quickly.)
  const waitHours = isRealId(invite) || (!invite && friends.length) ? h.friendsHours
    : invite ? h.inviteWaitHours : h.waitHours[0] + Math.random() * (h.waitHours[1] - h.waitHours[0]);
  state.hire = {
    recipe: recipeId, room: currentRoomId, cost, tip, blueprint: usedBlueprint, invite,
    postedAt: now, acceptAt: now + waitHours * hourMs, expiresAt: now + h.expireHours * hourMs,
    helper: null, startedAt: null, endsAt: null, togetherMs: 0,
  };
  saveState();
  if (!invite || isRealId(invite)) postHireOnline(state.hire);   // friend-helpers.js: friends see it now
  updateHud();
  appSection = null;
  const recipe = RULES.crafting.recipes[recipeId];
  notify("📌 You posted a job: \"Looking for " + getTrait(recipe.trait).name + " " + recipe.level + " to build my " + recipe.name.toLowerCase() + "!\"" + (invite ? " You invited " + helperPerson(invite).name + "." : ""));
  devLog("Hire posted: " + recipeId + ", tip " + tip + (invite ? ", invited " + invite : ""));
}

// Cancel a job nobody took yet: everything comes back
async function cancelHire() {
  const hire = state.hire;
  if (!hire || hire.helper) return;
  if (hire.serverId) {   // off the friends' board first (friend-helpers.js)
    try {
      if (!(await takeHireOffBoard(hire))) return hire.helper ? showMessage("Too late: " + hire.helperName + " is already building it!") : undefined;
    } catch (error) { return showMessage("Couldn't reach the street board. Try again in a moment."); }
    if (state.hire !== hire) return;
  }
  refundHire("📌 Job cancelled. Your materials and tip are back.");
}

// Gives back what was held (materials, tip, the blueprint)
function refundHire(text) {
  const hire = state.hire;
  for (const thing in hire.cost) {
    if (thing === "gold") addGold(hire.cost[thing]);
    else addResource(thing, hire.cost[thing]);
  }
  addGold(hire.tip);
  if (hire.blueprint) state.blueprintCopies[hire.recipe] = blueprintCopies(hire.recipe) + 1;
  state.hire = null;
  saveState();
  updateHud();
  notify(text);
  if (openAppId) refreshPhone();
}

// A helper for a posted job: the one you invited, or the best on the street (or null)
function pickHelper(hire) {
  const candidates = hireCandidates(hire.recipe);
  return candidates.find((p) => p.id === hire.invite) || candidates[0] || null;
}

// main.js calls this every second
let lastHireTick = Date.now();
function hireTick() {
  const now = Date.now();
  const dt = Math.min(2000, now - lastHireTick);   // a hidden tab doesn't count as "together"
  lastHireTick = now;
  const hire = state.hire;
  if (!hire) return;

  // Waiting for someone
  if (!hire.helper) {
    if (hire.serverId && now >= Math.min(hire.expiresAt, pickHelper(hire) ? hire.acceptAt : Infinity)) return askAboutHire(() => takeHireOffBoard(hire));
    if (now >= hire.expiresAt) return refundHire("📌 Nobody could take your job in time. Your materials and tip are back.");
    if (now < hire.acceptAt) return;
    const helper = pickHelper(hire);
    if (!helper) return;   // nobody with the level yet: keep waiting
    const recipe = RULES.crafting.recipes[hire.recipe];
    hire.helper = helper.id;
    hire.startedAt = now;
    hire.endsAt = now + activitySeconds(getHelpHours(recipe.hours, helper.skillLevel, recipe.level)) * 1000;
    saveState();
    notify("🔧 " + helper.name + " (" + getTrait(recipe.trait).name + " " + helper.skillLevel + ") took your job and is on the way to build your " + recipe.name.toLowerCase() + "!");
    playSound("ding");
    redrawHireRoom();
    return;
  }

  // Working: together at home makes it faster
  if (hireTogether()) {
    hire.togetherMs += dt;
    if (!isRealId(hire.helper)) hire.endsAt -= dt * RULES.hiring.togetherFaster;   // (a friend's timer is the server's)
  }
  if (now >= hire.endsAt && isRealId(hire.helper) && hire.serverId) askAboutHire(settleHire);   // the server hands it over, once
  else if (now >= hire.endsAt) finishHire();
  else updateHireBuild();
}

// Are you at home with the helper right now? (in your house, not away on a trip or a job)
function hireTogether() {
  const away = state.activity && (state.activity.type === "gather" || state.activity.type === "help");
  if (!state.hire || !state.hire.helper || currentScene !== "room" || away) return false;
  return !isRealId(state.hire.helper) || helperIsHere();   // friend-helpers.js: a real friend is really there
}

// The job is done: the furniture, signed, in your room
function finishHire() {
  const hire = state.hire;
  const recipe = RULES.crafting.recipes[hire.recipe];
  const real = isRealId(hire.helper);
  const helper = helperPerson(hire.helper, hire.helperName);   // friend-helpers.js
  const notes = [];
  const placed = placeHiredFurniture(hire.recipe, hire.room, helper);
  const together = hire.togetherMs >= RULES.hiring.togetherShare * (hire.endsAt - hire.startedAt);
  let hearts = 0;
  if (!real) addNeighborPoints(helper.id, RULES.hiring.helperFriendship);   // neighbors.js
  if (together) {
    hearts = RULES.hiring.togetherHearts;
    addFriendship(hearts);                                       // ranking.js
    if (!real) addNeighborPoints(helper.id, RULES.hiring.togetherHearts);
    notes.push({ text: real ? "🏡 You were home together: +" + hearts + " hearts." : "🏡 You were home together: it went faster, +" + hearts + " hearts." });
  }
  if (placed) {
    notes.unshift({ picture: furnitureThumb(hire.recipe), text: (real ? "" : helper.name + ": \"" + sayLine(helper, "thanks") + "\" ") + "It's in your " + RULES.house.rooms[placed].name.toLowerCase() + ", signed 🔧 Built with " + helper.name + "." });
  } else {   // every room is full: the materials come back (the tip was earned)
    for (const thing in hire.cost) {
      if (thing === "gold") addGold(hire.cost[thing]);
      else addResource(thing, hire.cost[thing]);
    }
    notes.unshift({ text: "Your rooms are full, so " + helper.name + " couldn't leave it. Your materials are back." });
  }
  state.hire = null;
  saveState();
  updateHud();
  notify("🔧 " + helper.name + " built your " + recipe.name.toLowerCase() + "!");
  showReport({ title: "🔧 " + helper.name + " built your " + recipe.name.toLowerCase() + "!", gains: hearts ? [["hearts", hearts]] : [], notes, sound: "reward" });
  devLog("Hire done: " + hire.recipe + " by " + helper.id + (together ? " (together)" : ""));
  redrawHireRoom();
  if (openAppId) refreshPhone();
}

// Puts the furniture in the room you posted from (or another room with space).
// Returns the room's id, or null if every room is full.
function placeHiredFurniture(recipeId, roomId, helper) {
  const rooms = [roomId, ...builtRooms()].filter((id) => roomData(id));
  const room = rooms.find((id) => roomData(id).objects.length < RULES.room.maxFurniture);
  if (!room) return null;
  const was = currentRoomId;
  currentRoomId = room;                     // house.js: createFurnitureItem looks at this room
  const item = createFurnitureItem(recipeId);
  currentRoomId = was;
  item.builtBy = helper.id;                 // the signature
  if (helper.real) item.builtByName = helper.name;   // (a friend may leave our lists one day)
  roomData(room).objects.push(item);
  saveState();
  if (currentScene === "room") drawRoom();
  return room;
}

// "Built with Bruno" (room.js shows it when you click the furniture)
function builtByText(item) {
  const helper = item.builtBy && helperPerson(item.builtBy, item.builtByName);
  return helper ? "🔧 " + item.name + ": built with " + helper.name : "";
}

// ---------------------------------------------------------
// The helper in your room
// ---------------------------------------------------------

// Draws the helper and the half-built furniture (scenes.js: the room's extras)
function drawHireInRoom(roomEl) {
  const hire = state.hire;
  if (!hire || !hire.helper || currentRoomId !== hire.room) return;
  const sprite = FURNITURE_SPRITES[hire.recipe];
  const looks = FURNITURE_LOOKS[hire.recipe];
  const spot = { x: 120, y: 300 };   // the helper works on the left, away from your own craft spot
  if (sprite && looks) {
    const item = { type: hire.recipe, colors: looks.colors, x: spot.x + 34, y: sprite.wall ? looks.y : spot.y + 44 - sprite.h };
    const el = document.createElement("div");
    el.className = "scene-extra hire-build";
    positionFurniture(el, item);   // room.js
    el.style.backgroundImage = "url(" + furniturePicture(item) + ")";
    roomEl.appendChild(el);
  }
  if (isRealId(hire.helper)) {
    drawRealHelper(roomEl, helperPerson(hire.helper, hire.helperName), spot.x, spot.y - 4);   // friend-helpers.js
    return updateHireBuild();
  }
  const helperEl = drawNeighborStanding(roomEl, hire.helper, spot.x, spot.y - 4);   // neighbors.js: click to talk
  if (helperEl) {
    helperEl.classList.add("hire-helper");
    helperEl.querySelector(".neighbor-bubble").textContent = "🔨";
  }
  updateHireBuild();
}

// The furniture gets more solid as the job goes on
function updateHireBuild() {
  const el = document.querySelector(".hire-build");
  const hire = state.hire;
  if (el && hire && hire.helper) el.style.opacity = 0.2 + 0.8 * hireProgress();
  const picture = document.querySelector(".real-helper");
  if (picture) picture.hidden = helperIsHere();   // online and in the room: you see their real character
}

// 0 to 1
function hireProgress() {
  const hire = state.hire;
  if (!hire || !hire.helper) return 0;
  return Math.min(1, Math.max(0, (Date.now() - hire.startedAt) / (hire.endsAt - hire.startedAt)));
}

function redrawHireRoom() {
  if (currentScene === "room") drawRoom();
}

// ---------------------------------------------------------
// The phone: the form (Craft › a recipe › Find a helper) and your job's status
// ---------------------------------------------------------

// The button on a recipe card in Craft
function hireButtonHtml(recipeId) {
  return canOfferHire(recipeId) && !state.hire
    ? `<button class="link-button" data-hire-open="${recipeId}">🔧 Find a helper</button>` : "";
}

// The form: tip, who, and the Post button
function drawHireForm(recipeId) {
  if (!canOfferHire(recipeId)) return `<p class="small">You can craft this yourself now!</p>`;
  const recipe = RULES.crafting.recipes[recipeId];
  const trait = getTrait(recipe.trait);
  const tips = RULES.hiring.tipSteps.map((factor, i) =>
    `<button class="look-chip ${i === hireTipStep ? "chosen" : ""}" data-hire-tip="${i}">${pixelIcon("gold")} ${hireTip(recipeId, i)}${i === 0 ? " (min)" : ""}</button>`).join("");
  const candidates = hireCandidates(recipeId).slice(0, 4);
  const friends = realHireCandidates(recipeId).slice(0, 4);   // friend-helpers.js: your friends first
  const who = [`<button class="look-chip ${!hireInvite ? "chosen" : ""}" data-hire-invite="">${hasRealHelpers() ? "📌 Any friend or neighbor" : "📌 Anyone on the street"}</button>`,
    ...friends.map((p) => `<button class="look-chip real-friend ${hireInvite === p.id ? "chosen" : ""}" data-hire-invite="${p.id}">💛 ${escapeHtml(p.name)} · ${trait.icon} ${p.skillLevel}</button>`),
    ...candidates.map((p) => `<button class="look-chip ${hireInvite === p.id ? "chosen" : ""}" data-hire-invite="${p.id}">${escapeHtml(p.name)} · ${trait.icon} ${p.skillLevel}</button>`)].join("");
  const why = whyCantHire(recipeId);
  return `
    <h3>🔧 Find a helper</h3>
    <div class="help-need">${furnitureThumb(recipeId)} <span><b>${recipe.name}</b>: needs <b>${trait.icon} ${trait.name} ${recipe.level}</b>, you're ${getLevel(state.traits[recipe.trait] || 0)}</span></div>
    <p class="small">You pay the materials; a specialist brings their skill and builds it in your room.
      Stay home while they work: 20% faster, and you both make friends.</p>
    <div class="small">Materials (held now, back if nobody comes): ${costHtml(craftCost(recipeId))}</div>
    <p class="small"><b>Your tip</b> (more = they're happier to come):</p>
    <div class="look-chips">${tips}</div>
    <p class="small"><b>Who</b> (an invite comes faster):</p>
    <div class="look-chips">${who}</div>
    ${hasRealHelpers() ? `<p class="small">💛 Your real friends see the job too. They can come to your house and build it with you there!</p>` : ""}
    ${candidates.length || friends.length ? "" : `<p class="small">Nobody in the city has this level yet. Your post waits up to a day.</p>`}
    <button class="craft-button" data-hire-post="${recipeId}" ${why ? "disabled" : ""}>${why || "📌 Post the job"}</button>`;
}

// Your job's status card (Craft and the Board show it)
function drawHireStatus() {
  const hire = state.hire;
  if (!hire) return "";
  const recipe = RULES.crafting.recipes[hire.recipe];
  if (!hire.helper) {
    const left = Math.max(0, Math.ceil((hire.expiresAt - Date.now()) / 1000));
    return `
      <div class="quest-card hire-card">
        <b>📌 Your job: ${recipe.icon} ${recipe.name}</b>
        <div class="small">Waiting for a ${getTrait(recipe.trait).name} ${recipe.level}${hire.invite ? " (you invited " + escapeHtml(helperPerson(hire.invite).name) + ")" : ""}... Tip: ${pixelIcon("gold")} ${hire.tip}</div>
        ${hire.serverId ? `<div class="small">💛 Your friends can see it now.</div>` : ""}
        <div class="small">The post stays up for ${formatTime(left)}.</div>
        <button class="link-button" data-hire-cancel>Take this job down (everything comes back)</button>
      </div>`;
  }
  return `
    <div class="quest-card hire-card">
      <b>🔨 ${escapeHtml(helperPerson(hire.helper, hire.helperName).name)} is building your ${recipe.name.toLowerCase()}</b>
      <div class="progress"><div style="width: ${hireProgress() * 100}%"></div></div>
      <div class="small">${isRealId(hire.helper) ? (hireTogether() ? "🏡 You're home together!" : "Go home to be there together: +" + RULES.hiring.togetherHearts + " hearts.") : hireTogether() ? "🏡 You're home together: 20% faster!" : "Go home to work together: 20% faster."}</div>
    </div>`;
}

// Clicks in the phone
function hireClick(event) {
  const open = event.target.closest("[data-hire-open]");
  const tip = event.target.closest("[data-hire-tip]");
  const invite = event.target.closest("[data-hire-invite]");
  const post = event.target.closest("[data-hire-post]");
  const cancel = event.target.closest("[data-hire-cancel]");
  if (open && Object.hasOwn(RULES.crafting.recipes, open.dataset.hireOpen)) {
    hireTipStep = 0;
    hireInvite = null;
    appSection = "hire:" + open.dataset.hireOpen;
  }
  if (tip) hireTipStep = Math.max(0, Math.min(RULES.hiring.tipSteps.length - 1, Number(tip.dataset.hireTip) || 0));
  if (invite) hireInvite = invite.dataset.hireInvite || null;
  if (post) postHire(post.dataset.hirePost, hireTipStep, hireInvite);
  if (cancel) cancelHire();
  if (open || tip || invite || post || cancel) refreshPhone();
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// SECURITY: the save can be edited. A broken job is refunded only up to what the
// recipe really costs, or dropped.
// ---------------------------------------------------------
function setupHiring() {
  const h = state.hire;
  if (h) {
    const recipe = h && typeof h === "object" && Object.hasOwn(RULES.crafting.recipes, h.recipe) ? RULES.crafting.recipes[h.recipe] : null;
    const maxTip = recipe ? hireTip(h.recipe, RULES.hiring.tipSteps.length - 1) : 0;
    const costOk = recipe && h.cost && typeof h.cost === "object"
      && Object.entries(h.cost).every(([thing, n]) => Object.hasOwn(recipe.cost, thing) && Number.isInteger(n) && n >= 0 && n <= recipe.cost[thing] * 3);
    const timesOk = [h.postedAt, h.acceptAt, h.expiresAt].every(Number.isFinite)
      && (h.helper === null || ((PLAYERS.some((p) => p.id === h.helper) || isRealId(h.helper)) && Number.isFinite(h.startedAt) && Number.isFinite(h.endsAt)));
    const ok = recipe && costOk && timesOk && Number.isInteger(h.tip) && h.tip >= 0 && h.tip <= maxTip
      && roomData(h.room) && (h.invite === null || isRealId(h.invite) || PLAYERS.some((p) => p.id === h.invite));
    if (!ok) state.hire = null;
    else {
      h.togetherMs = Number.isFinite(h.togetherMs) && h.togetherMs >= 0 ? h.togetherMs : 0;
      h.blueprint = h.blueprint === true;
      h.serverId = Number.isInteger(h.serverId) && h.serverId > 0 ? h.serverId : null;   // friend-helpers.js
      h.helperName = h.helper ? helperPerson(h.helper, h.helperName).name : null;
    }
  } else state.hire = null;
  document.getElementById("phone-screen").addEventListener("click", hireClick);
}
