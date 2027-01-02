// (G17.42 แชมป์ 27 ธ.ค. 2026 · เจ้าของสั่ง รอบ 9) แผงประกาศอัปเดตในเกม
// - (G17.77 เจ้าของสั่ง 2 ม.ค. 2027) เพิ่งรีเฟรชเพราะอัปเดต: ตัวละครยืนพัก มอนตีไม่โดน จนผู้เล่นกลับมากดอ่าน (RestPanel)
//   รายการอัปเดตอยู่ในแผงนี้แผงเดียว จึงเอาออกจากแผงขอรีเฟรช ไม่ให้เห็นซ้ำสองครั้ง
// - หน้าเก่าที่เปิดค้าง: แผงกลางจอ "มีอัปเดตใหม่" บังการเล่น มีปุ่มรีเฟรชปุ่มเดียว (หน้าเกม หน้าเข้าสู่ระบบ หน้าเลือกตัวละคร)
// - หน้าใหม่: แชตระบบบรรทัดเดียวครั้งเดียวต่อรุ่น ไม่มีหน้าต่างเด้ง (G17.69) รายการเต็มอยู่ที่ปุ่มบันทึกอัปเดต
// - ก่อนปิดอัปเดต: ป้ายนับถอยหลังขอบบน และแชต
// ไม่มีภาพใหม่: สีและกรอบชุดเดียวกับหน้าตั้งชื่อ/ใส่รหัสเชิญ · ข้อความจากเซิร์ฟเวอร์ใส่ด้วย textContent เท่านั้น
import { closingText, type UpdateNews, type UpdateNoticeEvent } from "@upclass/shared/update-news.ts";
import { rememberFarm, REFRESH_AFTER_MS } from "../logic/farm-resume.ts";
import { workerTicks } from "../logic/hidden-loop.ts";
import { ClosingClock, grandDue, grandShown, judgeBuild, newsTold, pageBuild, readClosing, readNews, readSite, tellNewsOnce } from "../logic/update-notice.ts";
import { FIRST_CLASSES } from "@upclass/shared/data/novice.ts";
import { BINDER_SIGN, binderDue, binderRelease } from "../logic/update-notice.ts";
import type { GrandNotice } from "./grand-notice.ts";

export const UPDATE_TEXT = {
  staleTitle: "มีอัปเดตใหม่",
  staleLead: "ตัวละครของคุณพักอยู่อย่างปลอดภัย รีเฟรชแล้วกลับมาเล่นตัวเดิมต่อได้เลย",
  refresh: "รีเฟรชเพื่อเล่นเวอร์ชันใหม่",
  refreshing: "กำลังรีเฟรช…",
  /** (G12.49) ไม่มีใครกด = รีเฟรชเอง · เปิด AUTO ค้างไว้ = กลับไปล่าต่อ */
  left: (time: string) => `ถ้าไม่กด เกมจะรีเฟรชให้เองใน ${time}`,
  leftFarm: (time: string) => `ถ้าไม่กด เกมจะรีเฟรชให้เองใน ${time} แล้วกลับไปฟาร์มต่อให้`,
  farmBack: "อัปเดตเสร็จแล้ว กลับมาฟาร์มต่อให้แล้ว",
  stillOldTitle: "ยังเป็นเวอร์ชันเก่าอยู่",
  stillOldLead: "รีเฟรชแล้วเบราว์เซอร์ยังเปิดหน้าเดิม เล่นต่อได้ ถ้ามีอะไรแปลก ปิดแท็บนี้แล้วเปิดลิงก์เกมใหม่",
  unread: (n: number) => `มีบันทึกอัปเดตใหม่ ${n} เรื่อง กดปุ่มบันทึกอัปเดตเพื่ออ่าน`,
  close: "เล่นต่อ",
  restTitle: "อัปเดตเรียบร้อยแล้ว",
  restLead: "ตัวละครของคุณยืนพักอยู่ มอนสเตอร์ตีไม่โดนจนกว่าคุณจะกดปุ่มด้านล่าง",
  restTown: "กลับมาเล่นต่อได้เลย",
  restRead: "อ่านแล้ว เล่นต่อ",
  version: (v: string) => `รุ่น ${v}`,
} as const;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent?.append(n);
  return n;
}

