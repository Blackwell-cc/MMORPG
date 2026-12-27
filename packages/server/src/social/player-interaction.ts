import { randomUUID } from "node:crypto";
import { S2C, type InventorySnapshot } from "@upclass/shared";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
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
import { exchange, tradable } from "./exchange.ts";
import { createSpar, advanceSpar } from "./sparring.ts";
import { LIVE_CHAT_BLOCKS } from "./social-service.ts";

type Player = SeatView & { appearance?: string };
type Session = {
  id: string;
  players: Pair<Player>;
  kind: InteractionKind;
  end: number;
  phase: "invite" | "loading" | "trade" | "duel" | "committing";
  bags: Pair<Line[]>;
  offers: Pair<Line[]>;
  revision: number;
  confirmed: Pair<boolean>;
  spar?: ReturnType<typeof createSpar>;
};
const sides = [0, 1] as const;
const snapshot = (id: string) => inventorySnapshot(getServices(), id);
const defaults = { snapshot, exchange, tradable, blocked: LIVE_CHAT_BLOCKS.isBlocked, now: Date.now };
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
    private readonly deps = defaults,
  ) {}

  private emit(p: Player, e: InteractionEvent) {
    this.link.send(p.sessionId, INTERACTION_STATE, e);
  }
  private publish(s: Session) {
    const names: Pair<string> = [s.players[0].name, s.players[1].name];
    for (const me of sides) {
      const base = { id: s.id, kind: s.kind, end: s.end, names, me, now: this.deps.now() };
      if (s.phase === "invite") this.emit(s.players[me], { ...base, phase: "invite" });
      if (s.phase === "trade")
        this.emit(s.players[me], {
          ...base,
          phase: "trade",
          bag: s.bags[me],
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
  private valid(s: Session, seats: Player[]) {
    if (this.deps.now() >= s.end) {
      this.close(s, "หมดเวลาแล้ว");
      return false;
    }
    const [a, b] = s.players.map((p) => seats.find((x) => x.sessionId === p.sessionId && x.playerId === p.playerId));
    if (
      !a ||
      !b ||
      !usable(a) ||
      !usable(b) ||
      !near(a, b) ||
      this.deps.blocked(a.playerId, b.playerId) ||
      this.deps.blocked(b.playerId, a.playerId)
    ) {
      this.close(s, "ยุติรายการแล้ว • ผู้เล่นไม่อยู่ใกล้กันหรือไม่พร้อม");
      return false;
    }
    if (s.kind === "trade" && Math.min(a.level, b.level) < TRADE_MIN_LEVEL) {
      this.close(s, "ทั้งสองคนต้องมีเลเวล " + TRADE_MIN_LEVEL + " ขึ้นไปจึงจะแลกของได้");
      return false;
    }
    return true;
  }
  private advance(s: Session, me?: 0 | 1, move?: unknown) {
    if (!s.spar) return;
    advanceSpar(s.spar, this.deps.now(), me, move);
    const winner = s.spar.winner;
    if (winner !== null) this.close(s, winner === "draw" ? "ประลองเสมอกัน" : s.players[winner].name + " ชนะการประลอง");
    else if (me === undefined) this.publish(s);
  }
  tick() {
    const seats = [...this.link.seats()];
    for (const s of new Set(this.bySeat.values())) {
      if (s.phase === "committing" || !this.valid(s, seats)) continue;
      if (s.phase === "duel") this.advance(s);
    }
  }
  dispose() {
    clearInterval(this.timer);
    this.bySeat.clear();
    this.cooldown.clear();
  }
  private bag(inv: InventorySnapshot): Line[] {
    const totals = new Map<string, number>();
    for (const i of inv.stacks) {
      if (i.locked || i.quality || i.forgeLevel || !this.deps.tradable(i.itemTypeId)) continue;
      totals.set(i.itemTypeId, (totals.get(i.itemTypeId) ?? 0) + i.qty);
    }
    return Array.from(totals, ([itemTypeId, qty]) => ({ itemTypeId, qty }));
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
      if (m.kind === "duel" && this.link.mapId() !== TOWN_MAP_ID)
        return notice("ท้าประลองได้ในเมือง เพื่อความปลอดภัยจากมอนสเตอร์");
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
      if (this.cooldown.has(p.playerId)) return notice("กรุณารอสักครู่ก่อนส่งคำเชิญใหม่");
      this.cooldown.set(p.playerId, now + 5000);
      const next: Session = {
        id: randomUUID(),
        players: [p, other],
        kind: m.kind,
        phase: "invite",
        end: now + 20000,
        bags: [[], []],
        offers: [[], []],
        revision: 0,
        confirmed: [false, false],
      };
      this.bySeat.set(sid, next);
      this.bySeat.set(other.sessionId, next);
      this.timer ??= setInterval(() => this.tick(), 100).unref();
      this.publish(next);
      return;
    }
    if (!s || m.id !== s.id || s.phase === "committing" || !this.valid(s, seats)) return;
    const me = s.players[0].sessionId === sid ? 0 : 1;
    if (m.action === "cancel")
      return this.close(
        s,
        p.name +
          (s.phase === "duel"
            ? " ยอมแพ้ • " + s.players[1 - me]!.name + " ชนะ"
            : s.phase === "invite" && me === 1
              ? " ปฏิเสธคำเชิญ"
              : " ยกเลิกรายการแล้ว"),
      );
    if (m.action === "accept" && me === 1 && s.phase === "invite") {
      if (s.kind === "duel") {
        s.spar = createSpar(now, [s.players[0].appearance ?? "", s.players[1].appearance ?? ""]);
        s.end = s.spar.end + 5000;
        s.phase = "duel";
      } else {
        s.phase = "loading";
        const [a, b] = await Promise.all(s.players.map((x) => this.deps.snapshot(x.playerId))).catch(() => []);
        if (this.bySeat.get(sid) !== s || !this.valid(s, [...this.link.seats()])) return;
        if (!a || !b) return this.close(s, "เปิดกระเป๋าไม่ได้ กรุณาลองใหม่");
        s.bags = [this.bag(a), this.bag(b)];
        s.phase = "trade";
        s.end = now + 120000;
      }
      return this.publish(s);
    }
    if (s.phase === "duel" && m.action === "move") return this.advance(s, me, m.move);
    if (s.phase !== "trade") return;
    if (m.revision !== s.revision) return notice("รายการเปลี่ยนแล้ว กรุณาตรวจสอบอีกครั้ง");
    if (m.action === "offer" && Array.isArray(m.lines) && m.lines.length <= TRADE_LINES) {
      const lines: Line[] = [];
      for (const line of m.lines) {
        const item = s.bags[me].find((x) => x.itemTypeId === line?.itemTypeId);
        if (
          !item ||
          lines.some((x) => x.itemTypeId === item.itemTypeId) ||
          !Number.isInteger(line.qty) ||
          line.qty < 1 ||
          line.qty > Math.min(TRADE_QTY, item.qty)
        )
          return notice("จำนวนหรือชนิดไอเทมไม่ถูกต้อง");
        lines.push({ itemTypeId: item.itemTypeId, qty: line.qty });
      }
      s.offers[me] = lines;
      s.confirmed = [false, false];
      s.revision++;
      return this.publish(s);
    }
    if (m.action !== "confirm" || !s.offers.some((x) => x.length)) return;
    s.confirmed[me] = true;
    if (!s.confirmed.every(Boolean)) return this.publish(s);
    // Consume both confirmations before awaiting the single atomic exchange.
    s.phase = "committing";
    const [a, b] = s.players;
    const ok = await this.deps.exchange(a.playerId, b.playerId, ...s.offers, s.id).catch(() => false);
    this.close(s, ok ? "แลกเปลี่ยนสำเร็จ" : "ไม่ได้แลกของ • ตรวจจำนวน ของล็อก และพื้นที่กระเป๋า");
    if (ok)
      await Promise.all(
        s.players.map(async (x) => {
          const inv = await this.deps.snapshot(x.playerId);
          this.link.send(x.sessionId, S2C.inventory, inv);
        }),
      );
  }
}
