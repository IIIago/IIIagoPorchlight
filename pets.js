// =========================================================
// PETS
// - The ADOPTION CENTER (a building in the city, the "shelter" scene):
//   5 pens (dog, cat, fish, parrot, bird). Click one to adopt from it.
//   You choose the SPECIES; the coat and the eyes are a surprise.
//   After 14 adoptions without a Rare or Legendary coat, the next one is.
// - Your pets live in your ROOM: they walk around, the fish in a bowl.
//   Click a pet to pet it (the only interaction for now).
// - The PETS app: see your pets, or put one up for adoption (gone for good).
//
// SECURITY: right now the dice roll happens in the browser, so a player
// could edit the save or refresh to try again. That's OK for testing.
// Before pets can be traded, the SERVER must roll and keep the pets.
// =========================================================

// The pen you're adopting from (null = shelter popup closed)
let shelterSpecies = null;
// The pet you just adopted (the "Meet your pet!" screen), and the shuffle animation
let justAdopted = null;
let shuffleTimer = null;

// The Pets app's "are you sure?" screen: the pet you want to put up for adoption
let releasingPetId = null;

// Where each pet is in your room (not saved: they wander around)
const petSpots = {};
// Pets are drawn a bit bigger at home, so they look right next to the character.
// (Pet art pass: 1.5 -> 1.75, so their faces and coats show. Fish bowls stay 1.5.)
const PET_HOME_SCALE = 1.75;
const BOWL_SCALE = 1.5;

// ---------------------------------------------------------
// Looking things up
// ---------------------------------------------------------

function coatOfPet(pet) {
  return getPetCoats(pet.species).find((c) => c.id === pet.coat);
}

// pose (pet art pass): "" normal, "wag" tail wagging, "blink" eyes closed
function petImage(pet, step = 0, pose = "") {
  return petPicture(pet.species, coatOfPet(pet), pet.eyes, pet.eyeColor, step, pose);
}

function rarityChip(rarity) {
  const info = RULES.pets.rarities[rarity];
  return `<span class="rarity-chip" style="background:${info.color}">${info.name}</span>`;
}

// Friendly names for the random parts of a pet (in the same order as RULES.pets.eyes)
const EYE_COLOR_NAMES = ["Black", "Brown", "Green", "Blue", "Amber"];
const EYE_STYLE_NAMES = { round: "Round", big: "Big", sleepy: "Sleepy", happy: "Happy", sparkly: "Sparkly", wide: "Wide open" };
const PATTERN_NAMES = { plain: "Plain", belly: "Two-tone", points: "Colored tips", stripes: "Stripes",
  spots: "Spots", patches: "Patches", sparkle: "Sparkles" };
const eyeColorName = (color) => EYE_COLOR_NAMES[RULES.pets.eyes.colors.indexOf(color)] || "";

// CLOSE-UPS (pet art pass, 2026-12-18): a pet is small on screen, so its random parts are shown
// zoomed in: the same picture, made big with CSS and moved so the eye (or the coat) is in the middle.
function petZoomHtml(src, species, part, size = 44) {
  const sprite = PET_SPRITES[species];
  const [cx, cy] = part === "eye" ? [sprite.eye[0] + 1.5, sprite.eye[1] + 1.5] : sprite.body;
  const zoom = part === "eye" ? 6 : species === "bird" || species === "fish" ? 4 : 3;   // screen px per world px
  return `<span class="pet-zoom" style="width:${size}px;height:${size}px;background-image:url(${src});` +
    `background-size:${sprite.w * zoom}px ${sprite.h * zoom}px;` +
    `background-position:${size / 2 - cx * zoom}px ${size / 2 - cy * zoom}px"></span>`;
}

// "What makes this pet one of a kind": its eyes and its coat, each with a close-up
// size = the close-ups' size in screen pixels (smaller in the Pets app's list)
function petTraitsHtml(pet, size = 44) {
  const coat = coatOfPet(pet);
  const src = petImage(pet);
  const swatches = coat.colors.map((c) => `<i style="background:${c}"></i>`).join("");
  return `
    <div class="pet-traits">
      <div class="pet-trait">${petZoomHtml(src, pet.species, "eye", size)}
        <span><small>Eyes</small><b>${EYE_STYLE_NAMES[pet.eyes]}</b>
          <span class="swatches"><i style="background:${pet.eyeColor}"></i><span>${eyeColorName(pet.eyeColor)}</span></span></span></div>
      <div class="pet-trait">${petZoomHtml(src, pet.species, "coat", size)}
        <span><small>Coat</small><b>${PATTERN_NAMES[coat.pattern]}</b><span class="swatches">${swatches}</span></span></div>
    </div>`;
}

// A species' job at home (RULES.home.petProduction), e.g. "Job: [metal]0.4/h [parts]0.2/h"
const PET_JOBS = { dog: "digs up scrap", cat: "brings home yarn", fish: "calms the house (comfort)",
  parrot: "finds shiny gold", bird: "drops seeds" };
