// ทดสอบว่าตารางท่าตรงกับตัวอย่างของ Codex (commit 825ab39) และตารางข้อมูลครบ · เจ้าของไฟล์: ลูกทีม ก
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOVES, getMove } from "../../src/data/moves.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "../../src/data/warrior.ts";
import { MONSTER_TYPES, SLIME_LEAF, SLIME_SLAM } from "../../src/data/slime.ts";
import { ITEM_TYPES } from "../../src/data/items.ts";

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

test("สกิล 1 ตรงกับ sim.mjs: 3 จังหวะ 100/340/640 ดาเมจ 17/21/36 ท่ายาว 940 คูลดาวน์ 1280", () => {
  assert.deepEqual(WARRIOR_SKILL1.beats.map((b) => [b.atMs, b.damage, b.reach]), [
    [100, 17, 148],
    [340, 21, 144],
    [640, 36, 158],
  ]);
  assert.equal(WARRIOR_SKILL1.durationMs, 940);
  assert.equal(WARRIOR_SKILL1.cooldownMs, 1280);
});

test("ท่าทุบสไลม์เตือนก่อน 800 มิลลิวินาที และทุกท่าค้นได้จาก moveId", () => {
  assert.equal(SLIME_SLAM.telegraphed, true);
  assert.equal(SLIME_SLAM.beats[0]!.atMs, 800);
  assert.equal(SLIME_LEAF.attack, SLIME_SLAM);
  assert.equal(getMove("warrior.basic", 2)?.name, "ฟันลง");
  assert.equal(getMove("warrior.skill1")?.moveId, "warrior.skill1");
  assert.equal(getMove("slime.slam")?.moveId, "slime.slam");
  assert.equal(getMove("nope"), undefined);
  for (const [id, list] of Object.entries(MOVES)) for (const m of list) assert.equal(m.moveId, id);
});

test("ของดรอปทุกชนิดมีในตารางไอเทม และมอนมีในตารางมอน", () => {
  assert.equal(MONSTER_TYPES["slime.leaf"], SLIME_LEAF);
  for (const d of SLIME_LEAF.drops) {
    assert.ok(ITEM_TYPES[d.itemTypeId], `${d.itemTypeId} มีในตารางไอเทม`);
    assert.ok(d.chance > 0 && d.chance <= 1 && d.min >= 1 && d.max >= d.min);
  }
});
