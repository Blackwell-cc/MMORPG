/**
 * (G18.93 แชมป์ · หัวหน้าสั่ง 25 ธ.ค. 2026) วาดตัวละครที่ต้องผ่าน filter สี (สะดุ้งตอนโดน ล้ม เลือดหมด แสงขาวตอนโดน)
 * ด้วยแผ่นรอง (plate) แผ่นเดียว แทนการตั้ง ctx.filter ครอบการวาดทั้งตัว
 *
 * ทำไม: filter ของ canvas 2D มีผลทีละคำสั่งวาด · ตัว V99g วาดหลายร้อยชิ้น = Chrome เปิดชั้น (saveLayer) หลายร้อยชั้นต่อเฟรม
 *   trace รอบ 7: โดนตีครั้งแรกหลังว่างนาน ชั้นพวกนี้ต้องสร้าง texture ชั่วคราวใหม่ 30–43 ms (Warrior Y 54–75 ms)
 *   ล้ม/เลือดหมดค้างได้นาน = หลายร้อยชั้นทุกเฟรมตลอดช่วงนั้น
 * วิธี: ชิ้นที่ผสมแบบปกติ (source-over) วาดลงแผ่น (ไม่มี filter · ความจางอยู่ที่ชิ้นเหมือนเดิม) แล้ววางแผ่นลงโลกด้วย filter ครั้งเดียว
 *   ชิ้นที่ผสมแบบอื่น (lighter ของแสงอาวุธ +7 ริบบิ้น แสงสกิล) วาดลงโลกตรงพร้อม filter แบบเดิม: ก่อนวาดชิ้นนั้นวางแผ่นที่ค้างก่อน
 *   ลำดับภาพจึงเหมือนเดิม (แสงที่บวกทับตัวยังบวกทับตัว) · clip ก็วางแผ่นก่อนเหมือนกัน (ชิ้นก่อน clip ไม่ถูกตัด)
 * แผ่นใช้ร่วมกันแผ่นเดียว ขยายเมื่อไม่พอ ล้างทุกครั้งที่ใช้ · canvas เปล่าของผู้เล่นนอกจอ: วาดตรง ไม่มี filter ไม่มีแผ่น
 */
import { isNullCanvas, NULL_CTX } from "./null-canvas.ts";

type Ctx = CanvasRenderingContext2D;

/** กรอบในพิกัดของ ctx ตอนเรียก (หน่วยเดโมรอบเท้า) */
export interface LocalBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** กรอบบนจอ (พิกเซลจริงของ canvas) */
export interface DeviceRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/** ขอบเผื่อรอบกรอบ (พิกเซลจริง): ขอบเกลี่ยของภาพและเส้น */
export const PLATE_PAD = 4;

/** กรอบ box ผ่าน matrix ตอนนี้ (รวมซูม dpr หมุน) ตัดให้อยู่ในแคนวาส · ว่าง = undefined */
export function deviceRect(m: Matrix, box: LocalBox | undefined, width: number, height: number, pad = PLATE_PAD): DeviceRect | undefined {
  let x0 = 0, y0 = 0, x1 = width, y1 = height;
  if (box) {
    const xs: number[] = [], ys: number[] = [];
    for (const [x, y] of [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]] as const) {
      xs.push(m.a * x + m.c * y + m.e);
      ys.push(m.b * x + m.d * y + m.f);
    }
    x0 = Math.max(0, Math.floor(Math.min(...xs) - pad));
    y0 = Math.max(0, Math.floor(Math.min(...ys) - pad));
    x1 = Math.min(width, Math.ceil(Math.max(...xs) + pad));
    y1 = Math.min(height, Math.ceil(Math.max(...ys) + pad));
  }
  if (!(x1 > x0 && y1 > y0)) return undefined;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** คำสั่งที่วาดลงพิกเซล: ไปแผ่น (source-over) หรือโลกตรง (โหมดอื่น) */
