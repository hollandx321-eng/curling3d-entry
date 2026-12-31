# BUTTON SHRINK — the house shrinks after every stone · 4 ends · 3 AI skips · 90-second matches

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/hollandx321-eng/curling3d-entry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/hollandx321-eng/curling3d-entry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Original curling game for the make.fun bounty
https://make.fun/bounty/best-curling-game-20261228-2125

![screenshots](screenshots/shot1.png)

## The one rule
Every stone thrown shrinks the house by 8% (animated rings, deflating tone).
The dashed ghost ring shows the original house; stones left outside the
shrunken house at the end of the end are crossed out and score nothing.
A stone that was safe three throws ago can be dead by the hammer.

## Play (offline)
Open `game/index.html` in a desktop browser. No network requests.

- Pick one of 3 AI skips: Rookie Rae (loose draws), Guard Gus (guards the
  shrinking door), Hammer Hana (takeouts)
- Mouse only: drag back (slingshot) for aim + power, release to throw;
  the trajectory preview fades out — trust the curl
- Hold the mouse while your stone slides to sweep: less friction, less
  curl, brush trail on the ice
- Q/E sets curl direction, R instant rematch, M back to skip menu

## Rules implemented
4 ends, 4 stones per team per end, alternating turns, hammer (last stone)
in the HUD and passing to the team that did not score, friction + curl
physics, elastic stone collisions with clack sound, hog-line removal,
closest-stone scoring inside the shrunken house only, arcade score +
scoring-end streak with best streak saved locally, ~90-second matches.

## Files
- `game/rules.js` — state, shrink rule, physics, scoring
- `game/ai.js` — the three AI skips
- `game/render.js` — top-down sheet, ghost ring, HUD, demo scenes
- `game/index.html` — page, mouse/keyboard input, generated sound
- `main.ts` — hands game/ + screenshots/ to /output with dossier.json
- `screenshots/` — real renders of the game's own draw code (demo 1–4)

MIT License.
