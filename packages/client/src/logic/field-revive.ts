// (G3.6 แชมป์ 16 ธ.ค. 2026) หน้าฟื้นอัตโนมัติในทุ่งใบอ่อน แบบ C ผู้รักษา (เจ้าของเลือก 16 ธ.ค.) · coord/visual-handoff-field-revive.md
// คำนวณจากสถานะเซิร์ฟเวอร์เท่านั้น: ล้ม = downAt (เวลาเซิร์ฟเวอร์) ฟื้น = downAt + PLAYER.respawnMs (FieldRoom.onPlayerKilled ใช้ค่าเดียวกัน)
// ไม่มีข้อความเครือข่ายหรือสถานะใหม่ · หน้าจอไม่แก้ HP EXP ไอเทม หรือพิกัดเอง · ไม่มีคำสั่งฟื้นจากผู้เล่น
// (G3.8) เซิร์ฟเวอร์ที่ให้เลือกเอง (PlayerView.townAt) ใช้ logic/revive-choice.ts แทนหน้านับ 3 วินาทีนี้
// หมดเวลาแต่เซิร์ฟเวอร์ยังไม่ส่งการฟื้น (downAt ยังไม่กลับเป็น 0) = "กำลังฟื้น…" จนเซิร์ฟเวอร์ยืนยัน
import { FIRST_MAP, type ReviveMode } from "@upclass/shared";
import { PLAYER } from "@upclass/shared/data/player.ts";

/** แมพที่แสดงหน้านี้: ทุ่งใบอ่อนเท่านั้น (ข้อความ "ไอเทมและ EXP ยังอยู่ครบ" ห้ามใช้กับดันเจี้ยนเสี่ยงสูง) */
export const FIELD_REVIVE_MAPS: ReadonlySet<string> = new Set([FIRST_MAP.id]);

export type ReviveView =
  | { show: false }
  /** นับถอยหลัง: seconds ปัดขึ้น · fraction = สัดส่วนเวลาที่เหลือ 1 → 0 (แถบสีเขียว) */
  | { show: true; phase: "counting"; seconds: number; fraction: number }
  /** หมดเวลาแล้ว รอเซิร์ฟเวอร์ยืนยันการฟื้น */
  | { show: true; phase: "reviving"; seconds: 0; fraction: 0 }
  /** (G3.8) เลือกได้: owned = หยาดรุ่งอรุณที่มี · cost = บรรทัดบอกว่าเสียอะไร · sending = รอคำตอบของปุ่มนี้ · problem = เหตุที่ไม่สำเร็จ */
  | { show: true; phase: "choose"; seconds: number; fraction: number; owned: number; cost: string; sending?: ReviveMode; problem?: string }
  /** (G3.8) เซิร์ฟเวอร์รับแล้ว หรือครบเวลา: รอลุก หรือรอย้ายไปเมือง */
  | { show: true; phase: "leaving"; mode: ReviveMode };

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

/** ความสูงแผงที่ --t = 1 (ภาพผู้รักษา 158 + ขอบ) ใช้กันไม่ให้ทับแถบลัดด้านล่าง */
export const REVIVE_CARD_HEIGHT = 164;
const REVIVE_CARD_HALF = 240;
/** (G3.8) แผงที่มีปุ่ม: กว้างและสูงที่ --t = 1 (CSS ใน ui/field-revive-card.ts ใช้ค่าเดียวกัน) */
export const CHOICE_CARD = { w: 580, h: 262 } as const;
/** ระยะจากเท้าตัวละครถึงขอบบนแผงที่ --t = 1 (ภาพนิ่ง: ตัวกลางจอ 540 แผงเริ่ม 612) */
export const REVIVE_CARD_GAP = 64;
/** ขอบล่างแผงไม่เกินสัดส่วนนี้ของความสูงจอ (render.cjs ตรวจ 0.845 = เหนือแถบลัด) */
export const REVIVE_CARD_BOTTOM = 0.845;

/** ช่วงแนวนอนที่แผงมีปุ่มอยู่ได้ (พิกเซลจอ): ขวาของแชต ซ้ายของปุ่มเมนู */
export type CardLane = { readonly left: number; readonly right: number };

/** สเกลของแผงมีปุ่ม: เท่า HUD แต่ไม่กว้างกว่าช่อง (จอแคบกับ HUD 110%) */
export const choiceScale = (t: number, lane: CardLane): number => Math.min(t, (lane.right - lane.left) / CHOICE_CARD.w);

/** (G2.25) มือถือ: ตัวเราอยู่ต่ำกว่ากลางจอ แผงจึงอยู่เหนือตัวเรา เว้นจากเท้าเท่านี้ (พิกเซลจอ) */
export const REVIVE_ABOVE = 104;

/** ตำแหน่งขอบบนกลางของแผง (พิกเซลจอ) จากจุดเท้าตัวละครบนจอ · ไม่ล้นจอ ไม่ทับแถบลัด · lane = แผงมีปุ่ม ไม่ทับแชต */
export function reviveCardPlace(anchor: { x: number; y: number } | undefined, width: number, height: number, t: number, lane?: CardLane, above = false): { x: number; y: number } {
  const a = anchor ?? { x: width / 2, y: height / 2 };
  const half = (lane ? CHOICE_CARD.w / 2 : REVIVE_CARD_HALF) * t;
  const x = Math.max((lane?.left ?? 0) + half, Math.min((lane?.right ?? width) - half, a.x));
  const tall = (lane ? CHOICE_CARD.h : REVIVE_CARD_HEIGHT) * t;
  if (above) return { x: Math.round(x), y: Math.round(Math.max(8, a.y - REVIVE_ABOVE - tall)) };
  const maxTop = height * REVIVE_CARD_BOTTOM - tall;
  const y = Math.max(8, Math.min(maxTop, a.y + REVIVE_CARD_GAP * t));
  return { x: Math.round(x), y: Math.round(y) };
}
