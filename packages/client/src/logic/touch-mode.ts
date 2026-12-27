// (G2.21 ทีม D เป็นเจ้าของ · G15.51 ทีม C ใช้ร่วม) สวิตช์จอสัมผัสตัวเดียวของทั้งเกม
// ?touch=1 เปิด · ?touch=0 ปิด · ไม่ใส่ = เครื่องที่นิ้วเป็นตัวชี้หลัก (มือถือ แท็บเล็ต)
// คอมที่จอสัมผัสได้แต่ใช้เมาส์เป็นหลัก = false หน้าจอเหมือนเดิมทุกจุด

/** ตัดสินจากลิงก์และชนิดตัวชี้ (แยกไว้ให้ทดสอบได้) */
export function touchModeOf(search: string, coarse: boolean): boolean {
  const asked = new URLSearchParams(search).get("touch");
  if (asked === "1") return true;
  if (asked === "0") return false;
  return coarse;
}

let cached: boolean | undefined;

export function touchMode(): boolean {
  if (cached === undefined) {
    if (typeof location === "undefined") return false;
    cached = touchModeOf(location.search, typeof matchMedia === "function" && matchMedia("(hover: none) and (pointer: coarse)").matches);
  }
  return cached;
}
