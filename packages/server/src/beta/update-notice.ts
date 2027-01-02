// (G17.42 แชมป์ 27 ธ.ค. 2026 · เจ้าของสั่ง รอบ 9) ประกาศอัปเดตถึงผู้เล่นทุกห้อง
// 1) ตอนเข้าห้องและต่อใหม่: บอกรุ่นของหน้าเกมที่จะได้เมื่อรีเฟรช + รายการอัปเดตล่าสุด (S2C.updateNotice)
//    หน้าเกมเทียบกับรุ่นของตัวเอง ไม่ตรง = ขึ้นแผงให้รีเฟรช · หน้ารุ่นก่อนงานนี้ไม่มีตัวรับ = บอกเป็นบรรทัดแชต
// 2) ประกาศล่วงหน้าก่อนปิดอัปเดต: อ่านไฟล์ update-notice.json ข้างไฟล์เซฟทุก 5 วินาที (เขียนด้วย beta-update announce)
//    ลบไฟล์ = ยกเลิก · ไม่มีไฟล์ ไฟล์เสีย หรือเลยเวลา = เงียบ · ไม่มีช่องทางเน็ตหรือคำสั่งแอดมินผ่านเว็บ
// ทำงานในตัวห่อห้องของโหมดจริง (instrument.ts) จึงครบทุกห้องโดยไม่แก้ไฟล์ห้อง · โหมดพัฒนาไม่มี
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Client, Room } from "colyseus";
import { S2C, type ChatEvent } from "@upclass/shared";
import { closingDue, closingText, newsProblems, OLD_PAGE_TEXT, PAGE_BUILD_META, readEnglish, UPDATE_NEWS, withEnglish, type UpdateClosing, type UpdateNews, type UpdateNoticeEvent } from "@upclass/shared/update-news.ts";
import { betaLog } from "./log.ts";
import { movedSite } from "./moved-site.ts";

/** ชื่อไฟล์ข้างไฟล์เซฟ (ชื่อเดียวกับ tools/update-notice.mjs) */
export const NOTICE_FILE = "update-notice.json";
export const NOTICE_POLL_MS = 5000;
const FILE_MAX = 4096;
/** ไกลสุดที่ประกาศได้ (ไฟล์ที่เวลาแปลกไปมาก = เสีย) */
const MAX_AHEAD_MS = 60 * 60_000;
/** เลยเวลาแล้วยังไม่ปิด: ขึ้น "กำลังปิดอัปเดต" ต่ออีกเท่านี้แล้วเงียบ (เช่น เลื่อนเพราะยังมีผู้เล่น) */
const GRACE_MS = 60_000;

interface Planned {
  id: string;
  closesAt: number;
  /** (G17.55) รายการของรุ่นที่กำลังจะเปิด: บอกในแชตพร้อมประกาศ */
  next?: UpdateNews;
}

/** (G17.55) รายการในไฟล์ใช้กติกาเดียวกับ UPDATE_NEWS (ไทย สั้น ไม่มีลิงก์หรือรหัส) · ผิดข้อเดียว = ประกาศแค่เวลา */
function readNext(raw: unknown): UpdateNews | undefined {
  const n = raw as Partial<UpdateNews> | null | undefined;
  if (!n || typeof n !== "object" || typeof n.id !== "string" || typeof n.date !== "string" || typeof n.title !== "string") return undefined;
  if (!Array.isArray(n.items) || !n.items.every((i): i is string => typeof i === "string")) return undefined;
  const next: UpdateNews = { id: n.id, date: n.date, title: n.title, items: n.items };
  const en = readEnglish((raw as { en?: unknown }).en, next.items.length); // (G15.81) ผิดรูป = ไม่มีคำอังกฤษ ข้อความไทยยังบอก
  return newsProblems([next]).length === 0 ? { ...next, ...(en ? { en } : {}) } : undefined;
}

/** ไฟล์ประกาศ → ประกาศ · ผิดรูปหรือเลยเวลา = undefined */
export function parseNotice(text: string, now: number): Planned | undefined {
  if (text.length > FILE_MAX) return undefined;
  let raw: { id?: unknown; closesAt?: unknown; next?: unknown } | null;
  try {
    raw = JSON.parse(text) as typeof raw;
  } catch {
    return undefined;
  }
  const id = raw?.id;
  const at = raw?.closesAt;
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(id)) return undefined;
  if (typeof at !== "number" || !Number.isFinite(at) || at > now + MAX_AHEAD_MS || at < now - GRACE_MS) return undefined;
  const next = readNext(raw?.next);
  return { id, closesAt: at, ...(next ? { next } : {}) };
}

