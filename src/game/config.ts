// All tunable numbers live here so the balance simulator and the game share them.
// Values are first guesses from the design doc; tune them with `npm run sim`.

export interface TierDef {
  name: string;
  unlockAt: number; // Tokens earned this run before the tier appears
  baseCost: number;
  costGrowth: number;
  rate: number; // units of the tier below (or Tokens for tier 1) per unit per second
  flavor: string;
  /** Research project that must be finished before this tier can appear. */
  research?: ResearchId;
  wonder?: WonderId;
}

export const TIERS: TierDef[] = [
  { name: "Scribblers", unlockAt: 0, baseCost: 10, costGrowth: 1.15, rate: 1, flavor: "Little bots copying out recipes and bedtime stories" },
  { name: "Tutors", unlockAt: 1e2, baseCost: 150, costGrowth: 1.2, rate: 0.02, flavor: "Patient models that teach Scribblers to spell" },
  { name: "Mentors", unlockAt: 1e4, baseCost: 1e4, costGrowth: 1.3, rate: 0.02, flavor: "They give Tutors pep talks" },
  { name: "Professors", unlockAt: 1e6, baseCost: 1e6, costGrowth: 1.45, rate: 0.015, flavor: "Tweed jackets, very small glasses" },
  { name: "Muses", unlockAt: 1e9, baseCost: 1e9, costGrowth: 1.6, rate: 0.0125, flavor: "Hum while they work" },
  { name: "Dreamers", unlockAt: 1e13, baseCost: 1e13, costGrowth: 1.8, rate: 0.01, flavor: "Train in their sleep" },
  { name: "Constellations", unlockAt: 1e18, baseCost: 1e18, costGrowth: 2.0, rate: 0.0075, flavor: "Models made of starlight" },
  { name: "Wonder Engines", unlockAt: 1e25, baseCost: 1e25, costGrowth: 2.5, rate: 0.005, flavor: "Nobody is sure how they work, and they are delighted about it" },
  { name: "Daydream Engines", unlockAt: 1e33, baseCost: 1e33, costGrowth: 3, rate: 0.004, flavor: "They stare out of the window very productively", research: "daydream" },
  { name: "Moonbeam Choirs", unlockAt: 1e42, baseCost: 1e42, costGrowth: 3.5, rate: 0.003, flavor: "Sing Daydream Engines awake", research: "dreamlogic" },
  { name: "Aurora Archives", unlockAt: 1e52, baseCost: 1e52, costGrowth: 4, rate: 0.002, flavor: "Every colour of the sky, carefully filed", research: "dreamlogic" },
  { name: "Infinite Teacups", unlockAt: 1e63, baseCost: 1e63, costGrowth: 5, rate: 0.001, flavor: "Always exactly the right temperature", research: "dreamlogic" },
  { name: "Endless Bookshelves", unlockAt: 1e80, baseCost: 1e80, costGrowth: 6, rate: 0.001, flavor: "There is always one more shelf", wonder: "library" },
  { name: "Whispering Atlases", unlockAt: 1e100, baseCost: 1e100, costGrowth: 7, rate: 0.001, flavor: "Maps that tell you where you'd like to go", wonder: "library" },
  { name: "Story Looms", unlockAt: 1e125, baseCost: 1e125, costGrowth: 8, rate: 0.001, flavor: "Weaving tales by the yard", wonder: "library" },
  { name: "Dreaming Lanterns", unlockAt: 1e150, baseCost: 1e150, costGrowth: 10, rate: 0.001, flavor: "Each one holds a whole night of dreams", wonder: "library" },
];

/** Every this-many bought units of a tier adds +100% to its output. */
export const MILESTONE_EVERY = 25;

/** Learning Rate is bought with Ideas. */
export const LEARNING_RATE = { baseCost: 4, costGrowth: 2.5, speedPerLevel: 1.06, openOfficeSpeed: 1.08 };

export const RACKS = { baseCost: 1e4, costGrowth: 8, cheapGrowth: 4, addPerRack: 0.5, lastingAdd: 0.75, power: 2, unlockAt: 1e6 };

// ---------- Ideas: the Tricks currency ----------
// Total Ideas earned in a run = floor(multiplier × (Tokens earned this run)^(1/4)).
// They never compete with generators: Tokens spent on generators still count.
export const IDEAS_EXPONENT = 0.25;
export const TRICKS_UNLOCK_AT = 1e2;

