// =========================================================
// ANA, YOUR GUIDE IN MESSAGES (new-player notes, 2026-12-12)
// Message Ana (tutorial.js: your next-door neighbor) any question about
// the game and she answers right away, in her cozy way, often with a
// button that opens the right menu.
//
// For now her "brain" is SCRIPTED (decided 2026-12-12): she looks for
// keywords in your message and picks the best answer from ANA_FAQ.
// Free, instant and safe. Later, with the server, she can be a real AI,
// limited to the game. SECURITY: an AI needs an API key, and a key can
// NEVER be in the browser (anyone could copy it and spend your money).
//
// Her limits (on purpose):
//   - she only talks about the GAME: menus, features, how things work
//   - she knows nothing about code, and never tells anything about other
//     players (where they live, what they have...): only generic answers
//   - she always answers, always kindly
// =========================================================

// Buttons Ana can add under a message: key -> { label, go }.
// SECURITY: messages are saved, so a save could hold any "open" key.
// Only these keys are ever shown or run (setupMessages checks them).
const ANA_LINKS = {
  busStop:    { label: "🚌 Go to the bus stop", go: () => { closePhoneIfOpen(); openOutside(); } },
  craft:      { label: "🔨 Open Craft",       go: () => openAppTab("craft", "room") },
  kitchen:    { label: "🍳 Open the Kitchen", go: () => openAppTab("craft", "kitchen") },
  study:      { label: "💻 Open Study",       go: () => { closePhoneIfOpen(); openComputer("study"); } },
  work:       { label: "💻 Open Work",        go: () => { closePhoneIfOpen(); openComputer("work"); } },
  myhome:     { label: "🏠 Open My Home",     go: () => openApp("myhome") },
  sets:       { label: "🏠 Open Sets",        go: () => { openApp("myhome"); appSection = "Sets"; refreshPhone(); } },
  house:      { label: "🏡 Open House",       go: () => { openApp("myhome"); appSection = "House"; refreshPhone(); } },
  quests:     { label: "📋 Open the Board",   go: () => openAppTab("quests", "board") },
  pets:       { label: "🐾 Open Pets",        go: () => openApp("pets") },
  market:     { label: "🛒 Open Market",      go: () => openAppTab("market", "materials") },
  looks:      { label: "👕 Open Looks",  go: () => openAppTab("looks", "looks") },
  collection: { label: "📖 Open Collection",  go: () => openAppTab("collection", "room") },
  friends:    { label: "👥 Open Friends",     go: () => openAppTab("friends", "list") },
  chat:       { label: "💬 Open the Chat",    go: () => openAppTab("messages", "chat") },
  profile:    { label: "👤 Open Profile",     go: () => openAppTab("looks", "profile") },
  career:     { label: "🎓 Open Career",      go: () => { closePhoneIfOpen(); openComputer("career"); } },
  city:       { label: "🏙️ Open City",        go: () => openAppTab("city", "city") },
  street:     { label: "🌳 Open Street",      go: () => openAppTab("city", "park") },
};