function panel(root: HTMLElement, title: string, version: string, lead: string, news: UpdateNews | undefined, action: string): HTMLButtonElement {
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", title);
  const box = node("section", "un-panel", root);
  const head = node("header", "", box);
  node("b", "", head, title);
  if (version) node("small", "", head, UPDATE_TEXT.version(version));
  const body = node("div", "un-body", box);
  if (lead) node("p", "", body, lead);
  if (news) {
    node("h2", "", body, news.title);
    const list = node("ul", "", body);
    for (const item of news.items) node("li", "", list, item);
  }
  const btn = node("button", "un-go", box, action);
  btn.type = "button";
  return btn;
}

const clock = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
/** ทุกวินาทีแม้แท็บถูกซ่อน (ตัวจับเวลาธรรมดาเหลือนาทีละครั้ง) */
function everySecond(tick: () => void): () => void {
  const worker = workerTicks();
  if (worker) {
    worker.start(1000, tick);
    return () => worker.stop();
  }
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}
/** เซิร์ฟเวอร์เปิดหน้าให้ได้จริงก่อนรีเฟรชเอง ไม่ให้คนที่ไม่อยู่ค้างที่หน้าเสีย */
const pageReady = async (): Promise<boolean> => (await fetch(location.href, { cache: "no-store" })).ok;
const waitMs = (): number => {
  const asked = import.meta.env?.DEV ? Number(new URLSearchParams(location.search).get("refreshIn")) : 0; // ทดสอบ: วินาที
  return asked > 0 ? asked * 1000 : REFRESH_AFTER_MS;
};

/**
 * แผงบังการเล่น: ปุ่มรีเฟรชปุ่มเดียว · ปุ่มคีย์บอร์ดไม่ถึงเกม
 * (G12.49 เจ้าของสั่ง 3 ม.ค. 2027) ไม่มีใครกดใน 3 นาที = รีเฟรชให้เอง · farm = จดที่ฟาร์มไว้แล้ว จะกลับไปล่าต่อ
 */
export function showStalePanel(e: Pick<UpdateNoticeEvent, "version">, refresh: () => void = () => location.reload(), host: HTMLElement = document.body, farm = false, ready: () => Promise<boolean> = pageReady): HTMLElement {
  let stop = (): void => {};
  let gone = false;
  const go = (btn: HTMLButtonElement) => {
    if (gone) return;
    gone = true;
    stop();
    btn.disabled = true;
    btn.textContent = UPDATE_TEXT.refreshing;
    refresh();
  };
  const { root } = cover(UPDATE_TEXT.staleTitle, e.version, UPDATE_TEXT.staleLead, undefined, UPDATE_TEXT.refresh, host, go);
  const btn = root.querySelector<HTMLButtonElement>(".un-go")!;
  const line = node("p", "un-left", root.querySelector<HTMLElement>(".un-body")!);
  const until = Date.now() + waitMs();
  // ทุกหน้าที่เปิดทิ้งไว้ครบเวลาพร้อมกัน: กระจายการโหลดในสิบวินาที
  let next = until + Math.random() * 10_000;
  let asking = false;
  const tick = (): void => {
    const now = Date.now();
    line.textContent = (farm ? UPDATE_TEXT.leftFarm : UPDATE_TEXT.left)(clock(until - now));
    if (now < next || asking || gone) return;
    asking = true;
    void ready().catch(() => false).then((ok) => {
      asking = false;
      next = Date.now() + 5000;
      if (ok) go(btn);
    });
  };
  tick();
  stop = everySecond(tick);
  return root;
}

/** แผงเต็มจอ ปุ่มเดียว · ปุ่มคีย์บอร์ดและการคลิกไม่ถึงเกมจน close */
function cover(title: string, version: string, lead: string, news: UpdateNews | undefined, action: string, host: HTMLElement, press: (btn: HTMLButtonElement) => void): { root: HTMLElement; close: () => void } {
  ensureStyle();
  const root = node("div", "un-root");
  root.setAttribute("aria-modal", "true");
  const btn = panel(root, title, version, lead, news, action);
  btn.onclick = () => press(btn);
  const keep = (ev: Event) => ev.stopImmediatePropagation();
  // (G2.23) ปล่อยปุ่มต้องไปถึงเกมเสมอ ไม่อย่างนั้นปุ่มเดินค้าง
  const types = ["keydown", "keypress"];
  for (const type of types) window.addEventListener(type, keep, { capture: true });
  host.append(root);
  btn.focus();
  return {
    root,
    close: () => {
      for (const type of types) window.removeEventListener(type, keep, { capture: true });
      root.remove();
    },
  };
}

