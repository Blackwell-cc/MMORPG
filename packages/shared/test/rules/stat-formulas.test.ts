// สูตรสเตตัส (ข้อเสนอ ปิดอยู่) · ลูกทีม ก 14 ธ.ค. 2026
import assert from "node:assert/strict";
import { test } from "node:test";
import { GROWTH } from "../../src/data/growth.ts";
import { playerMaxHp } from "../../src/data/progression.ts";
import { activeStatCombat, STAT_FORMULAS, statCombatNumbers, type StatFormulaMode } from "../../src/rules/stat-formulas.ts";

const base = { str: GROWTH.stats.base.str, vit: GROWTH.stats.base.vit };
const none = { str: 0, vit: 0 };

test("สวิตช์ปิดอยู่ (off) = HP ตามเลเวล ดาเมจเท่าเดิม แม้ลงแต้มเต็ม", () => {
  assert.equal(GROWTH.statFormula.mode, "off");
  for (const level of [1, 5, 10]) {
    const n = activeStatCombat(level, { str: base.str + 32, vit: base.vit + 32 }, { str: 32, vit: 32 });
    assert.deepEqual(n, { maxHp: playerMaxHp(level), flatDamage: 0, damageFactor: 1 });
  }
});

test("แบบที่นับเฉพาะแต้มที่ลง: ไม่ลงแต้ม = เท่าวันนี้", () => {
  for (const mode of ["codex", "relative", "hybrid"] as StatFormulaMode[]) {
    for (const level of [1, 5, 10]) {
      assert.deepEqual(statCombatNumbers(mode, level, base, none), { maxHp: playerMaxHp(level), flatDamage: 0, damageFactor: 1 }, `${mode} Lv ${level}`);
    }
  }
});

test("Codex ตรงตัว นับสเตตัสทั้งหมด: ไม่ลงแต้มก็แรงขึ้น (STR 18 → +36 · VIT 14 → +140 HP)", () => {
  const n = statCombatNumbers("codexTotal", 1, base, none);
  assert.equal(n.flatDamage, 2 * base.str);
  assert.equal(n.maxHp, playerMaxHp(1) + 10 * base.vit);
});

test("ค่าต่อแต้มของแต่ละแบบ", () => {
  assert.deepEqual(statCombatNumbers("codex", 5, { str: 28, vit: 24 }, { str: 10, vit: 10 }), { maxHp: playerMaxHp(5) + 100, flatDamage: 20, damageFactor: 1 });
  assert.deepEqual(statCombatNumbers("hybrid", 5, { str: 28, vit: 24 }, { str: 10, vit: 10 }), { maxHp: playerMaxHp(5) + 50, flatDamage: 10, damageFactor: 1 });
  const r = statCombatNumbers("relative", 10, { str: 50, vit: 46 }, { str: 32, vit: 32 });
  assert.equal(r.flatDamage, 0);
  assert.ok(Math.abs(r.damageFactor - 1.64) < 1e-9);
  assert.equal(r.maxHp, Math.round(playerMaxHp(10) * 1.64));
});

test("แต้มผิดรูป (ติดลบ ทศนิยม ไม่ใช่ตัวเลข) ไม่ทำให้ค่าเพี้ยน", () => {
  assert.deepEqual(statCombatNumbers("relative", 1, base, { str: -5, vit: Number.NaN }), { maxHp: playerMaxHp(1), flatDamage: 0, damageFactor: 1 });
  assert.deepEqual(statCombatNumbers("codex", 1, base, { str: 2.9, vit: 1.5 }), { maxHp: playerMaxHp(1) + 10, flatDamage: 4, damageFactor: 1 });
});

test("ทุกแบบมีชื่อในตาราง", () => {
  for (const mode of Object.keys(STAT_FORMULAS) as StatFormulaMode[]) assert.ok(STAT_FORMULAS[mode].label.length > 0);
});
