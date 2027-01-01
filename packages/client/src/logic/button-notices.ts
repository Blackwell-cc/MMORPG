// (G15.73 แชมป์ ทีม C 1 ม.ค. 2027 เจ้าของสั่ง) ตัวเลขแจ้งเตือนบนปุ่ม: บันทึกอัปเดตที่ยังไม่อ่าน · ของที่ขายออกในตลาดและยังไม่เปิดดู · รางวัลวันนี้
// จำกับบัญชีและตัวละครผ่าน playerStorage (shared/player-settings.ts) · ไม่ตัดสินผลใดในเกม · ไม่ถามเซิร์ฟเวอร์เอง
import type { BoostState } from "@upclass/shared/boosts.ts";
import { guildMayTake, guildRoundOpen, type GuildPeriod, type GuildQuests, type GuildSnapshot } from "@upclass/shared/guild.ts";
import type { MarketHistory } from "@upclass/shared/market.ts";
import { PLAYER_SETTINGS, readJson } from "@upclass/shared/player-settings.ts";
import { UPDATE_NEWS, type UpdateNews } from "@upclass/shared/update-news.ts";
import { playerStorage, SETTING_KEYS, settingsSync, type PlayerStorage } from "./player-storage.ts";

type Store = Pick<PlayerStorage, "getItem" | "setItem">;

/**
 * กี่รายการที่ใหม่กว่ารายการที่อ่านล่าสุด · ไม่เคยมีค่า = 1 (รายการล่าสุด) ไม่ขึ้นทั้งประวัติ
 * ไม่รู้จักรหัส (ถอยไปรุ่นก่อน หรือรายการเก่าถูกเอาออก) = นับเฉพาะรายการที่วันที่ใหม่กว่ารหัสนั้น
 */
export function countUnread(readId: string | undefined, list: readonly Pick<UpdateNews, "id" | "date">[] = UPDATE_NEWS): number {
  const at = readId === undefined ? -1 : list.findIndex((n) => n.id === readId);
  if (at >= 0) return at;
  const day = /^\d{4}-\d{2}-\d{2}/.exec(readId ?? "")?.[0];
  return day ? list.filter((n) => n.date > day).length : Math.min(1, list.length);
}

/** เขียนไม่ได้ (หน้าต่างส่วนตัว ไม่มีบัญชี): playerStorage จำในหน้านี้ให้แล้ว */
function save(store: Store, key: string, value: unknown): void {
  try { store.setItem(key, JSON.stringify(value)); } catch { /* จำเฉพาะหน้านี้ */ }
}

/** บันทึกอัปเดตที่ยังไม่อ่าน (ต่อบัญชี) */
export class NewsRead {
  private count: number | undefined;
  private opened = false;
  constructor(
    private readonly store: Store = playerStorage,
    private readonly settled: () => boolean = () => settingsSync.settled,
    private readonly list: readonly Pick<UpdateNews, "id" | "date">[] = UPDATE_NEWS,
  ) {}

  /** undefined = ยังไม่รู้ (บัญชียังไม่ตอบ หรือยังไม่รู้เลเวล) */
  get unread(): number | undefined { return this.count; }

  /** รู้เลเวลตัวละครแล้ว · บัญชีที่ไม่เคยมีค่า: เพิ่งสร้าง (Lv 1) = อ่านครบ คนเดิม = เหลือรายการล่าสุด · true = เพิ่งรู้จำนวน */
  begin(level: number): boolean {
    if (this.count !== undefined || !this.settled()) return false;
    let read = PLAYER_SETTINGS.newsRead.clean(readJson(this.store.getItem(SETTING_KEYS.newsRead))) as string | undefined;
    if (read === undefined) {
      read = (level <= 1 ? this.list[0] : this.list[1])?.id;
      if (read !== undefined) save(this.store, SETTING_KEYS.newsRead, read);
    }
    this.count = countUnread(read, this.list);
    if (this.opened) this.readAll();
    return true;
  }

  /** เปิดหน้าต่างบันทึกอัปเดต = อ่านแล้วทั้งหมด · ไม่มีของค้าง = ไม่เขียน (ถอยรุ่นแล้วค่าที่ใหม่กว่าไม่ถูกทับ) */
  readAll(): void {
    this.opened = true;
    if (!this.count) return;
    this.count = 0;
    save(this.store, SETTING_KEYS.newsRead, this.list[0]!.id);
  }
}

