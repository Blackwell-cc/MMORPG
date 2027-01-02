// ลงแต้มสเตตัส ฝั่งเครื่องผู้เล่น · แชมป์ 15 ธ.ค. 2026 (G4.4 · แบบเดียวกับ equip-control.ts)
// หน้าต่างตัวละคร V88 เรียก ShopActions.allocateStats → ที่นี่ส่ง C2S.allocateStats ครั้งละ 1 คำขอ
// ค่าจริงมาจาก AllocateStatsResult.growth เสมอ (ผ่านหรือไม่ผ่าน) · ส่งซ้ำด้วยรหัสเดิมได้ผลเดิม ไม่หักแต้มซ้ำ (coord/growth-contract.md)
// (G4.8) ปุ่มรีเซ็ตแต้มเรียก ShopActions.resetSkills → C2S.resetSkills ครั้งละ 1 คำขอ (ไม่ส่งซ้อนกับการอัปสกิล) ผลจริงจาก ResetSkillsResult.growth
// (G4.6) หน้าต่างสกิลเรียก ShopActions.learnSkills → C2S.learnSkills ครั้งละ 1 คำขอ กติกาเดียวกัน แยกคิวจากสเตตัส
import type { AllocateStatsResult, GrowthSnapshot, LearnSkillsResult, RejectedEvent, ResetSkillsResult, StatBlock } from "@upclass/shared";
import { TUNING } from "../config/tuning.ts";
import { SeenOnce } from "../logic/dedupe.ts";
import { LATE_ANSWER_MS, PendingRequests } from "../logic/requests.ts";
import { planToAdd } from "../logic/stat-plan.ts";
import { QUIET_REJECTS, rejectText, TH } from "../logic/text-th.ts";
import { skillNameOf } from "./hotbar-control.ts";
import type { GameLink } from "../net/link.ts";
import type { HudView } from "../view/renderer.ts";

export interface GrowthHost {
  readonly link: GameLink;
  readonly hud: HudView;
  newRequestId(): string;
  /** ข้อมูลเติบโตใหม่จากผลคำขอ (ทางเดียวกับ S2C.growth) */
  applyGrowth(g: GrowthSnapshot): void;
  /** (G5.112) คำขอที่ไม่ได้คำตอบแบบมีผล (หมดเวลารอ หรือถูกปฏิเสธก่อนตัดสิน) · หน้าต่าง Mage ที่ไม่ได้อยู่ใน HUD ต้องรู้ด้วย */
  failed?(kind: "stats" | "skills" | "reset", text: string): void;
}

type StatData = { add: Partial<StatBlock> };
type SkillData = { ranks: Record<string, number>; resetMage?: true };
type LogLine = { kind: "stats" | "skills" | "reset"; requestId: string; ok: boolean; reason?: string; spent?: number; repeated?: boolean; duplicate: boolean; rejected?: boolean };

/** แต้มชุดเดียวกันไหม (ช่องที่ไม่มี = 0) */
const sameStats = (a: Partial<StatBlock>, b: Partial<StatBlock>): boolean =>
  ([...new Set([...Object.keys(a), ...Object.keys(b)])] as (keyof StatBlock)[]).every((k) => (a[k] ?? 0) === (b[k] ?? 0));

export class GrowthControl {
  /** (G14.5) คำตอบที่มาหลังหมดเวลารอยังนับ · กดยืนยันแต้มชุดเดิมซ้ำใช้รหัสเดิม จึงไม่ลงแต้มสองครั้ง */
  private readonly pending = new PendingRequests<StatData>(LATE_ANSWER_MS);
  private readonly learning = new PendingRequests<SkillData>();
  private readonly resetting = new PendingRequests<{ statStackId?: string; stats?: true }>(LATE_ANSWER_MS);
  private readonly done = new SeenOnce(256);
  /** ทดสอบ (window.__upclass.growth) */
  readonly log: LogLine[] = [];

  constructor(private readonly host: GrowthHost) {}

  /** มีคำขอลงแต้มรอผลอยู่ (ไม่ส่งซ้อน) */
  get busy(): boolean {
    return this.pending.find(() => true) !== undefined || this.resetting.find((d) => d.statStackId !== undefined || d.stats === true) !== undefined;
  }

