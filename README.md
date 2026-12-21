# The Base

**Build your base, protect the core, destroy the enemy's.**

A physics artillery game for the browser. You build a fortress of blocks and weapons around your core, the game generates the terrain and an enemy base, and both sides trade shots until one core blows up.

### ▶ [Play it now](https://miguelschneider.github.io/the-base/)

No install, no account. Works with mouse or touch, on desktop and tablet.

![Aiming a missile over the middle tower](docs/aim.jpg)

## How to play

1. **Build.** Place blocks and weapons on the grid around your core. Heavy walls in front, weapons on top with a free line of fire.
2. **Aim.** Drag back from a weapon and let go, like a slingshot. The dotted guide shows where the shot will go.
3. **Win.** Blow up the enemy core before yours goes. Up to three stars per level: win, keep half your core, and build a pretty base.

| Build your base | Fight |
| --- | --- |
| ![Build screen with the card of a piece](docs/build.jpg) | ![A battle with shots in the air](docs/battle.jpg) |
| **Blow up the core** | **Collect the stars** |
| ![The end of the enemy core](docs/core.jpg) | ![Victory with three stars](docs/victory.jpg) |

## What's inside

- **20 levels**, each of the first 17 introducing a new piece. Your base carries over from one level to the next.
- **8 weapons**: cannon, missile, cluster bomb, drill, laser, flamethrower, bouncer, and the huge Big Bomb.
- **11 kinds of block**: wood that burns, stone, long beams for roofs, steel, jelly that soaks up blasts, glass the laser goes through, shields, springs that send shots back, TNT, a repair turret, and flags that only look good.
- **Real physics** (Box2D): walls shelter what is behind them, towers topple, and whatever falls into the ravine is gone.
- **Three kinds of terrain**: flat ground, plateaus with a neutral fortress in the middle, or one wide ravine.
- **Two ways to play**: continuous fire, where weapons overheat if you spam them, or classic turns.
- **Three difficulties** that change the enemy's aim and pace, and how much of the aiming guide you get.
- **Two art styles**: industrial, or cartoon blocks with faces.
- **Spanish and English**, picked from your browser and switchable in Settings.
- **Installable and offline**: add it to the home screen of a tablet and it runs full screen without a connection.

![Menu with the levels](docs/menu.jpg)

![The cartoon style](docs/toon.jpg)

## Run it locally

There is no build step. Serve the folder and open it:

```bash
python3 -m http.server 8123 --bind 127.0.0.1
```

Then go to `http://127.0.0.1:8123/`. Add `?unlock` to the address to open every level.

## Under the hood

- Plain JavaScript, no framework and no bundler.
- Box2dWeb for the physics.
- Everything on screen is SVG, drawn by code: the only image files are the home-screen icons.
- All sounds are synthesised with the Web Audio API.
- A service worker keeps it playable offline.

| File | What it holds |
| --- | --- |
| `scripts/data.js` | Blocks, weapons, levels and difficulties. Balance lives here. |
| `scripts/game/` | The game, in twelve files: menu, levels, building, input, physics, damage, effects, shots, aiming, turns, and the loop. |
| `scripts/art.js`, `scripts/art-pro.js` | The two sets of pictures. |
| `scripts/i18n.js` | The English texts. |
| `scripts/audio.js` | The sounds. |

`CLAUDE.md` describes how it all works in more detail.

## Status

A weekend project. Balance has only been checked with simulated battles, so some levels may be too easy or too hard.
