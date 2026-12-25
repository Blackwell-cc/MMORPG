// (G9.98 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ห้องทดสอบเท่านั้น (tools/e2e/test-server.mts --gate-short <px>): บังคับเคส G9.96
// เครื่องผู้เล่นเดินถึงวงประตูแล้ว แต่ตำแหน่งของห้องหยุดนอกวง (ลื่นเสา คำสั่งเดินมาช้า) → ประตูไม่เริ่ม
// ครั้งแรกต่อการเข้าห้อง: ระหว่างผู้เล่นยังกดเดินในแถบรัศมี + px ของวงที่มีปลายทาง ตัวตรวจประตูเห็นจุดกั้นนอกวง (ตัวผู้เล่นเดินต่อจริง
// เครื่องผู้เล่นจึงเดินถึงปลายทางของตัวเอง) · หยุดกดในแถบ = ห้องวางผู้เล่นที่จุดกั้น (ห่างกลางวง รัศมี + px) แล้วปล่อย เดินครั้งต่อไปเข้าวงได้
// การดึงกลับของเครื่องผู้เล่น (correctionRate 8) ทำให้กั้นระหว่างเดินกลายเป็น "ทางถูกกีดขวาง" ไม่ใช่เคส G9.96 จึงกั้นตอนหยุดเท่านั้น
// เซิร์ฟเวอร์จริงไม่ตั้งค่านี้ (TownRoomConfig.gateShortPx ว่าง = ไม่มีผล)
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";

export class GateShort {
  readonly #released = new Set<string>();

  constructor(
    readonly px: number,
    private readonly layout: Pick<MapLayout, "links">,
  ) {}

  /**
   * หลังเดินแต่ละรอบ · moving = ผู้เล่นยังกดเดิน · คืนตำแหน่งที่ให้ LinkWatcher.update ตรวจ
   * หยุดกดในแถบ: p ถูกย้ายไปจุดกั้นจริง (ตำแหน่งของห้อง) และคืน p
   */
  seen(playerId: string, p: Point, moving: boolean): Point {
    if (this.#released.has(playerId)) return p;
    for (const link of this.layout.links ?? []) {
      if (link.to === null) continue;
      const dx = p.x - link.x, dy = p.y - link.y, d = Math.hypot(dx, dy), keep = link.radius + this.px;
      if (d >= keep) continue;
      const stop = d > 0 ? { x: link.x + (dx / d) * keep, y: link.y + (dy / d) * keep } : { x: link.x, y: link.y + keep };
      if (moving) return stop;
      p.x = stop.x;
      p.y = stop.y;
      this.#released.add(playerId);
      return p;
    }
    return p;
  }

  /** ผู้เล่นออกจากห้อง: มาใหม่ถูกกั้นอีกครั้ง */
  forget(playerId: string): void {
    this.#released.delete(playerId);
  }
}
