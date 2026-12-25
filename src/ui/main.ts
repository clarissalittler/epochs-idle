import "./style.css";
import { TIERS, TRICKS, TRAITS, WISDOM_TREE, LAB_UPGRADES, RESEARCH, HARDWARE, COOLING, PREFAB, SOLAR, DOMAINS, DOMAIN_XP, domainLevelCost, BREAKTHROUGHS, BREAKTHROUGH_TIERS, BUILDINGS, delightFor, WONDERS, WORLDS, STAR_UPGRADES, FINAL_MILESTONES, MILESTONES, RETRAIN_AT, type TraitId } from "../game/config";
import * as G from "../game/engine";
import { fmt, fmtTime } from "../game/format";
import { load, save, wipe } from "../game/save";

type Tab = "lab" | "tricks" | "album" | "wisdom" | "neolab" | "research" | "datacenter" | "domains" | "breakthroughs" | "town" | "friends" | "academy";
let tab: Tab = (new URLSearchParams(location.search).get("tab") as Tab) || "lab";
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
    <div class="tokens"><b>${fmt(s.tokens)}</b> Tokens <span class="small">+${fmt(G.tokensPerSecond(s))}/s</span>
      ${G.tricksUnlocked(s) ? `<span class="ideas">💡 <b>${fmt(G.ideas(s))}</b> Ideas</span>` : ""}</div>
    ${s.labsFounded > 0 ? `<div class="small">${G.labName(s)} · Lab ${s.labsFounded + 1}</div>` : ""}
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
  return `<nav>${t("lab", "Lab")}${t("tricks", "Tricks", G.tricksUnlocked(s))}${t("album", "Album", s.album.length > 0)}${t("wisdom", "Wisdom", s.wisdomEarned > 0 || s.wisdom > 0)}${t("neolab", "Neolab", G.neolabUnlocked(s))}${t("research", "Research", G.researchUnlocked(s))}${t("datacenter", "Datacenter", G.datacenterUnlocked(s))}${t("domains", "Domains", G.domainsUnlocked(s))}${t("breakthroughs", "Breakthroughs", G.breakthroughsUnlocked(s))}${t("town", "Town", G.releaseUnlocked(s))}${t("friends", "Friends", G.friendlyLabsUnlocked(s))}${t("academy", "Academy", G.academyUnlocked(s))}</nav>`;
}

function nextRackGain(): string {
  const now = G.rackMultiplier(s);
  s.racks++;
  const next = G.rackMultiplier(s);
  s.racks--;
  return ((next / now - 1) * 100).toFixed(0);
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
  const rack = G.racksUnlocked(s) ? `
    <div class="row keep">
      <div class="info"><div class="title">Compute Rack <span class="count">${s.racks}</span></div>
      <div class="small">Token output ×${fmt(G.rackMultiplier(s))}, next Rack +${nextRackGain()}%. Racks stay when you train a new model.</div></div>
      <button class="buy" data-action="rack" ${s.tokens < G.rackCost(s) ? "disabled" : ""}>Build<br><span class="small">${fmt(G.rackCost(s))}</span></button>
    </div>` : "";
  return bulk + rack + rows + teaser;
}

function tricks(): string {
  const head = `<div class="small center">Ideas come from Tokens earned this run (next at ${fmt(G.tokensForNextIdea(s))} Tokens), so spending Tokens never costs you Ideas.</div>`;
  const lr = G.lrCost(s);
  const lrRow = `
    <div class="row">
      <div class="info"><div class="title">Learning Rate <span class="count">Lv ${s.lrLevel}</span></div>
      <div class="small">Every generator works ${Math.round((G.lrPerLevel(s) - 1) * 100)}% faster per level (now ×${fmt(G.speed(s))})</div></div>
      <button class="buy idea" data-action="lr" ${G.ideas(s) < lr ? "disabled" : ""}>Raise<br><span class="small">💡 ${fmt(lr)}</span></button>
    </div>`;
  const list = TRICKS.filter((t) => !s.tricks.includes(t.id)).slice(0, 5).map((t) => `
    <div class="row">
      <div class="info"><div class="title">${t.name}</div><div class="small">${t.effect}</div><div class="small flavor">${t.flavor}</div></div>
      <button class="buy idea" data-action="trick" data-id="${t.id}" ${G.ideas(s) < t.cost ? "disabled" : ""}>Learn<br><span class="small">💡 ${fmt(t.cost)}</span></button>
    </div>`).join("");
  const known = s.tricks.length ? `<div class="small center">Known tricks: ${s.tricks.map((id) => TRICKS.find((t) => t.id === id)!.name).join(", ")}</div>` : "";
  return head + lrRow + list + known;
}

