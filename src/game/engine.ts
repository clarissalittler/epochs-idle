// Pure game simulation. The UI and the balance simulator both drive this module;
// nothing here touches the DOM or the clock.
import {
  TIERS, MILESTONE_EVERY, LEARNING_RATE, RACKS, TRICKS, TRICKS_UNLOCK_AT, RETRAIN_AT, wisdomFor,
  ALBUM_BONUS_PER_CAPABILITY, TRAITS, TRAIT_STRENGTH, WISDOM_TREE, OFFLINE, WARM_START, TAP_TOKENS,
  MODEL_NAMES, IDEAS_EXPONENT, NEOLAB_AT, NEOLAB_STEP, inspirationFor, LAB_UPGRADES, LAB_NAMES,
  RESEARCH, RESEARCH_UNLOCK_LABS, RESEARCH_BASE_SLOTS, SOLAR, HARDWARE, COOLING, PREFAB,
  DOMAIN_XP, domainLevelCost, BREAKTHROUGHS, BREAKTHROUGH_UNLOCK_LABS,
  RELEASE, delightFor, NUMBER_CEILING, AUTO_FOUND_AT, AUTO_RELEASE_AT, BUILDINGS, REQUESTS, FRIENDLY_LABS, WONDERS, DOMAINS, WORLDS, STAR_UPGRADES, STARLIGHT_PER_WORLD_PER_DAY,
  type DomainId, type BreakthroughId, type BuildingId, type RequestKind, type WonderId, type WorldId, type StarUpgradeId,
  type TrickId, type TraitId, type WisdomId, type LabId, type ResearchId,
} from "./config";

export interface Tier { bought: number; amount: number }
export interface Ancestor { name: string; trait: TraitId; capability: number }
export interface Request {
  kind: RequestKind;
  lab: string; // which friendly lab asked
  target: number;
  progress: number;
  reward: number; // Goodwill
  domain?: DomainId;
  weekly: boolean;
  done: boolean;
}
export interface Project { id: ResearchId; left: number } // seconds of real time left

export interface GameState {
  version: 2;
  // ----- this run -----
  tokens: number;
  earnedThisRun: number;
  ideasSpent: number;
  runSeconds: number;
  tiers: Tier[];
  tricks: TrickId[];
  lrLevel: number;
  model: { name: string; trait: TraitId | null };
  traitChoices: TraitId[] | null; // set while the player is picking a trait
  // ----- this lab (reset by founding a Neolab) -----
  racks: number;
  wisdom: number; // unspent
  wisdomEarned: number; // earned in this lab
  tree: WisdomId[];
  treeLevels: Partial<Record<WisdomId, number>>; // repeatable Wisdom upgrades
  album: Ancestor[];
  teacher: number | null; // index into album
  teacher2: number | null; // second Teacher (Longer Attention research)
  autoGraduate: boolean;
  bestRun: number; // most Tokens earned in one run in this lab
  // ----- forever -----
  inspiration: number; // unspent
  lab: LabId[];
  labLevels: Partial<Record<LabId, number>>;
  labsFounded: number;
  research: ResearchId[]; // finished projects
  projects: Project[]; // running projects
  autobuyShare: number; // 0.1 to 1, share of Tokens autobuyers may spend (Teaching Assistants)
  // Datacenter (forever)
  kilowatts: number;
  solar: number; // Solar Garden level
  hardware: number; // index into HARDWARE
  prefab: number; // Prefab Racks level
  overclockLeft: number; // real seconds
  cooldownLeft: number; // real seconds
  // Domains (forever; the choice sticks from model to model)
  domain: DomainId | null;
  domains: Partial<Record<DomainId, { level: number; xp: number }>>;
  // Breakthroughs (cleared tiers are forever; a challenge lasts one run)
  breakthroughs: Partial<Record<BreakthroughId, number>>;
  challenge: { id: BreakthroughId; tier: number } | null;
  challengeNote: string | null;
  // Release Day and the town (the town is forever)
  releases: number;
  delight: number; // unspent
  inspirationLifetime: number; // all Inspiration ever earned
  delightEarned: number; // all Delight ever earned
  town: Partial<Record<BuildingId, number>>;
  autoFound: boolean;
  autoRelease: boolean;
  // Friendly Labs and Wonders (forever)
  clock: number; // real seconds since the game began, for daily and weekly requests
  bestEver: number; // most Tokens earned in one run, ever
  goodwill: number;
  requests: Request[];
  requestDay: number;
  requestWeek: number;
  wonderParts: Partial<Record<WonderId, { goodwill: number; kw: number; models: number }>>;
  wonders: WonderId[]; // finished
  // Constellation Academy (forever)
  world: WorldId | null; // the world being visited
  worldsDone: WorldId[];
  starlight: number;
  starLevels: Partial<Record<StarUpgradeId, number>>;
  lastSeen: number; // ms timestamp, set by the caller
  totalSeconds: number;
}

export function newGame(now = 0): GameState {
  return {
    version: 2, tokens: 10, earnedThisRun: 0, ideasSpent: 0, runSeconds: 0,
    tiers: TIERS.map(() => ({ bought: 0, amount: 0 })),
    tricks: [], lrLevel: 0,
    model: { name: MODEL_NAMES[0], trait: null }, traitChoices: null,
    racks: 0, wisdom: 0, wisdomEarned: 0, tree: [], treeLevels: {}, album: [], teacher: null, teacher2: null,
    autoGraduate: true, bestRun: 0,
    inspiration: 0, lab: [], labLevels: {}, labsFounded: 0,
    research: [], projects: [], autobuyShare: 1,
    kilowatts: 0, solar: 1, hardware: 0, prefab: 0, overclockLeft: 0, cooldownLeft: 0,
    domain: null, domains: {}, breakthroughs: {}, challenge: null, challengeNote: null,
    releases: 0, delight: 0, inspirationLifetime: 0, delightEarned: 0, town: {}, autoFound: false, autoRelease: false,
    clock: 0, bestEver: 0, goodwill: 0, requests: [], requestDay: -1, requestWeek: -1, wonderParts: {}, wonders: [],
    world: null, worldsDone: [], starlight: 0, starLevels: {},
    lastSeen: now, totalSeconds: 0,
  };
}

// ---------- ownership helpers ----------

