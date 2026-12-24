// (G7.117 แชมป์ 25 ธ.ค. 2026) หยาดรุ่งอรุณในกระเป๋า ร้าน ช่องลัด และ AUTO: อยู่แท็บยา/ของใช้ แต่ไม่ถูกดื่ม
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { pickItemIcon } from "../src/art/ui/item-art.ts";
import { AUTO_DEFAULT, huntSupplies } from "../src/logic/auto-hunt.ts";
import { potionKind, potionsOwned } from "../src/logic/auto-coins.ts";
import { itemFromLines, v88CategoryOf } from "../src/logic/bag-v88.ts";
import { canAssign } from "../src/logic/hotbar-items.ts";
import { itemLore } from "../src/logic/item-lore.ts";
import { hpPotionCount } from "../src/logic/potion-hint.ts";
import { categoryOf } from "../src/logic/shop-cart.ts";

const DROP = ITEM.dawnDrop;

test("อยู่แท็บยา/ของใช้ทั้งในกระเป๋าและในร้าน มีคำอธิบายและที่มา", () => {
  assert.equal(v88CategoryOf(DROP), "use");
  assert.equal(categoryOf(DROP), "use");
  assert.match(itemLore(DROP) ?? "", /ลุกขึ้นตรงนั้น/);
  assert.equal(itemFromLines(DROP).length, 1);
});

test("AUTO ไม่ใช้หยาดรุ่งอรุณ แม้ HP และ MP เหลือ 1 และไม่มียาอื่น · ไม่นับเป็นยา", () => {
  const bag = [{ stackId: "s1", itemTypeId: DROP, qty: 5 }];
  assert.deepEqual(huntSupplies({ ...AUTO_DEFAULT, hp: 90, mp: 90 }, { hp: 1, maxHp: 100 }, 1, 100, bag), {});
  assert.equal(potionKind(DROP), undefined);
  assert.deepEqual(potionsOwned(bag), { hp: 0, mp: 0 });
  assert.equal(hpPotionCount(bag), 0);
});

test("วางช่องลัดไม่ได้ (ไม่ใช่ของที่กดดื่ม)", () => {
  assert.equal(canAssign("3", DROP), false);
  assert.equal(canAssign("3", ITEM.hpPotionS), true);
});

test("ยังไม่มีภาพ: ใช้ป้าย unknown ของ V97 ไม่ใช่กรอบว่าง", () => {
  const icon = pickItemIcon(DROP, 64);
  assert.ok(icon.kind === "unknown" || icon.kind === "art", icon.kind);
});
