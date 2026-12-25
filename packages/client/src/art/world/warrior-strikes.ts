// สกิล Warrior R T G B Y ในเกม (แชมป์ · G5.19 · 15 ธ.ค. 2026) · ทดลองเล่นตามที่เจ้าของขอ ภาพยังไม่อนุมัติ
// ทะเบียนท่าแบบ registerStrike ของ previews/warrior-play-v101/controller.mjs (ไม่คัด controller): ท่าทาง แสงที่พื้น แสงติดตัว แสงตอนโดน เสียง
// ตัววาดทั้งหมดเป็นของ Codex ที่คัดไบต์ตรง (codex/warrior-v99g/warrior-play-v10x · tools/sync-visual-v103.mjs) ไฟล์นี้แค่จับคู่ท่าในเกมกับตัววาด
// เวลาท่าของ Codex ตรงกับตารางท่าของเกม (shared/data/warrior.ts) ทุกท่า · ทดสอบใน test/warrior-strikes.test.ts
// ภาพอย่างเดียว: เซิร์ฟเวอร์ตัดสินเป้า ดาเมจ ทางพุ่ง การขัดท่า สตัน ตั้งโล่ และการเรียกมอน · เริ่มจาก ActionEvent จุดโดนจาก HitEvent
import { WARRIOR_STORM, WARRIOR_QUAKE, WARRIOR_VALOR, WARRIOR_BASH, WARRIOR_CLEAVE, WARRIOR_GUARD, WARRIOR_RALLY, WARRIOR_THRUST } from "@upclass/shared/data/warrior.ts";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import type { WardrobeImages } from "./codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs";
import { advance, arrival, durationS as THRUST_S, launch, thrustPose, wind as THRUST_WIND } from "./codex/warrior-v99g/warrior-play-v100/motion.mjs";
import { durationS as RUSH_LIGHT_S, contactDurationS, paintContact, paintPoint, paintRush } from "./codex/warrior-v99g/warrior-play-v100/light.mjs";
import { sound as thrustSound } from "./codex/warrior-v99g/warrior-play-v100/sound.mjs";
import { durationS as BASH_S, impact as BASH_HIT, wind as BASH_WIND } from "./codex/warrior-v99g/warrior-play-v101/motion.mjs";
import { durationS as BASH_LIGHT_S } from "./codex/warrior-v99g/warrior-play-v101/light.mjs";
import { bashSound } from "./codex/warrior-v99g/warrior-play-v101/sound.mjs";
import { contactPoint as cleavePoint } from "./codex/warrior-v99g/warrior-play-v102/motion.mjs";
import { samples as cleaveSamples } from "./codex/warrior-v99g/warrior-play-v102/sound.mjs";
import { durationS as CLEAVE_S, impact as CLEAVE_HIT, jumpPose, liftLabel, wind as CLEAVE_WIND } from "./codex/warrior-v99g/warrior-play-v102b/motion.mjs";
import { blade as quakeBlade, burstS as QUAKE_BURST_S, durationS as QUAKE_LIGHT_S, paintQuake, paintRocks, trail as quakeTrail } from "./codex/warrior-v99g/warrior-play-v102b/quake.mjs";
import { quakeSamples, quakeSound } from "./codex/warrior-v99g/warrior-play-v102b/sound.mjs";
import { moves as V103, origin, pose as v103Pose, type StrikeBurst, type StrikeCast, type StrikeContact } from "./codex/warrior-v99g/warrior-play-v103/moves.mjs";
import { burst as v103Burst, edge as v103Edge, ground as v103Ground } from "./codex/warrior-v99g/warrior-play-v103/effects.mjs";
import { cue, sample as v103Sample } from "./codex/warrior-v99g/warrior-play-v103/sound.mjs";
import { bashPose, bashPoint, bashGround, bashEdge, bashBurst } from "./warrior-bash.ts";
import { ease } from "./codex/warrior-v99g/warrior-play-v99f/ink.mjs";
import { shieldSocket } from "./codex/warrior-v99g/warrior-play-v101/motion.mjs";
import { duration as wardDuration, times as WARD_TIMES, wardPose } from "./codex/warrior-v99g/warrior-play-v108/ward.mjs";
import { paintCast as wardCast, paintEdge as wardEdge } from "./codex/warrior-v99g/warrior-play-v108/aegis.mjs";
import { chime, shimmer } from "./codex/warrior-v99g/warrior-play-v108/chime.mjs";
import { paintNoviceGuard, paintNovicePush, paintNoviceSlide, type NoviceFxArt } from "./novice-fx.ts";

