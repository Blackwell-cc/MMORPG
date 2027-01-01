// ฝากและถอนของคลัง ฝั่งเครื่องผู้เล่น · will 14 ธันวาคม 2026 (N10 · แบบเดียวกับ equip-control.ts)
// หน้าต่างคลังเรียก requestDeposit / requestWithdraw → ที่นี่ส่ง C2S.storageDeposit / storageWithdraw ครั้งละ 1 คำขอ
// ดับเบิลคลิกจึงไม่ย้ายของสองครั้ง: คำขอค้างอยู่ไม่ส่งซ้อน · ผลซ้ำของ requestId เดิมไม่แจ้งซ้ำ ไม่แทนที่ซ้ำ
// กระเป๋าและคลังมาจากเซิร์ฟเวอร์เสมอ (StorageResult.inventory / .storage แทนที่ทั้งใบ) · ไม่เดาผลเอง
import { bagFitCount, bagWeight } from "@upclass/shared/rules/bag-weight.ts";
import type { InteractionEvent, InventorySnapshot, RejectedEvent, StorageSnapshot } from "@upclass/shared";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { TUNING } from "../config/tuning.ts";
import { SeenOnce } from "../logic/dedupe.ts";
import { PendingRequests } from "../logic/requests.ts";
import { depositVerdict, withdrawVerdict, type StorageData } from "../logic/storage.ts";
import { bulkCount, bulkSummary, planBulkStep, type BulkKeep, type BulkKind } from "../logic/storage-bulk.ts";
import { itemName, QUIET_REJECTS, rejectText, TH } from "../logic/text-th.ts";
import type { GameLink } from "../net/link.ts";
import type { StorageResult } from "../net/shop-protocol.ts";
import type { HudView } from "../view/renderer.ts";

/**
 * (G18.15 แชมป์ 17 ธ.ค.) ฝาก/เบิกทั้งหมด: กองที่ส่งไปแล้วไม่ได้คำตอบภายใน TUNING.pendingTimeoutMs = ส่งคำขอเดิมซ้ำด้วยรหัสเดิม
 * (เซิร์ฟเวอร์จำคำขอ ได้ผลเดิม ไม่ย้ายซ้ำ) ได้ไม่เกินเท่านี้ครั้งต่อกอง แล้วจึงหยุดคิวและแจ้งหมดเวลา
 * เดิมหมดเวลาครั้งเดียวคิวจบทันที แต่คำตอบที่มาช้ายังย้ายกองนั้น: e2e town 8k เห็น "ย้าย 1 จาก 28 แล้วค้าง" ตอนเซิร์ฟเวอร์ทดสอบโหลดหนัก
 */
export const BULK_RESENDS = 3;

export interface StorageHost {
  readonly link: GameLink;
  readonly hud: HudView;
  newRequestId(): string;
  /** quietType = ชนิดที่ผู้เล่นเบิกเอง ไม่ขึ้นป้าย NEW (G7.178) */
  applyInventory(s: InventorySnapshot, quietType?: string): void;
  /** กองในกระเป๋าตอนนี้ (รวมเงิน) */
  bagLines(): readonly { stackId: string; itemTypeId: string; qty: number; locked?: boolean }[];
  /** ความจุกระเป๋า (WT) ตอนนี้ */
  readonly bagCapacity: number;
}

/** สถานะหน้าต่างที่ StorageControl แจ้งให้หน้าต่างวาดใหม่ */
export interface StorageView {
  storage: StorageSnapshot;
  /** มีคำขอค้างอยู่ (หน้าต่างแสดงรอ ไม่รับคลิกเพิ่ม) */
  busy: boolean;
  /** (N19) กำลังฝาก/เบิกทั้งหมด: ย้ายแล้วกี่กองจากทั้งหมดกี่กอง */
  bulk?: { kind: BulkKind; done: number; total: number };
  /** (G8.13 แชมป์ 23 ธ.ค.) ข้อความแจ้งล่าสุดของคลัง · หน้าต่างบังข้อความแจ้งกลางจอ จึงแสดงซ้ำที่แถวปุ่มของฝั่งนั้น · id ใหม่ = ข้อความใหม่ */
  message?: { id: number; text: string; warn: boolean; side: "bag" | "storage" };
}

