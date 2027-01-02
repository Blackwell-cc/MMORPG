// (G6.113 แชมป์ 29 ธ.ค.) เส้นเตือนของท่าที่ไม่ใช่วงกลม: พัด และแนวตรง
// เดิมแนวตรงไม่ถูกวาดเลย ผู้เล่นไม่เห็นว่าท่าพุ่งจะมาทางไหน · สีชุดเดียวกับวงเตือนเดิม ไม่มีภาพใหม่
import type { AreaShape } from "@upclass/shared";
import { toDemo } from "./units.ts";

type Ctx = Pick<CanvasRenderingContext2D, "save" | "restore" | "translate" | "rotate" | "beginPath" | "closePath" | "moveTo" | "rect" | "arc" | "stroke" | "fillRect" | "setLineDash" | "strokeStyle" | "fillStyle" | "lineWidth">;

/** strong = ท่าของบอส: มีพื้นแดงและแถบเต็มตามเวลาที่เหลือ */
export function paintAreaWarning(ctx: Ctx, area: AreaShape, o: { hostile: boolean; progress: number; strong?: boolean }): void {
  if (area.shape === "ellipse") return; // ท่าผู้เล่นมีภาพของตัวเอง
  if(area.shape==="rect" && area.secondAngle!==undefined){
    const {secondAngle,...primary}=area;
    paintAreaWarning(ctx,primary,o);
    paintAreaWarning(ctx,{...primary,angle:secondAngle},o);
    return;
  }
  ctx.save();
  ctx.translate(toDemo(area.x), toDemo(area.y));
  ctx.beginPath();
  if (area.shape === "circle") ctx.arc(0, 0, toDemo(area.radius), 0, Math.PI * 2);
  else {
    ctx.rotate(area.angle);
    if (area.shape === "cone") {
      const start=-area.spread/2,end=area.spread/2,inner=toDemo(area.innerRadius??0);
      ctx.moveTo(inner*Math.cos(start),inner*Math.sin(start));
      ctx.arc(0,0,toDemo(area.radius),start,end);
      if(inner)ctx.arc(0,0,inner,end,start,true);
      ctx.closePath();
    } else {
      const length = toDemo(area.length), width = toDemo(area.width);
      if (o.strong) {
        ctx.fillStyle = "#d6534957";
        ctx.fillRect(0, -width / 2, length, width);
        ctx.fillRect(0, -width / 2, length * Math.min(1, Math.max(0, o.progress)), width);
      }
      ctx.rect(0, -width / 2, length, width);
    }
  }
  ctx.setLineDash(o.strong ? [] : [6, 6]);
  ctx.strokeStyle = o.hostile ? "#ff876ecc" : "#ffe0a6bd";
  ctx.lineWidth = o.strong ? 3.5 : 1.8;
  ctx.stroke();
  ctx.restore();
}
