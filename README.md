# makefun-lullock

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/cashbags/makefun-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/cashbags/makefun-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Mothlight — a slow puzzle for the edge of sleep.** Four lantern rings turn
above a small house at dusk, each carrying three moths. Settle a ring so its
moths find their glow-windows and the evening deepens one phase — Dusk Falls,
First Star, Moth Hour, Deep Blue, Last Light — while the generated sound
quiets with it. When all four rings rest, a 4-7-8 breathing cue (four rounds,
about 76 seconds) closes the session. Nothing to win, nothing to lose: no
score, no timer, no fail state, no fast action.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve-standalone.mjs   # serves game/ on http://localhost:8080
```

Drag a ring to turn it, or press `1–4` to pick a ring and `←` `→` to turn it
slowly. Press `Space` to begin, and again when all four rings rest to start
breathing. Sound is generated in the browser with WebAudio (a low drone,
night wind, sparse chimes) — no audio files, no network, ever.

## The entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real browser captures (Playwright +
Chromium, `node scripts/capture.mjs`), staged with `?shot=` at seed 1:
evening light, mid-session dusk (the cover), near-dark with all rings
settled, and the breathing cue. The logic is headless-tested with
`node scripts/test-world.mjs` (a full session: settle all four rings, breathe
four rounds, done — 16 checks).

## Build with make.fun

Built for the
[u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?ref=qrg7fvky)
competition on [make.fun](https://make.fun/?ref=qrg7fvky) — build Lullock, a
bedtime puzzle that dims you to sleep.
