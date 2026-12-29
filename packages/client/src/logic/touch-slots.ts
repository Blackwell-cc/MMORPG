// (G2.21) ช่องลัด 1–8 เดิม → ปุ่มมือถือ: สกิล 4 ปุ่ม สลับชุดได้ และยา 2 ปุ่ม · ไม่มี DOM · เจ้าของไฟล์: แชมป์
// ช่องและของในช่องเป็นของแถบลัดเดิม (HotbarItems) ที่นี่แค่เลือกว่าปุ่มไหนแสดงช่องไหน
import { HOTBAR_KEYS } from "./hotbar-items.ts";
import type { DragSource } from "../ui/hotbar-drag.ts";

export interface TouchPage {
  /** ช่องของปุ่มสกิล 4 ปุ่ม (undefined = ปุ่มว่าง) */
  skills: (string | undefined)[];
  /** ช่องของปุ่มยา 2 ปุ่ม */
  potions: (string | undefined)[];
  /** จำนวนชุดสกิล */
  pages: number;
}

/**
 * (G2.27) แถบลัดสองหน้า: ปุ่มบนจอมีของทั้งสองหน้าต่อกัน · ของที่อยู่ทั้งสองหน้าขึ้นครั้งเดียว (ช่องหน้า 1)
 * ยา 2 ช่องแรกที่ผู้เล่นวางไว้ไปปุ่มยา · ช่องอื่นทุกช่องที่มีของ (สกิล และยาที่เกิน 2) เรียงชุดละ 4
 * ทุกช่องจึงกดถึงได้เสมอ
 */
export function touchPage(kindOf: (key: string) => "skill" | "item" | undefined, page: number, idOf: (key: string) => string | undefined = (key) => key): TouchPage {
  const seen = new Set<string>();
  const keys = HOTBAR_KEYS.filter((k) => {
    if (kindOf(k) === undefined) return false;
    const once = `${kindOf(k)}:${idOf(k)}`;
    return !seen.has(once) && !!seen.add(once);
  });
  const items = keys.filter((k) => kindOf(k) === "item");
  const potions = items.slice(0, 2);
  const rest = keys.filter((k) => !potions.includes(k)).sort((a, b) => Number(kindOf(a) === "item") - Number(kindOf(b) === "item"));
  const pages = Math.max(1, Math.ceil(rest.length / 4));
  const at = (((page % pages) + pages) % pages) * 4;
  return {
    skills: [0, 1, 2, 3].map((i) => rest[at + i]),
    potions: [potions[0], potions[1]],
    pages,
  };
}

export interface SlotTap {
  drop?: { source: DragSource; to: string | undefined };
  /** สิ่งที่ถืออยู่หลังแตะ */
  next: DragSource | undefined;
}

/** แตะช่อง key ตอนถือ held อยู่ · at = ของที่อยู่ในช่องนั้น */
export function slotTap(held: DragSource | undefined, key: string, at: DragSource | undefined): SlotTap {
  // ไม่ได้ถืออะไร: หยิบของในช่อง (ช่องว่าง = ไม่มีอะไรเกิดขึ้น)
  if (!held) return { next: at };
  const same = at !== undefined && ("skillId" in held ? "skillId" in at && at.skillId === held.skillId : "itemTypeId" in at && at.itemTypeId === held.itemTypeId);
  // ถือสิ่งเดียวกับที่อยู่ในช่องนี้ = เอาออก
  if (same) return { drop: { source: at, to: undefined }, next: undefined };
  return { drop: { source: held, to: key }, next: undefined };
}
