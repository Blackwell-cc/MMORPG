// (แชมป์ G7.74 · 19 ธ.ค. 2026) แสงของตกตามเกรด: ฝั่งโค้ดของ G7.44 (สเปกของ Codex · เจ้าของขอ 19 ธ.ค.)
// ธรรมดา = แสงขาวอ่อนแบบเดิม · เขียว = สว่างขึ้น · ฟ้า = ลำแสงพุ่งขึ้นเล็กน้อยตอนตก · ม่วง = ลำแสงพุ่งแรง
// เกรดอ่านจาก itemGrade() (G7.45) ไม่เพิ่มข้อมูลในห้อง · ทรงแสงตามต้นแบบ Codex previews/warrior-wide-sweep/loot.mjs (bd685d13):
// วงรีแสง glow() ซ้อนกัน แกนขาวอุ่น ลำแสงไล่จางขึ้นบน ประกายลอยขึ้น · วาดด้วยโค้ด ไม่มีไฟล์ภาพใหม่ · Codex ปรับหน้าตาภายหลังได้
// ประสิทธิภาพ: แสงทุกชั้นเป็นภาพที่วาดไว้ครั้งเดียว (ต่อสี) แล้ว drawImage ย่อขยาย ไม่สร้าง gradient หรือ array ทุกเฟรม
// ลดเอฟเฟกต์ (prefers-reduced-motion): ไม่มีจังหวะพุ่ง ไม่กะพริบ ไม่มีประกาย ลำแสงนิ่งที่ความสูงพักและจางลง
import { itemGrade, type ItemGrade } from "@upclass/shared/data/items.ts";

/** 0 ธรรมดา · 1 เขียว · 2 ฟ้า · 3 ม่วง */
export type DropTier = 0 | 1 | 2 | 3;

// (G7.193) ส้มใช้ลำแสงแรงสุดที่มีไปก่อน จนกว่าจะมีแสงของตัวเอง (G7.44)
const TIER_OF: Readonly<Record<ItemGrade, DropTier>> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 3 };

/** เกรดของชนิดไอเทม → ระดับแสง · รหัสที่ไม่รู้จักหรือไม่มีเกรด = ธรรมดา */
export function dropGlowTier(itemTypeId: string, grade?: string): DropTier {
  if (grade && Object.hasOwn(TIER_OF, grade)) return TIER_OF[grade as ItemGrade];
  return TIER_OF[itemGrade(itemTypeId)] ?? 0;
}

interface Glow {
  /** รัศมีแนวนอน/ตั้ง (หน่วยเดโม ก่อนคูณขนาดของตก) */
  rx: number;
  ry: number;
  color: string;
  alpha: number;
}

export interface DropBeam {
  /** ความสูงสุดตอนพุ่ง และความสูงตอนวางนิ่ง (หน่วยเดโม) */
  peak: number;
  idle: number;
  /** ความกว้างเทียบลำแสงต้นแบบ (24 หน่วย) */
  width: number;
  /** จากยอดพุ่งลดลงสู่ความสูงพักเร็วแค่ไหน (ต่อวินาที) */
  decay: number;
  outer: string;
  mid: string;
  core: string;
}

export interface DropGlowStyle {
  /** แสงขาวบนพื้นใต้ของ (ธรรมดา = ค่าเดิมของเกม) */
  ground: Glow;
  /** วงสีเกรดบนพื้น */
  tint?: Glow;
  /** แสงรอบตัวไอคอน ทั้งตอนลอยตกและตอนวาง (rx = ry) */
  halo?: Glow;
  beam?: DropBeam;
  /** ประกายลอยขึ้นตามลำแสง (ปิดเมื่อลดเอฟเฟกต์) */
  sparkles: number;
}

