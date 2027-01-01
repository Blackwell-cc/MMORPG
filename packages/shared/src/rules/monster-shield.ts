// (G6.10 ทีม ก / แชมป์ 15 ธ.ค. 2026) โล่มอน BREAK สตัน และโบนัสระหว่างสตัน · ฟังก์ชันล้วน ห้องเกมเรียกหลังตรวจระยะ เป้า และสิทธิ์แล้ว
// กลไกเจ้าของยืนยัน 15 ธ.ค. 2026 (previews/youngleaf-break/README.md) · ตามตัวอย่าง Guard.impact ใน previews/youngleaf-break/rules.mjs
// ตัวเลขโล่ต่อชนิด (max stunMs bonusPct) เป็นค่าทดลอง ยังไม่อนุมัติ อยู่ใน data ของมอนแต่ละชนิด
// (G3.10 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ระหว่างมีโล่ ดาเมจแบ่งลงโล่กับเลือดพร้อมกัน (data/group-combat.ts SHIELD_FLOW)
import { SHIELD_FLOW } from "../data/group-combat.ts";

// G6.190 · reserve 6 percentage points for the strongest existing BREAK ring.
export const BREAK_CAP_PCT = 30;
export function levelBreak(level = 1) {
  const lv = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return {
    stunMs: Math.max(400, 950 - 8 * (lv - 1)),
    bonusPct: Math.max(14, 24 - Math.floor(lv / 5)),
  };
}

/** ค่าโล่ของมอนหนึ่งชนิด */
export interface MonsterShieldDef {
  /** โล่เต็ม: ดาเมจหักโล่ก่อน ส่วนเกินเข้า HP */
  max: number;
  /** โล่แตก (BREAK) แล้วสตันนานเท่านี้ (มิลลิวินาที) */
  stunMs: number;
  /** ระหว่างสตัน ดาเมจที่เข้า HP เพิ่มกี่เปอร์เซ็นต์ (ปัดครั้งเดียว ไม่เกิน HP ที่เหลือ) */
  bonusPct: number;
}

/** สถานะที่กติกาอ่าน (ห้องเก็บไว้ในตัวมอน) */
export interface ShieldTarget {
  hp: number;
  shield: number;
  /** สตันถึงเวลานี้ (เวลาเซิร์ฟเวอร์) · 0 = ไม่สตัน */
  stunUntil: number;
}

export interface ShieldHitResult {
  /** ส่วนที่โล่ดูดไว้ */
  absorbed: number;
  /** ส่วนที่เข้า HP จริง (รวมโบนัสแล้ว ไม่เกิน HP ที่เหลือ) */
  dealt: number;
  /** โบนัสที่ใช้กับฮิตนี้ (0 = ไม่ได้สตันตอนโดน) */
  bonusPct: number;
  /** ฮิตนี้ทำให้โล่จากค่าบวกเหลือ 0 */
  broke: boolean;
  hpAfter: number;
  shieldAfter: number;
  /** หลังฮิตนี้ สตันถึงเวลานี้ · 0 = ไม่สตัน (ฮิตที่ฆ่าล้างสตัน) */
  stunUntil: number;
  killed: boolean;
  /**
   * เครดิต EXP ของฮิตนี้ = โล่ที่หักจริง + HP ที่หักจริง (ตีเกินไม่นับ)
   * ชั่วคราว รอเจ้าของ: หัวหน้าตัดสิน 15 ธ.ค. 2026 ให้ดาเมจที่โล่ดูดนับเข้าส่วนแบ่ง EXP คนตีโล่แตกจะได้ไม่ขาดทุน
   */
  credit: number;
}

/** สตันอยู่ไหมตอน now (ตายแล้วไม่นับว่าสตัน) */
export function isStunned(t: ShieldTarget, now: number): boolean {
  return t.hp > 0 && now < t.stunUntil;
}

/**
 * ใช้ดาเมจหลังคริติคอลหนึ่งฮิต (ไม่แก้ t คืนค่าใหม่ให้ห้องเขียนเอง)
 * - (G3.10) ระหว่างมีโล่ ฮิตแบ่งลงโล่ splitPct% ที่เหลือลง HP พร้อมกัน · โล่เหลือน้อยกว่าส่วนของโล่ ส่วนที่เหลือลง HP (รวมไม่หาย)
 *   splitPct 100 = หักโล่ก่อนทั้งฮิตแบบก่อน G3.10 · ระหว่างสตันส่วนที่เข้า HP ได้โบนัส bonusPct
 * - โล่จากค่าบวกเหลือ 0 และยังไม่ตาย = BREAK: สตันถึง now + stunMs (ห้องยกเลิกท่าที่ค้าง หยุดเดินและโจมตี)
 * - ฮิตที่ฆ่าล้างสตัน · โล่กลับมาเต็มหลังสตันจากโล่แตกหาย SHIELD_FLOW.refillAfterStunMs (ห้องนับเวลา rooms/monsters.ts)
 * - def ไม่มี (มอนไม่มีโล่) = หัก HP ตรงแบบเดิม
 */
export function applyShieldHit(
  t: ShieldTarget,
  def: MonsterShieldDef | undefined,
  damage: number,
  now: number,
  shieldBonus = 0,
  splitPct: number = SHIELD_FLOW.splitPct,
): ShieldHitResult {
  const hit = Number.isFinite(damage) && damage > 0 && t.hp > 0 ? Math.floor(damage) : 0;
  const bonusPct = def && isStunned(t, now) ? Math.min(BREAK_CAP_PCT, def.bonusPct) : 0;
  const up = def !== undefined && t.shield > 0;
  // ส่วนของโล่ · ที่เหลือลง HP ทันที
  const toShield = up ? Math.round((hit * Math.min(100, Math.max(0, splitPct))) / 100) : 0;
  // โบนัสกระแทกโล่หักเกจเท่านั้น ส่วนที่เกินเกจไม่ล้นไปเป็นดาเมจ HP
  const absorbed = up ? Math.min(t.shield, toShield + Math.round(toShield * shieldBonus)) : 0;
  const shieldAfter = Math.max(0, t.shield - absorbed);
  const toHp = hit - toShield + Math.max(0, toShield - absorbed);
  const dealt = Math.min(t.hp, Math.round((toHp * (100 + bonusPct)) / 100));
  const hpAfter = t.hp - dealt;
  const killed = t.hp > 0 && hpAfter <= 0;
  const broke = absorbed > 0 && shieldAfter === 0;
  let stunUntil = isStunned(t, now) ? t.stunUntil : 0;
  if (broke && !killed && def) stunUntil = now + def.stunMs;
  if (killed) stunUntil = 0;
  return { absorbed, dealt, bonusPct, broke, hpAfter, shieldAfter, stunUntil, killed, credit: absorbed + dealt };
}

/** รหัสฮิตไม่ซ้ำต่อชีวิตมอน: ผู้ตี ท่า จังหวะ และรุ่นการเกิดของเป้า · ฮิตรหัสเดิมห้ามคิดซ้ำ */
export function shieldHitKey(attackerId: string, actionId: string, hitIndex: number, monsterId: string, spawnSeq: number): string {
  return `${attackerId}|${actionId}|${hitIndex}|${monsterId}|${spawnSeq}`;
}