// rarity (a pet you have): + the comfort its coat gives (RULES.home.petComfort)
const petRarity = (pet) => (Object.hasOwn(RULES.pets.coats, pet.species) && coatOfPet(pet) || {}).rarity;   // (a broken save: common)
function petJobHtml(species, rarity = null) {
  const makes = Object.entries(RULES.home.petProduction[species] || {})
    .map(([res, n]) => `${pixelIcon(res)}${n}/h`).join(" ");
  return `Job: ${PET_JOBS[species]} ${makes}${rarity ? ` · <span>+${getPetComfort(rarity)} comfort (+${shortNumber(getPetComfort(rarity) * RULES.home.comfortPerPoint * 100)}% of your home's base production)</span>` : ""}`;   // home.js
}

// Is the NEXT adoption guaranteed Rare or better? (the pity rule)
function pityActive() {
  return state.petLuck.sinceRare >= RULES.pets.pityAfter - 1;
}

const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];

// ---------------------------------------------------------
// Adopting
// ---------------------------------------------------------

// How many pets your home has room for: 1, and one more for each pet slot you unlocked
// with your player level (RULES.unlocks "pet2"..."pet5", unlocks.js), up to RULES.pets.max
function petSlots() {
  const extra = ["pet2", "pet3", "pet4", "pet5"].filter((id) => isUnlocked(id)).length;
  return Math.min(RULES.pets.max, 1 + extra);
}

// Your very first adoption is free (playtest 2c: Ana's pets tip at level 4). Counted with
// petLuck.adoptions, so giving a pet back and adopting again costs the normal price.
// leaving = this many pets are about to go (the "Are you sure?" page)
function firstPetFree(leaving = 0) {
  return !!RULES.pets.firstFree && state.petLuck.adoptions === 0 && state.pets.length === leaving;
}

// What your next pet costs (more for each pet you have: game-rules.js).
// You put one up for adoption? The next one at that same price is 25% cheaper, once (petLuck.again).
const petIsCheaper = () => state.petLuck.again.includes(state.pets.length);
function petCost() {
  return getPetCost(state.pets.length, petIsCheaper());
}
// The price with its coin, and the old price crossed out when it's cheaper
const petCostHtml = () => `${pixelIcon("gold")} ${petIsCheaper() ? `<s class="old-price">${getPetCost(state.pets.length)}</s> ` : ""}${petCost()}`;

// The next player level that opens a pet slot, or null
function nextPetSlotLevel() {
  const next = RULES.unlocks.find((u) => u.id.startsWith("pet") && u.id !== "pets" && !isUnlocked(u.id));
  return next ? next.level : null;
}

// Why you can't adopt right now (or null if you can)
function whyCantAdopt(species, free = false) {
  if (!Object.hasOwn(RULES.pets.species, species)) return "That pen doesn't exist.";
  if (state.pets.length >= petSlots()) {
    const next = nextPetSlotLevel();
    return "Your home has room for " + petSlots() + " pet" + (petSlots() === 1 ? "" : "s") + "." +
      (next ? " Another pet slot opens at level " + next + "." : "") + " Or put one up for adoption (Pets app).";
  }
  if (!free && state.gold < petCost()) return "You need " + petCost() + " gold to adopt.";
  return null;
}

// Adopts a random pet of this species. Returns the new pet, or null.
// SECURITY: check everything again here, never trust the button.
// "free" is for the dev panel (and your first pet: firstPetFree).
function adoptPet(species, free = false) {
  free = free || firstPetFree();
  const problem = whyCantAdopt(species, free);
  if (!problem) track("pet:adopt");   // metrics.js
  if (problem) {
    showMessage(problem);
    return null;
  }

  // 1. Roll the coat (with the pity rule)
  const pity = pityActive();
  const odds = getAdoptionOdds(species, pity);
  const roll = Math.random();
  const coat = pickPetCoat(odds, roll);

  // 2. Eyes and a name: picked at random too (names your pets don't have yet)
  const usedNames = state.pets.map((p) => p.name);
  const names = RULES.pets.names.filter((n) => !usedNames.includes(n));
  const pet = {
    id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
    species,
    coat: coat.id,
    eyes: randomFrom(RULES.pets.eyes.styles),
    eyeColor: randomFrom(RULES.pets.eyes.colors),
    name: randomFrom(names.length ? names : RULES.pets.names),
    adoptedAt: Date.now(),
    walks: 0,   // trips together (trip-events.js): more walks = a stronger bond
  };

  // 3. Pay, keep the pet, count for the pity rule, save: all at once,
  //    BEFORE the reveal animation (closing the page can't undo it)
  if (!free) {
    addGold(-petCost());   // (the price for the pets you had BEFORE this one)
    state.petLuck.again = state.petLuck.again.filter((n) => n !== state.pets.length);   // the 25% is used
  }
  state.pets.push(pet);
  state.petLuck.adoptions++;
  const lucky = coat.rarity === "rare" || coat.rarity === "legendary";
  state.petLuck.sinceRare = lucky ? 0 : state.petLuck.sinceRare + 1;
  saveState();
  updateHud();
  notify("🐾 You adopted " + pet.name + "! (" + coat.name + ", " + RULES.pets.rarities[coat.rarity].name + ")");   // notifications.js
  devLog("Adopt " + species + ": roll " + roll.toFixed(3) +
    (pity ? " (pity!)" : "") + " -> " + coat.name + " (" + coat.rarity + "), " + pet.eyes + " eyes");
  return pet;
}

