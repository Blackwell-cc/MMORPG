import { SOUL_HUNTS } from "../../src/data/soul-gear.ts";
import { SUN_TYPES } from "../../src/data/sun-monsters.ts";
import {FURNACE_LOOT} from "../../src/data/furnace-gear.ts";
import {QUEEN_LOOT} from "../../src/data/queen.ts";
import {GUARDIAN_LOOT} from "../../src/data/guardian.ts";
import { BLADE_HUNTS,fieldDrops } from "../../src/rules/assassin-drops.ts";
import { MONSTER_TYPES as HUNT_TYPES } from "../../src/data/slime.ts";
import { OAK_LOOT } from "../../src/data/oakheart.ts";
import { POLLEN_TYPES } from "../../src/data/pollen-monsters.generated.ts";
import { CRYSTAL_TYPES } from "../../src/data/crystal-monsters.generated.ts";
import { AMBER_SPECIES } from "../../src/data/amber.generated.ts";
import { MILL_SPECIES } from "../../src/data/windmill.generated.ts";
import {CAMP_SPECIES} from "../../src/data/camp.generated.ts";
import {TOWER_SPECIES} from "../../src/data/tower.generated.ts";
import { FIELD_GEAR } from "../../src/data/field-catalog.ts";
import { STAIRS_SPECIES } from "../../src/data/stairs.generated.ts";
import {FOREST_SPECIES} from "../../src/data/forest-loot.generated.ts";
import { TRAINING } from "../../src/data/training.ts";
import { MEADOW_DROPS, PROPOSED_GEAR_DROPS } from "../../src/data/youngleaf.ts";
// ข้อมูลอุปกรณ์ + ร้านช่างตีเหล็ก (ขั้น B · 14 ธ.ค. 2026) · ตัวเลขทุกตัวเป็นค่าทดลอง ยังไม่อนุมัติ
import { test } from "node:test";
import assert from "node:assert/strict";
import { EQUIPMENT, EQUIPMENT_ITEM_IDS, equipmentOf, classHatRole } from "../../src/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "../../src/data/items.ts";
import { NPC_BY_ID } from "../../src/data/npcs.ts";
import { accessoryOf } from "../../src/data/accessories.ts";
import { ACCESSORY_DROP_GROUPS } from "../../src/data/accessories.generated.ts";
import { SELL_PRICES, SHOP_BUYS, SHOP_STOCK, buyPriceOf, sellPriceAt } from "../../src/data/shop.ts";