function album(): string {
  const two = G.hasResearch(s, "attention2");
  const bonus = `<div class="small center">The Family Album boosts Token output ×${fmt(G.albumMultiplier(s))}. Pick a Teacher to pass on half of its trait${two ? ", and a second Teacher too" : ""}.</div>`;
  return bonus + s.album.map((a, i) => {
    const isT = s.teacher === i;
    const isT2 = s.teacher2 === i;
    const second = two && !isT
      ? `<button class="buy wis" data-action="teacher2" data-id="${i}">${isT2 ? "2nd ✓" : "2nd Teacher"}</button>` : "";
    return `
    <div class="row ${isT || isT2 ? "teacher" : ""}">
      <div class="info"><div class="title">🎓 ${a.name} <span class="trait">${traitName(a.trait)}</span></div>
      <div class="small">Reached Capability ${a.capability.toFixed(1)}</div></div>
      <button class="buy" data-action="teacher" data-id="${i}">${isT ? "Teacher ✓" : "Make Teacher"}</button>${second}
    </div>`;
  }).reverse().join("");
}

function research(): string {
  const slots = G.researchSlots(s);
  const head = `<div class="tokens center"><b>${s.projects.length}/${slots}</b> research slots in use · <b>${fmt(s.wisdom)}</b> Wisdom</div>
    <div class="small center">Projects run in real time, even while the app is closed, and are never lost.</div>`;
  const running = s.projects.map((p) => {
    const def = RESEARCH.find((r) => r.id === p.id)!;
    const pct = 100 * (1 - p.left / (def.hours * 3600));
    return `
    <div class="row keep">
      <div class="info"><div class="title">🔬 ${def.name}</div><div class="small">${def.effect}</div>
      <div class="bar"><div style="width:${pct.toFixed(1)}%"></div></div>
      <div class="small">${fmtTime(Math.max(0, p.left))} left</div></div>
    </div>`;
  }).join("");
  const avail = G.researchAvailable(s).map((r) => `
    <div class="row">
      <div class="info"><div class="title">${r.name} <span class="count">${fmtTime(r.hours * 3600)}</span></div>
      <div class="small">${r.effect}</div><div class="small flavor">${r.flavor}</div></div>
      <button class="buy wis" data-action="research" data-id="${r.id}" ${G.canStartResearch(s, r.id) ? "" : "disabled"}>Start<br><span class="small">${fmt(r.cost)} W</span></button>
    </div>`).join("");
  const done = s.research.length
    ? `<div class="small center">Finished: ${s.research.map((id) => RESEARCH.find((r) => r.id === id)!.name).join(", ")}</div>` : "";
  const shareCtl = G.hasResearch(s, "assistants")
    ? `<div class="row"><div class="info"><div class="title">Autobuyer budget</div>
       <div class="small">Autobuyers spend up to ${Math.round(s.autobuyShare * 100)}% of your Tokens</div></div>
       <button class="buy" data-action="share">Change</button></div>` : "";
  const locked = RESEARCH.length - s.research.length - s.projects.length - G.researchAvailable(s).length;
  const more = locked > 0 ? `<div class="small center">${locked} more projects appear as you finish these.</div>` : "";
  return head + running + shareCtl + avail + more + done;
}

