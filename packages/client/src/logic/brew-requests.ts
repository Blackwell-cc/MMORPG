import { WORKSHOP } from "@upclass/shared/data/workshop.ts";
import { BREW_MAX_QTY, type InventorySnapshot, type RejectedEvent } from "@upclass/shared";
import { TUNING } from "../config/tuning.ts";
import type { GameLink } from "../net/link.ts";
import type { BrewPotionMessage, BrewPotionResult } from "../net/shop-protocol.ts";
import type { HudView } from "../view/renderer.ts";
import { LATE_ANSWER_MS, PendingRequests } from "./requests.ts";
import { itemName, rejectText, TH } from "./text-th.ts";

interface BrewHost {
  readonly link: Pick<GameLink, "status" | "sendBrewPotion">;
  readonly hud: Pick<HudView, "notice" | "shopOutcome" | "addChat">;
  newRequestId(): string;
  shopNpcId(): string | undefined;
  refreshShop(): void;
  applyInventory(snapshot: InventorySnapshot): void;
}

/** G7.22 · ส่งเฉพาะชนิดยากับจำนวน การเลือกกองและหักวัตถุดิบเป็นหน้าที่เซิร์ฟเวอร์ */
export class BrewRequests {
  private readonly requests = new PendingRequests<Omit<BrewPotionMessage, "requestId">>(LATE_ANSWER_MS);

  constructor(private readonly host: BrewHost) {}

  get pending(): boolean {
    return this.requests.find(() => true) !== undefined;
  }

  request(itemTypeId: string, qty: number): boolean {
    const { link, hud } = this.host;
    const npcId = this.host.shopNpcId();
    if (npcId !== "potion-seller" || this.pending || !link.sendBrewPotion) return false;
    if (!Number.isInteger(qty) || qty < 1 || qty > BREW_MAX_QTY || !WORKSHOP.some((p) => p.itemTypeId === itemTypeId)) return false;
    if (link.status !== "connected") {
      hud.notice(TH.notConnected, "warn");
      return false;
    }
    const data = { npcId, itemTypeId, qty };
    // (G14.5) กดซ้ำสูตรเดิมที่ยังไม่มีคำตอบ: รหัสเดิม เซิร์ฟเวอร์ไม่ปรุงสองครั้ง
    const requestId = this.requests.lateId((d) => d.npcId === npcId && d.itemTypeId === itemTypeId && d.qty === qty) ?? this.host.newRequestId();
    if (!link.sendBrewPotion({ requestId, ...data })) return false;
    this.requests.add(requestId, data, performance.now());
    this.host.refreshShop();
    return true;
  }

  result(r: BrewPotionResult): void {
    if (!this.requests.take(r.requestId)) return;
    this.host.applyInventory(r.inventory);
    if (!r.ok) {
      this.fail((r.reason && TH.potion.brewReasons[r.reason]) || TH.potion.brewFail);
      return;
    }
    const { hud } = this.host;
    hud.shopOutcome?.({ kind: "brew", ok: true });
    this.host.refreshShop();
    const text = (r.itemTypeId.startsWith("wt-") || r.itemTypeId.startsWith("cc-") || r.itemTypeId.startsWith("wb-") || r.itemTypeId.startsWith("ag-")) ? "คราฟต์สำเร็จ · "+itemName(r.itemTypeId) : TH.potion.brewed(itemName(r.itemTypeId), r.qty);
    hud.notice(text, "good");
    hud.addChat?.({ kind: "trade", text });
  }

  private fail(text: string): void {
    this.host.hud.shopOutcome?.({ kind: "brew", ok: false });
    this.host.refreshShop();
    this.host.hud.notice(text, "warn");
  }

  rejected(e: RejectedEvent): boolean {
    if (!this.requests.take(e.requestId)) return false;
    this.fail(e.reason === "too-far" ? TH.town.tooFar : rejectText(e.reason));
    return true;
  }

  expire(now: number): void {
    if (this.requests.expire(now, TUNING.pendingTimeoutMs).length) this.fail(TH.requestTimeout);
  }

  resend(): void {
    for (const { requestId, data } of this.requests.resendAll(performance.now())) {
      this.host.link.sendBrewPotion?.({ requestId, ...data });
    }
  }

  clear(): void {
    this.requests.expire(Number.POSITIVE_INFINITY, 0);
  }
}
