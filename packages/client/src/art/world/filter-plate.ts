/**
 * (G18.93 แชมป์ · หัวหน้าสั่ง 25 ธ.ค. 2026) วาดตัวละครที่ต้องผ่าน filter สี (สะดุ้งตอนโดน ล้ม เลือดหมด แสงขาวตอนโดน)
 * ด้วยแผ่นรอง (plate) แผ่นเดียว แทนการตั้ง ctx.filter ครอบการวาดทั้งตัว
 *
 * ทำไม: filter ของ canvas 2D มีผลทีละคำสั่งวาด · ตัว V99g วาดหลายร้อยชิ้น = Chrome เปิดชั้น (saveLayer) หลายร้อยชั้นต่อเฟรม
 *   trace รอบ 7: โดนตีครั้งแรกหลังว่างนาน ชั้นพวกนี้ต้องสร้าง texture ชั่วคราวใหม่ 30–43 ms (Warrior Y 54–75 ms)
 *   ล้ม/เลือดหมดค้างได้นาน = หลายร้อยชั้นทุกเฟรมตลอดช่วงนั้น
 * วิธี: ชิ้นที่ผสมแบบปกติ (source-over) วาดลงแผ่น (ไม่มี filter · ความจางอยู่ที่ชิ้นเหมือนเดิม) แล้ววางแผ่นลงโลกด้วย filter ครั้งเดียว
 *   ชิ้นที่ผสมแบบอื่น (lighter ของแสงอาวุธ +7 ริบบิ้น แสงสกิล) วาดลงโลกตรงพร้อม filter แบบเดิม: ก่อนวาดชิ้นนั้นวางแผ่นที่ค้างก่อน
 *   clip ของตัวละครให้แผ่นจัดการครั้งเดียว · เมื่อต้องแสดงผลบนโลกตรง ให้เล่น clip ที่ยังมีผลอีกครั้ง
 *   ใช้แผ่นเฉพาะ grayscale ที่ทดสอบภาพแล้ว · brightness/saturate/hue-rotate ใช้ตัววาดเดิมเพื่อคงสีเมื่อชิ้นโปร่งใสทับกัน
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

/** (G18.118) ?layerclip=0 = ไม่ตัดกรอบ (ทางเดิม ไว้วัดเทียบ: tools/e2e/phone-memory.mjs --query layerclip=0) */
export const layerClip = { on: typeof location === "undefined" || new URLSearchParams(location.search).get("layerclip") !== "0" };

/**
 * (G18.118) ตัดกรอบวาดให้พอดีตัวก่อนตั้ง ctx.filter · ต้องอยู่ใน save/restore ของผู้เรียก
 * filter มีผลทีละชิ้น และ Chrome เปิดชั้นขนาดเท่ากรอบที่วาดได้ให้ทุกชิ้น: ไม่ตัดกรอบ = ชั้นละเต็มแคนวาส (จอมือถือ 4 MB)
 *   วัด 31 ธ.ค. 2026 จอ 393×676: นักรบสะดุ้งใต้จอโหลด +1.6 GB · มอนโดนพร้อมกัน 5 ตัว +1 GB ชั่วครู่
 * กรอบลงพิกเซลเต็มเสมอ (ไม่เกลี่ยขอบ) และต้องครอบภาพทั้งหมด
 * เทียบภาพคู่ (tools/e2e/filter-plate-twins.mjs): ผู้เล่นสี่แบบต่างไม่เกิน 6/255 จากการปัดสี · มอนทุ่ง 6 ชนิดตรงกัน
 */
