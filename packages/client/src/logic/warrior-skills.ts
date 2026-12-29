import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";
// (G5.19 แชมป์ · 15 ธ.ค. 2026) สกิล Warrior หลายท่าฝั่งเครื่องผู้เล่น · ทดลองเล่นตามที่เจ้าของขอ ค่าทดลอง ยังไม่อนุมัติ
// เซิร์ฟเวอร์ตัดสินทุกอย่าง (แต้ม มานา คูลดาวน์ เป้า ดาเมจ ทางพุ่ง) · ไฟล์นี้แค่: ท่าไหนหันหาตัวใกล้สุด และตำแหน่งบนทางพุ่ง
// สกิลใช้ด้วยเลขของช่องที่วางเท่านั้น (เจ้าของสั่ง 25 ธ.ค.): ปุ่มตายตัว R T G B Y เอาออกแล้ว
import type { ActionEvent } from "@upclass/shared";
import type { MoveDef } from "@upclass/shared/data/moves.ts";
import { WARRIOR_CLEAVE, WARRIOR_GUARD_BUFF, WARRIOR_SKILLS } from "@upclass/shared/data/warrior.ts";
import { thrustProgress } from "@upclass/shared/rules/skill-area.ts";

/** ท่านี้เป็นสกิล (ส่ง attack kind "skill") ไหม */
export function isSkillMove(moveId: string | undefined): boolean {
  return typeof moveId === "string" && (ASSASSIN_SKILL_BOOK.has(moveId) || Object.prototype.hasOwnProperty.call(WARRIOR_SKILLS, moveId));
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
