// สวมและถอดอุปกรณ์ ฝั่งเครื่องผู้เล่น · Session B 14 ธันวาคม 2026 (แบบเดียวกับ potion-control.ts)
// หน้าต่าง V88 เรียก ShopActions.equip / unequip → ที่นี่ส่ง C2S.equip / C2S.unequip ครั้งละ 1 คำขอ
// ของที่สวมและกระเป๋ามาจากเซิร์ฟเวอร์เสมอ (EquipResult.inventory แทนที่ทั้งใบ) · ไม่เดาผลเอง
import type { InventorySnapshot, RejectedEvent } from "@upclass/shared";
import type { AccessorySlot } from "@upclass/shared/data/equipment.ts";
import { TUNING } from "../config/tuning.ts";
import { SeenOnce } from "../logic/dedupe.ts";
import { PendingRequests } from "../logic/requests.ts";
import { itemName, QUIET_REJECTS, rejectText, TH } from "../logic/text-th.ts";
import type { GameLink } from "../net/link.ts";
import type { EquipResult } from "../net/shop-protocol.ts";
import type { HudView } from "../view/renderer.ts";

export interface EquipHost {
  readonly link: GameLink;
  readonly hud: HudView;
  newRequestId(): string;
  applyInventory(s: InventorySnapshot): void;
  /** ชนิดของกองในกระเป๋าหรือที่สวมอยู่ (ย้ายช่องประดับ G7.205) */
  ownItemType(stackId: string): string | undefined;
  /** ชนิดของที่สวมอยู่ที่ช่องนี้ */
  equippedType(slot: string): string | undefined;
  /** (G16.48) เสียงสวมหรือถอดสำเร็จ (e4) */
  sound?(kind: "equip"): void;
}

type EquipData = { kind: "equip"; stackId: string; slot?: AccessorySlot; itemTypeId: string } | { kind: "unequip"; slot: string; itemTypeId: string };

export class EquipControl {
  private readonly pending = new PendingRequests<EquipData>();
  private readonly done = new SeenOnce(256);
  /** ทดสอบ (window.__upclass.equip) */
  readonly log: Array<{ requestId: string; ok: boolean; reason?: string; slot?: string; duplicate: boolean; rejected?: boolean }> = [];

  constructor(private readonly host: EquipHost) {}

  /** มีคำขอสวม/ถอดรอผลอยู่ (ไม่ส่งซ้อน) */
  get busy(): boolean {
    return this.pending.find(() => true) !== undefined;
  }

  /** ส่งสวมกองนี้ · slot = ช่องประดับที่เลือก · false = ไม่ได้ส่ง */
  requestEquip(stackId: string, requestId?: string, slot?: AccessorySlot): boolean {
    const { link, hud } = this.host;
    const itemTypeId = this.host.ownItemType(stackId);
    if (!itemTypeId || !link.sendEquip) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat && this.busy) return false;
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendEquip({ requestId: id, stackId, ...(slot && { slot }) })) return false;
    if (!repeat) this.pending.add(id, { kind: "equip", stackId, ...(slot && { slot }), itemTypeId }, performance.now());
    return true;
  }

  /** ส่งถอดช่องนี้ · false = ไม่ได้ส่ง */
  requestUnequip(slot: string, requestId?: string): boolean {
    const { link, hud } = this.host;
    const itemTypeId = this.host.equippedType(slot);
    if (!itemTypeId || !link.sendUnequip) return false;
    if (slot === "right-hand" || slot === "left-hand") {
      hud.notice((TH.equip.reasons["weapon-required"] ?? TH.equip.fail), "warn");
      return false;
    }
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pending.has(requestId);
    if (!repeat && this.busy) return false;
    const id = requestId ?? this.host.newRequestId();
    if (!link.sendUnequip({ requestId: id, slot: slot as never })) return false;
    if (!repeat) this.pending.add(id, { kind: "unequip", slot, itemTypeId }, performance.now());
    return true;
  }

  onResult(r: EquipResult): void {
    const pending = this.pending.take(r.requestId);
    const fresh = pending !== undefined && this.done.first(r.requestId);
    this.log.push({ requestId: r.requestId, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(r.slot ? { slot: r.slot } : {}), duplicate: !fresh });
    if (this.log.length > 50) this.log.shift();
    if (!pending) return;
    // ผลที่มาตอบทั้งชนิดที่ไม่สำเร็จก็มีกระเป๋าทั้งใบ: แทนที่ทั้งใบเสมอ
    if (Array.isArray(r.inventory?.stacks)) this.host.applyInventory(r.inventory);
    if (!fresh) return;
    const { hud } = this.host;
    if (!r.ok) {
      hud.notice((r.reason && TH.equip.reasons[r.reason]) || TH.equip.fail, "warn");
      return;
    }
    const name = itemName(pending.itemTypeId);
    this.host.sound?.("equip");
    hud.notice(pending.kind === "equip" ? TH.equip.worn(name) : TH.equip.removed(name), "good");
  }

  /** ปฏิเสธก่อนตัดสินของคำขอที่รออยู่ · true = จัดการแล้ว */
  onRejected(e: RejectedEvent): boolean {
    if (!e.requestId || !this.pending.take(e.requestId)) return false;
    this.log.push({ requestId: e.requestId, ok: false, reason: e.reason, duplicate: false, rejected: true });
    if (!QUIET_REJECTS.has(e.reason)) this.host.hud.notice(TH.equip.reasons[e.reason] ?? rejectText(e.reason), "warn");
    return true;
  }

  expire(now: number): void {
    if (this.pending.expire(now, TUNING.pendingTimeoutMs).length > 0) this.host.hud.notice(TH.requestTimeout, "warn");
  }

  /** กลับเข้าห้องเดิม: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่สวม/ถอดซ้ำ) */
  resend(): void {
    const { link } = this.host;
    for (const { requestId, data } of this.pending.resendAll(performance.now())) {
      if (data.kind === "equip") link.sendEquip?.({ requestId, stackId: data.stackId, ...(data.slot && { slot: data.slot }) });
      else link.sendUnequip?.({ requestId, slot: data.slot as never });
    }
  }

  /** ได้ห้องใหม่ (ย้ายแมพ): คำขอที่ค้างเป็นของห้องเดิม ส่งต่อไม่ได้ · ผลจริงมากับกระเป๋าที่เซิร์ฟเวอร์ส่งตอนเข้าห้อง */
  onRoomChanged(): void {
    this.pending.expire(Number.POSITIVE_INFINITY, 0);
  }
}
