// (G5.111 G4.38 แชมป์ ทีม H 28 ธ.ค. 2026 เจ้าของสั่ง) กติกาผังสกิลทุกอาชีพ
// - ระดับสูงสุดของทุกสกิล 5 หรือ 10 · เงื่อนไขสกิลก่อนหน้าเลเวล 5 ทุกขั้น · ทุกสกิลไปถึงได้ด้วยแต้มจริง
// - ทุกระดับได้ผลเพิ่มจริงหลังปัดเศษ ไม่มีระดับเปล่า · มานาต่ำสุด 6
// - สกิลที่ลึกกว่าคุ้มกว่าสกิลแรกของสาย ทั้งต่อมานาและต่อเวลาร่าย เมื่อระดับเท่ากัน (มอน 3 ตัว = ขนาดกลุ่มปกติ)
import { test } from "node:test";
import assert from "node:assert/strict";
import { GROWTH, SKILL_BY_ID, SKILL_STEP_RANK, type SkillDef } from "../../src/data/growth.ts";
import {
  ARCHER_BASIC, ARCHER_BRAND, ARCHER_PIERCE, ARCHER_RAIN, ARCHER_SEED, ARCHER_SKILL_BOOK, ARCHER_TEMPEST, ARCHER_THORNS, ARCHER_VOLLEY,
  FIRE_BRAND, FIRE_RAIN, SEED_POD, STORM, VOLLEY_ECHO, brandDamage, burstDurationMs, burstPercent, dewInterval, emberPercent, markPercent,
  pierceDamage, pulseInterval, pulseMp, rainPercent, rootShieldPct, seedPercent, sightBonus, tempestDamage, thornPercent, volleyDamage, wingPercent,
} from "../../src/data/archer.ts";
import { MAGE_SKILL_BOOK } from "../../src/data/mage-skills.ts";
import { mageBonus, trialMageAttack } from "../../src/data/mage-541.ts";
import { NOVICE_SKILL_BOOK, noviceSkillDamage, noviceSkillEffect } from "../../src/data/novice-skills.ts";
import { TRAITS, WARRIOR_SKILLS, traitValue, warriorGuardBuff, warriorSkillDamage, warriorTauntMs, type Trait } from "../../src/data/warrior.ts";
import { bonusMove } from "../../src/data/warrior-bonuses.ts";
import { RANGED_SKILL_SCALE } from "../../src/rules/class-opening.ts";
import { decideLearn, jobMaxLevelOf, skillPointsEarned } from "../../src/rules/growth.ts";

type Book = ReadonlyMap<string, SkillDef>;
const TREES: Record<string, { book: Book; bonus: number; job: number }> = {
  novice: { book: NOVICE_SKILL_BOOK, bonus: 0, job: 10 },
  warrior: { book: SKILL_BY_ID, bonus: GROWTH.skillPoints.classStart, job: jobMaxLevelOf("warrior") },
  archer: { book: ARCHER_SKILL_BOOK, bonus: GROWTH.skillPoints.classStart, job: jobMaxLevelOf("archer") },
  mage: { book: MAGE_SKILL_BOOK, bonus: GROWTH.skillPoints.classStart + skillPointsEarned(GROWTH.skillPoints.mageExtraUntilJob, "mage"), job: jobMaxLevelOf("mage") },
};
const all = Object.entries(TREES).flatMap(([job, t]) => [...t.book.values()].map((skill) => ({ job, skill })));

/** ดาเมจฐานจริงที่ห้องใช้ (คูณอัตราอาชีพแล้วปัดเศษ) */
const arrow = (base: number) => Math.round(base * RANGED_SKILL_SCALE.archer);
const share = (pct: number) => Math.round(arrow(ARCHER_BASIC.beats[0].damage) * pct / 100);
const magic = (id: string, r: number) => trialMageAttack(id, r)!.move.beats.map((b) => Math.round(b.damage * RANGED_SKILL_SCALE.mage));

