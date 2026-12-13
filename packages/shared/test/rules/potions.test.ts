// ตารางยา (ที่เดียว) ต่อเข้าตารางของ ราคารับซื้อ และสินค้าร้านถูกต้อง · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 ขั้น 3)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM, ITEM_TYPES } from "../../src/data/items.ts";
import { NPC_BY_ID } from "../../src/data/npcs.ts";
import { POTION, POTION_NUMBERS_STATUS, POTION_SHOP_NPC_ID, POTIONS, potionOf } from "../../src/data/potions.ts";
import { advertisedStockOf, SELL_PRICES, SHOP_STOCK, SHOW_STOCK_IN_SHOP, sellPriceOf, shopStockOf } from "../../src/data/shop.ts";
import { TOWN_MAP_ID } from "../../src/data/world.ts";

const ART = fileURLToPath(new URL("../../../../art/final/items-v93/", import.meta.url));
const IDS = [POTION.hpM, POTION.hpL, POTION.mpM, POTION.mpL];

test("ยา 4 ชนิดใช้รหัสจริงและภาพ V93 ที่ผ่านแล้ว (hp-m hp-l mp-m mp-l)", () => {
  assert.deepEqual(IDS, ["potion.hp-m", "potion.hp-l", "potion.mp-m", "potion.mp-l"]);
  assert.deepEqual(Object.keys(POTIONS), IDS);
  assert.deepEqual([ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionM, ITEM.mpPotionL], IDS);
  const manifest = JSON.parse(readFileSync(ART + "manifest.json", "utf8")) as { items: { id: string; status: string; file: string }[] };
  for (const id of IDS) {
    const p = potionOf(id)!;
    assert.equal(p.itemTypeId, id);
    const art = manifest.items.find((i) => i.id === p.art);
    assert.ok(art, `${id}: มีภาพ ${p.art} ใน manifest`);
    assert.equal(art.status, "approved", `${id}: ภาพผ่านแล้ว`);
    assert.ok(existsSync(ART + art.file), `${id}: ไฟล์ภาพ ${art.file}`);
    assert.equal(p.art, id.slice("potion.".length));
  }
  assert.equal(potionOf(ITEM.slimeJelly), undefined);
  assert.equal(potionOf("constructor"), undefined, "ไม่หลงไปอ่าน prototype");
  assert.equal(POTION_NUMBERS_STATUS, "provisional");
});

test("ตัวเลขยามาจากตารางเดียว: ชื่อและซ้อนในตารางของ · ราคารับซื้อ · สินค้าร้านรับซื้อในเมือง", () => {
  for (const id of IDS) {
    const p = POTIONS[id]!;
    assert.deepEqual(ITEM_TYPES[id], { itemTypeId: id, name: p.name, maxStack: p.maxStack });
    assert.equal(sellPriceOf(id), p.sellPrice ?? undefined);
    assert.ok(Number.isSafeInteger(p.amount) && p.amount > 0);
    assert.ok(Number.isSafeInteger(p.cooldownMs) && p.cooldownMs > 0);
    assert.ok(Number.isSafeInteger(p.buyPrice) && p.buyPrice > 0);
    assert.ok(p.sellPrice === null || p.sellPrice < p.buyPrice, `${id}: ขายคืนได้น้อยกว่าราคาซื้อ (ซื้อแล้วขายไม่กำไร)`);
    assert.equal(p.cooldownGroup, p.restores, "HP กับ MP คนละกลุ่มคูลดาวน์");
  }
  assert.equal(SELL_PRICES[ITEM.slimeJelly], 2, "ราคาเยลลี่เดิมไม่เปลี่ยน");
  assert.ok(ITEM_TYPES[ITEM.coin] && ITEM_TYPES[ITEM.slimeJelly], "ของเดิมยังอยู่");

  const shop = NPC_BY_ID.get(POTION_SHOP_NPC_ID)!;
  assert.equal(shop.mapId, TOWN_MAP_ID);
  assert.equal(shop.shop, true, "ร้านที่ขายยาคือร้านที่คุยแล้วเปิดร้านได้");
  assert.deepEqual(shopStockOf(POTION_SHOP_NPC_ID), IDS.map((id) => ({ itemTypeId: id, price: POTIONS[id]!.buyPrice })));
  assert.deepEqual(Object.keys(SHOP_STOCK), [POTION_SHOP_NPC_ID], "ร้านอื่นยังไม่มีสินค้า");
  assert.deepEqual(shopStockOf("guild-clerk"), []);
  const copy = shopStockOf(POTION_SHOP_NPC_ID);
  copy[0]!.price = 0;
  assert.equal(shopStockOf(POTION_SHOP_NPC_ID)[0]!.price, POTIONS[POTION.hpM]!.buyPrice, "ได้สำเนา แก้แล้วตารางไม่เปลี่ยน");
});

test("หน้าต่างร้านเห็นสินค้าเมื่อเปิด SHOW_STOCK_IN_SHOP เท่านั้น (ปิดไว้จนทีม ค ต่อปุ่มซื้อ)", () => {
  assert.equal(SHOW_STOCK_IN_SHOP, false);
  assert.deepEqual(advertisedStockOf(POTION_SHOP_NPC_ID), []);
  assert.deepEqual(advertisedStockOf(POTION_SHOP_NPC_ID, true), shopStockOf(POTION_SHOP_NPC_ID));
});
