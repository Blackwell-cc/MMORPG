// (G12.48 G15.89 แชมป์ 2 ม.ค. 2027) สกิล Soul Binder บนแถบกลางและใน AUTO
// เซิร์ฟเวอร์ตัดสินผลใน rooms/soul/combat.mjs · ตารางในไฟล์นี้ต้องตรงกับที่นั่น (soul-cast.test.ts ตรวจ)
import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";

/** สกิลของ Soul Binder (soul.*) */
export const isSoulSkill = (id: string | undefined): id is string => id !== undefined && SOUL_SKILLS.has(id);

/** ระยะถึงเป้าของท่า · ไม่มีในตาราง = ท่าที่ไม่ต้องมีเป้า */
export const SOUL_REACH: Readonly<Record<string, number>> = {
  "soul.grasp": 520, "soul.crescent": 270, "soul.hook": 510, "soul.seeker": 560, "soul.rend": 450, "soul.recall": 515,
};
/** ท่าที่ไม่ต้องมีเป้า (ทหารกระดูก โล่กระดูก): AUTO ใช้เมื่อสู้อยู่ใกล้ตัว */
const SOUL_NEAR = 132;
export const soulReach = (id: string): number => SOUL_REACH[id] ?? SOUL_NEAR;

/** ตัวละครขยับท่าอยู่นานเท่านี้ ระหว่างนั้นห้องไม่รับท่าอื่น (มิลลิวินาที) */
export const SOUL_BUSY: Readonly<Record<string, number>> = {
  "soul.crescent": 670, "soul.rend": 1195, "soul.hook": 550, "soul.recall": 530, "soul.ward": 1200, "soul.edge": 1200,
};
export const soulBusyMs = (id: string): number => SOUL_BUSY[id] ?? 370;
/** เผื่อเน็ตแกว่ง: ส่งหลังท่าเดิมจบเล็กน้อย ห้องจึงไม่ตอบว่ายังไม่จบท่า */
export const SOUL_MARGIN_MS = 40;

/** สถานะที่ห้องส่งมา (soul:state) เท่าที่ใช้ตัดสิน */
export interface SoulState {
  r: Readonly<Record<string, number>>;
  ready: Readonly<Record<string, number>>;
  souls: number;
  events: readonly { channel?: number; finished?: number; cancel?: boolean }[];
}

/** ร่ายท่านี้ได้ไหม: เรียนแล้ว คูลดาวน์หมด วิญญาณพอ และไม่ได้ร่ายบัฟค้างอยู่ (มานาดูแยก) */
export function soulReady(id: string, cost: number, s: SoulState | undefined, serverNow: number): boolean {
  const key = id.slice(5);
  return !!s && (s.r[key] ?? 0) > 0 && (s.ready[key] ?? 0) <= serverNow && s.souls >= cost &&
    !s.events.some((e) => e.channel && !e.finished && !e.cancel);
}

/** ท่าที่ห้องเพิ่งเริ่มนับคูลดาวน์ = เพิ่งร่ายสำเร็จ */
export function soulCastNow(before: SoulState | undefined, after: SoulState): string[] {
  if (!before) return [];
  return Object.keys(after.ready).filter((k) => (after.ready[k] ?? 0) > (before.ready[k] ?? 0)).map((k) => "soul." + k)
    .filter((id) => isSoulSkill(id) && SOUL_SKILLS.get(id)!.kind !== "passive");
}
