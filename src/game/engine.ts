// Pure game simulation. The UI and the balance simulator both drive this module;
// nothing here touches the DOM or the clock.
import {
  TIERS, MILESTONE_EVERY, LEARNING_RATE, RACKS, TRICKS, TRICKS_UNLOCK_AT, RETRAIN_AT, wisdomFor,
  ALBUM_BONUS_PER_CAPABILITY, TRAITS, TRAIT_STRENGTH, WISDOM_TREE, OFFLINE, WARM_START, TAP_TOKENS,
  MODEL_NAMES,
  type TrickId, type TraitId, type WisdomId,
} from "./config";

export interface Tier { bought: number; amount: number }
export interface Ancestor { name: string; trait: TraitId; capability: number }

export interface GameState {
  version: 1;
  tokens: number;
  earnedThisRun: number;
  runSeconds: number;
  tiers: Tier[];
  tricks: TrickId[];
  lrLevel: number;
  racks: number; // permanent
  wisdom: number; // unspent, permanent
  wisdomEarned: number; // lifetime total
  tree: WisdomId[]; // permanent
  album: Ancestor[]; // permanent
  model: { name: string; trait: TraitId | null };
  teacher: number | null; // index into album
  traitChoices: TraitId[] | null; // set while the player is picking a trait
  lastSeen: number; // ms timestamp, set by the caller
  totalSeconds: number;
}

export function newGame(now = 0): GameState {
  const s: GameState = {
    version: 1, tokens: 10, earnedThisRun: 0, runSeconds: 0,
    tiers: TIERS.map(() => ({ bought: 0, amount: 0 })),
    tricks: [], lrLevel: 0, racks: 0, wisdom: 0, wisdomEarned: 0, tree: [], album: [],
    model: { name: MODEL_NAMES[0], trait: null }, teacher: null, traitChoices: null,
    lastSeen: now, totalSeconds: 0,
  };
  return s;
}

// ---------- derived values ----------

const has = (s: GameState, id: TrickId) => s.tricks.includes(id);
export const hasTree = (s: GameState, id: WisdomId) => s.tree.includes(id);

/** Combined strength of a trait from the current model, the Teacher and the other ancestors. */
export function traitStrength(s: GameState, id: TraitId): number {
  let k = s.model.trait === id ? TRAIT_STRENGTH.current : 0;
  s.album.forEach((a, i) => {
    if (a.trait === id) k += i === s.teacher ? TRAIT_STRENGTH.teacher : TRAIT_STRENGTH.ancestor;
  });
  return k;
}

export const capability = (s: GameState) => (s.earnedThisRun < 1 ? 0 : Math.log10(s.earnedThisRun));

export function albumMultiplier(s: GameState): number {
  const sum = s.album.reduce((t, a) => t + a.capability, 0);
  return 1 + sum * ALBUM_BONUS_PER_CAPABILITY * (hasTree(s, "album") ? 1.5 : 1);
}

export function rackMultiplier(s: GameState): number {
  const per = RACKS.multPerRack * (has(s, "distill") ? 1 + 0.01 * s.lrLevel : 1);
  return Math.pow(per, s.racks);
}

export const speed = (s: GameState) =>
  Math.pow(LEARNING_RATE.speedPerLevel, s.lrLevel) *
  (hasTree(s, "warm") && s.runSeconds < WARM_START.seconds ? WARM_START.speed : 1);

export const globalMultiplier = (s: GameState) => rackMultiplier(s) * albumMultiplier(s);

/** Output multiplier for tier i (0-based), excluding global speed. */
export function tierMultiplier(s: GameState, i: number): number {
  const t = s.tiers[i];
  // Milestones add +100% each (×2, ×3, ×4...). Doubling would compound through the cascade.
  let m = 1 + Math.floor(t.bought / MILESTONE_EVERY);
  if (i === 0 && has(s, "coffee")) m *= 2;
  if (i === 1 && has(s, "flashcards")) m *= 2;
  if (has(s, "attention")) m *= 1 + 0.01 * t.bought;
  if (has(s, "curriculum") && i + 1 < s.tiers.length) m *= 1 + 0.05 * Math.floor(s.tiers[i + 1].bought / 10);
  if (i >= 4 && has(s, "muses")) m *= 3;
  if (i === 0) m *= 1 + 2 * traitStrength(s, "curious");
  if (i >= 4) m *= 1 + traitStrength(s, "dreamy");
  // Global boosts (Racks, Family Album) apply to Token output only. Applying them to every
  // tier would compound once per tier of the cascade and make growth run away.
  if (i === 0) m *= globalMultiplier(s);
  return m;
}

