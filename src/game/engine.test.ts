import { describe, expect, it } from "vitest";
import * as G from "./engine";
import { RETRAIN_AT, wisdomFor } from "./config";

describe("engine", () => {
  it("buying a Scribbler costs 10 and raises the price", () => {
    const s = G.newGame();
    expect(G.buyTier(s, 0)).toBe(true);
    expect(s.tokens).toBe(0);
    expect(G.tierCost(s, 0)).toBeCloseTo(11.5);
    expect(G.buyTier(s, 0)).toBe(false);
  });

  it("buy max matches buying one at a time", () => {
    const a = G.newGame();
    const b = G.newGame();
    a.tokens = b.tokens = 1e6;
    a.earnedThisRun = b.earnedThisRun = 1e6;
    const n = G.buyTierMax(a, 0);
    let m = 0;
    while (G.buyTier(b, 0)) m++;
    expect(n).toBe(m);
    expect(a.tokens).toBeCloseTo(b.tokens, 3);
  });

  it("tier 2 produces tier 1 units, tier 1 produces Tokens", () => {
    const s = G.newGame();
    s.tiers[0] = { bought: 1, amount: 1 };
    s.tiers[1] = { bought: 1, amount: 1 };
    const t0 = s.tokens;
    G.step(s, 1);
    expect(s.tokens).toBeGreaterThan(t0);
    expect(s.tiers[0].amount).toBeGreaterThan(1);
  });

  it("training a new model keeps Racks and the Album but resets the run", () => {
    const s = G.newGame();
    s.earnedThisRun = RETRAIN_AT * 8;
    s.tokens = 5e9;
    s.racks = 3;
    s.tiers[0] = { bought: 50, amount: 80 };
    const gain = G.retrain(s, () => 0);
    expect(gain).toBe(2);
    expect(s.wisdom).toBe(2);
    expect(s.racks).toBe(3);
    expect(s.album).toHaveLength(1);
    expect(s.tiers[0].amount).toBe(0);
    expect(s.tokens).toBe(10);
    expect(s.traitChoices).toHaveLength(3);
    expect(G.albumMultiplier(s)).toBeGreaterThan(1);
  });

  it("cannot retrain before the threshold", () => {
    const s = G.newGame();
    s.earnedThisRun = RETRAIN_AT / 2;
    expect(G.retrain(s)).toBe(0);
    expect(s.album).toHaveLength(0);
  });

  it("Wisdom follows the cube root rule", () => {
    expect(wisdomFor(1e9)).toBe(1);
    expect(wisdomFor(1e12)).toBe(10);
    expect(wisdomFor(1e15)).toBe(100);
    expect(wisdomFor(5e8)).toBe(0);
  });

  it("offline progress is capped and earns Tokens", () => {
    const s = G.newGame();
    s.tiers[0] = { bought: 10, amount: 10 };
    const earned = G.catchUp(s, 100 * 3600);
    // 8 hour cap at 50% efficiency = 4 hours of 10 Tokens/s
    expect(earned).toBeCloseTo(10 * 4 * 3600, -2);
  });
});

describe("Ideas", () => {
  it("come from Tokens earned this run, not Tokens held", () => {
    const s = G.newGame();
    s.earnedThisRun = 1e4;
    expect(G.ideas(s)).toBe(10);
    s.tokens = 0; // spending Tokens does not change Ideas
    expect(G.ideas(s)).toBe(10);
  });

  it("pay for Tricks and Learning Rate", () => {
    const s = G.newGame();
    s.earnedThisRun = 1e4;
    s.tokens = 0;
    expect(G.buyTrick(s, "coffee")).toBe(true);
    expect(G.ideas(s)).toBe(7);
    expect(G.buyLearningRate(s)).toBe(true);
    expect(G.ideas(s)).toBe(3);
    expect(s.lrLevel).toBe(1);
  });

  it("reset with each new model", () => {
    const s = G.newGame();
    s.earnedThisRun = RETRAIN_AT;
    G.buyTrick(s, "coffee");
    G.retrain(s, () => 0);
    expect(s.ideasSpent).toBe(0);
    expect(G.ideas(s)).toBe(0); // nothing earned yet in the new run
  });
});

