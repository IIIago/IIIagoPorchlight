# Player feedback, 2026-12-15 (2 days of real players)

Worst first. Tick an item only when it works and its tests pass.
Work happens on the branch `playtest-3-feedback`. Players see nothing until it is merged into `main`.

## Critical
- [x] 1. **Speed up timers** (craft, trips, work...): clicking, energy drinks, mini-games that cut time
- [x] 2. **Daily missions**: easy tasks every day, with rewards
- [x] 3. **Medicine from day one**: not only after the city builds a Pharmacy. First sickness: Ana shows where to buy it
- [x] 4. **Quest board cleanup**: delivered requests leave the board

## High
- [x] 5. **Notice board**: fewer neighbor (NPC) tasks, more player-focused activities
- [ ] 6. **Friend search**: finding a friend by username or id doesn't work.
      Cause found: `supabase/07-social.sql` was never run on the server. The game's side is ready.
      **Still to do (only the owner can):** Supabase > SQL Editor > paste that file > Run
- [x] 7. **Edit mode after crafting**: the open phone blocks it. Close the phone and go straight to placing
- [x] 8. **Energy drinks in the Market**

## Medium
- [x] 9. Craft filter: furniture I **don't own yet**
- [x] 10. Keep the "can craft now" filter
- [x] 11. **Level next to the face** in the top bar ("Lvl: 5"), not covering it
- [x] 12. **Category names on one line** in Portuguese, with a lowercase "e"

## Low
- [x] 13. **Marlo's notification**: calmer animation
