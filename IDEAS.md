# Game Ideas (living design doc)

_Started 2026-12-10. Everything here is an idea, open to polish._

## Art direction (most important for the look)
- **Pixel art everywhere:** room, furniture, character, and later the UI.
- **3/4 top-down view:** back wall at the top, floor seen from above, furniture shows its top and front.
  The character walks anywhere on the floor and goes behind or in front of furniture (depth by height on screen).
- Low resolution world (320 × 200 pixels) scaled up with sharp pixels.
- Detailed and cozy: shading (light top, dark front), outlines, small props (mug, plant, curtains, door mat).
- **Built for customization:** every sprite is drawn from the item's colors, so any furniture can be recolored.
  The character is built in layers (body, clothes, hair, extras) so hair, clothes and accessories can be swapped.
- Original art made for this game (no copied sprites).
- **Appearance app (phone):** hair (short, long, bald), beard (stubble, mustache, full), top (T-shirt, tank top, dress),
  bottom (pants, shorts, skirt), plus colors for hair, top, bottom and skin. A dress covers the bottom.
  Later: clothes are bought or crafted, and you can only wear what you own (checked by the server).
- **Edit layout:** the ✏️ button lets you drag furniture. Wall items (window, TV) only move on the wall and never over the door;
  everything else stays on the floor. Each furniture's "use spot" moves with it.
- Next art steps: more hairstyles and clothes, accessories, facial features, pixel-art UI, walking around furniture (pathfinding).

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
- **Exhausted:** from logging or mining. -25% resources. Needs time to recover.
- **Injured:** from hunting.
- Activities outside home carry higher risk.
- Higher trait level lowers the risk. Example: good hunters get hurt less.
- Recover with medicine, bought at a pharmacy (if the city has one).
- Detailed buffs and states to be designed later.
- **Prototype rules (step 8):**
  - One state at a time. Each lasts some game hours, then back to Healthy (medicine later).
  - Rolls happen when an activity ends, and only affect the NEXT activities.
  - Work: 30% Motivated (only if Healthy), 3% Sick. Study and craft: 3% Sick.
  - Logging/mining: 25% Exhausted. Hunting: 20% Injured. Herbalism/farming: 8% Sick.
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
- Resources tab: logs, ores, cloth, and more.

## Traits (skills)
- **Crafting & Production:** Woodcraft, Cooking, Engineering.
- **Gathering & Resources:** Mining, Logging, Herbalism, Hunting, Farming.
- **Knowledge & Utility:** Trading, Negotiation, Leadership.
- Raise Crafting and Knowledge traits by studying at home on the computer: 1h, 2h, 4h, 8h.
- Gathering traits can't be studied: they only gain XP by gathering.
- Traits use XP. Level = √(XP ÷ 100): each level costs more than the last.

## Gathering
- Click the door to go outside. Not in the phone. (The window is just for looking outside.)
- Logging → logs, Mining → ores, Herbalism → herbs, Hunting → meat, Farming → crops.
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
- Example: Chair = 100 logs + 10 gold, Woodcraft level 1, takes 1 hour.
- Crafting happens at home: the character builds it in the middle of the room.
- Crafting gives XP to the recipe's trait (a second way to train crafting traits).
- First recipes (prototype numbers): Ball, Chair, Lamp, Sofa, TV. One of each for now.
- Crafted furniture appears in a fixed place for now. Moving and rotating it comes later.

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
9. Google sign-in, server, database, API. Move rules to the server.
10. Character customization saved to profile.
11. Friends, visits, gifts, craft help.
12. Neighborhoods and weekly titles.
13. City, mayor elections, buildings, buffs, pharmacy and food.
14. Deployment, then mobile.