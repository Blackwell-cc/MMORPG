// (G18.87 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) วาดของประกอบแมพด้วย setTransform ตรง ๆ
// วัดที่ CPU ช้า 4 เท่า (coord/slow-laptop-g1883.md): ของประกอบในเมืองวาดด้วย save, translate, restore ทีละชิ้น 4.4 ms
// (restore อย่างเดียว 3 ms) · ที่นี่: อ่านเมทริกซ์ครั้งเดียว คิดเมทริกซ์ของชิ้นเองตามลำดับเดียวกับ scale/translate ของผืนผ้าใบ
// (a,b,c,d คูณสเกล · e += x·a + y·c · กลับด้าน = a,b ติดลบ) จึงได้ตัวเลขเดียวกันทุกบิต ภาพเดิมทุกพิกเซล
// แล้วคืนเมทริกซ์และ globalAlpha เดิม: สถานะที่ทิ้งไว้ให้ตัวถัดไปเหมือน restore (drawImage ไม่แตะสถานะอื่น)
// เทสต์: test/lighter-map-frame.test.ts (เทียบกับวิธีเดิมบนผืนผ้าใบจำลอง)

/**
 * วาดภาพที่จุด (x, y) ของพิกัดตอนนี้ × unit (ถ้ามี) จุดยึด (ax, ay) ขนาด w × h กลับซ้ายขวาได้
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
  let a = m.a;
  let b = m.b;
  let c = m.c;
  let d = m.d;
  if (unit !== undefined) {
    a *= unit;
    b *= unit;
    c *= unit;
    d *= unit;
  }
  const e = m.e + (x * a + y * c);
  const f = m.f + (x * b + y * d);
  if (flip) {
    a *= -1;
    b *= -1;
  }
  ctx.setTransform(a, b, c, d, e, f);
  const alpha0 = ctx.globalAlpha;
  if (alpha < 1) ctx.globalAlpha = alpha;
  if (src) ctx.drawImage(img, src[0], src[1], src[2], src[3], -ax, -ay, w, h);
  else ctx.drawImage(img, -ax, -ay, w, h);
  if (alpha < 1) ctx.globalAlpha = alpha0;
  ctx.setTransform(m);
}