/** What tier i produces per second right now (Tokens for tier 0, units of tier i-1 otherwise). */
export function tierOutput(s: GameState, i: number): number {
  let out = s.tiers[i].amount * TIERS[i].rate * tierMultiplier(s, i) * speed(s);
  if (i === 0 && has(s, "synthetic")) out *= Math.max(1, Math.log10(Math.max(1, s.tokens)));
  return out;
}

export const tokensPerSecond = (s: GameState) => tierOutput(s, 0);

// ---------- costs ----------

function growth(s: GameState, i: number): number {
  const g = TIERS[i].costGrowth;
  return 1 + (g - 1) * Math.max(0.5, 1 - 0.02 * traitStrength(s, "thrifty"));
}
export const tierCost = (s: GameState, i: number) => TIERS[i].baseCost * Math.pow(growth(s, i), s.tiers[i].bought);
export const lrCost = (s: GameState) =>
  LEARNING_RATE.baseCost * Math.pow(LEARNING_RATE.costGrowth, s.lrLevel) *
  Math.max(0.2, 1 - 0.2 * traitStrength(s, "studious"));
export const rackCost = (s: GameState) => RACKS.baseCost * Math.pow(RACKS.costGrowth, s.racks);

// ---------- unlocks ----------

export const tierUnlocked = (s: GameState, i: number) =>
  s.earnedThisRun >= TIERS[i].unlockAt || s.tiers[i].bought > 0;
export const tricksUnlocked = (s: GameState) => s.earnedThisRun >= TRICKS_UNLOCK_AT || s.tricks.length > 0;
export const racksUnlocked = (s: GameState) => s.earnedThisRun >= RACKS.unlockAt || s.racks > 0;
export const canRetrain = (s: GameState) => s.earnedThisRun >= RETRAIN_AT;
export const wisdomGain = (s: GameState) => wisdomFor(s.earnedThisRun);

// ---------- actions ----------

function spend(s: GameState, cost: number): boolean {
  if (s.tokens < cost) return false;
  s.tokens -= cost;
  return true;
}

export function buyTier(s: GameState, i: number): boolean {
  if (!tierUnlocked(s, i) || !spend(s, tierCost(s, i))) return false;
  s.tiers[i].bought++;
  s.tiers[i].amount++;
  return true;
}

/** Buy as many of tier i as the Tokens allow (geometric series, no loop). */
export function buyTierMax(s: GameState, i: number): number {
  if (!tierUnlocked(s, i)) return 0;
  const c = tierCost(s, i);
  if (s.tokens < c) return 0;
  const g = growth(s, i);
  let n = Math.floor(Math.log(1 + (s.tokens * (g - 1)) / c) / Math.log(g));
  let total = (c * (Math.pow(g, n) - 1)) / (g - 1);
  if (total > s.tokens) { n--; total = (c * (Math.pow(g, n) - 1)) / (g - 1); }
  if (n <= 0 || !isFinite(total)) return buyTier(s, i) ? 1 : 0;
  s.tokens = Math.max(0, s.tokens - total);
  s.tiers[i].bought += n;
  s.tiers[i].amount += n;
  return n;
}

export function buyTrick(s: GameState, id: TrickId): boolean {
  const def = TRICKS.find((t) => t.id === id)!;
  if (has(s, id) || !tricksUnlocked(s) || !spend(s, def.cost)) return false;
  s.tricks.push(id);
  return true;
}

export function buyLearningRate(s: GameState): boolean {
  if (!tricksUnlocked(s) || !spend(s, lrCost(s))) return false;
  s.lrLevel++;
  return true;
}

export function buyRack(s: GameState): boolean {
  if (!racksUnlocked(s) || !spend(s, rackCost(s))) return false;
  s.racks++;
  return true;
}

