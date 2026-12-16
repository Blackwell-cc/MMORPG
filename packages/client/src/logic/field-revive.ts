// (G3.6 แชมป์ 16 ธ.ค. 2026) หน้าฟื้นอัตโนมัติในทุ่งใบอ่อน แบบ C ผู้รักษา (เจ้าของเลือก 16 ธ.ค.) · coord/visual-handoff-field-revive.md
// คำนวณจากสถานะเซิร์ฟเวอร์เท่านั้น: ล้ม = downAt (เวลาเซิร์ฟเวอร์) ฟื้น = downAt + PLAYER.respawnMs (FieldRoom.onPlayerKilled ใช้ค่าเดียวกัน)
// ไม่มีข้อความเครือข่ายหรือสถานะใหม่ · หน้าจอไม่แก้ HP EXP ไอเทม หรือพิกัดเอง · ไม่มีคำสั่งฟื้นจากผู้เล่น
// หมดเวลาแต่เซิร์ฟเวอร์ยังไม่ส่งการฟื้น (downAt ยังไม่กลับเป็น 0) = "กำลังฟื้น…" จนเซิร์ฟเวอร์ยืนยัน
import { FIRST_MAP } from "@upclass/shared";
import { PLAYER } from "@upclass/shared/data/player.ts";

/** แมพที่แสดงหน้านี้: ทุ่งใบอ่อนเท่านั้น (ข้อความ "ไอเทมและ EXP ยังอยู่ครบ" ห้ามใช้กับดันเจี้ยนเสี่ยงสูง) */
export const FIELD_REVIVE_MAPS: ReadonlySet<string> = new Set([FIRST_MAP.id]);

export type ReviveView =
  | { show: false }
  /** นับถอยหลัง: seconds ปัดขึ้น · fraction = สัดส่วนเวลาที่เหลือ 1 → 0 (แถบสีเขียว) */
  | { show: true; phase: "counting"; seconds: number; fraction: number }
  /** หมดเวลาแล้ว รอเซิร์ฟเวอร์ยืนยันการฟื้น */
  | { show: true; phase: "reviving"; seconds: 0; fraction: 0 };

export interface ReviveInput {
  mapId: string;
  /** ผู้เล่นของจอนี้ (ไม่ใช่คนอื่น) · undefined = ยังไม่มีตัว */
  self: { hp: number; downAt: number; upAt: number } | undefined;
  /** นาฬิกาเซิร์ฟเวอร์ที่ประมาณได้ (ms) */
  serverNow: number;
  respawnMs?: number;
}

const HIDDEN: ReviveView = { show: false };

export function reviveView(input: ReviveInput): ReviveView {
  const p = input.self;
  if (!p || !FIELD_REVIVE_MAPS.has(input.mapId)) return HIDDEN;
  // ล้มตามสถานะเซิร์ฟเวอร์: downAt ใหม่กว่า upAt (กติกาเดียวกับ life-pose) · ฟื้นแล้วเซิร์ฟเวอร์ตั้ง downAt = 0
  if (!(p.downAt > 0) || p.downAt <= p.upAt) return HIDDEN;
  const total = input.respawnMs ?? PLAYER.respawnMs;
  const left = p.downAt + total - input.serverNow;
  if (!(left > 0) || !(total > 0)) return { show: true, phase: "reviving", seconds: 0, fraction: 0 };
  return { show: true, phase: "counting", seconds: Math.ceil(left / 1000), fraction: Math.min(1, left / total) };
}

/** ข้อความบนแผงแบบ C · seconds ปัดขึ้นจาก reviveView */
export const REVIVE_TEXT = {
  counting: (seconds: number) => ({ before: "จะฟื้นที่จุดเกิดใน", number: String(seconds), after: "วินาที" }),
  reviving: "กำลังฟื้น…",
  keep: "ไอเทมและ EXP ยังอยู่ครบค่ะ",
  /** ภาพผู้รักษาเดิม art/final/npc-lite-v81/portraits/healer.webp (sha256 4a0eb8fa… ตรง manifest) ที่ไคลเอนต์มีอยู่แล้ว */
  portrait: "/art/v81/npc/portraits/healer.webp",
} as const;
