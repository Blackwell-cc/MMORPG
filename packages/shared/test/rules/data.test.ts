import { withLevelBreak } from "@upclass/shared/data/slime.ts";
// ทดสอบว่าตารางท่าตรงกับตัวอย่างของ Codex (ตีปกติ commit 825ab39 · ดาบกวาดและสไลม์ชนจากภาพที่อนุมัติ 233379a)
// และตารางข้อมูลครบ · เจ้าของไฟล์: ลูกทีม ก
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOVES, getMove } from "../../src/data/moves.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "../../src/data/warrior.ts";
import { MONSTER_TYPES, SLIME_BUMP, SLIME_LEAF, SLIME_SLAM } from "../../src/data/slime.ts";
import { PLAYER } from "../../src/data/player.ts";
import { ITEM_TYPES } from "../../src/data/items.ts";

const deg = (rad: number) => Math.round((rad * 180) / Math.PI);

test("ตีปกติคลิกรัว ได้เวลาโดนและดาเมจตรงกับ combat.mjs: 105/330/625 จบ 930", () => {
  let start = 0;
  const hits: number[] = [];
  for (const stage of WARRIOR_BASIC_COMBO) {
    hits.push(start + stage.beats[0]!.atMs);
    start += stage.durationMs;
  }
  assert.deepEqual(hits, [105, 330, 625]);
  assert.equal(start, 930);
  assert.deepEqual(WARRIOR_BASIC_COMBO.map((s) => s.beats[0]!.damage), [18, 24, 36]);
  assert.deepEqual(WARRIOR_BASIC_COMBO.map((s) => s.beats[0]!.reach), [165, 169, 194]);
  assert.ok(WARRIOR_BASIC_COMBO.every((s) => s.moveId === "warrior.basic" && s.targeting === "lock"));
});

test("ดาบกวาดตรงกับภาพที่อนุมัติ (docs/21): กวาดครั้งเดียว ดาบเคลื่อน 197 โดน 258 รอยจบ 359 ท่าจบ 583 กว้าง 164 องศา", () => {
  assert.equal(WARRIOR_SKILL1.beats.length, 1, "ฟันเดียว ไม่ใช่ 3 จังหวะแบบเดิม");
  const beat = WARRIOR_SKILL1.beats[0]!;
  assert.deepEqual([beat.swingAtMs, beat.atMs, beat.swingEndMs, WARRIOR_SKILL1.durationMs], [197, 258, 359, 583]);
  assert.equal(deg(WARRIOR_SKILL1.spread!), 164);
  assert.equal(WARRIOR_SKILL1.cooldownMs, 1280, "คูลดาวน์คงเดิม");
  // ค่าทดลองของเรา ไม่ใช่ตัวเลขเดโม · (G4.26 เจ้าของอนุมัติ 23 ธ.ค.) 60 จากเดิม 74
  assert.equal(beat.damage, 60, "ดาเมจต่อการใช้หนึ่งครั้ง");
  assert.deepEqual([beat.reach, beat.push, beat.hitStopMs, beat.lunge], [320, 76, 66, 23]);
  const basicMax = Math.max(...WARRIOR_BASIC_COMBO.map((s) => s.beats[0]!.reach));
  assert.ok(beat.reach > basicMax + 100, `ระยะสกิล ${beat.reach} กว้างกว่าตีปกติ ${basicMax} ชัดเจน`);
});

test("สไลม์ชนตรงกับภาพที่อนุมัติ (docs/34): ย่อ 210 พุ่ง 120 ชนที่ 330 จบ 770 ไม่มีวงเตือน", () => {
  const beat = SLIME_BUMP.beats[0]!;
  assert.equal(SLIME_BUMP.moveId, "slime.bump");
  assert.deepEqual([SLIME_BUMP.actor, SLIME_BUMP.targeting, SLIME_BUMP.telegraphed], ["monster", "lock", false]);
  assert.deepEqual([beat.swingAtMs, beat.atMs, SLIME_BUMP.durationMs], [210, 330, 770]);
  assert.equal(beat.reach, SLIME_LEAF.bodyRadius + PLAYER.bodyRadius + 24);
  assert.deepEqual([beat.damage, beat.push, beat.hitStopMs], [6, 10, 40]);
});

test("ท่าทุบสไลม์ไม่เปลี่ยน เตือนก่อน 800 และเป็นท่าที่ 3 ทุกครั้ง ท่าปกติคือชน", () => {
  assert.equal(SLIME_SLAM.telegraphed, true);
  assert.equal(SLIME_SLAM.beats[0]!.atMs, 800);
  assert.deepEqual([SLIME_SLAM.radius, SLIME_SLAM.beats[0]!.damage, SLIME_SLAM.durationMs, SLIME_SLAM.cooldownMs], [100, 14, 1300, 2200]);
  assert.deepEqual(SLIME_LEAF.attackCycle.map((s) => s.move.moveId), ["slime.bump", "slime.bump", "slime.slam"]);
  for (const step of SLIME_LEAF.attackCycle) {
    if (step.move.targeting === "lock") assert.ok(step.triggerRange < step.move.beats[0]!.reach, "เริ่มชนเมื่อเข้าใกล้กว่าระยะชน");
    if (step.move.targeting === "circle") assert.ok(step.triggerRange < step.move.radius!, "เริ่มทุบเมื่อเป้าอยู่ในวง");
  }
});

test("ทุกท่าค้นได้จาก moveId และเวลาในท่าเรียงถูก", () => {
  assert.equal(getMove("warrior.basic", 2)?.name, "ฟันลง");
  assert.equal(getMove("warrior.skill1")?.moveId, "warrior.skill1");
  assert.equal(getMove("slime.bump"), SLIME_BUMP);
  assert.equal(getMove("slime.slam"), SLIME_SLAM);
  assert.equal(getMove("nope"), undefined);
  for (const [id, list] of Object.entries(MOVES)) {
    for (const m of list) {
      assert.equal(m.moveId, id);
      for (const b of m.beats) {
        assert.ok(b.atMs <= m.durationMs, `${id}: โดนก่อนท่าจบ`);
        if (b.swingAtMs !== undefined) assert.ok(b.swingAtMs <= b.atMs, `${id}: เริ่มเหวี่ยงก่อนโดน`);
        if (b.swingEndMs !== undefined) assert.ok(b.atMs <= b.swingEndMs && b.swingEndMs <= m.durationMs, `${id}: รอยจบหลังโดนและก่อนท่าจบ`);
      }
    }
  }
});

test("ของดรอปทุกชนิดมีในตารางไอเทม และมอนมีในตารางมอน", () => {
  assert.deepEqual(MONSTER_TYPES["slime.leaf"], withLevelBreak(SLIME_LEAF));
  for (const d of SLIME_LEAF.drops) {
    assert.ok(ITEM_TYPES[d.itemTypeId], `${d.itemTypeId} มีในตารางไอเทม`);
    assert.ok(d.chance > 0 && d.chance <= 1 && d.min >= 1 && d.max >= d.min);
  }
});
