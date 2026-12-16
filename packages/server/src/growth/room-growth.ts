// ระบบเติบโตในห้องแมพ (ทุ่งและเมืองใช้ชุดเดียวกัน) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
//
// ใครเห็นอะไร:
// - ทุกคน: PlayerState.jobLevel (สถานะห้อง)
// - เจ้าของตัวละครคนเดียว: มานา Job EXP สเตตัส แต้ม ระดับสกิล ผ่าน S2C.growth (GrowthSnapshot)
//
// ลงแต้ม (C2S.allocateStats / C2S.learnSkills) และรีเซ็ต (C2S.resetGrowth · G4.8 ปิดไว้จนเจ้าของรับกติกา data/growth-reset.ts):
// - requestId ผิดรูป = rejected "bad-request" · ถือตั๋วย้ายแมพ (คำขอใหม่) = rejected "transferring" · บันทึกพัง = rejected "save-error"
// - คำขอเดิมระหว่างทำหรือหลังเสร็จในห้องนี้ = งานเดียวกัน ผลเดียวกัน (จำ 64 คำขอล่าสุดต่อผู้เล่น)
// - คำขอที่สำเร็จแล้ว (ห้องไหนก็ได้ ก่อนปิดเปิดเซิร์ฟเวอร์ก็ได้) ฐานข้อมูลตอบผลเดิม repeated: true ไม่หักแต้มซ้ำ
// - ออกห้อง/ย้ายห้อง: ห้องรองานที่ค้าง (settle) ก่อน ห้องถัดไปจึงโหลดค่าล่าสุด
//
// ทีม ก (ขั้น 2) ใช้ GrowthSeat: mp / maxMp / jobExp / jobLevel แล้วเรียก markDirty() ห้องส่ง S2C.growth ให้เองไม่เกินรอบละครั้ง (flushGrowth)

import {
  REJECT_TRANSFERRING,
  S2C,
  type AllocateStatsResult,
  type GrowthSnapshot,
  type LearnSkillsResult,
  type RejectedEvent,
  type ResetGrowthResult,
} from "@upclass/shared";
import {
  decideAllocate,
  decideLearn,
  decideReset,
  effectiveStats,
  growthSnapshot,
  playerMaxMp,
  type JobLevelResult,
} from "@upclass/shared/rules/growth.ts";
import type { GrowthRecord } from "@upclass/shared";
import { GROWTH_RESET, type GrowthResetRules } from "@upclass/shared/data/growth-reset.ts";
import { getServices } from "../services.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { GrowthLedger, GrowthLoad } from "../persistence/types.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import { createMemoryGrowthLedger } from "./memory-growth.ts";

/** จำงานลงแต้มล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (เหมือนร้าน) */
const JOB_MEMORY = 64;

type Sendable = { send(type: string, payload: unknown): void };

/** ตัวในหน่วยความจำแยกตามชุดบริการ (บริการที่ไม่มีช่อง growth) */
let fallbacks = new WeakMap<object, GrowthLedger>();

/** ช่อง growth ของบริการ ถ้าไม่มีใช้ตัวในหน่วยความจำของบริการชุดนั้น (Job EXP ไม่ถูกบันทึกในกรณีนั้น) */
export function growthLedger(): GrowthLedger {
  const services = getServices();
  if (services.growth) return services.growth;
  let ledger = fallbacks.get(services);
  if (!ledger) {
    ledger = createMemoryGrowthLedger();
    fallbacks.set(services, ledger);
  }
  return ledger;
}

/** ทดสอบเท่านั้น: ล้างตัวในหน่วยความจำทุกชุด */
export function resetMemoryGrowth(): void {
  fallbacks = new WeakMap();
}

/** โหลดข้อมูลเติบโตตอนเข้าห้อง (เรียกใน onAuth หลังได้ที่นั่งแล้ว ห้องเก่าบันทึกเสร็จแล้ว) */
export function loadGrowthFor(playerId: string): Promise<GrowthLoad> {
  return growthLedger().loadGrowth(playerId);
}

/** คำตอบที่ตัดสินแล้ว · ตอนส่งเติม growth ปัจจุบันทุกครั้ง */
type Decided =
  | { type: typeof S2C.allocateStatsResult; payload: Omit<AllocateStatsResult, "growth">; ok: boolean }
  | { type: typeof S2C.learnSkillsResult; payload: Omit<LearnSkillsResult, "growth">; ok: boolean }
  | { type: typeof S2C.resetGrowthResult; payload: Omit<ResetGrowthResult, "growth">; ok: boolean };

/** ชนิดคำขอเติบโต · reset = G4.8 */
export type GrowthRequestKind = "stats" | "skills" | "reset";

/** กติการีเซ็ตที่ห้องใช้ (ทดสอบตั้งค่าได้ · ค่าจริง GROWTH_RESET ปิดไว้) */
let resetRules: GrowthResetRules = GROWTH_RESET;
/** ทดสอบเท่านั้น: ตั้งกติการีเซ็ต (ไม่ใส่ = กลับเป็นค่าจริง) */
export function setGrowthResetRulesForTest(rules?: GrowthResetRules): void {
  resetRules = rules ?? GROWTH_RESET;
}

