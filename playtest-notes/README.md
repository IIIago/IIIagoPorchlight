# Playtest 1: real time (December 2026)

**Setup:** the game ran in REAL TIME (1 game hour = 1 real hour). Two testers:

1. **Blind new player** ([2026-12-blind-player.md](2026-12-blind-player.md)).
   - Knew nothing and learned only from the screen.
   - Played 7 real days (Dec 11 to 18), checking in at 8:00, 12:30, 19:00 and 22:00, with a time machine to skip the waiting.
   - Ended at level 10, comfort 77, 2 rooms, 1 pet, 1 set, collection 13%.
   - Could NOT test the trip mini-game: the marker doesn't move in the headless browser.
2. **Economy analyst** ([2026-12-economy.md](2026-12-economy.md)).
   - Simulated 60 days with the real `game-rules.js` for 3 kinds of player:
     - **Casual:** 3 check-ins a day.
     - **Engaged:** a check-in every 2–3 hours.
     - **AFK:** 1 check-in a day.

---

## 1. How long things take in real time

| Milestone | Blind player | Casual | Engaged | AFK |
|---|---|---|---|---|
| Level 3 (Market, Yard) | 4h | 13h | 12h | 44h |
| Level 4 (Pets) | 15h | 32h | 22h | 3.8 days |
| Level 6 (City) | 46h | 3.5 days | 2.3 days | 10 days |
| Level 10 (last unlock) | 6.2 days | 9.5 days | 6.3 days | 25 days |
| First real furniture (Nightstand) | 6h 15m | – | – | – |
| A chair, from zero | – | 13h | 10h | 2.1 days |
| Sofa / TV, from zero | – | ~2.2 days | ~1.4 days | 4–5 days |
| Piano / arcade, from zero | – | 3.1–3.6 days | 2.5 days | 7.1 days |
| First pet | 19.5h | – | – | – |
| First set (Cozy bedroom) | ~2 days | 3.8 days | 2.6 days | 9.8 days |
| Living room | 4.7 days | 13.8 days* | 12 days | 25 days |
| Music set (the hardest) | – | 25 days | 14 days | 60+ days |
| Collection 25% | – | 8.8 days | 5.3 days | 27 days |
| Collection 100% | – | **1.5–2 years** | | |

\* The simulation is slower than the blind player because it didn't farm quests with Market materials. The blind player found that trick on day 3 (see the Meta section).

**How it felt:** waits of 2–4 hours are fine. The problem is that **only one thing can run at a time** (trip, craft, study or work). So:
- Each check-in is about 2 minutes of choices, then nothing to do.
- Crafting at 22:00 wastes the whole night.
- A casual player sits idle about 6.5 hours a day.

## 2. The meta (what a min-maxer does today)

1. **Every night after the quest board resets:** buy common materials at the Market and deliver all 3 quests. Quests pay 300–550 gold a day, which is far more than anything else.
   - Example: 10 crops cost 20 gold and the quest paid 106.
2. **Run an 8h trip overnight and a 4h trip by day, always with the dog** (+1 special material per trip). A parrot is the other obvious pick (1 gold/hour).
3. **Build desks, arcades and easels up to 5 each.** Comfort multiplies their gold (×4.5 at high comfort). By week 3 your home makes **8× what work pays**, without you playing.
4. **Chat with and gift every neighbor every day.** It's free, and friends pay +10% per level on their quests.
5. **Never work. Never sell. Don't gather common materials** after level 3 (just buy them).
6. **The exploit: clicking leaves.** They fall every 20 *real* seconds, so in real time they are the best income *and* an unlimited source of hearts. That breaks the ranking and elections.