export type { StrikeBurst, StrikeCast, StrikeContact };

/** ทางพุ่งของแทงเปิดทาง (พิกเซลโลก) ไว้วาดเงาตามทาง · limit = ระยะที่พุ่งได้จริง (จาก ActionEvent.path) */
export interface StrikePath {
  limit: number;
}

/** สิ่งที่ตัววาดพื้นได้: ท่าที่ร่าย จังหวะโดน ภาพชุด (เงาตามทางพุ่ง) */
export interface StrikeGroundParams {
  cast: StrikeCast & { limit: number };
  contact: StrikeContact | null;
  images: WardrobeImages;
  bits: number;
}

/** เสียงของท่า ณ เวลาในท่า (วินาที) ตามลำดับใน controller ของ Codex · "impact" = เปลี่ยนเป็น "step" ถ้าไม่โดนใคร */
export type StrikeCue = readonly [atS: number, part: string];

export interface StrikeDef {
  /** รหัสท่าในเกม */
  moveId: string;
  /** รหัสท่าของ Codex (V103 moves / เสียง) */
  id: "thrust" | "bash" | "cleave" | "guard" | "rally" | "storm" | "quake" | "valor";
  wind: number;
  impact: number;
  durationS: number;
  /** แสงที่พื้นอยู่ได้นานเท่านี้หลังเริ่มท่า (อาจนานกว่าท่า) */
  lightS: number;
  /** แสงตอนโดนอยู่นานเท่านี้หลังจังหวะโดน */
  burstS: number;
  /** จอสั่น (ตัวเรา) ตอนโดน · ไม่โดนใคร × 0.55 */
  shake: number;
  /** ท่าโครงที่เวลา t (วินาทีในท่า) dy = sin มุมท่า hit = โดนแล้ว */
  pose(t: number, dy: number, hit: boolean): Rig & { mirror?: number };
  /** จุดกำเนิดแสงตอนโดน (พิกเซลโลก) · scale = พิกเซลโลกต่อพิกเซลโครง */
  point(cast: StrikeCast, bits: number, scale: number): { x: number; y: number };
  ground(c: CanvasRenderingContext2D, t: number, p: StrikeGroundParams, calm: boolean): void;
  /** รอยหลังตัว (วาดก่อนชุด) */
  trail?(c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number; dy: number }, calm: boolean): void;
  /** แสงติดตัว (วาดหลังชุด พื้นที่โครง) */
  edge(c: CanvasRenderingContext2D, t: number, p: { rig: Rig; bits: number; dy: number; fx?: NoviceFxArt }, calm: boolean): void;
  /** แสงตอนโดน (พิกเซลโลก หน้าตัวละคร) · fx = แผ่นภาพของมือใหม่ (G5.85) */
  burst(c: CanvasRenderingContext2D, age: number, p: StrikeBurst & { fx?: NoviceFxArt }, calm: boolean): void;
  /** แทงเปิดทาง: แสงที่ตัวที่โดนแต่ละตัว (ตามเวลาที่ HitEvent มา) */
  contactFx?(c: CanvasRenderingContext2D, age: number, p: { x: number; y: number; dx: number; dy: number }, calm: boolean): void;
  contactFxS?: number;
  cues: readonly StrikeCue[];
  /** เล่นเสียงหนึ่งส่วน (คืนโหนดไว้ตัดตอนปิดเสียง) */
  audio(a: AudioContext, part: string, when: number, pan: number, index: number): AudioNode;
  /** เสียงตอนโดนแต่ละตัว (แทงเปิดทาง) */
  hitCue?: string;
  /** ลงพื้นแรง: จอสั่นแม้ไม่โดนใคร (ผ่าหนัก) */
  groundStrike?: boolean;
  /** แสงตอนโดนขึ้นแม้ไม่โดนใคร (กระแทกโล่ ตั้งโล่ คำราม) */
  showOnMiss?: boolean;
  /** ยกป้ายชื่อขึ้นเท่านี้ (พิกเซลโลก) ไม่ให้ทับตัวที่กระโดดหรือชูดาบ */
  label(t: number, calm: boolean): number;
  /** ป้ายยกได้ถึงเวลานี้ในท่า (ค่าเริ่ม durationS + 0.4) */
  labelS?: number;
  /** ท่าไม่มีเป้าโดน (ตั้งโล่ คำราม): เสียงจังหวะเปิดผลเล่นทันที ไม่รอผลโดนจากเซิร์ฟเวอร์ */
  harmless?: boolean;
}