// What Ana knows. words -> keywords (any form: "blueprint" also finds "blueprints")
//   answer -> her reply ({me} = your name)    open -> a button (ANA_LINKS), or none
// The answer with the most matching words wins.
const ANA_FAQ = [
  { words: ["blueprint", "plan", "exclusive"], open: "busStop",
    answer: "Blueprints are rare plans for exclusive furniture. You only find them on trips: each place hides its own (tap ⓘ on a place at the bus stop). Each one is used up when you craft!" },
  { words: ["trip", "travel", "bus", "gather", "material", "wood", "cloth", "metal", "out"], open: "busStop",
    answer: "Materials come from the city! Click your door, then the bus stop, pick a place and a trip. Longer trips bring more, short ones give a bit more per hour." },
  { words: ["craft", "furniture", "build", "make", "recipe", "decorate"], open: "craft",
    answer: "Open Craft on your phone, pick a section and a piece. You need the materials and sometimes a skill level. New furniture shows a NEW tag!" },
  { words: ["level", "xp", "skill", "trait", "study", "learn"], open: "study",
    answer: "Everything you do gives XP to a skill. Study on your computer to train crafting skills without going out; trips train gathering skills. Skill levels open new furniture, and all your XP together is your player level." },
  { words: ["gold", "money", "coin", "work", "job", "rich"], open: "work",
    answer: "Work at your computer for gold, finish neighbors' requests, collect your crate, or sell things at the Market when it opens." },
  { words: ["house", "room", "rooms", "bigger", "mansion", "kitchen", "living", "library", "expand"], open: "house",
    answer: "From level 6 you can build a Living room in My Home › House! Each room makes your house one level bigger, from a Cottage to a Mansion. Everyone sees it grow from the street and the map, and each level opens new things to customize 🏡" },
  { words: ["food", "cook", "dish", "eat", "kitchen", "hungry", "pancake", "tea"], open: "kitchen",
    answer: "Cook in Craft › Kitchen, then eat one meal and one dessert: each helps differently for a few hours. Pancakes = bigger trips, chowder = luck, sandwich = safety, salad = faster crafting, pie = more XP, tea = more hearts. Cooking also trains your Cooking skill!" },
  { words: ["crate", "storage", "collect", "offline", "production"], open: "myhome",
    answer: "Your home fills a storage crate by itself, even when you're offline. Open My Home and press Collect. More comfort = more stuff!" },
  { words: ["comfort", "cozy"], open: "myhome",
    answer: "Comfort goes up with every piece of furniture, plant, pet and complete set. More comfort makes your home produce more." },
  { words: ["set", "sets", "bonus"], open: "sets",
    answer: "A set is furniture that belongs together, like a Teen room or a Cozy bedroom. Complete one for extra comfort and a little bonus! See them in My Home › Sets." },
  { words: ["quest", "request", "board", "deliver", "task", "mission"], open: "quests",
    answer: "Neighbors post requests on the Quests Board through the day. Bring what they ask for: gold for you, hearts for them!" },
  { words: ["pet", "dog", "cat", "adopt", "animal", "fish", "bird", "parrot"], open: "pets",
    answer: "Pets open at level 4! Visit the Adoption Center from the Pets app. Every kind of pet has a job at home, and some come along on trips 🐾" },
  { words: ["market", "sell", "buy", "trade", "shop"], open: "market",
    answer: "The Market (from level 4) buys and sells materials, and even ready-made furniture. Neighbors also offer trades in Quests › Neighbors!" },
  { words: ["clothes", "appearance", "hair", "hat", "outfit", "look", "face", "dress"], open: "looks",
    answer: "Open the Me app (Looks tab) to change your face, hair and clothes. Some styles open later: look for the NEW tag!" },
  { words: ["collection", "collect", "album", "finds"], open: "collection",
    answer: "The Collection (from level 5) keeps everything you made, found or adopted. Filling it opens special looks and room styles." },
  { words: ["friend", "request", "add"], open: "friends",
    answer: "Open a player's profile (Friends › Find people, or click a name in the chat) and press Add friend. Friends' messages go to your Inbox." },
  { words: ["chat", "talk", "help", "community", "people"], open: "chat",
    answer: "The Chat is for the whole street: say hi, ask questions, neighbors love to help!" },
  { words: ["name", "rename", "profile"], open: "profile",
    answer: "You can change your name any time in the Me app (Profile tab), or click your face at the top left." },
  { words: ["career", "profession", "doctor", "teacher", "chef", "firefighter", "scientist"], open: "career",
    answer: "Careers open when the city builds their place: a hospital for doctors, a school for teachers... Then study it on your computer, in Career. From level 3 you can take it, and each career helps you in its own way 🎓" },
  { words: ["city", "town", "hospital", "school", "restaurant", "tax", "taxes"], open: "city",
    answer: "All the streets are in one city! Vote for its next building and give materials or gold in Street › City. On the map, tap a street to visit it 🏙️" },
  { words: ["park", "street", "project", "vote", "plaque"], open: "street",
    answer: "Street projects open at level 5: we build a park together, then vote for the next project. Your name goes on the plaque!" },
  { words: ["room", "layout", "move", "wallpaper", "edit", "floor"],
    answer: "Click the ✏️ button to move furniture and change colors, wallpaper and floors. Press ✓ when you're done." },
  { words: ["sick", "tired", "exhausted", "health", "injured", "hurt"],
    answer: "Some trips can tire you out. Rest it off, or get medicine at the Market (Meds). Higher skill levels make trips safer!" },
  { words: ["hello", "hi", "hey", "thanks", "thank"],
    answer: "Hi {me}! 😊 Ask me anything about the game: trips, crafting, pets, sets..." },
];

// Things Ana never talks about (with her kind "no")
const ANA_NO_CODE = { words: ["code", "coding", "javascript", "html", "program", "hack", "cheat", "console", "api", "server", "bug"],
  answer: "Oh, I don't know anything about that, {me}! I just know life here in town: trips, crafting, pets, the street... Ask me about those! 😊" };
const ANA_NO_PLAYERS = { words: ["password", "email", "address", "where does", "who is", "lives"],
  answer: "I can't tell you things about other players, {me}, that's theirs to share! But you can visit their profile from Friends › Find people. 💛" };

// Splits a message into simple lowercase words ("Blueprints?!" -> ["blueprints"])
function anaWords(text) {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

// How many of these keywords are in the message? (a word can be longer: "pets" has "pet")
function anaScore(words, text, keywords) {
  return keywords.filter((key) => key.includes(" ") ? text.toLowerCase().includes(key) : words.some((w) => w.startsWith(key))).length;
}

// Ana's answer to a message: { text, open }
function anaAnswer(message) {
  const words = anaWords(message);
  const me = state.name;
  // A player's name in the question? She never talks about other players.
  const aboutSomeone = PLAYERS.some((p) => p.id !== tutorialGuide().id && words.includes(p.name.toLowerCase()));
  if (anaScore(words, message, ANA_NO_CODE.words)) return { text: ANA_NO_CODE.answer.replaceAll("{me}", me), open: null };
  if (aboutSomeone || anaScore(words, message, ANA_NO_PLAYERS.words)) return { text: ANA_NO_PLAYERS.answer.replaceAll("{me}", me), open: null };
  let best = null, bestScore = 0;
  for (const faq of ANA_FAQ) {
    const score = anaScore(words, message, faq.words);
    if (score > bestScore) { best = faq; bestScore = score; }
  }
  if (best) return { text: best.answer.replaceAll("{me}", me), open: best.open || null };
  return { text: "Hmm, I'm not sure about that one, " + me + "! I can help with trips, crafting, skills, your crate, sets, quests, pets, the Market and your looks. Or ask the Chat: neighbors love to help!", open: "chat" };
}

// messages.js calls this when you write to Ana: she always answers, quickly
function scheduleAnaReply(yourText) {
  const answer = anaAnswer(yourText);
  setTimeout(() => receiveMessage(tutorialGuide().id, answer.text, answer.open), RULES.messages.anaReplySeconds * 1000);
}

// Is this Ana? (her conversation gets her brain and her buttons)
function isAna(id) {
  return id === tutorialGuide().id;
}
