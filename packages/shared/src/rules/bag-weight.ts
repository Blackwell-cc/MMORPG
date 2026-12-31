// (G7.3 แชมป์ 26 ธ.ค. 2026 เจ้าของสั่ง) กระเป๋านับน้ำหนักหน่วย WT แทนจำนวนช่อง · ฟังก์ชันล้วน เซิร์ฟเวอร์ตัดสิน หน้าต่างใช้ตัวเดียวกันแสดงผล
// WT เป็นจำนวนเต็ม ไม่แปลงเป็นกิโลกรัม (docs/design/05-plan.md หัวข้อ "กระเป๋านับน้ำหนัก") · นับเฉพาะของในกระเป๋า ไม่นับของที่สวมและเงิน
// แนวน้ำหนักของ Codex (previews/inventory/README.md): ของดรอป 1–3 · ยาและของใช้ 4–9 · เครื่องประดับ 2–3 · อุปกรณ์อื่น 20–270
// เกินความจุ: เก็บ ซื้อ และถอนจากคลังเพิ่มไม่ได้ · ของที่มีอยู่ไม่หาย รางวัลเควส ชุดอาชีพ และของแจกได้เสมอ
import { equipmentOf } from "../data/equipment.ts";
import { ITEM, ITEM_TYPES } from "../data/items.ts";

/**
 * ความจุ = ฐาน + 50 × STR รวมอุปกรณ์
 * ฐานของเดโม V37 คือ 2,100 · วัดจาก AUTO แล้วเต็มใน 30 นาทีไม่พอ จึงใช้ 5,000 (ตัวเลข: tools/bag-weight-minutes.mts)
 */
export const BAG_WEIGHT = { base: 5000, perStr: 50, autoStopShare: 0.9 } as const;

/** น้ำหนักที่แบกได้ (WT) · str = STR รวมที่ผู้เล่นเห็นในหน้าสเตตัส (รวมอุปกรณ์) */
export function bagCapacity(str: number): number {
  return BAG_WEIGHT.base + BAG_WEIGHT.perStr * (Number.isFinite(str) ? Math.max(0, Math.floor(str)) : 0);
}

/** AUTO หยุดเมื่อน้ำหนักถึงเท่านี้ (90%) */
export function autoStopWeight(capacity: number): number {
  return Math.ceil(capacity * BAG_WEIGHT.autoStopShare);
}

const FIXED: Readonly<Record<string, number>> = {
  [ITEM.coin]: 0, [ITEM.renameCard]: 0,
  [ITEM.hpPotionS]: 4, [ITEM.mpPotionS]: 4,
  [ITEM.hpPotionM]: 6, [ITEM.mpPotionM]: 6,
  [ITEM.hpPotionL]: 9, [ITEM.mpPotionL]: 9,
  [ITEM.skillResetTicket]: 4, [ITEM.statResetCard]: 4, [ITEM.dawnDrop]: 5,
  [ITEM.amberRing]: 2,
};

