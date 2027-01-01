// =========================================================
// GAME RULES
// All the numbers that decide how the game plays live here:
// starting values, costs, timers, rewards, chances.
//
// Why a separate file? Rules must eventually run on a SERVER,
// because players can edit anything in their browser.
// Keeping them in one place makes that move easy later.
// =========================================================

const RULES = {
  // What a brand new player starts with
  startingGold: 50,
  // (present day: materials come from places in the city, see gathering)
  startingResources: {
    wood: 0,
    metal: 0,
    parts: 0,     // electronic parts
    herbs: 0,
    flowers: 0,
    fish: 0,
    crops: 0,
    cloth: 0,
    // From your back garden (RULES.garden, garden.js)
    carrots: 0,
    wheat: 0,
    strawberries: 0,
    sunflowers: 0,
    pumpkins: 0,
    apples: 0,
    eggs: 0,
    milk: 0,
    fertilizer: 0,
    // Special materials: ONLY found on trips (never made at home, never sold in the Market)
    oak: 0,
    copper: 0,
    seeds: 0,
    pearl: 0,
    wool: 0,
    silk: 0,
    // RARE materials (S1, 2026-12-12): ONLY specialists find them (trait level 5+ at that place)
    amber: 0,
    gears: 0,
    orchid: 0,
    coral: 0,
    honey: 0,
    lace: 0,
  },

  // PLAYING WITH FRIENDS (multiplayer M3, 2026-12-12): likes and gifts between real players.
  // THE SERVER CHECKS THESE (supabase/03-likes-gifts.sql has the same numbers: change both!).
  //   giftsPerDay   -> gifts one player can send in 24 hours
  //   maxGiftAmount -> the most of one material in one gift
  //   giftNotes     -> the notes you can add (picked from a list: no free text, nothing rude)
  // Any material can be a gift, even rare ones: a specialist can help a friend who needs it.
  // Likes: one per friend's house per day.
  // THE PARK, TOGETHER (2026-12-18, park-together.js): meet friends in the park, live.
  park: {
    // The merry-go-round: the street builds it together (supabase/17-park-together.sql has the same
    // needs). One player gives at most half of each: it takes friends.
    merry: { needs: { wood: 60, metal: 80, parts: 40, cloth: 20 }, seats: 4, spinSeconds: 12, pushEverySeconds: 5 },
    // Once a day: swinging, riding or a picnic WITH a friend gives Street hearts
    togetherHearts: 2,
    togetherSeconds: 20,   // ...after this long together
  },
  online: {
    emoteBarSeconds: 6,   // the open emote bar closes by itself after this long without a tap
    giftsPerDay: 5,
    maxGiftAmount: 20,
    mailboxKept: 50,      // wrapped gifts waiting in your save (the server keeps 50 too)
    // THE SHARED REQUEST BOARD (M4, supabase/04-requests.sql has the same numbers):
    //   "Ask the street" goes to your FRIENDS first; after requestFriendsHours (game hours)
    //   a made-up neighbor brings it instead. A friend who brings it gets the reward (never
    //   more than the fair price: askPrice in npcs.js) + fillHearts Street hearts.
    requestFriendsHours: 6,
    maxRequestAmount: 40,
    fillsPerDay: 10,
    fillHearts: 2,
    giftNotes: ["A little something for you!", "Thank you!", "For your next build!",
      "Happy holidays!", "You're the best neighbor!", "Welcome to the street!"],
    // M5 "Together" (live.js): only for SHOW, so the browser can keep them
    emotes: ["👋", "❤️", "😄", "🎉", "😮", "👍"],   // a fixed list: no free text
    emoteCooldownSeconds: 2,   // one emote every 2 seconds at most
    liveSendMs: 500,           // send our position at most twice a second (only while a friend is with you)
    knockMinutes: 5,           // "Maya is visiting your yard!" at most once per 5 minutes per friend
    // The owner's gifts (admin.js, supabase/06-admin.sql has the same limits): gold or a material
    adminMaxAmount: 100000,    // the most in one gift
    adminMessageLength: 200,   // the owner's message (shown as TEXT)
    // The Feedback app (feedback.js, supabase/09-feedback-returns.sql has the same limits)
    feedbackLength: 1000,
    feedbackMinLength: 3,
  },

  // How many REAL seconds one GAME hour lasts.
  // 3600 = REAL TIME (decided 2026-12-12, before friends play): a game hour is a real hour,
  // a new day starts at 4:00 your local time, evening in the game = evening outside.
  // For testing on your computer: index.html?dev&fast makes it 10 again (see below).
  secondsPerGameHour: 3600,

  // Work: everyone starts as a freelancer, working at the computer.
  // STOPPING an activity early (playtest 2: players clicked a long trip by accident and were stuck).
  //   paysShare -> these give the share you already did: 40% of the time = 40% of the gold / XP / materials
  //                (no blueprint, rare find, story or pet bonus: those need the whole trip)
  //   refunds   -> crafting: you get back everything you paid, and nothing is built
  //   Helping a neighbor or building for the street: stopping gives nothing.
  stopActivity: {
    paysShare: ["work", "study", "gather"],
    refunds: ["craft"],
  },

  work: {
    shifts: [2, 4, 8, 12],   // the shift lengths you can choose, in game hours
    goldPerHour: 10,
  },

  // Study: raises ONE trait's XP, at the computer.
  study: {
    sessions: [1, 2, 4, 8],  // the session lengths you can choose, in game hours
    xpPerHour: 50,
  },

  // Gathering: go out into the city (through the door) and bring back materials.
  // Gathering traits get XP ONLY by gathering, never by studying.
  gathering: {
    // Each gathering trait is a PLACE in the city.
    //   gives -> what you bring back, as a share of the trip's total:
    //            { metal: 0.6, parts: 0.4 } = 60% metal, 40% parts
    places: {
      woodworking: { place: "Lumber yard",    icon: "🏗️", gives: { wood: 1 } },
      recycling:   { place: "Scrapyard",      icon: "🚛", gives: { metal: 0.6, parts: 0.4 } },
      gardening:   { place: "Park",           icon: "🌳", gives: { herbs: 0.6, flowers: 0.4 } },
      fishing:     { place: "The pier",       icon: "⚓", gives: { fish: 1 } },
      farming:     { place: "Community farm", icon: "🚜", gives: { crops: 1 } },
      thrifting:   { place: "Thrift market",  icon: "🏪", gives: { cloth: 1 } },
    },

    // Trip lengths and their "efficiency". Shorter trips pay more PER HOUR,
    // to reward active players. Long trips still exist for AFK players.
    // Example (level 0): 4 trips of 2h = 40 wood, one 8h trip = 30 wood.
    // (F7: a 1h trip for the first minutes, and long trips lose less, so players who
    //  can only check in 2-3 times a day in REAL time aren't punished too much)
    trips: [
      { hours: 0.25, efficiency: 1.0 },   // playtest 2: a quick trip (30 sec-1 min while you're new, 15 min later)
      { hours: 1,  efficiency: 1.0 },
      { hours: 2,  efficiency: 1.0 },
      { hours: 4,  efficiency: 0.92 },
      { hours: 8,  efficiency: 0.8 },
      { hours: 12, efficiency: 0.72 },
    ],

    resourcesPerHour: 5,
    xpPerHour: 50,
    // A HIGH level gathers a LOT more (F7: specialists are worth it). The bonus grows faster
    // and faster: × (1 + linear × level + squared × level × level)
    //   level 1 = ×1.16, 3 = ×1.54, 5 = ×2.0, 7 = ×2.54, 10 = ×3.5 (common AND special materials)
    levelBonus: { linear: 0.15, squared: 0.01 },
  },

  // Crafting: spend gold and resources to build furniture, at home.
  //   cost   -> what you pay when you START ("gold" or any resource)
  //   trait / level -> the trait level you need (null = anyone can)
  //   hours  -> how long it takes, in game hours
  //   xp     -> XP for that trait when it's done
  // The room: how many furniture pieces fit in it (all kinds together)
  // maxFurniture: pieces in ONE room (2026-12-29: 40, it was 30 for a day, and 100 before). There are 106 kinds, so
  //   one of each fills 3 of the 7 rooms. A normal mix of 40 covers about half of the floor.
  // maxStored: pieces you can put away yourself (furniture-storage.js)
  room: { maxFurniture: 40, maxStored: 100 },

  // TRIP EVENTS and PET WALKS (trip-events.js)
  //   eventChance -> when a trip ends, the chance of a little story with a choice
  //   petWalk     -> bring a pet on a trip (not fish!). Each species helps differently:
  //                  special = +N special material, eventChance = more stories,
  //                  gold = finds coins, blueprintChance = better blueprint chance
  //   bond        -> every walk adds 1 to the pet's walks. Bond levels come at these walks.
  //                  Each level: the pet's job at home makes +10% (care, not luck, makes pets better)
  //   events      -> each one: where it happens ("any" = every place, "pet" = only on pet walks),
  //                  the story, and 2 choices. A choice can cost things ("costs"), give things
  //                  ("gives": gold, hearts, xp, bond, a resource, health: "motivated"...),
  //                  or be a gamble ("chance": it gives "gives", or "fail" if unlucky).
  //                  Special gives: clue = N trips closer to a blueprint here (pity),
  //                  pet = a free pet of that species (if there's room), randomSpecial = N random special materials
  trips: {
    eventChance: 0.4,
    petWalk: {
      // (F7: per trip HOUR, so long trips are as good as many short ones)
      dog:    { specialPerHour: 0.15, text: "sniffs out special materials (+0.15 per trip hour)" },
      cat:    { eventChance: 0.3,     text: "finds adventures (+30% story chance)" },
      parrot: { goldPerHour: 3,       text: "finds shiny coins (+3 gold per trip hour)" },
      bird:   { blueprintChance: 0.1, text: "spots blueprints from above (+10% chance)" },
    },
    bond: { walks: [3, 8, 15, 25, 40], productionPerLevel: 0.1 },
    events: [
      // Lumber yard
      { id: "fallenOak", where: "woodworking", text: "A storm knocked down an old oak tree.",
        choices: [
          { label: "Saw the best planks", gives: { oak: 3 }, result: "Beautiful oak planks!" },
          { label: "Leave it for the birds", gives: { hearts: 4 }, result: "The neighbors love that you cared." } ] },
      { id: "oldCarpenter", where: "woodworking", text: "An old carpenter is struggling with a heavy beam.",
        choices: [
          { label: "Help him carry it", gives: { hearts: 3, xp: 60 }, result: "He shows you a few tricks." },
          { label: "Ask about his blueprints", chance: 0.5, gives: { clue: 3 }, fail: {}, result: "He draws you a map: a blueprint is closer!", failResult: "He's too busy to talk today." } ] },
      // Scrapyard
      { id: "radio", where: "recycling", text: "You find a broken old radio.",
        choices: [
          { label: "Take it apart", gives: { parts: 5, copper: 1 }, result: "Lots of useful bits!" },
          { label: "Fix it for the guard", gives: { hearts: 4, xp: 60 }, result: "The guard dances to the music." } ] },
      { id: "junkPile", where: "recycling", text: "A crane drops a pile of junk next to you.",
        choices: [
          { label: "Dig through it", chance: 0.5, gives: { copper: 3 }, fail: { metal: 5 }, result: "Copper wire!", failResult: "Just some metal." },
          { label: "Help clean up", gives: { hearts: 3 }, result: "The workers thank you." } ] },
      // Park
      { id: "picnic", where: "gardening", text: "Some kids invite you to their picnic.",
        choices: [
          { label: "Join them", gives: { hearts: 3, health: "motivated" }, result: "What a lovely afternoon!" },
          { label: "Teach them about plants", gives: { xp: 80 }, result: "You learned a lot by teaching." } ] },
      { id: "rareFlower", where: "gardening", text: "You spot a very rare flower.",
        choices: [
          { label: "Collect its seeds", gives: { seeds: 2 }, result: "Rare seeds for your garden." },
          { label: "Take a photo and leave it", gives: { hearts: 4 }, result: "Your photo is the talk of the neighborhood." } ] },
      // Pier
      { id: "kitten", where: "fishing", text: "A lost kitten is crying under the pier.",
        choices: [
          { label: "Find its owner", gives: { hearts: 5 }, result: "A little girl hugs her kitten. And you!" },
          { label: "Share some fish (2 fish)", costs: { fish: 2 }, chance: 0.3, gives: { pet: "cat" }, fail: { hearts: 3 }, result: "The kitten follows you home. It's yours now!", failResult: "It eats happily, then runs back to its family." } ] },
      { id: "oyster", where: "fishing", text: "An old fisherman offers you an oyster.",
        choices: [
          { label: "Open it now", chance: 0.4, gives: { pearl: 2 }, fail: { fish: 3 }, result: "Two pearls inside!", failResult: "No pearl... but he gives you some fish." },
          { label: "Trade 5 fish for a sure pearl", costs: { fish: 5 }, gives: { pearl: 1 }, result: "A shiny pearl." } ] },
      // Community farm
      { id: "sheep", where: "farming", text: "A sheep escaped from the farm!",
        choices: [
          { label: "Chase it back", gives: { hearts: 3, wool: 2 }, result: "The farmer gives you some wool." },
          { label: "Rest under a tree", gives: { health: "motivated" }, result: "You feel great after a nap." } ] },
      { id: "harvest", where: "farming", text: "It's harvest day at the farm.",
        choices: [
          { label: "Help harvest", gives: { crops: 8, xp: 40 }, result: "Baskets full of vegetables." },
          { label: "Buy a wool basket (20 gold)", costs: { gold: 20 }, gives: { wool: 3 }, result: "Soft, warm wool." } ] },
      // Thrift market
      { id: "trunk", where: "thrifting", text: "A dusty vintage trunk is for sale.",
        choices: [
          { label: "Buy it (20 gold)", costs: { gold: 20 }, chance: 0.5, gives: { silk: 3 }, fail: { cloth: 10 }, result: "Silk inside!", failResult: "Old clothes... still useful." },
          { label: "Just look around", gives: { xp: 50 }, result: "You learn to spot good stuff." } ] },
      { id: "busLady", where: "thrifting", text: "An old lady is carrying too many bags.",
        choices: [
          { label: "Carry them home for her", gives: { hearts: 4 }, result: "She bakes you cookies." },
          { label: "Help, and accept her gift", gives: { hearts: 2, silk: 1 }, result: "A scarf made of silk!" } ] },
      // Anywhere
      { id: "coin", where: "any", text: "You find a coin on the ground.",
        choices: [
          { label: "Keep it", gives: { gold: 15 }, result: "Lucky day!" },
          { label: "Take it to the lost and found", gives: { hearts: 3 }, result: "Honesty makes friends." } ] },
      { id: "rain", where: "any", text: "It suddenly starts to pour!",
        choices: [
          { label: "Wait under a roof", gives: { xp: 30 }, result: "You chat with a stranger and learn something." },
          { label: "Run home in the rain", chance: 0.5, gives: { health: "motivated" }, fail: { health: "sick" }, result: "Splashing in puddles feels amazing!", failResult: "Achoo! You caught a cold." } ] },
      // Only on pet walks
      { id: "petFriend", where: "pet", text: "Your pet makes a new friend on the way.",
        choices: [
          { label: "Let them play", gives: { bond: 2 }, result: "Your pet loves you even more." },
          { label: "Keep going", gives: { xp: 40 }, result: "A long, nice walk." } ] },
      { id: "petDig", where: "pet", text: "Your pet starts digging and won't stop!",
        choices: [
          { label: "Let it dig", gives: { randomSpecial: 2 }, result: "It found something special!" },
          { label: "Gently pull it away", gives: { bond: 1 }, result: "Good pet." } ] },
    ],
  },

  // SPECIAL MATERIALS and BLUEPRINTS (blueprints.js): the reasons to go OUT.
  // Your home makes common things; the best furniture needs things only trips give:
  //   materials  -> each place in the city has ONE special material.
  //                 A trip brings perHour × hours × trip efficiency × level bonus of it
  //                 (the decimals are a chance: 1.4 = 1, and 40% chance of one more).
  //   blueprints -> the plans for better furniture. Without the blueprint you can't
  //                 craft it. Each place hides the blueprints in its list.
  //                 chance per trip = base + perHour × hours (max "max"):
  //                 2h = 25%, 4h = 35%, 8h = 55%, 12h = 60% (short trips win per hour)
  //                 + perLevel for each level of the place's skill (2026-12-23: studying helps you find them too):
  //                 a 2h trip is 25% at level 0 and 45% at level 10, a 12h trip 60% and 80%
  //   pityTrips  -> a blueprint is guaranteed on the Nth trip to a place without one
  special: {
    materials: {
      woodworking: { id: "oak",    name: "Oak planks" },
      recycling:   { id: "copper", name: "Copper wire" },
      gardening:   { id: "seeds",  name: "Rare seeds" },
      fishing:     { id: "pearl",  name: "Pearls" },
      farming:     { id: "wool",   name: "Wool" },
      thrifting:   { id: "silk",   name: "Silk" },
    },
    perHour: 0.5,
    blueprints: {
      woodworking: ["bookshelf", "wardrobe", "piano", "fireplace", "cuckooClock"],
      recycling:   ["tv", "fridge", "arcade", "jukebox", "treadmill"],
      gardening:   ["plant", "easel", "bonsai", "monstera"],
      fishing:     ["fishbowl", "guitar", "painting", "telescope", "lavaLamp"],
      farming:     ["beanbag", "rug", "hangingChair", "sheepskin"],
      thrifting:   ["sofa", "recordPlayer", "sewingMachine", "typewriter"],
    },
    chance: { base: 0.15, perHour: 0.05, max: 0.6, perLevel: 0.02 },
    pityTrips: 4,
    // RARE MATERIALS (S1, 2026-12-12): what makes a SPECIALIST special. Only a trip by someone
    // with trait level "minLevel" (5 = about a week of focus) or more at that place can find them.
    // Never sold in the Market: you find them, or a specialist neighbor brings them (Ask the
    // street), or the merchant has one now and then. The grandest things need them (the
    // second floor, the gazebo, the statue, the grand fountain), so you need your neighbors.
    //   perHour  -> expected amount per trip hour at minLevel, + perLevel for each level above
    //   value    -> what one is worth in gold (Ask the street, the merchant)
    rare: {
      minLevel: 5,
      perHour: 0.12,
      perLevel: 0.04,
      value: 150,
      materials: {
        woodworking: { id: "amber",  name: "Amber" },
        recycling:   { id: "gears",  name: "Brass gears" },
        gardening:   { id: "orchid", name: "Wild orchids" },
        fishing:     { id: "coral",  name: "Coral" },
        farming:     { id: "honey",  name: "Golden honey" },
        thrifting:   { id: "lace",   name: "Antique lace" },
      },
    },
    // Blueprints are USED UP when you craft (F7). When a trip finds one, it's one you
    // never found with this chance (if any are left), else any blueprint of the place.
    newBlueprintChance: 0.6,
  },

  // Crafting: spend gold and resources to build furniture, at home.
  //   section -> which group it shows in, in the Craft app (Room tab)
  //   cost    -> what you pay when you START ("gold" or any resource)
  //   trait / level -> the trait level you need (null = anyone can)
  //   hours   -> how long it takes, in game hours
  //   xp      -> XP for that trait when it's done
  // Good recipes MIX materials from different gathering traits,
  // so specialists need each other (see IDEAS.md).
  // You can build as many of each as you like (up to the room's max).
  crafting: {
    // TRAITS HELP (F7): each level of the recipe's trait (carpentry, engineering, tailoring)
    //   fasterPerLevel -> crafting takes 5% less time per level (at most maxFaster: -50%)
    //   savePerLevel   -> uses 4% fewer COMMON materials per level (at most maxSave: -40%)
    //                     (special materials, gold and the blueprint are never reduced)
    traitBonus: { fasterPerLevel: 0.05, maxFaster: 0.5, savePerLevel: 0.04, maxSave: 0.4 },
    // MORE COPIES COST MORE (F7): only for things that PRODUCE something at home (desk, arcade,
    // plants, trees, pond...). Each copy you already own makes the next one +60%:
    //   1st desk = normal price, 2nd = ×1.6, 3rd = ×2.2. Decorations that don't produce stay cheap.
    copyCost: 0.6,
    // The sections of the Craft app's Room tab, by what you use things for (reviewed 2026-12-12:
    // 100+ furniture, so no section has more than about 10 things: a small phone screen stays easy).
    sections: ["Beds & seats", "Tables & storage", "Kitchen", "Lights", "Wall decor", "Rugs & textiles",
               "Music & games", "Hobbies", "Sport", "Plants", "Pets", "Farmhouse", "Harvest decor"],
    recipes: {
      // Beds & seats
      bed:          { section: "Beds & seats", name: "Bed",      icon: "🛏️", cost: { wood: 60, cloth: 30, gold: 40 },  trait: "carpentry",   level: 2, hours: 4, xp: 200 },
      chair:        { section: "Beds & seats", name: "Chair",    icon: "🪑", cost: { wood: 30, gold: 10 },             trait: "carpentry",   level: 1, hours: 1, xp: 50 },
      sofa:         { section: "Beds & seats", name: "Sofa",     icon: "🛋️", cost: { wood: 40, cloth: 20, silk: 4, gold: 30 },  trait: "carpentry",   level: 2, hours: 4, xp: 200 },
      beanbag:      { section: "Beds & seats", name: "Bean bag", icon: "🫘", cost: { cloth: 25, crops: 10, wool: 3, gold: 15 }, trait: "tailoring",   level: 1, hours: 2, xp: 100 },
      // Tables & storage
      desk:         { section: "Tables & storage", name: "Desk with Computer", icon: "🖥️", cost: { wood: 40, metal: 20, parts: 20, gold: 60 }, trait: "engineering", level: 2, hours: 4, xp: 200 },
      nightstand:   { section: "Tables & storage", name: "Nightstand",  icon: "🗄️", cost: { wood: 20, gold: 10 },           trait: "carpentry", level: 1, hours: 1, xp: 50 },
      coffeeTable:  { section: "Tables & storage", name: "Coffee table", icon: "🪵", cost: { wood: 30, gold: 15 },          trait: "carpentry", level: 1, hours: 2, xp: 80 },
      bookshelf:    { section: "Tables & storage", name: "Bookshelf",   icon: "📚", cost: { wood: 50, cloth: 10, oak: 3, gold: 25 }, trait: "carpentry", level: 2, hours: 3, xp: 150 },
      wardrobe:     { section: "Tables & storage", name: "Wardrobe",    icon: "🚪", cost: { wood: 70, metal: 5, oak: 4, gold: 35 },  trait: "carpentry", level: 4, hours: 5, xp: 250 },
      // Kitchen
      fridge:       { section: "Kitchen", name: "Mini fridge", icon: "🧊", cost: { metal: 30, parts: 15, copper: 3, gold: 50 }, trait: "engineering", level: 2, hours: 3, xp: 150 },
      mug:          { section: "Kitchen", name: "Coffee mug",  icon: "☕", cost: { metal: 2, crops: 3, gold: 5 },    trait: null, level: 0, hours: 0.5, xp: 0 },
      // Lights, wall decor, rugs
      lamp:         { section: "Lights", name: "Floor lamp",   icon: "💡", cost: { metal: 10, parts: 5, gold: 20 }, trait: "engineering", level: 1, hours: 2, xp: 100 },
      window:       { section: "Wall decor", name: "Window",       icon: "🪟", cost: { wood: 20, metal: 10, cloth: 10, gold: 20 }, trait: "carpentry", level: 1, hours: 2, xp: 80 },
      clock:        { section: "Wall decor", name: "Wall clock",   icon: "🕐", cost: { metal: 5, parts: 3, gold: 10 },   trait: "engineering", level: 1, hours: 1, xp: 40 },
      poster:       { section: "Wall decor", name: "Band poster",  icon: "📜", cost: { cloth: 5, gold: 10 },             trait: null, level: 0, hours: 0.5, xp: 0 },
      painting:     { section: "Wall decor", name: "Painting",     icon: "🖼️", cost: { wood: 10, cloth: 10, flowers: 5, pearl: 1, gold: 20 }, trait: "tailoring", level: 1, hours: 2, xp: 80 },
      carpet:       { section: "Rugs & textiles", name: "Carpet",       icon: "🟣", cost: { cloth: 30, flowers: 5, gold: 15 }, trait: "tailoring", level: 1, hours: 2, xp: 80 },
      rug:          { section: "Rugs & textiles", name: "Striped rug",  icon: "🟫", cost: { cloth: 25, wool: 3, gold: 10 },             trait: "tailoring", level: 1, hours: 2, xp: 80 },
      // Music & games
      tv:           { section: "Music & games", name: "TV",            icon: "📺", cost: { metal: 20, parts: 15, copper: 3, gold: 50 }, trait: "engineering", level: 4, hours: 4, xp: 200 },
      recordPlayer: { section: "Music & games", name: "Record player", icon: "🎵", cost: { wood: 10, metal: 10, parts: 10, silk: 2, copper: 1, gold: 30 }, trait: "engineering", level: 1, hours: 2, xp: 100 },
      arcade:       { section: "Music & games", name: "Arcade machine", icon: "🕹️", cost: { wood: 30, metal: 20, parts: 30, copper: 5, gold: 80 }, trait: "engineering", level: 5, hours: 6, xp: 300 },
      guitar:       { section: "Music & games", name: "Guitar",     icon: "🎸", cost: { wood: 25, metal: 5, pearl: 1, gold: 30 },  trait: "carpentry", level: 2, hours: 3, xp: 150 },
      piano:        { section: "Music & games", name: "Piano",      icon: "🎹", cost: { wood: 80, metal: 20, oak: 6, gold: 100 }, trait: "carpentry", level: 5, hours: 8, xp: 400 },
      // Hobbies and sport
      easel:        { section: "Hobbies", name: "Easel",      icon: "🎨", cost: { wood: 20, cloth: 10, flowers: 5, seeds: 1, gold: 15 }, trait: "carpentry", level: 1, hours: 2, xp: 80 },
      weights:      { section: "Sport", name: "Dumbbells",  icon: "🏋️", cost: { metal: 30, gold: 20 },           trait: null, level: 0, hours: 1, xp: 0 },
      yogaMat:      { section: "Sport", name: "Yoga mat",   icon: "🧘", cost: { cloth: 15, gold: 10 },            trait: "tailoring", level: 1, hours: 1, xp: 50 },
      ball:         { section: "Sport", name: "Ball",       icon: "⚽", cost: { cloth: 10, gold: 5 },             trait: null, level: 0, hours: 1, xp: 0 },
      // Plants and pets
      plant:        { section: "Plants", name: "Big plant", icon: "🪴", cost: { herbs: 15, wood: 5, seeds: 2, gold: 15 }, trait: null, level: 0, hours: 1, xp: 0 },
      cactus:       { section: "Plants", name: "Cactus",    icon: "🌵", cost: { herbs: 5, gold: 5 },            trait: null, level: 0, hours: 0.5, xp: 0 },
      fishbowl:     { section: "Pets", name: "Fishbowl",  icon: "🐟", cost: { fish: 2, metal: 5, pearl: 1, gold: 15 },  trait: null, level: 0, hours: 1, xp: 0 },
      // NEW FURNITURE (2026-12-12): 100+ things in all. Each one belongs to at least one set (RULES.home.sets).
      armchair:     { section: "Beds & seats", name: "Armchair", icon: "💺", cost: { cloth: 30, wood: 20, wool: 2, gold: 30 }, trait: "tailoring", level: 2, hours: 3, xp: 150 },
      rockingChair: { section: "Beds & seats", name: "Rocking chair", icon: "🌀", cost: { wood: 40, oak: 2, gold: 25 }, trait: "carpentry", level: 3, hours: 3, xp: 150 },
      floorCushion: { section: "Beds & seats", name: "Floor cushions", icon: "🟠", cost: { cloth: 12, crops: 4, gold: 8 }, trait: "tailoring", level: 1, hours: 1, xp: 40 },
      hangingChair: { section: "Beds & seats", name: "Hanging egg chair", icon: "🥚", cost: { wood: 30, cloth: 30, metal: 10, silk: 3, gold: 60 }, trait: "tailoring", level: 4, hours: 5, xp: 250 },
      diningTable:  { section: "Tables & storage", name: "Dining table", icon: "🍽️", cost: { wood: 60, oak: 3, gold: 35 }, trait: "carpentry", level: 3, hours: 4, xp: 200 },
      dresser:      { section: "Tables & storage", name: "Dresser", icon: "👚", cost: { wood: 50, metal: 5, gold: 30 }, trait: "carpentry", level: 2, hours: 3, xp: 150 },
      toyChest:     { section: "Tables & storage", name: "Toy chest", icon: "🧸", cost: { wood: 25, cloth: 10, gold: 15 }, trait: "carpentry", level: 1, hours: 2, xp: 80 },
      sideTable:    { section: "Tables & storage", name: "Side table", icon: "🟤", cost: { wood: 15, gold: 8 }, trait: "carpentry", level: 1, hours: 1, xp: 40 },
      stove:        { section: "Kitchen", name: "Stove", icon: "🍳", cost: { metal: 40, parts: 20, copper: 3, gold: 60 }, trait: "engineering", level: 3, hours: 4, xp: 200 },
      kitchenCounter:{ section: "Kitchen", name: "Counter with sink", icon: "🚰", cost: { wood: 40, metal: 20, parts: 5, gold: 40 }, trait: "carpentry", level: 2, hours: 3, xp: 150 },
      teapot:       { section: "Kitchen", name: "Teapot", icon: "🫖", cost: { metal: 4, herbs: 4, gold: 8 }, trait: null, level: 0, hours: 0.5, xp: 0 },
      fruitBowl:    { section: "Kitchen", name: "Fruit bowl", icon: "🍎", cost: { crops: 8, wood: 3, gold: 5 }, trait: null, level: 0, hours: 0.5, xp: 0 },
      breadBasket:  { section: "Kitchen", name: "Bread basket", icon: "🥖", cost: { crops: 10, cloth: 3, gold: 6 }, trait: null, level: 0, hours: 0.5, xp: 0 },
      candles:      { section: "Lights", name: "Candles", icon: "🪔", cost: { crops: 5, herbs: 2, gold: 5 }, trait: null, level: 0, hours: 0.5, xp: 0 },
      fairyLights:  { section: "Lights", name: "Fairy lights", icon: "✨", cost: { metal: 5, parts: 8, copper: 1, gold: 15 }, trait: "engineering", level: 1, hours: 1, xp: 50 },
      lavaLamp:     { section: "Lights", name: "Lava lamp", icon: "🫧", cost: { metal: 6, parts: 6, pearl: 1, gold: 20 }, trait: "engineering", level: 2, hours: 2, xp: 100 },
      lantern:      { section: "Lights", name: "Lantern", icon: "🏮", cost: { metal: 8, parts: 3, gold: 10 }, trait: null, level: 0, hours: 1, xp: 0 },
      fireplace:    { section: "Lights", name: "Fireplace", icon: "🔥", cost: { wood: 40, metal: 30, oak: 4, copper: 2, gold: 120 }, trait: "carpentry", level: 6, hours: 8, xp: 400 },
      mirror:       { section: "Wall decor", name: "Round mirror", icon: "🪞", cost: { metal: 10, wood: 10, pearl: 1, gold: 20 }, trait: "carpentry", level: 2, hours: 2, xp: 100 },
      wallShelf:    { section: "Wall decor", name: "Wall shelf", icon: "🗃️", cost: { wood: 15, metal: 3, gold: 8 }, trait: "carpentry", level: 1, hours: 1, xp: 50 },
      photoFrames:  { section: "Wall decor", name: "Photo frames", icon: "📸", cost: { wood: 8, cloth: 4, gold: 10 }, trait: null, level: 0, hours: 1, xp: 0 },
      cuckooClock:  { section: "Wall decor", name: "Cuckoo clock", icon: "🐦", cost: { wood: 25, parts: 10, oak: 2, gold: 40 }, trait: "carpentry", level: 4, hours: 4, xp: 200 },
      worldMap:     { section: "Wall decor", name: "World map", icon: "🗺️", cost: { cloth: 10, flowers: 4, gold: 15 }, trait: "tailoring", level: 1, hours: 1, xp: 50 },
      roundRug:     { section: "Rugs & textiles", name: "Round rug", icon: "⭕", cost: { cloth: 25, flowers: 5, gold: 12 }, trait: "tailoring", level: 1, hours: 2, xp: 80 },
      sheepskin:    { section: "Rugs & textiles", name: "Sheepskin rug", icon: "🐑", cost: { wool: 4, cloth: 10, gold: 20 }, trait: "tailoring", level: 2, hours: 2, xp: 100 },
      blanketLadder:{ section: "Rugs & textiles", name: "Blanket ladder", icon: "🧶", cost: { wood: 15, cloth: 15, wool: 1, gold: 15 }, trait: "tailoring", level: 2, hours: 2, xp: 100 },
      drumKit:      { section: "Music & games", name: "Drum kit", icon: "🥁", cost: { metal: 30, wood: 20, cloth: 10, copper: 2, gold: 60 }, trait: "engineering", level: 3, hours: 5, xp: 250 },
      gameConsole:  { section: "Music & games", name: "Game console", icon: "🎮", cost: { metal: 10, parts: 20, copper: 2, gold: 50 }, trait: "engineering", level: 3, hours: 3, xp: 150 },
      jukebox:      { section: "Music & games", name: "Jukebox", icon: "📻", cost: { wood: 30, metal: 30, parts: 25, copper: 4, pearl: 1, gold: 100 }, trait: "engineering", level: 6, hours: 8, xp: 400 },
      speakers:     { section: "Music & games", name: "Speaker", icon: "🔊", cost: { wood: 15, parts: 15, copper: 1, gold: 30 }, trait: "engineering", level: 2, hours: 2, xp: 100 },
      sewingMachine:{ section: "Hobbies", name: "Sewing machine", icon: "🧵", cost: { metal: 20, parts: 10, silk: 1, gold: 30 }, trait: "tailoring", level: 3, hours: 3, xp: 150 },
      potteryWheel: { section: "Hobbies", name: "Pottery wheel", icon: "🏺", cost: { metal: 15, wood: 10, crops: 10, gold: 30 }, trait: "carpentry", level: 2, hours: 3, xp: 150 },
      telescope:    { section: "Hobbies", name: "Telescope", icon: "🔭", cost: { metal: 25, parts: 10, pearl: 2, gold: 50 }, trait: "engineering", level: 4, hours: 4, xp: 200 },
      globe:        { section: "Hobbies", name: "Globe", icon: "🌍", cost: { wood: 5, cloth: 5, metal: 3, gold: 15 }, trait: null, level: 0, hours: 1, xp: 0 },
      typewriter:   { section: "Hobbies", name: "Typewriter", icon: "⌨️", cost: { metal: 15, parts: 12, gold: 30 }, trait: "engineering", level: 2, hours: 2, xp: 100 },
      chessTable:   { section: "Hobbies", name: "Chess table", icon: "♟️", cost: { wood: 30, oak: 2, gold: 25 }, trait: "carpentry", level: 2, hours: 3, xp: 150 },
      punchingBag:  { section: "Sport", name: "Punching bag", icon: "🥊", cost: { cloth: 25, metal: 15, gold: 25 }, trait: "tailoring", level: 2, hours: 2, xp: 100 },
      treadmill:    { section: "Sport", name: "Treadmill", icon: "🏃", cost: { metal: 40, parts: 25, copper: 2, gold: 70 }, trait: "engineering", level: 4, hours: 5, xp: 250 },
      hangingPlant: { section: "Plants", name: "Hanging plant", icon: "🌿", cost: { herbs: 10, cloth: 5, gold: 10 }, trait: null, level: 0, hours: 1, xp: 0 },
      bonsai:       { section: "Plants", name: "Bonsai", icon: "🌳", cost: { herbs: 8, seeds: 2, gold: 20 }, trait: null, level: 0, hours: 2, xp: 0 },
      monstera:     { section: "Plants", name: "Monstera", icon: "🍃", cost: { herbs: 20, seeds: 1, wood: 5, gold: 20 }, trait: null, level: 0, hours: 1, xp: 0 },
      terrarium:    { section: "Plants", name: "Terrarium", icon: "🫙", cost: { herbs: 6, metal: 3, pearl: 1, gold: 15 }, trait: null, level: 0, hours: 1, xp: 0 },
      catTree:      { section: "Pets", name: "Cat tree", icon: "🐈", cost: { wood: 30, cloth: 20, gold: 30 }, trait: "carpentry", level: 2, hours: 3, xp: 150 },
      petBed:       { section: "Pets", name: "Pet bed", icon: "🐾", cost: { cloth: 20, wool: 2, gold: 15 }, trait: "tailoring", level: 1, hours: 1, xp: 60 },
      birdcage:     { section: "Pets", name: "Birdcage", icon: "🦜", cost: { metal: 20, flowers: 5, gold: 25 }, trait: "engineering", level: 1, hours: 2, xp: 80 },
      // EVENT furniture (seasons.js, fun pass F6): NOT crafted. You get it ONLY during its
      // holiday, in Quests › Events, for event tokens (prices in RULES.events). "event" = which holiday.
      // Their section isn't in the sections list above, so the Craft app doesn't show them.
      jackOLantern: { section: "Halloween", event: "halloween", name: "Jack-o'-lantern", icon: "🎃", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      ghostPlush:   { section: "Halloween", event: "halloween", name: "Ghost plush",     icon: "👻", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      spookyCandles: { section: "Halloween", event: "halloween", name: "Spooky candles", icon: "🕯️", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      goldenPumpkin: { section: "Halloween", event: "halloween", name: "Golden pumpkin", icon: "🌟", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      xmasTree:     { section: "Christmas", event: "christmas", name: "Christmas tree",  icon: "🎄", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      giftPile:     { section: "Christmas", event: "christmas", name: "Pile of presents", icon: "🎁", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      stocking:     { section: "Christmas", event: "christmas", name: "Stocking",        icon: "🧦", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      snowGlobe:    { section: "Christmas", event: "christmas", name: "Snow globe",      icon: "🔮", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      discoBall:    { section: "New Year", event: "newyear", name: "Disco ball",         icon: "🪩", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      balloons:     { section: "New Year", event: "newyear", name: "Party balloons",     icon: "🎈", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },
      midnightClock: { section: "New Year", event: "newyear", name: "Midnight clock",    icon: "🕛", cost: {}, trait: null, level: 0, hours: 0, xp: 0 },

      // FARMHOUSE (2026-12-19): made ONLY with your back garden's harvest (no gold, no wood).
      //   harvest: true -> shows when the back garden is open, never sold in the Market, and nobody
      //                    asks for it on the "Help wanted" board. Friends can still build one for you.
      // Urban farming makes them faster, but never cheaper. Sunflowers, pumpkins and apples are
      // slow to get, so the big ones are a goal for days. Why: crops were only good for selling.
      wheatWreath: { section: "Harvest decor", harvest: true, name: "Wheat wreath", icon: "🌾", cost: { wheat: 30 }, trait: "farming", level: 1, hours: 1, xp: 50 },
      sunflowerVase: { section: "Harvest decor", harvest: true, name: "Sunflower vase", icon: "💐", cost: { sunflowers: 18 }, trait: "farming", level: 1, hours: 1, xp: 50 },
      strawRug: { section: "Harvest decor", harvest: true, name: "Straw rug", icon: "🟨", cost: { wheat: 45 }, trait: "farming", level: 1, hours: 1, xp: 50 },
      jamJars: { section: "Harvest decor", harvest: true, name: "Jam jars", icon: "🍯", cost: { strawberries: 24 }, trait: "farming", level: 1, hours: 1, xp: 50 },
      eggBasket: { section: "Harvest decor", harvest: true, name: "Egg basket", icon: "🐣", cost: { eggs: 12, wheat: 10 }, trait: "farming", level: 1, hours: 1, xp: 50 },
      carrotPlush: { section: "Farmhouse", harvest: true, name: "Carrot plush", icon: "🥕", cost: { carrots: 60 }, trait: "farming", level: 1, hours: 2, xp: 100 },
      appleBasket: { section: "Harvest decor", harvest: true, name: "Apple basket", icon: "🧺", cost: { apples: 12, wheat: 10 }, trait: "farming", level: 2, hours: 1, xp: 50 },
      harvestGarland: { section: "Harvest decor", harvest: true, name: "Harvest garland", icon: "🎊", cost: { carrots: 30, wheat: 24, pumpkins: 12 }, trait: "farming", level: 2, hours: 2, xp: 100 },
      pumpkinPouf: { section: "Farmhouse", harvest: true, name: "Pumpkin pouf", icon: "🧡", cost: { pumpkins: 30 }, trait: "farming", level: 2, hours: 2, xp: 100 },
      pumpkinLamp: { section: "Farmhouse", harvest: true, name: "Pumpkin lamp", icon: "🔶", cost: { pumpkins: 18, sunflowers: 6 }, trait: "farming", level: 2, hours: 2, xp: 100 },
      strawberryRug: { section: "Harvest decor", harvest: true, name: "Strawberry rug", icon: "🍓", cost: { strawberries: 60 }, trait: "farming", level: 2, hours: 2, xp: 100 },
      dryingRack: { section: "Harvest decor", harvest: true, name: "Drying rack", icon: "💛", cost: { wheat: 40, strawberries: 30, sunflowers: 20 }, trait: "farming", level: 3, hours: 2, xp: 100 },
      sunflowerMirror: { section: "Harvest decor", harvest: true, name: "Sunflower mirror", icon: "🌞", cost: { sunflowers: 75 }, trait: "farming", level: 3, hours: 3, xp: 150 },
      henNest: { section: "Farmhouse", harvest: true, name: "Hen on her nest", icon: "🐔", cost: { wheat: 80, eggs: 40 }, trait: "farming", level: 3, hours: 3, xp: 150 },
      haySofa: { section: "Farmhouse", harvest: true, name: "Hay bale sofa", icon: "🚜", cost: { wheat: 240 }, trait: "farming", level: 3, hours: 4, xp: 200 },
      sunflowerLamp: { section: "Farmhouse", harvest: true, name: "Sunflower lamp", icon: "🌼", cost: { sunflowers: 100 }, trait: "farming", level: 4, hours: 4, xp: 200 },
      pottedApple: { section: "Farmhouse", harvest: true, name: "Potted apple tree", icon: "🍏", cost: { apples: 30, fertilizer: 6 }, trait: "farming", level: 4, hours: 4, xp: 200 },
      preserveShelf: { section: "Farmhouse", harvest: true, name: "Preserves shelf", icon: "🥫", cost: { wheat: 60, strawberries: 60, carrots: 60, milk: 14 }, trait: "farming", level: 4, hours: 5, xp: 250 },
      harvestTable: { section: "Farmhouse", harvest: true, name: "Harvest table", icon: "🥧", cost: { wheat: 150, carrots: 60, pumpkins: 40, apples: 18 }, trait: "farming", level: 5, hours: 6, xp: 300 },
      farmBed: { section: "Farmhouse", harvest: true, name: "Farmhouse bed", icon: "🛌", cost: { wheat: 180, sunflowers: 100, strawberries: 100 }, trait: "farming", level: 5, hours: 8, xp: 400 },
    },
  },

  // Yard decorations: bought in the Craft app's Yard tab, placed right away (no timer).
  // You can have many of each, up to "max" in total.
  // Plants need materials from Gardening, so gardeners have customers.
  decorations: {
    max: 50,
    sections: ["Flowers & trees", "Outdoor fun", "Yard decor"],   // the Craft app's Yard tab
    items: {
      // Flowers & trees
      flowers:    { section: "Flowers & trees", name: "Flower bed",  icon: "🌷", cost: { flowers: 8, gold: 10 } },
      roses:      { section: "Flowers & trees", name: "Rose bush",   icon: "🌹", cost: { flowers: 12, herbs: 4, seeds: 1, gold: 20 } },
      sunflowers: { section: "Flowers & trees", name: "Sunflowers",  icon: "🌻", cost: { flowers: 10, crops: 5, seeds: 1, gold: 15 } },
      bush:       { section: "Flowers & trees", name: "Bush",        icon: "🌿", cost: { herbs: 6, gold: 15 } },
      tree:       { section: "Flowers & trees", name: "Tree",        icon: "🌳", cost: { herbs: 10, wood: 10, seeds: 2, gold: 60 } },
      pineTree:   { section: "Flowers & trees", name: "Pine tree",   icon: "🌲", cost: { herbs: 12, wood: 12, seeds: 2, gold: 70 } },
      // Outdoor fun
      bench:      { section: "Outdoor fun", name: "Bench",      icon: "🪑", cost: { wood: 25, metal: 5, gold: 30 } },
      grill:      { section: "Outdoor fun", name: "BBQ grill",  icon: "🍖", cost: { metal: 25, gold: 50 } },
      pond:       { section: "Outdoor fun", name: "Fish pond",  icon: "🐟", cost: { fish: 5, metal: 5, pearl: 1, gold: 60 } },
      birdbath:   { section: "Outdoor fun", name: "Bird bath",  icon: "🐦", cost: { metal: 15, gold: 25 } },
      doghouse:   { section: "Outdoor fun", name: "Doghouse",   icon: "🐶", cost: { wood: 40, cloth: 5, gold: 40 } },
      // Yard decor
      gnome:      { section: "Yard decor", name: "Gnome",       icon: "🧙", cost: { metal: 5, gold: 40 } },
      flamingo:   { section: "Yard decor", name: "Flamingo",    icon: "🦩", cost: { metal: 5, gold: 25 } },
      fence:      { section: "Yard decor", name: "Fence",       icon: "🚧", cost: { wood: 15, gold: 5 } },
      lampPost:   { section: "Yard decor", name: "Garden lamp", icon: "🏮", cost: { metal: 15, parts: 5, gold: 30 } },
      // NEW YARD THINGS (2026-12-12)
      appleTree:      { section: "Flowers & trees", name: "Apple tree", icon: "🍎", cost: { herbs: 12, wood: 10, crops: 10, seeds: 2, gold: 80 } },
      cherryTree:     { section: "Flowers & trees", name: "Cherry blossom", icon: "🌸", cost: { herbs: 12, wood: 10, flowers: 10, seeds: 2, gold: 80 } },
      vegetablePatch: { section: "Flowers & trees", name: "Vegetable patch", icon: "🥕", cost: { wood: 15, crops: 15, seeds: 1, gold: 30 } },
      lavender:       { section: "Flowers & trees", name: "Lavender", icon: "💜", cost: { flowers: 10, herbs: 6, gold: 15 } },
      hammock:        { section: "Outdoor fun", name: "Hammock", icon: "🏝️", cost: { cloth: 30, wood: 20, gold: 40 } },
      firePit:        { section: "Outdoor fun", name: "Fire pit", icon: "🔥", cost: { metal: 20, wood: 15, gold: 40 } },
      swing:          { section: "Outdoor fun", name: "Swing set", icon: "🎠", cost: { wood: 40, metal: 10, gold: 50 } },
      picnicTable:    { section: "Outdoor fun", name: "Picnic table", icon: "🧺", cost: { wood: 40, cloth: 10, gold: 35 } },
      sandbox:        { section: "Outdoor fun", name: "Sandbox", icon: "🏖️", cost: { wood: 20, crops: 10, gold: 20 } },
      sunLounger:     { section: "Outdoor fun", name: "Sun lounger", icon: "😎", cost: { wood: 20, cloth: 15, gold: 30 } },
      stringLights:   { section: "Yard decor", name: "String lights", icon: "💡", cost: { metal: 10, parts: 10, copper: 1, gold: 30 } },
      windChime:      { section: "Yard decor", name: "Wind chime", icon: "🎐", cost: { metal: 8, pearl: 1, gold: 20 } },
      birdhouse:      { section: "Yard decor", name: "Birdhouse", icon: "🏠", cost: { wood: 15, flowers: 3, gold: 15 } },
      fountain:       { section: "Yard decor", name: "Fountain", icon: "⛲", cost: { metal: 30, pearl: 2, gold: 90 } },
      stonePath:      { section: "Yard decor", name: "Stepping stones", icon: "🪨", cost: { metal: 6, crops: 4, gold: 10 } },
      gardenArch:     { section: "Yard decor", name: "Rose arch", icon: "🌹", cost: { wood: 25, flowers: 15, seeds: 1, gold: 45 } },
      // HOUSE LEVEL decorations (2026-12-12): a bigger house opens grander things for the yard
      porchSwing:     { section: "Outdoor fun", name: "Porch swing", icon: "🪢", cost: { wood: 40, cloth: 20, metal: 10, gold: 80 }, need: { house: 2 } },
      topiary:        { section: "Flowers & trees", name: "Topiary", icon: "🌳", cost: { herbs: 20, seeds: 2, gold: 120 }, need: { house: 3 } },
      gazebo:         { section: "Outdoor fun", name: "Gazebo", icon: "⛩️", cost: { wood: 120, metal: 30, oak: 4, amber: 2, gold: 400 }, need: { house: 4 } },
      statue:         { section: "Yard decor", name: "Statue", icon: "🗿", cost: { metal: 60, pearl: 3, coral: 2, gold: 800 }, need: { house: 5 } },
      grandFountain:  { section: "Yard decor", name: "Grand fountain", icon: "⛲", cost: { metal: 120, pearl: 6, coral: 3, gears: 2, gold: 1500 }, need: { house: 5 } },
      // EVENT decorations (seasons.js): only during their holiday, in Quests › Events
      scarecrow:  { section: "Halloween", event: "halloween", name: "Scarecrow",       icon: "🌾", cost: {} },
      snowman:    { section: "Christmas", event: "christmas", name: "Snowman",         icon: "⛄", cost: {} },
      reindeer:   { section: "Christmas", event: "christmas", name: "Light-up reindeer", icon: "🦌", cost: {} },
      fireworks:  { section: "New Year",  event: "newyear",   name: "Fireworks box",   icon: "🎆", cost: {} },
      partyLights: { section: "New Year", event: "newyear",   name: "Party lanterns",  icon: "🎐", cost: {} },
      // WEEKLY PRIZES (weekly-goal.js): only when your street reaches its weekly goal and you helped
      wishingWell:  { section: "Street prizes", event: "street", name: "Wishing well",  icon: "⛲", cost: {} },
      flowerCart:   { section: "Street prizes", event: "street", name: "Flower cart",   icon: "🌷", cost: {} },
      streetFlag:   { section: "Street prizes", event: "street", name: "Street flag",   icon: "🚩", cost: {} },
      neighborSign: { section: "Street prizes", event: "street", name: "Good neighbors sign", icon: "🪧", cost: {} },
    },
  },

  // Market: buy and sell materials for gold, in lots of "lot".
  // Buying costs more than selling gives back (the market keeps the difference).
  // Later, players will sell to EACH OTHER here (checked by the server).
  //   amounts  -> how many you can buy or sell at once ("lot" = the one chosen at first)
  //   commerce -> each Commerce level (study it): sell for 5% more, buy for 2% less. Selling always pays less than buying costs.
  //   gardenDay -> your back garden's harvest sells at full price until it made this much gold today; after that,
  //               × gardenAfter. Why: 12 busy beds made more gold than working. (A quiet garden never notices.)
  market: {
    lot: 10,
    amounts: [1, 5, 10, 50],
    commerce: { sell: 0.05, buy: 0.02 },
    gardenDay: 120,
    gardenAfter: 0.5,
    sections: {
      "Building materials": ["wood", "metal", "parts", "cloth"],
      "Nature": ["herbs", "flowers"],
      "Food": ["fish", "crops"],
    },
    prices: {   // gold for ONE unit: [buy, sell]
      wood: [3, 1], metal: [4, 2], parts: [6, 3], cloth: [4, 2],
      herbs: [3, 1], flowers: [3, 1], fish: [5, 2], crops: [2, 1],
    },
    // The furniture SHOP (Market app, Room and Yard tabs): ready-made, delivered at once,
    // no trait level, no timer. Gold ONLY, and MUCH more than crafting (decided 2026-12-11),
    // so making things at home is the smart way. Blueprint furniture is never sold.
    //   priceMultiplier -> × what it's worth (see getShopPrice)
    shop: { priceMultiplier: 4, roundTo: 5 },
  },

  // Professions: your job. Everyone starts as a freelancer.
  // Winning an election makes the role your profession (election.js).
  //   pay -> work pays this many times more (you still work from home)
  // City buildings open careers, a different thing: RULES.careers below.
  professions: {
    freelancer: { name: "Freelancer",       icon: "💻", pay: 1 },
    leader:     { name: "Community Leader", icon: "📣", pay: 1.15 },
    mayor:      { name: "Mayor",            icon: "🏛️", pay: 1.3 },
  },

  // ELECTIONS (election.js). The same calendar for every player, from the clock.
  //   mandateDays  -> how long a mandate lasts, in game days
  //   campaignDays -> candidacy and voting open this many days BEFORE each mandate
  //   messageMax   -> a candidate's "why vote for me" message, in characters
  //   heartsPerVoteWeight -> made-up voters like helpful players: every N hearts
  //                   make a candidate as likely to be picked as one extra candidate
  // Most votes wins. A tie goes to whoever applied first.
  //   open         -> false = no elections for now (2026-12-19: too few players for a mayor). The code stays,
  //                   ready for later. To open them again: true, and put this back in "unlocks", at level 8:
  //                   { id: "elections", level: 8, icon: "city", name: "Elections", text: "Run for Mayor or Community Leader, and vote." },
  elections: {
    open: false,
    mandateDays: 14,
    campaignDays: 3,
    messageMax: 256,
    heartsPerVoteWeight: 20,
    roles: {
      mayor:  { name: "Mayor", where: "city",
        description: "Runs the city: uses the city storage for buildings, sets taxes and buffs." },
      leader: { name: "Community Leader", where: "neighborhood",
        description: "Speaks for the neighborhood: asks the mayor for funds, buffs and help." },
    },
  },

  // "About me" text at the bottom of your profile
  bio: { maxLength: 256 },

  // CHAT (chat.js): 4 channels. Local = the people in the same house.
  //   maxLength       -> characters per message
  //   cooldownSeconds -> wait this long between two messages (no spam)
  //   keep            -> messages kept per channel (older ones disappear)
  //   collapsedLines  -> lines shown when the chat box is closed
  //   npcSeconds      -> made-up players say something about every N seconds
  chat: {
    maxLength: 200,
    cooldownSeconds: 2,
    keep: 50,
    collapsedLines: 3,
    // Playtest 2 ("too many NPC messages"): about 5× calmer than before. When you play online,
    // the Neighborhood and Global channels are REAL players only (chat.js).
    npcSeconds: { local: 60, neighborhood: 150, city: 120, global: 120 },
  },

  // DIRECT MESSAGES (messages.js)
  //   keep         -> messages kept per conversation
  //   replySeconds -> made-up players answer after [min, max] seconds
  // Messages from people who aren't your friends go to a "Requests" folder:
  // no red number, no pop-up (so famous players aren't flooded).
  messages: {
    maxLength: 300,
    cooldownSeconds: 1,
    keep: 50,
    replySeconds: [3, 8],
    anaReplySeconds: 1.5,   // Ana (ana-chat.js), your guide, answers right away
  },

  // FRIENDS (friends.js). A friend request must be ACCEPTED by the other player.
  //   max            -> friends per player
  //   maxPendingSent -> requests you can have waiting at the same time
  //   answerSeconds  -> made-up players answer your request after [min, max] seconds
  //   npcRequestHours -> a made-up NEIGHBOR (only from your street) asks to be your friend at most once in
  //                      this many hours, one at a time, and never again after a "no"
  friends: {
    max: 100,
    maxPendingSent: 20,
    answerSeconds: [5, 15],
    npcRequestHours: 120,     // 2026-12-23: about one every 5 days (was 48 hours, and every 15 minutes before that)
  },

  // MEDICINE (Market › Meds). Always sold there (players' feedback 2026-12-15: before, the city
  // needed a Pharmacy building, so a sick new player could only wait).
  // Each medicine cures one health state at once.
  pharmacy: {
    medicine: { name: "Medicine", cures: "sick",      price: 20 },
    vitamins: { name: "Vitamins", cures: "exhausted", price: 15 },   // ("Energy drink" before: now those speed up timers)
    bandage:  { name: "Bandage",  cures: "injured",   price: 15 },
  },

  // RANKINGS (ranking.js, supabase/08-rankings.sql): the top 10 of all real players.
  //   group -> "games" = your best score in a mini-game, "players" = how you are now
  //   most  -> the most that's possible (the server has the same list and refuses more)
  //   how   -> how the score works    unit or icon -> what's next to the number    picture -> in the list
  rankings: {
    refreshSeconds: 30,   // how long a loaded top 10 stays fresh
    boards: {
      level:      { group: "players", name: "Highest level",   picture: "study",      most: 1e8, how: "All your skills' XP together." },
      gold:       { group: "players", name: "Richest",         picture: "gold",       most: 1e8, icon: "gold", how: "The gold you have right now." },
      hearts:     { group: "players", name: "Biggest heart",   picture: "heart",      most: 1e8, icon: "heart", how: "Hearts from helping others." },
      donations:  { group: "players", name: "Most generous",   picture: "storage",    most: 1e9, icon: "gold", how: "What you gave to the city's buildings, worth in gold." },
      comfort:    { group: "players", name: "Coziest home",    picture: "myhome",     most: 1e5, unit: "comfort", how: "Your home's comfort." },
      collection: { group: "players", name: "Best collector",  picture: "collection", most: 1000, unit: "found", how: "Things in your Collection." },
      clicks:     { group: "players", name: "Fastest fingers", picture: "craft",      most: 1e9, unit: "clicks", how: "Every click that made something go faster." },
      match:      { group: "games", name: "Sort the harvest", picture: "crops",   most: 1000, unit: "tiles",   how: "Tiles cleared in one game. Combos count!" },
      timing:     { group: "games", name: "Reel it in!",      picture: "fish",    most: 500,  unit: "points",  how: "Up to 100 points a try: the closer to the middle, the more." },
      chop:       { group: "games", name: "Timber!",          picture: "wood",    most: 300,  unit: "logs",    how: "Logs chopped in one game." },
      catch:      { group: "games", name: "Catch it!",        picture: "parts",   most: 60,   unit: "caught",  how: "Good parts caught in one game." },
      whack:      { group: "games", name: "Shoo the pests!",  picture: "flowers", most: 60,   unit: "shooed",  how: "Pests shooed in one game." },
      // With friends (2026-12-18). fourRow: "server" = the server counts it from the games, the browser never sends it
      fourRow:    { group: "together", name: "Four in a Row",  picture: "rowBoard", most: 1e6, unit: "wins", server: true, how: "Four in a Row wins. Short games (less than 7 moves) don't count." },
      cook:       { group: "together", name: "Best cooks",     picture: "cookPot",  most: 60,  unit: "dishes",  how: "The most dishes in one game of Cook Together." },
      memory:     { group: "games", name: "Bargain pairs",    picture: "cloth",   most: 125,  unit: "points",  how: "10 points a pair. All found? +1 for every second left." },
      // Streets (2026-12-18, friends' feedback: "work for something bigger than you"). "street" = the
      // server adds up the whole street (supabase/18-street-names-scores.sql); the browser never sends it.
      streetCozy:   { group: "streets", name: "Coziest street",      picture: "myhome", most: 1e9, unit: "cozy",   server: true, street: true,
        how: "Everyone's home comfort (the average, so small streets can win too) + the park you build together: +150 for each finished park thing." },
      streetHearts: { group: "streets", name: "Most helpful street", picture: "heart",  most: 1e9, icon: "heart", server: true, street: true,
        how: "All the hearts the people on the street earned by helping others." },
    },
  },

  // STREET NAMES (2026-12-18): the street's host can name it. The same rules are in
  // supabase/18-street-names-scores.sql, which is what really decides.
  streetNames: { min: 3, max: 24, parkPoints: 150 },

  // SPEED UP (speedup.js, players' feedback 2026-12-15): make what you're doing end sooner.
  //   click: each click takes off "gameSeconds" (seconds of a real-time hour), but never more than
  //     maxSharePerClick of the whole (so a 2-minute timer still needs about 50 clicks).
  //     So: up to 25 minutes = 100 clicks to finish. Longer = 15 seconds a click.
  //     maxShare: clicks can take off 80% of the whole time, no more (user's decision, 2026-12-16; it had
  //     no limit for a day). The rest: wait, play the mini-game, or use energy drinks (they have no limit).
  //     maxPerSecond: more clicks than this don't count (auto-clickers).
  //   minigameSharePerPoint: 10 points (a perfect game) = 30% of the whole time.
  //   drinks: "hours" off the timer. The price is 40+ gold an hour: MORE than most players can
  //     earn in that hour, so buying drinks just to earn gold is never a money machine.
  speedUp: {
    click: { gameSeconds: 15, maxSharePerClick: 0.01, maxShare: 0.8, maxPerSecond: 12, sceneBoostMs: 250 },
    minigameSharePerPoint: 0.03,
    drinks: {
      small:  { name: "Small energy drink", rarity: "common",    hours: 0.5, price: 25 },
      medium: { name: "Energy drink",       rarity: "uncommon",  hours: 1,   price: 45 },
      big:    { name: "Big energy drink",   rarity: "rare",      hours: 2,   price: 85 },
      mega:   { name: "Mega energy drink",  rarity: "legendary", hours: 6,   price: 240 },
    },
  },

  // DAILY MISSIONS (daily.js, players' feedback 2026-12-15): 3 easy things a day, one from each group.
  //   target  -> how many times    unlock -> only when this part of the game is open (RULES.unlocks)
  //   rewards -> for one mission of that group (like the first steps; drink = an energy drink)
  //   bonus   -> when all 3 are done
  dailyMissions: {
    groups: {
      play: [
        { id: "trip",     icon: "🚌", text: "Go on a trip",                  target: 1 },
        { id: "craft",    icon: "🔨", text: "Craft a piece of furniture",    target: 1 },
        { id: "work",     icon: "💼", text: "Finish a work shift",           target: 1 },
        { id: "minigame", icon: "🎮", text: "Play a mini-game",              target: 1 },
        { id: "clicks",   icon: "👆", text: "Click to speed something up",   target: 30 },
        { id: "study",    icon: "📚", text: "Finish a study session",        target: 1, unlock: "study" },
      ],
      home: [
        { id: "collect",  icon: "📦", text: "Empty your storage crate",      target: 1 },
        { id: "decorate", icon: "🛋️", text: "Move something in edit mode",   target: 1 },
        { id: "look",     icon: "👕", text: "Change something in your look", target: 1 },
        { id: "pet",      icon: "🐾", text: "Click your pet to pet it",      target: 3 },
        { id: "cook",     icon: "🍳", text: "Cook a dish",                   target: 1, unlock: "food" },
        { id: "harvest",  icon: "🥕", text: "Harvest beds in your back garden", target: 3, unlock: "garden" },
      ],
      social: [
        { id: "visit",    icon: "🏡", text: "Visit other people's houses",   target: 2 },
        { id: "like",     icon: "❤️", text: "Like somebody's house",         target: 1 },
        { id: "leaf",     icon: "🍂", text: "Sweep leaves in any yard",      target: 3 },
        { id: "chat",     icon: "💬", text: "Say something in the chat",     target: 1 },
        { id: "waterFor", icon: "💧", text: "Water somebody's garden",       target: 2, unlock: "garden" },
      ],
    },
    rewards: {
      play:   { gold: 10, drink: "small" },
      home:   { gold: 20 },
      social: { gold: 20 },
    },
    bonus: { gold: 30, drink: "medium" },
  },

  // Your name, shown over your house in the neighborhood.
  // Only letters, numbers, spaces, "_" and "-" (checked in state.js).
  playerName: { minLength: 2, maxLength: 16 },

  // LAST LOGIN: everyone can see when a player last played.
  //   awayDays     -> after this many days without playing: "Away" (yellow)
  //   inactiveDays -> after this many: "Inactive" (grey). Later, their house
  //                   gets packed into storage and the lot frees up (IDEAS.md)
  //   freeLotDays  -> after this many, the house leaves the map and the lot
  //                   shows "Free". Their data is kept for when they return.
  //   logSize      -> how many of your last logins the Profile shows
  activity: { awayDays: 3, inactiveDays: 14, freeLotDays: 30, logSize: 10 },

  // Neighborhood: up to 10 houses (yours + 9 neighbors).
  neighborhood: { houses: 10 },

  // WEATHER: the same for everyone (it comes from the clock, not the save).
  // It changes every "hours" game hours. "chance" = how often each one comes.
  weather: {
    hours: 6,   // the weather changes every 6 hours
    types: {
      sunny:  { name: "Sunny",  chance: 0.40 },
      cloudy: { name: "Cloudy", chance: 0.25 },
      rainy:  { name: "Rainy",  chance: 0.20 },
      windy:  { name: "Windy",  chance: 0.15 },
    },
  },

  // NATURAL DISASTERS: when the weather changes, a bad storm can hit ONE
  // house in the neighborhood (any house, yours too). It stays damaged
  // until someone repairs it. Later the MAYOR helps with city resources.
  //   weather -> which weather can cause it
  //   chance  -> chance per weather change
  //   repair  -> what fixing it costs (anyone can pay: neighbors help each other)
  disasters: {
    flood:     { name: "Flood",     weather: "rainy", chance: 0.15, repair: { wood: 20, cloth: 15, gold: 30 } },
    hurricane: { name: "Hurricane", weather: "windy", chance: 0.15, repair: { wood: 30, metal: 15, parts: 5, gold: 50 } },
  },
  // Repairing a NEIGHBOR's house gives you XP in this trait (helping is rewarded)
  repairXp: { trait: "carpentry", xp: 60 },

  // FRIENDSHIP POINTS (hearts): earned ONLY by helping other players.
  // The "Neighborhood Friend" ranking (phone) sorts players by them.
  // Later: crafting for a friend, gifts, visits...
  friendship: {
    leaf: 1,       // cleaning one leaf in a neighbor's yard
    repair: 20,    // repairing a neighbor's house after a disaster
  },

  // THE QUEST BOARD (quests.js): the DAILY reason to log in.
  // Every day, neighbors post 3 requests. Bring what they ask for:
  // gold + hearts (helping = hearts). Finish all 3 for a daily bonus.
  //   dayHours    -> a new board every N game hours (24 = once a day)
  //   swapsPerDay -> you can swap a request you don't like for a new one
  //   tiers       -> request 1 is easy, 2 medium, 3 hard:
  //                  asks = how many different things, amount = [min, max] of each,
  //                  special = [min, max] of a special material (only from trips!),
  //                  gold = reward × what it would cost in the Market (always better than selling)
  //   specialValue -> gold value of one special material, for the reward
  //   bonus       -> all 3 done today: extra gold + random special materials
  quests: {
    dayHours: 24,
    resetHour: 4,     // the new day starts at 4:00 (local time) in real time
    swapsPerDay: 1,
    asks: ["wood", "metal", "parts", "herbs", "flowers", "fish", "crops", "cloth"],
    // (F7: the reward is about what the things COST in the Market, so buying them to deliver
    //  is NOT a money machine anymore; you win when you gathered them yourself. Harder = more.)
    //   extra -> gold on top, so a Hard request always pays the most
    // (2026-12-20: the board gave more than a third of all gold, 375 a day. Now about 280: still the best hour of the day.)
    tiers: [
      { name: "Easy",   asks: 1, amount: [8, 15],  special: null,   gold: 0.8, extra: 5,  hearts: 2 },
      { name: "Medium", asks: 2, amount: [8, 18],  special: null,   gold: 0.8, extra: 10, hearts: 3 },
      { name: "Hard",   asks: 2, amount: [10, 20], special: [2, 3], gold: 0.8, extra: 25, hearts: 5 },
    ],
    specialValue: 20,
    bonus: { gold: 30, specials: 3 },
    // With a back garden: this often an Easy or Medium request is for something that grows there
    gardenChance: 0.4,
    gardenAsks: { carrots: [6, 12], wheat: [6, 12], strawberries: [5, 9], sunflowers: [4, 8], pumpkins: [3, 6], apples: [3, 6], eggs: [3, 6], milk: [2, 3] },
  },

  // HELP WANTED: neighbors hire a specialist (help-jobs.js, social core step S2)
  // Every day, 3 neighbors post a job on the board: "Build my arcade, I need Engineering 5".
  // THEY pay the materials; you bring your trait LEVEL and your TIME (the job is your one activity).
  //   tiers        -> one job per tier each day: the recipe's level is in "levels" [min, max]
  //                   (the Expert job is often above your level: something to grow toward)
  //   minTipPerHour-> the smallest tip anyone may offer (gold per game hour of work)
  //   tipExtra     -> neighbors offer the minimum + up to 50% more
  //   xpShare      -> your XP = the recipe's XP × this (like crafting it yourself, without the materials)
  //   fasterPerLevel / maxFaster -> each level ABOVE the one needed: 10% faster (at most 50%)
  //   friendship / hearts -> what helping gives you with that neighbor and in the ranking
  helpJobs: {
    tiers: [
      { name: "Small",  levels: [1, 2] },
      { name: "Big",    levels: [3, 4] },
      { name: "Expert", levels: [5, 6] },
    ],
    minTipPerHour: 10,
    tipExtra: 0.5,
    xpShare: 1,
    fasterPerLevel: 0.1,
    maxFaster: 0.5,
    friendship: 3,
    hearts: 3,
  },

  // HOLIDAY DECORATIONS (S4 leftover, 2026-12-12): during each holiday event, the street decorates
  // TOGETHER, next to the normal project. Neighbors give up to npcShare over npcFillHours; the rest
  // needs you. When it's done: the whole street lights up (the map and every yard), and everyone
  // who gave gets event tokens and hearts. Every event (and every year) starts fresh.
  holidayProject: {
    npcShare: 0.6,
    npcFillHours: 48,
    giveSteps: [5, 20],
    reward: { tokens: 40, hearts: 5 },
    events: {
      halloween: { name: "Spooky street",     icon: "🎃", text: "Pumpkins on every step, cobwebs on the lamps.", needs: { crops: 60, cloth: 30, wood: 30 } },
      christmas: { name: "Winter lights",     icon: "🎄", text: "Lights over the street and a big tree in the park.", needs: { parts: 40, wood: 60, herbs: 40 } },
      newyear:   { name: "New Year's party",  icon: "🎆", text: "Lanterns, flags and fireworks at midnight.", needs: { metal: 40, parts: 30, flowers: 40 } },
    },
  },

  // STREET PROJECTS: the street builds something together (street.js, social core steps S3-S4)
  // One project at a time. The park comes first; after each project, the street VOTES for the next.
  // Each stage needs materials from different traits. Your neighbors chip in over time, but
  // only up to "npcShare" of each material: the rest needs YOU (helping always matters).
  // Stages with "build" also need a specialist: you (if you have the level), or a neighbor.
  //   npcFillHours -> game hours for the neighbors to give their whole share
  //   giveSteps    -> the "Give" buttons
  //   rewardGold   -> when a stage is done: gold back for each point you gave (a point = what
  //                   the material costs in the Market), so giving costs you something, but not all
  //   heartsPer    -> +1 heart for every this many points you gave (at most maxHearts)
  //   buildPoints / buildXpPerHour -> building a stage yourself
  //   voteHours    -> how long the street votes for the next project
  //   visit        -> once a day in the park: +friendship with each neighbor there, +hearts
  //   effect       -> what a finished project does for everyone on the street:
  //     safeTrips: bad health risks on trips × (1 - x) · fewerStorms: disaster chance × (1 - x)
  //     garden: free things once a day · fasterTrips: trip time × (1 - x) · visitHearts: + on park visits
  streetProjects: {
    npcShare: 0.6,
    npcShareLess: 0.1,   // on a shared street: this much less for every real neighbor (the same numbers are in supabase/20-shared-street.sql)
    npcFillHours: 72,
    giveSteps: [5, 20],
    rewardGold: 0.3,
    heartsPer: 40,
    maxHearts: 10,
    buildPoints: 150,
    buildXpPerHour: 50,
    voteHours: 12,
    visit: { friendship: 1, hearts: 1 },
    first: "park",
    projects: {
      park: {
        name: "The park", icon: "🌳", text: "Turn the junk lot at the bottom of the street into a park.",
        effect: {}, effectText: "A park to meet your neighbors every day (+friendship, +hearts).",
        stages: [
          { id: "clean",      name: "Clean the lot",     icon: "🧹", needs: { metal: 40, parts: 20 },
            text: "Haul away the old tires and junk. Everyone can help!" },
          { id: "paths",      name: "Paths and benches", icon: "🪑", needs: { wood: 120, metal: 30, herbs: 30 },
            build: { trait: "carpentry", level: 3, hours: 4 }, text: "Stone paths, grass and benches to sit with neighbors." },
          { id: "playground", name: "Playground",        icon: "🛝", needs: { wood: 80, metal: 80, parts: 60 },
            build: { trait: "engineering", level: 4, hours: 6 }, text: "A slide and swings. The street gets louder (in a good way)." },
          { id: "pond",       name: "Pond and fountain", icon: "⛲", needs: { metal: 60, parts: 80, flowers: 60, fish: 30 },
            build: { trait: "engineering", level: 5, hours: 8 }, text: "A pond with fish and a fountain in the middle." },
          { id: "dogpark",    name: "Dog park",          icon: "🐕", needs: { wood: 150, crops: 60, cloth: 40 },
            build: { trait: "carpentry", level: 5, hours: 8 }, text: "A fenced corner where pets play together." },
        ],
      },
      lamps: {
        name: "Street lamps", icon: "💡", text: "Lamps along both streets, and one in front of every yard.",
        effect: { safeTrips: 0.3 }, effectText: "Safer trips: 30% fewer bad surprises (sick, hurt, tired).",
        stages: [
          { id: "poles",  name: "Lamp posts", icon: "🏗️", needs: { metal: 60, wood: 20 }, text: "Dig the holes and put up the posts." },
          { id: "wires",  name: "Wiring",     icon: "🔌", needs: { parts: 60, metal: 30 },
            build: { trait: "engineering", level: 3, hours: 4 }, text: "Cables under the sidewalk. Careful!" },
          { id: "lights", name: "Lights on!", icon: "💡", needs: { parts: 40, cloth: 20 },
            build: { trait: "engineering", level: 4, hours: 4 }, text: "Bulbs and covers. Then the big moment: switch on!" },
        ],
      },
      drains: {
        name: "Storm safety", icon: "🌊", text: "Drains on the street and a row of windbreak trees.",
        effect: { fewerStorms: 0.5 }, effectText: "Storms damage houses half as often.",
        stages: [
          { id: "drains", name: "Drains",           icon: "🕳️", needs: { metal: 50, parts: 30 }, text: "Grates on the road so the rain goes away." },
          { id: "trees",  name: "Windbreak trees",  icon: "🌲", needs: { wood: 60, herbs: 40 },
            build: { trait: "carpentry", level: 3, hours: 4 }, text: "A row of young trees, with stakes to hold them." },
          { id: "beds",   name: "Flower beds",      icon: "🌷", needs: { herbs: 40, flowers: 40, crops: 20 }, text: "Roots hold the soil when it rains." },
        ],
      },
      garden: {
        name: "Community garden", icon: "🥕", text: "Garden beds in the park that everyone can pick from.",
        effect: { garden: { herbs: 8, flowers: 8, crops: 8 } }, effectText: "Pick free herbs, flowers and crops once a day.",
        stages: [
          { id: "beds",   name: "Raised beds", icon: "🪵", needs: { wood: 40, crops: 20 }, text: "Wooden boxes full of good soil." },
          { id: "plant",  name: "Planting",    icon: "🌱", needs: { herbs: 40, flowers: 30 },
            build: { trait: "carpentry", level: 2, hours: 3 }, text: "Seeds in rows, a little fence against the dogs." },
          { id: "water",  name: "Water barrel", icon: "🛢️", needs: { metal: 30, fish: 20 }, text: "Rain water, and fish scraps for the soil." },
        ],
      },
      busStop: {
        name: "Bus stop upgrade", icon: "🚏", text: "A sign, a bench and a roof for the street's bus stop.",
        effect: { fasterTrips: 0.1 }, effectText: "A timetable and a comfy wait: trips are 10% shorter.",
        stages: [
          { id: "sign",  name: "Timetable sign", icon: "🪧", needs: { metal: 40, wood: 30 }, text: "Know when the bus comes." },
          { id: "bench", name: "A bench",        icon: "🪑", needs: { wood: 40, cloth: 30 },
            build: { trait: "carpentry", level: 3, hours: 4 }, text: "A comfy bench with cushions." },
          { id: "roof",  name: "A roof",         icon: "🏠", needs: { parts: 40, metal: 20 },
            build: { trait: "engineering", level: 4, hours: 4 }, text: "No more waiting in the rain." },
        ],
      },
      monument: {
        name: "Clock tower", icon: "🕰️", text: "A clock tower in the park: the pride of the street.",
        effect: { visitHearts: 1 }, effectText: "Your names on it, and +1 more heart from each park visit.",
        stages: [
          { id: "base",  name: "The base",   icon: "🧱", needs: { metal: 80, wood: 40 }, text: "A strong base of stone and metal." },
          { id: "tower", name: "The tower",  icon: "🗼", needs: { parts: 80, metal: 40 },
            build: { trait: "engineering", level: 5, hours: 6 }, text: "Gears, a bell and the clock itself." },
          { id: "plaque", name: "The plaque", icon: "🏆", needs: { wood: 60, flowers: 40, cloth: 30 },
            build: { trait: "carpentry", level: 5, hours: 6 }, text: "The names of everyone who built the street." },
        ],
      },
    },
  },

  // THE WEEKLY MISSION, TOGETHER (weekly-goal.js, 2026-12-18): "donate 120 materials". It counts the HELP,
  // and everybody's own gifts come from their own effort: nobody depends on the neighbors.
  // All but the gold and the prizes are also in supabase/22-weekly-together.sql (the server decides): change both.
  //   perHelper   -> the street's number: this much for each person who helped last week, at most maxGoal
  //   a material counts 1, helping a neighbor counts helpGives (helpsPerDay times a day), building a stage buildCounts
  //   steps       -> YOUR gifts: at 10, 20 and 30. stepGold = gold for each; the last one is the week's decoration
  //   extraEvery  -> want to do more? extraGold for every 20 more, maxExtras times
  //   togetherGold-> the street reached its number: for everyone who helped
  weekly: { perHelper: 30, maxGoal: 240, helpsPerDay: 3, helpGives: 5, buildCounts: 20,
            steps: [10, 20, 30], stepGold: [50, 100, 0], extraEvery: 20, extraGold: 40, maxExtras: 5, togetherGold: 150,
            prizes: ["wishingWell", "flowerCart", "streetFlag", "neighborSign"] },

  // NEIGHBORS WHO PLAY (npcs.js, social core step S5): the made-up neighbors act like real players.
  //   levelUpDays   -> a neighbor gets +1 level in their specialty every this many game days (max 10)
  //   requestHours  -> when each of the 3 daily requests is posted (game hours after the 4am reset)
  //   giftChance    -> each new day: the chance a friend (friendship level 1+) sends you a gift
  //   giftAmount    -> [base, + per friendship level] of their specialty's material
  //   trades        -> offers per day; you get "bonus" more value than you give (a good deal)
  //   ask           -> you post "I need 20 cloth": a neighbor delivers it for this share of the
  //                    Market price, after waitHours [min, max]
  npcs: {
    houseUpDays: 12,   // made-up neighbors build a room every this many days (up to a mansion)
    levelUpDays: 6,
    maxLevel: 10,
    requestHours: [0, 4, 9],
    giftChance: 0.5,
    giftAmount: [4, 3],
    trades: { perDay: 1, amount: [10, 20], bonus: 0.2 },
    ask: { amounts: [10, 20, 40], rareAmounts: [1, 2], priceShare: 0.8, waitHours: [1, 3] },   // rareAmounts: S1
  },

  // HIRE A HELPER: you hire a specialist to build what you can't (hire.js, S2 part 2)
  // You pay the materials + a tip when you post (held, never lost: refunded if nobody comes).
  //   tipSteps     -> the tips you can offer: the minimum (helpJobs.minTipPerHour) × these
  //   waitHours    -> [min, max] game hours until someone on the street accepts
  //   inviteWaitHours -> a direct invite to one specialist: they come faster
  //   expireHours  -> nobody came? Everything back after this long
  //   togetherFaster -> while you're at home with the helper: 20% faster
  //   togetherShare / togetherHearts -> home for at least 25% of the job: +2 hearts and friendship
  //   helperFriendship -> a helper likes being hired (friendship with them)
  //   npcLevels    -> [min, max]: a made-up neighbor's level in their specialty
  hiring: {
    tipSteps: [1, 1.25, 1.5, 2],
    waitHours: [1, 3],
    inviteWaitHours: 0.5,
    expireHours: 24,
    // REAL friends and neighbors as helpers (2026-12-18, friend-helpers.js, supabase/19):
    //   friendsHours   -> a friend could do it? They get this long before a made-up neighbor comes
    //   inPersonFaster -> you start the work while your friend is in the room with you: 20% faster
    friendsHours: 6,
    inPersonFaster: 0.2,
    togetherFaster: 0.2,
    togetherShare: 0.25,
    togetherHearts: 2,
    helperFriendship: 2,
    npcLevels: [2, 8],
  },

  // THE CITY (city.js)
  //   tax      -> the cost of living: gold paid every "hours" game hours.
  //               The MAYOR chooses it (fixed here until elections exist).
  //               Taxes go to the city storage. Only gold.
  //   maxMissedTaxes -> after a long time away, you pay at most this many at once
  city: {
    tax: { gold: 1, hours: 24 },    // once a day
    maxMissedTaxes: 3,
  },

  // CITY BUILDINGS (city.js, city-map.js): the same city for every player (2026-12-21).
  //   career     -> it opens this career (RULES.careers)
  //   effect     -> what it does for EVERYONE once it's open (cityEffect in city.js):
  //     medicine: 0.5 = half price   study, work: 0.1 = +10%   buy, shop: 0.05 = 5% cheaper
  //     harvest: 40 = the Market buys 40 gold more of your harvest a day   crateHours: 4 = your crate holds 4 hours more
  //   effectText -> the same, in words
  //   mix        -> what it's made of, for a building of size 100 (RULES.cityProject.sizes)
  //   starter    -> every city has it from the start
  // "mix" and the numbers of cityProject are also in supabase/26-city-careers.sql: change both.
  cityBuildings: {
    cityHall:    { name: "City Hall",       description: "The heart of the city. The quest board is here.", starter: true },
    shelter:     { name: "Adoption Center", description: "Adopt a dog, cat, fish, parrot or bird.", starter: true },
    hospital:    { name: "Hospital",        icon: "🏥", description: "Someone to look after us all.", career: "doctor",
      mix: { wood: 30, metal: 25, cloth: 20, herbs: 25, gold: 100 } },
    highSchool:  { name: "High School",     icon: "🏫", description: "Books, chalk and a big bell.", career: "teacher",
      mix: { wood: 60, cloth: 25, parts: 15, gold: 100 } },
    restaurant:  { name: "Restaurant",      icon: "🍽️", description: "The whole street smells good.", career: "chef",
      mix: { wood: 40, fish: 25, crops: 35, gold: 100 } },
    fire:        { name: "Fire Department", icon: "🚒", description: "Ready when the next storm comes.", career: "firefighter",
      mix: { wood: 30, metal: 50, parts: 20, gold: 100 } },
    research:    { name: "Research Center", icon: "🔬", description: "Big questions and small machines.", career: "scientist",
      mix: { metal: 50, parts: 50, gold: 100 } },
    pharmacy:    { name: "Pharmacy",        icon: "💊", description: "A little help on a bad day.",
      effect: { medicine: 0.5 }, effectText: "Medicine costs half for everyone.", mix: { wood: 40, herbs: 60, gold: 100 } },
    grocery:     { name: "Grocery Store",   icon: "🥕", description: "Fresh things from our gardens.",
      effect: { harvest: 40 }, effectText: "Every day the Market buys 40 gold more of your harvest at full price.", mix: { wood: 45, crops: 40, fish: 15, gold: 100 } },
    college:     { name: "College",         icon: "🎓", description: "For everyone who wants to know more.",
      effect: { study: 0.1 }, effectText: "Studying gives 10% more XP.", mix: { wood: 50, metal: 20, cloth: 15, parts: 15, gold: 100 } },
    bank:        { name: "Bank",            icon: "🏦", description: "A big safe for the whole city.",
      effect: { crateHours: 4 }, effectText: "The crate in your room holds 4 more hours.", mix: { metal: 75, parts: 25, gold: 150 } },
    supermarket: { name: "Supermarket",     icon: "🛒", description: "Everything you need, at fair prices.",
      effect: { buy: 0.05 }, effectText: "Materials in the Market cost 5% less.", mix: { wood: 40, metal: 35, crops: 25, gold: 100 } },
    shopping:    { name: "Shopping Mall",   icon: "🛍️", description: "Many shops in one place.",
      effect: { shop: 0.15 }, effectText: "Ready-made furniture costs 15% less.", mix: { wood: 40, metal: 35, cloth: 25, gold: 125 } },
    hotel:       { name: "Hotel",           icon: "🏨", description: "Visitors bring new jobs to the city.",
      effect: { work: 0.05 }, effectText: "Work pays 5% more.", mix: { wood: 45, cloth: 35, metal: 20, gold: 125 } },
  },

  // BUILDING THE CITY TOGETHER (city.js, supabase/26-city-careers.sql and 28-city-week.sql: the server uses the same numbers).
  // Vote -> everybody fills one pot -> the builders work some days -> it opens for everyone.
  // THE WEEK (2026-12-24, players' feedback): Monday to Friday everybody gives, Saturday and Sunday everybody
  // votes, and on Monday the winner starts. Not finished by Friday night? What we gave goes to the city's
  // VAULT, and the vault pays for the next winner (the same building can win again). The builders are always
  // done by Monday. While they work, gifts go to the vault too. The server does all of it (28-city-week.sql).
  //   zoneHours -> the week follows Brazil's clock (UTC-3) for everybody
  //   order     -> you vote between the first "choices" of these that aren't built (careers first)
  //   sizes     -> the 1st building is small and cheap, every next one is bigger: needs = mix × size / 100
  //   days      -> how many REAL days the builders take (the last number repeats)
  //   npcShare  -> made-up people give this part, npcShareLess less for each real player of the week,
  //                but never under npcShareLeast. It comes little by little, over npcFillHours
  //   giveSteps -> the "Give" buttons     values -> points for one unit (gold: 1)
  //   rewardGold, heartsPer, maxHearts -> the thank-you when it opens: gold and hearts for your points
  cityProject: {
    choices: 3,
    zoneHours: -3,
    order: ["restaurant", "hospital", "highSchool", "fire", "research", "pharmacy", "grocery", "college", "bank", "supermarket", "shopping", "hotel"],
    sizes: [200, 350, 550, 800, 1100, 1500, 2000, 2600, 3300, 4100, 5000, 6000],
    days: [3, 5, 5, 6, 6, 7],
    npcShare: 0.6,
    npcShareLess: 0.05,
    npcShareLeast: 0.2,
    npcFillHours: 72,
    giveSteps: [5, 20, 100],
    values: { gold: 1, wood: 3, metal: 4, parts: 6, cloth: 4, herbs: 3, flowers: 3, fish: 5, crops: 2 },
    rewardGold: 0.3,
    heartsPer: 40,
    maxHearts: 15,
  },
  cityStreets: 10,   // streets in the city (the same number is in 26-city-careers.sql)

  // CAREERS (careers.js): a city building opens one, you study it in the computer's Career tab, and
  // from "level" on you can work as it. ONE career at a time; change it every "changeDays" real days
  // (what you studied stays). Each career is also a trait below, with the same id and "career: true".
  //   pay      -> [at "level", more for every level after]: 0.36 = work pays 36% more. Up to level 10, no other limit.
  //               Not the same for all (2027-01-01). The idea: the more a career's own benefit gives you every day,
  //               the less it pays. Doctor (you're rarely sick) pays most, Teacher (XP from everything) least.
  //                 level      3     5     7    10
  //                 Doctor    36%   60%   84%  120%
  //                 Scientist 34%   56%   78%  111%
  //                 Firefight 33%   55%   77%  110%
  //                 Chef      30%   50%   70%  100%  + 3% for each level of the Cooking skill (10: +30%)
  //                 Teacher   30%   50%   70%  100%
  //               (Before: 20% at level 3 and never more than 50%, the same for all.)
  //   skill    -> a normal skill that makes this career pay more: perLevel for each of its levels
  //   workXp   -> XP in your career for every hour you work as it: you learn on the job
  //   effect   -> what it does for YOU while it's your career (careerEffect in careers.js):
  //     medicine: 0.5 = half price   study: 0.25 = +25% XP   cooking: 0.25 = 25% fewer ingredients
  //     repair: 1 = free repairs   practice: 0.15 = +15% XP from trips and crafting
  //   help     -> once a day you can help one person. gift = what a REAL player gets:
  //     cure: true, repair: true, xp (in their best skill), dish, things
  careers: {
    level: 3, workXp: 15, changeDays: 7,
    reward: { gold: 30, hearts: 3 },
    jobs: {
      doctor:      { building: "hospital",   pay: [0.36, 0.12], effect: { medicine: 0.5 },  effectText: "Medicine costs you half.",
        help: "Make a house call", gift: { cure: true, things: { herbs: 5 } },   giftText: "looked after you: you feel fine, and here are 5 herbs" },
      teacher:     { building: "highSchool", pay: [0.3, 0.1],   effect: { practice: 0.15 }, effectText: "You learn faster by doing: +15% XP from trips and crafting.",
        help: "Give a lesson",     gift: { xp: 60 },                            giftText: "taught you something: +60 XP in your best skill" },
      chef:        { building: "restaurant", pay: [0.3, 0.1],   skill: { id: "cooking", perLevel: 0.03 }, effect: { cooking: 0.25 },  effectText: "Your dishes need 25% fewer ingredients.",
        help: "Bring a warm meal", gift: { dish: "pancakes" },                  giftText: "cooked for you: Lumberjack pancakes are in your Kitchen" },
      firefighter: { building: "fire",       pay: [0.33, 0.11], effect: { repair: 1 },      effectText: "You repair storm damage for free, at home and for your neighbors.",
        help: "Check their house", gift: { repair: true, things: { wood: 5 } }, giftText: "checked your house: no storm damage left, and here are 5 wood" },
      scientist:   { building: "research",   pay: [0.34, 0.11], effect: { study: 0.25 },    effectText: "Studying gives you 25% more XP.",
        help: "Show an invention", gift: { things: { parts: 5 } },              giftText: "showed you an invention: here are 5 parts" },
    },
  },

  // YOUR HOME WORKS FOR YOU (home.js) - the heart of the game:
  // your house makes things while you're away, and the better you build it,
  // the faster it makes them.
  //
  // COMFORT: every furniture, yard decoration and pet adds comfort points.
  //   Each comfort point = +1% home production (comfort 40 -> ×1.4).
  //   Only the first copies of each kind count: 100%, then 50%, then nothing
  //   (so 50 cacti don't help: variety does).
  // PRODUCTION: what your home makes per GAME hour, before comfort.
  //   The house itself makes a little gold. Some furniture, garden plants
  //   and pets make more. Up to "maxCopies" of each kind produce.
  // STORAGE: production goes into a crate in your room. When it holds
  //   "hours" of production it's FULL and production stops until you collect.
  //   Upgrade the crate to hold more (so you can stay away longer).
  // SETS: put all the pieces of a set in your room (or yard) for a bonus.
  //   One piece can count for several sets.
  //   effects: gold = work pay, xp = all XP, resources = gathering trips,
  //            craft = crafting speed, production = { resource: extra }
  home: {
    comfortCopies: [1, 0.5],   // the 1st copy counts 100%, the 2nd 50%, the rest 0
    maxCopies: 3,              // up to 3 of each kind produce (F7: was 5, too much gold)
    comfortPerPoint: 0.005,    // each comfort point = +0.5% production (F7: was +1%, too much gold)
    // A pet's comfort by the rarity of its coat (2026-12-23, players: "a rare pet should give something").
    // The best furniture gives 14 and a whole set about 15. 5 legendary pets = 200 comfort = the home makes
    // twice as much. (100 each was the first idea: +250% with 5, and nothing else at home would matter.)
    petComfort: { common: 5, uncommon: 10, rare: 20, legendary: 40 },
    collectionComfort: 5,      // S6: every Collection reward you claim adds comfort (the Collection feeds "my home")
    storage: [
      { hours: 12 },
      { hours: 16, cost: { wood: 40, metal: 20, gold: 100 } },
      { hours: 20, cost: { wood: 80, metal: 40, parts: 20, gold: 400 } },
      { hours: 24, cost: { wood: 150, metal: 80, parts: 50, gold: 1000 } },
    ],
    comfort: {
      // room furniture
      bed: 8, chair: 2, sofa: 8, beanbag: 4, desk: 6, nightstand: 2, coffeeTable: 3, bookshelf: 5,
      wardrobe: 5, fridge: 4, mug: 1, lamp: 3, window: 4, poster: 2, clock: 2, painting: 4, tv: 6,
      arcade: 7, recordPlayer: 4, guitar: 4, piano: 10, easel: 3, weights: 2, yogaMat: 2, ball: 1,
      plant: 3, cactus: 1, fishbowl: 3, carpet: 4, rug: 3,
      // new furniture (2026-12-12)
      armchair: 5, rockingChair: 5, floorCushion: 2, hangingChair: 8, diningTable: 5, dresser: 4, toyChest: 2,
      sideTable: 2, stove: 5, kitchenCounter: 4, teapot: 1, fruitBowl: 1, breadBasket: 1, candles: 2, fairyLights: 3,
      lavaLamp: 3, lantern: 2, fireplace: 12, mirror: 3, wallShelf: 2, photoFrames: 3, cuckooClock: 5, worldMap: 3,
      roundRug: 3, sheepskin: 4, blanketLadder: 3, drumKit: 6, gameConsole: 5, jukebox: 10, speakers: 3,
      sewingMachine: 4, potteryWheel: 4, telescope: 6, globe: 2, typewriter: 3, chessTable: 4, punchingBag: 3,
      treadmill: 5, hangingPlant: 2, bonsai: 3, monstera: 4, terrarium: 2, catTree: 4, petBed: 3, birdcage: 3,
      // yard decorations
      flowers: 2, roses: 3, sunflowers: 2, bush: 1, tree: 4, pineTree: 4, bench: 3, grill: 3,
      pond: 5, birdbath: 3, doghouse: 3, gnome: 2, flamingo: 2, fence: 1, lampPost: 3,
      appleTree: 5, cherryTree: 5, vegetablePatch: 3, lavender: 2, hammock: 5, firePit: 5, swing: 4, picnicTable: 4,
      sandbox: 2, sunLounger: 3, stringLights: 4, windChime: 2, birdhouse: 2, fountain: 7, stonePath: 1, gardenArch: 5,
      porchSwing: 5, topiary: 4, gazebo: 10, statue: 8, grandFountain: 14,
      // event items (seasons.js): a little more than normal things, they're rare
      jackOLantern: 4, ghostPlush: 3, spookyCandles: 3, goldenPumpkin: 6, xmasTree: 8, giftPile: 4, stocking: 3,
      snowGlobe: 6, discoBall: 5, balloons: 3, midnightClock: 6, scarecrow: 4, snowman: 4, reindeer: 4,
      fireworks: 4, partyLights: 3,
      // farmhouse (made with crops)
      wheatWreath: 2, sunflowerVase: 2, strawRug: 3, jamJars: 1, eggBasket: 2, carrotPlush: 3, appleBasket: 2,
      harvestGarland: 4, pumpkinPouf: 4, pumpkinLamp: 3, strawberryRug: 4, dryingRack: 4, sunflowerMirror: 4, henNest: 5,
      haySofa: 8, sunflowerLamp: 5, pottedApple: 6, preserveShelf: 7, harvestTable: 9, farmBed: 11,
      wishingWell: 6, flowerCart: 5, streetFlag: 5, neighborSign: 5,   // weekly prizes (weekly-goal.js)
    },
    // What makes what, per game hour: { resource: amount }
    production: {
      house:      { gold: 2 },                 // every home, from the start
      desk:       { gold: 1 },                 // small online jobs
      arcade:     { gold: 0.5 },               // friends drop coins in it
      easel:      { gold: 0.5 },               // you sell a painting now and then
      wardrobe:   { cloth: 0.3 },              // old clothes to reuse
      plant:      { herbs: 0.3 },
      cactus:     { herbs: 0.1 },
      flowers:    { flowers: 0.5 },
      roses:      { flowers: 0.8 },
      sunflowers: { flowers: 0.4, crops: 0.3 },
      bush:       { herbs: 0.5 },
      tree:       { wood: 0.6 },
      pineTree:   { wood: 0.8 },
      pond:       { fish: 0.6 },
      // new (2026-12-12): hobbies that earn a little, and things that grow
      sewingMachine:  { cloth: 0.3 },              // you mend clothes for neighbors
      potteryWheel:   { gold: 0.3 },               // you sell a bowl now and then
      typewriter:     { gold: 0.3 },               // short stories for the local paper
      hangingPlant:   { herbs: 0.2 },
      bonsai:         { herbs: 0.2 },
      monstera:       { herbs: 0.3 },
      terrarium:      { herbs: 0.1 },
      appleTree:      { crops: 0.5, wood: 0.3 },
      cherryTree:     { flowers: 0.5, wood: 0.3 },
      vegetablePatch: { crops: 0.6 },
      lavender:       { flowers: 0.3, herbs: 0.2 },
    },
    // Pets have JOBS by species: every coat makes the same materials (a rarer coat gives more comfort: petComfort)
    petProduction: {
      dog:    { metal: 0.4, parts: 0.2 },      // digs up scrap
      cat:    { cloth: 0.5 },                  // brings home yarn
      fish:   {},                              // no job: calms the house (comfort)
      parrot: { gold: 0.5 },                   // shiny things! (F7: was 1, every player picked it)
      bird:   { flowers: 0.5 },                // drops seeds
    },
    sets: {
      // in your room
      bedroom:  { name: "Cozy bedroom",  where: "room", needs: { bed: 1, nightstand: 1, lamp: 1 },          comfort: 10, effects: {} },
      office:   { name: "Home office",   where: "room", needs: { desk: 1, chair: 1, clock: 1 },             comfort: 6,  effects: { gold: 0.1 } },
      library:  { name: "Study corner",  where: "room", needs: { bookshelf: 1, lamp: 1, beanbag: 1 },       comfort: 6,  effects: { xp: 0.1 } },
      living:   { name: "Living room",   where: "room", needs: { sofa: 1, coffeeTable: 1, tv: 1, rug: 1 },  comfort: 15, effects: {} },
      music:    { name: "Music room",    where: "room", needs: { guitar: 1, piano: 1, recordPlayer: 1 },    comfort: 15, effects: { craft: 0.1 } },
      gamer:    { name: "Game room",     where: "room", needs: { tv: 1, arcade: 1, beanbag: 1 },            comfort: 10, effects: { production: { gold: 0.2 } } },
      gym:      { name: "Home gym",      where: "room", needs: { weights: 1, yogaMat: 1, ball: 1 },         comfort: 6,  effects: { resources: 0.1 } },
      studio:   { name: "Art studio",    where: "room", needs: { easel: 1, painting: 1, lamp: 1 },          comfort: 8,  effects: { production: { gold: 0.2 } } },
      jungle:   { name: "Indoor jungle", where: "room", needs: { plant: 2, cactus: 1, fishbowl: 1 },       comfort: 8,  effects: { production: { herbs: 0.3 } } },
      kitchen:  { name: "Kitchenette",   where: "room", needs: { fridge: 1, mug: 1, coffeeTable: 1 },       comfort: 6,  effects: { gold: 0.05, xp: 0.05 } },
      // in your yard
      garden:   { name: "Flower garden", where: "yard", needs: { flowers: 1, roses: 1, sunflowers: 1 },     comfort: 8,  effects: { production: { flowers: 0.3 } } },
      woods:    { name: "Little woods",  where: "yard", needs: { tree: 1, pineTree: 1, bush: 2 },           comfort: 8,  effects: { production: { wood: 0.3, herbs: 0.2 } } },
      bbq:      { name: "BBQ party",     where: "yard", needs: { grill: 1, bench: 1, lampPost: 1 },         comfort: 10, effects: {} },
      pondSet:  { name: "Fishing spot",  where: "yard", needs: { pond: 1, bench: 1, birdbath: 1 },          comfort: 8,  effects: { production: { fish: 0.3 } } },
      kitsch:   { name: "Lawn friends",  where: "yard", needs: { gnome: 1, flamingo: 1, birdbath: 1 },      comfort: 10, effects: {} },
      // NEW SETS (2026-12-12). A set is a MOMENT of home life ("Tea time", "Campfire night"):
      // 3-4 things that make sense together, and every piece of furniture is in at least one set.
      // in your room
      hygge:       { name: "Hygge corner",     where: "room", needs: { armchair: 1, candles: 1, sheepskin: 1, blanketLadder: 1 }, comfort: 12, effects: {} },
      fireside:    { name: "Fireside evening", where: "room", needs: { fireplace: 1, rockingChair: 1, roundRug: 1 }, comfort: 15, effects: { xp: 0.05 } },
      family:      { name: "Family kitchen",   where: "room", needs: { stove: 1, kitchenCounter: 1, diningTable: 1, fruitBowl: 1 }, comfort: 12, effects: { production: { crops: 0.3 } } },
      teaTime:     { name: "Tea time",         where: "room", needs: { teapot: 1, breadBasket: 1, sideTable: 1 }, comfort: 6, effects: { xp: 0.05 } },
      band:        { name: "Garage band",      where: "room", needs: { drumKit: 1, guitar: 1, speakers: 1 }, comfort: 10, effects: { craft: 0.05 } },
      retro:       { name: "Retro lounge",     where: "room", needs: { jukebox: 1, lavaLamp: 1, recordPlayer: 1 }, comfort: 10, effects: { production: { gold: 0.2 } } },
      couchGaming: { name: "Couch gaming",     where: "room", needs: { gameConsole: 1, tv: 1, floorCushion: 1 }, comfort: 8, effects: {} },
      dreamNook:   { name: "Dream nook",       where: "room", needs: { hangingChair: 1, fairyLights: 1, floorCushion: 1 }, comfort: 10, effects: {} },
      workshop:    { name: "Maker's workshop", where: "room", needs: { sewingMachine: 1, potteryWheel: 1, wallShelf: 1 }, comfort: 8, effects: { craft: 0.1 } },
      stargazer:   { name: "Stargazer",        where: "room", needs: { telescope: 1, globe: 1, worldMap: 1 }, comfort: 8, effects: { xp: 0.1 } },
      thinker:     { name: "Thinker's corner", where: "room", needs: { chessTable: 1, typewriter: 1, lantern: 1 }, comfort: 8, effects: { xp: 0.05 } },
      fitness:     { name: "Fitness club",     where: "room", needs: { punchingBag: 1, treadmill: 1, weights: 1 }, comfort: 6, effects: { resources: 0.05 } },
      urbanJungle: { name: "Urban jungle",     where: "room", needs: { monstera: 1, hangingPlant: 1, bonsai: 1, terrarium: 1 }, comfort: 10, effects: { production: { herbs: 0.3 } } },
      petParadise: { name: "Pet paradise",     where: "room", needs: { catTree: 1, petBed: 1, birdcage: 1 }, comfort: 10, effects: {} },
      dressing:    { name: "Dressing room",    where: "room", needs: { dresser: 1, mirror: 1, wardrobe: 1 }, comfort: 8, effects: {} },
      memories:    { name: "Memory lane",      where: "room", needs: { photoFrames: 1, cuckooClock: 1, toyChest: 1 }, comfort: 8, effects: {} },
      windowSeat:  { name: "Window seat",      where: "room", needs: { window: 1, floorCushion: 1, hangingPlant: 1 }, comfort: 6, effects: {} },
      // Teen room: the tutorial's first set (Ana's lava lamp), so it shows a real bonus
      teenRoom:    { name: "Teen room",        where: "room", needs: { poster: 1, carpet: 1, lavaLamp: 1 }, comfort: 6, effects: { xp: 0.05 } },
      // farmhouse: made only with crops (2026-12-19)
      harvestFeast: { name: "Harvest feast",   where: "room", needs: { harvestTable: 1, appleBasket: 1, jamJars: 1, harvestGarland: 1 }, comfort: 12, effects: { xp: 0.05 } },
      farmBedroom: { name: "Farmhouse bedroom", where: "room", needs: { farmBed: 1, strawberryRug: 1, carrotPlush: 1 }, comfort: 12, effects: {} },
      sunnyCorner: { name: "Sunny corner",     where: "room", needs: { sunflowerLamp: 1, sunflowerMirror: 1, sunflowerVase: 1 }, comfort: 10, effects: { gold: 0.05 } },
      pumpkinNight: { name: "Pumpkin evening", where: "room", needs: { pumpkinPouf: 1, pumpkinLamp: 1, wheatWreath: 1 }, comfort: 8, effects: {} },
      happyHens:   { name: "Happy hens",       where: "room", needs: { henNest: 1, eggBasket: 1, haySofa: 1 }, comfort: 10, effects: {} },
      pantry:      { name: "Country pantry",   where: "room", needs: { preserveShelf: 1, dryingRack: 1, pottedApple: 1, strawRug: 1 }, comfort: 12, effects: { craft: 0.05 } },
      // in your yard
      orchard:     { name: "Little orchard",   where: "yard", needs: { appleTree: 1, cherryTree: 1, vegetablePatch: 1 }, comfort: 10, effects: { production: { crops: 0.3 } } },
      campfire:    { name: "Campfire night",   where: "yard", needs: { firePit: 1, hammock: 1, stringLights: 1 }, comfort: 12, effects: {} },
      playground:  { name: "Backyard play",    where: "yard", needs: { swing: 1, sandbox: 1, picnicTable: 1 }, comfort: 10, effects: {} },
      zen:         { name: "Zen garden",       where: "yard", needs: { fountain: 1, stonePath: 1, lavender: 1 }, comfort: 10, effects: { xp: 0.05 } },
      birds:       { name: "Bird haven",       where: "yard", needs: { birdhouse: 1, birdbath: 1, windChime: 1 }, comfort: 8, effects: { production: { flowers: 0.2 } } },
      romance:     { name: "Rose arch",        where: "yard", needs: { gardenArch: 1, roses: 1, sunLounger: 1 }, comfort: 8, effects: {} },
      dogYard:     { name: "Good dog's yard",  where: "yard", needs: { doghouse: 1, fence: 1, bush: 1 }, comfort: 8, effects: {} },
      // house level sets (2026-12-12)
      porch:       { name: "Summer porch",     where: "yard", needs: { porchSwing: 1, gazebo: 1, stringLights: 1 }, comfort: 12, effects: { xp: 0.05 } },
      manor:       { name: "Manor garden",     where: "yard", needs: { statue: 1, topiary: 2, grandFountain: 1 }, comfort: 20, effects: { gold: 0.1 } },
    },
  },

  // PETS (the Adoption Center, pets.js). Pets are for COLLECTING and showing off:
  // RARITY never makes you stronger (see "Luck and collecting" in IDEAS.md).
  // Each SPECIES has a job at home instead (RULES.home.petProduction).
  //   cost        -> gold for one adoption
  //   max         -> pets you can have at home at once
  //   (Until 2026-12-23 you could WISH for a coat. Rarity gives comfort now, so everyone would wish for the
  //    legendary one: not a choice any more, so it went away. The luck and pityAfter stay.)
  //                  (a 17% coat becomes about 20%, a 1% coat about 1.25%: helps, never guarantees)
  //   pityAfter   -> a Rare or Legendary coat is guaranteed within this many adoptions
  //   rarities    -> weight = chance in % of EACH coat of that rarity (4+3+2+1 coats = 100%)
  //   coats       -> 10 per species: [id, name, pattern, rarity, colors]
  //                  patterns: plain, belly, points, stripes, spots, patches, sparkle
  //   eyes        -> eye styles and eye colors, picked at random (makes pets more unique)
  pets: {
    // PET SLOTS (F7): you start with room for ONE pet. More open with your player level
    // (RULES.unlocks "pet2"..."pet5"), up to 5. Each pet you have makes the next one cost more:
    //   costs -> gold to adopt when you have 0, 1, 2, 3, 4 pets
    //   againLess -> you put a pet up for adoption: the next one at that SAME price costs 25% less
    //                (2027-01-01, players: "nobody gives a pet back, a new one is too expensive")
    costs: [100, 500, 1200, 2500, 5000],
    againLess: 0.25,
    firstFree: true,   // playtest 2c: your very FIRST adoption is free (Ana's pets tip). The next ones cost "costs".
    max: 5,
    pityAfter: 15,
    rarities: {
      common:    { name: "Common",    weight: 17,  color: "#8d99ae" },
      uncommon:  { name: "Uncommon",  weight: 8,   color: "#2a9d8f" },
      rare:      { name: "Rare",      weight: 3.5, color: "#3d7dd1" },
      legendary: { name: "Legendary", weight: 1,   color: "#d4a017" },
    },
    species: {
      dog:    { name: "Dog",    pen: "Dogs" },
      cat:    { name: "Cat",    pen: "Cats" },
      fish:   { name: "Fish",   pen: "Fish" },
      parrot: { name: "Parrot", pen: "Parrots" },
      bird:   { name: "Bird",   pen: "Little birds" },
    },
    coats: {
      dog: [
        ["golden",   "Golden",          "plain",   "common",    ["#d9a04e"]],
        ["choco",    "Chocolate",       "plain",   "common",    ["#6b4226"]],
        ["blacktan", "Black and tan",   "points",  "common",    ["#2f2a28", "#c98a4b"]],
        ["patchy",   "Brown and white", "patches", "common",    ["#f4efe6", "#8a5a33"]],
        ["dalmatian","Dalmatian",       "spots",   "uncommon",  ["#f4f1ea", "#2b2b2b"]],
        ["brindle",  "Gray brindle",    "stripes", "uncommon",  ["#9a9590", "#5f5a56"]],
        ["merle",    "Red merle",       "spots",   "uncommon",  ["#d39a7e", "#8a4a36"]],
        ["husky",    "Silver husky",    "belly",   "rare",      ["#7f8a99", "#f5f5f5"]],
        ["midnight", "Midnight stripes","stripes", "rare",      ["#34406e", "#8d9fe0"]],
        ["sunbeam",  "Sunbeam",         "sparkle", "legendary", ["#f2c94c", "#fff8d6"]],
      ],
      cat: [
        ["ginger",   "Ginger tabby",    "stripes", "common",    ["#e8913a", "#b85e1e"]],
        ["black",    "Black",           "plain",   "common",    ["#2e2b36"]],
        ["gray",     "Gray",            "plain",   "common",    ["#9a9aa6"]],
        ["tuxedo",   "Tuxedo",          "belly",   "common",    ["#2e2b36", "#f4f4f4"]],
        ["calico",   "Calico",          "patches", "uncommon",  ["#f4efe6", "#e08a3a", "#3a3230"]],
        ["siamese",  "Siamese",         "points",  "uncommon",  ["#efe2c8", "#5a4033"]],
        ["snowleo",  "Snow leopard",    "spots",   "uncommon",  ["#e8e4da", "#6b6b6b"]],
        ["lilac",    "Lilac",           "plain",   "rare",      ["#c3b1d6"]],
        ["mint",     "Mint tabby",      "stripes", "rare",      ["#a8e0c8", "#5fae8f"]],
        ["galaxy",   "Galaxy",          "sparkle", "legendary", ["#2f2a5c", "#d6c8ff"]],
      ],
      fish: [
        ["goldie",   "Goldfish",        "plain",   "common",    ["#f08a24"]],
        ["ruby",     "Ruby red",        "plain",   "common",    ["#d94a3a"]],
        ["orangewhite","Orange and white","patches","common",   ["#f4f1ea", "#f08a24"]],
        ["bluestripe","Blue striped",   "stripes", "common",    ["#4a8fd9", "#d8ecff"]],
        ["clown",    "Clown",           "stripes", "uncommon",  ["#f07a24", "#ffffff"]],
        ["lemon",    "Spotted lemon",   "spots",   "uncommon",  ["#f2d04a", "#2b2b2b"]],
        ["koi",      "Koi",             "patches", "uncommon",  ["#f7f3ea", "#e04a2a", "#2b2b2b"]],
        ["neon",     "Neon",            "stripes", "rare",      ["#2ac8e8", "#e83a6a"]],
        ["betta",    "Royal betta",     "belly",   "rare",      ["#6a2ab0", "#d08ae8"]],
        ["goldkoi",  "Golden koi",      "sparkle", "legendary", ["#f2c94c", "#ffffff"]],
      ],
      parrot: [
        ["green",    "Green",           "belly",   "common",    ["#3fae4a", "#a8e05a"]],
        ["macaw",    "Blue and gold",   "belly",   "common",    ["#2a7fd0", "#f2c94c"]],
        ["scarlet",  "Scarlet",         "points",  "common",    ["#d93a3a", "#2a5fd0"]],
        ["gray",     "Gray",            "points",  "common",    ["#9a9aa6", "#d93a3a"]],
        ["rainbow",  "Rainbow",         "patches", "uncommon",  ["#2a5fd0", "#3fae4a", "#f08a24"]],
        ["sun",      "Sun conure",      "belly",   "uncommon",  ["#f2a024", "#f7e05a"]],
        ["pink",     "Pink cockatoo",   "plain",   "uncommon",  ["#f4b6c8"]],
        ["hyacinth", "Hyacinth",        "plain",   "rare",      ["#3a3ab8"]],
        ["mintspot", "Spotted mint",    "spots",   "rare",      ["#8fe0c0", "#2a8f6a"]],
        ["golden",   "Golden",          "sparkle", "legendary", ["#f2c94c", "#ffffff"]],
      ],
      bird: [
        ["canary",   "Canary",          "plain",   "common",    ["#f2d04a"]],
        ["sparrow",  "Sparrow",         "spots",   "common",    ["#a07850", "#5a4030"]],
        ["budgie",   "Blue budgie",     "stripes", "common",    ["#6ab0e8", "#2f5f8a"]],
        ["robin",    "Robin",           "belly",   "common",    ["#7a6a5a", "#e8743a"]],
        ["greenbud", "Green budgie",    "stripes", "uncommon",  ["#8fd85a", "#3a6a2a"]],
        ["cardinal", "Cardinal",        "plain",   "uncommon",  ["#d93a3a"]],
        ["lovebird", "Lovebird",        "points",  "uncommon",  ["#3fae4a", "#f08a7a"]],
        ["snowy",    "Snowy",           "plain",   "rare",      ["#f4f4f4"]],
        ["twilight", "Twilight",        "stripes", "rare",      ["#6a4ab8", "#e89ad8"]],
        ["phoenix",  "Phoenix",         "sparkle", "legendary", ["#e8743a", "#f7e05a"]],
      ],
    },
    eyes: {
      styles: ["round", "big", "sleepy", "happy", "sparkly", "wide"],
      colors: ["#1d1d2b", "#5a3a22", "#2f7a3a", "#2f6fb0", "#c98a1a"],
    },
    names: ["Biscuit", "Mochi", "Pepper", "Luna", "Ziggy", "Noodle", "Peanut", "Kiwi", "Olive", "Bean",
            "Sunny", "Pickles", "Coco", "Waffles", "Tofu", "Pixel", "Maple", "Juniper", "Clover", "Muffin",
            "Nugget", "Ollie", "Pumpkin", "Sprout", "Taco", "Bubbles", "Remy", "Indie", "Poppy", "Scout"],
  },

  // FALLEN LEAVES in the yards. Click them to clean up.
  //   hours   -> a new leaf falls every N GAME hours (faster when windy). F7: it was 20 REAL
  //              seconds, which in real time made leaves the best job in the game (gold and hearts)
  //   max     -> at most this many leaves in a yard
  //   dailyHelp -> rewards from NEIGHBORS' leaves per day (after that, cleaning is just kind)
  //   reward  -> what cleaning ONE leaf can give: [thing, amount, chance]
  //              Your own yard gives a little; a neighbor's gives more (helping!)
  leaves: {
    hours: 2,
    windyFaster: 2,
    max: 6,
    dailyHelp: 20,
    reward: {
      own:      [["herbs", 1, 0.25], ["wood", 1, 0.15]],
      neighbor: [["gold", 2, 0.5], ["herbs", 1, 0.3], ["wood", 1, 0.3], ["flowers", 1, 0.2], ["cloth", 1, 0.1]],
    },
  },

  // Health: one state at a time. It lasts some game hours, then you're Healthy again.
  //   effects -> multiplies rewards: 1.2 = +20%, 0.8 = -20%
  //             (gold = work pay, xp = all XP, resources = gathering)
  health: {
    states: {
      healthy:   { icon: "🙂", name: "Healthy",   hours: 0, effects: {} },
      // (F7: shorter bad states, a longer good one: in real time they felt like punishment)
      motivated: { icon: "🤩", name: "Motivated", hours: 6, effects: { gold: 1.2, xp: 1.2 } },
      sick:      { icon: "🤒", name: "Sick",      hours: 3, effects: { gold: 0.9, xp: 0.8 } },
      exhausted: { icon: "😩", name: "Exhausted", hours: 2, effects: { resources: 0.75 } },
      injured:   { icon: "🤕", name: "Injured",   hours: 4, effects: { resources: 0.75, xp: 0.75 } },
    },

    // The chance rolls made when an activity ENDS: [state, chance].
    // Outside is riskier than home. Gathering risks depend on the trait.
    risks: {
      work:  [["motivated", 0.30], ["sick", 0.03]],
      study: [["sick", 0.03]],
      craft: [["sick", 0.03]],
      gather: {
        woodworking: [["exhausted", 0.12]],   // heavy lifting
        recycling:   [["injured", 0.10]],     // cuts from scrap metal
        gardening:   [["sick", 0.08]],
        fishing:     [["sick", 0.08]],        // cold and wet at the pier
        farming:     [["sick", 0.08]],
        thrifting:   [["sick", 0.03]],        // mostly indoors
      },
    },

    // Each level of the trait you used lowers BAD risks by 10%...
    riskDropPerLevel: 0.1,
    // ...but never below 20% of the normal risk.
    minRiskFactor: 0.2,
  },

  // TRAIT LEVELS (decided 2026-12-12): the TOTAL XP needed for each level, 0 to 10 (the max).
  // The first levels come fast (day 1 = level 1-2: you feel progress right away), then each one
  // takes longer. With real time (1 game hour = 1 real hour) and an active player (about 900 XP
  // a day in one trait): level 3 = day 1-2, level 5 ("skilled") = about a week,
  // level 10 ("master") = about 5 weeks. Nobody masters 13 traits, so specialists are needed.
  traitLevels: [0, 100, 400, 1200, 3000, 6000, 9500, 13500, 18500, 24000, 30000],

  // A BIGGER HOUSE (house.js, fun pass F5; HOUSE LEVELS 2026-12-12): new rooms to save up for.
  //   comfortPerRoom -> each room you build adds this much comfort
  //   rooms          -> in build order. level = the player level you need, cost = what it costs
  //                     (null = you start with it), hours = game hours to build it,
  //                     colors = its walls and floor when it's new (you can repaint it in Edit layout)
  //   levels         -> the HOUSE LEVEL = how many rooms you have (1 to 5). Each one changes how your
  //                     house looks from the street and the map, and opens new things to customize
  //                     (anything with need: { house: N }: house styles, yard decorations, room styles).
  // The first room is easy (level 6 = about day 3-5 for a casual player, and a little gold),
  // then each one is harder: more gold, special materials, a longer build.
  // Each room holds RULES.room.maxFurniture pieces of its own.
  house: {
    comfortPerRoom: 20,
    rooms: {
      bedroom: { name: "Bedroom",     icon: "🛏️", level: 1,  cost: null, hours: 0,                                                          colors: { wall: "#9fc5c8", floor: "#b07a4f" } },
      living:  { name: "Living room", icon: "🛋️", level: 6,  cost: { gold: 1200 }, hours: 12,                                               colors: { wall: "#f2d0a9", floor: "#8d5a35" } },
      kitchen: { name: "Kitchen",     icon: "🍳", level: 9,  cost: { gold: 4500, wood: 150, metal: 120, copper: 6 }, hours: 24,               colors: { wall: "#f4f1ea", floor: "#a5a58d" } },
      studio:  { name: "Studio",      icon: "🎨", level: 12, cost: { gold: 8000, wood: 250, cloth: 200, silk: 10, pearl: 6 }, hours: 36,     colors: { wall: "#cdb4db", floor: "#d4a373" } },
      library: { name: "Library",     icon: "📚", level: 15, cost: { gold: 20000, wood: 400, cloth: 200, oak: 20, silk: 12, pearl: 10 }, hours: 48, colors: { wall: "#8e9aaf", floor: "#6b705c" } },
      // THE SECOND FLOOR (mansion extras, 2026-12-12): only for a Mansion. Upstairs rooms don't raise the
      // house level (5 is the top), but the house gets a second story outside. They need RARE materials
      // from several specialists: you can't do it alone.
      gameRoom: { name: "Game room", icon: "🎮", level: 18, floor: 2, cost: { gold: 30000, wood: 300, parts: 200, amber: 4, gears: 4, lace: 3 }, hours: 72, colors: { wall: "#cdb4db", floor: "#8d5a35" } },
      spa:      { name: "Spa",       icon: "🛁", level: 20, floor: 2, cost: { gold: 40000, metal: 300, cloth: 300, coral: 4, orchid: 4, honey: 3 }, hours: 96, colors: { wall: "#f4f1ea", floor: "#a5a58d" } },
    },
    // PAINT COLORS that open with the house level (Edit layout in your yard, mansion extras 2026-12-12)
    paints: {
      walls: [{ color: "#e9edc9", house: 2 }, { color: "#cdb4db", house: 3 }, { color: "#fefae0", house: 4 }, { color: "#e5e5e5", house: 5 }],
      roof:  [{ color: "#9d0208", house: 3 }, { color: "#1d3557", house: 4 }, { color: "#2d2d2d", house: 5 }],
      door:  [{ color: "#7b2cbf", house: 2 }, { color: "#bc6c25", house: 4 }, { color: "#d4a017", house: 5 }],
    },
    levels: [
      null,
      { name: "Cottage" },
      { name: "Family house" },
      { name: "Big house" },
      { name: "Villa" },
      { name: "Mansion" },
    ],
  },

  // HOUSE STYLES (house-look.js, 2026-12-12): how the OUTSIDE of your house looks, picked in
  // Edit layout in your yard (under the paint colors). Bigger houses open fancier ones.
  //   siding -> the walls' material      roof -> the roof's pattern (its color is still the swatch)
  houseStyles: {
    siding: {
      boards: { name: "Wood siding" },
      brick:  { name: "Brick",        need: { house: 2 } },
      stone:  { name: "Fieldstone",   need: { house: 3 } },
      stucco: { name: "Stucco",       need: { house: 4 } },
      grand:  { name: "Grand stone",  need: { house: 5 } },
      // (2026-12-23) Friends asked for darker houses, and the opposite: fairy tale ones. Both have free styles.
      blackwood:   { name: "Dark mansion" },
      timber:      { name: "Storybook" },
      gingerbread: { name: "Gingerbread", need: { level: 6 } },
      castle:      { name: "Castle",      need: { house: 3 } },
    },
    roof: {
      shingles: { name: "Shingles" },
      tiles:    { name: "Clay tiles", need: { house: 2 } },
      slate:    { name: "Slate",      need: { house: 4 } },
      copper:   { name: "Copper",     need: { house: 5 } },
      spikes:   { name: "Iron spikes" },
      scallops: { name: "Fairy scales" },
      thatch:   { name: "Straw",      need: { level: 5 } },
      mushroom: { name: "Mushroom",   need: { level: 7 } },
    },
  },

  // THE COLLECTION (collection.js, fun pass F5): everything you can collect.
  //   milestones     -> rewards for the whole collection (percent found): claim them in the app
  //   categoryReward -> finishing one category (all furniture, all pets...)
  //   title          -> what your profile says at 100%
  collection: {
    milestones: [
      { percent: 10,  gold: 100,   specials: 0 },
      { percent: 25,  gold: 300,   specials: 3 },
      { percent: 50,  gold: 1000,  specials: 6 },
      { percent: 75,  gold: 2500,  specials: 10 },
      { percent: 100, gold: 10000, specials: 20 },
    ],
    categoryReward: { gold: 300, specials: 3 },
    title: "Master collector",
  },

  // RARE FINDS on trips (collection.js): 3 per place, a common, a rare and a legendary one.
  //   perHour   -> the chance of a find per trip hour (2h = 6%, 12h = 36%), +10% per trait level
  //   max       -> never more than this chance
  //   pityTrips -> this many trips in a row without a find = the next trip brings one
  //   rarity    -> when you find something, how likely each rarity is (weights)
  //   duplicateGold -> a find you already have becomes gold
  finds: {
    perHour: 0.04,
    max: 0.5,
    pityTrips: 6,
    rarity: { common: 60, rare: 30, legendary: 10 },
    duplicateGold: { common: 15, rare: 40, legendary: 120 },
    items: {
      woodworking: [["pinecone", "Giant pinecone", "common"], ["duck", "Carved wooden duck", "rare"], ["acorn", "Golden acorn", "legendary"]],
      recycling:   [["gear", "Shiny gear", "common"], ["oldradio", "Old radio", "rare"], ["robot", "Tin robot", "legendary"]],
      gardening:   [["feather", "Blue feather", "common"], ["gnome", "Garden gnome", "rare"], ["clover", "Four-leaf clover", "legendary"]],
      fishing:     [["shell", "Spiral shell", "common"], ["bottle", "Message in a bottle", "rare"], ["starfish", "Golden starfish", "legendary"]],
      farming:     [["egg", "Speckled egg", "common"], ["pumpkin", "Giant pumpkin", "rare"], ["horseshoe", "Lucky horseshoe", "legendary"]],
      thrifting:   [["button", "Old button", "common"], ["record", "Vintage record", "rare"], ["camera", "Antique camera", "legendary"]],
    },
  },

  // SEASONS (seasons.js, fun pass F6): they follow the REAL calendar (like the real world),
  // 3 months each. They change how outside looks (snow, orange trees, blossoms)
  // and one kind of trip brings more materials ("the season's bonus").
  //   southern -> true = southern hemisphere: the seasons are flipped (December is summer)
  //   bonus    -> +25% materials on trips to the season's place
  seasons: {
    southern: false,
    bonus: 0.25,
    list: {
      spring: { name: "Spring", icon: "🌸", months: [3, 4, 5],   bonus: "gardening",   why: "Everything is blooming at the park" },
      summer: { name: "Summer", icon: "☀️", months: [6, 7, 8],   bonus: "fishing",     why: "The fish are biting at the pier" },
      fall:   { name: "Fall",   icon: "🍂", months: [9, 10, 11], bonus: "farming",     why: "It's harvest time at the farm" },
      winter: { name: "Winter", icon: "❄️", months: [12, 1, 2],  bonus: "woodworking", why: "Everyone needs firewood" },
    },
  },

  // HOLIDAY EVENTS (seasons.js, fun pass F6): a few days each year, from the REAL calendar.
  // During an event you collect its TOKENS and spend them on LIMITED items in Quests › Events.
  // A missed item comes back next year (cozy, never "gone forever").
  //   start / end      -> [month, day], both days included (an event can cross New Year)
  //   token            -> the event's money: { id, name } (icon: pixel icon "token_" + id)
  //   shop             -> item id (furniture or decoration above) -> price in tokens
  //   goals            -> tokens EARNED during the event (spending doesn't lower it) -> a reward:
  //                       gold, special materials, or the event's trophy item (only from goals)
  //   greet            -> what neighbors sometimes say instead of hello ({you} = your name)
  //   tokensPerTripHour -> every trip during an event brings tokens (2h = 4, 12h = 24)
  //   dailyGift        -> claim once a day in Quests › Events
  //   visitTokens      -> a neighbor visiting your yard brings this many too
  //   leftoverGold     -> after the event, tokens you didn't spend become gold (each one = this much)
  events: {
    tokensPerTripHour: 1,
    dailyGift: 10,
    visitTokens: 5,
    leftoverGold: 1,
    list: {
      halloween: {
        name: "Halloween", icon: "🎃", start: [10, 17], end: [11, 2],
        token: { id: "candy", name: "Candy" },
        shop: { jackOLantern: 40, spookyCandles: 50, ghostPlush: 70, scarecrow: 100 },
        goals: [{ tokens: 60, gold: 100 }, { tokens: 180, specials: 4 }, { tokens: 340, item: "goldenPumpkin" }],
        greet: ["Happy Halloween, {you}! Trick or treat!", "Boo! Did I scare you?", "I carved SIX pumpkins this year!"],
      },
      christmas: {
        name: "Christmas", icon: "🎄", start: [12, 1], end: [12, 26],
        token: { id: "snowflake", name: "Snowflakes" },
        shop: { stocking: 40, giftPile: 60, snowman: 80, reindeer: 90, xmasTree: 120 },
        goals: [{ tokens: 60, gold: 100 }, { tokens: 220, specials: 4 }, { tokens: 450, item: "snowGlobe" }],
        greet: ["Merry Christmas, {you}!", "Have you seen the lights on our street?", "I wrapped all my gifts. Twice."],
      },
      newyear: {
        name: "New Year", icon: "🎆", start: [12, 27], end: [1, 7],
        token: { id: "confetti", name: "Confetti" },
        shop: { balloons: 40, partyLights: 50, discoBall: 80, fireworks: 100 },
        goals: [{ tokens: 50, gold: 100 }, { tokens: 150, specials: 4 }, { tokens: 260, item: "midnightClock" }],
        greet: ["Happy New Year, {you}!", "My resolution: more naps.", "Did you see the fireworks last night?"],
      },
    },
  },

  // NEIGHBORS WITH PERSONALITY (neighbors.js, fun pass F4)
  // Each neighbor has a FRIENDSHIP with you (points -> a level from 0 to 5).
  //   levels        -> points needed for level 0, 1, 2, 3, 4, 5
  //   talk          -> points for your first chat of the day with them
  //   gift          -> how much one gift is (common / special material), and its points
  //                    (loved, liked, neutral, disliked). One gift per neighbor per day.
  //   birthday      -> chats and gifts count this many times on their birthday
  //   quest         -> points for delivering their request on the board
  //   questGoldPerLevel -> +10% quest gold per friendship level ("for a friend")
  //   levelGift     -> at each new level they send you a letter with
  //                    levelGift × level of a thing they like (+1 special material at levelGiftSpecial)
  //   visit         -> a neighbor drops by your yard: the chance each game hour, how long they
  //                    stay, and the gift they bring (if you're at least friendship level 1)
  neighbors: {
    levels: [0, 5, 12, 22, 35, 50],
    talk: 1,
    gift: { common: 5, special: 1, points: { love: 4, like: 2, neutral: 1, dislike: 0 } },
    birthday: 2,
    quest: 2,
    questGoldPerLevel: 0.1,
    levelGift: 5,
    levelGiftSpecial: [3, 5],
    visit: { chancePerGameHour: 0.12, stayGameHours: 8, gift: 3 },
  },

  // TRIP MINI-GAME (minigame.js, fun pass F3): while you're out, help once per trip.
  // A marker swings along a bar; click when it's over the gold zone.
  //   rounds      -> how many tries
  //   perfectZone, goodZone -> the zones' widths (part of the bar: 0.08 = 8%)
  //   speed       -> how many bar-widths the marker moves per second in round 1
  //   speedUp     -> each round is this much faster (1.15 = +15%)
  //   points      -> per try
  //   bonusPerPoint -> extra materials per point: 10 points (all perfect) = +50%
  //   perfectRunSpecial -> ALL perfect: this many extra special materials of the place
  // Playing is optional: skipping it never makes a trip worse than before.
  minigame: {
    rounds: 5,
    perfectZone: 0.08,
    goodZone: 0.24,
    speed: 0.6,
    speedUp: 1.15,
    points: { perfect: 2, good: 1, miss: 0 },
    bonusPerPoint: 0.05,
    perfectRunSpecial: 1,

    // ONE GAME PER PLACE (decided 2026-12-12 by the user): every place has its own mini-game,
    // so each trip feels different. Every game ends with 0-10 points, so the bonus above
    // is the same everywhere.
    placeGames: {
      fishing: "timing",       // the pier: time the catch (the bar above)
      woodworking: "chop",     // the lumber yard: chop the trunk, dodge the branches
      recycling: "catch",      // the scrapyard: catch the good parts in a basket
      farming: "match",        // the farm: line up 3 crops
      gardening: "whack",      // the park: shoo the pests before they hide
      thrifting: "memory",     // the thrift market: find the matching bargains
    },
    // Not on a trip? There's a game too, once per activity. It only saves TIME (RULES.speedUp).
    //   place -> whose materials the game shows
    activityGames: {
      craft:  { game: "chop",   place: "woodworking" },
      help:   { game: "chop",   place: "woodworking" },
      street: { game: "chop",   place: "woodworking" },
      work:   { game: "memory", place: "thrifting" },
      study:  { game: "match",  place: "farming" },
    },
    //   chop   -> click left / right of the trunk to chop from that side. A branch above you
    //             bonks you: you drop bonkLoses logs. logsPerPoint = logs for 1 point
    chop: { seconds: 20, logsPerPoint: 4, bonkLoses: 2 },
    //   catch  -> move the basket to catch falling parts. A bomb makes you drop one.
    //             good, bombs = how many fall in EVERY game (2026-12-24: before, luck decided, and in 1 game
    //             of 3 fewer than 20 good parts fell: a perfect game was impossible). perPoint = caught for
    //             1 point: 20 of the 28 are a perfect game, so you can miss some.
    //             speeds = each thing falls at its own speed (1 = normal): some hurry, some float
    catch: { seconds: 24, good: 28, bombs: 14, perPoint: 2, speeds: [0.6, 0.8, 1, 1, 1.3, 1.7] },
    //   match  -> swap two tiles side by side to line up 3+ of the same.
    //             moves = swaps you get, tilesPerPoint = cleared tiles for 1 point
    //             4 or more in one go leave a GLOWING tile (2026-12-23, "the game is a bit boring"). Swap it with any
    //             tile, or clear it in a line, and it explodes: blast = how far (1 = 3×3 tiles, 2 = 5×5, from 5 in one go)
    match: { size: 6, kinds: 5, moves: 12, tilesPerPoint: 7, blast: { 4: 1, 5: 2 } },
    //   whack  -> pests pop up in the flower beds: click them before they hide. Not the bees!
    //             every = seconds between pests, stay = how long one stays (shorter near the end)
    whack: { seconds: 20, every: 0.6, stay: 1.2, beeChance: 0.2, perPoint: 2 },
    //   memory -> flip price tags two at a time to find the 8 pairs before the time runs out.
    //             points = pairs × 10 / pairs (all pairs = 10)
    memory: { seconds: 45, pairs: 8 },
  },

  // WHAT SOME THINGS NEED before you can pick them (2026-12-12): room styles and character looks.
  // A "need" is one of:
  //   { level: 5 }       -> your player level
  //   { collection: 20 } -> % of the Collection found
  //   { cooking: 2 }     -> your Cooking level (cooking dishes trains it, food.js)
  //   { house: 3 }       -> your house level (house.js)
  // No need = free for everyone.

  // ROOM STYLES (room-styles.js): pick them in Edit layout, for each room.
  //   wallpaper / floorType -> the pattern (the color comes from the color swatches)
  //   window  -> the shape of every window in the room
  //   palette -> the window's frame and curtain colors
  roomStyles: {
    wallpaper: {
      stripes: { name: "Striped" },
      plain:   { name: "Plain paint" },
      dots:    { name: "Polka dots" },
      brick:   { name: "Brick", need: { level: 3 } },
      panels:  { name: "Wood panels", need: { level: 5 } },
      flowers: { name: "Flowers", need: { collection: 15 } },
      stars:   { name: "Starry night", need: { level: 9 } },
      damask:  { name: "Damask",       need: { house: 4 } },
      gilded:  { name: "Gilded panels", need: { house: 5 } },
      arches:  { name: "Gothic arches" },
      clouds:  { name: "Clouds" },
      lace:    { name: "Black lace", need: { level: 4 } },
      forest:  { name: "Magic forest", need: { level: 6 } },
    },
    floorType: {
      planks:  { name: "Wood planks" },
      tiles:   { name: "Checker tiles" },
      carpet:  { name: "Carpet", need: { level: 3 } },
      stone:   { name: "Stone", need: { level: 6 } },
      parquet: { name: "Parquet", need: { collection: 25 } },
      marble:  { name: "Marble", need: { level: 12 } },
      herringbone: { name: "Herringbone", need: { house: 2 } },
      grandTiles:  { name: "Grand tiles", need: { house: 5 } },
      blackTiles:  { name: "Black checkers" },
      hearts:      { name: "Heart tiles" },
      castle:      { name: "Castle stone", need: { level: 5 } },
      meadow:      { name: "Meadow", need: { level: 8 } },
    },
    window: {
      classic: { name: "Classic" },
      cottage: { name: "Cottage", need: { level: 2 } },
      arched:  { name: "Arched", need: { level: 5 } },
      round:   { name: "Round", need: { collection: 30 } },
    },
    palette: {
      coral:  { name: "Coral",  frame: "#f4f1ea", curtain: "#e07a5f" },
      forest: { name: "Forest", frame: "#8a5a33", curtain: "#6a994e" },
      ocean:  { name: "Ocean",  frame: "#f4f1ea", curtain: "#3d5a80" },
      sunny:  { name: "Sunny",  frame: "#2b2d42", curtain: "#e9c46a", need: { level: 4 } },
      rose:   { name: "Rose",   frame: "#fbe3ea", curtain: "#ef476f", need: { level: 7 } },
      royal:  { name: "Royal",  frame: "#d4a017", curtain: "#5b3a6e", need: { collection: 50 } },
      chef:   { name: "Bistro", frame: "#264653", curtain: "#f1faee", need: { cooking: 2 } },
      manor:  { name: "Manor",  frame: "#f4f1ea", curtain: "#2d6a4f", need: { house: 3 } },
      velvet: { name: "Velvet", frame: "#d4a017", curtain: "#9d0208", need: { house: 5 } },
      midnight: { name: "Midnight", frame: "#2b2735", curtain: "#4b2e6b" },
      fairy:    { name: "Fairy",    frame: "#fdf3f6", curtain: "#f7a8c4" },
      vampire:  { name: "Vampire",  frame: "#17131f", curtain: "#8c2333", need: { level: 5 } },
      lilac:    { name: "Lilac",    frame: "#f4eefb", curtain: "#b79ae0", need: { level: 5 } },
    },
  },

  // FIRST STEPS (first-steps.js, 2026-12-12): goals for your first day or two, with a reward
  // each, in Quests › First steps. They show what to do after the tutorial and lead you through
  // the game. "target" = how much is needed, "unlock" = only once that part of the game is open.
  // All done: the last reward (a blanket ladder: with the welcome week's candles and sheepskin,
  // you're one armchair away from the Hygge corner set).
  firstSteps: {
    goals: [
      // Playtest 2c: the first two are Ana's tour (tutorial.js). Claiming them brings you to level 4,
      // where pets open. levelUp: 4 -> the XP you still need to reach level 4 (never more).
      { id: "tour",      text: "Finish Ana's tour of the neighborhood",             target: 1,  reward: { furniture: "armchair", xp: 100 } },
      { id: "leaves",    text: "Help a neighbor: sweep the leaves in their yard",   target: 3,  reward: { gold: 20, levelUp: 4 } },
      { id: "places",    text: "Go on trips to 3 different places",                 target: 3,  reward: { gold: 30 } },
      { id: "furniture", text: "Have 10 pieces of furniture at home",               target: 10, reward: { wood: 20, cloth: 10 } },
      { id: "request",   text: "Help a neighbor: finish a request on the Board",    target: 1,  reward: { gold: 40 } },
      { id: "skill",     text: "Get any skill to level 2",                          target: 2,  reward: { oak: 1, silk: 1, copper: 1 } },
      { id: "set",       text: "Complete a set (tip: a yoga mat + a ball + dumbbells = Home gym)", target: 1, reward: { gold: 50 } },
      { id: "yard",      text: "Put something in your yard",                        target: 1,  unlock: "yard", reward: { flowers: 15, herbs: 10 } },
      { id: "cook",      text: "Cook a dish in Craft › Kitchen",                    target: 1,  unlock: "food", reward: { crops: 20 } },
      { id: "level",     text: "Reach player level 5",                              target: 5,  reward: { gold: 100 } },
    ],
    finalReward: { furniture: "blanketLadder" },
  },

  // WELCOME WEEK (welcome-week.js, 2026-12-12): a gift for each of the first 7 DAYS you come back
  // after your first day (a "day" = the quest day, it starts at 4:00). A missed day never resets
  // anything: the next gift just waits for you. Keys: gold and materials, plus
  //   furniture -> placed in your room     xp -> for your best trait     hat -> unlocks an exclusive hat
  welcomeWeek: [
    { gold: 60 },
    { wood: 20, metal: 10, parts: 10 },
    { oak: 2, wool: 2, silk: 1 },
    { furniture: "candles" },                       // days 4 and 6: pieces of the Hygge corner set
    { xp: 200 },
    { furniture: "sheepskin", gold: 100 },
    { hat: "partyHat", gold: 150 },
  ],

  // CHARACTER LOOKS that need something (appearance.js). Everything not listed is free.
  lockedLooks: {
    hat: {
      strawHat: { level: 3 }, headphones: { level: 6 }, flowerCrown: { collection: 20 },
      chefHat: { cooking: 2 }, crown: { collection: 60 }, partyHat: { welcome: 7 },
      bunnyEars: { level: 4 }, witchHat: { level: 5 }, tiara: { collection: 30 }, topHat: { level: 9 },
    },
    // (2026-12-23) Goth AND fairy tale always have free pieces, so everyone can be themselves from the
    // first minute (tests check it). What's locked is the showy part: something to play for.
    top: {
      cardigan: { level: 4 }, trenchCoat: { level: 7 }, chefJacket: { cooking: 3 },
      skeleton: { level: 3 }, leather: { level: 5 }, kimono: { level: 6 }, gown: { level: 8 }, prince: { level: 8 }, robe: { level: 10 },
    },
    bottom: { tutu: { level: 3 }, leatherPants: { level: 4 }, breeches: { level: 6 } },
    shoes: { bunny: { level: 3 }, platforms: { level: 4 }, elf: { level: 6 }, glass: { level: 8 } },
    back: { fairyWings: { level: 3 }, batWings: { level: 3 }, cape: { level: 7 }, butterfly: { collection: 30 }, angel: { collection: 45 } },
  },

  // FOOD (food.js, 2026-12-12; S6 "simplify": every dish does something DIFFERENT, 2026-12-12).
  // Cook at home (Craft › Kitchen), then eat it: a dish helps for "hours" game hours.
  // It counts for activities you START while it lasts (saved on the activity), and hearts live.
  // ONE dish at a time (2026-12-28: food doesn't stack). course -> only its place in the Kitchen's list.
  // Cooking is quick: no timer, but you must be home.
  // Cooking a dish gives "xp" Cooking XP (the chef hat, the chef jacket and the Bistro curtains
  // need a Cooking level: no separate "dishes cooked" counter to learn).
  //   cost   -> common materials (never special ones)
  //   effect -> what it does:  haul  = +value materials on trips      luck  = +value chance of rare
  //             finds and blueprints on trips   safe = -value chance of bad health (sick, tired...)
  //             craftSpeed = crafting takes -value time   xp = +value XP from work, study, trips, crafting
  //             hearts = +value hearts from helping your street
  //   short  -> a few words for buttons and chips
  food: {
    hours: 8,
    xp: 50,
    dishes: {
      pancakes: { name: "Lumberjack pancakes",   icon: "🥞", course: "meal", effect: "haul",       value: 0.3,  short: "+30% materials on trips",      cost: { crops: 12, flowers: 4 } },
      chowder:  { name: "Fisher's chowder",      icon: "🍲", course: "meal", effect: "luck",       value: 1,    short: "2× rare finds & blueprints",    cost: { fish: 6, crops: 8 } },
      sandwich: { name: "Scrapper's sandwich",   icon: "🥪", course: "meal", effect: "safe",       value: 0.75, short: "-75% chance to get sick or hurt", cost: { crops: 8, fish: 4, herbs: 2 } },
      salad:    { name: "Garden salad",          icon: "🥗", course: "meal", effect: "craftSpeed", value: 0.3,  short: "Crafting 30% faster",           cost: { herbs: 8, crops: 6 } },
      pie:      { name: "Harvest pie",           icon: "🥧", course: "dessert", effect: "xp",         value: 0.25, short: "+25% XP",                      cost: { crops: 10, wood: 6, flowers: 2 } },
      tea:      { name: "Bargain tea & cookies", icon: "🍵", course: "dessert", effect: "hearts",     value: 0.5,  short: "+50% hearts from your street",  cost: { herbs: 6, crops: 6, flowers: 4 } },
      // From your back garden: new kinds of help, so each one is a real choice too.
      // (New dishes go at the END: Cook Together sends a dish by its place in this list.)
      breakfast:  { name: "Farmhouse breakfast",  icon: "🥚", course: "meal", effect: "grow",      value: 0.2,  short: "What you plant grows 20% faster", unlock: "garden", cost: { eggs: 3, milk: 1, wheat: 4 } },
      applePie:   { name: "Apple pie",            icon: "🍎", course: "dessert", effect: "gold",      value: 0.25, short: "+25% gold from work",            unlock: "garden", cost: { apples: 6, wheat: 4, eggs: 2 } },
      cake:       { name: "Strawberry cake",      icon: "🍰", course: "dessert", effect: "tripSpeed", value: 0.15, short: "Trips are 15% shorter",          unlock: "garden", cost: { strawberries: 8, wheat: 4, milk: 1 } },
      sunBread:   { name: "Sunflower bread",      icon: "🍞", course: "meal", effect: "clicks",    value: 1,    short: "Speed up clicks count double",   unlock: "garden", cost: { sunflowers: 5, wheat: 8 } },
      soup:       { name: "Pumpkin soup",         icon: "🎃", course: "meal", effect: "cure",      value: 1,    short: "Feel better right away",         unlock: "garden", cost: { pumpkins: 3, carrots: 6, milk: 1 } },
    },
  },

  // COOK TOGETHER (cook-together.js, 2026-12-17): the co-op game for two players.
  //   seconds          -> how long a game lasts; stoveSeconds -> more time if the house has a stove
  //   oopsSeconds      -> a wrong ingredient costs this much time
  //   sizes            -> ingredients EACH player adds: the 1st dish, the 2nd... (the last one repeats)
  //   shuffleFrom      -> after this many dishes the shelves change with every order
  //   bubbleSeconds    -> how long "Fish" stays on your friend's screen
  //   prizes           -> cook this many dishes, win this much food (both players). Your best game
  //                       of the day counts, so a day never gives more than the last line.
  //   answerSeconds    -> an invitation waits this long; quietSeconds -> after "Not now"
  //   lostSeconds      -> nothing heard from the other player: the game ends
  //   ingredients      -> always an even number: half on each shelf
  coop: {
    seconds: 90,
    stoveSeconds: 10,
    countdownSeconds: 4,
    oopsSeconds: 3,
    sizes: [1, 1, 2, 2, 2, 2, 3],
    shuffleFrom: 4,
    bubbleSeconds: 4,
    prizes: [{ dishes: 3, foods: 1 }, { dishes: 6, foods: 2 }, { dishes: 9, foods: 3 }],
    xpPerFood: 30,
    maxDishes: 60,
    answerSeconds: 30,
    quietSeconds: 60,
    lostSeconds: 10,
    ingredients: [
      { name: "Carrot", icon: "cookCarrot" }, { name: "Tomato", icon: "cookTomato" }, { name: "Fish", icon: "cookFish" },
      { name: "Mushroom", icon: "cookMushroom" }, { name: "Egg", icon: "cookEgg" }, { name: "Cheese", icon: "cookCheese" },
      { name: "Onion", icon: "cookOnion" }, { name: "Potato", icon: "cookPotato" }, { name: "Pepper", icon: "cookPepper" },
      { name: "Corn", icon: "cookCorn" }, { name: "Lemon", icon: "cookLemon" }, { name: "Herbs", icon: "cookHerbs" },
    ],
    dishes: [
      { name: "Veggie soup", icon: "🍲" }, { name: "Noodle bowl", icon: "🍜" }, { name: "Big salad", icon: "🥗" },
      { name: "Street pizza", icon: "🍕" }, { name: "Curry", icon: "🍛" }, { name: "Stew", icon: "🥘" },
      { name: "Omelette", icon: "🍳" }, { name: "Savory pie", icon: "🥧" },
    ],
  },

  // THE BACK GARDEN (garden.js, 2026-12-19): the little farm behind your house.
  //   crops     -> hours: how long it grows (game hours); seed: gold to plant one bed; yield: what one bed gives
  //   sameBonus -> the same crop in other beds: 5% faster for each, at most "sameMost" beds (25%). A mix = normal speed
  //   water     -> watering takes 30% off the time left, once per crop. Rain (and snow) waters every bed for you
  //   friendWater -> a friend's watering takes 15% off too, once per crop (so there's always something they can do)
  //   fertilizer -> half the time left, once per crop (the pig makes it)
  //   clearCost -> clearing a wild patch: the 1st, the 2nd... Gold AND harvest (2026-12-20): with gold alone, a player
  //               with 3,000 saved bought the whole garden in one minute. A regular player earns about 750 a day and
  //               puts half of it here: the 1st the same day, the 2nd after 2-3 days, the 3rd after 5, then slower and slower.
  //   animals   -> cost: to bring one home (null = there from the start); eats -> gives, after "hours"
  //   apples    -> each tree gives this many, once a day
  //   friends   -> in someone's garden: beds you can water there in 24 hours, hearts for each, and the most in
  //                24 hours in all gardens. THE SERVER CHECKS THESE (supabase/24-back-garden.sql: change both!)
  //                npcBedsPerDay -> the same for your made-up neighbors' gardens (only in your save)
  //   prices    -> [buy, sell] in the Market. The rule: one bed sold (minus its seeds) never beats a city trip
  // Cozy rules: nothing ever dies or gets sick, nobody can steal, a harvest waits for you as long as you like.
  garden: {
    beds: 12,
    startBeds: 6,
    clearCost: [
      { gold: 60 },
      { gold: 500, carrots: 30 },
      { gold: 800, wheat: 40 },
      { gold: 1400, strawberries: 50 },
      { gold: 2000, sunflowers: 60 },
      { gold: 2800, pumpkins: 70 },
    ],
    crops: {
      carrots:      { hours: 2, seed: 3,  yield: 6 },
      wheat:        { hours: 3, seed: 4,  yield: 6 },
      strawberries: { hours: 5, seed: 7,  yield: 6 },
      sunflowers:   { hours: 6, seed: 9,  yield: 6 },
      pumpkins:     { hours: 8, seed: 12, yield: 6 },
    },
    favorite: { yield: 8, changeDays: 7 },   // your favorite crop (farm-stand.js): more from each bed; change it once a week
    sameBonus: 0.05,
    sameMost: 5,
    water: 0.3,
    friendWater: 0.15,
    fertilizer: 0.5,
    xpPerHour: 4,          // Urban farming XP for one bed: its hours × this
    animals: {
      hens:  { name: "Hens",  cost: null, hours: 2, eats: { wheat: 2 },   gives: { eggs: 3 } },
      ducks: { name: "Ducks", cost: { gold: 90 }, hours: 3, eats: { wheat: 2 },   gives: { eggs: 3 } },
      pig:   { name: "Pig",   cost: { gold: 600, carrots: 40 }, hours: 3, eats: { carrots: 3 }, gives: { fertilizer: 1 } },
      cow:   { name: "Cow",   cost: { gold: 1800, wheat: 80 }, hours: 4, eats: { wheat: 4 },   gives: { milk: 2 } },
    },
    apples: 3,
    friends: { bedsPerGarden: 3, bedsPerDay: 12, npcBedsPerDay: 6, hearts: 1 },
    prices: {
      carrots: [2, 1], wheat: [3, 1], strawberries: [5, 2], sunflowers: [6, 2], pumpkins: [9, 3],
      apples: [5, 2], eggs: [5, 2], milk: [9, 4],
    },
  },

  // THE FARM STAND (farm-stand.js, 2026-12-20): swap crops with friends and neighbors. Never gold.
  //   crate       -> a small crate of each thing. Every line is worth about the same (18 gold at the Market),
  //                  so a swap is always fair. sizes: 3 -> a big crate is 3 small ones.
  //   crates      -> how many on your stand      swapsPerDay -> how many you can take from others in a day
  //                  (swapsPerDay is also in supabase/25-farm-stand.sql: change both!)
  //   botHours    -> nobody wanted your crate for this many game hours [min, max]? A made-up neighbor takes it
  //   hearts      -> for taking somebody's crate
  //   fillHours   -> each of your crates can be filled again this many game hours after you filled it
  //                  (2027-01-01: crates are in the Market now, so they go fast)
  stand: {
    crate: { carrots: 9, wheat: 6, strawberries: 4, sunflowers: 3, pumpkins: 2, apples: 4, eggs: 4, milk: 2 },
    sizes: 3,
    crates: 3,
    swapsPerDay: 5,
    botHours: [6, 20],
    hearts: 1,
    fillHours: 12,
  },

  // METRICS (metrics.js, 2026-12-18): what players do, counted per day (supabase/14-metrics.sql: the same limits)
  metrics: { maxKeys: 400, maxPerKey: 20000 },

  // FOUR IN A ROW (four-in-a-row.js, 2026-12-17): the versus game. The server has the real rules
  // (supabase/12-four-in-a-row.sql: the same 3 days there).
  //   prizeGold  -> for the first game you finish each day, win or lose
  //   prizeMoves -> only if the game had at least this many moves (not for giving up at once).
  //                 The same for trophies and the ranking (supabase/13-games-ranking.sql: 7 there too)
  //   lateDays   -> no answer for this long: you can take the win
  //   lookAgainMs -> asks the server at most once in this time when a friend plays live
  //   seenKept   -> how many ended games the save remembers (so each one is told once)
  fourRow: {
    prizeGold: 40,
    prizeMoves: 7,
    lateDays: 3,
    lookAgainMs: 400,
    seenKept: 80,
  },

  // THE WANDERING MERCHANT (merchant.js, 2026-12-12): now and then a merchant stops at
  // your door for a few hours with 3 random deals. Each deal can be taken once.
  // It gives the materials you have too much of a use, and brings what you're short of.
  //   chancePerGameHour -> the chance each game hour that the merchant comes
  //   stayGameHours     -> how long the merchant stays
  //   dealValue         -> [min, max] gold worth of what you give (Market buy prices)
  //   dealBonus         -> EVERY deal gives at least this much more worth than you give (1.25 = +25%).
  //                        (2027-01-01, players: "Marlo's deals are bad sometimes". Each deal is there once,
  //                        so the gain stays small: about 25 gold a deal.)
  //   specialWorth      -> the same as dealValue, for the deals that bring special materials (small ones)
  //   blueprint         -> chance that a deal is a blueprint copy, and what a copy is worth in gold
  //   weights           -> how often each kind of deal shows up (the 1st one is always a swap)
  merchant: {
    chancePerGameHour: 0.1,   // 2026-12-23 (was 0.06): about 1.6 visits a day, because he can't come while he's here. 0.14 = 2 a day
    stayGameHours: 6,
    deals: 3,
    dealValue: [40, 100],
    dealBonus: 1.25,
    specialWorth: [15, 45],
    blueprint: { chance: 0.2, value: 150 },
    rareChance: 0.25,   // a "special" deal is a rare material (for gold) this often
    weights: { swap: 3, sell: 3, special: 2 },
  },

  // THE TUTORIAL (tutorial.js, fun pass F2): a neighbor shows you around.
  //   maxSeconds -> the first trip and the first craft take at most this many REAL seconds
  //                 (even when an hour is a real hour), so you see results right away
  //   gift       -> what the neighbor gives you for your first craft (a Band poster needs 5 cloth)
  //   reward     -> at the end
  // BEGINNER SPEED (decided 2026-12-12): while you're new, trips, crafts, study and work
  // go FASTER, so the first hours are full of small wins (cozy games like Hay Day do this:
  // the first crops take minutes). It fades as your PLAYER level grows:
  //   level 1-2: ×30 (a 1h trip = 2 real minutes), level 3: ×10, level 4: ×4, level 5+: normal.
  //   (×30 since real time, 2026-12-12: right after the tutorial something must finish every few
  //    minutes, or a new player runs out of things to do and closes the game)
  // Only TIME changes, never the rewards or the XP (trait level 5 still takes about a week).
  // Playtest 2: "fast until level 3, then way too slow" (×30 fell to ×10, then ×4: a wall).
  // Now ×30 until level 4, then a gentle slope down to normal at level 9. With the
  // double XP below, levels 1 -> 5 (pets) take about 25 minutes of active play.
  beginnerSpeed: [
    { upToLevel: 4, speed: 30 },
    { upToLevel: 5, speed: 15 },
    { upToLevel: 6, speed: 8 },
    { upToLevel: 7, speed: 4 },
    { upToLevel: 8, speed: 2 },
  ],
  // BEGINNER XP: trips, study and crafting give more XP while you're new (× bonus)
  beginnerXp: [
    { upToLevel: 4, bonus: 2 },
    { upToLevel: 5, bonus: 1.5 },
  ],

  // THE FIRST DAY (decided 2026-12-12): free furniture, your first craft, and a trait level.
  //   houseGift  -> furniture your neighbor gives you at "hello" (piece #1). It MAKES gold: you place it
  //                 yourself and see "+0.5 gold / hour" (2026-12-18, "why build furniture?")
  //   houseGifts -> more housewarming furniture that comes with it (playtest 2b, 2026-12-13: "make them
  //                 love the rewards"): a lamp and a plant
  //   (the armchair at the end is now the "tour" goal in RULES.firstSteps: claimed in Quests)
  //   gift      -> cloth for the first craft, the Band poster (piece #2)
  //   study     -> the trait and the session (game hours) you study: 2h = 100 XP = level 1
  // firstTrip: ONE button at the bus stop (new-player notes 2026-12-12): long enough to read
  // and play the mini-game, short enough to stay fun. crateGold: so the first Collect has something.
  // firstTrip.haulHours: it takes 30 seconds (was 1 minute until 2026-12-18), but brings what an 8h trip brings (materials and the
  // chance of a find; the XP stays a 2h trip's). maxSeconds: the first crafts and the lesson (seconds).
  // questGift: Ana's gift for your first daily request: it completes the Teen room set
  // (poster + carpet + lava lamp). blueprintGift: a blueprint you can use at Tailoring level 1.
  tutorial: { maxSeconds: 8, firstTrip: { hours: 2, seconds: 30, haulHours: 8 }, houseGift: "easel", houseGifts: ["lamp", "plant"], gift: { cloth: 10 },
              study: { trait: "tailoring", hours: 2 }, crateGold: 5,
              reward: { gold: 50 }, questGift: "lavaLamp",
              // Playtest 2c: Ana's yard is full of leaves (you sweep them: a goal), her yard tip
              // brings what a flower bed costs, and the pets tip ends the first day at level 4.
              guideLeaves: 3, yardGift: "flowers", questSet: "teenRoom", blueprintGift: "rug",
              // quietSeconds: a new tip waits until you didn't tap in an open window for this long
              quietSeconds: 4,
              // Ana's tips: a few seconds between two tips (playtest 2b: Ana talks about EVERY new
              // feature right when it opens; the 💡 button at the top turns her tips off).
              tipGapSeconds: 4,
              inviteTipLevel: 5,   // Ana tells how to bring real friends from this level (the first day ends at 4)
              // Where Ana puts her first gift: in the middle, where you see it (the playtest
              // found it hidden behind the chat box in the default corner)
              houseGiftSpot: { x: 330, y: 150 } },

  // YOUR PLAYER LEVEL (decided 2026-12-11, the "fun pass"): ALL your trait XP added up.
  // Level L needs xpStep × L × (L - 1) XP in total:
  // + slowStep × (L - 1) × (L - 2) (playtest 2026-12-12, 7 days: a new player was level 5 on day 2
  // and 6 things opened at once). Level 2 stays at 100 XP (the tutorial's first trip + lesson), and
  // the later levels take longer: about one new thing a day, the Living room (level 6) around day 4-5.
  //   level 2 = 100 XP, 3 = 350, 4 = 750, 5 = 1300, 6 = 2000, 8 = 3850
  playerLevel: { xpStep: 50, slowStep: 25, max: 99 },

  // GRADUAL UNLOCKS: a new player only sees the basics (room, trips, crafting,
  // work, My Home, and the social side: friends, messages, chat, the map; decided
  // 2026-12-12: "this is a social game", a level 1 player with a question asks the chat).
  // Each level opens something new, so the first minutes are simple and every level
  // brings a surprise. Once open, a thing stays open.
  //   id    -> what code checks with isUnlocked(id) (unlocks.js)
  //   level -> the player level that opens it
  //   icon  -> a pixel icon (ui-pixel.js), name + text -> the "New!" popup
  //
  // ONE NEW THING AT A TIME (2026-12-19, a friend: "too many screens I don't understand"):
  // a level EARNS a thing, but earned things wait in line (in the order of this list) and open one by one:
  //   atOnce    -> doesn't wait: it opens with the level (Ana's first day needs these)
  //   unlockPace.restMinutes -> real minutes between two new things, once you've looked at the last one
  //   unlockPace.waitMinutes -> never looked at it? The next one comes after this long anyway
  //   unlockPace.maxLevelsLate -> the promise (2026-12-23, a friend was level 9 without the Street app or the
  //     city; then a second one): a thing never opens later than this many levels after its own.
  //     lateFrom = only from this player level on (the first day ends at 4: no pile of new screens there)
  // The Street app and the city don't wait at all (atOnce): that's where friends find each other.
  unlockPace: { restMinutes: 3, waitMinutes: 10, maxLevelsLate: 1, lateFrom: 5 },
  unlocks: [
    { id: "quests",    level: 2, atOnce: true, icon: "quests",  name: "Quests",          text: "Neighbors post 3 requests every day. Deliver them for gold and hearts." },
    { id: "study",     level: 2, atOnce: true, icon: "study",   name: "Study",           text: "Study on your computer to level up a trait without going out." },
    { id: "food",      level: 3, icon: "craft",   name: "Kitchen",         text: "Craft › Kitchen: cook dishes. Each one helps differently for a few hours: bigger trips, luck, safety, speed, XP or hearts!" },
    { id: "yard",      level: 3, icon: "craft",   name: "Yard decorations", text: "Craft › Yard: decorate the front of your house." },
    { id: "pets",      level: 4, atOnce: true, icon: "pets", name: "Pets", text: "Adopt a pet. Pets help at home and on trips." },
    { id: "market",    level: 4, icon: "market",  name: "Market",          text: "Buy and sell materials. Rich? Buy ready-made furniture." },
    { id: "events",    level: 4, icon: "events",  name: "Events",          text: "Quests › Events: seasons and holidays! During Halloween, Christmas and New Year, collect tokens for limited items." },
    { id: "collection", level: 5, icon: "collection", name: "Collection",  text: "Everything you can collect: furniture, yard things, pets and rare finds. Fill it for rewards!" },
    { id: "merchant",  level: 5, icon: "market",  name: "Wandering merchant", text: "Now and then a merchant stops at your door with deals: trade what you have too much of!" },
    { id: "street",    level: 5, atOnce: true, icon: "street",  name: "Street projects", text: "Build a park with your neighbors, stage by stage. Watch it grow on the map!" },
    { id: "city",      level: 6, atOnce: true, icon: "city",    name: "City",            text: "The city map: see every street, and vote for the next building." },
    { id: "house",     level: 6, icon: "house",   name: "Bigger house",    text: "My Home › House: build a Living room! Your house grows outside too, for everyone to see." },
    // late: true = added to the game later: older saves don't have it yet, so it waits in line for them too (unlocks.js)
    // More room for pets (F7): goals after level 10 too (keep this list in level order)
    { id: "garden",    level: 7,  icon: "carrots", late: true, name: "Back garden",    text: "Behind your house: plant, water and harvest, and look after hens. Friends can come and water for you. Go through the gate in your yard!" },
    { id: "stand",     level: 8,  icon: "apples", late: true, name: "Farm stand",     text: "In your back garden: pick a favorite crop that gives more, and swap crops with everybody in the Market." },
    { id: "career",    level: 8,  icon: "profession", late: true, name: "Careers",     text: "On your computer: the city's buildings open careers. Study one, work as it for more gold, and help a neighbor every day." },
    { id: "pet2",      level: 8,  icon: "pets",   name: "2nd pet slot",    text: "Your home has room for a 2nd pet. Visit the Adoption Center!" },
    { id: "pet3",      level: 11, icon: "pets",   name: "3rd pet slot",    text: "Room for a 3rd pet!" },
    { id: "pet4",      level: 15, icon: "pets",   name: "4th pet slot",    text: "Room for a 4th pet!" },
    { id: "pet5",      level: 20, icon: "pets",   name: "5th pet slot",    text: "Room for a 5th pet: a full house!" },
  ],

  // All the traits (skills). id = the name used in the save, name = what players see.
  traits: [
    { id: "carpentry",   name: "Carpentry",     icon: "🪚", group: "Crafting & Production" },
    { id: "engineering", name: "Engineering",   icon: "⚙️", group: "Crafting & Production" },
    { id: "tailoring",   name: "Tailoring",     icon: "🧵", group: "Crafting & Production" },
    { id: "cooking",     name: "Cooking",       icon: "🍳", group: "Crafting & Production" },
    { id: "woodworking", name: "Woodworking",   icon: "🪵", group: "Gathering & Resources" },
    { id: "recycling",   name: "Recycling",     icon: "♻️", group: "Gathering & Resources" },
    { id: "gardening",   name: "Gardening",     icon: "🌿", group: "Gathering & Resources" },
    { id: "fishing",     name: "Fishing",       icon: "🎣", group: "Gathering & Resources" },
    { id: "farming",     name: "Urban farming", icon: "🌾", group: "Gathering & Resources" },
    { id: "thrifting",   name: "Thrifting",     icon: "🛍️", group: "Gathering & Resources" },
    // "trading" is called Commerce on screen (Negotiation became part of it: market.js mergeNegotiation)
    { id: "trading",     name: "Commerce",      icon: "💰", group: "Knowledge & Utility",
      perk: "Better Market prices: every level, sell for 5% more and buy for 2% less." },
    // resting: not shown until it does something (elections). The XP you have stays yours.
    { id: "leadership",  name: "Leadership",    icon: "👑", group: "Knowledge & Utility", resting: true },
    // career: true = studied in the computer's Career tab, not with the others (RULES.careers)
    { id: "doctor",      name: "Doctor",        icon: "🩺", group: "Career", career: true },
    { id: "teacher",     name: "Teacher",       icon: "🍎", group: "Career", career: true },
    { id: "chef",        name: "Chef",          icon: "🧑‍🍳", group: "Career", career: true },
    { id: "firefighter", name: "Firefighter",   icon: "🚒", group: "Career", career: true },
    { id: "scientist",   name: "Scientist",     icon: "🔬", group: "Career", career: true },
  ],
};

// FAST MODE, for testing only: index.html?dev&fast on YOUR computer (file:// or localhost)
// makes a game hour 10 seconds again (a day = 4 minutes). On the website it does nothing,
// like the cheat panel (dev-panel.js has the same check).
if (new URLSearchParams(location.search).has("fast") && new URLSearchParams(location.search).has("dev")
    && (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname))) {
  RULES.secondsPerGameHour = 10;
  RULES.unlockPace = { ...RULES.unlockPace, restMinutes: 0.5, waitMinutes: 2 };
}

// ---------------------------------------------------------
// THE BACK GARDEN (garden.js): the maths
// ---------------------------------------------------------
// The price of a material in the Market, [buy, sell], or null if it's not sold there
function getMarketPrice(thing) {
  if (Object.hasOwn(RULES.market.prices, thing)) return RULES.market.prices[thing];
  return Object.hasOwn(RULES.garden.prices, thing) ? RULES.garden.prices[thing] : null;
}

// What "amount" of a thing costs (buying) or pays (selling), in gold. 0 = too few to be worth a coin.
//   commerce  -> your Commerce level       soldToday -> gold the garden's harvest made today (before Commerce)
// Buying rounds up and selling rounds down (small amounts), so nobody wins gold by buying and selling.
//   city      -> what the city's shops do: { buy: 0.05 } = 5% cheaper, { harvest: 40 } = 40 gold more a day at full price
function getMarketTotal(thing, amount, buying, commerce = 0, soldToday = 0, city = {}) {
  const price = getMarketPrice(thing), m = RULES.market;
  if (!price) return 0;
  const round = (gold) => (amount >= 10 ? Math.round(gold) : buying ? Math.ceil(gold - 1e-9) : Math.floor(gold + 1e-9));
  if (buying) return round(price[0] * amount * (1 - m.commerce.buy * commerce) * (1 - (city.buy || 0)));
  let worth = price[1] * amount;
  if (Object.hasOwn(RULES.garden.prices, thing)) {
    const full = Math.min(worth, Math.max(0, m.gardenDay + (city.harvest || 0) - soldToday));   // the part still at full price
    worth = full + (worth - full) * m.gardenAfter;
  }
  return round(worth * (1 + m.commerce.sell * commerce));
}

// The skills you can see and train (a "resting" one is hidden until it does something; careers have their own tab)
const openTraits = () => RULES.traits.filter((trait) => !trait.resting && !trait.career);

// The same crop in other beds: how much faster it grows. 1 = alone (or a mix), 1.25 = 5 more beds or a lot more
function getSameCropSpeed(others) {
  return 1 + RULES.garden.sameBonus * Math.min(RULES.garden.sameMost, Math.max(0, others));
}

// How long a crop takes, in ms. others = beds with the same crop, food = the breakfast you ate (0.2 = 20% less)
function getGrowMs(cropId, others, food = 0) {
  const ms = RULES.garden.crops[cropId].hours * RULES.secondsPerGameHour * 1000;
  return Math.round((ms / getSameCropSpeed(others)) * (1 - food));
}

// Something helped at the moment "at" (water, rain, a friend, fertilizer): "share" less of the time LEFT.
// getSoonerReady(100 (at), 200 (ready), 0.3) -> 170
function getSoonerReady(at, ready, share) {
  return ready <= at ? ready : Math.round(at + (ready - at) * (1 - share));
}

// How many one bed gives. favorite = your favorite crop, or null (farm-stand.js)
function getBedYield(cropId, favorite) {
  return cropId === favorite ? RULES.garden.favorite.yield : RULES.garden.crops[cropId].yield;
}

// What clearing the next wild patch costs: { gold: 500, carrots: 30 }. Each one costs a lot more than the one before.
function getClearCost(bedsOwned) {
  const g = RULES.garden;
  return g.clearCost[Math.min(g.clearCost.length - 1, Math.max(0, bedsOwned - g.startBeds))];
}

// How much gold a work shift pays.
// It's a function, so the formula can get smarter later
// (bonuses for long shifts, the "Motivated" health state...).
// profession: a Mayor or Community Leader earns a bit more per hour.
// bonus: your career and the city's Hotel (0.25 = +25%).
function getWorkReward(hours, profession = "freelancer", bonus = 0) {
  const pay = Object.hasOwn(RULES.professions, profession) ? RULES.professions[profession].pay : 1;
  return Math.round(hours * RULES.work.goldPerHour * pay * (1 + bonus));
}

// How much more a career pays at a level: a Doctor of level 3 -> 0.36, of level 4 -> 0.48. Under level 3: 0.
// skillLevel = your level in the skill that helps this career (Cooking, for a Chef)
function getCareerPay(id, level, skillLevel = 0) {
  const { pay: [first, more], skill } = RULES.careers.jobs[id];
  if (level < RULES.careers.level) return 0;
  return Math.round((first + (level - RULES.careers.level) * more + (skill ? skillLevel * skill.perLevel : 0)) * 100) / 100;
}

// THE CITY'S WEEK: Monday to Friday we give, Saturday and Sunday we vote (the clock of RULES.cityProject.zoneHours).
// time (ms) -> { weekend: this week's Saturday 00:00, monday: the next Monday 00:00 }, both in ms
function getCityWeek(time) {
  const DAY = 86400000, zone = RULES.cityProject.zoneHours * 3600000;
  const day = Math.floor((time + zone) / DAY), monday = day - ((day + 3) % 7);   // (day 0, 1/1/1970, was a Thursday)
  return { weekend: (monday + 5) * DAY - zone, monday: (monday + 7) * DAY - zone };
}

// What a city building needs: { wood: 60, gold: 200 }. done = how many the city built already (each next one is bigger)
function getCityNeeds(type, done) {
  const sizes = RULES.cityProject.sizes, size = sizes[Math.min(done, sizes.length - 1)];
  return Object.fromEntries(Object.entries(RULES.cityBuildings[type].mix).map(([thing, n]) => [thing, Math.round(n * size / 100)]));
}

// What a dish needs when you cook with "less" fewer ingredients (a Chef: 0.25). At least 1 of each.
function getDishCost(dish, less = 0) {
  return Object.fromEntries(Object.entries(dish.cost).map(([thing, n]) => [thing, Math.max(1, Math.round(n * (1 - less)))]));
}

// "CATCH IT!": everything that falls in one game, in order: [{ at (seconds), bomb, speed (1 = normal) }].
// Always the same number of good parts, so a perfect game is always possible. Only the order, the moments
// and the speeds are luck.
function getCatchDrops(random = Math.random) {
  const rules = RULES.minigame.catch, total = rules.good + rules.bombs, first = 0.4, last = rules.seconds - 2;
  const bombs = Array.from({ length: total }, (_, i) => i < rules.bombs);
  for (let i = total - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [bombs[i], bombs[j]] = [bombs[j], bombs[i]]; }   // shuffle
  const gap = (last - first) / total;
  return bombs.map((bomb, i) => ({ at: first + gap * (i + random() * 0.9), bomb, speed: rules.speeds[Math.floor(random() * rules.speeds.length)] }));
}

// SPEED UP: how many ms ONE click takes off an activity that takes fullMs in all
function getClickCut(fullMs) {
  const click = RULES.speedUp.click;
  return Math.min((click.gameSeconds / 3600) * RULES.secondsPerGameHour * 1000, fullMs * click.maxSharePerClick);
}

// How many ms clicks can still take off (clickedMs = what they took off already)
function getClickCutLeft(fullMs, clickedMs) {
  return Math.max(0, fullMs * RULES.speedUp.click.maxShare - clickedMs);
}

// The share of the time a mini-game with this many points takes off: 10 points = 0.3
function getMinigameTimeShare(points) {
  return points * RULES.speedUp.minigameSharePerPoint;
}

// What a medicine costs. off = the discounts: [0.5, 0.5] (the city's Pharmacy, and you're a Doctor) = a quarter
function getMedicinePrice(id, off = []) {
  return Math.ceil(off.reduce((price, part) => price * (1 - part), RULES.pharmacy[id].price));
}

// How much XP a study session gives.
// bonus: the city's College, a Scientist (0.25 = +25%).
function getStudyXp(hours, bonus = 0) {
  return Math.round(hours * RULES.study.xpPerHour * (1 + bonus));
}

// How much faster things go for a player of this level (1 = normal speed)
//   getBeginnerSpeed(1) = 30, getBeginnerSpeed(5) = 15, getBeginnerSpeed(9) = 1
function getBeginnerSpeed(playerLevel) {
  const step = RULES.beginnerSpeed.find((s) => playerLevel <= s.upToLevel);
  return step ? step.speed : 1;
}

// The XP bonus for a player of this level (1 = none): getBeginnerXp(2) = 2, getBeginnerXp(9) = 1
function getBeginnerXp(playerLevel) {
  const step = RULES.beginnerXp.find((s) => playerLevel <= s.upToLevel);
  return step ? step.bonus : 1;
}

// The highest trait level (10)
function maxTraitLevel() {
  return RULES.traitLevels.length - 1;
}

// Turns a trait's XP into its level, with the table above:
//   getLevel(50) = 0, getLevel(100) = 1, getLevel(6000) = 5, getLevel(99999) = 10 (the max)
function getLevel(xp) {
  let level = 0;
  while (level < maxTraitLevel() && xp >= RULES.traitLevels[level + 1]) level++;
  return level;
}

// The total XP needed to reach a level (the opposite of getLevel).
// Past the max there's no next level: Infinity ("never").
function getXpForLevel(level) {
  return level > maxTraitLevel() ? Infinity : RULES.traitLevels[Math.max(0, level)];
}

// Your player XP: the XP of every trait added up, e.g. { carpentry: 120, fishing: 80 } -> 200
function getPlayerXp(traits) {
  return Object.values(traits).reduce((sum, xp) => sum + (Number(xp) > 0 ? Number(xp) : 0), 0);
}

// The total XP needed for a player level: 1 -> 0, 2 -> 100, 3 -> 350, 4 -> 750 ...
function getPlayerLevelXp(level) {
  const p = RULES.playerLevel;
  return p.xpStep * level * (level - 1) + (p.slowStep || 0) * Math.max(0, (level - 1) * (level - 2));
}

// Turns player XP into a player level (everyone starts at level 1)
function getPlayerLevel(xp) {
  let level = 1;
  while (level < RULES.playerLevel.max && xp >= getPlayerLevelXp(level + 1)) level++;
  return level;
}

// One unlock from RULES.unlocks, or undefined
function getUnlock(id) {
  return RULES.unlocks.find((unlock) => unlock.id === id);
}

// Is this a gathering trait? (true for woodworking, recycling...)
function isGatheringTrait(traitId) {
  return traitId in RULES.gathering.places;
}

// Finds a trip's info by its length, e.g. getTrip(8).efficiency -> 0.75
function getTrip(hours) {
  return RULES.gathering.trips.find((trip) => trip.hours === hours);
}

// The gathering bonus of a trait level: getLevelBonus(0) = 1, getLevelBonus(10) = 3.5
function getLevelBonus(level) {
  const b = RULES.gathering.levelBonus;
  return 1 + b.linear * level + b.squared * level * level;
}

// How many resources IN TOTAL a trip brings back, for a trait level.
//   hours × per hour × trip efficiency × level bonus, rounded
function getGatherAmount(level, hours) {
  const g = RULES.gathering;
  return Math.round(hours * g.resourcesPerHour * getTrip(hours).efficiency * getLevelBonus(level));
}

// What a trip brings back, split between the place's materials.
//   getGatherHaul("recycling", 0, 2) -> { metal: 6, parts: 4 }
function getGatherHaul(traitId, level, hours) {
  const total = getGatherAmount(level, hours);
  const gives = RULES.gathering.places[traitId].gives;
  const haul = {};
  for (const resource in gives) haul[resource] = Math.round(total * gives[resource]);
  return haul;
}

// How much XP a trip gives. Same efficiency idea: short trips win.
function getGatherXp(hours) {
  return Math.round(hours * RULES.gathering.xpPerHour * getTrip(hours).efficiency);
}

// The real chance of a health roll, after the trait level discount.
// Example: exhausted 25%, woodworking level 3 -> 25% × (1 - 0.3) = 17.5%
// Good states (motivated) don't get smaller with level.
function getRiskChance(healthState, baseChance, traitLevel) {
  if (healthState === "motivated") return baseChance;
  const h = RULES.health;
  const factor = Math.max(h.minRiskFactor, 1 - traitLevel * h.riskDropPerLevel);
  return baseChance * factor;
}

// Finds a trait's info by its id, e.g. getTrait("recycling").icon -> "♻️"
function getTrait(id) {
  return RULES.traits.find((trait) => trait.id === id);
}

// ---------------------------------------------------------
// PET ADOPTION ODDS (pets.js uses these; later the SERVER rolls the dice)
// ---------------------------------------------------------

// The 10 coats of a species as objects: { id, name, pattern, rarity, colors }
function getPetCoats(species) {
  return RULES.pets.coats[species].map(([id, name, pattern, rarity, colors]) => ({ id, name, pattern, rarity, colors }));
}

// The chance of every coat, in %: [{ coat, chance }]
//   pity -> true: only Rare and Legendary coats can come out
// Example (cats): Ginger tabby 17%, Calico 8%, Lilac 3.5%, Galaxy 1%...
function getAdoptionOdds(species, pity) {
  const coats = getPetCoats(species).filter((c) => !pity || c.rarity === "rare" || c.rarity === "legendary");
  const weights = coats.map((c) => RULES.pets.rarities[c.rarity].weight);
  const total = weights.reduce((sum, w) => sum + w, 0);
  return coats.map((coat, i) => ({ coat, chance: (weights[i] / total) * 100 }));
}

// Picks a coat from the odds. "roll" is a random number from 0 to 1.
// Like a wheel: each coat gets a slice as big as its chance.
function pickPetCoat(odds, roll) {
  let left = roll * 100;
  for (const { coat, chance } of odds) {
    left -= chance;
    if (left < 0) return coat;
  }
  return odds[odds.length - 1].coat;   // (only if roll was exactly 1)
}

// ---------------------------------------------------------
// HOME: comfort, sets and production (home.js uses these; later the SERVER)
// ---------------------------------------------------------

// Counts a list of types: ["bed", "lamp", "lamp"] -> { bed: 1, lamp: 2 }
function countTypes(types) {
  const counts = {};
  for (const type of types) counts[type] = (counts[type] || 0) + 1;
  return counts;
}

// Everything about a home, from what's in it:
//   roomTypes / yardTypes -> the furniture and decoration types, e.g. ["bed", "desk"]
//   pets                  -> e.g. ["dog", "fish"], or [{ species: "dog", bond: 2 }]
//                            (bond = the pet's bond level from walks: +10% to its job per level)
// Returns:
//   comfort    -> the total comfort score
//   parts      -> where it comes from: { room, yard, pets, sets, rooms, collection }
//   sets       -> the ids of the COMPLETE sets
//   effects    -> { gold, xp, resources, craft } extra from sets (0.1 = +10%)
//   perHour    -> what the home makes per game hour, AFTER comfort and set bonuses
// (a pet = { species, bond, rarity }, or just its species)
// extraRooms = how many rooms you built (house.js): each one adds comfort
// collectionRewards = how many Collection rewards you claimed (collection.js): each one adds comfort
const getPetComfort = (rarity) => RULES.home.petComfort[rarity] || RULES.home.petComfort.common;
function getHomeReport(roomTypes, yardTypes, pets, extraRooms = 0, collectionRewards = 0) {
  const h = RULES.home;
  const room = countTypes(roomTypes);
  const yard = countTypes(yardTypes);

  // 1. Comfort from things: the 1st copy 100%, the 2nd 50%, the rest nothing
  const comfortOf = (counts) => {
    let total = 0;
    for (const [type, count] of Object.entries(counts)) {
      const points = h.comfort[type] || 0;
      for (let i = 0; i < count && i < h.comfortCopies.length; i++) total += points * h.comfortCopies[i];
    }
    return total;
  };
  const parts = { room: comfortOf(room), yard: comfortOf(yard), pets: pets.reduce((sum, pet) => sum + getPetComfort(pet.rarity), 0), sets: 0, rooms: extraRooms * RULES.house.comfortPerRoom,
    collection: collectionRewards * h.collectionComfort };

  // 2. Complete sets: every piece is there (in the right place)
  const sets = [];
  const effects = { gold: 0, xp: 0, resources: 0, craft: 0 };
  const productionBonus = {};
  for (const [id, set] of Object.entries(h.sets)) {
    const counts = set.where === "yard" ? yard : room;
    const complete = Object.entries(set.needs).every(([type, n]) => (counts[type] || 0) >= n);
    if (!complete) continue;
    sets.push(id);
    parts.sets += set.comfort;
    for (const [kind, value] of Object.entries(set.effects)) {
      if (kind === "production") {
        for (const [res, extra] of Object.entries(value)) productionBonus[res] = (productionBonus[res] || 0) + extra;
      } else {
        effects[kind] += value;
      }
    }
  }
  const comfort = Math.round(parts.room + parts.yard + parts.pets + parts.sets + parts.rooms + parts.collection);

  // 3. Production: the house + up to maxCopies of each producer + pets' jobs
  const base = {};
  const add = (makes, times) => {
    for (const [res, amount] of Object.entries(makes)) base[res] = (base[res] || 0) + amount * times;
  };
  add(h.production.house, 1);
  for (const counts of [room, yard]) {
    for (const [type, count] of Object.entries(counts)) {
      if (Object.hasOwn(h.production, type) && type !== "house") add(h.production[type], Math.min(count, h.maxCopies));
    }
  }
  for (const pet of pets) {
    const species = typeof pet === "string" ? pet : pet.species;
    const bond = typeof pet === "string" ? 0 : pet.bond || 0;
    add(h.petProduction[species] || {}, 1 + bond * RULES.trips.bond.productionPerLevel);
  }

  // × comfort (1 point = +1%) × the sets' bonus for that resource
  const perHour = {};
  for (const [res, amount] of Object.entries(base)) {
    perHour[res] = amount * (1 + comfort * h.comfortPerPoint) * (1 + (productionBonus[res] || 0));
  }
  return { comfort, parts, sets, effects, perHour };
}

// How many game hours the storage crate holds at this level
function getStorageHours(level) {
  const levels = RULES.home.storage;
  return levels[Math.min(Math.max(level, 0), levels.length - 1)].hours;
}

// ---------------------------------------------------------
// SPECIAL MATERIALS and BLUEPRINTS (blueprints.js; later the SERVER rolls)
// ---------------------------------------------------------

// Is this a special material (only from trips)? e.g. isSpecial("oak") -> true
function isSpecial(resource) {
  return Object.values(RULES.special.materials).some((m) => m.id === resource) || isRare(resource);
}

// Is this a RARE material (only specialists find it, S1)?
function isRare(resource) {
  return Object.values(RULES.special.rare.materials).some((m) => m.id === resource);
}

// How many rare materials a trip SHOULD bring (with decimals): 0 below the specialist level
function getRareExpected(level, hours) {
  const r = RULES.special.rare;
  if (level < r.minLevel) return 0;
  return hours * (r.perHour + r.perLevel * (level - r.minLevel));
}

// How much special material a trip SHOULD bring, with decimals (e.g. 1.4)
function getSpecialExpected(level, hours) {
  return hours * RULES.special.perHour * getTrip(hours).efficiency * getLevelBonus(level);
}

// The real amount: the whole part, plus one more if the roll (0 to 1) is under the decimals
//   expected 1.4, roll 0.3 -> 2      expected 1.4, roll 0.7 -> 1
function getSpecialAmount(level, hours, roll) {
  const expected = getSpecialExpected(level, hours);
  return Math.floor(expected) + (roll < expected % 1 ? 1 : 0);
}

// The chance to find a blueprint on a trip of this length, with this level of the place's skill (0 to 1)
function getBlueprintChance(hours, level) {
  const c = RULES.special.chance;
  return Math.min(1, Math.min(c.max, c.base + c.perHour * hours) + c.perLevel * level);
}

// Which place hides a recipe's blueprint (a gathering trait id), or null if it needs none
function blueprintPlace(recipeId) {
  for (const [place, list] of Object.entries(RULES.special.blueprints)) {
    if (list.includes(recipeId)) return place;
  }
  return null;
}

// ---------------------------------------------------------
// QUEST BOARD (quests.js; later the SERVER makes the boards)
// ---------------------------------------------------------

// The game day number: it goes up by one every "dayHours" game hours
function getQuestDay(now, offsetMinutes = new Date(now).getTimezoneOffset()) {
  // ONE "game day" for everything daily (F7): quests, neighbor chats and gifts, the event gift,
  // leaf help. It starts at resetHour in YOUR time zone (4:00 at night, so it never resets
  // while you're playing in the evening). The playtest found quests resetting at UTC midnight
  // and the event gift at local midnight: two different "days".
  const hourMs = RULES.secondsPerGameHour * 1000;
  const local = now - offsetMinutes * 60000 - RULES.quests.resetHour * hourMs;
  return Math.floor(local / (RULES.quests.dayHours * hourMs));
}

// One "help wanted" job for the board (help-jobs.js). Like getQuest: the same day and
// player always give the same job, so refreshing can't reroll it.
//   neighbors -> [{ id, specialty }]: someone who ISN'T a specialist in that trait asks for help
// Returns { from, recipe, trait, level, hours, tip, tier } or null.
function getHelpJob(day, playerId, slot, neighbors) {
  const h = RULES.helpJobs;
  const tier = h.tiers[slot];
  const rng = makeRng(day * 4241 + playerId * 17 + slot * 7727 + 99991);
  const [min, max] = tier.levels;
  const recipes = Object.keys(RULES.crafting.recipes).filter((id) => {
    const r = RULES.crafting.recipes[id];
    return r.trait && !r.event && !r.harvest && r.level >= min && r.level <= max;
  });
  if (!recipes.length) return null;
  const recipeId = recipes[Math.floor(rng() * recipes.length)];
  const recipe = RULES.crafting.recipes[recipeId];
  const askers = neighbors.filter((n) => n.specialty !== recipe.trait);   // they can't do it themselves
  const pool = askers.length ? askers : neighbors;
  const from = pool.length ? pool[Math.floor(rng() * pool.length)].id : null;
  const tip = Math.round(recipe.hours * h.minTipPerHour * (1 + rng() * h.tipExtra));
  return { from, recipe: recipeId, trait: recipe.trait, level: recipe.level, hours: recipe.hours, tip, tier: tier.name };
}

// The smallest tip allowed for a job of "hours" game hours (S2 hiring uses it too)
function getMinHelpTip(hours) {
  return Math.round(hours * RULES.helpJobs.minTipPerHour);
}

// How long a help job takes for a helper at "level" when the job needs "needed":
// each level above makes it faster (game hours). e.g. 6h, needs 5, you're 7 -> 6 × 0.8 = 4.8h
function getHelpHours(hours, level, needed) {
  const h = RULES.helpJobs;
  const faster = Math.min(h.maxFaster, Math.max(0, level - needed) * h.fasterPerLevel);
  return Math.round(hours * (1 - faster) * 100) / 100;
}

// A "random" number generator that always gives the SAME numbers for the same seed.
// (So refreshing the page can't give you a new board: the board comes from the day.)
function makeRng(seed) {
  let a = Math.floor(seed) >>> 0;
  return function () {   // "mulberry32": a tiny, well-known generator
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One request for a day, a player and a slot (0 easy, 1 medium, 2 hard).
//   variant   -> goes up when you swap it (a different request)
//   neighbors -> the ids of who can ask
// Returns { from, needs: { wood: 12, oak: 2 }, gold, hearts, tier }
function getQuest(day, playerId, slot, variant, neighbors, garden = false) {
  const q = RULES.quests;
  const tier = q.tiers[slot];
  const rng = makeRng(day * 7919 + playerId * 31 + slot * 104729 + variant * 15485863);
  const between = ([min, max]) => min + Math.floor(rng() * (max - min + 1));

  const needs = {};
  const asks = [...q.asks];
  for (let i = 0; i < tier.asks; i++) {
    const thing = asks.splice(Math.floor(rng() * asks.length), 1)[0];   // no repeats
    needs[thing] = between(tier.amount);
  }
  if (tier.special) {
    const specials = Object.values(RULES.special.materials);
    needs[specials[Math.floor(rng() * specials.length)].id] = between(tier.special);
  }

  // Your back garden is open: sometimes they ask for what grows there (its own dice, so the rest doesn't change)
  if (garden && slot < 2) {
    const dice = makeRng(day * 6151 + playerId * 17 + slot * 7027 + variant * 99991);
    if (dice() < q.gardenChance) {
      const goods = Object.keys(q.gardenAsks), thing = goods[Math.floor(dice() * goods.length)];
      const [min, max] = q.gardenAsks[thing];
      delete needs[Object.keys(needs)[0]];
      needs[thing] = min + Math.floor(dice() * (max - min + 1));
    }
  }

  // Reward: what it would cost to BUY it in the Market, × the tier's bonus
  let value = 0;
  for (const [thing, amount] of Object.entries(needs)) {
    const price = getMarketPrice(thing);
    value += amount * (price ? price[0] : q.specialValue);
  }
  const from = neighbors.length ? neighbors[Math.floor(rng() * neighbors.length)] : null;
  return { from, needs, gold: Math.round(value * tier.gold + (tier.extra || 0)), hearts: tier.hearts, tier: tier.name };
}

// A pet's bond level from its walks: 0 walks -> 0, 3 -> 1, 8 -> 2... (RULES.trips.bond)
function getPetBond(walks) {
  return RULES.trips.bond.walks.filter((needed) => walks >= needed).length;
}

// The Market's price for a ready-made furniture or decoration, from its crafting cost:
// gold + every material at the Market's BUY price (special materials at the quest value),
// times priceMultiplier, rounded up to 5.
//   getShopPrice({ wood: 30, gold: 10 }) -> (30 × 3 + 10) × 4 = 400
function getShopPrice(cost) {
  let worth = 0;
  for (const [thing, amount] of Object.entries(cost)) {
    if (thing === "gold") worth += amount;
    else if (RULES.market.prices[thing]) worth += amount * RULES.market.prices[thing][0];
    else worth += amount * RULES.quests.specialValue;   // a special material from trips
  }
  const shop = RULES.market.shop;
  return Math.ceil((worth * shop.priceMultiplier) / shop.roundTo) * shop.roundTo;
}

// Can the Market sell this? Only real furniture / decorations, never blueprint or event ones.
function isSoldInShop(kind, id) {
  if (kind === "room") return Object.hasOwn(RULES.crafting.recipes, id) && !blueprintPlace(id) && !RULES.crafting.recipes[id].event && !RULES.crafting.recipes[id].harvest;
  if (kind === "yard") return Object.hasOwn(RULES.decorations.items, id) && !RULES.decorations.items[id].event;
  return false;
}

// TRIP MINI-GAME: the most points you can get (5 rounds × 2 = 10)
function getMinigameMaxPoints() {
  return RULES.minigame.rounds * RULES.minigame.points.perfect;
}

// The extra materials for some points: 0.05 per point (10 points = +50%).
// SECURITY: points come from the browser, so they're checked: a whole number, 0 to the max.
function getMinigameBonus(points) {
  const safe = Number.isInteger(points) ? Math.min(Math.max(points, 0), getMinigameMaxPoints()) : 0;
  return safe * RULES.minigame.bonusPerPoint;
}

// A trip's materials with the mini-game bonus: { wood: 10 } + 30% -> { wood: 13 }
function applyMinigameBonus(haul, points) {
  const bonus = getMinigameBonus(points);
  const result = {};
  for (const thing in haul) result[thing] = Math.round(haul[thing] * (1 + bonus));
  return result;
}

// A neighbor's friendship level from points: 0 -> 0, 5 -> 1, 12 -> 2 ... (RULES.neighbors.levels)
function getFriendshipLevel(points) {
  const levels = RULES.neighbors.levels;
  let level = 0;
  while (level + 1 < levels.length && points >= levels[level + 1]) level++;
  return level;
}

// A quest's gold for a friend: +10% per friendship level, rounded
function getFriendQuestGold(gold, level) {
  return Math.round(gold * (1 + level * RULES.neighbors.questGoldPerLevel));
}

// RARE FINDS: the chance of a find on a trip (before pity), e.g. 2h at level 0 = 6%
function getFindChance(level, hours) {
  const f = RULES.finds;
  return Math.min(f.max, f.perHour * hours * (1 + level * 0.1));
}

// Which find, from a random number 0..1 for the rarity: "common" | "rare" | "legendary"
function pickFindRarity(roll) {
  const weights = Object.entries(RULES.finds.rarity);
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  let at = roll * total;
  for (const [rarity, weight] of weights) {
    if (at < weight) return rarity;
    at -= weight;
  }
  return weights[0][0];
}

// A room's build cost check: what's missing, or "" (house.js shows it)
function getRoomCost(roomId) {
  return Object.hasOwn(RULES.house.rooms, roomId) ? RULES.house.rooms[roomId].cost : null;
}

// SEASONS (seasons.js): which season a month is in (1 = January ... 12 = December).
// southern = true flips it (in the southern hemisphere, December is summer).
//   getSeason(12, false) -> "winter"    getSeason(12, true) -> "summer"
function getSeason(month, southern = RULES.seasons.southern) {
  const m = southern ? ((month + 5) % 12) + 1 : month;   // 6 months later
  for (const [id, season] of Object.entries(RULES.seasons.list)) {
    if (season.months.includes(m)) return id;
  }
  return "spring";
}

// HOLIDAY EVENTS: is an event on, on this date? (month 1-12, day 1-31, year)
// Returns { id, key } or null. key = the event + the year it STARTED,
// e.g. New Year from Dec 27, 2026 to Jan 7, 2027 is "newyear-2026" the whole time.
function getActiveEvent(year, month, day) {
  const today = month * 100 + day;   // Dec 27 -> 1227: easy to compare
  for (const [id, event] of Object.entries(RULES.events.list)) {
    const start = event.start[0] * 100 + event.start[1];
    const end = event.end[0] * 100 + event.end[1];
    const crossesNewYear = end < start;
    const on = crossesNewYear ? today >= start || today <= end : today >= start && today <= end;
    if (on) return { id, key: id + "-" + (crossesNewYear && today <= end ? year - 1 : year) };
  }
  return null;
}

// The next event that starts after this date: { id, days } (days until it starts)
function getNextEvent(date) {
  let best = null;
  for (const [id, event] of Object.entries(RULES.events.list)) {
    for (const year of [date.getFullYear(), date.getFullYear() + 1]) {
      const start = new Date(year, event.start[0] - 1, event.start[1]);
      const days = Math.ceil((start - date) / 86400000);
      if (days > 0 && (!best || days < best.days)) best = { id, days };
    }
  }
  return best;
}

// How many days an event has left, counting today (date = today)
function getEventDaysLeft(id, date) {
  const event = RULES.events.list[id];
  let year = date.getFullYear();
  if (event.end[0] < event.start[0] && date.getMonth() + 1 >= event.start[0]) year++;   // ends next year
  const end = new Date(year, event.end[0] - 1, event.end[1]);
  return Math.max(1, Math.floor((end - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000) + 1);
}

// CRAFTING COST (crafting.js, yard.js, market.js): what this thing costs YOU right now.
//   cost        -> the recipe's normal cost, e.g. { wood: 30, gold: 10 }
//   traitLevel  -> your level in the recipe's trait: fewer COMMON materials (special ones never)
//   copies      -> how many you already own
//   producer    -> true if it produces something at home: then each copy makes it pricier
//   getCraftCost({ wood: 30, gold: 10 }, 5, 0, false) -> { wood: 24, gold: 10 }  (5 × 4% = -20% wood)
//   getCraftCost({ wood: 30, gold: 10 }, 0, 2, true)  -> { wood: 66, gold: 22 }  (×2.2 for the 3rd copy)
function getCraftCost(cost, traitLevel = 0, copies = 0, producer = false) {
  const t = RULES.crafting.traitBonus;
  const save = Math.min(t.maxSave, traitLevel * t.savePerLevel);
  const more = producer ? 1 + copies * RULES.crafting.copyCost : 1;
  const result = {};
  for (const [thing, amount] of Object.entries(cost)) {
    const common = Object.hasOwn(RULES.market.prices, thing);   // wood, metal... (not gold, not specials)
    result[thing] = Math.max(1, Math.ceil(amount * more * (common ? 1 - save : 1)));
  }
  return result;
}

// How many game hours a craft takes with your trait level (before the home's music bonus)
//   getCraftHours(4, 5) -> 3 (5 levels × 5% = -25%)
function getCraftHours(hours, traitLevel = 0) {
  const t = RULES.crafting.traitBonus;
  return hours * (1 - Math.min(t.maxFaster, traitLevel * t.fasterPerLevel));
}

// What adopting your next pet costs, when you have "petCount" pets now.
// again = you put a pet up for adoption at this price before: 25% less (pets.js keeps which ones)
function getPetCost(petCount, again = false) {
  const costs = RULES.pets.costs, cost = costs[Math.min(petCount, costs.length - 1)];
  return again ? Math.round(cost * (1 - RULES.pets.againLess)) : cost;
}

// ---------------------------------------------------------
// Four in a Row (four-in-a-row.js): a game is the columns played so far, like "3324".
// The board: 42 places (row * 7 + column, row 0 = the bottom) -> 0 (who started), 1 (the other), -1 (empty)
function rowBoard(moves) {
  const board = Array(42).fill(-1), heights = Array(7).fill(0);
  [...moves].forEach((col, i) => { board[heights[col]++ * 7 + Number(col)] = i % 2; });
  return board;
}

// The row where a piece would land in this column (-1 = full)
function rowSpot(moves, col) {
  const height = [...moves].filter((c) => Number(c) === col).length;
  return height < 6 ? height : -1;
}

// The places of the winning line (4 or more), or null. Only the last move can make one.
function rowLine(moves) {
  if (moves.length < 7) return null;
  const board = rowBoard(moves), col = Number(moves[moves.length - 1]);
  const row = [...moves].filter((c) => Number(c) === col).length - 1, who = board[row * 7 + col];
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const line = [row * 7 + col];
    for (const side of [1, -1]) {
      for (let step = 1; ; step++) {
        const c = col + dc * side * step, r = row + dr * side * step;
        if (c < 0 || c > 6 || r < 0 || r > 5 || board[r * 7 + c] !== who) break;
        line.push(r * 7 + c);
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}

// Cook Together (cook-together.js): a shuffled copy of a list
function shuffledCopy(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Every ingredient on one of the two shelves: [[the host's 6], [the friend's 6]]
// (an ingredient is its place in RULES.coop.ingredients)
function dealCoopShelves(random = Math.random) {
  const all = shuffledCopy(RULES.coop.ingredients.map((_, i) => i), random);
  return [all.slice(0, all.length / 2), all.slice(all.length / 2)];
}

// The next order: the same number of ingredients from each shelf, so nobody just watches
function makeCoopOrder(dishesDone, shelves, random = Math.random) {
  const sizes = RULES.coop.sizes, size = sizes[Math.min(dishesDone, sizes.length - 1)];
  const need = shuffledCopy(shelves.flatMap((shelf) => shuffledCopy(shelf, random).slice(0, size)), random);
  return { dish: Math.floor(random() * RULES.coop.dishes.length), need, done: need.map(() => false) };
}

// How much food this many dishes wins
function coopFoods(dishes) {
  return RULES.coop.prizes.reduce((most, prize) => (dishes >= prize.dishes ? Math.max(most, prize.foods) : most), 0);
}

// The wandering merchant's deals (merchant.js)
// ---------------------------------------------------------
// What one unit is worth in gold: the Market's buy price (special materials: quest value)
function getThingValue(thing) {
  const price = getMarketPrice(thing);
  return price ? price[0] : isRare(thing) ? RULES.special.rare.value : RULES.quests.specialValue;
}

// What a side of a deal is worth in gold: { wood: 20, gold: 5 } -> 65
function getDealWorth(things) {
  return Object.entries(things).reduce((sum, [thing, n]) => sum + n * (thing === "gold" ? 1 : getThingValue(thing)), 0);
}
// EVERY deal is good for you: how many of "thing" you get for what you give (rounded up, so never less)
function getDealAmount(give, thing) {
  return Math.ceil((getDealWorth(give) * RULES.merchant.dealBonus) / (thing === "gold" ? 1 : getThingValue(thing)));
}
// ...and how much gold Marlo asks for one thing of this value (rounded down)
function getDealPrice(value) {
  return Math.floor(value / RULES.merchant.dealBonus);
}

// Rolls the merchant's deals from what you have.
//   resources -> your materials, e.g. { wood: 120, herbs: 3, ... }
//   blueprintIds -> blueprints you could get (the ones you never found first)
//   random -> the dice (Math.random; tests can pass their own)
// Returns a list like:
//   { kind: "swap",    give: { wood: 20 },  get: { herbs: 25 } }
//   { kind: "sell",    give: { wood: 30 },  get: { gold: 113 } }
//   { kind: "special", give: { wood: 10 },  get: { pearl: 2 } }
//   { kind: "blueprint", give: { gold: 120 }, blueprint: "piano" }
// SECURITY NOTE: rolled in the browser for now. Later the server rolls and checks every trade.
function getMerchantDeals(resources, blueprintIds = [], random = Math.random) {
  const m = RULES.merchant;
  const pick = (list) => list[Math.floor(random() * list.length)];
  const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);   // trades come in fives
  // Your materials, most first: the merchant wants your plenty and brings what you lack
  const commons = Object.keys(RULES.market.prices).sort((a, b) => (resources[b] || 0) - (resources[a] || 0));
  const have = commons.filter((t) => (resources[t] || 0) >= 5);   // (never something you have none of)
  const plenty = (have.length ? have : commons).slice(0, 3);
  const short = commons.slice(-3);
  const between = ([min, max]) => min + random() * (max - min);
  // You give about this much worth of something, and get more worth of the other thing
  const trade = (kind, give, get, range) => {
    const side = { [give]: round5(between(range) / getThingValue(give)) };
    return { kind, give: side, get: { [get]: getDealAmount(side, get) } };
  };

  const make = {
    swap() {
      const give = pick(plenty);
      return trade("swap", give, pick(short.filter((t) => t !== give)), m.dealValue);
    },
    sell() {
      return trade("sell", pick(plenty), "gold", m.dealValue);
    },
    special() {
      const give = pick(plenty);
      // Now and then a RARE material (S1), for gold: a way to get one without a specialist
      if (random() < m.rareChance) return { kind: "special", give: { gold: getDealPrice(RULES.special.rare.value) }, get: { [pick(Object.values(RULES.special.rare.materials)).id]: 1 } };
      return trade("special", give, pick(Object.values(RULES.special.materials)).id, m.specialWorth);
    },
  };

  const deals = [make.swap()];   // always one swap (the point of a trader!)
  const kinds = Object.entries(m.weights).flatMap(([kind, w]) => Array(w).fill(kind));
  let blueprintGiven = false;
  while (deals.length < m.deals) {
    if (!blueprintGiven && blueprintIds.length && random() < m.blueprint.chance) {
      blueprintGiven = true;
      deals.push({ kind: "blueprint", give: { gold: getDealPrice(m.blueprint.value) }, blueprint: pick(blueprintIds) });
    } else {
      deals.push(make[pick(kinds)]());
    }
  }
  return deals;
}
