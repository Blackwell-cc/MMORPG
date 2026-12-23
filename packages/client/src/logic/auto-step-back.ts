import { PLAYER } from "@upclass/shared/data/player.ts";
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";

type Point = { x: number; y: number };
type Mob = Point & { hp: number; mode?: string };
type Gate = Point & { radius: number };

/**
 * (G6.85 แชมป์ D · H วัดในตัวจำลอง G6.84 · หัวหน้าอนุมัติ 23 ธ.ค. 2026) ถอยนาน ๆ ครั้งของ Archer และ Mage ใน AUTO
 * HP ต่ำกว่า hpPct% และมอนที่ไล่หรือง้างท่าอยู่ใน near px อย่างน้อย count ตัว = ถอยครั้งเดียว dist px ออกจากจุดกลางของพวกมัน แล้วยิงต่อ
 * ไม่ถอยซ้ำภายใน pauseMs นับจากเริ่มถอย · ถึงจุดในระยะ arrive หรือเดินนานเกิน giveUpMs = เลิกถอย
 * crowd: นับมอนรอบจุดหมายในระยะนี้ เลือกทางที่มอนน้อยสุด · gateKeep: ห่างวงประตูเท่านี้ (AUTO หยุดเองที่ radius+75) · edge: ห่างขอบแมพ
 */
export const STEP_BACK = { hpPct: 50, count: 2, near: 400, pauseMs: 4000, dist: 220, gap: 24, arrive: 30, giveUpMs: 2000, crowd: 160, gateKeep: 95, edge: 40 } as const;
/** รหัสคำสั่งเดินถอย (คำสั่ง approach ทางเดินปกติ ไม่มีข้อความใหม่ถึงเซิร์ฟเวอร์) */
export const STEP_BACK_ID = "step-back";
/** ตรงข้ามก่อน แล้วเฉียง 45° แล้วด้านข้าง 90° · มอนรอบจุดหมายเท่ากัน = เลือกตามลำดับนี้ */
const TURNS = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2];
const SAMPLE = 8;

export type StepBack = {
  /** Archer หรือ Mage เท่านั้น (Warrior และ Novice ไม่ถอย) */
  ranged: boolean;
  hp: number; maxHp: number; now: number;
  /** ห้ามเริ่มถอยครั้งใหม่ก่อนเวลานี้ (เริ่มถอยครั้งก่อน + pauseMs) */
  until: number;
  /** กำลังส่งหรือร่ายสกิลอยู่: ยังไม่เริ่มถอย (ไม่ตัดสกิลที่ร่ายอยู่) */
  busy?: boolean;
  /** จุดที่กำลังถอยไปอยู่ (เดินต่อจนถึงหรือหมดเวลา) */
  goal?: Point | undefined;
  /** เดินตรงจากตัวเราไปจุดนี้ได้ไหม (stepReachable) */
  reachable: (from: Point, to: Point) => boolean;
};

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** มอนที่ไล่หรือง้างท่าใส่เราอยู่ใน near px (นิยามเดียวของ "อันตราย" ทั้งตอนเริ่มถอยและตอนพักหลังถอย) */
export function chasers<M extends Mob>(me: Point, mobs: readonly M[]): M[] {
  return mobs.filter((m) => m.hp > 0 && (m.mode === "chase" || m.mode === "windup") && dist(me, m) < STEP_BACK.near);
}

/**
 * (G6.85 หัวหน้าสั่ง 23 ธ.ค. หลังทดสอบในเบราว์เซอร์) พักหลังถอย pauseMs: ยังมีมอนไล่หรือง้างอยู่ใน near px = ไม่เดินไปเก็บของ
 * (เดินกลับไปเก็บของที่ตกใกล้ฝูงทำให้ถอยเสียเปล่า) · ของที่อยู่ในระยะเก็บแล้วยังเก็บได้ · ไม่มีใครไล่หรือพักจบ = เก็บตามเดิม ของไม่ถูกข้ามถาวร
 * ไม่เคยถอย (until 0) หรือไม่ใช่สายยิง = false เสมอ
 */
