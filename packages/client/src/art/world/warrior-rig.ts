import { warriorClassPainter } from "./warrior-ii-view.ts";
import { StrideLean, leanStride } from "./stride-lean.ts";
import { hasMain, hasOff } from "../../logic/warrior-look.ts";
import { forgeGlow } from "./forge-glow.ts";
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
import { fittedHead } from "./character-look.ts";
import { outfitLayers, type OutfitImages } from "./outfit-layers.ts";
import { classLayers } from "./class-costume.ts";
import { draw as drawLayers } from "./codex/mage/mage.mjs";
import { type WardrobeImages } from "./codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs";
import { at, sizes, solve, type Joint, type Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import { locomotion, profiles, scale as GAIT_SCALE } from "./codex/warrior-v99g/warrior-gait-v99c/gait.mjs";
import { motionMs, poseAt, rollPose, socket, strike, type RigAction } from "./codex/warrior-v99g/warrior-play-v99f/poses.mjs";
import { paintEdge, paintRibbon } from "./codex/warrior-v99g/warrior-play-v99f/blade.mjs";
import { durationS as SEAL_TAIL_S, paintCast } from "./codex/warrior-v99g/warrior-play-v99f/cast.mjs";
import { durationS as SWEEP_S, paintSweep } from "./codex/warrior-v99g/warrior-play-v99f/sweep.mjs";
import { profile } from "./codex/warrior-v99g/warrior-play-v99g/profile.mjs";
import { stormFront } from "./codex/warrior-v99g/warrior-play-v103/effects.mjs";
import { UNIT } from "./units.ts";
import { StrikeRun, strikeOf, type StrikePathView } from "./warrior-strikes.ts";
import { paintShieldOrbit } from "./warrior-shield-orbit.ts";
import { NOVICE_BREATH_S, NOVICE_SLASH_LEAD_S, NOVICE_SLASH_S, noviceGleamAt, paintNoviceBreath, paintNoviceGleam, paintNoviceSlash, type NoviceFxArt } from "./novice-fx.ts";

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
/** (V108) บัฟที่ไม่เห็นท่าร่าย: เริ่มที่เวลานี้ในบัฟ = หลังแสงพุ่งจบ (ไม่เล่นช่วงเปิดซ้ำเมื่อเพิ่งเห็นผู้เล่น) */
const WARD_SETTLED_S = 1;

// (G18.67) ย้ายไป warrior-kit.ts (ไฟล์เบา ภาพตัวละครหน้าเลือกตัวละครใช้) ส่งต่อที่นี่ให้ที่อื่นใช้ได้เหมือนเดิม
import { warriorKit } from "./warrior-kit.ts";
import { isNullCanvas } from "./null-canvas.ts";
export { warriorKit };

/** ภาพที่โครงใช้ (จาก WorldImages) */
export interface RigArt extends Partial<OutfitImages>, NoviceFxArt {
  idle: CanvasImageSource;
  rig: CanvasImageSource;
  wolfShield: CanvasImageSource;
}

/** สิ่งที่ตัววาดโครงอ่านจาก WarriorView */
export interface RigActor {
  readonly starterOutfit?: boolean;
  /** ยังเป็นมือใหม่: ชุดบนตัวเป็น Novice B เสมอ (class-costume.ts) */
  readonly novice?: boolean;
  readonly forgeLevel?: number;
  readonly wx: number;
  readonly wy: number;
  readonly facing: 1 | -1;
  readonly life: LifePose;
  readonly action: (RigAction & { facing: 1 | -1; angle?: number }) | undefined;
  readonly isSelf: boolean;
  /** เลื่อนจริงภายใน 0.12 วินาทีล่าสุด (WarriorView.moving) */
  readonly moving: boolean;
  /** ตัวเรา: มีคำสั่งเดินในเฟรมนี้ (ฉากส่งมา) */
  readonly walkIntent: boolean;
  /** บิตชุด V99g (logic/warrior-look.ts) */
  readonly look?: import("./character-look.ts").CharacterLook;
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
  private readonly stride = new StrideLean();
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
  /** (G5.85) ท่าล่าสุดร่ายตอนเป็นมือใหม่ (จำตอนเริ่มท่า): ฟันฉับแทนวงเวท คลื่นไฟ และรอยร้าว */
  private novice = false;
  /** (G5.85) พักหายใจลึก: เวลาเริ่ม (วินาทีนาฬิกาวาด) */
  private breathAt = Number.NEGATIVE_INFINITY;
  /** (G5.19) สกิล R T G B Y ที่กำลังร่ายหรือแสงยังค้าง (warrior-strikes.ts) */
  run: StrikeRun | undefined;
  /**
   * (G5.19 · V108) บัฟตั้งโล่ DEF ที่ยังมีผล (PlayerView.guardUntil) · นาฬิกาวาด (วินาที)
   * start = จังหวะเปิดบัฟของท่าร่าย (ไม่เห็นท่าร่าย = ข้ามช่วงแสงพุ่ง) · until = หมดบัฟ
   */
  ward: { start: number; until: number; rank: number } | undefined;
  /** โดนตีครั้งล่าสุดระหว่างบัฟ (แสงวงสว่างขึ้นชั่วครู่) */
  private block = -10;
  /** ทางพุ่งที่เซิร์ฟเวอร์ส่งมาก่อนภาพเริ่ม (ท่าของเราที่ยังรอคิว) */
  private pendingPath: { moveId: string; path: StrikePathView; at: number } | undefined;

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
    } else if (attack && this.runOf(attack)) {
      const run = this.run!;
      pose = run.def.pose(now - run.cast.start, run.cast.dy, run.hits.length > 0);
    } else if (attack) pose = strike(attack, now);
    else if (moving) {
      this.phase = (this.phase + distance / STRIDE) % 1;
      pose = locomotion("jog", this.phase * STRIDE);
      const t = (now - this.changed) / TAKEOFF_S;
      if (this.source && t < 1) pose = settle(this.source, pose, Math.max(0, t));
      else this.source = null;
    } else pose = evaluate("idle", (now - this.changed) * 1000);
    // (V108) ตั้งโล่เป็นบัฟ: ไม่มีท่าถือโล่ค้างหลังร่าย เดิน ตี ใช้ท่าอื่นได้ตามปกติ
    this.pose = pose; // keep the unmodified pose as the next takeoff source
    const weight = this.stride.sample(now, moving, !alive || rolling || !!attack || distance >= JUMP_PX);
    pose = leanStride(pose, v.novice ? "novice" : "warrior", this.phase, weight);
    this.foot = moving && !attack && !rolling ? Math.floor(this.phase * 2) % 2 : -1;
    const run = attack ? this.runOf(attack) : undefined;
    const face: 1 | -1 = rolling && roll.face ? roll.face : run ? run.cast.face : v.facing;
    const bits = v.rigBits;
    this.drawnAt = now;
    this.drawnFace = face;
    this.drawnBits = bits;

    const layers = classLayers(outfitLayers(art, bits, v.look?.head?.key), bits, v.novice);
    const parts = { customHead: fittedHead(v.look?.head, layers), face: art.idle, parts: art.rig, shield: art.wolfShield };
    // (G18.86) ผู้เล่นนอกกล้อง: สถานะท่าเดินครบแล้ว (ข้างบน) ชั้นชุดและหัวเตรียมแล้ว (เริ่มโหลดภาพเหมือนวาดจริง) · ข้ามเฉพาะการวาด
    if (isNullCanvas(ctx)) return;
    // The shared wardrobe delegates armor, linen and both hands to the V99g painters.
    const advanced = v.novice ? undefined : warriorClassPainter;
    const paintBody = () => {
      if (advanced) {
        advanced(ctx, { actor:v, attack, pose, moving, rolling, distance, dt, now, calm });
        return;
      }
      drawLayers(ctx, { ...parts, outfit03: layers }, "warrior", warriorKit(bits), pose, 0, 0, 1, 1);
    };
    // Anchor to the interpolated feet. Keep the orbit outside the mirrored/rolling rig.
    const orbit = (front: boolean) => {
      const ward = alive && this.ward;
      if (!ward) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / UNIT, 1 / UNIT);
      paintShieldOrbit(ctx, now - ward.start, ward.until - now, calm, front, now - this.block);
      ctx.restore();
    };
    orbit(false);
    if (alive) this.paintBreath(ctx, x, y, now, false, calm, art);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(RIG_SCALE * face * ((pose as { mirror?: number }).mirror ?? 1), RIG_SCALE);
    if (spin) {
      ctx.translate(0, spin.center - spin.lift);
      ctx.rotate(spin.angle);
      ctx.translate(0, -spin.center);
    }
    if (run) {
      const t = now - run.cast.start;
      const params = { rig: pose, bits, dy: run.cast.dy, fx: art };
      run.def.trail?.(ctx, t, params, calm);
      paintBody();
      run.def.edge(ctx, t, params, calm);
    } else if (attack && attack.kind === "skill" && this.novice) {
      // (G5.85) ฟันฉับ: แสงครีมบนใบดาบ ไม่ใช่ริบบิ้นไฟของดาบกวาด
      paintBody();
      if (hasMain(bits)) {
        const { root, tip } = socket(pose, bits);
        paintNoviceGleam(ctx, art, root, tip, noviceGleamAt(motionMs(attack, now) / 1000), calm);
      }
    } else if (attack && attack.kind === "basic" && advanced) {
      paintBody();
    } else if (attack && hasMain(bits)) {
      const fx = { action: attack, rig: pose, bits };
      const t = motionMs(attack, now) / 1000;
      paintRibbon(ctx, t, fx, calm);
      paintBody();
      paintEdge(ctx, t, fx, calm);
    } else paintBody();
    if (alive && hasMain(bits) && v.forgeLevel && v.forgeLevel >= 7) {
      const { root, tip } = socket(pose, bits);
      forgeGlow(ctx, root[0]*.23 + tip[0]*.77, root[1]*.23 + tip[1]*.77, v.forgeLevel, now, calm, !!attack);
    }
    ctx.restore();
    orbit(true);
    if (alive) this.paintBreath(ctx, x, y, now, true, calm, art);
    if (run?.def.id === "storm") {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / UNIT, 1 / UNIT);
      stormFront(ctx, now - run.cast.start, 0, 0, calm);
      ctx.restore();
    }
  }

  /** ท่าที่กำลังเล่นคือสกิลที่ร่ายอยู่ไหม */
  private runOf(a: RigAction): StrikeRun | undefined {
    const run = this.run;
    return run && run.def.moveId === a.move.moveId && Math.abs(run.cast.start - a.startAt) < 1e-6 ? run : undefined;
  }

  /**
   * (G5.19) เริ่มสกิล R T G B Y: ภาพทั้งหมดใช้นาฬิกาเดียวกับท่า (a.startAt) · x, y = เท้าตอนเริ่ม (พิกเซลโลก)
   * ท่าอื่น (ดาบกวาด ตีปกติ) ไม่แตะ · ท่าใหม่ทับท่าเก่า (แสงเก่าที่ยังค้างหายไป)
   */
  startStrike(a: RigAction & { angle: number; facing: 1 | -1 }, x: number, y: number, novice = false): StrikeRun | undefined {
    const def = strikeOf(a.move.moveId, novice);
    if (!def) return undefined;
    this.run?.mute();
    const run = new StrikeRun(def, x, y, a.angle, a.startAt, a.facing);
    const pending = this.pendingPath;
    if (pending && pending.moveId === def.moveId && a.startAt - pending.at < 1.5) run.setPath(pending.path);
    this.pendingPath = undefined;
    this.run = run;
    return run;
  }

  /** แทงเปิดทาง: ทางพุ่งของเซิร์ฟเวอร์ · ภาพยังไม่เริ่ม = เก็บไว้ใช้ตอนเริ่ม */
  setStrikePath(moveId: string, path: StrikePathView, now: number): void {
    const run = this.run;
    if (run && run.def.moveId === moveId && !run.contact && now - run.cast.start < run.def.durationS) run.setPath(path);
    else this.pendingPath = { moveId, path, at: now };
  }

  /**
   * (V108) บัฟตั้งโล่ตามสถานะของเซิร์ฟเวอร์ ส่งทุกเฟรม · leftS = วินาทีที่บัฟเหลือ (guardUntil − เวลาเซิร์ฟเวอร์) · ≤ 0 = ไม่มีบัฟ
   * บัฟใหม่เริ่มแสงพุ่งที่จังหวะเปิดบัฟของท่าร่ายที่เห็น · ไม่เห็นท่าร่าย (เพิ่งเข้าระยะ) = วงนิ่งทันที
   */
  setWard(leftS: number, rank: number, now: number): void {
    if (!(leftS > 0)) {
      this.ward = undefined;
      return;
    }
    const run = this.run?.def.id === "guard" ? this.run : undefined;
    const castAt = run ? run.cast.start + run.def.impact : undefined;
    const ward = this.ward;
    if (!ward || (castAt !== undefined && castAt > ward.start + 0.5)) {
      this.ward = { start: castAt !== undefined && now - castAt < 1 ? castAt : now - WARD_SETTLED_S, until: now + leftS, rank };
      return;
    }
    ward.until = now + leftS;
    ward.rank = rank;
  }

  /** (V108) โดนตีระหว่างบัฟ: วงเวทสว่างขึ้นชั่วครู่ (ไม่มีบัฟ = ไม่มีภาพ) */
  struck(now: number): void {
    if (this.ward) this.block = now;
  }

  /** ยกป้ายชื่อ (พิกเซลโลก) ตามท่าที่ร่ายอยู่ */
  labelLift(now: number, calm: boolean): number {
    const run = this.run;
    if (!run) return 0;
    const t = now - run.cast.start;
    return t >= 0 && t < (run.def.labelS ?? run.def.durationS + 0.4) ? Math.max(0, run.def.label(t, calm)) : 0;
  }

  /** เริ่มท่าใหม่: Q เริ่มวงเวทที่เท้า · ท่าตีปกติไม่มี */
  startAction(a: RigAction, novice = false): void {
    this.novice = novice;
    // (G5.19) สกิล R T G B Y มีวงที่พื้นของตัวเอง (startStrike) ไม่ใช้วงเวทของ Q
    this.cast = a.kind === "skill" && !strikeOf(a.move.moveId) ? { time: a.startAt, contactS: (a.move.beats[0]?.atMs ?? 0) / 1000 } : undefined;
  }

  /** (G5.85) พักหายใจลึก: เริ่มที่ at (วินาทีนาฬิกาวาด) */
  breathe(at: number): void {
    this.breathAt = at;
  }

  /** (G5.85) พักหายใจลึก: ครึ่งหลังก่อนตัว ครึ่งหน้าหลังตัว ตามเท้าเสมอ ไม่กลับซ้ายขวาตามตัวละคร */
  private paintBreath(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, front: boolean, calm: boolean, art: RigArt): void {
    const age = now - this.breathAt;
    if (!(age < NOVICE_BREATH_S)) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / UNIT, 1 / UNIT);
    paintNoviceBreath(ctx, art, age, front, calm);
    ctx.restore();
  }

  /** ม้วน ล้ม หรือท่าถูกตัด: เลิกวงเวทที่ยังไม่ถึงจังหวะโดน (คลื่นที่ปล่อยแล้วจางต่อจนจบ) */
  cancelCast(): void {
    this.cast = undefined;
    // สกิลที่ยังไม่ถึงจังหวะโดน: เลิกภาพและเสียง · โดนแล้วให้แสงจางต่อจนจบ
    if (this.run && !this.run.contact) {
      this.run.mute();
      this.run = undefined;
    }
  }

  /** Q ถึงจังหวะโดน: คลื่นและรอยร้าวในพัดเดียวกับที่เซิร์ฟเวอร์ตรวจ · ปลายดาบจากชิ้นที่สวมตอนนี้ */
  release(a: RigAction & { facing: 1 | -1 }, area: SweepArea, bits: number, now: number): void {
    this.fan = { time: now, area, originTip: sweepOrigin(a, bits) };
  }

  /** ชั้นพื้น (พิกเซลโลก ก่อนตัวละคร): คลื่นกับรอยร้าวตรึงที่โลก · วงเวทตามเท้าคนร่าย */
  paintGround(ctx: CanvasRenderingContext2D, v: RigActor, now: number, calm: boolean, art?: RigArt): void {
    if (v.life.kind !== "alive") {
      this.cast = undefined;
      this.fan = undefined;
      this.run?.mute();
      this.run = undefined;
      this.ward = undefined;
      return;
    }
    const run = this.run;
    if (run) {
      const t = now - run.cast.start;
      if (t >= run.endS) this.run = undefined;
      else if (art && t >= 0 && t < run.def.lightS) {
        if (run.def.id === "storm" || (!run.contact && (run.def.id === "valor" || run.def.id === "quake"))) {
          run.cast.x = v.wx;
          run.cast.y = v.wy;
        }
        const contact = run.contact;
        // จุดกำเนิดแสงตรึงในโลกตอนโดน (เปลี่ยนชุดทีหลังก็ไม่เลื่อน) · พิกเซลโลกต่อพิกเซลโครง = RIG_SCALE·UNIT
        if (contact && !contact.point) contact.point = run.def.point(run.cast, v.rigBits, RIG_SCALE * UNIT);
        const images: WardrobeImages = { customHead: v.look?.head, face: art.idle, parts: art.rig, shield: art.wolfShield };
        run.def.ground(ctx, t, { cast: run.cast, contact, images, bits: v.rigBits }, calm);
      }
    }
    if (this.novice && (this.cast || this.fan)) return this.paintSlash(ctx, v, now, calm, art);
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

  /**
   * (G5.85) ฟันฉับของมือใหม่: เสี้ยวเริ่มพร้อมดาบที่เหวี่ยงลง ตามเท้าจนถึงจังหวะโดน แล้วตรึงที่โลกในพัดที่เซิร์ฟเวอร์ตรวจ
   * ท่าถูกตัดก่อนโดน (cancelCast) = ไม่มีเสี้ยว
   */
  private paintSlash(ctx: CanvasRenderingContext2D, v: RigActor, now: number, calm: boolean, art?: RigArt): void {
    const cast = this.cast;
    const fan = this.fan;
    if (fan && (!cast || fan.time >= cast.time)) {
      const age = now - fan.time;
      paintNoviceSlash(ctx, art, age, fan.area.x, fan.area.y, fan.area.angle, calm);
      if (age >= NOVICE_SLASH_S) this.cast = this.fan = undefined;
      return;
    }
    if (!cast) return;
    const age = now - cast.time - cast.contactS;
    if (age >= -NOVICE_SLASH_LEAD_S && age < 0) paintNoviceSlash(ctx, art, age, v.wx, v.wy, v.action?.angle ?? (v.facing < 0 ? Math.PI : 0), calm);
    else if (age >= NOVICE_SLASH_S) this.cast = undefined;
  }

  /**
   * (G5.19) ชั้นหน้าตัวละคร (พิกเซลโลก): แสงตอนโดนของสกิล แสงที่ตัวที่ถูกแทง และกำแพงโล่
   * แสงตอนโดนขึ้นเมื่อโดนจริง หรือท่าที่ขึ้นแม้ไม่โดน (V101 front)
   */
  paintFront(ctx: CanvasRenderingContext2D, v: RigActor, now: number, calm: boolean, art?: RigArt): void {
    if (v.life.kind !== "alive") return;
    const run = this.run;
    const contact = run?.contact;
    if (run && contact?.point && (run.def.groundStrike || run.def.showOnMiss || contact.hits.length)) {
      const age = now - contact.time;
      if (age >= 0 && age < run.def.burstS) {
        run.def.burst(ctx, age, { point: contact.point, dx: run.cast.dx, dy: run.cast.dy, points: contact.points, cast: run.cast, ...(art ? { fx: art } : {}) }, calm);
      }
    }
    if (run?.def.contactFx) {
      const limit = run.def.contactFxS ?? 0;
      for (const h of run.hits) {
        const age = now - h.time;
        if (age >= 0 && age < limit) run.def.contactFx(ctx, age, { x: h.x, y: h.y, dx: run.cast.dx, dy: run.cast.dy }, calm);
      }
    }
  }

  /** มีภาพพื้นค้างอยู่ไหม (ไว้ข้ามคนที่ไม่มี) */
  get busyGround(): boolean {
    return !!(this.cast || this.fan || this.run || this.ward);
  }

  /** มีภาพหน้าตัวละครค้างอยู่ไหม */
  get busyFront(): boolean {
    return !!(this.run || this.ward);
  }

  /** (G18.86) สกิลที่วาดกับตัว (แสงเอื้อมไกลกว่าตัว) ยังเล่นอยู่ (นาฬิกาวาด วินาที) */
  strikeLive(now: number): boolean {
    const run = this.run;
    return !!run && now - run.cast.start < run.endS;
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
