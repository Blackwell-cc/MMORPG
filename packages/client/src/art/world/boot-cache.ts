// (G18.86 แชมป์ ทีม H) รองเท้า Novice B: รองเท้าที่ไม่ขยับบนจอ วาดครั้งเดียวแล้วคัดลอกพิกเซลทุกเฟรม
//
// รอบ 2 (25 ธ.ค. หัวหน้า): ภาพเก็บแบบงอตามเข่า (รอบ 1) ต้องหมุนและย่อภาพซ้ำ ขอบรองเท้าจึงเข้มและคมกว่าที่ Codex วาด
// รอบนี้ภาพเก็บวาดด้วยทางเดียวกับวาดตรงทุกอย่าง (bootImage ของ Codex ภาพต้นทางเดิม สามเหลี่ยมเดิม ค่าความเรียบภาพเดิม
// ขนาดจอและมุมสุดท้ายเดิม ตำแหน่งเศษพิกเซลเดิม) ลงแผ่นรวมภาพ แล้ววางกลับแบบคัดลอกพิกเซลตรงช่อง ไม่หมุน ไม่ย่อ ไม่เลื่อนเศษพิกเซล
// ใช้ได้เฉพาะรองเท้าที่รูปและตำแหน่งบนจอไม่เปลี่ยนจากเฟรมก่อน (ยืน หายใจ ตั้งท่า นอนล้ม · กล้องนิ่ง):
//   ยืนหายใจ ขาไม่ขยับเลยในโครง (มุมงอและข้อเท้าคงที่) · วิ่ง ม้วน กล้องเลื่อน = วาดตรงแบบเดิมทุกเฟรม (ภาพเหมือนวันนี้ทุกพิกเซล)
// เห็นรองเท้าที่เดิมครั้งแรก = วาดตรง · ครั้งที่สอง = วาดลงแผ่นรวมภาพแล้วคัดลอก · ต่อจากนั้น = คัดลอกอย่างเดียว
// "ที่เดิม" = มุมงอ มุมข้อเท้า ขนาด/หัน และตำแหน่งข้อเท้าบนจอห่างไม่เกิน tolerance (1/64 px จอ) · ใช้เฉพาะตอนยืนเฉย
//
// ไฟล์ของ Codex ไม่แก้: เรียก bootImage ของ Codex · ขาที่เหลือ (ต้นขา สะโพก) ซ้ำจาก itemLegs ในไฟล์นี้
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
  /** เพดานหน่วยความจำของแผ่นรวมภาพ (MB) (?bootmb=) */
  capMb: number;
  /** ตำแหน่งข้อเท้าบนจอขยับไม่เกินกี่ px จอ ยังนับว่าที่เดิม (?boottol=) */
  tolerance: number;
}

export const BOOT_CACHE: BootCacheOptions = {
  on: query.get("bootcache") !== "0",
  capMb: num("bootmb", 8),
  tolerance: num("boottol", 1 / 64),
};

/** มุมงอในช่วง [-180, 180) */
export function bendOf(leg: Leg): number {
  const d = leg.knee.a - leg.ankle.a;
  return ((((d + 180) % 360) + 360) % 360) - 180;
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

/** เส้นทแยงของกรอบรองเท้าที่ใหญ่สุดทุกมุมงอ (หน่วยโครง): ช่องในแผ่นรวมภาพจุรองเท้าได้ทุกท่าทุกมุม */
export const BOOT_DIAGONAL = (() => {
  let worst = 0;
  for (let d = -180; d < 180; d += 0.5) {
    const b = bootBounds(d);
    worst = Math.max(worst, Math.hypot(b.w, b.h));
  }
  return worst;
})();

/** transform ของ canvas (DOMMatrix หรือค่าเดียวกัน) */
export interface Affine { a: number; b: number; c: number; d: number; e: number; f: number }

/** กรอบรองเท้าบนจอ (px จอ จำนวนเต็ม เผื่อ 1 px) ของขา b ใต้ transform m */
export function deviceBox(m: Affine, b: Leg, d = bendOf(b)): { x: number; y: number; w: number; h: number } {
  const box = bootBounds(d);
  const r = b.ankle.a * RAD, cos = Math.cos(r), sin = Math.sin(r);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [u, v] of [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]] as const) {
    const px = b.ankle.x + cos * u - sin * v, py = b.ankle.y + sin * u + cos * v;
    const x = m.a * px + m.c * py + m.e, y = m.b * px + m.d * py + m.f;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const x = Math.floor(x0) - 1, y = Math.floor(y0) - 1;
  return { x, y, w: Math.ceil(x1) + 1 - x, h: Math.ceil(y1) + 1 - y };
}

