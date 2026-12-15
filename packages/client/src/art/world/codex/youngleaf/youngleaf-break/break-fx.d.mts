// ชนิดข้อมูลของภาพโล่แตกที่คัดไบต์ตรง (tools/sync-visual-youngleaf.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
/**
 * ภาพโล่แตกรอบตัวมอน (พิกัดกลางตัว หน่วยพรีวิว) · age = วินาทีหลังแตก (ติดลบ = ก่อนแตก ไม่ใช้ในเกม)
 * duration = วินาทีของสตันทั้งหมด · ratio = โล่ที่เหลือ 0–1 (ใช้ตอน age < 0) · layer หลังตัว/หน้าตัว · calm = ลดการเคลื่อนไหว
 */
export function breakFX(ctx: CanvasRenderingContext2D, age: number, duration: number, ratio: number, layer: "back" | "front", calm?: boolean): void;
