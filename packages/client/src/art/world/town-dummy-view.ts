// (G3.12 แชมป์ ทีม E 26 ธ.ค. 2026) หุ่นวัดดาเมจในเมือง: วาดภาพฟ่อนฟางของ Codex ตามไฟล์เดิม
// (art/final/six-fields/props/straw.webp) ไม่แก้และไม่วาดภาพใหม่ · โดนตี = เอนไปทางแรงตีแล้วแกว่งกลับ
// ภาพหุ่นจริง (ยืน / สั่นตอนโดน) ขอไว้ที่ coord/art-request-town-dummy.md มาแล้วเปลี่ยนแค่ url และขนาดในไฟล์นี้
import type { WorldImages } from "./assets.ts";
import { sheetOf } from "./forest-view.ts";
import { calmNow } from "./monster-break.ts";
import { sheetFailed, sheetFraction, sheetReady } from "./sheet-fetch.ts";
import { SlimeView } from "./slime.ts";
import { UNIT } from "./units.ts";

const strawUrl = new URL("../../../../../art/final/six-fields/props/straw.webp", import.meta.url).href;

/** ความสูงในโลก (px) · ตัวละคร ~152 หุ่นจึงสูงราวอก */
const HEIGHT_PX = 118;
/** ฐานฟ่อนเป็นวงรี: จุดยืนอยู่เหนือขอบล่างของภาพเท่านี้ (ส่วนของความสูง) */
const FOOT = 0.09;
const SWAY_S = 0.5;

/** มุมเอนตอนโดน (เรเดียน) ที่ age วินาทีหลังโดน · ฐานอยู่กับที่ ตำแหน่งในห้องไม่เปลี่ยน */
export function dummySway(age: number, power: number, angle: number): number {
  if (!(age >= 0) || age >= SWAY_S) return 0;
  const side = Math.cos(angle) < 0 ? -1 : 1;
  return side * power * 0.3 * Math.cos(age * 26) * (1 - age / SWAY_S) ** 2;
}

export class TownDummyView extends SlimeView {
  private readonly sheet = typeof Image === "undefined" ? undefined : sheetOf(strawUrl);

  override bodyHeight(): number {
    return HEIGHT_PX / UNIT;
  }
  /** ป้ายชื่ออยู่เหนือยอดฟาง */
  override barOffset(): number {
    return this.bodyHeight() + 2;
  }
  override shadowScale(): number {
    return 1.25;
  }
  override artReady(): boolean {
    return sheetReady(this.sheet);
  }
  override artFailed(): boolean {
    return sheetFailed(this.sheet);
  }
  override artProgress(): number {
    return sheetFraction(this.sheet);
  }
  /** เลือดไม่ลด จึงไม่มีหลอด */
  override drawBar(): void {}

  override draw(ctx: CanvasRenderingContext2D, _img: WorldImages, now: number): void {
    const img = this.sheet;
    if (!img?.naturalWidth) return;
    const h = this.bodyHeight();
    const w = (h * img.naturalWidth) / img.naturalHeight;
    const age = now - this.hitAt;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (!calmNow()) ctx.rotate(dummySway(age, this.power, this.knockAngle));
    if (age >= 0 && age < 0.05) ctx.filter = "brightness(1.6)";
    ctx.drawImage(img, -w / 2, -h * (1 - FOOT), w, h);
    ctx.restore();
  }
}
