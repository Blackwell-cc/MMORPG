// (G15.38 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) สีชื่อมอนตามเลเวลที่ห่างจากเรา · ค่าตั้งต้น เก็บที่เดียว
// ใช้ทั้งป้ายชื่อมอนในโลกและกรอบมอนบนกลางจอ · เลเวลเราจากสถานะห้อง = เปลี่ยนทันทีเมื่อเลเวลอัป
// ป้ายในโลกมีขอบเข้ม #302128 และกรอบมอนพื้น #102b2d: ทุกสีต้องอ่านออกบนสองสีนี้ (เทสต์วัดความต่างแสง)

/** มอนสูงกว่าเรา gap เลเวลขึ้นไป = สีนี้ (เรียงจากมากไปน้อย) · ต่ำกว่าทุกขั้น = LEVEL_GAP_BASE */
export const LEVEL_GAP_STEPS: readonly { readonly from: number; readonly color: string; readonly name: string }[] = [
  { from: 8, color: "#ff5b4f", name: "แดง" },
  { from: 5, color: "#ff9a3c", name: "ส้ม" },
  { from: 3, color: "#ffe066", name: "เหลือง" },
];

/** ถึง +2 (และมอนเลเวลต่ำกว่าเรา) = ขาว สีป้ายเดิม */
export const LEVEL_GAP_BASE = "#fffaf0";

/** สีชื่อของมอนเลเวลนี้เมื่อเราเลเวลนี้ · ไม่รู้เลเวลเรา = ขาว */
export function levelGapColor(monsterLevel: number | undefined, myLevel: number | undefined): string {
  if (!Number.isFinite(monsterLevel) || !Number.isFinite(myLevel)) return LEVEL_GAP_BASE;
  const gap = monsterLevel! - myLevel!;
  return LEVEL_GAP_STEPS.find((s) => gap >= s.from)?.color ?? LEVEL_GAP_BASE;
}
