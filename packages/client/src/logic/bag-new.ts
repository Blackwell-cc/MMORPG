// (G7.178 แชมป์ ทีม A 1 ม.ค. 2027 เจ้าของสั่ง) ของชิ้นไหนในกระเป๋าเป็นของใหม่ที่ผู้เล่นยังไม่เห็น
// อุปกรณ์ (กองละ 1) นับเป็นชิ้น · ของซ้อนนับเป็นชนิด: มีอยู่แล้วจำนวนเพิ่ม แยกกอง หรือขึ้นกองใหม่ ไม่ใช่ของใหม่
// จำในเครื่อง แยกตามตัวละคร · เก็บเฉพาะของที่ยังถืออยู่ จึงไม่โตไปเรื่อย ๆ · เครื่องหรือตัวละครที่ยังไม่เคยจำ = ของที่มีอยู่ถือว่าเห็นแล้ว
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { playerStorage } from "./player-storage.ts";

export const BAG_NEW_PREFIX = "upclass.bagNew.";
/** จำได้กี่ตัวละครต่อเครื่อง · เกินแล้วลืมตัวที่ไม่ได้เล่นนานสุด */
export const BAG_NEW_CHARACTERS = 12;
/** ของที่จำต่อตัวละคร (กระเป๋า + ที่สวม) · กันเซฟผิดปกติ */
export const BAG_NEW_ENTRIES = 600;

export interface NewsItem {
  readonly stackId: string;
  readonly itemTypeId?: string | undefined;
  readonly locked?: boolean | undefined;
}
/** put = เขียนไม่ได้ก็ไม่พัง (PlayerStorage) */
export interface NewsStore {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  put(key: string, value: string): unknown;
  drop(key: string): void;
}

/** ชื่อที่จำ · เหรียญอยู่ในกระเป๋าเงิน ไม่มีช่อง */
function nameOf(item: NewsItem): string | undefined {
  const type = item.itemTypeId;
  if (!type || type === ITEM.coin) return undefined;
  const one = Object.hasOwn(ITEM_TYPES, type) && ITEM_TYPES[type]!.maxStack === 1;
  return one ? "#" + item.stackId.slice(0, 13) : type; // 13 ตัวแรกของรหัสกองพอแยกของในกระเป๋าเดียว
}

export class BagNews {
  private owner = "";
  /** ของที่ถืออยู่ → ยังไม่เห็น */
  private held = new Map<string, boolean>();
  private saved = "";

  constructor(private readonly store: NewsStore, private readonly clock: () => number = Date.now) {}

  /**
   * กระเป๋าและของที่สวมทั้งชุดจากเซิร์ฟเวอร์ · owner = รหัสตัวละคร
   * quietType = ชนิดที่ผู้เล่นเพิ่งเบิกจากคลังเอง ไม่ใช่ของใหม่
   */
  update(owner: string, bag: Iterable<NewsItem>, worn: Iterable<NewsItem>, quietType?: string): void {
    let first = false;
    if (owner !== this.owner) {
      const before = this.read(owner);
      first = before === undefined;
      this.held = before ?? new Map();
      this.owner = owner;
    }
    const next = new Map<string, boolean>();
    for (const item of bag) {
      const name = nameOf(item);
      if (name === undefined) continue;
      // ล็อกได้ต้องเคยกดชิ้นนั้นแล้ว
      const fresh = this.held.get(name) ?? !(first || item.itemTypeId === quietType);
      next.set(name, fresh && !item.locked && next.get(name) !== false);
    }
    // ของบนตัวเห็นอยู่แล้ว: ถอดกลับเข้ากระเป๋าไม่ใช่ของใหม่
    for (const item of worn) {
      const name = nameOf(item);
      if (name?.startsWith("#")) next.set(name, false);
    }
    this.held = next;
    this.write(first);
  }

  isNew(item: NewsItem): boolean {
    const name = nameOf(item);
    return name !== undefined && this.held.get(name) === true;
  }

  /** ผู้เล่นเห็นแล้ว · คืน true = มีป้ายต้องเอาออก */
  see(items: Iterable<NewsItem>): boolean {
    let changed = false;
    for (const item of items) {
      const name = nameOf(item);
      if (name === undefined || this.held.get(name) !== true) continue;
      this.held.set(name, false);
      changed = true;
    }
    if (changed) this.write(false);
    return changed;
  }

  private read(owner: string): Map<string, boolean> | undefined {
    const text = this.store.getItem(BAG_NEW_PREFIX + owner);
    if (text === null) return undefined;
    try {
      const v = JSON.parse(text) as { old?: unknown; new?: unknown };
      const list = (x: unknown) => (Array.isArray(x) ? x.filter((n): n is string => typeof n === "string") : undefined);
      const old = list(v?.old), fresh = list(v?.new);
      if (!old || !fresh) return undefined;
      return new Map([...old.map((n) => [n, false] as const), ...fresh.map((n) => [n, true] as const)]);
    } catch {
      return undefined; // อ่านไม่ออก = เริ่มจำใหม่ ไม่ขึ้น NEW ทั้งกระเป๋า
    }
  }

  private write(first: boolean): void {
    const names = [...this.held].slice(0, BAG_NEW_ENTRIES);
    const old = names.filter(([, fresh]) => !fresh).map(([n]) => n), fresh = names.filter(([, f]) => f).map(([n]) => n);
    const body = JSON.stringify([this.owner, old, fresh]);
    if (body === this.saved) return;
    this.saved = body;
    this.store.put(BAG_NEW_PREFIX + this.owner, JSON.stringify({ at: this.clock(), old, new: fresh }));
    if (first) this.forgetOldest();
  }

  private forgetOldest(): void {
    const kept: { key: string; at: number }[] = [];
    for (let i = 0; i < this.store.length; i++) {
      const key = this.store.key(i);
      if (!key?.startsWith(BAG_NEW_PREFIX) || key === BAG_NEW_PREFIX + this.owner) continue;
      let at = 0;
      try { at = Number((JSON.parse(this.store.getItem(key) ?? "") as { at?: unknown }).at) || 0; } catch { /* อ่านไม่ออก = ลืมก่อน */ }
      kept.push({ key, at });
    }
    kept.sort((a, b) => b.at - a.at);
    for (const { key } of kept.slice(BAG_NEW_CHARACTERS - 1)) this.store.drop(key);
  }
}

/** ของเครื่องนี้ · ฉากบอกกระเป๋าใหม่ (FieldScene) หน้าต่างกระเป๋าถามและบอกว่าเห็นแล้ว (bag-v88) */
export const bagNews = new BagNews(playerStorage);
