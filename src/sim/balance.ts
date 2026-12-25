// Balance simulator: a simple greedy bot plays the game and reports run and lab lengths.
// Usage: npm run sim -- [hours=12] [verbose]
import { BUILDINGS, WORLDS, TRICKS, WISDOM_TREE, LAB_UPGRADES, RETRAIN_AT, NEOLAB_AT } from "../game/config";
import {
  newGame, step, buyTierMax, buyTrick, buyLearningRate, buyRack, rackCost, lrCost, ideas,
  tierUnlocked, racksUnlocked, canRetrain, wisdomGain, retrain, buyWisdom, canBuyWisdom, wisdomCost,
  chooseTrait, setTeacher, tap, canFoundNeolab, inspirationGain, foundNeolab, buyLab, canBuyLab, labCost,
  hasTree, researchAvailable, startResearch, setTeacher2, type GameState,
  datacenterUnlocked, buySolar, solarCost, buyHardware, nextHardware, buyPrefab, prefabCost, overclock,
  domainsUnlocked, setDomain, domainLevel,
  canRelease, delightGain, releaseDay, buyBuilding, buildingCost,
  contributeToWonder, donateModel, currentWonder, neolabTarget, building,
  academyUnlocked, worldOpen, visitWorld, buyStar,
} from "../game/engine";

const hours = Number(process.argv[2] ?? 12);
const verbose = process.argv.includes("verbose");
const DT = 0.5;
// Found a new lab once it would add at least this share of lifetime Inspiration.
const LAB_PATIENCE = Number(process.env.LAB_PATIENCE ?? 0.5);