/** ผลทุกอย่างของสกิลที่ระดับ r · ทุกช่องยิ่งมากยิ่งดี */
function gains(job: string, id: string, r: number): number[] {
  if (job === "novice") return [noviceSkillDamage(id, r) ?? noviceSkillEffect(id, r)];
  if (job === "mage") return trialMageAttack(id) ? magic(id, r) : [mageBonus(id, r)];
  if (job === "warrior") {
    const key = SKILL_BY_ID.get(id)!.codexId;
    if (key in TRAITS) return [traitValue(key as Trait, r)];
    if (key === "guard") return [warriorGuardBuff(r).defPct, warriorGuardBuff(r).durationMs];
    if (key === "rally") return [warriorTauntMs(r)];
    return [warriorSkillDamage(id, r, 0)];
  }
  const by: Record<string, () => number[]> = {
    volley: () => [arrow(volleyDamage(r, 0)), arrow(volleyDamage(r, 3))], pierce: () => [arrow(pierceDamage(r))],
    wing: () => [wingPercent(r)], tempest: () => [arrow(tempestDamage(r, 0)), arrow(tempestDamage(r, 3))],
    brand: () => [arrow(brandDamage(r)), arrow(brandDamage(r, true))], rain: () => [share(rainPercent(r) * FIRE_RAIN.waves)],
    ember: () => [emberPercent(r)], burst: () => [burstPercent(r), burstDurationMs(r)],
    seed: () => [share(seedPercent(r)), share(seedPercent(r) * SEED_POD.splashPct / 100)], thorns: () => [share(thornPercent(r, false)), share(thornPercent(r, true))],
    dew: () => [1 / dewInterval(r)], roots: () => [rootShieldPct(r)], sight: () => [sightBonus(r)], mark: () => [markPercent(r)],
    quiver: () => [pulseMp(r) / pulseInterval(r)],
  };
  return by[ARCHER_SKILL_BOOK.get(id)!.codexId]!();
}

test("G5.111 every skill of every class stops at rank 5 or 10, and every condition is rank 5", () => {
  assert.equal(all.length, 6 + 16 + 15 + 19);
  for (const { skill } of all) {
    assert.ok(skill.maxRank === 5 || skill.maxRank === 10, `${skill.id} max ${skill.maxRank}`);
    const steps = [skill.needs?.rank, skill.alsoNeeds?.rank, skill.needsAny?.rank, ...(skill.mastery?.paths.map((p) => p.rank) ?? [])];
    for (const rank of steps) if (rank !== undefined) assert.equal(rank, SKILL_STEP_RANK, skill.id);
    if (skill.kind !== "passive") assert.ok(skill.mpCost >= 6, `${skill.id} costs ${skill.mpCost} MP`);
  }
  assert.deepEqual([...ARCHER_SKILL_BOOK.values()].filter((s) => s.maxRank === 10).map((s) => s.codexId), ["volley", "pierce", "brand", "rain", "seed", "thorns"]);
  assert.ok([...SKILL_BY_ID.values()].every((s) => s.maxRank === 10));
  assert.ok([...NOVICE_SKILL_BOOK.values()].every((s) => s.maxRank === 5));
});

/** แผนถูกสุดที่เปิดสกิลนี้ที่ระดับ 1 (สายที่เลือกได้ใช้ตัวแรก) */
function cheapest(book: Book, id: string, rank: number, plan: Record<string, number> = {}): Record<string, number> {
  const s = book.get(id)!;
  for (const n of [s.needs, s.alsoNeeds]) if (n) cheapest(book, n.skillId, n.rank, plan);
  if (s.needsAny && !s.needsAny.skillIds.some((k) => (plan[k] ?? 0) >= s.needsAny!.rank)) cheapest(book, s.needsAny.skillIds[0]!, s.needsAny.rank, plan);
  if (s.mastery) for (const k of s.mastery.skillIds.slice(0, s.mastery.paths[0]!.count)) cheapest(book, k, s.mastery.paths[0]!.rank, plan);
  let gate = (s.pointGate?.points ?? 0) - (s.pointGate?.ids.reduce((n, k) => n + (plan[k] ?? 0), 0) ?? 0);
  for (const k of s.pointGate?.ids ?? []) { const add = Math.min(gate, book.get(k)!.maxRank); if (add > 0) { cheapest(book, k, add, plan); gate -= add; } }
  plan[id] = Math.max(plan[id] ?? 0, rank);
  return plan;
}
const cost = (book: Book, plan: Record<string, number>) => Object.entries(plan).reduce((n, [id, r]) => n + Math.max(0, r - book.get(id)!.startRank), 0);