/** ทรงแสง 4 ระดับ · ธรรมดาใช้ค่าเดิมของ drawDropsGround (32×23 #ffffed 0.68) */
export const DROP_GLOW: readonly DropGlowStyle[] = [
  { ground: { rx: 32, ry: 23, color: "#ffffed", alpha: 0.68 }, sparkles: 0 },
  {
    ground: { rx: 36, ry: 26, color: "#fbffe6", alpha: 0.9 },
    tint: { rx: 48, ry: 17, color: "#8dff9e", alpha: 0.62 },
    halo: { rx: 20, ry: 20, color: "#e6ffd6", alpha: 0.55 },
    sparkles: 0,
  },
  {
    ground: { rx: 38, ry: 27, color: "#f4fdff", alpha: 0.92 },
    tint: { rx: 56, ry: 18, color: "#6cd4ff", alpha: 0.66 },
    halo: { rx: 22, ry: 22, color: "#dff6ff", alpha: 0.62 },
    beam: { peak: 140, idle: 74, width: 0.55, decay: 1.6, outer: "#4fb8ff", mid: "#a9e4ff", core: "#f4fcff" },
    sparkles: 0,
  },
  {
    ground: { rx: 42, ry: 29, color: "#fff6ff", alpha: 0.95 },
    tint: { rx: 72, ry: 22, color: "#b26bff", alpha: 0.72 },
    halo: { rx: 25, ry: 25, color: "#f1dcff", alpha: 0.7 },
    beam: { peak: 215, idle: 128, width: 1, decay: 0.9, outer: "#9b58ff", mid: "#d7a6ff", core: "#fff6ff" },
    sparkles: 12,
  },
];

/** เวลาตก (วินาที) เท่ากับจังหวะไอคอนใน world.ts · ลำแสงเริ่มตอนของแตะพื้น */
export const DROP_FALL_S = 0.58;
/** ลำแสงพุ่งถึงยอดใน 0.16 วินาทีหลังแตะพื้น (beacon ของต้นแบบ) */
const BEAM_RISE_S = 0.16;
/** ความสูงลำแสงต้นแบบ (หน่วยเดโม) ที่ภาพลำแสงวาดไว้ */
const BEAM_NOMINAL = 201;

/**
 * ความสูงลำแสง (หน่วยเดโม) ตามอายุของตก · ก่อนแตะพื้น = 0
 * ปกติ: พุ่งถึงยอดใน 0.16 วินาที แล้วลดสู่ความสูงพักและเต้นเบา ๆ · ลดเอฟเฟกต์: นิ่งที่ความสูงพักทันที
 */
export function beamHeight(beam: DropBeam, age: number, now: number, calm: boolean): number {
  const b = age - DROP_FALL_S;
  if (b < 0) return 0;
  if (calm) return beam.idle;
  const r = Math.min(1, b / BEAM_RISE_S);
  const rise = r * r * (3 - 2 * r);
  return (beam.idle + (beam.peak - beam.idle) * Math.exp(-beam.decay * b)) * rise * (1 + 0.05 * Math.sin(now * 3.1));
}

type Sprite = HTMLCanvasElement;

