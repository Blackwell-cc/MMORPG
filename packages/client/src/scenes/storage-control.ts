// ฝากและถอนของคลัง ฝั่งเครื่องผู้เล่น · will 14 ธันวาคม 2026 (N10 · แบบเดียวกับ equip-control.ts)
// หน้าต่างคลังเรียก requestDeposit / requestWithdraw → ที่นี่ส่ง C2S.storageDeposit / storageWithdraw ครั้งละ 1 คำขอ
// ดับเบิลคลิกจึงไม่ย้ายของสองครั้ง: คำขอค้างอยู่ไม่ส่งซ้อน · ผลซ้ำของ requestId เดิมไม่แจ้งซ้ำ ไม่แทนที่ซ้ำ
// กระเป๋าและคลังมาจากเซิร์ฟเวอร์เสมอ (StorageResult.inventory / .storage แทนที่ทั้งใบ) · ไม่เดาผลเอง
import type { InteractionEvent, InventorySnapshot, RejectedEvent, StorageSnapshot } from "@upclass/shared";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { TUNING } from "../config/tuning.ts";
import { SeenOnce } from "../logic/dedupe.ts";
import { PendingRequests } from "../logic/requests.ts";
import { depositVerdict, withdrawVerdict, type StorageData } from "../logic/storage.ts";
import { itemName, QUIET_REJECTS, rejectText, TH } from "../logic/text-th.ts";
import type { GameLink } from "../net/link.ts";
import type { StorageResult } from "../net/shop-protocol.ts";
import type { HudView } from "../view/renderer.ts";

export interface StorageHost {
  readonly link: GameLink;
  readonly hud: HudView;
  newRequestId(): string;
  applyInventory(s: InventorySnapshot): void;
  /** กองในกระเป๋าตอนนี้ (รวมเงิน) */
  bagLines(): readonly { stackId: string; itemTypeId: string; qty: number; locked?: boolean }[];
  /** ช่องในกระเป๋าทั้งหมดที่ฝั่งผู้เล่นรู้ (BAG_CAPACITY) */
  bagCapacity: number;
}

/** สถานะหน้าต่างที่ StorageControl แจ้งให้หน้าต่างวาดใหม่ */
export interface StorageView {
  storage: StorageSnapshot;
  /** มีคำขอค้างอยู่ (หน้าต่างแสดงรอ ไม่รับคลิกเพิ่ม) */
  busy: boolean;
}

export class StorageControl {
  private readonly pending = new PendingRequests<StorageData>();
  private readonly done = new SeenOnce(256);
  private snapshot: StorageSnapshot | undefined;
  private clerkId = STORAGE_NPC_ID;
  private listener: ((v: StorageView) => void) | undefined;
  /** ทดสอบ (window.__upclass.storage) */
  readonly log: Array<{ requestId: string; kind: string; ok: boolean; reason?: string; duplicate: boolean; rejected?: boolean }> = [];

  constructor(private readonly host: StorageHost) {}

  /** หน้าต่างฟังการเปลี่ยนแปลง (ตัวเดียว) */
  onChange(fn: (v: StorageView) => void): void {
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
    const { link, hud } = this.host;
    const line = this.host.bagLines().find((l) => l.stackId === stackId);
    const snap = this.snapshot;
    if (!line || !snap || !link.sendStorageDeposit) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat) {
      if (this.busy) return false;
      const q = Math.min(Math.max(1, Math.floor(qty)), line.qty);
      const verdict = depositVerdict(snap, line, q);
      if (verdict !== "ok") {
        hud.notice(verdict === "wallet" ? TH.storage.wallet : TH.storage.reasons[verdict === "locked" ? "locked" : "storage-full"]!, "warn");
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
    const { link, hud } = this.host;
    const stack = this.snapshot?.stacks.find((s) => s.slot === slot);
    if (!stack || !link.sendStorageWithdraw) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat) {
      if (this.busy) return false;
      const q = Math.min(Math.max(1, Math.floor(qty)), stack.qty);
      if (withdrawVerdict(this.host.bagLines(), this.host.bagCapacity, stack, q) !== "ok") {
        hud.notice(TH.storage.reasons["bag-full"]!, "warn");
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
    // ผลทุกชนิด (รวมสำเร็จช้าหลังหมดเวลารอ และผลซ้ำ) มีกระเป๋าและคลังทั้งใบตอนตอบ: แทนที่ทั้งใบเสมอ ไม่งั้นหน้าต่างค้างของเก่า
    if (Array.isArray(r.inventory?.stacks)) this.host.applyInventory(r.inventory);
    if (r.storage && Array.isArray(r.storage.stacks)) this.snapshot = { maxSlots: r.storage.maxSlots, stacks: r.storage.stacks.map((s) => ({ ...s })) };
    this.emit();
    if (!pending || !fresh) return;
    const { hud } = this.host;
    if (!r.ok) {
      hud.notice((r.reason && TH.storage.reasons[r.reason]) || TH.storage.fail, "warn");
      return;
    }
    const name = itemName(pending.itemTypeId);
    hud.notice(pending.kind === "deposit" ? TH.storage.deposited(name, r.qty) : TH.storage.withdrew(name, r.qty), "good");
  }

  /** ปฏิเสธก่อนตัดสินของคำขอที่รออยู่ · true = จัดการแล้ว */
  onRejected(e: RejectedEvent): boolean {
    if (!e.requestId || !this.pending.take(e.requestId)) return false;
    this.log.push({ requestId: e.requestId, kind: "?", ok: false, reason: e.reason, duplicate: false, rejected: true });
    if (!QUIET_REJECTS.has(e.reason)) this.host.hud.notice(TH.storage.reasons[e.reason] ?? rejectText(e.reason), "warn");
    this.emit();
    return true;
  }

  expire(now: number): void {
    if (this.pending.expire(now, TUNING.pendingTimeoutMs).length > 0) {
      this.host.hud.notice(TH.requestTimeout, "warn");
      this.emit();
    }
  }

  /** กลับเข้าห้องเดิม: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ย้ายซ้ำ) */
  resend(): void {
    const { link } = this.host;
    for (const { requestId, data } of this.pending.resendAll(performance.now())) {
      if (data.kind === "deposit") link.sendStorageDeposit?.({ requestId, npcId: this.clerkId, stackId: data.stackId, qty: data.qty });
      else link.sendStorageWithdraw?.({ requestId, npcId: this.clerkId, slot: data.slot, qty: data.qty });
    }
  }

  /** ได้ห้องใหม่ (ย้ายแมพ): คำขอที่ค้างเป็นของห้องเดิม · คลังที่เปิดอยู่ปิดทิ้ง (ต้องคุยกับเจ้าหน้าที่ใหม่) */
  onRoomChanged(): void {
    this.pending.expire(Number.POSITIVE_INFINITY, 0);
    this.snapshot = undefined;
  }

  private emit(): void {
    if (this.snapshot) this.listener?.({ storage: this.snapshot, busy: this.busy });
  }
}