/** ข้อมูลเติบโตของผู้เล่น 1 คนในห้อง (อยู่ฝั่งเซิร์ฟเวอร์ ส่งให้เจ้าของผ่าน S2C.growth) */
export class GrowthSeat {
  jobId: string;
  jobLevel: number;
  jobExp: number;
  mp: number;
  maxMp: number;
  record: GrowthRecord;
  /** ค่าเปลี่ยนแล้วยังไม่ได้ส่ง (flushGrowth ส่งแล้วล้าง) */
  dirty = false;
  /** งานลงแต้มต่อ "ชนิด:requestId" */
  readonly jobs = new Map<string, Promise<Decided>>();

  constructor(load: GrowthLoad, level: number) {
    this.jobId = load.jobId;
    this.jobLevel = load.jobLevel;
    this.jobExp = load.jobExp;
    this.record = load.record;
    this.maxMp = playerMaxMp(level, effectiveStats(load.record.statsAdded));
    // มานาไม่บันทึก: เข้าเกมใหม่เต็มเหมือน HP
    this.mp = this.maxMp;
  }

  snapshot(level: number): GrowthSnapshot {
    return growthSnapshot({ level, jobId: this.jobId, jobLevel: this.jobLevel, jobExp: this.jobExp, mp: this.mp, maxMp: this.maxMp, record: this.record });
  }

  /** ทีม ก: ค่าเปลี่ยน (มานา Job EXP) ให้ห้องส่งรอบหน้า */
  markDirty(): void {
    this.dirty = true;
  }

  /** ทีม ก (ขั้น 2): ใช้ผล applyJobExpGain · ตั้ง Job Lv ในสถานะห้องด้วย (ทุกคนเห็น) */
  applyJob(r: JobLevelResult, state: { jobLevel: number }): void {
    this.jobLevel = r.jobLevel;
    this.jobExp = r.jobExp;
    state.jobLevel = r.jobLevel;
    this.dirty = true;
  }

  /** งานลงแต้มที่ค้างทั้งหมด (ไม่ล้ม) ห้องรอก่อนปล่อยตัวละคร */
  settle(): Promise<void> {
    return Promise.allSettled([...this.jobs.values()]).then(() => {});
  }
}

/** ส่ง S2C.growth ตอนเข้าห้อง/ต่อใหม่ */
export function sendGrowth(client: Sendable, seat: GrowthSeat, level: number): void {
  seat.dirty = false;
  client.send(S2C.growth, seat.snapshot(level));
}

/** ทีม ก: เรียกท้ายรอบคำนวณ ส่ง S2C.growth ให้คนที่ค่าเปลี่ยน (ไม่เกินรอบละครั้งต่อคน) */
export function flushGrowth(client: Sendable | undefined, seat: GrowthSeat, level: number): void {
  if (!seat.dirty || !client) return;
  sendGrowth(client, seat, level);
}

export interface GrowthRequestContext {
  playerId: string;
  /** เลเวลตัวละครปัจจุบันบนเซิร์ฟเวอร์ (ใช้คิดแต้มสเตตัส) */
  level: number;
  /** ถือตั๋วย้ายแมพอยู่ = ไม่รับคำขอใหม่ */
  frozen: boolean;
  /** ชื่อห้องสำหรับ log */
  room: string;
}

/** requestId ที่ส่งกลับในคำปฏิเสธ (ตัดไม่เกินความยาวสูงสุด · ว่างหรือไม่ใช่ข้อความ = ไม่ส่งกลับ) */
const requestIdOf = (raw: unknown): string | undefined => {
  const id = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  return typeof id === "string" && id.length > 0 ? id.slice(0, MAX_REQUEST_ID_LENGTH) : undefined;
};

