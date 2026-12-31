// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026) ค่าพลังใหม่ของทาง Novice (G4.28) ที่เซิร์ฟเวอร์ใช้จริงแล้วหรือยัง
// หัวหน้ายืนยัน 23 ธ.ค.: เซิร์ฟเวอร์ของทีม H (claude/novice-combat-v2) ใช้ครบห้าค่าเมื่อรวมพร้อมสาขานี้
//   ตีไว (AGI): ตีธรรมดาทุกคลาสและสกิลที่ไม่มีคูลดาวน์ · หลบ (AGI): โอกาสที่มอนตีพลาด = combat.dodgePct
//   โอกาสและความแรงคริติคอล (LUK): ทุกการโจมตีที่คริได้ · เจาะเกราะ (DEX): ไม่นับเกราะมอนส่วนนั้น (เกราะ = เลเวลมอน)
//   ร่ายเวทไว (DEX · Mage และ Cleric): ร่ายและคูลดาวน์สกิลสั้นลง · พลังป้องกันเวท: ยังไม่มีมอนที่โจมตีด้วยเวท
// false = หน้าตัวละครแสดงตัวเลขตามสูตร แต่บอกว่า "ยังไม่มีผลในเกม" ไม่อ้างผลที่เซิร์ฟเวอร์ยังไม่มี
// เปิดครบห้าค่าแล้วตอนรวมเซิร์ฟเวอร์ของทีม H (23 ธ.ค.) · เหลือ mdef รอมอนที่โจมตีด้วยเวท · เปลี่ยน
// ที่นี่ที่เดียว (แถวพลังต่อสู้ กล่องรายละเอียด และคำแนะนำปุ่ม + ตามกันหมด)

export const NOVICE_LIVE: Readonly<Record<"critPct" | "critDamagePct" | "attackSpeedPct" | "dodgePct" | "penetrationPct" | "magicPenetrationPct" | "castSpeedPct" | "mdef", boolean>> = {
  critPct: true,
  critDamagePct: true,
  attackSpeedPct: true,
  dodgePct: true,
  penetrationPct: true,
  magicPenetrationPct: true,
  castSpeedPct: true,
  mdef: false,
};
export type NoviceLiveKey = keyof typeof NOVICE_LIVE;

/** ค่านี้มีผลในเกมแล้วหรือยัง (ค่าที่ไม่อยู่ในรายการ เช่น ATK DEF HP MP มีผลอยู่แล้ว) */
export function noviceLive(key: string): boolean {
  return (NOVICE_LIVE as Record<string, boolean>)[key] ?? true;
}

/**
 * (G7.129 · แชมป์ 27 ธ.ค.) ออปชั่นเสริมและโบนัสเซตที่เซิร์ฟเวอร์ออนไลน์ใช้กับทาง Novice จริงแล้วหรือยัง
 * ตรวจจากโค้ดเซิร์ฟเวอร์: HP MP เข้าสูตร noviceCombat · guard หักใน FieldRoom เสมอสำหรับทาง Novice
 *   (G4.37) crit เข้าสูตร noviceCombat · damage และ break คิดใน FieldRoom.hitMonster เสมอสำหรับทาง Novice แล้ว
 * เซิร์ฟเวอร์ใช้ค่าไหนแล้ว เปลี่ยนเป็น true ที่นี่ที่เดียว (test/gear-compare.test.ts เตือนเมื่อเซิร์ฟเวอร์เปลี่ยน)
 */
export const NOVICE_OPTION_LIVE: Readonly<Record<"hp" | "mp" | "guard" | "crit" | "damage" | "break", boolean>> = {
  hp: true,
  mp: true,
  guard: true,
  crit: true,
  damage: true,
  break: true,
};
export function noviceOptionLive(id: keyof typeof NOVICE_OPTION_LIVE): boolean {
  return NOVICE_OPTION_LIVE[id];
}