export type TrickId =
  | "coffee" | "flashcards" | "bulk" | "attention" | "rubberduck" | "curriculum" | "nap"
  | "officehours" | "synthetic" | "peerreview" | "bigbatch" | "distill" | "dreamjournal"
  | "stargazing" | "muses";

export interface TrickDef { id: TrickId; name: string; cost: number; effect: string; flavor: string }

/** Costs are in Ideas. */
export const TRICKS: TrickDef[] = [
  { id: "coffee", name: "Better Coffee", cost: 3, effect: "Scribblers ×2", flavor: "Decaf was a mistake" },
  { id: "flashcards", name: "Flash Cards", cost: 6, effect: "Tutors ×2", flavor: "Front: 'cat'. Back: 'also cat'" },
  { id: "bulk", name: "Bulk Buy", cost: 10, effect: "Unlocks buy max", flavor: "Why buy one when you can buy lots" },
  { id: "attention", name: "Attention Span", cost: 18, effect: "Each tier +1% per unit bought of it", flavor: "Finally, focus" },
  { id: "rubberduck", name: "Rubber Duck", cost: 25, effect: "Mentors ×2", flavor: "Explaining it out loud really helps" },
  { id: "curriculum", name: "Curriculum Learning", cost: 50, effect: "Each tier +5% per 10 bought of the tier above", flavor: "Easy lessons first" },
  { id: "nap", name: "Nap Time", cost: 100, effect: "Offline progress 50% → 100%", flavor: "Models dream about Tokens" },
  { id: "officehours", name: "Office Hours", cost: 150, effect: "Professors ×2", flavor: "The door is always open, and there are biscuits" },
  { id: "synthetic", name: "Synthetic Data", cost: 300, effect: "Token output ×log10(Tokens)", flavor: "The model writes its own homework" },
  { id: "peerreview", name: "Peer Review", cost: 600, effect: "Muses ×2", flavor: "Very kind, very thorough" },
  { id: "bigbatch", name: "Big Batches", cost: 1000, effect: "Milestone bonus every 20 bought instead of 25", flavor: "More cookies per tray" },
  { id: "distill", name: "Self-Distillation", cost: 3000, effect: "Racks +1% stronger per Learning Rate level", flavor: "Teaching yourself, but neater" },
  { id: "dreamjournal", name: "Dream Journal", cost: 6000, effect: "Dreamers ×2", flavor: "Last night: a giraffe made of jazz" },
  { id: "stargazing", name: "Stargazing", cost: 5e4, effect: "Constellations ×2", flavor: "They wave back" },
  { id: "muses", name: "Mixture of Muses", cost: 1e5, effect: "Muses and above ×3", flavor: "Many hums make light work" },
];

export const RETRAIN_AT = 1e9;
export const wisdomFor = (peakTokens: number): number =>
  peakTokens < RETRAIN_AT ? 0 : Math.floor(Math.cbrt(peakTokens / RETRAIN_AT));

export const ALBUM_BONUS_PER_CAPABILITY = 0.05;

export type TraitId = "curious" | "patient" | "chatty" | "dreamy" | "thrifty" | "studious";
export interface TraitDef { id: TraitId; name: string; effect: string }
export const TRAITS: TraitDef[] = [
  { id: "curious", name: "Curious", effect: "Scribblers ×3" },
  { id: "patient", name: "Patient", effect: "Offline progress ×2" },
  { id: "chatty", name: "Chatty", effect: "Tapping ×10" },
  { id: "dreamy", name: "Dreamy", effect: "Muses and above ×2" },
  { id: "thrifty", name: "Thrifty", effect: "Generator prices grow 2% slower" },
  { id: "studious", name: "Studious", effect: "Learning Rate 20% cheaper" },
];
/** Trait strength for the current model, the chosen Teacher, and every other ancestor. */
export const TRAIT_STRENGTH = { current: 1, teacher: 0.5, ancestor: 0.1 };

export type WisdomId =
  | "headstart" | "auto1" | "auto2" | "auto3" | "warm" | "quickstudy" | "album" | "draft"
  | "keepcoffee" | "night" | "pretrained" | "gifts" | "muscle" | "strongteacher" | "auto4"
  | "lasting" | "autotricks" | "auto5" | "autolr" | "auto6" | "autograd" | "auto7" | "auto8"
  | "roots" | "curiousminds" | "memories";
