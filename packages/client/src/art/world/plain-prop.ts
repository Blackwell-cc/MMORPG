// (G18.87 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) วาดของประกอบแมพโดยไม่ save/restore ทีละชิ้น
// วัดที่ CPU ช้า 4 เท่า (coord/slow-laptop-g1883.md): ของประกอบในเมืองวาดด้วย save, translate, restore ทีละชิ้น 4.4 ms
// (restore อย่างเดียว 3 ms: คัดลอกสถานะทั้งก้อน) · ที่นี่: อ่านเมทริกซ์ก่อน แล้ว scale/translate/กลับด้าน ลำดับเดิมทุกคำสั่ง
// วาดภาพ แล้วคืนเมทริกซ์ด้วย setTransform (ตัวเลขหกตัว) และคืน globalAlpha เดิม: สถานะที่ทิ้งไว้ให้ตัวถัดไปเหมือน restore
// ทำไมไม่คิดเมทริกซ์เองแล้ว setTransform ครั้งเดียว: Chrome ปัดตัวเลขของ setTransform เป็น float 32 บิต ส่วน scale/translate
// ไปรวมกันทีหลังแบบ float ตามลำดับคำสั่ง เมทริกซ์จึงต่างกันราว 0.00001 px และขอบภาพที่ลบรอยหยักต่างกัน ±1
// (tools/e2e/map-edge-walk.mjs --detail: 5 ใน 45 ชิ้นในเมือง) · คำสั่งเดิมลำดับเดิม = ภาพเดิมทุกพิกเซล
// เทสต์: test/lighter-map-frame.test.ts (เทียบกับวิธีเดิมบนผืนผ้าใบจำลอง) · ในหน้าเกมจริง: __upclassPropPixels (DEV)

/**
 * วาดภาพที่จุด (x, y) ของพิกัดตอนนี้ × unit (ถ้ามี) จุดยึด (ax, ay) ขนาด w × h กลับซ้ายขวาได้ ความทึบ alpha
 * เท่ากับ save → scale(unit) → globalAlpha = alpha (ถ้า < 1) → translate(x, y) → scale(-1, 1) (flip) → drawImage → restore
 * src = กรอบในภาพ (sx, sy, sw, sh) ของแผ่นท่า
 */
export function drawPlainProp(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  x: number,
  y: number,
  flip: boolean,
  ax: number,
  ay: number,
  w: number,
  h: number,
  alpha: number,
  unit?: number,
  src?: readonly [number, number, number, number],
): void {
  const m = ctx.getTransform();
  if (unit !== undefined) ctx.scale(unit, unit);
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const alpha0 = ctx.globalAlpha;
  if (alpha < 1) ctx.globalAlpha = alpha;
  if (src) ctx.drawImage(img, src[0], src[1], src[2], src[3], -ax, -ay, w, h);
  else ctx.drawImage(img, -ax, -ay, w, h);
  if (alpha < 1) ctx.globalAlpha = alpha0;
  // six numbers (slow-laptop cpu4 town: setTransform(m) with the DOMMatrix 3.56 ms a frame, six numbers 3.13 ms; main's
  // restore 2.99 + save 0.25 ms: putting the matrix back costs about the same in Chrome either way)
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
}
