// (G12.35 G12.36) ท่าที่ไม่ได้ใช้นานสุดออกก่อน และท่าที่ห้องปฏิเสธซ้ำถูกพัก
import { test } from "node:test";
import assert from "node:assert/strict";
import { SKILL_REFUSED, SKILL_REST_MS, SkillTurns } from "../src/logic/skill-turns.ts";

const S = (...ids: string[]) => ids.map((id) => ({ id }));

test("ท่าที่พร้อมตลอดผลัดกันเท่า ๆ กัน เริ่มตามช่อง", () => {
  const t = new SkillTurns();
  let used = "";
  for (let i = 0; i < 9; i++) {
    const first = t.order(S("a", "b", "c"), i)[0]!.id;
    used += first;
    t.acted(first);
  }
  assert.equal(used, "abcabcabc");
});

test("ท่าที่เพิ่งหมดคูลดาวน์ได้ก่อน และท่าที่กดเองนับด้วย", () => {
  const t = new SkillTurns();
  for (const id of ["big", "a", "b", "a"]) t.acted(id);
  assert.deepEqual(t.order(S("a", "b", "big"), 0), S("big", "b", "a"));
});

test("รหัสบนแถบกับท่าที่เซิร์ฟเวอร์ยืนยันเป็นท่าเดียวกัน (Novice)", () => {
  const t = new SkillTurns();
  t.acted("warrior.skill1");
  assert.deepEqual(t.order(S("novice.slash", "novice.push"), 0), S("novice.push", "novice.slash"));
});

test("ห้องใหม่หรือเปลี่ยนอาชีพ = เริ่มนับใหม่", () => {
  const t = new SkillTurns();
  t.own("room1|warrior");
  t.acted("a");
  t.own("room1|warrior");
  assert.deepEqual(t.order(S("a", "b"), 0), S("b", "a"));
  t.own("room2|warrior");
  assert.deepEqual(t.order(S("a", "b"), 0), S("a", "b"));
});

test("ห้องปฏิเสธท่าเดิมติดกัน: พักท่านั้น ใช้ท่าอื่น แล้วกลับมาลองใหม่", () => {
  const t = new SkillTurns();
  for (let i = 1; i < SKILL_REFUSED; i++) t.refused("a", 0);
  assert.equal(t.order(S("a", "b"), 0)[0]!.id, "a", "ยังไม่ครบ");
  t.acted("a");
  for (let i = 1; i < SKILL_REFUSED; i++) t.refused("a", 0);
  assert.equal(t.order(S("a", "b"), 0).length, 2, "สำเร็จคั่น = เริ่มนับใหม่");
  t.refused("a", 100);
  assert.deepEqual(t.order(S("a", "b"), 100), S("b"));
  assert.equal(t.order(S("a", "b"), 100 + SKILL_REST_MS).length, 2);
  for (const why of ["busy", "cooldown", "no-mp"]) for (let i = 0; i < SKILL_REFUSED; i++) t.refused("b", 0, why);
  assert.equal(t.order(S("a", "b"), 100 + SKILL_REST_MS).length, 2, "ปฏิเสธเพราะจังหวะไม่นับ");
});
