// Balance simulator: a simple greedy bot plays the game and reports run lengths.
// Usage: npm run sim -- [hours=6] [verbose]
import { TRICKS, WISDOM_TREE, RETRAIN_AT } from "../game/config";
import {
  newGame, step, buyTierMax, buyTrick, buyLearningRate, buyRack, tierCost, lrCost, rackCost,
  tierUnlocked, tricksUnlocked, racksUnlocked, canRetrain, wisdomGain, retrain, buyWisdom,
  chooseTrait, setTeacher, tap, type GameState,
} from "../game/engine";

const hours = Number(process.argv[2] ?? 6);
const verbose = process.argv.includes("verbose");
const DT = 0.5;

function seeded(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** One second of "player" decisions. */
function shop(s: GameState) {
  // Tricks first: they are one-time and cheap for their effect.
  for (const t of TRICKS) if (s.tokens >= t.cost) buyTrick(s, t.id);
  // Racks: invest in permanent compute when it costs under 5% of the bank.
  for (let k = 0; k < 20 && racksUnlocked(s) && rackCost(s) < s.tokens * 0.05; k++) buyRack(s);
  // Learning Rate when cheaper than the cheapest generator x 3.
  for (let guard = 0; guard < 50; guard++) {
    let cheapest = Infinity;
    for (let i = 0; i < s.tiers.length; i++) if (tierUnlocked(s, i)) cheapest = Math.min(cheapest, tierCost(s, i));
    if (tricksUnlocked(s) && lrCost(s) < cheapest * 3 && buyLearningRate(s)) continue;
    break;
  }
  // Generators: highest tier first.
  for (let i = s.tiers.length - 1; i >= 0; i--) if (tierUnlocked(s, i)) buyTierMax(s, i);
}

function spendWisdom(s: GameState) {
  let bought = true;
  while (bought) {
    bought = false;
    for (const w of WISDOM_TREE) if (buyWisdom(s, w.id)) bought = true;
  }
}

const s = newGame();
chooseTrait(s, "curious");
const rng = seeded(42);
const rows: string[] = [];
let lastLog = 0;
const fmt = (n: number) => (n < 1e4 ? n.toFixed(0) : n.toExponential(1));
const mins = (sec: number) => (sec / 60).toFixed(1);

while (s.totalSeconds < hours * 3600) {
  if (s.runSeconds < 30) tap(s), tap(s), tap(s); // a few taps per second early on
  step(s, DT);
  shop(s);
  if (verbose && s.totalSeconds - lastLog >= 10) {
    lastLog = s.totalSeconds;
    console.log(`  t=${mins(s.runSeconds)}m tokens=${fmt(s.tokens)} earned=${fmt(s.earnedThisRun)} lr=${s.lrLevel} racks=${s.racks} tiers=${s.tiers.map((t) => t.bought).join("/")}`);
  }
  // Retrain when it at least doubles lifetime Wisdom, or the run has dragged past 30 minutes.
  const gain = wisdomGain(s);
  // A patient player: retrain when Wisdom at least doubles and the run has had 5 minutes,
  // or when Wisdom gain would be 10x, or when the run has dragged past 30 minutes.
  const worth = (gain >= Math.max(1, s.wisdomEarned) && (s.runSeconds > 300 || s.album.length === 0)) ||
    gain >= 10 * Math.max(1, s.wisdomEarned) || (s.runSeconds > 1800 && gain > 0);
  if (!isFinite(s.tokens)) { console.log(`Overflow at ${mins(s.totalSeconds)} min`); break; }
  if (canRetrain(s) && worth) {
    const run = s.album.length + 1;
    const runSec = s.runSeconds;
    const peak = s.earnedThisRun;
    const g = retrain(s, rng);
    rows.push(`| ${run} | ${mins(runSec)} | ${mins(s.totalSeconds)} | ${fmt(peak)} | ${g} | ${s.wisdomEarned} | ${s.racks} |`);
    spendWisdom(s);
    chooseTrait(s, s.traitChoices!.includes("curious") ? "curious" : s.traitChoices![0]);
    setTeacher(s, 0);
  }
}

console.log(`Simulated ${hours} h. First retrain needs ${fmt(RETRAIN_AT)} Tokens.\n`);
console.log("| Run | Run length (min) | Total time (min) | Peak Tokens | Wisdom gained | Wisdom total | Racks |");
console.log("| --- | --- | --- | --- | --- | --- | --- |");
for (const r of rows) console.log(r);
console.log(`\nCurrent run: ${mins(s.runSeconds)} min, earned ${fmt(s.earnedThisRun)}, tree: ${s.tree.join(", ")}`);