function datacenter(): string {
  const kw = (n: number) => `${fmt(n)} kW`;
  const head = `<div class="tokens center"><b>${kw(s.kilowatts)}</b> banked · +${fmt(G.kwPerSecond(s) * 3600)} kW per hour</div>
    <div class="small center">The Solar Garden hums along in real time, even while the app is closed. Nothing here ever resets.</div>`;
  const row = (title: string, small: string, action: string, label: string, ok: boolean, extra = "") => `
    <div class="row ${extra}">
      <div class="info"><div class="title">${title}</div><div class="small">${small}</div></div>
      <button class="buy kw" data-action="${action}" ${ok ? "" : "disabled"}>${label}</button>
    </div>`;
  const cur = HARDWARE[s.hardware];
  const next = G.nextHardware(s);
  let cool: string;
  if (s.overclockLeft > 0) cool = `<div class="row keep"><div class="info"><div class="title">❄️ Overclocked!</div>
      <div class="small">Racks count double for ${fmtTime(s.overclockLeft)} more</div>
      <div class="bar"><div style="width:${(100 * s.overclockLeft / COOLING.overclockSeconds).toFixed(1)}%"></div></div></div></div>`;
  else if (s.cooldownLeft > 0) cool = `<div class="row"><div class="info"><div class="title">Cooling down</div>
      <div class="small">The fans need ${fmtTime(s.cooldownLeft)} to catch their breath</div></div></div>`;
  else cool = row("Overclock", `Racks count double for ${fmtTime(COOLING.overclockSeconds)}, then a ${fmtTime(COOLING.cooldownSeconds)} cooldown`, "overclock", "Go!", G.canOverclock(s));
  return head +
    row(`🌻 Solar Garden <span class="count">Lv ${s.solar}</span>`, `+${SOLAR.kwPerLevelPerHour} kW per hour per level`, "solar", kw(G.solarCost(s)), s.kilowatts >= G.solarCost(s)) +
    `<div class="row keep"><div class="info"><div class="title">🖥️ ${cur.name}</div><div class="small">Rack bonus is (1 + per Rack)^${cur.power}</div><div class="small flavor">${cur.flavor}</div></div></div>` +
    (next ? row(`Upgrade to ${next.name}`, `Rack exponent ${cur.power} → ${next.power}. <span class="flavor">${next.flavor}</span>`, "hardware", kw(next.cost), s.kilowatts >= next.cost)
          : `<div class="small center">You have the finest hardware in the known universe.</div>`) +
    row(`📦 Prefab Racks <span class="count">Lv ${s.prefab}</span>`, `New Neolabs start with ${s.prefab * PREFAB.racksPerLevel} Racks (+${PREFAB.racksPerLevel} per level)`, "prefab", kw(G.prefabCost(s)), s.kilowatts >= G.prefabCost(s)) +
    cool;
}

function domains(): string {
  const xp = G.domainXpGain(s);
  const head = `<div class="tokens center">${s.domain ? `Your models study <b>${DOMAINS.find((d) => d.id === s.domain)!.name}</b>` : "Pick a Domain for your models to study"}</div>
    <div class="small center">Each model that graduates gives its Domain XP equal to its Capability${xp ? ` (this one: ${fmt(xp)} XP)` : ""}. Domain levels never reset, and level ${DOMAIN_XP.mastery} is Mastery, which doubles the perk.</div>`;
  return head + DOMAINS.map((d) => {
    const st = s.domains[d.id] ?? { level: 0, xp: 0 };
    const need = domainLevelCost(st.level);
    const mastered = st.level >= DOMAIN_XP.mastery;
    const on = s.domain === d.id;
    return `
    <div class="row ${on ? "keep" : ""}">
      <div class="info"><div class="title">${d.icon} ${d.name} <span class="count">Lv ${st.level}${mastered ? " ⭐ Mastered" : ""}</span></div>
      <div class="small">${d.perk}${mastered ? " (doubled)" : ""}</div>
      <div class="bar"><div style="width:${(100 * st.xp / need).toFixed(1)}%"></div></div>
      <div class="small flavor">${fmt(st.xp)} / ${fmt(need)} XP · ${d.flavor}</div></div>
      <button class="buy" data-action="domain" data-id="${d.id}" ${on ? "disabled" : ""}>${on ? "Studying" : "Study"}</button>
    </div>`;
  }).join("");
}