/** ป้ายลอยขึ้นตามท่า (V101 controller labelLift) */
function liftBy(lift: number, durationS: number): StrikeDef["label"] {
  return (t, calm) => (calm ? 0 : lift * ease((t - 0.1) / 0.17) * (1 - ease((t - durationS + 0.114) / 0.24)));
}

const thrust: StrikeDef = {
  moveId: WARRIOR_THRUST.moveId,
  id: "thrust",
  wind: THRUST_WIND,
  impact: launch,
  durationS: THRUST_S,
  lightS: RUSH_LIGHT_S,
  burstS: 0,
  shake: 0,
  pose: (t, dy) => thrustPose(t, dy),
  point: (cast) => ({ x: cast.x, y: cast.y }),
  ground: (c, t, { cast, images, bits }, calm) => {
    const d = cast.limit * advance(t);
    paintRush(c, t, { path: { x: cast.x, y: cast.y, dx: cast.dx, dy: cast.dy, d, limit: cast.limit, face: cast.face }, images, bits, scale: RIG_BODY_SCALE }, calm);
  },
  edge: (c, t, { rig, bits }, calm) => paintPoint(c, t, { rig, bits }, calm),
  burst: () => {},
  contactFx: (c, age, p, calm) => paintContact(c, age, p, calm),
  contactFxS: contactDurationS,
  cues: [
    [0, "charge"],
    [launch, "release"],
    [arrival, "land"],
  ],
  audio: (a, part, when, pan, index) => thrustSound(a, part as "charge", when, pan, index),
  hitCue: "contact",
  label: (t, calm) => (calm ? 0 : 79 * ease((t - 0.12) / 0.19) * (1 - ease((t - 0.94) / 0.24))),
};

const bash: StrikeDef = {
  moveId: WARRIOR_BASH.moveId,
  id: "bash",
  wind: BASH_WIND,
  impact: BASH_HIT,
  durationS: BASH_S,
  lightS: BASH_LIGHT_S,
  // V102b แทนแสงโล่และแสงตอนโดนของ V101 (tuneStrike bash)
  burstS: .58,
  shake: 4.2,
  pose: (t, dy, hit) => bashPose(t, dy, hit),
  point: (cast) => bashPoint(cast),
  ground: (c, t, params, calm) => bashGround(c, t, params, calm),
  edge: (c, t, p, calm) => bashEdge(c, t, p, calm),
  burst: (c, age, p, calm) => bashBurst(c, age, p, calm),
  cues: [
    [0, "brace"],
    [BASH_WIND, "drive"],
    [BASH_HIT, "impact"],
  ],
  audio: (a, part, when, pan) => bashSound(a, part, when, pan),
  showOnMiss: false,
  label: liftBy(40, BASH_S),
};