export function tap(s: GameState): number {
  const gain = TAP_TOKENS * (1 + 9 * traitStrength(s, "chatty")) * globalMultiplier(s);
  s.tokens += gain;
  s.earnedThisRun += gain;
  return gain;
}

export function buyWisdom(s: GameState, id: WisdomId): boolean {
  const def = WISDOM_TREE.find((w) => w.id === id)!;
  if (hasTree(s, id) || s.wisdom < def.cost) return false;
  if (def.requires && !hasTree(s, def.requires)) return false;
  s.wisdom -= def.cost;
  s.tree.push(id);
  return true;
}

/** Graduate the current model and start a fresh run. Returns the Wisdom gained. */
export function retrain(s: GameState, rng: () => number = Math.random): number {
  if (!canRetrain(s)) return 0;
  const gain = wisdomGain(s);
  s.album.push({ name: s.model.name, trait: s.model.trait ?? "curious", capability: capability(s) });
  s.wisdom += gain;
  s.wisdomEarned += gain;
  resetRun(s);
  s.model = { name: MODEL_NAMES[s.album.length % MODEL_NAMES.length] + (s.album.length >= MODEL_NAMES.length ? ` ${Math.floor(s.album.length / MODEL_NAMES.length) + 1}` : ""), trait: null };
  s.traitChoices = drawTraits(hasTree(s, "draft") ? 4 : 3, rng);
  return gain;
}

function resetRun(s: GameState) {
  const keepLr = hasTree(s, "muscle") ? Math.floor(s.lrLevel * 0.1) : 0;
  s.tokens = 10;
  s.earnedThisRun = 0;
  s.runSeconds = 0;
  s.tiers = TIERS.map(() => ({ bought: 0, amount: 0 }));
  s.tricks = hasTree(s, "keepcoffee") ? s.tricks.filter((t) => t === "coffee" || t === "flashcards") : [];
  s.lrLevel = keepLr;
  if (hasTree(s, "headstart")) {
    s.tiers[0] = { bought: 10, amount: 10 };
    s.tokens = 100;
  }
}

export function drawTraits(n: number, rng: () => number): TraitId[] {
  const pool = TRAITS.map((t) => t.id);
  const out: TraitId[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

export function chooseTrait(s: GameState, id: TraitId) {
  if (s.traitChoices && !s.traitChoices.includes(id)) return;
  s.model.trait = id;
  s.traitChoices = null;
}

export function setTeacher(s: GameState, index: number | null) {
  s.teacher = index !== null && index >= 0 && index < s.album.length ? index : null;
}

// ---------- time ----------

function runAutobuyers(s: GameState) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (hasTree(s, `auto${i + 1}` as WisdomId)) buyTierMax(s, i);
  }
}

/** Advance the game by dt seconds (keep dt small, e.g. 0.05 to 1). */
export function step(s: GameState, dt: number) {
  for (let i = s.tiers.length - 1; i >= 0; i--) {
    const out = tierOutput(s, i) * dt;
    if (out <= 0) continue;
    if (i === 0) {
      s.tokens += out;
      s.earnedThisRun += out;
    } else {
      s.tiers[i - 1].amount += out;
    }
  }
  s.runSeconds += dt;
  s.totalSeconds += dt;
  runAutobuyers(s);
}

export const offlineEfficiency = (s: GameState) =>
  (has(s, "nap") ? 1 : OFFLINE.baseEfficiency) * (1 + traitStrength(s, "patient"));
export const offlineCapSeconds = (s: GameState) =>
  (hasTree(s, "night") ? OFFLINE.nightCapHours : OFFLINE.baseCapHours) * 3600;

/** Catch up after the app was closed. Returns Tokens earned while away. */
export function catchUp(s: GameState, awaySeconds: number): number {
  const secs = Math.min(Math.max(0, awaySeconds), offlineCapSeconds(s)) * offlineEfficiency(s);
  const before = s.earnedThisRun;
  const steps = Math.min(2000, Math.max(1, Math.ceil(secs)));
  const dt = secs / steps;
  for (let k = 0; k < steps; k++) step(s, dt);
  return s.earnedThisRun - before;
}
