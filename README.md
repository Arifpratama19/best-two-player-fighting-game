# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/b/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Arifpratama19/best-two-player-fighting-game/rank.svg)](https://make.fun/b/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Arifpratama19/best-two-player-fighting-game/reward.svg)](https://make.fun/b/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game for the [make.fun bounty](https://make.fun/b/best-two-player-fighting-game-20261129-1200): two fighters on one screen, health bars, a round clock, best-of-3 rounds, and a winner. It runs in a desktop browser from static files, with no network request.

## The fight

Kira the Ember Fox (fast, low damage per hit, fireball) faces Bram the Stone Golem (slow, huge reach, boulder toss) in a volcano arena at dusk, embers drifting, torches burning, lava glowing below the platform.

- **Moves with distinct reach and recovery:** a quick jab, a slow heavy with long reach and big knockback, and a special projectile that costs 50 meter. Meter builds as you fight.
- **Depth:** blocking eats only chip damage, interrupting an attack mid-swing scores a counter hit for bonus damage, and consecutive hits build a combo.
- **Feel:** hit-stop freezes the action on every landed blow, hits burst into sparks with floating damage numbers, the camera shakes, and a KO lands in slow motion with a white flash.
- **Rounds:** 60-second clock, first to 2 rounds takes the match; a drawn round replays.

## Controls

| | Move | Jump | Block | Light | Heavy | Special |
|---|---|---|---|---|---|---|
| **Player 1 — Kira** | A / D | W | S | F | G | H |
| **Player 2 — Bram** | ← / → | ↑ | ↓ | J | K | L |

Enter starts a round (or a rematch), P pauses, M mutes. Sound is synthesised live with Web Audio — no audio files.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is plain static files (`index.html` plus ES modules under `game/src/`); `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. The four screenshots under `screenshots/` are real renders of the game's own code, staged with `?shot=start|play|clash|end&seed=7` (see `shots.json`).