const cleave: StrikeDef = {
  moveId: WARRIOR_CLEAVE.moveId,
  id: "cleave",
  wind: CLEAVE_WIND,
  impact: CLEAVE_HIT,
  durationS: CLEAVE_S,
  lightS: QUAKE_LIGHT_S,
  burstS: QUAKE_BURST_S,
  shake: 6.8,
  pose: (t, dy, hit) => jumpPose(t, dy, hit),
  point: (cast, bits, scale) => cleavePoint(cast, bits, scale),
  ground: (c, t, { cast, contact }, calm) => paintQuake(c, t, { cast, contact }, calm),
  trail: (c, t, p, calm) => quakeTrail(c, t, p, calm),
  edge: (c, t, p, calm) => quakeBlade(c, t, p, calm),
  burst: (c, age, p, calm) => paintRocks(c, age, p, calm),
  cues: [
    [0, "brace"],
    [CLEAVE_WIND, "drive"],
    [CLEAVE_HIT, "impact"],
  ],
  audio: (a, part, when, pan) => quakeSound(a, part, when, pan),
  groundStrike: true,
  label: (t) => liftLabel(t),
};

function v103(id: "rally" | "storm" | "quake" | "valor", moveId: string): StrikeDef {
  const spec = V103[id];
  const [, wind, impact, durationS] = spec.times;
  return {
    moveId,
    id,
    wind,
    impact,
    durationS,
    lightS: spec.tail,
    burstS: 0.74,
    shake: spec.shake,
    pose: (t) => v103Pose(id, t),
    point: (cast, bits, scale) => origin(id, cast, bits, scale),
    ground: (c, t, { cast, contact }, calm) => v103Ground(id, c, t, { cast, contact }, calm),
    edge: (c, t, p, calm) => v103Edge(id, c, t, p, calm),
    burst: (c, age, p, calm) => v103Burst(id, c, age, p, calm),
    cues: [
      [0, "brace"],
      [wind, "drive"],
      [impact, "impact"],
    ],
    // V103 controller: step → impact (ท่าช่วยเหลือเล่นเสียงเต็มเสมอ)
    audio: (a, part, when, pan) => cue(id, a, part === "step" ? "impact" : part, when, pan),
    showOnMiss: true,
    harmless: id === "rally" || id === "valor",
    groundStrike: id === "storm" || id === "quake",
    label: liftBy(id === "rally" ? 157 : id === "valor" ? 83 : 41, durationS),
  };
}

/** (V108 ก้าวมั่นคงยังไม่อยู่ในเกม) ส่วนที่ลดช่วงคืนท่า = 0 */
const WARD_PACE = 0;
const [, WARD_WIND, WARD_OPEN, WARD_END] = WARD_TIMES;

/**
 * (V108 · เจ้าของขอ 16 ธ.ค.) ตั้งโล่ B = บัฟ DEF ไม่มีเป้า ไม่หันหามอน · ตัวต่อตาม previews/warrior-play-v108/controller.mjs
 * ท่าร่าย wardPose · วงร่าย paintCast จนเปิดบัฟ · แสงที่โล่ paintEdge · เสียง chime · โล่โคจรหลังเปิดบัฟอยู่ใน RigState.ward (PlayerView.guardUntil)
 */
const ward: StrikeDef = {
  moveId: WARRIOR_GUARD.moveId,
  id: "guard",
  wind: WARD_WIND,
  impact: WARD_OPEN,
  durationS: wardDuration(WARD_PACE),
  lightS: WARD_END,
  burstS: 0,
  shake: 0,
  pose: (t) => wardPose(t, WARD_PACE),
  point: (cast, bits, scale) => {
    const h = shieldSocket(wardPose(WARD_OPEN), bits).center;
    return { x: cast.x + h.x * cast.face * scale, y: cast.y + h.y * scale };
  },
  ground: (c, t, { cast }, calm) => wardCast(c, t, { cast }, calm),
  edge: (c, t, { rig, bits }, calm) => wardEdge(c, t, { rig, bits }, calm),
  burst: () => {},
  cues: [
    [0, "brace"],
    [WARD_WIND, "drive"],
    [WARD_OPEN, "impact"],
  ],
  audio: (a, part, when, pan) => chime(a, part, when, pan),
  harmless: true,
  // ตราลอยเหนือหัวราว 1.5 วินาที: ยกป้ายชื่อหลบ (G16.29)
  label: (t, calm) => (calm ? 0 : 159 * ease((t - 0.18) / 0.32) * (1 - ease((t - 1.19) / 0.34))),
  labelS: 1.53,
};

