// ของประกอบบนแมพในตัววาดภาพจริง · เจ้าของไฟล์: หัวหน้า (12 ธ.ค. 2026)
//
// ภาพของประกอบแยกชิ้นมาจาก manifest ของ Codex ผ่าน MapArt (map-art.ts)
// ของแต่ละชิ้นถูกเรียงหน้าหลังกับตัวละครตามจุดยึดที่โคน (ตัวที่ยืนล่างกว่าบังของที่อยู่บนกว่า)
//
// ?debug=collide วาดเส้นขอบชนทับภาพทุกอย่าง (เฉพาะที่อยู่ในกล้อง) ไว้เทียบว่าขอบชนตรงกับภาพหรือไม่
// ฉากส่งผังและโลกชนมาให้ผ่าน WorldRenderer.setMapLayout (ตัววาดไม่ตัดสินการชนเอง)
import { propDefsOf, type MapLayout } from "@upclass/shared/data/maps.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { MapArt } from "./map-art.ts";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** draw(ctx, unit): unit = สเกลที่ชิ้นคูณก่อนวาด (world.ts ส่ง 1/UNIT) แทนการห่อ save/scale/restore */
export type Sortable = { y: number; draw: (ctx: CanvasRenderingContext2D, unit?: number) => void };

export class PropLayer {
  constructor(
    readonly layout: MapLayout,
    private readonly collision: CollisionWorld,
    private readonly showColliders: boolean,
    readonly art: MapArt | undefined,
  ) {}

  /**
   * ของที่ต้องเรียงลึกกับตัวละคร พิกัดเป็นพิกเซลโลก
   * ผังที่วาดติดพื้นแล้ว หรือแมพที่ยังไม่มีภาพแยกชิ้น จะไม่ถูกส่งออกมา
   */
  sortables(view: Rect, focus: { x: number; y: number } | undefined, nowMs: number): Sortable[] {
    if (!this.art) return [];
    return this.art.depthSortables(view, focus, nowMs);
  }

  /** เส้นขอบชน (?debug=collide) ctx อยู่ในพิกัดพิกเซลโลก วาดเฉพาะชิ้นที่อยู่ในกล้อง */
  drawColliders(ctx: CanvasRenderingContext2D, view: Rect): void {
    if (!this.showColliders) return;
    const pad = 40;
    const x0 = view.x - pad;
    const y0 = view.y - pad;
    const x1 = view.x + view.width + pad;
    const y1 = view.y + view.height + pad;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ff3b6b";
    ctx.fillStyle = "#ff3b6b33";
    for (const c of this.collision.circles) {
      if (c.x + c.r < x0 || c.x - c.r > x1 || c.y + c.r < y0 || c.y - c.r > y1) continue;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const b of this.collision.rects) {
      if (b.x1 < x0 || b.x0 > x1 || b.y1 < y0 || b.y0 > y1) continue;
      ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    }
    const s = this.layout.spawn;
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "#5fd1ff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.clearRadius, 0, Math.PI * 2);
    ctx.stroke();
    // จุดเชื่อมแมพ (ยังไม่เปิด) วงสีทอง
    ctx.strokeStyle = "#ffd86b";
    for (const l of this.layout.links ?? []) {
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.font = "600 13px Prompt, Tahoma, sans-serif";
    ctx.fillStyle = "#fffaf0";
    ctx.strokeStyle = "#302128";
    ctx.lineWidth = 3;
    for (const p of this.layout.props) {
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      const label = propDefsOf(this.layout)[p.id]?.label ?? p.id;
      ctx.strokeText(label, p.x + 6, p.y - 6);
      ctx.fillText(label, p.x + 6, p.y - 6);
    }
    for (const l of this.layout.links ?? []) {
      const text = l.to ? `${l.label} → ${l.to}` : `${l.label} (ยังไม่เปิด)`;
      ctx.strokeText(text, l.x + l.radius + 6, l.y);
      ctx.fillText(text, l.x + l.radius + 6, l.y);
    }
    ctx.restore();
  }
}
