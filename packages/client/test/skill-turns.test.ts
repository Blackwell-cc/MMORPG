// (G12.35) ทุกสกิลที่ติ๊กไว้ได้คิวใช้ และท่าที่ห้องปฏิเสธซ้ำถูกพัก
import { test } from "node:test";
import assert from "node:assert/strict";
import { SKILL_REFUSED, SKILL_REST_MS, SKILL_TURN, SkillTurns } from "../src/logic/skill-turns.ts";

const S = (...ids: string[]) => ids.map((id) => ({ id }));

test("ท่าท้ายแถวที่พร้อมตลอดได้ใช้ ลำดับตามช่องยังเป็นหลัก", () => {
  const t = new SkillTurns(), used: string[] = [];
  for (let i = 0; i < 60; i++) {
    const first = t.order(S("a", "b", "c"), i)[0]!.id;
    used.push(first);
    t.acted(first);
  }
  assert.deepEqual(used.slice(0, SKILL_TURN), Array(SKILL_TURN).fill("a"));
  const n = (id: string) => used.filter((x) => x === id).length;
  assert.ok(n("b") >= 5 && n("c") >= 5 && n("a") > n("b") && n("a") > n("c"), used.join(""));
});

test("บัฟและฮีลไม่นับเป็นการข้าม และท่าที่ไม่พร้อมไม่ถูกนับ", () => {
  const t = new SkillTurns();
  for (let i = 0; i < 20; i++) { t.order(S("a", "b"), i); t.acted("buff", false); }
  assert.equal(t.order(S("a", "b"), 0)[0]!.id, "a");
  for (let i = 0; i < 20; i++) { t.order(S("a"), i); t.acted("a"); }
  assert.equal(t.order(S("a", "b"), 0)[0]!.id, "a");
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
  for (let i = 0; i < SKILL_REFUSED; i++) t.refused("a", 0);
  t.clear();
  assert.equal(t.order(S("a", "b"), 1).length, 2, "เปิด AUTO ใหม่เริ่มใหม่");
});
