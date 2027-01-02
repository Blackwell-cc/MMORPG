// (G14.17 แชมป์ 2 ม.ค. 2027 · เจ้าของแจ้งว่าเลือกจำนวนในตลาดไม่ได้) กำลังพิมพ์ในช่อง = ปุ่มเป็นของช่องนั้น ไม่ใช่ของเกม
// ต้นเหตุ: Phaser จองปุ่ม W A S D E O และ 0–9 ไว้ที่ window และสั่ง preventDefault เสมอ ตัวอักษรเหล่านี้จึงไม่ลงช่องพิมพ์เลย
// (แชต กิลด์ และเพื่อนกันไว้เองทีละช่อง ตลาด กล่องจำนวน และช่องค้นหาไม่ได้กัน) · ที่นี่กันครั้งเดียวทุกช่อง รวมช่องที่เพิ่มทีหลัง
// ปล่อยผ่าน: Escape Enter Tab ลูกศร F1–F12 (ปิดหน้าต่าง ส่งข้อความ) และ keyup ทุกปุ่ม (ปุ่มที่กดค้างอยู่ต้องปล่อยได้)

const NOT_TEXT = new Set(["button", "checkbox", "color", "file", "image", "radio", "range", "reset", "submit"]);

interface MaybeField { tagName?: string; type?: string; isContentEditable?: boolean }

/** เป็นช่องที่พิมพ์ข้อความได้ไหม */
export function textField(target: unknown): boolean {
  const t = target as MaybeField | null;
  if (!t?.tagName) return false;
  const tag = t.tagName.toLowerCase();
  return tag === "textarea" || t.isContentEditable === true || (tag === "input" && !NOT_TEXT.has((t.type ?? "text").toLowerCase()));
}

/** ปุ่มที่พิมพ์ตัวอักษรหรือลบตัวอักษรในช่อง (Ctrl/Alt ร่วมก็ของช่อง เช่น คัดลอก วาง เลือกทั้งหมด) */
export const typingKey = (key: string): boolean => [...key].length === 1 || key === "Backspace" || key === "Delete";

/** ติดครั้งเดียวต่อฉาก · คืนฟังก์ชันถอด · document อยู่ก่อน window เสมอในลำดับเหตุการณ์ ตัวฟังของช่องเองจึงยังทำงานครบ */
export function guardTyping(doc: Pick<Document, "addEventListener" | "removeEventListener"> = document): () => void {
  const keep = (e: KeyboardEvent): void => { if (typingKey(e.key) && textField(e.target)) e.stopPropagation(); };
  doc.addEventListener("keydown", keep);
  return () => doc.removeEventListener("keydown", keep);
}