interface Entry {
  /** ช่องในแผ่นรวมภาพ */
  slot: number;
  sx: number;
  sy: number;
  /** มุมบนซ้ายบนจอ (px จอ จำนวนเต็ม) และขนาด */
  x: number;
  y: number;
  w: number;
  h: number;
}

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
type MakeCanvas = (w: number, h: number) => AnyCanvas;
const makeCanvas: MakeCanvas = (w, h) => {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/** ช่องในแผ่นรวมภาพมากสุด (แผ่นใหญ่ = การ์ดจอวาด เหมือน canvas หลัก) */
const MAX_SLOTS = 1024;

/**
 * รองเท้าที่ไม่ขยับบนจอ: แผ่นรวมภาพแผ่นเดียว ช่องละรองเท้าหนึ่งข้าง เรียงตามใช้ล่าสุด เต็มแล้วใช้ช่องที่ไม่ได้ใช้นานที่สุด
 * วาดลงแผ่นด้วย transform เดียวกับ canvas หลัก เลื่อนเฉพาะจำนวนเต็ม px · วางกลับด้วยการคัดลอกพิกเซลตรงช่อง (ไม่ปรับความเรียบ)
 */
export class BootCache {
  private readonly entries = new Map<string, Entry>();
  private readonly seen = new Set<string>();
  private readonly ids = new WeakMap<object, number>();
  private nextId = 1;
  private atlas?: AnyCanvas;
  private actx?: CanvasRenderingContext2D;
  private side = 0;
  private cols = 0;
  private free: number[] = [];
  /** หน่วยความจำของแผ่นรวมภาพ (ไบต์) */
  bytes = 0;
  readonly stats = { hits: 0, baked: 0, direct: 0, evicted: 0, rebuilt: 0 };

  constructor(
    private readonly options: BootCacheOptions = BOOT_CACHE,
    private readonly paint: (c: CanvasRenderingContext2D, leg: Leg, img: CanvasImageSource) => void = bootImage,
    private readonly make: MakeCanvas = makeCanvas,
  ) {}

  /** จำนวนรองเท้าที่เก็บอยู่ */
  get size(): number {
    return this.entries.size;
  }

  /** จำนวนช่องของแผ่นรวมภาพ */
  get slots(): number {
    return this.cols ? this.free.length + this.entries.size : 0;
  }

  clear(): void {
    this.entries.clear();
    this.seen.clear();
    this.atlas = undefined;
    this.actx = undefined;
    this.side = this.cols = this.bytes = 0;
    this.free = [];
  }

  private idOf(img: object): number {
    let id = this.ids.get(img);
    if (id === undefined) this.ids.set(img, (id = this.nextId++));
    return id;
  }

  /** แผ่นรวมภาพที่ช่องจุรองเท้าที่ขนาดจอ s ได้ · ขนาดเปลี่ยนมาก (ซูม) = ทำแผ่นใหม่ */
  private ensureAtlas(s: number): boolean {
    const need = Math.ceil((BOOT_DIAGONAL * s + 4) / 8) * 8;
    if (this.actx && need <= this.side && need > this.side * 0.6) return true;
    if (this.actx) this.stats.rebuilt++;
    this.clear();
    const n = Math.min(MAX_SLOTS, Math.floor((this.options.capMb * 2 ** 20) / (need * need * 4)));
    if (n < 2) return false;
    const cols = Math.ceil(Math.sqrt(n)), rows = Math.floor(n / cols), slots = cols * rows;
    const atlas = this.make(cols * need, rows * need);
    const actx = atlas.getContext("2d") as CanvasRenderingContext2D | null;
    if (!actx) return false;
    this.atlas = atlas;
    this.actx = actx;
    this.side = need;
    this.cols = cols;
    this.free = Array.from({ length: slots }, (_, i) => slots - 1 - i);
    this.bytes = cols * need * rows * need * 4;
    return true;
  }

  /** วาดรองเท้าของขา b แทน bootImage(c, b, img) */
  draw(c: CanvasRenderingContext2D, b: Leg, img: CanvasImageSource): void {
    // ภาพโปร่ง ฟิลเตอร์ เงา วิธีผสมอื่น หรือ canvas ไม่วาด: ทางเดิมเท่านั้น (สามเหลี่ยมที่ซ้อนกันให้ผลต่างจากแผ่นเดียว)
    if (!this.options.on || !c.canvas?.width || c.globalAlpha !== 1 || c.globalCompositeOperation !== "source-over" || (c.filter && c.filter !== "none") || c.shadowBlur || c.shadowOffsetX || c.shadowOffsetY) {
      this.stats.direct++;
      this.paint(c, b, img);
      return;
    }
    const m = c.getTransform();
    const d = bendOf(b);
    const q = this.options.tolerance;
    const ax = m.a * b.ankle.x + m.c * b.ankle.y + m.e, ay = m.b * b.ankle.x + m.d * b.ankle.y + m.f;
    const r = (v: number) => Math.round(v * 1e5);
    const smooth = c.imageSmoothingEnabled ? c.imageSmoothingQuality : "off";
    const key = `${this.idOf(img as object)}|${r(d)}|${r(b.ankle.a)}|${r(m.a)}|${r(m.b)}|${r(m.c)}|${r(m.d)}|${Math.round(ax / q)}|${Math.round(ay / q)}|${smooth}`;
    const hit = this.entries.get(key);
    if (hit) {
      this.stats.hits++;
      this.entries.delete(key);
      this.entries.set(key, hit);
      this.blit(c, hit);
      return;
    }
    // ครั้งแรกที่เห็นรองเท้าที่นี่ (วิ่ง ม้วน กล้องเลื่อน: ทุกเฟรม) = วาดตรง
    if (!this.seen.has(key)) {
      if (this.seen.size > 4096) this.seen.clear();
      this.seen.add(key);
      this.stats.direct++;
      this.paint(c, b, img);
      return;
    }
    this.seen.delete(key);
    const box = deviceBox(m, b, d);
    if (!this.ensureAtlas(Math.sqrt(Math.abs(m.a * m.d - m.b * m.c))) || box.w > this.side || box.h > this.side) {
      this.stats.direct++;
      this.paint(c, b, img);
      return;
    }
    let slot = this.free.pop();
    if (slot === undefined) {
      const [oldKey, old] = this.entries.entries().next().value as [string, Entry];
      this.entries.delete(oldKey);
      this.stats.evicted++;
      slot = old.slot;
    }
    const sx = (slot % this.cols) * this.side, sy = Math.floor(slot / this.cols) * this.side;
    const a = this.actx!;
    a.save();
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.clearRect(sx, sy, this.side, this.side);
    a.beginPath();
    a.rect(sx, sy, this.side, this.side);
    a.clip();
    a.imageSmoothingEnabled = c.imageSmoothingEnabled;
    a.imageSmoothingQuality = c.imageSmoothingQuality;
    // transform เดียวกับ canvas หลัก เลื่อนเฉพาะจำนวนเต็ม: เศษพิกเซล ขนาด มุม เหมือนวาดตรงทุกค่า
    a.setTransform(m.a, m.b, m.c, m.d, m.e - box.x + sx, m.f - box.y + sy);
    this.paint(a, b, img);
    a.restore();
    const entry: Entry = { slot, sx, sy, x: box.x, y: box.y, w: box.w, h: box.h };
    this.entries.set(key, entry);
    this.stats.baked++;
    this.blit(c, entry);
  }

  /** คัดลอกพิกเซลจากช่องลง canvas หลักตรงตำแหน่งจำนวนเต็ม (ไม่หมุน ไม่ย่อ ไม่ปรับความเรียบ) */
  private blit(c: CanvasRenderingContext2D, e: Entry): void {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.atlas!, e.sx, e.sy, e.w, e.h, e.x, e.y, e.w, e.h);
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
export function cachedNoviceLayers(existing: Existing, bits = 0, active?: boolean, options: BootCacheOptions = BOOT_CACHE, still = true): Layers {
  // still = ยืนเฉย (ไม่เดิน ไม่ตี ไม่ม้วน) · ท่าอื่นวาดทางเดิมของ Codex ทั้งหมด แม้ท่าจะซ้ำ (เช่นเดินชนกำแพง ท่าค้างกลางก้าว)
  if (!options.on || !still || !usesNoviceLegs(existing, bits)) return noviceLayers(existing, bits, active);
  const own = hasNovicePiece(bits, "legs") ? bits - NOVICE_LOOK.legs : bits;
  return noviceLayers({ ...existing, legs: (c: CanvasRenderingContext2D, r: Rig) => cachedItemLegs(c, r) } as Existing, own, active);
}
