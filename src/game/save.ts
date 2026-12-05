import { TIERS } from "./config";
import { newGame, type GameState } from "./engine";

const KEY = "epochs-idle-save";

export function save(s: GameState, now: number) {
  s.lastSeen = now;
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function load(now: number): GameState {
  const raw = localStorage.getItem(KEY);
  if (!raw) return newGame(now);
  try {
    const data = JSON.parse(raw) as GameState;
    const fresh = newGame(now);
    const s = { ...fresh, ...data };
    // Tolerate saves from before a tier was added.
    while (s.tiers.length < TIERS.length) s.tiers.push({ bought: 0, amount: 0 });
    return s;
  } catch {
    return newGame(now);
  }
}

export function wipe() {
  localStorage.removeItem(KEY);
}
