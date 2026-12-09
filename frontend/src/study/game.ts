// The study page as a mini game: XP and levels, a streak of right answers, days in a row, a boss
// (the short test) per domain with lives and stars, and badges. Pure functions over the saved
// state, so main.tsx only renders and shows the events they return.

/** xp: points; streak/best: right answers in a row (now and best); day: last day played
 * (YYYY-MM-DD, local); days: days in a row; w: checks already won once (they give XP only once);
 * b: badges won (id → timestamp); boss: best score per domain (0–100); labs: experiments done. */
export type Game = {
  xp: number;
  streak: number;
  best: number;
  day: string;
  days: number;
  w: Record<string, boolean>;
  b: Record<string, number>;
  boss: Record<number, number>;
  labs: Record<string, boolean>;
};

export type GameEvent = { kind: "xp" | "level" | "badge" | "miss"; text: string };

export const XP_CHECK = 10;
export const XP_LAB = 20;
export const XP_BOSS = 50;
export const BOSS_LIVES = 3;

export const LEVELS: [number, string][] = [
  [0, "Bronze Ingester"],
  [100, "Silver Cleaner"],
  [250, "Gold Modeler"],
  [450, "Pipeline Builder"],
  [700, "Streaming Wrangler"],
  [1000, "Performance Tuner"],
  [1400, "Governance Guardian"],
  [1900, "Lakehouse Architect"],
  [2500, "Databricks Pro"],
];

export function level(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const [from, name] = LEVELS[i];
  const to = LEVELS[i + 1]?.[0] ?? null;
  return { n: i + 1, name, from, to, frac: to == null ? 1 : (xp - from) / (to - from) };
}

/** Stars for a boss score: 70% one, 85% two, 100% three. */
export const stars = (pct: number | undefined) => (pct == null ? 0 : pct >= 100 ? 3 : pct >= 85 ? 2 : pct >= 70 ? 1 : 0);

/** What the badges need to know besides the game itself. */
export type Ctx = { keysByDomain: Record<number, string[]>; r: Record<string, boolean> };

type Badge = { id: string; name: string; desc: string; won: (g: Game, c: Ctx) => boolean };

const allKeys = (c: Ctx) => Object.values(c.keysByDomain).flat();
const wonShare = (g: Game, c: Ctx) => {
  const all = allKeys(c);
  return all.length ? all.filter((k) => g.w[k]).length / all.length : 0;
};

export const BADGES: Badge[] = [
  { id: "first", name: "First commit", desc: "Tu primer acierto.", won: (g) => Object.keys(g.w).length > 0 },
  { id: "streak5", name: "On fire", desc: "5 aciertos seguidos.", won: (g) => g.best >= 5 },
  { id: "streak15", name: "Unstoppable stream", desc: "15 aciertos seguidos.", won: (g) => g.best >= 15 },
  { id: "streak30", name: "Exactly-once", desc: "30 aciertos seguidos.", won: (g) => g.best >= 30 },
  { id: "lab1", name: "Hands on", desc: "Tu primer experimento en Databricks.", won: (g) => Object.keys(g.labs).length >= 1 },
  { id: "lab10", name: "Notebook addict", desc: "10 experimentos hechos.", won: (g) => Object.keys(g.labs).length >= 10 },
  {
    id: "domain",
    name: "Domain cleared",
    desc: "Todas las preguntas y retos de un dominio acertados.",
    won: (g, c) => Object.values(c.keysByDomain).some((ks) => ks.length > 0 && ks.every((k) => g.w[k])),
  },
  { id: "boss1", name: "Boss down", desc: "Superas tu primer jefe de dominio.", won: (g) => Object.values(g.boss).some((p) => p >= 70) },
  { id: "boss3", name: "Triple threat", desc: "3 jefes superados.", won: (g) => Object.values(g.boss).filter((p) => p >= 70).length >= 3 },
  { id: "perfect", name: "Zero skew", desc: "Un jefe al 100%.", won: (g) => Object.values(g.boss).some((p) => p >= 100) },
  { id: "allboss", name: "Certified (almost)", desc: "Los 9 jefes superados.", won: (g) => Object.entries(g.boss).filter(([d, p]) => d !== "0" && p >= 70).length >= 9 },
  { id: "days3", name: "Consistent", desc: "3 días seguidos estudiando.", won: (g) => g.days >= 3 },
  { id: "days7", name: "Scheduled job", desc: "7 días seguidos estudiando.", won: (g) => g.days >= 7 },
  { id: "half", name: "Halfway lakehouse", desc: "La mitad de todo acertado.", won: (g, c) => wonShare(g, c) >= 0.5 },
  { id: "all", name: "Legend", desc: "Todo acertado.", won: (g, c) => wonShare(g, c) >= 1 },
];

const dayOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** A new game; someone who already answered before the game existed keeps their right answers as XP. */
export function newGame(r: Record<string, boolean> = {}): Game {
  const w: Record<string, boolean> = {};
  for (const [k, ok] of Object.entries(r)) if (ok) w[k] = true;
  return { xp: Object.keys(w).length * XP_CHECK, streak: 0, best: 0, day: "", days: 0, w, b: {}, boss: {}, labs: {} };
}

/** Counts today as played, keeping the days-in-a-row chain. */
function touchDay(g: Game, now = new Date()): Game {
  const today = dayOf(now);
  if (g.day === today) return g;
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  return { ...g, day: today, days: g.day === dayOf(y) ? g.days + 1 : 1 };
}

/** XP, level-ups and badges between two states of the game. */
function diff(before: Game, after: Game, c: Ctx, gained: number, events: GameEvent[]): Game {
  if (gained) events.push({ kind: "xp", text: `+${gained} XP` });
  const l0 = level(before.xp);
  const l1 = level(after.xp);
  if (l1.n > l0.n) events.push({ kind: "level", text: `Nivel ${l1.n}: ${l1.name}` });
  const b = { ...after.b };
  for (const badge of BADGES)
    if (!b[badge.id] && badge.won(after, c)) {
      b[badge.id] = Date.now();
      events.push({ kind: "badge", text: `Medalla: ${badge.name}` });
    }
  return { ...after, b };
}

/** An answer to a check or challenge: XP the first time it's right, the streak either way. */
export function answer(g0: Game, key: string, ok: boolean, c: Ctx) {
  const events: GameEvent[] = [];
  let g = touchDay(g0);
  const first = ok && !g.w[key];
  const gained = first ? XP_CHECK : 0;
  const streak = ok ? g.streak + 1 : 0;
  if (!ok && g.streak >= 3) events.push({ kind: "miss", text: `Racha perdida (${g.streak})` });
  g = { ...g, xp: g.xp + gained, streak, best: Math.max(g.best, streak), w: first ? { ...g.w, [key]: true } : g.w };
  return { g: diff(g0, g, c, gained, events), events };
}

/** An experiment marked as done in Databricks, once. */
export function lab(g0: Game, key: string, c: Ctx) {
  const events: GameEvent[] = [];
  if (g0.labs[key]) return { g: g0, events };
  const g = { ...touchDay(g0), xp: g0.xp + XP_LAB, labs: { ...g0.labs, [key]: true } };
  return { g: diff(g0, g, c, XP_LAB, events), events };
}

/** A boss beaten or lost: the best score per domain, XP when the best improves past the pass mark. */
export function boss(g0: Game, dn: number, pct: number, c: Ctx) {
  const events: GameEvent[] = [];
  const prev = g0.boss[dn];
  const better = prev == null || pct > prev;
  const gained = better && pct >= 70 && stars(pct) > stars(prev) ? XP_BOSS * (stars(pct) - stars(prev)) : 0;
  const g = { ...touchDay(g0), xp: g0.xp + gained, boss: better ? { ...g0.boss, [dn]: pct } : g0.boss };
  return { g: diff(g0, g, c, gained, events), events };
}
