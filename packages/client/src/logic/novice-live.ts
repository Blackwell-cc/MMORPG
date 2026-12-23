// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026) ค่าพลังใหม่ของทาง Novice (G4.28) ที่เซิร์ฟเวอร์ใช้จริงแล้วหรือยัง
// หัวหน้ายืนยัน 23 ธ.ค.: เซิร์ฟเวอร์ของทีม H (claude/novice-combat-v2) ใช้ครบห้าค่าเมื่อรวมพร้อมสาขานี้
//   ตีไว (AGI): ตีธรรมดาทุกคลาสและสกิลที่ไม่มีคูลดาวน์ · หลบ (AGI): โอกาสที่มอนตีพลาด = combat.dodgePct
//   โอกาสและความแรงคริติคอล (LUK): ทุกการโจมตีที่คริได้ · เจาะเกราะ (DEX): ไม่นับเกราะมอนส่วนนั้น (เกราะ = เลเวลมอน)
//   ร่ายเวทไว (DEX · Mage): ร่ายและคูลดาวน์สกิลเมจสั้นลง · พลังป้องกันเวท: ยังไม่มีมอนที่โจมตีด้วยเวท
// false = หน้าตัวละครแสดงตัวเลขตามสูตร แต่บอกว่า "ยังไม่มีผลในเกม" ไม่อ้างผลที่เซิร์ฟเวอร์ยังไม่มี
// หัวหน้าเปิดห้าค่าเป็น true เองตอนรวมเซิร์ฟเวอร์ของทีม H (ข้อความแสดงผลจริงเขียนไว้แล้ว) · ส่วนไหนเลื่อน ปล่อยเป็น false
// ที่นี่ที่เดียว (แถวพลังต่อสู้ กล่องรายละเอียด และคำแนะนำปุ่ม + ตามกันหมด)

export const NOVICE_LIVE: Readonly<Record<"critPct" | "critDamagePct" | "attackSpeedPct" | "dodgePct" | "penetrationPct" | "castSpeedPct" | "mdef", boolean>> = {
  critPct: true,
  critDamagePct: false,
  attackSpeedPct: false,
  dodgePct: false,
  penetrationPct: false,
  castSpeedPct: false,
  mdef: false,
};
export type NoviceLiveKey = keyof typeof NOVICE_LIVE;

/** ค่านี้มีผลในเกมแล้วหรือยัง (ค่าที่ไม่อยู่ในรายการ เช่น ATK DEF HP MP มีผลอยู่แล้ว) */
export function noviceLive(key: string): boolean {
  return (NOVICE_LIVE as Record<string, boolean>)[key] ?? true;
}