// Puts a pet up for adoption: it leaves for good.
function releasePet(id) {
  const pet = state.pets.find((p) => p.id === id);
  if (!pet) return;
  state.pets = state.pets.filter((p) => p.id !== id);
  if (!petIsCheaper()) state.petLuck.again.push(state.pets.length);   // the next one at this price: 25% less
  track("pet:release");   // metrics.js: do players adopt and give back until they get a rare one?
  delete petSpots[id];
  saveState();
  if (currentScene === "room") drawRoom();
  notify(pet.name + " went back to the Adoption Center. Goodbye, " + pet.name + "!");
  devLog("Pet released: " + pet.name);
}

// ---------------------------------------------------------
// The shelter popup (opens when you click a pen)
// ---------------------------------------------------------

function openShelter(species) {
  if (!Object.hasOwn(RULES.pets.species, species)) return;
  shelterSpecies = species;
  justAdopted = null;
  document.getElementById("shelter-popup").hidden = false;
  drawShelterPopup();
}

function closeShelter() {
  shelterSpecies = null;
  justAdopted = null;
  clearInterval(shuffleTimer);
  const popup = document.getElementById("shelter-popup");
  if (popup) popup.hidden = true;
}

function drawShelterPopup() {
  const species = shelterSpecies;
  if (!species) return;
  const info = RULES.pets.species[species];
  document.getElementById("shelter-title").textContent = info.pen;
  const content = document.getElementById("shelter-content");

  // After adopting: meet your new pet
  // (Your first pet: Ana is still talking about it, so the buttons wait for her. A Close button that
  // did nothing felt broken.)
  if (justAdopted) {
    const tip = state.tutorial && state.tutorial.tip;
    const withAna = !!tip && tip.chapter === "pets";
    const anaTalks = withAna && tip.step !== "home";
    const pet = justAdopted;
    const coat = coatOfPet(pet);
    content.innerHTML = `
      <div class="pet-reveal">
        <img class="pet-big ${pet.species}" src="${petImage(pet)}" alt="">
        <h3>Meet ${pet.name}!</h3>
        <div>${coat.name} · ${info.name} ${rarityChip(coat.rarity)}</div>
        ${petTraitsHtml(pet)}
        <div class="small home-line">${petJobHtml(pet.species, coat.rarity)}</div>
        <p class="small">${pet.name} is waiting for you at home.</p>
      </div>
      <div class="friend-buttons" ${anaTalks ? "hidden" : ""}>
        ${state.pets.length < petSlots() && !withAna   // only when there's room for one more (the playtest saw it with no slot)
          ? `<button class="craft-button" data-shelter-again>Adopt another (${petCostHtml()})</button>` : ""}
        <button class="craft-button" data-shelter-close>Close</button>
      </div>`;
    return;
  }

  // Choosing: every coat with its chance. 
  const pity = pityActive();
  const normal = getAdoptionOdds(species, false);
  const chances = {};
  for (const { coat, chance } of getAdoptionOdds(species, pity)) chances[coat.id] = chance;

  const cards = normal.map(({ coat, chance }) => {
    const now = chances[coat.id] || 0;
    const changed = Math.abs(now - chance) > 0.01;
    return `
      <div class="coat-card">
        <img src="${petPicture(species, coat)}" alt="">
        <b>${coat.name}</b>
        <span class="rarity-dot" style="background:${RULES.pets.rarities[coat.rarity].color}"></span>
        <small>${changed ? `<s>${formatChance(chance)}</s> ` : ""}${formatChance(now)}</small>
      </div>`;
  }).join("");

  const free = firstPetFree();
  const problem = whyCantAdopt(species, free);
  const left = RULES.pets.pityAfter - state.petLuck.sinceRare;
  // The other kinds, one tap away (friends' feedback 2026-12-23: "I couldn't change my choice")
  const kinds = Object.keys(RULES.pets.species).map((id) => `
    <button class="pet-kind ${id === species ? "chosen" : ""}" data-shelter-kind="${id}" aria-pressed="${id === species}">
      <img src="${petPicture(id, getPetCoats(id)[0])}" alt=""><span>${RULES.pets.species[id].name}</span></button>`).join("");
  content.innerHTML = `
    <p class="small"><span>Which one feels right? Tap to change:</span></p>
    <div class="pet-kinds">${kinds}</div>
    <p class="small">The shelter picks the pet for you: its colors and eyes are a surprise!</p>
    <p class="small home-line">${petJobHtml(species)}. Every ${info.name.toLowerCase()} does this job, whatever its coat.</p>
    <p class="small home-line"><span>The rarer the coat, the cozier your home:</span> ${Object.keys(RULES.pets.rarities).map((r) => `<span class="cost">${rarityChip(r)} +${getPetComfort(r)}</span>`).join(" ")}</p>
    <div class="coat-grid">${cards}</div>
    ${eyeOddsHtml(species)}
    <p class="small">${pity ? "✨ This adoption is guaranteed <b>Rare or better</b>!" : "Rare or better guaranteed within <b>" + left + "</b> adoptions."}</p>
    <p class="small">Pets at home: ${state.pets.length} / ${petSlots()}${nextPetSlotLevel() ? " (another slot at level " + nextPetSlotLevel() + ")" : ""}</p>
    <button class="craft-button adopt-button" data-adopt ${problem ? "disabled" : ""}>${free ? "Adopt for free 🎁" : `Adopt for ${petCostHtml()}`}</button>
    ${problem ? `<p class="small warn">${problem}</p>` : ""}`;
}