  /** ส่งยืนยันแต้มสเตตัส · false = ไม่ได้ส่ง */
  requestAllocate(add: Partial<StatBlock>, requestId?: string): boolean {
    const { link, hud } = this.host;
    if (!link.sendAllocateStats) return false;
    const clean = planToAdd({ str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0, ...add });
    if (Object.keys(clean).length === 0) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat && this.busy) return false;
    const id = requestId ?? this.pending.lateId((d) => sameStats(d.add, clean)) ?? this.host.newRequestId();
    if (!link.sendAllocateStats({ requestId: id, add: clean })) return false;
    if (!repeat) this.pending.add(id, { add: clean }, performance.now());
    return true;
  }

  onResult(r: AllocateStatsResult): void {
    const pending = this.pending.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.push({
      kind: "stats",
      requestId: r.requestId,
      ok: r.ok,
      ...(r.reason ? { reason: r.reason } : {}),
      spent: r.spent,
      ...(r.repeated ? { repeated: true } : {}),
      duplicate: !fresh,
    });
    // ผลทุกแบบมีข้อมูลเติบโตปัจจุบัน: แทนที่ทั้งก้อน (แม้คำตอบซ้ำก็ยังเป็นค่าล่าสุด)
    if (r.growth && typeof r.growth === "object") this.host.applyGrowth(r.growth);
    if (!pending) return;
    const { hud } = this.host;
    // (G14.5) คำตอบเก่ามาช้าขณะรอแต้มชุดใหม่อยู่: ไม่แตะแผนที่กำลังส่ง
    if (!this.busy) hud.growthOutcome?.({ kind: "stats", ok: r.ok });
    if (!fresh) return;
    if (!r.ok) {
      hud.notice((r.reason && TH.growth.statReasons[r.reason]) || TH.growth.statFail, "warn");
      return;
    }
    hud.notice(TH.growth.statDone(r.spent), "good");
  }

  // ---------- (G4.6) ลงแต้มสกิล ----------

  /** มีคำขออัปสกิลหรือรีเซ็ตแต้มรอผลอยู่ (ไม่ส่งซ้อนกัน) */
  get learnBusy(): boolean {
    return this.learning.find(() => true) !== undefined || this.resetBusy;
  }

  // ---------- (G4.8) รีเซ็ตแต้มสกิล ----------

  get resetBusy(): boolean {
    return this.resetting.find(() => true) !== undefined;
  }

  /** การเชื่อมต่อนี้ส่งรีเซ็ตได้ */
  get canReset(): boolean {
    return typeof this.host.link.sendResetSkills === "function";
  }

  /** ส่งรีเซ็ตแต้มสกิลของผังปัจจุบัน · เซิร์ฟเวอร์ตัดสินว่าฟรีหรือหักตั๋ว · false = ไม่ได้ส่ง */
  // (G4.66) stats = คืนแต้มสเตตัสจากหน้าตัวละคร ฟรีถึงเลเวล 30 ไม่ใช้การ์ด
  requestReset(requestId?: string, statStackId?: string, stats?: true): boolean {
    const { link, hud } = this.host;
    if (!link.sendResetSkills) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.resetting.has(requestId);
    if (!repeat && (this.learnBusy || ((statStackId !== undefined || stats) && this.busy))) return false;
    const data = { ...(statStackId === undefined ? {} : { statStackId }), ...(stats ? { stats } : {}) };
    const id = requestId ?? this.resetting.lateId((d) => d.statStackId === statStackId && d.stats === stats) ?? this.host.newRequestId();
    if (!link.sendResetSkills({ requestId: id, ...data })) return false;
    if (!repeat) this.resetting.add(id, data, performance.now());
    return true;
  }

  onResetResult(r: ResetSkillsResult): void {
    const pending = this.resetting.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.push({
      kind: "reset",
      requestId: r.requestId,
      ok: r.ok,
      ...(r.reason ? { reason: r.reason } : {}),
      spent: -r.refunded,
      ...(r.repeated ? { repeated: true } : {}),
      duplicate: !fresh,
    });
    if (r.growth && typeof r.growth === "object") this.host.applyGrowth(r.growth);
    if (!pending) return;
    const { hud } = this.host;
    hud.growthOutcome?.({ kind: r.statReset ? "stats" : "reset", ok: r.ok });
    if (!fresh) return;
    if (r.statReset) {
      hud.notice(r.ok ? r.ticketUsed ? `คืนแต้มสเตตัสแล้ว ${r.refunded} แต้ม · ใช้การ์ด 1 ใบ` : `คืนแต้มสเตตัสแล้ว ${r.refunded} แต้ม · ฟรี` : r.reason === "no-ticket" ? "ไม่พบการ์ดคืนแต้มสเตตัสที่ใช้ได้" : (r.reason && TH.skills.resetPoints.reasons[r.reason]) || TH.skills.resetPoints.fail, r.ok ? "good" : "warn");
      return;
    }
    if (!r.ok) {
      hud.notice((r.reason && TH.skills.resetPoints.reasons[r.reason]) || TH.skills.resetPoints.fail, "warn");
      return;
    }
    hud.notice(TH.skills.resetPoints.done(r.refunded, r.ticketUsed), "good");
  }

  /** ส่งอัปสกิล · ranks = ระดับเป้าหมาย (ไม่ใช่จำนวนที่เพิ่ม) · false = ไม่ได้ส่ง */
  requestLearn(ranks: Record<string, number>, requestId?: string, resetMage?: true): boolean {
    const { link, hud } = this.host;
    if (!link.sendLearnSkills) return false;
    const clean: Record<string, number> = {};
    for (const [id, rank] of Object.entries(ranks)) if (Number.isSafeInteger(rank) && rank > 0) clean[id] = rank;
    if (!resetMage && Object.keys(clean).length === 0) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.learning.has(requestId);
    if (!repeat && this.learnBusy) return false;
    const id = requestId ?? this.host.newRequestId();
    const data:SkillData={ranks:clean,...(resetMage ? {resetMage} : {})};
    if (!link.sendLearnSkills({requestId:id,...data})) return false;
    if (!repeat) this.learning.add(id,data,performance.now());
    return true;
  }

  onLearnResult(r: LearnSkillsResult): void {
    const pending = this.learning.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.push({
      kind: "skills",
      requestId: r.requestId,
      ok: r.ok,
      ...(r.reason ? { reason: r.reason } : {}),
      spent: r.spent,
      ...(r.repeated ? { repeated: true } : {}),
      duplicate: !fresh,
    });
    if (r.growth && typeof r.growth === "object") this.host.applyGrowth(r.growth);
    if (!pending) return;
    const { hud } = this.host;
    const why = (r.reason && TH.skills.reasons[r.reason]) || TH.skills.fail;
    hud.growthOutcome?.({ kind: "skills", ok: r.ok, ...(r.ok ? {} : { text: why }) });
    if (!fresh) return;
    if (!r.ok) {
      hud.notice(why, "warn");
      return;
    }
    // ระดับใหม่จากผลของเซิร์ฟเวอร์ (ไม่ใช่ที่ขอ)
    const entries = Object.entries(r.ranks ?? {});
    if (entries.length > 1) {
      hud.notice(`อัป ${entries.length} สกิลสำเร็จ · ใช้ ${r.spent} แต้ม`, "good");
      return;
    }
    const [skillId, lv] = entries[0] ?? [];
    if (skillId !== undefined && lv !== undefined) hud.notice(TH.skills.learned(skillNameOf(skillId), lv), "good");
  }

  // ---------- ร่วมกัน ----------

  /** ปฏิเสธก่อนตัดสินของคำขอที่รออยู่ · true = จัดการแล้ว */
  onRejected(e: RejectedEvent): boolean {
    if (!e.requestId) return false;
    const kind = this.pending.take(e.requestId) ? "stats" : this.learning.take(e.requestId) ? "skills" : this.resetting.take(e.requestId) ? "reset" : undefined;
    if (!kind) return false;
    this.push({ kind, requestId: e.requestId, ok: false, reason: e.reason, duplicate: false, rejected: true });
    if (kind !== "stats" || !this.busy) this.host.hud.growthOutcome?.({ kind, ok: false, ...(kind === "skills" ? { text: rejectText(e.reason) } : {}) });
    this.host.failed?.(kind, rejectText(e.reason));
    if (!QUIET_REJECTS.has(e.reason)) this.host.hud.notice(rejectText(e.reason), "warn");
    return true;
  }

  expire(now: number): void {
    for (const [kind, q] of [
      ["stats", this.pending],
      ["skills", this.learning],
      ["reset", this.resetting],
    ] as const) {
      if (q.expire(now, TUNING.pendingTimeoutMs).length > 0) {
        this.host.hud.growthOutcome?.({ kind, ok: false, ...(kind === "skills" ? { text: TH.requestTimeout } : {}) });
        this.host.failed?.(kind, TH.requestTimeout);
        this.host.hud.notice(TH.requestTimeout, "warn");
      }
    }
  }

  /** กลับเข้าห้องเดิม หรือได้ห้องใหม่: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์จำคำขอที่สำเร็จข้ามห้อง ไม่หักแต้มซ้ำ) */
  resend(): void {
    const { link } = this.host;
    const now = performance.now();
    for (const { requestId, data } of this.pending.resendAll(now)) link.sendAllocateStats?.({ requestId, add: data.add });
    for (const { requestId, data } of this.learning.resendAll(now)) link.sendLearnSkills?.({requestId,...data});
    for (const { requestId, data } of this.resetting.resendAll(now)) link.sendResetSkills?.({ requestId, ...data });
  }

  private push(line: LogLine): void {
    this.log.push(line);
    if (this.log.length > 50) this.log.shift();
  }
}
