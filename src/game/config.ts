// All tunable numbers live here so the balance simulator and the game share them.
// Values are first guesses from the design doc; tune them with `npm run sim`.

export interface TierDef {
  name: string;
  unlockAt: number; // Tokens earned this run before the tier appears
  baseCost: number;
  costGrowth: number;
  rate: number; // units of the tier below (or Tokens for tier 1) per unit per second
  flavor: string;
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