// The eyes in the shelter: every style and every color, with its chance
function eyeOddsHtml(species) {
  const { styles, colors } = RULES.pets.eyes;
  const sample = getPetCoats(species)[0];
  const cards = styles.map((style) => `
    <div class="eye-card">${petZoomHtml(petPicture(species, sample, style, colors[3]), species, "eye", 38)}
      <b>${EYE_STYLE_NAMES[style]}</b><small>${formatChance(100 / styles.length)}</small></div>`).join("");
  const dots = colors.map((c) => `<span class="swatches"><i style="background:${c}"></i><span>${eyeColorName(c)}</span> <small>${formatChance(100 / colors.length)}</small></span>`).join("");
  return `
    <p class="small"><b>Eyes:</b> every pet also gets an eye style and an eye color, all equally likely.</p>
    <div class="eye-grid">${cards}</div>
    <div class="eye-colors">${dots}</div>`;
}

// 17 -> "17%", 3.5 -> "3.5%", 1.2468 -> "1.25%"
function formatChance(n) {
  return (Math.round(n * 100) / 100) + "%";
}

// Adopt: a short "shuffle" of pictures, then meet the pet.
// (The pet was ALREADY rolled and saved: the shuffle is just for fun.)
function adoptFromShelter() {
  const species = shelterSpecies;
  const pet = adoptPet(species);
  if (!pet) return drawShelterPopup();

  const content = document.getElementById("shelter-content");
  content.innerHTML = `
    <div class="pet-reveal">
      <img class="pet-big ${species} shuffling" id="shuffle-img" alt="">
      <h3>The shelter is choosing...</h3>
    </div>`;
  const coats = getPetCoats(species);
  let frame = 0;
  clearInterval(shuffleTimer);
  shuffleTimer = setInterval(() => {
    const img = document.getElementById("shuffle-img");
    if (!img || frame++ >= 12) {
      clearInterval(shuffleTimer);
      if (shelterSpecies !== species) return;   // closed in the meantime
      justAdopted = pet;
      return drawShelterPopup();
    }
    img.src = petPicture(species, coats[frame % coats.length], randomFrom(RULES.pets.eyes.styles));
  }, 110);
}

function shelterClick(event) {
  if (event.target.closest("[data-adopt]")) return adoptFromShelter();
  const kind = event.target.closest("[data-shelter-kind]");
  if (kind) return openShelter(kind.dataset.shelterKind);   // another kind, without closing the window
  if (event.target.closest("[data-shelter-again]")) {
    justAdopted = null;
    return drawShelterPopup();
  }
  if (event.target.closest("[data-shelter-close]")) closeShelter();
}

// The pen signs and a few sample pets in each pen (the shelter scene's extras)
function drawShelterExtras(roomEl) {
  Object.keys(RULES.pets.species).forEach((species, i) => {
    const box = shelterPenBox(i);
    const sign = document.createElement("div");
    sign.className = "scene-extra shelter-sign";
    sign.textContent = RULES.pets.species[species].pen;
    sign.style.left = worldX(box.x - 4);
    sign.style.top = worldY(box.y - 30);
    sign.style.width = worldX(box.w + 8);
    sign.style.height = worldY(24);
    roomEl.appendChild(sign);

    // Two sample pets per pen (always the same ones: hash, not Math.random)
    const coats = getPetCoats(species);
    for (let k = 0; k < 2; k++) {
      const coat = coats[Math.floor(hash(i * 7 + k * 3 + 1) * 4)];   // common coats
      const sprite = PET_SPRITES[species];
      const scale = species === "dog" || species === "cat" ? 1.6 : 2;   // two must fit in a pen
      const el = document.createElement("img");
      el.className = "scene-extra shelter-pet " + species;
      el.src = petPicture(species, coat, RULES.pets.eyes.styles[(i + k) % 6]);
      const x = k === 0 ? box.x + 6 : box.x + box.w - 6 - sprite.w * scale;   // one on each side
      const y = species === "parrot" || species === "bird" ? box.y + 70 - sprite.h * scale + k * 50
        : species === "fish" ? box.y + 50 + k * 60 : box.y + box.h - 22 - sprite.h * scale;
      el.style.left = worldX(x);
      el.style.top = worldY(y);
      el.style.width = worldX(sprite.w * scale);
      el.style.height = worldY(sprite.h * scale);
      if (k === 1) el.classList.add("flip");
      roomEl.appendChild(el);
    }
  });
  // The way out, by the front door (the playtest: "no way out of the Adoption Center")
  const exit = document.createElement("button");
  exit.className = "scene-extra tour-button";   // the same little sign as the house tour's (style.css)
  exit.textContent = "🏠 Back home";
  exit.style.left = worldX(282);
  exit.style.top = worldY(352);
  exit.addEventListener("click", () => enterScene("room"));
  roomEl.appendChild(exit);
}