describe("Wisdom tree", () => {
  it("repeatable upgrades level up and get pricier", () => {
    const s = G.newGame();
    s.wisdom = 5 + 15;
    expect(G.buyWisdom(s, "roots")).toBe(true);
    expect(G.treeLevel(s, "roots")).toBe(1);
    expect(G.wisdomCost(s, "roots")).toBe(15);
    expect(G.buyWisdom(s, "roots")).toBe(true);
    expect(G.globalMultiplier(s)).toBe(3);
  });

  it("one-time upgrades can't be bought twice", () => {
    const s = G.newGame();
    s.wisdom = 10;
    expect(G.buyWisdom(s, "headstart")).toBe(true);
    expect(G.buyWisdom(s, "headstart")).toBe(false);
  });
});

describe("Neolab", () => {
  it("is locked until a run reaches the target", () => {
    const s = G.newGame();
    s.earnedThisRun = 1e20;
    expect(G.canFoundNeolab(s)).toBe(false);
    expect(G.foundNeolab(s)).toBe(0);
  });

  it("resets the lab but keeps Inspiration and lab upgrades", () => {
    const s = G.newGame();
    s.earnedThisRun = 1e25;
    s.wisdomEarned = 1e6;
    s.wisdom = 500;
    s.racks = 12;
    s.tree = ["headstart", "auto1"];
    s.album = [{ name: "Pip", trait: "curious", capability: 20 }];
    s.lab = ["hardware"];
    const preview = G.inspirationGain(s);
    const gain = G.foundNeolab(s, () => 0);
    expect(gain).toBe(preview);
    expect(gain).toBeGreaterThan(0);
    expect(s.inspiration).toBe(gain);
    expect(s.racks).toBe(0);
    expect(s.wisdom).toBe(0);
    expect(s.tree).toEqual([]);
    expect(s.album).toEqual([]);
    expect(s.lab).toEqual(["hardware"]);
    expect(s.labsFounded).toBe(1);
    expect(G.neolabTarget(s)).toBeGreaterThan(1e25);
  });

  it("Seed Funding and Endowment give each lab a head start", () => {
    const s = G.newGame();
    s.inspiration = 3;
    expect(G.buyLab(s, "seed")).toBe(true);
    expect(G.buyLab(s, "endowment")).toBe(true);
    s.earnedThisRun = 1e25;
    G.foundNeolab(s, () => 0);
    expect(s.racks).toBe(3);
    expect(G.hasTree(s, "auto1")).toBe(true);
    expect(s.wisdom).toBe(50);
  });

  it("Scaling Laws stops at its max level", () => {
    const s = G.newGame();
    s.inspiration = 1e6;
    let bought = 0;
    while (G.buyLab(s, "scaling")) bought++;
    expect(bought).toBe(5);
    expect(G.scalingPower(s)).toBeCloseTo(1.25);
  });
});

describe("Compute", () => {
  it("Racks multiply Token output by (1 + 0.5 x Racks)^2", () => {
    const s = G.newGame();
    s.racks = 4;
    expect(G.rackMultiplier(s)).toBe(9);
    s.racks = 10;
    expect(G.rackMultiplier(s)).toBe(36);
  });

  it("Lasting Racks raises each Rack to +75%", () => {
    const s = G.newGame();
    s.racks = 4;
    s.tree = ["lasting"];
    expect(G.rackMultiplier(s)).toBe(16);
  });
});

