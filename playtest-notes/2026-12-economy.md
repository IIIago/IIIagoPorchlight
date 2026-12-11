# Economy and progression review: real time (1 game hour = 1 real hour)

Date: 2026-12-11. Source: game-rules.js plus activities, crafting, home, health, minigame, quests, blueprints,
collection, house, seasons, neighbors, pets, market, leaves, unlocks. No game files were changed.

Scripts (all in this folder):
- `loadrules.js`: loads the real game-rules.js in a node sandbox. `PATCH=v2` applies the recommended numbers.
- `analytic.js`: per-hour efficiency, quest values, shop prices, endgame comfort, pity/coupon-collector math.
- `sim.js`: Monte Carlo real-time sim (100-150 runs, 60 days) of 3 player types. `PAR=1` = crafting gets its own slot.
  Outputs: `sim-output.txt` (current rules), `sim-parallel.txt` (current rules + parallel crafting),
  `sim-v2.txt` (recommended numbers + parallel crafting).
- `rush.js`: time to ONE piece of furniture from a fresh save, if the player chases only that piece.
- `pets.js`: adoptions needed for N pet coats.

## 0. Model assumptions
- Check-ins: casual 8:00 / 13:00 / 20:00. Engaged 7:00, then every 2.5 h until 22:00 (7 a day). AFK 20:00 once a day.
  A check-in is instant: finish activity, collect crate, quests, buy, start ONE new activity (the game allows one).
- Activity length = the longest option that ends before the next check-in (casual: 4h, 4h, 12h; engaged: 2h x6 + 8h; AFK: 12h).
- Planner goes through ~38 room goals (every recipe, then desks/arcades/easels up to 5) and ~24 yard goals, in a sensible
  order: craft if ready, else study the missing craft trait, else trip to the place with the missing blueprint/special/common,
  else work. From level 3 (Market) missing commons are bought in the Market. Quests are delivered whenever possible
  (buying commons if needed; 1 swap used on an impossible special). Pets: dog, parrot, cat at level 4 when gold >= 250.
  Storage crate upgraded when affordable. Rooms built when level + cost allow.
- Mini-game average score: casual 5, engaged 6, AFK 4 points (+25/30/20% materials). Perfect runs ignored (~0%).
- Tutorial: instant 2h trip (level 2 at minute 1), instant poster, +50 gold.
- NOT modelled: leaves (see 2.1), the furniture shop, selling surplus, neighbor gifts/letters, disasters.
  All of them would make gold even MORE plentiful.

## 1. What runs on game hours vs real time

| Scales with secondsPerGameHour (becomes real hours at 3600) | Real calendar / real seconds (unchanged) |
|---|---|
| Work, study, trips, crafting (activities.js) | Seasons (real months), holiday events (real dates) |
| Health states 4-8h (health.js) | Event daily gift: LOCAL calendar day (seasons.js todayKey) |
| Home production + crate cap (home.js) | Neighbor birthdays (local date) |
| Room building 12h (house.js) | Fallen leaves: 1 every 20 REAL seconds, max 12/yard (leaves.js) |
| Weather every 6h, disasters (rolled at each weather change) | Chat cooldowns, NPC chatter, DM replies, friend requests (seconds) |
| Quest board day = 24 game h, counted from the Unix epoch => at 3600 it resets at 00:00 UTC, not local midnight | Last login: away 3 / inactive 14 / free lot 30 real days |
| Neighbor talk + gift "once a day" (uses questDay, so UTC too) | Tutorial cap: first trip / first craft max 20 real seconds |
| Neighbor visits: 12% roll per game hour, stay 3h (rolled only while the page is open) | City buildings "days" (real, not used yet) |
| City tax every 24h, elections (14-day mandate, 3-day campaign) | Mini-game (real seconds, fine) |

Consequences:
- Two different daily resets: quests/neighbors at UTC midnight (21:00 in Brazil, 01:00 in Spain), the event gift at local midnight.
- At 10 s/hour (testing) quests come every 4 real minutes and event trip tokens pour in, while leaves look tiny.
  Everything you "felt" while testing is upside down in real time: quest and trip income drop ~360x, leaves don't.

## 2. Results (current rules, median real time from the first session)

