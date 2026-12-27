// (G8.42 เจ้าของสั่ง 27 ธ.ค. 2026) วาร์ปได้เมื่อออกจากการต่อสู้ครบ WARP_CALM_MS · เจ้าของไฟล์: แชมป์
// เซิร์ฟเวอร์เป็นผู้ตัดสิน ตัวนี้นับไว้ให้ปุ่มในหน้าแผนที่โลกบอกเวลาที่เหลือ
import { startsFight, WARP_CALM_MS } from "@upclass/shared/data/warp.ts";
import { TH } from "./text-th.ts";

export class WarpCalm {
  private until = Number.NEGATIVE_INFINITY;

  /** เราออกท่า (บัฟไม่นับ) */
  acted(moveId: string, now: number): void {
    if (startsFight(moveId)) this.fought(now);
  }

  /** ดาเมจของเราโดนมอน หรือมอนตีเรา (รวมที่หลบได้) */
  fought(now: number): void {
    this.until = now + WARP_CALM_MS;
  }

  /** เซิร์ฟเวอร์ปฏิเสธพร้อมเวลาที่เหลือ: ใช้ค่านั้นแทนที่นับเอง */
  refused(leftMs: number, now: number): void {
    this.until = now + leftMs;
  }

  /** เข้าแมพใหม่ */
  reset(): void {
    this.until = Number.NEGATIVE_INFINITY;
  }

  left(now: number): number {
    return Math.max(0, this.until - now);
  }

  /** ข้อความใต้ปุ่มวาร์ป · undefined = วาร์ปได้ */
  text(now: number, auto: boolean): string | undefined {
    const left = this.left(now);
    if (left <= 0) return undefined;
    const sec = Math.ceil(left / 1000);
    return auto ? TH.atlas.fightingAuto(sec) : TH.atlas.fighting(sec);
  }
}
