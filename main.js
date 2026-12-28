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
setupTables();    // crafting.js:  small things that were stuck behind a desk go on top of it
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
storeExtraFurniture();   // furniture-storage.js: a room with more pieces than it holds now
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
// Each step runs on its own: if one breaks, the others go on. (Before 2026-12-23 an error in the weather
// also stopped the garden, the friends and everything below it, until you refreshed the page.)
const brokenSteps = new Set();
function safely(step) {
  try { step(); } catch (error) {
    if (brokenSteps.has(step.name)) return;       // say it once, not every second
    brokenSteps.add(step.name);
    setTimeout(() => { throw error; });           // still a real error in the browser's console
  }
}
function gameTick() {
  safely(checkActivity);  // activities.js: is a timer done? (also right after loading,
                    //                 for timers that ended while the page was closed)
  safely(checkNewLooks);    // unlocks.js:  a hat or a room style just opened? tag it NEW
  safely(showWaitingReport); // notifications.js: a report that waited while you were editing
  safely(checkPlayerLevel); // unlocks.js:  a new level? celebrate it, open new things
  safely(refreshPhone);   // phone.js:      keep the open app's numbers up to date
  safely(refreshOutside); // outside.js:    same for the window menu
  safely(refreshComputer); // computer.js:  same for the computer (the timers)
  safely(updateActivityCard); // trip-scenes.js: what you're doing + time left
  safely(updateMinigameButton); // minigame.js: "Help out!" while you're on a trip
  safely(drawSpeedPopup); // speedup.js:    the Speed up window's time left
  safely(checkHealth);    // health.js:     has the health state run out?
  safely(parkTick);       // park-together.js: time together in the park (daily hearts)
  safely(cozyTick);       // cozy-life.js: the rocking chair rocks while you sit in it
  safely(updateHealthChip); // hud.js:      count down the time left
  safely(updateClockChip);  // game-clock.js: "☀️ Day 3 · 14:00"
  safely(checkNewDay);      // game-clock.js: a new day? a banner says what's new
  safely(updateLighting);   // game-clock.js: day and night (the tint, a new sky at dawn and dusk)
  safely(updateFoodChip);   // food.js:     the dish you ate (hours left)
  safely(checkWelcomeWeek); // welcome-week.js: a new day = a gift (the first 7 days)
  safely(updateNextGoal);   // purpose.js: the "Next" button
  safely(checkFirstSteps);  // first-steps.js:  a goal done? Say so (once)
  safely(hireTick);         // hire.js:         someone takes your job, the work goes on
  safely(buildersTick);     // builders.js:     the helper's timer, in your room and in friends' rooms
  safely(streetTick);       // street.js:       the neighbors' share, a neighbor's build, the vote
  safely(checkHoliday);     // holiday-project.js: the neighbors gave the rest? the street lights up
  safely(npcsTick);         // npcs.js:         new requests, deliveries, levels and gifts
  safely(checkWeather);   // weather.js:    new weather? (maybe a storm)
  safely(seasonsTick);    // seasons.js:    a new season or holiday? (redraws, the Quests app's badge)
  safely(soundTick);      // sound.js:      rain and wind sounds follow the weather
  safely(tickLeaves);     // leaves.js:     leaves fall in the yards
  safely(checkTaxes);     // city.js:       time to pay city taxes?
  safely(checkElections); // election.js:   a new mandate? count the votes
  safely(chatTick);       // chat.js:       made-up players talk
  safely(placeTick);      // crafting.js:   a new piece to place? edit mode opens
  safely(friendsTick);    // friends.js:    now and then someone sends you a friend request
  safely(gardenTick);     // garden.js:     the rain waters, something is ready
  safely(friendGardenTick); // garden-friends.js: the garden you're visiting
  safely(standTick);      // farm-stand.js: a made-up neighbor takes an old crate
  safely(petsTick);       // pets.js:       your pets walk around the room
  safely(homeTick);       // home.js:       your home fills the storage crate
  safely(neighborsTick);  // neighbors.js:  sometimes a neighbor drops by
  safely(merchantTick);   // merchant.js:   sometimes a wandering merchant stops at your door
  safely(houseTick);      // house.js:      is a new room built?
  safely(drawPlanButton); // house-plan.js: the house button
  safely(refreshHousePlan); // house-plan.js: the rooms (who is there, a countdown while building)
  safely(collectionTick); // collection.js: anything new for your collection?
  safely(drawScenePanel); // neighborhood.js: keep the repair button up to date
  safely(mobileTick);     // mobile.js:     the chat button, room for the activity card
}
gameTick();                     // once right now
setInterval(gameTick, 1000);    // then every second
