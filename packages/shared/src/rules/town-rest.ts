// (G4.62 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) พักในเมือง: เลือดและมานาค่อย ๆ ฟื้นเร็วแทนการเต็มทันทีที่เข้าเมือง
// เซิร์ฟเวอร์เป็นผู้ฟื้นให้ (server/town/town-rest.ts) · เครื่องผู้เล่นใช้ตัวเลขชุดเดียวกันบอกในไอคอนบัฟเท่านั้น
export const TOWN_REST = {
  /** ฟื้นกี่ % ของค่าสูงสุดต่อวินาที (เลือดและมานาเท่ากัน) · 5% = จากเกือบหมดถึงเต็มราว 20 วินาที */
  pctPerSecond: 5,
  /** เติมทุกเท่านี้: หลอดขยับเรียบ และไม่ส่งข้อความทุกรอบของเซิร์ฟเวอร์ */
  stepMs: 500,
} as const;

/** ฟื้นต่อวินาทีเป็นหน่วยจริง (ใช้บอกผู้เล่น) */
export const restPerSecond = (max: number): number => Math.max(1, Math.round((max * TOWN_REST.pctPerSecond) / 100));

/** ค่าใหม่หลังพัก 1 จังหวะ · ไม่เกินค่าสูงสุด */
export function restStep(value: number, max: number): number {
  if (value >= max) return value;
  return Math.min(max, value + Math.max(1, Math.ceil((max * TOWN_REST.pctPerSecond * TOWN_REST.stepMs) / 100_000)));
}