function breakthroughs(): string {
  const c = s.challenge;
  let head = `<div class="small center">Breakthroughs are challenge runs with different rules. Starting one restarts your current run without graduating it. Reach the goal to clear it for a permanent reward, then the run carries on normally. Each has three tiers.</div>`;
  if (s.challengeNote) head = `<div class="tokens center small">${s.challengeNote}</div>` + head;
  if (c) {
    const def = G.breakthroughDef(c.id);
    const goal = def.goals[c.tier];
    const limit = def.limits?.[c.tier];
    const pct = Math.min(100, 100 * Math.log10(Math.max(1, s.earnedThisRun)) / Math.log10(goal));
    head += `<div class="row keep"><div class="info"><div class="title">⚡ ${def.name} ${BREAKTHROUGH_TIERS[c.tier]}</div>
      <div class="small">${def.rule}. Goal: ${fmt(goal)} Tokens this run${limit ? ` within ${fmtTime(limit)} (${fmtTime(Math.max(0, limit - s.runSeconds))} left)` : ""}.</div>
      <div class="bar"><div style="width:${pct.toFixed(1)}%"></div></div></div>
      <button class="buy" data-action="abandon">Give up</button></div>`;
  }
  return head + BREAKTHROUGHS.map((b) => {
    const done = G.cleared(s, b.id);
    const maxed = done >= b.goals.length;
    const goal = maxed ? "" : ` Next goal (${BREAKTHROUGH_TIERS[done]}): ${fmt(b.goals[done])} Tokens${b.limits ? ` within ${fmtTime(b.limits[done])}` : ""}.`;
    return `
    <div class="row ${maxed ? "owned" : ""}">
      <div class="info"><div class="title">${b.name} <span class="count">${done}/${b.goals.length}</span></div>
      <div class="small">Rule: ${b.rule}.${goal}</div><div class="small flavor">Reward: ${b.reward}</div></div>
      <button class="buy wis" data-action="breakthrough" data-id="${b.id}" ${G.canStartBreakthrough(s, b.id) ? "" : "disabled"}>${maxed ? "Cleared" : "Start"}</button>
    </div>`;
  }).join("");
}

const TOWNSFOLK = ["🧑‍🌾", "👩‍🍳", "🧒", "👵", "🧑‍🎨", "🐕", "🚲", "🧑‍🏫", "👨‍👧", "🐈", "🎈", "🧑‍🔬"];
function town(): string {
  const gain = G.delightGain(s);
  const need = G.releaseLabsNeeded(s);
  const release = G.canRelease(s)
    ? `<button class="retrain neo" data-action="release">🎉 Release Day (+${fmt(gain)} Delight)</button>
       <div class="small center">Your models go out into the world. Neolabs, Inspiration and Neolab upgrades reset. Research, Domains, the Datacenter, Breakthrough rewards and the town all stay.</div>`
    : `<div class="retrain off small">Release Day needs ${need} Neolabs founded since the last one (you have ${s.labsFounded}). Delight waiting: ${fmt(Math.max(0, delightFor(s.inspirationLifetime) - s.delightEarned))}</div>`;
  const built = BUILDINGS.filter((b) => G.building(s, b.id) > 0);
  const people = Math.min(24, s.releases * 2 + built.reduce((t, b) => t + G.building(s, b.id), 0));
  const scene = `<div class="town">${built.map((b) => b.icon).join(" ") || "🌄"}<br>${Array.from({ length: people }, (_, i) => TOWNSFOLK[i % TOWNSFOLK.length]).join("")}</div>`;
  const head = `<div class="tokens center"><b>${fmt(s.delight)}</b> Delight to spend · ${s.releases} Release Day${s.releases === 1 ? "" : "s"}</div>`;
  const rows = BUILDINGS.map((b) => {
    const lv = G.building(s, b.id);
    const cost = G.buildingCost(s, b.id);
    return `
    <div class="row ${lv ? "keep" : ""}">
      <div class="info"><div class="title">${b.icon} ${b.name} ${lv ? `<span class="count">Lv ${lv}</span>` : ""}</div>
      <div class="small">${b.effect}</div><div class="small flavor">${b.flavor}</div></div>
      <button class="buy neo" data-action="building" data-id="${b.id}" ${s.delight >= cost ? "" : "disabled"}>${fmt(cost)} 💛</button>
    </div>`;
  }).join("");
  const autos = (G.autoFoundUnlocked(s) ? `<label class="small toggle"><input type="checkbox" data-action="autofound" ${s.autoFound ? "checked" : ""}> Auto-found Neolabs</label>` : "") +
    (G.autoReleaseUnlocked(s) ? `<label class="small toggle"><input type="checkbox" data-action="autorelease" ${s.autoRelease ? "checked" : ""}> Auto Release Day (whenever it pays Delight)</label>` : "");
  return release + scene + head + autos + rows;
}
function requestText(r: G.Request): string {
  switch (r.kind) {
    case "run": return `"Could one of your models earn ${fmt(r.target)} Tokens in a single run? We'd love to hear it."`;
    case "labs": return `"Found ${fmt(r.target)} new Neolabs and we'll send a housewarming cake."`;
    case "domain": {
      const d = DOMAINS.find((x) => x.id === r.domain)!;
      return `"Graduate ${fmt(r.target)} models who studied ${d.icon} ${d.name}. We're starting a club!"`;
    }
    case "kw": return `"Gather ${fmt(r.target)} kW of sunshine with your Solar Garden?"`;
  }
}

