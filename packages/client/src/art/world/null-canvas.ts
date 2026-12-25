/**
 * (G18.86 ผู้เล่นนอกจอ) canvas เปล่า: ทุกคำสั่งวาดไม่ทำอะไร ค่าที่อ่านกลับเป็นค่าตั้งต้น
 * ผู้เล่นที่อยู่นอกกล้องเรียกทางวาดเดิม (world.drawWarrior) ด้วย canvas นี้: สถานะที่ตัววาดเดินไป
 * (รอบเดิน เท้า ท่าสกิล ท่าธนู เวลาโดนตี การเริ่มโหลดภาพ) จึงเหมือนตอนวาดจริงทุกอย่าง ข้ามแค่งานวาด
 * ตัววาดที่ทำงานหนัก (โครง V99g) ถาม isNullCanvas แล้วหยุดหลังเดินสถานะครบ
 */

/** คำสั่งของ CanvasRenderingContext2D (ใช้ตอนไม่มีต้นแบบให้อ่าน เช่นในเทสต์บน node) */
const METHODS = [
  "save", "restore", "reset", "scale", "rotate", "translate", "transform", "setTransform", "resetTransform",
  "beginPath", "closePath", "moveTo", "lineTo", "bezierCurveTo", "quadraticCurveTo", "arc", "arcTo", "ellipse", "rect", "roundRect",
  "fill", "stroke", "clip", "fillRect", "strokeRect", "clearRect", "fillText", "strokeText", "drawImage", "putImageData",
  "setLineDash", "drawFocusIfNeeded",
];

const noop = (): void => {};

function matrix(): DOMMatrix {
  if (typeof DOMMatrix !== "undefined") return new DOMMatrix();
  return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, is2D: true, isIdentity: true } as DOMMatrix;
}

const gradient = { addColorStop: noop } as unknown as CanvasGradient;

/** คำสั่งที่ต้องส่งค่ากลับ: ค่าตั้งต้นของ canvas ใหม่ */
const RETURNS: Record<string, unknown> = {
  getTransform: matrix,
  measureText: (text: string) => ({
    width: 0,
    actualBoundingBoxLeft: 0,
    actualBoundingBoxRight: 0,
    actualBoundingBoxAscent: 0,
    actualBoundingBoxDescent: 0,
    fontBoundingBoxAscent: 0,
    fontBoundingBoxDescent: 0,
    alphabeticBaseline: 0,
    text,
  }),
  createLinearGradient: () => gradient,
  createRadialGradient: () => gradient,
  createConicGradient: () => gradient,
  createPattern: () => null,
  isPointInPath: () => false,
  isPointInStroke: () => false,
  getLineDash: () => [],
  getContextAttributes: () => ({ alpha: true, desynchronized: false, colorSpace: "srgb", willReadFrequently: false }),
  createImageData: (w: number | ImageData, h?: number) => {
    const width = typeof w === "number" ? Math.abs(w) : w.width;
    const height = typeof w === "number" ? Math.abs(h ?? 0) : w.height;
    return { width, height, data: new Uint8ClampedArray(width * height * 4), colorSpace: "srgb" };
  },
  getImageData: (_x: number, _y: number, w: number, h: number) => ({
    width: Math.abs(w),
    height: Math.abs(h),
    data: new Uint8ClampedArray(Math.abs(w * h) * 4),
    colorSpace: "srgb",
  }),
  isContextLost: () => false,
};

/** ค่าตั้งต้นของ canvas ใหม่ (สเปก HTML) */
const DEFAULTS: Record<string, unknown> = {
  globalAlpha: 1,
  globalCompositeOperation: "source-over",
  filter: "none",
  imageSmoothingEnabled: true,
  imageSmoothingQuality: "low",
  strokeStyle: "#000000",
  fillStyle: "#000000",
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  shadowBlur: 0,
  shadowColor: "rgba(0, 0, 0, 0)",
  lineWidth: 1,
  lineCap: "butt",
  lineJoin: "miter",
  miterLimit: 10,
  lineDashOffset: 0,
  font: "10px sans-serif",
  textAlign: "start",
  textBaseline: "alphabetic",
  direction: "inherit",
  letterSpacing: "0px",
  wordSpacing: "0px",
  fontKerning: "auto",
  fontStretch: "normal",
  fontVariantCaps: "normal",
  textRendering: "auto",
  canvas: { width: 0, height: 0 },
};

function build(): CanvasRenderingContext2D {
  const out: Record<string, unknown> = { ...DEFAULTS };
  for (const name of METHODS) out[name] = noop;
  // ในเบราว์เซอร์: ทุกคำสั่งของต้นแบบจริง (รวมที่เพิ่มในเบราว์เซอร์รุ่นใหม่) จะได้ไม่มีคำสั่งไหนหายแล้วโยน error
  const proto = typeof CanvasRenderingContext2D !== "undefined" ? CanvasRenderingContext2D.prototype : undefined;
  if (proto) {
    for (const name of Object.getOwnPropertyNames(proto)) {
      if (name === "constructor") continue;
      const d = Object.getOwnPropertyDescriptor(proto, name);
      if (d && typeof d.value === "function") out[name] = noop;
      else if (d?.get && !(name in out)) out[name] = undefined;
    }
  }
  Object.assign(out, RETURNS);
  return out as unknown as CanvasRenderingContext2D;
}

/** canvas เปล่าตัวเดียวทั้งเกม (ค่าที่ตัววาดตั้งค้างไว้ไม่มีผลกับภาพ) */
export const NULL_CTX: CanvasRenderingContext2D = build();

/** ctx นี้คือ canvas เปล่าไหม (ตัววาดหนักหยุดหลังเดินสถานะ) */
export const isNullCanvas = (ctx: unknown): boolean => ctx === NULL_CTX;