/** ของดรอปเนื้อหิน โลหะ หรือไม้แน่น 3 WT · ของแข็งขนาดเล็ก 2 WT · นอกนั้น (ใบ ขน กลีบ ไหม) 1 WT */
const DROP_3: ReadonlySet<string> = new Set([
  "hw-log-grub-treasure", "hw-slate-pangolin-material", "hw-slate-pangolin-treasure",
  "fs-gale-hawk-treasure", "fs-sunhorn-ram-material", "fs-sunhorn-ram-treasure", "fs-noon-core",
  "wt-cistern-toad-material", "wt-roof-mole-material", "wt-roof-mole-trade", "wt-roof-mole-collectible", "wt-roof-mole-treasure", "wt-bell",
  "cc-coal-pot-material", "cc-coal-pot-trade", "cc-coal-pot-collectible", "cc-gale-wheel-treasure", "cc-red-bluff-bison-material", "cc-red-bluff-bison-collectible", "cc-wagon",
  "wb-shale-gecko-material", "wb-mill-fist-material", "wb-mill-fist-collectible", "wb-mill-fist-treasure", "wb-mill",
  "ag-amber-cleft-material", "ag-amber-cleft-trade", "ag-amber-cleft-treasure", "ag-timber-sawyer-material", "ag-timber-sawyer-collectible", "ag-cinder-stag-material",
]);
const DROP_2: ReadonlySet<string> = new Set([
  ITEM.shellShard, ITEM.wavePebble, ITEM.copperButton, ITEM.campPin, ITEM.silverBadge, ITEM.goldAcorn, ITEM.rainbowShell,
  "hw-thorn-chestnut-treasure", "hw-longwing-hornet-treasure", "hw-bank-finskip-collectible", "hw-slate-pangolin-collectible", "hw-slate-pangolin-trade", "hw-maple-fang-material", "hw-maple-fang-treasure",
  "fs-ember-squirrel-treasure", "fs-sunhorn-ram-collectible", "fs-hidden-pear-treasure", "fs-wavefin-viper-treasure",
  "wt-hearth-boar-material", "wt-hearth-boar-treasure", "wt-pennant-bat-treasure",
  "cc-undertow-trade", "cc-undertow-treasure", "cc-coal-pot-treasure", "cc-gale-wheel-material", "cc-gale-wheel-trade", "cc-red-bluff-bison-treasure",
  "wb-shale-gecko-treasure", "wb-samara-scorpion-material", "wb-samara-scorpion-trade", "wb-samara-scorpion-treasure", "wb-wind-kite-treasure", "wb-dew-lynx-treasure", "wb-mill-fist-trade",
  "ag-amber-cleft-collectible", "ag-timber-sawyer-trade", "ag-timber-sawyer-treasure", "ag-birch-whistler-treasure", "ag-cinder-stag-trade", "ag-cinder-stag-treasure", "ag-heartroot-wraith-treasure", "ag-leaf",
]);

/** อุปกรณ์: ฐานตามขนาดของชนิด + ส่วนเพิ่มต่อเลเวลที่ต้องใช้ */
const GEAR: Readonly<Record<string, readonly [base: number, perLevel: number]>> = {
  "accessory-1": [3, 0],
  head: [20, 1], body: [50, 1], legs: [30, 1],
  sword: [40, 1], shield: [60, 2], staff: [35, 1], spellbook: [20, 1], bow: [30, 1], quiver: [15, 1], dagger: [20, 1], offDagger: [20, 1],
};

/** น้ำหนักต่อชิ้น · undefined = ไม่มีในรายการไอเทมของเกม */
export function itemWeightOf(itemTypeId: string): number | undefined {
  if (!Object.hasOwn(ITEM_TYPES, itemTypeId)) return undefined;
  if (Object.hasOwn(FIXED, itemTypeId)) return FIXED[itemTypeId];
  const def = equipmentOf(itemTypeId);
  if (def) {
    const row = GEAR[def.hand ?? def.slot];
    return row && row[0] + row[1] * def.minLevel;
  }
  return DROP_3.has(itemTypeId) ? 3 : DROP_2.has(itemTypeId) ? 2 : 1;
}

/** น้ำหนักต่อชิ้น · ชนิดที่ถูกถอนจากเกมแต่ยังอยู่ในเซฟเก่านับ 1 */
export function itemWeight(itemTypeId: string): number {
  return itemWeightOf(itemTypeId) ?? 1;
}

type Line = { readonly itemTypeId: string; readonly qty: number };

/** น้ำหนักรวมของในกระเป๋า */
export function bagWeight(lines: Iterable<Line>): number {
  let total = 0;
  for (const l of lines) total += itemWeight(l.itemTypeId) * l.qty;
  return total;
}

/** ใส่เพิ่มได้อีกกี่ชิ้นก่อนเกินความจุ (เกินอยู่แล้ว = 0) · ของไม่มีน้ำหนัก = ไม่จำกัด */
export function bagFitCount(used: number, capacity: number, itemTypeId: string): number {
  const each = itemWeight(itemTypeId);
  return each > 0 ? Math.max(0, Math.floor((capacity - used) / each)) : Number.MAX_SAFE_INTEGER;
}

/** รับการเปลี่ยนนี้ไหม: ไม่เกินความจุ หรือไม่หนักกว่าก่อนเปลี่ยน (ตัวที่เกินอยู่แล้วยังทำให้เบาลงได้) */
export function bagWeightOk(before: number, after: number, capacity: number): boolean {
  return after <= capacity || after <= before;
}
