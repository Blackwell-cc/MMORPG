import { randomUUID } from "node:crypto";
import { S2C, type InventorySnapshot } from "@upclass/shared";
import {
  INTERACTION_STATE,
  TRADE_MIN_LEVEL,
  TRADE_LINES,
  TRADE_QTY,
  type Pair,
  type Line,
  type InteractionEvent,
  type InteractionKind,
} from "@upclass/shared/player-interaction.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { PartyRoomLink, SeatView } from "../party/party-service.ts";
import { getServices } from "../services.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { exchange, tradable, tradeGear, validCoins } from "./exchange.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { createSpar, advanceSpar, finishSpar, DuelSeat } from "./sparring.ts";
import { LIVE_CHAT_BLOCKS } from "./social-service.ts";
import { logRoomError } from "../rooms/room-safety.ts";

type Player = SeatView & { appearance?: string };
type Session = {
  id: string;
  players: Pair<Player>;
  kind: InteractionKind;
  end: number;
  phase: "invite" | "loading" | "trade" | "duel" | "committing";
  bags: Pair<Line[]>;
  wallets: Pair<number>;
  coins: Pair<number>;
  offers: Pair<Line[]>;
  revision: number;
  confirmed: Pair<boolean>;
  duel?: Pair<DuelSeat>;
  spar?: ReturnType<typeof createSpar>;
};
const sides = [0, 1] as const;
const stepFailed = (err: unknown) => logRoomError("interaction.tick", err);
const snapshot = (id: string) => inventorySnapshot(getServices(), id);
/** (G11.55) ผู้รับปฏิเสธหรือไม่ตอบ: คนเดิมชวนคนเดิมซ้ำได้หลังเท่านี้ */
export const ASK_AGAIN_MS = 30_000;
const GONE = "ยุติรายการแล้ว • ผู้เล่นไม่อยู่ใกล้กันหรือไม่พร้อม";
const FIGHTING = "เพิ่งสู้กับมอนสเตอร์ • รอ 5 วินาทีแล้วลองใหม่";
interface Deps {
  snapshot: typeof snapshot;
  exchange: typeof exchange;
  tradable: typeof tradable;
  blocked(viewerId: string, targetId: string): boolean;
  now(): number;
  /** (G11.57) เพิ่งตีหรือโดนมอนตี (ห้องทุ่งบอก) · ไม่ส่ง = ไม่มีมอนในห้อง */
  fighting?(playerId: string): boolean;
}
export const interactionDefaults: Deps = { snapshot, exchange, tradable, blocked: LIVE_CHAT_BLOCKS.isBlocked, now: Date.now };
const pairKey = (from: Player, to: Player) => from.playerId + "\n" + to.playerId;
function usable(p: Player) {
  return !!p.playerId && !p.disconnected && !p.downAt && p.hp > 0;
}
function near(a: Player, b: Player) {
  return Math.hypot(a.x - b.x, a.y - b.y) <= 300;
}

/** Each room owns its own sessions. No polling or timers when nobody is interacting. */
export class PlayerInteractions {
  private readonly bySeat = new Map<string, Session>();
  private readonly cooldown = new Map<string, number>();
  private timer?: ReturnType<typeof setInterval>;
  constructor(
    private readonly link: PartyRoomLink,
    private readonly deps: Deps = interactionDefaults,
  ) {}