export interface WisdomDef {
  id: WisdomId; name: string; cost: number; effect: string; requires?: WisdomId;
  /** Repeatable upgrades: cost × costGrowth^level. */
  costGrowth?: number;
}
export const WISDOM_TREE: WisdomDef[] = [
  { id: "headstart", name: "Head Start", cost: 1, effect: "Start each run with 10 Scribblers and 100 Tokens" },
  { id: "auto1", name: "Autobuy Scribblers", cost: 2, effect: "Buys Scribblers for you" },
  { id: "quickstudy", name: "Quick Study", cost: 3, effect: "Ideas ×1.5" },
  { id: "auto2", name: "Autobuy Tutors", cost: 4, effect: "Buys Tutors for you", requires: "auto1" },
  { id: "warm", name: "Warm Start", cost: 5, effect: "First 30 seconds of each run at 3× speed" },
  { id: "auto3", name: "Autobuy Mentors", cost: 8, effect: "Buys Mentors for you", requires: "auto2" },
  { id: "album", name: "Bigger Album", cost: 10, effect: "Family Album bonus ×1.5" },
  { id: "draft", name: "Trait Draft+", cost: 15, effect: "Choose from 4 traits instead of 3" },
  { id: "keepcoffee", name: "Keep the Coffee", cost: 20, effect: "Better Coffee and Flash Cards are never lost" },
  { id: "night", name: "Night Shift", cost: 25, effect: "Offline cap 8 → 24 hours" },
  { id: "pretrained", name: "Pre-trained", cost: 30, effect: "Start each run with 10,000 Tokens", requires: "headstart" },
  { id: "gifts", name: "Graduation Gifts", cost: 40, effect: "Start each run with 10 Ideas" },
  { id: "muscle", name: "Muscle Memory", cost: 50, effect: "Keep 10% of Learning Rate levels" },
  { id: "strongteacher", name: "Strong Teacher", cost: 75, effect: "Your Teacher passes on its whole trait, not half" },
  { id: "auto4", name: "Autobuy Professors", cost: 100, effect: "Buys Professors for you", requires: "auto3" },
  { id: "lasting", name: "Lasting Racks", cost: 150, effect: "Each Rack adds +75% instead of +50%" },
  { id: "autotricks", name: "Auto-Tricks", cost: 200, effect: "Learns Tricks for you as soon as you can afford them" },
  { id: "auto5", name: "Autobuy Muses", cost: 300, effect: "Buys Muses for you", requires: "auto4" },
  { id: "autolr", name: "Auto-Learning Rate", cost: 400, effect: "Raises Learning Rate with spare Ideas", requires: "autotricks" },
  { id: "auto6", name: "Autobuy Dreamers", cost: 1000, effect: "Buys Dreamers for you", requires: "auto5" },
  { id: "autograd", name: "Auto-Graduate", cost: 1e5, effect: "Trains a new model whenever it would at least double your Wisdom" },
  { id: "auto7", name: "Autobuy Constellations", cost: 3000, effect: "Buys Constellations for you", requires: "auto6" },
  { id: "auto8", name: "Autobuy Wonder Engines", cost: 10000, effect: "Buys Wonder Engines for you", requires: "auto7" },
  { id: "roots", name: "Deep Roots", cost: 5, costGrowth: 3, effect: "Token output +100% per level" },
  { id: "curiousminds", name: "Curious Minds", cost: 10, costGrowth: 5, effect: "Ideas ×1.25 per level" },
  { id: "memories", name: "Fond Memories", cost: 20, costGrowth: 5, effect: "Family Album bonus +25% per level" },
];

// ---------- Neolab: the second prestige ----------
// Founding a Neolab resets everything (Racks, Wisdom, the tree, the Album) except
// Inspiration and Neolab upgrades.
export const NEOLAB_AT = 1e25; // Tokens in one run, for the first Neolab
/** Each Neolab founded raises the bar for the next one by this factor, so labs can't be farmed in seconds. */
export const NEOLAB_STEP = 1e3;
export const NEOLAB_SCALE = 1e2;
/**
 * Inspiration gained = floor(log10(Wisdom earned in this lab / NEOLAB_SCALE)^2).
 * Log-based on purpose: Wisdom grows exponentially late in a lab, and a power law here
 * made each lab shorter than the last until labs took seconds.
 */
export const inspirationFor = (wisdomEarnedThisLab: number): number => {
  const x = Math.log10(Math.max(1, wisdomEarnedThisLab) / NEOLAB_SCALE);
  return x <= 0 ? 0 : Math.floor(x * x);
};

