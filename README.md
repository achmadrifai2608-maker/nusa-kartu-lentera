# NUSA — Kartu Lentera

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/achmadrifai2608-maker/nusa-kartu-lentera/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/achmadrifai2608-maker/nusa-kartu-lentera/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder built for the make.fun competition
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
Sinta the lantern keeper climbs the drowned temple of Segara Wengi across an
8-floor branching map — battles with readable enemy intents, elites, rests, a
shadow merchant, mystery events, and Rangda waiting at the gate. Every name,
drawing and sound is invented for this game.

## Play

Open `game/index.html` in a desktop browser, or serve `game/` with any static
server (`node serve.ts`). No network, no build step, no assets.

- **Click a card** (or press **1–9**) to play it; click an enemy to target
- **E / Enter** — end turn · **D** — view deck · **M** — map
- Draft 1 of 3 cards after every battle; cards combine — oil a spirit, then
  ignite it; stack Block, then slam with it
- 24 cards, 7 spirits with intents, relics, potions, upgrades, a shop, events

## Hand in

`node main.ts` copies `game/` and `screenshots/` to `/output` and writes the
judge's `dossier.json` with the vendored make.fun library.
