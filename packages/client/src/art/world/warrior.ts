import * as soul from "../soul/body.ts";
import { KNIFE_MOVES } from "@upclass/shared/data/assassin.ts";
// Warrior บนจอ: ยืนหายใจ วิ่ง 8 เฟรม และท่าโจมตีจากภาพที่เจ้าของอนุมัติ (warrior-v8 + warrior-v2)
// วิธีวาดและตัวเลขตัดภาพมาจาก previews/warrior-wide-sweep/app.mjs ของ Codex (drawWarrior, currentBlade)
// เวลาท่า: ลำดับภาพของเดโมถูกยืด/หดให้จังหวะเหวี่ยง โดน และจบท่า ตรงกับตารางท่าของเซิร์ฟเวอร์ (shared/data)
// (G16.8 แชมป์ 15 ธ.ค.) ค่าเริ่มวาดด้วยโครงข้อต่อ V99g (warrior-rig.ts) · ภาพเดิมข้างล่างใช้เมื่อเปิด ?warrior=old
import { moveForClass } from "@upclass/shared/data/novice-skills.ts";
import { CharacterLook } from "./character-look.ts";
import { HpMotion } from "../../logic/hp-motion.ts";
import { getMove, type MoveDef } from "@upclass/shared/data/moves.ts";
import { scaleMove } from "@upclass/shared/rules/attack-speed.ts";
import { ATTACK, BASIC_ATTACKS, SWORD_MARKS, WARRIOR_POSES } from "./codex/painters.js";
import type { WorldImages } from "./assets.ts";
import type { DashFx, LifePose } from "../../view/renderer.ts";
import { toDemo } from "./units.ts";
import { RIG_ON, RIG_PROFILE, RigState, rollOf, type RigArt } from "./warrior-rig.ts";

export type Pt = [number, number];
export interface BladeSample {
  root: Pt;
  tip: Pt;
  time: number;
}

/** ลำดับภาพของท่าในเดโม (วินาที) */
interface DemoTimeline {
  activeFrom: number;
  activeTo: number;
  contact: number;
  end: number;
  poses: ReadonlyArray<readonly [number, number]>;
}

export interface WarriorAction {
  id: number;
  kind: "basic" | "skill";
  combo: number;
  /** นาฬิกาวาด (วินาที) ตอนท่าเริ่มจริง */
  startAt: number;
  move: MoveDef;
  timeline: DemoTimeline;
  /** จุดเทียบเวลา: เวลาเซิร์ฟเวอร์ (มิลลิวินาที) กับเวลาในลำดับภาพเดโม (วินาที) */
  serverMs: number[];
  demoS: number[];
  angle: number;
  facing: 1 | -1;
  own: boolean;
  holdAt: number;
  holdUntil: number;
  hitStopped: boolean;
  contacted: boolean;
  swung: boolean;
  /** โปรไฟล์ท่าของโครง V99g (ท่า Q ฟันลง) · ภาพเดิมไม่ใช้ */
  visual?: unknown;
}

export type WarriorFrame = { type: "idle" } | { type: "run"; index: number } | { type: "attack"; index: number };

// หน่วยเดโมต่อรอบวิ่ง 8 เฟรม · เดิม 214 (manifest warrior-v8: cycleDistance) · 148 ตามข้อเสนอ v76 ของ Codex (coord/visual-handoff-v76.md)
// สองก้าว = 148 × 1.23 = 182.04 พิกเซลโลก ที่ความเร็ว 220 ครบ 8 เฟรมใน 0.827 วินาที (เดิม 1.196) ภาพเดิม 8 เฟรม ความเร็วเดินเท่าเดิม
// เจ้าของขอให้ใส่ลองในเกม 13 ธ.ค. 2026 · ถ้าไม่รับ เปลี่ยนกลับเป็น 214 บรรทัดเดียว
const RUN_CYCLE = 148;
const IDLE_SCALE = 0.228;
const MOVE_GRACE = 0.12; // หยุดรับตำแหน่งใหม่เกินนี้ถือว่าหยุดเดิน (วินาที) กันภาพสลับไปมาตอนข้อมูลมาเป็นช่วง
/** เร็วกว่านี้ (พิกเซลโลกต่อวินาที) จึงนับว่าเดิน การขยับเล็ก ๆ ตอนปรับตำแหน่งให้ตรงเซิร์ฟเวอร์ไม่นับ */
const RUN_MIN_SPEED = 30;