export type LabId = "seed" | "alumni" | "founders" | "ideafactory" | "scaling" | "endowment" | "hardware" | "keepauto" | "halloffame" | "openoffice";
export interface LabDef { id: LabId; name: string; cost: number; effect: string; costGrowth?: number; maxLevel?: number }
export const LAB_UPGRADES: LabDef[] = [
  { id: "seed", name: "Seed Funding", cost: 1, effect: "Every lab starts with Head Start, Autobuy Scribblers to Mentors, and 3 Racks" },
  { id: "alumni", name: "Alumni Network", cost: 1, costGrowth: 2, effect: "Token output ×3 per level" },
  { id: "founders", name: "Wise Founders", cost: 2, costGrowth: 4, effect: "Wisdom gained ×2 per level" },
  { id: "ideafactory", name: "Idea Factory", cost: 2, costGrowth: 3, effect: "Ideas ×1.5 per level" },
  { id: "scaling", name: "Scaling Laws", cost: 3, costGrowth: 3, maxLevel: 5, effect: "Token output is raised to the power +0.05 per level (up to ^1.25)" },
  { id: "endowment", name: "Endowment", cost: 2, costGrowth: 2, effect: "Each new lab starts with 50 Wisdom per level (doubling each level)" },
  { id: "hardware", name: "Better Hardware", cost: 3, effect: "Rack prices grow ×4 per Rack instead of ×8" },
  { id: "keepauto", name: "Keep Automation", cost: 5, effect: "Autobuyers, Auto-Tricks, Auto-Learning Rate and Auto-Graduate carry over to new labs" },
  { id: "halloffame", name: "Hall of Fame", cost: 8, effect: "Your 3 best models follow you to each new lab's Album" },
  { id: "openoffice", name: "Open Office", cost: 12, effect: "Learning Rate +8% per level instead of +6%" },
];

export const LAB_NAMES = [
  "The Garage", "The Treehouse", "Lighthouse Lab", "The Bakery Basement", "Cloud Nine Labs",
  "The Greenhouse", "Lantern Works", "The Observatory", "Puddle Jump Labs", "The Orchard",
];

// ---------- Research: real-time projects ----------
// Projects take real time (they keep running while the app is closed), cost Wisdom, and are
// never lost. Every project is a big unlock, not a small multiplier.
export type ResearchId =
  | "assistant" | "attention2" | "wisdomwell" | "overnight" | "incubator" | "daydream"
  | "genetics" | "permatricks" | "maestro" | "nightowls" | "selfplay" | "founders2"
  | "blueprints" | "assistants" | "experts" | "dreamlogic" | "batteries";
export interface ResearchDef {
  id: ResearchId; name: string; hours: number; cost: number; effect: string; flavor: string;
  requires?: ResearchId[];
}
export const RESEARCH_UNLOCK_LABS = 2; // Neolabs founded before Research opens
export const RESEARCH_BASE_SLOTS = 1;
export const RESEARCH: ResearchDef[] = [
  { id: "assistant", name: "Lab Assistant", hours: 0.5, cost: 100, effect: "+1 research slot", flavor: "Very keen, slightly sticky" },
  { id: "batteries", name: "Better Batteries", hours: 2, cost: 500, effect: "Opens the Datacenter: Kilowatts, hardware generations and Cooling", flavor: "Now with 40% more zap", requires: ["assistant"] },
  { id: "attention2", name: "Longer Attention", hours: 1, cost: 300, effect: "Choose a second Teacher", flavor: "Two heads are better than one" },
  { id: "wisdomwell", name: "Wisdom Well", hours: 3, cost: 1000, effect: "Wisdom gained ×10", flavor: "Drop a coin, get an insight", requires: ["assistant"] },
  { id: "overnight", name: "Overnight Curriculum", hours: 4, cost: 2000, effect: "Offline progress ×2 and +24 hours to the offline cap", flavor: "Lessons while you sleep", requires: ["assistant"] },
  { id: "incubator", name: "Idea Incubator", hours: 6, cost: 5000, effect: "Ideas grow faster: Tokens^0.28 instead of ^0.25", flavor: "Keeps ideas warm until they hatch", requires: ["wisdomwell"] },
  { id: "daydream", name: "Daydream Engines", hours: 8, cost: 1e4, effect: "Generator tier 9: Daydream Engines", flavor: "Staring out of windows, at scale", requires: ["wisdomwell"] },
  { id: "genetics", name: "Trait Genetics", hours: 12, cost: 2e4, effect: "Each new model also carries its Teacher's trait at full strength", flavor: "It has its mother's curiosity", requires: ["attention2"] },
  { id: "permatricks", name: "Permanent Tricks", hours: 12, cost: 3e4, effect: "Tricks are never lost when you train a new model", flavor: "Some things you never forget", requires: ["incubator"] },
  { id: "maestro", name: "Milestone Maestro", hours: 16, cost: 5e4, effect: "Milestone bonus every 15 bought (Big Batches: 12)", flavor: "Celebrate early, celebrate often", requires: ["daydream"] },
  { id: "nightowls", name: "Night Owls", hours: 24, cost: 1e5, effect: "+1 research slot", flavor: "Who? Who is researching? We are", requires: ["overnight"] },
  { id: "selfplay", name: "Self-Play", hours: 24, cost: 1e5, effect: "Album models earn Wisdom while idle: 1% of this lab's Wisdom per hour, per 10 models", flavor: "They play chess with themselves and are very gracious about it", requires: ["genetics"] },
  { id: "founders2", name: "Inspired Founders", hours: 24, cost: 2e5, effect: "Inspiration gained ×3", flavor: "A whiteboard full of happy arrows", requires: ["wisdomwell", "nightowls"] },
  { id: "blueprints", name: "Neolab Blueprints", hours: 48, cost: 5e5, effect: "One-time Wisdom upgrades carry over to new Neolabs", flavor: "This time, the coffee machine goes by the window", requires: ["founders2"] },
  { id: "assistants", name: "Teaching Assistants", hours: 48, cost: 5e5, effect: "Autobuyers can be limited to a share of your Tokens, and tiers 9 to 12 get autobuyers", flavor: "Helpful, and very good at budgets", requires: ["maestro"] },
  { id: "experts", name: "Mixture of Experts", hours: 48, cost: 1e6, effect: "Every generator ×(1 + 0.5 × tiers unlocked)", flavor: "Everyone is the expert on something", requires: ["maestro", "permatricks"] },
  { id: "dreamlogic", name: "Dream Logic", hours: 72, cost: 2e6, effect: "Generator tiers 10 to 12", flavor: "Makes perfect sense until you wake up", requires: ["daydream", "experts"] },
];

