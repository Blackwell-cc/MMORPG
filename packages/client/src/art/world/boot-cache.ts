// (G18.86 แชมป์ ทีม H) รองเท้า Novice B ที่งอตามเข่า วาดครั้งเดียวต่อมุมงอ แล้ววางด้วยตำแหน่งและมุมข้อเท้าจริงทุกเฟรม
//
// โครงขา (skeleton.mjs ของ Codex): ข้อเท้าอยู่ห่างเข่า 64 px ตามแนวหน้าแข้ง (knee.a) เสมอ
// รูปรองเท้าที่งอ (bootImage ของ Codex) ในกรอบของข้อเท้าจึงขึ้นกับค่าเดียว: d = knee.a − ankle.a
// ยืน/หายใจ: d คงที่ (ภาพเดียว) · วิ่ง: d เปลี่ยนราว 4° ต่อเฟรม · ปัด d ทีละ STEP องศา (0.5° = เลื่อนไม่ถึง 0.1 px จอที่เข่า)
// ส่วนที่เคลื่อนแบบแข็ง (ตำแหน่ง มุมข้อเท้า หันซ้ายขวา ม้วนตัว ซูม) ใช้ค่าจริงไม่ปัด
//
// ไฟล์ของ Codex ไม่แก้: เรียก bootImage ของ Codex วาดลงภาพเก็บ · ขาที่เหลือ (ต้นขา สะโพก) ซ้ำจาก itemLegs ในไฟล์นี้
// เทสต์ boot-cache.test.ts ล้มเมื่อโค้ดต้นทางของ Codex ที่ซ้ำหรือพึ่งเปลี่ยน
import { hasNovicePiece, NOVICE_LOOK } from "./novice-equipment-flags.mjs";
// @ts-expect-error novice-item-fit.mjs ไม่มีไฟล์ชนิด (ของ Codex)
import { bootImage, NOVICE_FIT } from "./novice-item-fit.mjs";
import { itemLegs, noviceLayers, noviceReady } from "./novice-outfit.mjs";
import { sizes, type Joint, type LegChain as Leg, type Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Layers = ReturnType<typeof noviceLayers>;
type Existing = Parameters<typeof noviceLayers>[0];
type BootFit = { width: number; left: number; top: number; join: number; bottom: number; sourceJoin: number; strips: number };

const RAD = Math.PI / 180;
/** ความยาวหน้าแข้งในโครง (64) */
export const SHIN = sizes.shin;

const query = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
const num = (key: string, fallback: number): number => {
  const v = Number(query.get(key));
  return query.has(key) && Number.isFinite(v) && v > 0 ? v : fallback;
};

export interface BootCacheOptions {
  /** เปิดใช้ (?bootcache=0 ปิด) */
  on: boolean;
  /** ปัดมุมงอทีละกี่องศา (?bootstep=) */
  step: number;
  /** วาดภาพเก็บละเอียดกว่าจอกี่เท่า (?bootss=) · 2 = ลดภาพเบลอตอนหมุนวาง */
  supersample: number;
  /** ขั้นของขนาดบนจอ: 2^(1/n) (?bootscale=) */
  scaleSteps: number;
  /** เพดานหน่วยความจำของภาพเก็บทั้งหมด (MB) (?bootmb=) */
  capMb: number;
}

export const BOOT_CACHE: BootCacheOptions = {
  on: query.get("bootcache") !== "0",
  step: num("bootstep", 0.5),
  supersample: num("bootss", 2),
  scaleSteps: num("bootscale", 16),
  capMb: num("bootmb", 8),
};

/** มุมงอในช่วง [-180, 180) */
export function bendOf(leg: Leg): number {
  const d = leg.knee.a - leg.ankle.a;
  return ((((d + 180) % 360) + 360) % 360) - 180;
}

/** มุมงอที่ใช้วาดภาพเก็บ (ปัดทีละ step) */
export function bendKey(d: number, step = BOOT_CACHE.step): number {
  return Math.round(d / step) * step;
}

/** ขนาดบนจอที่ใช้วาดภาพเก็บ: ขั้น 2^(1/n) ปัดขึ้น (ภาพเก็บไม่เล็กกว่าที่วาดจริง) */
export function scaleKey(s: number, steps = BOOT_CACHE.scaleSteps): { index: number; scale: number } {
  const index = Math.ceil(Math.log2(Math.max(1e-3, s)) * steps - 1e-9);
  return { index, scale: 2 ** (index / steps) };
}

/** ขาในกรอบของข้อเท้า (ข้อเท้าที่ 0,0 มุม 0) ที่มุมงอ d */
export function localLeg(d: number): Leg {
  const a = d * RAD;
  return {
    hip: { x: 0, y: 0, a: 0 },
    knee: { x: -SHIN * Math.cos(a), y: -SHIN * Math.sin(a), a: d },
    ankle: { x: 0, y: 0, a: 0 },
  };
}

/** กรอบรองเท้าที่งอในกรอบข้อเท้า (หน่วยโครง) รวมขอบเผื่อ: มุมของแถบบน แนวต่อ และขอบล่าง ตามสูตร bootImage */
export function bootBounds(d: number, fit: BootFit = NOVICE_FIT.boot, pad = 2): { x: number; y: number; w: number; h: number } {
  const leg = localLeg(d);
  const n = { x: Math.cos((d - 90) * RAD), y: Math.sin((d - 90) * RAD) };
  const up = { x: Math.cos(d * RAD), y: Math.sin(d * RAD) };
  const top = { x: leg.knee.x + up.x * fit.top, y: leg.knee.y + up.y * fit.top };
  const xs: number[] = [], ys: number[] = [];
  for (const x of [fit.left, fit.left + fit.width]) {
    xs.push(top.x + n.x * x, x, x);
    ys.push(top.y + n.y * x, fit.join, fit.bottom);
  }
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
  return { x: x0, y: y0, w: Math.max(...xs) + pad - x0, h: Math.max(...ys) + pad - y0 };
}

interface Entry {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  x: number;
  y: number;
  w: number;
  h: number;
  bytes: number;
}

type MakeCanvas = (w: number, h: number) => HTMLCanvasElement | OffscreenCanvas;
const makeCanvas: MakeCanvas = (w, h) => {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/** ภาพเก็บรองเท้า: เรียงตามใช้ล่าสุด เกินเพดานทิ้งภาพที่ไม่ได้ใช้นานที่สุด */
export class BootCache {
  private readonly entries = new Map<string, Entry>();
  private readonly ids = new WeakMap<object, number>();
  private nextId = 1;
  bytes = 0;
  readonly stats = { hits: 0, misses: 0, evicted: 0, direct: 0 };

  constructor(
    private readonly options: BootCacheOptions = BOOT_CACHE,
    private readonly paint: (c: CanvasRenderingContext2D, leg: Leg, img: CanvasImageSource) => void = bootImage,
    private readonly make: MakeCanvas = makeCanvas,
  ) {}

  get size(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
    this.bytes = 0;
  }

  private idOf(img: object): number {
    let id = this.ids.get(img);
    if (id === undefined) this.ids.set(img, (id = this.nextId++));
    return id;
  }

  /** ภาพรองเท้าที่มุมงอ d (ปัดแล้ว) ขนาดบนจอ s · ไม่มีก็วาดใหม่ */
  get(img: CanvasImageSource, d: number, s: number): Entry | undefined {
    const o = this.options;
    const bend = bendKey(d, o.step);
    const { index, scale } = scaleKey(s, o.scaleSteps);
    const key = `${this.idOf(img as object)}|${bend}|${index}|${o.supersample}`;
    const hit = this.entries.get(key);
    if (hit) {
      this.stats.hits++;
      this.entries.delete(key);
      this.entries.set(key, hit);
      return hit;
    }
    const k = scale * o.supersample;
    const b = bootBounds(bend);
    const w = Math.ceil(b.w * k), h = Math.ceil(b.h * k);
    const bytes = w * h * 4;
    if (!(w > 0 && h > 0) || bytes > o.capMb * 2 ** 20) return undefined;
    const canvas = this.make(w, h);
    const cc = canvas.getContext("2d") as CanvasRenderingContext2D | null;
    if (!cc) return undefined;
    cc.imageSmoothingQuality = "high";
    cc.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
    this.paint(cc, localLeg(bend), img);
    const entry: Entry = { canvas, x: b.x, y: b.y, w: w / k, h: h / k, bytes };
    this.stats.misses++;
    this.entries.set(key, entry);
    this.bytes += bytes;
    for (const [old, e] of this.entries) {
      if (this.bytes <= o.capMb * 2 ** 20) break;
      this.entries.delete(old);
      this.bytes -= e.bytes;
      this.stats.evicted++;
    }
    return entry;
  }

  /** วาดรองเท้าของขา b แทน bootImage(c, b, img) */
  draw(c: CanvasRenderingContext2D, b: Leg, img: CanvasImageSource): void {
    const m = c.getTransform();
    const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const e = this.get(img, bendOf(b), s);
    if (!e) {
      this.stats.direct++;
      this.paint(c, b, img);
      return;
    }
    c.save();
    c.translate(b.ankle.x, b.ankle.y);
    c.rotate(b.ankle.a * RAD);
    c.drawImage(e.canvas, e.x, e.y, e.w, e.h);
    c.restore();
  }
}

export const bootCache = new BootCache();

// ภาพชิ้นขา Novice B: ที่อยู่เดียวกับ novice-outfit.mjs (เบราว์เซอร์ใช้ไฟล์ที่โหลดแล้ว)
const LEG_PARTS = ["thighNear", "thighFar", "bootNear", "bootFar", "pelvis"] as const;
type LegArt = Record<(typeof LEG_PARTS)[number], HTMLImageElement>;
let legArt: LegArt | undefined;
let loading = false;
function legImages(): LegArt | undefined {
  if (legArt || loading || typeof Image === "undefined") return legArt;
  loading = true;
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "/";
  Promise.all(
    LEG_PARTS.map(
      (name) =>
        new Promise<[string, HTMLImageElement]>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve([name, image]);
          image.onerror = reject;
          image.src = `${base}art/novice-b-items/${name}.png`;
        }),
    ),
  )
    .then((list) => (legArt = Object.fromEntries(list) as LegArt))
    .catch(() => (loading = false));
  return legArt;
}

