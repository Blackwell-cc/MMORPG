// (G4.20 ทีม H) สูตรค่าพลังต่อสู้ Warrior · ตัวเลขเป็นข้อเสนอ เทสต์ตรวจโครง (ตัวอ้างอิง = เกมวันนี้) ไม่ใช่ค่าตายตัวทุกตัว
import assert from "node:assert/strict";
import { test } from "node:test";
import { COMBAT_STATS, TRAINEE_JOB_ID, WARRIOR_LINE } from "../../src/data/combat-stats.ts";
import { GROWTH } from "../../src/data/growth.ts";
import { playerAttackMultiplier, playerMaxHp, MAX_LEVEL } from "../../src/data/progression.ts";
import { traitValue, WARRIOR_BASIC_COMBO } from "../../src/data/warrior.ts";
import { rollPlayerDamage } from "../../src/rules/combat.ts";
import {
  attackFactor,
  defendedDamage,
  defenseFactor,
  jobBaseStats,
  jobChain,
  referenceCombatStats,
  warriorCombatStats,
} from "../../src/rules/derived-stats.ts";
import { freshGrowth, growthSnapshot } from "../../src/rules/growth.ts";

const base = GROWTH.stats.base;
const fresh = (level: number, jobId = TRAINEE_JOB_ID) => ({ level, jobId, stats: base });
const plus = (add: Partial<Record<"str" | "vit" | "int", number>>) => ({ str: base.str + (add.str ?? 0), vit: base.vit + (add.vit ?? 0), int: base.int + (add.int ?? 0) });

test("ตัวอ้างอิง (ฮันเตอร์ฝึกหัด Lv 1 สเตตัสเริ่มต้น) = ATK 50 DEF 10 MATK 10 MDEF 10 HP 100", () => {
  assert.deepEqual(referenceCombatStats(), { atk: 50, def: 10, matk: 10, mdef: 10, hp: 100 });
  assert.equal(referenceCombatStats().hp, playerMaxHp(1));
});

test("สวิตช์เปิด: ไม่ลงแต้มที่เลเวล 1–10 = ดาเมจและ HP เท่าเกมวันนี้ทุกเลเวล", () => {
  for (let level = 1; level <= MAX_LEVEL; level++) {
    const live = warriorCombatStats(fresh(level), true);
    assert.ok(Math.abs(attackFactor(live.atk) - playerAttackMultiplier(level)) < 1e-9, `ATK Lv ${level}`);
    assert.equal(live.maxHp, playerMaxHp(level), `HP Lv ${level}`);
  }
});

test("สวิตช์ปิด: ATK ตรงตัวคูณเลเวลเดิม DEF ไม่ลดดาเมจ แต้มสเตตัสไม่มีผล", () => {
  for (const level of [1, 5, 10]) {
    const off = warriorCombatStats({ level, jobId: TRAINEE_JOB_ID, stats: plus({ str: 30, vit: 30, int: 30 }) }, false);
    assert.equal(off.live, false);
    assert.ok(Math.abs(attackFactor(off.atk) - playerAttackMultiplier(level)) < 1e-9);
    assert.equal(defenseFactor(off.def), 1);
    assert.equal(off.maxHp, playerMaxHp(level));
    assert.deepEqual(off, warriorCombatStats(fresh(level), false), "ลงแต้มแล้วค่าเท่าไม่ลง");
  }
});

test("หัวใจเหล็กเพิ่ม HP สูงสุดเท่ากันทั้งสวิตช์ปิดและเปิด (สูตรเดียวกับห้องทุ่ง)", () => {
  const ranks = { "warrior.heart": 3 };
  const expected = Math.round(playerMaxHp(5) * (1 + traitValue("heart", 3) / 100));
  assert.equal(warriorCombatStats({ ...fresh(5), skillRanks: ranks }, false).maxHp, expected);
  assert.equal(warriorCombatStats({ ...fresh(5), skillRanks: ranks }, true).maxHp, expected);
});

test("STR 1 แต้ม = ATK +1 (+2% ที่ Lv 1 เท่าแบบ ข ของ G4.5) · VIT 1 แต้ม = HP +2 DEF +0.5", () => {
  const ref = referenceCombatStats();
  const str5 = warriorCombatStats({ level: 1, jobId: TRAINEE_JOB_ID, stats: plus({ str: 5 }) }, true);
  assert.equal(str5.atk, ref.atk + 5);
  assert.ok(Math.abs(attackFactor(str5.atk) - 1.1) < 1e-9);
  const vit4 = warriorCombatStats({ level: 1, jobId: TRAINEE_JOB_ID, stats: plus({ vit: 4 }) }, true);
  assert.equal(vit4.maxHp, ref.hp + 8);
  assert.equal(vit4.def, ref.def + 2);
  const int5 = warriorCombatStats({ level: 1, jobId: TRAINEE_JOB_ID, stats: plus({ int: 5 }) }, true);
  assert.equal(int5.matk, ref.matk + 10);
  assert.equal(int5.atk, ref.atk, "INT ไม่เพิ่ม ATK");
});

test("DEF ลดดาเมจแบบหาร: ตัวอ้างอิงรับเท่าเดิม DEF สูงรับน้อยลง ไม่เคยเป็น 0", () => {
  const ref = referenceCombatStats();
  assert.equal(defenseFactor(ref.def), 1);
  assert.equal(defendedDamage(14, ref.def), 14);
  const k = COMBAT_STATS.defenseK;
  assert.equal(defenseFactor(k * 2 + ref.def * 2 + 0), (k + ref.def) / (k + k * 2 + ref.def * 2));
  assert.ok(defendedDamage(6, 10_000) >= 1);
  assert.equal(defendedDamage(0, 50), 0);
  assert.ok(defenseFactor(-50) > 1 && Number.isFinite(defenseFactor(-50)), "DEF ติดลบนับเป็น 0");
});

