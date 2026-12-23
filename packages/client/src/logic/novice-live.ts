// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026) ค่าพลังใหม่ของทาง Novice (G4.28) ที่เซิร์ฟเวอร์ใช้จริงแล้วหรือยัง
// ตรวจกับเซิร์ฟเวอร์ origin/claude/balance-v2 bfd360d5 (23 ธ.ค.): FieldRoom ใช้ critPct (โอกาสคริติคอลรวม LUK)
// แต่ความแรงคริติคอลยังคงที่ ×1.5 (WARRIOR_COMBAT.criticalMultiplier) · ความเร็วโจมตี เจาะเกราะ ร่ายเวทไว ยังไม่ถูกใช้
// การหลบด้วย AGI ใช้เฉพาะคลาสทดลองแบบเดิม (openingClass) ทาง Novice ยังไม่มี · ยังไม่มีมอนที่โจมตีด้วยเวท
// false = หน้าตัวละครแสดงตัวเลขตามสูตร แต่บอกว่า "ยังไม่มีผลในเกม" ไม่อ้างผลที่เซิร์ฟเวอร์ยังไม่มี
// เซิร์ฟเวอร์เปิดใช้ค่าไหนแล้ว เปลี่ยนค่านั้นเป็น true ที่นี่ที่เดียว (แถวพลังต่อสู้ กล่องรายละเอียด และคำแนะนำปุ่ม + ตามกันหมด)

export const NOVICE_LIVE = {
  critPct: true,
  critDamagePct: false,
  attackSpeedPct: false,
  dodgePct: false,
  penetrationPct: false,
  castSpeedPct: false,
  mdef: false,
} as const;
export type NoviceLiveKey = keyof typeof NOVICE_LIVE;

/** ค่านี้มีผลในเกมแล้วหรือยัง (ค่าที่ไม่อยู่ในรายการ เช่น ATK DEF HP MP มีผลอยู่แล้ว) */
export function noviceLive(key: string): boolean {
  return (NOVICE_LIVE as Record<string, boolean>)[key] ?? true;
}