### 2.1 Player levels (what unlocks)
| Level (XP) | unlock | casual | engaged | AFK |
|---|---|---|---|---|
| 2 (100) | quests, study, collection, events | tutorial (min 1) | min 1 | min 1 |
| 3 (300) | market, yard | 13h | 12h | 44h |
| 4 (600) | pets, Living room | 32h | 22h | 3.8d |
| 5 (1000) | neighbors/social | 2.3d | 39h | 6.8d |
| 6 (1500) | city | 3.5-3.8d | 2.3d | 9.8-10.8d |
| 7 (2100) | Kitchen | 4.8d | 3.3d | 14.8d |
| 8 (2800) | elections | 6.3-6.5d | 4.3d | 18.8d |
| 10 (4500) | Studio | 9.5d | 6.3d | 24.8d |
| 15 | nothing | 17.5d | 13.3d | 42d |
Pace for casual is good (something new every 1-2 days) until level 10; after that levels unlock nothing.
Engaged is only ~1.5x faster than casual (XP per hour is flat: study 50/h, crafting 50/h, 2h trip 50/h).
Casual loses ~6.5 h/day to idle time (a 1h craft in a 5-7h gap). AFK is ~2.6x slower than casual.

### 2.2 Furniture
Rush (chase only this piece, from zero; includes trips, study, blueprint luck, market buys from level 3):
| item | casual | engaged | AFK |
|---|---|---|---|
| chair | 12-14h | 10h | 2.1d |
| 2nd desk | 31h | 31h | 3.1d |
| sofa (thrift blueprint + 4 silk) | 2.1d | 31h | 4.1d |
| TV (scrapyard blueprint, copper) | 2.3d | 34h | 5.1d |
| bookshelf / guitar | 2.3d | 31-36h | 5.1d |
| piano (carpentry 3, 8h craft) | 3.1d | 2.5d | 7.1d |
| arcade (engineering 3, 6h craft) | 3.6d | 2.4d | 7.1d |
(The bed and the first desk are starting furniture.)

Normal play (everything, in order; one activity slot):
| | casual | engaged | AFK |
|---|---|---|---|
| bedroom set | 3.8d | 2.6d | 9.8d |
| office set | 5.8d | 3.6d | 11.8d |
| TV | 11.5d | 5.7d | 33.8d |
| living set | 14.5d | 7.6d | 38.8d |
| arcade / gamer set | 13.8d | 8.6d | 32.8d |
| piano | 22-23d | 13.7d | 41.8d |
| music set (last one) | 24.8d | 14.3d | >60d for 75% of AFK runs |
| all 43 room goals + 24 yard goals | ~25d | ~15d | ~50d |
With parallel crafting (PAR=1): music set casual 13.8d, engaged 9.8d, AFK 31.8d. Living set casual 8.3d. AFK benefits most.

Blueprint luck (expected trips for ONE specific blueprint):
| | 2h | 4h | 8h | 12h |
|---|---|---|---|---|
| 1 of 2 at a place | 4.6 trips (9 h) | 3.8 (15 h) | 2.7 (22 h) | 2.5 (30 h) |
| 1 of 3 at a place | 6.1 (12 h) | 5.1 (20 h) | 3.5 (28 h) | 3.3 (40 h) |
Pity (5th trip) in days: casual ~1.7d, engaged ~0.7d, AFK 5d. OK for casual, slow for AFK.

### 2.3 Gold per day by source (mean, current rules)
| days | casual | engaged | AFK |
|---|---|---|---|
| 0-3 | home 81, quests 139 | home 92, quests 199 | home 30, quests 89 |
| 3-7 | home 155, quests 313 | home 225, quests 400 | home 52, quests 142 |
| 7-14 | home 409, quests 435 | home 939, quests 469 | home 100, quests 261 |
| 14-30 | home 1381, quests 542 | home 1894, quests 539 | home 434, quests 406 |
| 30-60 | home 1957, quests 565, work 230 | home 1945, quests 561, work 236 | home ~1000, quests 538 |
Spending: market buys (commons) 200-400/day in week 1-2, crafting gold 60-250/day, rooms. Work is almost never chosen
until there is nothing else to do. Gold at day 60: casual ~100k, engaged ~120k, AFK ~45k, with nothing to buy.
Other sources: collection milestones 100-1000 (one-off), find duplicates ~2/day, trip events ~1/day, parrot walk 20/trip.
Not modelled: leaves (below), selling home surplus (late home makes ~50-150 commons/h = +50-200 gold/h at sell price).

Leaves (real seconds, not scaled): a neighbor leaf = avg 1 gold + 1 heart + 0.9 materials. A yard refills to 12 in 4 real
minutes. 9 neighbors x 3 leaves/min = ~1,600 gold and 1,600 hearts per hour of clicking; a casual check-in that sweeps the
street (and other neighborhoods: they catch up offline) = 100-600 gold per visit. In real time this is the best income in the
game by 10-100x in the first 2 weeks, and hearts (ranking, election weight) become a click-farm.