/** พิกเซลเดโมต่อพิกเซลโครง (review.mjs bodyScale = RIG_SCALE) · เงาตามทางพุ่งใช้ค่านี้ตามพรีวิว */
const RIG_BODY_SCALE = 0.228;

export const STRIKES: ReadonlyMap<string, StrikeDef> = new Map(
  [thrust, bash, cleave, ward, v103("rally", WARRIOR_RALLY.moveId),
    v103("storm", WARRIOR_STORM.moveId), v103("quake", WARRIOR_QUAKE.moveId), v103("valor", WARRIOR_VALOR.moveId)].map((s) => [s.moveId, s]),
);

/**
 * (G5.85) โล่ผลักของมือใหม่: ท่าตัวละคร เวลา จุดชน เสียง เหมือนกระแทกโล่ทุกอย่าง เปลี่ยนเฉพาะแสง (ไม้ ครีม ใบไม้ ไม่มีวงเวทและโล่ฟ้าทอง)
 * หน้าโล่โผล่ตรงจังหวะผลักเสมอ (showOnMiss) ไม่ต้องรอผลโดน · คลื่นกับเศษไม้ขึ้นเมื่อโดนจริง
 */
const push: StrikeDef = {
  ...bash,
  ground: (c, t, { cast }, calm) => paintNoviceSlide(c, t, cast, calm),
  edge: (c, t, { rig, fx }, calm) => paintNoviceGuard(c, fx, t, rig.left.hand, calm),
  burst: (c, age, { point, dx, dy, points, fx }, calm) => paintNovicePush(c, fx, age, point.x, point.y, dx, dy, points.length > 0, calm),
  burstS: 0.405,
  showOnMiss: true,
};
/** ท่าที่มือใหม่ใช้ร่วมกับ Warrior แต่มีแสงของตัวเอง */
export const NOVICE_STRIKES: ReadonlyMap<string, StrikeDef> = new Map([[push.moveId, push]]);

/** (G5.87) ท่านี้เป็นท่าของมือใหม่ (โล่ผลัก) ไม่ใช่กระแทกโล่ของ Warrior · ใช้เลือกเสียงชุดของมือใหม่ */
export function isNoviceStrike(def: StrikeDef): boolean {
  return NOVICE_STRIKES.get(def.moveId) === def;
}

/** ท่านี้มีตัววาดสกิลใหม่ไหม (ไม่มี = ดาบกวาดหรือตีปกติ ใช้ตัววาด V99g เดิม) · novice = คนร่ายเป็นมือใหม่ (เลือกจากอาชีพ ไม่ใช่รหัสท่า) */
export function strikeOf(moveId: string | undefined, novice = false): StrikeDef | undefined {
  return moveId === undefined ? undefined : ((novice ? NOVICE_STRIKES.get(moveId) : undefined) ?? STRIKES.get(moveId));
}

/** รอผลโดนจากเซิร์ฟเวอร์หลังจังหวะโดนได้นานเท่านี้ก่อนเลือกเสียง "โดน" หรือ "ไม่โดน" (HitEvent มาหลังภาพราวครึ่ง RTT) */
export const IMPACT_GRACE_S = 0.15;

/** ท่าที่วางในพื้นที่โลก (ทางพุ่งของแทงเปิดทางมาจาก ActionEvent.path) */
export interface StrikePathView {
  x: number;
  y: number;
  toX: number;
  toY: number;
}

/**
 * การร่ายสกิลหนึ่งครั้งของผู้เล่นหนึ่งคน (เก็บใน RigState) · นาฬิกาวาด = วินาที (nowS)
 * ผลโดนจริงมาจาก HitEvent (addHit) · ภาพนี้ไม่ตัดสินอะไร
 */