function joint(c: CanvasRenderingContext2D, p: Joint, fn: () => void, off = 0): void {
  c.save();
  c.translate(p.x, p.y);
  c.rotate((p.a + off) * RAD);
  fn();
  c.restore();
}

/** itemLegs ของ Codex (novice-outfit.mjs) ที่รองเท้ามาจากภาพเก็บ · ภาพยังไม่พร้อม = ใช้ของ Codex ตรง ๆ */
export function cachedItemLegs(c: CanvasRenderingContext2D, r: Rig, cache: BootCache = bootCache): void {
  const art = legImages();
  if (!art || !noviceReady(0)) return itemLegs(c, r);
  const rig = r as Rig & { root?: Joint };
  for (const [b, i] of [[rig.far, 1], [rig.near, 0]] as const) {
    joint(c, b.hip, () => c.drawImage(i ? art.thighFar : art.thighNear, -28, -16, 56, 104), -90);
    cache.draw(c, b, i ? art.bootFar : art.bootNear);
  }
  joint(c, rig.root ?? rig.chest, () => c.drawImage(art.pelvis, -57, -14, 114, 72));
}

/** ขาที่ noviceLayers จะใช้เป็นขา Novice B (itemLegs) ไหม: เงื่อนไขเดียวกับใน noviceLayers */
export function usesNoviceLegs(existing: Existing, bits = 0): boolean {
  return (!(bits & 2) && !existing?.legs) || hasNovicePiece(bits, "legs");
}

/**
 * noviceLayers ที่ขา Novice B วาดรองเท้าจากภาพเก็บ · ส่วนอื่น (รวมการตัดเอว fitWaist) เป็นของ Codex ทั้งหมด
 * วิธี: ส่งขาของเราเป็นขาเดิม และเอาธงขา Novice ออก ให้ noviceLayers เก็บขาของเราไว้แล้วห่อด้วย fitWaist ตามปกติ
 */
export function cachedNoviceLayers(existing: Existing, bits = 0, active?: boolean, options: BootCacheOptions = BOOT_CACHE): Layers {
  if (!options.on || !usesNoviceLegs(existing, bits)) return noviceLayers(existing, bits, active);
  const own = hasNovicePiece(bits, "legs") ? bits - NOVICE_LOOK.legs : bits;
  return noviceLayers({ ...existing, legs: (c: CanvasRenderingContext2D, r: Rig) => cachedItemLegs(c, r) } as Existing, own, active);
}
