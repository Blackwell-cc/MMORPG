// เครื่องมือวาดของ HUD V34 คัดจากงานของ Codex แบบคงสีและรูปทรงเดิม · เจ้าของไฟล์: ลูกทีม ค
// ต้นฉบับ: previews/field-hud/screen.mjs (grad box oval txt num icon badge bar clip)
//          previews/field-hud/hud32.mjs (shell sprig) ที่ codex/minimap-classic-v62 @ 233379a
// โหมด compact ของ Codex ใช้ฟอนต์ Prompt: ตัวหนา 700 เป็น 600 ตัวธรรมดา 400 เป็น 500

export const INK = "#36251e";
export const CREAM = "#fff1ce";
export const WHITE = "#fffaf0";
export const DARK = "#102e32";
export const BRASS = "#e6b865";
export const GOLD = "#ffe1a0";

export const HUD_FONT = "Prompt";

/** ตารางตัด icons.png 5×5 ของ Codex (screen.mjs) */
const ICON_XS = [3, 252, 503, 746, 986, 1253] as const;
const ICON_YS = [4, 259, 515, 756, 1006, 1253] as const;

/** หมายเลขไอคอนใน icons.png ที่ HUD ใช้ (นับซ้ายไปขวา บนลงล่าง เริ่ม 0) */
export const ICON = {
  bag: 0,
  crossedSwords: 1,
  /** ม้วนกระดาษ ใช้กับตัวติดตามภารกิจ */
  scroll: 2,
  map: 3,
  party: 4,
  guild: 5,
  mail: 6,
  market: 7,
  settings: 8,
  coin: 9,
  gift: 10,
  calendar: 11,
  trophy: 12,
  huntBook: 13,
  chest: 14,
  /** รองเท้ามีปีก (V34 ช่อง Q = Dash) */
  boot: 17,
  flameSword: 20,
  /** ลูกศรวน ปุ่ม AUTO */
  auto: 23,
  /** หัวใจ (G4.62 บัฟพักในเมือง) */
  heart: 24,
} as const;

type Fill = string | CanvasGradient;
type Radii = number | number[];

export function fontSpec(size: number, weight: 500 | 600 = 600): string {
  return `${weight} ${size}px ${HUD_FONT},Tahoma,sans-serif`;
}

export function makePaint(c: CanvasRenderingContext2D, icons: CanvasImageSource | undefined) {
  const pi = Math.PI;
  function grad(y: number, h: number, a: string, b: string): CanvasGradient {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function box(x: number, y: number, w: number, h: number, r: Radii, fill?: Fill, edge = "", lw = 2): void {
    c.beginPath();
    c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function oval(x: number, y: number, w: number, h: number, fill?: Fill | null, edge = "", lw = 2): void {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, pi * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  /** ข้อความแบบ txt ของ Codex: weight 400 ในต้นฉบับเป็น 500 อย่างอื่นเป็น 600 */
  function txt(s: string, x: number, y: number, n = 18, col: string = INK, align: CanvasTextAlign = "center", stroke = 0, weight: 500 | 600 = 600): void {
    c.font = fontSpec(n, weight);
    c.textAlign = align;
    c.textBaseline = "middle";
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = "#302128";
      c.strokeText(s, x, y);
    }
    c.fillStyle = col;
    c.fillText(s, x, y);
  }
  const num = (s: string, x: number, y: number, n = 18, col: string = WHITE, align: CanvasTextAlign = "center", stroke = 0) =>
    txt(s, x, y, n, col, align, stroke, 600);
  function measure(s: string, n: number, weight: 500 | 600 = 600): number {
    c.font = fontSpec(n, weight);
    return c.measureText(s).width;
  }
  /** ตัดท้ายด้วย … ถ้ายาวเกินที่ว่าง (ชื่อตัวละครยาว) */
  function fit(s: string, n: number, maxWidth: number, weight: 500 | 600 = 600): string {
    if (measure(s, n, weight) <= maxWidth) return s;
    const chars = [...s];
    while (chars.length > 1 && measure(`${chars.join("")}…`, n, weight) > maxWidth) chars.pop();
    return `${chars.join("")}…`;
  }
  function icon(i: number, x: number, y: number, size: number): void {
    if (!icons) return;
    const a = i % 5;
    const b = Math.floor(i / 5);
    const sx = ICON_XS[a]!;
    const sy = ICON_YS[b]!;
    const w = ICON_XS[a + 1]! - sx;
    const h = ICON_YS[b + 1]! - sy;
    c.drawImage(icons, sx, sy, w, h, x - size / 2, y - size / 2, size, size);
  }
  function bar(x: number, y: number, w: number, h: number, p: number, a: string, b: string): void {
    box(x, y, w, h, h / 2, "#3a3032", INK, 2);
    const f = (w - 4) * Math.min(1, Math.max(0, p));
    if (f <= 0) return;
    box(x + 2, y + 2, f, h - 4, h / 2, grad(y, h, a, b));
    box(x + 5, y + 3, Math.max(1, f - 7), Math.max(1, h * 0.18), 4, "#ffffff61");
  }
  function clip(x: number, y: number, w: number, h: number, r: Radii, fn: () => void): void {
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.clip();
    fn();
    c.restore();
  }
  const line = (x: number, y: number, X: number, Y: number, color: string, w = 1) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  };
  /** กรอบเขียวสนขอบทองของ hud32.mjs */
  function shell(x: number, y: number, w: number, h: number, fill: Fill = DARK, r = 18): void {
    c.save();
    c.shadowColor = "#11241eb0";
    c.shadowBlur = 9;
    c.shadowOffsetY = 4;
    box(x, y, w, h, [r, 7, r, 7], DARK, "#172526", 3);
    c.restore();
    box(x + 1, y + 1, w - 2, h - 2, [r, 6, r, 6], grad(y, h, "#ffe5a0", "#a06e36"));
    box(x + 4, y + 4, w - 8, h - 8, [r - 3, 4, r - 3, 4], fill, DARK, 1.5);
  }
  /** ช่อใบไม้มุมกรอบของ hud32.mjs */
  function sprig(x: number, y: number, side = 1, s = 1): void {
    c.save();
    c.translate(x, y);
    c.scale(side * s, s);
    for (const [a, k, color] of [
      [-0.83, 0.8, "#9ece76"],
      [-0.29, 1, "#46aa82"],
      [0.32, 0.68, "#a0d66f"],
    ] as const) {
      c.save();
      c.rotate(a);
      c.scale(k, k);
      const leaf = new Path2D("M0 0 Q-1 -19 29 -15 Q22 7 0 0");
      c.fillStyle = color;
      c.fill(leaf);
      c.strokeStyle = DARK;
      c.lineWidth = 2;
      c.stroke(leaf);
      line(2, -1, 19, -10, "#e7f7a7", 1.5);
      c.restore();
    }
    oval(0, 0, 5, 5, BRASS, INK, 1.5);
    oval(-1, -1, 2, 2, CREAM);
    c.restore();
  }
  return { c, pi, grad, box, oval, txt, num, measure, fit, icon, bar, clip, shell, sprig };
}

export type Paint = ReturnType<typeof makePaint>;
