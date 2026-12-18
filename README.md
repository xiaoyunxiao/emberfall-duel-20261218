# emberfall-duel-20261218

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/xiaoyunxiao/emberfall-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/xiaoyunxiao/emberfall-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duel** — an original card game of embers and tides. You are the
Ember Keeper; across the table sits the Ash Warden. Each of you defends 20
life with a 24-card deck spanning four suits — Ember, Tide, Thorn and Star.
Mana grows by one each turn: spend it on foxes, serpents, treants and
storm-spells, hide behind Guard creatures, strike early with Rush, and bring
the Warden's life to zero before your own hearth goes cold.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Pure static files, no network requests, no external assets: `game/index.html`
plus its stylesheet and ES modules under `game/src/` (`cards.js` the card
pool, `audio.js` WebAudio chimes, `main.js` state, AI, rendering and input).

Play with mouse or keyboard: click a glowing hand card to play it, click a
ready creature then a target to attack, End turn hands over to the Warden's
AI. Keys 1–7 play a hand card, E ends the turn, Esc cancels, R restarts,
M mutes, H shows help.

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game taken with
`?shot=play|title|win|loss&seed=7`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
