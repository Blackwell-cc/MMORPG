// (G7.3 แชมป์ 26 ธ.ค. 2026) AUTO ฟาร์มกี่นาทีกระเป๋าจึงถึงจุดหยุด 90% · น้ำหนักต่อการฆ่าคิดจากตารางดรอปจริง (dropOdds) ไม่สุ่ม
// ตัวต่อนาทีวัดจากห้องจริงด้วย tools/farm-fair-sim.mts 3 นาที --seed 1 (26 ธ.ค. 2026) · สมมติเก็บทุกชิ้น ยาไม่ลด จึงเป็นค่าต่ำสุด
//   node --import tsx tools/bag-weight-minutes.mts [--base 2100]
import { FOREST_TYPES, STAIRS_TYPES } from "../packages/shared/src/data/forest-monsters.ts";
import { ITEM } from "../packages/shared/src/data/items.ts";
import { MONSTER_TYPES } from "../packages/shared/src/data/slime.ts";
import { YOUNGLEAF_TYPES } from "../packages/shared/src/data/youngleaf.ts";
import { autoStopWeight, bagCapacity, bagWeight, itemWeight, BAG_WEIGHT } from "../packages/shared/src/rules/bag-weight.ts";
import { dropOdds } from "../packages/shared/src/rules/combat.ts";

const at = process.argv.indexOf("--base");
const base = at > 0 ? Number(process.argv[at + 1]) : BAG_WEIGHT.base;
const ROWS: [string, number, object, number, number][] = [
  // ชื่อ เลเวล มอนของแมพ STR รวม ตัวต่อนาที
  ["Novice Lv 5 ทุ่งใบอ่อน", 5, YOUNGLEAF_TYPES, 5, 52.3],
  ["Warrior Lv 10 ทุ่งใบอ่อน", 10, YOUNGLEAF_TYPES, 20, 56],
  ["Mage Lv 15 ป่าโพรงไม้", 15, FOREST_TYPES, 5, 55],
  ["Warrior Lv 20 บันไดป่า", 20, STAIRS_TYPES, 30, 48.3],
  ["Mage Lv 20 บันไดป่า", 20, STAIRS_TYPES, 5, 50],
  // (G7.157) ช่วงสูง: ตัวต่อนาทีเป็นค่าประมาณ ยังไม่ได้วัดจากห้องจริง
  ["Mage Lv 30", 30, MONSTER_TYPES, 5, 45],
  ["Warrior Lv 40", 40, MONSTER_TYPES, 50, 45],
  ["Mage Lv 47", 47, MONSTER_TYPES, 5, 45],
];
const potions = bagWeight([{ itemTypeId: ITEM.hpPotionS, qty: 20 }, { itemTypeId: ITEM.mpPotionS, qty: 120 }]);
console.log(`ฐาน ${base} WT · พกยา 20 + 20 + มานา 100 = ${potions} WT`);
for (const [name, level, types, str, perMin] of ROWS) {
  const near = (Object.values(types) as { level?: number; drops: never }[]).filter((d) => Math.abs((d.level ?? 0) - level) <= 2);
  const wt = near.reduce((sum, d) => sum + [...dropOdds(d.drops, d.level)].reduce((t, [id, p]) => t + p * itemWeight(id), 0), 0) / near.length;
  const cap = bagCapacity(str) - BAG_WEIGHT.base + base;
  console.log(`${name}: จุได้ ${cap} WT · ${wt.toFixed(2)} WT ต่อตัว · ${(wt * perMin).toFixed(0)} WT ต่อนาที · เต็ม 90% ใน ${((autoStopWeight(cap) - potions) / (wt * perMin)).toFixed(0)} นาที`);
}
