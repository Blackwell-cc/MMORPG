// มอนทุ่งใบอ่อน 5 ชนิดบนจอ (แชมป์ · G6.23 · 15 ธ.ค. 2026 · ทดลองเล่นตามที่เจ้าของขอ ภาพยังเป็นข้อเสนอของ Codex)
// ตัววาดท่าของ Codex ที่คัดไบต์ตรง (codex/youngleaf/meadow-motion-v2 · youngleaf-break/stun.mjs) + แผ่นภาพ concepts.png
// ต่อแบบเดียวกับ previews/youngleaf-hunt/paint.mjs (paintMonster) · ท่า/โดน/แตก/สตัน/ตาย มาจากเหตุการณ์ของห้องผ่าน RigClock
// สืบจาก SlimeView เพื่อใช้หลอด HP โล่ ป้ายสตัน การล็อกเป้า และจุดเรียกเดิมใน world.ts ทั้งหมด
import { renderScale } from "../../logic/render-scale.ts";
import { draw as drawGlade } from "./codex/youngleaf/meadow-motion-v2/glade.mjs";
import { draw as drawForest } from "./codex/youngleaf/meadow-motion-v2/forest.mjs";
import { draw as drawShell } from "./codex/youngleaf/meadow-motion-v2/shell.mjs";
import { drawStun } from "./codex/youngleaf/youngleaf-break/stun.mjs";
import type { WorldImages } from "./assets.ts";
import { clipLayers, type LocalBox } from "./filter-plate.ts";
import { calmNow, paintBreak } from "./monster-break.ts";
import { SLIME_ART_SCALE, SlimeView } from "./slime.ts";
import { loadSheetImage, sheetFraction } from "./sheet-fetch.ts";
import { RIG_SCALE } from "./warrior-rig.ts";
import { UNIT } from "./units.ts";
import { lookFlip, lookScale, RIG_MS, type RigFamily, type YoungleafLook } from "./youngleaf-look.ts";

/**
 * ความสูง Warrior V99g ในเกม (หน่วยเดโม) = ท่ายืน 448 px ของโครง × RIG_SCALE
 * วัดในเบราว์เซอร์ 15 ธ.ค. (dress + evaluate("idle") ขอบโปร่งใส alpha > 8) = 102.1 หน่วยเดโม = 125.6 พิกเซลโลก
 * ตรงกับฐาน V2 ที่เจ้าของยืนยัน ("Warrior V99g สูง 125 พิกเซลโลก" previews/monster-scale-v2/README.md)
 */
export const WARRIOR_STAND_RIG_PX = 448;
export const WARRIOR_HEIGHT_DEMO = WARRIOR_STAND_RIG_PX * RIG_SCALE;

const RIGS: Readonly<Record<RigFamily, typeof drawGlade>> = { glade: drawGlade, forest: drawForest, shell: drawShell };

/** แผ่นภาพ 3 × 2 ช่องละ 512 → ช่องแยก (โหลดครั้งเดียวต่อหน้า ระหว่างโหลดวาดสไลม์เดิมแทน) */
const ATLAS_URL = `${import.meta.env?.BASE_URL ?? "/"}art/youngleaf/concepts.png`;
let cells: HTMLCanvasElement[] | undefined;
let loading = false;
/** (G9.77) แผ่นภาพโหลดพลาด: ไม่ขอซ้ำทุกเฟรม รอ retryYoungleafAtlas() */
let atlasFailed = false;
let atlasRetries = 0;
/** (G9.77) แผ่นที่กำลังโหลด (นับไบต์ให้จอโหลดผ่าน sheet-fetch.ts) */
let atlasImg: HTMLImageElement | undefined;
/** (G9.77) ส่วนของแผ่นภาพที่มาถึงแล้ว 0–1 (ตัดช่องเสร็จ = 1) */
function atlasProgress(): number {
  return cells ? 1 : sheetFraction(atlasImg);
}
/** (G9.77) ขอแผ่นภาพใหม่ถ้าครั้งก่อนพลาด · คืน 1 ถ้าขอใหม่ */
export function retryYoungleafAtlas(): number {
  if (!atlasFailed) return 0;
  atlasFailed = false;
  atlasRetries++;
  atlasCells();
  return 1;
}
function atlasCells(): HTMLCanvasElement[] | undefined {
  if (cells || loading || atlasFailed || typeof Image === "undefined") return cells;
  loading = true;
  const img = new Image();
  atlasImg = img;
  img.decoding = "async";
  img.onerror = () => {
    loading = false;
    atlasFailed = true;
  };
  img.onload = () => {
    cells = Array.from({ length: 6 }, (_, i) => {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      c.getContext("2d")!.drawImage(img, (i % 3) * 512, Math.floor(i / 3) * 512, 512, 512, 0, 0, 512, 512);
      return c;
    });
  };
  loadSheetImage(img, atlasRetries ? `${ATLAS_URL}?retry=${atlasRetries}` : ATLAS_URL);
  return undefined;
}

