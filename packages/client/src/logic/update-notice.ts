// (G17.42 แชมป์ 27 ธ.ค. 2026) หน้าเกมรู้รุ่นของตัวเอง เทียบกับเซิร์ฟเวอร์ และจำว่าบอกผู้เล่นเรื่องรายการอัปเดตแล้ว (G17.69 บอกครั้งเดียว)
// ข้อความทั้งหมดที่แสดงมาจากเซิร์ฟเวอร์ (หน้าเก่าไม่รู้ว่ารุ่นใหม่มีอะไร) ที่นี่จึงใช้แค่ชนิดข้อมูลของ update-news.ts
import { PLAYER_SETTINGS, readJson } from "@upclass/shared/player-settings.ts";
import { playerStorage, SETTING_KEYS } from "./player-storage.ts";
import { closingDue, GRAND_NEWS, PAGE_BUILD_META, UPDATE_NEWS, readEnglish, type UpdateClosing, type UpdateNews } from "@upclass/shared/update-news.ts";
import { LANGUAGE } from "./language.ts";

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

/** (G17.77) แท็บนี้ถูกขอให้รีเฟรชเพราะอัปเดต และได้รุ่นใหม่แล้ว แต่ผู้เล่นยังไม่กดอ่าน */
export const updateUnread = (page: string = pageBuild(), store: Store | undefined = browserStore("sessionStorage")): boolean =>
  !!page && read(store, REFRESH_STORAGE) === `${page} asked`;
export function updateRead(page: string = pageBuild(), store: Store | undefined = browserStore("sessionStorage")): void {
  write(store, REFRESH_STORAGE, `${page} read`);
}

/** จำต่อเครื่อง (localStorage): รายการที่บอกในแชตแล้ว ล่าสุดท้ายสุด (ถอยรุ่นแล้วกลับมาก็ไม่บอกซ้ำ) */
export const NEWS_STORAGE = "upclass.update.news";
const TOLD_MAX = 10;

function toldNews(store: Store | undefined): string[] {
  try {
    const v = JSON.parse(read(store, NEWS_STORAGE) ?? "null") as { id?: unknown; seen?: unknown; told?: unknown } | null;
    if (Array.isArray(v?.told)) return v.told.filter((id): id is string => typeof id === "string");
    // รูปเดิมก่อน G17.69: เห็นหน้าต่าง "มีอะไรใหม่" แล้ว
    return v?.seen === true && typeof v.id === "string" ? [v.id] : [];
  } catch {
    return [];
  }
}

export const newsTold = (id: string, store: Store | undefined = browserStore("localStorage")): boolean => toldNews(store).includes(id);

/** จดว่าบอกแล้ว · false = บอกไปแล้ว หรือจำไม่ได้ (ไม่ต้องบอก ไม่งั้นขึ้นทุกครั้งที่เปิดเกม ตัวเลขบนปุ่มบอกแทน) */
export function tellNewsOnce(id: string, store: Store | undefined = browserStore("localStorage")): boolean {
  const told = toldNews(store);
  return !told.includes(id) && write(store, NEWS_STORAGE, JSON.stringify({ told: [...told, id].slice(-TOLD_MAX) }));
}

/** (G17.73) ชื่อเว็บใหม่ที่จะขึ้นป้ายใหญ่ · รูปแปลก = ไม่ขึ้น */
export const readSite = (raw: unknown): string | undefined => (typeof raw === "string" && /^[a-z0-9.-]{3,60}(:\d{1,5})?$/i.test(raw) ? raw : undefined);
/** เครื่องที่กดปิดป้ายก่อน G17.75 จดไว้แบบนี้ */
const GRAND_CLOSED = "grand:" + GRAND_NEWS;

// G17.79 · The launch supersedes the older domain banner in the same account slot.
export const BINDER_SIGN = "2027-01-02-soul-binder";
const lastSign = (store: Store) => PLAYER_SETTINGS.signSeen.clean(readJson(read(store, SETTING_KEYS.signSeen)));
export const binderDue = (store: Store = playerStorage): boolean => lastSign(store) !== BINDER_SIGN;
export function binderRelease(news: UpdateNews, jobs: readonly string[]): boolean {
  return jobs.includes("soul-binder") && (news.id === BINDER_SIGN ||
    (news.date === "2027-01-02" && /soul[ -]?binder|ผู้พันธนาวิญญาณ/i.test([news.id, news.title, ...news.items].join(" "))));
}
/** บัญชีนี้ยังไม่อ่านเรื่องชื่อเว็บใหม่ (ผู้เล่นใหม่ = อ่านครบแล้ว) และป้ายยังไม่เคยขึ้นให้บัญชีนี้ */
export function grandDue(unread: number, store: Store = playerStorage): boolean {
  const at = UPDATE_NEWS.findIndex((n) => n.id === GRAND_NEWS);
  return at >= 0 && at < unread && lastSign(store) !== GRAND_NEWS && binderDue(store) && !newsTold(GRAND_CLOSED);
}
/** (G17.75 เจ้าของสั่ง: ขึ้นครั้งเดียวต่อคน) จดกับบัญชีทันทีที่ป้ายขึ้น ไม่รอกดปิด · เขียนลงเครื่องไม่ได้ = playerStorage จำในหน้านี้ให้ */
export function grandShown(store: Store = playerStorage, id: string = GRAND_NEWS): void {
  try {
    store.setItem(SETTING_KEYS.signSeen, JSON.stringify(id));
  } catch {
    /* จำเฉพาะหน้านี้ */
  }
}

/** รายการจากเซิร์ฟเวอร์รูปถูกไหม (ข้อมูลจากเน็ต) */
export function readNews(raw: unknown, language: string = LANGUAGE): UpdateNews | undefined {
  const n = raw as Partial<UpdateNews> | null | undefined;
  if (typeof n?.id !== "string" || typeof n.title !== "string" || !Array.isArray(n.items)) return undefined;
  const items = n.items.filter((t): t is string => typeof t === "string" && t.length > 0).slice(0, 12);
  const en = language === "en" ? readEnglish(n.en, n.items.length) : undefined; // (G15.81) ข่าวของรุ่นใหม่กว่า หน้านี้ไม่มีคำแปล
  return items.length ? { id: n.id, date: typeof n.date === "string" ? n.date : "", title: en?.title ?? n.title, items: en ? [...en.items].slice(0, 12) : items } : undefined;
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
