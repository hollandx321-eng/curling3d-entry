# STONE SNATCHER — touch a stone, steal it · 8 ends · 3 arenas · 12 drills

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/hollandx321-eng/curling3d-entry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/hollandx321-eng/curling3d-entry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Original curling game for the make.fun bounty
https://make.fun/bounty/best-curling-game-20261228-2125

![screenshots](screenshots/shot1.png)

## The one rule
The first opponent stone your thrown stone touches is **stolen**: it flips
to your colour (gold halo, STOLEN banner, particles, chime) and scores for
you. One steal per throw — a soft clipping touch steals the stone without
knocking it out of the house, a heavy hit steals it and blasts it away.
The AI steals right back, and Snatcher Sana hunts your best stone on purpose.

## Modes
- **Quick Match** — 4 ends vs AI
- **Championship** — 8 ends vs AI
- **12-Shot Drills** — gold target, 100 / 50 / 25 per shot, reach 600
- **2P Hotseat Duel** — 4 ends, same mouse and keyboard

Three arenas change the ice: Club Ice (medium), Aurora Dome (slick, big
curl), Midnight Neon (heavy, straight stones). Three AI skips: Rookie Rae
(loose draws, lucky steals), Guard Gus (guards the door), Snatcher Sana
(steals your best stone).

## Play (offline)
Open `game/index.html` in a desktop browser. No network requests.

- Menu: click mode / arena / skip cards, or ↑↓ pick a row, ←→ change, Enter start
- Drag back (slingshot) for aim + power, release to throw; the trajectory
  preview fades out, and a stone on the preview line flashes **STEAL?**
- Hold the mouse or Space while your stone slides to sweep: less friction,
  less curl, brush trail on the ice
- Q/E sets curl direction, arrow keys fine-aim (Enter throws),
  P pause, R instant rematch, M back to menu

## Rules implemented
Alternating turns, 4 stones per team per end, hammer in the HUD and passing
to the team that did not score (blank end keeps the hammer), friction +
curl physics per arena, elastic stone collisions with generated clack and
steal-chime sounds, hog-line removal, closest-stone scoring, one steal per
throw with colour flip, takeout counting, per-end score table on the final
screen, and lifetime steals / takeouts / best streak / drill best saved in
localStorage.

## Files
- `game/rules.js` — state, steal rule, modes, arenas, physics, scoring
- `game/ai.js` — the three AI skips, including Sana's clipping steal
- `game/render.js` — top-down sheet, 3 arena themes, HUD, menu, demo scenes
- `game/index.html` — page, mouse/keyboard input, generated sound
- `main.ts` — hands game/ + screenshots/ to /output with dossier.json
- `screenshots/` — real renders of the game's own draw code (demo 1–4)

MIT License.
