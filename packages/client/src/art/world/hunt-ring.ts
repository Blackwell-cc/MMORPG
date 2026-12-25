// (G12.21 แชมป์ ทีม G) วาดวงระยะล่าของ AUTO บนพื้น: พิกัดโลกบนแคนวาสเดียวกับพื้น ใต้ตัวละครและวงเตือน
// เส้นหนาเป็นพิกเซลจอเท่าเดิมทุกระดับซูม · สีครีมและเขียวเข้มชุดเดียวกับกรอบมุมกล้องบนมินิแมป · ไม่ใช้ภาพ
import { ringOnView, type HuntRing } from "../../logic/hunt-ring.ts";

type Box = { x: number; y: number; width: number; height: number };

export function paintHuntRing(ctx: CanvasRenderingContext2D, ring: HuntRing, view: Box, zoom: number): void {
  const seen = ringOnView(ring, view);
  // ทั้งจออยู่ในวง: ไม่มีอะไรให้วาด (แถบปรับระยะบอกเป็นข้อความ และวงเต็มอยู่บนมินิแมป)
  if (seen === "within" || (seen === "outside" && !ring.strong)) return;
  const px = 1 / (zoom > 0 ? zoom : 1);
  ctx.save();
  if (ring.strong) {
    // นอกวงมืดลง: เห็นทันทีว่า AUTO ไม่ออกไปตรงไหน · เผื่อขอบ 24 หน่วยสำหรับฉากสั่น
    ctx.beginPath();
    ctx.rect(view.x - 24, view.y - 24, view.width + 48, view.height + 48);
    if (seen === "line") ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = "#04121899";
    ctx.fill("evenodd");
  }
  if (seen === "line") {
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.globalAlpha = ring.strong ? 1 : 0.38;
    ctx.strokeStyle = "#16392fcc";
    ctx.lineWidth = (ring.strong ? 7 : 4) * px;
    ctx.stroke();
    ctx.strokeStyle = "#ffe9a8";
    ctx.lineWidth = (ring.strong ? 3.5 : 2) * px;
    ctx.stroke();
  }
  ctx.restore();
}