describe("Research", () => {
  const ready = () => {
    const s = G.newGame();
    s.labsFounded = 2;
    s.wisdom = 1e7;
    return s;
  };

  it("opens after two Neolabs", () => {
    const s = G.newGame();
    s.wisdom = 1e7;
    expect(G.startResearch(s, "assistant")).toBe(false);
    s.labsFounded = 2;
    expect(G.startResearch(s, "assistant")).toBe(true);
  });

  it("costs Wisdom, takes real time, and respects slots and prerequisites", () => {
    const s = ready();
    expect(G.startResearch(s, "wisdomwell")).toBe(false); // needs Lab Assistant
    expect(G.startResearch(s, "assistant")).toBe(true);
    expect(s.wisdom).toBe(1e7 - 100);
    expect(G.startResearch(s, "attention2")).toBe(false); // only one slot
    G.tickResearch(s, 1799);
    expect(G.hasResearch(s, "assistant")).toBe(false);
    G.tickResearch(s, 1);
    expect(G.hasResearch(s, "assistant")).toBe(true);
    expect(G.researchSlots(s)).toBe(2);
    expect(G.startResearch(s, "attention2")).toBe(true);
    expect(G.startResearch(s, "wisdomwell")).toBe(true);
  });

  it("keeps running while the app is closed, beyond the offline cap", () => {
    const s = ready();
    G.startResearch(s, "assistant");
    G.tickResearch(s, 1800);
    G.startResearch(s, "wisdomwell"); // 3 hours
    G.startResearch(s, "attention2"); // 1 hour
    G.catchUp(s, 100 * 3600);
    expect(G.hasResearch(s, "wisdomwell")).toBe(true);
    expect(G.hasResearch(s, "attention2")).toBe(true);
  });

  it("survives founding a Neolab", () => {
    const s = ready();
    s.research = ["wisdomwell", "permatricks"];
    s.earnedThisRun = 1e30;
    G.foundNeolab(s, () => 0);
    expect(s.research).toEqual(["wisdomwell", "permatricks"]);
  });

  it("Wisdom Well multiplies Wisdom gained by 10", () => {
    const s = ready();
    s.earnedThisRun = 1e12;
    expect(G.wisdomGain(s)).toBe(10);
    s.research = ["wisdomwell"];
    expect(G.wisdomGain(s)).toBe(100);
  });

  it("Daydream Engines gate tier 9", () => {
    const s = ready();
    s.earnedThisRun = 1e40;
    expect(G.tierUnlocked(s, 8)).toBe(false);
    s.research = ["daydream"];
    expect(G.tierUnlocked(s, 8)).toBe(true);
    expect(G.tierUnlocked(s, 9)).toBe(false); // Dream Logic opens 10 to 12
  });

  it("Permanent Tricks keeps Tricks through retraining", () => {
    const s = ready();
    s.research = ["permatricks"];
    s.tricks = ["coffee", "synthetic"];
    s.earnedThisRun = 1e9;
    G.retrain(s, () => 0);
    expect(s.tricks).toEqual(["coffee", "synthetic"]);
  });

  it("a second Teacher passes on its trait", () => {
    const s = ready();
    s.album = [
      { name: "Pip", trait: "curious", capability: 9 },
      { name: "Mochi", trait: "dreamy", capability: 9 },
    ];
    G.setTeacher(s, 0);
    G.setTeacher2(s, 1);
    expect(s.teacher2).toBe(null); // needs Longer Attention
    s.research = ["attention2"];
    G.setTeacher2(s, 1);
    expect(G.traitStrength(s, "dreamy")).toBe(0.5);
  });
});