let nextActionId = 1;

/** เวลาเซิร์ฟเวอร์ -> เวลาในลำดับภาพ แบบเส้นตรงเป็นช่วง เลยท่าแล้วเดินต่อตามเวลาจริง */
function warp(serverMs: number[], demoS: number[], ms: number): number {
  const last = serverMs.length - 1;
  if (ms >= serverMs[last]!) return demoS[last]! + (ms - serverMs[last]!) / 1000;
  for (let i = 1; i <= last; i++) {
    if (ms <= serverMs[i]!) {
      const a = serverMs[i - 1]!;
      const b = serverMs[i]!;
      const u = b > a ? (ms - a) / (b - a) : 1;
      return demoS[i - 1]! + (demoS[i]! - demoS[i - 1]!) * Math.max(0, u);
    }
  }
  return demoS[last]!;
}

export function makeAction(spec: {
  moveId: string;
  comboIndex?: number;
  kind: "basic" | "skill";
  angle: number;
  startAt: number;
  own: boolean;
  /** (G4.28) ตีไว: เวลาท่าทุกช่วงหารด้วยค่านี้ · โครง V99g ของ Codex อ่านเวลาจาก action.move จึงได้ท่าที่เร็วขึ้นโดยไม่แก้ตัวท่า */
  rate?: number;
  /** (G5.110) คนฟันเป็น Novice: ฟันฉับใช้พัดเล็กของตัวเอง */
  novice?: boolean | undefined;
}): WarriorAction | undefined {
  const combo = spec.kind === "basic" ? (spec.comboIndex ?? 0) : 0;
  const table = moveForClass(getMove(spec.moveId, combo), spec.novice);
  if (!table) return undefined;
  const move = scaleMove(table, spec.rate ?? 1);
  const timeline: DemoTimeline =
    spec.kind === "skill" ? ATTACK.sweep : (BASIC_ATTACKS[combo % BASIC_ATTACKS.length] ?? BASIC_ATTACKS[0]!);
  const beat = move.beats[0];
  const at = beat?.atMs ?? move.durationMs * (timeline.contact / timeline.end);
  const swing = beat?.swingAtMs ?? at * (timeline.activeFrom / timeline.contact);
  const serverMs = [0, Math.min(swing, at - 1), at, Math.max(at + 1, move.durationMs)];
  const demoS = [0, timeline.activeFrom, timeline.contact, timeline.end];
  return {
    id: nextActionId++,
    kind: spec.kind,
    combo,
    startAt: spec.startAt,
    move,
    timeline,
    serverMs,
    demoS,
    angle: spec.angle,
    facing: Math.cos(spec.angle) < 0 ? -1 : 1,
    own: spec.own,
    holdAt: 0,
    holdUntil: Number.NEGATIVE_INFINITY,
    hitStopped: false,
    contacted: false,
    swung: false,
    ...(RIG_ON ? { visual: RIG_PROFILE } : {}),
  };
}

/** เวลาในลำดับภาพเดโมของท่านี้ ณ นาฬิกาวาด now (ค้างภาพระหว่างหยุดตอนโดน) */
export function poseTime(a: WarriorAction, now: number): number {
  if (now < a.holdUntil) return a.holdAt;
  return warp(a.serverMs, a.demoS, (now - a.startAt) * 1000);
}

