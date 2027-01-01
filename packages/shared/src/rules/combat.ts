// กติกาการต่อสู้ที่เซิร์ฟเวอร์ใช้ตัดสิน และเครื่องผู้เล่นใช้ทายผลล่วงหน้าได้ · เจ้าของไฟล์: ลูกทีม ก
// ผลจริงมาจากเซิร์ฟเวอร์เสมอ ฝั่งเกมใช้ฟังก์ชันเหล่านี้เพื่อเลือกเป้าและเล่นท่าให้ตรงกันเท่านั้น

import type { DropSpec } from "../services.ts";
import type { DropChance } from "../data/slime.ts";
import { dropRateOf, gearCapOf } from "../data/drop-rate.ts";
import { accessoryOf } from "../data/accessories.ts";
import { equipmentOf } from "../data/equipment.ts";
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

/** ตารางที่สุ่มครั้งเดียวได้แถวเดียว: chance = โอกาสสุดท้ายของแต่ละแถว ที่เหลือ = ไม่ดรอป */
const ONE_DRAW_PREFIXES = ["fs-", "wt-", "cc-", "wb-", "ag-"];
const isOneDraw = (table: readonly DropChance[]) =>
  table[0]?.selection === "exclusive" || ONE_DRAW_PREFIXES.some((p) => table[0]?.itemTypeId.startsWith(p));
/** ป่าโพรงไม้: ของหายากประจำแมพสุ่มก่อนครั้งเดียว แล้วจึงสุ่มแถวที่เหลือแยกกัน */
const isSpare = (row: DropChance) => row.selection === "spare";
const isRelicFirst = (table: readonly DropChance[]) => !isOneDraw(table) && table[0]?.itemTypeId.startsWith("hw-") === true;

/**
 * แถวที่ชนะตามกติกาของตารางเดิม ก่อนลดอัตรา · (G6.46 เจ้าของสั่ง 19 ธ.ค. 2026) มอน 1 ตัวได้ของ 1 ชิ้นเท่านั้น
 * - สุ่มทุกแถวแยกกันเหมือนเดิม (ใช้ rng แถวละ 1 ครั้งตามลำดับตาราง)
 * - ได้หลายแถว = เก็บแถวที่หายากที่สุด (โอกาสต่ำสุด เสมอกันเอาแถวที่มาก่อนในตาราง) ของที่เหลือไม่ตก
 */
export function pickDrop(table: readonly DropChance[], rng: Rng): DropChance | undefined {
  if (isOneDraw(table)) {
    let u = rng();
    for (const row of table) if ((u -= row.chance) < 0) return row;
    return undefined;
  }
  const spare = table.filter(isSpare);
  const main = spare.length ? table.filter((r) => !isSpare(r)) : table;
  let rows = main;
  if (isRelicFirst(table)) {
    let roll = rng();
    for (const r of main) if (r.pool === "mapRare" && (roll -= r.chance) < 0) return r;
    rows = main.filter((r) => r.pool !== "mapRare");
  }
  let pick: DropChance | undefined;
  for (const row of rows) {
    if (rng() >= row.chance) continue;
    if (!pick || row.chance < pick.chance) pick = row;
  }
  if (pick || !spare.length) return pick;
  // (G7.193) ไม่มีแถวไหนชนะ: สุ่มแถวสำรองในส่วนที่ไม่ตกของ โอกาสสุดท้ายของแถวสำรองจึงเท่ากับ chance พอดี
  const odds = pickOdds(table);
  let u = rng() * main.reduce((left, row) => left - (odds.get(row) ?? 0), 1);
  for (const row of spare) if ((u -= row.chance) < 0) return row;
  return undefined;
}

/** โคลเวอร์นำโชค (Codex boosts.ts: โอกาสดรอป ×1.5) */
export const DROP_BOOST = 1.5;

/**
 * สุ่มของดรอปของมอน 1 ตัว: แถวที่ชนะตามตารางเดิม (pickDrop) แล้วเก็บไว้ตามอัตราของกลุ่ม (G6.109 data/drop-rate.ts)
 * level = เลเวลมอนตัวนี้ (เพดานอุปกรณ์) · base = ตารางเต็มของมอน เมื่อ table ถูกคูณส่วนแบ่งปาร์ตี้มาแล้ว
 * อัตราต่ำกว่า 1 ใช้ rng เพิ่ม 1 ครั้ง · ไม่ผ่าน = ไม่ดรอปเลย ไม่เลื่อนไปแถวถัดไป โอกาสของแถวอื่นจึงไม่เปลี่ยน
 * จำนวน 1 เสมอ (min/max ในตารางไม่ใช้แล้ว ตารางของ Codex ไม่แก้)
 * ปาร์ตี้แบบของใครของมัน: สมาชิกแต่ละคนเรียกครั้งละตัว จึงได้คนละไม่เกิน 1 ชิ้นต่อมอน
 */