describe("Datacenter", () => {
  const dc = () => {
    const s = G.newGame(0);
    s.research = ["batteries"];
    return s;
  };

  it("stays shut until Better Batteries is researched", () => {
    const s = G.newGame(0);
    s.kilowatts = 1e6;
    expect(G.kwPerSecond(s)).toBe(0);
    expect(G.buySolar(s)).toBe(false);
    expect(G.overclock(s)).toBe(false);
  });

  it("the Solar Garden makes Kilowatts in real time, also while away", () => {
    const s = dc();
    G.tickDatacenter(s, 3600);
    expect(s.kilowatts).toBeCloseTo(2);
    const before = s.kilowatts;
    G.catchUp(s, 10 * 3600);
    expect(s.kilowatts - before).toBeCloseTo(20); // real time, not offline-efficiency time
  });

  it("better hardware raises the Rack exponent", () => {
    const s = dc();
    s.racks = 10;
    const base = G.rackMultiplier(s);
    s.kilowatts = 12;
    expect(G.buyHardware(s)).toBe(true);
    expect(s.kilowatts).toBe(0);
    expect(G.rackMultiplier(s)).toBeCloseTo(base * 6);
  });

  it("Overclock doubles Racks for an hour, then cools down", () => {
    const s = dc();
    s.racks = 10;
    const base = G.rackMultiplier(s);
    expect(G.overclock(s)).toBe(true);
    expect(G.rackMultiplier(s)).toBeCloseTo(base * (11 / 6) ** 2);
    expect(G.overclock(s)).toBe(false);
    G.tickDatacenter(s, 3700);
    expect(s.overclockLeft).toBe(0);
    expect(s.cooldownLeft).toBeCloseTo(3500);
    expect(G.canOverclock(s)).toBe(false);
    G.tickDatacenter(s, 3500);
    expect(G.canOverclock(s)).toBe(true);
  });

  it("Prefab Racks give a new lab its starting Racks and survive the reset", () => {
    const s = dc();
    s.kilowatts = 50;
    expect(G.buyPrefab(s)).toBe(true);
    s.earnedThisRun = s.bestRun = 1e30;
    s.wisdomEarned = 1e9;
    G.foundNeolab(s, () => 0);
    expect(s.racks).toBe(5);
    expect(s.prefab).toBe(1);
    expect(s.research).toContain("batteries");
  });
});

describe("Domains", () => {
  const lab = () => {
    const s = G.newGame(0);
    s.labsFounded = 1;
    return s;
  };

  it("a graduating model gives its Domain XP equal to its Capability", () => {
    const s = lab();
    G.setDomain(s, "gardening");
    s.earnedThisRun = 1e40;
    G.retrain(s, () => 0);
    expect(s.domains.gardening).toEqual({ level: 0, xp: 40 });
    expect(s.domain).toBe("gardening"); // the choice sticks
  });

  it("levels up with rising XP costs and boosts its perk", () => {
    const s = lab();
    const before = G.ideasMultiplier(s);
    G.setDomain(s, "gardening");
    s.domains.gardening = { level: 0, xp: 90 };
    s.earnedThisRun = 1e100; // 100 XP more: level 1 costs 100, level 2 costs 135
    G.retrain(s, () => 0);
    expect(s.domains.gardening!.level).toBe(1);
    expect(s.domains.gardening!.xp).toBeCloseTo(90);
    expect(G.ideasMultiplier(s)).toBeCloseTo(before * 1.1);
  });

  it("Mastery at level 25 doubles the perk", () => {
    const s = lab();
    s.domains.tinkering = { level: 24, xp: 0 };
    expect(G.domainPower(s, "tinkering")).toBe(24);
    s.domains.tinkering.level = 25;
    expect(G.domainPower(s, "tinkering")).toBe(50);
  });

  it("is locked before the first Neolab", () => {
    const s = G.newGame(0);
    G.setDomain(s, "music");
    expect(s.domain).toBe(null);
  });
});

