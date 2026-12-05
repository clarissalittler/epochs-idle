import "./style.css";
import { TIERS, TRICKS, TRAITS, WISDOM_TREE, MILESTONES, RETRAIN_AT, type TraitId } from "../game/config";
import * as G from "../game/engine";
import { fmt, fmtTime } from "../game/format";
import { load, save, wipe } from "../game/save";

type Tab = "lab" | "tricks" | "album" | "wisdom";
let tab: Tab = "lab";
let buyMax = false;
let awayNote: string | null = null;

const now = () => Date.now();
// Playtest helper: ?speed=50 runs the game 50x faster.
const SPEED = Math.max(1, Number(new URLSearchParams(location.search).get("speed")) || 1);
let s = load(now());

// Offline catch-up on launch.
const away = (now() - s.lastSeen) / 1000;
if (away > 30) {
  const earned = G.catchUp(s, away);
  if (earned > 0) awayNote = `You were away for ${fmtTime(away)}. ${s.model.name} and friends earned ${fmt(earned)} Tokens.`;
}

const app = document.getElementById("app")!;
const traitName = (id: TraitId | null) => (id ? TRAITS.find((t) => t.id === id)!.name : "no trait yet");

function milestoneText(): string {
  let text = "Is still booting up...";
  for (const m of MILESTONES) if (s.earnedThisRun >= m.at) text = m.text;
  return text;
}
function nextMilestone() {
  return MILESTONES.find((m) => s.earnedThisRun < m.at);
}

function header(): string {
  const next = nextMilestone();
  const pct = next ? Math.min(100, (Math.log10(Math.max(1, s.earnedThisRun)) / Math.log10(next.at)) * 100) : 100;
  return `
  <header>
    <div class="model">
      <button class="avatar" data-action="tap" aria-label="Feed ${s.model.name} some Tokens">🤖</button>
      <div>
        <div class="name">${s.model.name} <span class="trait">${traitName(s.model.trait)}</span></div>
        <div class="can">${milestoneText()}</div>
        <div class="bar"><div style="width:${pct.toFixed(1)}%"></div></div>
        <div class="small">${next ? `Next at ${fmt(next.at)} Tokens: ${next.text}` : "Every milestone reached!"}</div>
      </div>
    </div>
    <div class="tokens"><b>${fmt(s.tokens)}</b> Tokens <span class="small">+${fmt(G.tokensPerSecond(s))}/s</span></div>
    ${retrainBar()}
  </header>`;
}

function retrainBar(): string {
  if (!G.canRetrain(s)) {
    if (s.album.length === 0) return "";
    return `<div class="retrain off small">Train a New Model at ${fmt(RETRAIN_AT)} Tokens this run</div>`;
  }
  const gain = G.wisdomGain(s);
  const glow = gain >= Math.max(1, s.wisdomEarned) ? "glow" : "";
  return `<button class="retrain ${glow}" data-action="retrain">🎓 Train a New Model (+${fmt(gain)} Wisdom)</button>`;
}

function tabs(): string {
  const t = (id: Tab, label: string, show = true) =>
    show ? `<button class="tab ${tab === id ? "on" : ""}" data-action="tab" data-id="${id}">${label}</button>` : "";
  return `<nav>${t("lab", "Lab")}${t("tricks", "Tricks", G.tricksUnlocked(s))}${t("album", "Album", s.album.length > 0)}${t("wisdom", "Wisdom", s.wisdomEarned > 0)}</nav>`;
}

function lab(): string {
  const rows = TIERS.map((def, i) => {
    if (!G.tierUnlocked(s, i)) return "";
    const t = s.tiers[i];
    const cost = G.tierCost(s, i);
    const makes = i === 0 ? "Tokens" : TIERS[i - 1].name;
    return `
    <div class="row">
      <div class="info">
        <div class="title">${def.name} <span class="count">${fmt(t.amount)}</span></div>
        <div class="small">${def.flavor}</div>
        <div class="small">+${fmt(G.tierOutput(s, i))} ${makes}/s · ×${fmt(G.tierMultiplier(s, i))}</div>
      </div>
      <button class="buy" data-action="tier" data-id="${i}" ${s.tokens < cost ? "disabled" : ""}>Buy<br><span class="small">${fmt(cost)}</span></button>
    </div>`;
  }).join("");
  const nextTier = TIERS.findIndex((_, i) => !G.tierUnlocked(s, i));
  const teaser = nextTier >= 0 ? `<div class="small center">Something new appears at ${fmt(TIERS[nextTier].unlockAt)} Tokens...</div>` : "";
  const bulk = s.tricks.includes("bulk")
    ? `<label class="small toggle"><input type="checkbox" data-action="buymax" ${buyMax ? "checked" : ""}> Buy max</label>` : "";
  return bulk + rows + teaser;
}

function tricks(): string {
  const lr = G.lrCost(s);
  const lrRow = `
    <div class="row">
      <div class="info"><div class="title">Learning Rate <span class="count">Lv ${s.lrLevel}</span></div>
      <div class="small">Every generator works 6% faster per level (now ×${fmt(G.speed(s))})</div></div>
      <button class="buy" data-action="lr" ${s.tokens < lr ? "disabled" : ""}>Raise<br><span class="small">${fmt(lr)}</span></button>
    </div>`;
  const rack = G.racksUnlocked(s) ? `
    <div class="row keep">
      <div class="info"><div class="title">Compute Rack <span class="count">${s.racks}</span></div>
      <div class="small">Token output ×1.5 each, now ×${fmt(G.rackMultiplier(s))}. Racks stay when you train a new model.</div></div>
      <button class="buy" data-action="rack" ${s.tokens < G.rackCost(s) ? "disabled" : ""}>Build<br><span class="small">${fmt(G.rackCost(s))}</span></button>
    </div>` : "";
  const list = TRICKS.filter((t) => !s.tricks.includes(t.id)).slice(0, 4).map((t) => `
    <div class="row">
      <div class="info"><div class="title">${t.name}</div><div class="small">${t.effect}</div><div class="small flavor">${t.flavor}</div></div>
      <button class="buy" data-action="trick" data-id="${t.id}" ${s.tokens < t.cost ? "disabled" : ""}>Learn<br><span class="small">${fmt(t.cost)}</span></button>
    </div>`).join("");
  const known = s.tricks.length ? `<div class="small center">Known tricks: ${s.tricks.map((id) => TRICKS.find((t) => t.id === id)!.name).join(", ")}</div>` : "";
  return lrRow + rack + list + known;
}

