// (G5.13–G5.16 แชมป์) สัญญาร่วมของ 5 สกิล Warrior รอบทดสอบ · ค่าทดลอง ยังไม่อนุมัติ
import { test } from "node:test";
import assert from "node:assert/strict";
import { getMove, MOVES } from "../../src/data/moves.ts";
import { SKILL_BY_ID } from "../../src/data/growth.ts";
import {
  WARRIOR_BASH,
  WARRIOR_CLEAVE,
  WARRIOR_GUARD,
  WARRIOR_QUAKE,
  WARRIOR_RALLY,
  WARRIOR_SKILL1,
  WARRIOR_SKILLS,
  WARRIOR_STORM,
  WARRIOR_THRUST,
  guardedDamage,
  warriorGuardBuff,
  warriorSkillDamage,
} from "../../src/data/warrior.ts";
import { buildCollisionGrid, emptyCollisionWorld } from "../../src/rules/collision.ts";
import { isInArea } from "../../src/rules/geometry.ts";
import { inCorridor, knockbackProgress, lineOfSight, skillArea, thrustProgress, thrustTravelLimit } from "../../src/rules/skill-area.ts";

const FIVE = [WARRIOR_THRUST, WARRIOR_BASH, WARRIOR_CLEAVE, WARRIOR_GUARD, WARRIOR_RALLY];

test("5 สกิลอยู่ใน WARRIOR_SKILLS และ MOVES · เวลาตาม V103 manifest · คูลดาวน์ตาม V53 · growth.ts inGame true (G5.19)", () => {
  const times: Record<string, [number, number, number]> = {
    "warrior.thrust": [264, 794, 5000],
    "warrior.bash": [302, 784, 6000],
    "warrior.cleave": [696, 1239, 7000],
    "warrior.guard": [432, 914, 12000],
    "warrior.rally": [373, 922, 10000],
  };
  for (const m of FIVE) {
    assert.equal(WARRIOR_SKILLS[m.moveId], m);
    assert.equal(getMove(m.moveId), m);
    assert.ok(MOVES[m.moveId]);
    assert.deepEqual([m.beats[0]!.atMs, m.durationMs, m.cooldownMs], times[m.moveId], m.moveId);
    assert.equal(SKILL_BY_ID.get(m.moveId)?.inGame, true, `${m.moveId} (G5.19) เปิดในเกมแล้ว`);
  }
});

test("ดาเมจตามระดับ = round(60 × (ฐาน + เพิ่มต่อระดับ × (ระดับ − 1)) / 120) · บัฟตั้งโล่ตามระดับ", () => {
  assert.deepEqual([1, 2, 10].map((r) => warriorSkillDamage("warrior.thrust", r)), [68, 73, 117]);
  assert.deepEqual([1, 2].map((r) => warriorSkillDamage("warrior.bash", r)), [50, 56]);
  assert.deepEqual([1, 2].map((r) => warriorSkillDamage("warrior.cleave", r)), [133, 146]);
  assert.equal(warriorSkillDamage("warrior.thrust", 0), 0, "ยังไม่เรียน = 0");
  // (G5.111) ดาบกวาดแรงขึ้นทุกระดับ เดิม 60 เท่ากันทุกระดับ · ระดับ 1 คงเดิมเพราะฟันฉับของ Novice ใช้ท่านี้
  assert.deepEqual([1, 5, 10].map((r) => warriorSkillDamage("warrior.skill1", r, 60)), [60, 72, 87]);
  // (V108) ตั้งโล่ = บัฟ DEF ตามระดับ · (G5.111) ระดับ 6–10 ได้เพิ่มจริง เดิมใช้ค่าระดับ 5
  assert.deepEqual([0, 1, 2, 3, 4, 5, 10].map(warriorGuardBuff), [
    { defPct: 0, durationMs: 0 }, { defPct: 10, durationMs: 8000 }, { defPct: 15, durationMs: 8000 }, { defPct: 20, durationMs: 8000 },
    { defPct: 25, durationMs: 8000 }, { defPct: 30, durationMs: 10000 }, { defPct: 40, durationMs: 15000 },
  ]);
  // ดาเมจ × 100 ÷ (100 + DEF%) ปัดเศษ ขั้นต่ำ 1 · ดาเมจ 0 คง 0
  assert.deepEqual([[100, 10], [100, 30], [6, 10], [1, 30], [0, 30], [50, 0]].map(([d, p]) => guardedDamage(d!, p!)), [91, 77, 5, 1, 0, 50]);
});

