// (G15.32 · แชมป์ 23 ธ.ค.) เจ้าของไม่เอาแถบเขียว Novice ซ้ายจอ: เลือกอาชีพย้ายไปปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร
// ตรรกะล้วน (ไม่มี DOM) ให้ ui/class-choice.ts และหน้าตัวละครใช้ตัวเดียวกัน · กติกาจริงอยู่ที่เซิร์ฟเวอร์ (C2S.changeJob) ที่นี่แค่ซ่อน/แสดงปุ่ม
// ข้อความผลเปลี่ยนอาชีพย้ายมาจาก ui/novice-panel.ts คำต่อคำ
import type { ChangeJobResult, StatBlock } from "@upclass/shared";
import { CLASS_PROFILES, NOVICE, type FirstClass } from "@upclass/shared/data/novice.ts";
import { noviceCombat } from "@upclass/shared/rules/novice.ts";
import { CLASS_KIT_HATS, CLASS_KITS, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";

/** เลเวลที่ Novice เลือกอาชีพได้ (ค่าเดียวกับเซิร์ฟเวอร์) */
export const CLASS_CHOICE_LEVEL = NOVICE.changeLevel;

/** ปุ่ม "เลือกอาชีพ" ขึ้นเมื่อยังเป็น Novice และเลเวลถึงแล้วเท่านั้น */
export function canChooseClass(jobId: string | undefined, level: number): boolean {
  return jobId === "novice" && level >= CLASS_CHOICE_LEVEL;
}

/** เพิ่งถึงเลเวลเลือกอาชีพ (ขึ้นจากต่ำกว่า 10 ระหว่างเล่น) · ไม่รู้เลเวลก่อนหน้า (เพิ่งเข้าเกม) = ไม่นับ */
export function reachedClassLevel(before: number | undefined, after: number, jobId: string | undefined): boolean {
  return before !== undefined && before < CLASS_CHOICE_LEVEL && canChooseClass(jobId, after);
}

/** โบนัสถาวรของอาชีพ และ HP MP ที่เพิ่ม (รวมผลสเตตัสที่ลงไว้) · ข้อความเดียวกับแผงเดิม */
export function choicePreview(job: FirstClass, level: number, added: Partial<StatBlock> | undefined): string {
  const p = CLASS_PROFILES[job];
  const before = noviceCombat(level, "novice", added ?? {});
  const after = noviceCombat(level, job, added ?? {});
  const bonus = Object.entries(p.bonus).map(([id, n]) => id.toUpperCase() + " +" + n).join(" · ");
  // (G7.120) ชุดที่ได้และสวมให้ทันทีตอนเปลี่ยนอาชีพ อ่านจากตารางเดียวกับเซิร์ฟเวอร์ · (G5.92) สกิลเริ่ม 0 ได้แต้มไปลงเอง
  const name = (id: string) => ITEM_TYPES[id]?.name ?? id;
  const kit = (CLASS_KITS[job] ?? []).map(([, id]) => name(id)).join(" · ");
  const hat = CLASS_KIT_HATS[job];
  const gear = kit ? `ได้ฟรีและสวมให้ทันที: ${kit} (${hat ? name(hat) + "และ" : ""}ของที่สวมอยู่เข้ากระเป๋า)` : "ใช้ของที่สวมอยู่ต่อได้เลย";
  const skills = `สกิลอาชีพเริ่ม Lv. 0 ทุกท่า · ได้ ${GROWTH.skillPoints.classStart} แต้มไปลงเอง แล้วลากลงแถบลัด`;
  return `${bonus}\nHP +${after.maxHp - before.maxHp} · MP +${after.maxMp - before.maxMp} (รวมผลสเตตัส)\n${gear}\n${skills}`;
}

const REASON: Record<NonNullable<ChangeJobResult["reason"]>, string> = {
  "not-ready": "ต้องมีเลเวล 10 ก่อน",
  // (G10.65) เซิร์ฟเวอร์ล็อกจนกว่าจะคุยกับครูนาเดีย (เควสเลือกเส้นทางอาชีพ)
  trainer: "ไปคุยกับครูนาเดียที่ลานฝึกในเมืองก่อน แล้วจึงเลือกอาชีพได้",
  "not-next": "เลือกอาชีพไปแล้ว",
  "unknown-job": "ไม่พบอาชีพนี้",
  busy: "รอให้ท่าโจมตีจบก่อน",
  transferring: "รอให้ย้ายแผนที่เสร็จก่อน",
  dead: "ฟื้นตัวก่อนเลือกอาชีพ",
  "save-error": "บันทึกไม่สำเร็จ ลองอีกครั้ง",
  "bag-full": "กระเป๋าเต็ม เว้นที่ให้ของที่สวมอยู่ก่อน",
};

/** ข้อความผลจากเซิร์ฟเวอร์ · (G7.120) กระเป๋าไม่พอ: บอกจำนวนช่องที่ต้องว่างจากเซิร์ฟเวอร์ */
export function changeJobText(e: Pick<ChangeJobResult, "ok" | "reason"> & Partial<Pick<ChangeJobResult, "bagNeed" | "bagFree">>): string {
  if (!e.ok && e.reason === "bag-full" && e.bagNeed !== undefined) {
    return `กระเป๋าต้องว่าง ${e.bagNeed} ช่องให้ของที่สวมอยู่และหมวกอาชีพ (ตอนนี้ว่าง ${e.bagFree ?? 0} ช่อง) ขายหรือฝากของก่อน`;
  }
  return e.ok ? "เปลี่ยนอาชีพแล้ว" : REASON[e.reason ?? "save-error"] ?? REASON["save-error"];
}

/** ประกาศครั้งเดียวเมื่อถึง Lv.10 */
export const CLASS_READY_NOTICE = "ถึง Lv.10 แล้ว · กด C เปิดหน้าตัวละครเพื่อเลือกอาชีพ";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/**
 * ปุ่มทดลอง (EXP เพิ่ม 1 ระดับ · EXP ถึง Lv.10 · สร้างตัวทดลองอีกตัว) มีเฉพาะหน้าทดสอบในเครื่องที่ใส่ ?novicelab=1 เอง
 * ผู้เล่นจริง (ลิงก์ออนไลน์) ไม่เห็นเลยแม้ใส่ตัวเลือกใน URL · เซิร์ฟเวอร์จริงก็ไม่รับคำขอนี้อยู่แล้ว (testing/novice-lab.ts)
 */
export function noviceLabAllowed(where: { search: string; hostname: string }): boolean {
  return LOCAL_HOSTS.has(where.hostname) && new URLSearchParams(where.search).get("novicelab") === "1";
}
