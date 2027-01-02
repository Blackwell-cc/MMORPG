// (G7.3 แชมป์ 26 ธ.ค. 2026 เจ้าของสั่ง) กระเป๋านับน้ำหนักหน่วย WT แทนจำนวนช่อง · ฟังก์ชันล้วน เซิร์ฟเวอร์ตัดสิน หน้าต่างใช้ตัวเดียวกันแสดงผล
// WT เป็นจำนวนเต็ม ไม่แปลงเป็นกิโลกรัม (docs/design/05-plan.md หัวข้อ "กระเป๋านับน้ำหนัก") · นับเฉพาะของในกระเป๋า ไม่นับของที่สวมและเงิน
// (G7.157 เจ้าของสั่ง 31 ธ.ค. 2026) ของดรอปหนักตามเนื้อและขนาดมอน (material-weight.ts) · ยาขวดเล็ก 2 กลาง 4 ใหญ่ 6 หยาดรุ่งอรุณ 8 · การ์ดและคัมภีร์ 1 · อุปกรณ์ตามขนาดชนิด
// เกินความจุ: เก็บ ซื้อ และถอนจากคลังเพิ่มไม่ได้ · ของที่มีอยู่ไม่หาย รางวัลเควส ชุดอาชีพ และของแจกได้เสมอ
import { withPack } from "../boosts.ts";
import { equipmentOf } from "../data/equipment.ts";
import { ITEM, ITEM_TYPES } from "../data/items.ts";
import { MONSTER_TYPES } from "../data/slime.ts";
import { materialWeight } from "./material-weight.ts";

/**
 * ความจุ = ฐาน + 50 × STR รวมอุปกรณ์
 * ฐานของเดโม V37 คือ 2,100 · วัดจาก AUTO แล้วเต็มใน 30 นาทีไม่พอ จึงใช้ 5,000 (ตัวเลข: tools/bag-weight-minutes.mts)
 */
export const BAG_WEIGHT = { base: 5000, perStr: 50, autoStopShare: 0.9 } as const;

/** น้ำหนักที่แบกได้ (WT) · str = STR รวมที่ผู้เล่นเห็นในหน้าสเตตัส (รวมอุปกรณ์) */
export function bagCapacity(str: number): number {
  return BAG_WEIGHT.base + BAG_WEIGHT.perStr * (Number.isFinite(str) ? Math.max(0, Math.floor(str)) : 0);
}

/**
 * (G11.118) ความจุหลังรวมบัฟ: เป้ขนนก (Codex boosts.ts) แล้วบวกบัฟปาร์ตี้เป็นเปอร์เซ็นต์ของความจุเดิม
 * เซิร์ฟเวอร์และหน้าจอใช้ฟังก์ชันเดียวกัน ตัวเลขจึงตรงกันเสมอ
 */
export function boostedCapacity(capacity: number, pack: boolean, partyPct = 0): number {
  return (pack ? withPack(capacity) : capacity) + Math.floor((capacity * partyPct) / 100);
}

/** AUTO หยุดเมื่อน้ำหนักถึงเท่านี้ (90%) */
export function autoStopWeight(capacity: number): number {
  return Math.ceil(capacity * BAG_WEIGHT.autoStopShare);
}

const FIXED: Readonly<Record<string, number>> = {
  [ITEM.coin]: 0, [ITEM.renameCard]: 0,
  [ITEM.hpPotionS]: 2, [ITEM.mpPotionS]: 2,
  [ITEM.hpPotionM]: 4, [ITEM.mpPotionM]: 4,
  [ITEM.hpPotionL]: 6, [ITEM.mpPotionL]: 6,
  [ITEM.dawnDrop]: 8,
  [ITEM.amberRing]: 2,
};

/** น้ำหนักวัตถุดิบที่คิดแล้ว (คิดครั้งเดียวต่อชนิด) */
const materials = new Map<string, number>();
let sources: ReadonlyMap<string, number> | undefined;
/** เลเวลต่ำสุดของมอนที่ดรอปชิ้นนี้ (0 = ไม่มีมอนดรอป เช่น รางวัลบอส) · อ่านตอนใช้ครั้งแรก มอนใหม่ในทะเบียนนับเอง */
function sourceLevel(itemTypeId: string): number {
  if (!sources) {
    const low = new Map<string, number>();
    for (const m of Object.values(MONSTER_TYPES)) for (const d of m.drops) low.set(d.itemTypeId, Math.min(low.get(d.itemTypeId) ?? Infinity, m.level ?? 1));
    sources = low;
  }
  return sources.get(itemTypeId) ?? 0;
}

/** อุปกรณ์: ฐานตามขนาดของชนิด + ส่วนเพิ่มต่อเลเวลที่ต้องใช้ */
const GEAR: Readonly<Record<string, readonly [base: number, perLevel: number]>> = {
  "accessory-1": [3, 0],
  "fashion-head":[8,0], "fashion-body":[15,0], "fashion-cape":[8,0], "fashion-accessory":[1,0],
  head: [20, 1], body: [50, 1], legs: [30, 1],
  sword: [40, 1], shield: [60, 2], staff: [35, 1], spellbook: [20, 1], bow: [30, 1], quiver: [15, 1], dagger: [20, 1], offDagger: [20, 1], axe: [50, 1], offAxe: [35, 1],
  scythe: [35, 1], lantern: [20, 1], // (G7.214) Soul Binder: same as the staff and the book, the other magic pair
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
  if (itemTypeId.startsWith("use.") || itemTypeId.startsWith("ticket.")) return 1; // คัมภีร์และการ์ดทุกแบบ รวมใบติดตัว (G7.158)
  const known = materials.get(itemTypeId);
  if (known !== undefined) return known;
  const w = materialWeight(ITEM_TYPES[itemTypeId]!.name, sourceLevel(itemTypeId), itemTypeId);
  materials.set(itemTypeId, w);
  return w;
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
