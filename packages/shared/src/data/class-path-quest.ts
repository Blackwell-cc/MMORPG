// (G10.65 แชมป์ 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพ: Novice ถึง Lv 10 ไปคุยกับครูนาเดีย (cast.md ลำดับ 04 · ครูฝึก) ที่ลานฝึกในเมือง
// คุยแล้ว = ปลดล็อกการเปลี่ยนอาชีพ และเปิดหน้าเส้นทางอาชีพ · เซิร์ฟเวอร์เป็นผู้นับ เก็บในตาราง quest_progress เดิม (ไม่เพิ่มตาราง ไม่ใช้เลขเซฟใหม่)
// นับครั้งเดียว (eventId เดิมนับซ้ำไม่ได้) · ตัวที่เปลี่ยนอาชีพไปแล้วไม่เห็นเควสและไม่ถูกล็อก
import { NOVICE } from "./novice.ts";
import { noviceClassOf } from "../rules/novice.ts";

/** รหัส NPC ครูนาเดีย (npcs.ts) */
export const CLASS_TRAINER_ID = "trainer";
/** แถวใน quest_progress (ไม่อยู่ใน QUESTS: ไม่ขึ้นในรายการภารกิจเดิม) */
export const CLASS_PATH_QUEST_ID = "class-path.trainer";
export const CLASS_PATH_TALK_EVENT = "talk:trainer";
export const CLASS_PATH_TITLE = "เลือกเส้นทางอาชีพ";
/** ชื่อข้อความ S2C ที่บอกว่าคุยกับครูแล้วหรือยัง (ส่งตอนเข้าห้องพร้อมภารกิจ) */
export const CLASS_PATH_MESSAGE = "classPath";
export interface ClassPathView {
  /** เซิร์ฟเวอร์บันทึกแล้วว่าคุยกับครูนาเดียแล้ว */
  talked: boolean;
}

/**
 * บทของครูนาเดีย คำต่อคำจาก data/Town ของ Codex (หัวหน้าอนุมัติ 25 ธ.ค.) · ใช้เฉพาะประโยคที่ไม่ผูกกับอาชีพใด
 * early = T01 (dialogue.md) ยังไม่ถึง Lv 10 · quest = C01 (trainer.md) คุยรับเควส · after = C16 หลังเปลี่ยนอาชีพแล้ว
 */
export const TRAINER_LINES = {
  early: "เพิ่งออกทุ่งมาเหรอ ลองเล่าให้ฟังหน่อยสิว่าช่วงไหนรับมือยากที่สุด",
  quest: "มาลองซ้อมเหรอ เข้ามาสิ ตรงนี้ยังว่างอยู่",
  after: "เป็นไงบ้าง พอได้ลองเองแล้ว มีอะไรที่ต่างจากที่คิดไว้ไหม",
} as const;

/** jobId ดิบจากเซฟได้ (รหัสเก่าที่ไม่ใช่อาชีพแรก = Novice ตาม noviceClassOf) */
/** จังหวะของครูตามตัวเรา · "quest" = คุยครั้งนี้นับเป็นเควส (หรือคุยซ้ำหลังนับแล้ว ยังไม่เลือกอาชีพ) */
export function trainerStage(jobId: string, level: number): keyof typeof TRAINER_LINES {
  if (noviceClassOf(jobId) !== "novice") return "after";
  return level >= NOVICE.changeLevel ? "quest" : "early";
}

/** เควสขึ้นกรอบขวา: Novice Lv 10 ขึ้นไปที่ยังไม่ได้คุยกับครู */
export function classPathQuestOpen(jobId: string, level: number, talked: boolean): boolean {
  return trainerStage(jobId, level) === "quest" && !talked;
}

/** ต้องคุยกับครูก่อนเปลี่ยนอาชีพ (เฉพาะ Novice) */
export function classChangeLocked(jobId: string, talked: boolean): boolean {
  return noviceClassOf(jobId) === "novice" && !talked;
}