/** รุ่นของหน้าเกมในโฟลเดอร์ที่เสิร์ฟ (tools/beta-client-build.mjs stampPages) · ไม่มี = ไม่รู้ */
export function readPageBuild(clientDist: string): string | undefined {
  try {
    const html = readFileSync(join(clientDist, "index.html"), "utf8");
    return new RegExp(`<meta name="${PAGE_BUILD_META}" content="([0-9A-Za-z._-]{1,64})">`).exec(html)?.[1];
  } catch {
    return undefined;
  }
}

interface Page {
  /** หน้าเกมบอก pageBuild ตอนเข้าห้อง = มีตัวรับ S2C.updateNotice */
  knows: boolean;
  /** หน้ารุ่นเก่า: นาทีที่บอกในแชตแล้วของประกาศ closingId */
  said?: number;
  closingId?: string;
  reader?: string;
  /** (G17.55) ประกาศที่บอกรายละเอียดในแชตแล้ว */
  toldNext?: string;
}

export interface UpdateNoticeOptions {
  version: string;
  build?: string;
  news?: UpdateNews;
  /** ที่อยู่ไฟล์ประกาศ · ไม่ส่ง = ไม่มีประกาศล่วงหน้า */
  file?: string;
  now?: () => number;
}

export class UpdateNotice {
  private readonly rooms = new Map<Room, Map<string, Page>>();
  /** ตัวละครที่หน้ารุ่นเก่าถูกบอกให้รีเฟรชแล้ว (ย้ายแมพ = เข้าห้องใหม่ ไม่บอกซ้ำทุกแมพ) */
  private readonly told = new Set<string>();
  /** (G17.55) ประกาศ|ตัวละคร ที่ได้รายละเอียดแล้ว */
  private readonly nextTold = new Set<string>();
  private planned: Planned | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;
  private lines = 0;
  private readonly now: () => number;

  constructor(private readonly opts: UpdateNoticeOptions) {
    this.now = opts.now ?? Date.now;
  }

  closing(): UpdateClosing | undefined {
    if (!this.planned) return undefined;
    const left = this.planned.closesAt - this.now();
    return left < -GRACE_MS ? undefined : { id: this.planned.id, leftMs: Math.max(0, Math.round(left)) };
  }

  /** ให้ GET /beta (หน้าเข้าสู่ระบบและหน้าเลือกตัวละครไม่มีห้อง ถามทางนี้) */
  info(): Omit<UpdateNoticeEvent, "version"> {
    const { build, news } = this.opts;
    const closing = this.closing();
    return { ...(build ? { build } : {}), ...(build && news ? { news } : {}), ...(closing ? { closing } : {}) };
  }

  joined(room: Room, client: Client, options: unknown, name: string | undefined): void {
    const page: Page = { knows: typeof (options as { pageBuild?: unknown } | null | undefined)?.pageBuild === "string" };
    let pages = this.rooms.get(room);
    if (!pages) this.rooms.set(room, (pages = new Map()));
    pages.set(client.sessionId, page);
    // (G17.55) บอกครั้งเดียวต่อตัวละคร ย้ายแมพไม่บอกซ้ำ
    const reader = name ?? client.sessionId;
    if (this.planned && this.nextTold.has(`${this.planned.id}|${reader}`)) page.toldNext = this.planned.id;
    page.reader = reader;
    this.sayNext(client, page);
    if (page.knows) return this.send(client, true);
    // ไม่รู้รุ่นของหน้าเกมที่เสิร์ฟ (ไม่ได้ประทับ) = ไม่รู้ว่าหน้านี้เก่าไหม ไม่บอก
    const who = name ?? client.sessionId;
    if (this.opts.build && !this.told.has(who)) {
      this.told.add(who);
      this.chat(client, OLD_PAGE_TEXT);
    }
    this.sayClosing(client, page);
  }

  back(room: Room, client: Client): void {
    const page = this.rooms.get(room)?.get(client.sessionId);
    if (page?.knows) this.send(client, true);
  }

  left(room: Room, client: { sessionId: string }): void {
    const pages = this.rooms.get(room);
    pages?.delete(client.sessionId);
    if (pages?.size === 0) this.rooms.delete(room);
  }

  disposed(room: Room): void {
    this.rooms.delete(room);
  }

