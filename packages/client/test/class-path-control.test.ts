// (แชมป์ G10.65 · 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพบนกรอบขวา: ขึ้นเองเมื่อ Novice ถึง Lv 10 ที่ยังไม่คุยกับครู · นำทางข้ามแมพ · คุยเมื่อใกล้
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { CLASS_TRAINER_ID } from "@upclass/shared/data/class-path-quest.ts";
import { ClassPathControl, trainerPoint } from "../src/logic/class-path-control.ts";

function make(over: Partial<{ job: string; level: number; mapId: string; pos: { x: number; y: number } }> = {}) {
  const s = { job: "novice", level: 10, mapId: "meadow-01", pos: { x: 100, y: 100 }, ...over };
  const went: MainQuestPoint[] = [], talked: string[] = [];
  const c = new ClassPathControl({
    jobId: () => s.job, level: () => s.level, mapId: () => s.mapId, position: () => s.pos,
    navigate: (p) => went.push(p), walking: () => false, stopNavigation: () => {}, talk: (id) => talked.push(id),
  });
  return { c, s, went, talked };
}

test("G10.65 the quest shows only for a Novice at Lv 10+ the server says has not talked to Nadia", () => {
  const { c, s } = make();
  assert.equal(c.open, false, "ยังไม่รู้จากเซิร์ฟเวอร์ = ไม่แสดง");
  c.talked = false;
  assert.equal(c.open, true);
  const shown = () => c.line; // อ่านใหม่ทุกครั้ง (assert.equal(c.line, undefined) ทำให้ชนิดแคบลงเป็น never)
  const line = shown()!;
  // (G10.67) ป้าย NEW บอกว่าใหม่แล้ว ชื่อสั้นลงเหลือที่ให้ปุ่มในกล่อง
  assert.equal(line.title, "เลือกเส้นทางอาชีพ");
  assert.equal(line.fresh, true);
  assert.equal(line.objective, "ไปคุยกับครูนาเดียที่ลานฝึกในเมือง");
  assert.equal(c.locked, true);
  s.level = 9; assert.equal(c.open, false, "ต่ำกว่า Lv 10 ยังไม่ขึ้น"); assert.equal(shown(), undefined);
  // (G10.68) คุยแล้ว: เควสปิดที่เซิร์ฟเวอร์ แต่กล่องเดิมยังอยู่ ติ๊กคุยครูแล้ว เหลือเลือกอาชีพ (ไม่เปิดกล่องใหม่)
  s.level = 10; c.talked = true; assert.equal(c.open, false, "คุยแล้วเควสปิด"); assert.equal(c.locked, false);
  assert.equal(c.shown, true);
  assert.equal(shown()?.about, line.about, "ข้อความเดิมทั้งเควส");
  assert.deepEqual(shown()?.parts?.map((p) => [p.label, p.done, !!p.now]), [["คุยครูนาเดีย", true, false], ["เลือกอาชีพ", false, true]]);
  c.talked = false; s.job = "warrior"; assert.equal(c.open, false, "เปลี่ยนอาชีพแล้วไม่เห็น"); assert.equal(c.locked, false, "และไม่ถูกล็อก");
  c.talked = true; assert.equal(c.shown, false, "เลือกอาชีพแล้วกล่องหาย"); assert.equal(shown(), undefined);
});

test("G10.65 navigate goes to Nadia in town from any map; near her the button talks", () => {
  const { c, s, went, talked } = make();
  c.talked = false;
  assert.equal(c.guide?.label, "นำทาง");
  c.guide!.onPress();
  assert.deepEqual(went, [trainerPoint()]);
  const n = NPC_BY_ID.get(CLASS_TRAINER_ID)!;
  assert.deepEqual([trainerPoint().mapId, trainerPoint().x, trainerPoint().y], [n.mapId, n.x, n.y]);
  s.mapId = n.mapId; s.pos = { x: n.x, y: n.y + 80 };
  assert.equal(c.guide?.label, "คุย");
  assert.equal(c.line?.objective, "กด E คุยกับครูนาเดีย");
  c.press();
  assert.deepEqual(talked, [CLASS_TRAINER_ID]);
});
