// (G17.42 แชมป์ 27 ธ.ค. 2026 · เจ้าของสั่ง รอบ 9) แผงประกาศอัปเดตในเกม
// - หน้าเก่าที่เปิดค้าง: แผงกลางจอ "มีอัปเดตใหม่" บังการเล่น มีปุ่มรีเฟรชปุ่มเดียว (หน้าเกม หน้าเข้าสู่ระบบ หน้าเลือกตัวละคร)
// - หน้าใหม่: หน้าต่าง "มีอะไรใหม่" ครั้งเดียวต่อรุ่น ปิดได้ ซ่อนระหว่างสู้หรือโหลด และลงแชตระบบ
// - ก่อนปิดอัปเดต: ป้ายนับถอยหลังขอบบน และแชต
// ไม่มีภาพใหม่: สีและกรอบชุดเดียวกับหน้าตั้งชื่อ/ใส่รหัสเชิญ · ข้อความจากเซิร์ฟเวอร์ใส่ด้วย textContent เท่านั้น
import { closingText, type UpdateNews, type UpdateNoticeEvent } from "@upclass/shared/update-news.ts";
import { ClosingClock, judgeBuild, markNewsSeen, NEWS_CALM_MS, newsDue, pageBuild, readClosing, readNews } from "../logic/update-notice.ts";

export const UPDATE_TEXT = {
  staleTitle: "มีอัปเดตใหม่",
  staleLead: "หน้านี้ยังเป็นเวอร์ชันเก่า รีเฟรชแล้วกลับมาเล่นตัวเดิมต่อได้เลย",
  refresh: "รีเฟรชเพื่อเล่นเวอร์ชันใหม่",
  refreshing: "กำลังรีเฟรช…",
  stillOldTitle: "ยังเป็นเวอร์ชันเก่าอยู่",
  stillOldLead: "รีเฟรชแล้วเบราว์เซอร์ยังเปิดหน้าเดิม เล่นต่อได้ ถ้ามีอะไรแปลก ปิดแท็บนี้แล้วเปิดลิงก์เกมใหม่",
  newsTitle: "มีอะไรใหม่",
  close: "เล่นต่อ",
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

/** แผงบังการเล่น: ปุ่มรีเฟรชปุ่มเดียว · ปุ่มคีย์บอร์ดไม่ถึงเกม */
export function showStalePanel(e: Pick<UpdateNoticeEvent, "version" | "news">, refresh: () => void = () => location.reload(), host: HTMLElement = document.body): HTMLElement {
  ensureStyle();
  const root = node("div", "un-root");
  root.setAttribute("aria-modal", "true");
  const btn = panel(root, UPDATE_TEXT.staleTitle, e.version, UPDATE_TEXT.staleLead, e.news, UPDATE_TEXT.refresh);
  btn.onclick = () => {
    btn.disabled = true;
    btn.textContent = UPDATE_TEXT.refreshing;
    refresh();
  };
  const keep = (ev: Event) => ev.stopImmediatePropagation();
  // (G2.23) ปล่อยปุ่มต้องไปถึงเกมเสมอ ไม่อย่างนั้นปุ่มเดินค้าง
  for (const type of ["keydown", "keypress"]) window.addEventListener(type, keep, true);
  host.append(root);
  btn.focus();
  return root;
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
/** หน้านี้เป็นรุ่นเก่า (กำลังขอให้รีเฟรช หรือรีเฟรชแล้วยังเก่า): ไม่ขึ้น "มีอะไรใหม่" ของรุ่นที่ยังไม่ได้เล่น */
export const pageIsOld = (): boolean => oldPage;

/** เทียบรุ่นหนึ่งครั้งต่อรุ่นของเซิร์ฟเวอร์ · คืน true = ขึ้นแผงบังการเล่นแล้ว */
export function checkPageBuild(e: Pick<UpdateNoticeEvent, "version" | "build" | "news">, page = pageBuild()): boolean {
  if (!e.build || judged === e.build) return false;
  judged = e.build;
  oldPage = !!page && page !== e.build;
  const verdict = judgeBuild(page, e.build);
  if (verdict === "stale") showStalePanel({ version: e.version, news: readNews(e.news) });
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

export interface UpdateFrame {
  /** จอโหลดปิดแล้ว อยู่ในห้องแล้ว */
  playing: boolean;
  /** กำลังสู้ ล้ม เปิด AUTO หรือกำลังพิมพ์ */
  busy: boolean;
  who?: { name: string; level: number };
}

/** ฝั่งฉากเกม: รายการ "มีอะไรใหม่" และนับถอยหลัง */
export class UpdateControl {
  private news: UpdateNews | undefined;
  private version = "";
  private told = "";
  private window: HTMLElement | undefined;
  private calmFrom: number | undefined;
  private readonly tag: ClosingTag;

  constructor(private readonly chat: (text: string) => void) {
    this.tag = new ClosingTag(chat);
  }

  on(e: UpdateNoticeEvent): void {
    this.tag.set(e.closing);
    // ไม่รู้รุ่นของหน้านี้หรือยังเป็นหน้าเก่า = ไม่ใช่ "ของใหม่" ที่ผู้เล่นกำลังเล่น
    const news = readNews(e.news);
    if (!news || pageIsOld() || !pageBuild()) return;
    this.version = e.version;
    if (this.told !== news.id) this.news = news;
  }

  frame(now: number, f: UpdateFrame): void {
    if (!f.playing || f.busy) this.calmFrom = undefined;
    else this.calmFrom ??= now;
    const calm = this.calmFrom !== undefined && now - this.calmFrom >= NEWS_CALM_MS;
    if (this.window) {
      if (this.window.isConnected) this.window.hidden = !calm;
      else this.window = undefined;
    }
    const news = this.news;
    if (!news || !f.playing || !f.who?.name) return;
    if (this.told !== news.id) {
      if (!newsDue(news.id, f.who)) {
        this.news = undefined;
        this.told = news.id;
        return;
      }
      this.told = news.id;
      this.chat(`อัปเดตใหม่ · ${news.title}`);
      for (const item of news.items) this.chat(`• ${item}`);
    }
    if (!calm) return;
    this.news = undefined;
    if (markNewsSeen(news.id)) this.window = showWindow(UPDATE_TEXT.newsTitle, this.version, "", news, document.body);
  }

  destroy(): void {
    this.tag.destroy();
    this.window?.querySelector<HTMLButtonElement>(".un-go")?.click();
    this.window = undefined;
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
.un-window{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:48}
.un-window[hidden]{display:none}
.un-panel{box-sizing:border-box;display:flex;flex-direction:column;width:min(480px,calc(100vw - 32px));max-height:min(620px,calc(100vh - 32px));max-height:min(620px,calc(100dvh - 32px));background:#fff8e6;border:3px solid #80542b;border-radius:14px;box-shadow:inset 0 0 0 3px #ebc377,0 6px 0 #130e0b59,0 15px 27px #0d151990;font:500 16px/1.55 Prompt,Tahoma,sans-serif;color:#37291e;text-align:left}
.un-panel *{box-sizing:border-box}
.un-panel header{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 18px;background:#173e38;border-radius:11px 11px 0 0;color:#ffefc6}
.un-panel header b{font-size:20px;font-weight:600}
.un-panel header small{font-size:12px;color:#d8c79c;white-space:nowrap}
.un-body{flex:0 1 auto;min-height:0;overflow:auto;padding:14px 24px 4px}
.un-body p{margin:0 0 10px}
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
