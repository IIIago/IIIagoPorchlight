// =========================================================
// SOUND AND MUSIC (fun pass F2, 2026-12-11)
// Every sound is MADE BY CODE with the Web Audio API: no sound
// files to download, nothing copied from other games.
//
// How Web Audio works (the short version):
//   an OSCILLATOR makes a tone (a frequency, in Hz), a GAIN node
//   is a volume knob, a FILTER removes high or low sounds.
//   We connect them like cables: oscillator -> gain -> speakers.
//   Every sound is "scheduled" at an exact time (ctx.currentTime).
//
//   playSound("coin")  -> a short effect (the list is in SOUNDS)
//   the music          -> a calm lo-fi tune that never repeats exactly:
//                         4 chords per phrase + a random little melody
//   the weather        -> rain and wind sounds (louder outside)
//
// Browsers only allow sound after the player clicks or presses a key,
// so everything starts on the first click (startAudio).
// The volumes are a setting of THIS device (its own localStorage key),
// not part of the game save: they never go to the server.
// =========================================================

const SOUND_SETTINGS_KEY = "porchlight-sound";

// Volumes from 0 (off) to 1. Music on by default, like most cozy games.
let soundSettings = { music: 0.5, sounds: 0.7 };

// Everything Web Audio needs, made on the first click (null before that)
let audio = null;   // { ctx, master, musicGain, sfxGain, musicBus, noise, rain, wind, ... }

// ---------------------------------------------------------
// Small helpers
// ---------------------------------------------------------

// A note number (MIDI: 60 = middle C, +1 = a half step) -> frequency in Hz
const noteHz = (note) => 440 * Math.pow(2, (note - 69) / 12);

// How loud the effect playing now is (1 = normal). An animal far away calls softly: playSound("moo", 0.3)
let soundLoud = 1;

// One tone with a quick start and a soft fade (an "envelope").
//   freq   -> Hz       when -> start time      dur -> how long (seconds)
//   type   -> "sine" (soft), "triangle" (a bit brighter), "square" (buzzy)
//   slideTo -> the pitch glides there (a "bloop")
function tone(freq, when, dur, { type = "sine", volume = 0.1, attack = 0.005, slideTo = null, out = audio.sfxGain } = {}) {
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
  // Volumes can't ramp from exactly 0, so we use 0.0001 (silent enough)
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume * soundLoud, when + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain).connect(out);
  osc.start(when);
  osc.stop(when + dur + 0.05);   // then the browser throws it away
}

