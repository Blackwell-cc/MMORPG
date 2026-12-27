// กติกาการต่อสู้ที่เซิร์ฟเวอร์ใช้ตัดสิน และเครื่องผู้เล่นใช้ทายผลล่วงหน้าได้ · เจ้าของไฟล์: ลูกทีม ก
// ผลจริงมาจากเซิร์ฟเวอร์เสมอ ฝั่งเกมใช้ฟังก์ชันเหล่านี้เพื่อเลือกเป้าและเล่นท่าให้ตรงกันเท่านั้น

import type { DropSpec } from "../services.ts";
import type { DropChance } from "../data/slime.ts";
import { playerAttackMultiplier } from "../data/progression.ts";
import { distance, type Point } from "./geometry.ts";
import type { Rng } from "./random.ts";

/** เหตุผลที่เซิร์ฟเวอร์ปฏิเสธคำขอโจมตี (RejectedEvent.reason) */
export type AttackRejectReason =
  | "bad-request" // ข้อความผิดรูปแบบ
  | "unknown-skill" // ไม่มีสกิลนี้
  | "not-learned" // (G5.13–G5.16) ยังไม่ได้เรียนสกิลนี้ (ระดับ 0)
  | "dead" // ตัวละครตายอยู่
  | "getting-up" // เพิ่งฟื้นและกำลังเล่นท่าลุก (PLAYER.getUpMs)
  | "busy" // ท่าเดิมยังไม่จบ และกดเร็วเกินช่วงจำคำสั่ง
  | "cooldown" // สกิลยังไม่พร้อม
  | "no-mp"; // (ลูกทีม ก 14 ธ.ค.) มานาไม่พอใช้สกิล (rules/mana.ts)

export interface TargetCandidate extends Point {
  id: string;
  hp: number;
}

/**
 * ตีปกติ: เลือกเป้าที่ใกล้จุดเล็งที่สุด จากมอนที่ยังมีชีวิตและอยู่ในระยะเอื้อมของผู้ตี
 * ถ้าเครื่องผู้เล่นเสนอเป้ามา (preferredId) และเป้านั้นอยู่ในระยะ + ระยะเผื่อ ใช้เป้านั้น
 */
export function pickLockTarget<T extends TargetCandidate>(
  attacker: Point,
  aim: Point,
  candidates: Iterable<T>,
  reach: number,
  preferredId?: string,
  tolerance = 0,
): T | undefined {
  let best: T | undefined;
  let bestAim = Infinity;
  let bestSelf = Infinity;
  for (const c of candidates) {
    if (c.hp <= 0) continue;
    const self = distance(attacker, c);
    if (preferredId !== undefined && c.id === preferredId && self <= reach + tolerance) return c;
    if (self > reach) continue;
    const toAim = distance(aim, c);
    if (toAim < bestAim || (toAim === bestAim && self < bestSelf)) {
      best = c;
      bestAim = toAim;
      bestSelf = self;
    }
  }
  return best;
}

/** ระยะที่สกิลใช้เลือกเป้า = ระยะไกลสุดของจังหวะในท่า (ทั้งสองฝั่งเรียกฟังก์ชันนี้ ตัวเลขจึงตรงกัน) */
export function skillReach(move: { beats: readonly { reach: number }[] }): number {
  return Math.max(0, ...move.beats.map((b) => b.reach));
}

/**
 * สกิล (Q) · ลูกทีม ง เพิ่ม 14 ธ.ค. ตามที่เจ้าของสั่ง: กดสกิลแล้วตีมอนที่ใกล้ตัวละครที่สุด ไม่ใช่หันไปทางเมาส์
 * เลือกมอนที่ยังมีชีวิตซึ่งใกล้ตัวผู้ตีที่สุด ห่างไม่เกิน reach · ห่างเท่ากันเลือกรหัสที่น้อยกว่า (เทียบตัวอักษร)
 * เครื่องผู้เล่นเสนอเป้ามาได้ (preferredId) ใช้เป้านั้นถ้ายังมีชีวิตและห่างไม่เกิน reach + tolerance
 * (เผื่อตำแหน่งที่เครื่องผู้เล่นเห็นช้ากว่าเซิร์ฟเวอร์ เหมือนตีปกติ)
 * ไม่มีตัวไหนในระยะ = undefined ผู้เรียกใช้ทิศเมาส์แทน (ฟันลมได้เหมือนเดิม)
 * เป้านี้เลือกแค่ "ทิศ" ของพัด ซึ่งเดิมผู้เล่นเลือกเองได้อิสระด้วยเมาส์ จึงไม่เพิ่มระยะหรือเป้าที่โดนได้
 */
export function pickNearestInReach<T extends TargetCandidate>(
  attacker: Point,
  candidates: Iterable<T>,
  reach: number,
  preferredId?: string,
  tolerance = 0,
): T | undefined {
  let best: T | undefined;
  let bestD = Infinity;
  for (const c of candidates) {
    if (c.hp <= 0) continue;
    const d = distance(attacker, c);
    if (preferredId !== undefined && c.id === preferredId && d <= reach + tolerance) return c;
    if (d > reach) continue;
    if (d < bestD || (d === bestD && best !== undefined && c.id < best.id)) {
      best = c;
      bestD = d;
    }
  }
  return best;
}

/** ลำดับคอมโบตีปกติจังหวะถัดไป คลิกช้ากว่าช่วงคอมโบแล้วกลับไปจังหวะแรก จังหวะสุดท้ายแล้ววนกลับ 0 */
export function nextComboIndex(input: {
  lastIndex: number | null;
  lastEndsAt: number;
  now: number;
  stageCount: number;
  windowMs: number;
}): number {
  const { lastIndex, lastEndsAt, now, stageCount, windowMs } = input;
  if (lastIndex === null || now > lastEndsAt + windowMs) return 0;
  return (lastIndex + 1) % stageCount;
}