describe("Breakthroughs", () => {
  const lab = () => {
    const s = G.newGame(0);
    s.labsFounded = 3;
    return s;
  };

  it("Tiny Model locks tiers past 4 and clears at its goal", () => {
    const s = lab();
    s.earnedThisRun = 1e40;
    expect(G.startBreakthrough(s, "tiny")).toBe(true);
    expect(s.earnedThisRun).toBe(0);
    s.earnedThisRun = 1e40;
    expect(G.tierUnlocked(s, 4)).toBe(false);
    expect(G.tierUnlocked(s, 3)).toBe(true);
    G.step(s, 0.1);
    expect(s.challenge).toBe(null);
    expect(G.cleared(s, "tiny")).toBe(1);
    expect(G.tierUnlocked(s, 4)).toBe(true);
  });

  it("Speedrun ends when the clock runs out, without a reward", () => {
    const s = lab();
    G.startBreakthrough(s, "speedrun");
    s.runSeconds = 181;
    G.step(s, 0.1);
    expect(s.challenge).toBe(null);
    expect(G.cleared(s, "speedrun")).toBe(0);
    expect(s.challengeNote).toMatch(/Out of time/);
  });

  it("No Coffee switches Tricks off, and its reward speeds up Ideas", () => {
    const s = lab();
    s.tricks = ["coffee"];
    s.research = ["permatricks"];
    G.startBreakthrough(s, "nocoffee");
    expect(s.tricks).toEqual(["coffee"]); // kept, just switched off
    expect(G.buyTrick(s, "flashcards")).toBe(false);
    const base = G.ideasExponent(s);
    s.breakthroughs.nocoffee = 2;
    expect(G.ideasExponent(s)).toBeCloseTo(base + 0.02);
  });

  it("Auto-Graduate waits during a Breakthrough", () => {
    const s = lab();
    s.tree = ["autograd"];
    G.startBreakthrough(s, "unplugged");
    s.earnedThisRun = 1e12;
    expect(G.autoGraduateReady(s)).toBe(false);
    expect(G.rackMultiplier(s)).toBe(1);
  });
});

describe("Release Day and the town", () => {
  const ready = () => {
    const s = G.newGame(0);
    s.labsFounded = 10;
    s.inspiration = 50;
    s.inspirationLifetime = 1000;
    s.lab = ["seed"];
    s.research = ["assistant", "batteries"];
    s.domains = { music: { level: 3, xp: 0 } };
    s.hardware = 2;
    return s;
  };

  it("needs 10 Neolabs, then 2 more each time", () => {
    const s = ready();
    s.labsFounded = 9;
    expect(G.canRelease(s)).toBe(false);
    s.labsFounded = 10;
    expect(G.delightGain(s)).toBe(6); // floor(sqrt(1000) / 5)
    G.releaseDay(s, () => 0);
    expect(G.releaseLabsNeeded(s)).toBe(12);
    s.labsFounded = 12;
    expect(G.delightGain(s)).toBe(0); // no new Inspiration, no new Delight
    s.inspirationLifetime = 1e4;
    expect(G.delightGain(s)).toBe(14); // floor(100 / 5) = 20 total, minus 6 already earned
    s.releases = 100;
    expect(G.releaseLabsNeeded(s)).toBe(60); // capped so the Neolab target stays reachable
  });

  it("resets Neolabs and Inspiration but keeps research, Domains and the Datacenter", () => {
    const s = ready();
    expect(G.releaseDay(s, () => 0)).toBe(6);
    expect(s.delight).toBe(6);
    expect(s.labsFounded).toBe(0);
    expect(s.inspiration).toBe(0);
    expect(s.lab).toEqual([]);
    expect(s.research).toContain("batteries");
    expect(s.domains.music!.level).toBe(3);
    expect(s.hardware).toBe(2);
    expect(G.researchUnlocked(s)).toBe(true); // unlocks stay open after Release Day
    expect(G.domainsUnlocked(s)).toBe(true);
  });

  it("town buildings cost Delight, double per level, and do things", () => {
    const s = ready();
    G.releaseDay(s, () => 0);
    const slots = G.researchSlots(s);
    expect(G.buyBuilding(s, "observatory")).toBe(true); // costs 3
    expect(s.delight).toBe(3);
    s.delight = 1;
    expect(G.researchSlots(s)).toBe(slots + 1);
    expect(G.buildingCost(s, "observatory")).toBe(6);
    expect(G.buyBuilding(s, "library")).toBe(false); // costs 2, only 1 left
    expect(G.buyBuilding(s, "bakery")).toBe(true);
    expect(G.offlineEfficiency(s)).toBeCloseTo(2 * 0.5);
  });

  it("the Library and School give every run a head start", () => {
    const s = ready();
    s.town = { library: 2, school: 1 };
    s.earnedThisRun = 1e10;
    G.retrain(s, () => 0);
    expect(s.tricks.length).toBe(2);
    expect(s.tokens).toBe(1e5);
  });

  it("numbers stop at the ceiling instead of overflowing", () => {
    const s = G.newGame(0);
    s.tiers[0].amount = 1e305;
    G.step(s, 1);
    expect(Number.isFinite(s.tokens)).toBe(true);
    expect(s.earnedThisRun).toBe(1e300);
  });
});