function seeded(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** One step of "player" decisions. */
function shop(s: GameState) {
  // Ideas: Tricks first (cheapest first), then Learning Rate with what is left.
  for (const t of TRICKS) buyTrick(s, t.id);
  for (let k = 0; k < 50 && ideas(s) >= lrCost(s); k++) buyLearningRate(s);
  // Racks: invest in permanent compute when it costs under 5% of the bank.
  for (let k = 0; k < 20 && racksUnlocked(s) && rackCost(s) < s.tokens * 0.05; k++) buyRack(s);
  // Generators: highest tier first.
  for (let i = s.tiers.length - 1; i >= 0; i--) if (tierUnlocked(s, i)) buyTierMax(s, i);
}

const researchLog: string[] = [];
function startProjects(s: GameState) {
  // Research first: cheapest available project whenever a slot is free.
  for (const r of researchAvailable(s).sort((a, b) => a.cost - b.cost)) {
    if (startResearch(s, r.id)) researchLog.push(`| ${r.name} | ${(s.totalSeconds / 3600).toFixed(1)} | ${r.hours} |`);
  }
}

const dcLog: string[] = [];
const releaseRows: string[] = [];
const wonderLog: string[] = [];
const worldLog: string[] = [];
let worldsSeen = 0;
// ACADEMY_AT=<hours> hands the bot every Wonder at that time, to test the Constellation Academy
// without simulating the months it takes to build them.
const ACADEMY_AT = Number(process.env.ACADEMY_AT ?? Infinity);
// Study each Domain up to Mastery in this order.
const DOMAIN_ORDER = ["astronomy", "gardening", "tinkering", "storytelling", "music", "cooking"] as const;
function pickDomain(s: GameState) {
  if (!domainsUnlocked(s)) return;
  const next = DOMAIN_ORDER.find((d) => domainLevel(s, d) < 25) ?? "astronomy";
  if (s.domain !== next) setDomain(s, next);
}

function runDatacenter(s: GameState) {
  if (!datacenterUnlocked(s)) return;
  overclock(s);
  const t = (s.totalSeconds / 3600).toFixed(1);
  for (;;) {
    const hw = nextHardware(s);
    if (hw && s.kilowatts >= hw.cost) { buyHardware(s); dcLog.push(`| ${hw.name} | ${t} |`); continue; }
    const goal = hw ? hw.cost : Infinity;
    if (solarCost(s) <= Math.min(goal / 4, prefabCost(s)) && buySolar(s)) continue;
    if (prefabCost(s) <= goal / 3 && buyPrefab(s)) { dcLog.push(`| Prefab Racks ${s.prefab} | ${t} |`); continue; }
    if (!hw && solarCost(s) <= prefabCost(s) && buySolar(s)) continue;
    break;
  }
}

function spendWisdom(s: GameState) {
  startProjects(s);
  // One-time upgrades in list order, then the cheapest repeatable.
  for (let guard = 0; guard < 200; guard++) {
    const oneTime = WISDOM_TREE.find((w) => !w.costGrowth && canBuyWisdom(s, w.id));
    if (oneTime) { buyWisdom(s, oneTime.id); continue; }
    const rep = WISDOM_TREE.filter((w) => w.costGrowth && canBuyWisdom(s, w.id))
      .sort((a, b) => wisdomCost(s, a.id) - wisdomCost(s, b.id))[0];
    if (!rep) break;
    buyWisdom(s, rep.id);
  }
}

function spendInspiration(s: GameState) {
  for (let guard = 0; guard < 100; guard++) {
    const oneTime = LAB_UPGRADES.find((w) => !w.costGrowth && canBuyLab(s, w.id));
    if (oneTime) { buyLab(s, oneTime.id); continue; }
    const rep = LAB_UPGRADES.filter((w) => w.costGrowth && canBuyLab(s, w.id))
      .sort((a, b) => labCost(s, a.id) - labCost(s, b.id))[0];
    if (!rep) break;
    buyLab(s, rep.id);
  }
}

const s = newGame();
chooseTrait(s, "curious");
const rng = seeded(42);
const runRows: string[] = [];
const labRows: string[] = [];
let lastLog = 0;
let runInLab = 0;
let labStart = 0;
let inspirationTotal = 0;
let autoRuns = 0;
const fmt = (n: number) => (n < 1e4 ? n.toFixed(0) : n.toExponential(1));
const mins = (sec: number) => (sec / 60).toFixed(1);

while (s.totalSeconds < hours * 3600) {
  if (s.runSeconds < 30) tap(s), tap(s), tap(s); // a few taps per second early on
  const peakBefore = s.earnedThisRun;
  const runSecBefore = s.runSeconds;
  if (step(s, DT, rng)) {
    // Auto-Graduate fired inside the engine.
    autoRuns++;
    runInLab++;
    if (s.labsFounded === 0) runRows.push(`| ${runInLab} | ${mins(runSecBefore)} | ${mins(s.totalSeconds)} | ${fmt(peakBefore)} | auto | ${fmt(s.wisdomEarned)} | ${s.racks} |`);
    spendWisdom(s);
  }
  shop(s);
  if (!isFinite(s.tokens)) { console.log(`Overflow at ${mins(s.totalSeconds)} min`); break; }
  if (verbose && s.totalSeconds - lastLog >= 60) {
    lastLog = s.totalSeconds;
    console.log(`  t=${mins(s.runSeconds)}m tokens=${fmt(s.tokens)} ideas=${ideas(s)} lr=${s.lrLevel} racks=${s.racks} tiers=${s.tiers.map((t) => t.bought).join("/")}`);
  }

  // Release Day as soon as it pays Delight (or Neolabs can't go further); build the Lighthouse
  // first, then the cheapest building.
  if (canRelease(s) && (delightGain(s) > 0 || neolabTarget(s) > 1e299)) {
    const g = releaseDay(s, rng);
    releaseRows.push(`| ${s.releases} | ${(s.totalSeconds / 3600).toFixed(1)} | ${g} |`);
    for (;;) {
      const b = building(s, "lighthouse") === 0 ? BUILDINGS.find((x) => x.id === "lighthouse")!
        : [...BUILDINGS].sort((x, y) => buildingCost(s, x.id) - buildingCost(s, y.id))[0];
      if (!buyBuilding(s, b.id)) break;
    }
    inspirationTotal = 0;
    labStart = s.totalSeconds;
    runInLab = 0;
    spendWisdom(s);
    chooseTrait(s, s.traitChoices!.includes("curious") ? "curious" : s.traitChoices![0]);
    continue;
  }

  // Found a Neolab when it at least doubles lifetime Inspiration.
  if (canFoundNeolab(s) && inspirationGain(s) >= Math.max(1, inspirationTotal * LAB_PATIENCE)) {
    const g = inspirationGain(s);
    labRows.push(`| ${s.labsFounded + 1} | ${mins(s.totalSeconds - labStart)} | ${mins(s.totalSeconds)} | ${runInLab} | ${g} |`);
    foundNeolab(s, rng);
    inspirationTotal += g;
    labStart = s.totalSeconds;
    runInLab = 0;
    spendInspiration(s);
    spendWisdom(s);
    chooseTrait(s, s.traitChoices!.includes("curious") ? "curious" : s.traitChoices![0]);
    continue;
  }

  if (Math.floor(s.totalSeconds) % 60 === 0) {
    runDatacenter(s);
    pickDomain(s);
    const w = currentWonder(s);
    contributeToWonder(s);
    while (donateModel(s));
    if (s.totalSeconds >= ACADEMY_AT * 3600 && !academyUnlocked(s)) s.wonders = ["goodideas", "garden", "library", "moon"];
    if (academyUnlocked(s)) {
      if (s.worldsDone.length > worldsSeen) {
        worldsSeen = s.worldsDone.length;
        worldLog.push(`| ${WORLDS.find((w) => w.id === s.worldsDone[worldsSeen - 1])!.name} | finished | ${(s.totalSeconds / 3600).toFixed(1)} |`);
      }
      if (!s.world) {
        const next = WORLDS.filter((w) => worldOpen(s, w.id)).sort((a, b) => a.goal - b.goal)[0];
        if (next && visitWorld(s, next.id, rng)) worldLog.push(`| ${next.name} | visit | ${(s.totalSeconds / 3600).toFixed(1)} |`);
      }
      while (buyStar(s, "brighter") || buyStar(s, "charts") || buyStar(s, "comets"));
    }
    if (w && !currentWonder(s)?.id.includes(w.id) && s.wonders.includes(w.id)) wonderLog.push(`| ${w.name} | ${(s.totalSeconds / 3600).toFixed(1)} |`);
  }
  // Manual retraining (until Auto-Graduate is bought): when Wisdom at least doubles and the
  // run has had 5 minutes, or Wisdom gain would be 10x, or the run has dragged past 30 minutes.
  if (hasTree(s, "autograd")) continue;
  const gain = wisdomGain(s);
  const worth = (gain >= Math.max(1, s.wisdomEarned) && (s.runSeconds > 300 || s.album.length === 0)) ||
    gain >= 10 * Math.max(1, s.wisdomEarned) || (s.runSeconds > 1800 && gain > 0);
  if (canRetrain(s) && worth) {
    runInLab++;
    const runSec = s.runSeconds;
    const peak = s.earnedThisRun;
    const g = retrain(s, rng);
    if (s.labsFounded === 0) runRows.push(`| ${runInLab} | ${mins(runSec)} | ${mins(s.totalSeconds)} | ${fmt(peak)} | ${fmt(g)} | ${fmt(s.wisdomEarned)} | ${s.racks} |`);
    spendWisdom(s);
    chooseTrait(s, s.traitChoices!.includes("curious") ? "curious" : s.traitChoices![0]);
    setTeacher(s, 0);
    setTeacher2(s, 1);
  }
  if (Math.floor(s.totalSeconds) % 60 === 0) startProjects(s);
}

console.log(`Simulated ${hours} h. Train a New Model needs ${fmt(RETRAIN_AT)} Tokens; Found a Neolab needs ${fmt(NEOLAB_AT)} in one run.\n`);
console.log("First lab, run by run:\n");
console.log("| Run | Run length (min) | Total time (min) | Peak Tokens | Wisdom gained | Wisdom in lab | Racks |");
console.log("| --- | --- | --- | --- | --- | --- | --- |");
for (const r of runRows.slice(0, 40)) console.log(r);
if (runRows.length > 40) console.log(`| ... | ${runRows.length - 40} more runs | | | | | |`);
console.log("\nNeolabs founded:\n");
console.log("| Lab | Lab length (min) | Total time (min) | Models trained | Inspiration gained |");
console.log("| --- | --- | --- | --- | --- |");
for (const r of labRows) console.log(r);
console.log("\nResearch started:\n");
console.log("| Project | Started at (h) | Takes (h) |");
console.log("| --- | --- | --- |");
for (const r of researchLog) console.log(r);
console.log("\nDatacenter purchases:\n");
console.log("| Purchase | At (h) |");
console.log("| --- | --- |");
for (const r of dcLog) console.log(r);
console.log("\nRelease Days:\n");
console.log("| Release | At (h) | Delight gained |");
console.log("| --- | --- | --- |");
releaseRows.forEach((r, i) => { if (i < 20 || (i + 1) % 100 === 0) console.log(r); });
if (releaseRows.length > 20) console.log(`(${releaseRows.length} Release Days in all; after the first 20, every 100th is shown.)`);
console.log(`Town at the end: ${BUILDINGS.map((b) => `${b.name} ${s.town[b.id] ?? 0}`).join(", ")}.`);
console.log("\nWonders finished:\n");
console.log("| Wonder | At (h) |");
console.log("| --- | --- |");
for (const r of wonderLog) console.log(r);
console.log(`Goodwill unspent: ${s.goodwill}, wonder parts: ${JSON.stringify(s.wonderParts)}, kW ${s.kilowatts.toFixed(0)}, requests now: ${s.requests.map((r) => `${r.kind}${r.done ? " done" : ""}`).join(", ")}.`);
console.log("\nConstellation Academy:\n");
console.log("| World | Event | At (h) |");
console.log("| --- | --- | --- |");
for (const r of worldLog) console.log(r);
console.log(`Worlds finished: ${s.worldsDone.join(", ") || "none"}; Starlight left ${s.starlight}; star levels ${JSON.stringify(s.starLevels)}.`);
console.log(`\nDomain levels at the end: ${DOMAIN_ORDER.map((d) => `${d} ${domainLevel(s, d)}`).join(", ")}.`);
console.log(`\nDatacenter at the end: Solar Garden Lv ${s.solar}, ${s.kilowatts.toFixed(1)} kW banked, Prefab Lv ${s.prefab}.`);
console.log(`\nNow in lab ${s.labsFounded + 1}: ${runInLab} models, current run ${mins(s.runSeconds)} min, earned ${fmt(s.earnedThisRun)}. Auto-graduations: ${autoRuns}.`);