export class StorageControl {
  private readonly pending = new PendingRequests<StorageData>();
  private readonly done = new SeenOnce(256);
  private snapshot: StorageSnapshot | undefined;
  private clerkId = STORAGE_NPC_ID;
  /** (G8.37) คืน true = หน้าต่างคลังเปิดอยู่และแสดงข้อความล่าสุดที่แถวปุ่มแล้ว */
  private listener: ((v: StorageView) => unknown) | undefined;
  /** (N19) ฝาก/เบิกทั้งหมดที่กำลังวิ่ง: ส่งทีละกอง กองถัดไปส่งเมื่อผลกองก่อนหน้ามาถึงเท่านั้น */
  private bulk: { kind: BulkKind; total: number; moved: number; currentId: string | undefined; resends: number; keep?: BulkKeep } | undefined;
  private stepping = false;
  private message: StorageView["message"];
  /** ทดสอบ (window.__upclass.storage) */
  readonly log: Array<{ requestId: string; kind: string; ok: boolean; reason?: string; duplicate: boolean; rejected?: boolean }> = [];

  constructor(private readonly host: StorageHost) {}

  /** หน้าต่างฟังการเปลี่ยนแปลง (ตัวเดียว) */
  onChange(fn: (v: StorageView) => unknown): void {
    this.listener = fn;
  }

  get busy(): boolean {
    return this.pending.find(() => true) !== undefined;
  }

  get current(): StorageSnapshot | undefined {
    return this.snapshot;
  }

  /** คุยกับเจ้าหน้าที่คลังสำเร็จ: เก็บคลังที่เซิร์ฟเวอร์ส่งมา · true = เป็นคำตอบของคลัง (ฉากเปิดหน้าต่าง) */
  onInteraction(e: InteractionEvent): boolean {
    if (!e.storage) return false;
    this.clerkId = e.targetId;
    this.snapshot = { maxSlots: e.storage.maxSlots, stacks: e.storage.stacks.map((s) => ({ ...s })) };
    this.emit();
    return true;
  }