export function clipLayers(ctx: Ctx, box: LocalBox): void {
  if (!layerClip.on || isNullCanvas(ctx)) return;
  const m = ctx.getTransform();
  const r = deviceRect(m, box, ctx.canvas.width, ctx.canvas.height) ?? { x: 0, y: 0, w: 0, h: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.setTransform(m);
}

/** คำสั่งที่วาดลงพิกเซล: ไปแผ่น (source-over) หรือโลกตรง (โหมดอื่น) */
const DRAWS = new Set(["fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "drawImage", "putImageData", "clearRect"]);
/** คำสั่งที่ส่งค่ากลับหรือไม่เปลี่ยนสถานะ: ถามแผ่นอย่างเดียว */
const READS = new Set(["measureText", "isPointInPath", "isPointInStroke", "createLinearGradient", "createRadialGradient", "createConicGradient", "createPattern", "createImageData", "getImageData", "getLineDash", "getContextAttributes", "isContextLost"]);
const PATHS = new Set(["moveTo", "lineTo", "bezierCurveTo", "quadraticCurveTo", "arc", "arcTo", "ellipse", "rect", "roundRect", "closePath"]);
const TRANSFORMS = new Set(["translate", "scale", "rotate", "transform"]);

/** ?plate=0 = ทางเดิม · ?plate=experimental = เปิดทดลอง filter ที่ยังไม่ยืนยันภาพคู่ (ไม่ใช้ค่าเริ่มต้น) */
const plateQuery = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("plate");
export const plateMode = { on: plateQuery !== "0", experimental: plateQuery === "experimental" };

/** Grayscale is linear. Brightness above 1 and saturating colour matrices can clamp per draw,
 * so composing the unfiltered layers before applying those filters changes overlapping colours. */
export function canGroupFilter(filter: string): boolean {
  if (plateMode.experimental) return true;
  const match = /^grayscale\(([\d.]+(?:e[-+]?\d+)?)\)$/.exec(filter);
  const amount = match ? Number(match[1]) : NaN;
  return Number.isFinite(amount) && amount >= 0 && amount <= 1;
}

/** สถานะของโลกที่ลอกให้แผ่นก่อนวาด */
const INHERIT = ["globalAlpha", "fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "miterLimit", "lineDashOffset", "font", "textAlign", "textBaseline", "direction", "letterSpacing", "wordSpacing", "fontKerning", "shadowBlur", "shadowColor", "shadowOffsetX", "shadowOffsetY", "imageSmoothingEnabled", "imageSmoothingQuality"] as const;

/** นับไว้ให้เทสต์และหน้าตรวจ: ใช้แผ่นกี่ครั้ง วางแผ่นกี่ครั้ง ชิ้นที่วาดตรงกี่ชิ้น */
export const plateStats = { uses: 0, flushes: 0, direct: 0, grows: 0, clipFlushes: 0, fallbacks: 0 };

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
  if (!plateMode.on || !canGroupFilter(filter)) {
    ctx.save();
    // ?plate=0 = ทางเดิมล้วน (ไว้เทียบภาพคู่) จึงไม่ตัดกรอบ
    if (plateMode.on && box) clipLayers(ctx, box);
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
  let directOnly = false;
  // The plate rasterizes local clips. The world applies the same clip only to direct draws.
  // A composed plate must never be drawn or cleared under a local clip.
  const clips: { path: Path2D; matrix: Matrix; rule: CanvasFillRule }[] = [];
  const clipStack: number[] = [];
  let transformRevision = 0;
  let pathRevision = -1;
  let pathCommands: { name: string; args: unknown[] }[] | undefined;
  const flush = (reusable = false): void => {
    if (!dirty) return;
    dirty = false;
    plateStats.flushes++;
    main.save();
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.globalAlpha = 1;
    main.globalCompositeOperation = "source-over";
    main.filter = filter;
    // No additional shadow: the original draw shadows are already inside the plate.
    main.shadowColor = "transparent";
    main.shadowBlur = 0;
    main.drawImage(plate.canvas, 0, 0, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h);
    main.restore();
    if (reusable) {
      plate.save();
      plate.setTransform(1, 0, 0, 1, 0, 0);
      plate.clearRect(0, 0, rect.w, rect.h);
      plate.restore();
    }
  };
  const switchToDirect = (): void => {
    if (directOnly) return;
    flush();
    directOnly = true;
    plateStats.fallbacks++;
  };
  const replayClip = (args: unknown[]): typeof clips[number] | undefined => {
    if (typeof Path2D === "undefined") return undefined;
    let path: Path2D;
    let rule = args[0];
    if (args[0] instanceof Path2D) {
      path = new Path2D(args[0]);
      rule = args[1];
    } else {
      // A Canvas default path stores the transform of each command as that command occurs.
      // Path2D can reproduce it only when the whole path and clip share one transform.
      if (!pathCommands || pathRevision !== transformRevision) return undefined;
      path = new Path2D();
      const methods = path as unknown as Record<string, (...a: unknown[]) => unknown>;
      for (const command of pathCommands) methods[command.name]!.apply(path, command.args);
    }
    return { path, matrix: main.getTransform(), rule: rule === "evenodd" ? "evenodd" : "nonzero" };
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
        if (!directOnly && plain() && name !== "clearRect" && name !== "putImageData") {
          dirty = true;
          return p[name]!.apply(plate, a);
        }
        if (clips.length || name === "clearRect" || name === "putImageData") switchToDirect();
        else flush(true);
        plateStats.direct++;
        if (!clips.length || name === "putImageData") return w[name]!.apply(main, a);
        const m = main.getTransform();
        main.save();
        try {
          for (const clip of clips) {
            const t = clip.matrix;
            main.setTransform(t.a, t.b, t.c, t.d, t.e, t.f);
            main.clip(clip.path, clip.rule);
          }
          main.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
          return w[name]!.apply(main, a);
        } finally { main.restore(); }
      };
    } else if (READS.has(name)) {
      fn = (...a) => p[name]!.apply(plate, a);
    } else if (name === "getTransform") {
      fn = () => main.getTransform();
    } else if (name === "setTransform" || name === "resetTransform") {
      fn = (...a) => {
        transformRevision++;
        w[name]!.apply(main, a);
        const t = main.getTransform();
        plate.setTransform(t.a, t.b, t.c, t.d, t.e - rect.x, t.f - rect.y);
      };
    } else if (name === "save" || name === "restore") {
      fn = (...a) => {
        if (name === "save") clipStack.push(clips.length);
        else {
          clips.length = clipStack.pop() ?? 0;
          transformRevision++;
        }
        w[name]!.apply(main, a);
        return p[name]!.apply(plate, a);
      };
    } else if (name === "clip") {
      fn = (...a) => {
        const record = replayClip(a);
        if (record) clips.push(record);
        else {
          switchToDirect();
          w.clip!.apply(main, a);
        }
        p.clip!.apply(plate, a);
      };
    } else if (name === "beginPath" || PATHS.has(name)) {
      fn = (...a) => {
        if (name === "beginPath") {
          pathCommands = [];
          pathRevision = transformRevision;
        } else if (pathRevision === transformRevision) pathCommands?.push({ name, args: a });
        else pathCommands = undefined;
        w[name]!.apply(main, a);
        return p[name]!.apply(plate, a);
      };
    } else {
      fn = (...a) => {
        if (TRANSFORMS.has(name)) transformRevision++;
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
  return { ctx, flush: () => flush() };
}
