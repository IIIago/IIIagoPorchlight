// =========================================================
// THE ARRIVAL (2026-12-18, the owner's idea): "How did I get here? You just moved in."
// A new player presses Play and sees a tiny movie, about 6 seconds, before Ana says a word:
//   a dark street, Ana already waits at your door -> a car pulls up -> you carry your suitcase to her
//   -> your PORCH LIGHT turns on (the game's name!) -> you wave hello -> you go in together.
// Then the screen fades into your room: Ana stands there with you (drawGuideInRoom) and asks your
// name (tutorial.js, "hello").
//
// It's not a video file: the game draws it with its own pictures (the yard, your character, a car),
// so it loads at once, speaks both languages and always matches the game.
// Short, only once (a player who told Ana their name never sees it), and a Skip button from the start.
//
// How it works: arrivalFrame(t) puts everything where it belongs at second t. It plays inside the
// title screen (title.js), so whatever waits for the title to close waits for this too.
// Positions are world pixels, 640 x 400, like every scene. A phone only shows the middle
// (about x 205 to 435), so everything happens there.
// =========================================================

const ARRIVAL_SECONDS = 6.3;
// When things happen (seconds)
const ARRIVAL = { carStops: 1.8, getOut: 1.9, light: 3.6, doorOpens: 4.8, anaIn: 4.9, meIn: 5.2, doorCloses: 6 };
const ARRIVAL_CAPTIONS = [
  { from: 0.1,  text: "One by one, the lights on this street went out." },
  { from: 1.9,  text: "Today, you're moving in." },
  { from: 3.6,  text: "And a porch light comes back on." },
];

// A new player who didn't meet Ana yet
function arrivalWaiting() {
  return tutorialActive() && state.tutorial.step === "hello" && !state.tutorial.named;
}

// A small brown suitcase
function suitcasePicture() {
  return cachedPicture("suitcase", 14, 13, (p) => {
    p.rect(5, 0, 4, 1, "#5a3a1e"); p.px(4, 1, "#5a3a1e"); p.px(9, 1, "#5a3a1e");   // the handle
    p.rect(1, 2, 12, 10, "#a8683a"); p.rect(1, 2, 12, 2, "#c98b4f"); p.rect(1, 10, 12, 2, "#7a4a24");
    p.rect(3, 2, 1, 10, "#5a3a1e"); p.rect(10, 2, 1, 10, "#5a3a1e");               // the straps
    p.rect(6, 6, 2, 2, "#ffd35a");                                                 // the lock
  });
}

// From a to b between the seconds "from" and "to", slower at the end
function glide(t, from, to, a, b) {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return a + (b - a) * (1 - (1 - k) * (1 - k));
}