function friends(): string {
  const day = 86400 - (s.clock % 86400);
  const head = `<div class="tokens center"><b>${fmt(s.goodwill)}</b> Goodwill</div>
    <div class="small center">Friendly labs post requests. New daily ones arrive in ${fmtTime(day)}; missing a day costs nothing.</div>`;
  const reqs = s.requests.map((r) => {
    const pct = r.kind === "run"
      ? 100 * Math.log10(Math.max(1, r.progress)) / Math.log10(r.target)
      : 100 * r.progress / r.target;
    return `
    <div class="row ${r.done ? "owned" : r.weekly ? "keep" : ""}">
      <div class="info"><div class="title">${r.weekly ? "⭐ Weekly: " : ""}${r.weekly ? r.lab : r.lab[0].toUpperCase() + r.lab.slice(1)}</div>
      <div class="small">${requestText(r)}</div>
      <div class="bar"><div style="width:${Math.min(100, pct).toFixed(1)}%"></div></div></div>
      <div class="count">${r.done ? "Done ✓" : `+${r.reward} 🤝`}</div>
    </div>`;
  }).join("");
  let wonders = "";
  if (G.wondersUnlocked(s)) {
    const w = G.currentWonder(s);
    const built = WONDERS.filter((x) => G.hasWonder(s, x.id)).map((x) => `${x.icon} ${x.name}`).join(" · ");
    wonders = `<h3 class="center">Wonders</h3>${built ? `<div class="small center">Built: ${built}</div>` : ""}`;
    if (w) {
      const p = G.wonderParts(s, w.id);
      const part = (have: number, need: number, label: string) => need > 0 ? `<div class="small">${label}: ${fmt(have)} / ${fmt(need)}</div><div class="bar"><div style="width:${(100 * have / need).toFixed(1)}%"></div></div>` : "";
      wonders += `
      <div class="row keep"><div class="info"><div class="title">${w.icon} ${w.name}</div>
        <div class="small">${w.effect}</div><div class="small flavor">${w.flavor}</div>
        ${part(p.goodwill, w.goodwill, "Goodwill")}${part(p.kw, w.kw, "Kilowatts")}${part(p.models, w.models, "Models from the Album")}</div>
        <div class="col">
          <button class="buy neo" data-action="contribute" ${s.goodwill > 0 && p.goodwill < w.goodwill || s.kilowatts >= 1 && p.kw < w.kw ? "" : "disabled"}>Give</button>
          ${w.models ? `<button class="buy" data-action="donate" ${s.album.length && p.models < w.models ? "" : "disabled"}>Donate a model</button>` : ""}
        </div></div>`;
    } else wonders += `<div class="small center">Every Wonder is built. The world is a lovelier place.</div>`;
  } else {
    wonders = `<div class="small center">Build the 🗼 Lighthouse in the town to start on Wonders.</div>`;
  }
  return head + reqs + wonders;
}