export function rollDrops(table: readonly DropChance[], rng: Rng, level: number | undefined, base = table, boosted: boolean | number = false): DropSpec[] {
  // (G11.118) ตัวเลข = ตัวคูณโอกาสรวม (โคลเวอร์ 1.5 · บัฟปาร์ตี้ 1.05) · true = โคลเวอร์อย่างเดียว
  const rate = boosted === true ? DROP_BOOST : Number(boosted);
  // Apply after pool/gear limits. Keep relative odds and the one-drop rule.
  if (rate > 1) {
    const odds = dropOdds(table, level, base);
    const total = [...odds.values()].reduce((sum,p)=>sum+p,0);
    let n = rng() * Math.max(total, 1 / rate);
    for (const [itemTypeId,p] of odds) {
      n -= p;
      if (n < 0) return [{itemTypeId,qty:1}];
    }
    return [];
  }
  const row = pickDrop(table, rng);
  if (!row) return [];
  const keep = keepRate(base, row.pool, level);
  if (keep < 1 && rng() >= keep) return [];
  return [{ itemTypeId: row.itemTypeId, qty: 1 }];
}

const pickOddsOf = new WeakMap<readonly DropChance[], ReadonlyMap<DropChance, number>>();
/** โอกาสที่แต่ละแถวชนะใน pickDrop (ตารางเดิมก่อนลดอัตรา) คำนวณ ไม่สุ่ม */
export function pickOdds(table: readonly DropChance[]): ReadonlyMap<DropChance, number> {
  const known = pickOddsOf.get(table);
  if (known) return known;
  const out = new Map<DropChance, number>();
  const add = (row: DropChance, p: number) => out.set(row, p);
  if (isOneDraw(table)) for (const row of table) add(row, row.chance);
  else {
    let left = 1;
    let rows = table.filter((r) => !isSpare(r));
    if (isRelicFirst(table)) {
      for (const r of rows) {
        if (r.pool !== "mapRare") continue;
        add(r, r.chance);
        left -= r.chance;
      }
      rows = rows.filter((r) => r.pool !== "mapRare");
    }
    // sort คงลำดับเดิมเมื่อโอกาสเท่ากัน = แถวที่มาก่อนชนะ เหมือน pickDrop
    for (const row of [...rows].sort((a, b) => a.chance - b.chance)) {
      add(row, left * row.chance);
      left *= 1 - row.chance;
    }
    for (const row of table) if (isSpare(row)) add(row, row.chance);
  }
  pickOddsOf.set(table, out);
  return out;
}

/** อัตราที่เก็บแถวที่ชนะไว้: ตามกลุ่ม · อุปกรณ์ลดต่อจนโอกาสรวม (นับชิ้นสวมใส่ที่เป็นของหายากประจำแมพด้วย) ไม่เกินเพดานของเลเวลมอน */
function keepRate(table: readonly DropChance[], pool: string | undefined, level: number | undefined): number {
  const rate = dropRateOf(pool);
  if (pool !== "equipment") return rate;
  let gear = 0;
  let rare = 0;
  for (const [row, p] of pickOdds(table)) {
    if (row.pool === "equipment") gear += p;
    // (G7.14 G7.193) เครื่องประดับประจำแมพตกแยกจากอุปกรณ์อยู่แล้ว สวมได้แล้วก็ไม่กินโอกาสของชิ้นอื่น
    else if (!accessoryOf(row.itemTypeId) && equipmentOf(row.itemTypeId)) rare += p;
  }
  return gear > 0 ? Math.min(rate, Math.max(0, gearCapOf(level) - rare) / gear) : rate;
}

/**
 * (G6.109) โอกาสจริงที่จะได้แต่ละชิ้นต่อการล้มมอนเลเวลนี้ 1 ตัว ตรงกับ rollDrops ทุกแบบตาราง (คำนวณ ไม่สุ่ม)
 * ทุกที่ที่แสดงหรือคิดโอกาสดรอปใช้ฟังก์ชันนี้: สมุดมอน แผงไอเทม ร้านพริม เครื่องมือคิดรายได้
 */
export function dropOdds(table: readonly DropChance[], level: number | undefined, base = table): ReadonlyMap<string, number> {
  const gear = keepRate(base, "equipment", level);
  const out = new Map<string, number>();
  for (const [row, p] of pickOdds(table)) {
    out.set(row.itemTypeId, (out.get(row.itemTypeId) ?? 0) + p * (row.pool === "equipment" ? gear : dropRateOf(row.pool)));
  }
  return out;
}
