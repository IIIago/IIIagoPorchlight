# Porchlight: Game Ideas (living design doc)

_Started 2026-12-10. Everything here is an idea, open to polish._

## Core concept (decided 2026-12-10)
- **Name: Porchlight** (decided 2026-12-12). A porch light means "someone's home, come by": your house,
  your friends and your street in one word. The GitHub repo can keep its old name for now.
- **Present day.** A modern city life sim: your room, your phone, jobs, neighbors, a city we build together.
  No medieval or fantasy setting. Every name, item and place should feel like today.
- **Resources still matter, not only money.** Furniture, clothes and food need materials, and materials come
  from places in the city. Money alone can't buy everything quickly.
- **Specialists need each other.** Nobody can master every trait, and good recipes mix materials from different
  traits. So players specialize ("the best recycler in the neighborhood") and trade, help and work in groups.
- **Built for millions of players who interact.** The social loop (trade, help, neighborhoods, city) is the heart
  of the game; solo play is the way in.
- "Going outside" means going out into the city: the door leads to city places (lumber yard, scrapyard, park,
  pier, community farm, thrift market). Later these become real places on the city map.

## Core loop: your home works for you (decided 2026-12-11)
Inspired by what makes idle games (like AFK Arena) fun, but cozy and social:
- **Your home makes things while you're away** and puts them in a **storage crate** in your yard.
  The crate holds 12 hours (upgradable to 16, 20, 24). When it's full, production stops:
  that's the gentle reason to log in. Morning + evening players never lose anything.
- **Comfort** (furniture + yard decorations + pets + sets + rooms + Collection rewards) makes production faster:
  1 comfort = +0.5% (F7). It's the **Home** score in the top bar (S6).
  Only the 1st copy (100%) and 2nd copy (50%) of each thing count: variety beats spam.
- **Snowball:** production -> materials -> craft furniture -> more comfort -> faster production.
  Decorating IS getting stronger, and it's also what you show off when friends visit.
- **Sets** (the "team composition" puzzle): all the pieces of a set in your room or yard give a bonus,
  e.g. Home office (desk + chair + clock) = +10% work pay. One piece can count for several sets.
- **Pets have jobs by species** (dog digs up scrap, cat brings yarn, parrot finds gold, bird drops seeds,
  fish calm the house). Every coat does the same job; a rarer coat gives more
  comfort (5, 10, 20, 40; since 2026-12-23).
- No energy bars, no punishment for being away, no paying to speed up.

### Why go out? Three kinds of play, three jobs (decided 2026-12-11)
| | Home (idle) | Outside (active) | Neighbors (social) |
|---|---|---|---|
| Gives | a small trickle of COMMON stuff | lots of materials, SPECIAL materials, XP, blueprints, rare finds | hearts, rare rewards |
- **The home can never replace going out:** only active play gives XP (levels unlock furniture), and the
  best furniture needs things only trips give. An hour out is worth about 5-10 hours of home production.
- **Special materials (built):** one per place, only from trips, never made at home, never in the Market:
  Oak planks (lumber yard), Copper wire (scrapyard), Rare seeds (park), Pearls (pier), Wool (farm), Silk
  (thrift market). About 0.5 per trip hour (short trips win per hour, levels add +10% each).
- **Blueprints (built):** 15 better furniture pieces (piano, TV, sofa, bookshelf, guitar...) need their
  blueprint, found on trips to the right place: 25% on a 2h trip up to 60% on 12h; guaranteed on the 5th trip
  to a place without one (pity). Early sets (bedroom, office, gym) need no blueprints; the bigger sets do.
- Garden plants (roses, sunflowers, trees, pond) need rare seeds or pearls.
- **Quest board (built 2026-12-11): the daily.** Click the City Hall (or the Quests app): every game day
  3 neighbors post requests: Easy (1 common thing), Medium (2 things), Hard (a common thing + a SPECIAL
  material from trips). Reward = what it would cost in the Market × 1.6-1.8 in gold (always better than
  selling) + hearts (2 / 3 / 5). All 3 done = daily bonus (+50 gold, 3 random special materials).
  One swap per day. The board comes from the day + your player number: refreshing can't reroll it.
  It ties the loops together: your home and trips make the things, neighbors need them.
- Later for quests: real players post requests (= trading and helping), a streak reward, weekly
  neighborhood projects, quests that ask for crafted furniture.
- **Trip events (built 2026-12-11):** after about 1 in 3 trips a little story pops up "on the way home"
  (16 stories: a fallen oak, an old carpenter, a lost kitten, an oyster, a picnic, a sudden rain...).
  Each has 2 choices: a safe one, or a small cost / gamble for something better (gold, hearts, XP,
  a special material, a blueprint clue, even a free pet). An unanswered story is saved for later.
- **Pet walks (built 2026-12-11):** bring a dog, cat, parrot or bird on a trip (fish stay home). While out,
  the pet isn't in your room. Each one helps differently: dog sniffs out +1 special material, cat makes
  a story more likely, parrot brings back 20 gold, bird adds +10% blueprint chance. Walks build **bond**
  (5 levels at 3 / 8 / 15 / 25 / 40 walks); each bond level = +10% to that pet's home job.
- Next: new places unlocked by level.
- Next ideas: helping friends gives THEM a production boost (needs the server), pets get better with care,
  weekly neighborhood projects (like a cozy guild boss), short daily goals.

## Art direction (most important for the look)
- **16-bit Pixel art everywhere:** room, furniture, character, and UI.
  The UI is drawn by code too: wooden HUD bar, phone with a cream paper screen, orange pixel buttons,
  16 × 16 pixel icons (apps, resources, gold) and a pixel font (Pixelify Sans, from Google Fonts).
- **3/4 top-down view:** back wall at the top, floor seen from above, furniture shows its top and front.
  The character walks anywhere on the floor and goes behind or in front of furniture (depth by height on screen).
- World of **640 × 400 pixels** scaled up with sharp pixels (raised from 320 × 200 for more clarity).
  The character is 32 × 48 pixels.
- **Style reference: cozy farm/life games like Stardew Valley** (the feeling, not copied art):
  warm saturated colors, 3-4 shades per color with light from the top-left,
  **soft colored outlines** (each shape's edge is a darker version of its own color, not black),
  big readable faces, lots of small texture (wood grain, grass tufts, shingles, folds).
- Detailed and cozy: shading (light top, dark front), small props (curtains, door mat, books).
- **Built for customization:** every sprite is drawn from the item's colors, so any furniture can be recolored.
  The character is built in layers (body, clothes, hair, extras) so hair, clothes and accessories can be swapped.
- Original art made for this game (no copied sprites).
- **Appearance app (phone):** hair (short, long, bald), beard (stubble, mustache, full), top (T-shirt, tank top, dress),
  bottom (pants, shorts, skirt), plus colors for hair, top, bottom and skin. A dress covers the bottom.
  Later: clothes are bought or crafted, and you can only wear what you own (checked by the server).
- **Edit layout:** the pencil button lets you drag furniture. Wall items (window, TV, poster, clock, painting)
  only move on the wall and never over the door; small items (mug, cactus...) can go on tables;
  everything else stays on the floor. Each furniture's "use spot" moves with it.
  **The piece you touched last is in front** of the ones it overlaps (2026-12-29), so you can layer three trees as you like.
- Next art steps: more hairstyles and clothes, accessories, facial features, walking around furniture (pathfinding).

## What's built so far (keep this updated)
A quick log of every feature in the code, so nothing gets lost. Newest last.
- Starter room, save game in the browser, gold HUD, dev cheat panel (only with `?dev`).
- Animated character that walks, uses furniture by itself, or when you click it.
- Phone with apps; Work, Study, gathering trips (bus stop → city), crafting with timers and trait levels.
- Health states with chance rolls (Healthy, Motivated, Sick, Exhausted, Injured).
- Pixel art for everything; Appearance app (hair, beard, top, bottom, colors); Edit layout (drag, repaint).
- Present-day concept: modern traits, resources and places.
- The yard (street view): Garden app, neighbors walking by, mailbox, bus stop, room ↔ yard button.
- HD pixel art: 640 × 400 world, Stardew-style redraw, soft colored outlines.
- Pixel-art UI (frames and icons drawn by code), profession in HUD and Profile, Market app,
  sections in Craft / Garden / Market, 30 furniture with interactions, 15 garden items, room limit 100,
  small items on tables.
- Phone navigation: round home button, round back button at the top of every app and the city popup.
- Neighborhood screen (map from above, 10 mini houses with names, cars, smoke, cloud shadows), visiting
  neighbors' yards, player name (Profile), weather (sunny, cloudy, rainy, windy) in the window, the yard sky,
  the map and the HUD, natural disasters (flood, hurricane) with damage and repairs, fallen leaves to clean.
- Player name in the HUD. City app: city storage (donate gold or resources) and taxes (gold, paid automatically).
  Friendship points (hearts) for helping neighbors, Ranking app with "Neighborhood Friend".
  Floating "+2 [icon]" rewards when cleaning leaves. Dev: clear all disasters, charge tax now.
- Last login: everyone's last login is visible (dot on the map label: green active, yellow away 3+ days,
  grey inactive 14+ days; "Last login" in the visit sign; "seen ... ago" in the ranking).
  Your login history (last 10) is in Profile.
- City view (city button): the whole city from above on a 6 × 4 grid: City Hall in the middle, 5 neighborhoods
  (click one to see it), 3 "soon" fields for growth, 15 plots for 14 building types drawn in pixel art, cars,
  cloud shadows. Click a building to see its cost. The mayor can move buildings between plots (or swap them),
  never on top of each other. Buildings are visual only for now.
- 5 neighborhoods full of made-up players. After 30 days away a house leaves the map: its lot shows a
  "FREE" sign (on the neighborhood map and the city map) and the player's data is stored.
- Search app: find any player by name or #id, see their character, neighborhood and last login, and jump
  to their neighborhood, where their house blinks. Visit counts and likes (one per house) on every house.
  Profile shows your #id, house visits and likes. Taxes lowered to 1 gold a day.
  Dev: build one or all buildings, remove all buildings, "Be the mayor" toggle.
- Elections app: run for Mayor or Community Leader (one role only) with a message (up to 256 characters),
  vote once per role, results when the mandate starts. Winning makes the role your profession (+30% / +15% work
  pay). The mayor shown everywhere is the election winner. Made-up candidates and voters (more hearts = more votes).
- Profile redesign: character on the left, facts on the right, resources removed, traits below, "About me"
  (up to 256 characters) at the bottom. Search: click a character to open their public profile (no gold or health).
  Every made-up player has their own "About me" and specialty, like their unique house and yard.
- Pharmacy moved from a phone app to a Market section: medicine, energy drink and bandage cure a health state
  at once, only if the city has built a Pharmacy. Dev: open election, end election (count votes), +10 votes.
- Appearance makeover: 10 hairs, 10 face shapes, 10 eyes, 5 noses, 5 mouths, 5 facial hair, 10 decorations
  (piercings, makeup, glasses...), 10 tops, 10 bottoms, plus the colors. Arrows (◀ ▶) instead of a button per
  style; a Face tab that zooms the preview in on the face and a Clothes tab that shows the whole body.
  Made-up players get random faces and decorations too.
- Appearance: one part at a time (chips: Skin, Shape, Eyes, Nose, Mouth, Hair, Beard, Extras / Top, Bottom),
  so you never scroll away from your face; the preview glides to the eyes, the mouth, the head or the body.
- Chat box on the right (closed = last 3 lines, click to open) with Local (same house), Neighborhood, City and
  Global channels; Chat app in the phone. Messages app: private conversations with anyone, "Message" and
  "Add friend" on profiles, unread badges, a welcome message from a neighbor. Made-up players chat and reply.
- Friend requests (must be accepted, never instant), a Friends app (Friends + Requests tabs, Message and Visit
  buttons), Direct Messages with an Inbox (friends) and a quiet Requests folder (non-friends: no red number,
  no pop-up). The red number now only shows when something is really unread.
- Adoption Center in the city (5 pens: dog, cat, fish, parrot, bird), random coats (10 per species) and eyes,
  pity, pets walking in your room (click to pet), Pets app (put up for adoption = gone for good).
- Core loop: home production into a storage crate in the yard (12h, upgradable), comfort score (HUD chip),
  15 sets (10 room, 5 yard) with bonuses, pets' jobs, My Home app (Home / Sets / Comfort tabs),
  comfort and set info on Craft and Garden cards, "welcome back" message after time away.
- Special materials (6, one per place, only from trips) and blueprints (15 furniture pieces, found on trips,
  with pity): shown in the trip menu, the Craft app and a ✨ chip in the HUD.
- Quest board: 3 daily neighbor requests (easy / medium / hard with a special material), gold + hearts,
  daily bonus, 1 swap a day, opens from the City Hall or the Quests app (badge = requests you can deliver).
- Trip events: 16 little stories with 2 choices after some trips. Pet walks: bring a pet on a trip for a
  bonus, walks build bond levels that boost the pet's home job (shown in the Pets app).
- Notifications app (last 50, badge for new ones) and a report popup with
  everything you got after trips, work, study, crafting and collecting the crate.
- UX polish: hints as a short toast (no bottom message line), trip animations for all 6 places with your
  pet, the activity card, phone apps in pages (no scrolling) that you can drag to arrange.
- Merged apps with tabs (Messages, Friends, City). Work and Study on the computer (click it in your room). New top bar: face, gold, hearts, comfort, health,
  weather and the Bag (all materials in one panel), with floating "+6 wood" gains.
- Phone edit mode (pencil: wiggle, drag or click-to-swap, Reset) and a new default app order.
  Crafting at home: you face a little stool and swing a hammer at the nail (sparks fly).
- Garden became the Craft app's Yard tab; craft sections reorganized (Beds & seats, Tables & storage, Kitchen,
  Lights & decor, Music & games, Art & sport, Plants & pets / Flowers & trees, Outdoor fun, Yard decor).
- Market shop: tabs Goods (materials), Room, Yard (ready-made furniture, same sections as Craft) and Meds
  (pharmacy). Shop items cost gold only, about 4x what crafting costs. Blueprint furniture is never sold.
  Material cards say where you can gather them ("Gathered at the forest").
- Fun pass F1, gradual unlocks: a player level from all your XP; new players see only the basics, and each
  level opens more (Quests, Study, Market, Yard, Pets, Neighbors, City, Elections) with a "Level up!" popup,
  NEW tags, a level bar on the phone and the Profile, and the level on your face in the top bar.
- Fun pass F2: a tutorial (your neighbor guides your first 10 minutes with a speech bubble and a ring on what
  to click; quick first trip and craft, a gift and a reward) and sound: code-made lo-fi music, sounds for
  everything, rain and wind, and a volume panel in the top bar.
- Fun pass F3, trip mini-game: "Help out!" during a trip: a 5-round timing game with each place's words
  (Reel!, Chop!...), up to +50% materials and +1 special material for a perfect run.
- Fun pass F4, neighbors with personality: 6 personalities with their own lines and voices, loves / dislikes
  to discover, birthdays, friendship levels with gifts and letters, neighbors visiting your yard, a Neighbors tab.
- Fun pass F5, long-term goals: a Collection app (129 things: furniture, decorations, pet coats, rare finds,
  trip stories) with silhouettes, hints and rewards; 18 rare finds from trips; a bigger house with 3 new rooms
  to save up for (living room, kitchen, studio) and a room bar to move between them.
- Fun pass F6, seasons and events: 4 seasons from the real calendar (snow, fall colors, blossoms; winter rain
  is snow; +25% at one place per season) and 3 holidays (Halloween, Christmas, New Year) with tokens, a daily
  gift, goals, 16 limited items (Quests › Events tab), decorated yards and fireworks.
- Fun pass F7, balance from a real-time playtest (two AI agents, see playtest-notes/): blueprints are used up
  when you craft; more copies of a producer cost more; crafting traits make crafting faster and cheaper; a
  steeper level curve (level 10 = ×3.5); 1h and 12h trips; much less gold; pet slots 1 → 5 by level; many small
  fixes (second pet, comfort %, leaves, health at start, mini-game resume, quest reset at 4am, overlap).
- More active play + a trader (2026-12-12): every place has its own mini-game (pier: timing, lumber yard: chop
  and dodge branches, scrapyard: catch, farm: match 3, park: shoo the pests, thrift market: memory pairs); the
  timing game's green zone bug fixed; Marlo the wandering merchant stops by now and then with 3 random deals (swap, buys your extras,
  a special material, sometimes a blueprint).
- Home styles, food and sounds (2026-12-12): Marlo stands at your door in the yard (click him to trade); room
  styles in Edit layout (7 wallpapers, 6 floors, 4 window shapes, 7 curtain palettes, some locked); 7 hats and
  3 new tops, some locked; 6 dishes in Craft › Kitchen, each +30% materials at one place; a sound for every
  pet, many furniture actions and more (bark, meow, "ah ah!", bubbles, grill, arcade...).
- The first day (2026-12-12): trait levels from a table, max 10 (level 5 = about a week); big furniture at level
  4-5; the tutorial gives 3 furniture (a gift plant, the poster, a yoga mat) and Tailoring level 1; a welcome
  week of 7 daily gifts with an exclusive Party hat.
- 100+ furniture (2026-12-12): 61 new pieces (45 room, 16 yard), 11 room sections of 10 at most, filter chips
  (All / Ready / New), 25 new sets (40 in all) as "moments of home life", 12 more blueprints.
- No wall after the tutorial (2026-12-12): beginner speed (timers ×10 at levels 1-2, fading to normal at
  level 5), 8 "First steps" goals with rewards in Quests › Goals (all done = a blanket ladder), unlocks spread
  out (at most 3 per level: Collection + Kitchen + Yard at 3, Events + Market + Pets at 4, merchant at 5).
- Help wanted (2026-12-12, S2 part 1): 3 neighbors a day hire you to build furniture they paid for; you go
  to their house (a new scene), build it while they watch, and get a tip, XP, hearts and friendship. Go home
  early any time. "Neighbors helped" on your Profile.