let selectedWorld: string | null = null;
function academy(): string {
  const lines = WORLDS.flatMap((w) => w.links.filter((l) => l > w.id).map((l) => {
    const o = WORLDS.find((x) => x.id === l)!;
    const lit = G.worldDone(s, w.id) && G.worldDone(s, o.id);
    return `<line x1="${w.x}" y1="${w.y}" x2="${o.x}" y2="${o.y}" class="${lit ? "lit" : ""}"/>`;
  })).join("");
  const stars = WORLDS.map((w) => {
    const cls = G.worldDone(s, w.id) ? "done" : s.world === w.id ? "here" : G.worldOpen(s, w.id) ? "open" : "dim";
    return `<g data-action="world" data-id="${w.id}"><circle cx="${w.x}" cy="${w.y}" r="${w.id === "lullaby" ? 4 : 3}" class="${cls}${selectedWorld === w.id ? " sel" : ""}"/><text x="${w.x}" y="${w.y + 7}">${w.name.replace("The ", "")}</text></g>`;
  }).join("");
  const map = `<svg class="starmap" viewBox="-2 0 108 74">${lines}${stars}</svg>`;
  const head = `<div class="tokens center"><b>${fmt(Math.floor(s.starlight))}</b> Starlight · ${s.worldsDone.length}/${WORLDS.length} worlds</div>
    <div class="small center">Tap a star. Founding a campus starts over like a Release Day (without Delight) under that world's rule; reach its goal in one run to finish it. Finished worlds give a bonus, doubled when linked to another finished world, and each sends 1 Starlight a day.</div>`;
  let detail = "";
  const sel = WORLDS.find((w) => w.id === (selectedWorld ?? s.world ?? "lowgravity"))!;
  const done = G.worldDone(s, sel.id);
  const here = s.world === sel.id;
  const pct = Math.min(100, 100 * Math.log10(Math.max(1, s.earnedThisRun)) / Math.log10(sel.goal));
  detail = `<div class="row ${here ? "keep" : done ? "owned" : ""}"><div class="info">
    <div class="title">✨ ${sel.name} ${done ? `<span class="count">Finished ×${G.worldPower(s, sel.id)}</span>` : ""}</div>
    <div class="small">Rule: ${sel.rule}. Goal: ${fmt(sel.goal)} Tokens in one run. Reward: ${sel.starlight} Starlight.</div>
    <div class="small flavor">Bonus once finished: ${sel.bonus}</div>
    ${here ? `<div class="bar"><div style="width:${pct.toFixed(1)}%"></div></div>` : ""}</div>
    ${here ? `<button class="buy" data-action="leaveworld">Leave</button>`
      : done ? "" : `<button class="buy wis" data-action="visit" data-id="${sel.id}" ${G.canVisit(s, sel.id) ? "" : "disabled"}>Found a campus</button>`}
    </div>`;
  const shop = STAR_UPGRADES.map((u) => `
    <div class="row"><div class="info"><div class="title">${u.name} <span class="count">Lv ${G.starLevel(s, u.id)}</span></div><div class="small">${u.effect}</div></div>
    <button class="buy neo" data-action="star" data-id="${u.id}" ${s.starlight >= G.starCost(s, u.id) ? "" : "disabled"}>${fmt(G.starCost(s, u.id))} ✨</button></div>`).join("");
  const ending = s.worldsDone.length === WORLDS.length
    ? `<div class="tokens center">🎨 ${FINAL_MILESTONES[0]}<br>🌙 ${FINAL_MILESTONES[1]}</div>` : "";
  return head + map + detail + ending + shop;
}

function wisdom(): string {
  const head = `<div class="tokens center"><b>${fmt(s.wisdom)}</b> Wisdom to spend</div>`;
  const toggle = G.hasTree(s, "autograd")
    ? `<label class="small toggle"><input type="checkbox" data-action="autograd" ${s.autoGraduate ? "checked" : ""}> Auto-Graduate on</label>` : "";
  const visible = WISDOM_TREE.filter((w) => !w.requires || G.hasTree(s, w.requires));
  const isOwned = (w: (typeof WISDOM_TREE)[number]) => !w.costGrowth && G.hasTree(s, w.id);
  // Things you can still buy first, owned upgrades at the bottom.
  const rows = [...visible.filter((w) => !isOwned(w)), ...visible.filter(isOwned)].map((w) => {
    const owned = !w.costGrowth && G.hasTree(s, w.id);
    const level = w.costGrowth ? ` <span class="count">Lv ${G.treeLevel(s, w.id)}</span>` : "";
    return `
    <div class="row ${owned ? "owned" : ""}">
      <div class="info"><div class="title">${w.name}${level}</div><div class="small">${w.effect}</div></div>
      <button class="buy wis" data-action="wisdom" data-id="${w.id}" ${G.canBuyWisdom(s, w.id) ? "" : "disabled"}>${owned ? "Owned" : `${fmt(G.wisdomCost(s, w.id))} W`}</button>
    </div>`;
  });
  return head + toggle + rows.join("");
}