test("G5.111 every skill can reach its top rank with the points a real character has", () => {
  for (const { job, skill } of all) {
    const tree = TREES[job]!, plan = cheapest(tree.book, skill.id, skill.maxRank);
    const learned = Object.fromEntries(Object.entries(plan).filter(([id, r]) => r > tree.book.get(id)!.startRank));
    const out = decideLearn(tree.job, {}, learned, tree.book, tree.bonus, job);
    assert.equal(out.ok, true, `${skill.id} ${JSON.stringify(out)}`);
    // ลดสกิลก่อนหน้าตัวใดตัวหนึ่งลง 1 ระดับ = เรียนไม่ได้
    for (const need of [skill.needs, skill.alsoNeeds]) if (need) {
      const short = decideLearn(tree.job, {}, { ...learned, [need.skillId]: need.rank - 1 }, tree.book, tree.bonus, job);
      assert.deepEqual([short.ok, !short.ok && short.reason], [false, "needs-prerequisite"], `${skill.id} with ${need.skillId} ${need.rank - 1}`);
    }
  }
});

test("G5.111 the second skill needs real investment in the first", () => {
  for (const [job, id, first] of [["archer", "archer.pierce", "archer.volley"], ["warrior", "warrior.skill1", "warrior.thrust"], ["mage", "mage541.fire.2", "mage541.fire.1"]] as const) {
    const { book, bonus } = TREES[job]!;
    for (let r = 0; r < SKILL_STEP_RANK; r++) assert.equal(decideLearn(5, {}, { ...(r && { [first]: r }), [id]: 1 }, book, bonus, job).ok, false, `${id} at ${first} ${r}`);
    assert.equal(decideLearn(5, {}, { [first]: SKILL_STEP_RANK, [id]: 1 }, book, bonus, job).ok, true);
  }
  // ท่าสุดท้ายของสาย: พายุคมดาบ 15 แต้มก่อน · ศรพายุเวหา 15 แต้มก่อน · ท่าใหญ่ Mage 20 แต้มก่อน
  assert.deepEqual(["warrior.storm", "archer.tempest", "mage541.fire.advanced"].map((id, i) => {
    const { book } = TREES[["warrior", "archer", "mage"][i]!]!;
    return cost(book, cheapest(book, id, 1)) - 1;
  }), [15, 15, 20]);
});

test("G5.111 no empty rank: every rank of every skill gives something more after rounding, and nothing gets worse", () => {
  for (const { job, skill } of all) for (let r = 2; r <= skill.maxRank; r++) {
    const before = gains(job, skill.id, r - 1), now = gains(job, skill.id, r);
    assert.ok(now.every((v, i) => v >= before[i]!), `${skill.id} rank ${r} is worse: ${before} → ${now}`);
    assert.ok(now.some((v, i) => v > before[i]!), `${skill.id} rank ${r} adds nothing: ${before} → ${now}`);
    assert.ok(before.every((v) => Number.isFinite(v) && v > 0), `${skill.id} rank ${r - 1}`);
  }
});