/**
 * ท่ายืน/เดิน (ท่าที่เห็นบ่อยที่สุด) อบเป็นภาพเล็กล่วงหน้า 24 จังหวะต่อรอบ แล้ววาดภาพเดียวต่อตัว
 * วัด 15 ธ.ค.: rig สด 0.32 ms/ตัว · ภาพอบ 0.04 ms/ตัว · ท่าตี โดน ตาย สตัน ยังวาดสด (เกิดไม่บ่อย)
 * ความละเอียด = สเกลจอที่ซูม 1.25 × devicePixelRatio · เก็บสูงสุด BAKE_LIMIT ภาพ (ทิ้งภาพเก่าสุด)
 */
const BAKE_PHASES = 24;
const BAKE_LIMIT = 160;
interface Baked {
  canvas: HTMLCanvasElement;
  /** มุมซ้ายบนของภาพอบในพิกัดช่อง 512 */
  ox: number;
  oy: number;
  /** สเกลภาพอบเทียบพิกัดช่อง 512 */
  s: number;
}
const baked = new Map<string, Baked>();
/** (G9.92 · แชมป์ ทีม G 25 ธ.ค. 2026) ตัวนับไว้ตรวจว่าภาพอบพอไหม: สร้างใหม่ ใช้ซ้ำ ทิ้งเพราะเต็ม (เครื่องมือวัดอ่านผ่าน world.ts __upclassBakes) */
const bakeCount = { made: 0, hits: 0, evicted: 0 };
export function bakeStats(): { made: number; hits: number; evicted: number; kept: number; limit: number } {
  return { ...bakeCount, kept: baked.size, limit: BAKE_LIMIT };
}
function bakePose(look: YoungleafLook, frame: HTMLCanvasElement, state: "idle" | "move", phase: number, k: number): Baked | undefined {
  const key = `${look.key}|${state}|${phase}`;
  const hit = baked.get(key);
  if (hit) {
    bakeCount.hits++;
    baked.delete(key);
    baked.set(key, hit);
    return hit;
  }
  if (typeof document === "undefined") return undefined;
  const dpr = Math.max(1, renderScale());
  const s = k * UNIT * 1.25 * dpr;
  const [ax, ay, h] = look.anchor;
  // The 229 px body excludes both ears. Include the full bunny plus headroom
  // for the 64 px leap and rotating ears, without changing scale or pivot.
  const fullCell = look.key === "sprout-bun";
  const ox = fullCell ? 0 : Math.max(0, ax - 0.95 * h);
  const oy = fullCell ? -80 : Math.max(0, ay - 1.2 * h);
  const w = fullCell ? 512 : Math.min(512, ax + 0.95 * h) - ox;
  const hh = fullCell ? 512 - oy : Math.min(512, ay + 0.2 * h) - oy;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * s));
  canvas.height = Math.max(1, Math.ceil(hh * s));
  const c = canvas.getContext("2d");
  if (!c) return undefined;
  c.scale(s, s);
  c.translate(-ox, -oy);
  RIGS[look.family](c, frame, look.key, state, phase / BAKE_PHASES);
  const out = { canvas, ox, oy, s };
  bakeCount.made++;
  baked.set(key, out);
  if (baked.size > BAKE_LIMIT) {
    bakeCount.evicted++;
    baked.delete(baked.keys().next().value!);
  }
  return out;
}

/** (G18.118) กรอบของแสงขาวตอนโดน ในพิกัดช่องภาพ 512: เผื่อครึ่งช่องทุกด้าน (ท่ากระโดด หู ก้าม ชิ้นที่กระเด็น) */
export const FLASH_BOX: LocalBox = { left: -256, top: -256, right: 768, bottom: 768 };