function canvas(w: number, h: number): Sprite {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

/** วงรีแสงแบบ glow() ของต้นแบบ: สีเต็มกลางวง จางหมดที่ขอบ (วาดครั้งเดียวต่อสี) */
const GLOW_PX = 128;
function glowSprite(color: string): Sprite {
  const c = canvas(GLOW_PX, GLOW_PX);
  const k = c.getContext("2d")!;
  const r = GLOW_PX / 2;
  const g = k.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  k.fillStyle = g;
  k.fillRect(0, 0, GLOW_PX, GLOW_PX);
  return c;
}

/** ลำแสงของต้นแบบ (4 ชั้น กว้าง 24/13/5/1.6 สูง 201/190/150/121 เบลอ 7/3/1) วาดไว้ครั้งเดียวต่อระดับ */
const BEAM_PX = 2;
const BEAM_HALF = 44;
const BEAM_TOP = 12;
function beamSprite(beam: DropBeam): Sprite {
  const c = canvas(BEAM_HALF * 2 * BEAM_PX, (BEAM_NOMINAL + BEAM_TOP) * BEAM_PX);
  const k = c.getContext("2d")!;
  k.scale(BEAM_PX, BEAM_PX);
  k.translate(BEAM_HALF, BEAM_NOMINAL + BEAM_TOP);
  const layers: [number, number, string, number][] = [
    [24, 201, beam.outer + "a0", 7],
    [13, 190, beam.mid + "ce", 3],
    [5, 150, beam.core, 1],
    [1.6, 121, "#ffffee", 0],
  ];
  for (const [w, h, col, blur] of layers) {
    const g = k.createLinearGradient(0, 0, 0, -h);
    g.addColorStop(0, col);
    g.addColorStop(0.35, col);
    g.addColorStop(1, beam.outer + "00");
    k.save();
    if (blur) k.filter = `blur(${blur}px)`;
    k.beginPath();
    k.moveTo(-w, 0);
    k.lineTo(-w * 0.33, -h);
    k.lineTo(w * 0.4, -h);
    k.lineTo(w, 0);
    k.closePath();
    k.fillStyle = g;
    k.fill();
    k.restore();
  }
  return c;
}

/** ประกายสี่แฉกแบบ star() ของต้นแบบ */
const STAR_PX = 32;
function starSprite(color: string): Sprite {
  const c = canvas(STAR_PX, STAR_PX);
  const k = c.getContext("2d")!;
  const m = STAR_PX / 2;
  const r = STAR_PX / 3;
  k.beginPath();
  k.moveTo(m, m - r * 1.5);
  k.lineTo(m + r * 0.21, m - r * 0.22);
  k.lineTo(m + r, m);
  k.lineTo(m + r * 0.21, m + r * 0.22);
  k.lineTo(m, m + r * 1.5);
  k.lineTo(m - r * 0.21, m + r * 0.22);
  k.lineTo(m - r, m);
  k.lineTo(m - r * 0.21, m - r * 0.22);
  k.closePath();
  k.fillStyle = color;
  k.fill();
  return c;
}

/** ภาพแสงที่วาดไว้แล้วของแต่ละระดับ (สร้างครั้งแรกที่มีของระดับนั้นตก) */
interface TierSprites {
  ground: Sprite;
  tint?: Sprite;
  halo?: Sprite;
  beam?: Sprite;
  beamGlow?: Sprite;
}

/**
 * (G18.12) ภาพแสงใช้ร่วมทุกตัววาดในหน้า: ตัวเตรียมภาพใต้จอโหลด (art/first-use-warm.ts) สร้างและวาดไว้ก่อน
 * ของตกชิ้นแรกในเกมจึงไม่ต้องสร้างแคนวาส เบลอลำแสง และส่งภาพขึ้นการ์ดจอในเฟรมนั้น (ภาพเล็ก รวมทุกระดับไม่ถึง 2 MB)
 */
const TIERS: (TierSprites | undefined)[] = [undefined, undefined, undefined, undefined];
let STAR: Sprite | undefined;
const SPOTS = new Map<string, Sprite>();

export class DropGlowPainter {
  private readonly tiers = TIERS;

  private sprites(tier: DropTier): TierSprites {
    let s = this.tiers[tier];
    if (!s) {
      const st = DROP_GLOW[tier]!;
      s = {
        ground: glowSprite(st.ground.color),
        tint: st.tint && glowSprite(st.tint.color),
        halo: st.halo && glowSprite(st.halo.color),
        beam: st.beam && beamSprite(st.beam),
        beamGlow: st.beam && glowSprite(st.beam.outer),
      };
      this.tiers[tier] = s;
    }
    return s;
  }

  private readonly spots = SPOTS;

  /** วงรีแสงสีใดก็ได้ (เช่นเงาใต้ของ) แบบ glow() ของต้นแบบ แต่ใช้ภาพที่วาดไว้แล้ว */
  spot(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry: number, alpha: number): void {
    let img = this.spots.get(color);
    if (!img) {
      img = glowSprite(color);
      this.spots.set(color, img);
    }
    this.glow(ctx, img, x, y, rx, ry, alpha);
  }

  private glow(ctx: CanvasRenderingContext2D, img: Sprite, x: number, y: number, rx: number, ry: number, alpha: number): void {
    if (rx <= 0 || ry <= 0 || alpha <= 0) return;
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * Math.min(1, alpha);
    ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
    ctx.globalAlpha = a;
  }

  /**
   * ชั้นพื้น (ใต้ตัวละคร): แสงขาวบนพื้น วงสีเกรด และลำแสง (ฟ้า ม่วง)
   * x y = จุดวางของบนพื้น (หน่วยเดโม) · k = ขนาดของตก · u = ความคืบหน้าการตก 0–1 · age = วินาทีตั้งแต่ตก
   * ไม่รวมเงาดำและวงระยะเก็บ (world.ts วาดเองเหมือนเดิม)
   */
  ground(ctx: CanvasRenderingContext2D, tier: DropTier, x: number, y: number, k: number, u: number, age: number, now: number, calm: boolean): void {
    const st = DROP_GLOW[tier]!;
    const sp = this.sprites(tier);
    const g = st.ground;
    this.glow(ctx, sp.ground, x, y - 9 * k, g.rx * k, g.ry * k, g.alpha * u);
    if (st.tint && sp.tint) {
      const t = st.tint;
      const pulse = calm ? 1 : 0.9 + 0.1 * Math.sin(now * 2.4 + x * 0.01);
      this.glow(ctx, sp.tint, x, y - 2 * k, t.rx * k, t.ry * k, t.alpha * u * pulse * (calm ? 0.8 : 1));
    }
    const beam = st.beam;
    if (!beam || !sp.beam || !sp.beamGlow) return;
    const h = beamHeight(beam, age, now, calm);
    if (h <= 0) return;
    const fade = calm ? 0.58 : 1;
    // แสงฟุ้งรอบลำ (glow สูงของ beacon ต้นแบบ)
    this.glow(ctx, sp.beamGlow, x, y - h * 0.42 * k, 40 * beam.width * k, h * 0.6 * k, 0.4 * fade);
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * fade;
    const sx = (k * beam.width);
    const sy = (k * h) / BEAM_NOMINAL;
    ctx.drawImage(sp.beam, x - BEAM_HALF * sx, y - (BEAM_NOMINAL + BEAM_TOP) * sy, BEAM_HALF * 2 * sx, (BEAM_NOMINAL + BEAM_TOP) * sy);
    ctx.globalAlpha = a;
    if (calm || st.sparkles === 0) return;
    const star = (STAR ??= starSprite("#ffffda"));
    for (let j = 0; j < st.sparkles; j++) {
      const v = (j * 0.617 + now * (0.31 + (j % 4) * 0.04)) % 1;
      const sxj = Math.sin(j * 19 + v * 2) * (10 + (j % 18)) * (1 - v * 0.55) * beam.width;
      const r = (1.5 + 3.8 * (0.5 + 0.5 * Math.sin(j + now * 5))) * Math.sin(Math.PI * v) * k;
      if (r <= 0.2) continue;
      const d = r * 3;
      ctx.drawImage(star, x + sxj * k - d / 2, y - v * h * 0.7 * k - d / 2, d, d);
    }
  }

  /** แสงรอบไอคอน (เขียวขึ้นไป) วาดก่อนไอคอน ทั้งตอนลอยตกและตอนวาง · ธรรมดาไม่มี (เหมือนเดิม) */
  halo(ctx: CanvasRenderingContext2D, tier: DropTier, x: number, y: number, k: number, now: number, calm: boolean): void {
    const st = DROP_GLOW[tier]!;
    if (!st.halo) return;
    const sp = this.sprites(tier);
    if (!sp.halo) return;
    const pulse = calm ? 1 : 1 + 0.08 * Math.sin(now * 3.3 + y * 0.02);
    this.glow(ctx, sp.halo, x, y, st.halo.rx * k * pulse, st.halo.ry * k * pulse, st.halo.alpha);
  }
}
