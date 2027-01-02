import { CLASS_PROFILES, NOVICE, type ClassProfile, type NoviceClass } from "../data/novice.ts";
import type { CombatStatsView } from "../protocol.ts";
import type { StatBlock, StatId } from "../services.ts";
import type { AllocateDecision } from "./growth.ts";

const IDS: readonly StatId[] = ["str", "agi", "vit", "int", "dex", "luk"];
const whole = (n: unknown): number => typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
const levelOf = (n: number): number => Math.max(1, whole(n));
export function noviceClassOf(jobId: string): NoviceClass {
  return jobId === "warrior" || jobId === "mage" || jobId === "archer" || jobId === "assassin" || jobId === "cleric" || jobId === "soul-binder" ? jobId : "novice";
}
export function noviceStats(added: Partial<StatBlock>, job: NoviceClass, profile: ClassProfile = CLASS_PROFILES[job]): StatBlock {
  const out = { ...NOVICE.base } as StatBlock;
  for (const id of IDS) out[id] += whole(added[id]) + (profile.bonus[id] ?? 0);
  return out;
}
/** (G4.29 G4.35) Points needed to raise a stat from `value` to `value + 1`. Counts the base 5 and allocated points, not job, gear or skill bonuses. */
export function noviceStatCost(value: number): number {
  return 1 + Math.floor(whole(value) / NOVICE.statCostStep);
}
/** Points needed to put `add` more on top of the `added` points already in one stat. */
export function noviceRaiseCost(id: StatId, added: number, add: number): number {
  let cost = 0;
  const from = NOVICE.base[id] + whole(added);
  for (let v = from; v < from + whole(add); v++) cost += noviceStatCost(v);
  return cost;
}
/** Points needed for several stats at once. Without `added`: what that whole build has cost. */
export function novicePlanCost(plan: Partial<StatBlock>, added: Partial<StatBlock> = {}): number {
  return IDS.reduce((sum, id) => sum + noviceRaiseCost(id, whole(added[id]), whole(plan[id])), 0);
}
export function novicePointsEarned(level: number): number {
  let points: number = NOVICE.pointsAtStart;
  for (let l = 2; l <= levelOf(level); l++) points += NOVICE.pointsPerLevel + Math.floor(l / NOVICE.pointsBonusEvery);
  return points;
}
/**
 * (G4.35) A build saved under older, cheaper rules can cost more than its level has earned. The server hands every point back once
 * when such a character loads (growth/room-growth.ts loadEntryGrowth). After that a build can never cost more than earned:
 * allocateNovice refuses it, and the level never drops. So no marker is needed in the save.
 */
export function noviceOverspent(level: number, added: Partial<StatBlock>): boolean {
  return novicePlanCost(added) > novicePointsEarned(level);
}
export function novicePointsLeft(level: number, added: Partial<StatBlock>): number {
  return Math.max(0, novicePointsEarned(level) - novicePlanCost(added));
}
export function allocateNovice(level: number, job: NoviceClass, current: StatBlock, raw: unknown): AllocateDecision {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, reason: "bad-request" };
  const add: Partial<StatBlock> = {};
  let spent = 0;
  for (const [key, n] of Object.entries(raw)) {
    if (!IDS.includes(key as StatId)) return { ok: false, reason: "unknown-stat" };
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0) return { ok: false, reason: "bad-request" };
    // More than the cap can never fit; stopping here also keeps the cost loop short for absurd requests.
    if (n > NOVICE.statCap) return { ok: false, reason: "over-cap", stat: key as StatId };
    if (n) { add[key as StatId] = n; spent += noviceRaiseCost(key as StatId, whole(current[key as StatId]), n); }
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
  /** (G4.37) worn options and set bonuses, in hundredths of a percent */
  bonus?: { crit?: number };
}
export interface NoviceCombat extends CombatStatsView {
  maxMp: number; attackSpeedPct: number; dodgePct: number; critDamagePct: number; penetrationPct: number; magicPenetrationPct: number; castSpeedPct: number; hpRegen: number;
}
const tenth = (n: number): number => Math.round(n * 10) / 10;
const above = (stat: number): number => Math.max(0, stat - 5);
/** (G4.53) Percent of a monster's DEF a hit ignores: `physical` for ATK hits, `magic` for MATK hits. Whole stats: base, class, points and gear. */
export function novicePenetration(stats: Pick<StatBlock, "dex" | "int">): { physical: number; magic: number } {
  const dex = above(stats.dex) * NOVICE.penetrationPerDex;
  const cap = (n: number): number => tenth(Math.min(NOVICE.penetrationCap, n));
  return { physical: cap(dex), magic: cap(dex + above(stats.int) * NOVICE.magicPenetrationPerInt) };
}
/**
 * Baselines already include five in each stat; allocated points, job, gear each enter once.
 * `profile` (G4.40) = numbers of a later class on the same line, such as data/assassin-line.ts. None = class 1.
 */
