// ลงแต้มสเตตัส ฝั่งเครื่องผู้เล่น · แชมป์ 15 ธ.ค. 2026 (G4.4 · แบบเดียวกับ equip-control.ts)
// หน้าต่างตัวละคร V88 เรียก ShopActions.allocateStats → ที่นี่ส่ง C2S.allocateStats ครั้งละ 1 คำขอ
// ค่าจริงมาจาก AllocateStatsResult.growth เสมอ (ผ่านหรือไม่ผ่าน) · ส่งซ้ำด้วยรหัสเดิมได้ผลเดิม ไม่หักแต้มซ้ำ (coord/growth-contract.md)
import type { AllocateStatsResult, GrowthSnapshot, RejectedEvent, StatBlock } from "@upclass/shared";
import { TUNING } from "../config/tuning.ts";
import { SeenOnce } from "../logic/dedupe.ts";
import { PendingRequests } from "../logic/requests.ts";
import { planToAdd } from "../logic/stat-plan.ts";
import { QUIET_REJECTS, rejectText, TH } from "../logic/text-th.ts";
import type { GameLink } from "../net/link.ts";
import type { HudView } from "../view/renderer.ts";

export interface GrowthHost {
  readonly link: GameLink;
  readonly hud: HudView;
  newRequestId(): string;
  /** ข้อมูลเติบโตใหม่จากผลคำขอ (ทางเดียวกับ S2C.growth) */
  applyGrowth(g: GrowthSnapshot): void;
}

type StatData = { add: Partial<StatBlock> };

export class GrowthControl {
  private readonly pending = new PendingRequests<StatData>();
  private readonly done = new SeenOnce(256);
  /** ทดสอบ (window.__upclass.growth) */
  readonly log: Array<{ requestId: string; ok: boolean; reason?: string; spent?: number; repeated?: boolean; duplicate: boolean; rejected?: boolean }> = [];

  constructor(private readonly host: GrowthHost) {}

  /** มีคำขอลงแต้มรอผลอยู่ (ไม่ส่งซ้อน) */
  get busy(): boolean {
    return this.pending.find(() => true) !== undefined;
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
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendAllocateStats({ requestId: id, add: clean })) return false;
    if (!repeat) this.pending.add(id, { add: clean }, performance.now());
    return true;
  }

  onResult(r: AllocateStatsResult): void {
    const pending = this.pending.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.log.push({
      requestId: r.requestId,
      ok: r.ok,
      ...(r.reason ? { reason: r.reason } : {}),
      spent: r.spent,
      ...(r.repeated ? { repeated: true } : {}),
      duplicate: !fresh,
    });
    if (this.log.length > 50) this.log.shift();
    // ผลทุกแบบมีข้อมูลเติบโตปัจจุบัน: แทนที่ทั้งก้อน (แม้คำตอบซ้ำก็ยังเป็นค่าล่าสุด)
    if (r.growth && typeof r.growth === "object") this.host.applyGrowth(r.growth);
    if (!pending) return;
    const { hud } = this.host;
    hud.growthOutcome?.({ kind: "stats", ok: r.ok });
    if (!fresh) return;
    if (!r.ok) {
      hud.notice((r.reason && TH.growth.statReasons[r.reason]) || TH.growth.statFail, "warn");
      return;
    }
    hud.notice(TH.growth.statDone(r.spent), "good");
  }

  /** ปฏิเสธก่อนตัดสินของคำขอที่รออยู่ · true = จัดการแล้ว */
  onRejected(e: RejectedEvent): boolean {
    if (!e.requestId || !this.pending.take(e.requestId)) return false;
    this.log.push({ requestId: e.requestId, ok: false, reason: e.reason, duplicate: false, rejected: true });
    this.host.hud.growthOutcome?.({ kind: "stats", ok: false });
    if (!QUIET_REJECTS.has(e.reason)) this.host.hud.notice(rejectText(e.reason), "warn");
    return true;
  }

  expire(now: number): void {
    if (this.pending.expire(now, TUNING.pendingTimeoutMs).length > 0) {
      this.host.hud.growthOutcome?.({ kind: "stats", ok: false });
      this.host.hud.notice(TH.requestTimeout, "warn");
    }
  }

  /** กลับเข้าห้องเดิม หรือได้ห้องใหม่: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์จำคำขอที่สำเร็จข้ามห้อง ไม่หักแต้มซ้ำ) */
  resend(): void {
    const { link } = this.host;
    for (const { requestId, data } of this.pending.resendAll(performance.now())) link.sendAllocateStats?.({ requestId, add: data.add });
  }
}
