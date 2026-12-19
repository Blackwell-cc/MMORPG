// ข้อมูลอุปกรณ์ + ร้านช่างตีเหล็ก (ขั้น B · 14 ธ.ค. 2026) · ตัวเลขทุกตัวเป็นค่าทดลอง ยังไม่อนุมัติ
import { test } from "node:test";
import assert from "node:assert/strict";
import { EQUIPMENT, EQUIPMENT_ITEM_IDS, equipmentOf } from "../../src/data/equipment.ts";
import { ITEM_TYPES } from "../../src/data/items.ts";
import { NPC_BY_ID } from "../../src/data/npcs.ts";
import { SELL_PRICES, SHOP_BUYS, SHOP_STOCK, buyPriceOf, sellPriceAt } from "../../src/data/shop.ts";

test("อุปกรณ์ 20 ชิ้น: ชนิดไอเทม ซ้อนไม่ได้ · ช่อง · เลเวลต่ำสุดตามลุค · สถานะทดลอง", () => {
  assert.equal(EQUIPMENT_ITEM_IDS.length, 20);
  const slotOf = { sword: "right-hand", shield: "left-hand", outfit: "body", pants: "legs", cap: "head" } as const;
  const levelOf = { traveler: 1, tracker: 5, "azure-wolf": 10, "moon-alpha": 15 } as const;
  for (const id of EQUIPMENT_ITEM_IDS) {
    assert.equal(ITEM_TYPES[id]?.maxStack, 1, id);
    const def = equipmentOf(id)!;
    assert.equal(def.status, "experimental", id);
    if (def.hand === "bow" || def.hand === "staff" || def.hand === "spellbook") {
      assert.equal(def.minLevel, 10, id);
      assert.equal(def.slot, def.hand === "staff" ? "right-hand" : "left-hand");
      assert.equal(buyPriceOf("smith", id), undefined);
      assert.ok(sellPriceAt("smith", id)! > 0);
      continue;
    }
    const [, name] = id.split(".") as [string, string];
    const kind = name.slice(name.lastIndexOf("-") + 1) as keyof typeof slotOf;
    assert.equal(def.slot, slotOf[kind], id);
    const look = name.slice(0, name.lastIndexOf("-")) as keyof typeof levelOf;
    assert.equal(def.minLevel, kind === "cap" ? 1 : levelOf[look], id);
  }
  assert.equal(equipmentOf("mat.slime-jelly"), undefined);
  assert.equal(equipmentOf("toString"), undefined);
  assert.equal(Object.keys(EQUIPMENT).length, 20);
});

test("ช่างตีเหล็ก: NPC ร้านในเมือง · ขายครบ 17 ราคาตามที่ตั้ง · รับซื้อครึ่งราคาปัดลง · รับเฉพาะอุปกรณ์", () => {
  const npc = NPC_BY_ID.get("smith")!;
  assert.equal(npc.name, "บรอน · ช่างตีเหล็ก");
  assert.equal(npc.shop, true);
  assert.equal(npc.role, "talk");
  const price = (look: string) => ["sword", "shield", "outfit", "pants"].map((k) => buyPriceOf("smith", `${{ sword: "weapon", shield: "offhand", outfit: "top", pants: "bottom" }[k]}.${look}-${k}`));
  assert.deepEqual(price("traveler"), [60, 50, 55, 40]);
  assert.deepEqual(price("tracker"), [150, 125, 140, 100]);
  assert.deepEqual(price("azure-wolf"), [350, 300, 330, 240]);
  assert.deepEqual(price("moon-alpha"), [800, 680, 750, 550]);
  assert.equal(buyPriceOf("smith", "hat.leather-cap"), 35);
  assert.deepEqual(SHOP_STOCK.smith!.map((s) => s.itemTypeId), EQUIPMENT_ITEM_IDS.filter(id => !["weapon.acorn-bow","weapon.leaf-staff","offhand.puffcap-book"].includes(id)));
  for (const s of SHOP_STOCK.smith!) {
    assert.equal(SELL_PRICES[s.itemTypeId], Math.floor(s.price / 2), s.itemTypeId);
    assert.equal(sellPriceAt("smith", s.itemTypeId), Math.floor(s.price / 2));
    assert.equal(sellPriceAt("town-buyer", s.itemTypeId), Math.floor(s.price / 2), "ร้านรับซื้อรับทุกอย่างที่มีราคา");
    assert.equal(sellPriceAt("potion-seller", s.itemTypeId), undefined);
  }
  assert.equal(SELL_PRICES["hat.leather-cap"], 17);
  assert.equal(sellPriceAt("smith", "mat.slime-jelly"), undefined, "ช่างตีเหล็กไม่รับเยลลี่");
  assert.equal(sellPriceAt("smith", "potion.hp-s"), undefined);
  assert.deepEqual(SHOP_BUYS.smith, EQUIPMENT_ITEM_IDS);
});