// Plays it inside the title screen, then calls done()
function playArrival(screen, done) {
  track("arrival:start");                                  // metrics.js: do people watch it or skip it?
  screen.innerHTML = `<div class="title-scene arrival-scene"></div>
    <p class="arrival-caption" aria-live="polite"></p>
    <button type="button" class="arrival-skip">Skip ▸▸</button>`;
  const scene = screen.querySelector(".title-scene");
  const caption = screen.querySelector(".arrival-caption");

  // The street at night. The picture has lit windows: dark panes cover them until your light goes on.
  const house = { ...myHouseLook(), level: Math.max(4, myHouseLook().level), building: false };   // (level 4 = it has a porch)
  scene.style.background = SKY_TIMES.night.bands[0];
  titleSprite(scene, "title-yard", 0, 0, WORLD.width, WORLD.height, drawYardPicture(house, "sunny", null, currentSeason(), null, "night"));
  const panes = lastPictureLights.map((l) => ({ ...l, mine: l.x > 85 && l.x < 555 }));          // (the others are the neighbors')
  const dark = panes.map((l) => ({ mine: l.mine, el: titleSprite(scene, "arrival-dark", l.x, l.y, l.w, l.h) }));
  const glows = panes.filter((l) => l.mine).map((l) => titleSprite(scene, "title-glow", l.x - l.w * 0.6, l.y - l.h * 0.6, l.w * 2.2, l.h * 2.2));
  glows.push(titleSprite(scene, "title-glow porch", 246, 70, 220, 200));
  dark.push({ mine: true, el: titleSprite(scene, "arrival-dark round", 248, 75, 23, 23) });      // the attic's round window
  const shade = titleSprite(scene, "arrival-shade", 0, -TITLE_SKY, WORLD.width, TITLE_HEIGHT);   // darker before the light

  const door = titleSprite(scene, "arrival-door", 300, 154, 42, 76);                             // the open door: warm light inside
  const ana = titleSprite(scene, "title-me", 0, 0, 32, 48, getCharacterPicture("down", "stand", false, tutorialGuide().look, "healthy"));
  const me = titleSprite(scene, "title-me", 0, 0, 32, 48, getCharacterPicture("down", "stand"));
  const bag = titleSprite(scene, "title-me", 0, 0, 14, 13, suitcasePicture());
  const heart = titleSprite(scene, "title-me", 0, 0, 12, 12, effectPicture("heart"));            // sprites-actions.js
  const beam = titleSprite(scene, "arrival-beam", 0, 0, 90, 34);
  const car = titleSprite(scene, "title-me", 0, 0, 118, 59, carPicture("#3f8f8a"));              // sprites-neighborhood.js

  const put = (el, x, y, visible = true) => { el.style.left = titleX(x); el.style.top = titleY(y); el.style.visibility = visible ? "visible" : "hidden"; };
  const step = (t) => (Math.floor(t * 6) % 2 ? "walkA" : "walkB");
  const between = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));   // 0 -> 1, steady
  const STEP_IN = 0.75;   // seconds to walk through the door
  let said = -1, lit = null;

  // Everything at second t
  function arrivalFrame(t) {
    const carX = glide(t, 0, ARRIVAL.carStops, -60, 206);
    put(car, carX, 326); put(beam, carX + 110, 344);
    // You: out of the car, up the path, hello Ana, then in after her
    const path = between(t, ARRIVAL.getOut, ARRIVAL.light), goIn = between(t, ARRIVAL.meIn, ARRIVAL.meIn + STEP_IN);
    const myX = 292 + 6 * path + 7 * goIn, myY = 300 - 96 * path - 24 * goIn;
    const walking = (path > 0 && path < 1) || goIn > 0;
    const greeting = t >= ARRIVAL.light && t < ARRIVAL.doorOpens;
    me.src = getCharacterPicture("up", walking ? step(t) : "stand");
    if (greeting) me.src = getCharacterPicture("down", "wave:" + (Math.floor(t * 4) % 2));
    me.style.opacity = bag.style.opacity = 1 - between(goIn, 0.7, 1);                            // inside: out of sight
    put(me, myX, myY, path > 0);
    put(bag, myX - 8, myY + 33, path > 0);
    // The light!
    const on = t >= ARRIVAL.light;
    if (on !== lit) {
      lit = on;
      dark.forEach((pane) => { if (pane.mine) pane.el.style.opacity = on ? 0 : 1; });
      shade.style.opacity = on ? 0 : 1;
      glows.forEach((el) => el.classList.toggle("arrival-off", !on));
      if (on) playSound("ding");
    }
    // Ana: at your door from the start, waves when the car stops, goes in first
    const anaIn = between(t, ARRIVAL.anaIn, ARRIVAL.anaIn + STEP_IN);
    const anaWaves = t > ARRIVAL.carStops && t < ARRIVAL.doorOpens;
    ana.src = getCharacterPicture(anaIn > 0 ? "up" : "down", anaIn > 0 ? step(t) : anaWaves ? "wave:" + (Math.floor(t * 4) % 2) : "stand",
      false, tutorialGuide().look, "healthy");
    ana.style.opacity = 1 - between(anaIn, 0.7, 1);
    put(ana, 345 - 40 * anaIn, 196 - 16 * anaIn);
    put(heart, 355, 184 - (t - ARRIVAL.light) * 7, greeting);
    door.style.opacity = t > ARRIVAL.doorOpens && t < ARRIVAL.doorCloses ? 1 : 0;
    // What it says
    const now = ARRIVAL_CAPTIONS.filter((line) => t >= line.from).length - 1;
    if (now !== said && now >= 0) {
      said = now;
      caption.textContent = ARRIVAL_CAPTIONS[now].text;
      caption.style.animation = "none"; void caption.offsetWidth; caption.style.animation = "";   // fades in again
    }
  }

  // "Reduce motion": no movie, just you and Ana under the light for a moment
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now() - (still ? (ARRIVAL_SECONDS - 3) * 1000 : 0);
  let over = false;
  const finish = (how) => {
    if (over) return;
    over = true;
    track("arrival:" + how);
    standInside();
    done();
  };
  const loop = () => {
    if (over) return;
    const t = (performance.now() - start) / 1000;
    arrivalFrame(still ? ARRIVAL.light + 0.5 : t);
    if (t >= ARRIVAL_SECONDS) return finish("end");
    requestAnimationFrame(loop);
  };
  screen.querySelector(".arrival-skip").addEventListener("click", () => finish("skip"));
  playSound("steps");
  loop();
}

// The movie is over: you stand just inside the door, next to Ana, while she talks
function standInside() {
  if (currentScene !== "room") enterScene("room");   // scenes.js
  drawRoom();                                        // room.js: with Ana in it
  Object.assign(character, { ...SCENES.room.entrySpot, target: null });
  setCharacterState("idle");
  placeCharacter();
  waitThen(60, chooseNextActivity);                  // character.js: no wandering off to bed in the first minute
}

// Ana came in with you: she stands in your room until you go out of the door for the first time
// (scenes.js draws her with the room). Just a picture: her words are in the tutorial's box.
const GUIDE_INSIDE_STEPS = ["hello", "welcome", "placeGifts", "door"];
function drawGuideInRoom(roomEl) {
  if (currentRoomId !== "bedroom" || !state.tutorial || !GUIDE_INSIDE_STEPS.includes(state.tutorial.step)) return;
  const el = drawNeighborStanding(roomEl, tutorialGuide().id, 366, 104);   // neighbors.js: by the door
  if (!el) return;
  el.classList.add("guide-inside");
  el.removeAttribute("title");
  el.querySelector(".neighbor-bubble").remove();   // (no "talk" bubble: she's already talking)
}