// ---------------------------------------------------------
// Your pets at home (the room scene's extras)
// ---------------------------------------------------------

// A pet's spot in the room: fish stay in bowls against the wall, under the window,
// the others start somewhere random on the floor.
function petSpot(pet) {
  if (!petSpots[pet.id]) {
    // fish number 0, 1, 2... get bowls side by side, from the door to the left
    const fishBefore = state.pets.slice(0, state.pets.indexOf(pet)).filter((p) => p.species === "fish").length;
    const area = SCENES.room.wanderArea;
    // (a bowl you moved in edit mode keeps its spot: pet.bowl, saved)
    petSpots[pet.id] = pet.species === "fish"
      ? { x: pet.bowl ? pet.bowl.x : 350 - fishBefore * 48, y: pet.bowl ? pet.bowl.y : 160, bowl: true }
      : { x: area.x1 + Math.random() * (area.x2 - area.x1), y: area.y1 + Math.random() * (area.y2 - area.y1), left: false };
  }
  return petSpots[pet.id];
}

function drawPetsAtHome(roomEl) {
  state.pets.forEach((pet) => {
    if (isOnWalk(pet)) return;   // trip-events.js: out on a walk with you
    const spot = petSpot(pet);
    const sprite = PET_SPRITES[pet.species];
    const el = document.createElement("div");
    el.className = "scene-extra pet " + pet.species;
    el.dataset.pet = pet.id;
    el.title = pet.name;

    if (spot.bowl) {
      // The bowl, and the fish swimming inside it
      el.classList.add("bowl");
      el.style.width = worldX(FISHBOWL.w * BOWL_SCALE);
      el.style.height = worldY(FISHBOWL.h * BOWL_SCALE);
      el.style.backgroundImage = "url(" + fishbowlPicture() + ")";
      el.innerHTML = `<img class="pet-fish" src="${petImage(pet)}" alt="">`;
    } else {
      el.style.width = worldX(sprite.w * PET_HOME_SCALE);
      el.style.height = worldY(sprite.h * PET_HOME_SCALE);
      el.innerHTML = `<img src="${petImage(pet)}" alt="">`;
      el.classList.toggle("left", spot.left);
    }
    placePet(el, spot);
    roomEl.appendChild(el);
  });
}

// x, y = the pet's feet (bottom middle). Lower = in front.
function placePet(el, spot) {
  el.style.left = worldX(spot.x);
  el.style.top = worldY(spot.y);
  el.style.zIndex = Math.round(spot.y);
}

// ---------------------------------------------------------
// Moving a fish bowl (playtest 2c: "the fish doesn't move, so let me place it").
// Pets that walk around can't be placed, but a bowl stays where you put it:
// in edit mode, drag it like furniture. Its spot is saved on the pet (pet.bowl).
// ---------------------------------------------------------
let bowlDrag = null;   // { pet, el, grabX, grabY } while you drag a bowl (grab = where you hold it)

function startBowlDrag(event) {
  if (!editingLayout || currentScene !== "room") return;
  const el = event.target.closest(".pet.bowl[data-pet]");
  const pet = el && state.pets.find((p) => p.id === el.dataset.pet);
  if (!pet) return;
  const point = toWorld(event), spot = petSpot(pet);   // layout.js
  bowlDrag = { pet, el, grabX: point.x - spot.x, grabY: point.y - spot.y };
  try { el.setPointerCapture(event.pointerId); } catch { /* (a pointer the browser doesn't know: no capture) */ }
  el.classList.add("dragging");
  event.preventDefault();
}

function moveBowlDrag(event) {
  if (!bowlDrag) return;
  const point = toWorld(event);   // layout.js
  const spot = petSpot(bowlDrag.pet);
  // On the floor or a little up the wall (a shelf), never off the room
  spot.x = Math.round(Math.max(20, Math.min(WORLD.width - 20, point.x - bowlDrag.grabX)) / SNAP) * SNAP;
  spot.y = Math.round(Math.max(WALL_BOTTOM - 40, Math.min(WORLD.height - 2, point.y - bowlDrag.grabY)) / SNAP) * SNAP;
  placePet(bowlDrag.el, spot);
}

