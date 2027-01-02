// (G15.32 · แชมป์ 23 ธ.ค.) เจ้าของไม่เอาแถบเขียว Novice ซ้ายจอ: เลือกอาชีพย้ายไปปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร
// ตรรกะล้วน (ไม่มี DOM) ให้ ui/class-choice.ts และหน้าตัวละครใช้ตัวเดียวกัน · กติกาจริงอยู่ที่เซิร์ฟเวอร์ (C2S.changeJob) ที่นี่แค่ซ่อน/แสดงปุ่ม
// ข้อความผลเปลี่ยนอาชีพย้ายมาจาก ui/novice-panel.ts คำต่อคำ
import type { ChangeJobResult } from "@upclass/shared";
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

/**
 * (G5.108 เจ้าของสั่ง 27 ธ.ค. 2026) เตือนก่อนกดเปลี่ยนอาชีพ: แต้มสกิลรีเซ็ตและได้คืนครบ (เลขเดียวกับที่เซิร์ฟเวอร์ให้)
 */
export const SKILL_RESET_NOTICE = `แต้มสกิลจะเริ่มใหม่ · อาชีพใหม่เริ่มที่ Job 1 มี ${GROWTH.skillPoints.classStart} แต้ม ขึ้น Job 1 เลเวลได้เพิ่ม ${GROWTH.skillPoints.perJobLevel} แต้ม · สกิล Novice จะหายจากแถบลัด`;
/** (G5.108) ขั้นยืนยัน: บอกซ้ำสั้น ๆ */
export function confirmClassText(name: string): string {
  return `ยืนยันเลือก ${name} ใช่ไหม · แต้มสกิลเริ่มใหม่ที่ Job 1 มี ${GROWTH.skillPoints.classStart} แต้ม`;
}
/** (G5.108) หลังเปลี่ยนอาชีพ: แต้มพร้อมลง (จำนวนจากเซิร์ฟเวอร์) */
export function classPointsReady(points: number): string {
  return `มีแต้มสกิล ${points} แต้ม · กด K เปิดหน้าต่างสกิลเพื่อลงแต้ม`;
}

/** (G4.42) ค่าหลักของอาชีพช่วยอะไร · อาชีพสายเวทตีด้วยพลังโจมตีเวท (Cleric ฮีลด้วยค่าเดียวกัน) */
const MAIN_GIVES: Partial<Record<FirstClass, string>> = { mage: "พลังโจมตีเวท", cleric: "พลังโจมตีเวทและฮีล" };
/**
 * (G4.42 เจ้าของสั่ง 30 ธ.ค. 2026) หลังเปลี่ยนอาชีพ: คืนแต้มสเตตัสกี่แต้ม และอาชีพนี้ควรอัปค่าไหน (CLASS_PROFILES.main)
 * refunded = แต้มที่เคยลงและได้คืน (0 = ยังไม่เคยลง บอกแต้มว่าง free แทน) · คำ "กด C เปิดหน้าตัวละคร" มีคู่สำหรับจอสัมผัสใน touch-text.ts
 */
export function classStatsReady(job: FirstClass, refunded: number, free: number): string {
  const p = CLASS_PROFILES[job], main = p.main.toUpperCase();
  const points = refunded > 0 ? `คืนแต้มสเตตัส ${refunded} แต้มแล้ว` : `มีแต้มสเตตัส ${free} แต้ม`;
  return `${points} · ${p.name} อัป ${main} เพิ่ม${MAIN_GIVES[job] ?? "พลังโจมตี"} · กด C เปิดหน้าตัวละครเพื่ออัปแต้ม`;
}

/** โบนัสถาวรของอาชีพ และ HP MP ที่เพิ่ม (รวมผลสเตตัสของโบนัส) · (G4.42) แต้มที่ลงไว้คืนหมดตอนเปลี่ยน จึงเทียบแบบยังไม่ลงแต้ม */
export function choicePreview(job: FirstClass, level: number): string {
  const p = CLASS_PROFILES[job];
  const before = noviceCombat(level, "novice", {});
  const after = noviceCombat(level, job, {});
  const bonus = Object.entries(p.bonus).map(([id, n]) => id.toUpperCase() + " +" + n).join(" · ");
  // (G7.120) ชุดที่ได้และสวมให้ทันทีตอนเปลี่ยนอาชีพ อ่านจากตารางเดียวกับเซิร์ฟเวอร์ · (G5.108) เรื่องแต้มสกิลอยู่ใน SKILL_RESET_NOTICE
  const name = (id: string) => ITEM_TYPES[id]?.name ?? id;
  const kit = (CLASS_KITS[job] ?? []).map(([, id]) => name(id)).join(" · ");
  const hat = CLASS_KIT_HATS[job];
  const gear = kit ? `ได้ฟรีและสวมให้ทันที: ${kit} (${hat ? name(hat) + "และ" : ""}ของที่สวมอยู่เข้ากระเป๋า)` : "ใช้ของที่สวมอยู่ต่อได้เลย";
  return `${bonus}\nHP +${after.maxHp - before.maxHp} · MP +${after.maxMp - before.maxMp} (รวมผลสเตตัส)\n${gear}\nแต้มสเตตัสที่ลงไว้ได้คืนทั้งหมด · ค่าหลักของอาชีพนี้คือ ${p.main.toUpperCase()}`;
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

/** ประกาศครั้งเดียวเมื่อถึง Lv.10 · (G10.71) คำเดียวกับกล่องเควส (logic/class-path-control.ts): เซิร์ฟเวอร์ให้คุยกับครูก่อน */
export const CLASS_READY_NOTICE = "ถึง Lv.10 แล้ว · ไปคุยกับครูนาเดียที่ลานฝึกในเมือง แล้วเลือกอาชีพแรก";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/**
 * ปุ่มทดลอง (EXP เพิ่ม 1 ระดับ · EXP ถึง Lv.10 · สร้างตัวทดลองอีกตัว) มีเฉพาะหน้าทดสอบในเครื่องที่ใส่ ?novicelab=1 เอง
 * ผู้เล่นจริง (ลิงก์ออนไลน์) ไม่เห็นเลยแม้ใส่ตัวเลือกใน URL · เซิร์ฟเวอร์จริงก็ไม่รับคำขอนี้อยู่แล้ว (testing/novice-lab.ts)
 */
export function noviceLabAllowed(where: { search: string; hostname: string }): boolean {
  return LOCAL_HOSTS.has(where.hostname) && new URLSearchParams(where.search).get("novicelab") === "1";
}