export class YoungleafView extends SlimeView {
  private readonly k: number;

  constructor(
    id: string,
    typeId: string,
    readonly look: YoungleafLook,
  ) {
    super(id, typeId);
    this.k = lookScale(look, WARRIOR_HEIGHT_DEMO);
    // ภาพตายเป็นท่าของ rig เอง ไม่ใช้ภาพสไลม์แตกตัวของ world.ts
    this.burst = true;
  }

  /** ท่าตีจากวงเตือนของห้อง (ActionEvent): เริ่มง้าง elapsedS วินาทีที่แล้ว โดนเมื่อครบ windupS */
  startStrike(now: number, elapsedS: number, windupS: number, actionId = ""): void {
    const start = (now - elapsedS) * 1000;
    this.clock.onAction(actionId, start, start + windupS * 1000);
  }

  override bodyHeight(): number {
    return WARRIOR_HEIGHT_DEMO * this.look.heightVsWarrior;
  }

  /** (G9.77) วาดจากแผ่นภาพ 3 × 2 ช่อง: ยังไม่มา = วาดเป็นสไลม์ (ผิดรูป) จอโหลดจึงรอ */
  override artReady(): boolean {
    return atlasCells() !== undefined;
  }

  override artFailed(): boolean {
    return atlasFailed;
  }

  override artProgress(): number {
    return atlasProgress();
  }

  override barOffset(): number {
    return WARRIOR_HEIGHT_DEMO * this.look.topVsWarrior + (this.look.key === "sprout-bun" ? 30 : 16);
  }

  override shadowScale(): number {
    return Math.min(1.5, Math.max(0.85, this.bodyHeight() / 56)) * SLIME_ART_SCALE;
  }

  protected override respawn(): void {
    super.respawn();
    this.burst = true;
  }

  override lift(): number {
    return 0;
  }

  override hit(now: number, power: number, angle: number, killed: boolean): void {
    super.hit(now, power, angle, killed);
    this.clock.onHit(now * 1000, killed ? { killed: true } : {});
  }

  override tick(now: number): { burstNow: boolean } {
    super.tick(now);
    // ท่าตายของ rig จบแล้วซ่อน (เกิดใหม่: setMode ใน SlimeView เปิดกลับ)
    if (this.deadAt !== null && !this.hidden && (now - this.deadAt) * 1000 > RIG_MS.death + 120) this.hidden = true;
    return { burstNow: false };
  }

  override draw(ctx: CanvasRenderingContext2D, img: WorldImages, now: number): void {
    if (this.hidden) return;
    const frames = atlasCells();
    if (!frames) {
      super.draw(ctx, img, now);
      return;
    }
    const ms = now * 1000;
    const look = this.look;
    const frame = frames[look.cell]!;
    const calm = calmNow();
    const stun = this.deadAt === null ? this.stunLook(now) : undefined;
    const [state, u] = this.clock.pose(ms);
    const lunge = state === "attack" && !calm ? 21 * Math.sin(u * Math.PI) : 0;
    const angle = this.facingAngle;
    const height = this.bodyHeight();
    ctx.save();
    ctx.translate(this.x + lunge * Math.cos(angle), this.y + lunge * Math.sin(angle));
    if (stun) paintBreak(ctx, 0, 0, height, stun, "back");
    ctx.save();
    const k = this.k;
    ctx.scale(lookFlip(look, angle) ? -k : k, k);
    ctx.translate(-look.anchor[0], -look.anchor[1]);
    const age = now - this.hitAt;
    if (age >= 0 && age < 0.047) {
      clipLayers(ctx, FLASH_BOX);
      ctx.filter = "brightness(0) invert(1)";
    }
    const rig = RIGS[look.family];
    const cached = !stun && (state === "idle" || state === "move") ? bakePose(look, frame, state, Math.floor(u * BAKE_PHASES) % BAKE_PHASES, k) : undefined;
    if (stun) drawStun(ctx, frame, look.key, stun.u, rig, calm);
    else if (cached) ctx.drawImage(cached.canvas, cached.ox, cached.oy, cached.canvas.width / cached.s, cached.canvas.height / cached.s);
    else rig(ctx, frame, look.key, state, u);
    ctx.restore();
    if (stun) paintBreak(ctx, 0, 0, height, stun, "front");
    ctx.restore();
  }
}
