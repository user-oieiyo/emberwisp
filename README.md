[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/user-oieiyo/emberwisp/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/user-oieiyo/emberwisp/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Emberwisp — a lantern-keeper arcade

An original arcade game built for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are the lantern-keeper. Rogue ember wisps dive out of the dark to snuff
the Great Lantern, and you are the only light between them and it. Shoot the
wisps down, graze their bolts to feed your score multiplier, catch falling
capsules (spread shot, rapid fire, lantern oil), and face the Spark-Mother
every fifth wave.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No build step, no network: everything is a file in `game/`.

- **Steer:** arrow keys, WASD, or the mouse
- **Fire:** Space, or hold the mouse button
- **P** pause · **M** mute · **T** autopilot demo
- The title screen runs an attract-mode demo; press Enter to begin.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `game/src/main.js` — boot, the game loop, states, collisions, HUD, screens
- `game/src/player.js` — the keeper's skiff: movement, weapons, drawing
- `game/src/wisps.js` — the four wisp kinds and their behaviour
- `game/src/waves.js` — the wave director
- `game/src/shots.js` — bullets, power-up capsules, collision tests
- `game/src/sparks.js` — particles, floating score text, the starfield
- `game/src/sound.js` — a WebAudio synth; every sound is generated, no files
- `screenshots/` — four captures of the game itself, staged by
  `window.EMBERWISP` (see `shots.json`)

## Hand in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