const has = (s: GameState, id: TrickId) => s.tricks.includes(id) && !tricksOff(s);
const tricksOff = (s: GameState) => inChallenge(s, "nocoffee") || onWorld(s, "windy");
/** Visiting a world (the Lullaby Star carries the rules of Low Gravity, Foggy Hollow and Long Night too). */
export const onWorld = (s: GameState, id: WorldId) =>
  s.world === id || (s.world === "lullaby" && (id === "lowgravity" || id === "foggy" || id === "longnight"));
export const worldDone = (s: GameState, id: WorldId) => s.worldsDone.includes(id);
/** A finished world's bonus power: 0 if not finished, 1, or 2 when linked to another finished world. */
export function worldPower(s: GameState, id: WorldId): number {
  if (!worldDone(s, id)) return 0;
  if (worldDone(s, "lullaby")) return 2;
  return WORLDS.find((w) => w.id === id)!.links.some((l) => worldDone(s, l)) ? 2 : 1;
}
export const starLevel = (s: GameState, id: StarUpgradeId) => s.starLevels[id] ?? 0;
/** A Breakthrough pauses Auto-Graduate and town automation (a world visit lasts through resets, so it doesn't). */
export const inSpecialRun = (s: GameState) => s.challenge !== null;
export const building = (s: GameState, id: BuildingId) => s.town[id] ?? 0;
/** Neolabs founded, counting every one before a Release Day as "many" for unlocks. */
const labsEver = (s: GameState) => (s.releases > 0 ? Infinity : s.labsFounded);
export const hasWonder = (s: GameState, id: WonderId) => s.wonders.includes(id);
export const inChallenge = (s: GameState, id: BreakthroughId) => s.challenge?.id === id;
export const cleared = (s: GameState, id: BreakthroughId) => s.breakthroughs[id] ?? 0;
export const domainLevel = (s: GameState, id: DomainId) => s.domains[id]?.level ?? 0;
/** Perk strength: the level, doubled once the Domain is Mastered. */
export const domainPower = (s: GameState, id: DomainId) => {
  const l = domainLevel(s, id);
  return l >= DOMAIN_XP.mastery ? 2 * l : l;
};
export const hasTree = (s: GameState, id: WisdomId) => s.tree.includes(id);
export const treeLevel = (s: GameState, id: WisdomId) => s.treeLevels[id] ?? 0;
export const hasLab = (s: GameState, id: LabId) => s.lab.includes(id);
export const labLevel = (s: GameState, id: LabId) => s.labLevels[id] ?? 0;
export const hasResearch = (s: GameState, id: ResearchId) => s.research.includes(id);

/** Combined strength of a trait from the current model, the Teacher and the other ancestors. */
export function traitStrength(s: GameState, id: TraitId): number {
  let k = s.model.trait === id ? TRAIT_STRENGTH.current : 0;
  const teacher = hasTree(s, "strongteacher") ? 1 : TRAIT_STRENGTH.teacher;
  s.album.forEach((a, i) => {
    if (a.trait !== id) return;
    const isTeacher = i === s.teacher || (hasResearch(s, "attention2") && i === s.teacher2);
    k += isTeacher ? teacher : TRAIT_STRENGTH.ancestor;
    // Trait Genetics: the model also carries its (first) Teacher's trait at full strength.
    if (i === s.teacher && hasResearch(s, "genetics")) k += 1;
  });
  return k;
}

// ---------- derived values ----------

export const capability = (s: GameState) => (s.earnedThisRun < 1 ? 0 : Math.log10(s.earnedThisRun));

export function albumMultiplier(s: GameState): number {
  const sum = s.album.reduce((t, a) => t + a.capability, 0);
  const boost = (hasTree(s, "album") ? 1.5 : 1) * (1 + 0.25 * treeLevel(s, "memories"));
  if (inChallenge(s, "lonely")) return 1;
  return 1 + sum * ALBUM_BONUS_PER_CAPABILITY * boost * (1 + 0.1 * domainPower(s, "storytelling")) *
    (1 + 0.5 * cleared(s, "lonely")) * (onWorld(s, "ocean") ? 3 : 1) * Math.pow(1.5, worldPower(s, "ocean"));
}

/**
 * Racks: (1 + per × racks) ^ RACKS.power. A polynomial in the Rack count stays safe because
 * Racks grow with the log of Tokens; compounding (per ^ racks) made runs blow up.
 */
export function rackMultiplier(s: GameState): number {
  if (inChallenge(s, "unplugged") || onWorld(s, "ocean")) return 1;
  const per = (hasTree(s, "lasting") ? RACKS.lastingAdd : RACKS.addPerRack) + 0.25 * cleared(s, "unplugged") +
    0.25 * worldPower(s, "comet");
  const racks = s.racks * (s.overclockLeft > 0 ? COOLING.rackFactor : 1) * (onWorld(s, "comet") ? 0.5 : 1);
  return Math.pow(1 + per * racks, rackPower(s)) * (has(s, "distill") ? 1 + 0.01 * s.lrLevel : 1);
}

export const rackPower = (s: GameState) => HARDWARE[s.hardware]?.power ?? RACKS.power;

export const lrPerLevel = (s: GameState) => {
  const music = domainPower(s, "music");
  const base = (hasLab(s, "openoffice") ? LEARNING_RATE.openOfficeSpeed : LEARNING_RATE.speedPerLevel) +
    0.04 * music / (music + 20) + 0.01 * worldPower(s, "windy");
  return onWorld(s, "windy") ? 1 + 2 * (base - 1) : base;
};

export const speed = (s: GameState) => (onWorld(s, "longnight") ? 0.5 : 1) * baseSpeed(s);
const baseSpeed = (s: GameState) =>
  Math.pow(lrPerLevel(s), s.lrLevel) *
  (hasTree(s, "warm") && s.runSeconds < WARM_START.seconds ? WARM_START.speed : 1);

/** Boosts that apply to Token output only (applying them per tier would compound through the cascade). */
export const globalMultiplier = (s: GameState) =>
  rackMultiplier(s) * albumMultiplier(s) *
  (1 + treeLevel(s, "roots")) * Math.pow(3, labLevel(s, "alumni")) * (inChallenge(s, "overthinker") ? 1e-3 : 1) *
  (onWorld(s, "twinsuns") ? 2 : 1) * Math.pow(2, worldPower(s, "twinsuns")) * (onWorld(s, "meadow") ? 100 : 1) *
  Math.pow(10, starLevel(s, "brighter"));

export const milestoneEvery = (s: GameState) =>
  hasResearch(s, "maestro") ? (has(s, "bigbatch") ? 12 : 15) : has(s, "bigbatch") ? 20 : MILESTONE_EVERY;