export class StrikeRun {
  readonly cast: StrikeCast & { limit: number };
  contact: StrikeContact | null = null;
  /** ตัวที่โดน (ตามลำดับที่ HitEvent มา) · พิกเซลโลก */
  readonly hits: Array<{ id: string; x: number; y: number; time: number }> = [];
  private readonly ids: string[] = [];
  private readonly points: Array<{ x: number; y: number }> = [];
  readonly sinks: AudioNode[] = [];
  /** เสียงถัดไปใน def.cues */
  nextCue = 0;

  constructor(
    readonly def: StrikeDef,
    x: number,
    y: number,
    angle: number,
    start: number,
    face: 1 | -1,
  ) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    this.cast = { x, y, dx, dy, angle, face: Math.abs(dx) > 0.15 ? (dx < 0 ? -1 : 1) : face, start, limit: 0 };
  }

  /** มุมที่เซิร์ฟเวอร์ใช้จริง (หันหาตัวใกล้สุด) มาหลังเริ่มภาพ · เปลี่ยนได้จนถึงจังหวะโดน */
  setAngle(angle: number): void {
    if (this.contact || !Number.isFinite(angle)) return;
    const c = this.cast;
    c.angle = angle;
    c.dx = Math.cos(angle);
    c.dy = Math.sin(angle);
    if (Math.abs(c.dx) > 0.15) c.face = c.dx < 0 ? -1 : 1;
  }

  /** แทงเปิดทาง: ทางพุ่งจริงจากเซิร์ฟเวอร์ (หยุดก่อนกำแพงแล้ว) */
  setPath(p: StrikePathView): void {
    const dx = p.toX - p.x;
    const dy = p.toY - p.y;
    const limit = Math.hypot(dx, dy);
    const c = this.cast;
    c.x = p.x;
    c.y = p.y;
    c.limit = limit;
    if (limit > 0.5) {
      c.angle = Math.atan2(dy, dx);
      c.dx = dx / limit;
      c.dy = dy / limit;
      if (Math.abs(c.dx) > 0.15) c.face = c.dx < 0 ? -1 : 1;
    }
  }

  /** ถึงจังหวะโดน: เปิดภาพโดน (ตัวที่โดนเติมเข้ามาได้อีกจาก HitEvent) */
  touch(): StrikeContact {
    this.contact ??= { time: this.cast.start + this.def.impact, hits: this.ids, points: this.points };
    return this.contact;
  }

  /** HitEvent ของท่านี้ · y ของจุดแสงยกขึ้นกลางตัวมอน (V101 resolve: y − 29·UNIT) */
  addHit(id: string, x: number, y: number, time: number, unit: number): number {
    if (this.ids.includes(id)) return -1;
    this.ids.push(id);
    this.points.push({ x, y: y - 29 * unit });
    this.hits.push({ id, x, y, time });
    return this.hits.length - 1;
  }

  /** ภาพทุกอย่างของการร่ายครั้งนี้จบเมื่อไร (วินาทีหลังเริ่ม) */
  get endS(): number {
    const d = this.def;
    return Math.max(d.durationS, d.lightS, d.impact + d.burstS, d.contactFxS ? d.durationS + d.contactFxS : 0, d.labelS ?? 0);
  }

  mute(): void {
    for (const s of this.sinks) s.disconnect();
    this.sinks.length = 0;
  }
}

/**
 * เตรียมเสียงสังเคราะห์ของทุกท่าไว้ก่อน (คำนวณคลื่นเสียงครั้งแรกหนักหลายมิลลิวินาที ไม่ต้องมี AudioContext)
 * เรียกตอนเตรียมภาพสกิล (skill-warmup) ไม่ให้กดสกิลครั้งแรกแล้วเฟรมสะดุด
 */
export function warmStrikeSounds(): void {
  for (const part of ["brace", "drive", "impact", "step"]) {
    cleaveSamples(part);
    quakeSamples(part);
    for (const id of ["guard", "rally", "storm", "quake", "valor"]) v103Sample(id, part);
  }
  shimmer();
}
