# Granite & Glory — Curling 3D

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125) ![rank](https://make.fun/badge/best-curling-game-20261228-2125/hollandx321-eng/curling3d-entry/rank.svg) ![reward](https://make.fun/badge/best-curling-game-20261228-2125/hollandx321-eng/curling3d-entry/reward.svg)

Complete original 3D curling game for the make.fun bounty
https://make.fun/bounty/best-curling-game-20261228-2125

![screenshots](screenshots/shot2.png)

## Play (offline)
Open `game/index.html` in a desktop browser. No network requests.

- Aim: mouse or ←/→ (dashed guide shows curl)
- Curl direction: Q (left) / E (right)
- Hold SPACE (or mouse) to charge power, release to throw
- While the stone slides, hold SPACE / mouse to sweep — less friction, less curl, brush trail on the ice
- R: restart match

## Rules implemented
4 ends, 8 stones per team per end, alternating turns vs AI (BIRU),
hammer (last stone) shown in HUD and passes to the team that did not score,
friction + curl physics, elastic stone collisions with clack sound,
hog-line/short-stone removal, closest-stone scoring per end, match result screen.

**★ Glory Stone:** the hammer team's last stone of every end is a solid-gold
Glory Stone (gold body + glow + star, gold ★ pip in the HUD, gold banner when
it is up next or in play, gold ring in the house zoom). If the Glory Stone
finishes closest to the button, that end's points count **double (×2)**.

## Files
- `game/index.html` + `game/game.js` — the game (canvas 3D perspective projection)
- `main.ts` — Node 22 entry check
- `screenshots/` — real renders of the game's own draw code (demo scenes 1–4)

MIT License.