function endBowlDrag() {
  if (!bowlDrag) return;
  const spot = petSpot(bowlDrag.pet);
  bowlDrag.pet.bowl = { x: spot.x, y: spot.y };
  bowlDrag.el.classList.remove("dragging");
  bowlDrag = null;
  saveState();
}

// Every second (main.js): now and then a pet walks somewhere else
function petsTick() {
  if (currentScene !== "room") return;
  // A pet left for a walk, or came back? Redraw the room.
  const shown = document.querySelectorAll("#room .pet").length;
  if (shown !== state.pets.filter((pet) => !isOnWalk(pet)).length) return drawRoom();
  const area = SCENES.room.wanderArea;
  for (const pet of state.pets) {
    const spot = petSpots[pet.id];
    const el = document.querySelector(`.pet[data-pet="${pet.id}"]`);
    if (!spot || !el || el.classList.contains("happy") || el.classList.contains("walking") || petFrameTimers.has(el)) continue;
    // Most seconds, stay put (and maybe blink or wag). Fish never leave their bowl.
    if (spot.bowl || Math.random() > 0.25) { petIdleLife(el, pet); continue; }
    const x = area.x1 + Math.random() * (area.x2 - area.x1);
    const y = area.y1 + Math.random() * (area.y2 - area.y1);
    spot.left = x < spot.x;
    spot.x = x;
    spot.y = y;
    el.classList.toggle("left", spot.left);
    el.classList.add("walking");
    animatePetWalk(el, pet);   // legs move while it walks
    placePet(el, spot);
  }
  maybePetsMeetAtHome();
}

// ---------------------------------------------------------
// PET LIFE (pet art pass, 2026-12-18): pets blink, wag their tail when happy,
// and two pets at home now and then walk up to each other and say hi (a heart).
// The pictures come from sprites-pets.js (pose "blink" / "wag").
// ---------------------------------------------------------
const petFrameTimers = new Map();   // a pet's element -> the timer of the little animation it's playing

// Plays a few pictures in a row, e.g. [["wag", 130], ["", 130]], then back to normal
function playPetFrames(el, pet, frames) {
  const img = el.querySelector("img.pet-fish") || el.querySelector("img");
  if (!img) return;
  stopPetFrames(el);
  let i = 0;
  const next = () => {
    if (!img.isConnected) return petFrameTimers.delete(el);
    if (i >= frames.length) { img.src = petImage(pet); return petFrameTimers.delete(el); }
    const [pose, ms] = frames[i++];
    img.src = petImage(pet, 0, pose);
    petFrameTimers.set(el, setTimeout(next, ms));
  };
  next();
}
function stopPetFrames(el) {
  clearTimeout(petFrameTimers.get(el));
  petFrameTimers.delete(el);
}
const PET_BLINK = [["blink", 150]];
const petWag = (times) => Array.from({ length: times * 2 }, (_, i) => [i % 2 ? "" : "wag", 130]);

// A pet standing still: now and then it blinks, sometimes it wags (not a fish: it has no tail to wag)
function petIdleLife(el, pet) {
  const r = Math.random();
  if (r < 0.12) playPetFrames(el, pet, PET_BLINK);
  else if (r < 0.16 && pet.species !== "fish") playPetFrames(el, pet, petWag(2));
}

// Two pets are happy to see each other: they hop, wag, and a heart pops up between them.
// (x, y) = where the heart goes (world pixels). Used at home and in the park (park-together.js).
function petsSayHi(list, x, y) {
  for (const [el, pet] of list) {
    if (pet) playPetFrames(el, pet, petWag(5));   // (the park wags its pets itself: pet = null)
    el.classList.remove("happy");
    void el.offsetWidth;   // restarts the hop
    el.classList.add("happy");
    setTimeout(() => el.classList.remove("happy"), 850);
  }
  const room = document.getElementById("room");
  const heart = document.createElement("span");
  heart.className = "scene-extra pet-meet-heart";
  heart.innerHTML = pixelIcon("heart");
  heart.style.left = worldX(x);
  heart.style.top = worldY(y);
  room.appendChild(heart);
  setTimeout(() => heart.remove(), 1500);
}

