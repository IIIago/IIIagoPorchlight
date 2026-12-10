// =========================================================
// MAIN
// Starts the game. This file loads LAST, so every function
// from the other files already exists when it runs.
// =========================================================

loadState();      // state.js:     load the save, or start a new game
setupDevPanel();  // dev-panel.js: only does something with ?dev
drawRoom();       // room.js:      draw the room and furniture
updateHud();      // hud.js:       show gold and resources
setupPhone();     // phone.js:     connect the phone buttons
setupCharacter(); // character.js: create the character and start it

// The game "tick": runs every second (1000 milliseconds).
function gameTick() {
  checkActivity();  // activities.js: is a timer done? (also right after loading,
                    //                 for timers that ended while the page was closed)
  refreshPhone();   // phone.js:      keep the open app's numbers up to date
}
gameTick();                     // once right now
setInterval(gameTick, 1000);    // then every second