/** ของที่ขายออกและยังไม่เปิดตลาดดู (ต่อตัวละคร) นับจากประวัติที่เซิร์ฟเวอร์ส่ง · เวลาเป็นของเซิร์ฟเวอร์ทั้งหมด */
export class SoldSeen {
  private sales: number[] | undefined;
  constructor(
    private readonly slot: () => string,
    private readonly store: Store = playerStorage,
    private readonly settled: () => boolean = () => settingsSync.settled,
  ) {}

  private get key(): string { return SETTING_KEYS.soldSeen + this.slot(); }
  private seen(): number | undefined { return PLAYER_SETTINGS.soldSeen.clean(readJson(this.store.getItem(this.key))) as number | undefined; }

  receive(history: readonly Pick<MarketHistory, "side" | "at">[]): void {
    this.sales = history.filter((h) => h.side === "sell").map((h) => h.at);
  }

  /** ตัวละครที่ไม่เคยมีค่า: เริ่มนับจากตอนนี้ ไม่ขึ้นประวัติเก่า */
  get unseen(): number {
    if (!this.sales || !this.settled()) return 0;
    const seen = this.seen();
    if (seen !== undefined) return this.sales.filter((at) => at > seen).length;
    this.view();
    return 0;
  }

  view(): void {
    if (!this.sales || !this.settled()) return;
    const newest = Math.max(0, ...this.sales), seen = this.seen();
    if (seen === undefined || newest > seen) save(this.store, this.key, newest);
  }
}

/** (G11.121) รอบเควสกิลด์ใหม่ที่หัวหน้าหรือรองหัวหน้ายังไม่ได้เลือกและยังไม่เปิดดู (ต่อตัวละคร) · เวลาเป็นของเซิร์ฟเวอร์ */
export class GuildRoundSeen {
  constructor(
    private readonly slot: () => string,
    private readonly store: Store = playerStorage,
    private readonly settled: () => boolean = () => settingsSync.settled,
  ) {}
  private get key(): string { return SETTING_KEYS.guildQuestSeen + this.slot(); }
  private seen(): number { return (PLAYER_SETTINGS.guildQuestSeen.clean(readJson(this.store.getItem(this.key))) as number | undefined) ?? 0; }

  /** 0 ถึง 2 (วันนี้ สัปดาห์นี้) · สมาชิกทั่วไปเลือกไม่ได้ จึงไม่ขึ้นเลข */
  unseen(s: Pick<GuildSnapshot, "selfId" | "members" | "quests">): number {
    if (!this.settled() || !this.picks(s)) return 0;
    const seen = this.seen();
    return ROUNDS.filter((p) => guildRoundOpen(s.quests, p) && roundStart(s.quests!, p) > seen).length;
  }
  private picks(s: Pick<GuildSnapshot, "selfId" | "members">): boolean {
    return guildMayTake(s.members.find((m) => m.playerId === s.selfId)?.role);
  }
  /** What a member looked at does not count: once made an officer, the number comes. */
  view(s: Pick<GuildSnapshot, "selfId" | "members" | "quests">): void {
    if (!this.settled() || !s.quests || !this.picks(s)) return;
    const newest = Math.max(...ROUNDS.map((p) => roundStart(s.quests!, p)));
    if (newest > this.seen()) save(this.store, this.key, newest);
  }
}
const ROUNDS = ["daily", "weekly"] as const;
const roundStart = (q: GuildQuests, p: GuildPeriod): number => Math.max(0, p === "daily" ? q.dailyEndsAt - 86_400_000 : (q.weeklyEndsAt ?? 0) - 7 * 86_400_000);

/** รางวัลที่กดรับได้ตอนนี้: รางวัลรายวัน หรือชุดบัฟเมื่อยังไม่เปิดรางวัลรายวัน */
export const rewardsReady = (state: Pick<BoostState, "claimed" | "daily">): number => Number(state.daily ? state.daily.claimDay !== null : !state.claimed);

/** รับแล้ววันนี้: ถามใหม่ครั้งเดียวหลังข้ามวัน · นาฬิกาเครื่องเร็วกว่าเซิร์ฟเวอร์ก็ไม่ถามถี่ · กระจายเวลาไม่ให้ทุกคนถามพร้อมกัน */
export const DAILY_ASK_MIN_MS = 5 * 60_000;
export const dailyAskIn = (nextResetAt: number, now = Date.now(), spread = Math.random()): number => Math.min(2 ** 31 - 1, Math.max(DAILY_ASK_MIN_MS, nextResetAt - now + 5000 + spread * 60_000));