// A burst of noise (a "shhh"), filtered: low = a thud, high = a rustle
//   filter -> "lowpass", "highpass" or "bandpass"; sweepTo -> the filter moves (a whoosh)
function noiseHit(when, dur, { filter = "lowpass", freq = 1000, sweepTo = null, volume = 0.1, out = audio.sfxGain } = {}) {
  const ctx = audio.ctx;
  const source = ctx.createBufferSource();
  source.buffer = audio.noise;
  const shape = ctx.createBiquadFilter();
  shape.type = filter;
  shape.frequency.setValueAtTime(freq, when);
  if (sweepTo) shape.frequency.exponentialRampToValueAtTime(sweepTo, when + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume * soundLoud, when + Math.min(0.02, dur / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  source.connect(shape).connect(gain).connect(out);
  source.start(when, Math.random() * 1.5);   // a random part of the noise: never the same twice
  source.stop(when + dur + 0.05);
}

// A breath: noise that swells slowly and fades (the snore). freq -> sweepTo: the filter moves
function breath(when, dur, freq, sweepTo, volume) {
  const ctx = audio.ctx;
  const source = ctx.createBufferSource();
  source.buffer = audio.noise;
  const shape = ctx.createBiquadFilter();
  shape.type = "bandpass";
  shape.Q.value = 1.2;
  shape.frequency.setValueAtTime(freq, when);
  shape.frequency.exponentialRampToValueAtTime(sweepTo, when + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume, when + dur * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  source.connect(shape).connect(gain).connect(audio.sfxGain);
  source.start(when, Math.random() * 1.5);
  source.stop(when + dur + 0.05);
}

// An animal's throat: a buzzy tone through a soft filter. pitch and mouth are lists of Hz, spread
// evenly over the time: the voice goes up and down, the mouth opens (high) and closes (low).
function voice(when, dur, pitch, mouth, volume) {
  const ctx = audio.ctx, osc = ctx.createOscillator(), shape = ctx.createBiquadFilter(), gain = ctx.createGain();
  osc.type = "sawtooth";
  shape.type = "lowpass";
  shape.Q.value = 3;
  for (const [knob, list] of [[osc.frequency, pitch], [shape.frequency, mouth]]) {
    knob.setValueAtTime(list[0], when);
    list.slice(1).forEach((hz, i) => knob.linearRampToValueAtTime(hz, when + dur * (i + 1) / (list.length - 1)));
  }
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume * soundLoud, when + Math.min(0.12, dur * 0.25));
  gain.gain.setValueAtTime(volume * soundLoud, when + dur * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(shape).connect(gain).connect(audio.sfxGain);
  osc.start(when);
  osc.stop(when + dur + 0.05);
}

// Notes one after the other: arpeggio([72, 76, 79], when, 0.08)
function arpeggio(notes, when, gap, options) {
  notes.forEach((note, i) => tone(noteHz(note), when + i * gap, options.dur || 0.3, options));
}

// ---------------------------------------------------------
// The sound effects
// ---------------------------------------------------------
// Each one gets "t" = when to play it. Short, soft and never harsh:
// you'll hear them hundreds of times.
const SOUNDS = {
  click:   (t) => tone(1400, t, 0.035, { type: "triangle", volume: 0.035, slideTo: 900 }),
  open:    (t) => { tone(660, t, 0.09, { volume: 0.08 }); tone(990, t + 0.06, 0.12, { volume: 0.07 }); },
  close:   (t) => { tone(880, t, 0.08, { volume: 0.07 }); tone(587, t + 0.05, 0.1, { volume: 0.06 }); },
  coin:    (t) => { tone(1568, t, 0.08, { type: "triangle", volume: 0.06 }); tone(2093, t + 0.07, 0.35, { volume: 0.08 }); },
  spend:   (t) => tone(523, t, 0.12, { type: "triangle", volume: 0.06, slideTo: 392 }),
  pop:     (t) => tone(700, t, 0.09, { volume: 0.08, slideTo: 1150 }),
  ding:    (t) => { tone(1318, t, 0.7, { volume: 0.07 }); tone(2636, t, 0.4, { volume: 0.015 }); },
  good:    (t) => { tone(784, t, 0.1, { type: "triangle", volume: 0.08 }); tone(1047, t + 0.06, 0.18, { volume: 0.07 }); },
  perfect: (t) => { arpeggio([84, 88, 91], t, 0.05, { type: "triangle", volume: 0.07, dur: 0.3 }); tone(noteHz(96), t + 0.15, 0.5, { volume: 0.03 }); },
  locked:  (t) => tone(247, t, 0.16, { type: "triangle", volume: 0.09, slideTo: 196 }),
  boom:    (t) => { noiseHit(t, 0.28, { freq: 500, volume: 0.22 }); tone(130, t, 0.3, { volume: 0.2, slideTo: 45 }); tone(noteHz(88), t + 0.12, 0.3, { type: "triangle", volume: 0.04 }); },   // a glowing tile (minigame-games.js)
  knock:   (t) => { noiseHit(t, 0.05, { freq: 1800, volume: 0.18 }); tone(160, t, 0.08, { volume: 0.15, slideTo: 90 }); },
  rustle:  (t) => { noiseHit(t, 0.16, { filter: "highpass", freq: 2500, volume: 0.06 }); noiseHit(t + 0.07, 0.14, { filter: "highpass", freq: 3200, volume: 0.04 }); },
  whoosh:  (t) => noiseHit(t, 0.5, { filter: "bandpass", freq: 350, sweepTo: 2200, volume: 0.12 }),
  // A happy little "ta-da" (a trip or a craft is done)
  reward:  (t) => arpeggio([72, 76, 79, 84], t, 0.09, { type: "triangle", volume: 0.07, dur: 0.45 }),
  // Level up: a bigger ta-da that rings out
  levelup: (t) => {
    arpeggio([67, 72, 76, 79], t, 0.1, { type: "triangle", volume: 0.07, dur: 0.4 });
    [72, 76, 79, 84].forEach((note) => tone(noteHz(note), t + 0.45, 1.4, { volume: 0.05, attack: 0.03 }));
    arpeggio([88, 91, 96], t + 0.5, 0.07, { volume: 0.025, dur: 0.5 });
  },
  // The tutorial neighbor "talks": 3 soft random blips
  blip:    (t) => [0, 1, 2].forEach((i) => tone(noteHz([74, 76, 79, 81, 84][Math.floor(Math.random() * 5)]), t + i * 0.07, 0.06, { volume: 0.04 })),

  // ---------- PETS (2026-12-12): click a pet ----------
  // Woof woof: a low buzzy drop + a puff of noise, twice
  bark:    (t) => [0, 0.22].forEach((d) => {
    tone(420, t + d, 0.13, { type: "square", volume: 0.045, slideTo: 210 });
    noiseHit(t + d, 0.08, { filter: "bandpass", freq: 700, volume: 0.06 });
  }),
  // Meow: up, then down ("mi-aaow")
  meow:    (t) => { tone(620, t, 0.18, { type: "triangle", volume: 0.06, slideTo: 980 }); tone(980, t + 0.17, 0.35, { type: "triangle", volume: 0.06, slideTo: 520 }); },
  // The parrot: "ah ah!" (two short scratchy calls)
  squawk:  (t) => [0, 0.2].forEach((d) => { tone(1150, t + d, 0.12, { type: "sawtooth", volume: 0.035, slideTo: 820 }); noiseHit(t + d, 0.1, { filter: "highpass", freq: 2500, volume: 0.03 }); }),
  // Fish: little bubbles going up (higher and higher)
  bubbles: (t) => [0, 0.1, 0.17, 0.3].forEach((d, i) => tone(500 + i * 180 + Math.random() * 80, t + d, 0.07, { volume: 0.06, slideTo: 1100 + i * 200 })),
  // Little bird: three quick chirps
  tweet:   (t) => [0, 0.11, 0.2].forEach((d) => tone(2900 + Math.random() * 400, t + d, 0.06, { volume: 0.04, slideTo: 3900 })),

  // ---------- THE BACK GARDEN (2026-12-20): each animal's own voice, a bit different every time ----------
  // "Bok, bok, bok... b'gaak!"
  cluck:   (t) => { const k = 0.92 + Math.random() * 0.16; [0, 0.17, 0.32].forEach((d) => voice(t + d, 0.09, [430 * k, 520 * k, 340 * k], [900, 1700, 700], 0.05)); if (Math.random() < 0.6) voice(t + 0.52, 0.3, [480 * k, 760 * k, 560 * k], [1000, 2400, 1100], 0.05); },
  peep:    (t) => [0, 0.16, 0.36].forEach((d) => tone(3300 + Math.random() * 300, t + d, 0.08, { volume: 0.025, slideTo: 2500 })),
  // "Mmmoooo": a closed mouth that opens slowly
  moo:     (t) => { const k = 0.94 + Math.random() * 0.12; voice(t, 1.35, [118 * k, 150 * k, 146 * k, 104 * k], [260, 620, 760, 300], 0.09); },
  // "Oink oink": two short snorts with air in them
  oink:    (t) => [0, 0.24].forEach((d) => { voice(t + d, 0.15, [170, 265, 190], [600, 1300, 600], 0.055); noiseHit(t + d, 0.13, { filter: "bandpass", freq: 900, sweepTo: 1500, volume: 0.05 }); }),
  quack:   (t) => [0, 0.2, 0.37].forEach((d, i) => voice(t + d, 0.14, [430 - i * 25, 380 - i * 25, 300 - i * 20], [1100, 2100, 900], 0.05)),
  caw:     (t) => [0, 0.36].forEach((d) => { voice(t + d, 0.26, [560, 520, 430], [1400, 2300, 1100], 0.035); noiseHit(t + d, 0.2, { filter: "bandpass", freq: 1800, volume: 0.03 }); }),

  // ---------- FURNITURE (2026-12-12): when the character uses it ----------
  sizzle:  (t) => { noiseHit(t, 1.4, { filter: "highpass", freq: 4000, volume: 0.05 }); noiseHit(t + 0.3, 0.9, { filter: "highpass", freq: 6000, volume: 0.035 }); },
  arcade:  (t) => { arpeggio([76, 79, 84, 88], t, 0.06, { type: "square", volume: 0.025, dur: 0.07 }); tone(noteHz(64), t + 0.3, 0.25, { type: "square", volume: 0.02, slideTo: noteHz(52) }); },
  tvOn:    (t) => { noiseHit(t, 0.25, { filter: "highpass", freq: 3000, volume: 0.035 }); tone(noteHz(79), t + 0.25, 0.15, { volume: 0.04 }); },
  // Piano and guitar play something different every time (notes that always sound nice together)
  piano:   (t) => { for (let i = 0; i < 5; i++) tone(noteHz(pickRandom([72, 74, 76, 79, 81, 84])), t + i * 0.2, 0.6, { type: "triangle", volume: 0.05, attack: 0.01 }); },
  guitar:  (t) => pickRandom(GUITAR_CHORDS).forEach((n, i) => tone(noteHz(n), t + i * 0.03, 0.9, { type: "triangle", volume: 0.04, attack: 0.003 })),
  record:  (t) => { for (let i = 0; i < 6; i++) noiseHit(t + Math.random() * 0.6, 0.02, { filter: "highpass", freq: 5000, volume: 0.04 }); arpeggio([67, 71, 74, 79], t + 0.4, 0.18, { type: "triangle", volume: 0.035, dur: 0.4 }); },
  water:   (t) => noiseHit(t, 1.2, { filter: "bandpass", freq: 2400, sweepTo: 1600, volume: 0.04 }),
  sip:     (t) => noiseHit(t, 0.35, { filter: "bandpass", freq: 900, sweepTo: 600, volume: 0.05 }),
  fridge:  (t) => { tone(110, t, 0.6, { volume: 0.04 }); tone(2200, t + 0.4, 0.15, { type: "triangle", volume: 0.03 }); tone(2600, t + 0.5, 0.15, { type: "triangle", volume: 0.025 }); },
  thud:    (t) => { tone(140, t, 0.15, { volume: 0.12, slideTo: 70 }); noiseHit(t, 0.06, { freq: 400, volume: 0.08 }); },
  clank:   (t) => { tone(1800, t, 0.25, { type: "triangle", volume: 0.03 }); tone(2700, t, 0.2, { type: "triangle", volume: 0.02 }); noiseHit(t, 0.05, { filter: "highpass", freq: 3000, volume: 0.05 }); },
  typing:  (t) => { for (let i = 0; i < 7; i++) noiseHit(t + i * 0.08 + Math.random() * 0.03, 0.025, { filter: "highpass", freq: 3500, volume: 0.05 }); },
  page:    (t) => noiseHit(t, 0.25, { filter: "highpass", freq: 2500, sweepTo: 5000, volume: 0.04 }),
  swish:   (t) => noiseHit(t, 0.3, { filter: "bandpass", freq: 1500, sweepTo: 3500, volume: 0.04 }),
  poof:    (t) => noiseHit(t, 0.35, { freq: 500, sweepTo: 200, volume: 0.08 }),
  chime:   (t) => [84, 88].forEach((n, i) => tone(noteHz(n), t + i * 0.15, 1.2, { volume: 0.03, attack: 0.01 })),
  yawn:    (t) => tone(300, t, 0.8, { type: "triangle", volume: 0.03, slideTo: 180, attack: 0.15 }),
  mail:    (t) => { tone(1300, t, 0.12, { type: "triangle", volume: 0.04 }); noiseHit(t + 0.1, 0.2, { filter: "highpass", freq: 3000, volume: 0.03 }); },
  // More furniture sounds (2026-12-12)
  drums:   (t) => {
    for (const d of [0, 0.4]) tone(120, t + d, 0.15, { volume: 0.12, slideTo: 50 });                      // kick
    for (const d of [0.2, 0.6]) noiseHit(t + d, 0.1, { filter: "highpass", freq: 1800, volume: 0.07 });   // snare
    for (let i = 0; i < 8; i++) noiseHit(t + i * 0.1, 0.02, { filter: "highpass", freq: 7000, volume: 0.02 });   // hi-hat
  },
  steps:   (t) => [0, 0.28, 0.56, 0.84].forEach((d) => tone(95, t + d, 0.06, { volume: 0.05, slideTo: 60 })),
  whirr:   (t) => { tone(180, t, 1.6, { type: "triangle", volume: 0.02, slideTo: 210, attack: 0.3 }); noiseHit(t, 1.4, { filter: "bandpass", freq: 600, volume: 0.015 }); },
  // A soft snore (asleep in bed at night, character.js): a slow breath in, a low "hmmm" out
  snore:   (t) => { breath(t, 1.1, 420, 680, 0.035); breath(t + 1.3, 1.2, 300, 200, 0.03); tone(95, t + 1.3, 1.1, { volume: 0.022, attack: 0.35, slideTo: 80 }); },
  crackle: (t) => { for (let i = 0; i < 8; i++) noiseHit(t + Math.random() * 1.5, 0.02, { filter: "highpass", freq: 2000 + Math.random() * 3000, volume: 0.04 }); },
  munch:   (t) => [0, 0.25, 0.5].forEach((d) => noiseHit(t + d, 0.08, { filter: "bandpass", freq: 600, volume: 0.06 })),
  clack:   (t) => { tone(2000, t, 0.04, { type: "triangle", volume: 0.05 }); noiseHit(t, 0.03, { filter: "highpass", freq: 2500, volume: 0.05 }); },
  disco:   (t) => {
    [45, 57, 45, 57, 48, 60, 48, 60].forEach((n, i) => tone(noteHz(n), t + i * 0.15, 0.12, { type: "square", volume: 0.018 }));   // bass
    for (const d of [0.3, 0.9]) [64, 67, 71].forEach((n) => tone(noteHz(n), t + d, 0.15, { type: "triangle", volume: 0.025 }));  // chords
  },
  typewriter: (t) => { SOUNDS.typing(t); tone(2093, t + 0.7, 0.4, { volume: 0.04 }); },   // ...ding!
  jingle:  (t) => { arpeggio([88, 91, 96, 91], t, 0.12, { type: "triangle", volume: 0.035, dur: 0.3 }); for (let i = 0; i < 4; i++) noiseHit(t + i * 0.12, 0.05, { filter: "highpass", freq: 8000, volume: 0.025 }); },
  cuckoo:  (t) => [0, 0.6].forEach((d) => { tone(noteHz(79), t + d, 0.22, { volume: 0.06 }); tone(noteHz(75), t + d + 0.25, 0.3, { volume: 0.06 }); }),
  coins:   (t) => [0, 0.06, 0.13].forEach((d) => tone(2400 + Math.random() * 600, t + d, 0.1, { type: "triangle", volume: 0.035 })),
};

// Which sound each furniture action makes (character.js plays it when the action starts).
// An action that's missing here is quiet.
const ACTION_SOUNDS = {
  watchTV: "tvOn", playArcade: "arcade", playPiano: "piano", playGuitar: "guitar", playMusic: "record",
  grillFood: "sizzle", waterPlants: "water", drinkCoffee: "sip", grabSnack: "fridge", kickBall: "thud",
  liftWeights: "clank", useComputer: "typing", browseBooks: "page", readOnChair: "page", readInBed: "yawn",
  paint: "swish", changeClothes: "rustle", sitOnSofa: "poof", sitOnBeanbag: "poof", doYoga: "chime",
  feedFish: "bubbles", watchBirds: "tweet", petDog: "bark", checkMail: "mail", useLamp: "click", sitUnderTree: "rustle",
  // More furniture actions (2026-12-12)
  playDrums: "drums", runTreadmill: "steps", punchBag: "thud", makePottery: "whirr", warmUp: "crackle",
  eatMeal: "munch", playChess: "clack", dance: "disco", stargaze: "chime", spinGlobe: "swish",
  typeLetter: "typewriter", petCat: "meow", playWithToys: "pop", decorateTree: "jingle", shakeGift: "rustle",
  shakeGlobe: "chime", hugPlush: "poof", lookAtPhotos: "chime", listenClock: "cuckoo",
};

// Sounds that go ON while you do it (character.js plays them again): [sound, every ms].
// The guitar keeps strumming, the fire keeps crackling... only short, soft sounds here.
const ACTION_REPEAT = {
  playGuitar: ["guitar", 2600], playPiano: ["piano", 2400], playDrums: ["drums", 1700],
  playMusic: ["disco", 3300], dance: ["disco", 3300], useComputer: ["typing", 3000], typeLetter: ["typing", 2600],
  runTreadmill: ["steps", 1100], punchBag: ["thud", 1200], warmUp: ["crackle", 2200], grillFood: ["sizzle", 2600],
  playArcade: ["arcade", 2600], makePottery: ["whirr", 2500], eatMeal: ["munch", 1800], playChess: ["clack", 2700],
};

// The guitar's chords: G, Am, F, Em (they all fit the music's key)
const GUITAR_CHORDS = [[55, 59, 62, 67, 71], [57, 60, 64, 69, 72], [53, 57, 60, 65, 69], [52, 55, 59, 64, 67]];

// Which sound each pet makes when you pet it (pets.js)
const PET_SOUNDS = { dog: "bark", cat: "meow", parrot: "squawk", fish: "bubbles", bird: "tweet" };

// A furniture action's sound. Only when you can SEE it (the scene where the character is).
function playActionSound(action) {
  if (ACTION_SOUNDS[action]) playSound(ACTION_SOUNDS[action]);
}

// A neighbor "talking": 3 soft blips around their note, at their speed (neighbors.js)
function playBlips(note, gap) {
  if (!audio || !soundSettings.sounds) return;
  const t = audio.ctx.currentTime + 0.01;
  for (let i = 0; i < 3; i++) tone(noteHz(note + [0, 2, 4, 7, -3][Math.floor(Math.random() * 5)]), t + i * gap, gap * 0.9, { volume: 0.045 });
}

// Plays one effect now. Quietly does nothing before the first click,
// when sounds are off, or if the browser has no Web Audio.
const lastPlayed = {};
function playSound(name, loud = 1) {
  if (!audio || !soundSettings.sounds || !SOUNDS[name]) return;
  const now = audio.ctx.currentTime;
  // The same sound twice in a row (e.g. 5 materials at once): play it once
  if (now - (lastPlayed[name] || -1) < 0.08) return;
  // A small "ding" right after a big ta-da is just noise: skip it
  const big = Math.max(lastPlayed.reward || -9, lastPlayed.levelup || -9);
  if ((name === "ding" || name === "pop" || name === "coin") && now - big < 0.6) return;
  lastPlayed[name] = now;
  soundLoud = loud;
  SOUNDS[name](now + 0.01);
  soundLoud = 1;
}

// ---------------------------------------------------------
// The music: a calm lo-fi tune made while you play
// ---------------------------------------------------------
// Two chord phrases (4 bars each, in F major). Each chord = notes (MIDI).
const MUSIC_PHRASES = [
  [[53, 57, 60, 64], [50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 57]],   // Fmaj7 Dm7 Bbmaj7 C6
  [[46, 50, 53, 57], [45, 48, 52, 55], [43, 46, 50, 53], [48, 52, 55, 57]],   // Bbmaj7 Am7 Gm7 C6
];
const MELODY_NOTES = [65, 67, 69, 72, 74, 77, 79, 81];   // F major pentatonic: always sounds nice
const MUSIC_BPM = 72;
const BAR_SECONDS = (60 / MUSIC_BPM) * 4;

let music = { bar: 0, nextBarAt: 0, melodyStep: 3 };

// A soft electric-piano note: a sine plus a quieter one an octave up
function pianoNote(note, when, dur, volume) {
  tone(noteHz(note), when, dur, { volume, attack: 0.015, out: audio.musicBus });
  tone(noteHz(note) * 2, when, dur * 0.5, { volume: volume * 0.25, attack: 0.01, out: audio.musicBus });
}

// Writes one bar of music, starting at "when"
function scheduleBar(bar, when) {
  const beat = 60 / MUSIC_BPM;
  const phrase = MUSIC_PHRASES[Math.floor(bar / 4) % MUSIC_PHRASES.length];
  const chord = phrase[bar % 4];

  // The chord, gently "rolled" (one note after the other), on beats 1 and 3
  chord.forEach((note, i) => {
    pianoNote(note + 12, when + i * 0.03, beat * 2.2, 0.035);
    pianoNote(note + 12, when + beat * 2 + i * 0.03, beat * 1.8, 0.022);
  });
  // The bass: the chord's root, low
  tone(noteHz(chord[0] - 12), when, beat * 1.8, { type: "triangle", volume: 0.09, attack: 0.02, out: audio.musicBus });
  tone(noteHz(chord[0] - 12 + 7), when + beat * 2, beat * 1.5, { type: "triangle", volume: 0.06, attack: 0.02, out: audio.musicBus });
  // At night the music is a lullaby: no drums, and a melody with fewer notes
  const night = skyTime() === "night";
  // Soft drums: a low "thump" on 1 and 3, a tiny shaker on the off-beats
  if (!night) {
    for (const b of [0, 2]) tone(110, when + b * beat, 0.2, { volume: 0.08, slideTo: 45, out: audio.musicBus });
    for (let e = 1; e < 8; e += 2) noiseHit(when + e * beat / 2, 0.03, { filter: "highpass", freq: 7000, volume: 0.012, out: audio.musicBus });
  }

  // The melody: a random walk on the pentatonic notes, in eighth notes.
  // Every 4th bar rests, so the music "breathes".
  if (bar % 4 === 3) return;
  for (let e = 0; e < 8; e++) {
    const onBeat = e % 2 === 0;
    if (Math.random() > (onBeat ? (night ? 0.35 : 0.55) : (night ? 0.1 : 0.25))) continue;
    music.melodyStep = Math.max(0, Math.min(MELODY_NOTES.length - 1, music.melodyStep + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
    const note = MELODY_NOTES[music.melodyStep];
    tone(noteHz(note), when + e * beat / 2, 0.9, { volume: 0.045, attack: 0.008, out: audio.musicBus });          // a soft bell
    tone(noteHz(note) * 3, when + e * beat / 2, 0.3, { volume: 0.006, attack: 0.005, out: audio.musicBus });      // its shine
  }
}

// Called often: writes the next bars a little AHEAD of time, so the music
// never stutters (a timer in JavaScript isn't exact, the audio clock is).
function scheduleMusic() {
  if (!audio || !soundSettings.music || audio.ctx.state !== "running") return;
  const now = audio.ctx.currentTime;
  if (music.nextBarAt < now) music.nextBarAt = now + 0.1;   // we fell behind (tab was hidden): start fresh
  while (music.nextBarAt < now + 1.5) {
    scheduleBar(music.bar, music.nextBarAt);
    music.nextBarAt += BAR_SECONDS;
    music.bar++;
  }
}

// ---------------------------------------------------------
// The weather: rain and wind (main.js calls soundTick every second)
// ---------------------------------------------------------
function soundTick() {
  if (!audio) return;
  const weather = weatherLook();                          // seasons.js: snow is quiet
  const outside = !!SCENES[currentScene].outdoor;         // scenes.js: inside, it's quieter
  const level = soundSettings.sounds ? (outside ? 1 : 0.4) : 0;
  const now = audio.ctx.currentTime;
  audio.rain.volume.gain.setTargetAtTime(weather === "rainy" ? 0.12 * level : 0, now, 1.5);   // fade over ~1.5 s
  // The wind: strong on windy days; on other dry days a very soft breeze outside (art pass,
  // the owner's wish: you hear the air moving in the trees). Indoors you barely hear it.
  const wind = weather === "windy" ? 0.10 : weather === "rainy" ? 0 : outside ? 0.022 : 0.006;
  audio.wind.volume.gain.setTargetAtTime(wind * level, now, 1.5);

  // At night the music gets warmer and darker: its filter lets fewer high notes through
  const time = skyTime();                                  // game-clock.js: dawn, day, dusk, night
  audio.musicBus.frequency.setTargetAtTime(time === "night" ? 1300 : time === "day" ? 2400 : 1800, now, 3);

  natureTick(time, weather, level);
  fireTick();
}

// A fireplace or a fire pit in the scene: soft little crackles now and then (cozy pass)
function fireTick() {
  if (!soundSettings.sounds || Math.random() > 0.45) return;
  if (!sceneObjects().some((item) => item.type === "fireplace" || item.type === "firePit")) return;   // scenes.js
  const t = audio.ctx.currentTime + Math.random() * 0.6;
  for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
    noiseHit(t + Math.random() * 0.9, 0.015, { filter: "highpass", freq: 2200 + Math.random() * 2500, volume: 0.02 });
  }
  if (Math.random() < 0.25) noiseHit(t, 0.5, { filter: "lowpass", freq: 500, volume: 0.012 });   // a soft "fff" of the flames
}

// ---------------------------------------------------------
// Nature: birds by day, crickets and an owl at night.
// They make the quiet moments feel alive (cozy games are never truly silent).
// ---------------------------------------------------------
// [sound, chance per second] for each time of day
const NATURE_SOUNDS = {
  dawn:  [["birdsong", 0.35]],
  day:   [["birdsong", 0.15]],
  dusk:  [["crickets", 0.3], ["birdsong", 0.05]],
  night: [["crickets", 0.4], ["owl", 0.02]],
};

// soundTick calls this every second. "level" is already 0 when sounds are off,
// and quieter indoors (you hear nature through the window).
function natureTick(time, weather, level) {
  if (!level || weather === "rainy" || weather === "snowy") return;   // rain covers it, snow is silent
  for (const [name, chance] of NATURE_SOUNDS[time]) {
    // No crickets in winter (seasons.js): a porch wind chime now and then instead
    const winter = name === "crickets" && currentSeason() === "winter";
    if (Math.random() < (winter ? chance / 4 : chance)) NATURE[winter ? "chimes" : name](audio.ctx.currentTime + Math.random() * 0.8, level);
  }
}

// Each one takes a start time and a volume level (1 outside, 0.4 inside)
const NATURE = {
  // A little 3-6 note song, high and soft, each note sliding like a whistle
  birdsong: (t, level) => {
    let hz = 2600 + Math.random() * 900;
    for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) {
      const next = hz * (0.85 + Math.random() * 0.35);
      tone(hz, t + i * 0.11, 0.09, { volume: 0.018 * level, slideTo: next });
      hz = next;
    }
  },
  // Crickets: fast tiny pulses at one high pitch, twice
  crickets: (t, level) => {
    const hz = 4200 + Math.random() * 500;
    for (const d of [0, 0.5]) for (let i = 0; i < 4; i++) tone(hz, t + d + i * 0.045, 0.03, { volume: 0.008 * level });
  },
  // A wind chime on a porch: 3-4 bell notes from a calm scale, slow and gentle
  chimes: (t, level) => {
    for (let i = 0; i < 3 + Math.floor(Math.random() * 2); i++) {
      tone(noteHz(pickRandom([84, 86, 89, 91, 93, 96])), t + i * (0.25 + Math.random() * 0.3), 2.2, { volume: 0.012 * level, attack: 0.005 });
    }
  },
  // An owl far away: "hoo... hoo-hoo", low and gentle
  owl: (t, level) => [0, 0.55, 0.8].forEach((d) => tone(420, t + d, 0.3, { volume: 0.025 * level, attack: 0.08, slideTo: 380 })),
};

// A looping "shhh" through a filter, with its own volume knob (starts silent)
function makeAmbience(filterType, freq) {
  const ctx = audio.ctx;
  const source = ctx.createBufferSource();
  source.buffer = audio.noise;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  const volume = ctx.createGain();
  volume.gain.value = 0;
  source.connect(filter).connect(volume).connect(audio.master);
  source.start();
  return { volume, filter };
}

// ---------------------------------------------------------
// Starting (on the first click) and the volume settings
// ---------------------------------------------------------
function startAudio() {
  if (audio) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;   // a very old browser: the game works, silently
  const ctx = new AudioContext();
  audio = { ctx };
  audio.master = ctx.createGain();
  audio.master.connect(ctx.destination);
  audio.sfxGain = ctx.createGain();
  audio.sfxGain.connect(audio.master);
  // Music: everything goes through a soft filter (warm, "lo-fi") and an echo
  audio.musicGain = ctx.createGain();
  audio.musicGain.gain.value = 0;
  audio.musicGain.connect(audio.master);
  audio.musicBus = ctx.createBiquadFilter();
  audio.musicBus.type = "lowpass";
  audio.musicBus.frequency.value = 2400;
  audio.musicBus.connect(audio.musicGain);
  const echo = ctx.createDelay();
  echo.delayTime.value = 0.42;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.28;   // each echo is quieter than the last
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  audio.musicBus.connect(echo).connect(feedback).connect(echo);
  echo.connect(wet).connect(audio.musicGain);

  // 2 seconds of random noise, reused by every "shhh" sound
  audio.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = audio.noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  audio.rain = makeAmbience("lowpass", 1100);
  audio.wind = makeAmbience("bandpass", 500);
  // The wind goes up and down: a very slow oscillator moves its filter
  const gust = ctx.createOscillator();
  const gustDepth = ctx.createGain();
  gust.frequency.value = 0.12;
  gustDepth.gain.value = 250;
  gust.connect(gustDepth).connect(audio.wind.filter.frequency);
  gust.start();

  applySoundSettings();
  music.nextBarAt = ctx.currentTime + 0.3;
  setInterval(scheduleMusic, 250);
  scheduleMusic();
  soundTick();
}

// Sets the volume knobs from soundSettings (music fades in and out)
function applySoundSettings() {
  if (!audio) return;
  const now = audio.ctx.currentTime;
  audio.musicGain.gain.setTargetAtTime(soundSettings.music * 0.6, now, 0.5);
  audio.sfxGain.gain.setTargetAtTime(soundSettings.sounds, now, 0.05);
  scheduleMusic();
  soundTick();
}

// The settings panel (the speaker button in the HUD)
function drawSoundPanel() {
  const slider = (id, label, icon) => `
    <label class="sound-row">${icon} ${label}
      <input type="range" min="0" max="100" step="5" data-sound="${id}" value="${Math.round(soundSettings[id] * 100)}" aria-label="${label} volume">
    </label>`;
  document.getElementById("sound-panel").innerHTML = `
    <div class="popup-top"><b class="popup-title">${pixelIcon("sound")} Sound</b></div>
    ${slider("music", "Music", "🎵")}
    ${slider("sounds", "Sounds", "🔔")}
    <p class="small">Sounds include the rain and the wind. Slide to 0 to turn off.</p>`;
}

function updateSoundButton() {
  const off = !soundSettings.music && !soundSettings.sounds;
  document.getElementById("sound-button").innerHTML = pixelIcon(off ? "mute" : "sound");
}

function saveSoundSettings() {
  localStorage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(soundSettings));
}

// SECURITY: the setting is read from localStorage (anyone can edit it): keep only numbers 0..1
function loadSoundSettings() {
  try {
    moveOldKey("iiiago-first-game-sound", SOUND_SETTINGS_KEY);   // the old name (state.js)
    const saved = JSON.parse(localStorage.getItem(SOUND_SETTINGS_KEY)) || {};
    for (const key of ["music", "sounds"]) {
      const value = Number(saved[key]);
      if (Number.isFinite(value)) soundSettings[key] = Math.min(1, Math.max(0, value));
    }
  } catch (error) { /* a broken setting: keep the defaults */ }
}

// Setup (main.js calls this once)
function setupSound() {
  loadSoundSettings();
  updateSoundButton();
  // The first click or key press starts the audio (a browser rule)
  const start = () => { startAudio(); window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); };
  window.addEventListener("pointerdown", start);
  window.addEventListener("keydown", start);

  // A soft click for every button (other sounds are played where things happen)
  document.addEventListener("click", (event) => {
    if (event.target.closest("button, .hotspot, .furniture")) playSound("click");
  }, true);

  // A hidden tab is silent (and doesn't use the computer for nothing)
  document.addEventListener("visibilitychange", () => {
    if (!audio) return;
    if (document.hidden) audio.ctx.suspend();
    else audio.ctx.resume();
  });

  // The speaker button opens the volume panel
  const panel = document.getElementById("sound-panel");
  document.getElementById("sound-button").addEventListener("click", (event) => {
    event.stopPropagation();
    panel.hidden = !panel.hidden;
    if (!panel.hidden) drawSoundPanel();
  });
  panel.addEventListener("input", (event) => {
    const id = event.target.dataset.sound;
    if (id !== "music" && id !== "sounds") return;
    soundSettings[id] = Number(event.target.value) / 100;
    saveSoundSettings();
    applySoundSettings();
    updateSoundButton();
  });
  panel.addEventListener("change", () => playSound("pop"));   // hear the new volume
  document.addEventListener("click", (event) => {
    if (!panel.hidden && !panel.contains(event.target)) panel.hidden = true;
  });
}

// The hammer: a "knock" each time it hits the nail. The swing (style.css)
// lasts 0.6 s and hits at 60%, so 0.36 s after each swing starts.
function setupHammerSound(hammer) {
  const hit = () => setTimeout(() => {
    if (hammer.offsetParent !== null && SCENES[currentScene] && currentScene === "room") playSound("knock");
  }, 360);
  hammer.addEventListener("animationstart", hit);
  hammer.addEventListener("animationiteration", hit);
}
