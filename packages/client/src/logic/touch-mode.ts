// (G2.21 เจ้าของสั่ง 28 ธ.ค. 2026) เล่นด้วยนิ้ว: เครื่องนี้ใช้ปุ่มบนจอไหม · เจ้าของไฟล์: แชมป์
// คอมพิวเตอร์ (มีเมาส์เป็นหลัก) = false ทุกอย่างเหมือนเดิม · ?touch=1 เปิดเอง ?touch=0 ปิดเอง

export function touchWanted(search: string, coarse: boolean, touchPoints: number): boolean {
  const v = (new URLSearchParams(search).get("touch") ?? "").trim();
  if (v === "1") return true;
  if (v === "0") return false;
  return coarse && touchPoints > 0;
}

/** คำบอกวิธีเล่น: เครื่องสัมผัสเห็นคำของนิ้ว คอมพิวเตอร์เห็นคำเดิม */
export const handWords = (mouse: string, finger: string): string => (touchMode() ? finger : mouse);

export function touchMode(): boolean {
  if (typeof window === "undefined" || typeof matchMedia !== "function") return false;
  return touchWanted(window.location?.search ?? "", matchMedia("(pointer: coarse)").matches, navigator.maxTouchPoints);
}
