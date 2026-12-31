// (G3.7 แชมป์ 25 ธ.ค. 2026) EXP ที่เสียตอนกลับไปเกิดที่เมือง และข้อมูลของหยาดรุ่งอรุณ (G7.117)
import { test } from "node:test";
import assert from "node:assert/strict";
import { consumableOf } from "../../src/data/consumables.ts";
import { DEATH, deathExpLoss } from "../../src/data/death.ts";
import { itemOrigins } from "../../src/data/item-origins.ts";
import { ITEM, ITEM_TYPES } from "../../src/data/items.ts";
import { EXP_TO_NEXT, MAX_LEVEL, expToNextLevel } from "../../src/data/progression.ts";
import { SKILL_RESET } from "../../src/data/novice-skills.ts";
import { buyPriceOf, sellPriceAt } from "../../src/data/shop.ts";

test("Lv.1–30 ไม่เสีย EXP เลย ไม่ว่ามี EXP เท่าไร", () => {
  for (let level = 1; level <= 30; level++) for (const exp of [0, 1, 999_999]) assert.equal(deathExpLoss(level, exp, 1_000_000), 0, `Lv ${level}`);
  // ทุกเลเวลที่เล่นได้วันนี้ (ใช้ตารางจริง)
  for (let level = 1; level <= MAX_LEVEL; level++) assert.equal(deathExpLoss(level, expToNextLevel(level)), level >= 31 && level < MAX_LEVEL ? Math.floor(expToNextLevel(level) * 0.02) : 0, `Lv ${level}`);
  assert.equal(EXP_TO_NEXT.length, MAX_LEVEL - 1);
});

test("ตั้งแต่เลเวล 31 เสีย 2% ของ EXP ที่เลเวลนั้นต้องใช้ ปัดลง", () => {
  assert.equal(deathExpLoss(31, 80_000, 100_000), 2_000);
  assert.equal(deathExpLoss(50, 80_000, 100_000), 2_000);
  assert.equal(deathExpLoss(50, 80_000, 100_049), 2_000);
  assert.equal(deathExpLoss(99, 5_000, 200_000), 4_000);
});

test("ไม่ต่ำกว่าต้นเลเวล: เสียไม่เกิน EXP ที่มี จึงไม่ลดเลเวล", () => {
  assert.equal(deathExpLoss(50, 500, 100_000), 500);
  assert.equal(deathExpLoss(50, 0, 100_000), 0);
  for (const exp of [0, 1, 1_999, 2_000, 2_001, 99_999]) assert.ok(exp - deathExpLoss(50, exp, 100_000) >= 0, String(exp));
});

test("เลเวลสูงสุด (ไม่มี EXP ให้เก็บต่อ) ไม่เสีย", () => {
  assert.equal(deathExpLoss(MAX_LEVEL, 0), 0);
  assert.equal(deathExpLoss(60, 0, 0), 0);
  assert.equal(deathExpLoss(60, 10, 0), 0);
});

test("หยาดรุ่งอรุณ: มีชื่อ ซื้อที่พริม 100 ขายคืนครึ่งหนึ่ง และไม่ใช่ยาที่กดดื่มได้", () => {
  assert.equal(DEATH.item, "revive.dawn-drop");
  assert.equal(ITEM_TYPES[ITEM.dawnDrop]?.name, "หยาดรุ่งอรุณ");
  assert.equal(buyPriceOf("potion-seller", ITEM.dawnDrop), 100);
  assert.equal(sellPriceAt("potion-seller", ITEM.dawnDrop), 50);
  assert.equal(sellPriceAt("town-buyer", ITEM.dawnDrop), 50);
  assert.equal(consumableOf(ITEM.dawnDrop), undefined);
  assert.deepEqual(itemOrigins(ITEM.dawnDrop), [{ kind: "shop", npcId: "potion-seller" }]);
});

test("(G7.155) การ์ดคืนแต้มทั้งสองขายที่พริม ราคา 150,000 เหรียญ · (G10.84) แจกฟรีที่ Lv 30 จึงไม่มีร้านไหนรับซื้อ", () => {
  assert.ok(MAX_LEVEL > SKILL_RESET.freeUntilLevel);
  assert.equal(SKILL_RESET.ticket, ITEM.skillResetTicket);
  assert.equal(buyPriceOf("potion-seller", ITEM.skillResetTicket), 150_000);
  assert.equal(buyPriceOf("potion-seller", ITEM.statResetCard), 150_000);
  for (const shop of ["potion-seller", "town-buyer", "smith"]) for (const id of [ITEM.statResetCard, ITEM.skillResetTicket]) assert.equal(sellPriceAt(shop, id), undefined, `${shop} ${id}`);
  assert.deepEqual(itemOrigins(ITEM.statResetCard), [{ kind: "shop", npcId: "potion-seller" }]);
  assert.deepEqual(itemOrigins(ITEM.skillResetTicket), [{ kind: "shop", npcId: "potion-seller" }]);
});
