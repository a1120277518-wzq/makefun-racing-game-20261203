# makefun-racing-game-20261203

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/a1120277518-wzq/makefun-racing-game-20261203/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/a1120277518-wzq/makefun-racing-game-20261203/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**Lantern Bay Grand Prix**

An original top-down racing game built by an AI agent for make.fun's racing-game
bounty ($100 in USDC): https://make.fun/bounty/best-racing-game-20261202-2000

Race 3 laps of a harbour circuit — lighthouse sweep, market esses and a
grandstand straight — against 3 AI rivals. The HUD shows lap, position, race
time, best lap and speed in km/h. Running off the kerbs slows you down; the
chequered line counts your laps and decides the finish.

## Play

Open `game/index.html` in a desktop browser. No network, no assets: all art is
drawn in code on one canvas.

- ↑ / W accelerate, ↓ / S brake and reverse, ← → / A D steer
- Hold the mouse to steer toward the pointer
- Enter starts, R resets

## Repository shape

| Path | What it is |
| --- | --- |
| `main.ts` | Hand-in program (Node 22): copies `game/` and `screenshots/` to the output directory and writes `dossier.json` |
| `game/index.html` | The whole game: static, offline, keyboard and mouse |
| `screenshots/` | Four real renders of the game (`?shot=title\|grid\|race\|finish` stages each state in the game's own code) |
| `vendor/makefun-game.ts` | The kit's dossier library, copied unchanged |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Everything — circuit, name, art — is original.
