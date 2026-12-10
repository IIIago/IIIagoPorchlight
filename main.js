// =========================================================
// MAIN
// Starts the game. This file loads LAST, so every function
// from the other files already exists when it runs.
// =========================================================

loadState();   // from state.js: load the save, or start a new game
drawRoom();    // from room.js:  draw the room and furniture
updateHud();   // from hud.js:   show gold and resources
