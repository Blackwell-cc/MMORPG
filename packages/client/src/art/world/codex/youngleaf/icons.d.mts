// ชนิดข้อมูลของ icons.mjs (tools/sync-visual-youngleaf.mjs สร้าง) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
export interface YoungleafIcon {
  /** id ใน manifest ของ Codex = ชื่อไฟล์ใน public/art/youngleaf/icons/ */
  id: string;
  /** ชื่อไทยใน manifest (ตรงกับชื่อไอเทมในเกม) */
  label: string;
  file: string;
  /** ความสูงตัวภาพ (ไม่รวมขอบโปร่ง) ต่อความสูงไฟล์ */
  content: number;
}
export const ICONS: readonly YoungleafIcon[];
/** ป้ายชั่วคราวของ Codex สำหรับของที่ยังไม่มีภาพ · svg = เอกสาร SVG viewBox 64 ทั้งก้อน */
export const BADGES: readonly { label: string; svg: string }[];
