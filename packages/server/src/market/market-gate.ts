import { atWorldMarket, WORLD_MARKET_NOTICE } from "@upclass/shared/data/world-market-site.ts";
// (G14.10 แชมป์ ทีม H 31 ธ.ค. 2026) ด่านหน้าตลาดโลกของห้องทุ่งและห้องเมือง · บัญชีตลาดเป็นงานของ Codex (persistence/market-ledger.ts)
// 1. ความถี่ต่อตัวละคร ไม่ใช่ต่อการเชื่อมต่อ: ต่อใหม่ เปิดอีกหน้า หรือเปลี่ยนห้อง ใช้โควตาเดิม
//    ดูรายการที่เกิน = จำแค่คำขอล่าสุด ตอบเมื่อถึงรอบ (ไม่เกินราว 0.26 วินาที) หน้าต่างจึงไม่ค้าง
//    ลงขาย ซื้อ ยกเลิกที่เกิน = ไม่ทำ ตอบ unavailable พร้อมรายการล่าสุดในรอบเดียวกันนั้น ไม่อ่านฐานข้อมูลเพิ่ม
// 2. ลงขายต้อง Lv 30 ขึ้นไป (เจ้าของเลือก 31 ธ.ค. ค่าเดียวกับแลกตรง) · ซื้อ ดู ยกเลิกของตัวเองได้ทุกเลเวล
// 3. ดวล แลกของ จอโหลด: ดูได้อย่างเดียว ชุดตรวจเดียวกับการทิ้งของ (bag/bag-room.ts)
import { normalizeMarketFilter, type MarketFilter, type MarketState } from "@upclass/shared/market.ts";
import { INTERACTION_STATE, TRADE_MIN_LEVEL, type InteractionEvent } from "@upclass/shared/player-interaction.ts";
import type { BagRoomHooks } from "../bag/bag-room.ts";
import { MessageBucket, type MessageLimitRate } from "../rooms/message-limit.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";

/** ส่งต่อเนื่องได้เท่านี้ต่อวินาที · ก้อนแรกหลังว่างได้เท่ากัน */
export const MARKET_VIEW_RATE: MessageLimitRate = { perSecond: 4, burst: 4 };
export const MARKET_TRADE_RATE: MessageLimitRate = { perSecond: 2, burst: 2 };

export const MARKET_WHY = {
  level: `ลงขายได้ตั้งแต่ Lv ${TRADE_MIN_LEVEL} ขึ้นไป`,
  duel: "ระหว่างประลองดูตลาดได้อย่างเดียว",
  trading: "ระหว่างแลกของดูตลาดได้อย่างเดียว",
  loading: "รอเข้าแมพให้เสร็จก่อนใช้ตลาด",
  fast: "กดเร็วเกินไป ลองอีกครั้ง",
  location: WORLD_MARKET_NOTICE,
} as const;

interface MarketClient { sessionId: string; send(type: string, payload: unknown): void }
interface Seat { id: string; hp: number; level: number; disconnected: boolean; x:number; y:number }
export interface MarketHostRoom {
  state: { mapId: string; players: { get(sessionId: string): Seat | undefined } };
  onMessage(type: string, cb: (client: MarketClient, message: unknown) => unknown): unknown;
}
export interface MarketRoomHooks extends Pick<BagRoomHooks, "busy" | "frozen" | "loading"> {
  /** ของหรือเงินเปลี่ยนแล้ว: ส่งกระเป๋าใหม่ให้หน้าที่ถือตัวละครอยู่ */
  refreshBag(client: MarketClient, playerId: string): void;
  reject(client: MarketClient, requestId: string | undefined, reason: string): void;
}

/** ที่รอตอบรอบหน้า: มีช่องเดียวต่อตัวละคร ใหม่ทับเก่า */
interface Waiting { filter: MarketFilter; denied?: string; answer(filter: MarketFilter, denied?: string): void }
interface Quota { view: MessageBucket; trade: MessageBucket; usedAt: number; waiting?: Waiting }

const quotas = new Map<string, Quota>();
/** ว่างเกินนี้ถังเต็มแล้ว ลืมได้โดยไม่เพิ่มโควตา */
const IDLE_MS = 10_000;
const ROUND_MS = 1000 / MARKET_VIEW_RATE.perSecond + 5;

