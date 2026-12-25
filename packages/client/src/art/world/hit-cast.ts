// (G5.89 แชมป์) ผลโดนแต่ละครั้งเป็นของท่าที่ทำให้โดนจริง (HitEvent.actionId → ActionEvent.moveId ส่งมาใน DamageSpec.moveId)
// ไม่ใช่ท่าที่ผู้โจมตีทำอยู่ตอนนี้: ภาพประกาย แบบเลข แรงสะดุ้งของมอน จอสั่น เสียงโดน และจุดโดนของสกิล R T G B Y
// ปัญหาเดิม: การร่าย R T G B Y ค้างใน rig ~1.4 วินาที (durationS + 0.6) ท่าถัดไปในช่วงนั้น (ฟันฉับ ดาบกวาด ตีปกติ) ถูกวาดเป็นผลของท่าเก่า
//   และผลของท่าเก่าที่มาช้า (สายช้า) หลังท่าใหม่เริ่ม ถูกวาดเป็นผลของท่าใหม่ หรือเข้าภาพของสกิลใหม่ (กระแทกโล่ → แทง)
// ภาพเท่านั้น: ดาเมจ ตาย โล่แตก มาจากเซิร์ฟเวอร์เหมือนเดิม · ไม่มี DOM เทสต์ด้วย node ได้ (test/hit-cast.test.ts)
import { isSkillMove } from "../../logic/warrior-skills.ts";
import { strikeOf, type StrikeRun } from "./warrior-strikes.ts";

/**
 * การร่ายยังรับผลโดนของตัวเองที่มาช้าได้นานเท่านี้หลังท่าจบ (สายช้า) · สั้นกว่าคูลดาวน์ของทุกสกิล R T G B Y (5 วินาทีขึ้นไป)
 * จึงไม่ปนกับการร่ายครั้งถัดไปของท่าเดียวกัน (เทสต์ตรวจ)
 */
export const LATE_HIT_S = 3;

/** ผู้โจมตีเท่าที่ต้องใช้ (WarriorView) */
export interface HitActor {
  novice: boolean;
  action?: { kind: string; move: { moveId: string }; startAt: number } | undefined;
  rig: { run: StrikeRun | undefined };
}

export interface HitCast {
  /** ท่าของผลโดนนี้ */
  moveId: string | undefined;
  /** "sweep" = ดาบกวาด/ฟันฉับ · "basic" = ตีปกติและสกิล R T G B Y */
  kind: "sweep" | "basic";
  /** เป็นสกิล (มือใหม่ = ภาพใบไม้) */
  skill: boolean;
  /** การร่าย R T G B Y ที่ผลนี้เป็นของ (เติมจุดโดนให้ภาพสกิล) */
  run: StrikeRun | undefined;
  /** ผลนี้เป็นของท่าที่กำลังเล่นอยู่ (ภาพค้างตอนโดนครั้งแรก) */
  current: boolean;
}

/**
 * ผลโดนนี้เป็นของท่าไหน · moveId = ท่าของ HitEvent · ไม่รู้ (ข้อความท่าหลุดจากที่จำไว้) = ท่าที่ทำอยู่ แล้วจึงการร่ายใน rig
 * สกิล R T G B Y: จุดโดนเข้าการร่ายใน rig เฉพาะเมื่อเป็นท่าเดียวกันและยังไม่เกิน LATE_HIT_S หลังท่าจบ (ท่าอื่นมาแทนแล้ว = ไม่เข้าภาพท่าใหม่)
 */
export function hitCast(actor: HitActor, moveId: string | undefined, now: number): HitCast {
  const a = actor.action;
  const live = actor.rig.run;
  const id = moveId ?? a?.move.moveId ?? live?.def.moveId;
  if (!id) return { moveId: undefined, kind: "basic", skill: false, run: undefined, current: false };
  const strike = strikeOf(id, actor.novice);
  const age = live ? now - live.cast.start : -1;
  const run = strike && live && live.def.moveId === id && age >= 0 && age < live.def.durationS + LATE_HIT_S ? live : undefined;
  // ท่าที่เล่นอยู่คือท่านี้ (สกิล R T G B Y: การร่ายครั้งเดียวกัน)
  const current = !!a && a.move.moveId === id && (!run || Math.abs(run.cast.start - a.startAt) < 1e-6);
  if (strike) return { moveId: id, kind: "basic", skill: true, run, current };
  const skill = isSkillMove(id);
  return { moveId: id, kind: skill ? "sweep" : "basic", skill, run: undefined, current };
}

export interface HitLook {
  /** ภาพประกายและแบบเลข: "leaf" = สกิลมือใหม่ · "sweep" = ดาบกวาด (เลขเด่น) · "basic" = ตีปกติและสกิล R T G B Y */
  effect: "leaf" | "sweep" | "basic";
  /** แรงสะดุ้งของมอน (MonsterView.hit) */
  reaction: number;
  /** จอสั่น (ตัวเรา) */
  shake: number;
  /** เสียงโดนปกติ (ตัวเรา) */
  sound: "sweepHit" | "basicHit";
}

export function hitLook(cast: HitCast, novice: boolean, critical: boolean): HitLook {
  const sweep = cast.kind === "sweep";
  return {
    effect: novice && cast.skill ? "leaf" : cast.kind,
    reaction: sweep ? 1 : critical ? 0.75 : 0.53,
    shake: sweep ? 3.2 : critical ? 2.4 : 1.55,
    sound: sweep ? "sweepHit" : "basicHit",
  };
}
