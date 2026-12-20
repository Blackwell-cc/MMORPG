import { CLASS_PROFILES, NOVICE, type NoviceClass } from "../data/novice.ts";
import type { CombatStatsView } from "../protocol.ts";
import type { StatBlock, StatId } from "../services.ts";
import type { AllocateDecision } from "./growth.ts";

const IDS: readonly StatId[] = ["str", "agi", "vit", "int", "dex", "luk"];
const whole = (n: unknown): number => typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
const levelOf = (n: number): number => Math.max(1, whole(n));
export function noviceClassOf(jobId: string): NoviceClass {
  return jobId === "warrior" || jobId === "mage" || jobId === "archer" ? jobId : "novice";
}
export function noviceStats(added: Partial<StatBlock>, job: NoviceClass): StatBlock {
  const out = { ...NOVICE.base } as StatBlock;
  for (const id of IDS) out[id] += whole(added[id]) + (CLASS_PROFILES[job].bonus[id] ?? 0);
  return out;
}
export function novicePointsLeft(level: number, added: Partial<StatBlock>): number {
  return Math.max(0, NOVICE.pointsAtStart + (levelOf(level) - 1) * NOVICE.pointsPerLevel - IDS.reduce((sum, id) => sum + whole(added[id]), 0));
}
export function allocateNovice(level: number, job: NoviceClass, current: StatBlock, raw: unknown): AllocateDecision {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, reason: "bad-request" };
  const add: Partial<StatBlock> = {};
  let spent = 0;
  for (const [key, n] of Object.entries(raw)) {
    if (!IDS.includes(key as StatId)) return { ok: false, reason: "unknown-stat" };
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0) return { ok: false, reason: "bad-request" };
    if (n) { add[key as StatId] = n; spent += n; }
  }
  if (!spent) return { ok: false, reason: "nothing-to-add" };
  if (spent > novicePointsLeft(level, current)) return { ok: false, reason: "not-enough-points" };
  const statsAdded = { ...current };
  for (const id of IDS) statsAdded[id] += add[id] ?? 0;
  const stats = noviceStats(statsAdded, job);
  for (const id of IDS) if (stats[id] > NOVICE.statCap) return { ok: false, reason: "over-cap", stat: id };
  return { ok: true, statsAdded, added: add, spent };
}
export interface NoviceGear {
  stats?: Partial<StatBlock>;
  atk?: number; matk?: number; def?: number; mdef?: number; hp?: number; mp?: number;
}
export interface NoviceCombat extends CombatStatsView { maxMp: number; }
/** Baselines already include five in each stat; allocated points, job, gear each enter once. */
export function noviceCombat(level: number, job: NoviceClass, added: Partial<StatBlock>, gear: NoviceGear = {}): NoviceCombat {
  const L = levelOf(level) - 1;
  const stats = noviceStats(added, job), profile = CLASS_PROFILES[job];
  for (const id of IDS) stats[id] += whole(gear.stats?.[id]);
  const power = job === "archer" ? stats.dex : stats.str;
  return {
    profile: "novice",
    atk: NOVICE.power + L + power - 5 + whole(gear.atk),
    matk: NOVICE.power + L + stats.int - 5 + whole(gear.matk),
    def: stats.vit + whole(gear.def), mdef: stats.int + whole(gear.mdef),
    maxHp: NOVICE.hp + L * NOVICE.hpPerLevel + (stats.vit - 5) * NOVICE.hpPerVit + profile.hp + whole(gear.hp),
    maxMp: NOVICE.mp + L * NOVICE.mpPerLevel + (stats.int - 5) * NOVICE.mpPerInt + profile.mp + whole(gear.mp),
    critPct: 5, live: true,
  };
}
export function noviceDefenseFactor(def: number): number { return NOVICE.defenseK / (NOVICE.defenseK + whole(def)); }