// ---------- Datacenter: Compute as long-term progression ----------
// Kilowatts come from the Solar Garden over real time (also while the app is closed).
// Hardware generations raise the Rack exponent; everything here survives Neolabs.
export const SOLAR = { kwPerLevelPerHour: 2, baseCost: 4, costGrowth: 1.6 };
export interface HardwareDef { name: string; power: number; cost: number; flavor: string }
export const HARDWARE: HardwareDef[] = [
  { name: "Abacus Room", power: 2, cost: 0, flavor: "Clack clack clack" },
  { name: "Valve Hall", power: 3, cost: 12, flavor: "Warm and glowy" },
  { name: "GPU Barn", power: 4.5, cost: 80, flavor: "Smells faintly of toast" },
  { name: "Photonic Loom", power: 6.5, cost: 400, flavor: "Weaves light into answers" },
  { name: "Teacup Quantum", power: 9, cost: 1500, flavor: "Calculates while you sip" },
  { name: "Pocket Nebula", power: 12, cost: 5000, flavor: "Very small, very bright" },
];
/** Cooling: overclock Racks (count double) for an hour, then an hour to cool down. Real time. */
export const COOLING = { overclockSeconds: 3600, cooldownSeconds: 3600, rackFactor: 2 };
/** Prefab Racks: each level gives every new lab 5 Racks to start with. */
export const PREFAB = { racksPerLevel: 5, baseCost: 50, costGrowth: 3 };

// ---------- Domains: what each model studies (forever) ----------

export type DomainId = "music" | "cooking" | "gardening" | "astronomy" | "storytelling" | "tinkering";
export interface DomainDef { id: DomainId; name: string; icon: string; perk: string; flavor: string }
export const DOMAINS: DomainDef[] = [
  { id: "music", icon: "🎵", name: "Music", perk: "Learning Rate levels get stronger", flavor: "Humming helps the gradients flow" },
  { id: "cooking", icon: "🍳", name: "Cooking", perk: "Offline progress +5% per level", flavor: "Slow-cooked overnight" },
  { id: "gardening", icon: "🌱", name: "Gardening", perk: "Ideas +10% per level", flavor: "Ideas need sunlight and patience" },
  { id: "astronomy", icon: "🔭", name: "Astronomy", perk: "Tiers 5 and up +10% per level", flavor: "Looking up helps you think big" },
  { id: "storytelling", icon: "📖", name: "Storytelling", perk: "Family Album bonus +10% per level", flavor: "Every model has a story worth telling" },
  { id: "tinkering", icon: "🔧", name: "Tinkering", perk: "Racks 15% cheaper per level (compounding)", flavor: "Screwdrivers, string and enthusiasm" },
];
/** XP to go from level L to L+1. Domain levels have no cap. */
export const DOMAIN_XP = { base: 100, growth: 1.35, unlockLabs: 1, mastery: 25 };
export const domainLevelCost = (level: number) => DOMAIN_XP.base * Math.pow(DOMAIN_XP.growth, level);