**Choices that are always beaten:** work (10 gold/hour), selling, 12h trips (study gives more XP), most traits (they don't do anything), and every pet except the dog and the parrot.

## 3. What's fun ✅
- **Adopting a pet:** the rarity roll, the reveal, petting it, bond levels.
- **The little "on the way home" stories** after trips.
- **Getting to know neighbors:** what each one loves (the ♥ in the gift menu).
- **Sets as clear goals,** and the daily 3/3 quest bonus.
- **Holiday items** (the Christmas tree bought with snowflakes), and **legendary finds** (the Tin robot).
- **Room prices feel right as goals:** about 4 days of saving for the Living room.

## 4. What's not fun ❌
- **Mornings are empty.** If you cleared the board last night, all you can do is start a timer.
- **The single activity slot.** It's never explained ("Busy studying."), and crafting blocks trips.
- **Health states feel like punishment.**
  - "Exhausted" came after the first 8h trip with no warning.
  - The only cure is a Pharmacy that no city has, and nobody explains mayors or city storage.
- **The bag fills with useless stuff** (92 metal, 45 fish), and selling it pays almost nothing.
- **Repetition:** 8 identical neighbor chats a day with the same lines, and spammy notifications (20 "Cleaned! +1 heart" in a row).
- **After level 10 (day 6–10) nothing new unlocks.**
- **The 100% collection takes years,** so its 10,000-gold reward means nothing by then.

## 5. What's unbalanced ⚖️
| Problem | Why it matters | Suggested fix |
|---|---|---|
| **Leaves use real seconds** | Unlimited gold and hearts | `leaves.seconds: 1800, max: 6`, plus a daily cap on hearts from helping |
| **Gold overflows after ~2 weeks** (~100k by day 60) | Nothing to buy, so rooms feel trivial | Weaker comfort multiplier (`maxCopies: 3`); rooms 2500 / 8000 / 18000 gold; **new gold sinks** (second floor, city projects, cosmetics) |
| **Quests + Market arbitrage** | Quests are the whole economy | Pay quests closer to what the materials cost, or make quests need trip-only materials more often |
| **Quest difficulty ≠ pay** | "Hard" paid 95, "Medium" paid 179 | Pay should go up with difficulty |
| **Work and selling are useless** | Dead choices | Work 15 gold/hour + a little XP; a better sell price |
| **One activity slot** | Casual and AFK players lose hours | **Crafting gets its own slot** (a small code change) |
| **Events too generous** | Even AFK players finish everything in ⅓ of the event; leftover tokens pay 1,200–3,400 gold | 1 token/trip hour, gift 10, leftover 1 gold; trophies 340 / 450 / 260 |
| **Too slow onboarding after the tutorial** | The tutorial takes 20 seconds, then everything takes 1–2 real hours | New players: timers ×0.25 until level 4 |
| **Health in real time** | 4h states never reach casual players; a 12h trip skips them; no cure | Shorter states; resting at home cures; apply the effect when an activity starts |
| **Two different "midnights"** | Quests reset at 00:00 UTC, the event gift at local midnight | One shared local "game day", e.g. a reset at 04:00 local |
| **Neighbor visits** | Only rolled while the page is open; the visitor leaves after 3h | Stay 12h, rolled while you're away too |
| **Collection walls** | Rare finds take ~2 years; all pet coats cost ~38,000 gold | Pity after 6 trips instead of 12; new finds more likely than repeats; pet pity after 15 adoptions |

The analyst's full set of new numbers, in RULES format, is in [2026-12-economy.md](2026-12-economy.md).

## 6. Bugs found 🐛
- **Second pet:** after your first pet, the Pets app loses the "Go to the Adoption Center" button, and the Adoption Center isn't in the city list.
- **Elections:** the mayor and leader changed with no notice, while the Elections tab still said "Mandate #1, next election in 224h".
- **Mini-game:** opening it, then closing or reloading, locks in "+0%".
- **Placement:** new furniture spawns on top of other furniture (the Christmas tree over the bed: [shot_tree.png](shot_tree.png)) or behind the room bar and phone buttons ([shot_living.png](shot_living.png)).
- **Text:**
  - neighbor lines start with a lowercase material ("wood. Now THAT is…")
  - "Find It On Trips To The The Pier"
  - "Iris is now your Friendly!"
  - "1 days ago"
  - lines that don't fit the moment ("For science: I need this for a family dinner")
  - "Rare find: Speckled egg (common)"
- **My Home › House** shows "Save up for a bigger house!" twice.
- **Profile:** every page load counts as a login.
- **The yard leaf** comes back on every visit.
- **Cost rows** are only an icon and a number: the tester mistook cloth for metal. Add names on hover.

## 7. What's missing for the game to be fun every day for a month
1. **More than one thing at a time:** at least crafting while you're on a trip.
2. **A reason to open the game in the morning:** for example, the crate full of overnight production with a small choice, a morning neighbor request, or a daily "today's special" at the Market.
3. **A use for extra materials:** cooking, city projects, donating to neighbors, upgrading furniture.
4. **Gold sinks that feel good:** a second floor, cosmetics, city buildings you help pay for.
5. **The city and mayor layer explained and playable** (or hidden until it is).
6. **More variety in neighbors:** more lines, and small story arcs.
7. **Goals after level 10:** more unlocks, places to visit, a "collection score" ranking.
