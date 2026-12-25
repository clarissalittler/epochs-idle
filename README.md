# Epochs

An optimistic idle game about training friendly AI models. Each model you train
helps train the next one faster. When a model graduates it joins the Family Album
and keeps helping, and the Compute you built stays with you. Later you can found a
whole new Neolab, starting over with Inspiration upgrades that speed everything up.

Currencies: **Tokens** buy generators and Racks. **Ideas** come from Tokens earned
in the current run and buy Tricks and Learning Rate. **Wisdom** comes from training a
new model. **Inspiration** comes from founding a Neolab and is never lost.
**Kilowatts** come from the Datacenter's Solar Garden in real time and buy hardware
generations (a bigger Rack exponent), Prefab Racks and more solar. Nothing in the
Datacenter ever resets.

Research projects (opened by the second Neolab) run in real time, from 30 minutes to
3 days, and each unlocks something big.

After the first Neolab, each model studies a **Domain** (Music, Cooking, Gardening,
Astronomy, Storytelling, Tinkering). Graduating models give their Domain XP; levels
never reset and have no cap, and level 25 is Mastery. After the third Neolab,
**Breakthroughs** are challenge runs with odd rules (only 4 tiers, no Tricks, no Racks...)
that give permanent rewards over three tiers.

After 10 Neolabs, **Release Day** (the third reset) sends your models out into the
world. Neolabs, Inspiration and Neolab upgrades reset; research, Domains, the
Datacenter and Breakthrough rewards stay. It pays **Delight** (based on lifetime
Inspiration), which builds a little town whose buildings each add a new mechanic.
Numbers stop at 1e300 so nothing overflows; Release Day always arrives well before.

After the first Release Day, **Friendly Labs** post three daily requests and one weekly
one that pay **Goodwill**. Goodwill, Kilowatts and donated Album models build four
**Wonders** (once the town has a Lighthouse), each changing the game for good. After
5 and 10 Release Days the town can found Neolabs and hold Release Day on its own.

The Moon Lullaby opens the **Constellation Academy**: a star map of 12 worlds, each with
its own rule. Founding a campus starts over like a Release Day (without Delight) under
that rule; one run reaching the world's goal finishes it, earns **Starlight** and opens
its neighbours. Finished worlds give bonuses, doubled when linked to another finished
world.

Design doc: https://claude.ai/artifact/Y4raRuVURVG2wSHJDJHugG

## Play

```sh
npm install
npm run dev        # open the printed URL; add ?speed=50 to playtest faster, ?tab=neolab to open a tab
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
| `npm run sim -- 18` | Simulate 18 hours of play and print run and lab lengths |

## Not built yet

Model postcards and the daily question from the design
doc, and the Hands Off and Research Sprint Breakthroughs.