  /** ฝากกอง stackId จำนวน qty · false = ไม่ได้ส่ง (บอกเหตุแล้วถ้าผู้เล่นควรรู้) */
  requestDeposit(stackId: string, qty: number, requestId?: string): boolean {
    const { link } = this.host;
    const line = this.host.bagLines().find((l) => l.stackId === stackId);
    const snap = this.snapshot;
    if (!line || !snap || !link.sendStorageDeposit) return false;
    if (link.status !== "connected") {
      this.tell(TH.notConnected, "warn", "deposit");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat) {
      if (this.busy || (this.bulk && !this.stepping)) return false;
      const q = Math.min(Math.max(1, Math.floor(qty)), line.qty);
      const verdict = depositVerdict(snap, line, q);
      if (verdict !== "ok") {
        this.tell(verdict === "wallet" ? TH.storage.wallet : TH.storage.reasons[verdict]!, "warn", "deposit");
        return false;
      }
      qty = q;
    }
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendStorageDeposit({ requestId: id, npcId: this.clerkId, stackId, qty })) return false;
    if (!repeat) {
      this.pending.add(id, { kind: "deposit", stackId, itemTypeId: line.itemTypeId, qty }, performance.now());
      this.emit();
    }
    return true;
  }

  /** ถอนช่อง slot จำนวน qty · false = ไม่ได้ส่ง */
  requestWithdraw(slot: number, qty: number, requestId?: string): boolean {
    const { link } = this.host;
    const stack = this.snapshot?.stacks.find((s) => s.slot === slot);
    if (!stack || !link.sendStorageWithdraw) return false;
    if (link.status !== "connected") {
      this.tell(TH.notConnected, "warn", "withdraw");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat) {
      if (this.busy || (this.bulk && !this.stepping)) return false;
      // (G7.3) กระเป๋ารับทั้งกองไม่ไหว: ถอนเท่าที่รับไหว · ฝาก/เบิกทั้งหมดย้ายทีละทั้งกองเหมือนเดิม
      const fits = bagFitCount(bagWeight(this.host.bagLines()), this.host.bagCapacity, stack.itemTypeId);
      const want = Math.min(Math.max(1, Math.floor(qty)), stack.qty);
      const q = fits >= 1 && !this.stepping ? Math.min(want, fits) : want;
      if (withdrawVerdict(this.host.bagLines(), this.host.bagCapacity, stack, q) !== "ok") {
        this.tell(TH.storage.reasons["bag-full"]!, "warn", "withdraw");
        return false;
      }
      qty = q;
    }
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendStorageWithdraw({ requestId: id, npcId: this.clerkId, slot, qty })) return false;
    if (!repeat) {
      this.pending.add(id, { kind: "withdraw", slot, itemTypeId: stack.itemTypeId, qty }, performance.now());
      this.emit();
    }
    return true;
  }

  onResult(r: StorageResult): void {
    const pending = this.pending.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.log.push({ requestId: r.requestId, kind: r.kind, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), duplicate: !fresh });
    if (this.log.length > 50) this.log.shift();
    // (G18.15) ระหว่างฝาก/เบิกทั้งหมด ผลซ้ำของคำขอที่ส่งซ้ำ (หมดเวลารอ) อาจมาหลังผลของกองถัดไป: ไม่แทนที่ด้วยของที่อาจเก่ากว่า
    // ผลถัดไปของคิวมีกระเป๋าและคลังทั้งใบอยู่แล้ว
    if (!fresh && this.bulk) {
      this.emit();
      return;
    }
    // ผลทุกชนิด (รวมสำเร็จช้าหลังหมดเวลารอ และผลซ้ำ) มีกระเป๋าและคลังทั้งใบตอนตอบ: แทนที่ทั้งใบเสมอ ไม่งั้นหน้าต่างค้างของเก่า
    if (Array.isArray(r.inventory?.stacks)) this.host.applyInventory(r.inventory, r.kind === "withdraw" ? r.itemTypeId : undefined);
    if (r.storage && Array.isArray(r.storage.stacks)) this.snapshot = { maxSlots: r.storage.maxSlots, stacks: r.storage.stacks.map((s) => ({ ...s })) };
    this.emit();
    // (N19) ผลของกองที่ฝาก/เบิกทั้งหมดส่งไป: สำเร็จ = คิดกองถัดไปจากสถานะล่าสุด · ไม่สำเร็จ = หยุดและสรุปครั้งเดียว (ไม่แจ้งทีละกอง)
    if (pending && fresh && this.bulk && this.bulk.currentId === r.requestId) {
      if (r.ok) {
        this.bulk.moved++;
        this.stepBulk();
      } else this.finishBulk((r.reason && TH.storage.reasons[r.reason]) || TH.storage.fail);
      return;
    }
    if (!pending || !fresh) return;
    if (!r.ok) {
      this.tell((r.reason && TH.storage.reasons[r.reason]) || TH.storage.fail, "warn", pending.kind);
      return;
    }
    const name = itemName(pending.itemTypeId);
    this.tell(pending.kind === "deposit" ? TH.storage.deposited(name, r.qty) : TH.storage.withdrew(name, r.qty), "good", pending.kind);
  }

  /** ปฏิเสธก่อนตัดสินของคำขอที่รออยู่ · true = จัดการแล้ว */
  onRejected(e: RejectedEvent): boolean {
    const taken = e.requestId ? this.pending.take(e.requestId) : undefined;
    if (!e.requestId || !taken) return false;
    this.log.push({ requestId: e.requestId, kind: "?", ok: false, reason: e.reason, duplicate: false, rejected: true });
    if (this.bulk && this.bulk.currentId === e.requestId) {
      this.finishBulk(TH.storage.reasons[e.reason] ?? rejectText(e.reason));
      return true;
    }
    if (!QUIET_REJECTS.has(e.reason)) this.tell(TH.storage.reasons[e.reason] ?? rejectText(e.reason), "warn", taken.kind);
    this.emit();
    return true;
  }

  expire(now: number): void {
    const gone = this.pending.expire(now, TUNING.pendingTimeoutMs);
    if (gone.length === 0) return;
    const b = this.bulk;
    const current = b && gone.find((g) => g.requestId === b.currentId);
    if (b && current) {
      // (G18.15) คำตอบช้า (เซิร์ฟเวอร์โหลดหนัก) หรือหาย: ส่งรหัสเดิมซ้ำแล้วรอต่อ · ครบจำนวนแล้วจึงหยุด
      if (b.resends < BULK_RESENDS && this.host.link.status === "connected" && this.sendAgain(current.requestId, current.data)) {
        b.resends++;
        this.pending.add(current.requestId, current.data, now);
        return;
      }
      this.finishBulk(TH.requestTimeout);
    } else {
      this.tell(TH.requestTimeout, "warn", gone[0]!.data.kind);
    }
  }

  /** กลับเข้าห้องเดิม: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ย้ายซ้ำ) */
  resend(): void {
    for (const { requestId, data } of this.pending.resendAll(performance.now())) this.sendAgain(requestId, data);
  }

  /** ส่งคำขอที่ค้างซ้ำด้วยรหัสและเนื้อหาเดิม · false = ส่งไม่ได้ */
  private sendAgain(requestId: string, data: StorageData): boolean {
    const { link } = this.host;
    if (data.kind === "deposit") return link.sendStorageDeposit?.({ requestId, npcId: this.clerkId, stackId: data.stackId, qty: data.qty }) ?? false;
    return link.sendStorageWithdraw?.({ requestId, npcId: this.clerkId, slot: data.slot, qty: data.qty }) ?? false;
  }

  /** ได้ห้องใหม่ (ย้ายแมพ): คำขอที่ค้างเป็นของห้องเดิม · คลังที่เปิดอยู่ปิดทิ้ง (ต้องคุยกับเจ้าหน้าที่ใหม่) */
  onRoomChanged(): void {
    this.cancelBulk();
    this.pending.expire(Number.POSITIVE_INFINITY, 0);
    this.snapshot = undefined;
  }

  // ---------- (N19) ฝากทั้งหมด / เบิกทั้งหมด ----------

  get bulkRunning(): boolean {
    return this.bulk !== undefined;
  }

  /** เริ่มฝาก/เบิกทั้งหมด · (G8.19) keep = เฉพาะชนิดที่หน้าต่างกรองอยู่ · false = ไม่เริ่ม (มีงานค้าง ไม่มีอะไรให้ย้าย ไม่ได้เชื่อมต่อ) บอกเหตุแล้วถ้าผู้เล่นควรรู้ */
  startBulk(kind: BulkKind, keep?: BulkKeep): boolean {
    const snap = this.snapshot;
    if (!snap || this.bulk || this.busy) return false;
    const total = bulkCount(kind, this.host.bagLines(), snap, keep);
    if (total === 0) {
      this.tell(bulkSummary(TH.storage.bulk, kind, 0, 0), "warn", kind);
      return false;
    }
    if (this.host.link.status !== "connected") {
      this.tell(TH.notConnected, "warn", kind);
      return false;
    }
    this.bulk = { kind, total, moved: 0, currentId: undefined, resends: 0, ...(keep ? { keep } : {}) };
    this.stepBulk();
    return true;
  }

  /** หยุดคิว (ปิดหน้าต่าง เดินห่าง ย้ายห้อง) · ไม่ส่งกองที่เหลืออีก · คำขอที่ส่งไปแล้วยังรอผลตามปกติ */
  cancelBulk(): void {
    if (this.bulk) this.finishBulk(TH.storage.bulk.cancelled);
  }

  /** ส่งกองถัดไปจากสถานะล่าสุด (กระเป๋าและคลังที่เซิร์ฟเวอร์ส่งมาล่าสุด) */
  private stepBulk(): void {
    const b = this.bulk;
    const snap = this.snapshot;
    if (!b || !snap) return;
    const plan = planBulkStep(b.kind, this.host.bagLines(), snap, this.host.bagCapacity, b.keep);
    if ("done" in plan) return this.finishBulk();
    if ("stop" in plan) return this.finishBulk(TH.storage.reasons[plan.stop]);
    if (this.host.link.status !== "connected") return this.finishBulk(TH.notConnected);
    this.stepping = true;
    let sent: boolean;
    try {
      sent = plan.move.kind === "deposit" ? this.requestDeposit(plan.move.stackId, plan.move.qty) : this.requestWithdraw(plan.move.slot, plan.move.qty);
    } finally {
      this.stepping = false;
    }
    if (!sent) return this.finishBulk(TH.storage.fail);
    b.currentId = this.pending.find(() => true);
    b.resends = 0;
    this.emit();
  }

  /** จบคิว: แจ้งสรุปครั้งเดียว (reason ว่าง = ย้ายครบ) */
  private finishBulk(reason?: string): void {
    const b = this.bulk;
    if (!b) return;
    this.bulk = undefined;
    const quietCancel = reason === TH.storage.bulk.cancelled && b.moved === 0 && b.currentId === undefined;
    if (!quietCancel) {
      const text = bulkSummary(TH.storage.bulk, b.kind, b.moved, b.total, reason);
      this.tell(text, reason === undefined && b.moved > 0 ? "good" : "warn", b.kind);
    } else this.emit();
  }

  private emit(): boolean {
    if (this.snapshot) {
      const b = this.bulk;
      return this.listener?.({ storage: this.snapshot, busy: this.busy || b !== undefined, ...(b ? { bulk: { kind: b.kind, done: b.moved, total: b.total } } : {}), ...(this.message ? { message: this.message } : {}) }) === true;
    }
    return false;
  }

  /**
   * แจ้งผู้เล่น: จำไว้ให้หน้าต่างคลังแสดงที่ฝั่งของงานนั้น (ฝาก = ฝั่งกระเป๋า · ถอน = ฝั่งคลัง)
   * (G8.37 แชมป์ ทีม G) ข้อความกลางจอขึ้นเหนือหน้าต่างแล้ว: หน้าต่างแสดงข้อความนี้อยู่ = ไม่ซ้ำกลางจอ · หน้าต่างปิด = กลางจอเหมือนเดิม
   */
  private tell(text: string, tone: "good" | "warn", kind: BulkKind): void {
    this.message = { id: (this.message?.id ?? 0) + 1, text, warn: tone === "warn", side: kind === "deposit" ? "bag" : "storage" };
    if (!this.emit()) this.host.hud.notice(text, tone);
  }
}
