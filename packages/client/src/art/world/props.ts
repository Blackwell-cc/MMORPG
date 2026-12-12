// ของประกอบบนแมพ (ต้นไม้ หิน รั้ว ลำธาร) ในตัววาดภาพจริง · เจ้าของไฟล์: หัวหน้า (12 ธ.ค. 2026)
//
// ตอนนี้ผังเป็นแบบชั่วคราว (MapLayout.paintedInGround = true) ภาพของประกอบวาดติดอยู่ในพื้นแล้ว จึงไม่วาดซ้ำ
// พอ Codex ส่งพื้นล้วนกับภาพของประกอบแยกชิ้น (coord/codex-request-v63.md ข้อ P1) ให้ลงทะเบียนภาพใน PROP_ART
// แล้วของแต่ละชิ้นจะถูกเรียงหน้าหลังกับตัวละครตามจุดยึดที่โคน (ตัวที่ยืนล่างกว่าบังของที่อยู่บนกว่า)
//
// ?debug=collide วาดเส้นขอบชนทุกชิ้นทับพื้น ไว้เทียบว่าขอบชนตรงกับภาพหรือไม่
import { PROP_DEFS, type MapLayout, type PropPlacement } from "@upclass/shared/data/maps.ts";
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";

/** ภาพของประกอบ 1 ชนิด ตามช่องใน sprite manifest ที่ขอ Codex (file, anchor, worldHeight) */
export interface PropArt {
  image: CanvasImageSource;
  /** จุดยึดที่โคนในภาพต้นฉบับ (พิกเซลภาพ) */
  anchorX: number;
  anchorY: number;
  /** ความสูงภาพต้นฉบับ (พิกเซลภาพ) */
  height: number;
  /** ความสูงที่แสดงในเกม (พิกเซลโลก) */
  worldHeight: number;
}

/** ยังว่าง: รอภาพของประกอบจาก Codex */
export const PROP_ART: Partial<Record<string, PropArt>> = {};

export function debugFlags(search: string): Set<string> {
  return new Set((new URLSearchParams(search).get("debug") ?? "").split(",").filter(Boolean));
}

export class PropLayer {
  readonly collision: CollisionWorld;

  constructor(
    readonly layout: MapLayout,
    private readonly showColliders: boolean,
  ) {
    this.collision = compileCollision(layout);
  }

  /**
   * ของที่ต้องเรียงลึกกับตัวละคร พิกัดเป็นพิกเซลโลก
   * ผังที่วาดติดพื้นแล้ว หรือของที่ยังไม่มีภาพ จะไม่ถูกส่งออกมา
   */
  sortables(view: { x: number; y: number; width: number; height: number }): Array<{ y: number; draw: (ctx: CanvasRenderingContext2D) => void }> {
    if (this.layout.paintedInGround) return [];
    const out: Array<{ y: number; draw: (ctx: CanvasRenderingContext2D) => void }> = [];
    for (const p of this.layout.props) {
      const art = PROP_ART[p.id];
      if (!art || !inView(p, art, view)) continue;
      out.push({ y: p.y, draw: (ctx) => drawProp(ctx, p, art) });
    }
    return out;
  }

  /** เส้นขอบชน (?debug=collide) ctx อยู่ในพิกัดพิกเซลโลก */
  drawColliders(ctx: CanvasRenderingContext2D): void {
    if (!this.showColliders) return;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ff3b6b";
    ctx.fillStyle = "#ff3b6b33";
    for (const c of this.collision.circles) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const b of this.collision.rects) {
      ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    }
    const s = this.layout.spawn;
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "#5fd1ff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.clearRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = "600 13px Prompt, Tahoma, sans-serif";
    ctx.fillStyle = "#fffaf0";
    ctx.strokeStyle = "#302128";
    ctx.lineWidth = 3;
    for (const p of this.layout.props) {
      const label = PROP_DEFS[p.id]?.id.replace("temp.", "") ?? p.id;
      ctx.strokeText(label, p.x + 6, p.y - 6);
      ctx.fillText(label, p.x + 6, p.y - 6);
    }
    ctx.restore();
  }
}

function inView(p: PropPlacement, art: PropArt, view: { x: number; y: number; width: number; height: number }): boolean {
  const h = art.worldHeight;
  const w = h * 1.5;
  return p.x + w > view.x && p.x - w < view.x + view.width && p.y > view.y && p.y - h < view.y + view.height;
}

function drawProp(ctx: CanvasRenderingContext2D, p: PropPlacement, art: PropArt): void {
  const s = art.worldHeight / art.height;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.flip ? -s : s, s);
  ctx.drawImage(art.image, -art.anchorX, -art.anchorY);
  ctx.restore();
}
