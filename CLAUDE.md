# Project notes for Claude

## About me
- I'm a beginner learning game development, Git and web security.
- Explain what you change and why, in simple words.
- Keep code small, readable and commented.

## The game
- Read IDEAS.md for the game vision and roadmap before designing features.
- Follow the roadmap order. Suggest updates to IDEAS.md when a design decision changes.

## Code rules
- Plain HTML, CSS and JavaScript for now. No frameworks unless I agree.
- Keep game rules (costs, timers, rewards, chances) in game-rules.js, separate from drawing and UI code. They will move to a server later.
- Use short timers (seconds) while testing.
- The developer cheat panel must only show in dev mode.

## Security
- Never trust the browser: anything there can be edited by players.
- Never put passwords, API keys or secrets in code or commit them.
- Point out security risks when you see them.

## Git workflow
- Work on a new branch for each feature.
- Remind me to commit, push and open a pull request when a feature works.
- Suggest clear commit messages.
