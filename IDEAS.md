# Game Ideas (living design doc)

_Started 2026-12-10. Everything here is an idea, open to polish._

## Core concept (decided 2026-12-10)
- **Present day.** A modern city life sim: your room, your phone, jobs, neighbors, a mayor, police, a pharmacy.
  No medieval or fantasy setting. Every name, item and place should feel like today.
- **Resources still matter, not only money.** Furniture, clothes and food need materials, and materials come
  from places in the city. Money alone can't buy everything quickly.
- **Specialists need each other.** Nobody can master every trait, and good recipes mix materials from different
  traits. So players specialize ("the best recycler in the neighborhood") and trade, help and work in groups.
- **Built for millions of players who interact.** The social loop (trade, help, neighborhoods, city) is the heart
  of the game; solo play is the way in.
- "Going outside" means going out into the city: the door leads to city places (lumber yard, scrapyard, park,
  pier, community farm, thrift market). Later these become real places on the city map.

## Art direction (most important for the look)
- **Phone navigation:** every app page has a round back button at the top (arrow + the icon of where it goes:
  the menu, or the app's first page). The phone's home button is round.
- **Pixel art everywhere:** room, furniture, character AND the UI: wooden HUD bar, phone with a cream paper
  screen, orange pixel buttons, 16 × 16 pixel icons for apps, resources and gold, and a pixel font (Pixelify Sans).
- **3/4 top-down view:** back wall at the top, floor seen from above, furniture shows its top and front.
  The character walks anywhere on the floor and goes behind or in front of furniture (depth by height on screen).
- World of **640 × 400 pixels** scaled up with sharp pixels (doubled from 320 × 200 for more clarity).
  The character is 32 × 48 pixels.
- **Style reference: cozy farm/life games like Stardew Valley** (the feeling, not copied art):
  warm saturated colors, 3-4 shades per color with light from the top-left,
  **soft colored outlines** (each shape's edge is a darker version of its own color, not black),
  big readable faces with shiny eyes, lots of small texture (wood grain, grass tufts, shingles, folds).
- Detailed and cozy: shading (light top, dark front), small props (mug, books, plant, curtains, door mat).
- **Built for customization:** every sprite is drawn from the item's colors, so any furniture can be recolored.
  The character is built in layers (body, clothes, hair, extras) so hair, clothes and accessories can be swapped.
- Original art made for this game (no copied sprites).
- **Appearance app (phone):** hair (short, long, bald), beard (stubble, mustache, full), top (T-shirt, tank top, dress),
  bottom (pants, shorts, skirt), plus colors for hair, top, bottom and skin. A dress covers the bottom.
  Later: clothes are bought or crafted, and you can only wear what you own (checked by the server).
- **Edit layout:** the ✏️ button lets you drag furniture. Wall items (window, TV) only move on the wall and never over the door;
  everything else stays on the floor. Each furniture's "use spot" moves with it.
- Next art steps: more hairstyles and clothes, accessories, facial features, walking around furniture (pathfinding).

## Vision
- A social web game (mobile later). People play because their friends and celebrities play.
- Grows with time: short sessions, timers, come back later.
- Goal: successful and earns money.
- Sign in with Google. Security matters from day one.
- You are alive: you must take care of your character.

## World structure
- **House** inside a **Neighborhood** (up to 10 houses) inside a **City**.
- Multiple cities eventually.
- New players spawn in a random city and random neighborhood.
- Players earn money to move out if they desire.

## Your house
- A 2D space, not blank: starts with walls, a bed and a computer desk in the bedroom.
- 3 rooms: bedroom, kitchen, living room. **Focus on the bedroom first.**
- Craft furniture and place it freely. Rotate items. Unlock new colors for each furniture. Everything fully customizable by the player.

## Your yard (street view)
- A second screen: your house seen from the street, with neighbor houses on the sides,
  the sidewalk and the street in front. Same pixel art and 3/4 depth as the room.
- Starts with just the house and a mailbox. Decorate it with things from the **Garden** phone app:
  flower beds, bushes, trees, gnomes (plants cost Gardening materials, so gardeners have customers).
- **Edit layout works here too:** drag decorations (only on the grass) and repaint the house
  (walls, roof, door). The room can be repainted the same way (wall, floor).
- **How you move around:** room door → yard. Front door → room. **Bus stop** → the city (gathering trips).
  The 🏡 / 🛏️ button switches quickly. The character goes where you look.
- The character uses yard things too: checks the mail, waters plants, sits under the tree.
  Busy at home (work, study, craft)? It goes inside.
- **Neighbors walk by** on the sidewalk. For now they're made up; later they'll be real players from
  your neighborhood, and you can click them to visit or say hi.
- Ideas for later: fences, paths, a car in the driveway, seasons and weather, a yard you can expand,
  removing or storing decorations, recoloring each decoration, friends leaving gifts in the mailbox.

## Furniture unlocks interactions
- Acquiring furniture is exciting because each piece unlocks new character interactions.
- Can unlock 5 furnitures to test:
  - **Chair:** sits and reads a book.
  - **Ball:** kicks it sometimes.
  - **Lamp:** turns it on or off sometimes.
  - **TV:** turns it on and watches.
  - **Sofa:** sits on it.

## Character
- Visible, animated character you customize: clothes, accessories.
- Interactions are random, unless you click an object to interact.
- **Idle animations:** walks around the room, looks out the window, sits at the computer, lies on the bed and reads.
- **Action animations:** when studying, sits at the computer for the whole timer (typing, reading, taking notes).
- Customization is a strong attraction and a fair way to monetize.

## Health states
- Default state: **Healthy**.
- **Motivated:** can happen after work. More XP and more money.
- **Sick:** -20% XP and -10% money. Low chance at home, but possible.
- **Exhausted:** from heavy work like woodworking. -25% resources. Needs time to recover.
- **Injured:** from recycling (cuts from scrap metal).
- Activities outside home carry higher risk.
- Higher trait level lowers the risk. Example: good recyclers get hurt less.
- Recover with medicine, bought at a pharmacy (if the city has one).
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

## Food
- Eating is optional.
- Eating gives buffs. Details later.

## Phone (main menu)
- The character's phone is the in-game hub.
- Buy and sell resources. Prices in gold only.
- Call friends to help.
- Access city facilities: pharmacy, supermarket, public market, and more.
- Shows profile details, trait levels, gold and everything the game tracks.

## Screen layout (HUD)
- Gold tracker always visible at the top.
- Resources tab: wood, metal, parts, cloth, and more.

## Traits (skills)
- **Crafting & Production:** Carpentry (wood furniture), Engineering (electronics), Tailoring (clothes), Cooking (food).
- **Gathering & Resources:** Woodworking, Recycling, Gardening, Fishing, Urban farming, Thrifting.
- **Knowledge & Utility:** Trading, Negotiation, Leadership.
- Raise Crafting and Knowledge traits by studying at home on the computer: 1h, 2h, 4h, 8h.
- Gathering traits can't be studied: they only gain XP by gathering.
- Traits use XP. Level = √(XP ÷ 100): each level costs more than the last.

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

## Work and gold
- Everyone starts as a freelancer.
- Work for 2h, 4h, 8h, 12h. Working generates gold.
- City buildings later create new jobs.

## Crafting
- Furniture needs gold, resources, a trait level and time.
- Example: Chair = 100 wood + 10 gold, Carpentry level 1, takes 1 hour.
- Good recipes mix materials from different gathering traits, so players trade.
  Example: TV = metal + parts (Recycling), Engineering level. Sofa = wood + cloth (Woodworking + Thrifting).
- Clothes are crafted too (Tailoring + cloth), so the Appearance app becomes part of the economy:
  you can wear what you made or bought.
- Crafting happens at home: the character builds it in the middle of the room.
- **Every recipe has a timer.** Short now (testing), very long later (hours or days for big furniture).
  Later: **call a friend with a higher craft speed** (a better trait level) to help and finish faster.
  Helping gives the friend XP, so specialists are wanted.
- Crafting gives XP to the recipe's trait (a second way to train crafting traits).
- **The house is a reflection of the player:** furniture covers many styles and hobbies (gamer, musician,
  artist, gym lover, bookworm, plant lover, cozy homebody...), each with its own interaction.
- **30 recipes in sections** (Beds & seating, Tables & storage, Kitchen, Lights & walls, Tech & games,
  Hobbies, Plants & pets, Rugs). The Craft app shows sections first, because there will be hundreds of items.
- **Up to 100 furniture in the room**, and as many of each as you want (three chairs is fine).
- **Small things** (mug, cactus, fishbowl, record player) go ON tables: desk, nightstand, coffee table.
- Crafted furniture appears in a default place, then you move it with Edit layout. Rotating comes later.
- **Garden: 15 decorations in sections** (Plants, Fun, Decor), up to 50 in the yard. Some have interactions
  (sit on the bench, grill, feed the pond fish, pet the dog, watch birds).

## Specialization and cooperation
- Trait levels grow slowly, so players pick a few traits to master and become known for them.
- **Market app (now):** buy and sell materials in lots of 10, grouped in sections. Buying costs more than
  selling gives back, so it's never free money. The browser checks everything for now, the server later.
- **Trading (later):** sell materials to OTHER players in the Market app (prices in gold).
- **Professions:** everyone starts as a Freelancer (shown in the HUD and the Profile). Your best trait is your
  "specialty". City buildings will add more professions.
- **Processing (later):** raw materials become better materials, e.g. wood → planks, cloth → fabric.
  Processing is one more specialty to be known for.
- **Group bonus (later):** gathering at the same place as a friend at the same time gives more.
- **Craft help:** a high-level friend speeds up your craft (see Neighborhood).
- **Security:** once players trade, cheating hurts OTHER players. So trading only starts after the server
  step: the server keeps the real inventories and checks every trade.

## Neighborhood (social)
- Visit friends, clean their yard, give gifts.
- Weekly title like "Neighborhood Friend" for the most helpful neighbor.
- That person can request resources from the mayor, split among neighbors.
- Neighborhood owner can remove someone (they stay in the city).
- **Craft help:** invite a friend with a high craft level to speed up your craft. Their character appears in your house working on it.

## City and Mayor
- Mayor is a player elected by majority vote. Term around 2 weeks.
- If the mayor doesn't log in for 3 days, the second most voted player takes over.
- Mayor receives a small contribution from each neighborhood to construct buildings.
- Every city has a City Hall. Possible buildings: police station, fire department, prison, schools (high school, college), research center, hospital, pharmacy, shopping, grocery, bank, hotel, restaurant, supermarket, and more.
- Buildings cost a lot and take about 5 days. They create jobs for the population.
- Mayor can buff something for 24h. Example: research 20% faster and 20% more XP (or money, to decide).
- Advanced cities give benefits to their population.
- Players can donate to the city. Donations are ranked.

## Moving and joining cities
- Move to another city, for example to live near a friend or a famous player.
- Search players, find their city, apply to join.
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
9. Google sign-in, server, database, API. Move rules to the server.
10. Character customization saved to profile.
11. Friends, visits, gifts, craft help, Market (trading between players).
12. Neighborhoods and weekly titles.
13. City, mayor elections, buildings, buffs, pharmacy and food.
14. Deployment, then mobile.