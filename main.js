// =========================================================
// MAIN
// Starts the game. This file loads LAST, so every function
// from the other files already exists when it runs.
// =========================================================

loadState();      // state.js:     load the save, or start a new game
mergeNegotiation(); // market.js:  Negotiation is part of Commerce now
recordLogin();    // state.js:     write down this login (last login, Profile)
setupUnlocks();   // unlocks.js:   your player level and what's open (others ask isUnlocked)
setupSound();     // sound.js:     music and sounds start on the first click
setupHousePlan(); // house-plan.js: the house cut open, to change rooms
setupHouse();     // house.js:     your rooms (before the room is drawn)
setupRoomStyles(); // room-styles.js: each room's wallpaper, floor and windows
setupHouseLook();  // house-look.js:  your house's walls and roof style (outside)
setupPixelUi();   // ui-pixel.js:  draw the pixel-art frames and icons
setupI18n();      // i18n.js:     Portuguese? translate the screen (BEFORE emoji become icons)
setupEmojiIcons();   // ui-polish.js: UI emoji become pixel icons
setupDevPanel();  // dev-panel.js: only does something with ?dev
drawRoom();       // room.js:      draw the room and furniture
setupHud();       // hud.js:       the face, hearts and Bag buttons
updateHud();      // hud.js:       show gold, hearts, comfort...
setupPhone();     // phone.js:     connect the phone buttons
setupPhoneHome(); // phone-home.js: your app order, pages, dragging apps
setupOutside();   // outside.js:   connect the bus stop menu
setupComputer();  // computer.js:  the computer in your room (work and study)
setupMissingHelp(); // crafting.js: "Missing: 12 wood" buttons take you there
setupLayout();    // layout.js:    connect the Edit layout button
setupScenes();    // scenes.js:    connect the Room / Yard button
setupNeighborhood(); // neighborhood.js: the map button and repairs
setupCareers();   // careers.js:   your career (before anything that pays or costs)
setupCity();      // city.js:      what you gave, and the app's buttons
setupCityMap();   // city-map.js:  the city button and clicks on the city
checkElections(); // election.js:  count the votes if a new mandate started while you were away
setupChat();      // chat.js:      the chat box on the right
setupFriends();   // friends.js:   check saved friends and requests
setupMessages();  // messages.js:  check saved messages, a welcome from a neighbor
setupPets();      // pets.js:      check saved pets, clicks on pets and the shelter
setupBlueprints(); // blueprints.js: check saved blueprints
setupQuests();    // quests.js:    today's quest board
setupNeighbors(); // neighbors.js: personalities, friendship, visits, birthdays
setupCollection(); // collection.js: what you've collected (counts what you already have)
setupNotifications(); // notifications.js: the saved list, the report popup
setupSeasons();   // seasons.js:   the season, and the holiday event's tokens (old ones become gold)
setupTripEvents(); // trip-events.js: a story waiting for your choice?
setupTripScenes(); // trip-scenes.js: the trip animation and the activity card
setupMinigame();  // minigame.js:  the "Help out!" game during trips
setupSpeedUp();   // speedup.js:   clicks, energy drinks and the Speed up window
setupRankings();  // ranking.js:   your best scores (checks the save)
setupDaily();     // daily.js:     today's 3 missions
setupMerchant();  // merchant.js:  is the wandering merchant still here? (checks the save)
setupGarden();    // garden.js:    the back garden: cleans the save, the rain while you were away
setupStand();     // farm-stand.js: the farm stand's window
setupFood();      // food.js:      your dishes, and the one you ate
setupCoop();      // cook-together.js: the co-op game with a friend
setupFourRow();   // four-in-a-row.js: the versus game
setupAsk();       // ui-polish.js: "Are you sure?" windows
setupMetrics();   // metrics.js: what players do (for the owner)
setupWelcomeWeek();   // welcome-week.js: a gift for each of your first 7 days
setupPurpose();       // purpose.js: the "Next" button
setupFirstSteps();    // first-steps.js:  goals with rewards for your first day
setupHelpJobs();      // help-jobs.js:    neighbors hire you as a specialist
setupHiring();        // hire.js:         hire a specialist to build for you
setupStreet();        // street.js:       the street builds projects together (park, lamps...)
setupHolidayProject(); // holiday-project.js: the street decorates for each holiday
setupNpcs();          // npcs.js:         neighbors who play: they grow, gift, trade, deliver
checkLook();      // appearance.js: a locked look in the save? Back to the default
setupFurnitureStorage();   // furniture-storage.js: what you put away
setupHome();      // home.js:      the storage crate (catch up on time away), comfort chip
setupCharacter(); // character.js: create the character and start it
updateHealthLook(); // health.js:  show the health state on the character
setupNewLooks();  // unlocks.js:   "NEW" tags for looks and room styles that opened
applyUnlocks();   // unlocks.js:   hide the buttons that aren't open yet (map, city, chat)
setupMobile();    // mobile.js:    phones: the camera, the ☰ menu, touch, the install button
setupTutorial();  // tutorial.js:  a neighbor shows new players around
// online.js: the account button; still signed in? sync the cloud save.
// title.js:  the title screen waits for it, then shows Sign in or Play.
setupTitle(setupOnline());
setupRealNeighbors();
setupFeedback();        // feedback.js: the Feedback app
setupAdmin();           // admin.js: the owner's panel, and gifts from the Porchlight team
setupLive();            // live.js: friends online now, walking together, emotes
setupPush();
setupParkTogether();    // park-together.js: the merry-go-round's window            // push.js: phone pings when a trip is back (if the player said yes)
setupFriendHelpers();   // friend-helpers.js: friends who need a specialist
setupStreetVisits();    // street-visit.js: seeing a friend's street as a guest
setupStreetSocial();    // street-social.js: likes and gifts with friends   // real-neighbors.js: friends' houses on your street (checks for changes now and then)

