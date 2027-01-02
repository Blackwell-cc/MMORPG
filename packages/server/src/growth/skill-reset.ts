// (G4.8 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) รีเซ็ตแต้มสกิลทั้งหมด (C2S.resetSkills → S2C.resetSkillsResult)
// "รีเซ็ตแต้มสกิลทั้งหมด … ฟรีถึงเลเวล 30 เท่านั้น หลังจากนั้นก็ต้องใช้ตั๋ว"
//
// - คืนทุกแต้มที่ลงไว้ในผังปัจจุบัน ระดับเริ่มต้นคงไว้ (ฟันฉับระดับ 1 · ดาบกวาดระดับ 2 ฯลฯ ไม่ได้ใช้แต้ม)
// - เลเวลไม่เกิน SKILL_RESET.freeUntilLevel ฟรี · สูงกว่า หักตั๋วคืนวิชา 1 ใบในรายการเดียวกับการคืนแต้ม (ledger.resetSkills)
// - (G4.66 เจ้าของสั่ง 2 ม.ค. 2027) คืนแต้มสเตตัส (stats หรือ statStackId): เลเวลไม่เกินเกณฑ์เดียวกันฟรี กดที่หน้าตัวละครได้ทุกที่ ไม่หักการ์ด · สูงกว่าหักการ์ดรีสเตตัส 1 ใบ
// - requestId ที่สำเร็จแล้ว (ส่งซ้ำ หลุดแล้วต่อใหม่ ห้องอื่น) = ผลเดิม repeated ไม่หักตั๋วซ้ำ
// - (G4.41 เจ้าของสั่ง 30 ธ.ค. 2026) รีเซ็ตได้ที่ครูนาเดียเท่านั้น ไม่ได้ยืนใกล้ = not-at-trainer
// - ล้มอยู่ = dead · กำลังออกท่า = busy · ถือตั๋วย้ายแมพ = transferring · ไม่มีแต้มให้คืน = nothing-to-reset
// - หลังรีเซ็ต HP และ MP ปัจจุบันไม่เกินค่าสูงสุดใหม่ (ห้องตั้ง HP · seat ตั้ง MP)
// ห้องเรียกต่อท้าย classWork (เหมือนเปลี่ยนอาชีพ) จึงทำทีละคำขอ และห้องรอให้เสร็จก่อนปล่อยตัวละคร (seat.settle)

