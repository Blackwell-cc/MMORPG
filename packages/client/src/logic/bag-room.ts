// (G7.3 แชมป์ 26 ธ.ค. 2026 เจ้าของสั่ง) ความจุกระเป๋าของตัวเราเป็นน้ำหนัก (WT) ที่ทุกหน้าต่าง HUD และ AUTO ใช้ค่าเดียวกัน
// ตรรกะล้วน ไม่มี DOM · STR มาจาก S2C.growth ล่าสุด (รวมอุปกรณ์แล้ว) · เซิร์ฟเวอร์ตัดสินจริงด้วยสูตรเดียวกัน
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { autoStopWeight, bagCapacity, bagWeight, boostedCapacity } from "@upclass/shared/rules/bag-weight.ts";
import { formatCount } from "../art/hud/hud-math.ts";

type Line = { itemTypeId?: string | undefined; qty: number };

let limit = bagCapacity(NOVICE.base.str);

/** ความจุตอนนี้ (WT) */
let pack = false;
export function setPack(active:boolean) {const changed = active !== pack; pack=active;return changed}
/** (G11.118) บัฟปาร์ตี้ครบ 4 คน (เปอร์เซ็นต์) */
let partyPct = 0;
export function setPartyCarry(pct:number) {const changed = pct !== partyPct; partyPct=pct;return changed}
export const currentCapacity = (str:number) => boostedCapacity(bagCapacity(str), pack, partyPct);
export const bagLimit = (): number => boostedCapacity(limit, pack, partyPct);

/** STR รวมใหม่จากเซิร์ฟเวอร์ · true = ความจุเปลี่ยน ต้องวาดกระเป๋าใหม่ */
export function setBagStrength(str: number): boolean {
  const next = bagCapacity(str);
  if (next === limit) return false;
  limit = next;
  return true;
}

/** น้ำหนักรวมของที่ถืออยู่ */
export const bagLoad = (lines: Iterable<Line>): number =>
  bagWeight([...lines].map((l) => ({ itemTypeId: l.itemTypeId ?? "", qty: l.qty })));

/** "560 / 5,250 WT" */
export const loadText = (used: number, max = bagLimit()): string => `${formatCount(used)} / ${formatCount(max)} WT`;

/** สีของน้ำหนัก: ปกติ · ถึงจุดที่ AUTO หยุดเก็บ (90%) · เกินความจุ */
export type LoadTone = "ok" | "near" | "over";
export const loadTone = (used: number, max = bagLimit()): LoadTone => (used >= max ? "over" : used >= autoStopWeight(max) ? "near" : "ok");
