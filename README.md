# Emberfall Vale — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/xoman222-max/survival-game-a-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/xoman222-max/survival-game-a-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Vale** — the last hearth went out. Yours must not. A complete top-down
survival game in a desktop browser: chop, mine, craft, build, eat, stay warm,
and survive the wolves and wraiths that own the night.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/index.html` plus its ES modules under
`game/src/`. Or open `game/index.html` directly in desktop Chrome.

## How to play

- **WASD** move · **mouse** aim · **click** chop / mine / fight
- **Shift** sprint · **E** eat food / relight a drowned campfire
- **Q** crafting · **B** build · **I** backpack · **1–5** hotbar · **H** help · **R** retry after death

## The survival loop

- **Day/night cycle** — a 4-minute day. Gather and build by daylight; at night the
  dark closes in, campfires and torches are your only light, and the threats come out.
- **Needs** — health, hunger, warmth and stamina. Hunger drains; cold bites at
  night, in rain and in storms; a lit campfire restores warmth. Eat to heal.
- **Weather** — clear, rain, fog and storm. Rain can drown an unprotected campfire;
  storms bring lightning; fog hides what is hunting you.
- **Gathering** — 7 node types: pine, oak, rock, berry bush, mushroom patch,
  iron vein, coal vein. 3 animals to hunt: rabbit, deer, boar.
- **Crafting — 15 recipes in 3 tiers**: tier 1 by hand (torch, wooden axe, spear,
  bandage); tier 2 at a workbench (stone axe, pickaxe, sword, bow, arrows, hide
  armour, cooked meat); tier 3 at a furnace (iron ingots, iron axe, pickaxe, sword).
  Wood → stone tools → iron tools: every tier needs the one before it.
- **Building — 7 structures**: campfire, workbench, furnace, wood wall, wood floor,
  storage chest, torch post. Walls block wolves and wraiths; the fire cooks and warms.
- **Threats** — wolves hunt at dusk, wraiths rise at night and shoot shadow bolts
  (they burn away at dawn), boars charge when cornered.
- **Quests** — a 6-step quest chain from first wood to first iron ingot, with a
  live log, a minimap, and a stats strip (crafted / built / kills).

## Files

- `main.ts` — the make.fun hand-in program (Node 22, standard library only)
- `game/` — the playable game: `index.html` + `src/` (config, random, items,
  world, render, input, shots, main — one clear job each)
- `screenshots/` — 4 real renders of the game: the cover is a golden-afternoon
  base with the crafting panel open, then night, storm and foggy dawn
- `vendor/makefun-game.ts` — the kit's library, copied unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=eager-lynx-93&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