### 2.4 Rooms
| | casual | engaged | AFK |
|---|---|---|---|
| Living (L4, 1500 g, oak 4) | 13.8d | 12.4d | 24.8d |
| Kitchen (L7, 4000 g, copper 8) | 24.3d | 16.8d | 30.8d |
| Studio (L10, 8000 g, silk 10, pearl 6) | 25.8d | 27-32d* | 52.8d |
Gold, not level, is the gate (level 10 comes on day 6-10). Saving hard for rooms (work + save) only gets the Living room
~2 days sooner and freezes everything else (work gives no XP), so it's a bad strategy. *Room specials can stall a player
who has stopped making trips (copper/silk/pearl). Mechanically a room is +10 comfort (= +2-4% production late) and 100 more
slots that you don't need (30 kinds x 2 comfort copies + 5 producers fit in one room). Rooms are only cosmetic.

### 2.5 Storage crate
Base 12h: casual night (20:00 -> 8:00) = exactly 12h, so later risers lose some. AFK loses ~50% of production until
crate level 3 (24h) at day ~19. Upgrades (850 gold + commons total) reached casual day 5/8/10.

### 2.6 Sets, collection, pets
- Sets (casual / engaged / AFK): kitsch 2.3/2.3/4.8d, bedroom 3.8/2.6/9.8, bbq 4.5/3.5/7.8, office 5.8/3.6/11.8,
  gym 7.5/4.7/17.8, garden 9.3/6.3/24.8, library 9.3/6.3/27.8, living 14.5/7.6/38.8, kitchen 14.5/8.5/39.8,
  gamer 14.3/8.6/37.8, woods 16.3/9.3/37.8, studio/jungle 22.5/12.7/55, music 24.8/14.3/>60.
- Collection total = 145 (41 furniture incl. 11 event items, 20 decor incl. 5 event, 50 pet coats, 18 finds, 16 stories).
  IDEAS.md says 129: it doesn't count the 16 event items. Without events the max is 89%.
  10%: casual 2.5d, engaged 39h, AFK 5.8d. 25%: 8.8d / 5.3d / 26.8d.
  50% and 75% need pet coats (or events): 50% = ~11 extra coats (~1,500 gold), 75% = ~45 coats (~16,000 gold).
  With the gold surplus that's day ~20 (50%) and ~30-40 (75%). 100% needs every event (a full year: Halloween is in Oct),
  all 18 rare finds and all 16 stories (see walls below).
- Pets: dog/parrot/cat at casual 4.3/6.3/7.3d, engaged 3.3/4.3/5.3d, AFK 8.8/10.8/11.8d.
  All 50 coats: 384 adoptions on average (median 362, p90 553) = 38,400 gold. 40 coats: 101 adoptions.
- Rare finds (18): rotating places, level 2 trait: 2h trips 2,494 trips, 4h 1,740, 8h 984, 12h 669 trips on average.
  Real time: casual ~1.5 years, AFK ~2 years. A specific legendary is 5% x (1 of 6 places) of finds.
- Trip stories (16): ~311 trips on average (6 possible per place, 2 "any" + 2 "pet" dilute the place ones):
  casual ~100 days, engaged ~45 days, AFK ~300 days.

### 2.7 Holiday events (tokens: 2 per trip hour + 15 daily gift + 5 per visit)
Tokens to finish = the trophy goal (earned tokens include what you spend, and the shop costs less than the trophy):
Halloween 360 in 17 days, Christmas 400 in 26 days, New Year 300 in 12 days.
| tokens/day | Halloween | Christmas | New Year |
|---|---|---|---|
| casual max (20 trip-h) 57 | day 6.3 / 17 | day 7.0 / 26 | day 5.3 / 12 |
| casual typical (8 trip-h) 33 | day 11 | day 12 | day 9 |
| engaged 59 | day 6.1 | day 6.8 | day 5.1 |
| AFK (12h trip) 40 | day 9.1 | day 10.1 | day 7.6 |
| daily gift only 15 | 255 (misses trophy) | 390 (= whole shop!) | 180 |
Everyone finishes everything, AFK included, usually in the first third/half of the event. Leftover tokens turn into
1,200-3,400 gold per event. Visits give almost nothing (rolled only while the page is open: ~0.4 visits/day casual).
Note: trip tokens are per trip HOUR, so long trips aren't punished: good, fair design.