export const tiersUnlocked = (s: GameState) => TIERS.filter((_, i) => tierUnlocked(s, i)).length;

const TIER_TRICK: Partial<Record<number, TrickId>> = {
  0: "coffee", 1: "flashcards", 2: "rubberduck", 3: "officehours", 4: "peerreview", 5: "dreamjournal", 6: "stargazing",
};

/** Output multiplier for tier i (0-based), excluding speed. */
export function tierMultiplier(s: GameState, i: number): number {
  const t = s.tiers[i];
  // Milestones add +100% each (×2, ×3, ×4...). Doubling would compound through the cascade.
  let m = 1 + Math.floor(t.bought / milestoneEvery(s));
  const trick = TIER_TRICK[i];
  if (trick && has(s, trick)) m *= 2;
  if (has(s, "attention")) m *= 1 + 0.01 * t.bought;
  if (has(s, "curriculum") && i + 1 < s.tiers.length) m *= 1 + 0.05 * Math.floor(s.tiers[i + 1].bought / 10);
  if (i >= 4 && has(s, "muses")) m *= 3;
  if (i === 0) m *= 1 + 2 * traitStrength(s, "curious");
  if (i >= 4) m *= 1 + traitStrength(s, "dreamy");
  if (hasResearch(s, "experts")) m *= 1 + 0.5 * tiersUnlocked(s);
  if (i >= 4) m *= 1 + 0.1 * domainPower(s, "astronomy");
  if (onWorld(s, "lowgravity")) m *= i >= 4 ? 10 : 0.1;
  if (i >= 4) m *= Math.pow(3, worldPower(s, "lowgravity"));
  if (i < 6) m *= Math.pow(2, worldPower(s, "tinymoon"));
  if (i < 4) m *= Math.pow(2, cleared(s, "tiny"));
  if (i === 0) m *= globalMultiplier(s);
  return m;
}

/** What tier i produces per second right now (Tokens for tier 0, units of tier i-1 otherwise). */
export function tierOutput(s: GameState, i: number): number {
  let out = s.tiers[i].amount * TIERS[i].rate * tierMultiplier(s, i) * speed(s);
  if (i === 0 && has(s, "synthetic")) out *= Math.max(1, Math.log10(Math.max(1, s.tokens)));
  // Cap before the power so a huge (or overflowing) raw rate can't skip a world's exponent.
  out = Math.min(out, NUMBER_CEILING);
  if (i === 0 && out > 1) out = Math.pow(out, scalingPower(s));
  return Math.min(out, NUMBER_CEILING);
}

/** Scaling Laws: Token output is raised to this power. */
export const scalingPower = (s: GameState) =>
  (1 + 0.05 * labLevel(s, "scaling")) * (s.world ? WORLDS.find((w) => w.id === s.world)!.dilation : 1);

export const endowmentWisdom = (s: GameState) => {
  const l = labLevel(s, "endowment");
  return l === 0 ? 0 : 50 * Math.pow(2, l - 1);
};

export const tokensPerSecond = (s: GameState) => tierOutput(s, 0);

// ---------- Ideas ----------

export const ideasMultiplier = (s: GameState) =>
  (hasTree(s, "quickstudy") ? 1.5 : 1) * Math.pow(1.25, treeLevel(s, "curiousminds")) *
  Math.pow(1.5, labLevel(s, "ideafactory")) * (1 + 0.1 * domainPower(s, "gardening")) *
  Math.pow(2, cleared(s, "overthinker")) * (inChallenge(s, "overthinker") ? 10 : 1) *
  (onWorld(s, "foggy") ? 2 : 1) * Math.pow(2, worldPower(s, "foggy")) * (onWorld(s, "aurora") ? 0.01 : 1);

const giftIdeas = (s: GameState) => (hasTree(s, "gifts") ? 10 : 0);
export const ideasExponent = (s: GameState) =>
  (hasResearch(s, "incubator") ? 0.28 : IDEAS_EXPONENT) + 0.01 * cleared(s, "nocoffee") +
  (hasWonder(s, "goodideas") ? 0.02 : 0);

/** Ideas earned so far this run, from Tokens earned (spending Tokens never lowers it). */
export const ideasEarned = (s: GameState) =>
  Math.floor(ideasMultiplier(s) * Math.pow(Math.max(0, s.earnedThisRun), ideasExponent(s))) + giftIdeas(s);
export const ideas = (s: GameState) => Math.max(0, ideasEarned(s) - s.ideasSpent);

/** Tokens earned this run at which the next Idea arrives. */
export function tokensForNextIdea(s: GameState): number {
  const next = ideasEarned(s) - giftIdeas(s) + 1;
  return Math.pow(next / ideasMultiplier(s), 1 / ideasExponent(s));
}

// ---------- costs ----------

function growth(s: GameState, i: number): number {
  const g = TIERS[i].costGrowth;
  return 1 + (g - 1) * Math.max(0.5, 1 - 0.02 * traitStrength(s, "thrifty"));
}
export const tierCost = (s: GameState, i: number) =>
  TIERS[i].baseCost * Math.pow(growth(s, i), s.tiers[i].bought) * (onWorld(s, "crystal") ? 2 : 1) *
  Math.pow(0.8, worldPower(s, "crystal"));
export const lrCost = (s: GameState) =>
  Math.ceil(LEARNING_RATE.baseCost * Math.pow(LEARNING_RATE.costGrowth, s.lrLevel) *
  Math.max(0.2, 1 - 0.2 * traitStrength(s, "studious")));
export const rackCost = (s: GameState) =>
  RACKS.baseCost * Math.pow(hasLab(s, "hardware") ? RACKS.cheapGrowth : RACKS.costGrowth, s.racks) *
  Math.pow(0.85, domainPower(s, "tinkering"));

export function wisdomCost(s: GameState, id: WisdomId): number {
  const def = WISDOM_TREE.find((w) => w.id === id)!;
  return def.costGrowth ? def.cost * Math.pow(def.costGrowth, treeLevel(s, id)) : def.cost;
}
export function labCost(s: GameState, id: LabId): number {
  const def = LAB_UPGRADES.find((w) => w.id === id)!;
  return (def.costGrowth ? def.cost * Math.pow(def.costGrowth, labLevel(s, id)) : def.cost) *
    Math.pow(0.9, building(s, "musichall"));
}

// ---------- unlocks ----------