export function noviceCombat(level: number, job: NoviceClass, added: Partial<StatBlock>, gear: NoviceGear = {}, profile: ClassProfile = CLASS_PROFILES[job]): NoviceCombat {
  const L = levelOf(level) - 1;
  const stats = noviceStats(added, job, profile);
  for (const id of IDS) stats[id] += whole(gear.stats?.[id]);
  // (G4.40) Physical ATK: the class's own stat counts whole. Archer and Assassin get half from STR too. A Mage hits with MATK below.
  const power = job === "archer" ? stats.dex + above(stats.str) * NOVICE.archerAtkPerStr
    : job === "assassin" ? stats.agi + above(stats.str) * NOVICE.assassinAtkPerStr : stats.str;
  const pen = novicePenetration(stats);
  return {
    profile: "novice",
    atk: tenth(NOVICE.power + L + power - 5 + whole(gear.atk)),
    matk: NOVICE.power + L + stats.int - 5 + whole(gear.matk),
    def: stats.vit + whole(gear.def), mdef: stats.int + whole(gear.mdef),
    maxHp: NOVICE.hp + L * NOVICE.hpPerLevel + (stats.vit - 5) * NOVICE.hpPerVit + profile.hp + whole(gear.hp),
    maxMp: NOVICE.mp + L * NOVICE.mpPerLevel + (stats.int - 5) * NOVICE.mpPerInt + profile.mp + whole(gear.mp),
    // (G4.37) the crit option on gear counts too, inside the same cap
    critPct: Math.min(NOVICE.critCap, Math.round(tenth(NOVICE.crit + (profile.crit ?? 0) + above(stats.luk) * NOVICE.critPerLuk) * 100 + whole(gear.bonus?.crit)) / 100),
    critDamagePct: NOVICE.critDamage + above(stats.luk) * NOVICE.critDamagePerLuk,
    attackSpeedPct: tenth(profile.attackSpeed + Math.min(NOVICE.attackSpeedCap, above(stats.agi) * NOVICE.attackSpeedPerAgi)),
    dodgePct: tenth(Math.min(profile.dodgeCap ?? NOVICE.dodgeCap, (profile.dodge ?? 0) + stats.agi * NOVICE.dodgePerAgi)),
    penetrationPct: pen.physical, magicPenetrationPct: pen.magic,
    castSpeedPct: tenth(100 + ((job === "mage" || job === "cleric" || job === "soul-binder") ? Math.min(NOVICE.castSpeedCap, above(stats.dex) * NOVICE.castSpeedPerDex) : 0)),
    hpRegen: Math.round(noviceHpRegen(level, stats.vit, false) * 100) / 100,
    live: true,
  };
}
export function noviceDefenseFactor(def: number): number { return NOVICE.defenseK / (NOVICE.defenseK + whole(def)); }
/** (G4.36) HP per second. `vit` is the whole stat: base 5, class, points and gear. `peaceful` = the same 5 s rule as MP. */
export function noviceHpRegen(level: number, vit: number, peaceful: boolean): number {
  return (NOVICE.hpRegen + NOVICE.hpRegenPerLevel * levelOf(level) + NOVICE.hpRegenPerVit * above(whole(vit))) * (peaceful ? NOVICE.hpRegenRest : 1);
}
/** (G4.26) MP per second. */
export function noviceMpRegen(job: NoviceClass, maxMp: number, peaceful: boolean): number {
  return whole(maxMp) * CLASS_PROFILES[job].mpRegenPct / 100 * (peaceful ? 3 : 1);
}
/**
 * (G4.28) Damage factor against a monster. Its DEF (and MDEF) equals its level unless `armor` says otherwise, and its HP table
 * already includes that DEF, so an attacker with no penetration deals exactly the listed damage (factor 1).
 * An armored monster passes a higher `armor` and takes less; penetration ignores its share of the DEF.
 */
export function monsterArmorFactor(level: number, penetrationPct: number, armor = whole(level)): number {
  const usual = whole(level), pen = Math.min(100, Math.max(0, penetrationPct)) / 100;
  return (NOVICE.defenseK + usual) / (NOVICE.defenseK + Math.max(0, armor) * (1 - pen));
}