import { S2C, REJECT_TRANSFERRING, type ResetSkillsFailReason, type ResetSkillsResult } from "@upclass/shared";
import { SKILL_RESET } from "@upclass/shared/data/novice-skills.ts";
import { sumLearned, sumStats } from "@upclass/shared/rules/growth.ts";
import { novicePlanCost } from "@upclass/shared/rules/novice.ts";
import { STAT_RESET_CARDS } from "@upclass/shared/data/items.ts";
import { noviceLearned, skillResetNeedsTicket } from "@upclass/shared/rules/novice-skills.ts";
import { MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { archerLearned, growthLedger, type GrowthSeat } from "./room-growth.ts";

type Sendable = { send(type: string, payload: unknown): void };

/** แต้มที่ผังปัจจุบันนับว่าใช้ไปแล้ว (= แต้มที่ได้คืนเมื่อรีเซ็ต) · กติกาเดียวกับ skillPoints ใน snapshot */
export function spentSkillPoints(seat: Pick<GrowthSeat, "noviceTree" | "archerTrial">, learned: Readonly<Record<string, number>>): number {
  return sumLearned(seat.noviceTree ? noviceLearned(learned) : seat.archerTrial ? archerLearned(learned) : learned);
}

export interface SkillResetContext {
  playerId: string;
  /** (G4.41) ยืนใกล้ครูนาเดีย (ตำแหน่งบนเซิร์ฟเวอร์) */
  atTrainer: boolean;
  /** ถือตั๋วย้ายแมพอยู่ */
  frozen: boolean;
  /** กำลังออกท่า (ตี สกิล พุ่งหลบ) */
  busy: boolean;
  room: string;
  /** HP สูงสุดตามค่าปัจจุบันของ seat (ห้องคิดสูตรเดียวกับตอนเข้าห้อง) */
  maxHp: () => number;
  /** ส่งกระเป๋าใหม่หลังหักตั๋ว */
  refreshBag?: () => Promise<void>;
}

/** ตัดสินและบันทึก C2S.resetSkills แล้วตอบเจ้าของตัวละคร */
export async function resetSkillPoints(
  client: Sendable,
  seat: GrowthSeat,
  state: { hp: number; maxHp: number; level: number },
  raw: unknown,
  ctx: SkillResetContext,
): Promise<void> {
  const id = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  if (!isRequestId(id)) {
    const echo = typeof id === "string" && id.length > 0 ? { requestId: id.slice(0, MAX_REQUEST_ID_LENGTH) } : {};
    client.send(S2C.rejected, { reason: "bad-request", ...echo });
    return;
  }
  const requestId = id;
  const statStackId = (raw as { statStackId?: unknown }).statStackId;
  if (statStackId !== undefined && !isRequestId(statStackId)) {
    client.send(S2C.rejected, { reason: "bad-request", requestId });
    return;
  }
  const statReset = statStackId !== undefined || (raw as { stats?: unknown }).stats === true;
  const answer = (r: { ok: true; refunded: number; ticketUsed: boolean; repeated?: boolean } | { ok: false; reason: ResetSkillsFailReason }) => {
    const growth = seat.snapshot(state.level);
    const payload: ResetSkillsResult = r.ok
      ? { requestId, ok: true, refunded: r.refunded, ticketUsed: r.ticketUsed, ...(r.repeated ? { repeated: true } : {}), growth }
      : { requestId, ok: false, reason: r.reason, refunded: 0, ticketUsed: false, growth };
    if (statReset) payload.statReset = true;
    client.send(S2C.resetSkillsResult, payload);
    if (r.ok && !r.repeated) {
      seat.dirty = false;
      client.send(S2C.growth, growth);
    }
  };
  if (ctx.frozen) return answer({ ok: false, reason: REJECT_TRANSFERRING as "transferring" });
  if (state.hp <= 0) return answer({ ok: false, reason: "dead" });
  // ลงแต้มสเตตัสทำระหว่างออกท่าได้อยู่แล้ว คืนแต้มสเตตัสจึงไม่ต้องรอ (เปิด AUTO อยู่ก็กดได้)
  if (ctx.busy && !statReset) return answer({ ok: false, reason: "busy" });
  try {
    // คำขอลงแต้มที่ค้างอยู่ตัดสินก่อน แต้มที่คืนจึงรวมแต้มที่เพิ่งลง
    await seat.settleAllocations();
    const ledger = growthLedger();
    if (!ledger.resetSkills) throw new Error("Skill reset persistence unavailable");
    const ticket = skillResetNeedsTicket(state.level);
    const out = await ledger.resetSkills({
      playerId: ctx.playerId,
      requestId,
      ...(statReset ? { stats: true as const } : {}),
      // ยังฟรีอยู่ = ไม่แตะการ์ด แม้กดมาจากการ์ดในกระเป๋า
      ...(typeof statStackId === "string" && ticket ? { statStackId } : {}),
      decide: (cur) => {
        if (statReset) {
          if (ticket && statStackId === undefined) return { ok: false, reason: "no-ticket" };
          const refunded = seat.noviceProfile ? novicePlanCost(cur.statsAdded) : sumStats(cur.statsAdded);
          return refunded > 0 ? { ok: true, refunded, ...(ticket ? { tickets: STAT_RESET_CARDS } : {}) } : { ok: false, reason: "nothing-to-reset" };
        }
        // คำขอเดิมที่สำเร็จแล้วตอบผลเดิมก่อนถึงตรงนี้ แม้เดินออกมาแล้ว
        if (!ctx.atTrainer) return { ok: false, reason: "not-at-trainer" };
        const refunded = spentSkillPoints(seat, cur.skillsLearned);
        if (refunded <= 0) return { ok: false, reason: "nothing-to-reset" };
        return ticket ? { ok: true, refunded, tickets: SKILL_RESET.tickets } : { ok: true, refunded };
      },
    });
    seat.record = out.record;
    // HP และ MP สูงสุดอาจลดลง (ร่างกายแข็งแรง หัวใจเหล็ก Mana Regen): ค่าปัจจุบันไม่เกินค่าสูงสุดใหม่
    const max = ctx.maxHp();
    state.hp = Math.min(state.hp, max);
    state.maxHp = max;
    seat.refreshNoviceMp(state.level);
    seat.mp = Math.min(seat.mp, seat.maxMp);
    seat.markDirty();
    if (out.repeated) return answer({ ok: true, refunded: out.refunded, ticketUsed: out.ticketUsed, repeated: true });
    if (!out.decision.ok) return answer({ ok: false, reason: out.decision.reason });
    if (out.ticketUsed) await ctx.refreshBag?.();
    console.info(`[${ctx.room}] ${statReset ? "stat" : "skill"} reset ${ctx.playerId}: refunded ${out.decision.refunded}${out.ticketUsed ? ", ticket used" : ""}`);
    answer({ ok: true, refunded: out.decision.refunded, ticketUsed: out.ticketUsed });
  } catch (err) {
    console.error(`[${ctx.room}] รีเซ็ตแต้มสกิลไม่สำเร็จ (ระบบบันทึก)`, err);
    answer({ ok: false, reason: "save-error" });
  }
}