export function lootHeld(me: Point, mobs: readonly Mob[], s: Pick<StepBack, "ranged" | "now" | "until"> | undefined): boolean {
  return !!s && s.ranged && s.now < s.until && chasers(me, mobs).length > 0;
}

/**
 * จุดที่จะถอยไป · undefined = ไม่ถอย (ไม่ใช่สายยิง ยังพักอยู่ HP ไม่ต่ำ มอนไล่ไม่ถึง count ตัว กำลังร่าย หรือไม่มีทางไหนไปได้)
 * area: วงล่าแบบรัศมี (จุดเริ่ม) หรือรอบสมาชิกที่ติดตาม · radius undefined = เดินอิสระ ไม่จำกัดพื้นที่
 */
export function stepBackPoint(me: Point, mobs: readonly Mob[], area: { anchor: Point; radius?: number | undefined }, s: StepBack): Point | undefined {
  if (!s.ranged || s.busy || s.now < s.until || s.maxHp <= 0 || s.hp * 100 >= s.maxHp * STEP_BACK.hpPct) return undefined;
  const alive = mobs.filter((m) => m.hp > 0 && m.mode !== "dead");
  const close = chasers(me, alive);
  if (close.length < STEP_BACK.count) return undefined;
  const centre = { x: close.reduce((n, m) => n + m.x, 0) / close.length, y: close.reduce((n, m) => n + m.y, 0) / close.length };
  // ยืนตรงจุดกลางพอดี (มอนล้อมสองฝั่ง): ถอยออกจากตัวที่ใกล้สุด
  const from = dist(me, centre) < 1 ? close.slice().sort((a, b) => dist(me, a) - dist(me, b))[0]! : centre;
  const base = Math.atan2(me.y - from.y, me.x - from.x);
  let best: { q: Point; crowd: number } | undefined;
  for (const turn of TURNS) {
    const q = { x: Math.round(me.x + Math.cos(base + turn) * STEP_BACK.dist), y: Math.round(me.y + Math.sin(base + turn) * STEP_BACK.dist) };
    if (area.radius !== undefined && dist(area.anchor, q) > area.radius) continue;
    if (!s.reachable(me, q)) continue;
    const crowd = alive.filter((m) => dist(q, m) < STEP_BACK.crowd).length;
    if (!best || crowd < best.crowd) best = { q, crowd };
  }
  return best?.q;
}

/** ถอยครั้งนี้จบแล้วไหม: ถึงจุดแล้ว หรือเดินนานเกิน giveUpMs (ติดอะไรอยู่) */
export function stepBackDone(goal: Point, startedAt: number, me: Point, now: number): boolean {
  return dist(me, goal) <= STEP_BACK.arrive || now - startedAt >= STEP_BACK.giveUpMs;
}

/**
 * เดินตรงจาก from ไป to ได้ไหม: จุดหมายไม่ชิดขอบแมพ ตัวผู้เล่นไม่ชนของกีดขวางตลอดทาง ไม่ข้ามลำธาร
 * และทุกจุดบนทางห่างประตูย้ายแมพเกินวงประตู + gateKeep (ไม่งั้น AUTO หยุดเองเพราะใกล้ประตู)
 */
export function stepReachable(world: CollisionWorld, water: ((a: Point, b: Point) => boolean) | undefined, gates: readonly Gate[], from: Point, to: Point): boolean {
  const r = PLAYER.bodyRadius, e = STEP_BACK.edge + r;
  if (to.x < e || to.y < e || to.x > world.width - e || to.y > world.height - e) return false;
  if (water?.(from, to)) return false;
  const n = Math.max(1, Math.ceil(dist(from, to) / SAMPLE));
  for (let i = 1; i <= n; i++) {
    const p = { x: from.x + (to.x - from.x) * i / n, y: from.y + (to.y - from.y) * i / n };
    // ชิดของอยู่แล้วตอนเริ่ม: ไม่นับช่วงแรกที่ยังทับตัวเราเอง
    if (dist(from, p) > r && isBlocked(world, p.x, p.y, r)) return false;
    if (gates.some((g) => dist(p, g) < g.radius + STEP_BACK.gateKeep)) return false;
  }
  return true;
}
