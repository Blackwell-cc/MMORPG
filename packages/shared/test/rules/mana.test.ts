// กติกามานา (rules/mana.ts) · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. 2026 ขั้น 2)
import { test } from "node:test";
import assert from "node:assert/strict";
import { GROWTH, SKILL_BY_ID } from "../../src/data/growth.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "../../src/data/warrior.ts";
import { canPayMp, huntRefund, mpAfterRespawn, regenMp, skillMpCost } from "../../src/rules/mana.ts";

test("ค่ามานาของสกิลมาจากตาราง growth: ดาบกวาด 8 (ตัวอย่าง Codex) · ตีปกติและรหัสที่ไม่รู้จักไม่ใช้มานา", () => {
  assert.equal(skillMpCost(WARRIOR_SKILL1.moveId), SKILL_BY_ID.get(WARRIOR_SKILL1.moveId)!.mpCost);
  assert.equal(skillMpCost("warrior.skill1"), 8);
  for (const m of WARRIOR_BASIC_COMBO) assert.equal(skillMpCost(m.moveId), 0, m.moveId);
  assert.equal(skillMpCost("fireball"), 0);
  assert.equal(skillMpCost("warrior.steadfast"), 0, "สกิลติดตัว 0");
  assert.equal(canPayMp(8, "warrior.skill1"), true, "พอดีใช้ได้");
  assert.equal(canPayMp(7, "warrior.skill1"), false);
  assert.equal(canPayMp(0, "warrior.basic"), true, "ตีปกติใช้ได้แม้มานา 0");
});

test("มานาฟื้นตามเวลา: เศษยกไปรอบหน้า ไม่เกินสูงสุด เต็มแล้วไม่สะสมเศษ · ปิดได้ด้วย null", () => {
  // 2 ต่อวินาที รอบละ 50 ms = 0.1 · 10 รอบต้องได้ 1 พอดี (กันเศษทศนิยม 0.999…)
  let mp = 100;
  let carry = 0;
  const seen: number[] = [];
  for (let i = 0; i < 20; i++) {
    ({ mp, carry } = regenMp(mp, 120, carry, 50, 2));
    seen.push(mp);
  }
  assert.equal(seen[8], 100, "450 ms ยังไม่ถึง 1");
  assert.equal(seen[9], 101, "500 ms ได้ 1");
  assert.equal(seen[19], 102, "1 วินาทีได้ 2");
  assert.deepEqual(regenMp(119, 120, 0.9, 1000, 2), { mp: 120, carry: 0 }, "ไม่เกินสูงสุด และเต็มแล้วล้างเศษ");
  assert.deepEqual(regenMp(120, 120, 0.5, 50, 2), { mp: 120, carry: 0 });
  assert.deepEqual(regenMp(50, 120, 0.3, 1000, null), { mp: 50, carry: 0.3 }, "null = ไม่ฟื้น");
  assert.deepEqual(regenMp(50, 120, 0.3, -5, 2), { mp: 50, carry: 0.3 }, "เวลาติดลบไม่ทำอะไร");
  assert.equal(GROWTH.mp.regenPerSecond, 2, "ค่าชั่วคราวของทีม ก (รอเจ้าของ)");
});

test("ฟื้นหลังล้ม: ตารางตอนนี้ = เต็มเหมือน HP · คืนมานาสกิลนักล่าปิดอยู่", () => {
  assert.equal(GROWTH.mp.refillOnRespawn, true);
  assert.equal(mpAfterRespawn(10, 120), 120);
  assert.equal(GROWTH.mp.huntRefund.enabled, false, "เจ้าของยังไม่เปิด");
  assert.equal(huntRefund({ "warrior.hunt": 5 }), 0, "ปิดอยู่ = 0 แม้มีสกิล");
});

test("เปิดตาราง: ล้มแล้วมานาเท่าเดิม · สกิลนักล่าระดับ 1 คืน 2 แล้ว +1 ต่อระดับ (ตัวอย่าง Codex rules.mjs:15)", () => {
  const mp = GROWTH.mp as { refillOnRespawn: boolean; huntRefund: { enabled: boolean } };
  const before = { refill: mp.refillOnRespawn, hunt: mp.huntRefund.enabled };
  try {
    mp.refillOnRespawn = false;
    mp.huntRefund.enabled = true;
    assert.equal(mpAfterRespawn(10, 120), 10);
    assert.equal(mpAfterRespawn(150, 120), 120, "ไม่เกินสูงสุด");
    assert.equal(huntRefund({}), 0, "ยังไม่มีสกิล");
    assert.equal(huntRefund({ "warrior.hunt": 1 }), 2);
    assert.equal(huntRefund({ "warrior.hunt": 4 }), 5);
  } finally {
    mp.refillOnRespawn = before.refill;
    mp.huntRefund.enabled = before.hunt;
  }
});