// At home, with 2 pets or more: once in a while one walks over to another to say hi
function maybePetsMeetAtHome() {
  if (Math.random() > 0.06) return;
  const idle = state.pets.filter((p) => p.species !== "fish" && !isOnWalk(p))
    .map((pet) => ({ pet, spot: petSpots[pet.id], el: document.querySelector(`.pet[data-pet="${pet.id}"]`) }))
    .filter((o) => o.el && o.spot && !o.spot.bowl && !o.el.classList.contains("walking") && !o.el.classList.contains("happy"));
  if (idle.length < 2) return;
  const a = idle.splice(Math.floor(Math.random() * idle.length), 1)[0];
  const b = idle[Math.floor(Math.random() * idle.length)];
  const area = SCENES.room.wanderArea;
  const side = a.spot.x < b.spot.x ? -1 : 1;   // stay on your side, next to the other one
  a.spot.x = Math.max(area.x1, Math.min(area.x2, b.spot.x + side * 30));
  a.spot.y = b.spot.y + 1;
  a.spot.left = a.spot.x > b.spot.x;           // look at each other
  b.spot.left = b.spot.x > a.spot.x;
  a.el.classList.toggle("left", a.spot.left);
  b.el.classList.toggle("left", b.spot.left);
  a.el.classList.add("walking");
  animatePetWalk(a.el, a.pet);
  placePet(a.el, a.spot);
  setTimeout(() => {
    if (!a.el.isConnected || !b.el.isConnected) return;
    const top = Math.min(a.spot.y - PET_SPRITES[a.pet.species].h * PET_HOME_SCALE, b.spot.y - PET_SPRITES[b.pet.species].h * PET_HOME_SCALE);
    petsSayHi([[a.el, a.pet], [b.el, b.pet]], (a.spot.x + b.spot.x) / 2, top);
  }, 2050);
}

// The walk: legs apart, legs together... for the 2 s the walk takes (style.css)
function animatePetWalk(el, pet) {
  stopPetFrames(el);
  const img = el.querySelector("img");
  let frame = 0;
  const timer = setInterval(() => { img.src = petImage(pet, 1 + (frame++ % 2)); }, 150);
  setTimeout(() => {
    clearInterval(timer);
    img.src = petImage(pet);
    el.classList.remove("walking");
  }, 2000);
}

// What each species does when you pet it
const PET_REACTIONS = {
  dog: "wags its tail",
  cat: "purrs happily",
  fish: "blows a bubble at you",
  parrot: "says \"Ah ah! Hello!\"",
  bird: "sings a little song",
};

// THE interaction (for now): click a pet to pet it
function petClick(event) {
  if (currentScene !== "room" || editingLayout) return;
  const el = event.target.closest(".pet[data-pet]");
  if (!el) return;
  const pet = state.pets.find((p) => p.id === el.dataset.pet);
  if (!pet) return;
  showMessage("You pet " + pet.name + ". " + pet.name + " " + PET_REACTIONS[pet.species] + " 💕");
  noteDaily("pet");    // daily.js
  playSound(PET_SOUNDS[pet.species]);   // sound.js: woof, meow, "ah ah!", bubbles, tweet

  // A little jump, a wag and a heart (style.css animations)
  playPetFrames(el, pet, petWag(4));
  el.classList.remove("happy");
  void el.offsetWidth;   // restarts the animation if you click again quickly
  el.classList.add("happy");
  const heart = document.createElement("span");
  heart.className = "pet-heart";
  heart.innerHTML = pixelIcon("heart");
  el.appendChild(heart);
  setTimeout(() => {
    el.classList.remove("happy");
    heart.remove();
  }, 1200);
}

// ---------------------------------------------------------
// The Pets app (phone.js)
// ---------------------------------------------------------

function drawPetsApp() {
  // "Are you sure?" before a pet leaves for good
  const leaving = state.pets.find((p) => p.id === releasingPetId);
  if (leaving) {
    return `
      <div class="pet-reveal">
        <img class="pet-big ${leaving.species}" src="${petImage(leaving)}" alt="">
        <h3>Put ${escapeHtml(leaving.name)} up for adoption?</h3>
        <p class="warn">⚠️ ${escapeHtml(leaving.name)} will leave <b>for good</b>. You can't get ${escapeHtml(leaving.name)}
          back, and you won't get your gold back either.</p>
        ${firstPetFree(1) ? "" : `<p class="small">🎁 <span>Your next pet will cost ${RULES.pets.againLess * 100}% less:</span> ${pixelIcon("gold")} <s class="old-price">${getPetCost(state.pets.length - 1)}</s> <b>${getPetCost(state.pets.length - 1, true)}</b></p>`}
      </div>
      <div class="friend-buttons">
        <button class="craft-button" data-pet-keep>Keep ${escapeHtml(leaving.name)}</button>
        <button class="craft-button danger" data-pet-release-yes="${leaving.id}">Yes, say goodbye</button>
      </div>`;
  }
  releasingPetId = null;

  if (!state.pets.length) {
    return `
      <p>No pets yet.</p>
      <p class="small">Visit the <b>Adoption Center</b> in the city: pick a pen, and a pet chooses you!</p>
      ${firstPetFree() ? `<p class="small">🎁 Your first pet is <b>free</b>!</p>` : ""}
      <button class="craft-button" data-pet-go>Go to the Adoption Center</button>`;
  }

  const rows = state.pets.map((pet) => {
    const coat = coatOfPet(pet);
    const species = RULES.pets.species[pet.species].name;
    return `
      <div class="pet-row">
        <img class="pet-portrait ${pet.species}" src="${petImage(pet)}" alt="">
        <div class="pet-info">
          <b>${escapeHtml(pet.name)}</b>
          <div class="small">${coat.name} · ${species} ${rarityChip(coat.rarity)}</div>
          ${petTraitsHtml(pet, 34)}
          <div class="small"><span>Adoption day:</span> ${new Date(pet.adoptedAt).toLocaleDateString()}</div>
          <div class="small home-line">${petJobHtml(pet.species, coat.rarity)}</div>
          <div class="small">${bondText(pet)}${isOnWalk(pet) ? " · out on a walk with you" : ""}</div>
          <button class="craft-button small-button" data-pet-release="${pet.id}">Put up for adoption</button>
        </div>
      </div>`;
  }).join("");

  return `
    <p class="small">Your pets live in your room. Click one there to pet it! (${state.pets.length} / ${petSlots()})</p>
    ${state.pets.length < petSlots()
      ? `<button class="craft-button" data-pet-go>Adopt another at the Adoption Center (${petCostHtml()})</button>`
      : `<button class="craft-button" data-pet-go>Visit the Adoption Center</button>
        <p class="small">${nextPetSlotLevel() ? "Another pet slot opens at player level " + nextPetSlotLevel() + " (the next pet costs " + petCost() + " gold: each pet costs more)." : "Your home is full of pets!"}</p>`}
    ${rows}`;
}