### 2.8 Trip mini-game
+5% materials per point, once per trip, playable any time during the trip (good for real time: play it right after leaving).
At an average 5 points: +25% common materials = casual +19 commons/day (~70 gold at market buy price), engaged +22/day.
That's ~15% of income in week 1 and ~3% after week 2. It does not touch specials, blueprints, XP or tokens.
The perfect-run special (all 5 perfect in an 8% zone, getting faster) is practically never seen. It's a nice active moment,
but it becomes irrelevant once the Market sells commons (level 3, day 1).

## 3. The meta

Per real hour (trait level 0):
| action | gold-equivalent | XP | other |
|---|---|---|---|
| Work (any length) | 10 g | 0 | 30% Motivated |
| Study (any length) | 0 | 50 | levels craft traits |
| Trip 2h | 5 commons (+25% game) ~ 23 g at buy price, 12 g at sell price + 0.5 special | 50 | 12.5% blueprint/h, 3% find/h, 35% story/trip, 2 tokens/h |
| Trip 12h | 3.25 commons ~ 15 g buy + 0.33 special | 32.5 | 5% blueprint/h |
| Crafting | -cost | 40-50 | comfort, sets |
| Home | 3.7 g/h at start -> 80-120 g/h at endgame (+50-150 commons/h) | 0 | passive |
| Quests (3/day) | ~400-600 g/day for ~56 commons + 2.5 specials (+~200 over Market buy price) | 0 | hearts |
| Leaves (real seconds) | ~1,600 g/h + 1,600 hearts/h while clicking | 0 | |

Dominant strategies:
1. Comfort snowball into gold producers. desk/arcade/easel x5 + parrots, multiplied by comfort (354 by day 25 = x4.5) and the
   gamer + studio sets (x1.4): the home makes 80 g/h, 8x work, without playing. A desk pays for itself in ~3 days. After
   ~day 14 the home is 70-80% of all income, and gold piles up to ~100k by day 60 with nothing to buy.