/** รับ C2S.allocateStats ("stats") C2S.learnSkills ("skills") หรือ C2S.resetGrowth ("reset") แล้วตอบเจ้าของตัวละคร */
export async function handleGrowthRequest(
  kind: GrowthRequestKind,
  client: Sendable,
  seat: GrowthSeat,
  raw: unknown,
  ctx: GrowthRequestContext,
): Promise<void> {
  const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  if (!isRequestId(requestId)) return reject(client, requestIdOf(raw), "bad-request");
  const key = `${kind}:${requestId}`;
  let job = seat.jobs.get(key);
  const first = !job;
  if (!job) {
    if (ctx.frozen) return reject(client, requestId, REJECT_TRANSFERRING);
    const fresh = decideGrowth(kind, seat, raw as Record<string, unknown>, requestId, ctx);
    job = fresh;
    seat.jobs.set(key, fresh);
    if (seat.jobs.size > JOB_MEMORY) seat.jobs.delete(seat.jobs.keys().next().value!);
    // ไม่ผ่านหรือบันทึกพัง = ไม่จำ (ส่งซ้ำแล้วตัดสินใหม่ เหมือนฐานข้อมูลที่จำเฉพาะคำขอที่สำเร็จ)
    const forget = () => {
      if (seat.jobs.get(key) === fresh) seat.jobs.delete(key);
    };
    fresh.then((d) => {
      if (!d.ok) forget();
    }, forget);
  }
  try {
    const decided = await job;
    const growth = seat.snapshot(ctx.level);
    // คำตอบที่สองขึ้นไปของคำขอที่สำเร็จ (ส่งซ้ำ/ต่อใหม่แล้วส่งซ้ำ) บอก repeated เหมือนที่ฐานข้อมูลตอบ
    const repeated = !first && decided.ok ? { repeated: true } : {};
    client.send(decided.type, { ...decided.payload, ...repeated, growth });
    if (first && decided.ok) {
      seat.dirty = false;
      client.send(S2C.growth, growth);
      // ใช้ตั๋วรีเซ็ต = กระเป๋าเปลี่ยน
      if (decided.type === S2C.resetGrowthResult && decided.payload.cost === "ticket") {
        client.send(S2C.inventory, await inventorySnapshot(getServices(), ctx.playerId));
      }
    }
  } catch (err) {
    console.error(`[${ctx.room}] ${kind === "stats" ? "ลงแต้มสเตตัส" : kind === "skills" ? "ลงแต้มสกิล" : "รีเซ็ตแต้ม"}ไม่สำเร็จ (ระบบบันทึก)`, err);
    reject(client, requestId, "save-error");
  }
}

async function decideGrowth(
  kind: GrowthRequestKind,
  seat: GrowthSeat,
  raw: Record<string, unknown>,
  requestId: string,
  ctx: GrowthRequestContext,
): Promise<Decided> {
  const ledger = growthLedger();
  // ค่าตอนได้รับคำขอ (เซิร์ฟเวอร์เป็นคนตัดสิน ไม่ใช้ค่าจากเครื่องผู้เล่น)
  const level = ctx.level;
  const jobLevel = seat.jobLevel;
  if (kind === "reset") {
    const rules = resetRules;
    const out = await ledger.commitReset({
      playerId: ctx.playerId,
      requestId,
      decide: ({ record, countItem }) =>
        decideReset({ level, record, scope: raw["scope"], ticketsOwned: rules.ticketItemId ? countItem(rules.ticketItemId) : 0, rules }),
    });
    seat.record = out.record;
    if (out.repeated) {
      const r = out.result;
      return {
        type: S2C.resetGrowthResult,
        ok: true,
        payload: { requestId, ok: true, scope: r.scope, cost: r.cost, ...(r.ticketItemId ? { ticketItemId: r.ticketItemId } : {}), refunded: r.refunded, repeated: true },
      };
    }
    const d = out.decision;
    if (!d.ok) return { type: S2C.resetGrowthResult, ok: false, payload: { requestId, ok: false, reason: d.reason } };
    return {
      type: S2C.resetGrowthResult,
      ok: true,
      payload: {
        requestId,
        ok: true,
        scope: d.scope,
        cost: d.cost.kind,
        ...(d.cost.kind === "ticket" ? { ticketItemId: d.cost.itemTypeId } : {}),
        refunded: d.refunded,
      },
    };
  }
  if (kind === "stats") {
    const out = await ledger.commitStats({ playerId: ctx.playerId, requestId, decide: (cur) => decideAllocate(level, cur.statsAdded, raw["add"]) });
    seat.record = out.record;
    if (out.repeated) return { type: S2C.allocateStatsResult, ok: true, payload: { requestId, ok: true, added: out.applied, spent: out.spent, repeated: true } };
    const d = out.decision;
    if (!d.ok) return { type: S2C.allocateStatsResult, ok: false, payload: { requestId, ok: false, reason: d.reason, ...(d.stat ? { stat: d.stat } : {}), spent: 0 } };
    return { type: S2C.allocateStatsResult, ok: true, payload: { requestId, ok: true, added: d.added, spent: d.spent } };
  }
  const out = await ledger.commitSkills({ playerId: ctx.playerId, requestId, decide: (cur) => decideLearn(jobLevel, cur.skillsLearned, raw["ranks"]) });
  seat.record = out.record;
  if (out.repeated) return { type: S2C.learnSkillsResult, ok: true, payload: { requestId, ok: true, ranks: out.applied, spent: out.spent, repeated: true } };
  const d = out.decision;
  if (!d.ok) return { type: S2C.learnSkillsResult, ok: false, payload: { requestId, ok: false, reason: d.reason, ...(d.skillId ? { skillId: d.skillId } : {}), spent: 0 } };
  return { type: S2C.learnSkillsResult, ok: true, payload: { requestId, ok: true, ranks: d.ranks, spent: d.spent } };
}

function reject(client: Sendable, requestId: string | undefined, reason: string): void {
  const payload: RejectedEvent = { reason };
  if (requestId !== undefined) payload.requestId = requestId;
  client.send(S2C.rejected, payload);
}
