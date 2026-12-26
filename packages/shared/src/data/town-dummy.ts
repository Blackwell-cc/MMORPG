// (G3.12 แชมป์ ทีม E 26 ธ.ค. 2026) หุ่นวัดดาเมจในเมือง · เจ้าของสั่ง: "ควรมีหุ่น Dummy วัดดาเมจในเมือง"
// หุ่นไม่ใช่มอน: ไม่อยู่ใน MONSTER_TYPES ไม่ตาย ไม่ขยับ ไม่ตี ไม่ดรอป ไม่ให้ EXP ไม่นับเควส AUTO ไม่เลือก
// เซิร์ฟเวอร์คิดดาเมจ (packages/server/src/town/dummy-bout.ts) เหมือนตีมอนเลเวลเท่าผู้เล่น ไม่มีธาตุ
// ไฟล์นี้มีแค่ที่ตั้ง ระยะที่ตีได้ และกติกานับ "รอบ" ที่เซิร์ฟเวอร์กับหน้าจอใช้ร่วมกัน
import { ARCHER_RANGE, archerRange } from "./archer.ts";
import { MAGE_RANGE } from "./mage.ts";
import { isBlocked, type CollisionWorld } from "../rules/collision.ts";
import { distance, type Point } from "../rules/geometry.ts";

export const TOWN_DUMMY = {
  id: "town-dummy",
  typeId: "town-dummy",
  name: "หุ่นวัดดาเมจ",
  mapId: "town-01",
  /**
   * ลานฝึกของครูนาเดีย ฝั่งขวาข้างเป้าธนู: คนละฝั่งกับที่ยืนคุย ห่างครู 300 (พ้นแสงเปลี่ยนอาชีพ)
   * ห่างเส้นทางเดินระหว่างคนและประตูทุกคู่ในเมืองเกิน 100 (เทสต์ตรวจ) · ยืนล้อมตีได้รอบตัว
   */
  x: 6400,
  y: 2640,
  /** รัศมีตัวเท่าสไลม์ใบไม้ ระยะตีจึงรู้สึกเหมือนตีมอนตัวแรก */
  bodyRadius: 22,
  /** เลือดที่ทุกคนเห็น (เต็มตลอด หน้าจอไม่วาดหลอด) */
  shownHp: 1000,
} as const;

/** ผังนี้มีที่ให้หุ่นยืนไหม (ผังทดสอบเล็กไม่มี) */
export const dummyFits = (layout: { id: string; width: number; height: number }, world: CollisionWorld): boolean =>
  layout.id === TOWN_DUMMY.mapId && TOWN_DUMMY.x < layout.width && TOWN_DUMMY.y < layout.height && !isBlocked(world, TOWN_DUMMY.x, TOWN_DUMMY.y, TOWN_DUMMY.bodyRadius);

export const isTownDummy = (m: { typeId: string } | undefined | null): boolean => m?.typeId === TOWN_DUMMY.typeId;

/** Warrior/Novice: ท่าส่วนใหญ่ถึง 165–320 · ไม่เกินระยะถึงครูนาเดีย (300) ยืนคุยหน้าครูหรือฝั่งซ้ายจึงยังเป็นเมืองปกติ */
const MELEE_RANGE = 300;
/** เผื่อระหว่างเดินเข้าออก: เกินระยะยิงจริงเล็กน้อย ห้องตอบ "ไกลไป" เองจากกติกาเดิม */
const EDGE = 60;

type Fighter = Parameters<typeof archerRange>[0] & { mageTrial?: boolean; archerTrial?: boolean };

/** ยืนห่างหุ่นไม่เกินนี้ถึงจะต่อสู้ในเมืองได้ · ไกลกว่านี้เมืองไม่มีการต่อสู้เหมือนเดิม */
export function dummyRange(p: Fighter, now: number): number {
  if (p.archerTrial) return Math.max(ARCHER_RANGE, archerRange(p, now)) + EDGE;
  if (p.mageTrial) return MAGE_RANGE + EDGE;
  return MELEE_RANGE;
}

export function nearDummy(p: Fighter & Point, now: number, dummy: Point = TOWN_DUMMY): boolean {
  return distance(p, dummy) <= dummyRange(p, now);
}

/** ไม่โดนหุ่นนานเท่านี้ = จบรอบ ตีครั้งต่อไปเริ่มนับใหม่ */
export const DUMMY_ROUND_GAP_MS = 5000;
/** รอบสั้นกว่านี้คิดดาเมจต่อวินาทีเหมือน 1 วินาที (ตีครั้งเดียวไม่ได้เลขสูงเกินจริง) */
const MIN_ROUND_MS = 1000;
/** ฮิตแรกมาช้ากว่าตอนเริ่มท่าได้ไม่เกินนี้ (ลูกศรและลูกไฟที่กำลังลอย) */
const MAX_WINDUP_MS = 2000;

/** ผลของรอบที่กำลังตี · S2C.dummyMeter ส่งให้คนตีคนเดียว */
export interface DummyRound {
  /** รอบที่เท่าไรตั้งแต่เข้าเมือง (เริ่ม 1) */
  round: number;
  total: number;
  hits: number;
  best: number;
  /** เวลาเซิร์ฟเวอร์: เริ่มง้างท่าแรก และฮิตล่าสุด */
  startedAt: number;
  lastAt: number;
}

/** นับฮิตเดียว · swingAt = เวลาที่เริ่มท่าล่าสุด · ห่างจากฮิตก่อนเกิน DUMMY_ROUND_GAP_MS = รอบใหม่ */
export function countDummyHit(old: DummyRound | undefined, damage: number, now: number, swingAt: number): DummyRound {
  if (!old || now - old.lastAt > DUMMY_ROUND_GAP_MS) {
    const startedAt = Math.min(now, Math.max(now - MAX_WINDUP_MS, swingAt));
    return { round: (old?.round ?? 0) + 1, total: damage, hits: 1, best: damage, startedAt, lastAt: now };
  }
  return { ...old, total: old.total + damage, hits: old.hits + 1, best: Math.max(old.best, damage), lastAt: now };
}

/** ดาเมจต่อวินาที: ตั้งแต่ง้างท่าแรกถึงฮิตล่าสุด (ไม่นับเวลาที่หยุดตีแล้ว เลขจึงไม่ไหลลงเอง) */
export function dummyDps(r: DummyRound): number {
  return Math.round((r.total * 1000) / Math.max(MIN_ROUND_MS, r.lastAt - r.startedAt));
}

export const dummyRoundOver = (r: DummyRound, now: number): boolean => now - r.lastAt > DUMMY_ROUND_GAP_MS;