export class WarriorView {
  soulBinder=false;
  soulGear:Partial<Record<string,string>>={};
  soulKey="";
  forgeLevel = 0;
  /** ตำแหน่งโลกจริง (พิกเซล) */
  wx = 0;
  wy = 0;
  facing: 1 | -1 = 1;
  readonly health = new HpMotion();
  hp = 1;
  maxHp = 1;
  name = "";
  level = 1;
  /** (G11.85) ชื่อกิลด์จากเซิร์ฟเวอร์ "" = ไม่มี */
  guild = "";
  /** (G11.128) กำลังประลองโดยเราเป็นคนดู */
  duel = false;
  disconnected = false;
  starterOutfit = false;
  /** (G5.85) ยังเป็นมือใหม่ (PlayerView.novice): แสงสกิลใช้ชุดของมือใหม่ */
  novice = false;
  /** ท่าล้มและลุกที่ฉากส่งมา (setLifePose) */
  life: LifePose = { kind: "alive" };
  action: WarriorAction | undefined;
  samples: BladeSample[] = [];
  moving = false;
  private lastMoveAt = Number.NEGATIVE_INFINITY;
  private phase = 0;
  private idleSince = 0;
  private placed = false;
  private lastPlaceAt = 0;
  hurt: { time: number; angle: number; amount: number; contactX: number; contactY: number; x: number; y: number } | undefined;
  /** (G16.8) ท่าและภาพพื้นของโครง V99g */
  readonly rig = new RigState();
  /** (G16.8) ตัวเรา: มีคำสั่งเดินในเฟรมนี้ (ฉากส่งผ่าน setWalking) · คนอื่นใช้การเลื่อนจริง */
  walkIntent = false;
  /** (G16.8) บิตชุด V99g จากของที่สวม (logic/warrior-look.ts) */
  readonly look = new CharacterLook();
  rigBits = 0;
  /** (G16.8) ภาพท่าพุ่งของคนนี้ (ม้วนหน้าใช้เวลาเดียวกัน) */
  dash: DashFx | undefined;
  levelUpAt = Number.NEGATIVE_INFINITY;
  lastFoot = -1;

  constructor(
    readonly id: string,
    readonly isSelf: boolean,
  ) {}

  /** พิกัดในหน่วยเดโม */
  get x(): number {
    return toDemo(this.wx);
  }
  get y(): number {
    return toDemo(this.wy);
  }

  moveTo(wx: number, wy: number, now: number): void {
    if (this.placed) {
      const d = Math.hypot(wx - this.wx, wy - this.wy);
      const dt = Math.max(1 / 240, now - this.lastPlaceAt);
      if (d / dt > RUN_MIN_SPEED) {
        this.phase = (this.phase + toDemo(d) / RUN_CYCLE) % 1;
        this.lastMoveAt = now;
      }
    }
    this.placed = true;
    this.lastPlaceAt = now;
    this.wx = wx;
    this.wy = wy;
  }

  /** เรียกทุกเฟรมก่อนวาด: อัปเดตสถานะเดิน/หยุด จบท่า และเก็บรอยดาบ */
  tick(now: number): void {
    const moving = now - this.lastMoveAt < MOVE_GRACE;
    if (moving !== this.moving) {
      this.moving = moving;
      if (!moving) {
        this.idleSince = now;
        this.phase = 0;
      }
    }
    const a = this.action;
    if (a && poseTime(a, now) >= a.timeline.end) this.action = undefined;
    if (RIG_ON) {
      // ม้วนหน้า: เซิร์ฟเวอร์ตัดท่าตีแล้ว ไม่วาดท่าตีต่อ เลิกวงเวทที่ยังไม่ปล่อย (review.mjs beforeTick/leap)
      if (this.life.kind === "alive" && rollOf(this.dash, now * 1000) && this.action) {
        this.action = undefined;
        this.rig.cancelCast();
      }
      this.samples = [];
      return;
    }
    this.captureBlade(now);
  }

  /** (G16.8) ชุดบนตัวเปลี่ยน: ปลายดาบคิดจากชิ้นใหม่ทันที ล้างรอยเก่าที่อาจลากจากจุดเดิม */
  setGear(bits: number): void {
    if (bits === this.rigBits) return;
    this.rigBits = bits;
    this.samples = [];
  }

  setFacingAngle(angle: number): void {
    // ระหว่างท่าหันตามทิศท่า หันซ้ายขวาด้วยภาพกลับด้านรอบจุดยึด (manifest: leftFacing)
    if (this.action) return;
    const c = Math.cos(angle);
    if (Math.abs(c) > 0.15) this.facing = c < 0 ? -1 : 1;
  }