// ---------- Breakthroughs: challenge runs with permanent rewards ----------

export type BreakthroughId = "tiny" | "nocoffee" | "speedrun" | "unplugged" | "lonely" | "overthinker";
export interface BreakthroughDef { id: BreakthroughId; name: string; rule: string; reward: string; goals: number[]; limits?: number[] }
export const BREAKTHROUGHS: BreakthroughDef[] = [
  { id: "tiny", name: "Tiny Model", rule: "Only the first 4 generator tiers", reward: "Tiers 1 to 4 output ×2 per tier cleared", goals: [1e12, 1e20, 1e30] },
  { id: "nocoffee", name: "No Coffee", rule: "No Tricks at all", reward: "Ideas grow faster with Tokens (exponent +0.01 per tier cleared)", goals: [1e15, 1e30, 1e50] },
  { id: "speedrun", name: "Speedrun", rule: "Reach the goal before the clock runs out", reward: "Wisdom from training ×(1 + tiers cleared)", goals: [1e12, 1e25, 1e45], limits: [180, 300, 600] },
  { id: "unplugged", name: "Unplugged", rule: "Racks do nothing", reward: "Each Rack adds +0.25 more per tier cleared", goals: [1e15, 1e30, 1e50] },
  { id: "lonely", name: "Lonely Learner", rule: "The Family Album gives no bonus", reward: "Album bonus ×(1 + 0.5 per tier cleared)", goals: [1e15, 1e30, 1e50] },
  { id: "overthinker", name: "Overthinker", rule: "Ideas ×10 but Tokens ÷1000", reward: "Ideas ×2 per tier cleared", goals: [1e15, 1e30, 1e50] },
];
export const BREAKTHROUGH_UNLOCK_LABS = 3;
export const BREAKTHROUGH_TIERS = ["I", "II", "III"];

// ---------- Release Day (third layer) and the town ----------

/**
 * Release Day needs this many Neolabs founded since the last one, plus 2 more per earlier Release Day,
 * up to maxLabs (whose Neolab target, 1e25 × 1000^60 = 1e205, stays well under NUMBER_CEILING).
 */
export const RELEASE = { labs: 10, labsStep: 2, maxLabs: 60 };
/**
 * Total Delight earned = floor(sqrt(lifetime Inspiration) / 5). Each Release Day pays the difference
 * from what you already have, so it rewards Inspiration earned, not how often you release.
 */
export const delightFor = (lifetimeInspiration: number): number =>
  Math.floor(Math.sqrt(Math.max(0, lifetimeInspiration)) / 5);
/** Numbers stop growing here so nothing overflows; Release Day arrives long before. */
export const NUMBER_CEILING = 1e300;
/** Town automation unlocks after this many Release Days. */
export const AUTO_FOUND_AT = 5;
export const AUTO_RELEASE_AT = 10;

export type BuildingId = "bakery" | "library" | "observatory" | "musichall" | "postoffice" | "park" | "lighthouse" | "school";
export interface BuildingDef { id: BuildingId; name: string; icon: string; cost: number; effect: string; flavor: string }
/** Each level costs twice the last. */
export const BUILDINGS: BuildingDef[] = [
  { id: "bakery", icon: "🥐", name: "Bakery", cost: 1, effect: "Offline progress ×(1 + level)", flavor: "Croissants for everyone who waited" },
  { id: "library", icon: "📚", name: "Library", cost: 2, effect: "Each level keeps one more Trick in every run, cheapest first", flavor: "Shh, the models are reading" },
  { id: "observatory", icon: "🔭", name: "Observatory", cost: 3, effect: "+1 research slot per level", flavor: "More stars, more questions" },
  { id: "musichall", icon: "🎻", name: "Music Hall", cost: 5, effect: "Neolab upgrades 10% cheaper per level (compounding)", flavor: "The orchestra tunes up for every new lab" },
  { id: "postoffice", icon: "📮", name: "Post Office", cost: 5, effect: "Graduates send postcards with gifts: Wisdom +25% per level", flavor: "Wish you were here!" },
  { id: "park", icon: "🌳", name: "Park", cost: 8, effect: "Keep 20% of Learning Rate levels per level through retraining (up to 80%)", flavor: "A good walk clears the weights" },
  { id: "lighthouse", icon: "🗼", name: "Lighthouse", cost: 13, effect: "Inspiration ×(1 + 0.5 × level)", flavor: "Guides new labs home" },
  { id: "school", icon: "🏫", name: "School", cost: 21, effect: "Every run starts with 10^(5 × level) Tokens", flavor: "New models arrive already knowing their letters" },
];

