// (G7.159–G7.161 แชมป์ 31 ธ.ค. 2026) จัดช่องและทิ้งของ ฝั่งเครื่องผู้เล่น (แบบเดียวกับ equip-control.ts)
// ของในกระเป๋ามาจากเซิร์ฟเวอร์เสมอ · ทิ้งของ: ส่งครั้งละ 1 คำขอ ส่งซ้ำด้วยรหัสเดิม เซิร์ฟเวอร์ไม่ทิ้งซ้ำ
import type { InventorySnapshot, ItemStack } from "@upclass/shared";
import type { BagCellsEvent, DiscardResult } from "@upclass/shared/bag-layout.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TUNING } from "../config/tuning.ts";
import { BagCellState } from "../logic/bag-cells.ts";
import { LATE_ANSWER_MS, PendingRequests } from "../logic/requests.ts";
import { itemName, TH } from "../logic/text-th.ts";
import type { GameLink } from "../net/link.ts";
import type { HudView } from "../view/renderer.ts";

export interface BagControlHost {
  readonly link: GameLink;
  readonly hud: HudView;
  newRequestId(): string;
  bag(): Iterable<ItemStack>;
  applyInventory(s: InventorySnapshot): void;
  /** วาดกระเป๋าใหม่ */
  refresh(): void;
}

interface Discard { stackId: string; qty: number; sure: boolean }

export class BagControl {
  readonly cells = new BagCellState();
  private readonly pending = new PendingRequests<Discard>(LATE_ANSWER_MS);
  /** ทดสอบ (window.__upclass.bag) */
  readonly log: DiscardResult[] = [];

  constructor(private readonly host: BagControlHost) {}

  private stacks(): ItemStack[] {
    return [...this.host.bag()].filter((s) => s.itemTypeId !== ITEM.coin);
  }

  cellOf(): ReadonlyMap<string, number> {
    return this.cells.cells(this.stacks());
  }

  move(stackId: string, to: number): boolean {
    return this.arrange({ stackId, to });
  }

  auto(): boolean {
    return this.arrange({ auto: true });
  }

  private arrange(op: { stackId: string; to: number } | { auto: true }): boolean {
    const { link, hud } = this.host;
    const msg = this.cells.run(op, this.stacks(), performance.now());
    const sent = !msg || (link.status === "connected" && link.sendBagArrange?.(msg) === true);
    if (msg && !sent) {
      this.cells.undo(msg.seq);
      hud.notice(TH.notConnected, "warn");
    }
    this.host.refresh();
    return sent;
  }

  onCells(e: BagCellsEvent): void {
    this.cells.fromServer(e);
    this.host.refresh();
  }

  get canDiscard(): boolean {
    return this.cells.remembered && this.host.link.sendDiscard !== undefined;
  }

  /** ส่งคำขอทิ้ง · false = ไม่ได้ส่ง */
  discard(stackId: string, qty: number, sure: boolean): boolean {
    const { link, hud } = this.host;
    if (!this.canDiscard) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    if (this.pending.size > 0) {
      hud.notice(TH.discard.waiting, "info");
      return false;
    }
    const data: Discard = { stackId, qty, sure };
    // คำขอเดียวกันที่หมดเวลารอไปแล้วอาจสำเร็จที่เซิร์ฟเวอร์: ใช้รหัสเดิม จึงไม่ทิ้งสองครั้ง
    const requestId = this.pending.lateId((d) => d.stackId === stackId && d.qty === qty) ?? this.host.newRequestId();
    if (!link.sendDiscard?.({ requestId, ...data })) return false;
    this.pending.add(requestId, data, performance.now());
    return true;
  }

  onDiscard(r: DiscardResult): void {
    this.log.push(r);
    if (this.log.length > 50) this.log.shift();
    const mine = this.pending.take(r.requestId);
    if (r.inventory) this.host.applyInventory(r.inventory);
    if (!mine) return;
    const { hud } = this.host;
    if (r.ok) hud.notice(TH.discard.done(itemName(r.itemTypeId ?? ""), r.qty ?? mine.qty), "info");
    else hud.notice((r.reason && TH.discard.reasons[r.reason]) || TH.discard.fail, "warn");
  }

  tick(now: number): void {
    if (this.cells.expire(now)) this.host.refresh();
    if (this.pending.expire(now, TUNING.pendingTimeoutMs).length > 0) this.host.hud.notice(TH.requestTimeout, "warn");
  }

  /** กลับเข้าห้องเดิมหรือได้ห้องใหม่: ส่งคำขอทิ้งที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์จำข้ามห้อง) */
  resend(): void {
    this.cells.forget();
    for (const { requestId, data } of this.pending.resendAll(performance.now())) this.host.link.sendDiscard?.({ requestId, ...data });
  }
}