  startAction(a: WarriorAction): void {
    this.action = a;
    this.facing = a.facing;
    this.samples = [];
    if (RIG_ON && !KNIFE_MOVES.has(a.move.moveId)) {
      this.rig.startAction(a, this.novice);
      this.rig.startStrike(a, this.wx, this.wy, this.novice);
    }
  }

  frame(now: number): WarriorFrame {
    const a = this.action;
    if (a && now >= a.startAt) {
      const time = poseTime(a, now);
      if (!(this.moving && time > a.timeline.end - 0.066)) {
        let index = a.timeline.poses[0]![1];
        for (const [t, i] of a.timeline.poses) if (time >= t) index = i;
        return { type: "attack", index };
      }
    }
    return this.moving ? { type: "run", index: Math.floor(this.phase * 8) % 8 } : { type: "idle" };
  }

  /** ด้ามและปลายดาบในหน่วยเดโมของท่าโจมตี index */
  blade(index: number): { root: Pt; tip: Pt } {
    const pose = WARRIOR_POSES[index]!;
    const px = pose[4]!;
    const py = pose[5]!;
    const s = pose[6] ?? 0.25;
    const [rx, ry, tx, ty] = SWORD_MARKS[index]! as [number, number, number, number];
    return {
      root: [this.x + (rx - px) * s * this.facing, this.y + (ry - py) * s],
      tip: [this.x + (tx - px) * s * this.facing, this.y + (ty - py) * s],
    };
  }

  private captureBlade(now: number): void {
    const a = this.action;
    if (!a || now < a.startAt) {
      this.samples = [];
      return;
    }
    const time = poseTime(a, now);
    const f = this.frame(now);
    if (time < a.timeline.activeFrom || time > a.timeline.activeTo || f.type !== "attack") {
      this.samples = [];
      return;
    }
    this.samples.push({ ...this.blade(f.index), time: now });
    this.samples = this.samples.filter((s) => now - s.time < 0.085);
  }

  /** วาดตัวละครที่ (x, y) หน่วยเดโม ctx อยู่ในพื้นที่หน่วยเดโมแล้ว */
  draw(ctx: CanvasRenderingContext2D, img: WorldImages, frame: WarriorFrame, now: number, x = this.x, y = this.y, calm = false): void {
    if (RIG_ON) {
      // โครง V99g เลือกท่าเองจากท่าตี การม้วน การเดิน และท่าล้ม (frame ใช้กับภาพเดิมเท่านั้น)
      if(this.soulBinder && soul.draw(ctx,this.soulGear,this,now,calm,x,y))return;
      this.rig.draw(this, ctx, img as RigArt, now, x, y, rollOf(this.dash, now * 1000), calm);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(this.facing, 1);
    if (frame.type === "attack") {
      const pose = WARRIOR_POSES[frame.index]!;
      const [sx, sy, w, h, px, py] = pose as [number, number, number, number, number, number];
      const s = pose[6] ?? 0.25;
      ctx.scale(s, s);
      ctx.translate(-px, -py);
      ctx.drawImage(frame.index >= 9 ? img.between : img.combo, sx, sy, w, h, sx, sy, w, h);
    } else if (frame.type === "run") {
      ctx.scale(IDLE_SCALE, IDLE_SCALE);
      ctx.translate(-212, -460);
      ctx.drawImage(img.run, (frame.index % 4) * 424, Math.floor(frame.index / 4) * 512, 424, 512, 0, 0, 424, 512);
    } else {
      ctx.scale(IDLE_SCALE, IDLE_SCALE);
      ctx.translate(-176, -460);
      // หายใจ: ส่วนบนเลื่อน ช่วงอกยืด เท้าอยู่กับที่ (manifest warrior-v8: deformation, รอบ 3.7 วินาที)
      const dy = -2.4 * (0.5 - 0.5 * Math.cos(((now - this.idleSince) * Math.PI * 2) / 3.7));
      ctx.drawImage(img.idle, 0, 0, 352, 218, 0, dy, 352, 218);
      ctx.drawImage(img.idle, 0, 218, 352, 182, 0, 218 + dy, 352, 182 - dy);
      ctx.drawImage(img.idle, 0, 400, 352, 112, 0, 400, 352, 112);
    }
    ctx.restore();
  }
}