function petsClick(event) {
  const release = event.target.closest("[data-pet-release]");
  const yes = event.target.closest("[data-pet-release-yes]");
  if (release && state.pets.some((p) => p.id === release.dataset.petRelease)) {
    releasingPetId = release.dataset.petRelease;
    refreshPhone();
  }
  if (yes) {
    releasePet(yes.dataset.petReleaseYes);   // checks the id again
    releasingPetId = null;
    refreshPhone();
  }
  if (event.target.closest("[data-pet-keep]")) {
    releasingPetId = null;
    refreshPhone();
  }
  if (event.target.closest("[data-pet-go]")) {
    togglePhone();
    enterScene("shelter");
  }
}

// ---------------------------------------------------------
// Setup (main.js calls this once)
// ---------------------------------------------------------

// SECURITY: the save can be edited. Keep only real pets:
// a known species, coat, eye style and color, a name from the list.
function setupPets() {
  const seen = new Set();
  state.pets = state.pets.filter((pet) => {
    if (!pet || typeof pet !== "object" || typeof pet.id !== "string" || seen.has(pet.id)) return false;
    if (!Object.hasOwn(RULES.pets.species, pet.species)) return false;
    if (!getPetCoats(pet.species).some((c) => c.id === pet.coat)) return false;
    if (!RULES.pets.eyes.styles.includes(pet.eyes) || !RULES.pets.eyes.colors.includes(pet.eyeColor)) return false;
    if (!RULES.pets.names.includes(pet.name)) return false;
    if (!Number.isFinite(pet.adoptedAt)) pet.adoptedAt = Date.now();
    if (!Number.isInteger(pet.walks) || pet.walks < 0) pet.walks = 0;
    // A moved fish bowl: two numbers inside the room, or no saved spot (an edited save)
    const b = pet.bowl;
    if (b && !(pet.species === "fish" && Number.isFinite(b.x) && Number.isFinite(b.y) &&
      b.x >= 0 && b.x <= WORLD.width && b.y >= 0 && b.y <= WORLD.height)) delete pet.bowl;
    seen.add(pet.id);
    return true;
  }).slice(0, RULES.pets.max);
  for (const key of ["adoptions", "sinceRare"]) {
    if (!Number.isInteger(state.petLuck[key]) || state.petLuck[key] < 0) state.petLuck[key] = 0;
  }

  const again = Array.isArray(state.petLuck.again) ? state.petLuck.again : [];
  state.petLuck.again = [...new Set(again)].filter((n) => Number.isInteger(n) && n >= 0 && n < RULES.pets.costs.length);

  const room = document.getElementById("room");
  room.addEventListener("click", petClick);
  room.addEventListener("pointerdown", startBowlDrag);   // edit mode: move a fish bowl
  room.addEventListener("pointermove", moveBowlDrag);
  room.addEventListener("pointerup", endBowlDrag);
  room.addEventListener("pointercancel", endBowlDrag);
  document.getElementById("shelter-popup").addEventListener("click", shelterClick);
  document.getElementById("shelter-close").addEventListener("click", closeShelter);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeShelter();
  });
}

// Dev panel cheats
function devAdoptFree(species) {
  const pet = adoptPet(species, true);
  if (pet && currentScene === "room") drawRoom();
  if (pet) showMessage("Dev: adopted " + pet.name + " (" + coatOfPet(pet).name + ").");
}
function devNextIsRare() {
  state.petLuck.sinceRare = RULES.pets.pityAfter - 1;
  saveState();
  showMessage("Dev: the next adoption is guaranteed Rare or better.");
  if (shelterSpecies) drawShelterPopup();
}
function devRemovePets() {
  state.pets = [];
  saveState();
  if (currentScene === "room") drawRoom();
  showMessage("Dev: all pets removed.");
}
