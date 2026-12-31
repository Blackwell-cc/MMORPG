// (G15.69 เจ้าของสั่ง 31 ธ.ค. 2026) หน้าเลือกคลาสและหน้าสายอาชีพใหญ่ไป ให้เล็กลงมาอยู่กลางจอพอดี
// แผ่นภาพวาดไว้ที่ 1500 × 876 แล้วย่อทั้งแผ่น สัดส่วนและภาพจึงไม่เปลี่ยน · จอแคบ (compact) เรียงใหม่ด้วย CSS ไม่ย่อ

export const CAREER_SHEET = { w: 1500, h: 876 } as const;
/** ขอบจอที่เว้นไว้เสมอ (สองข้างรวมกัน) */
const EDGE = 32;
/** กว้างและสูงไม่เกินเท่านี้ของจอ */
const SHARE = { w: 0.66, h: 0.72 } as const;
/** จอโน้ตบุ๊กเตี้ย: ไม่ย่อต่ำกว่านี้ ตัวหนังสือเล็กสุดยังอ่านได้ */
const READABLE = 0.66;
/** จอที่วางทั้งแผ่นได้ไม่ถึงเท่านี้ ใช้แบบเรียงใหม่ (มือถือ) */
const COMPACT_BELOW = 0.67;

export function careerSize(w: number, h: number): { compact: boolean; zoom: number } {
  const fit = Math.min(1, (w - EDGE) / CAREER_SHEET.w, (h - EDGE) / CAREER_SHEET.h);
  if (fit < COMPACT_BELOW) return { compact: true, zoom: 1 };
  const goal = Math.min(1, (w * SHARE.w) / CAREER_SHEET.w, (h * SHARE.h) / CAREER_SHEET.h);
  return { compact: false, zoom: Math.max(goal, Math.min(fit, READABLE)) };
}
