// (G17.42 แชมป์ 27 ธ.ค. 2026) หน้าเกมรู้รุ่นของตัวเอง เทียบกับเซิร์ฟเวอร์ และจำว่าผู้เล่นเห็นรายการอัปเดตแล้ว
// ข้อความทั้งหมดที่แสดงมาจากเซิร์ฟเวอร์ (หน้าเก่าไม่รู้ว่ารุ่นใหม่มีอะไร) ที่นี่จึงใช้แค่ชนิดข้อมูลของ update-news.ts
import { closingDue, PAGE_BUILD_META, type UpdateClosing, type UpdateNews } from "@upclass/shared/update-news.ts";

/** รุ่นของหน้าที่เปิดอยู่ จาก <meta> ที่เครื่องมือ build ประทับ · "" = ไม่รู้ (โหมดพัฒนา) */
export function pageBuild(doc: Pick<Document, "querySelector"> | undefined = typeof document === "undefined" ? undefined : document): string {
  return doc?.querySelector?.<HTMLMetaElement>(`meta[name="${PAGE_BUILD_META}"]`)?.content?.trim() ?? "";
}

type Store = Pick<Storage, "getItem" | "setItem">;

export function browserStore(kind: "localStorage" | "sessionStorage"): Store | undefined {
  try {
    return globalThis[kind] ?? undefined;
  } catch {
    return undefined;
  }
}

function write(store: Store | undefined, key: string, value: string): boolean {
  try {
    if (!store) return false;
    store.setItem(key, value);
    return store.getItem(key) === value;
  } catch {
    return false;
  }
}

function read(store: Store | undefined, key: string): string | null {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** จำต่อแท็บ (sessionStorage): แท็บนี้ถูกบอกให้รีเฟรชเพื่อรุ่นไหนแล้ว */
export const REFRESH_STORAGE = "upclass.update.refresh";

/**
 * ok = รุ่นตรงหรือไม่รู้รุ่น · stale = หน้าเก่า ให้รีเฟรชก่อนเล่น
 * still-old = แท็บนี้รีเฟรชเพื่อรุ่นนี้ไปแล้วแต่ยังไม่ตรง: บอกครั้งเดียวแล้วเล่นต่อได้ (ไม่วนรีเฟรช)
 * จำลงเครื่องไม่ได้ = นับรอบไม่ได้ จึงไม่บังการเล่น
 */
export type BuildVerdict = "ok" | "stale" | "still-old";

export function judgeBuild(page: string, server: string | undefined, store: Store | undefined = browserStore("sessionStorage")): BuildVerdict {
  if (!page || !server || page === server) return "ok";
  const before = read(store, REFRESH_STORAGE);
  if (before === `${server} told`) return "ok";
  if (before === `${server} asked`) {
    write(store, REFRESH_STORAGE, `${server} told`);
    return "still-old";
  }
  return write(store, REFRESH_STORAGE, `${server} asked`) ? "stale" : "still-old";
}

/** จำต่อเครื่อง (localStorage): รายการอัปเดตล่าสุดที่เห็นแล้ว และตัวละครที่เกิดในรุ่นนั้น */
export const NEWS_STORAGE = "upclass.update.news";

interface NewsMemory {
  id: string;
  seen: boolean;
  /** ตัวละครที่เจอตอนเลเวล 1 ในรุ่นนี้ = เพิ่งสร้าง ไม่ต้องเห็นรายการ */
  fresh: string[];
}

function newsMemory(id: string, store: Store | undefined): NewsMemory {
  try {
    const v = JSON.parse(read(store, NEWS_STORAGE) ?? "null") as Partial<NewsMemory> | null;
    if (v?.id === id) return { id, seen: v.seen === true, fresh: Array.isArray(v.fresh) ? v.fresh.filter((n) => typeof n === "string") : [] };
  } catch {
    // ค่าเสีย = เริ่มใหม่
  }
  return { id, seen: false, fresh: [] };
}

/** ต้องแสดงรายการนี้ให้ตัวละครนี้ไหม · ตัวเลเวล 1 ถูกจดว่าเพิ่งสร้าง (ตัวอื่นในเครื่องเดียวกันยังได้เห็น) */
export function newsDue(id: string, who: { name: string; level: number }, store: Store | undefined = browserStore("localStorage")): boolean {
  const m = newsMemory(id, store);
  if (m.seen || m.fresh.includes(who.name)) return false;
  if (who.level > 1) return true;
  write(store, NEWS_STORAGE, JSON.stringify({ ...m, fresh: [...m.fresh, who.name].slice(-20) }));
  return false;
}

/** false = จำไม่ได้ (ไม่ต้องแสดง ไม่งั้นขึ้นทุกครั้งที่เปิดเกม) */
export function markNewsSeen(id: string, store: Store | undefined = browserStore("localStorage")): boolean {
  return write(store, NEWS_STORAGE, JSON.stringify({ ...newsMemory(id, store), seen: true }));
}

/** รายการจากเซิร์ฟเวอร์รูปถูกไหม (ข้อมูลจากเน็ต) */
export function readNews(raw: unknown): UpdateNews | undefined {
  const n = raw as Partial<UpdateNews> | null | undefined;
  if (typeof n?.id !== "string" || typeof n.title !== "string" || !Array.isArray(n.items)) return undefined;
  const items = n.items.filter((t): t is string => typeof t === "string" && t.length > 0).slice(0, 12);
  return items.length ? { id: n.id, date: typeof n.date === "string" ? n.date : "", title: n.title, items } : undefined;
}

export function readClosing(raw: unknown): UpdateClosing | undefined {
  const c = raw as Partial<UpdateClosing> | null | undefined;
  return typeof c?.id === "string" && typeof c.leftMs === "number" && Number.isFinite(c.leftMs) ? { id: c.id, leftMs: Math.max(0, c.leftMs) } : undefined;
}

/** เลยเวลาปิดแล้วเซิร์ฟเวอร์ไม่บอกอะไรอีก (เช่นถอยไปรุ่นที่ไม่มีประกาศ): เอาป้ายออกเอง */
const CLOSED_HIDE_MS = 180_000;

/** นับถอยหลังของประกาศปิดอัปเดต · อยู่ข้ามแมพ (ทุกห้องบอกประกาศเดิมซ้ำ) จึงไม่บอกแชตซ้ำ */
export class ClosingClock {
  private current: { id: string; until: number; said?: number } | undefined;

  constructor(private readonly now: () => number = () => performance.now()) {}

  set(closing: UpdateClosing | undefined): void {
    if (!closing) this.current = undefined;
    else this.current = { id: closing.id, until: this.now() + closing.leftMs, ...(this.current?.id === closing.id ? { said: this.current.said } : {}) };
  }

  /** text = ป้ายมุมจอ (ไม่มี = ซ่อน) · say = นาทีที่ต้องบอกในแชตตอนนี้ */
  tick(): { text?: string; say?: number } {
    const c = this.current;
    if (!c) return {};
    const left = c.until - this.now();
    if (left < -CLOSED_HIDE_MS) {
      this.current = undefined;
      return {};
    }
    const say = closingDue(c.said, left);
    if (say !== undefined) c.said = say;
    const s = Math.ceil(Math.max(0, left) / 1000);
    return { text: s > 0 ? `ปิดอัปเดตใน ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "กำลังปิดอัปเดต…", ...(say !== undefined ? { say } : {}) };
  }
}

/** หน้าต่างรายการขึ้นเมื่อว่างต่อเนื่องเท่านี้ (ไม่แวบขึ้นระหว่างมอนตัวต่อตัว) */
export const NEWS_CALM_MS = 3000;
