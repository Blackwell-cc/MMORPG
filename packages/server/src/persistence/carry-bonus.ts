// (G11.118 เจ้าของสั่ง 1 ม.ค. 2027) บัฟน้ำหนักจากปาร์ตี้: ไฟล์บันทึกถามตอนชั่งกระเป๋า ปาร์ตี้เป็นคนตอบ (party-room.ts ตั้งให้)
// แยกไว้กลางทางเพราะไฟล์บันทึกไม่ควรรู้จักระบบปาร์ตี้ · ไม่มีใครตั้ง = ไม่มีบัฟ
let ask: (playerId: string) => number = () => 0;

export function setCarryBonus(next: (playerId: string) => number): void {
  ask = next;
}

/** ความจุเพิ่มกี่เปอร์เซ็นต์ของคนนี้ตอนนี้ */
export const carryBonusPct = (playerId: string): number => ask(playerId);
