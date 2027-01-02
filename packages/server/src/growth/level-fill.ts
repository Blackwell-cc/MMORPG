// (G4.61 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) เลเวลขึ้น = เลือดและมานาเต็มทั้งคู่ · ใช้ทุกทางที่เลเวลขึ้น: ตีมอน ส่งเควสในทุ่ง ส่งเควสในเมือง
import type { GrowthSeat } from "./room-growth.ts";

/** เรียกหลังตั้งเลเวลและ maxHp ใหม่แล้ว · ล้มอยู่ = ไม่ลุกเอง */
export function levelFill(p: { hp: number; maxHp: number; level: number }, growth: GrowthSeat): void {
  if (p.hp <= 0) return;
  p.hp = p.maxHp;
  growth.refreshNoviceMp(p.level);
  growth.mp = growth.maxMp;
  growth.markDirty();
}
