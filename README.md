# 🔥 Campfire Survival

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/sukamtiindrawati-dot/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/sukamtiindrawati-dot/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

One clearing. One fire. Five nights. **Campfire Survival** is an original
2D survival game that runs entirely offline in a desktop browser — no
network, no build step, just static files under `game/`.

You are a lone survivor in a pine clearing. By day you chop wood, pick
emberberries and break stone. By night the wolves come out of the dark, the
cold bites, and the only thing standing between you and the dark is the
campfire — and it is always burning down.

## How to survive

- **Gather** — Walk up to a pine, a berry bush or a rock and press **E**
  (or click it): +2 wood, +2 emberberries, +1 stone. Resources regrow.
- **Feed the fire** — Stand by the campfire and press **F** to throw wood
  on it. A strong fire keeps wolves at bay and keeps you warm; rain
  shrinks it. If the fire goes out at night, you freeze.
- **Eat and cook** — Hunger drains all the time. Press **Q** to eat berries
  (or roast meat, which also heals). Hunt bunnies or drive off wolves for
  raw meat, then press **C** by a lit fire to cook it.
- **Craft** — **1** torch (2 wood, wider light at night), **2** spear
  (2 wood + 1 stone, fight wolves with **SPACE**), **3** shelter
  (8 wood + 4 stone).
- **Win** — Build the shelter and survive until the next dawn: the rescue
  party follows your shelter smoke home. **Lose** — your health reaches
  zero, to hunger, cold or wolf bites.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| E / click | Gather nearby resource |
| F | Feed the fire (1 wood) |
| Q | Eat |
| C | Cook meat at the fire |
| SPACE / click | Swing at wolves, catch bunnies |
| 1 / 2 / 3 | Craft torch / spear / shelter |
| P | Pause · M mute · R restart · Enter start |

## The world

- A 100-second day/night cycle: bright days, orange dusk, starry nights
  where the firelight is your whole world.
- Weather: sudden rain that hisses the fire down.
- Wolves that spawn at night, circle a strong fire and charge when it is
  nearly out; bunnies that flee and can be caught for meat.
- A HUD in the same art as the world: health, hunger and fire-fuel bars,
  a sun/moon day dial, a live objective line and an 8-slot inventory.

## Play it

```sh
node serve.ts
# open http://localhost:8104/
```

Screenshots: `?shot=day`, `?shot=night` and `?shot=win` stage deterministic
scenes from the real game rules (see `game/src/scenes.js`).

## Layout

- `game/index.html` + `game/styles.css` — page and styling
- `game/src/tuning.js` — tuning numbers
- `game/src/rng.js` — seeded random (deterministic screenshots)
- `game/src/survival.js` — rules: gathering, fire, hunger, wolves, win/lose
- `game/src/draw.js` — canvas drawing: world, firelight, night, HUD
- `game/src/controls.js` — keyboard and mouse
- `game/src/sfx.js` — synthesised WebAudio sounds (no audio files)
- `game/src/scenes.js` — screenshot scenes played by a real autopilot
- `game/src/boot.js` — game loop and screens
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