/** (G17.77) แผง "อัปเดตเรียบร้อยแล้ว": ตัวละครยืนพักอยู่ กดแล้วจึงเริ่มเล่น · คืนตัวปิดแผง */
export function showRestPanel(version: string, news: UpdateNews | undefined, town: boolean, read: () => void, host: HTMLElement = document.body): () => void {
  const { root, close } = cover(UPDATE_TEXT.restTitle, version, town ? UPDATE_TEXT.restTown : UPDATE_TEXT.restLead, news, UPDATE_TEXT.restRead, host, () => {
    close();
    read();
  });
  root.dataset.rest = town ? "town" : "field";
  return close;
}

/** หน้าต่างที่ปิดได้ ไม่บังทั้งจอ */
function showWindow(title: string, version: string, lead: string, news: UpdateNews | undefined, host: HTMLElement): HTMLElement {
  ensureStyle();
  const root = node("div", "un-window");
  const close = panel(root, title, version, lead, news, UPDATE_TEXT.close);
  close.onclick = () => {
    window.removeEventListener("keydown", esc, true);
    root.remove();
  };
  const esc = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape" || root.hidden) return;
    ev.stopImmediatePropagation();
    close.click();
  };
  window.addEventListener("keydown", esc, true);
  host.append(root);
  return root;
}

let oldPage = false;
let judged: string | undefined;
/** หน้านี้เป็นรุ่นเก่า (กำลังขอให้รีเฟรช หรือรีเฟรชแล้วยังเก่า): ไม่บอกเรื่องของรุ่นที่ยังไม่ได้เล่น */
export const pageIsOld = (): boolean => oldPage;

/** เทียบรุ่นหนึ่งครั้งต่อรุ่นของเซิร์ฟเวอร์ · คืน true = ขึ้นแผงบังการเล่นแล้ว */
export function checkPageBuild(e: Pick<UpdateNoticeEvent, "version" | "build">, page = pageBuild()): boolean {
  if (!e.build || judged === e.build) return false;
  judged = e.build;
  oldPage = !!page && page !== e.build;
  const verdict = judgeBuild(page, e.build);
  if (verdict === "stale") showStalePanel({ version: e.version }, undefined, undefined, rememberFarm());
  else if (verdict === "still-old") showWindow(UPDATE_TEXT.stillOldTitle, e.version, UPDATE_TEXT.stillOldLead, undefined, document.body);
  return verdict === "stale";
}

/** ป้ายนับถอยหลังขอบบน · say = บรรทัดแชต (หน้าที่ไม่มีแชตไม่ส่ง) */
export class ClosingTag {
  private readonly clock = new ClosingClock();
  private tag: HTMLElement | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly say: (text: string) => void = () => {}) {}

  set(raw: unknown): void {
    this.clock.set(readClosing(raw));
    this.draw();
  }

  destroy(): void {
    this.clock.set(undefined);
    this.draw();
  }

  private readonly draw = (): void => {
    const { text, say } = this.clock.tick();
    if (say !== undefined) this.say(closingText(say));
    if (!text) {
      if (this.timer !== undefined) clearInterval(this.timer);
      this.timer = undefined;
      this.tag?.remove();
      this.tag = undefined;
      return;
    }
    if (!this.tag) {
      ensureStyle();
      this.tag = node("div", "un-count", document.body);
      this.tag.setAttribute("role", "timer");
    }
    if (this.tag.textContent !== text) this.tag.textContent = text;
    this.timer ??= setInterval(this.draw, 500);
  };
}

/**
 * ฝั่งฉากเกม: บอกในแชตบรรทัดเดียวครั้งเดียวต่อรุ่นว่ามีบันทึกอัปเดตใหม่ และนับถอยหลัง
 * (G17.69 เจ้าของสั่ง 1 ม.ค. 2027) ไม่เปิดหน้าต่างเองอีก: รายการเต็มอยู่ที่ปุ่มบันทึกอัปเดต ซึ่งมีตัวเลขที่ยังไม่อ่าน
 */
export class UpdateControl {
  private news: string | undefined;
  private readonly tag: ClosingTag;
  private site: string | undefined;
  private binder = false;
  private binderAttempted = false;
  private sign: GrandNotice | undefined;
  private opening = false;
  private shown = false;
  private gone = false;
  /** (G17.77) รายการของรุ่นนี้สำหรับแผงอัปเดตเรียบร้อย */
  private latest: { version: string; news?: UpdateNews } | undefined;
  private rest: (() => void) | undefined;

