import type { DatabaseSync } from "node:sqlite";
import { BOOST_KINDS, BOOST_MS, BOOST_DURATION, boostOf, type BoostKind, type BoostState, type BoostTimes } from "@upclass/shared/boosts.ts";
import { GIFT_CHEST_ITEMS, isGiftChest } from "@upclass/shared/data/gift-chest.ts";
import { isRequestId } from "../shop/shop-service.ts";
import type { DailyRewardLedger } from "./daily-reward-ledger.ts";

type Session = { sid: string; ends: BoostTimes; claimed: boolean; dirty: boolean };
export class GiftFull extends Error {}

/** Deadlines live only inside the active room session. Persist durations, never wall-clock deadlines. */
export class BoostLedger {
  private online = new Map<string, Session>();
  private checkpoint?: NodeJS.Timeout;
  constructor(
    private db: DatabaseSync,
    private atomic: <T>(fn: () => T) => T,
    private grant: (id: string) => void,
    private now = Date.now,
    private daily?: DailyRewardLedger,
  ) {}

  join(id: string, sid: string): BoostState {
    if (!this.checkpoint) {
      this.db.exec(`CREATE TABLE IF NOT EXISTS player_boosts(
        player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE,
        remaining TEXT NOT NULL, claimed INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS boost_receipts(
        player_id TEXT REFERENCES players(player_id) ON DELETE CASCADE,
        request_id TEXT NOT NULL, PRIMARY KEY(player_id,request_id));`);
      this.checkpoint = setInterval(() => {
        try {
          this.flush();
        } catch (err) {
          console.error("boost checkpoint", err);
        }
      }, 30000);
      this.checkpoint.unref();
    }
    const prev = this.online.get(id);
    if (prev) {
      prev.sid = sid;
      return this.view(id, prev);
    }
    const row = this.db.prepare("SELECT remaining,claimed FROM player_boosts WHERE player_id=?").get(id);
    const times: BoostTimes = JSON.parse(String(row?.remaining ?? "{}"));
    const now = this.now(),
      ends: BoostTimes = {};
    for (const k of BOOST_KINDS) if ((times[k] ?? 0) > 0) ends[k] = now + times[k]!;
    const s = { sid, ends, claimed: !!row?.claimed, dirty: !!Object.keys(ends).length };
    this.online.set(id, s);
    return this.view(id, s);
  }
  active(id: string, key: BoostKind) {
    return (this.online.get(id)?.ends[key] ?? 0) > this.now();
  }
  private snapshot(s: Session): BoostState {
    const remaining: BoostTimes = {},
      now = this.now();
    for (const k of BOOST_KINDS) if ((s.ends[k] ?? 0) > now) remaining[k] = s.ends[k]! - now;
    return { remaining, claimed: s.claimed };
  }
  private view(id: string, s: Session): BoostState {
    return { ...this.snapshot(s), ...(this.daily ? { daily: this.daily.state(id) } : {}) };
  }
  private save(id: string, s: Session) {
    const { remaining, claimed } = this.snapshot(s);
    this.db
      .prepare(
        `INSERT INTO player_boosts VALUES(?,?,?) ON CONFLICT(player_id)
    DO UPDATE SET remaining=excluded.remaining,claimed=excluded.claimed`,
      )
      .run(id, JSON.stringify(remaining), Number(claimed));
    s.dirty = !!Object.keys(remaining).length;
  }
  private flush() {
    const running = [...this.online].filter(([, s]) => s.dirty);
    if (running.length)
      this.atomic(() => {
        for (const [id, s] of running) this.save(id, s);
      });
  }
  pause(id: string, sid: string) {
    const s = this.online.get(id);
    if (!s || s.sid !== sid) return;
    this.online.delete(id);
    if (s.dirty) this.atomic(() => this.save(id, s));
  }
  close() {
    clearInterval(this.checkpoint);
    this.flush();
    this.online.clear();
  }
  act(id: string, sid: string, raw: unknown): BoostState | undefined {
    const s = this.online.get(id);
    if (!s || s.sid !== sid || !raw || typeof raw !== "object") return;
    const { action, stackId, requestId } = raw as Record<string, unknown>;
    if (action === "dailyStatus") return this.view(id, s);
    if (action === "dailyClaim") {
      if (!this.daily) return this.view(id, s);
      const result = this.daily.claim(id);
      const notice = result.status === "claimed"
        ? "รับรางวัลล็อกอินวันที่ " + result.state.claimed + " แล้ว · เปิดกระเป๋าเพื่อดูของ"
        : result.status === "bag-full" ? "กระเป๋าเต็ม · เคลียร์พื้นที่แล้วกดรับอีกครั้ง" : "บัญชีนี้รับรางวัลวันนี้แล้ว";
      return { ...this.snapshot(s), daily: result.state, notice };
    }
    const next = { ...s, ends: { ...s.ends } };
    let notice: string | undefined;
    try {
      notice = this.atomic(() => {
        if (action === "claim" && !s.claimed) {
          this.grant(id);
          next.claimed = true;
          this.save(id, next);
          return "รับไอเทมบัฟ 4 ชิ้นแล้ว · เปิดกระเป๋าเพื่อเลือกใช้";
        }
        if (action !== "use" || typeof stackId !== "string" || stackId.length > 128 || !isRequestId(requestId)) return;
        const row = this.db
          .prepare("SELECT item_type_id,qty FROM item_stacks WHERE player_id=? AND stack_id=? AND locked=0 AND qty>0")
          .get(id, stackId);
        // (G7.204) หีบของขวัญ: หักหีบแล้วให้ของในหีบในรายการเดียวกัน กระเป๋าไม่มีที่ = ไม่หักอะไรเลย
        const chest = isGiftChest(String(row?.item_type_id));
        const item = boostOf(String(row?.item_type_id));
        if (!row || (!item && !chest)) return "ไม่พบไอเทมหรือไอเทมถูกล็อก";
        if (!this.db.prepare("INSERT OR IGNORE INTO boost_receipts VALUES(?,?)").run(id, requestId).changes) return;
        this.db
          .prepare(
            row.qty === 1 ? "DELETE FROM item_stacks WHERE stack_id=?" : "UPDATE item_stacks SET qty=qty-1 WHERE stack_id=?",
          )
          .run(stackId);
        if (!item) {
          this.grant(id);
          return `เปิดหีบของขวัญแล้ว · ได้การ์ดติดตัว ${GIFT_CHEST_ITEMS.length} ใบ ดูได้ในกระเป๋า`;
        }
        next.ends[item.kind] = Math.max(this.now(), s.ends[item.kind] ?? 0) + BOOST_MS;
        this.save(id, next);
        return item.name + " · " + item.effect + " (+" + BOOST_DURATION + ")";
      });
      this.online.set(id, next);
    } catch (err) {
      if (!(err instanceof GiftFull)) throw err;
      notice = action === "use" ? "กระเป๋าเต็ม · เคลียร์ให้ว่าง 4 ช่องแล้วเปิดหีบอีกครั้ง" : "กระเป๋าเต็ม · เคลียร์พื้นที่แล้วกดรับอีกครั้ง";
    }
    return { ...this.view(id, this.online.get(id)!), ...(notice ? { notice } : {}) };
  }
}