test("ตารางท่าเก็บดาเมจระดับ 1 ค่าเดียวกับสูตร", () => {
  assert.equal(WARRIOR_SKILL1.beats[0]!.damage, 60);
  const moves = [WARRIOR_THRUST, WARRIOR_BASH, WARRIOR_CLEAVE, WARRIOR_STORM, WARRIOR_QUAKE];
  assert.deepEqual(moves.map((m) => [m.moveId, m.beats[0]!.damage]), moves.map((m) => [m.moveId, warriorSkillDamage(m.moveId, 1)]));
});

test("วงรี: hypot(dx, dy / yScale) <= radius · กระแทกโล่: วงหน้าตัว · คำรามกว้างกว่าผ่าหนัก", () => {
  const cleave = skillArea(WARRIOR_CLEAVE, { x: 0, y: 0 }, 0)!;
  assert.equal(cleave.shape, "ellipse");
  assert.ok(isInArea(cleave, 320, 0));
  assert.ok(isInArea(cleave, 0, 198));
  assert.ok(!isInArea(cleave, 0, 200), "แนวตั้งสั้นลงเหลือ 320 × 0.62 = 198.4");
  assert.ok(isInArea(cleave, 0, 205, 12), "รัศมีตัวขยายวง (แนวตั้งขยาย 12 × 0.62)");
  const rally = skillArea(WARRIOR_RALLY, { x: 0, y: 0 }, 0)!;
  assert.ok(isInArea(rally, 485, 0) && isInArea(rally, 0, 329) && !isInArea(rally, 0, 331));
  const bash = skillArea(WARRIOR_BASH, { x: 100, y: 100 }, Math.PI / 2)!;
  assert.deepEqual(bash, { shape: "circle", x: 100, y: 182.5, radius: 82.5 });
  assert.ok(isInArea(bash, 100, 260) && !isInArea(bash, 100, 30), "หน้าตัวโดน หลังตัวไม่โดน");
  assert.equal(skillArea(WARRIOR_THRUST, { x: 0, y: 0 }, 0), undefined);
  assert.equal(skillArea(WARRIOR_GUARD, { x: 0, y: 0 }, 0), undefined);
});

/** กำแพงแนวตั้ง x 500–540 ตลอดความสูง */
const wallBase = { width: 2000, height: 2000, circles: [], rects: [{ x0: 500, y0: 0, x1: 540, y1: 2000 }] };
const WALL = { ...wallBase, grid: buildCollisionGrid(wallBase) };

test("แนวสายตา: กำแพงกั้นแล้วไม่เห็น ที่โล่งเห็น", () => {
  const open = emptyCollisionWorld(2000, 2000);
  assert.ok(lineOfSight(open, { x: 100, y: 500 }, { x: 900, y: 500 }));
  assert.ok(!lineOfSight(WALL, { x: 400, y: 500 }, { x: 650, y: 500 }), "ผ่านกำแพง x 500–540");
  assert.ok(lineOfSight(WALL, { x: 100, y: 500 }, { x: 450, y: 500 }));
});

test("แทงเปิดทาง: เส้นโค้งระยะพุ่ง ชนกำแพงหยุด ทางกว้าง 100", () => {
  assert.equal(thrustProgress(0), 0);
  assert.equal(thrustProgress(1), 1);
  assert.ok(thrustProgress(0.5) > 0.5 && thrustProgress(0.5) < 0.7);
  assert.equal(thrustTravelLimit(emptyCollisionWorld(2000, 2000), { x: 100, y: 500 }, 0, 360, 16), 360);
  const d = thrustTravelLimit(WALL, { x: 300, y: 500 }, 0, 360, 16);
  assert.ok(d >= 176 && d <= 184, `หยุดก่อนกำแพง (ตัวรัศมี 16 ถึง x 484 · ได้ ${d})`);
  assert.equal(inCorridor({ x: 0, y: 0 }, 0, 0, 360, 100, { x: 200, y: 49 }), 200);
  assert.equal(inCorridor({ x: 0, y: 0 }, 0, 0, 360, 100, { x: 200, y: 51 }), undefined);
  assert.equal(inCorridor({ x: 0, y: 0 }, 0, 0, 150, 100, { x: 200, y: 0 }), undefined, "ยังพุ่งไม่ถึง");
  assert.equal(knockbackProgress(0), 0);
  assert.equal(knockbackProgress(1), 1);
  assert.ok(knockbackProgress(0.5) > 0.8);
});