  /** อ่านไฟล์ประกาศหนึ่งรอบ · เปลี่ยน = บอกทุกคน · อ่านไม่ได้ชั่วคราว (ไฟล์ถูกจับอยู่) = ใช้ของเดิม */
  async check(): Promise<void> {
    if (!this.opts.file) return;
    let next: Planned | undefined;
    try {
      next = parseNotice(await readFile(this.opts.file, "utf8"), this.now());
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      next = code === "ENOENT" || code === "EISDIR" ? undefined : this.planned && this.closing() ? this.planned : undefined;
    }
    const before = this.planned;
    this.planned = next;
    const changed = before?.id !== next?.id || before?.closesAt !== next?.closesAt;
    if (changed) betaLog("update-notice", next ? { id: next.id, inSec: Math.round((next.closesAt - this.now()) / 1000) } : { cancelled: true });
    for (const [room, pages] of this.rooms) {
      for (const [sessionId, page] of pages) {
        const client = room.clients.getById(sessionId);
        if (!client) continue;
        this.sayNext(client, page);
        if (!page.knows) this.sayClosing(client, page);
        else if (changed) this.send(client, false);
      }
    }
  }

  start(everyMs = NOTICE_POLL_MS): void {
    this.stop();
    let busy = false;
    const round = () => {
      if (busy) return;
      busy = true;
      void this.check()
        .catch((err: unknown) => betaLog("error", { where: "update-notice", error: err as Error }))
        .finally(() => (busy = false));
    };
    round();
    this.timer = setInterval(round, everyMs);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  private send(client: Client, withNews: boolean): void {
    const { news, ...rest } = this.info();
    const site = withNews ? movedSite()?.to : undefined;
    // (G9.124 G18.117) ห้องที่ห่อแล้วมีตัวรับ C2S.clientError และ C2S.lastVisit (instrument.ts)
    client.send(S2C.updateNotice, { version: this.opts.version, ...rest, ...(withNews && news ? { news } : {}), ...(site ? { site: new URL(site).host } : {}), errors: true, visits: true } satisfies UpdateNoticeEvent);
  }

  /** (G17.55) สิ่งที่รุ่นใหม่จะเปลี่ยน ลงแชตทีละบรรทัดพร้อมประกาศปิด */
  private sayNext(client: Client, page: Page): void {
    const plan = this.planned;
    if (!plan?.next || !this.closing() || page.toldNext === plan.id) return;
    page.toldNext = plan.id;
    this.nextTold.add(`${plan.id}|${page.reader ?? client.sessionId}`);
    const { title, items, en } = plan.next;
    this.chat(client, `อัปเดตรอบนี้ · ${title}`, en && `This update · ${en.title}`);
    items.forEach((item, i) => this.chat(client, `• ${item}`, en && `• ${en.items[i]}`));
  }

  private sayClosing(client: Client, page: Page): void {
    const closing = this.closing();
    if (page.closingId !== closing?.id) {
      page.closingId = closing?.id;
      page.said = undefined;
    }
    const minutes = closing && closingDue(page.said, closing.leftMs);
    if (minutes === undefined) return;
    page.said = minutes;
    this.chat(client, closingText(minutes));
  }

  private chat(client: Client, text: string, en?: string): void {
    const line: ChatEvent = { id: `update-${++this.lines}`, channel: "world", fromId: "upclass-update", fromName: "ประกาศ", text, at: this.now(), ...(en ? { en } : {}) };
    client.send(S2C.chat, line);
  }
}

let active: UpdateNotice | undefined;
/** ตัวที่ใช้อยู่ของโปรเซส (โหมดจริงเท่านั้น) · undefined = ไม่มีประกาศ */
export function updateNotice(): UpdateNotice | undefined {
  return active;
}
export function setUpdateNotice(next: UpdateNotice | undefined): void {
  active?.stop();
  active = next;
}

export function latestNews(): UpdateNews | undefined {
  return UPDATE_NEWS[0] && englishNews(UPDATE_NEWS[0]);
}

/** คำแปลของหน้าอังกฤษที่มากับรุ่นนี้ */
export const NEWS_WORDS = new URL("../../../client/i18n/en/news.json", import.meta.url);

/** (G15.81) หน้าเก่าที่เป็นภาษาอังกฤษไม่มีคำแปลของข่าวรุ่นใหม่ เซิร์ฟเวอร์จึงส่งไปด้วย · ไม่มีไฟล์ = ส่งไทยอย่างเดียว */
export function englishNews(news: UpdateNews, file = fileURLToPath(NEWS_WORDS)): UpdateNews {
  try {
    return withEnglish(news, JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>);
  } catch {
    return news;
  }
}