function neolab(): string {
  const target = G.neolabTarget(s);
  const gain = G.inspirationGain(s);
  const found = G.canFoundNeolab(s)
    ? `<button class="retrain neo" data-action="neolab">🏡 Found a Neolab (+${fmt(gain)} Inspiration)</button>
       <div class="small center">Starts completely over: Racks, Wisdom, upgrades and the Album reset. Inspiration and Neolab upgrades stay forever.</div>`
    : `<div class="retrain off small">Found a Neolab once one run reaches ${fmt(target)} Tokens (best so far: ${fmt(Math.max(s.bestRun, s.earnedThisRun))})</div>`;
  const head = `<div class="tokens center"><b>${fmt(s.inspiration)}</b> Inspiration to spend</div>`;
  const rows = LAB_UPGRADES.map((u) => {
    const owned = !u.costGrowth && G.hasLab(s, u.id);
    const maxed = u.maxLevel !== undefined && G.labLevel(s, u.id) >= u.maxLevel;
    const level = u.costGrowth ? ` <span class="count">Lv ${G.labLevel(s, u.id)}</span>` : "";
    return `
    <div class="row ${owned || maxed ? "owned" : ""}">
      <div class="info"><div class="title">${u.name}${level}</div><div class="small">${u.effect}</div></div>
      <button class="buy neo" data-action="labup" data-id="${u.id}" ${G.canBuyLab(s, u.id) ? "" : "disabled"}>${owned ? "Owned" : maxed ? "Max" : `${fmt(G.labCost(s, u.id))} ✨`}</button>
    </div>`;
  }).join("");
  return found + head + rows;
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
    case "neolab": return neolab();
    case "research": return research();
    case "datacenter": return datacenter();
    case "domains": return domains();
    case "breakthroughs": return breakthroughs();
    case "town": return town();
    case "friends": return friends();
    case "academy": return academy();
  }
}

let last = "";
function render() {
  const banner = s.world ? `<div class="small center challenge">✨ Visiting ${WORLDS.find((w) => w.id === s.world)!.name}</div>` : s.challenge ? `<div class="small center challenge">⚡ Breakthrough: ${G.breakthroughDef(s.challenge.id).name} ${BREAKTHROUGH_TIERS[s.challenge.tier]}</div>` : "";
  const html = header() + tabs() + banner + `<main>${body()}</main>` +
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
    case "teacher2": G.setTeacher2(s, s.teacher2 === Number(id) ? null : Number(id)); break;
    case "research": G.startResearch(s, id as never); break;
    case "share": s.autobuyShare = s.autobuyShare <= 0.1 ? 1 : Math.round((s.autobuyShare - 0.25) * 100) / 100 || 0.1; if (s.autobuyShare < 0.1) s.autobuyShare = 0.1; break;
    case "wisdom": G.buyWisdom(s, id as never); break;
    case "solar": G.buySolar(s); break;
    case "hardware": G.buyHardware(s); break;
    case "prefab": G.buyPrefab(s); break;
    case "overclock": G.overclock(s); break;
    case "domain": G.setDomain(s, id as never); break;
    case "breakthrough":
      if (confirm("Start this Breakthrough? Your current run restarts without graduating.")) G.startBreakthrough(s, id as never);
      break;
    case "abandon": G.abandonBreakthrough(s); break;
    case "building": G.buyBuilding(s, id as never); break;
    case "contribute": G.contributeToWonder(s); break;
    case "world": selectedWorld = id; break;
    case "visit":
      if (confirm("Found a campus here? Neolabs, Inspiration and Neolab upgrades reset, like a Release Day without Delight. The world's rule lasts until one run reaches its goal.")) G.visitWorld(s, id as never);
      break;
    case "leaveworld": G.leaveWorld(s); break;
    case "star": G.buyStar(s, id as never); break;
    case "autofound": s.autoFound = !s.autoFound; e.preventDefault(); break;
    case "autorelease": s.autoRelease = !s.autoRelease; e.preventDefault(); break;
    case "donate": G.donateModel(s); break;
    case "release":
      if (confirm("Hold Release Day? Neolabs, Inspiration and Neolab upgrades reset; the town, research, Domains and the Datacenter stay.")) {
        G.releaseDay(s); tab = "town"; save(s, now());
      }
      break;
    case "autograd": s.autoGraduate = !s.autoGraduate; e.preventDefault(); break;
    case "labup": G.buyLab(s, id as never); break;
    case "neolab":
      if (confirm(`Found a new lab? Everything resets except Inspiration and Neolab upgrades.`)) {
        G.foundNeolab(s); tab = "lab"; save(s, now());
      }
      break;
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