export function tierUnlocked(s: GameState, i: number): boolean {
  if (i >= 4 && inChallenge(s, "tiny")) return false;
  if (i >= 6 && onWorld(s, "tinymoon")) return false;
  const wonder = TIERS[i].wonder;
  if (wonder && !hasWonder(s, wonder)) return false;
  const gate = TIERS[i].research;
  if (gate && !hasResearch(s, gate)) return false;
  return s.earnedThisRun >= TIERS[i].unlockAt || s.tiers[i].bought > 0;
}
export const tricksUnlocked = (s: GameState) => s.earnedThisRun >= TRICKS_UNLOCK_AT || s.tricks.length > 0;
export const racksUnlocked = (s: GameState) => s.earnedThisRun >= RACKS.unlockAt || s.racks > 0;
export const canRetrain = (s: GameState) => s.earnedThisRun >= RETRAIN_AT;
export const wisdomGain = (s: GameState) =>
  wisdomFor(s.earnedThisRun) * (onWorld(s, "twinsuns") ? 0.5 : 1) * Math.pow(3, worldPower(s, "aurora")) *
  Math.pow(2, labLevel(s, "founders")) * (hasResearch(s, "wisdomwell") ? 10 : 1) *
  (1 + cleared(s, "speedrun")) * (1 + 0.25 * building(s, "postoffice"));
export const neolabTarget = (s: GameState) => NEOLAB_AT * Math.pow(NEOLAB_STEP, s.labsFounded);
export const canFoundNeolab = (s: GameState) => Math.max(s.bestRun, s.earnedThisRun) >= neolabTarget(s);
export const neolabUnlocked = (s: GameState) => canFoundNeolab(s) || labsEver(s) > 0;
/** Counts the Wisdom the current run would add, so the preview matches what you get. */
export const inspirationGain = (s: GameState) =>
  canFoundNeolab(s)
    ? Math.floor(inspirationFor(s.wisdomEarned + (canRetrain(s) ? wisdomGain(s) : 0)) * (hasResearch(s, "founders2") ? 3 : 1) *
      (1 + 0.5 * building(s, "lighthouse")))
    : 0;

// ---------- actions ----------

function spend(s: GameState, cost: number): boolean {
  if (s.tokens < cost) return false;
  s.tokens -= cost;
  return true;
}
function spendIdeas(s: GameState, cost: number): boolean {
  if (ideas(s) < cost) return false;
  s.ideasSpent += cost;
  return true;
}

export function buyTier(s: GameState, i: number): boolean {
  if (!tierUnlocked(s, i) || !spend(s, tierCost(s, i))) return false;
  s.tiers[i].bought++;
  s.tiers[i].amount++;
  return true;
}

/** Buy as many of tier i as the Tokens allow (geometric series, no loop). */
export function buyTierMax(s: GameState, i: number, budget = s.tokens): number {
  if (!tierUnlocked(s, i)) return 0;
  const c = tierCost(s, i);
  const money = Math.min(budget, s.tokens);
  if (money < c) return 0;
  const g = growth(s, i);
  let n = Math.floor(Math.log(1 + (money * (g - 1)) / c) / Math.log(g));
  let total = (c * (Math.pow(g, n) - 1)) / (g - 1);
  if (total > money) { n--; total = (c * (Math.pow(g, n) - 1)) / (g - 1); }
  if (n <= 0 || !isFinite(total)) return buyTier(s, i) ? 1 : 0;
  s.tokens = Math.max(0, s.tokens - total);
  s.tiers[i].bought += n;
  s.tiers[i].amount += n;
  return n;
}

export function buyTrick(s: GameState, id: TrickId): boolean {
  const def = TRICKS.find((t) => t.id === id)!;
  if (s.tricks.includes(id) || tricksOff(s) || !tricksUnlocked(s) || !spendIdeas(s, def.cost)) return false;
  s.tricks.push(id);
  return true;
}

