// (G11.97) โล่ที่เหลือของสองฝ่ายในประลอง คิดจากข้อความที่เซิร์ฟเวอร์ยืนยัน: ขึ้นโล่ โล่รับไว้เท่าไร โล่แตกหรือหมดเวลา
// โล่กันดาเมจก่อนลดเป็นดาเมจประลอง จึงคูณตัวเดียวกัน (SPAR.pvpMultiplier) ให้เทียบกับหลอดเลือดประลองได้
import type { LightFx } from "@upclass/shared/data/cleric.ts";
import { SPAR } from "@upclass/shared/sparring.ts";

const SHIELD = "cleric.shield", BROKEN = "cleric.heart";

/** ค่าโล่ดิบ → เลือดประลองที่กันได้ */
export const sparWard = (raw: number): number => (raw > 0 ? Math.ceil(raw * SPAR.pvpMultiplier) : 0);

export class SparWards {
  private readonly left = new Map<string, { hp: number; until: number }>();
  /** now = นาฬิกาเดียวกับที่ใช้อ่าน (performance.now) */
  aid(e: LightFx, now: number): void {
    if (e.kind !== "aid") return;
    if (e.id === SHIELD && e.seconds > 0) this.left.set(e.target, { hp: e.value, until: now + e.seconds * 1000 });
    else if ((e.id === SHIELD && e.bonus === "end") || (e.id === BROKEN && e.bonus === "break")) this.left.delete(e.target);
  }
  absorbed(target: string, amount: number | undefined): void {
    const ward = this.left.get(target);
    if (ward && amount) ward.hp -= amount;
  }
  of(target: string, now: number): number {
    const ward = this.left.get(target);
    return ward && ward.until > now ? sparWard(ward.hp) : 0;
  }
  clear(): void {
    this.left.clear();
  }
}
