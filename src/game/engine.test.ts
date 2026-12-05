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