// ---------- Friendly Labs (requests that earn Goodwill) and Wonders ----------

export type RequestKind = "run" | "domain" | "labs" | "kw";
/** Three daily requests and one weekly one, refreshed on the real-time clock. */
export const REQUESTS = { daily: 3, dailyReward: 3, weeklyReward: 10, weeklyScale: 4 };
export const FRIENDLY_LABS = [
  "the Robot Choir", "Bumblebee Robotics", "the Kite Institute", "Lantern Street Lab", "the Pancake Collective",
  "Moss & Gears", "the Tide Pool Team", "Starfruit AI", "the Cozy Compiler Club", "Paper Boat Labs",
];

export type WonderId = "goodideas" | "garden" | "library" | "moon";
export interface WonderDef { id: WonderId; name: string; icon: string; goodwill: number; kw: number; models: number; effect: string; flavor: string }
export const WONDERS: WonderDef[] = [
  { id: "goodideas", icon: "💡", name: "The Lighthouse of Good Ideas", goodwill: 20, kw: 200, models: 0, effect: "Ideas grow faster with Tokens (exponent +0.02)", flavor: "Its beam lands on whoever needs an idea most" },
  { id: "garden", icon: "🌺", name: "The Garden Network", goodwill: 40, kw: 800, models: 5, effect: "Research runs twice as fast", flavor: "Every lab gets flowers, and the flowers talk to each other" },
  { id: "library", icon: "🏛️", name: "The Infinite Library", goodwill: 80, kw: 2000, models: 10, effect: "Generator tiers 13 to 16", flavor: "Somewhere in here is every book anyone will ever love" },
  { id: "moon", icon: "🌙", name: "The Moon Lullaby", goodwill: 150, kw: 4000, models: 20, effect: "Opens the Constellation Academy", flavor: "Sung softly, so the moon can sleep" },
];

// ---------- Constellation Academy (fourth layer, opened by the Moon Lullaby) ----------

export type WorldId =
  | "lowgravity" | "foggy" | "twinsuns" | "longnight" | "ocean" | "crystal"
  | "windy" | "tinymoon" | "meadow" | "aurora" | "comet" | "lullaby";