/** ดาเมจฐานรวมของการใช้ 1 ครั้งใส่มอน n ตัว */
function cast(job: string, id: string, r: number, n: number): { damage: number; mp: number; ms: number } {
  if (job === "warrior") {
    const move = bonusMove(WARRIOR_SKILLS[id]!, r), beat = move.beats[0]!;
    return { damage: warriorSkillDamage(id, r, 0) * move.beats.length * (1 + (n - 1) * (beat.sideFactor ?? 1)), mp: SKILL_BY_ID.get(id)!.mpCost, ms: move.durationMs };
  }
  if (job === "mage") {
    const a = trialMageAttack(id, r)!, one = magic(id, r).reduce((x, y) => x + y, 0);
    return { damage: a.shape === "chain" ? one * Array.from({ length: n }, (_, i) => .9 ** i).reduce((x, y) => x + y, 0) : one * n, mp: a.mp, ms: a.move.durationMs };
  }
  const side = n - 1;
  const by: Record<string, [number, number]> = {
    "archer.volley": [3 * arrow(volleyDamage(r, 0)) + Math.min(side, VOLLEY_ECHO.targets) * arrow(volleyDamage(r, 3)), ARCHER_VOLLEY.durationMs],
    "archer.pierce": [arrow(pierceDamage(r)) * n, ARCHER_PIERCE.durationMs],
    "archer.tempest": [(STORM.pulses * arrow(tempestDamage(r, 0)) + arrow(tempestDamage(r, STORM.pulses))) * n, ARCHER_TEMPEST.durationMs],
    "archer.brand": [arrow(brandDamage(r)) + Math.min(side, FIRE_BRAND.targets - 1) * arrow(brandDamage(r, true)), ARCHER_BRAND.durationMs],
    "archer.rain": [share(rainPercent(r) * FIRE_RAIN.waves) * n, ARCHER_RAIN.durationMs],
    "archer.seed": [share(seedPercent(r)) + Math.min(side, SEED_POD.targets - 1) * share(seedPercent(r) * SEED_POD.splashPct / 100), ARCHER_SEED.durationMs],
    // ยิงเมล็ดก่อนแล้วตามด้วยหนาม (ลำดับที่ AUTO ใช้)
    "archer.thorns": [share(thornPercent(r, true)) * n, ARCHER_THORNS.durationMs],
  };
  return { damage: by[id]![0], mp: ARCHER_SKILL_BOOK.get(id)!.mpCost, ms: by[id]![1] };
}

test("G4.38 a deeper attack is worth more than the first attack of its branch at the same rank, per mana and per second of casting", () => {
  const branches: [string, string, string[]][] = [
    ["warrior", "warrior.thrust", ["warrior.skill1", "warrior.cleave", "warrior.storm"]],
    ["warrior", "warrior.bash", ["warrior.quake"]],
    ["archer", "archer.volley", ["archer.pierce", "archer.tempest"]],
    ["archer", "archer.brand", ["archer.rain"]],
    ["archer", "archer.seed", ["archer.thorns"]],
    ...["fire", "ice", "lightning", "earth"].map((e): [string, string, string[]] => ["mage", `mage541.${e}.1`, [`mage541.${e}.2`, `mage541.${e}.advanced`]]),
  ];
  for (const [job, first, deeper] of branches) for (const id of deeper) for (let r = 1; r <= TREES[job]!.book.get(id)!.maxRank; r++) {
    const a = cast(job, first, r, 3), b = cast(job, id, r, 3);
    assert.ok(b.damage / b.mp >= a.damage / a.mp, `${id} ${r} per MP ${(b.damage / b.mp).toFixed(1)} < ${first} ${(a.damage / a.mp).toFixed(1)}`);
    assert.ok(b.damage / b.ms >= a.damage / a.ms, `${id} ${r} per second ${(1000 * b.damage / b.ms).toFixed(0)} < ${first} ${(1000 * a.damage / a.ms).toFixed(0)}`);
  }
});

test("G5.111 Novice rank 1 is unchanged and rank 5 is what rank 3 used to be", () => {
  assert.deepEqual([...NOVICE_SKILL_BOOK.values()].map((s) => [s.effect.length, s.effect[0], s.effect[4]]),
    [[5, 100, 130], [5, 100, 140], [5, 15, 25], [5, 5, 15], [5, 6, 18], [5, 25, 75]]);
  assert.equal(warriorSkillDamage("warrior.skill1", 1), 60, "the slash uses this move at rank 1");
});
