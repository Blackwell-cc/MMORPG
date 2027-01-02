/**
 * (G5.91 แชมป์ 25 ธ.ค. 2026 · เจ้าของขอเอฟเฟกต์นี้เอง) แสงเปลี่ยนอาชีพ: ลำแสงลงจากฟ้าบนหัว สว่างสุดตอนสลับชุด แล้วจาง
 * วาดด้วยโค้ด แนวเดียวกับแสงเลเวลอัป (paintAscension ของ Codex: วงพื้น ประกาย สีอุ่น) แต่เป็นเสาแสงยาวจากฟ้า
 * หน่วยเดโมรอบเท้า (x, y) · back = หลังตัว (เสาแสง วงพื้น) · front = หน้าตัว (แสงวาบตอนสลับ ประกายลอยขึ้น)
 * จังหวะจาก logic/class-change.ts (rise ลำแสงลง · holding ค้างรอภาพ · after วินาทีหลังสลับ)
 * CALM: ไม่มีแสงวาบ ไม่สั่น ความสว่างครึ่งหนึ่ง
 */
import { CLASS_FX, type ClassFxView, type JobKey } from "../../logic/class-change.ts";

type Ctx = CanvasRenderingContext2D;

/** สีต่ออาชีพ: [แกนกลาง, ขอบ, ประกาย] */
const TINT: Record<JobKey, readonly [string, string, string]> = {
  warrior: ["255,244,196", "255,176,72", "255,214,120"],
  assassin: ["255,226,198", "186,69,99", "220,144,225"],
  archer: ["236,255,214", "112,214,120", "196,255,150"],
  "soul-binder": ["222,191,255","137,80,205","107,235,219"],
  cleric: ["255,255,244", "255,197,82", "255,236,175"],
  mage: ["236,236,255", "132,150,255", "196,176,255"],
  novice: ["255,250,220", "255,220,140", "255,240,180"],
};
/** เสาแสงสูงจากเท้า (พ้นขอบจอบนเสมอที่ซูมปกติ) */
const SKY = 1200;

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const out = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const rgba = (rgb: string, a: number) => `rgba(${rgb},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

/** ความแรงรวมของแสงตอนนี้ 0–1 (ลงมา → ค้าง → จาง) */
export function classFxStrength(v: ClassFxView): number {
  if (v.after === undefined) return v.holding ? 0.86 + 0.14 * Math.sin(v.t * 7) : 0.35 + 0.65 * out(v.rise);
  return 1 - smooth(v.after / CLASS_FX.afterS);
}

export function paintClassChange(c: Ctx, x: number, y: number, v: ClassFxView, front: boolean, calm: boolean): void {
  const [core, edge, spark] = TINT[v.to];
  const k = classFxStrength(v) * (calm ? 0.5 : 1);
  if (k <= 0.001) return;
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = "lighter";
  if (!front) {
    // เสาแสง: ปลายล่างไล่จากฟ้าลงมาถึงเท้าตอน rise = 1 · หลังสลับกว้างขึ้นนิดแล้วจาง
    const bottom = -SKY + (SKY + 8) * out(v.rise);
    const width = (v.after === undefined ? 34 + 10 * out(v.rise) : 44 + 26 * out(v.after / 0.5)) * (calm ? 0.8 : 1);
    const beam = c.createLinearGradient(-width, 0, width, 0);
    // ฮาโลกว้าง (พื้นสว่างในเมืองกลืนแสงบาง ๆ) → ลำแสงหลัก → แกนขาว
    const halo = c.createLinearGradient(-width * 2.4, 0, width * 2.4, 0);
    halo.addColorStop(0, rgba(edge, 0));
    halo.addColorStop(0.5, rgba(edge, 0.3 * k));
    halo.addColorStop(1, rgba(edge, 0));
    c.fillStyle = halo;
    c.fillRect(-width * 2.4, -SKY, width * 4.8, bottom + SKY);
    beam.addColorStop(0, rgba(edge, 0));
    beam.addColorStop(0.25, rgba(edge, 0.5 * k));
    beam.addColorStop(0.5, rgba(core, 0.95 * k));
    beam.addColorStop(0.75, rgba(edge, 0.5 * k));
    beam.addColorStop(1, rgba(edge, 0));
    c.fillStyle = beam;
    c.fillRect(-width, -SKY, width * 2, bottom + SKY);
    const line = width * 0.22;
    const coreLine = c.createLinearGradient(-line, 0, line, 0);
    coreLine.addColorStop(0, rgba("255,255,255", 0));
    coreLine.addColorStop(0.5, rgba("255,255,255", 0.9 * k));
    coreLine.addColorStop(1, rgba("255,255,255", 0));
    c.fillStyle = coreLine;
    c.fillRect(-line, -SKY, line * 2, bottom + SKY);
    // ปลายเสาที่กำลังลง: หัวแสงสว่าง
    if (v.after === undefined && v.rise < 1) {
      const head = c.createRadialGradient(0, bottom, 0, 0, bottom, width * 1.6);
      head.addColorStop(0, rgba(core, 0.9 * k));
      head.addColorStop(1, rgba(edge, 0));
      c.fillStyle = head;
      c.fillRect(-width * 1.6, bottom - width * 1.6, width * 3.2, width * 3.2);
    }
    // วงพื้น: ขึ้นเมื่อแสงถึงเท้า · หลังสลับคลื่นวงขยายออก
    const ground = v.after === undefined ? smooth((v.rise - 0.7) / 0.3) : 1;
    if (ground > 0) {
      const pulse = calm ? 1 : 1 + 0.06 * Math.sin(v.t * 9);
      const rx = 78 * pulse, ry = rx * 0.28;
      const pool = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      pool.addColorStop(0, rgba(core, 0.55 * k * ground));
      pool.addColorStop(0.6, rgba(edge, 0.3 * k * ground));
      pool.addColorStop(1, rgba(edge, 0));
      c.save();
      c.scale(1, ry / rx);
      c.fillStyle = pool;
      c.beginPath();
      c.arc(0, 0, rx, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.strokeStyle = rgba(core, 0.7 * k * ground);
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, 0, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
      c.stroke();
      if (v.after !== undefined && !calm) {
        const wave = out(v.after / 0.7), r = 60 + 150 * wave;
        c.strokeStyle = rgba(spark, 0.85 * (1 - wave));
        c.lineWidth = 3.2;
        c.beginPath();
        c.ellipse(0, 0, r, r * 0.28, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
  } else {
    // แสงวาบตอนสลับ: ครอบตัวทั้งตัว 0.3 วินาทีแรก
    if (v.after !== undefined && !calm) {
      const flash = 1 - smooth(v.after / 0.32);
      if (flash > 0) {
        const glow = c.createRadialGradient(0, -110, 0, 0, -110, 190);
        glow.addColorStop(0, rgba("255,255,255", 0.95 * flash));
        glow.addColorStop(0.45, rgba(core, 0.6 * flash));
        glow.addColorStop(1, rgba(edge, 0));
        c.fillStyle = glow;
        c.fillRect(-190, -300, 380, 380);
      }
    }
    // ประกายลอยขึ้นรอบตัว: ระหว่างค้างรอและหลังสลับ
    if (v.holding || v.after !== undefined) {
      const n = calm ? 6 : 18;
      const base = v.after ?? v.t;
      for (let j = 0; j < n; j++) {
        const f = ((base * (0.55 + (j % 5) * 0.09) + j * 0.137) % 1);
        const side = j % 2 ? 1 : -1;
        const px = side * (16 + ((j * 37) % 58)) * (0.7 + 0.3 * Math.sin(j + base * 3));
        const py = -10 - f * (180 + ((j * 53) % 90));
        const r = (1.6 + (j % 3)) * (1 - f);
        const a = k * (1 - f) * 0.9;
        const dot = c.createRadialGradient(px, py, 0, px, py, r * 3.2);
        dot.addColorStop(0, rgba("255,255,240", a));
        dot.addColorStop(0.4, rgba(spark, a * 0.7));
        dot.addColorStop(1, rgba(spark, 0));
        c.fillStyle = dot;
        c.fillRect(px - r * 3.2, py - r * 3.2, r * 6.4, r * 6.4);
      }
    }
  }
  c.restore();
}
