// (G15.25 · แชมป์ 19 ธ.ค. ทีม G) ป้ายตัวเลขแต้มที่ยังไม่ใช้บนหน้าเกม · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้)
// ค่ามาจาก S2C.growth ที่เซิร์ฟเวอร์ยืนยันเท่านั้น (statPoints skillPoints) ไม่นับแต้มที่จัดไว้ในหน้าต่างแต่ยังไม่ส่ง

/** ตัวเลขบนป้าย: ไม่มีค่า 0 หรือติดลบ = "" (ซ่อนป้าย) · เกิน 99 = "99+" */
export function badgeText(n: number | undefined): string {
  if (n === undefined || !Number.isFinite(n) || n < 1) return "";
  const whole = Math.floor(n);
  return whole > 99 ? "99+" : String(whole);
}

export interface PointBadges {
  /** บนรูปโปรไฟล์ซ้ายบน */
  stat: string;
  /** บนปุ่มสกิลในเมนู */
  skill: string;
}

/**
 * ป้ายทั้งสองจากข้อมูลเติบโตล่าสุด · skillWindow = ปุ่มสกิลเปิดผังสกิลได้
 * (Mage ยังไม่มีผังสกิล ปุ่มบอกวิธียิงเวทแทน จึงไม่ขึ้นป้ายแต้มสกิล)
 */
export function pointBadges(g: { statPoints?: number; skillPoints?: number } | undefined, skillWindow = true): PointBadges {
  return { stat: badgeText(g?.statPoints), skill: skillWindow ? badgeText(g?.skillPoints) : "" };
}

/** ข้อความสำหรับโปรแกรมอ่านจอและคำแนะนำเมื่อชี้ */
export const HUD_POINTS_TH = {
  portrait: "ข้อมูลตัวละคร",
  statLeft: (n: string) => `แต้มสเตตัสเหลือ ${n}`,
  skillLeft: (n: string) => `แต้มสกิลเหลือ ${n}`,
} as const;