  constructor(
    private readonly chat: (text: string) => void,
    private readonly openGrand = async (site: string, closed: () => void): Promise<GrandNotice> => (await import("./grand-notice.ts")).openGrandNotice(site, closed),
    private readonly openBinder = async (closed: () => void): Promise<GrandNotice> => (await import("./binder-welcome/index.ts")).openBinderWelcome(closed),
    private readonly jobs: readonly string[] = FIRST_CLASSES,
  ) {
    this.tag = new ClosingTag(chat);
  }

  on(e: UpdateNoticeEvent): void {
    this.tag.set(e.closing);
    // ไม่รู้รุ่นของหน้านี้หรือยังเป็นหน้าเก่า = ไม่ใช่ "ของใหม่" ที่ผู้เล่นกำลังเล่น
    const news = readNews(e.news);
    if (e.news !== undefined || !this.latest) this.latest = { version: e.version, ...(news ? { news } : {}) };
    if (news && !pageIsOld() && pageBuild()) {
      this.news = news.id;
      if (e.build === pageBuild() && binderRelease(news, this.jobs)) this.binder = true;
    }
    if (!pageIsOld() && pageBuild()) this.site = readSite(e.site);
  }

  /** (G17.73 G17.75) ป้ายใหญ่ "ชื่อเว็บใหม่": ขึ้นครั้งเดียวต่อบัญชีตอนไม่ได้สู้ · เริ่มสู้หรือเปลี่ยนแมพ = ปิดเลย ไม่กลับมาอีก */
  private frameGrand(free: boolean, unread: number | undefined): void {
    if (this.gone) return;
    if (this.sign) {
      if (free && !this.shown) {
        this.shown = true;
        try {
          this.sign.show();
          grandShown(undefined, this.binderAttempted ? BINDER_SIGN : undefined);
        } catch {
          this.closeGrand();
        }
      } else if (!free && this.shown) this.closeGrand();
      return;
    }
    if (this.shown || this.opening || !free || unread === undefined) return;
    const site = this.site;
    this.site = undefined;
    const close = () => { this.sign = undefined; };
    let pending: Promise<GrandNotice>;
    if (this.binder) {
      if (this.binderAttempted) return;
      this.binderAttempted = true;
      if (!binderDue()) return;
      pending = this.openBinder(close);
    } else {
      if (site === undefined || !grandDue(unread)) return;
      pending = this.openGrand(site, close);
    }
    this.opening = true;
    void pending.then((sign) => {
      if (this.gone) sign.destroy();
      else this.sign = sign;
    }, () => undefined).finally(() => (this.opening = false));
  }

  /**
   * (G17.77) รีเฟรชเพราะอัปเดต: แผงขึ้นเมื่อเห็นแมพแล้ว · กด = read แล้วเริ่มเล่น · คืน true = ยังพักอยู่
   * รุ่นที่ไม่มีเรื่องใหม่ (บอกไปแล้ว) ขึ้นแผงเหมือนกันแต่ไม่มีรายการซ้ำ
   * (G12.49) farmAgain = กลับไปล่าต่อเองแล้ว: ไม่ต้องมีแผง รายการใหม่ยังนับอยู่ที่ปุ่มบันทึกอัปเดต
   */
  farmAgain(): void {
    this.rest?.();
    this.rest = undefined;
    this.chat(UPDATE_TEXT.farmBack);
  }

  frameRest(resting: boolean, playing: boolean, town: boolean, read: () => void): boolean {
    if (!resting) return false;
    if (playing && !this.rest && this.latest) {
      const { version, news } = this.latest;
      const fresh = news && !newsTold(news.id) ? news : undefined;
      this.rest = showRestPanel(version, fresh, town, () => {
        this.rest = undefined;
        if (fresh) tellNewsOnce(fresh.id);
        this.news = undefined;
        read();
      });
    }
    return true;
  }

  private closeGrand(): void {
    this.sign?.destroy();
    this.sign = undefined;
  }

