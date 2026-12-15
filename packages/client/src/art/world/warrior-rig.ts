// Warrior V99g ในเกมจริง (แชมป์ · G16.8 · 15 ธ.ค. 2026) · ภาพอย่างเดียว ไม่เปลี่ยนตัวเลขเกม
// ตัวต่อของ previews/warrior-play-v99f/review.mjs (drawSelf, drawArea, logSwing) เขียนใหม่ให้ใช้กับผู้เล่นทุกคนในเกม
// ตัววาดทั้งหมดเป็นของ Codex ที่คัดไบต์ตรง (codex/warrior-v99g/ · tools/sync-visual-v99g.mjs) ไฟล์นี้แค่เลือกท่าและส่งเวลา
// - เวลาท่า: WarriorAction ของเกม (เวลาเริ่มจากเหตุการณ์ action ที่เซิร์ฟเวอร์ยืนยัน · swingAtMs/atMs/durationMs จาก shared/data/warrior.ts)
//   poseAt ของ Codex แปลงเวลาเป็นคีย์ภาพ 0 → .4 (เริ่มเหวี่ยง) → .6 (โดน) → 1 (จบ) ทีละช่วง
// - เดิน: ระยะที่ตัวละครเลื่อนจริงขับรอบก้าว · ตัวเรา: ไม่มีคำสั่งเดินในเฟรมนี้ = ท่ายืนทันที · คนอื่น: ไม่ได้เลื่อนเกิน 0.12 วินาที = ยืน
// - ม้วนหน้า: เวลาจากภาพท่าพุ่ง (DashFx) ของคนนั้น · ระหว่างม้วนไม่วาดท่าตี (เซิร์ฟเวอร์ตัดท่าตีเมื่อพุ่งอยู่แล้ว)
// - ดาบกวาด Q: วงเวทที่เท้าตั้งแต่เริ่มท่า · คลื่นและรอยร้าวเริ่มที่จังหวะโดน พัดเดียวกับที่เซิร์ฟเวอร์ตรวจ (ตำแหน่ง ณ จังหวะโดน มุมของท่า ระยะ reach กว้าง spread)
// ?warrior=old = ภาพ Warrior เดิม (warrior-v8 + wide-sweep) ไว้เทียบ
import type { LifePose } from "../../view/renderer.ts";
import { evaluate } from "./codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import { dress, type WardrobeImages } from "./codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs";
import { at, sizes, solve, type Joint, type Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import { locomotion, profiles, scale as GAIT_SCALE } from "./codex/warrior-v99g/warrior-gait-v99c/gait.mjs";
import { motionMs, poseAt, rollPose, socket, strike, type RigAction } from "./codex/warrior-v99g/warrior-play-v99f/poses.mjs";
import { paintEdge, paintRibbon } from "./codex/warrior-v99g/warrior-play-v99f/blade.mjs";
import { durationS as SEAL_TAIL_S, paintCast } from "./codex/warrior-v99g/warrior-play-v99f/cast.mjs";
import { durationS as SWEEP_S, paintSweep } from "./codex/warrior-v99g/warrior-play-v99f/sweep.mjs";
import { profile } from "./codex/warrior-v99g/warrior-play-v99g/profile.mjs";
import { UNIT } from "./units.ts";

/** วาด Warrior ด้วยโครง V99g (ค่าเริ่ม) · ?warrior=old = ภาพเดิม */
export const RIG_ON: boolean = typeof location === "undefined" || new URLSearchParams(location.search).get("warrior") !== "old";
/** โปรไฟล์ V99g (ท่า Q ฟันลง ทิศคลื่น รอยร้าว) ใส่เป็น action.visual */
export const RIG_PROFILE: unknown = profile;
/** หน่วยเดโมต่อพิกเซลภาพของโครง (review.mjs bodyScale) */
export const RIG_SCALE = 0.228;
/** พิกเซลโลกต่อรอบก้าววิ่ง (gait jog) */
const STRIDE = profiles.jog.stride * GAIT_SCALE;
/** ออกตัวจากท่ายืนเป็นท่าวิ่ง (วินาที) · review.mjs */
const TAKEOFF_S = 0.092;
/** เลื่อนไกลกว่านี้ในเฟรมเดียว (พิกเซลโลก) = วาร์ปหรือย้ายจุด ไม่ใช่ก้าว */
const JUMP_PX = 65;

/** ภาพที่โครงใช้ (จาก WorldImages) */
export interface RigArt {
  idle: CanvasImageSource;
  rig: CanvasImageSource;
  wolfShield: CanvasImageSource;
}

/** สิ่งที่ตัววาดโครงอ่านจาก WarriorView */
export interface RigActor {
  readonly wx: number;
  readonly wy: number;
  readonly facing: 1 | -1;
  readonly life: LifePose;
  readonly action: (RigAction & { facing: 1 | -1 }) | undefined;
  readonly isSelf: boolean;
  /** เลื่อนจริงภายใน 0.12 วินาทีล่าสุด (WarriorView.moving) */
  readonly moving: boolean;
  /** ตัวเรา: มีคำสั่งเดินในเฟรมนี้ (ฉากส่งมา) */
  readonly walkIntent: boolean;
  /** บิตชุด V99g (logic/warrior-look.ts) */
  readonly rigBits: number;
}

/** ม้วนหน้า: u = 0..1 ของเวลาพุ่ง · face = ทิศม้วนตามทางพุ่ง (0 = ใช้ทิศที่หัน) */
export interface RollNow {
  u: number;
  face: 1 | -1 | 0;
}

/** ภาพท่าพุ่งของคนนี้ → ม้วนอยู่ไหม (nowMs = performance.now()) */
export function rollOf(fx: { startAt: number; moveS: number; path: readonly { x: number }[] } | undefined, nowMs: number): RollNow | null {
  if (!fx || !(fx.moveS > 0)) return null;
  const u = (nowMs - fx.startAt) / (fx.moveS * 1000);
  if (!(u >= 0 && u < 1)) return null;
  const first = fx.path[0];
  const last = fx.path[fx.path.length - 1];
  const dx = first && last ? last.x - first.x : 0;
  return { u, face: Math.abs(dx) > 1 ? (dx < 0 ? -1 : 1) : 0 };
}

/** สถานะท่าของผู้เล่นหนึ่งคน (เก็บใน WarriorView) */
export class RigState {
  private x = Number.NaN;
  private y = 0;
  private time = 0;
  private phase = 0.47;
  private pose: Rig | null = null;
  private source: Rig | null = null;
  private changed = 0;
  /** ท่าที่วาดล่าสุด: idle jog basic skill dash */
  mode = "idle";
  /** เท้าที่ลงพื้นตอนวิ่ง (0/1) · ไม่ได้วิ่ง = -1 (เสียงเท้า) */
  foot = -1;
  /** (ไว้ตรวจ) ค่าที่ใช้วาดล่าสุด */
  drawnAt = Number.NEGATIVE_INFINITY;
  drawnFace: 1 | -1 = 1;
  drawnBits = 0;
  /** วงเวทของ Q (เวลาเริ่มท่า วินาทีนาฬิกาวาด) */
  cast: { time: number; contactS: number } | undefined;
  /** คลื่นและรอยร้าวของ Q ณ จังหวะโดน (พิกเซลโลก) */
  fan: { time: number; area: SweepArea; originTip: [number, number] } | undefined;

  /** วาดตัวละคร ctx อยู่ในหน่วยเดโม (x, y) = จุดเท้า */
  draw(v: RigActor, ctx: CanvasRenderingContext2D, art: RigArt, now: number, x: number, y: number, roll: RollNow | null, calm: boolean): void {
    const alive = v.life.kind === "alive";
    if (Number.isNaN(this.x)) {
      this.x = v.wx;
      this.y = v.wy;
      this.time = now;
      this.changed = now;
    }
    const distance = Math.hypot(v.wx - this.x, v.wy - this.y);
    const dt = now - this.time;
    this.x = v.wx;
    this.y = v.wy;
    this.time = now;
    const rolling = !!roll && alive;
    const a = v.action;
    const attack = !rolling && a && now >= a.startAt && alive ? a : undefined;
    const moving = alive && distance < JUMP_PX && (v.isSelf ? v.walkIntent && v.moving : v.moving);
    const mode = rolling ? "dash" : attack ? attack.kind : moving ? "jog" : "idle";
    if (this.mode !== mode || dt > 0.25 || distance >= JUMP_PX) {
      // ออกตัวจากท่ายืนเท่านั้นที่ค่อย ๆ เปลี่ยน · ปล่อยปุ่มแล้วกลับท่ายืนในเฟรมนี้เลย
      this.source = this.mode === "idle" && moving && dt < 0.25 ? this.pose : null;
      this.changed = now;
      if (moving && this.mode !== "jog") this.phase = 0.47;
      this.mode = mode;
    }
    let pose: Rig;
    let spin: ReturnType<typeof rollPose> | undefined;
    if (rolling) {
      spin = rollPose(roll.u);
      pose = spin.pose;
    } else if (attack) pose = strike(attack, now);
    else if (moving) {
      this.phase = (this.phase + distance / STRIDE) % 1;
      pose = locomotion("jog", this.phase * STRIDE);
      const t = (now - this.changed) / TAKEOFF_S;
      if (this.source && t < 1) pose = settle(this.source, pose, Math.max(0, t));
      else this.source = null;
    } else pose = evaluate("idle", (now - this.changed) * 1000);
    this.pose = pose;
    this.foot = moving && !attack && !rolling ? Math.floor(this.phase * 2) % 2 : -1;
    const face: 1 | -1 = rolling && roll.face ? roll.face : v.facing;
    const bits = v.rigBits;
    this.drawnAt = now;
    this.drawnFace = face;
    this.drawnBits = bits;

    const parts: WardrobeImages = { face: art.idle, parts: art.rig, shield: art.wolfShield };
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(RIG_SCALE * face, RIG_SCALE);
    if (spin) {
      ctx.translate(0, spin.center - spin.lift);
      ctx.rotate(spin.angle);
      ctx.translate(0, -spin.center);
    }
    if (attack) {
      const fx = { action: attack, rig: pose, bits };
      const t = motionMs(attack, now) / 1000;
      paintRibbon(ctx, t, fx, calm);
      dress(ctx, parts, pose, bits);
      paintEdge(ctx, t, fx, calm);
    } else dress(ctx, parts, pose, bits);
    ctx.restore();
  }

  /** เริ่มท่าใหม่: Q เริ่มวงเวทที่เท้า · ท่าตีปกติไม่มี */
  startAction(a: RigAction): void {
    this.cast = a.kind === "skill" ? { time: a.startAt, contactS: (a.move.beats[0]?.atMs ?? 0) / 1000 } : undefined;
  }

  /** ม้วน ล้ม หรือท่าถูกตัด: เลิกวงเวทที่ยังไม่ถึงจังหวะโดน (คลื่นที่ปล่อยแล้วจางต่อจนจบ) */
  cancelCast(): void {
    this.cast = undefined;
  }

  /** Q ถึงจังหวะโดน: คลื่นและรอยร้าวในพัดเดียวกับที่เซิร์ฟเวอร์ตรวจ · ปลายดาบจากชิ้นที่สวมตอนนี้ */
  release(a: RigAction & { facing: 1 | -1 }, area: SweepArea, bits: number, now: number): void {
    this.fan = { time: now, area, originTip: sweepOrigin(a, bits) };
  }

  /** ชั้นพื้น (พิกเซลโลก ก่อนตัวละคร): คลื่นกับรอยร้าวตรึงที่โลก · วงเวทตามเท้าคนร่าย */
  paintGround(ctx: CanvasRenderingContext2D, v: RigActor, now: number, calm: boolean): void {
    if (v.life.kind !== "alive") {
      this.cast = undefined;
      this.fan = undefined;
      return;
    }
    const fan = this.fan;
    if (fan) {
      const age = now - fan.time;
      if (age >= SWEEP_S) this.fan = undefined;
      else paintSweep(ctx, age, { ...fan.area, originTip: fan.originTip, visual: RIG_PROFILE }, calm);
    }
    const cast = this.cast;
    if (cast) {
      const age = now - cast.time;
      if (age >= cast.contactS + SEAL_TAIL_S) this.cast = undefined;
      else paintCast(ctx, age, { x: v.wx, y: v.wy, contactS: cast.contactS }, calm);
    }
  }

  /** มีภาพพื้นค้างอยู่ไหม (ไว้ข้ามคนที่ไม่มี) */
  get busyGround(): boolean {
    return !!(this.cast || this.fan);
  }
}

/** พัดของดาบกวาด (พิกเซลโลก) = AreaShape cone ที่เซิร์ฟเวอร์ใช้ตรวจโดน */
export interface SweepArea {
  x: number;
  y: number;
  angle: number;
  radius: number;
  spread: number;
}

/** ปลายดาบ ณ จังหวะโดน เทียบกับเท้า (พิกเซลโลก) · คลื่นออกจากจุดนี้ (review.mjs logSwing) */
export function sweepOrigin(a: RigAction & { facing: 1 | -1 }, bits: number): [number, number] {
  const contact = a.move.beats[0]?.atMs ?? 0;
  const [x, y] = socket(poseAt(a, contact), bits).tip;
  return [x * UNIT * RIG_SCALE * a.facing, y * UNIT * RIG_SCALE];
}

/** ออกตัว: ผสมข้อต่อ ไม่ผสมภาพ · ขาแก้ข้อใหม่ให้เข่าและรองเท้ายาวเท่าเดิม (review.mjs settle) */
function settle(a: Rig, b: Rig, t: number): Rig {
  const u = t * t * (3 - 2 * t);
  const mix = (p: number, q: number): number => p + (q - p) * u;
  const point = (p: Joint, q: Joint): Joint => ({ x: mix(p.x, q.x), y: mix(p.y, q.y), a: mix(p.a, q.a) });
  const arm = (from: Rig["right"], to: Rig["right"]): Rig["right"] => {
    const shoulder = point(from.shoulder, to.shoulder);
    const elbow = at(shoulder, sizes.upper, 0, mix(from.elbow.a, to.elbow.a) - shoulder.a);
    const hand = at(elbow, sizes.fore, 0, mix(from.hand.a, to.hand.a) - elbow.a);
    return { shoulder, elbow, hand };
  };
  const leg = (from: Rig["near"], to: Rig["near"]): Rig["near"] => {
    const hip = point(from.hip, to.hip);
    const foot = point(from.ankle, to.ankle);
    return solve({ x: hip.x + 29, y: hip.y, near: [foot.x, foot.y, foot.a] }).near;
  };
  return {
    root: point(a.root, b.root),
    chest: point(a.chest, b.chest),
    neck: point(a.neck, b.neck),
    head: point(a.head, b.head),
    right: arm(a.right, b.right),
    left: arm(a.left, b.left),
    near: leg(a.near, b.near),
    far: leg(a.far, b.far),
  };
}
