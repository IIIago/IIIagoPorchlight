# Launch checklist: friends play (S7)

Steps only you can do (they need your GitHub and Supabase accounts).
Tick them in order.

## 1. Supabase: the database
- [ ] SQL Editor: run each file in `supabase/` once, in order:
      `01-saves.sql`, `02-streets.sql`, `03-likes-gifts.sql`, `04-requests.sql`, `05-live.sql`,
      `06-admin.sql`, `07-social.sql` (friend search, friend requests and the real chat need 07!),
      `08-rankings.sql` (the top 10s in the Ranking app and the mini-games),
      `09-feedback-returns.sql` (the Feedback app and "Who came back?": run it BEFORE you invite
      friends, days are counted from that moment),
      `10-street-moves.sql` (leave a street, remove someone from yours),
      `11-visits-accounts.sql` (friends from other streets visit live; deleting accounts safely),
      `12-four-in-a-row.sql` (the Four in a Row game between friends),
      `13-games-ranking.sql` (Give up always ends a game, trophies, the "With friends" rankings),
      `14-metrics.sql` (what players do, for the owner: admin panel > Activity, and `metrics-queries.sql`),
      `15-account-push.sql` ("Delete my account" in the ☁️ panel, and the phone pings' tables),
      `17-park-together.sql` (the park's merry-go-round that the street builds together),
      `18-street-names-scores.sql` (street names and the streets' rankings),
      `19-helpers-street-visits.sql` (friends as specialists, visits to a friend's street and park),
      `20-shared-street.sql` (one street, one park: the projects everyone on a street builds together),
      `21-weekly-goal.sql` (the street's weekly goal and its prize; run it again if you ever run 20 again),
      `22-weekly-together.sql` (the weekly mission counts the help; run it again if you ever run 20 or 21 again),
      `23-same-place.sql` (everyone in the same house sees each other, from any street),
      `16-push-timer.sql` (ONLY after the steps in `PUSH-SETUP.md`: the keys, the secrets, the function)
      (running one again is safe: they replace what they made).
- [ ] Realtime > Settings: turn OFF **"Allow public access"**.
      Then only the private street channels work, and `05-live.sql` decides who gets in.
- [ ] Authentication > Sign In / Providers > Email: **"Confirm email" stays OFF**
      (the free built-in email only reaches your own team).

## 2. GitHub Pages: the website
- [ ] Merge the M5 pull request into `main`.
- [ ] GitHub > the repo > Settings > Pages > "Deploy from a branch" > `main` / `(root)` > Save.
- [ ] Wait a minute, then open **https://iiiago.github.io/IIIagoPorchlight/**
- [ ] Supabase > Authentication > URL Configuration > Site URL: paste that address (tidy, not required).

## 3. Check on the website (two browsers, or one normal + one private window)
- [ ] Create two accounts. Account A: cloud button > Make a street > Porch app > Copy invite.
- [ ] Open the invite link in the other browser, create account B: it moves onto A's street.
- [ ] Both go to the yard; B visits A's house: A gets "… is visiting your yard!", both see each
      other walking, emotes work, the map shows a green dot.
- [ ] A gift, a like and a request (Market ask -> B's Porch app -> Bring it).
- [ ] `?dev` on the website does NOT open the cheat panel (it only works on your computer).
- [ ] The game runs in REAL time there: the HUD clock matches your real clock.
      (`?dev&fast` = 10-second hours, only on your own computer, for testing.)

## 4. Safety (already in the code, just know it)
- The key in `online-config.js` is the PUBLIC one. Never paste the secret key or the
  database password anywhere in the project.
- A player can still cheat in their OWN save (it lives in their browser). Everything that
  touches OTHER players goes through the database's rules. Moving the game rules to the
  server (roadmap step 9, part 2) comes before a public launch to strangers.
- Live messages (walking, emotes) are only for show: they never give gold or items.

## 5. Friends play
- [ ] Send the invite link. Up to 9 players per street: 20 friends = 3 streets, so ask 2 friends to make
      a street too (Porch app: the guide shows how).
- [ ] Read the Owner panel: Feedback, and "Who came back?" the next day and after a week.
- [ ] Delete your test accounts: `supabase/delete-test-accounts.sql` says how (run 11 first!).
- [ ] Someone forgot their password? Use `supabase/reset-a-password.sql` (never save real values in the file).
- [ ] Watch what confuses them, write it down, and bring it back for the next update.