  duelOf(sid: string) {
    const s=this.bySeat.get(sid);
    return s?.duel?.[s.players[0].sessionId===sid?0:1];
  }
  busyWith(sid: string): InteractionKind | undefined {
    const s = this.bySeat.get(sid);
    return s && s.phase !== "invite" ? s.kind : undefined;
  }
  private emit(p: Player, e: InteractionEvent) {
    this.link.send(p.sessionId, INTERACTION_STATE, e);
  }
  private publish(s: Session) {
    const names: Pair<string> = [s.players[0].name, s.players[1].name];
    for (const me of sides) {
      const base = { id: s.id, kind: s.kind, end: s.end, names, me, now: this.deps.now() };
      const levels: Pair<number> = [s.players[0].level, s.players[1].level];
      const [a, b] = s.players.map((p) => p.avatar);
      const avatars = a && b ? { avatars: [a, b] as Pair<string> } : {};
      if (s.phase === "invite") this.emit(s.players[me], { ...base, phase: "invite", levels, ...avatars });
      if (s.phase === "trade")
        this.emit(s.players[me], {
          ...base,
          phase: "trade",
          bag: s.bags[me],
          looks: [s.players[0].appearance ?? "", s.players[1].appearance ?? ""],
          wallet: s.wallets[me], coins: s.coins, levels, ...avatars,
          offers: s.offers,
          revision: s.revision,
          confirmed: s.confirmed,
        });
      if (s.phase === "duel" && s.spar) this.emit(s.players[me], { ...base, phase: "duel", spar: s.spar });
    }
  }
  private close(s: Session, text: string) {
    for (const p of s.players) {
      if (this.bySeat.get(p.sessionId) !== s) continue;
      this.bySeat.delete(p.sessionId);
      this.emit(p, { phase: "end", id: s.id, text });
    }
    if (!this.bySeat.size) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }
  private askLater(s: Session) {
    this.cooldown.set(pairKey(...s.players), this.deps.now() + ASK_AGAIN_MS);
  }
  /** (G11.99) จบประลองโดยยังไม่ได้ตัดสินด้วยเลือด: ประกาศผลเหมือนกันทุกแบบ */
  private concede(s: Session, loser: 0 | 1, by: "surrender" | "left") {
    finishSpar(s.spar!, loser === 0 ? 1 : 0, by, this.deps.now());
    this.advance(s);
  }
  private valid(s: Session, seats: Player[]) {
    // ช่วงประกาศผล: ผลออกแล้ว อีกฝ่ายจะหลุดหรือออกไปก็ปล่อยให้ประกาศจนครบเวลา
    if (s.spar?.done !== undefined) return true;
    if (this.deps.now() >= s.end) {
      if (s.phase === "invite") this.askLater(s);
      this.close(s, "หมดเวลาแล้ว");
      return false;
    }
    const [a, b] = s.players.map((p) => seats.find((x) => x.sessionId === p.sessionId && x.playerId === p.playerId));
    if (
      !a ||
      !b ||
      !usable(a) ||
      !usable(b)
    ) {
      const ready = [a, b].map((p) => !!p && usable(p));
      if (s.phase === "duel" && ready[0] !== ready[1]) {
        this.concede(s, ready[0] ? 1 : 0, "left");
        return false;
      }
      this.close(s, GONE);
      return false;
    }
    if (
      (!s.duel && !near(a, b)) ||
      this.deps.blocked(a.playerId, b.playerId) ||
      this.deps.blocked(b.playerId, a.playerId)
    ) {
      this.close(s, GONE);
      return false;
    }
    s.players = [a,b];
    if (s.kind === "trade" && Math.min(a.level, b.level) < TRADE_MIN_LEVEL) {
      this.close(s, "ทั้งสองคนต้องมีเลเวล " + TRADE_MIN_LEVEL + " ขึ้นไปจึงจะแลกของได้");
      return false;
    }
    return true;
  }
  private advance(s: Session) {
    if (!s.spar) return;
    const now = this.deps.now();
    advanceSpar(s.spar, now);
    const { winner, done, by } = s.spar;
    if (winner === null || done === undefined) return this.publish(s);
    // ได้ผลแล้ว: ล้างผลควบคุม เดินในวงได้ แต่ตีและเสียเลือดไม่ได้ (DuelSeat.ready)
    for (const seat of s.duel ?? []) seat.stunUntil = seat.rootUntil = seat.slowUntil = seat.soulSlowUntil = 0;
    if (now < done + SPAR.result) return this.publish(s);
    if (winner === "draw") return this.close(s, "ประลองเสมอกัน");
    const name = s.players[winner].name, loser = s.players[winner === 0 ? 1 : 0].name;
    this.close(s, by === "surrender" ? loser + " ยอมแพ้ • " + name + " ชนะ" : by === "left" ? loser + " ออกจากการประลอง • " + name + " ชนะ" : name + " ชนะการประลอง");
  }
  tick(failed?: (err: unknown) => void) {
    const seats = [...this.link.seats()];
    for (const s of new Set(this.bySeat.values())) {
      try {
        if (s.phase === "committing" || !this.valid(s, seats)) continue;
        if (s.phase === "duel") this.advance(s);
      } catch (err) {
        // (G17.44) รายการเดียวพังต้องไม่หยุดเซิร์ฟเวอร์หรือรายการอื่น · เทสต์เรียก tick() ตรงยังเห็นข้อผิดพลาด
        if (!failed) throw err;
        failed(err);
      }
    }
  }
  dispose() {
    clearInterval(this.timer);
    this.bySeat.clear();
    this.cooldown.clear();
  }
  private bag(inv: InventorySnapshot): Line[] {
    const gear: Line[] = [];
    const totals = new Map<string, number>();
    for (const i of inv.stacks) {
      if (i.locked || !this.deps.tradable(i.itemTypeId)) continue;
      if (tradeGear(i.itemTypeId)) {
        if (i.qty === 1) gear.push({ ...i });
        continue;
      }
      if (i.quality || i.forgeLevel) continue;
      totals.set(i.itemTypeId, (totals.get(i.itemTypeId) ?? 0) + i.qty);
    }
    return gear.concat(Array.from(totals, ([itemTypeId, qty]) => ({ itemTypeId, qty })));
  }
  async handle(sid: string, raw: unknown) {
    if (!raw || typeof raw !== "object") return;
    const m = raw as Record<string, unknown>;
    const seats: Player[] = [...this.link.seats()];
    const p = seats.find((x) => x.sessionId === sid);
    if (!p || !usable(p)) return;
    const s = this.bySeat.get(sid);
    const now = this.deps.now();
    const notice = (text: string) => this.emit(p, { phase: "notice", text, id: s?.id ?? "" });
    if (m.action === "invite" && !s && (m.kind === "trade" || m.kind === "duel")) {
      const other = seats.find((x) => x.playerId === m.targetId);
      if (
        !other ||
        p.playerId === other.playerId ||
        !usable(other) ||
        this.bySeat.has(other.sessionId) ||
        this.deps.blocked(p.playerId, other.playerId) ||
        this.deps.blocked(other.playerId, p.playerId)
      )
        return notice("ผู้เล่นไม่พร้อมในขณะนี้");
      if (m.kind === "trade" && Math.min(p.level, other.level) < TRADE_MIN_LEVEL)
        return notice("ทั้งสองคนต้องมีเลเวล " + TRADE_MIN_LEVEL + " ขึ้นไปจึงจะแลกของได้");
      if (!near(p, other)) return notice("เดินเข้าใกล้ผู้เล่นอีกนิด");
      for (const [id, until] of this.cooldown) if (until <= now) this.cooldown.delete(id);
      if (m.kind === "duel" && (this.deps.fighting?.(p.playerId) || this.deps.fighting?.(other.playerId))) return notice(FIGHTING);
      if (this.cooldown.has(p.playerId) || this.cooldown.has(pairKey(p, other))) return notice("กรุณารอสักครู่ก่อนส่งคำเชิญใหม่");
      this.cooldown.set(p.playerId, now + 5000);
      const next: Session = {
        id: randomUUID(),
        players: [p, other],
        kind: m.kind,
        phase: "invite",
        end: now + 20000,
        bags: [[], []],
        wallets: [0, 0], coins: [0, 0],
        offers: [[], []],
        revision: 0,
        confirmed: [false, false],
      };
      this.bySeat.set(sid, next);
      this.bySeat.set(other.sessionId, next);
      this.timer ??= setInterval(() => {
        try {
          this.tick(stepFailed);
        } catch (err) {
          stepFailed(err);
        }
      }, 100).unref();
      this.publish(next);
      return;
    }
    if (!s || m.id !== s.id || s.phase === "committing" || !this.valid(s, seats)) return;
    const me = s.players[0].sessionId === sid ? 0 : 1;
    if (m.action === "cancel") {
      if (s.phase === "duel") {
        if (s.spar?.done === undefined) this.concede(s, me, "surrender");
        return;
      }
      if (s.phase === "invite" && me === 1) this.askLater(s);
      return this.close(
        s,
        p.name +
          (s.phase === "invite" && me === 1 ? " ปฏิเสธคำเชิญ" : " ยกเลิกรายการแล้ว"),
      );
    }
    if (m.action === "accept" && me === 1 && s.phase === "invite") {
      if (s.kind === "duel") {
        if (s.players.some((x) => this.deps.fighting?.(x.playerId))) return notice(FIGHTING);
        s.spar = createSpar(now, ...s.players);
        s.duel = [new DuelSeat(s.spar,0), new DuelSeat(s.spar,1)];
        s.end = s.spar.end + 5000;
        s.phase = "duel";
      } else {
        s.phase = "loading";
        const [a, b] = await Promise.all(s.players.map((x) => this.deps.snapshot(x.playerId))).catch(() => []);
        if (this.bySeat.get(sid) !== s || !this.valid(s, [...this.link.seats()])) return;
        if (!a || !b) return this.close(s, "เปิดกระเป๋าไม่ได้ กรุณาลองใหม่");
        const wallet = (inv: InventorySnapshot) => inv.stacks.find(i => i.itemTypeId === ITEM.coin)?.qty ?? 0;
        s.wallets = [wallet(a), wallet(b)];
        s.bags = [this.bag(a), this.bag(b)];
        s.phase = "trade";
        s.end = now + 120000;
      }
      return this.publish(s);
    }
    if (s.phase !== "trade") return;
    if (m.revision !== s.revision) return notice("รายการเปลี่ยนแล้ว กรุณาตรวจสอบอีกครั้ง");
    if (m.action === "offer" && Array.isArray(m.lines) && m.lines.length <= TRADE_LINES) {
      const coins = m.coins === undefined ? 0 : m.coins;
      if (!validCoins(coins) || coins > s.wallets[me]) return notice("จำนวนเงินไม่ถูกต้อง");
      const lines: Line[] = [];
      for (const line of m.lines) {
        const item = s.bags[me].find((x) => x.itemTypeId === line?.itemTypeId && x.stackId === line?.stackId);
        if (
          !item ||
          lines.some((x) => x.itemTypeId === item.itemTypeId && x.stackId === item.stackId) ||
          !Number.isInteger(line.qty) ||
          line.qty < 1 ||
          line.qty > Math.min(TRADE_QTY, item.qty)
        )
          return notice("จำนวนหรือชนิดไอเทมไม่ถูกต้อง");
        lines.push({ ...item, qty: line.qty });
      }
      s.coins[me] = coins;
      s.offers[me] = lines;
      s.confirmed = [false, false];
      s.revision++;
      return this.publish(s);
    }
    if (m.action !== "confirm" || (!s.offers.some((x) => x.length) && !s.coins.some(Boolean))) return;
    // Older clients do not show coins or gear details. Never allow blind approval.
    if (m.tradeVersion !== 2 && (s.coins.some(Boolean) || s.offers.some(o => o.some(l => l.stackId))))
      return notice("กรุณารีเฟรชเกมก่อนแลกเงินหรืออุปกรณ์");
    s.confirmed[me] = true;
    if (!s.confirmed.every(Boolean)) return this.publish(s);
    // Consume both confirmations before awaiting the single atomic exchange.
    s.phase = "committing";
    const [a, b] = s.players;
    const ok = await this.deps.exchange(a.playerId, b.playerId, ...s.offers, s.id, s.coins).catch(() => false);
    this.close(s, ok ? "แลกเปลี่ยนสำเร็จ" : "ไม่ได้แลก • ตรวจเงิน ของล็อก ค่าตีบวก พื้นที่กระเป๋า และน้ำหนักที่ถือได้");
    if (ok)
      await Promise.all(
        s.players.map(async (x) => {
          const inv = await this.deps.snapshot(x.playerId);
          this.link.send(x.sessionId, S2C.inventory, inv);
        }),
      );
  }
}