const DRAWS = new Set(["fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "drawImage", "putImageData", "clearRect"]);
/** คำสั่งที่ส่งค่ากลับหรือไม่เปลี่ยนสถานะ: ถามแผ่นอย่างเดียว */
const READS = new Set(["measureText", "isPointInPath", "isPointInStroke", "createLinearGradient", "createRadialGradient", "createConicGradient", "createPattern", "createImageData", "getImageData", "getLineDash", "getContextAttributes", "isContextLost"]);

/** ?plate=0 = ทางเดิม (ctx.filter ครอบทั้งตัว) ไว้วัดก่อน/หลังและถ่ายภาพคู่ในหน้าเดียวกัน (แบบ ?cull=0) · เทสต์ตั้งได้ */
export const plateMode = { on: typeof location === "undefined" || new URLSearchParams(location.search).get("plate") !== "0" };

/** สถานะของโลกที่ลอกให้แผ่นก่อนวาด */
const INHERIT = ["globalAlpha", "fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "miterLimit", "lineDashOffset", "font", "textAlign", "textBaseline", "direction", "letterSpacing", "wordSpacing", "fontKerning", "shadowBlur", "shadowColor", "shadowOffsetX", "shadowOffsetY", "imageSmoothingEnabled", "imageSmoothingQuality"] as const;

/** นับไว้ให้เทสต์และหน้าตรวจ: ใช้แผ่นกี่ครั้ง วางแผ่นกี่ครั้ง ชิ้นที่วาดตรงกี่ชิ้น */
export const plateStats = { uses: 0, flushes: 0, direct: 0, grows: 0, clipFlushes: 0 };

let shared: { canvas: HTMLCanvasElement; ctx: Ctx } | undefined;

/** แผ่นรองแผ่นเดียวของทั้งหน้า: ขยายเมื่อเล็กกว่าที่ขอ (ไม่หดกลับ = ไม่สร้าง texture ใหม่ทุกเฟรม) */
function plateOf(w: number, h: number, make: () => HTMLCanvasElement): Ctx | undefined {
  if (!shared) {
    const canvas = make();
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    shared = { canvas, ctx };
  }
  const { canvas } = shared;
  if (canvas.width < w || canvas.height < h) {
    canvas.width = Math.max(canvas.width, w);
    canvas.height = Math.max(canvas.height, h);
    plateStats.grows++;
  }
  return shared.ctx;
}

/** เทสต์: ล้างแผ่นที่ใช้ร่วม */
export function resetPlate(): void {
  shared = undefined;
  for (const k of Object.keys(plateStats) as (keyof typeof plateStats)[]) plateStats[k] = 0;
}

/**
 * วาด draw ผ่าน filter เหมือน `ctx.filter = filter; draw(ctx)` แต่ชิ้นปกติรวมลงแผ่นแล้ววางด้วย filter ครั้งเดียว
 * box = กรอบที่ภาพเอื้อมถึง (พิกัด ctx ตอนนี้) · undefined = ทั้งแคนวาส (สกิลที่วาดกับตัวเอื้อมไกล)
 * filter ว่าง / canvas เปล่า = วาดตรง
 */
export function drawFiltered(ctx: Ctx, filter: string | undefined, box: LocalBox | undefined, draw: (c: Ctx) => void, make: () => HTMLCanvasElement = () => document.createElement("canvas")): void {
  if (!filter || filter === "none" || isNullCanvas(ctx)) {
    draw(ctx);
    return;
  }
  if (!plateMode.on) {
    ctx.save();
    ctx.filter = filter;
    draw(ctx);
    ctx.restore();
    return;
  }
  const m = ctx.getTransform();
  const rect = deviceRect(m, box, ctx.canvas.width, ctx.canvas.height);
  // กรอบพ้นแคนวาสทั้งหมด: ไม่มีอะไรให้เห็น แต่ตัววาดยังต้องเดินสถานะท่า (เหมือนผู้เล่นนอกจอ)
  if (!rect) return draw(NULL_CTX);
  const pc = plateOf(rect.w, rect.h, make);
  if (!pc) {
    // ไม่มีแผ่น (ไม่ควรเกิด): ทางเดิม
    ctx.save();
    ctx.filter = filter;
    draw(ctx);
    ctx.restore();
    return;
  }
  plateStats.uses++;
  pc.save();
  pc.setTransform(1, 0, 0, 1, 0, 0);
  pc.clearRect(0, 0, rect.w, rect.h);
  pc.setTransform(m.a, m.b, m.c, m.d, m.e - rect.x, m.f - rect.y);
  // สถานะวาดที่ตัววาดอาจรับต่อจากโลก (สี เส้น ตัวอักษร เงา) ให้แผ่นเหมือนโลก · ไม่มี filter · ผสมแบบปกติ
  const from = ctx as unknown as Record<string, unknown>, to = pc as unknown as Record<string, unknown>;
  for (const key of INHERIT) if (key in from) to[key] = from[key];
  pc.setLineDash(ctx.getLineDash());
  pc.globalCompositeOperation = "source-over";
  pc.filter = "none";
  ctx.save();
  ctx.filter = filter;
  const tee = plateTee(ctx, pc, rect, filter);
  try {
    draw(tee.ctx);
  } finally {
    tee.flush();
    ctx.restore();
    pc.restore();
  }
}

/**
 * ctx ที่ส่งให้ตัววาด: สถานะ (สี ความจาง เส้น path transform clip save/restore) ไปทั้งแผ่นและโลก
 * คำสั่งวาด: source-over ลงแผ่น · โหมดอื่นวางแผ่นที่ค้างก่อนแล้ววาดลงโลก (filter ของโลกตั้งไว้แล้ว)
 * โลกอยู่ห่างแผ่น (rect.x, rect.y) พิกเซลจริง: ตัววาดคิดเป็นพิกัดโลก (setTransform getTransform) · แผ่นลบระยะนี้
 */
export function plateTee(main: Ctx, plate: Ctx, rect: DeviceRect, filter: string): { ctx: Ctx; flush: () => void } {
  let dirty = false;
  // clip ที่ตัววาดตั้งไว้ยังมีผลไหม (ตาม save/restore) · วางแผ่นตอนมี clip = ขอบนุ่มของ clip ถูกใช้ซ้ำสองชั้น
  //   (drawImage ลงโลก และ clearRect ของแผ่นเหลือเศษจาง ๆ ที่ขอบ) · นับไว้ใน clipFlushes เพื่อตรวจว่าเกิดจริงไหม
  let clipped = false;
  const clips: boolean[] = [];
  const flush = (): void => {
    if (!dirty) return;
    dirty = false;
    plateStats.flushes++;
    if (clipped) plateStats.clipFlushes++;
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.globalAlpha = 1;
    main.globalCompositeOperation = "source-over";
    main.filter = filter;
    main.drawImage(plate.canvas, 0, 0, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h);
    main.restore();
    plate.save();
    plate.setTransform(1, 0, 0, 1, 0, 0);
    plate.clearRect(0, 0, rect.w, rect.h);
    plate.restore();
  };
  const plain = (): boolean => plate.globalCompositeOperation === "source-over";
  const cache = new Map<string, unknown>();
  const call = (name: string): unknown => {
    const hit = cache.get(name);
    if (hit) return hit;
    const p = plate as unknown as Record<string, (...a: unknown[]) => unknown>;
    const w = main as unknown as Record<string, (...a: unknown[]) => unknown>;
    let fn: (...a: unknown[]) => unknown;
    if (DRAWS.has(name)) {
      fn = (...a) => {
        if (plain()) {
          dirty = true;
          return p[name]!.apply(plate, a);
        }
        flush();
        plateStats.direct++;
        return w[name]!.apply(main, a);
      };
    } else if (READS.has(name)) {
      fn = (...a) => p[name]!.apply(plate, a);
    } else if (name === "getTransform") {
      fn = () => main.getTransform();
    } else if (name === "setTransform" || name === "resetTransform") {
      fn = (...a) => {
        w[name]!.apply(main, a);
        const t = main.getTransform();
        plate.setTransform(t.a, t.b, t.c, t.d, t.e - rect.x, t.f - rect.y);
      };
    } else if (name === "save" || name === "restore") {
      fn = (...a) => {
        if (name === "save") clips.push(clipped);
        else clipped = clips.pop() ?? false;
        w[name]!.apply(main, a);
        return p[name]!.apply(plate, a);
      };
    } else if (name === "clip") {
      // ชิ้นที่ค้างวาดก่อน clip: วางก่อน ไม่ให้ clip ของโลกตัดชิ้นเหล่านั้น
      fn = (...a) => {
        flush();
        clipped = true;
        p.clip!.apply(plate, a);
        return w.clip!.apply(main, a);
      };
    } else {
      fn = (...a) => {
        w[name]!.apply(main, a);
        return p[name]!.apply(plate, a);
      };
    }
    cache.set(name, fn);
    return fn;
  };
  const ctx = new Proxy({} as Ctx, {
    get(_t, key) {
      if (key === "canvas") return main.canvas;
      if (typeof key !== "string") return undefined;
      const v = (plate as unknown as Record<string, unknown>)[key];
      return typeof v === "function" ? call(key) : v;
    },
    set(_t, key, value) {
      if (typeof key !== "string") return false;
      (plate as unknown as Record<string, unknown>)[key] = value;
      (main as unknown as Record<string, unknown>)[key] = value;
      return true;
    },
  });
  return { ctx, flush };
}
