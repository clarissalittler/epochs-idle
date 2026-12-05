# Epochs

An optimistic idle game about training friendly AI models. Each model you train
helps train the next one faster. When a model graduates it joins the Family Album
and keeps helping, and the Compute you built stays with you.

Design doc: https://claude.ai/artifact/Y4raRuVURVG2wSHJDJHugG

## Play

```sh
npm install
npm run dev        # open the printed URL; add ?speed=50 to playtest faster
```

On Android, open the deployed site in Chrome and choose "Add to Home screen" to
install it as an app. It works offline after the first load.

## Code layout

- `src/game/config.ts`: every tunable number (tiers, costs, tricks, Wisdom tree, traits)
- `src/game/engine.ts`: the pure simulation, shared by the game and the simulator
- `src/sim/balance.ts`: balance simulator (`npm run sim -- <hours>`), results in `docs/balance.md`
- `src/ui/`: the web UI (plain TypeScript and DOM)
- `public/`: PWA manifest, service worker and icon

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Typecheck and build to `dist/` |
| `npm test` | Unit tests for the engine |
| `npm run sim -- 6` | Simulate 6 hours of play and print run lengths |

## Not built yet

Release Day (layer 2), Breakthrough challenges, model postcards and the daily
question from the design doc.
