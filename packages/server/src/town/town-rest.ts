// (G4.62 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) อยู่ในเมือง = เลือดและมานาค่อย ๆ ฟื้นเร็ว (ตัวเลขใน shared/rules/town-rest.ts)
// เข้าเมืองด้วยเลือดเท่าที่มี ไม่เต็มทันที (ยกเว้นล้มแล้วเกิดในเมือง = เต็ม G4.67) · ระหว่างประลองหยุดฟื้น (มานาในประลองต้องเท่ากันทั้งสองฝ่าย)
import { restStep, TOWN_REST } from "@upclass/shared/rules/town-rest.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";

export interface Resting {
  readonly state: { hp: number; maxHp: number; level: number; disconnected: boolean };
  readonly growth: GrowthSeat;
  /** เวลาที่ฟื้นจังหวะถัดไป */
  restAt?: number;
}

/** เรียกทุกรอบของห้องเมือง */
export function townRest(rt: Resting, now: number, dueling: boolean): void {
  const p = rt.state;
  if (rt.restAt === undefined || dueling || p.disconnected || p.hp <= 0) {
    rt.restAt = now + TOWN_REST.stepMs;
    return;
  }
  if (now < rt.restAt) return;
  rt.restAt = now + TOWN_REST.stepMs;
  if (p.hp < p.maxHp) p.hp = restStep(p.hp, p.maxHp);
  const g = rt.growth;
  g.refreshNoviceMp(p.level);
  if (g.mp >= g.maxMp) return;
  g.mp = restStep(g.mp, g.maxMp);
  g.markDirty();
}
