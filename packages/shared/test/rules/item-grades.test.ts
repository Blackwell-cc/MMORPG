// (G7.45 แชมป์ 19 ธ.ค. 2026) เกรดชนิดไอเทม · ค่าเป็นข้อเสนอรอเจ้าของ (coord/item-grades-proposal.md)
// ถ้าเจ้าของเปลี่ยนเกรดรายชิ้น ให้แก้ items.ts ตารางข้อเสนอ และตาราง EXPECTED_BY_POOL / จำนวนด้านล่างพร้อมกัน
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONSUMABLES } from "../../src/data/consumables.ts";
import { EQUIPMENT_ITEM_IDS } from "../../src/data/equipment.ts";
import { ITEM, ITEM_GRADES, ITEM_TYPES, itemGrade, type ItemGrade } from "../../src/data/items.ts";
import { MEADOW_DROPS } from "../../src/data/youngleaf.ts";

/** หมวดดรอปของ Codex (DropChance.pool) → เกรดที่เสนอ */
const EXPECTED_BY_POOL: Readonly<Record<string, ItemGrade>> = {
  material: "common",
  herb: "common",
  trade: "common",
  collectible: "uncommon",
  treasure: "rare",
  mapRare: "epic",
  // อุปกรณ์: เกรดฐาน = ธรรมดา · เกรดจริงสุ่มรายชิ้นตาม G7.23 (G7.13)
  equipment: "common",
};

test("itemGrade: ทุกชนิดในเกมได้เกรดที่รู้จัก · ไม่มีเกรดหรือรหัสแปลก = ธรรมดา", () => {
  for (const id of Object.keys(ITEM_TYPES)) assert.ok(ITEM_GRADES.includes(itemGrade(id)), id);
  assert.equal(itemGrade("no.such-item"), "common");
  assert.equal(itemGrade(""), "common");
  assert.equal(itemGrade(ITEM.coin), "common");
  assert.equal(itemGrade(ITEM.slimeJelly), "common");
});

test("ของดรอปทุกแถวในตารางมอน: เกรดตรงกับหมวดดรอปของ Codex", () => {
  let rows = 0;
  for (const [monster, table] of Object.entries(MEADOW_DROPS)) {
    for (const row of table) {
      const want = EXPECTED_BY_POOL[row.pool ?? ""];
      assert.ok(want, `${monster} ${row.itemTypeId}: หมวด ${row.pool} ต้องมีในตารางข้อเสนอ`);
      assert.equal(itemGrade(row.itemTypeId), want, `${monster} ${row.itemTypeId} (${row.pool})`);
      rows++;
    }
  }
  assert.ok(rows >= 40, `ตรวจ ${rows} แถว`);
});

test("อุปกรณ์ทุกชิ้น ยา และเหรียญ เป็นธรรมดา (เกรดอุปกรณ์จริงสุ่มรายชิ้นภายหลัง)", () => {
  for (const id of EQUIPMENT_ITEM_IDS) assert.equal(itemGrade(id), id === ITEM.amberRing ? "epic" : "common", id); // G7.14 แหวนอำพันม่วงคงที่
  for (const id of Object.keys(CONSUMABLES)) assert.equal(itemGrade(id), "common", id);
});

test("จำนวนทะเบียนล่าสุด: เขียว 112 ฟ้า 69 ม่วง 1 ที่เหลือธรรมดา", () => {
  const count = new Map<ItemGrade, number>();
  for (const id of Object.keys(ITEM_TYPES)) count.set(itemGrade(id), (count.get(itemGrade(id)) ?? 0) + 1);
  assert.equal(count.get("uncommon"), 112); // G7.211 มงกุฎวิญญาณ 1 ชิ้น · G6.223 หุบเขาศิลาหยก 3 ชิ้น · G6.105 แอ่งเกลือเหมันต์ 2 ชิ้น · G6.105 สุสานเรือวิญญาณ 2 ชิ้น · G6.105 เหมืองเกลียวเหล็ก 3 ชิ้น · G6.103 G6.104 แอ่งจันทร์และอัสนีบาต 24 ชิ้น · G7.163 แฟชั่น 5 ชิ้น · G6.104 สมบัติเนินเหมยชายสน 6 ชิ้น · G6.103 หุบสนระฆังเก่า 6 ชิ้น · G6.47 ของสะสมทุ่งกระดิ่งเกสร 6 ชิ้น · G6.48 สมบัติเนินรวงลม 6 ชิ้น
  assert.equal(count.get("rare"), 69); // G6.223 แรร์ประจำหุบเขาศิลาหยก 1 · G6.105 แรร์ประจำแอ่งเกลือเหมันต์ 1 · G6.105 แรร์ประจำสุสานเรือวิญญาณ 1 · G6.105 แรร์ประจำเหมือง 1 · แรร์ประจำแอ่งจันทร์และอัสนีบาต 2 · G6.104 แรร์ประจำแมพ 1 · G6.103 แรร์ประจำแมพ 1 · G6.47 สมบัติ 6 และแรร์ประจำแมพ 1 · G6.48 แรร์ประจำแมพ 1
  assert.equal(count.get("epic"), 1);
  assert.equal(itemGrade(ITEM.amberRing), "epic");
  assert.equal(count.get("common"), Object.keys(ITEM_TYPES).length - 182);
});