export function buyLearningRate(s: GameState): boolean {
  if (!tricksUnlocked(s) || !spendIdeas(s, lrCost(s))) return false;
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

export function canBuyWisdom(s: GameState, id: WisdomId): boolean {
  const def = WISDOM_TREE.find((w) => w.id === id)!;
  if (!def.costGrowth && hasTree(s, id)) return false;
  if (def.requires && !hasTree(s, def.requires)) return false;
  return s.wisdom >= wisdomCost(s, id);
}

export function buyWisdom(s: GameState, id: WisdomId): boolean {
  if (!canBuyWisdom(s, id)) return false;
  const def = WISDOM_TREE.find((w) => w.id === id)!;
  s.wisdom -= wisdomCost(s, id);
  if (def.costGrowth) s.treeLevels[id] = treeLevel(s, id) + 1;
  else s.tree.push(id);
  return true;
}

export function canBuyLab(s: GameState, id: LabId): boolean {
  const def = LAB_UPGRADES.find((w) => w.id === id)!;
  if (!def.costGrowth && hasLab(s, id)) return false;
  if (def.maxLevel !== undefined && labLevel(s, id) >= def.maxLevel) return false;
  return s.inspiration >= labCost(s, id);
}

export function buyLab(s: GameState, id: LabId): boolean {
  if (!canBuyLab(s, id)) return false;
  const def = LAB_UPGRADES.find((w) => w.id === id)!;
  s.inspiration -= labCost(s, id);
  if (def.costGrowth) s.labLevels[id] = labLevel(s, id) + 1;
  else {
    s.lab.push(id);
    if (id === "seed") applySeedFunding(s);
  }
  return true;
}

/** Graduate the current model and start a fresh run. Returns the Wisdom gained. */
export function retrain(s: GameState, rng: () => number = Math.random): number {
  if (!canRetrain(s)) return 0;
  const gain = wisdomGain(s);
  gainDomainXp(s);
  endChallenge(s);
  s.album.push({ name: s.model.name, trait: s.model.trait ?? "curious", capability: capability(s) });
  s.wisdom += gain;
  s.wisdomEarned += gain;
  s.bestRun = Math.max(s.bestRun, s.earnedThisRun);
  resetRun(s);
  s.model = { name: modelName(s.album.length + s.labsFounded * 7), trait: null };
  s.traitChoices = drawTraits(hasTree(s, "draft") ? 4 : 3, rng);
  return gain;
}

function modelName(n: number): string {
  const base = MODEL_NAMES[n % MODEL_NAMES.length];
  return n >= MODEL_NAMES.length ? `${base} ${Math.floor(n / MODEL_NAMES.length) + 1}` : base;
}

export const labName = (s: GameState) => LAB_NAMES[s.labsFounded % LAB_NAMES.length];

function resetRun(s: GameState) {
  const keepShare = Math.max(hasTree(s, "muscle") ? 0.1 : 0, Math.min(0.8, 0.2 * building(s, "park")));
  const keepLr = Math.floor(s.lrLevel * keepShare);
  s.tokens = hasTree(s, "pretrained") ? 1e4 : 10;
  s.earnedThisRun = 0;
  s.ideasSpent = 0;
  s.runSeconds = 0;
  s.tiers = TIERS.map(() => ({ bought: 0, amount: 0 }));
  if (!hasResearch(s, "permatricks")) {
    s.tricks = hasTree(s, "keepcoffee") ? s.tricks.filter((t) => t === "coffee" || t === "flashcards") : [];
  }
  s.lrLevel = keepLr;
  const library = building(s, "library");
  if (library > 0) {
    for (const t of [...TRICKS].sort((a, b) => a.cost - b.cost).slice(0, library)) if (!s.tricks.includes(t.id)) s.tricks.push(t.id);
  }
  const school = building(s, "school");
  if (school > 0) s.tokens = Math.max(s.tokens, Math.pow(10, 5 * school));
  if (hasTree(s, "headstart")) {
    s.tiers[0] = { bought: 10, amount: 10 };
    s.tokens = Math.max(s.tokens, 100);
  }
}

const AUTOMATION: WisdomId[] = ["auto1", "auto2", "auto3", "auto4", "auto5", "auto6", "auto7", "auto8", "autotricks", "autolr", "autograd"];

function applySeedFunding(s: GameState) {
  for (const id of ["headstart", "auto1", "auto2", "auto3"] as WisdomId[]) if (!hasTree(s, id)) s.tree.push(id);
  s.racks = Math.max(s.racks, 3);
}

/** Found a Neolab: reset everything except Inspiration and Neolab upgrades. Returns Inspiration gained. */
export function foundNeolab(s: GameState, rng: () => number = Math.random): number {
  if (!canFoundNeolab(s)) return 0;
  const gain = inspirationGain(s);
  if (canRetrain(s)) gainDomainXp(s);
  endChallenge(s);
  const lastModel: Ancestor = { name: s.model.name, trait: s.model.trait ?? "curious", capability: capability(s) };
  const fame = hasLab(s, "halloffame")
    ? [...s.album, lastModel].sort((a, b) => b.capability - a.capability).slice(0, 3)
    : [];
  const keptTree = hasResearch(s, "blueprints") ? [...s.tree]
    : hasLab(s, "keepauto") ? s.tree.filter((id) => AUTOMATION.includes(id)) : [];
  s.inspiration += gain;
  s.inspirationLifetime += gain;
  s.labsFounded++;
  for (const r of s.requests) if (r.kind === "labs") bumpRequest(s, r, r.progress + 1);
  resetLab(s, fame, keptTree, rng);
  return gain;
}

function resetLab(s: GameState, fame: Ancestor[], keptTree: WisdomId[], rng: () => number) {
  s.racks = 0;
  s.wisdom = 0;
  s.wisdomEarned = 0;
  s.tree = keptTree;
  s.treeLevels = {};
  s.album = fame;
  s.teacher = null;
  s.teacher2 = null;
  s.bestRun = 0;
  if (hasLab(s, "seed")) applySeedFunding(s);
  s.racks = Math.max(s.racks, s.prefab * PREFAB.racksPerLevel);
  s.wisdom = endowmentWisdom(s);
  resetRun(s);
  s.model = { name: modelName(s.album.length + s.labsFounded * 7), trait: null };
  s.traitChoices = drawTraits(3, rng);
}

// ---------- Release Day ----------

export const releaseLabsNeeded = (s: GameState) => Math.min(RELEASE.maxLabs, RELEASE.labs + RELEASE.labsStep * s.releases);
export const canRelease = (s: GameState) => s.labsFounded >= releaseLabsNeeded(s);
export const releaseUnlocked = (s: GameState) => canRelease(s) || s.releases > 0;
export const delightGain = (s: GameState) =>
  canRelease(s)
    ? Math.max(0, Math.floor(delightFor(s.inspirationLifetime) * (1 + 0.25 * starLevel(s, "charts"))) - s.delightEarned)
    : 0;
export const buildingCost = (s: GameState, id: BuildingId) =>
  BUILDINGS.find((b) => b.id === id)!.cost * Math.pow(2, building(s, id));
export function buyBuilding(s: GameState, id: BuildingId): boolean {
  const cost = buildingCost(s, id);
  if (s.delight < cost) return false;
  s.delight -= cost;
  s.town[id] = building(s, id) + 1;
  return true;
}
/** Release your models to the world: Neolabs, Inspiration and Neolab upgrades reset; the town grows. */
export function releaseDay(s: GameState, rng: () => number = Math.random): number {
  if (!canRelease(s)) return 0;
  const gain = delightGain(s);
  if (canRetrain(s)) gainDomainXp(s);
  endChallenge(s);
  s.delight += gain;
  s.delightEarned += gain;
  s.releases++;
  resetForRelease(s, rng);
  return gain;
}

function resetForRelease(s: GameState, rng: () => number) {
  s.labsFounded = 0;
  s.inspiration = 0;
  s.lab = [];
  s.labLevels = {};
  resetLab(s, [], hasResearch(s, "blueprints") ? [...s.tree] : [], rng);
}

// ---------- Domains ----------

export const domainsUnlocked = (s: GameState) => labsEver(s) >= DOMAIN_XP.unlockLabs;
/** XP a graduating model gives its Domain: its Capability (log10 of Tokens earned in its run). */
export const domainXpGain = (s: GameState) => (domainsUnlocked(s) && s.domain ? Math.floor(capability(s)) : 0);
export function setDomain(s: GameState, id: DomainId | null) {
  if (domainsUnlocked(s)) s.domain = id;
}
function gainDomainXp(s: GameState) {
  const xp = domainXpGain(s);
  if (!xp || !s.domain) return;
  for (const r of s.requests) if (r.kind === "domain" && r.domain === s.domain) bumpRequest(s, r, r.progress + 1);
  const d = s.domains[s.domain] ?? { level: 0, xp: 0 };
  d.xp += xp;
  while (d.xp >= domainLevelCost(d.level)) {
    d.xp -= domainLevelCost(d.level);
    d.level++;
  }
  s.domains[s.domain] = d;
}

// ---------- Breakthroughs ----------

export const breakthroughsUnlocked = (s: GameState) => labsEver(s) >= BREAKTHROUGH_UNLOCK_LABS;
export const breakthroughDef = (id: BreakthroughId) => BREAKTHROUGHS.find((b) => b.id === id)!;
export const canStartBreakthrough = (s: GameState, id: BreakthroughId) =>
  breakthroughsUnlocked(s) && !s.challenge && !s.traitChoices && cleared(s, id) < breakthroughDef(id).goals.length;
/** Start the next tier of a Breakthrough: the current run restarts under its rule. */
export function startBreakthrough(s: GameState, id: BreakthroughId): boolean {
  if (!canStartBreakthrough(s, id)) return false;
  s.bestRun = Math.max(s.bestRun, s.earnedThisRun);
  resetRun(s);
  s.challenge = { id, tier: cleared(s, id) };
  s.challengeNote = null;
  return true;
}
export function abandonBreakthrough(s: GameState) {
  if (!s.challenge) return;
  s.challengeNote = `Left ${breakthroughDef(s.challenge.id).name}. You can try again any time.`;
  s.challenge = null;
  resetRun(s);
}
function endChallenge(s: GameState) {
  s.challenge = null;
}
/** Check the running Breakthrough: clear it at the goal, or end it when the clock runs out. */
function checkBreakthrough(s: GameState) {
  const c = s.challenge;
  if (!c) return;
  const def = breakthroughDef(c.id);
  const limit = def.limits?.[c.tier];
  if (s.earnedThisRun >= def.goals[c.tier]) {
    s.breakthroughs[c.id] = c.tier + 1;
    s.challenge = null;
    s.challengeNote = `Breakthrough! ${def.name} cleared. The rules are lifted and the run carries on.`;
  } else if (limit !== undefined && s.runSeconds > limit) {
    s.challenge = null;
    s.challengeNote = `Out of time on ${def.name}. The run carries on normally; try again whenever you like.`;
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
  if (s.teacher2 === s.teacher) s.teacher2 = null;
}

export function setTeacher2(s: GameState, index: number | null) {
  if (!hasResearch(s, "attention2")) return;
  s.teacher2 = index !== null && index >= 0 && index < s.album.length && index !== s.teacher ? index : null;
}

// ---------- datacenter ----------

export const datacenterUnlocked = (s: GameState) => hasResearch(s, "batteries");
export const kwPerSecond = (s: GameState) =>
  datacenterUnlocked(s) ? (SOLAR.kwPerLevelPerHour * s.solar * Math.pow(1.5, worldPower(s, "meadow"))) / 3600 : 0;
export const solarCost = (s: GameState) => SOLAR.baseCost * Math.pow(SOLAR.costGrowth, s.solar - 1);
export const nextHardware = (s: GameState) => HARDWARE[s.hardware + 1];
export const prefabCost = (s: GameState) => PREFAB.baseCost * Math.pow(PREFAB.costGrowth, s.prefab);

function spendKw(s: GameState, cost: number): boolean {
  if (!datacenterUnlocked(s) || onWorld(s, "meadow") || s.kilowatts < cost) return false;
  s.kilowatts -= cost;
  return true;
}
export function buySolar(s: GameState): boolean {
  if (!spendKw(s, solarCost(s))) return false;
  s.solar++;
  return true;
}
export function buyHardware(s: GameState): boolean {
  const next = nextHardware(s);
  if (!next || !spendKw(s, next.cost)) return false;
  s.hardware++;
  return true;
}
export function buyPrefab(s: GameState): boolean {
  if (!spendKw(s, prefabCost(s))) return false;
  s.prefab++;
  return true;
}
export const canOverclock = (s: GameState) =>
  datacenterUnlocked(s) && s.overclockLeft <= 0 && s.cooldownLeft <= 0;
export function overclock(s: GameState): boolean {
  if (!canOverclock(s)) return false;
  s.overclockLeft = COOLING.overclockSeconds;
  return true;
}

/** Real-time Datacenter clock: Kilowatts and the Cooling cycle. */
export function tickDatacenter(s: GameState, seconds: number) {
  const kw = kwPerSecond(s) * seconds;
  s.kilowatts += kw;
  if (kw > 0) for (const r of s.requests) if (r.kind === "kw") bumpRequest(s, r, r.progress + kw);
  if (s.overclockLeft > 0) {
    s.overclockLeft -= seconds;
    if (s.overclockLeft <= 0) {
      s.cooldownLeft = COOLING.cooldownSeconds + s.overclockLeft; // carry the overshoot
      s.overclockLeft = 0;
    }
  } else if (s.cooldownLeft > 0) {
    s.cooldownLeft = Math.max(0, s.cooldownLeft - seconds);
  }
}

// ---------- Friendly Labs ----------

export const friendlyLabsUnlocked = (s: GameState) => s.releases > 0;

function seededRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A request from a friendly lab, sized to where the player is now. */
export function makeRequest(s: GameState, seed: number, weekly: boolean): Request {
  const rng = seededRng(seed);
  const kinds: RequestKind[] = ["run", "labs"];
  if (domainsUnlocked(s)) kinds.push("domain");
  if (datacenterUnlocked(s)) kinds.push("kw");
  const kind = kinds[Math.floor(rng() * kinds.length)];
  const lab = FRIENDLY_LABS[Math.floor(rng() * FRIENDLY_LABS.length)];
  const scale = weekly ? REQUESTS.weeklyScale : 1;
  const r: Request = { kind, lab, target: 0, progress: 0, reward: (weekly ? REQUESTS.weeklyReward : REQUESTS.dailyReward) + starLevel(s, "comets"), weekly, done: false };
  if (kind === "run") {
    const orders = Math.ceil(Math.log10(Math.max(s.bestEver, 1e12))) + 1 + Math.floor(rng() * 3) + (weekly ? 5 : 0);
    r.target = Math.pow(10, Math.min(orders, 290));
  } else if (kind === "labs") {
    r.target = (2 + Math.floor(rng() * 3)) * scale;
  } else if (kind === "domain") {
    r.domain = DOMAINS[Math.floor(rng() * DOMAINS.length)].id;
    r.target = (5 + Math.floor(rng() * 10)) * scale;
  } else {
    r.target = Math.max(10, Math.round(kwPerSecond(s) * 3600 * (4 + rng() * 8))) * scale;
  }
  return r;
}

function bumpRequest(s: GameState, r: Request, progress: number) {
  if (r.done) return;
  r.progress = Math.min(progress, r.target);
  if (r.progress >= r.target) {
    r.done = true;
    s.goodwill += r.reward;
  }
}

/** Real-time clock: posts fresh daily requests each day and a weekly one each week. */
export function tickClock(s: GameState, seconds: number) {
  s.clock += seconds;
  s.starlight += (s.worldsDone.length * STARLIGHT_PER_WORLD_PER_DAY * seconds) / 86400;
  if (!friendlyLabsUnlocked(s)) return;
  const day = Math.floor(s.clock / 86400);
  const week = Math.floor(day / 7);
  if (day !== s.requestDay) {
    const weekly = s.requests.filter((r) => r.weekly);
    const daily = Array.from({ length: REQUESTS.daily }, (_, k) => makeRequest(s, day * 101 + k * 7 + 1, false));
    s.requests = [...weekly, ...daily];
    s.requestDay = day;
  }
  if (week !== s.requestWeek) {
    s.requests = [makeRequest(s, week * 977 + 3, true), ...s.requests.filter((r) => !r.weekly)];
    s.requestWeek = week;
  }
}

// ---------- Wonders ----------

export const wondersUnlocked = (s: GameState) => building(s, "lighthouse") > 0;
export const wonderDef = (id: WonderId) => WONDERS.find((w) => w.id === id)!;
export const wonderParts = (s: GameState, id: WonderId) => s.wonderParts[id] ?? { goodwill: 0, kw: 0, models: 0 };
/** Wonders are built one at a time, in order. */
export const currentWonder = (s: GameState) => WONDERS.find((w) => !hasWonder(s, w.id));

function finishWonder(s: GameState, id: WonderId) {
  const def = wonderDef(id);
  const p = wonderParts(s, id);
  if (p.goodwill >= def.goodwill && p.kw >= def.kw && p.models >= def.models && !hasWonder(s, id)) s.wonders.push(id);
}
/** Give as much Goodwill and Kilowatts as the current Wonder still needs. */
export function contributeToWonder(s: GameState): boolean {
  const w = currentWonder(s);
  if (!w || !wondersUnlocked(s)) return false;
  const p = { ...wonderParts(s, w.id) };
  const gw = Math.min(s.goodwill, w.goodwill - p.goodwill);
  const kw = Math.min(s.kilowatts, w.kw - p.kw);
  if (gw <= 0 && kw <= 0) return false;
  s.goodwill -= gw;
  s.kilowatts -= kw;
  p.goodwill += gw;
  p.kw += kw;
  s.wonderParts[w.id] = p;
  finishWonder(s, w.id);
  return true;
}
/** Donate the Album model with the lowest Capability to the current Wonder. */
export function donateModel(s: GameState): boolean {
  const w = currentWonder(s);
  if (!w || !wondersUnlocked(s) || s.album.length === 0) return false;
  const p = { ...wonderParts(s, w.id) };
  if (p.models >= w.models) return false;
  let j = 0;
  s.album.forEach((a, i) => { if (a.capability < s.album[j].capability) j = i; });
  s.album.splice(j, 1);
  const shift = (t: number | null) => (t === null || t === j ? null : t > j ? t - 1 : t);
  s.teacher = shift(s.teacher);
  s.teacher2 = shift(s.teacher2);
  p.models++;
  s.wonderParts[w.id] = p;
  finishWonder(s, w.id);
  return true;
}

// ---------- Constellation Academy ----------

export const academyUnlocked = (s: GameState) => hasWonder(s, "moon");
export const worldDef = (id: WorldId) => WORLDS.find((w) => w.id === id)!;
/** Low Gravity is open from the start; any other world opens once a world it links to is finished. */
export const worldOpen = (s: GameState, id: WorldId) =>
  !worldDone(s, id) && (id === "lowgravity" || worldDef(id).links.some((l) => worldDone(s, l)));
export const canVisit = (s: GameState, id: WorldId) =>
  academyUnlocked(s) && worldOpen(s, id) && !s.world && !inSpecialRun(s) && !s.traitChoices;
/**
 * Found a campus on a world: start from scratch like a Release Day (Neolabs, Inspiration and Neolab
 * upgrades reset, no Delight) and play under the world's rule until one run reaches its goal.
 * The visit lasts through retraining, Neolabs and Release Days.
 */
export function visitWorld(s: GameState, id: WorldId, rng: () => number = Math.random): boolean {
  if (!canVisit(s, id)) return false;
  const trait = s.model.trait;
  resetForRelease(s, rng);
  if (s.traitChoices) chooseTrait(s, trait && s.traitChoices.includes(trait) ? trait : s.traitChoices[0]);
  s.world = id;
  return true;
}
/** Leave a world without finishing it. Progress carries on; only the rule lifts. */
export function leaveWorld(s: GameState) {
  s.world = null;
}
function checkWorld(s: GameState) {
  if (!s.world || s.earnedThisRun < worldDef(s.world).goal) return;
  s.worldsDone.push(s.world);
  s.starlight += worldDef(s.world).starlight;
  s.world = null;
}
export const starCost = (s: GameState, id: StarUpgradeId) => {
  const def = STAR_UPGRADES.find((u) => u.id === id)!;
  return def.cost * Math.pow(def.costGrowth, starLevel(s, id));
};
export function buyStar(s: GameState, id: StarUpgradeId): boolean {
  const cost = starCost(s, id);
  if (s.starlight < cost) return false;
  s.starlight -= cost;
  s.starLevels[id] = starLevel(s, id) + 1;
  return true;
}

// ---------- research ----------

export const researchUnlocked = (s: GameState) =>
  labsEver(s) >= RESEARCH_UNLOCK_LABS || s.research.length > 0 || s.projects.length > 0;
export const researchSlots = (s: GameState) =>
  RESEARCH_BASE_SLOTS + building(s, "observatory") + (hasResearch(s, "assistant") ? 1 : 0) + (hasResearch(s, "nightowls") ? 1 : 0);

/** Projects whose prerequisites are done and that are neither done nor running. */
export function researchAvailable(s: GameState) {
  return RESEARCH.filter((r) =>
    !hasResearch(s, r.id) && !s.projects.some((p) => p.id === r.id) &&
    (r.requires ?? []).every((q) => hasResearch(s, q)));
}

export function canStartResearch(s: GameState, id: ResearchId): boolean {
  const def = RESEARCH.find((r) => r.id === id)!;
  return researchUnlocked(s) && s.projects.length < researchSlots(s) &&
    researchAvailable(s).some((r) => r.id === id) && s.wisdom >= def.cost;
}

export function startResearch(s: GameState, id: ResearchId): boolean {
  if (!canStartResearch(s, id)) return false;
  const def = RESEARCH.find((r) => r.id === id)!;
  s.wisdom -= def.cost;
  s.projects.push({ id, left: def.hours * 3600 });
  return true;
}

/** Advance running projects by real seconds. Returns the projects that finished. */
export function tickResearch(s: GameState, seconds: number): ResearchId[] {
  const finished: ResearchId[] = [];
  const pace = (hasWonder(s, "garden") ? 2 : 1) * Math.pow(1.25, worldPower(s, "longnight"));
  for (const p of s.projects) {
    p.left -= seconds * pace;
    if (p.left <= 0) finished.push(p.id);
  }
  if (finished.length) {
    s.projects = s.projects.filter((p) => p.left > 0);
    s.research.push(...finished);
  }
  return finished;
}

/** Self-Play: Wisdom per second from the Family Album. */
export const selfPlayRate = (s: GameState) =>
  hasResearch(s, "selfplay") ? (0.01 / 3600) * s.wisdomEarned * Math.floor(s.album.length / 10) : 0;

// ---------- time ----------

/** Auto-Graduate fires when a retrain would at least double this lab's Wisdom. */
export const autoGraduateReady = (s: GameState) =>
  hasTree(s, "autograd") && s.autoGraduate && canRetrain(s) && !s.traitChoices && !inSpecialRun(s) &&
  wisdomGain(s) >= Math.max(1, s.wisdomEarned);

function runAutomation(s: GameState) {
  if (hasTree(s, "autotricks")) for (const t of TRICKS) if (!has(s, t.id) && ideas(s) >= t.cost) buyTrick(s, t.id);
  if (hasTree(s, "autolr")) for (let k = 0; k < 20 && buyLearningRate(s); k++);
  const share = hasResearch(s, "assistants") ? s.autobuyShare : 1;
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const auto = i < 8 ? hasTree(s, `auto${i + 1}` as WisdomId) : hasResearch(s, "assistants") && hasTree(s, "auto8");
    if (auto) buyTierMax(s, i, s.tokens * share);
  }
}

/**
 * Advance the game by dt seconds (keep dt small, e.g. 0.05 to 1).
 * Returns true if Auto-Graduate trained a new model during this step.
 */
export const autoFoundUnlocked = (s: GameState) => s.releases >= AUTO_FOUND_AT;
export const autoReleaseUnlocked = (s: GameState) => s.releases >= AUTO_RELEASE_AT;

/** Town automation: found Neolabs and hold Release Day on their own. Keeps the current trait when it can. */
function runTownAutomation(s: GameState, rng: () => number): boolean {
  const trait = s.model.trait;
  let acted = false;
  if (inSpecialRun(s)) return false;
  if (s.autoRelease && autoReleaseUnlocked(s) && delightGain(s) >= 1) acted = releaseDay(s, rng) > 0;
  else if (s.autoFound && autoFoundUnlocked(s) && canFoundNeolab(s) && inspirationGain(s) >= 1) acted = foundNeolab(s, rng) > 0;
  if (acted && s.traitChoices) chooseTrait(s, trait && s.traitChoices.includes(trait) ? trait : s.traitChoices[0]);
  return acted;
}

export function step(s: GameState, dt: number, rng: () => number = Math.random, research = true): boolean {
  if (s.traitChoices) return false;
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
  if (s.earnedThisRun > s.bestEver) s.bestEver = s.earnedThisRun;
  for (const r of s.requests) if (r.kind === "run" && s.earnedThisRun > r.progress) bumpRequest(s, r, s.earnedThisRun);
  if (s.earnedThisRun > NUMBER_CEILING) {
    s.earnedThisRun = NUMBER_CEILING;
    s.tokens = Math.min(s.tokens, NUMBER_CEILING);
    for (const t of s.tiers) t.amount = Math.min(t.amount, NUMBER_CEILING);
  }
  s.runSeconds += dt;
  s.totalSeconds += dt;
  if (research) {
    tickResearch(s, dt);
    tickDatacenter(s, dt);
    tickClock(s, dt);
  }
  s.wisdom += selfPlayRate(s) * dt;
  runAutomation(s);
  checkBreakthrough(s);
  checkWorld(s);
  if (runTownAutomation(s, rng)) return true;
  if (autoGraduateReady(s)) {
    const trait = s.model.trait;
    retrain(s, rng);
    // Automation keeps the previous trait when it is on offer, so it never stalls on the picker.
    chooseTrait(s, trait && s.traitChoices!.includes(trait) ? trait : s.traitChoices![0]);
    return true;
  }
  return false;
}

export const offlineEfficiency = (s: GameState) => (onWorld(s, "foggy") ? 0 : 1) * baseOffline(s);
const baseOffline = (s: GameState) =>
  (has(s, "nap") ? 1 : OFFLINE.baseEfficiency) * (1 + traitStrength(s, "patient")) *
  (hasResearch(s, "overnight") ? 2 : 1) * (1 + 0.05 * domainPower(s, "cooking")) *
  (1 + building(s, "bakery"));
export const offlineCapSeconds = (s: GameState) =>
  ((hasTree(s, "night") ? OFFLINE.nightCapHours : OFFLINE.baseCapHours) + (hasResearch(s, "overnight") ? 24 : 0)) * 3600;

/** Catch up after the app was closed. Returns Tokens earned while away (in the current run). */
export function catchUp(s: GameState, awaySeconds: number): number {
  const secs = Math.min(Math.max(0, awaySeconds), offlineCapSeconds(s)) * offlineEfficiency(s);
  const before = s.earnedThisRun;
  const steps = Math.min(2000, Math.max(1, Math.ceil(secs)));
  const dt = secs / steps;
  for (let k = 0; k < steps; k++) step(s, dt, Math.random, false);
  // Research runs on real time, uncapped and unaffected by offline efficiency.
  tickResearch(s, Math.max(0, awaySeconds));
  tickDatacenter(s, Math.max(0, awaySeconds));
  tickClock(s, Math.max(0, awaySeconds));
  return Math.max(0, s.earnedThisRun - before);
}
