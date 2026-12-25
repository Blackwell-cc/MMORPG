// (G5.19 แชมป์ · 15 ธ.ค. 2026) สกิล Warrior หลายท่าฝั่งเครื่องผู้เล่น · ทดลองเล่นตามที่เจ้าของขอ ค่าทดลอง ยังไม่อนุมัติ
// เซิร์ฟเวอร์ตัดสินทุกอย่าง (แต้ม มานา คูลดาวน์ เป้า ดาเมจ ทางพุ่ง) · ไฟล์นี้แค่: ปุ่มไหนท่าไหน ท่าไหนหันหาตัวใกล้สุด และตำแหน่งบนทางพุ่ง
import type { ActionEvent } from "@upclass/shared";
import type { MoveDef } from "@upclass/shared/data/moves.ts";
import { WARRIOR_BASH, WARRIOR_CLEAVE, WARRIOR_GUARD, WARRIOR_GUARD_BUFF, WARRIOR_RALLY, WARRIOR_SKILLS, WARRIOR_THRUST } from "@upclass/shared/data/warrior.ts";
import { thrustProgress } from "@upclass/shared/rules/skill-area.ts";

/**
 * ปุ่มตายตัวของสกิลรอบทดลองเล่น (หัวหน้าเลือกชั่วคราว รอเจ้าของ): R แทง T ทุบโล่ G ผ่า B ตั้งโล่ Y คำราม
 * เลข 1 ใช้ช่องลัด 1 (ค่าเริ่ม = ดาบกวาด · G2.12 เลิกปุ่ม Q) · ลากสกิลไปช่องลัด 1–8 ได้ด้วย
 */
export const SKILL_KEYS: ReadonlyArray<readonly [key: "R" | "T" | "G" | "B" | "Y", skillId: string]> = [
  ["R", WARRIOR_THRUST.moveId],
  ["T", WARRIOR_BASH.moveId],
  ["G", WARRIOR_CLEAVE.moveId],
  ["B", WARRIOR_GUARD.moveId],
  ["Y", WARRIOR_RALLY.moveId],
];

/** ปุ่มของสกิลนี้ (ไว้เขียนบนช่อง/คำบอก) · ไม่มี = undefined */
export function skillKeyOf(skillId: string): string | undefined {
  return SKILL_KEYS.find(([, id]) => id === skillId)?.[0];
}

/** ท่านี้เป็นสกิล (ส่ง attack kind "skill") ไหม */
export function isSkillMove(moveId: string | undefined): boolean {
  return typeof moveId === "string" && Object.prototype.hasOwnProperty.call(WARRIOR_SKILLS, moveId);
}

/** ท่าที่หันหามอนตัวใกล้สุดในระยะ (กติกาเดียวกับเซิร์ฟเวอร์ startAttack): ดาบกวาด กระแทกโล่ ผ่าหนัก · ที่เหลือไปทางเล็ง */
export function facesNearest(move: Pick<MoveDef, "moveId" | "targeting">): boolean {
  return move.targeting === "cone" || move.targeting === "disk" || move.moveId === WARRIOR_CLEAVE.moveId;
}

/** ทางพุ่งของแทงเปิดทางที่เซิร์ฟเวอร์ส่งมา (ActionEvent.path) */
export type ThrustPath = NonNullable<ActionEvent["path"]>;

/** ตำแหน่งบนทางพุ่ง ณ เวลาเซิร์ฟเวอร์ t: ก่อน fromAt ยืนที่ต้นทาง · ระหว่างทางตาม thrustProgress · หลัง toAt ที่ปลายทาง */
export function thrustPoint(path: ThrustPath, t: number): { x: number; y: number } {
  const span = path.toAt - path.fromAt;
  const u = span > 0 ? (t - path.fromAt) / span : t >= path.toAt ? 1 : 0;
  const k = thrustProgress(u);
  return { x: path.x + (path.toX - path.x) * k, y: path.y + (path.toY - path.y) * k };
}

/**
 * (V108) ระดับตั้งโล่สำหรับภาพบัฟ จาก PlayerView.guardDefPct (ทีม A · ตาราง WARRIOR_GUARD_BUFF) · ใช้ได้กับทุกคน
 * ระดับ 5 ขึ้นไปใช้ค่าระดับ 5 จึงได้ 5 · ไม่รู้จักค่า = 1 (ภาพเล็กสุด)
 */
export function wardRankOf(defPct: number | undefined): number {
  const i = WARRIOR_GUARD_BUFF.findIndex((b) => b.defPct === defPct);
  return i >= 0 ? i + 1 : 1;
}