2. Commons are just gold from level 3 (Market). Gathering commons is pointless (a 2h trip's wood is worth 30 g at buy price).
   Trips are only for specials, blueprints, XP, finds, stories and tokens. Buying commons to fill quests is a small, safe
   arbitrage (+~200 g/day, 60-80% margin).
3. Work is dominated by everything: 10 g/h, no XP, no materials. It's only a filler when nothing else is left to do.
4. Study beats trips for levels on long sessions (8h study 400 XP vs 8h trip 300). Study XP into cooking, trading,
   negotiation or leadership still levels the player, even though those traits do nothing.
5. Leaves: in real time the best active income by far (not scaled).
6. Selling: never useful (1-3 g/unit), except dumping late home surplus.

Short trips vs casual players: the efficiency curve is fair. Casual (4h+4h+12h) gets ~83% of an engaged player's daily
materials, AFK ~52%. Event tokens are per hour (fair). What is unfair is PER-TRIP rewards: stories (35%/trip), the mini-game,
the dog's +1 special, the parrot's 20 gold, bond walks, finds pity (12 trips), blueprint pity (5 trips). Engaged players do
7 trips/day, casual 3, AFK 1, so these come 2.3x / 7x as often. Biggest one: the dog's +1 special per trip doubles a 2h
trip's special output.

The one-activity rule is the real casual tax: a 0.5-2h craft uses a whole 5-12h gap. Casual idles 6.5 h/day (27% of
the day). With a separate crafting slot, casual reaches every set in about half the time (music set 24.8d -> 13.8d)
and AFK becomes playable (music set from >60d to ~32d).

## 4. Balance problems (ranked by impact)
1. Leaves in real seconds: in real time they become the best income and an unlimited heart farm (ranking, elections).
2. Gold overflow after ~2 weeks: the comfort x producer snowball (home 80+ g/h), no sinks, rooms trivial, 100k by day 60.
3. One activity slot: crafting blocks trips; 27% idle time for casual; AFK makes 1 thing a day; 0.5h items cost a whole check-in.
4. Onboarding cliff: the tutorial runs in 20 seconds, then the shortest thing takes 1h (study) or 2h (trip). After minute 10
   a new player has nothing to do for hours, and that is when most new players leave.
5. Long-term collection walls: rare finds ~1.5-2 years, stories ~100-300 days, pets 38k gold of re-rolls; 100% also needs a
   full calendar year of events. The milestone rewards (10,000 gold) mean nothing by then.
6. Events too easy and too generous: done in a third to a half of the window by every type, even AFK; Christmas shop =
   15 x 26 daily gifts alone; leftover tokens = up to 3,400 gold.
7. Work and selling are useless; commons are Market gold from level 3. Gathering commons and four of the six places lose
   their purpose after day 1.
8. Health in real time: states start when you come back (activities only finish while the page is open), so an 8h Injured
   (recycling 20%) or 6h Sick covers a casual player's next session, with no cure (the Pharmacy is a city building nobody has).
   4h states (Exhausted, Motivated) never reach a casual player's next result, so they only hit engaged players.
   Effects are checked when an activity FINISHES, so a 12h trip skips any state. A strange incentive.
9. Daily resets are mixed up: quests/neighbors at 00:00 UTC (epoch-based), the event gift at local midnight; visits are only
   rolled while the page is open and the visitor leaves after 3h, so real-time players almost never meet them.
10. Progression ends at level 10 (~day 10 casual); the crate base (12h) only just covers a night; rooms are cosmetic
   (+10 comfort for 1,500-8,000 gold); study XP into dead traits (cooking/trading/negotiation/leadership).
Minor: city tax 1 g/day means nothing; the furniture shop (3x) becomes the best late-game option (no slot, gold is
plentiful), which is fine as a sink; the perfect-run special is never seen; quest amounts don't scale with level.

## 5. Recommendations (RULES format)

```js
// 5.1 Leaves: make them a small daily kindness, not a faucet (real time is right, but much slower)
leaves: {
  seconds: 1800,          // one leaf every 30 real minutes (was 20 s)
  windyFaster: 2,
  max: 6,
  dailyHelpCap: 30,       // NEW: neighbor leaves that pay (gold/hearts) per day; after that "Thanks!" only
  reward: {
    own:      [["herbs", 1, 0.25], ["wood", 1, 0.15]],
    neighbor: [["gold", 2, 0.25], ["herbs", 1, 0.3], ["wood", 1, 0.3], ["flowers", 1, 0.2], ["cloth", 1, 0.1]],
  },
},

// 5.2 The snowball: keep it, but halve it, and add sinks
home: {
  comfortPerPoint: 0.005,  // NEW (getHomeReport: 1 + comfort * comfortPerPoint): 1 comfort = +0.5%
  maxCopies: 3,            // was 5
  storage: [
    { hours: 16 },          // a whole night + breakfast
    { hours: 24, cost: { wood: 40, metal: 20, gold: 150 } },
    { hours: 36, cost: { wood: 80, metal: 40, parts: 20, gold: 400 } },
    { hours: 48, cost: { wood: 150, metal: 80, parts: 50, gold: 900 } },  // a weekend away
  ],
  ...
},
house: {
  comfortPerRoom: 20,
  buildHours: 12,
  rooms: {
    living:  { level: 4,  cost: { gold: 2500, wood: 120, cloth: 60, oak: 4 } },
    kitchen: { level: 7,  cost: { gold: 8000, metal: 150, parts: 80, copper: 8 } },
    studio:  { level: 10, cost: { gold: 18000, wood: 250, cloth: 200, silk: 10, pearl: 6 } },
    // later: second floor rooms at 40k-100k = the long-term gold sink
  },
},
// Sink ideas that need no new system: repaint/re-skin furniture for gold, pet "spa" (re-roll eyes), neighborhood
// projects (donate gold to the city storage for a shared reward), shop restock of event items from past years.

// 5.3 Crafting: its own slot (biggest real-time QoL change; needs a small code change)
crafting: { slots: 1, sharesActivitySlot: false, ... }   // the workbench works while you're out

// 5.4 Work and study: make every option worth something
work:  { shifts: [2, 4, 8, 12], goldPerHour: 15, xpPerHour: 15 },   // XP to "trading" so working isn't a level dead end
study: { sessions: [1, 2, 4, 8], xpPerHour: 40 },                    // 2h trips (50/h) stay the best XP for active play

// 5.5 Trips: shorter first option, a smaller casual tax
gathering: { trips: [
  { hours: 1,  efficiency: 1.0 },    // NEW: for engaged players and the first day
  { hours: 2,  efficiency: 1.0 },
  { hours: 4,  efficiency: 0.92 },
  { hours: 8,  efficiency: 0.8 },
  { hours: 12, efficiency: 0.72 },
], ... },
trips: { petWalk: { dog: { special: 0.5 }, parrot: { gold: 10 }, ... } },  // per-trip bonuses: halve them
                                                     // (or scale them by trip hours: special: 0.25 per hour)

// 5.6 First day (onboarding): the tutorial cap is great; extend it softly
tutorial: { maxSeconds: 20, newPlayer: { untilLevel: 4, timeFactor: 0.25 } },  // NEW: until level 4 every timer is x0.25
                                                     // (1-2 days of 30-min trips, then real hours)

// 5.7 Pity timers that feel OK in real time
special: { pityTrips: 4, ... },                       // casual: a blueprint every ~1.3 days at worst
finds:   { perHour: 0.04, max: 0.5, pityTrips: 6,
           rarity: { common: 60, rare: 30, legendary: 10 },
           newBias: 0.5 },                            // NEW: if the roll is a duplicate, 50% chance to re-roll it once
trips:   { eventChance: 0.4, unseenWeight: 3, ... },  // NEW: stories you haven't seen are 3x more likely
pets:    { cost: 100, pityAfter: 15, duplicateRefund: 50 },  // NEW: a coat you already have refunds 50 gold

// 5.8 Events: complete with ~2/3 of the days of casual play; AFK gets the shop, the trophy is a stretch
events: {
  tokensPerTripHour: 1,
  dailyGift: 10,
  visitTokens: 5,
  leftoverGold: 1,
  list: {
    halloween: { goals: [{ tokens: 60, gold: 200 }, { tokens: 180, specials: 4 }, { tokens: 340, item: "goldenPumpkin" }] },
    christmas: { goals: [{ tokens: 80, gold: 200 }, { tokens: 250, specials: 4 }, { tokens: 450, item: "snowGlobe" }] },
    newyear:   { goals: [{ tokens: 50, gold: 200 }, { tokens: 150, specials: 4 }, { tokens: 260, item: "midnightClock" }] },
  },
},
// With these numbers: casual (20 trip-h) 32 tokens/day = Halloween 11/17 days, Christmas 14/26, New Year 8/12.
// Casual typical 20/day gets the whole shop but misses some trophies; AFK 23/day gets every shop item.

// 5.9 Health: shorter and gentler (or count it in ACTIVITIES instead of hours: "your next 2 trips")
health: {
  states: {
    motivated: { hours: 6, effects: { gold: 1.2, xp: 1.2 } },
    sick:      { hours: 3, effects: { gold: 0.9, xp: 0.8 } },
    exhausted: { hours: 2, effects: { resources: 0.75 } },
    injured:   { hours: 4, effects: { resources: 0.75, xp: 0.75 } },
  },
  risks: { gather: { woodworking: [["exhausted", 0.12]], recycling: [["injured", 0.10]], ... } },
},
// + resting at home (sleeping in your bed, any 8h study/work) should cure bad states. Apply effects by START time,
// not finish time, so a long trip doesn't skip them.

// 5.10 Neighbors and quests in real time
neighbors: { visit: { chancePerGameHour: 0.12, stayGameHours: 12, offlineRolls: true, gift: 3 } },  // visitors wait for you
quests:    { dayHours: 24, resetLocalHour: 4 },   // NEW: one shared "game day" helper (local 04:00) for quests,
                                                  // neighbor talk/gifts and the event gift
city:      { tax: { gold: 20, hours: 24 } },      // make taxes mean something (or remove until the mayor sets it)
```

Checked with the sim (`PATCH=v2 PAR=1`, see sim-v2.txt):
- Levels: casual L10 5.5d, engaged 4.7d, AFK 10.8d (was 9.5 / 6.3 / 24.8): faster, mostly thanks to parallel crafting.
  Consider xpStep 60 if that's too quick.
- Sets: living set casual 7.8d (was 14.5), music 13.3d (was 24.8); AFK music 29.8d (was >60d).
- Home gold at days 30-60: ~850/day (was ~1,950); quests ~560; work becomes a real option (~345/day when chosen).
- Rooms: Living 13.8d, Kitchen ~32d, Studio ~37d for casual: real long-term goals now.
- There is still gold left over (casual ~56k at day 60): add sinks (5.2) rather than cutting faucets further.

## 6. Things that are fine
- Unlock pacing (level 2-10) for casual. Trip efficiency curve (83% for casual). Per-hour event tokens.
- Mini-game playable any time during the trip (works in real time). The tutorial's 20 s cap.
- Room building in parallel with activities. Quest rewards tied to Market prices (always better than selling).
- Weather 6h, disasters ~2%/day for your own house, elections 14 days: all sensible in real time.