test("สายอาชีพ: รหัสไม่รู้จัก = ฮันเตอร์ฝึกหัด · ไล่สายถึงไฮคลาสได้ครบ", () => {
  assert.deepEqual(jobChain("??").map((j) => j.id), [TRAINEE_JOB_ID]);
  assert.deepEqual(jobChain("royal").map((j) => j.id), [TRAINEE_JOB_ID, "warrior", "paladin", "royal"]);
  assert.deepEqual(jobChain("master").map((j) => j.id), [TRAINEE_JOB_ID, "warrior", "blade", "master"]);
  for (const j of WARRIOR_LINE) assert.equal(jobChain(j.id).at(-1)!.id, j.id);
});

test("เลเวลในช่วงอาชีพใช้อัตราของอาชีพนั้น · เปลี่ยนอาชีพช้าไม่เสียค่า · โบนัสเปลี่ยนอาชีพบวกครั้งเดียว", () => {
  const trainee = WARRIOR_LINE[0]!;
  const warrior = WARRIOR_LINE[1]!;
  const t10 = jobBaseStats(10, TRAINEE_JOB_ID);
  assert.equal(t10.atk, COMBAT_STATS.base.atk + trainee.perLevel.atk * 9);
  // เปลี่ยนเป็นนักรบที่ Lv 10 ได้โบนัสทันที
  assert.equal(jobBaseStats(10, "warrior").atk, t10.atk + warrior.onChange.atk);
  // ยังเป็นฮันเตอร์ฝึกหัดที่ Lv 15 แล้วค่อยเปลี่ยน = เท่าคนที่เปลี่ยนตั้งแต่ Lv 10
  const late = jobBaseStats(15, "warrior");
  assert.equal(late.atk, t10.atk + warrior.perLevel.atk * 5 + warrior.onChange.atk);
  assert.ok(jobBaseStats(15, TRAINEE_JOB_ID).atk < late.atk);
  // คลาส 2 แตกสาย: สายดาบโจมตีสูงกว่า สายพาลาดินป้องกัน HP และเวทสูงกว่า
  const blade = jobBaseStats(80, "blade");
  const paladin = jobBaseStats(80, "paladin");
  assert.ok(blade.atk > paladin.atk);
  assert.ok(paladin.def > blade.def && paladin.hp > blade.hp && paladin.matk > blade.matk);
});

test("ค่าพลังไม่ลดลงเมื่อเลเวลขึ้น (ทุกอาชีพในสาย เลเวล 1–100)", () => {
  for (const j of WARRIOR_LINE) {
    let prev = jobBaseStats(1, j.id);
    for (let level = 2; level <= 100; level++) {
      const cur = jobBaseStats(level, j.id);
      for (const k of ["atk", "def", "matk", "mdef", "hp"] as const) assert.ok(cur[k] >= prev[k], `${j.id} ${k} Lv ${level}`);
      prev = cur;
    }
  }
});

test("ค่าผิดรูปไม่พัง: เลเวล NaN = 1 · สเตตัสติดลบนับ 0 · อาวุธบวกเข้า ATK", () => {
  const odd = warriorCombatStats({ level: Number.NaN, jobId: TRAINEE_JOB_ID, stats: { str: -5, vit: Number.NaN, int: 3 } }, true);
  assert.ok(odd.atk >= 1 && odd.maxHp >= 1 && odd.def >= 0);
  const armed = warriorCombatStats({ ...fresh(1), gear: { atk: 6, def: 4 } }, true);
  assert.equal(armed.atk, referenceCombatStats().atk + 6);
  assert.equal(armed.def, referenceCombatStats().def + 4);
});

test("rollPlayerDamage: attackFactor ใช้แทนตัวคูณเลเวล · ไม่ใส่ = เท่าเดิม", () => {
  const rng = () => 0.99; // ไม่คริ
  const beat = WARRIOR_BASIC_COMBO[0]!.beats[0]!.damage;
  const before = rollPlayerDamage({ baseDamage: beat, level: 5, rng, criticalChance: 0.05, criticalMultiplier: 1.5 });
  const sameAtk = warriorCombatStats(fresh(5), true).atk;
  const after = rollPlayerDamage({ baseDamage: beat, level: 5, rng, criticalChance: 0.05, criticalMultiplier: 1.5, attackFactor: attackFactor(sameAtk) });
  assert.deepEqual(after, before);
  const strong = rollPlayerDamage({ baseDamage: 100, level: 1, rng, criticalChance: 0, criticalMultiplier: 1.5, attackFactor: 1.2 });
  assert.equal(strong.damage, 120);
});

test("growthSnapshot ส่ง combat: ไม่ใส่สวิตช์ = ปิด · combatLive = true ใช้สูตรเต็ม", () => {
  const record = freshGrowth();
  record.statsAdded.str = 5;
  const input = { level: 1, jobId: TRAINEE_JOB_ID, jobLevel: 1, jobExp: 0, mp: 120, maxMp: 120, record };
  const off = growthSnapshot(input).combat!;
  assert.equal(off.live, false);
  assert.equal(off.atk, 50);
  const on = growthSnapshot({ ...input, combatLive: true }).combat!;
  assert.equal(on.live, true);
  assert.equal(on.atk, 55);
  assert.equal(on.critPct, 5);
});