  /** unread = จำนวนบนปุ่มบันทึกอัปเดต · undefined = ยังไม่รู้ รอก่อน · free = ไม่ได้สู้ ไม่ล้ม ไม่มีหน้าต่างอื่นบัง */
  frame(playing: boolean, unread: number | undefined, free = false): void {
    this.frameGrand(playing && free, unread);
    if (this.news === undefined || !playing || unread === undefined) return;
    const id = this.news;
    this.news = undefined;
    // จดก่อนบอก: ปิดหน้าหรือเปลี่ยนตัวละครทันทีหลังจากนี้ก็ไม่ซ้ำ
    if (unread > 0 && tellNewsOnce(id)) this.chat(UPDATE_TEXT.unread(unread));
  }

  destroy(): void {
    this.gone = true;
    this.rest?.();
    this.closeGrand();
    this.tag.destroy();
  }
}

/** หน้าที่ไม่ได้ต่อห้อง (เข้าสู่ระบบ เลือกตัวละคร): ถาม GET /beta เป็นระยะเฉพาะตอนแท็บเปิดดูอยู่ */
export function watchUpdates(ask: () => Promise<Pick<UpdateNoticeEvent, "version" | "build" | "news" | "closing"> | undefined>, everyMs = 30_000, firstMs = 5000): () => void {
  if (!pageBuild()) return () => {};
  const tag = new ClosingTag();
  let last = Date.now() - everyMs + firstMs;
  let busy = false;
  const round = async (): Promise<void> => {
    if (busy || document.hidden || Date.now() - last < everyMs) return;
    busy = true;
    last = Date.now();
    try {
      const info = await ask();
      if (!info) return;
      tag.set(info.closing);
      if (checkPageBuild(info)) stop();
    } finally {
      busy = false;
    }
  };
  const run = () => void round().catch(() => undefined);
  const timer = setInterval(run, Math.min(firstMs, everyMs));
  document.addEventListener("visibilitychange", run);
  const stop = () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", run);
    tag.destroy();
  };
  return stop;
}

let styled = false;
function ensureStyle(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement("style");
  s.dataset.upclass = "update-notice";
  // สีและกรอบเดียวกับ ui/beta-gate.ts (หน้าตั้งชื่อแบบ A ของ Codex)
  s.textContent = `
.un-root{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:#061c20d9}
.un-root[data-rest]{background:#061c2094}
.un-window{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:48}
.un-window[hidden]{display:none}
.un-panel{box-sizing:border-box;display:flex;flex-direction:column;width:min(480px,calc(100vw - 32px));max-height:min(620px,calc(100vh - 32px));max-height:min(620px,calc(100dvh - 32px));background:#fff8e6;border:3px solid #80542b;border-radius:14px;box-shadow:inset 0 0 0 3px #ebc377,0 6px 0 #130e0b59,0 15px 27px #0d151990;font:500 16px/1.55 Prompt,Tahoma,sans-serif;color:#37291e;text-align:left}
.un-panel *{box-sizing:border-box}
.un-panel header{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 18px;background:#173e38;border-radius:11px 11px 0 0;color:#ffefc6}
.un-panel header b{font-size:20px;font-weight:600}
.un-panel header small{font-size:12px;color:#d8c79c;white-space:nowrap}
.un-body{flex:0 1 auto;min-height:0;overflow:auto;padding:14px 24px 4px}
.un-body p{margin:0 0 10px}
.un-left{font-weight:600;color:#173e38;font-variant-numeric:tabular-nums}
.un-body h2{margin:0 0 6px;font-size:18px;font-weight:600;color:#173e38}
.un-body ul{margin:0;padding:0 0 0 20px;list-style:disc}
.un-body li{margin:0 0 5px;overflow-wrap:anywhere}
.un-go{flex:none;margin:12px 24px 20px;min-height:50px;padding:6px 12px;border-radius:10px;border:2px solid #825325;box-shadow:inset 0 0 0 2px #fff4cd,0 3px 0 #805331;background:linear-gradient(#ffeaa1,#e8ab44);font:600 19px/1.3 Prompt,Tahoma,sans-serif;color:#442911;cursor:pointer}
.un-go:hover{filter:brightness(1.05)}
.un-go:disabled{cursor:progress;filter:saturate(.5);opacity:.8}
.un-go:focus-visible{outline:3px solid #2c745e;outline-offset:2px}
.un-count{position:fixed;left:41%;top:8px;transform:translateX(-50%);z-index:47;pointer-events:none;padding:3px 14px;border-radius:999px;border:2px solid #efc777;background:#102b2df2;color:#ffefc6;font:600 15px/1.5 Prompt,Tahoma,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
@media (max-width:900px){.un-count{left:50%;top:4px;font-size:13px}}
`;
  document.head.append(s);
}
