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

export const LEARNING_RATE = { baseCost: 1e3, costGrowth: 10, speedPerLevel: 1.06 };

export const RACKS = { baseCost: 1e4, costGrowth: 8, multPerRack: 1.5, unlockAt: 1e6 };

export const TRICKS_UNLOCK_AT = 1e4;

export type TrickId =
  | "coffee" | "flashcards" | "bulk" | "attention" | "curriculum"
  | "nap" | "synthetic" | "distill" | "muses";

export interface TrickDef { id: TrickId; name: string; cost: number; effect: string; flavor: string }

export const TRICKS: TrickDef[] = [
  { id: "coffee", name: "Better Coffee", cost: 100, effect: "Scribblers ×2", flavor: "Decaf was a mistake" },
  { id: "flashcards", name: "Flash Cards", cost: 1e3, effect: "Tutors ×2", flavor: "Front: 'cat'. Back: 'also cat'" },
  { id: "bulk", name: "Bulk Buy", cost: 1e4, effect: "Unlocks buy max", flavor: "Why buy one when you can buy lots" },
  { id: "attention", name: "Attention Span", cost: 1e5, effect: "Each tier +1% per unit bought of it", flavor: "Finally, focus" },
  { id: "curriculum", name: "Curriculum Learning", cost: 1e7, effect: "Each tier +5% per 10 bought of the tier above", flavor: "Easy lessons first" },
  { id: "nap", name: "Nap Time", cost: 1e8, effect: "Offline progress 50% → 100%", flavor: "Models dream about Tokens" },
  { id: "synthetic", name: "Synthetic Data", cost: 1e10, effect: "Token output ×log10(Tokens)", flavor: "The model writes its own homework" },
  { id: "distill", name: "Self-Distillation", cost: 1e14, effect: "Racks +1% stronger per Learning Rate level", flavor: "Teaching yourself, but neater" },
  { id: "muses", name: "Mixture of Muses", cost: 1e20, effect: "Muses and above ×3", flavor: "Many hums make light work" },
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
  | "headstart" | "auto1" | "auto2" | "auto3" | "warm" | "album" | "draft"
  | "keepcoffee" | "night" | "muscle" | "auto4" | "auto5" | "auto6" | "auto7" | "auto8";
export interface WisdomDef { id: WisdomId; name: string; cost: number; effect: string; requires?: WisdomId }
export const WISDOM_TREE: WisdomDef[] = [
  { id: "headstart", name: "Head Start", cost: 1, effect: "Start each run with 10 Scribblers and 100 Tokens" },
  { id: "auto1", name: "Autobuy Scribblers", cost: 2, effect: "Buys Scribblers for you" },
  { id: "auto2", name: "Autobuy Tutors", cost: 4, effect: "Buys Tutors for you", requires: "auto1" },
  { id: "auto3", name: "Autobuy Mentors", cost: 8, effect: "Buys Mentors for you", requires: "auto2" },
  { id: "warm", name: "Warm Start", cost: 5, effect: "First 30 seconds of each run at 3× speed" },
  { id: "album", name: "Bigger Album", cost: 10, effect: "Family Album bonus ×1.5" },
  { id: "draft", name: "Trait Draft+", cost: 15, effect: "Choose from 4 traits instead of 3" },
  { id: "keepcoffee", name: "Keep the Coffee", cost: 20, effect: "Better Coffee and Flash Cards are never lost" },
  { id: "night", name: "Night Shift", cost: 25, effect: "Offline cap 8 → 24 hours" },
  { id: "muscle", name: "Muscle Memory", cost: 50, effect: "Keep 10% of Learning Rate levels" },
  { id: "auto4", name: "Autobuy Professors", cost: 100, effect: "Buys Professors for you", requires: "auto3" },
  { id: "auto5", name: "Autobuy Muses", cost: 300, effect: "Buys Muses for you", requires: "auto4" },
  { id: "auto6", name: "Autobuy Dreamers", cost: 1000, effect: "Buys Dreamers for you", requires: "auto5" },
  { id: "auto7", name: "Autobuy Constellations", cost: 3000, effect: "Buys Constellations for you", requires: "auto6" },
  { id: "auto8", name: "Autobuy Wonder Engines", cost: 10000, effect: "Buys Wonder Engines for you", requires: "auto7" },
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