function album(): string {
  const bonus = `<div class="small center">The Family Album boosts Token output ×${fmt(G.albumMultiplier(s))}. Pick a Teacher to pass on half of its trait.</div>`;
  return bonus + s.album.map((a, i) => `
    <div class="row ${s.teacher === i ? "teacher" : ""}">
      <div class="info"><div class="title">🎓 ${a.name} <span class="trait">${traitName(a.trait)}</span></div>
      <div class="small">Reached Capability ${a.capability.toFixed(1)}</div></div>
      <button class="buy" data-action="teacher" data-id="${i}">${s.teacher === i ? "Teacher ✓" : "Make Teacher"}</button>
    </div>`).reverse().join("");
}

function wisdom(): string {
  const head = `<div class="tokens center"><b>${fmt(s.wisdom)}</b> Wisdom to spend</div>`;
  return head + WISDOM_TREE.filter((w) => !w.requires || G.hasTree(s, w.requires)).map((w) => {
    const owned = G.hasTree(s, w.id);
    return `
    <div class="row ${owned ? "owned" : ""}">
      <div class="info"><div class="title">${w.name}</div><div class="small">${w.effect}</div></div>
      <button class="buy" data-action="wisdom" data-id="${w.id}" ${owned || s.wisdom < w.cost ? "disabled" : ""}>${owned ? "Owned" : `${fmt(w.cost)} W`}</button>
    </div>`;
  }).join("");
}

function modal(): string {
  if (s.traitChoices) {
    return `<div class="modal"><div class="card">
      <h2>Meet ${s.model.name}!</h2>
      <p>${s.album[s.album.length - 1]?.name ?? "Your last model"} has graduated and joined the Family Album. What is ${s.model.name} like?</p>
      ${s.traitChoices.map((id) => {
        const t = TRAITS.find((x) => x.id === id)!;
        return `<button class="choice" data-action="trait" data-id="${id}"><b>${t.name}</b><br><span class="small">${t.effect}</span></button>`;
      }).join("")}
    </div></div>`;
  }
  if (awayNote) {
    return `<div class="modal"><div class="card"><h2>Welcome back!</h2><p>${awayNote}</p>
      <button class="choice" data-action="dismiss">Lovely</button></div></div>`;
  }
  return "";
}

function body(): string {
  switch (tab) {
    case "lab": return lab();
    case "tricks": return tricks();
    case "album": return album();
    case "wisdom": return wisdom();
  }
}

let last = "";
function render() {
  const html = header() + tabs() + `<main>${body()}</main>` +
    `<footer class="small"><button class="link" data-action="reset">Wipe save</button></footer>` + modal();
  if (html !== last) {
    app.innerHTML = html;
    last = html;
  }
}

// Actions fire on pointerdown so a re-render between press and release can't swallow a tap.
app.addEventListener("pointerdown", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!el || (el as HTMLButtonElement).disabled) return;
  const id = el.dataset.id ?? "";
  switch (el.dataset.action) {
    case "tap": G.tap(s); break;
    case "tab": tab = id as Tab; break;
    case "tier": buyMax ? G.buyTierMax(s, Number(id)) : G.buyTier(s, Number(id)); break;
    case "buymax": buyMax = !buyMax; e.preventDefault(); break;
    case "lr": G.buyLearningRate(s); break;
    case "rack": G.buyRack(s); break;
    case "trick": G.buyTrick(s, id as never); break;
    case "teacher": G.setTeacher(s, s.teacher === Number(id) ? null : Number(id)); break;
    case "wisdom": G.buyWisdom(s, id as never); break;
    case "trait": G.chooseTrait(s, id as TraitId); break;
    case "dismiss": awayNote = null; break;
    case "retrain": G.retrain(s); tab = "lab"; save(s, now()); break;
    case "reset":
      if (confirm("Wipe your save and start over?")) { wipe(); s = load(now()); }
      break;
  }
  render();
});

// Game loop: fixed 20 ticks per second, render at 5 per second.
let prev = now();
setInterval(() => {
  const t = now();
  if (document.visibilityState === "hidden") { prev = t; return; }
  const dt = Math.min(1, (t - prev) / 1000);
  prev = t;
  if (!s.traitChoices) for (let k = 0; k < SPEED; k++) G.step(s, dt);
}, 50);
setInterval(render, 200);
setInterval(() => save(s, now()), 5000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") save(s, now());
  else {
    const gap = (now() - s.lastSeen) / 1000;
    if (gap > 30) {
      const earned = G.catchUp(s, gap);
      if (earned > 0) awayNote = `You were away for ${fmtTime(gap)}. Your models earned ${fmt(earned)} Tokens.`;
    }
    s.lastSeen = now();
    prev = now();
  }
});

if (s.album.length === 0 && !s.model.trait) G.chooseTrait(s, "curious");
render();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
