// ของดรอปของสไลม์ไม่มีเหรียญ (เจ้าของสั่ง 13 ธ.ค.: เงินได้จากขายของที่ดรอป ร้านรับซื้อของทีม ข) · เจ้าของไฟล์: ลูกทีม ก
// เส้นทางผ่านห้องจริง (ฆ่าแล้วดูของบนพื้น) อยู่ใน field-combat.test.ts และ loot/coin-room.test.ts ของทีม ข
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MONSTER_TYPES, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { MEADOW_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { rollDrops } from "@upclass/shared/rules/combat.ts";
import { createRng } from "@upclass/shared/rules/random.ts";

test("สไลม์ไม่ดรอปเหรียญ: ตารางไม่มีแถวเหรียญ สุ่ม 20,000 ตัวไม่มีเหรียญเลย เยลลี่ยังตกตามโอกาสเดิม · ชนิดเหรียญยังอยู่ให้ร้านจ่าย", () => {
  for (const def of Object.values(MONSTER_TYPES)) {
    assert.equal(def.drops.some((d) => d.itemTypeId === ITEM.coin), false, `${def.typeId} ไม่มีแถวเหรียญ`);
  }
  // (G7.21 แชมป์ 15 ธ.ค. 2026 แก้ตั้งใจ) สไลม์ใช้ตาราง 7 แถวของ Codex (meadow-01.md) แทนเยลลี่แถวเดียว · แถวเยลลี่ยังเท่าเดิม
  assert.equal(SLIME_LEAF.drops, MEADOW_DROPS["leaf-slime"]);
  assert.deepEqual(SLIME_LEAF.drops[0], { itemTypeId: ITEM.slimeJelly, chance: 0.8, min: 1, max: 2, pool: "material" }, "แถวเยลลี่ไม่เปลี่ยน");
  const rng = createRng(13);
  let jelly = 0;
  let coins = 0;
  const N = 20_000;
  for (let i = 0; i < N; i++) {
    for (const d of rollDrops(SLIME_LEAF.drops, rng)) {
      if (d.itemTypeId === ITEM.coin) coins += d.qty;
      if (d.itemTypeId === ITEM.slimeJelly) jelly++;
    }
  }
  assert.equal(coins, 0);
  assert.ok(Math.abs(jelly / N - 0.8) < 0.02, `เยลลี่ตก ${((jelly / N) * 100).toFixed(1)}% (ตาราง 80%)`);
  assert.equal(ITEM_TYPES[ITEM.coin]?.maxStack, 999_999, "ชนิดเหรียญยังอยู่ในตารางของ");
});