function quotaOf(playerId: string, now: number): Quota {
  let q = quotas.get(playerId);
  if (!q) {
    for (const [id, old] of quotas) if (!old.waiting && now - old.usedAt > IDLE_MS) quotas.delete(id);
    quotas.set(playerId, (q = { view: new MessageBucket(MARKET_VIEW_RATE, now), trade: new MessageBucket(MARKET_TRADE_RATE, now), usedAt: now }));
  }
  q.usedAt = now;
  return q;
}

function later(q: Quota, next: Waiting): void {
  const first = !q.waiting;
  const denied = next.denied ?? q.waiting?.denied;
  q.waiting = { ...next, ...(denied !== undefined && { denied }) };
  if (first) wait(q);
}

function wait(q: Quota): void {
  setTimeout(() => {
    const w = q.waiting;
    if (!w) return;
    const now = performance.now();
    if (!q.view.take(now)) return wait(q);
    q.usedAt = now;
    q.waiting = undefined;
    w.answer(w.filter, w.denied);
  }, ROUND_MS).unref();
}

export function attachMarketRoom(room: MarketHostRoom, hooks: MarketRoomHooks): void {
  const seated = (client: MarketClient): Seat | undefined => {
    const p = room.state.players.get(client.sessionId);
    return p?.id && !p.disconnected ? p : undefined;
  };
  const say = (client: MarketClient, text: string) => client.send(INTERACTION_STATE, { phase: "notice", id: "", text } satisfies InteractionEvent);

  /** เหตุที่ทำรายการไม่ได้ตอนนี้ · "" = ผลเดิมของตลาด (ล้ม กำลังย้ายแมพ) บอกพอแล้ว */
  const stopped = (client: MarketClient, p: Seat, action: string): string | undefined => {
    if (p.hp <= 0 || hooks.frozen(p.id)) return "";
    if (hooks.loading?.(client.sessionId)) return MARKET_WHY.loading;
    const busy = hooks.busy(client.sessionId);
    if (busy) return busy === "duel" ? MARKET_WHY.duel : MARKET_WHY.trading;
    if(action === "sell" && p.level < TRADE_MIN_LEVEL)return MARKET_WHY.level;
    return atWorldMarket(room.state.mapId,p) ? undefined : MARKET_WHY.location;
  };

  const run = (client: MarketClient, requestId: string | undefined, work: () => void) => {
    try {
      work();
    } catch (err) {
      console.error("[market] ทำรายการไม่สำเร็จ", err);
      hooks.reject(client, requestId, "save-error");
    }
  };

  room.onMessage("marketAction", (client, raw) => {
    const p = seated(client);
    const { action, requestId, filter } = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const looking = action === "list";
    if (!p || (!looking && !(isRequestId(requestId) && (action === "sell" || action === "buy" || action === "cancel")))) return;
    const playerId = p.id;
    const now = performance.now(), q = quotaOf(playerId, now);
    const answer = (wanted: MarketFilter, denied?: string) => {
      if (seated(client)?.id !== playerId) return;
      run(client, denied, () => {
        const state = getServices().market?.act(playerId, { action: "list", filter: wanted });
        if (!state) return;
        client.send("marketState", { ...state, ...(denied !== undefined && { result: { requestId: denied, status: "unavailable" } }) } satisfies MarketState);
        if (denied !== undefined) say(client, MARKET_WHY.fast);
      });
    };
    if (looking) {
      const wanted = normalizeMarketFilter(filter);
      if (!q.waiting && q.view.take(now)) answer(wanted);
      else later(q, { filter: wanted, answer });
      return;
    }
    if (!q.trade.take(now)) return later(q, { filter: normalizeMarketFilter(filter), denied: requestId as string, answer });
    run(client, requestId as string, () => {
      const why = stopped(client, p, action as string);
      const state = getServices().market?.act(playerId, raw, why === undefined);
      if (!state) return;
      client.send("marketState", state);
      if (why) say(client, why);
      if (why === undefined && state.result) hooks.refreshBag(client, playerId);
    });
  });
}

/** ทดสอบเท่านั้น: เริ่มโควตาใหม่ทุกตัวละคร */
export const resetMarketQuotas = (): void => quotas.clear();