// The game "tick": runs every second (1000 milliseconds).
function gameTick() {
  checkActivity();  // activities.js: is a timer done? (also right after loading,
                    //                 for timers that ended while the page was closed)
  checkNewLooks();    // unlocks.js:  a hat or a room style just opened? tag it NEW
  showWaitingReport(); // notifications.js: a report that waited while you were editing
  checkPlayerLevel(); // unlocks.js:  a new level? celebrate it, open new things
  refreshPhone();   // phone.js:      keep the open app's numbers up to date
  refreshOutside(); // outside.js:    same for the window menu
  refreshComputer(); // computer.js:  same for the computer (the timers)
  updateActivityCard(); // trip-scenes.js: what you're doing + time left
  updateMinigameButton(); // minigame.js: "Help out!" while you're on a trip
  drawSpeedPopup(); // speedup.js:    the Speed up window's time left
  checkHealth();    // health.js:     has the health state run out?
  parkTick();       // park-together.js: time together in the park (daily hearts)
  cozyTick();       // cozy-life.js: the rocking chair rocks while you sit in it
  updateHealthChip(); // hud.js:      count down the time left
  updateClockChip();  // game-clock.js: "☀️ Day 3 · 14:00"
  checkNewDay();      // game-clock.js: a new day? a banner says what's new
  updateLighting();   // game-clock.js: day and night (the tint, a new sky at dawn and dusk)
  updateFoodChip();   // food.js:     the dish you ate (hours left)
  checkWelcomeWeek(); // welcome-week.js: a new day = a gift (the first 7 days)
  updateNextGoal();   // purpose.js: the "Next" button
  checkFirstSteps();  // first-steps.js:  a goal done? Say so (once)
  hireTick();         // hire.js:         someone takes your job, the work goes on
  streetTick();       // street.js:       the neighbors' share, a neighbor's build, the vote
  checkHoliday();     // holiday-project.js: the neighbors gave the rest? the street lights up
  npcsTick();         // npcs.js:         new requests, deliveries, levels and gifts
  checkWeather();   // weather.js:    new weather? (maybe a storm)
  seasonsTick();    // seasons.js:    a new season or holiday? (redraws, the Quests app's badge)
  soundTick();      // sound.js:      rain and wind sounds follow the weather
  tickLeaves();     // leaves.js:     leaves fall in the yards
  checkTaxes();     // city.js:       time to pay city taxes?
  checkElections(); // election.js:   a new mandate? count the votes
  chatTick();       // chat.js:       made-up players talk
  placeTick();      // crafting.js:   a new piece to place? edit mode opens
  friendsTick();    // friends.js:    now and then someone sends you a friend request
  gardenTick();     // garden.js:     the rain waters, something is ready
  friendGardenTick(); // garden-friends.js: the garden you're visiting
  standTick();      // farm-stand.js: a made-up neighbor takes an old crate
  petsTick();       // pets.js:       your pets walk around the room
  homeTick();       // home.js:       your home fills the storage crate
  neighborsTick();  // neighbors.js:  sometimes a neighbor drops by
  merchantTick();   // merchant.js:   sometimes a wandering merchant stops at your door
  houseTick();      // house.js:      is a new room built?
  drawPlanButton(); // house-plan.js: the house button
  refreshHousePlan(); // house-plan.js: the rooms (who is there, a countdown while building)
  collectionTick(); // collection.js: anything new for your collection?
  drawScenePanel(); // neighborhood.js: keep the repair button up to date
  mobileTick();     // mobile.js:     the chat button, room for the activity card
}
gameTick();                     // once right now
setInterval(gameTick, 1000);    // then every second