test("อุปกรณ์ 515 ชิ้น: ชนิดไอเทม ซ้อนไม่ได้ · ช่อง · เลเวลต่ำสุดตามลุค · สถานะทดลอง", () => {
  assert.equal(EQUIPMENT_ITEM_IDS.length, 515); // G6.223 +5 ผู้พิทักษ์ผนึกหยก · G6.105 +5 ผู้นำทางวิญญาณ · G7.193 +26 เครื่องประดับ · G7.14 +1 แหวนอำพัน · G6.103 G6.104 +50 ผู้พิทักษ์คราสและผู้ผนึกอัสนี · G6.143 +12 เขี้ยวเตาหลอม · G6.131 +9 ราชินีเคียวตะวัน · G6.104 +25 ผู้พิทักษ์ชายสน · G6.103 +25 ผู้เฝ้าระฆังสน · G6.48 +23 ผู้ชี้ทางวายุ · G5.107 +2 มีดคู่ G6.103 +11 ผู้พิทักษ์แกนผลึก

  const slotOf = { sword: "right-hand", shield: "left-hand", outfit: "body", pants: "legs", cap: "head" } as const;
  const levelOf = { traveler: 1, tracker: 5, "azure-wolf": 10, "moon-alpha": 15 } as const;
  for (const id of EQUIPMENT_ITEM_IDS) {
    assert.equal(ITEM_TYPES[id]?.maxStack, 1, id);
    const def = equipmentOf(id)!;
    assert.equal(def.status, "experimental", id);
    if(id===ITEM.noviceShirt||id===ITEM.novicePants){
      assert.equal(def.minLevel,1);assert.equal(def.slot,id===ITEM.noviceShirt?'body':'legs');
      assert.equal(buyPriceOf('smith',id),undefined);assert.equal(sellPriceAt('smith',id),undefined);
      continue;
    }
    // (G7.105) ดาบและโล่เริ่มต้นของ Novice: เลเวล 1 ร้านไม่ขาย ไม่รับซื้อ ไม่มีโบนัส
    if(id===ITEM.starterSword||id===ITEM.starterShield){
      assert.equal(def.minLevel,1);assert.equal(def.slot,id===ITEM.starterSword?'right-hand':'left-hand');
      assert.equal(buyPriceOf('smith',id),undefined);assert.equal(sellPriceAt('smith',id),undefined);
      continue;
    }
    if (id===ITEM.shadeDagger || id===ITEM.shadeOffhand) {
      assert.equal(def.minLevel,10);assert.equal(def.slot,id===ITEM.shadeDagger?"right-hand":"left-hand");
      assert.equal(buyPriceOf("smith",id),undefined);assert.equal(sellPriceAt("smith",id),undefined);
      continue;
    }
    if(classHatRole(id) && !FIELD_GEAR.some(i=>i.id===id)){assert.equal(def.slot,"head",id);assert.equal(def.minLevel,10,id);continue;}
    const forest=FIELD_GEAR.find(i=>i.id===id);
    if(forest){
      assert.equal(def.slot,forest.slot);
      assert.equal(def.minLevel,forest.level);
      assert.equal(def.hand??null,forest.kind);
      assert.equal(sellPriceAt("smith",id),SELL_PRICES[id]);

      continue;
    }
    if (id === ITEM.amberRing) { // G7.14
      assert.deepEqual([def.slot, def.minLevel, def.hand], ["accessory-1", 5, undefined]);
      continue;
    }
    const t = TRAINING.find(x => x.id === id);
    if (!t && (def.hand === "bow" || def.hand === "staff" || def.hand === "spellbook" || def.hand === "quiver")) {
      assert.equal(def.minLevel, 10, id);
      assert.equal(def.slot, def.hand === "spellbook" || def.hand === "quiver" ? "left-hand" : "right-hand");
      assert.equal(buyPriceOf("smith", id), undefined);
      assert.ok(sellPriceAt("smith", id)! > 0);
      continue;
    }
    if (t) {
      assert.equal(def.minLevel, t.level);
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
  assert.equal(Object.keys(EQUIPMENT).length, 515);

});

test("ช่างตีเหล็ก: NPC ร้านในเมือง · ขายเฉพาะ 6 ราคาตามที่ตั้ง · รับซื้อครึ่งราคาปัดลง · รับเฉพาะอุปกรณ์", () => {
  const npc = NPC_BY_ID.get("smith")!;
  assert.equal(npc.name, "บรอน · ช่างตีเหล็ก");
  assert.equal(npc.shop, true);
  assert.equal(npc.role, "talk");
  assert.deepEqual(SHOP_STOCK.smith, TRAINING.map(({ id, price }) => ({ itemTypeId: id, price })));
  // (G7.75 ทีม H) แหล่งดรอปของเดิมที่ Codex เสนอแยกไว้ใน PROPOSED_GEAR_DROPS ยังไม่เปิดจริง · นับรวมเพื่อตรวจว่ามีแหล่งรอครบ
  const live = new Set(Object.values(MEADOW_DROPS).flatMap(rows => rows.map(r => r.itemTypeId)));
  const proposed = Object.values(PROPOSED_GEAR_DROPS).flatMap(rows => rows.map(r => r.itemTypeId));
  for (const id of proposed) assert.equal(live.has(id), false, `${id} ยังเป็นข้อเสนอ ไม่อยู่ในตารางจริง`);
  const drops = new Set([...Object.values(SOUL_HUNTS),...SUN_TYPES.flatMap(m=>m.drops.map(d=>d.itemTypeId)),...FURNACE_LOOT.map(i=>i.id),...QUEEN_LOOT.map(i=>i.id),...GUARDIAN_LOOT.map(i=>i.id),...OAK_LOOT.map(i=>i.id),...live, ...proposed,...[...FOREST_SPECIES,...STAIRS_SPECIES,...TOWER_SPECIES,...CAMP_SPECIES,...MILL_SPECIES,...AMBER_SPECIES,...CRYSTAL_TYPES,...POLLEN_TYPES].flatMap(s=>s.drops.map(d=>d.itemTypeId))]);
  for(const map of Object.keys(BLADE_HUNTS))for(const m of Object.values(HUNT_TYPES)){
    for(const d of fieldDrops(map,m))drops.add(d.itemTypeId);
  }
  // (G7.193) เครื่องประดับ 16 ชิ้นมีมอนท้องถิ่นแล้ว อีก 10 ชิ้นรอมอนประจำแมพ
  for(const {mapId,typeIds} of ACCESSORY_DROP_GROUPS)for(const t of typeIds)for(const d of fieldDrops(mapId,HUNT_TYPES[t]!))drops.add(d.itemTypeId);
  for (const id of EQUIPMENT_ITEM_IDS) {
    const training = TRAINING.some(t => t.id === id);
    const starter=id.startsWith("sb-gear-requiem-")||id===ITEM.shadeDagger||id===ITEM.shadeOffhand||id===ITEM.noviceShirt||id===ITEM.novicePants||id===ITEM.starterSword||id===ITEM.starterShield;
    // (G6.104) เจ้าของให้เนินเหมยชายสนดรอปเฉพาะ Warrior: ชุด Lv.45 ของสายอื่นสวมได้แต่ยังไม่มีแหล่งดรอป
    const parked=/^pr-(mage|archer|assassin|cleric)-|^tp-stormseal-(warrior|mage|cleric)-/.test(id);
    const waiting=accessoryOf(id)?.stage==="future-map";
    assert.equal(drops.has(id), !training&&!starter&&!parked&&!waiting, id);
    assert.equal(buyPriceOf("smith", id) !== undefined, training, id);
  }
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
