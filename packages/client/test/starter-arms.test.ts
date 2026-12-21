// (G7.105 แชมป์ 22 ธ.ค. 2026) ดาบเริ่มต้นและโล่เริ่มต้นในฝั่งไคลเอนต์
// ภาพตัวละคร: สองชิ้นนี้ตั้งบิตมือหลักและมือรอง จึงวาดถือดาบและโล่ (ภาพดาบโล่พื้นฐานของโครง) ไม่ใช่มือเปล่า
// ภาพถือแบบ starterSword.png / starterShield.png ของ Codex ยังไม่ผูกในโลก (ตัวโหลดภาพ Novice ข้ามสองไฟล์นี้) ดู G7.105
// ไอคอน: ยังไม่มีไฟล์ = ป้าย unknown ของ V97 ไม่ใช่ภาพเสีย
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { gearBonusOf } from "@upclass/shared/data/training.ts";
import { lookBits, hasMain, hasOff } from "../src/logic/warrior-look.ts";
import { EXTRA_ITEM_ICONS, ICONS_PENDING, pickItemIcon } from "../src/art/ui/item-art.ts";
import { TH } from "../src/logic/text-th.ts";

const SWORD = ITEM.starterSword, SHIELD = ITEM.starterShield;

test("G7.105 ข้อมูล: ชื่อไทย เลเวล 1 ช่องมือหลักและมือรอง ค่าพลัง 0 ไม่มีราคาขาย (ขายไม่ได้)", () => {
  assert.equal(ITEM_TYPES[SWORD]?.name, "ดาบเริ่มต้น");
  assert.equal(ITEM_TYPES[SHIELD]?.name, "โล่เริ่มต้น");
  assert.deepEqual([equipmentOf(SWORD)?.slot, equipmentOf(SWORD)?.hand, equipmentOf(SWORD)?.minLevel], ["right-hand", "sword", 1]);
  assert.deepEqual([equipmentOf(SHIELD)?.slot, equipmentOf(SHIELD)?.hand, equipmentOf(SHIELD)?.minLevel], ["left-hand", "shield", 1]);
  assert.equal(gearBonusOf(SWORD), undefined);
  assert.equal(gearBonusOf(SHIELD), undefined);
  assert.equal(sellPriceOf(SWORD), undefined);
  assert.equal(sellPriceOf(SHIELD), undefined);
});

test("G7.105 ภาพตัวละคร: สวมดาบและโล่เริ่มต้น = ถือดาบและโล่ · ไม่สวม = มือเปล่า", () => {
  const armed = lookBits({ "right-hand": SWORD, "left-hand": SHIELD });
  assert.ok(hasMain(armed));
  assert.ok(hasOff(armed));
  const bare = lookBits({});
  assert.ok(!hasMain(bare) && !hasOff(bare));
});

test("G7.105 ไอคอน: ยังไม่มีไฟล์ = ป้าย unknown ไม่ชี้ไปไฟล์ที่ไม่มี", () => {
  for (const id of [SWORD, SHIELD]) {
    assert.ok(ICONS_PENDING.includes(id));
    assert.equal(Object.hasOwn(EXTRA_ITEM_ICONS, id), false);
    assert.equal(pickItemIcon(id, 64).kind, "unknown");
    assert.equal(pickItemIcon(id, 40).kind, "unknown");
  }
});

test("G7.105 ข้อความเมื่อถอดอาวุธไม่ได้", () => {
  assert.match(TH.equip.reasons["weapon-required"]!, /อาวุธ/);
});
