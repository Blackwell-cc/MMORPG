// (G4.28 แชมป์ ทีม H 23 ธ.ค. 2026) ตีไวของสาย Novice: ท่าทั้งท่าเร็วขึ้นด้วยอัตราเดียว
// - เซิร์ฟเวอร์อ่านค่าครั้งเดียวตอนท่าเริ่ม หารเวลาท่า จังหวะโดนทุกจังหวะ จบคอมโบ และจบท่าด้วยอัตรานี้ แล้วส่ง ActionEvent.rate
// - ไคลเอนต์ใช้ rate ของเหตุการณ์ (ท่าของทุกคน) · ท่าของเราที่ทายก่อนคำตอบใช้ attackSpeedPct ล่าสุดจาก S2C.growth
// - ใช้กับตีปกติของ Warrior Archer Mage Novice และสกิลที่ไม่มีคูลดาวน์ (ศรสามดอก ศรฝังเมล็ด) · สกิลที่มีคูลดาวน์เวลาเดิม
// - Mage ร่ายเวทไว (castSpeedPct) คูณเข้าตัวเร่งของเวท 541 แทน (เวลาจังหวะโดนและคูลดาวน์)
import type { MoveDef } from "../data/moves.ts";

/** อัตราจากค่าพลัง: attackSpeedPct 100 = 1 · ไม่มีค่า (ไม่ใช่สาย Novice) = 1 */
export function attackRate(stats: { attackSpeedPct?: number } | undefined): number {
  const pct = stats?.attackSpeedPct;
  return typeof pct === "number" && Number.isFinite(pct) && pct > 0 ? pct / 100 : 1;
}

/** อัตราของท่าที่เซิร์ฟเวอร์ประกาศ · ไม่มี หรือค่าเสีย = 1 */
export function eventRate(e: { rate?: number } | undefined): number {
  const r = e?.rate;
  return typeof r === "number" && Number.isFinite(r) && r > 0 ? r : 1;
}

/** ท่านี้เร็วขึ้นตามตีไวไหม: ตีปกติ และสกิลที่ไม่มีคูลดาวน์ */
export function speedsUp(kind: "basic" | "skill", move: Pick<MoveDef, "cooldownMs">): boolean {
  return kind === "basic" || move.cooldownMs <= 0;
}

/** ตัวคูณเวลาของเวท 541 จากร่ายเวทไว: 100% = 1 · 120% = 1/1.2 */
export function castTimeFactor(stats: { castSpeedPct?: number } | undefined): number {
  const pct = stats?.castSpeedPct;
  return typeof pct === "number" && Number.isFinite(pct) && pct > 0 ? 100 / pct : 1;
}

/**
 * สำเนาท่าที่เวลาทุกช่วงหารด้วย rate (ใช้วาดภาพ) · ระยะ ดาเมจ คูลดาวน์ และเวลาค้างตอนโดนเท่าเดิม
 * rate 1 = ท่าเดิมตัวเดิม
 */
export function scaleMove<T extends MoveDef>(move: T, rate: number): T {
  if (rate === 1) return move;
  return {
    ...move,
    durationMs: move.durationMs / rate,
    beats: move.beats.map((b) => ({
      ...b,
      atMs: b.atMs / rate,
      ...(b.swingAtMs !== undefined ? { swingAtMs: b.swingAtMs / rate } : {}),
      ...(b.swingEndMs !== undefined ? { swingEndMs: b.swingEndMs / rate } : {}),
    })),
  };
}

/**
 * ตัวคูณเวลาที่เซิร์ฟเวอร์ใช้กับเวท 541 ครั้งนี้ (บัฟเร่ง × ร่ายเวทไว) อ่านจากเหตุการณ์เอง:
 * จังหวะแรกที่ประกาศ (resolvesAt − startedAt) ÷ จังหวะแรกในตาราง · ช่วง 0.25–1 · ไคลเอนต์ใช้คูณคูลดาวน์และภาพ
 */
export function spellTimeOf(e: { startedAt: number; resolvesAt: number }, move: Pick<MoveDef, "beats">): number {
  const first = move.beats[0]?.atMs ?? 0;
  if (!(first > 0)) return 1;
  const t = (e.resolvesAt - e.startedAt) / first;
  return Number.isFinite(t) ? Math.min(1, Math.max(0.25, t)) : 1;
}