describe("Friendly Labs", () => {
  const town = () => {
    const s = G.newGame(0);
    s.releases = 1;
    s.labsFounded = 1;
    s.bestEver = 1e40;
    return s;
  };

  it("post three daily requests and one weekly one, refreshed on the real clock", () => {
    const s = town();
    G.tickClock(s, 1);
    expect(s.requests.filter((r) => !r.weekly).length).toBe(3);
    expect(s.requests.filter((r) => r.weekly).length).toBe(1);
    const first = JSON.stringify(s.requests);
    G.tickClock(s, 3600);
    expect(JSON.stringify(s.requests)).toBe(first); // same day, same requests
    G.tickClock(s, 86400);
    expect(s.requests.filter((r) => !r.weekly)).not.toEqual(JSON.parse(first).filter((r: G.Request) => !r.weekly));
  });

  it("filling a request pays Goodwill once", () => {
    const s = town();
    s.requests = [{ kind: "labs", lab: "the Robot Choir", target: 1, progress: 0, reward: 2, weekly: false, done: false }];
    s.requestDay = 0;
    s.requestWeek = 0;
    s.earnedThisRun = s.bestRun = 1e30;
    s.wisdomEarned = 1e9;
    G.foundNeolab(s, () => 0);
    expect(s.goodwill).toBe(2);
    expect(s.requests[0].done).toBe(true);
  });

  it("run requests aim above your best run so far", () => {
    const s = town();
    for (let seed = 0; seed < 40; seed++) {
      const r = G.makeRequest(s, seed, false);
      if (r.kind === "run") expect(r.target).toBeGreaterThan(1e40);
    }
  });
});

describe("Wonders", () => {
  const ready = () => {
    const s = G.newGame(0);
    s.releases = 1;
    s.town = { lighthouse: 1 };
    return s;
  };

  it("take Goodwill and Kilowatts over time, one Wonder at a time", () => {
    const s = ready();
    s.goodwill = 15;
    s.kilowatts = 300;
    expect(G.contributeToWonder(s)).toBe(true);
    expect(s.goodwill).toBe(0);
    expect(s.kilowatts).toBe(100);
    expect(G.hasWonder(s, "goodideas")).toBe(false);
    const before = G.ideasExponent(s);
    s.goodwill = 5;
    G.contributeToWonder(s);
    expect(G.hasWonder(s, "goodideas")).toBe(true);
    expect(G.ideasExponent(s)).toBeCloseTo(before + 0.02);
    expect(G.currentWonder(s)!.id).toBe("garden");
  });

  it("donated models leave the Album and Teachers stay pointed at the right model", () => {
    const s = ready();
    s.wonders = ["goodideas"];
    s.album = [
      { name: "Pip", trait: "curious", capability: 30 },
      { name: "Mochi", trait: "dreamy", capability: 9 },
      { name: "Fig", trait: "chatty", capability: 20 },
    ];
    s.teacher = 2;
    expect(G.donateModel(s)).toBe(true);
    expect(s.album.map((a) => a.name)).toEqual(["Pip", "Fig"]);
    expect(s.teacher).toBe(1);
    expect(G.wonderParts(s, "garden").models).toBe(1);
  });

  it("the Infinite Library opens tiers 13 to 16, and the Garden Network speeds research", () => {
    const s = ready();
    s.earnedThisRun = 1e200;
    expect(G.tierUnlocked(s, 12)).toBe(false);
    s.wonders = ["goodideas", "garden", "library"];
    expect(G.tierUnlocked(s, 12)).toBe(true);
    s.projects = [{ id: "assistant", left: 100 }];
    G.tickResearch(s, 50);
    expect(s.research).toContain("assistant");
  });
});