- Hire a helper (2026-12-12, S2 part 2): "Find a helper" on recipes above your level; you pay materials + a
  tip you choose, a street specialist comes to your room and builds it (faster if you're home together);
  the furniture is signed "Built with ...". Street neighbors have fixed specialties and levels.
- The park (2026-12-12, S3): the junk lot at the bottom of the street becomes a park in 5 stages; neighbors
  give up to 60%, you give the rest and build (or ask a specialist); the map and a park scene change each
  stage; daily visit with neighbors; the City app became the Street app (Park, Plaque, City...).
- More street projects (2026-12-12, S4): after the park the street votes; street lamps (safer trips), storm
  safety (fewer storms), community garden (free things daily), bus stop upgrade (faster trips), clock tower
  (more hearts); each shows on the map, the park or your yard.
- Neighbors who play (2026-12-12, S5): neighbors level up over the days, post requests through the day, send
  gifts to friends, offer trades on the Board, and deliver what you ask the street for.
- New-player notes (2026-12-12): Ana asks your name, one 1-minute first trip, rings on every step (the crate,
  her friend request, Messages), Ana's tips for each new feature, Ana answers questions in Messages
  (scripted), chat and messages from level 1, a cleaner trip screen, "NEW" tags for every unlock.
- Simplify S6 (2026-12-12): two big scores in the top bar, 🏠 Home (comfort) and ❤️ Street (hearts); every dish
  does something different (materials, luck, safety, faster crafting, XP, hearts); the "dishes cooked" counter
  became the Cooking skill; Collection rewards add comfort; the Profile groups My home / My street. Elections,
  taxes and the city stay (the multiplayer test is coming soon).
- The game's name is **Porchlight** (2026-12-12): page title, README, save keys (old saves move over once).
- House levels (2026-12-12): 5 rooms (+ Library), built in order; the first at level 6 for 800 gold (day 3-5),
  then harder. Each room = a house level (Cottage → Mansion) that changes the house outside (yard, visits, map,
  city) with wings, a dormer, a porch, a tower; scaffolding while building; storm damage on every part. Each level
  opens house styles (walls, roof), yard things (porch swing → grand fountain) and room styles. Neighbors have
  their own house levels and grow. See "Bigger house".
- Leftovers (2026-12-12): rare materials only specialists find (amber, brass gears, wild orchids, coral,
  golden honey, antique lace: trips at trait level 5+, Ask the street a specialist, or the merchant); holiday
  decorations as a street project (Halloween, Christmas, New Year: give materials, the street gets a garland);
  mansion extras: a second floor (Game room, Spa: the house gets taller), paint colors that open with the house
  level, and a house tour when you visit (every room of their house, look but don't touch).
- Playtest fixes (2026-12-12, from the 7-day AI playtest, playtest-notes/2026-12-seven-days.md): a game clock
  in the HUD ("☀️ Day 3 · 14:00") + a "Day N begins" banner, the phone shows game time; ready requests are
  delivered for you when the day ends; one level popup at a time and a slower curve after level 2; Ana's tips
  with a break between them, "Quiet for today", her box moves out of the way; material names next to icons;
  one way to write durations (real time); clearer street projects, elections, trip risks, minigame "continue";
  chat that answers what you say and fits the time and weather; hearts progress bars; the map follows the
  season; mailbox opens Messages; feedback for watering and repairs; Adoption Center "Back home"; fold-up
  edit palette; sticky phone tabs; the merchant leaves when sold out.
- Graphics pass G1-G5 (2026-12-12): real action poses (no more emoji balloons), day and night following the
  game clock (sky, tint, lit windows and lamps, glowing map), juice (flying coins, confetti, sparkles, scene
  fade), street life (neighbors doing chores, dog walkers, cars with headlights) and UI polish (pixel icons for
  UI emoji, bigger small text). Then every fun furniture piece got its own action, pose and sound (drums,
  treadmill, chess, dining, dancing...), and music keeps playing while you use it. See "Graphics pass".
- Playtest 3 (2026-12-15): speed up timers (clicks, energy drinks, mini-games for every activity), daily missions,
  medicine without a Pharmacy (Ana's lesson), a cleaner Board, craft filters, level next to the face.

- Rankings (2026-12-15): the Ranking app (13 top 10s), the top 10 in every mini-game, clicks without a limit.
- **Welcome, neighbors (2026-12-18):** a 19-step tour, a guest card and an exit door, friends build for you as
  specialists, visits to a friend's street and park, furniture you can try on visits. See that section.
- **Purpose (2026-12-18):** new players see themselves move in, new furniture shows what it gives, My Home lists who
  makes what, and a Next button always shows your next goal.
- **Shared street projects (2026-12-18):** everyone on a street builds the same park and projects, votes together and
  gets thanked together.
- **The weekly mission, together (2026-12-18):** "donate 120 materials" with your street; your own gifts come from your own
  effort, and one more for everyone when the street gets there
- **Always together (2026-12-19):** friends in the same place always see each other, little people on the street map, the house plan to change rooms, levels 2-5 houses redrawn. SQL 23.
- **Quests in order, safer sign-up (2026-12-19):** rewards to claim always on top, claimed things leave the list, Quests opens where something waits, create account asks the password twice.

## Vision
- A social web game (mobile later). People play because their friends and celebrities play.
- Grows with time: short sessions, timers, come back later.
- Goal: successful and earns money.
- Sign in with Google. Security matters from day one.
- You are alive: you must take care of your character.

## Neighborhood screen (decided 2026-12-11)
- **A map seen from above** (bird's-eye 3/4 view, same pixel style): two streets, 10 lots, a park at the bottom.
- **Mini houses, not icons:** each house is a small copy of the real one, drawn from its owner's colors,
  decorations, fallen leaves and storm damage. Repaint your roof and the map changes too.
- The owner's **name** floats over each house (yours is gold, "(you)"). Change your name in the Profile app.
  Names: 2-16 letters, numbers, spaces, _ and -; shown as text only (safe from code injection).
- **Click a house to visit** that yard: your character walks in from the sidewalk and hangs around.
  You can't edit or repaint someone else's house.
- Little animations so it's never frozen: cars driving both ways, chimney smoke, cloud shadows, rain or wind.
- The map button (bottom-left) opens it; the house button goes back to your yard.
- For now the 9 neighbors are made up (always the same); later they're real players (step 11-12).
- Later: click neighbors walking by, see who's online, gifts in the mailbox, a neighborhood chat.

## Weather (decided 2026-12-11)
- **Sunny, cloudy, rainy, windy.** Shown in the HUD, the room's window, the yard's sky, and over the map
  (rain falling, a grey sky, leaves blowing, plants swaying).
- The weather comes from the **clock** (the same for every player at the same time), changing every 6 game hours.
  Refreshing can't change it. Later the server decides the weather per city. In winter, rain falls as snow (F6).
- Windy weather makes leaves fall 3 × faster. Bad weather can bring disasters.

## Natural disasters (decided 2026-12-11)
- When the weather changes, a storm may hit ONE house in the neighborhood (yours too):
  **Flood** (rainy, 15%): puddles on the lawn, soaked walls. **Hurricane** (windy, 15%): holes in the roof,
  a boarded-up window, shingles and branches on the lawn.
- Damage shows in the yard AND on the map, until someone **repairs** it (wood, cloth, metal, parts, gold).
  Anyone can pay for a neighbor's repair and gets Carpentry XP: helping is rewarded.
- **Later:** the mayor gets an alert, uses city resources and organizes neighbors to rebuild; bigger disasters
  can hit several houses; insurance; damage that gets worse if ignored (but never destroys your things).
- **Security:** the roll must happen on the server once neighbors are real.

## Fallen leaves (decided 2026-12-11)
- Leaves fall on every lawn over time (max 12, faster when windy), even while you're offline.
- Click a leaf to clean it: in your yard a small chance of herbs or wood; in a **neighbor's yard** a better
  reward (gold, herbs, wood, flowers, cloth), because you're helping. The map shows who has a messy yard.
- Later: friends clean YOUR yard, a rake tool, the character walks over to sweep, weekly "helpful neighbor" title.

## World structure
- **House** inside a **Neighborhood** (up to 10 houses) inside a **City**.
- **Cities start with 5 neighborhoods (50 players) and GROW** (decided 2026-12-11).
  The mayor invests city storage resources in an "expansion" project to open a new neighborhood
  (6, 7... up to 10 = 100 players, maybe more later). A well-run city grows; a neglected one doesn't.
- New players join the newest city that has a free lot. When every city is full, the next new player
  **creates a new city**. So cities stay small enough that everyone knows the mayor and their neighbors.
- **City availability board** (later): a list of every city with its free lots, mayor, buildings, buffs and
  population, so players browse and move to better cities. Growing your city attracts new players.
- Open question: random neighborhood or fill one at a time? (Filling one at a time makes neighborhoods lively faster.)

## Players who stop playing (decided 2026-12-11: never delete progress)
Everyone can see each player's **last login** (built). Then, step by step:
1. **Active** (played in the last 3 days): normal.
2. **Away** (3-14 days, yellow dot): the house stays, but looks away: curtains closed, mail piling up,
   leaves and weeds growing. Neighbors can clean their yard and earn hearts, so even away players help the
   social loop. **Taxes pause** (no debt spiral for someone on a break).
3. **Inactive** (14+ days, grey dot): the house is still there.
4. **Moved out** (30+ days, built): the house leaves the map and the lot shows a **"FREE" sign** (on the
   neighborhood map and the city map). The player's data is **stored** (house, furniture, gold, resources,
   traits, hearts, everything). They can still be found with the Search app. Simple: no moving truck.
5. **Coming back** (later, on the server): the game tries the **same neighborhood**; if it's full, the **same
   city**; if the city is full, the **most recent city** with room. The house comes back exactly as it was.
- No vacation mode (decided 2026-12-11).
- **Inactive mayor:** already planned (after 3 days the runner-up takes over).
- **Security:** the server must count the days (a player could fake their last login in the browser).
- Players earn money to move out if they desire.

## Your house
- A 2D space, not blank: starts with walls, a bed and a computer desk in the bedroom.
- 5 rooms: you start with the bedroom; the living room, kitchen, art studio and library are built later (see
  "Bigger house"). Each room has its own colors and up to 40 furniture.
- Craft furniture and place it freely. Rotate items. Unlock new colors for each furniture. Everything fully customizable by the player.
- **The house is a reflection of the player:** furniture covers many styles and hobbies (gamer, musician,
  artist, gym lover, bookworm, plant lover, cozy homebody...), each with its own interaction.
- **Up to 40 furniture in each room** (2026-12-29; it was 30 for a day, and 100 before), and as many of each as you want (three chairs is fine).
  Comfort, sets and production count the WHOLE house: it never matters which room a piece is in.
- The desk starts clean: the mug and the cactus are their own furniture now.
- **Room styles (built 2026-12-12):** in Edit layout, under the colors, each room picks a **wallpaper**
  (stripes, plain, dots, brick, panels, flowers, stars), a **floor** (planks, tiles, carpet, stone, parquet,
  marble), a **window shape** (classic, cottage, arched, round) and **curtains** (7 frame + curtain palettes).
  All the room's windows follow its shape and curtains. Some are locked (🔒) and open with player level,
  the Collection % or dishes cooked: goals to show off. Rules: RULES.roomStyles. Code: room-styles.js.

## Your yard (street view)
- A second screen: your house seen from the street, with neighbor houses on the sides,
  the sidewalk and the street in front. Same pixel art and 3/4 depth as the room.
- Starts with just the house and a mailbox. Decorate it from the **Craft app's Yard tab** (it was the Garden
  app until 2026-12-11) (plants cost Gardening materials, so gardeners have customers).
- **15 decorations in 3 sections**, up to 50 in the yard, bought instantly (no timer for now):
  - Flowers & trees: flower bed, rose bush, sunflowers, bush, tree, pine tree
  - Outdoor fun: bench, BBQ grill, fish pond, bird bath, doghouse
  - Yard decor: gnome, flamingo, fence, garden lamp
- **Edit layout works here too:** drag decorations (only on the grass) and repaint the house
  (walls, roof, door). The room can be repainted the same way (wall, floor).
- **How you move around:** room door → yard. Front door → room. **Bus stop** → the city (gathering trips).
  The 🏡 / 🛏️ button switches quickly. The character goes where you look.
- The character uses yard things too: checks the mail, waters plants, sits under the tree, sits on the bench,
  grills (smoke!), feeds the pond fish, watches birds at the bird bath, pets the dog.
  Busy at home (work, study, craft)? It goes inside.
- **Neighbors walk by** on the sidewalk. For now they're made up; later they'll be real players from
  your neighborhood, and you can click them to visit or say hi.
- Ideas for later: paths, a car in the driveway, seasons and weather, a yard you can expand,
  removing or storing decorations, recoloring each decoration, friends leaving gifts in the mailbox.

## Furniture catalog: 100+ things (built 2026-12-12)
- **106 pieces** (75 for the room, 31 for the yard) + 21 holiday items. Researched what makes a home cozy
  (hygge: warm light, soft textiles, wood, plants, reading nooks; outside: hammocks, fire pits, swings, string
  lights) and how cozy games group furniture (Animal Crossing "themes": different things, one mood).
- **New in the room:** armchair, rocking chair, floor cushions, hanging egg chair, dining table, dresser, toy
  chest, side table, stove, counter with sink, teapot, fruit bowl, bread basket, candles, fairy lights, lava lamp,
  lantern, fireplace, round mirror, wall shelf, photo frames, cuckoo clock, world map, round rug, sheepskin rug,
  blanket ladder, drum kit, game console, jukebox, speaker, sewing machine, pottery wheel, telescope, globe,
  typewriter, chess table, punching bag, treadmill, hanging plant, bonsai, monstera, terrarium, cat tree, pet bed,
  birdcage. **In the yard:** apple tree, cherry blossom, vegetable patch, lavender, hammock, fire pit, swing set,
  picnic table, sandbox, sun lounger, string lights, wind chime, birdhouse, fountain, stepping stones, rose arch.
- **Rules so the catalog can grow to hundreds (decided 2026-12-12):**
  - **Sections of 10 at most.** The room has 11 sections now (Beds & seats, Tables & storage, Kitchen, Lights,
    Wall decor, Rugs & textiles, Music & games, Hobbies, Sport, Plants, Pets). A section that passes 10 is split.
  - **Filters inside a section:** All / ✅ Ready (you can craft it now) / ✨ New (you never made one). The section
    list says how many are ready ("9 items · ✅ 4"). Later, with hundreds: a search box and "themes" (e.g. a
    "Cottage" style across sections).
  - **Sets are moments of home life** ("Tea time", "Campfire night", "Fireside evening"): 3-4 things that make
    sense together. **Every piece is in at least one set**, so nothing is useless. 40 sets now (31 room, 9 yard).
    The Sets tab shows complete ones first, then the closest.
  - **Every recipe has its own icon** (no two the same: notifications use them).
  - **Levels follow the week curve:** small things need no level; big things level 4-5 (a week); the dream things
    (fireplace, jukebox) level 6, so you hire a specialist for them.
  - Some hobbies earn a little at home (sewing machine: cloth; pottery wheel, typewriter: gold), and new plants and
    trees grow things (apple tree: crops and wood; vegetable patch: crops).
  - 12 more blueprints (fireplace, cuckoo clock, jukebox, treadmill, bonsai, monstera, telescope, lava lamp,
    hanging chair, sheepskin, sewing machine, typewriter): 27 in all.
- **Adding a piece of furniture (checklist):** a recipe (RULES.crafting.recipes, or RULES.decorations.items for
  the yard) with a unique icon; comfort (RULES.home.comfort); a default place and colors (FURNITURE_LOOKS in
  crafting.js, DECORATION_LOOKS in yard.js); a sprite (sprites-furniture-cozy.js / sprites-yard-more.js); at
  least one set; optionally an action spot (interactions.js, reusing an action gives its sound) and production.
- The collection grew from 145 to 206 things, so the Collection % goals (round window 30%, crown 60%...) are
  harder now. That's fine: they're long-term goals.

## Furniture unlocks interactions
- Acquiring furniture is exciting because each piece unlocks new character interactions.
- New furniture is used more often at first (it's exciting), old furniture less.
- **Room interactions (30 furniture):**
  - Bed: reads in bed. Desk: uses the computer. Window: looks outside.
  - Chair, sofa, bean bag: sits. Yoga mat: does yoga.
  - Lamp: turns it on or off. TV: watches (the screen animates). Arcade: plays (the screen blinks).
  - Record player: plays music (notes float). Mini fridge: grabs a snack (the door opens). Mug: drinks coffee.
  - Guitar, piano: plays. Easel: paints. Dumbbells: lifts weights. Ball: kicks it across the room.
  - Bookshelf: browses books. Wardrobe: changes clothes.
  - Big plant, cactus: waters them. Fishbowl: feeds the fish.
  - Just decoration (no interaction yet): nightstand, coffee table, poster, clock, painting, carpet, rug.

## Character
- Visible, animated character you customize: clothes, accessories.
- Interactions are random, unless you click an object to interact.
- **Idle animations:** walks around the room, looks out the window, sits at the computer, lies on the bed and reads.
- **Action animations:** when studying, sits at the computer for the whole timer (typing, reading, taking notes).
- Customization is a strong attraction and a fair way to monetize.
- **Appearance (built 2026-12-11):** skin (6 colors), 10 face shapes, 10 eyes, 5 noses, 5 mouths, 10 hairs
  (6 colors), 5 facial hair, 10 decorations (earrings, hoops, nose and eyebrow piercing, eyeshadow, lipstick,
  freckles, beauty mark, glasses, sunglasses), 10 tops, 10 bottoms (8 clothes colors). One decoration at a time.
- **One part at a time (2026-12-11):** chips pick the part (Eyes, Mouth...), and only its arrows and colors
  show under the preview, so you never scroll away from your face. The zoom follows the part.
- **Arrows, not lists:** each part shows ◀ name (3 / 10) ▶, so dozens of options still fit on the phone.
  The Face tab zooms the preview in on the face; the Clothes tab zooms out to the full body.
- **Hats and locked looks (built 2026-12-12):** 7 hats (beanie, cap, straw hat, headphones, flower crown, chef
  hat, crown) and 3 new tops (cardigan, trench coat, chef jacket). Some are locked: player level, Collection %
  or dishes cooked (chef hat = cook 5 dishes). The arrows still show a locked style: it's "tried on" in the
  preview with a 🔒 and what it needs, but your look doesn't change. Rules: RULES.lockedLooks.
- Later: eye colors, several decorations at once, shoes, clothes you buy or craft (the server checks
  you own them), more styles of everything.

## Health states
- Default state: **Healthy**.
- **Motivated:** can happen after work. More XP and more money.
- **Sick:** -20% XP and -10% money. Low chance at home, but possible.
- **Exhausted:** from heavy work like woodworking. -25% resources. Needs time to recover.
- **Injured:** from recycling (cuts from scrap metal).
- Activities outside home carry higher risk.
- Higher trait level lowers the risk. Example: good recyclers get hurt less.
- Recover with medicine from Market › Meds. **Changed 2026-12-15:** always sold there (a city Pharmacy makes it
  half price), and no bad health rolls before the Market opens (level 4). The first time, Ana pays and shows where.
- Detailed buffs and states to be designed later.
- **Prototype rules (step 8):**
  - One state at a time. Each lasts some game hours, then back to Healthy (medicine later).
  - Rolls happen when an activity ends, and only affect the NEXT activities.
  - Work: 30% Motivated (only if Healthy), 3% Sick. Study and craft: 3% Sick.
  - Woodworking: 25% Exhausted. Recycling: 20% Injured. Fishing, gardening, urban farming: 8% Sick.
    Thrifting: 3% Sick (mostly indoors).
  - Each trait level lowers bad risks by 10%, down to 20% of the normal risk.
  - Injured: -25% resources and -25% XP (my guess, to be tuned).
  - When feeling bad, the character rests in bed much more often.

## Luck and collecting (decided 2026-12-11)
This is NOT a gacha game: nothing you get by luck makes you stronger. Luck is about **collecting,
showing off and (later) trading**. Players like completing collections and showing what they found;
they hate feeling pushed to pay to finish a set.

**Fair-luck rules (apply to everything random):**
- Pulls are **earned by playing** (gold + tickets from work, trips, helping neighbors). No real-money pulls.
  If we ever sell something, sell convenience or extra looks, never pulls aimed at kids
  (loot-box laws are getting stricter: Belgium, Brazil for minors, the EU, odds laws in South Korea and Taiwan).
- **Show the odds** in the app.
- **Pity:** a rare is guaranteed after a set number of tries without one.
- **No wasted duplicates:** they turn into points you can spend to pick what you want, or can be gifted.
- **Security:** in the browser prototype a player could refresh until they get a rare, or edit the save.
  OK for testing. Once rare things can be traded, **the dice roll must happen on the server** (step 9).

### Pet adoption center (built 2026-12-11)
- **Adoption Center**: a building every city has from the start (the mayor can move it). Click it on the
  city map to go inside: 5 pens: **dogs, cats, fish, parrots, little birds**.
- You choose the **species** (the pen). Everything else is a surprise: the **coat** (10 per species: plain,
  belly, points, stripes, spots, patches or sparkle, in different colors), the **eyes** (6 styles × 5 colors)
  and a name. So your pet is very unlikely to look exactly like a friend's.
- **Rarity comes from the coat.** It never changes the pet's job, only its comfort (5, 10, 20, 40; since 2026-12-23). Each species: 4 Common (17% each), 3 Uncommon (8%),
  2 Rare (3.5%), 1 Legendary (1%). The odds are shown in the shelter.
- **No more wish** (it made one coat 25% more likely; removed 2026-12-23): rarity gives comfort now, so everybody would
  wish for the legendary one. Pure luck, plus the guarantee.
- **Pity**: a Rare or Legendary coat is guaranteed within 15 adoptions.
- **Pet slots (decided 2026-12-11, F7):** you start with **1 pet**. More slots open with your level:
  2nd at level 7, 3rd at 11, 4th at 15, 5th at 20 (max 5). Each new pet costs more:
  100 / 500 / 1,200 / 2,500 / 5,000 gold (raised 2026-12-20). Pity: a Rare+ coat within 15 adoptions.
- **Pets live only in your room**: dogs, cats and birds walk around, fish swim in a bowl by the wall.
  One interaction for now: **click a pet to pet it** (a jump, a heart and a reaction).
- **Pets app**: your pets with coat, rarity and eyes. **Put up for adoption** = the pet is **gone for good**
  (no gold back). We may change this later (e.g. it goes back to the shelter for someone else).
- Later: adoption tickets (earned by playing) instead of only gold; name your pet; duplicates become
  shelter points; pets in the yard; feed and play (light care, never dies); pets use furniture (bed, ball,
  doghouse); more species (rabbit, hamster, turtle, fox...); pets on your profile; trading (server only).
- **Security:** the dice roll is in the browser for now (refresh or edit the save to cheat). Before pets can be
  traded or shown off on profiles, the **server rolls**, keeps the pets and checks the gold.

### Rare finds on city trips
- Every gathering trip has a small chance to bring back a **rare collectible** along with the materials:
  a vintage record (thrift market), a message in a bottle (pier), a golden gnome (park),
  an old radio (scrapyard), a giant pumpkin (community farm), a carved wooden duck (lumber yard).
- Higher trait level = slightly better odds, so specialists are rewarded. No buying, luck is part of play.
- Rare finds fill the **Collection app** (built in F5: 3 per place, common / rare / legendary).
  Later they could also be decorations you can place.

### Later: mystery furniture crates
- Rare colors and patterns of normal furniture (golden piano, starry carpet) and themed sets
  (Retro, Japanese, Gamer). Finishing a set gives a cosmetic reward. Good for seasonal events.

## Food (built 2026-12-12; every dish different since S6, 2026-12-12)
- Eating is optional: food is a **boost**, never a hunger bar (no punishment for not eating).
- **Craft › Kitchen** (opens at player level 3): cook a dish from common materials (no timer, but not while
  you're out on a trip). Cooking gives **+50 Cooking XP**. Then **eat it**: it helps for 8 game hours, each dish
  in its own way:
  - 🥞 Lumberjack pancakes -> **+30% materials** on trips (any place)
  - 🍲 Fisher's chowder -> **luck**: rare finds and blueprints twice as likely on trips
  - 🥪 Scrapper's sandwich -> **safety**: 75% less chance to come back sick, tired or hurt (any activity)
  - 🥗 Garden salad -> **crafting 30% faster**
  - 🥧 Harvest pie -> **+25% XP** from study, trips and crafting
  - 🍵 Bargain tea & cookies -> **+50% hearts** when you help your street
- **Why (S6):** before, all six dishes were "+30% materials at one place": six versions of the same reward,
  like the season, mini-game, pet and level bonuses. Now food is a real choice: "what do I need today?" (a long
  trip for a blueprint -> chowder; a big craft -> salad; a day of helping neighbors -> tea).
- **One dish at a time (2026-12-28, owner's decision: "make food not stack buffs").** A new dish takes the place of the last one, and the
  Kitchen says it before you eat ("Takes the place of"). The pumpkin soup cures at once and takes no place. Meals and desserts are
  only two lists now. (From 2026-12-19 until then: one meal AND one dessert.)
- The dish is saved on an activity when it STARTS, so a
  trip keeps its dish; hearts count while the dish lasts. The top bar chip and the trip screen show it, and
  the report says what it did.
- **No "dishes cooked" counter any more (S6):** the chef hat (Cooking 2), the Bistro curtains (Cooking 2) and the
  chef jacket (Cooking 3) need a **Cooking level**, a meter players already know. Old saves: dishes cooked turned
  into Cooking XP once.
- Why in Craft: cooking IS crafting (materials in, a thing out), so no new app. Later: cook at the stove in your
  kitchen room, recipes found on trips, sharing food with friends.
- Rules: RULES.food (effect + value per dish). Code: food.js (foodEffect), used by activities.js, health.js,
  blueprints.js, collection.js and ranking.js.

## Notifications and reports (built 2026-12-11)
- **Notifications app** (phone, bell icon): keeps the last 50 things that happened (trips, work,
  friends, elections, disasters, quests, adoptions, trip stories...), newest first, with "5 min ago".
  A red badge on the app AND on the phone button counts the ones you haven't seen. "Clear all".
  No more message line at the bottom (decided 2026-12-11): events go only to the app. Small hints
  ("Busy! Wait for the timer.") pop up under the HUD for a few seconds and fade; they aren't kept.
- **Report popup** after things that take time (trips, work, study, crafting, collecting the crate):
  big tiles for every gain (+12 herbs, +4 rare seeds, +180 XP...) and notes for the special moments
  (level up, your pet's help, a new blueprint with its picture, a health change). If a trip story
  happened, the button says "See what happened" and the story comes right after.
- Later: group notifications by kind (tabs), a sound, push notifications when the game is closed (server).

## Trip scenes and the activity card (built 2026-12-11)
- While you're out, a little pixel animation shows what you're doing, with YOUR character and your pet:
  chopping a log at the lumber yard (planks pile up), picking up cans at the scrapyard (into the bin),
  fishing on the pier (the bobber dips, a fish flies into the bucket), watering flowers in the park,
  pulling carrots at the farm, picking cloth at the thrift market. Dogs trot and sniff, cats pounce,
  birds fly around. The piles grow with the timer.
- **Activity card** at the bottom of the screen: what you're doing + the time left (with the animation on
  trips). Click it: trips open the trip view (big animation), work / study / craft open their app.
- Later: animations for work, study and crafting; more moments (a rare fish, a squirrel...).

## Phone (main menu)
- The character's phone is the in-game hub.
- **Home screen (decided 2026-12-11):** no scrolling. The apps come in pages (as many rows as fit), with
  arrows and dots to change page. **Edit mode** (pencil at the top of the phone): the apps wiggle and don't
  open; drag an app onto another, or click two apps to swap them, or drag onto an arrow (wait a moment) to
  move it to another page. Check button = done, "Reset" = default order. It's YOUR phone. The order is
  saved; new apps appear at the end.
- **Fewer apps, with tabs (decided 2026-12-11):** small apps that belong together are ONE app with tabs:
  **Messages** = Inbox · Requests · Chat; **Friends** = Friends · Requests · Find people (the old Search);
  **City** = City · Elections · Ranking. Each app remembers the tab you used last.
- **Work and Study are on the COMPUTER in your room (decided 2026-12-11), not on the phone.** Click the
  computer: a little screen with Work and Study tabs. Your room matters more, and you see your character
  walk to the desk. While working or studying, the computer (or the activity card) shows the timer.
  The Garden app became the Craft app's Yard tab. 18 apps -> 11 = ONE page, no arrows needed.
- **Default order, rows of 3, most used first:** My Home, Quests, Notifications (every day) ·
  Craft, Market, Pets (your home) · Friends, Messages, City · Appearance, Profile.
- Apps now (11): My Home, Quests, Notifications, Craft (Room + Yard), Market (Goods, Room, Yard, Meds),
  Pets, Friends (+ Find people), Messages (+ Chat), City (+ Elections, Ranking), Appearance, Profile.
  Work and Study: on the computer in your room.
  A new player sees only 5 of them; the others open with the player level (see "Player level and unlocks").
  (Pharmacy is a Market section, not its own app: decided 2026-12-11.)
- **Navigation:** every app page has a round back button at the top (an arrow + the icon of where it goes:
  the menu, or the app's first page). The top bar stays visible while scrolling.
  The phone's home button is round. The city popup has the same back button.
- **Long lists use sections:** Craft (both tabs) and Market show their sections first, because there will be hundreds of items.
- **Market app:** buy and sell materials, 1, 5, 10 or 50 at a time, in sections (Building materials, Nature, Food).
  Buying costs more than selling gives back, so it's never free money. Prices in gold only.
- **Market shop (decided 2026-12-11):** the Room and Yard tabs sell ready-made furniture and decorations,
  in the same sections as the Craft app. **Gold only, about 4 x what it's worth** (its gold + materials at
  Market prices; specials count as quest value), rounded to 5. Delivered at once: no trait level, no timer.
  It's expensive on purpose: crafting at home should almost always be the better choice. The shop is for
  rich players in a hurry. **Blueprint furniture is never sold** (craft only, for now).
  Rule in game-rules.js: RULES.market.shop (priceMultiplier, roundTo) and getShopPrice / isSoldInShop.
  Security: the price and "is it sold" are checked again when buying; later the server decides.
- Call friends to help.
- Access city facilities: pharmacy, supermarket, public market, and more.
- **Profile:** profession, specialty (your best trait), health, gold, resources, trait levels.

## Screen layout (HUD)
- **Top bar (redesigned 2026-12-11, S6 2026-12-12): calm, few numbers.** Left = you: your **face** (opens your
  Profile; the tooltip has your name and job), **gold**, then the game's **two big scores side by side**:
  🏠 **Home** (comfort: opens My Home) and ❤️ **Street** (hearts: opens the ranking). Their tooltips say what
  raises them. Right = your day: **health** (with its countdown), the dish you ate, **weather** (just the icon,
  the name in the tooltip), sound, and the **Bag**.
- **The Bag:** one button instead of a long row of material chips. It opens a panel with everything you have,
  in groups (Building materials, Nature, Food, Special). Resources show where you need them anyway
  (crafting, quests, market), and the bar won't grow when new materials come. It also fits small screens.
- **Floating gains:** when you get something, "+6 wood" drifts out of the Bag (or "+25" from gold, "+2" from
  hearts), so income feels good without reading numbers. Spending gold shows in red; spending materials
  doesn't float (crafting would be too many).
- Bottom-left square buttons: phone, edit layout, room / yard.

## Traits (skills)
- **Crafting & Production:** Carpentry (wood furniture), Engineering (electronics), Tailoring (clothes), Cooking (food).
- **Gathering & Resources:** Woodworking, Recycling, Gardening, Fishing, Urban farming, Thrifting.
- **Knowledge & Utility:** Commerce (better Market prices). Since 2026-12-19 Negotiation is part of it, and Leadership rests
  (hidden, its XP is kept) until elections come back. See "Market and skills".
- Raise Crafting and Knowledge traits by studying at home on the computer: 1h, 2h, 4h, 8h.
- Gathering traits can't be studied: they only gain XP by gathering.
- **Trait levels (decided 2026-12-12): max level 10**, from a table in game-rules.js (RULES.traitLevels).
  The first levels come fast, then each one takes longer. With real time and an active player (two long trips
  a day, about 900 XP a day in one trait):

  | Level | Total XP | Active player | Meaning |
  |---|---|---|---|
  | 1 | 100 | the first trip | |
  | 2 | 400 | half a day | |
  | 3 | 1,200 | day 1-2 | |
  | 4 | 3,000 | day 3-4 | |
  | 5 | 6,000 | about 1 week | **skilled**: the big furniture (arcade, piano) |
  | 10 | 30,000 | about 5 weeks | **master** (the max) |

  A casual player (one trip a day) takes 2-3 weeks to reach level 5, and can hire a specialist meanwhile.
  Mastering every trait would take more than a year, so everyone specializes: that's what makes
  neighbors need each other. XP after level 10 still counts for the player level.
- Why: the user wanted "I need a level 5 engineer" to mean something you worked days for.

## Gathering
- Click the door to go outside. Not in the phone. (The window is just for looking outside.)
- Each gathering trait is a place in the city:

  | Trait | Place | Gives | Used for |
  |---|---|---|---|
  | Woodworking (salvaging pallets, offcuts) | Lumber yard | wood | chairs, beds, desks |
  | Recycling | Scrapyard | metal, parts (electronic parts) | TV, lamp, computer |
  | Gardening | Park / greenhouse | herbs, flowers | pharmacy medicine, decor |
  | Fishing | The pier | fish | food |
  | Urban farming | Community farm | crops | food |
  | Thrifting | Thrift market | cloth | sofa, curtains, clothes |
- The character leaves the room during the trip.
- Higher trait level brings more resources (+10% per level).
- Trips of 2h, 4h, 8h, 12h. **Short trips give more per hour** (rewards active players),
  long trips still allow AFK. Example: 4 × 2h trips beat one 8h trip.
- **The trip screen (cleaned up 2026-12-12, "progressive disclosure", the standard UX answer to "too much
  text"):** the bus stop always opens on the list of places (not the last one you picked). A place's page shows
  only what you need to choose: the place, your level, a short risk chip (⚠️ 3% 😩, hover for details), the pet
  picker (only if you have a pet) and the trips (real time + what you bring back). The rest (level bonus,
  full risks, special material and blueprints) is behind "ⓘ Level bonus, risks and blueprints", one tap,
  never deeper. Sources: Nielsen Norman Group (show the few most important options first; at most 2 levels),
  Apple's game design talk (the main action must dominate; teach in context).

## Work and gold
- Everyone starts as a **Freelancer** (shown in the face tooltip and the Profile). Your best trait is your "specialty".
- Work for 2h, 4h, 8h, 12h at the **computer in your room**. Working generates gold.
- City buildings later create new jobs.

## Crafting
- Furniture needs gold, resources, a trait level and time.
- Example: Chair = 100 wood + 10 gold, Carpentry level 1, takes 1 hour.
- Good recipes mix materials from different gathering traits, so players trade.
  Example: TV = metal + parts (Recycling), Engineering level. Sofa = wood + cloth (Woodworking + Thrifting).
- Clothes are crafted too (Tailoring + cloth), so the Appearance app becomes part of the economy:
  you can wear what you made or bought.
- **Every recipe needs a trait level and has a timer.** Short now (testing), very long later
  (hours or days for big furniture). Then you can **call a friend with a higher craft speed** to finish
  faster, and the friend gets XP, so specialists are wanted.
- Crafting happens at home: the character builds it in the middle of the room.
- **The Craft app has two tabs (decided 2026-12-11): 🏠 Room (furniture, with a timer) and 🌳 Yard
  (decorations, placed right away).** Room sections, by what you use things for (30 items):
  - Beds & seats: bed, chair, sofa, bean bag
  - Tables & storage: desk with computer, nightstand, coffee table, bookshelf, wardrobe
  - Kitchen: mini fridge, coffee mug (grows when Cooking comes)
  - Lights & decor: floor lamp, window, wall clock, poster, painting, carpet, striped rug
  - Music & games: TV, record player, arcade, guitar, piano
  - Art & sport: easel, dumbbells, yoga mat, ball
  - Plants & pets: big plant, cactus, fishbowl
  Rule of thumb for new furniture: put it where a player would LOOK for it (what it's used for), and
  split a section when it passes ~10 items.
- Crafting gives XP to the recipe's trait (a second way to train crafting traits).
- **30 recipes in 8 sections** (prototype numbers, in game-rules.js):
  - Beds & seating: bed, chair, sofa, bean bag
  - Tables & storage: desk with computer, nightstand, coffee table, bookshelf, wardrobe
  - Kitchen: mini fridge, coffee mug
  - Lights & walls: floor lamp, window, band poster, wall clock, painting
  - Tech & games: TV, arcade machine, record player
  - Hobbies: guitar, piano, easel, dumbbells, yoga mat, ball
  - Plants & pets: big plant, cactus, fishbowl
  - Rugs: carpet, striped rug
- Craft cards show a picture of the furniture, how many you own, the time, the cost (icons) and the trait level.
- Crafted furniture appears in a default place (small things on a free table spot), then you move it with
  Edit layout. Rotating comes later.

## Specialization and cooperation
- Trait levels grow slowly, so players pick a few traits to master and become known for them.
- **Market (now):** buy and sell materials with the game (see Phone).
- **Trading (later):** sell materials to OTHER players in the Market app (prices in gold).
- **Processing (later):** raw materials become better materials, e.g. wood → planks, cloth → fabric.
  Processing is one more specialty to be known for.
- **Group bonus (later):** gathering at the same place as a friend at the same time gives more.
- **Craft help:** a high-level friend speeds up your craft (see Neighborhood).
- **Hire a specialist (decided 2026-12-12, to build: social core step S2):** a recipe needs a trait level you
  don't have? Post "I need a level 5 Engineer for an arcade" on the street's **request board**.
  **You pay all the materials; the helper only brings their trait level and their time.**
  - **Post:** a locked recipe shows "Find a helper" instead of only "locked". The materials AND a gold tip you
    choose (at least a minimum from the rules) are held when you post, so a helper never works for nothing and
    you can't post what you can't pay. You can invite one friend first (they see it alone for a short time),
    then it's on the street board for anyone with the level. First to accept gets it. No taker in 24h: all
    refunded.
  - **Accept = an activity:** you can only accept when you're free (no trip, work or craft running). The job is
    the helper's one activity (the "one at a time" rule), and it lasts **as long as the craft** (decided by the
    user). A higher level is faster: -10% time per level above the one needed, so people want the street's best.
  - **Physically there:** the helper's character walks to your house and works at your furniture; the helper's
    screen shows your room (like a visit). Whenever you open the game during the job, they're in your room
    working. With multiplayer, the server clock keeps the job running while either of you is offline.
  - **Go home early:** the helper can stop any time: XP and tip for the part done, and the job goes back on the
    board for someone else to finish. Nobody is ever stuck.
  - **Together bonus:** if you're both home during the job, it's 20% faster and you both get extra hearts (a
    reason to be online together, no punishment if you can't).
  - **Rewards:** the helper gets XP in that trait, the tip, hearts, and +1 on "Neighbors helped" on their
    profile. You get the furniture with a signature, "🔧 Built with Bruno", that visitors can see.
  - **Built 2026-12-12 (part 1, you as the specialist):** Quests › Board has a "🔧 Help wanted" section
    under the requests: 3 jobs a day from 3 different neighbors (Small: level 1-2, Big: 3-4, Expert: 5-6, so
    there's always one to grow toward). A neighbor never asks for help in their own specialty. "Go help!"
    takes you inside their house (their own wall and floor colors): you hammer, they stand by, the furniture
    fades in as the job goes on. A panel shows the progress, the tip and "Go home early". You can look at your
    own house meanwhile (the job keeps going); the activity card takes you back. Done: tip, the recipe's XP,
    +3 hearts, +3 friendship, a thank-you line, +1 "Neighbors helped" (Profile). It also counts for the First
    steps "help a neighbor" goal. Rules: RULES.helpJobs, getHelpJob, getHelpHours. Code: help-jobs.js.
  - **Built 2026-12-12 (part 2, you hire):** a recipe you can't craft only because of its level shows
    "🔧 Find a helper" in Craft. The form: the materials (held), a tip (min, +25%, +50%, ×2), and who
    (anyone on the street, or invite one specialist: faster). Post: everything is taken right away; cancel
    any time before someone accepts, or nobody in 24h = all back. One post at a time. A specialist with the
    level accepts (after 1-3 game hours; an invite: 30 min), comes to YOUR room and builds it there (you see
    them hammering, the furniture fades in). You stay free (trips, crafting). In your house at the same
    time = 20% faster; home for 25% of it = +2 hearts and friendship. Done: the furniture, signed "🔧 Built
    with Elena" (click it to see). The job shows in Craft and on the Board. Every made-up neighbor now has a
    level in their specialty; your street's are fixed (a carpenter 7, engineers 6 and 8, a tailor 7...) so
    someone can always build anything. Rules: RULES.hiring. Code: hire.js.
  - **Until multiplayer:** both sides with made-up neighbors, using the same code. Built and tested first:
    YOU as the specialist (neighbors post jobs, you walk to their house and work there), because being needed
    is the feeling S2 is about. Then hiring (neighbors accept your job after a little wait, with their real
    specialty and level, and walk to your house).
  - **Security:** held materials, tips and "who accepted first" are exactly where cheating will happen. Rules in
    game-rules.js, every click checked again; with the server, it holds the materials and picks the helper.
- **Rare materials by level (built 2026-12-12, S1):** trait level 5+ at a place brings a rare material on
  trips there (more the higher you are): amber (woodworking), brass gears (recycling), wild orchids
  (gardening), coral (fishing), golden honey (farming), antique lace (thrifting). They're needed for the
  second floor and the mansion yard things. Other ways: Ask the street (only a neighbor whose specialty is
  that place, level 5+, 1-2 at a time) or the merchant (sometimes, for 2× its value in gold). Trade becomes a
  need, not a bonus. Numbers: RULES.special.rare.
- **Security:** once players trade, cheating hurts OTHER players. So trading only starts after the server
  step: the server keeps the real inventories and checks every trade.

## Street projects: build the neighborhood together (decided 2026-12-12, to build: S3-S4)
- The idea: the neighborhood grows because its people help. Each project is built in **stages**, and every
  stage **changes the map** you see, so players see what they built together. Each stage needs materials from
  DIFFERENT traits and sometimes a specialist's level (a level 4 Engineer to install the fountain's pump),
  so projects use specialization too. Until multiplayer, the made-up neighbors give at a believable pace.
- Where they show: the **neighborhood map** (the park at the bottom, lamps along the streets, the monument in
  the middle), **your yard** (a street lamp on your sidewalk), and a **Street** tab in the phone (progress,
  who gave what). A celebration when a stage is done ("The fountain is running!").
- The projects:
  - 🌳 **The park** (5 stages: clean the lot, paths and benches, playground, pond and fountain, dog park). A
    scene you can visit: pets play together, sit on benches with neighbors, picnic (eat a dish together:
    everyone gets its bonus).
  - 💡 **Street lamps**: glow on the map at night, one in front of your yard. Safer night trips.
  - 🌊 **Flood drains and windbreak trees**: fewer storm disasters ("security" against the danger the game has).
  - 🥕 **Community garden**: free herbs and flowers every day for the street.
  - 🚏 **Bus stop upgrade** (bench, roof, timetable): trips a little shorter for everyone.
  - 📌 **Notice board**: where the specialist requests live (the request board is a real thing on the street).
  - 🗽 **Monument** (a statue or a clock tower): pride. A plaque with the names of the top contributors.
  - 🎃🎄 **Holiday decorations**: lights or pumpkins on every house and lamp, with the seasonal events.
- **Built 2026-12-12 (S3, the park):** the strip at the bottom of your street's map starts as a junk lot
  (tires, boxes, a "park soon" sign) and grows with each stage: 🧹 clean the lot (metal, parts), 🪑 paths
  and benches (wood, metal, herbs + Carpentry 3), 🛝 playground (wood, metal, parts + Engineering 4),
  ⛲ pond and fountain (metal, parts, flowers, fish + Engineering 5), 🐕 dog park (wood, crops, cloth +
  Carpentry 5). Each stage: neighbors give over time (3 game days) but only up to 60% of each material, so
  YOUR help is always needed ("Give 5" / "Give 20"). Then a specialist builds it: you (an activity, you
  hammer in the park, XP and +150 points) or you ask the street's best (they hammer there). Done: a
  celebration, 30% of what you gave back as gold, +1 heart per 40 points, and the map + the park change.
  **The park scene** (click the strip on the map): the junk lot, or the park with what's built, and a few
  street neighbors hanging out (more as it grows). Once a day: +1 friendship with each, +1 heart.
  **The Street app** (it was the City app: same place, so the phone stays on one page; opens at level 5):
  🌳 Park (stages, materials, build) and 🏆 Plaque (who built each stage, who gave the most), then the
  City and Elections tabs (they still open at levels 6 and 8; Ranking is its own app since 2026-12-15). Rules: RULES.streetProjects.
  Code: park.js, sprites-park.js.
- **Holiday decorations (built 2026-12-12):** during Halloween, Christmas and New Year the Street tab has a
  holiday project (RULES.holidayProject): neighbors slowly give up to 60%, you give the rest in steps of 5 or
  20. Done = a garland over the streets on the map and over your sidewalk; helpers get event tokens + hearts.
  It starts fresh each event.
- **Built 2026-12-12 (S4, more projects + the vote):** street.js now runs any project (park.js became it).
  After the park, the street **votes** for the next project (12 game hours; each neighbor votes, your vote
  counts and breaks a tie), and every project has 3 stages and a real effect for the whole street:
  - 💡 **Street lamps**: posts, wiring (Engineering 3), lights (Engineering 4). Lit lamps along both
    streets on the map and one in your yard. Effect: 30% fewer bad surprises on trips.
  - 🌊 **Storm safety**: drains on the roads, windbreak trees (Carpentry 3), flower beds. Effect: storms
    damage houses half as often.
  - 🥕 **Community garden**: raised beds in the park, planting (Carpentry 2), a water barrel. Effect: pick
    8 herbs, flowers and crops once a day (Street app or the park's panel).
  - 🚏 **Bus stop upgrade**: a timetable sign, a bench (Carpentry 3), a roof (Engineering 4), at the bus
    stop in your yard. Effect: trips are 10% shorter.
  - 🕰️ **Clock tower**: the base, the tower (Engineering 5), the plaque (Carpentry 5), in the park and on
    the map. Effect: +1 more heart from each park visit.
  The Street app's first tab is now 🏗️ Projects (the vote, the project, what's built and its effects);
  the plaque covers every project and always shows your own rank. Skipped for now: holiday decorations
  (later, with the seasonal events). Rules: RULES.streetProjects.projects. Code: street.js, sprites-street.js.
- Everyone on the street gets the effect; contributors get personal rewards and their name on the plaque.
  Nobody is punished for not helping.

## Neighbors who play (built 2026-12-12, social core step S5)
Until multiplayer, the made-up neighbors do what a real player would do (npcs.js, RULES.npcs):
- **They grow:** +1 level in their specialty every 6 game days since you started (max 10). The street
  hears about it ("🎉 Elena reached Engineering 9!"). Hiring and street builds use the growing level.
- **They post requests during the day:** the 3 daily requests appear at 4am, +4h and +9h (a "🕐 another
  neighbor will post a request in..." card until then, and "📌 Bruno posted a request" when it appears).
  A reason to come back later in the day, like a real board.
- **They send gifts:** each new day, a 50% chance one of your friends (friendship 1+) leaves you some of
  their specialty's material (more for better friends), with a message in Messages.
- **They offer trades on the Board:** 2 a day from neighbors with extra of their specialty's material,
  for something they love; you get 20% more value than you give. +1 friendship.
- **They answer your requests (Ask the street):** pick a material and 10/20/40, pay 80% of the Market price
  (held), and a neighbor whose specialty makes it brings it after 1-3 game hours. Cancel = gold back.
- Fixed a hidden bug on the way: a second "whyCantTrade" function (the Market has one) would have broken the
  Market. Plain-script globals with the same name silently replace each other: always pick unique names.

## Ranking and friendship (built 2026-12-11)
- **Hearts (friendship points)** are earned ONLY by helping others: cleaning a neighbor's leaves (+1),
  repairing a neighbor's house after a disaster (+20). Later: crafting for a friend, gifts, help with timers.
- **Ranking app (rebuilt 2026-12-15, players like competing):** its own app, from level 2. The top 10 of ALL real
  players, and your own place under it. `RULES.rankings`, ranking.js, supabase/08-rankings.sql.
  - **Players:** level, gold, hearts, donations (worth in gold), comfort, collection, clicks ("Fastest fingers").
  - **Mini-games:** your best score in each of the 6 games. The top 10 also shows in the mini-game window,
    before you start and at the end ("New record!"). The score goes past the 10 points, so there are few ties.
    A tie: who got there first is higher.
  - "Neighborhood Friend" (with the made-up neighbors) is still inside the hearts ranking.
  - The browser counts the points, so a cheater can fake a possible score: the server refuses impossible ones,
    and the owner can hide a player (`hidden`). A safe ranking needs the games to run on the server.
- Later: **weekly rankings** with a small prize and title (a new player can win too), friends-only rankings,
  most visited / most liked house.

## Chat and messages (built 2026-12-11)
- **Chat** in 4 channels: Local (people in the same house), Neighborhood, City, Global. A box on the right of the
  screen: closed it shows the last 3 messages, click to open, switch channels and write. Also a Chat app.
  Click a name to open that player's profile. Chat is not saved (like a chat room).
- **Direct Messages app:** private conversations with any player (from their profile or a name in the chat).
  Conversations are saved (last 50 messages each).
- **Friends (decided 2026-12-11):** "Add friend" sends a **request**; the other player must accept (never
  instant). You can cancel a sent request; declining is silent. Friends app: your friends (Message, Visit) and
  a Requests tab (received + sent). Up to 100 friends, up to 20 requests waiting at once.
- **Anti-spam for famous players (decided 2026-12-11):** Direct Messages has two folders. **Inbox** = friends:
  red number and a pop-up. **Requests** = everyone else: a small grey count, no red number, no pop-up, read
  when you want. Becoming friends moves the conversation to the Inbox.
- Later anti-spam options (not chosen yet): a stranger can send only 3 messages until you reply; a
  "who can message me" setting (everyone / friends / nobody); daily message limits per account; block.
- Rules: 200 characters per chat message, 300 per private message, a short wait between messages (no spam).
- For now made-up players talk and answer with canned lines (active players answer, away sometimes, inactive never).
- **Open from level 1 (decided 2026-12-12):** the chat, Messages, Friends and the neighborhood map are there
  from the start. "This is a social game": a level 1 player with a question can ask the chat, and anyone
  can help. (They used to open at level 5.)
- **Ana, your guide in Messages (decided 2026-12-12):** message Ana (the tutorial neighbor) any question
  about the game and she answers right away, often with a button that opens the right menu ("🚌 Go to the
  bus stop"). Her limits: only the game (menus, features, how things work); nothing about code; nothing
  about other players (only generic answers: "visit their profile"); always kind. **Scripted now, AI later:**
  for now she matches keywords against a cozy FAQ (ana-chat.js, ANA_FAQ). A real AI comes only with the
  server: an AI API key must never be in the browser (anyone could copy it and spend money), and it needs
  limits per player. Security: her buttons are saved in messages, so only the keys in ANA_LINKS ever run.
- **Security:** chat is player text, the riskiest input: always shown as text, never HTML. On the server:
  bad-words filter, report and block/mute buttons, rate limits per account, and moderators.

## Neighborhood (social)
- Visit friends, clean their yard, give gifts.
- Weekly title like "Neighborhood Friend" for the most helpful neighbor.
- **Community Leader (elected, built 2026-12-11):** each neighborhood elects one. They speak for the
  neighborhood: request funds, buffs or things from the mayor (requests come later).
- Neighborhood owner can remove someone (they stay in the city).
- **Craft help:** invite a friend with a high craft level to speed up your craft. Their character appears in your house working on it.

## Elections (built 2026-12-11)
- **Resting since 2026-12-19** (too few neighbors for a mayor): see "Market and skills". To reopen: `RULES.elections.open`.
  Decided for that day: you need **Leadership level 1** to run for Mayor or Community Leader.
- Two elected roles: **Mayor** (the whole city votes) and **Community Leader** (only the neighborhood votes).
- A player can run for **only one** role. Winning makes it your **profession** (no longer a Freelancer).
  You still work from home and earn a bit more per hour (Mayor +30%, Leader +15%; careers come later).
- **Mandates last 14 game days.** The election (candidacy and voting) opens **3 days before** each mandate.
- Each candidate writes a message (up to 256 characters) on why they should be elected.
- **Each player votes once per role.** Most votes wins (for now). **Tie: whoever applied first wins.**
- The calendar comes from the clock, the same for everybody (like the weather).
- For now the other candidates and voters are made-up players. Helpful players (more hearts) get a bit more
  votes. **Security:** the server must count votes, allow one vote per account and own the clock.
- Later: campaign posters on the map, debates, "X is running!" news, rules against vote buying.

## City and Mayor
**Changed 2026-12-21: see "One city, built together" below.** There is no mayor, no city storage and no moving of buildings now:
everyone votes and gives. The lines here are the old plan, kept for the day a mayor returns.
- Mayor is a player elected by majority vote (see "Elections"). Term 14 game days.
- If the mayor doesn't log in for 3 days, the second most voted player takes over.
- Mayor receives a small contribution from each neighborhood to construct buildings.
- **City view (built, visual only):** a screen like the neighborhood map, showing the whole city on a 6 × 4 grid
  with roads. City Hall in the middle (it never moves), the 5 neighborhoods on the sides, 3 "soon" fields
  where new neighborhoods open when the city grows, and 15 plots. 14 building types (+ City Hall), each with
  a name, description, cost (paid from the city storage) and build time in `RULES.cityBuildings`.
  **The mayor personalizes the city a little:** pick a building, then a plot, to move it (or swap with
  another building). One building per plot, so nothing can overlap. Later: building really costs storage
  resources and takes days, the server checks who is mayor, and each building unlocks jobs or buffs.
- Every city has a City Hall. Possible buildings: police station, fire department, prison, schools (high school, college), research center, hospital, pharmacy, shopping, grocery, bank, hotel, restaurant, supermarket, and more.
- Buildings cost a lot and take about 5 days. They create jobs for the population.
- Mayor can buff something for 24h. Example: research 20% faster and 20% more XP (or money, to decide).
- Advanced cities give benefits to their population.
- **City storage (built):** anyone can donate gold or resources. **Only the mayor can use it, and only for
  things that help everyone** (buildings, disaster repairs, events). Nobody can take from it for themselves,
  not even the mayor; the City app tells players this. Later: the mayor's spending is public, so everyone can check.
- **Taxes (built):** the cost of living, only in gold, paid automatically every game day into the storage.
  The mayor chooses the amount (fixed at 1 gold a day for now). Not enough gold = a debt, paid first next time.
  Later: what debts cause, tax limits so a mayor can't ruin players, tax breaks after disasters.
- Players can donate to the city. Donations will get their own ranking.
- For now the city (Maple Bay), its mayor (Rosa) and the storage are made up and live in your save.
  **Security:** the shared storage and taxes must move to the server.

## Moving and joining cities
- Move to another city, for example to live near a friend or a famous player.
- Search players (built: Search app, by name or #id), find their city, apply to join.
- If there's room, join instantly. If full, an application message goes to the mayor, who must make room.

## Developer tools (very important)
- A cheat panel for testing: add gold, resources, furnitures, trait levels.
- Speed up or finish timers instantly.
- Force health states and see chance rolls happen live, with a log of each roll and its odds, to spot bugs.
- **Security:** in the browser prototype, show it only in dev mode. Once there is a server, only admin accounts can use it, checked on the server. It must never ship open to players.

## Risks to solve
- Empty cities: launch with one small city first.
- Bad or absent mayors: inactivity rule, plus limits on mayor power and kicks.
- Pay-to-win: sell looks and convenience, not power.
- Scope: ship a small version first.
- Cheating: game rules must run on the server, never trusted from the browser.
  Lesson learned: check ids with `Object.hasOwn(list, id)`, not `list[id]`, because every object has hidden
  names like `__proto__` that a cheater could send (a test caught this in the Market).

## Player level and unlocks (built 2026-12-11, fun pass F1)
- **Player level** = ALL your trait XP added up (calculated, never saved, so it can't disagree with the traits).
  Level L needs 50 × L × (L - 1) + 25 × (L - 1) × (L - 2) XP: level 2 = 100 (the first trip + lesson), 3 = 350,
  4 = 750, 5 = 1300, 6 = 2000, 8 = 3850. **Changed 2026-12-12 (7-day playtest):** the old curve (50 × L × (L-1))
  made a new player level 5 on day 2. Level-ups now show ONE level per popup, in order.
- **A new player sees only the basics:** the room, trips, crafting (Room tab), work on the computer, My Home,
  Notifications, Appearance and Profile. Fewer buttons = easy to learn; every level is a small surprise.
- **What opens when (spread out 2026-12-12, at most 3 per level):** 1 = the social side too (map, Friends,
  Messages, chat: decided 2026-12-12) · 2 = Quests + Study · 3 = Kitchen + Craft's Yard tab ·
  4 = Pets + Market + Events (since 2026-12-19 things open one at a time) · 5 = Collection + the merchant + Street projects (and storms can hit your house) · 6 = City
  (city map, City app, ranking, taxes) + Bigger house (the Living room, about day 3-5) · 7 = Back garden · 8 = 2nd pet slot
  (elections were here: they rest since 2026-12-19). Rules in game-rules.js: RULES.playerLevel and RULES.unlocks (sorted by level).
  Why: level 2 used to open 4 things at once and then nothing for a while; now every early level is a small gift.
- **Beginner speed (2026-12-12):** while you're new, every timer (trips, work, study, crafting) is faster:
  ×10 at levels 1-2, ×5 at level 3, ×2.5 at level 4, normal from level 5 (about the end of day one / day two
  with real-time hours). Without it, the first real hour after the tutorial was a wall: one 2h trip and nothing
  to do. A green tag ("🌱 Beginner speed: everything is 10× faster until level 3!") shows next to the timers,
  and the level-up popup says it kindly when it goes down ("You're all settled in!"), so slower timers feel like
  growing up, not a punishment. Rules: RULES.beginnerSpeed + getBeginnerSpeed(). Code: activitySeconds() in
  activities.js. Security: later the server applies the speed when it checks a timer.
- Locked apps are hidden; locked tabs show a 🔒 (clicking says the level). Opening a locked thing from elsewhere
  (e.g. the hearts button) shows "🔒 City opens at level 6".
- **Level up:** one popup with everything new and the next unlock (it waits for the trip report), a notification,
  and a "NEW" tag on each new app or tab until you open it. A new pet slot tags the Pets app.
- **"NEW" on everything that opens (2026-12-12, from a playtest: the welcome week's Party hat had no tag):**
  a hat or top that opens (level, collection, dishes, welcome week) tags the Appearance app, its tab, the part
  and the style itself; clicking the part shows the new style on you with a "Wear it" button. A room style
  that opens puts a "NEW" on the ✏️ Edit button and on its chip. Furniture a new skill level opens tags the
  Craft app, the section and the recipe. Each one also gets a notification ("✨ New: Party hat! Find it in
  Appearance."). A tag goes away when you LEAVE the page where you saw it (not while you read it).
  Code: unlocks.js (needThings, checkNewLooks). Saved: state.openedLooks, state.newLooks.
- Your level shows on your face in the top bar, in the Profile (with an XP bar) and on the phone's home screen
  while there's a free row ("Next: Kitchen at level 3").
- Once open, a thing stays open (even if XP goes down). A pet from a trip story opens Pets early.
- No taxes and no storms on your house before you can deal with them.
- Dev panel: "+1 player level" and "Unlock everything (on/off)".
- Security: unlocks only HIDE things, so an edited save can't break anything. Later the server decides.

## Tutorial: your first 10 minutes (built 2026-12-11, fun pass F2)
- **Shorter since 2026-12-18** (19 steps, first trip 30 s): see "Welcome, neighbors". The notes below tell how it grew.
- Your next-door neighbor (always the first neighbor on your street, with their own face) shows you around
  in a speech bubble (bottom right). A pulsing ring shows WHERE to click; it follows you through the screens
  (door -> yard -> bus stop -> Thrift market -> 2h trip; phone -> Craft -> section -> the poster).
- Steps: hello (Ana asks your name) -> welcome (a plant) -> go out -> first trip (Thrift market) -> wait (the
  activity card) -> first craft (a Band poster; the neighbor gives you 10 cloth) -> study Tailoring 2h -> craft a
  Yoga mat (15 more cloth) -> comfort -> My Home -> collect the crate -> Ana's friend request (accept it) ->
  Messages (ask Ana anything) -> Appearance (a mention) -> Quests ("finish a request for a gift") -> bye (+50 gold).
- **New-player notes (2026-12-12):** the first thing Ana does is ask "How should I call you?" (a name box in
  the bubble, checked like the Profile rename). The first trip is ONE button, "First trip · 1 minute" (it used
  to be the normal list with 2h = 2 seconds: too short to read Ana or play the mini-game, and why pick 2h?).
  Every step has a ring, including the study (the phone closes by itself so the computer is clickable) and
  the crate. Ana's friend request is part of the tutorial: she explains it, the ring leads to Accept, then to
  her conversation, where you can ask her anything (see "Chat and messages").
- **Ana's tips (2026-12-12): Ana keeps helping after day one.** When something opens, she shows the way in the
  same bubble, with the ring, in a few cozy words: Quests, Study, Collection, Kitchen, Yard, Events, Market,
  Pets (she walks you to the Adoption Center, and a pen), the merchant, Street projects, City,
  a new pet slot, Elections. Each tip shows once, never locks anything, "Skip tip" any time.
  **Your first request:** Ana gives you a **Lava lamp**, which completes your first set (Teen room: the
  tutorial's poster + the room's carpet + the lamp; the set now gives +5% XP), she leads you to My Home › Sets
  and explains sets; then she gives you a **blueprint** (Striped rug), explains blueprints (rare plans for
  exclusive furniture, only from trips, used up when you craft) and shows where they are (ⓘ at the bus stop,
  the 📘 count in Craft, the recipe). Design note: the user asked for the lava lamp's MATERIALS, but the lamp
  needs Engineering 2 and a blueprint, so a new player couldn't craft it: Ana gives the lamp itself.
  Code: ana-tips.js (ANA_CHAPTERS), run by tutorial.js. Saved: state.tutorial.tip / seen / quest / tips.
  Older saves: tips for things already open count as seen (no flood). Dev panel: show all again, on/off,
  "pretend 1st request done".
- Most steps finish by themselves when you do the thing; explaining steps have a button. "Skip tutorial" any time.
- **The first day (2026-12-12): gifts, not walls.** The tutorial now gives 3 pieces of furniture and a trait
  level in a few minutes: a housewarming **plant** from your neighbor at "hello", the **Band poster** (your first
  craft), then **study Tailoring** at the computer (level 1!) and craft the **Yoga mat** it opens. You see the
  whole loop (trip -> materials -> skill -> new furniture) on day one. The bye says "come back tomorrow".
- **Welcome week (2026-12-12):** a gift for each of the first 7 days you come back after your first day:
  60 gold, common materials, special materials, **candles**, XP for your best skill, a **sheepskin rug** and gold,
  and on day 7 the **Party hat** (only from the welcome week). The candles and the rug are 2 of the 4 pieces of
  the **Hygge corner** set: the gifts point to a goal (craft the armchair and the blanket ladder to finish it). A report shows the 7 days and tomorrow's gift. A missed
  day never resets anything: the next gift waits. Rules: RULES.welcomeWeek. Code: welcome-week.js.
  Security: the day comes from the device clock (small gifts); later the server decides.
- The first craft and the first lesson take at most 20 real seconds, the first trip exactly 1 minute
  (RULES.tutorial), even when an hour is real: the first reward comes fast (Hay Day does this too). The first
  trip also gives level 2 = Quests open.
- **First steps (2026-12-12):** after the tutorial, the player must always know what to do next. Quests ›
  🌱 Goals has 8 goals, each with a reward you claim with a button: trips to 3 places (30 gold), 10 furniture
  (wood + cloth), finish a request on the Board (40 gold), any skill to level 2 (3 special materials), complete
  a set (50 gold, with a tip: yoga mat + ball + dumbbells), something in the yard (flowers + herbs; locked until
  level 3), cook a dish (crops; locked until level 3), player level 4 (100 gold). All 8: the **blanket ladder**,
  a piece of the Hygge corner (like the welcome week's candles and rug). Then the tab goes away. A notification
  ("First step done!") once per goal; the Quests badge counts rewards waiting. City Hall still opens the Board.
  Progress is read from the game (not saved), except finished requests (the Board resets every day).
  Rules: RULES.firstSteps. Code: first-steps.js. Security: claim checks the goal again; later the server.
- The bubble hides while a report or a trip story is open (one thing at a time).
- Saves from before the tutorial: players who already have XP skip it. Dev panel: restart, next step, skip.
- Done 2026-12-12: a short tutorial when each new thing unlocks (Ana's tips, above).

## Sound and music (built 2026-12-11, fun pass F2)
- **Everything is made by code** (Web Audio API): no sound files, nothing copied. sound.js.
- **Music:** a calm lo-fi tune made while you play: soft electric piano chords (two 4-bar phrases in F major),
  a bass, soft drums and a random melody on the pentatonic scale (it never repeats exactly). It rests every
  4th bar, so it never gets tiring. Silent when the tab is hidden.
- **Sounds:** click (every button, very soft), phone open / close, coin (gold in), spend (gold out), pop
  (materials), ding (notification), ta-da (a report), a bigger ta-da (level up), bonk (locked), knock (the
  hammer, in time with the animation), rustle (leaves), whoosh (leaving on a trip), blips (the tutorial
  neighbor talking). A small sound right after a ta-da is skipped (never a pile of sounds).
- **Weather:** rain and wind sounds, louder outside than in your room.
- **Settings:** the speaker in the top bar: Music and Sounds volume sliders (0 = off). Saved on this device
  only (its own localStorage key), not in the game save.
- Browsers only allow sound after the first click, so the music starts then.
- **More sounds (2026-12-12):** each pet has its own (dog bark, cat meow, parrot "ah ah!", fish bubbles, bird
  tweet), and furniture actions too: grill sizzle, arcade beeps, TV, piano, guitar, record player, watering,
  coffee sip, fridge, ball thud, weights clank, typing, book pages, paint swish, clothes, beanbag poof, lamp
  click, mail, wind chime... (ACTION_SOUNDS in sound.js). Coins when you trade with Marlo, sizzle when you cook.
- Later: different music for night, the city and events; footsteps; door sounds.

## Trip mini-game: "Help out!" (built 2026-12-11, fun pass F3)
- The game opens **by itself** when you start any activity (2026-12-28), with "Not now". After that, a **Help out!** button wiggles
  above the activity card for one minute (also in the trip window).
  Playing is optional: skipping it gives exactly the normal trip. Once per trip.
- **The game:** the place's animation on top, a bar below. A marker swings; click (or Space) when it's over the
  gold zone. 5 rounds; the zone moves and the marker gets 15% faster each round.
  Perfect (gold) = 2 points, good (green) = 1, miss = 0. ★ ● ✕ show your results.
- **Every place has its own words:** Reel! (pier), Chop! (lumber yard), Grab! (scrapyard), Pick! (park),
  Pull! (farm), Grab it! (thrift market), and its own "perfect" line ("What a catch!").
- **Reward:** +5% materials per point (all perfect = +50%), and a PERFECT run gives +1 special material of the
  place. You get it when the trip ends; the report says "Your help on the trip: +35% materials".
- Starting uses the trip's try (closing keeps your points), so you can't quit and retry for a perfect run.
  The trip waits for you if it ends while you're playing.
- Juice: a flash or a shake on the bar, a popping "Perfect!", sounds for perfect / good / miss, a fanfare.
- The tutorial points at "Help out!" while your first trip runs.
- Rules: RULES.minigame (rounds, zones, speed, points, bonus). Dev panel: "Mini-game again".
- Security: the score is decided in the browser (a cheater could fake +50%): capped and once per trip.
  Later the server should check the click times.
- **One game per place (built 2026-12-12, decided by the user: "each place feels different").** "Help out!"
  opens the place's game with a how-to and a **Start** button (the action games have a timer). All end with
  0-10 points, so the reward is the same everywhere:
  - ⚓ **The pier: Reel it in!** The timing game above (it looks like timing a catch). BUG FIX: the green zone
    sometimes stayed behind while the gold one moved (the ★ ● ✕ row used the same class names as the zones).
  - 🏗️ **The lumber yard: Timber!** A trunk with branches. Click left / right (or ← →) to chop from that side;
    the trunk slides down. A branch on your side bonks you: -2 logs and a short pause (no game over). Never two
    branches on opposite sides in a row, so there's always a safe way. 20 seconds, 1 point per 4 logs.
  - 🚛 **The scrapyard: Catch it!** Move a basket (mouse, finger or ← →) to catch the good parts; bombs make
    you drop one. 24 seconds, 1 point per 2 caught.
  - 🚜 **The farm: Sort the harvest** (match 3; 4 or 5 leave a glowing tile that explodes). A 6×6 board (crops first); swap tiles side by side, 3+ in a row
    clear, tiles fall, combos chain. 12 moves; a swap with no line is free. 1 point per 7 tiles.
  - 🌳 **The park: Shoo the pests!** (whack-a-mole) 9 flower beds; bugs and snails pop up: click them before
    they hide (faster near the end). Bees help the flowers: clicking one costs a point. 20 seconds, 1 point per 2.
  - 🏪 **The thrift market: Bargain pairs** (memory). 16 price tags, 8 pairs of materials: flip two at a time.
    45 seconds; all pairs = 10 points.
  - The timing game can be continued if you close it; the others end when you close them (no retry).
  - (A one-button bird game was tried for a day and removed: it didn't fit any place. It's in the Git history.)
- Rules: RULES.minigame.placeGames / chop / catch / match / whack / memory. Code: minigame.js (window, Start,
  timing) and minigame-games.js (the other 5 games).
- Later: each place's own scenery in the action games (graphics pass), harder versions for higher trait levels,
  a best score per game in the Profile, new places = new games.

## The wandering merchant (built 2026-12-12)
- Idea from the user (a neighbor in the chat asked to trade herbs for wood): a **trading post that comes to you**.
- **Marlo, the wandering merchant**, stops at your door now and then (10% each game hour since 2026-12-23, about 1.6 times a day; it was 6%, about 1.1;
  hours you were away count, so you may find Marlo when you come back) and stays **6 game hours**.
  Opens at player level 5 (after the Market, 2026-12-12). Not during the tutorial.
- When Marlo comes: a knock, a message and a notification. While he waits and you're not in the yard, a **small 🧳 on the house
  button** (2026-12-17; it was a big sign over every room, which covered the room buttons). Since 2026-12-20: a button in the Market app instead.
- **Marlo stands at your door** (2026-12-12): a traveler in a purple feathered hat, grey beard, brown jacket and
  a big backpack (bedroll, pot, lantern). Click him in the yard to see the deals. Nothing in your yard
  can stand on top of him (a bench took the click and he didn't answer); the same for visiting neighbors.
- **3 random deals, each once**, rolled from what's in your bag when Marlo arrives:
  - **Swap** (always one): give some of what you have MOST of, get what you have LEAST of, worth +25%.
  - **Marlo buys**: your extra materials for gold at 1.5 × the Market's sell price (a use for surplus).
  - **Something special**: 1 special material for common ones (3 × its quest value).
  - **A rare blueprint** (20%): a copy of a blueprint, for 150 gold (one you never found, if any).
  - Checked so there's **no money loop**: buying in the Market, trading and selling back always loses.
- Rules: RULES.merchant + getMerchantDeals in game-rules.js. Code: merchant.js. Dev panel: "Merchant now",
  "Merchant leaves".
- Security: deals and trades are in the browser for now. Every trade is checked again (you really have what you
  give), and the save is cleaned on load (bad deals, a visit longer than 6 hours). Later the server rolls deals.
- Later: Marlo's cart next to him (graphics pass), a "wish list" you can ask Marlo for, other travelers
  (a collector who buys rare finds, a seed seller in spring), deals between real players (the Market, step 11).

## Neighbors with personality (built 2026-12-11, fun pass F4)
- **6 personalities:** Cheerful 😊, Grumpy 😤, Shy 🙈, Sporty 💪, Artsy 🎨, Nerdy 🤓. Each one talks its own way
  (greetings, chats, gift reactions, quest requests, thank-yous, goodbyes, DM replies) and has its own "voice":
  talking blips at a different pitch and speed (grumpy = low and slow, nerdy = fast...).
- **Every made-up player** gets a personality, 2 loved materials (one typical of the personality, one surprise),
  1 disliked material and a birthday, always the same (from their number). Your street has all 6 personalities;
  Ana, the tutorial guide, is cheerful.
- **Friendship with each street neighbor** (♥♥♡♡♡, 0 to 5: Stranger, Acquaintance, Friendly, Good friend,
  Close friend, Best friend): +1 for the first chat of the day, gifts (loved +4, liked +2, neutral +1,
  disliked 0, one a day), +2 for doing their quest. Birthdays count double.
- **Discover their likes:** "Loves: ❓ ❓" until a chat mentions it ("Nothing beats fish after a workout!") or a
  gift gets a big reaction. Then the gift picker marks it with ♥.
- **Rewards:** each new level = a letter with a gift (5 × level of a thing they love, + a special material at
  levels 3 and 5). Friends pay +10% per level for quests. Friends who visit bring a present.
- **Where you meet them:** their face on a quest card, the new **Neighbors** tab in the Quests app, a neighbor
  who **drops by your yard** (a knock, a 💬 over their head; from level 2, about once every 8 game hours),
  their own yard (if they're home), and their profile ("💬 Talk").
- Quest cards speak in the neighbor's voice ("Hmph. I need this to fix my fence. If you're not busy.").
- Birthdays use the real date: a notification on the day ("A gift counts double").
- No surprise trip stories during the tutorial (they used to block it).
- Rules: RULES.neighbors (levels, points, gifts, birthday, visit chance). Dev panel: a visit now, +10 friendship,
  birthday today, forget friendships.
- Security: friendship is counted in the browser (the save can be edited, so it's checked and capped on load).
  Later the server keeps it. Names in the talk window are escaped.
- Later: neighbors walking around the street, asking for crafted furniture, remembering what you gave them,
  their own little stories (moving in, a new pet), real players' personalities from their profile.

## Collection (built 2026-12-11, fun pass F5)
- **Why:** many players play for the collection ("unlock everything"). It gives every system a long-term goal:
  craft every furniture, adopt every coat, visit every place, live every story.
- **The Collection app** (unlocks at level 3) has 4 tabs: 🛋️ Room (30 furniture), 🌳 Yard (15 decorations),
  🐾 Pets (50 coats, 10 per species), ✨ Finds (18 rare finds + 16 trip stories). **129 things** in all.
- It fills itself: anything you own (in any room, the yard, your pets) or any trip story you live is collected.
  Once collected, it stays forever (even if you sell the furniture).
- **Things you don't have** show as a dark silhouette, "???" and a hint ("Blueprint from the pier, then craft it",
  "Adopt a cat (Legendary)", "A rare find on trips to the scrapyard"). Rarer pets and finds get colored borders.
- **Rewards** you claim yourself (a glowing "Claim!" and a red number on the app): 10% (+100 gold), 25% (+300,
  3 specials), 50% (+1000, 6), 75% (+2500, 10), 100% (+10000, 20 and the **"Master collector"** title on your
  profile), and +300 gold, 3 specials for finishing each category. The profile shows "Collection 47 / 129".
- **Rare finds:** each gathering trip has a small chance (3% per hour, more with a higher trait level, max 50%)
  of a find: 70% common, 25% rare, 5% legendary. Pity: after 12 trips without one, the next trip has one for sure.
  A find you already have is sold for gold (15 / 40 / 120). 3 per place, each with its own pixel icon:
  Lumber yard: giant pinecone, carved wooden duck, golden acorn. Scrapyard: shiny gear, old radio, tin robot.
  Park: blue feather, garden gnome, four-leaf clover. Pier: spiral shell, message in a bottle, golden starfish.
  Farm: speckled egg, giant pumpkin, lucky horseshoe. Thrift market: old button, vintage record, antique camera.
- Rules: RULES.collection (milestones, category reward, title) and RULES.finds (chances, pity, items).
- Dev panel: a rare find now, collect everything, reset the collection.
- Security: the collection lives in the browser (the save is checked on load: only real ids, once each).
  Rewards are checked again before paying, and only once. Later the server keeps it (before trading finds).
- Later: placing finds as decorations, showing your collection to visitors, a "collection score" in the ranking.
  (Seasonal collectibles: done in F6, the 16 event items are in the Room and Yard tabs.)

## Bigger house (built 2026-12-11, fun pass F5; house levels 2026-12-12)
- **The big thing to save up for, and you can see it from afar.** You start with the bedroom. From the My Home
  app, **House** tab, you build rooms **in order**. The number of rooms is your **house level**:

  | House level | Room you add | Needs | Build time | How it looks outside |
  |---|---|---|---|---|
  | 1 Cottage | 🛏️ Bedroom | (start) | | the little starting house |
  | 2 Family house | 🛋️ Living room | level 6, 1,200 gold | 12 game h | + a right wing with a big picture window |
  | 3 Big house | 🍳 Kitchen | level 9, 4,500 gold, 150 wood, 120 metal, 6 copper | 24 game h | + a left wing, flower box, stove pipe |
  | 4 Villa | 🎨 Studio | level 12, 8000 gold, 250 wood, 200 cloth, 10 silk, 6 pearls | 36 game h | + a studio dormer with a round window, a porch on columns, wider steps |
  | 5 Mansion | 📚 Library | level 15, 20000 gold, 400 wood, 200 cloth, 20 oak, 12 silk, 10 pearls | 48 game h | + a library tower (bookshelves in its windows), a balcony, lanterns |

- **Why these numbers (decided 2026-12-12):** the first room is easy on purpose: level 6 comes around day 3-5 for
  a casual player (economy playtest), and 800 gold is a few days of quests and the crate. After that each room is
  a real project (special materials from trips, longer builds). The economy playtest showed gold piling up with
  nothing to buy by week 2, so the later rooms are good gold sinks.
- **Why a Library as the 5th room (my suggestion):** it fits the furniture we already have (bookshelves, armchairs,
  lamps, the bookworm style), it's cozy, and from outside a tower with tall arched windows full of books says
  "mansion" at a glance. Easy to swap for another room later (a bathroom, a game room).
- **Everyone sees your progress:** the house grows in your yard, when friends visit, on the neighborhood map (mini
  houses are 116 px wide now, room for wings and the tower) and on the city map. While a room is being built,
  **scaffolding** with a yellow sign goes up where the house will grow (yard and map).
- **Storms break every part:** a hurricane tears holes in the wings' roofs and boards their windows, cracks the
  dormer, breaks the porch roof and knocks the tower's tip and flag down; a flood soaks the whole house.
- **Each level opens new things to customize** (any `need: { house: N }`, checked by whyLocked, with NEW tags):

  | Level | Outside (Edit layout in the yard) | Yard (Craft › Yard) | Rooms (Edit layout in a room) |
  |---|---|---|---|
  | 2 Family house | Brick walls, Clay tiles roof | Porch swing | Herringbone floor |
  | 3 Big house | Fieldstone walls | Topiary | Manor curtains |
  | 4 Villa | Stucco walls, Slate roof | Gazebo | Damask wallpaper |
  | 5 Mansion | Grand stone walls, Copper roof | Statue, Grand fountain | Gilded panels, Grand tiles, Velvet curtains |

  Two new yard sets: **Summer porch** (porch swing, gazebo, string lights: +5% XP) and **Manor garden** (statue,
  2 topiaries, grand fountain: +10% gold).
- **Made-up neighbors have house levels too**, each their own: your street starts with a mix (Iris lives in a
  mansion, so there's always something to look up to), the rest of the city is random. Active neighbors build a
  room every 12 game days; away players don't. Their walls and roof are picked from what their level allows.
- A new room comes with a window and its own wall and floor colors, has space for 100 more furniture and adds
  **+20 comfort**. A **room bar** (small buttons above the phone button) moves you between rooms and shows the
  building countdown. Furniture you craft or buy goes to the room you're in. Sets and comfort count every room.
- Ana: at level 6 she leads you to My Home › House and explains house levels; she answers "house / rooms" questions.
- Rules: RULES.house (rooms, levels), RULES.houseStyles, `need: { house }` on decorations and room styles.
  Code: house.js (rooms, levels), house-look.js (the outside at every level, styles, new yard things).
- Dev panel: build the next room (free, 5 seconds), finish building now, remove extra rooms.
- Security: costs, levels and the order are checked again when building; saved rooms are checked on load (only
  known rooms, known colors, real furniture, at most 100 each); saved house styles must be real and open.
  Later the server builds the rooms and checks the styles.
- **Mansion extras (built 2026-12-12):**
  - A second floor: the Game room (level 18) and the Spa (level 20), only for a Mansion, cost rare materials.
    They don't raise the house level; the house outside gets a second story (taller wings). 🪜 in the room bar.
  - Paint colors that open with the house level (RULES.house.paints): new wall, roof and door colors at house
    2-5, 🔒 until then, with NEW tags. setSceneColor only accepts open ones.
  - House tour: on a visit, "🚪 House tour" shows every room of their house (+ upstairs). Made-up neighbors'
    rooms are made from their id (the same each time), with more furniture in bigger houses. Look, don't
    touch: no editing, no using. The room buttons and 🚪 Leave are in the same bar as your own rooms, outside the
    scene (2026-12-17: a world map on the wall covered them, and on a phone they were off the screen). Later the server sends real players' rooms (read-only).
- Later: rooms you can name, walking through doors between rooms.

## Balance from a real-time playtest (built 2026-12-11, fun pass F7)
Two AI agents played as if the game ran in real time (1 game hour = 1 real hour): a blind new player and an
economy analyst. Notes and screenshots: playtest-notes/. Decisions:
- **Pacing target (decided by the user):** the tutorial lets you craft your **first furniture in ~10 minutes**.
  After that it gets harder: you pick what you want and **focus one day** of trips on it. Checked with a
  calculator: small pieces 1–6h of trips, mid pieces 9–12h, sofa/bed/desk ~16h, arcade/piano ~20–23h
  (a casual player has ~20h of activity time per day).
- **No crafting during a trip (decided by the user):** "you're either in one place or the other". One thing at
  a time stays, and the busy message explains it.
- **Blueprints are used up:** each craft uses one copy. Trips can always find a copy (60% a new blueprint when
  you're missing some, otherwise any blueprint of that place), with pity after 4 trips. The card says
  "You have N blueprints (crafting uses one)". Old saves got 1 copy of each blueprint they had found.
- **More copies cost more (only producers):** furniture that makes things for you (passive income) costs
  +60% materials for each copy you already own (max 3 copies). Decorations are NOT affected, so decorating
  is never punished. Same in the Market and the Yard. The card shows "+60%: you own 1".
  (The user's idea was "price grows with how many furnitures you have"; a global count would punish players
  who decorate, so it's per copy of producers instead.)
- **Crafting traits help:** each level of the recipe's trait = 5% faster (max 50%) and 4% fewer common
  materials (max 40%). Blueprints and special materials are never reduced. The card shows "-X% (your level)".
  Food buffs can join this later.
- **Gathering:** a steeper level curve: bonus = 1 + 0.15 × level + 0.01 × level² (level 10 = ×3.5), so a
  recycling level 10 brings much more than level 3. Trips: 1h, 2h, 4h (92%), 8h (80%), 12h (72% per hour:
  for overnight). The trip menu shows your level bonus and the health risk.
- **Much less gold:** comfort 0.5% per point (was much higher), parrots make less, room comfort lowered;
  quests pay by tier (Easy ×0.9 + 5, Medium ×1.0 + 15, Hard asks 2 materials + specials, ×1.1 + 40) so buying
  in the Market to fill quests no longer makes a profit. Home income drops from ~1,500 to ~500 gold a day.
- **Quests reset at 4am in your own time zone** (not midnight UTC).
- **Smaller numbers:** leaves grow every 2 game hours (max 6), neighbor leaf help pays 20 times a day; health
  states last 2–6 hours; event tokens 1 per trip hour, daily gift 10, leftover token = 1 gold; event goals
  rebalanced; neighbors stay 8 hours; rare finds 4% per hour, pity after 6 trips.
- **Fixes from the playtest:** the second pet couldn't be adopted; trip rewards used your health at the END
  (now at the start); the mini-game couldn't be resumed; new furniture overlapped; comfort shown as %;
  "1 day ago"; login history no longer fills with reloads; a notice when a new mandate starts.
- Security: still all in the browser. Copies, costs and slots are re-checked on load and before every
  craft, but the server must own blueprints, gold and crafting before trading exists.

## Seasons and holiday events (built 2026-12-11, fun pass F6)
- **The real calendar** decides the season and the holiday, the same for every player (like the weather).
  Seasons are 3 months each (northern hemisphere; RULES.seasons.southern = true flips them).
- **Seasons change the look outside:** spring = blossoms on the trees, summer = green, fall = orange trees and
  yellow grass, winter = snow on the lawn, the trees and the roof. In winter, **rain falls as snow** (in the
  window, the yard and the HUD chip, and it's quiet: no rain sound).
- **Season bonus:** +25% materials at one place: spring = park (gardening), summer = pier (fishing),
  fall = farm (farming), winter = lumber yard ("everyone needs firewood"). The trip menu shows it.
- **Holidays:** 🎃 Halloween (Oct 17 – Nov 2), 🎄 Christmas (Dec 1 – 26), 🎆 New Year (Dec 27 – Jan 7).
  - Each has its own **token** (🍬 candy, ❄️ snowflakes, 🎊 confetti). You get them from every trip (1 per hour since F7),
    a **daily gift** (10 since F7, claim it once a day) and neighbors who visit (5).
  - Spend them on **limited items** (furniture and yard decorations, placed right away).
  - **Goals** for the tokens you earned (spending doesn't lower it): gold, special materials, and a **trophy**
    you can only get there (Golden pumpkin, Snow globe, Midnight clock).
  - Neighbors sometimes say holiday lines; every yard on the street gets decorated (pumpkins and bats,
    Christmas lights and a wreath, a party garland); fireworks fly over the outdoors at New Year.
  - When the event ends, leftover tokens become gold (1 each since F7). **Missed items come back next year** (cozy:
    no "gone forever" pressure).
- **16 event items:** Jack-o'-lantern, Spooky candles, Ghost plush, Scarecrow, Golden pumpkin 🏆 / Stocking,
  Pile of presents, Snowman, Light-up reindeer, Christmas tree, Snow globe 🏆 / Party balloons, Party lanterns,
  Disco ball, Fireworks box (fireworks in your yard all year!), Midnight clock 🏆. They count in the Collection
  (now 145 things) and give comfort. They are never crafted or sold in the Market.
- **Where:** a third tab in the Quests app, **Quests › Events** (decided 2026-12-11: the phone stays on one page;
  "things to do today" belong together). The Quests badge counts the daily gift and goals. Opens at level 4.
- Rules: RULES.seasons, RULES.events (dates, tokens, prices, goals, greetings) in game-rules.js.
- Dev panel: force a season and an event, +100 tokens, daily gift again, reset the event.
- Security: the date comes from the player's computer clock, so a player can change it to get event items
  any time ("time travel"). Fine for single-player; the server will say what day it is and keep the tokens.
  The save is checked on load (sane numbers, capped), and every gift, goal and purchase is checked again.
- Later: more holidays (Valentine's day, Easter egg hunt, a summer festival, Lunar New Year), seasonal pets and
  finds, seasons on the neighborhood and city maps, event sets (like the home sets), seasonal music,
  a "time travel" check on the server.

## Game clock and days (built 2026-12-12, from the 7-day playtest)
- The game always had days (a new day at 4:00: new requests, neighbors chat again, the daily gift), but you
  couldn't see them. Now the HUD shows "☀️ Day 3 · 14:00" (your day since you moved in + the game time, with a
  morning/afternoon/evening/night icon) and a banner says "🌅 Day 4 begins!" with what's new.
- In the real game a game hour = a real hour, so the game clock = your clock. While testing a day = 4 minutes.
  **Switched to REAL TIME 2026-12-12** (before friends play): RULES.secondsPerGameHour = 3600. The tutorial
  stays short (its timers are capped in seconds) and beginner speed makes levels 1-4 faster. For testing on
  your own computer: index.html?dev&fast (a day = 4 minutes again; does nothing on the website).
  **Fast, engaging first session (user, same day):** the tutorial must keep a new player busy for 5-10
  minutes. First trip: still 1 minute, but it brings an 8h trip's materials (and finds). First craft, the
  Tailoring lesson and the second craft: 8 seconds each. Beginner speed ×30 at levels 1-2 (a 1h trip =
  2 minutes), ×10 at level 3, ×4 at level 4, normal from 5. No Sick/Exhausted rolls during the tutorial
  (in real time they last real hours, and a Sick lesson missed Tailoring level 1 = a stuck tutorial).
- Durations are written ONE way everywhere, in real time ("20 sec", "3 min", "2h"), never "game hours".
- Requests you could deliver are delivered for you when the day ends (no lost rewards).
- Neighbors' chat fits the moment (good morning/evening, the weather) and answers what you say (trading,
  materials, questions -> Ana).

## Graphics pass (built 2026-12-12, G1-G5)
The rule for the whole pass: **only drawing changes, never the rules.** Nothing here is in game-rules.js,
and nothing here gives or takes gold, XP or items.
- **G1. Real actions (sprites-actions.js).** Every activity has a POSE drawn into the character picture
  (arms, props, sometimes the legs): typing, reading in a chair or in bed, sleeping (Zzz at night), watering,
  drinking coffee (steam), guitar (notes), painting, lifting, yoga, grilling, kicking a ball, raking, waving...
  Two frames each ("water:0" / "water:1") so they move. Small pixel effects float up (note, heart, steam, zzz).
  Furniture you are using hides when the prop is in your hands (the guitar, the mug).
- **G1+. Every fun piece of furniture does something (2026-12-12, user's review: "can the player play the
  guitar? the piano?").** Pieces that borrowed a pose that didn't fit got their own: drums (sitting behind the
  kit, sticks in turns), treadmill (running), punching bag (a red glove), pottery wheel (shaping clay),
  fireplace (warming your hands; it lights the fire). Pieces that did nothing now do: dining table (eating),
  chess table (moving a piece), telescope (stargazing), typewriter, globe, toy chest and balloons, cat tree and
  pet bed (petting, a meow), Christmas tree (decorating), presents (shaking one), snow globe, ghost plush (a hug),
  disco ball and record player / jukebox / speakers (dancing!), photos (hearts), paintings, posters, the world
  map and the cuckoo clock. Pure decorations (gnome, rugs, side tables...) stay still on purpose.
  **Sounds keep going while you play:** the guitar strums new chords, the piano plays a new tune every time,
  drums, a disco groove, typing, footsteps, crackling fire, sizzling grill (sound.js ACTION_REPEAT).
- **G2+. A soundscape that follows the clock (2026-12-12, cozy check: "peace, soothing audio").** Quiet
  moments are never silent: birdsong at dawn and by day, crickets at dusk and night, a far owl now and then.
  No crickets in winter: a porch wind chime instead. Rain covers it, snow is silent, indoors it's softer
  (through the window). At night the music turns into a lullaby: no drums, fewer melody notes, a warmer filter.
  Cozy check of the rules: bad luck is mild and temporary (a cold for a few hours), nothing is lost forever.
- **G2. Day and night (game-clock.js + pixel-art.js timedPicture).** The sky follows the game clock: dawn
  5-7 (warm, low sun), day, dusk 17-20 (orange, then purple), night (blue, stars, a crescent moon). A colored
  layer over the scene changes smoothly hour by hour. At dusk windows light up (in yards, visits, the room's
  window view and the little houses on the map) with a soft glow. Rooms are softer than outside at night, and
  a lamp that is on makes them cozy (a pool of light): a small, visible reason to craft a lamp.
  The scene redraws by itself when the sky changes.
- **G3. Juice (juice.js).** Gold coins fly from you to the gold counter (which jumps); confetti for any
  level up; new furniture twinkles when you first see it; scenes fade in. People who turn on "reduce motion"
  in their computer get none of it.
- **G4. Street life (street-life.js).** A neighbor at home is busy in their yard: they wave when you arrive,
  then do something that fits the hour, the season and who they are (coffee at dawn, the gardener waters,
  the cook grills at dusk, everyone rakes in the fall, guitar at night). About 1 in 3 people walking by have a
  dog with a real walk cycle (dogs and cats at home walk with steps too). Cars drive along the road in front
  of the yards; at night every car (yard, map, city) has headlights.
- **G5. UI polish (ui-polish.js).** The emoji the UI uses most (gift, party, star, hearts, chat, house...)
  are swapped for 16 x 16 pixel icons everywhere, by one small watcher, without touching the code that writes
  the text. The emoji stays as hidden text for screen readers. Player text is never turned into HTML.
  The smallest text (9-10 px) is now 11-12 px. All popups share the wooden panel style.
- **Later:** more poses for new furniture, rain puddles that reflect lamps, fireflies on summer nights,
  pets in the yard, a bus that stops at the bus stop.

## Multiplayer (F8, started 2026-12-12)
The simplest real multiplayer, so friends can play together. **Asynchronous** (like visiting a friend's island):
friends don't need to be online at the same time. Friends take houses on your street; made-up neighbors fill the
rest, so the street never feels empty.
- **Service (user's decision): Supabase**, free plan. A hosted Postgres database + accounts + Row Level Security
  (the database itself checks "only your own row"). The game stays a static site (GitHub Pages, the repo is
  public now). All online code goes through ONE object (online.js `online.backend`), so changing service later
  = rewriting that object. Tests use a fake backend with the same functions.
- **The library:** a pinned copy of supabase-js in lib/ (checked byte by byte against the npm package, MIT).
  No CDN at runtime: nothing can change under us.
- **Sign-in (changed 2026-12-12): email + password**, not a magic link. Supabase's built-in email sender only
  reaches the project's own team, so friends would never get the link. Password sign-in sends no emails
  ("Confirm email" off for the test). Google sign-in can come later.
- **Plan:**
  M1. Accounts + the cloud save: play as a guest, or sign in and your game follows you to any device. The newest
      game wins; a guest game never silently replaces an online one (it asks). The server's clock is measured.
      **Done 2026-12-12** (online.js, supabase/01-saves.sql).
      **Title screen (user's idea, title.js):** the first screen of every new tab. Your own house at dusk
      (at least level 4, for the PORCH), its porch lamp glowing, lit windows, chimney smoke, fireflies (snow in
      winter), the holiday decorations, you waving on the porch and a dog trotting on the lawn. "Porchlight"
      glows like a lamp. A card: email + password, Sign in / Create account, or "Play as a guest".
      Signed in already: "Welcome back" + Play. A reload goes straight to the game.
  M2. Real neighbors: each player publishes a read-only snapshot (house, yard, room, look, level, specialty);
      friends appear on your street and you can visit them. **Done 2026-12-12** (real-neighbors.js,
      supabase/02-streets.sql): make a STREET in the Online panel and share its 6-letter code (up to 9
      players); each friend takes the lot of a made-up neighbor (the least active first, never Ana), and
      that neighbor "moves out", so the made-up systems (chat, requests, birthdays) never speak for a real
      friend. Friends have mint name tags on the map; visit their yard and tour their real rooms.
      Security: friends' snapshots are rebuilt from scratch (real types, real colors, numbers in range, new
      ids); only street mates can read a profile; all writes go through database functions.
  M3. Likes (one per friend per day) and gifts in the mailbox (limits checked by the database).
      **Done 2026-12-12** (street-social.js, supabase/03-likes-gifts.sql, RULES.online): on a friend's yard
      sign, a real like count (once a day) and a gift button. Gifts = any material, even rare ones (a
      specialist helps a friend: the social core), 1-20 at a time, 5 a day, with a note from a list (no
      free text). They wait in the friend's mailbox and pop up next time they play ("Maya liked your house!"
      in notifications too). The server hands a gift over and marks it taken in ONE step (never twice).
      Honest limit: the server can't see your bag yet, so the daily limits are what stop a cheater.
      **Gift toast (user's playtest: "I didn't see it"):** the popup opened behind the title screen. Now a
      present WIGGLES in a small toast under the top bar ("Maya sent you a gift!") and stays until you click
      Open: it shakes, bursts with sparkles, "+3 Coral" and the note. Gifts wait wrapped in the save
      (state.mailbox) until opened, so a reload never loses one. Likes get a short toast that fades.
  M4. The shared request board: fill a friend's request (specialists really need each other).
      **Done 2026-12-12** (street-requests.js, supabase/04-requests.sql, RULES.online): "Ask the street" goes
      to your FRIENDS first ("Your friends need", in their Porch app, with a short toast). The first
      friend who clicks "Bring it" gives the materials and gets the reward (never more than the fair price)
      + 2 Street hearts; you get a wrapped delivery ("Maya brought what you asked for!"). Nobody in 6 game
      hours? A made-up neighbor brings it, like before, so the game never waits on someone offline. The
      server gives a request to ONE friend only, and cancelling works only until someone takes it.
      **Porch app (user's playtest: "too far down, friends should be separate"):** real friends now have
      their OWN phone app, the 🏮 Porch (porch.js), apart from the made-up neighbors' Quests. Tab
      "💌 Needs": your friends' requests (Bring it) + your own request. Tab "👥 Friends": the street code
      and each friend with Visit / Like / Gift. Its icon badge counts requests you can fill now.
      To keep the phone on ONE page, Appearance + Profile became one "Me" app (tabs Looks / Profile; the
      face button opens Profile). App tabs never cut a name with "..." anymore: they wrap to a 2nd row.
  M5. "Together": "Online now" dots, an invite link for the street, deploy, launch checklist.
      **Done 2026-12-12** (live.js, supabase/05-live.sql, LAUNCH.md): each street has a PRIVATE live channel
      (Supabase Realtime; only that street's players get in). Friends playing right now get a glowing green
      dot (map + Porch app: "Online now, in Maya's yard"). Someone comes over: "Maya is visiting your yard!"
      (a knock, once per 5 minutes). Two friends in the SAME place (a yard, a room) see each other's
      characters walking there, with name tags, and can send emotes (👋 ❤️ 😄 🎉 😮 👍, a fixed list: no
      free text). Moves are sent only while a friend is with you, twice a second at most (the free plan
      counts messages). Live messages are only for show: never gold or items. Invite link: Porch >
      "Copy invite" = the game's address + ?street=CODE; opening it shows "A friend invited you" on the
      title screen and moves you onto that street after you sign in. LAUNCH.md = the steps to go live.
  Owner panel. **Done 2026-12-12** (admin.js, supabase/06-admin.sql): the game owner (a row in the
      `admins` table, added by hand in Supabase) gets a "🛠 Owner panel" button in the account panel: the
      list of players (name, email, street, last played) and a form to send gold or a material, with a
      message, to one player or to everyone. The SERVER checks you're an owner (a player can't open it by
      editing the page). Gifts wait in `admin_gifts` and pop up as "🏮 A gift from the Porchlight team!".
  Not in F8: live chat, elections, taxes, the Market (they stay with made-up neighbors for this test).
- **Security:** the game's key is public by design; the secret key and database password never go in the code
  (online.js refuses a secret key). Each player can only touch their own rows. Player text is shown as text.
  `?dev` (the cheat panel) now works only on your own computer (file:// or localhost), never on the website.
  **Honest limit:** a player's own save is still edited in the browser, so a friend could cheat their OWN game.
  Anything that touches OTHER players (gifts, requests) goes through database functions with limits.
  Moving the game rules to the server is roadmap step 9, part 2, before any public launch.

## Languages: English and Brazilian Portuguese (built 2026-12-12)

The owner and the first players are Brazilian. Two flag buttons (🇺🇸 English / 🇧🇷 Português, drawn as pixel
flags because Windows shows no emoji flags) sit at the top right of the title screen and at the bottom of
Me › Profile. The choice is saved in the browser (`porchlight-lang`); the first time, the browser's own
language decides. Changing it reloads the page.
- **How (i18n.js + i18n-pt.js):** the code keeps writing English. When Portuguese is on, a watcher (like the
  emoji icons one) translates what APPEARS on screen, using a dictionary of ~2800 texts made from the
  game's code. Numbers stay ("+# gold"), names stay ("{0} is visiting your yard!"), sentences with
  **bold** words are translated whole (word order differs), lists and "A · B" are translated piece by
  piece, and an unknown sentence stays in English rather than half-and-half.
- **Security:** only TEXT is changed, never turned into code; a player's text can't become HTML.
- **Rule for new features:** a new English text needs its Portuguese line in i18n-pt.js
  (`["English", "Português"]`). Claude's coverage test walks the tutorial, tips, every app and tab, trips,
  pets, popups and the online panels in Portuguese and lists any English left (0 on 2026-12-12).
- **Later:** when the rules move to the server, the dictionary can be split per screen; more languages
  are just one more dictionary file.

## Playtest 2: 10 real players (built 2026-12-12)

The first playtest with friends, on the online version. What they said, and what we decided:
- **Stuck in a long trip or shift by accident** -> a red ✖ on the activity card (and "Come back now" on the
  trip screen) stops it, after a yes/no question. Work, study and trips pay the SHARE you did (half the
  time = half the gold or materials; no surprise finds when you come back early). Crafting gives back
  everything you paid (blueprint too). Helping and street building give nothing. Not during the tutorial.
  Rules: `RULES.stopActivity` in game-rules.js.
- **"Rotate furniture"** -> pixel art can't turn 90° (it would need 4 drawings of every piece), so pieces
  **flip** (mirror) instead: click a piece in edit mode, then its ↔ button. Friends see it flipped too.
- **"I don't know where to get materials"** -> under any furniture you can't craft: "Missing: 30 cloth,
  Woodworking Lv 2" and up to 3 buttons that take you there (the right trip, Study or Work).
- **"A 1-minute trip"** -> a new 15-minute trip (the shortest). **Pushback:** a real 1-minute trip with
  full rewards would make every other trip pointless. With beginner speed (×30) it takes 30 seconds, and
  later it's the "I only have a minute" option with a small haul.
- **Progression too fast to level 3, then far too slow** -> beginner speed stays ×30 until level 4, then
  goes down slowly (×15 at 5, ×8, ×4, ×2, normal from level 9), and XP counts double until level 4 (×1.5
  at 5). About 25 minutes of active play from level 1 to 5 (pets).
- **Too many NPC messages** -> made-up chat lines and friend requests come much less often. Signed in, the
  Neighborhood and Global channels are REAL players only.
- **Hard to read font** -> Nunito (round and clear) for text; the pixel font only for the title.
- **Tutorial skip removed** (players skipped it and were lost). Ana's later tips can still be skipped.
- **Two clouds at the top** (the weather was cloudy, and the account button's icon was missing) -> the
  account button shows a person and "Sign in" / "Online".
- **Polka-dot wallpaper had no dots** -> bigger dots that contrast with any wall color.
- **"Liked your house" repeated forever** -> the server keeps microseconds, the browser milliseconds: fixed.
- **Outfit changes not seen** -> the new look is sent 3 seconds after the last change (friends online see
  it at once, everybody else at their next refresh).
- **Can't add friends** -> REAL friends (supabase/07-social.sql): find anyone by name or #id (Porch ›
  Friends, or Friends › Find people), send a request, they accept. Friends visit, like and gift each other
  even on different streets (a street is still the 9-house map). Limits: 100 friends, 20 requests waiting.
  Search shows only name, #id and look until you're friends.
- **Chat didn't work** -> real chat through the server: Neighborhood = your street, Global = everyone.
  200 letters, one message every 2 seconds, messages kept one day. The name comes from the server, so
  nobody can post as someone else. Local and City stay made up for now.
- **Click a character for their profile** -> friends walking in your scene open their profile.
- **WASD / arrow keys walk** -> after 1 minute without keys the character lives on its own again.
- **Later:** reports and mutes in the chat, a bad-words filter, real Messages between friends.

### Playtest 2b: Ana's tutorial becomes a real guide (built 2026-12-13)
What players did: Ana talked, the only button in her bubble was "Skip", so they skipped and felt lost.
And she told them to craft furniture without saying what furniture is FOR.
- **The lock:** while Ana talks (first day AND her tips), only her bubble and the thing she points at
  can be clicked; other clicks and keys do nothing and her arrow wiggles. Reports and the trip mini-game
  stay open. Safety: if the thing she points at isn't on screen, nothing is locked (nobody gets stuck).
- **A red arrow** bounces next to the glowing ring (below the thing when it's near the top).
- **No Skip, no "Quiet for today".** Instead a 💡 button in the top bar turns Ana's tips on/off (on for
  everybody; it shows after the first day, and Ana mentions it when she says goodbye). Turning it off
  ends the tip that's running.
- **Every unlock has a tip** (pet slots 3-5 too), a few seconds apart instead of an hour apart.
- **More furniture on day 1:** Ana brings a plant, a floor lamp and an easel (which MAKES gold), and an
  armchair when she says goodbye: 7 new pieces on the first day with the poster, the yoga mat and the lava lamp.
- **What furniture is for:** a new tutorial part after the crate: comfort (your home makes more) and
  things it makes every hour, then **My Home › Furniture**: what your home makes per hour and from what,
  what NOTHING makes yet (and which furniture or pet would), and every piece you own with its comfort
  and what it makes (with the limits: 2 copies give comfort, 3 make things).
- **Bug found:** in Portuguese, Ana's ring never found the door, the bus stop or the pet pens (their
  hover text was translated). Hotspots now carry a fixed English name (`data-hotspot`).
- **Place it yourself (engine change, 2026-12-13):** new furniture (crafted, Ana's gifts, bought, event
  rewards) no longer just appears somewhere. It goes into the room (never lost) and on a "to place" list:
  as soon as you're in that room with nothing else open, EDIT MODE opens by itself, the new pieces glow,
  the newest is picked (↔ ready), and a banner says "drag it, then ✓ to save". In the tutorial Ana has a
  "place it" step after her gifts, the poster, the yoga mat and the lava lamp, with her arrow on the ✓.
  (Playtest 2c: yard decorations too. Building one takes you out to your yard, in edit mode.)
- **Fixes after the first live test:** every window's ✕ works during the tutorial (a player was stuck with
  the bus stop window open), the title screen and Sign in are never locked, and a lowercase player name
  ("test") no longer leaves Ana's sentences in English.
- **The big reset (`GAME_RESET` in state.js):** raising the number makes every player start over (tutorial,
  level 1), in the browser and in the cloud, on their next visit. Accounts, friends and streets stay.
  Set to 1 on 2026-12-13 so playtest 3 starts everyone on the new tutorial.

### Playtest 2c: the first day ends at level 4, with a pet (built 2026-12-13)
Feedback from the first live run of 2b, and the new ending:
- **Craft at home:** after the first trip Ana says "let's go home first" (door / house button), so you
  see the hammer in your room instead of crafting from the street. Same for the second craft.
- **Edit mode right away:** new furniture opens edit mode within a quarter second (it waited up to 1 s,
  and Ana's goodbye armchair opened it "suddenly" later: that armchair is gone, see below).
- **Ana on the left:** her bubble sits next to the phone (bottom left), away from the chat (bottom right).
  She only moves right when she would cover what she points at.
- **The tour is a goal:** Quests › Goals starts with "Finish Ana's tour". You claim it like any goal
  (no more instant sofa when Quests opens): an armchair, placed in edit mode, and 100 XP.
- **Helping a neighbor (user's idea):** Ana's yard is full of leaves. Her arrow leads to the map, her house,
  each leaf. Sweeping 3 neighbor leaves is the next goal: its reward tops your XP up to **level 4**
  (`levelUp: 4` = only the XP still missing). Then she shows the new **🏡 Visit** button (Quests ›
  Neighbors › a neighbor): straight to their yard, no map. The "Reach level 4" goal became level 5.
- **Level 4 = your first pet:** Ana's first tip after the tour. "Look at you, level 4! Let me take you to
  the Adoption Center": you pick the pen, the **first adoption is free** (`RULES.pets.firstFree`,
  counted with petLuck.adoptions: giving it back and adopting again costs the normal price). She
  comments on your pet (its kind, a rare coat), explains that every pet is unique (coat, rarity, eyes,
  name) and its job, and walks you home to see it.
- **The yard tip builds something:** Ana brings what a flower bed costs, you build it in Craft › Yard,
  step out into your yard and place it in edit mode.
- **Fish bowls can be moved:** pets that walk can't be placed, but a bowl stays put: drag it in edit mode
  (saved as pet.bowl).
- **Goals tab:** "Reward: 30 [gold icon]" instead of 🎁; the Claim button never wraps ("Resgatar!").
  Timers say "0:05 restante" in Portuguese.
- **Second live run of 2c (fixes):**
  - **Leaves always on top** of everything in a yard (they hid behind a bus stop, a mailbox, a fountain
    and Ana's tour got stuck). **A leaf always wins the click** (leaves.js): a click on a leaf's spot
    sweeps it even when the transparent corner of a mailbox's picture is on top, and the tutorial lock
    lets it through. A leaf hidden under a window or the chat moves to the middle of the lawn. Her
    leaves land in the middle, and the step also ends once 3 leaves are swept.
  - **The crate lives in your room** (you spend most time inside): click it to collect, drag it in edit
    mode (saved). Ana mentions it at her crate step.
  - **Show, don't tell:** in a "place it" step the arrow points at the NEW piece until you drag it, then
    at the ✓ (pressing ✓ right away is fine too).
  - **Ana's bubble:** back on the right, just above the chat; with the phone open she stands right next
    to it (its real edge is measured, so she never covers it).
  - **Lost clicks:** the phone redraws its buttons when numbers change (the crate fills every second), so
    the lock now accepts any copy of the button Ana points at. A button you scrolled away comes back.
  - **Scrolled lists:** when the button Ana wants is scrolled out of the phone's list, the ring hides and
    the arrow waits INSIDE the list's edge, pointing up or down ("scroll this way"). The list is never
    scrolled for you, and a finger can scroll the phone during the tutorial.
  - **Any pen:** at the Adoption Center Ana points at the pen under your mouse (cats, fish, parrots...).
  - **Ana's goodbye** (with the 💡 tips button) comes after her LAST tip of the first day (the
    `farewell` chapter, last in ANA_CHAPTERS), not right after the leaves.
  - Names with a number ("tes2") no longer leave Ana's lines in English; "Perfect run: +1 silk too!" is
    "Rodada perfeita: +1 seda!" (no "também").

### Playtest 3: 2 days of real players (built 2026-12-15)
Their 13 requests are in FEEDBACK.md. What changed in the design:
- **Speed up timers** (speedup.js, `RULES.speedUp`): the biggest pain point. Three ways, for every activity:
  - **Click** the 👆 button (or your character while they craft or work): 15 seconds a click, one more hammer
    strike each time (1% of the time for tasks under 25 minutes). **Clicks take off 80% at most
    (user's decision, 2026-12-16; so the last part is for drinks, the mini-game or waiting).** Clicks faster than 12 a second don't
    count (auto-clickers).
  - **Energy drinks**: 30 min, 1h, 2h, 6h (common to legendary), in Market › Drinks and from daily missions.
    They stack. They cost 40+ gold per hour saved, more than most players earn in that hour.
  - **Mini-games**: each point = 3% of the time (a perfect game = 30%). Crafting, work, study and helping
    have one now too, once per activity. Trips keep their extra materials.
  - The old "Energy drink" (cured Exhausted) is called **Vitamins** now.
- **Daily missions** (daily.js, `RULES.dailyMissions`): 3 easy ones a day: one to play, one at home, one social.
  Gold and a small drink, plus a bonus for all 3. Finished but not claimed? You get it the next day anyway.
- **The Board is about YOU:** daily missions, then real friends, then the neighbors' requests still to do
  (delivered ones disappear). Jobs, trades and "Ask the street" moved to Quests › Neighbors: one job at a time,
  one trade offer a day (it was 3 and 2).
- **After crafting**, the phone closes and edit mode opens as soon as you close the report.
- **Craft filters** on the list of sections too: All / Can craft / Don't own.
- **Top bar:** "Lvl: 5" next to your face, not on it. **Marlo's** button stays still.
- **Friend search:** it never worked because `supabase/07-social.sql` was not run on the server. The game now says
  when the search is broken, or that you need to sign in, instead of "Nobody found".

## Mobile (built 2026-12-16)
Same website, same accounts, same game: on a phone `<body>` gets the class "mobile" and the layout changes
(mobile.css, mobile.js). The computer version doesn't change. **Upright is the main design** (a cozy game, short
visits, one hand); sideways works too.
- **The game's phone fills the screen:** all the apps on one page, bigger icons, text and buttons.
- **Top bar:** face, gold, Home, Street, Bag. The rest (clock, weather, account, tips, sound, install) is in ☰.
  Health and food show under the bar only when there's something to say.
- **Toolbar:** one row of equal buttons at the bottom. The chat is a 💬 button.
- **The camera:** the room is as tall as the screen and wider than it. It follows your character, waits 6 seconds
  after you swipe, and goes to whatever Ana points at. Dragging furniture to the edge scrolls the room.
- **Touch instead of mouse and keys:** tap the floor to walk there (no WASD needed), press and hold = the hints a
  mouse shows, the phone's "back" button closes the open window.
- **Install (PWA):** icon, full screen, "Install the game" in ☰. It asks guests to sign in first: on iPhone, the
  installed game doesn't share its save with Safari.
- Not yet: pinch to zoom out, playing without internet, "Change password" (with a way for the owner to reset one).

**First feedback from a real phone (2026-12-16):** nothing covers the room in edit mode (reports, level-ups and gifts
wait until ✓); the edit help shows in Ana's first day and then 3 times while her tips are on; fish bowls stick to your
finger; ☰ opens over the street's sign, and has the Owner panel for the game's owner.

## Ready for friends (built 2026-12-16)
What was missing before sending the game to about 20 friends.

**Two devices, one account: the newest game always wins** (online.js). The bug: a computer tab left open saved
its old game over the one you just played on the phone. Now:
- A device uploads only after someone really played on it (a click or a key). A forgotten tab stays quiet.
- Every cloud save has a version (the server's time). A game only writes over the version it continues
  (`state.cloudVersion`), checked by the database in the same step. Another version = another device played: load it.
- Coming back after a minute away, or to the tab, looks for a newer game first.
- More than 2 minutes played on BOTH without internet: nobody can know which is "the newest", so the player chooses.
- Gifts (handed over once by the server) only go into the newest game.

**Passwords.** Online button › Change password (asks for the old one, signs out the other devices). Forgot it: the
game's owner sets a new one with `supabase/reset-a-password.sql`. Not a button in the game on purpose: who can reset
passwords can enter any account. An email reset comes when we have our own email sending.

**Feedback app** (feedback.js, 14th app): idea / problem / I love it + a text. 10 a day, 1000 letters.

**Owner panel, 3 tabs** (admin.js): Players (gifts), Feedback (mark as done), Who came back?
- Who came back: the server writes down which DAYS each player saved a game, nothing more. Came back the next day,
  and after a week (7 days or later). A day starts at 4:00 in Brazil, like a game day.
  Only accounts made after the counting started; never the owner. Too early to know = not counted.

**Street guide** (porch.js): how to live next to your friends, in 3 steps with one button each: sign in, make your
street, invite (the phone's own Share window, or the link is copied). It's in the Porch app until someone moves in.
Ana points to it once, from level 5, if you're signed in with no street.
- *Decision:* the idea was a short tutorial when you study **Leadership**. Not done that way: few players study it in
  the first days, and a friend next door is the best reason to come back. So everyone gets the guide.
  Leadership can get its own thing later: e.g. the leader writes the street's welcome message, or names it.

## Streets: leave, move, remove (built 2026-12-16)
Questions from the owner: "how do we leave the street we are in? What if it's full? How do I remove someone?"
- **Porch app › Street** (my-street.js): who lives here, invite, move, leave, remove, all on one page.
- **Leave:** one button, two taps. Your house, things and friends stay yours. The code brings you back.
- **Move:** open another street's invite link, or type its code. One street at a time. If it fails, you stay where you were.
- **Full** (9 players): the link opens a window that says so and what to do. The game works as usual without a street.
- **The host** 👑 made the street. If they leave, the one who has lived there longest becomes the host.
  Only the host can remove someone. A removed player can't use the code again until the host lets them back in.
  They get a kind message, with no name of who did it.
- The database checks all of it (`supabase/10-street-moves.sql`), not the browser.
- A street you made that is empty doesn't count toward the limit of 3.

**Buttons look like buttons.** No more underlined or grey links: main actions are orange, quiet ones are cream, dangerous
ones are red, all with the pixel frame. New buttons must use these (`craft-button`, `soft`, `red`).

**Tutorial fixes from a phone:** Ana and her arrow hide during a mini-game; while you wait, the timer only gets a ring, no arrow;
the phone closes when crafting starts; the pet window only shows buttons that work. A new piece: the phone's camera goes to
it, and the colors bar moves out of its way.

**Red number** for new feedback: on ☰, Online and Owner panel (only the owner sees it; looks every 5 minutes).

## Visits, furniture storage, one Friends app (built 2026-12-16)
From the owner's test with friends on phones.

**Visits are really live** (live.js). The bug: with a timer running (a trip, crafting) your character counts as "away",
so visitors and hosts stood frozen at the edge of the screen. Almost everybody has a timer running. Now:
- With company, or on a visit, you're there and can walk (phone: tap the floor). The timer goes on. Alone again: busy again.
- Friends see what you do: sit, dance, read. Standing still, your place is sent again every 5 seconds.
- A phone that slept connects again. Someone who just moved in is recognized right away.
- Friends from OTHER streets meet live too: each house has a private channel (`supabase/11-visits-accounts.sql`).
- On a phone the camera shows who came, and the timer card gets small while you're together.
- Up to 8 visitors at once from your street, plus friends from other streets.

**Furniture storage** (furniture-storage.js). Edit mode: tap a piece, 📦. Take it out in My Home › Furniture, in any room
(so this is also how furniture changes rooms). Yard things too. The Bag has a button to it.
- *Rule:* things in storage give no comfort, no set bonus and make nothing. Only what's placed counts.
- They still count as owned, so the next copy isn't cheaper. The last bed, the last desk and the mailbox stay.
- The game says when a set's bonus stops.

**Friends in one place.** Friends app = friends, requests (sent and received), find people; real players first, then the
game's own neighbors. Porch app = your street and what it needs. Before, real friends were in Porch and looked duplicated.

**Test accounts:** `supabase/delete-test-accounts.sql` lists the accounts and says how to delete them. Not a button in the
game, on purpose: a stolen owner password could delete everyone. Deleting a street's maker keeps the street (11).

## Cook Together: the first two-player game (built 2026-12-17)
A co-op for two friends who are online. Agreed with the owner: co-op first, then a versus (Four in a Row).
- **One pot, two cooks.** Each has 6 of the 12 ingredients. You see only what your FRIEND must add, so you must talk: tap a card
  and they see a bubble ("Fish"), no voice needed. A wrong ingredient costs 3 seconds. The orders grow from 2 to 6
  ingredients, and after 4 dishes the shelves change with every order.
- **90 seconds**, +10 if the house has a stove. A stove isn't needed: new players don't have one.
- **Prize:** both win the same food. 3 dishes = 1, 6 = 2, 9 = 3. Your best game of the day counts, so playing more is for
  fun and the record, not for farming.
- **How it starts:** 🎮 Play next to the emotes when you're together, or "Invite to cook" in the Friends app and on a
  profile when the friend is online. They say yes and come to your house. "Not now" = no more invitations for a minute.
- Only two play. Others in the house can't watch (yet). A timer (trip, crafting) goes on while you cook.
- How it works: the one who asked is the host, their browser keeps the pot and the clock. No new SQL: it uses the
  live channels. With the Friends app open you also see which friends from other streets are online.
- Security: every message is checked, and the prize has a small limit per day whatever a message says.
- Rules: RULES.coop. Code: cook-together.js. Dev panel: "Play with a robot".

## Four in a Row: the versus game (built 2026-12-17)
- **No need to be online together.** Challenge a friend (or a real neighbor of your street), play your move, close the game.
  They see a red number and "Your turn!" when they come back. If both are online, a move arrives in about a second.
- **Where:** Friends app > Games (all your games, with "Your turn" first), 🎮 Play when you're together, a friend's
  profile, and a click on your Chess table (it's a nice shortcut, nobody needs one to play).
- **Pieces:** sun (who starts) and moon: different shapes, not only colors. On a phone the first tap shows where the piece
  lands and the second drops it, because a finger covers the column. On a computer, one click.
- **Fair:** one game at a time with each friend. Next game, the other one starts. No answer for 3 days: you can take the win.
- **Prize:** 40 gold for the first game you finish each day (7 moves or more), win or lose. Winning gives a trophy number only,
  so nobody loses on purpose for a friend.
- How it works: the server keeps the games and checks every move (supabase/12-four-in-a-row.sql). The live message only
  says "look again", so a fake one does nothing. The daily 40 gold is still paid in the browser, like the other prizes.
- Rules: RULES.fourRow. Code: four-in-a-row.js.
- Ideas for later: more pieces to choose (from sets or seasons), friends watching a game, a best of 3.

## First test with a friend (2026-12-18)
- **The challenge didn't show up** for a friend who was still in the tutorial and had no street: the games were only
  asked for once a minute, and "look again" only reaches someone in the same street or house. Now the Games tab, the
  Play window and a profile ask the server right away, and a failed load says so, with "Try again".
- **No more "Cancel".** "Give up" always ends the game and the friend wins, even before the first move. So there is
  only ever ONE game with each friend, until it really ends (13-games-ranking.sql).
- **Trophies only for real games:** wins in games of 7 moves or more. Else two friends could give up again and again.
- **Never the browser's own "Are you sure?" box** (it looks like a phone alarm). `askPlayer()` (ui-polish.js) asks in a
  cozy window of the game: stopping a trip early, giving up, removing a friend, moving street, the admin gift.
- **Ranking > With friends:** Four in a Row wins (the server counts them from the games: can't be faked) and Best cooks
  (the most dishes in one Cook Together game).
- **Edit layout's colors and styles, in tabs:** Wall, Floor, Window (in the yard: Walls, Roof, Door). Each tab is one card
  with titled parts (Color, Pattern, Type, Shape, Curtains, Material). Before, all rows looked the same and the colors were
  squeezed into thin lines on phones.
- **Appearance shows every style:** under the arrows, small pictures of YOU with each style of the part (the eyes only,
  the mouth only, the head for hair, the whole body for clothes). A tap wears it; a locked one is only tried on.
  All the style names are in Portuguese now.

## Metrics: what players do (built 2026-12-18)
The owner works with data: this is to decide with numbers (do they go on trips? work? play the mini-games?).
- metrics.js counts actions per player per day; every 3 minutes (and when the page is hidden) they go to the
  server, which ADDS them to that day's row (supabase/14-metrics.sql). Guests: kept until they sign in.
- Read: admin panel > 📊 Activity (big numbers + tables, today / 7 / 30 days), or supabase/metrics-queries.sql
  (8 ready queries: tidy table to export, daily players, player profile, mini-game play rate, everything ranked,
  tutorial funnel, coming back, trips).
- The names: `session`, `session:phone|computer|installed`, `minutes` (on screen), `start:<work|study|trip|craft|help|street>`
  (+ `:<trait>`), `hours:<kind>`, `done:<kind>`, `stopped:<kind>` (stopped early), `minigame:played|skipped`,
  `minigame:played:<game>`, `craft:<recipe>`, `speed:click|drink`, `buy:<shop|drink>`, `market:buy|sell`, `merchant:deal`,
  `app:<app>`, `phone:open`, `edit:<room|yard>`, `visit:player|neighbor`, `like`, `chat:<channel>`, `gift`, `repair`,
  `leaf:mine|neighbor`, `quest:deliver`, `daily:claim`, `collection:claim`, `pet:adopt`, `coop:game|robot`,
  `row:challenge|move`, `feedback`, `tutorial:<step>|done|skipped`, `install:open:<kind>|prompt|done`.
  Info with each day: level, house level, phone, installed, language, days since they started, tutorial done.
- Privacy: no email, names or messages; the first screen says what is counted. Only the owner can read it.
  A player can only add to their own counts, with limits (400 names, 20000 each a day).
- Ideas: a weekly summary in the admin panel; A/B tests (e.g. two work rewards) once there are more players.

## Install guide on the first screen (built 2026-12-18)
- "📲 Put it on your phone" under the name on the first screen (phones only, hidden when already installed).
- Steps with pictures of the buttons to find, for THEIR browser: iPhone Safari, iPhone Chrome/Edge/Firefox, Android
  (with its own Install button when the phone offers it), Samsung Internet, a link opened inside Instagram/Facebook/
  TikTok ("Open in browser" first), computer.
- The last step: open the new icon and make the account THERE (an iPhone icon has its own storage).

## Delete my account and phone pings (built 2026-12-18)
- Delete my account: a quiet link at the bottom of the ☁️ panel → what will be deleted, the password, "Delete
  forever" (red) next to "Keep my account" (orange), then one last "sure?". The server deletes the account and
  everything of it (15-account-push.sql); this device forgets the game too and starts again at the first screen.
- Phone pings (push notifications), only for things you WAIT for: your trip/work/study/crafting is done, your
  home's crate is full, your turn in Four in a Row. Each one can be turned off; one switch turns all off
  (Phone › Notifications, the card on top).
- Cozy rules: asked ONCE, when a long trip or job starts (never in the tutorial); planned only when you leave
  the game and taken back when you come back; never at night (22-8 local), at most 6 a day. iPhone: only with
  the game on the Home Screen (the card says so).
- How: sw.js shows them; push.js asks, plans and has the card; the server writes the texts and sends them every
  minute (supabase/functions/send-push, 16-push-timer.sql). Setup: PUSH-SETUP.md.
- Metrics: push:on, push:off, push:no, push:<kind>:on/off.

## Cozy pass: the game comes alive (built 2026-12-18)
- Why: the owner felt the game was "a bit still for a cozy game". Research on coziness (Project Horseshoe 2017
  group report, Kitfox Games, 80.lv, Inverse) says cozy = safety, abundance and SOFTNESS: gentle, slow sights
  and sounds; nothing fast, loud or demanding. So everything here is small, slow and only for the eyes.
- In your home (cozy-life.js): plants sway a tiny bit (each in its own time); candles, the fireplace and the
  fire pit have flickering flames, and glow warm at night; steam from a mug and a teapot; bubbles in the
  fishbowl; fairy lights twinkle; the window's clouds drift by (the window is drawn in 3 layers); on sunny
  mornings and days a sunbeam comes in through the window, with dust floating in it.
- Outside: small clouds drift high over the yards; butterflies on spring and summer days; fireflies on warm
  evenings and nights (not in winter, not in the rain).
- Sounds (sound.js): a soft snore when asleep in bed at night; a fireplace or fire pit crackles quietly.
  Already there before: rain, wind, birds by day, crickets and an owl at night, a wind chime in winter.
- Not moving on purpose: the bed (the owner's wish), furniture with posts (swing, hammock, hanging chair: the
  whole frame would swing), the rocking chair (an empty chair rocking by itself is spooky, not cozy).
- "Reduce motion" (the phone's accessibility setting) turns all of it off.

## The park, together (built 2026-12-18)
- Why: the owner wanted the park to be "a place you can meet and enjoy": things friends do TOGETHER, live,
  each seeing the other. Code: park-together.js (+ live.js, street.js), server: 17-park-together.sql.
- Live: when you stand in your street's park, friends there see you walk, sit and play (place "park:<street>").
  "{name} came to the park 🌳" when a friend arrives.
- 🪢 A swing for two: tap it, you sit on a free seat; both seats swing to the same clock on every screen.
- 🎠 A merry-go-round the street builds: 60 wood, 80 metal, 40 parts, 20 cloth in a pot on the server, and each
  player can give at most HALF of each material, so it always takes at least two friends. Built: tap to sit
  (4 seats), tap again to push; the spin is sent to everyone, so it turns the same on every screen.
- 🧺 A picnic blanket (4 spots) to sit together.
- 🐕 Your first dog or cat (else a bird) comes along, follows you, and plays with friends' pets.
- 💛 Being in the park with a friend for 20 seconds: a little heart, and once a day +2 Street hearts.
- Design note: the park's background stages (pond, garden, clock tower...) are still each player's own; the
  swing, the merry-go-round and the blanket are the same for everyone.
- Security: the pot and the half rule live on the server, but materials are still in the browser's save, so a
  cheater could only finish their own street's merry-go-round sooner (nothing to steal from others).

## Art pass: cozy pixel art (built 2026-12-18)
- Why: the owner felt the houses and some furniture looked "like a paint drawing" and shared a cozy
  pixel-art cottage as a reference. What makes that picture cozy is not more detail, it's 3 things:
  LIGHT AND SHADOW (a house sits on the ground, a roof throws a shadow on the wall), TEXTURE (no big
  flat colors) and LIVED-IN DETAILS (flowers, pots, warm lanterns, smoke from the chimney).
- The house (every level, yours and the neighbors'): roof shingles each with their own tone, a light
  top and dark bottom edge, a rare mossy one; the roof's shadow on the wall; walls a bit darker on the
  right and near the ground (purple-ish shadows, warmer than grey); a stone foundation; a shadow on
  the lawn; windows set into the wall (frame shadow, glass in bands, two shines, curtains with folds
  and tie-backs, a little plant on the sill; at night warm light, brighter in the middle); shutters
  with slats; bushes with flowers along the front (they change with the season, snow in winter);
  two clay pots by the steps; two iron lanterns by the door that glow at night; chimney smoke.
- The room: soft shadows under furniture on the floor; the bed got a patchwork quilt; the round
  carpet became a braided rag rug.
- Furniture redrawn: apple and cherry trees (leafy lobes lit from the upper left, fruit with a
  shine, blossoms), the pine (tiers with drooping tips), the kilim runner rug, the round wool rug,
  the fireplace (bricks, arch, keystone, soot, mantel, hearth), the wardrobe (grain, panels, brass).
- Motion (the owner's wishes): trees lean in the breeze from the ground up (the trunk stays), now
  and then a leaf drifts down (green, orange in fall, pink petals from a cherry in spring, none in
  winter); the rocking chair rocks while you sit in it (you rock with it) and slows down after you
  get up; in bed you breathe slowly (the bed itself stays still: a moving bed feels strange);
  a very soft breeze sound outside on calm dry days.
- Still simple, for a later pass: the kitchen chair (the rest was done in art pass 2 below).

## Art pass 2: sharper pixels (built 2026-12-18)
- Why: the owner said the phone apps and the character looked low quality when zoomed, and the eyes
  "change 1 pixel" when blinking. The cause: the art was drawn too small and then blown up, so each
  art pixel became a big block. The fix keeps the pixel look but doubles the detail.
- Scale2x: a classic pixel-art upscaler. Before a picture is shown, each pixel becomes 4 and diagonal
  edges get rounded corners instead of stairs. Used for the character (32x48 drawn, shown as 64x96)
  and the icons. After that, fine details are drawn at the bigger size: the eyes are now small round
  eyes with a shine, and a blink is a soft closed curve with a lash (it also lasts a bit longer).
- Icons: the bottom bar (pencil, house, bed, map) and every phone app were redrawn at 32x32 instead
  of 16x16, so they read clearly. The Porch app is called "Vizinhança" in Portuguese.
- Floors: wooden planks of different lengths and tones with grain and knots, rows getting taller
  toward you (perspective); stone floors are irregular rounded flagstones instead of a square grid.
- The window in the room: the clouds now drift by in about a minute instead of 4.
- The street: textured sidewalk slabs with grass in the cracks, a granite curb, asphalt with grain,
  a patch, worn lines and a drain instead of crosswalk stripes; two sparrows hop and peck on the
  sidewalk on dry days.
- Redrawn: the striped wallpaper (soft bands with leafy sprigs), the sofa (tufted, piped cushions,
  a knitted throw), the doghouse (planks, shingles, a dog peeking out, a bowl), the drum kit, the
  gazebo (shingles, lace trim, roses) and the statue (a reader with a book, moss on the pedestal).

## Pet art pass (built 2026-12-18)
- Why: pets matter a lot (many people play for the pets), and after the art passes they looked left
  behind. Worse, their random parts (coat pattern, eye style, eye color) were so small that two pets
  looked the same. The owner asked to make every random part easy to see.
- Pets are drawn at DOUBLE detail (the same size on screen): rounder bodies, light from above,
  a little fur texture, soft corners, a thin outline. Patterns got real shapes: wavy tabby stripes,
  round spots, big soft patches (calico, koi), little stars on legendary coats.
- Eyes: 6 clearly different shapes (round, big with two shines, sleepy with a lid, happy ^ arcs,
  sparkly with a star and a twinkle, wide open with white around). The eye color shows in the iris.
  Dark coats (a black cat) get a light ring around the eyes, so they don't disappear.
- Close-ups: the Meet screen and the Pets app show a zoomed EYES and COAT card (style, color,
  pattern, color swatches), so you can tell exactly how your pet is unique.
- The shelter (the odds screen): every coat with its chance, plus the eyes: all 6 styles as
  close-ups with their chance, and the 5 colors with theirs.
- Life: pets breathe while standing, blink now and then, wag their tail (or flap, or swish a fin);
  petting one makes it wag. At home a bit bigger (1.75x) with a soft shadow.
- Pets meeting: in the park (yours and your friends' pets, who were already visible to everyone
  there), two pets that run into each other stop, look at each other, wag, hop, and a heart pops up.
  At home, with 2 pets or more, now and then one walks over to another to say hi. Just for fun,
  no rewards (each screen runs its own pets, so it can't be counted fairly).

## Art pass 3: your street and the city (built 2026-12-18)
- Why: after the house and room got cozy, the owner felt the neighborhood ("it's your street!")
  and the city map didn't match the rest of the game any more.
- The neighborhood: the little houses got the big house's cozy ideas (the roof's shadow on the
  wall, a shady right side, curtains and flower boxes, bushes with flowers along the front, pots by
  the door, a soft ground shadow). Between the lots: a little tree and flowering bushes (they were
  green poles). A white picket fence along each row, soft mowing stripes on every lawn,
  wildflowers, two rows of round trees at the top, textured sidewalks, stone curbs, worn road
  lines and drains. Everything follows the season.
- Storm damage: no more painted water and holes on the houses (hard to read). A round bubble
  with the disaster's icon (flood or hurricane, redrawn sharp) floats over the damaged roof.
- The street's sign (name, houses, leader) moved over the second road: on some screens it hid a
  top-row name.
- The city: stone sidewalks around the blocks, lamp posts, a grainy road with worn lines, trees at
  the top. Empty plots are little parks (a meadow, a pond with reeds, a grove, a bench under a
  tree) with a small "+" sign, instead of bare fenced squares. Future neighborhoods are farm fields
  (crops, hay, a fence, a "SOON" sign). The neighborhood blocks got lit roofs, warm windows,
  chimneys, trees and fences.
- Small fixes in the same batch: the Craft icon is a hammer crossed over a saw (it looked like a
  mallet); "Vizinhançum" fixed (an already-Portuguese word was translated again: "ç" split the word
  and the last "a" became "um"); the activity card can be minimized to one line and made big
  again (remembered in this browser), and the stop button says what it does ("Stop", "Come back
  home") instead of a red ✖ that looked like "close"; made-up neighbors don't send friend requests
  once you live on a street with real players.

## Art pass 4: detailed maps and city buildings (built 2026-12-18)
- Why: the owner felt the street and city still looked "like a bad drawing in Paint" next to the
  cozy house: flat colors, no texture, no light.
- A shared map kit (sprites-map-kit.js): grass in soft light and dark patches with little blades
  (never one flat green), leafy trees made of clumps with ground shadows, pines, stone sidewalks
  with joints, curbs with a lit top and a dark face, grainy asphalt with tire tracks, cracks and
  a manhole, and tiny drawings for every yard decoration (they were colored blocks).
- Your street: the kit everywhere, shutters, a lit door window, porch lights, chimney bricks,
  flagstone paths, mailboxes with a red flag, pointed picket fences. The park strip: wild grass
  with a few bare patches, junk and a "park soon" sign; each park stage is drawn in detail.
- The city: every block is now drawn at DOUBLE detail (like the pets). The 16 buildings were
  redrawn: real bricks, boards and stones, framed windows with glass and sills, striped awnings,
  plazas, parking lots with cars, lamps, flags, trees and tiny people (a fountain at the City Hall,
  a fire truck peeking out, a school bus, an ambulance, pets playing at the Adoption Center, a
  taxi at the hotel, a patio with string lights at the restaurant...). Empty plots, farm fields
  (with a red barn) and neighborhood blocks got the same detail. Everything follows the season.
- How it works: a building is drawn on a see-through picture, gets its soft outline, then the
  lawn is painted UNDER it (p.under in pixel-art.js) with the buildings' shadows.
- The street's sign moved to the LEFT of the second road (on the right it covered the activity
  card's minimize arrow). On phones it hides while you're busy: the activity card and its
  "Help out" button need that space.
- The walk-in park was redrawn too: the yard's sky (weather, dawn, dusk, night with lit windows
  and glowing lamps), the backs of the street's houses behind a wooden fence and a flowering
  hedge, textured grass by season. The empty lot has wild grass, real junk (tires, crates, bags,
  planks, a stump, an old cart) and a "park soon" sign. Each stage: a notice board for the
  street's projects, a gravel path with benches and lamps, a sandy playground (slide, spring
  rider), a pond with a stone rim, lily pads, fish, a duck and a fountain, a fenced dog park
  (doghouse, jump bar, ball, bowl). The swing, picnic blanket (now with lemonade, an apple and a
  sandwich) and merry-go-round got wood grain, light and shadows. The finished clock tower moved
  to the end of the path (it stood on the swing), and the community garden has raised beds with
  lettuces, tomatoes and sunflowers.
- Also redrawn in the same branch:
  - The 6 trip scenes in the activity card are drawn at 2x detail (forest with a shed, scrapyard
    with a crane, pier with a lighthouse, park, farm with a barn and silo, thrift market with string
    lights). Bug fixed: since art pass 2 the character was drawn twice too big and cut off there.
  - The Adoption Center inside: paw wallpaper, wood floor, braided rug, a dog nook, a cat tree,
    an aquarium with a castle, vines for the parrots, a birdcage, a front desk, plants and toys.
  - Street projects on the map: iron lamps with a lantern (they glow at night), metal drain
    grates on the curb, round windbreak trees (with flowers when finished).
  - The little cars: real cars with windows, doors, lights and wheels (side view on the street,
    top view on the city's up/down roads, turned to face the way they drive).

## Launch polish (built 2026-12-18, a few hours before the friends arrive)
- (Changed 2026-12-20: nothing on the house button any more, see "Balance and farm life".)
- Marlo always works: the 🧳 on the house button stays while he's here, and tapping the 🧳 opens his
  deals from anywhere, even on a trip or at work. (On a phone the activity card covered Marlo in the
  yard, so clicking him "did nothing".) Tapping the rest of the house button still takes you home.
- The Levels page: tap the level bar (phone home screen, or Me › Profile) to see every level and
  what it opens. Done levels get a ✓, the next one glows (and the page opens on it), later ones wait.
  It's built from the rules (RULES.unlocks, house rooms, room styles and looks with a level), so a
  new unlock shows up there by itself. Why: a clear goal ("the 3rd pet is at level 11!") pulls players.
- Collection → Craft: tap a furniture or yard thing (even a "???") to see it in Craft: its picture,
  cost and what it needs (skill level, blueprint). It glows when you land there. A holiday item
  opens Quests › Events instead. Pets and finds keep their hint (nothing to craft).
- Alive icons: in the Collection and in Craft the pictures bob and sway a little, out of step with
  each other, and hop when you touch them. Silhouettes ("???") stay still. Off for "reduce motion".
- Portuguese in Me › Profile: Profession, Specialty, Health, Visits, Freelancer (Autônomo); no more
  "22 De Conforto" (the list capitalized every word).
- Launch fix (branch merchant-fix-alive): Marlo's picture was broken since art pass 2 (his body was
  drawn twice too big, a white box), so players tapped the visiting neighbor at the door instead.
  He's drawn at 2x now. On a phone, the dish / health chips hid behind the room buttons while busy:
  they now sit under them.
- Alive phone: you breathe in Me › Profile, pets breathe and hop in the Pets app, coins spin like a
  platformer coin (reward popup, rewards, and the top bar now and then), prizes pop in and bob,
  daily mission pictures bob, Claim! buttons breathe, NEW tags bob, faces on requests nod.
  Rule: things you can GET move; finished things rest. Off for "reduce motion".
- iPhone fixes (branch iphone-fixes): RELEASE VERSION. Every file in index.html ends in ?v=<version>
  and Me › Profile shows "Version ...". Phones (above all iPhones and home-screen apps) kept the OLD
  files after a release, so fixes "didn't work". On each release: find and replace the old ?v= in
  index.html with a new one. Marlo also opens on the finger lifting (Safari can drop the click), and
  his window ignores taps for its first 0.4 s (the same tap must not take a deal). The yellow sliver
  behind the room buttons was the chosen room's outline, cut off by the bar on phones: now a yellow
  bar inside the button.
- Visitor fix (branch visitor-fix, version 2026-12-18.4): a neighbor visiting your yard who had left
  your street (a real friend took the house) stood there and ignored every tap, and players took
  her for the merchant. Now: everyone standing in a yard has a name tag at their feet (Marlo's says
  "Marlo · Trade"), a visitor who moved away leaves on the next redraw, and a tap ALWAYS answers
  (the chat, or "👋 Carla waves at you!"). Rule: never draw someone who ignores a tap.
- Resource icons (branch resource-icons, version 2026-12-18.5): gold, hearts and all 20 materials
  redrawn at 32x32 in sprites-resources.js (same detail as the furniture since Scale2x). The
  mini-game canvas now draws at 2x (MG_K) so the icons stay sharp there too, and the rock in the
  catch game is brown (grey looked like the new metal icon).
- Community pass (branch community-pass, version 2026-12-18.6, needs supabase/18-street-names-scores.sql),
  from the friends' first feedback ("people should feel they work for something bigger"):
  - Street names: the host renames the street (Porch › My street). The name shows everywhere the old
    "Maple Street" did: map, city, chat lines, rankings. 3-24 letters/numbers/spaces/-/. (server checks).
  - Street scores, counted on the server: "Coziest street" = the AVERAGE home comfort of its people
    (so small streets can win) + 150 per finished park thing (the park weighs more); "Most helpful
    street" = ALL hearts its people earned. Shown on top of Porch › My street (two tiles, with your
    place), first in the Ranking app (🏘️ Streets) and as a medal on your street's sign in the city.
    The invite code is never sent in the rankings (anyone with a code can move in).
  - Everything about streets (make, join, invite, rename, manage) is in the Porch app, "My street" first;
    the ☁️ panel at the top keeps only the account and a button to the Porch app.
  - The bottom buttons sit on one wooden bar, like the top bar (computer and phone).
  - Fix: taps in the phone were lost when the open app redrew (every second) during the tap; the
    phone now waits until the finger lifts. Tapping "Lvl" at the top opens the Levels page directly.
  - Later ideas: a weekly street score (fresh each week), a "+2 for your street" line when you earn
    hearts, street banners/colors bought together.

## Welcome, neighbors (built 2026-12-18)
Branch welcome-neighbors, version 2026-12-18.7, needs supabase/19-helpers-street-visits.sql. From players' feedback.
- **Shorter tour:** 31 steps became 19 and the first trip takes 30 seconds. Each idea is taught ONCE: moving
  furniture only with Ana's first gift (the plant), crafting once (no yoga mat). Removed: the Messages lesson,
  accepting her request, the Appearance and Visit hints, the comfort and Furniture tab stops (one sentence at
  the crate now), the cooking tip. Her friend request and welcome message arrive when the tour ends. Her later
  tips are shorter too. The tour still ends at level 4, with a pet. (Older notes below "Tutorial" describe
  the long version.) A save stopped on a removed step continues at the next one.
- **Guests know before they enter:** "Play as a guest" first opens a card: no online multiplayer, saved on this
  device only, with "Create a free account" as the big button.
- **Guests can leave any time:** a door button at the top right (in the menu on phones), also during the tour.
  Back on the first screen, "Continue, skip Ana's tour" appears, next to the "no online multiplayer" note.
- **Friends as specialists:** a job from "Find a helper" reaches your friends (any street) and street neighbors:
  a toast, Porch › Needs, Quests › Neighbors, the Friends app, and a sign in the asker's yard and house. The friend
  goes to their room and builds it there; if both are home, the work is 20% faster. They get the tip, XP and
  hearts, and the furniture is signed with their name. If a friend could do it, they get 6 game hours before a
  made-up neighbor takes it. Leaving early gives no tip: the job is open again. Rules: RULES.hiring.
- **Emotes are one small button** that opens the emotes (and Play); it closes by itself after 6 seconds.
- **Using a friend's furniture:** on a house tour, friends and street neighbors can sit, sleep, play the piano...
  Only the animation: nothing is gained and nothing in the owner's house changes.
- **Visits between streets:** "you are not my neighbor but you are welcome here". A friend from another street can
  see yours (map, yards from outside, the park) and play in the park with everyone, live. From Porch › My street,
  the Friends app or their yard; "Invite to ours" sends an invitation. Guests can't give to projects. A stranger's
  house stays closed inside, but you can add them as a friend from their yard.
- Security: the server gives a job to one person, only a friend or neighbor, and hands it over once. Guests never
  get the street's invite code (it lets you move in): the park has its own id. Honest limit: skill levels live in
  the player's save, so an edited game could claim a level. The server rules for levels come later.
- Later ideas: a small party in the park (a guest list and a time), a guest book in the park.

## Purpose: why am I here? (built 2026-12-18)
Branch first-day-purpose, version 2026-12-18.9, no SQL. Players: "people don't understand their purpose".
- **The story:** the street used to be full of life, people moved away, the porch lights went out one by one.
  You move in, your light goes on, and together the neighbors bring the street back to life.
- **The answer to "what do I do here?": your home feeds you, and you feed the street.**
- **How did I get here? The arrival:** after Play, a new player sees a 6-second scene (the owner's idea): a dark
  street, Ana already waiting at your door, a car, you carry your suitcase to her, the porch light turns on, you
  wave and go in together. She stands in your room until you first go out. (The first cut was 11 s with Ana
  walking over: the owner found it too long.)
  Drawn by the game (no video file), with a Skip button, only before you tell Ana your name. Code: arrival.js.
- **Why build furniture? You SEE it:** a new piece shows what it gives where you put it ("+0.5 gold / hour",
  "+3 comfort"), every time, not only in the tour. Ana's first gift to place is the easel (it earns gold), not the plant.
  My Home lists who makes what, under the crate.
- **What's next? The Next button:** at home with nothing going on, your next goal (Quests > Goals) sits at the bottom
  of the screen, gold when a reward waits. It goes away when all the first goals are done. Code: purpose.js.
- The tour still has 19 steps. Its goodbye says what it's all for.
- **Next steps agreed with the owner (2026-12-18):**
  1. SHARED street projects: today each player has their own park (only the merry-go-round is shared). One street,
     one park. When a street becomes shared, the most advanced neighbor's progress counts: nobody loses anything.
  2. A WEEKLY street goal, which is the current project's next step (one purpose, not two lists): give materials,
     build as a specialist or help neighbors; sized to how many people are active; everyone who helped gets the
     prize (a street decoration + gold); missing a week costs nothing, nobody is shown as "didn't help". When
     the first goals are done, the Next button shows this. (Changed the same day: it lives in Quests > Weekly only.)
  Then: measure (metrics-queries.sql), simplify what nobody uses, server rules, open to more people.

## Shared street projects (built 2026-12-18)
Branch shared-street, version 2026-12-18.10, supabase/20-shared-street.sql. Step 1 of "Purpose: why am I here?".
- **One street, one park.** On a street with a code, the server keeps the projects: one pot, one builder at a time,
  one vote, and everyone sees the same park, lamps, garden... Guests and players alone keep the old version.
- **Nobody loses anything:** the most advanced neighbor's progress counts. Each player brings what they built alone ONCE
  (so nobody finishes streets by moving around); what they had given to a half-full stage goes back to their bag.
- **Friends take the place of made-up neighbors:** those give 60% alone, 10% less for every real neighbor (npcShareLess).
- **Everyone who helped gets the thank-you** (gold, hearts), also if they were away. The plaque shows real people only.
- **The vote** counts real votes only. Everybody voted? No need to wait for the 12 hours.
- Moving out: you keep a copy of what the street built, and go on alone from there.
- No internet: you see the last copy, and can't give until the street answers.
- Still one per player: the holiday project (Winter lights). Could become shared later.
- Honest limit: materials and levels live in the browser, so a cheater could finish their OWN street sooner.
- Code: shared-street.js (copies the server's answer into state.street, so street.js draws it as always).

## The weekly mission, together (built 2026-12-18, redone the same day)
Quests > Weekly. Versions .11 to .13, supabase/21-weekly-goal.sql, then supabase/22-weekly-together.sql.
- **The owner's idea of it:** a little bigger quest, done with the neighbors, that never frustrates. Reachable; do more if
  you want; reward the effort, not the result; it must be fun to look at.
- **The mission:** "Donate 120 materials" to the street's project. 30 for each person who helped last week (30 to 240).
- **What counts:** a material 1, helping a neighbor 5 (3 times a day, also goes in the pot), building a stage 20.
- **Your gifts come from YOUR effort**, whatever the neighbors do: 50 gold at 10, 100 gold at 20, the week's decoration at
  30 (wishing well, flower cart, street flag, good neighbors sign take turns). Then 40 gold every 20 more, 5 times.
- **The street gets there:** flags over the street and 150 gold for everyone who helped. It can go past the number.
- **Not reached?** You keep your gifts, the materials stay in the project, and a quiet week makes the next number smaller.
- We show who helped, never how much, never who didn't. Only you see your own part.
- Every project done? "Help your neighbors N times".
- **What was wrong before:** "finish 4 stages" was 0/4 all week (a stage needs 180-250 materials and a specialist), all or
  nothing. And it sat on the play screen. RULE: nothing that lasts for days stays on the screen.
- The Next button (first goals) now says hello for 8 seconds when there's something new, then goes away.
- Honest limit: materials and good deeds come from the browser; the server counts, limits, and gives each gift once.
- Code: weekly-goal.js, sprites-weekly.js, numbers in RULES.weekly (also in the SQL file).

## Always together, and the coziest house (2026-12-19)

The owner's feedback after playing with a friend. Version 2026-12-19.1, needs `supabase/23-same-place.sql`.

- **Same place = we see each other, always** (live.js, online.js). Why it failed: coming back to a house right after leaving
  got the closing channel; any network hiccup meant "wait 5 minutes"; a channel closed by the server never came back; an old
  message could put someone back where they were; and a neighbor and a friend from another street were in different channels.
  Now: everyone in a house joins THAT house's channel (SQL 23), each place carries the time we got there (the newest wins), we
  check that our place arrived (if not: say it again, then reconnect), and friends are drawn as soon as they arrive.
- **The street map shows who is out** (street-people.js): friends online are little people where they are; tap = go there.
  A house tour starts in the room where your friend is.
- **One builder in the park**: whoever builds keeps building on every screen, with company or not.
- **The house plan** (house-plan.js) replaces the bar of room buttons: the house button opens your house cut open like a
  doll's house, with every room, who is in it, and the one being built. On a tour: their house and the way out.
- **Less on the screen**: on a phone the timer is one line in the bottom left corner and the emotes are in the bottom right one;
  the park's and the visits' signs fold into a small tab.
- **Houses** (house-look-parts.js): levels 2 to 5 redrawn, in the yard and on the map. Gables, flower boxes, an awning, climbing
  roses, dormers, a real porch; the Mansion has a round tower with the library, a balcony, a garden and path lanterns.

## Quests in order, safer sign-up (2026-12-19)

Feedback from the owner and a friend ("I finished something and had to scroll to collect"). Version 2026-12-19.2, no SQL.

- **One rule for the Quests app** (Goals, Board, Events): 1. what waits for you (claim, deliver, daily gift) is always on top,
  in green or under "Ready for you"; 2. what's in progress; 3. locked or not posted yet. Claimed things leave the list;
  "all done for today" is one quiet line at the bottom. New things in Quests must follow it.
- **The app opens where something waits**, and the Board tab has its own red number.
- **Create account** is its own form: email, password, confirm password (title.js, online.js: `accountFields`). A typo keeps
  what you typed. Coming from a friend's link opens it directly.
- **Portuguese**: "30 sec" made whole sentences stay in English; "X crafted!" had no translation ("Você criou: X!").

## The back garden (built 2026-12-19)
The little farm behind your house (the owner's idea). Opens at level 7: through the white gate in the yard, or the button on the
house plan. Version 2026-12-19.3, SQL: `24-back-garden.sql` (without it everything works except watering for real friends).

- **Files:** garden.js (the rules in action), garden-scene.js (walking, tapping), garden-life.js (animals, drawing),
  garden-friends.js (other people's gardens), sprites-garden.js (the art). Numbers: `RULES.garden` in game-rules.js.
- **Beds:** 6 at the start, 12 at most. Carrots, wheat, strawberries, sunflowers, pumpkins. The same crop in more beds grows 5% faster
  for each, up to 25%; a mix is just normal, never slower.
- **Water:** once for each planting, 30% less time left. Rain (also while the game is closed) waters everything. Forgot? It still grows.
- **Animals:** hens (from the start), ducks, a pig, a cow. Feed them, come back for eggs, milk or fertilizer (half the time left).
  They are apart from pets. Two apple trees give fruit once a day.
- **Friends:** visit a friend's garden and water: 15% less time for them, a heart for you. The server checks it: 3 beds in one
  garden, 12 a day. Made-up neighbors have their own gardens too, all different, and one may water yours once a day.
- **The harvest is for:** 5 new dishes (grow faster, more gold from work, shorter trips, stronger clicks, a soup that cures),
  the Market (fixed, fair prices: one bed never beats a trip), board requests, asking friends, 2 daily missions.
- **Cozy rules, don't break them:** nothing dies, nobody steals, no sick animals, a ready bed waits forever, nothing permanent
  on the screen. The scarecrow explains it all. Your house there looks like YOUR house; the sky follows the game's clock and weather.
- **Performance:** one canvas, 760 x 400: the yard plus a little, scrolling only to the right.
- **Security:** what grows is in the player's own save (like gold), so an edited game could invent a bed. A friend watering it only
  ever gets a few hearts, inside the server's limits.
- **Later, if players like it:** a phone ping when it's ready. Decorations and swapping crops: see "Market and skills".

## One new thing at a time (built 2026-12-19)
A friend said: "too many screens I don't understand". Ana's tour ends at level 4, so kitchen, yard, market, pets, events and
collection all opened in the first minutes. Version 2026-12-19.4, no SQL.

- **A level earns a thing, then it waits in line.** Things open one by one, with a small toast (a tap takes you there), a NEW tag
  and Ana's tip. The next one comes when you looked at the last one AND 10 real minutes went by; never looked at it? After 10 minutes (3 minutes
  if you looked at it). It was an hour and 10 minutes until 2026-12-23.
- **Street and City don't wait** (2026-12-23, two friends missed them): friends find each other there.
- **The promise (2026-12-23):** from level 5 on, nothing opens later than 1 level after its own (`maxLevelsLate`), even while Ana talks.
- **No waiting for Quests, Study and Pets** (`atOnce`): Ana's first day needs them. Then: kitchen, yard, market, events, collection...
- **The order** is the order of RULES.unlocks; the pace is RULES.unlockPace. Code: unlocks.js (openNextInLine, readyForNext).
- **Players from before keep everything.** Saved: `state.lastUnlock`. The minutes also count while the game is closed, so coming
  back often brings something new.
- The level popup, the level bar and locked buttons say "in a little while"; the Levels page says "Opens soon".
- **Metrics:** `unlock:<thing>` and `tried:<thing>`; a ready query is at the end of metrics-queries.sql.
- Rule for later: a new feature goes in RULES.unlocks and waits in line like the others. Never open two on purpose.

## Market and skills (built 2026-12-19)
Crops were only good for selling, two skills did nothing, and elections made no sense with a few friends. Version 2026-12-19.5, no SQL.

- **Commerce** (the old Trading) has a job: each level sells for 5% more and buys for 2% less at the Market.
  Negotiation became part of it: its XP moved there, so nobody lost anything (`mergeNegotiation` in market.js).
- **Small lots:** 1, 5, 10 or 50 at a time. Buying rounds up and selling rounds down, and a test checks every item, amount and
  level: buying to sell again never makes gold.
- **The harvest has a full price until 120 gold a day** (counted before Commerce), then half price until tomorrow (4:00).
  Why: 12 busy beds made more gold than working. Only garden goods; wood, fish etc. never change. Numbers: `RULES.market`.
- **Elections rest** (`RULES.elections.open: false`). The code stays. Someone elected keeps the role until the mandate ends,
  then gets a thank-you. No tab, no mayor or leader names, no chat about it. Leadership is hidden, its XP is kept.
- The 2nd pet slot moved to level 8, so level 7 is only the garden. Who had it keeps it.

**Next steps agreed (one branch each; talk about each one before building it):**
1. ~~Skills, Market limit, small lots~~ (this one).
2. ~~Two dishes at once, and furniture made from crops~~ (built 2026-12-19, see Food and Farmhouse furniture). Farm decorations stay
   a picture for now (little space).
3. ~~A favorite crop for each player and a farm stand~~ (built 2026-12-20, see "Farm stand and favorite crop").
4. ~~Careers and votes for the next building~~ (built 2026-12-21, see "One city, built together" and "Careers").

After these four, nothing else is agreed: talk first.

Not now: garden phone pings, weekly rankings with prizes (too few neighbors), a mayor.

## Farmhouse furniture (built 2026-12-19)
The owner's idea: the farm has little space and its decorations would be finished in a week, so crops become **furniture for the
house**, which has much more room. Version 2026-12-19.7, no SQL.

- **20 pieces made only with the harvest** (no gold, no wood), in two Craft sections that show once the back garden is open:
  Farmhouse (sofa, table, bed, lamps, shelf, hen...) and Harvest decor (wreath, garland, mirror, rugs, baskets...).
- **Urban farming** levels 1 to 5 open them and make them faster, never cheaper. Never sold in the Market, never asked for on the
  "Help wanted" board. `harvest: true` in RULES.crafting.recipes.
- **Cost:** all 20 = about 1,770 crops, plus apples, eggs and milk: about 25 days with 6 beds twice a day, 8 days with 12 beds
  three times a day, saving everything. Furniture ends one day: food is the use that never ends (two dishes at once, see Food).
- **6 sets:** Harvest feast, Farmhouse bedroom, Sunny corner, Pumpkin evening, Happy hens, Country pantry.
- **They live:** a chick pops out of the egg basket, a mouse looks over the hay sofa, the hen blinks and sends a heart, a ladybug walks
  on the strawberry rug, bees visit the sunflowers, the pie steams, the pumpkin lamp flickers. None of it with "reduce motion".
- Files: sprites-furniture-farm.js (art at double detail, `fine: 2`), cozy-life.js (FARM_GUESTS), style.css (farm-...).
- **The farm's own decorations** (sunflower arch, lanterns, stand, cart...) are only a picture: the owner saw it and it's ok to leave it there for now.

## Farm stand and favorite crop (built 2026-12-20)
(Since 2027-01-01 the crates are in the Market for everybody: see "Friends' feedback 5".)
A reason to visit each other's gardens. Version 2026-12-20.1, SQL: `25-farm-stand.sql` (without it, only made-up neighbors swap).

- Opens at level 8, waits in line like everything new. The stand is by the apple trees in the back garden; Ana explains it once.
- **Favorite crop:** the player chooses one of the 5 crops: 8 from each bed instead of 6. It can change once a week. The list shows
  who on the street loves which crop, so people pick different ones.
- **The stand:** 3 crates. You pick what you give and what you want (the 5 crops, apples, eggs, milk; no fertilizer, never gold) and
  a size. The game sets the amounts: a small crate of anything is worth about 18 gold (`RULES.stand.crate`), so every deal is fair.
- **Who swaps:** friends and everyone on your street. 5 swaps a day. The crops you get wait at the stand until you collect them.
- **Few real players today:** made-up neighbors have a stand too (2 new crates a day), and one takes a crate nobody wanted for
  6 to 20 hours. Friends always have the first hours.
- **Security:** the server writes one line for each crate, so it can't be swapped twice, or swapped and taken back. The deal must be
  exactly the one on the owner's stand. Honest limit: crops are in the player's own save, so an edited game could invent some;
  the fair price and 5 a day keep it small.
- Files: farm-stand.js (rules, window, drawing), garden-friends.js (snapshot), RULES.stand and RULES.garden.favorite.

## Bots say they are bots (built 2026-12-20)
- Made-up players have **(bot)** after their name in friend requests, the friends list, messages, search, profiles, the Neighbors tab
  and the farm stand (`botName`, `botTag` in friends.js). A real person never has it.
- **Far fewer friend requests from them:** only neighbors from your street, one at a time, at most one every 48 hours (it was every
  15 minutes, from anyone), and never again after you decline. None at all on a street with real players, as before.
- Old requests from strangers disappear by themselves.

## One city, built together (built 2026-12-21)
There aren't 100 players yet, so everyone is close: **all streets are in one city, Maple Bay**. Version 2026-12-21.1,
SQL: `26-city-careers.sql` (run it again if 10 or 19 is ever run again).

- **10 places for streets.** A new street takes the first free one; an empty street gives its place back. The 11th hears "The city is
  full" and is told to ask a friend for their street's code. Made-up streets only fill free places.
- **Visit any street:** tap it on the city map. A 💛 marks the streets where you have a friend. You see the street, the houses from
  outside and the park, and you can play in the park with the people there. Rooms, About me and gardens stay for friends, invite
  codes are never sent, and someone the host removed can't come in.
- (The days of the vote and the pot changed on 2026-12-24: see "The city's week" in "Friends' feedback 3".)
- **The vote:** 3 buildings to choose from, 24 hours, one vote each (you can change it). First vote: Hospital, High School, Restaurant.
  The vote for the next one is open while the builders work, so there's always something to do.
- **One pot for everyone:** materials and gold, +5, +20 or +100 at a time, never more than it needs. Bots fill up to 60% of it
  over 3 days (less when more real players give), so two friends can finish one too.
- **Progressive:** the 1st building costs 200 gold and 200 materials, the 2nd 350, up to 6,000 for the 12th. Builders take 3 days for
  the 1st, then 5, 5, 6, 6, and 7.
- **Thank-you when it opens:** 30% of what you gave back in gold, and up to 15 hearts.
- **12 buildings, each with a reason:** five open a career (below). Pharmacy: medicine half price. Grocery: +40 gold a day of harvest at
  full price. College: +10% study XP. Bank: the crate holds 4 more hours. Supermarket: materials 5% cheaper. Mall: furniture 15%
  cheaper. Hotel: work pays 5% more. Police station and prison were removed: nothing cozy to do there.
- What people gave to the old city storage came back to their bags, once.
- **Security:** the server counts votes, gifts, dates and places, and builds by itself. Honest limit: materials live in the player's own
  save, so an edited game could give things it doesn't have; the pot never takes more than it needs, and only the city wins.
- Files: city.js, city-map.js, street-visit.js, `RULES.cityProject` (the same numbers are in the SQL: change both).

## Friends' feedback 5 (built 2027-01-01)
Five wishes from friends who play. The numbers are in game-rules.js.
1. **Pets**: after you put a pet up for adoption, the next one at that same price costs 25% less (5000 -> 3750).
   Once for each price, and it doesn't add up: give up again, 25% again (`RULES.pets.againLess`, `petLuck.again`).
   Measure: `pet:release` and `pet:adopt` before and after.
2. **Marlo**: every deal gives at least 25% more worth than you give (`RULES.merchant.dealBonus`), his window shows both
   worths, and he only asks for things you have. Before: selling paid less than the Market's buy price, a special
   cost 3 times its worth and a rare one 2 times.
3. **Careers pay by level**, each its own way (`RULES.careers.jobs.*.pay`), up to level 10. Before: 20% to 50% for all.

   | Career | Level 3 | 5 | 7 | 10 | Why |
   |---|---|---|---|---|---|
   | Doctor | +36% | +60% | +84% | +120% | its benefit (cheap medicine) is rarely used |
   | Scientist | +34% | +56% | +78% | +111% | the last building of the five |
   | Firefighter | +33% | +55% | +77% | +110% | its benefit only helps after storms |
   | Chef | +30% | +50% | +70% | +100% | and +3% for each Cooking level (+30% at 10) |
   | Teacher | +30% | +50% | +70% | +100% | the strongest benefit: 15% more XP all day |

4. **The Restaurant** existed already, third on the vote list. Now it's first, so it wins a tie. Players still vote.
5. **Swaps in the Market**: the open farm-stand crates of the whole city, with the owner's name. Your own crates too. Each crate
   can be filled again 12 hours after you filled it (taking it back gives the turn back). 5 swaps a day, like before.
   Server: `supabase/29-market-and-restaurant.sql`. Without it, the tab shows friends, street and bots.

## Careers (built 2026-12-21)
- The computer has a **Career** tab (from level 8, waits in line). A city building opens a career for everyone; study it to
  **level 3** and you can work as it. Crafting and gathering skills stay normal skills.
- **The pay** was the same for all (+20% at level 3, +50% at most). Since 2027-01-01 each career has its own, see "Friends' feedback 5". Working also teaches it (15 XP an hour).
- **One at a time,** and you can change once a week. What you studied stays.
- **Each one has a small benefit:** Doctor (Hospital): medicine half price. Teacher (High School): +15% XP from trips and crafting.
  Chef (Restaurant): dishes need 25% fewer ingredients. Firefighter (Fire Department): storm repairs are free, at home and for
  neighbors. Scientist (Research Center): +25% study XP.
- **Once a day, help someone** on your street: +30 gold and +3 hearts for you. A real player gets a gift: the doctor cures, the teacher
  gives 60 XP, the chef brings pancakes, the firefighter repairs the house, the scientist brings parts. The server allows one a day.
- Idea for later: more careers, and different pay for each one.
- Files: careers.js, `RULES.careers`.

## Balance and farm life (built 2026-12-20)
The owner: "in 3 days we can almost buy anything with gold". Version 2026-12-21.2, no SQL.
- **Why it was too easy:** the first balance was made before daily missions, weekly gifts and the garden. A regular player earned
  about 850 gold a day, a third of it from the quest board, and the whole garden cost about 850.
- **The garden has slow steps now,** paid with gold AND harvest, so saved gold alone can't buy it all. A regular player
  (about 780 a day, half of it for the garden) gets there around these days after it opens:

  | New patch | Cost | Day | Animal | Cost | Day |
  |---|---|---|---|---|---|
  | 1st | 60 gold | same day | Hens | free | there from the start |
  | 2nd | 500 gold, 30 carrots | 2 | Ducks | 90 gold | same day |
  | 3rd | 800 gold, 40 wheat | 5 | Pig | 600 gold, 40 carrots | 3 |
  | 4th | 1,400 gold, 50 strawberries | 9 | Cow | 1,800 gold, 80 wheat | 12 |
  | 5th | 2,000 gold, 60 sunflowers | 16 | | | |
  | 6th | 2,800 gold, 70 pumpkins | 22 | | | |
- **Everywhere else:** board gold about 25% less, Market furniture 4x (was 3x), pets from the 2nd, the Living room, the Kitchen
  and the bigger crates cost more. What a player already has stays theirs.
- These days are an estimate (a small simulation with three kinds of players), not real data: check them with the metrics.
- **Marlo:** his 🧳 left the house button (players hit it when going home). When he comes: a notification and one small
  message you can tap. While he waits: a button at the top of the Market app, a 🧳 on "Yard" in the house plan, and himself in the yard.
- **Iris leaves last** when friends fill a street (Ana never leaves): her finished house shows what a home can become.
- **Old furniture redrawn** at double detail: about 50 plain pieces of the room and the yard (sprites-fine.js), and the icons
  of carrots, wheat and sunflowers. Same sizes, same colors to choose.
- **Furniture moves in the apps too** (cozy-life.js `livingThumb`): My Home, Craft, Market, Collection. What you don't have rests.
  The farm pieces that stood still got something small (a worm in an apple, a chick on the rug...). The beds stay still in the room.
- **Animal voices,** made by code like all sounds. One animal calls now and then, softer if far, never at night. The ones that are
  hungry or have a gift call first, so the sound tells you who needs you. They also answer when you touch, feed or collect.
- **The scarecrow waves** now and then, because tapping him explains the garden. After you asked him once, only about once a minute.

## Friends' feedback (built 2026-12-23)
Fourteen things from friends who play. Version 2026-12-23.1, no SQL.
- **Craft and Market cards** say first what a piece MAKES every hour, or that it makes nothing. Then its comfort, then each set with
  its bonus. In My Home > Sets, a tap on a piece opens it in Craft.
- **Street app and city button missing at level 9:** the "one new thing at a time" line was too slow for a fast player, and it stood
  still while Ana talked. Now both open with their level, the others wait
  3 to 10 minutes, and nothing opens later than 1 level after its own.
- **The farm that disappeared:** a garden never closes again. Loading a save opens it (an older game on another device could save without
  it), a friend's garden we already saw stays, and the gate appears by itself. Also: one broken step in the game loop no longer stops
  the others (main.js `safely`).
- **Sort the harvest:** 4 or 5 in one go leave a glowing tile where you put the last one. Move it and it explodes (3x3, or 5x5 for 5).
  Tiles slide, fall and breathe. One point = 7 tiles (was 6): a simulation gives 70 tiles to a casual player (64 before), 104 to a careful one.
- **Catch it!:** the thing to avoid is a black bomb in a red ring, shown above the picture before you start.
- **Pets:** a coat's comfort is 5 / 10 / 20 / 40 by rarity. 100 for a legendary was the first idea: 5 of them would give +250% production,
  so nothing else at home would matter. 5 legendary pets now give +100%. The Pets app always has a button to the Adoption Center.
  The wish went away (everybody would wish for the legendary one).
- **Blueprints:** +2% chance for every level of the place's skill. The chance is on every trip button.
- **Trips:** "Level bonus, risks and blueprints" sits right under your level, above the pets.
- **Small furniture** hops onto the table it's dropped on, moves with the table, and pieces stuck behind a desk come out by themselves.
- **"Stop?" questions** have buttons that say what they do ("Continue the trip" / "End the trip"); the one that ends something is red.
- **Made-up friend requests:** about one every 5 days, only from neighbors on your street, none when a real friend lives there.
- **Marlo** comes more often: 10% each hour (was 6%).
- **"With friends"** leaves the Board when today's missions are done.
- To measure: `minigame:played:match` before and after, `unlock:street` by day, `pet:adopt` against `pet:release`
  (many releases = players adopt and give back until they get a rare one).

## Friends' feedback 2: be yourself, one shared street, all in Portuguese (built 2026-12-23)

- **Clothes and faces redrawn** (64 × 96, sprites-character.js, sprites-hair.js, sprites-clothes.js): every piece has its
  own shape, not just another color. New: shoes, things on the back (wings, cape, backpack), eye colors, 19 hairstyles.
- **Outfits**: 21 whole sets in one tap (goth, punk, fairy tale, sporty, royal...). Rule: goth AND fairy tale always have
  free pieces. The showy part is locked and is something to play for. You can see it and what it needs.
- **The 9 street neighbors have designed looks** that fit their job and personality. The rest of the city stays random.
- **House styles**: dark (Dark mansion, Gothic arches, Black lace...) and fairy tale (Storybook, Clouds, Hearts...).
- **Edit mode**: the colors are at the bottom, so you see the wall while you change it.
- **One neighborhood for everybody** (supabase/27-same-street.sql): each house has a fixed place, the bots are the same
  for all, and a visitor sees the street's REAL park. (The bug: a park with no data was drawn as finished.)
- **Local chat is real**: everybody in the same yard, house or park reads it, also visitors from other streets. The chat
  is always above the emoji bar.
- **Tutorial**: clothes right after your name; Ana closes open windows before she points, and a new tip waits while you
  are busy; her leaves count is the goal's (3); one tap changes the kind of pet in the adoption window.
- **Portuguese**: about 200 missing texts added, and two engine bugs fixed (a plural "{0}" took the rest of the sentence;
  names in small letters stopped a sentence). `i18n-scan.js` (tests folder) lists texts with no translation.
- **Portuguese, reviewed by playing it**: about 200 phrases that were English, wrong or strange got fixed (requests, gifts,
  storms, trip stories, collection). Words with a new meaning: Villa = Palacete, Woodworking = Corte de madeira (Carpentry stays
  Marcenaria), guest = visitante, crate = caixote, trip = viagem. No "um(a)/o(a)": sentences are written so no gender is needed.
  **Ana and the neighbors understand Portuguese messages** (`pt:` words in ana-chat.js). Decimals use a comma, and only the
  first letter of a name is big.
- To measure: how many players change their look in the "dressUp" step, and which locked outfits they wear later.

## Friends' feedback 3: a fair basket, the city's week, timers (built 2026-12-24)
Six things from the players (15 now). Version 2026-12-24.1, SQL: `28-city-week.sql` (after 27; again if 26 or 27 is ever run again).

- **Catch it!:** before, about 1 round in 3 dropped fewer than the 20 good things a perfect needs. Now every round has exactly 28 good
  things and 14 bombs, all of them reach the ground in time, and 20 is a perfect: you can miss 8. Some fall slowly and some fast
  (0.6x to 1.7x). Simulated players: a normal finger gets a perfect in 98% of rounds, a beginner in 78%, the keyboard in 57%.
- **The city's week** (Brazil's clock): Monday to Friday everybody gives, Saturday and Sunday everybody votes, on Monday the winner starts.
  - **Not finished by Friday night?** Everything given, also by the bots, goes to the city's **vault**, which pays for the next
    winner. The same building can win again. Points aren't lost either: they count for the next building that opens.
  - **Full before that?** The builders start at once and finish by Monday at the latest. Gifts go to the vault while they work.
  - No gifts at the weekend: it's for voting. Nobody voted? The first vote on Monday decides.
- **Garden:** each growing patch has a small sign with the time left and a bar, also in friends' gardens.
- **A helper at work** (hired specialist or a friend): hammers again, with the time left under them. Everybody visiting the house sees
  them too, and the new piece appears when it's done (builders.js; the job travels in the profile).
- **Hats:** a hat now hides the hair under it. Checked: 19 hairstyles x 8 hats x 3 directions.
- To measure: buildings finished by Friday against sent to the vault, how many players vote at the weekend, and the share of perfect
  baskets (if almost everybody gets one, more bombs).

## Friends' feedback 4: the game first, a true bar, 30 pieces a room (built 2026-12-28)
Version 2026-12-28.1, no SQL.

- **The progress bar** compares the time left with the FULL time: 12 hours with 6 left = 50%, whether you waited or clicked.
  Stopping early still pays only the time you really waited (else 80% of clicks + Stop would pay 80% at once, forever). The stop
  question says so.
- **Food doesn't stack:** one dish at a time (see Food). Had two? The one that lasts longest stays, the other goes back to your dishes.
- **The mini-game opens first** for every activity (crafting, work, study, helping, building, trips), with "Not now". Its first page never
  holds the timer back. The phone pings question waits until the game is closed.
- **The mini-game button** wiggles for one minute, then rests.
- **"Owned"** in Craft counts every room and the storage. (Comfort, sets and production always counted the whole house.)
- **30 pieces a room** (it was 100): 106 kinds, so one of each needs 4 of the 7 rooms; a normal mix covers about 40% of the floor.
  What doesn't fit goes to the storage, the pieces the home needs least first, and a window tells you.
  Also fixed: a piece that was finished while you stood in a full room was LOST. Now it goes to another room, or to the storage.
- **Turning the phone:** when it's done turning, everything is reset (held fingers, keyboard space, page position, zoom). The bug
  didn't happen in our phone emulators: two possible causes were found in the code and fixed, but it needs a try on a real phone.
- To measure: "minigame:played" against "minigame:skipped" before and after this version (should go up).

## The phone layout always comes back, 40 pieces a room (built 2026-12-29)
Version 2026-12-29.1, no SQL.

- **Urgent bug:** on an iPhone, opened from the home screen icon, the upright game showed the COMPUTER's layout: nobody could play.
  The game waited for the browser to say "the screen changed", and the fix of 2026-12-28 skipped phones that had already lost
  their layout. Now (mobile.js, screenMode) a small touch screen is always a phone, and the layout is checked on every turn
  AND every second, so a wrong one repairs itself.
- **The last piece you touch in Edit layout comes to the front** (room.js pieceDepths, each piece saves `front`), in the room and in the
  yard. Only over the pieces it overlaps, so the character still walks behind and in front of things. Rugs stay on the floor, wall
  things on the wall, and what stands on a table comes along with it. Pieces nobody touched look the same as before. Visitors see it too.
  A touch grabs the piece you SEE under the finger, not the see-through corner of the one in front.
- **40 pieces a room** (it was 30 for a day). Pieces already moved to the storage stay there until the player places them again.

## The game always starts (built 2026-12-29)
Version 2026-12-29.2, no SQL.

- **What really happened on the owner's iPhone:** not the turning. One startup step (between blueprints and the home's comfort) had an
  error, and every step after it never ran: no character, no phone layout, no clock. Sideways looked "fine" only because the
  computer's layout fits there. Which step it was is not known yet: Me > Profile now says it, under the version.
- Every startup step runs on its own (main.js start): a broken one costs one feature, never the whole game.
- To measure: "crash:..." in the metrics (which step, how many players).

## Roadmap (suggested order)
1. Starter room (done).
2. Foundation: split code into files, save game in the browser, gold HUD.
3. Developer cheat panel (dev mode only), so every later step is easy to test.
4. Animated character with idle animations, using furniture "interaction spots".
5. Phone menu shell: phone icon, app icons, Profile app. Other apps "coming soon".
6. Core loop inside the phone: work, study, gather, craft. Rules kept in their own file.
7. The 5 test furnitures and their interactions.
8. Health states and chance rolls, visible in the dev panel.
   Then: pixel-art makeover, Appearance app, Edit layout (done).
   Then: present-day concept in the code (new trait and resource names, new recipes, save upgrade) (done).
   Then: the yard (street view), Garden app, repainting the house and room (done).
   Then: HD pixel art, 640 × 400, Stardew-style redraw (done).
   Then: pixel-art UI, 30 furniture + 15 garden items in sections, Market app, professions, 100-furniture room (done).
   Then: phone navigation: round home button, back button at the top of every app (done).
   Then: neighborhood screen, visiting, player name, weather, natural disasters and repairs, fallen leaves (done).
   Then: city storage, taxes, hearts, ranking, last login (done).
   Then: city view with buildings (visual), 5 neighborhoods, free lots, Search app, visits and likes (done).
   Then: elections (Mayor, Community Leader), profile redesign with "About me", player profiles from Search,
   Pharmacy as a Market section (done).
   Then: appearance makeover: many more face, hair and clothes styles, arrows, face zoom (done).
   Then: appearance one part at a time, chat (4 channels), Messages app and friends (done).
   Then: friend requests + Friends app, Direct Messages Inbox/Requests folders, real unread red dot (done).
   Then: pet adoption center (5 species, random coats and eyes, pity, Pets app) (done).
   Then: the core loop: home production + storage crate, comfort, sets, pets' jobs (done).
   Then: special materials + blueprints from trips (done). Then: the quest board (done).
   Then: trip events with choices + pet walks with bond levels (done).
   Then: Notifications app + "what you got" report popup (done).
   Then: UX polish: trip animations, activity card, toasts, phone pages + arrange apps (done).
   Then: phone edit mode, default app order, hammer when crafting (done).
   Then: merged apps with tabs: Messages, Friends, City (done).
   Then: new top bar: face, gold, hearts / comfort, health, weather, Bag + floating gains (done).
   Then: Work and Study moved to the computer in your room; the phone fits on one page (done).
   Then: Garden became the Craft app's Yard tab; craft sections reorganized (done).
   Then: Market shop: ready-made furniture for gold only (3x), no blueprint items; Goods / Room / Yard / Meds tabs (done).

   **THE FUN PASS (decided 2026-12-11).** A review compared the game with successful cozy and social games
   (Stardew Valley, Animal Crossing, Hay Day, The Sims, Neopets). Verdict: the core loop is good, but there are
   too many systems and not enough depth or "feel". So: no new big systems for now. Make the game fun with
   ONE player (and then 2 friends) before multiplayer. In this order:
   F1. Gradual unlocks: a player level from all your XP; each level opens new apps and buttons,
       with a "Level up!" popup (see "Player level and unlocks") (done).
   F2. First 10 minutes: a short tutorial (a neighbor guides you: first trip, first craft, first quest)
       + sound: soft music, click / craft / coin / level-up sounds, rain and wind (mute button) (done).
   F3. One trip mini-game (e.g. fishing at the pier): 30 seconds of play for a bonus, or skip and just wait.
       The active play should feel good, not only a timer (done: a timing game for every place).
   F4. Neighbors with personality: each made-up neighbor gets a character (cheerful, grumpy, shy...),
       lines they say, likes and dislikes, birthdays, gifts. Quests come from people you know (done).
   F5. Long-term goals: a collection catalog (furniture, finds, pets: "47/60") and a bigger house
       (new rooms, a second floor) as the big thing to save up for (done: Collection app with 129 things,
       rewards and 18 rare finds; 3 new rooms to build; the second floor comes later).
   F6. Seasons and events: spring / summer / fall / winter looks, holidays with limited items (done:
       real-calendar seasons with a trip bonus, Halloween / Christmas / New Year with tokens, goals, 16 items).
   F7. Balance the numbers by playing, then playtest with 3-5 friends on GitHub Pages and watch where they
       get bored or lost. Fix that before anything else (part 1 done: AI real-time playtest + balance pass;
       still to do: a playtest with real friends, and the playtest items not touched yet, see playtest-notes/).
   F8. The simplest real multiplayer (step 9): sign in, visit real friends' rooms, likes, gifts, and
       fill each other's quest requests. Live chat, elections and taxes need many players: they come later.
       Started 2026-12-12 (see "Multiplayer"): Supabase, M1 accounts + cloud save done.
   Then ask again: "is this a game people would want to play?"

   **THE SOCIAL CORE (decided 2026-12-12).** A concept review found the main promise ("specialists need each
   other") wasn't real in the rules yet: anyone could get everything alone. So, before the graphics pass and
   multiplayer, make the street need each other. NPCs stand in for players: anything a made-up neighbor does
   must be something a real player could do. In this order:
   S1. Real specialization + the first day: trait levels max 10 (level 5 = about a week), big furniture at
       level 4-5, a first day full of gifts and a welcome week, beginner speed, First steps goals, unlocks spread over
       levels 2-6 (done 2026-12-12); rare materials only specialists find (done 2026-12-12, leftovers).
   S2. Hire a specialist + the request board: you pay the materials, the helper brings their level.
       Done 2026-12-12: part 1, neighbors hire YOU (Help wanted on the Board); part 2, you hire them
       (Find a helper in Craft: they build in your room, signed furniture).
   S3. Street projects, part 1: the park (stages on the map, a scene to visit, the Street tab, the plaque).
       Done 2026-12-12 (the City app became the Street app).
   S4. More projects + the street vote: lamps, drains, garden, bus stop, monument, holiday decorations.
       Done 2026-12-12 (holiday decorations too, in the leftovers branch).
   S5. NPCs behave like players: quests become requests on the board, NPCs send gifts and trade offers,
       NPCs level up over time. Done 2026-12-12 (see "Neighbors who play").
   New-player notes (2026-12-12, from the user's playtest): name on arrival, 1-minute first trip, cleaner
       trip screen, rings everywhere, Ana's tips + first-request gift (set + blueprint), Ana in Messages,
       chat at level 1, NEW tags for every unlock. Done 2026-12-12.
   House levels (2026-12-12): 5 rooms, the house grows outside at every level, new customizations. Done.
   S6. Simplify: the game's story is "my home and my street". Done 2026-12-12: Home + Street scores in the
       top bar, food that does different things, one meter fewer (dishes cooked -> Cooking skill), the
       Collection feeds Home, the Profile is grouped. **Changed (user's decision):** elections, taxes and the
       city are NOT hidden: the multiplayer test version comes soon and they'll be tested there.
   Leftovers (2026-12-12): rare materials, holiday decorations, second floor, house paints, house tour. Done.
   Playtest fixes (2026-12-12): everything the 7-day AI playtest found (clock, tips, pacing, wording). Done.

   **THE GRAPHICS PASS (decided 2026-12-12, before friends play).** The game should look and feel alive the
   first time friends open it. In this order (see "Graphics pass"):
   G1. Real actions instead of emoji balloons: the character really types, reads, waters, cooks, sleeps (done).
   G2. Day and night that follow the game clock: dawn, dusk, a blue night with stars; lit windows, glowing
       lamps, lit houses on the map (done).
   G3. Juice: coins fly to the top bar, level-up confetti, sparkles on new furniture, a soft scene fade (done).
   G4. A livelier street: neighbors busy in their yards, dogs on walks with real steps, cars with headlights (done).
   G5. UI polish: pixel icons instead of emoji, bigger small text, one popup style (done).
   **New order (user's decision, 2026-12-12):** graphics pass -> multiplayer (F8, step 9) -> friends play
   (S7 / F7 part 2). The playtest with friends happens on the multiplayer version.
   Playtest 2 (2026-12-12, 10 real players): stop button, flip, "what am I missing", quick trip, slower
       beginner curve, real friends and chat, WASD, new font. Done (see "Playtest 2").
   Playtest 2b (2026-12-13): Ana's tutorial and tips lock the game and show a red arrow, a 💡 tips button,
       more furniture on day 1, "what is furniture for" + My Home › Furniture. Done.
   Playtest 2c (2026-12-13): craft at home, Ana by the phone, the tour and Ana's leaves as goals, level 4
       at the end, a free first pet, a real yard decoration, movable fish bowls. Done.
   Playtest 3 (2026-12-15, real players for 2 days): speed ups, energy drinks, daily missions, medicine from
       level 4, a Board about the player, craft filters. Done (see "Playtest 3"). Maybe later: speed ups for
       building a room and for a hired helper (they have their own timers).
   Rankings (2026-12-15): Ranking app, top 10 in the mini-games, no click limit. Done. Next idea: weekly
       rankings with prizes.
   Mobile (2026-12-16): upright layout, camera, touch, install icon. Done (see "Mobile"); to try on real phones.
   Ready for friends (2026-12-16): newest game wins on two devices, change password, Feedback app, who came
       back, street guide. Done (see "Ready for friends"). Next: send it to ~20 friends, then their feedback.
   Streets and tutorial (2026-12-16): leave, move, remove, full street message, pixel buttons, phone tutorial
       fixes. Done (see "Streets: leave, move, remove").
   Visits and storage (2026-12-16): live visits that work, put furniture away, one Friends app. Done.
       Next: send it to ~20 friends, then their feedback. Idea: a "delete my account" button for players.
   Visit and Marlo fixes (2026-12-17): tour buttons always on screen, Marlo can be clicked behind decorations,
       a small badge for him instead of the big sign. Done.
   Cook Together (2026-12-17): the first two-player game, a co-op. Done.
   Four in a Row (2026-12-17): the versus game, also with a friend who is offline. Done.
   First test with a friend (2026-12-18): Give up, in-game questions, With friends rankings, edit tabs, style gallery. Done.
   Metrics + install guide (2026-12-18): the owner's Activity tab and SQL, "Put it on your phone" on the first screen. Done.
   Delete my account + phone pings (2026-12-18). Done (see that section); pings need PUSH-SETUP.md once.
   Cozy pass (2026-12-18): swaying plants, flames, steam, drifting clouds, sunbeams, butterflies, fireflies,
       a snore and a crackling fire. Done (see "Cozy pass").
   The park, together (2026-12-18): a swing for two, a merry-go-round the street builds, a picnic, pets playing,
       all live. Done (see "The park, together").
   Art pass (2026-12-18): cozy pixel art for the house, windows, roofs, some furniture; trees in the breeze,
       falling leaves, the rocking chair, breathing in bed, chimney smoke, a soft breeze. Done (see "Art pass").
   Art pass 2 (2026-12-18): sharper pixels (Scale2x), finer eyes, 32 px icons, wood and stone floors, sidewalk
       and sparrows, moving window clouds, sofa, wallpaper, doghouse, drums, gazebo, statue. Done (see "Art pass 2").
   Pet art pass (2026-12-18): double-detail pets, clear eyes and patterns, close-ups of the random parts,
       eye odds in the shelter, blinking, wagging, breathing, pets saying hi in the park and at home. Done.
   Art pass 3 (2026-12-18): a cozy neighborhood and city, disaster badges, Craft icon, minimize the activity
       card, a clear Stop button, no made-up friend requests on a real street, "Vizinhança" fix. Done.
   Art pass 4 (2026-12-18): detailed maps (textured grass, trees, roads, tiny decorations) and 16 city buildings
       redrawn at double detail, the walk-in park redrawn; the street sign no longer covers the activity card.
       Done (see "Art pass 4").
   Launch polish (2026-12-18): Marlo from anywhere, the Levels page, Collection → Craft, alive icons,
       Profile in Portuguese. Done (see "Launch polish").
       Then: send it to ~20 friends.
   Community pass (2026-12-18): street names and street scores. Done (see "Launch polish").
   Welcome, neighbors (2026-12-18): shorter tour, guests know and can leave, friends as specialists, small emote
       button, using a friend's furniture, visits between streets. Done (see "Welcome, neighbors").
   Purpose (2026-12-18): the arrival scene, what furniture gives, who makes what, the Next button. Done (see
       "Purpose: why am I here?").
   Shared street projects (2026-12-18): one street, one park, on the server. Done (see "Shared street projects").
   The street's weekly goal (2026-12-18): the project's next step, with a prize for everyone who helped. Done (see
       "The weekly mission, together").
       NEXT: measure (metrics-queries.sql), then simplify what nobody uses; a weekly Supabase backup; server rules
       before opening to more people.
   Always together, the house plan, cozier big houses (2026-12-19): done (see "Always together, and the coziest house").
   Quests in order, create account with a second password box (2026-12-19): done (see "Quests in order, safer sign-up").
   The back garden (2026-12-19): done (see "The back garden").
   One new thing at a time for new players (2026-12-19): done (see "One new thing at a time").
   Friends' feedback (2026-12-23): done (see "Friends' feedback").
   Friends' feedback 2 (2026-12-23): looks, one shared street, real local chat, Portuguese. Done (see "Friends' feedback 2").
   Friends' feedback 3 (2026-12-24): fair basket game, the city's week and vault, timers, helpers seen by visitors, hats. Done (see "Friends' feedback 3").
   Friends' feedback 4 (2026-12-28): the bar, one dish, the game first, owned everywhere, 30 pieces a room, turning the phone. Done (see "Friends' feedback 4").
   Phone layout fix + 40 pieces a room + the last piece touched is in front (2026-12-29). Done.
   The game always starts, and names a broken step (2026-12-29). Done.
   Friends' feedback 5 (2027-01-01): cheaper pets after giving one up, Marlo always good, careers pay by level, the Restaurant first,
       everybody's crates in the Market. Done (see "Friends' feedback 5").
   NEXT: talk about the roadmap with the owner. Ideas on the table: a phone ping when the garden is ready, decorating the garden,
       selling between players (needs server rules first).
   Later (after the fun pass): new places unlocked by level.
9. Google sign-in, server, database, API. Move rules to the server.
10. Character customization saved to profile.
11. Friends, visits, gifts, craft help, Market (trading between players), trading pets and rare finds.
12. Neighborhoods and weekly titles.
13. City, mayor elections, buildings, buffs, pharmacy and food.
14. Deployment, then mobile.