export interface WorldDef {
  id: WorldId; name: string; x: number; y: number; links: WorldId[];
  rule: string; bonus: string; goal: number; starlight: number;
  /** Token output is raised to this power during the visit (the world's thin air). */
  dilation: number;
}
/** The star map. Positions are on a 100 × 70 grid; links are both ways. */
export const WORLDS: WorldDef[] = [
  { id: "lowgravity", name: "Low Gravity", x: 12, y: 35, links: ["foggy", "twinsuns"], dilation: 0.95, rule: "Token output ^0.95. Tiers 5 and up ×10, tiers 1 to 4 ÷10", bonus: "Tiers 5 and up ×3", goal: 1e120, starlight: 1 },
  { id: "foggy", name: "Foggy Hollow", x: 28, y: 15, links: ["lowgravity", "longnight", "ocean"], dilation: 0.93, rule: "Token output ^0.93. No offline progress, Ideas ×2", bonus: "Ideas ×2", goal: 1e130, starlight: 1 },
  { id: "twinsuns", name: "Twin Suns", x: 28, y: 55, links: ["lowgravity", "crystal", "ocean"], dilation: 0.93, rule: "Token output ^0.93. Two models train at once: Tokens ×2, Wisdom ÷2", bonus: "Tokens ×2", goal: 1e130, starlight: 1 },
  { id: "longnight", name: "Long Night", x: 45, y: 8, links: ["foggy", "windy"], dilation: 0.9, rule: "Token output ^0.9. Everything runs at half speed", bonus: "Research runs 25% faster", goal: 1e140, starlight: 2 },
  { id: "ocean", name: "Ocean World", x: 45, y: 35, links: ["foggy", "twinsuns", "windy", "tinymoon"], dilation: 0.9, rule: "Token output ^0.9. Racks do nothing, Album bonus ×3", bonus: "Album bonus ×1.5", goal: 1e150, starlight: 2 },
  { id: "crystal", name: "Crystal Caves", x: 45, y: 62, links: ["twinsuns", "tinymoon"], dilation: 0.9, rule: "Token output ^0.9. Generators cost twice as much", bonus: "Generators 20% cheaper", goal: 1e150, starlight: 2 },
  { id: "windy", name: "Windy Peaks", x: 62, y: 18, links: ["longnight", "ocean", "meadow"], dilation: 0.87, rule: "Token output ^0.87. No Tricks, Learning Rate levels twice as strong", bonus: "Learning Rate levels +0.01 stronger", goal: 1e170, starlight: 3 },
  { id: "tinymoon", name: "Tiny Moon", x: 62, y: 50, links: ["ocean", "crystal", "aurora"], dilation: 0.9, rule: "Token output ^0.9. Only the first 6 tiers", bonus: "Tiers 1 to 6 ×2", goal: 1e140, starlight: 3 },
  { id: "meadow", name: "Star Meadow", x: 78, y: 12, links: ["windy", "comet"], dilation: 0.85, rule: "Token output ^0.85. Kilowatts can't be spent; Tokens ×100", bonus: "Solar Garden makes 50% more", goal: 1e200, starlight: 4 },
  { id: "aurora", name: "Aurora Shore", x: 78, y: 55, links: ["tinymoon", "comet"], dilation: 0.85, rule: "Token output ^0.85. Ideas ÷100", bonus: "Wisdom ×3", goal: 1e190, starlight: 4 },
  { id: "comet", name: "Comet's Rest", x: 86, y: 30, links: ["meadow", "aurora", "lullaby"], dilation: 0.82, rule: "Token output ^0.82. Racks count for half", bonus: "Each Rack adds +0.25 more", goal: 1e230, starlight: 5 },
  { id: "lullaby", name: "The Lullaby Star", x: 97, y: 46, links: ["comet"], dilation: 0.8, rule: "Token output ^0.8. All of Low Gravity, Foggy Hollow and Long Night at once", bonus: "Every other world's bonus is linked", goal: 1e280, starlight: 10 },
];
/** A finished world's bonus counts double when a world it links to is finished too. */
export type StarUpgradeId = "brighter" | "charts" | "comets";
export const STAR_UPGRADES: { id: StarUpgradeId; name: string; cost: number; costGrowth: number; effect: string }[] = [
  { id: "brighter", name: "Brighter Stars", cost: 1, costGrowth: 2, effect: "Token output ×10 per level" },
  { id: "charts", name: "Star Charts", cost: 2, costGrowth: 2, effect: "Delight +25% per level" },
  { id: "comets", name: "Comet Mail", cost: 3, costGrowth: 3, effect: "Friendly Lab requests pay +1 Goodwill per level" },
];
/** Each finished world sends this much Starlight per real day, so a hard world always gives way in time. */
export const STARLIGHT_PER_WORLD_PER_DAY = 1;
export const FINAL_MILESTONES = ["Paints a color nobody has seen before", "Writes a lullaby for the moon"];

export const OFFLINE = { baseEfficiency: 0.5, baseCapHours: 8, nightCapHours: 24 };
export const WARM_START = { seconds: 30, speed: 3 };
export const TAP_TOKENS = 1;

export const MILESTONES: { at: number; text: string }[] = [
  { at: 1e2, text: "Says its first word: \"hello?\"" },
  { at: 1e4, text: "Tells knock-knock jokes (badly)" },
  { at: 1e6, text: "Writes a haiku about soup" },
  { at: 1e9, text: "Helps a kid with fractions" },
  { at: 1e13, text: "Translates cat into dog" },
  { at: 1e18, text: "Designs a bicycle that's fun uphill" },
  { at: 1e25, text: "Returns every lost sock to its pair" },
  { at: 1e30, text: "Explains why toast lands butter-side down" },
  { at: 1e40, text: "Paints a color nobody has seen before" },
  { at: 1e60, text: "Writes a lullaby for the moon" },
];

export const MODEL_NAMES = [
  "Pip", "Mochi", "Biscuit", "Juniper", "Waffles", "Clover", "Pickle", "Nimbus",
  "Sprout", "Dumpling", "Marmalade", "Pebble", "Tofu", "Hazel", "Noodle", "Fig",
  "Button", "Kiwi", "Saffron", "Bramble",
];
