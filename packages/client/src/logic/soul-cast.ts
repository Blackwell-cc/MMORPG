// (G12.48 G15.89 แชมป์ 2 ม.ค. 2027) สกิล Soul Binder บนแถบกลางและใน AUTO
// เซิร์ฟเวอร์ตัดสินผลใน rooms/soul/combat.mjs · ระยะและเวลาใช้ตารางเดียวกัน (shared/data/soul-timing.mjs)
import { ranges, recoveryMs } from "@upclass/shared/data/soul-timing.mjs";
import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";

/** สกิลของ Soul Binder (soul.*) */
export const isSoulSkill = (id: string | undefined): id is string => id !== undefined && SOUL_SKILLS.has(id);

/** ท่าที่ไม่ต้องมีเป้า (ทหารกระดูก โล่กระดูก): AUTO ใช้เมื่อสู้อยู่ใกล้ตัว */
const SOUL_NEAR = 132;
export const soulReach = (id: string): number => ranges[id.slice(5)] ?? SOUL_NEAR;

/** ตัวละครขยับท่าอยู่นานเท่านี้ ระหว่างนั้นห้องไม่รับท่าอื่น (มิลลิวินาที) */
export const soulBusyMs = (id: string): number => recoveryMs(id.slice(5));
/** เผื่อเน็ตแกว่ง: ส่งหลังท่าเดิมจบเล็กน้อย ห้องจึงไม่ตอบว่ายังไม่จบท่า */
export const SOUL_MARGIN_MS = 40;

/** สถานะที่ห้องส่งมา (soul:state) เท่าที่ใช้ตัดสิน */
export interface SoulState {
  r: Readonly<Record<string, number>>;
  ready: Readonly<Record<string, number>>;
  souls: number;
  events: readonly { channel?: number; finished?: number; cancel?: boolean }[];
  units?: readonly { hp: number; until: number }[];
  ward?: { until: number } | null;
  edge?: { until: number } | null;
}

/** ถึงเวลาใช้ท่านี้ได้ ไม่ดูว่าวิญญาณพอไหม: เรียนแล้ว คูลดาวน์หมด และทหารหรือบัฟตัวเดิมไม่อยู่แล้ว */
export function soulOpen(id: string, s: SoulState, serverNow: number): boolean {
  const key = id.slice(5);
  return (s.r[key] ?? 0) > 0 && (s.ready[key] ?? 0) <= serverNow &&
    !(key === "keeper" && s.units?.some((u) => u.hp > 0 && u.until > serverNow)) &&
    !((key === "ward" || key === "edge") && (s[key]?.until ?? 0) > serverNow);
}

/** ร่ายท่านี้ได้ไหม: ถึงเวลา วิญญาณพอ และไม่ได้ร่ายบัฟค้างอยู่ */
export function soulReady(id: string, cost: number, s: SoulState | undefined, serverNow: number): boolean {
  return !!s && s.souls >= cost && soulOpen(id, s, serverNow) && !s.events.some((e) => e.channel && !e.finished && !e.cancel);
}

/** ท่าที่ห้องเพิ่งเริ่มนับคูลดาวน์ = เพิ่งร่ายสำเร็จ */
export function soulCastNow(before: SoulState | undefined, after: SoulState): string[] {
  if (!before) return [];
  return Object.keys(after.ready).filter((k) => (after.ready[k] ?? 0) > (before.ready[k] ?? 0)).map((k) => "soul." + k)
    .filter((id) => isSoulSkill(id) && SOUL_SKILLS.get(id)!.kind !== "passive");
}
