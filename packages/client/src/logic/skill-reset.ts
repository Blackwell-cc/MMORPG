// (G4.8 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) ปุ่ม "รีเซ็ตแต้ม" ของหน้าต่างสกิลทุกอาชีพ (แทนปุ่ม "ดูแผน")
// เกมตัดสินที่เซิร์ฟเวอร์ (C2S.resetSkills ของทีม H): เลเวลไม่เกิน SKILL_RESET.freeUntilLevel ฟรี · สูงกว่าหักตั๋วคืนวิชา 1 ใบ
// ฝั่งนี้แค่บอกสถานะล่วงหน้าตาม growth.skillResetNeedsTicket และจำนวนตั๋วในกระเป๋า แล้วถามยืนยันครั้งเดียวก่อนส่ง

import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { SKILL_RESET } from "@upclass/shared/data/novice-skills.ts";
import { TH } from "./text-th.ts";

/**
 * (G4.48 เจ้าของสั่ง 31 ธ.ค. 2026) ผังสกิลของอาชีพนี้ใครเปิด · ปุ่มเมนูและปุ่มของครูนาเดียอ่านตารางเดียวกัน
 * hud = หน้าต่างสกิลกลาง (ui/skill-window.ts เลือกผังเอง) · mage และ cleric = ฉากเปิดผังของอาชีพนั้น
 * อาชีพใหม่ไม่เติมแถวนี้ = ตรวจชนิดข้อมูลไม่ผ่าน · ปุ่มรีเซ็ตของทุกผังตรวจใน test/skill-reset.test.ts
 */
export const SKILL_BOARD: Readonly<Record<NoviceClass, "hud" | "mage" | "cleric">> = {
  "soul-binder":"hud", novice: "hud", warrior: "hud", archer: "hud", assassin: "hud", mage: "mage", cleric: "cleric",
};

/** ผังของตัวละครนี้ · ไม่รู้อาชีพ = หน้าต่างสกิลกลาง */
export function skillBoardOf(job: string | undefined): "hud" | "mage" | "cleric" {
  return job !== undefined && Object.hasOwn(SKILL_BOARD, job) ? SKILL_BOARD[job as NoviceClass] : "hud";
}

/** (G4.48) มีสกิลที่ระดับลดลง = เพิ่งรีเซ็ตแต้ม · แผนที่วางค้างไว้คิดจากระดับเดิม ต้องล้าง */
export function ranksDropped(before: Readonly<Record<string, number>> | undefined, after: Readonly<Record<string, number>> | undefined): boolean {
  return !!before && !!after && Object.keys(before).some((id) => (after[id] ?? 0) < before[id]!);
}

export interface ResetState {
  /** แต้มที่จะได้คืน: ระดับที่ลงไว้เกินระดับเริ่มต้นของผังที่ใช้อยู่ */
  refund: number;
  /** เซิร์ฟเวอร์บอกว่าต้องใช้ตั๋ว (เลยเลเวลฟรีแล้ว) · ไม่บอก = ฟรี */
  needsTicket: boolean;
  /** ตั๋วคืนวิชาในกระเป๋า */
  tickets: number;
  /** ส่งรีเซ็ตหรืออัปสกิลไปแล้ว รอผล */
  pending: boolean;
  /** การเชื่อมต่อนี้ส่ง C2S.resetSkills ได้ */
  canSend: boolean;
  /** (G4.41) ยืนใกล้ครูนาเดียแล้ว (รีเซ็ตได้ที่ครูเท่านั้น) */
  atTrainer: boolean;
}

/** far = ไม่ได้อยู่กับครูนาเดีย: ปุ่มยังกดได้ (ถามพาไปหาครู) */
export type ResetBlock = "offline" | "pending" | "nothing" | "far" | "no-ticket";

/** แต้มที่ได้คืน = ผลรวมระดับที่เกินระดับเริ่มต้น (ระดับเริ่มต้นคงไว้ตามกติกาเซิร์ฟเวอร์) */
export function refundPoints(
  ranks: Readonly<Record<string, number>> | undefined,
  skills: Iterable<{ id: string; startRank: number }>,
): number {
  let n = 0;
  for (const s of skills) {
    const r = ranks?.[s.id];
    if (typeof r === "number" && Number.isFinite(r) && r > s.startRank) n += r - s.startRank;
  }
  return n;
}

/** ทำไมกดรีเซ็ตตอนนี้ไม่ได้ · undefined = กดได้ (ยังต้องยืนยันอีกครั้ง) */
export function resetBlock(s: ResetState): ResetBlock | undefined {
  if (!s.canSend) return "offline";
  if (s.pending) return "pending";
  if (s.refund <= 0) return "nothing";
  if (!s.atTrainer) return "far";
  if (s.needsTicket && s.tickets < 1) return "no-ticket";
  return undefined;
}

/** บรรทัดสถานะ: ฟรี / ใช้ตั๋ว (มีกี่ใบ) / ไม่มีตั๋ว */
export function resetCostLine(s: ResetState): string {
  const R = TH.skills.resetPoints;
  if (!s.needsTicket) return R.free;
  return s.tickets > 0 ? R.ticket(s.tickets) : R.noTicket;
}

/** ข้อความตอนชี้ปุ่ม: กติกา + สถานะตอนนี้ + เหตุที่กดไม่ได้ (ถ้ามี) */
export function resetTipLines(s: ResetState, waiting: string = TH.skills.resetPoints.sending): string[] {
  const R = TH.skills.resetPoints;
  const lines = [R.hint(SKILL_RESET.freeUntilLevel), resetCostLine(s)];
  const block = resetBlock(s);
  if (block === "nothing") lines.push(R.nothing);
  else if (block === "offline") lines.push(R.offline);
  else if (block === "pending") lines.push(waiting);
  else if (block === undefined || block === "far") lines.push(R.refund(s.refund));
  return lines;
}

/** (G4.41) กล่องตอนอยู่ไกลครู: บอกที่รีเซ็ต กติกา และสิ่งที่ต้องจ่าย แล้วถามว่าจะให้พาไปไหม */
export function resetGoLines(s: ResetState): { title: string; body: string[]; yes: string; no: string } {
  const R = TH.skills.resetPoints;
  return { title: R.goTitle, body: [R.goWhere, R.rule(SKILL_RESET.freeUntilLevel), resetCostLine(s)], yes: R.goYes, no: R.no };
}

/** กล่องยืนยัน: บอกแต้มที่ได้คืนและสิ่งที่ต้องจ่าย */
export function resetConfirmLines(s: ResetState): { title: string; body: string[]; yes: string; no: string } {
  const R = TH.skills.resetPoints;
  return {
    title: R.title,
    body: [R.refund(s.refund), s.needsTicket ? R.payTicket(s.tickets) : R.payFree],
    yes: R.yes,
    no: R.no,
  };
}