export interface DamageRoll {
  damage: number;
  critical: boolean;
}

/**
 * ดาเมจของผู้เล่น = ดาเมจท่า × ตัวคูณเลเวล × คริติคอล ปัดเป็นจำนวนเต็ม อย่างน้อย 1
 * (G4.20 ทีม H) attackFactor = ตัวคูณจาก ATK (rules/derived-stats.ts attackFactor) ใช้แทนตัวคูณเลเวลเมื่อสวิตช์ค่าพลังเปิด
 */
export function rollPlayerDamage(input: {
  baseDamage: number;
  level: number;
  rng: Rng;
  criticalChance: number;
  criticalMultiplier: number;
  attackFactor?: number;
}): DamageRoll {
  const critical = input.rng() < input.criticalChance;
  const factor = input.attackFactor ?? playerAttackMultiplier(input.level);
  const raw = input.baseDamage * factor * (critical ? input.criticalMultiplier : 1);
  return { damage: Math.max(1, Math.round(raw)), critical };
}

export interface DamageShare {
  playerId: string;
  damage: number;
}

/**
 * แบ่ง EXP ของมอนตามสัดส่วนดาเมจที่แต่ละคนทำ (กติกาทดลอง รอเจ้าของตัดสิน)
 * ปัดแบบเศษเหลือมากได้ก่อน ผลรวมเท่ากับ totalExp พอดี เสมอกันให้คนที่ทำดาเมจมากกว่า แล้วคนที่ตีก่อน
 * ดาเมจที่นับคือดาเมจที่ลด HP จริง ไม่นับส่วนที่เกิน HP ที่เหลือ
 */
export function splitExpByDamage(totalExp: number, shares: readonly DamageShare[]): { playerId: string; exp: number }[] {
  const valid = shares.filter((s) => s.damage > 0);
  const sum = valid.reduce((t, s) => t + s.damage, 0);
  const total = Math.max(0, Math.floor(totalExp));
  if (sum <= 0 || total === 0) return valid.map((s) => ({ playerId: s.playerId, exp: 0 }));
  const rows = valid.map((s, order) => {
    const exact = (total * s.damage) / sum;
    return { playerId: s.playerId, damage: s.damage, order, exp: Math.floor(exact), frac: exact - Math.floor(exact) };
  });
  let left = total - rows.reduce((t, r) => t + r.exp, 0);
  const byRemainder = [...rows].sort((a, b) => b.frac - a.frac || b.damage - a.damage || a.order - b.order);
  for (const r of byRemainder) {
    if (left <= 0) break;
    r.exp += 1;
    left -= 1;
  }
  return rows.map((r) => ({ playerId: r.playerId, exp: r.exp }));
}

/** คนที่ทำดาเมจมากที่สุด ได้สิทธิ์เก็บของก่อน เสมอกันให้คนที่ตีก่อน */
export function topDamagePlayer(shares: readonly DamageShare[]): string | null {
  let best: DamageShare | null = null;
  for (const s of shares) if (s.damage > 0 && (!best || s.damage > best.damage)) best = s;
  return best?.playerId ?? null;
}

/**
 * สุ่มของดรอปจากตาราง · (G6.46 เจ้าของสั่ง 19 ธ.ค. 2026) มอน 1 ตัวได้ของ 1 ชิ้นเท่านั้น
 * - สุ่มทุกแถวแยกกันเหมือนเดิม (ใช้ rng แถวละ 1 ครั้งตามลำดับตาราง)
 * - ได้หลายแถว = เก็บแถวที่หายากที่สุด (โอกาสต่ำสุด เสมอกันเอาแถวที่มาก่อนในตาราง) · ของหายากจึงตกในอัตราเดิมพอดี
 * - จำนวน 1 เสมอ (min/max ในตารางไม่ใช้แล้ว ตารางของ Codex ไม่แก้) · ไม่ได้สักแถว = ไม่ดรอป
 * ปาร์ตี้แบบของใครของมัน: สมาชิกแต่ละคนเรียกครั้งละตัว จึงได้คนละไม่เกิน 1 ชิ้น
 */
export function rollDrops(table: readonly DropChance[], rng: Rng): DropSpec[] {
  // Stairs tables store mutually exclusive final probabilities, including an empty tail.
  if (table[0]?.selection === "exclusive" || table[0]?.itemTypeId.startsWith("fs-") || table[0]?.itemTypeId.startsWith("wt-") || table[0]?.itemTypeId.startsWith("cc-") || table[0]?.itemTypeId.startsWith("wb-") || table[0]?.itemTypeId.startsWith("ag-")) {
    let u=rng();
    for(const row of table) if((u-=row.chance)<0)return [{itemTypeId:row.itemTypeId,qty:1}];
    return [];
  }
  // Hollowwood: a single exclusive draw for the two relics, then rarest ordinary success.
  if (table[0]?.itemTypeId.startsWith("hw-")) {
    let roll = rng();
    for(const r of table) if(r.pool==="mapRare" && (roll-=r.chance)<0) return [{itemTypeId:r.itemTypeId,qty:1}];
    table=table.filter(r=>r.pool!=="mapRare");
  }
  let pick: DropChance | undefined;
  for (const row of table) {
    if (rng() >= row.chance) continue;
    if (!pick || row.chance < pick.chance) pick = row;
  }
  return pick ? [{ itemTypeId: pick.itemTypeId, qty: 1 }] : [];
}
