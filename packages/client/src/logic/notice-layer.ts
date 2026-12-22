// (G8.37 แชมป์ ทีม G 23 ธ.ค. 2026) ชั้นของข้อความกลางบน (hud.notice)
// เดิมข้อความอยู่ใน HUD (.ahud z-index 1 เป็นชั้นของตัวเอง) หน้าต่างใหญ่ (ร้าน กระเป๋า คราฟต์ คลัง z 6 · กระดานเควส z 46)
// ทับข้อความ เช่น "กระเป๋าเต็ม" "เหรียญไม่พอ" ผู้เล่นไม่เห็น · ตอนนี้ข้อความมีชั้นของตัวเองถัดจาก HUD

/** เหนือหน้าต่างทุกบาน (กระดานเควส 46 แผนที่ใหญ่ 50 แหล่งวัตถุดิบ 50) · ใต้จอโหลดแผนที่ 55 หน้าตั้งชื่อ 58 จอย้ายแมพ 60 หน้าเข้าเกม 60 */
export const NOTICE_LAYER_Z = 51;

/**
 * กล่องที่ผู้เล่นต้องตอบ: ข้อความต้องไม่ทับ · เปิดอยู่ = ข้อความกลับลงชั้น HUD เดิม (ใต้หน้าต่าง) จนกล่องปิด
 * role=alertdialog (ยืนยันของปาร์ตี้ ฝาก/ถอนทั้งหมดในคลัง) · aria-modal (กล่องยืนยันแชต แหล่งวัตถุดิบ)
 * กล่องยืนยันของเพื่อน (.frd-shade ลบ/เพิ่มเพื่อน เชิญเข้าปาร์ตี้) · การ์ดชวนเข้าปาร์ตี้กลางบน (.pty-invite-card ตอบรับ/ปฏิเสธ)
 * กล่องในหน้าต่างปาร์ตี้ (.pty-confirm ยืนยัน และตั้งค่าแบ่ง EXP/ของ)
 */
export const ANSWER_BOXES = '[role="alertdialog"], [aria-modal="true"], .frd-shade, .pty-invite-card, .pty-confirm';

/** มีกล่องที่ต้องตอบแสดงอยู่บนจอไหม (ซ่อนด้วย hidden/display:none = ไม่นับ) */
export function answerBoxOpen(doc: Pick<Document, "querySelectorAll">): boolean {
  for (const box of doc.querySelectorAll(ANSWER_BOXES)) if (box.getClientRects().length > 0) return true;
  return false;
}
