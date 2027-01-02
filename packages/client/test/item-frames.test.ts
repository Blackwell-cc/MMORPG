// (G14.14 G7.202) กรอบไอเทมแบบเดียวกันทุกที่: ของสวมใส่ทุกชิ้นมีขีดระดับและเลเวล ของอื่นไม่มีกรอบ
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { EQUIPMENT, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { meadowLevel, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { itemCardData } from "../src/logic/item-card.ts";
import { LootLog } from "../src/logic/loot-feed.ts";
import { gearMark } from "../src/ui/gear-quality.ts";

const src = (f: string) => fs.readFileSync(new URL(`../src/ui/${f}`, import.meta.url), "utf8");

test("แหวนอำพันที่ไม่มีระดับบันทึกไว้ = ธรรมดา เลเวลของแหวนเอง", () => {
  const mark = gearMark({ itemTypeId: ITEM.amberRing });
  assert.equal(mark?.grade, "common");
  assert.equal(mark?.level, equipmentOf(ITEM.amberRing)!.minLevel);
  assert.deepEqual(mark?.options, []);
});

test("ของสวมใส่ทุกชิ้นในทะเบียนได้กรอบธรรมดาและเลเวลเป็นจำนวนเต็ม · แฟชั่นไม่มีกรอบ", () => {
  let wearable = 0;
  for (const id of Object.keys(EQUIPMENT)) {
    const mark = gearMark({ itemTypeId: id });
    if (equipmentOf(id)!.slot.startsWith("fashion-")) { assert.equal(mark, undefined, id); continue; }
    wearable++;
    assert.equal(mark?.grade, "common", id);
    assert.ok(Number.isInteger(mark!.level) && mark!.level >= 1, `${id} Lv.${mark!.level}`);
  }
  assert.ok(wearable > 400, String(wearable));
});

test("วัตถุดิบ ยา การ์ด และช่องว่างไม่มีกรอบ", () => {
  let other = 0;
  for (const id of Object.keys(ITEM_TYPES)) if (!equipmentOf(id)) { other++; assert.equal(gearMark({ itemTypeId: id }), undefined, id); }
  assert.ok(other > 20, String(other));
  assert.equal(gearMark(undefined), undefined);
  assert.equal(gearMark({}), undefined);
});

test("ชิ้นที่มีระดับใช้ระดับ ออปชัน และเลเวลของชิ้นนั้น · กล่องรายละเอียดส่งระดับต่อ", () => {
  const id = ITEM.amberRing;
  for (const grade of ["common", "uncommon", "rare", "epic", "legendary"] as const) {
    const quality = { instanceId: "t", grade, options: [] } as unknown as Quality;
    assert.deepEqual(gearMark({ itemTypeId: id, quality }), { grade, level: meadowLevel(id), options: quality.options });
    assert.equal(itemCardData({ itemTypeId: id, name: id, quality }, { equipped: [] }).quality, quality);
  }
});

test("แถวเก็บของจำเกรดของชิ้นไว้ทำสีกรอบ", () => {
  const log = new LootLog();
  assert.equal(log.add({ itemTypeId: ITEM.amberRing, name: "x", qty: 1, grade: "rare" }, 0).grade, "rare");
  assert.equal(log.add({ itemTypeId: ITEM.amberRing, name: "x", qty: 1 }, 0).grade, undefined);
});

test("ทุกหน้าต่างที่วาดของสวมใส่เรียก paintQuality ตัวเดียวกัน", () => {
  for (const f of ["bag-v88", "shop-d2", "storage-window", "discard-box", "market-window", "mailbox-window", "trade-window", "bron-forge",
    "item-hover", "item-compare-view", "touch-shop-bar", "settings-codes", "loot-feed"])
    assert.match(src(`${f}.ts`), /import \{[^}]*paintQuality[^}]*\} from "\.\/gear-quality\.ts"[\s\S]*paintQuality\(/, f);
});

test("Opal Rose follows registered fashion IDs, even when callers supply a grade",async()=>{
  const { FASHION_ITEMS }=await import("@upclass/shared/fashion.ts");
  const quality={grade:"epic" as const,options:[]};
  for(const item of FASHION_ITEMS){
    assert.equal(gearMark({itemTypeId:item.id,quality}),undefined,item.id);
  }
  assert.equal(gearMark({itemTypeId:"hat.training-cap",quality})?.grade,"epic");
});