describe("Town automation", () => {
  it("auto-founds Neolabs and holds Release Day once unlocked", () => {
    const s = G.newGame(0);
    s.releases = 10;
    s.model.trait = "dreamy";
    s.earnedThisRun = s.bestRun = 1e30;
    s.wisdomEarned = 1e9;
    G.step(s, 0.01);
    expect(s.labsFounded).toBe(0); // toggles start off
    s.autoFound = true;
    G.step(s, 0.01);
    expect(s.labsFounded).toBe(1);
    expect(s.traitChoices).toBe(null); // picked a trait on its own
    s.autoRelease = true;
    s.labsFounded = 30;
    s.inspirationLifetime = 1e6;
    G.step(s, 0.01);
    expect(s.releases).toBe(11);
    expect(s.delight).toBe(200);
  });
});

describe("Constellation Academy", () => {
  const academy = () => {
    const s = G.newGame(0);
    s.wonders = ["goodideas", "garden", "library", "moon"];
    return s;
  };

  it("opens with the Moon Lullaby, starting at Low Gravity", () => {
    const s = G.newGame(0);
    expect(G.canVisit(s, "lowgravity")).toBe(false);
    const a = academy();
    expect(G.canVisit(a, "lowgravity")).toBe(true);
    expect(G.canVisit(a, "foggy")).toBe(false);
  });

  it("a world's rule applies during the visit, and its goal finishes it for Starlight", () => {
    const s = academy();
    G.visitWorld(s, "lowgravity", () => 0);
    s.tiers[0].bought = 1;
    s.tiers[4].bought = 1;
    s.world = null;
    const low = G.tierMultiplier(s, 0);
    const high = G.tierMultiplier(s, 4);
    s.world = "lowgravity";
    expect(G.tierMultiplier(s, 0)).toBeCloseTo(low * 0.1);
    expect(G.tierMultiplier(s, 4)).toBeCloseTo(high * 10);
    s.earnedThisRun = 1e121;
    G.step(s, 0.01);
    expect(s.world).toBe(null);
    expect(s.starlight).toBe(1);
    expect(G.worldPower(s, "lowgravity")).toBe(1);
    expect(G.canVisit(s, "foggy")).toBe(true); // linked neighbours open up
  });

  it("linked finished worlds count double", () => {
    const s = academy();
    s.worldsDone = ["foggy"];
    expect(G.worldPower(s, "foggy")).toBe(1);
    s.worldsDone.push("lowgravity");
    expect(G.worldPower(s, "foggy")).toBe(2);
    expect(G.worldPower(s, "twinsuns")).toBe(0);
  });

  it("Starlight buys Brighter Stars", () => {
    const s = academy();
    s.starlight = 3;
    const before = G.globalMultiplier(s);
    expect(G.buyStar(s, "brighter")).toBe(true);
    expect(G.globalMultiplier(s)).toBeCloseTo(before * 10);
    expect(G.starCost(s, "brighter")).toBe(2);
  });

  it("founding a campus starts over like a Release Day and lasts through retraining", () => {
    const s = academy();
    s.labsFounded = 7;
    s.inspiration = 40;
    s.releases = 3;
    s.delight = 5;
    G.visitWorld(s, "lowgravity", () => 0);
    expect(s.labsFounded).toBe(0);
    expect(s.inspiration).toBe(0);
    expect(s.delight).toBe(5);
    expect(s.releases).toBe(3);
    expect(s.traitChoices).toBe(null);
    s.earnedThisRun = 1e10;
    G.retrain(s, () => 0);
    expect(s.world).toBe("lowgravity");
  });
});

describe("Starlight trickle", () => {
  it("each finished world sends 1 Starlight per real day", () => {
    const s = G.newGame(0);
    s.worldsDone = ["lowgravity", "foggy"];
    G.tickClock(s, 86400);
    expect(s.starlight).toBeCloseTo(2);
  });
});
