// (G16.48) เสียงปุ่มและหน้าต่างทั้งเกม: แชมป์เลือกจากหน้ารอบ 9
// กดปุ่มทั่วไป = click (u1 = c1) · เปิดหน้าต่าง = uiOpen (o4) · ปิดหน้าต่าง = uiClose (x2) · สลับแท็บหรือเลือกช่อง = uiTab (t3)
// ฟังจากที่เดียว (คลิกทั้งหน้า + หน้าต่าง role=dialog ที่โผล่หรือหายไป) ไม่ต้องไปแก้หน้าต่างทีละอัน
// กดปุ่มที่เปิดหรือปิดหน้าต่าง = ได้ยินเสียงหน้าต่างอย่างเดียว ไม่ซ้อนเสียงคลิก

export type UiSoundKind = "click" | "uiOpen" | "uiClose" | "uiTab";

/** ข้อมูลของ element หนึ่งตัวที่ใช้ตัดสิน (แยกออกมาเพื่อเทสต์ได้โดยไม่ต้องมี DOM) */
export interface PressNode {
  tag: string;
  role: string | null;
  className: string;
  disabled?: boolean;
  quiet?: boolean;
}

/** แถบสกิลและโจมตี (มีเสียงของท่าเอง) · ป้ายเงียบที่ใส่เอง */
const QUIET_PRESS = /(^|\s)(ahud-hotbar)(\s|$)/;
/** แท็บ หมวด และช่องไอเทม: ชื่อคลาสที่ลงท้าย -tab -cat -slot -cell */
const TAB_CLASS = /(^|\s)[\w-]+-(tab|cat|slot|cell)(\s|$)/;
/** หน้าต่างที่มีเสียงของตัวเองหรือเด้งบ่อย: กล่องคุย กระดานภารกิจ (k2) ป๊อปรายละเอียดไอเทม หน้าตั้งชื่อ ประตูรหัสเชิญ */
const QUIET_DIALOG = /(^|\s)(tdlg|v88-pop|nm-root|bg-root)(\s|$)/;

/** เสียงของการคลิก · chain = จากตัวที่โดนคลิกขึ้นไปหาพ่อแม่ */
export function pressSound(chain: readonly PressNode[]): "click" | "uiTab" | undefined {
  let hit: PressNode | undefined;
  for (const n of chain) {
    if (n.quiet || QUIET_PRESS.test(n.className)) return undefined;
    if (n.role === "dialog") break;
    if (hit) continue;
    if (n.tag === "button" || n.role === "button" || n.role === "tab" || n.role === "switch" || TAB_CLASS.test(n.className)) hit = n;
  }
  if (!hit || hit.disabled) return undefined;
  return hit.role === "tab" || TAB_CLASS.test(hit.className) ? "uiTab" : "click";
}

/** หน้าต่างนี้ไม่มีเสียงเปิดปิด · กระดานภารกิจคือ tboard-frame ที่ไม่ใช่ hwin-frame */
export function quietDialog(className: string, quiet = false): boolean {
  if (quiet || QUIET_DIALOG.test(className)) return true;
  return /(^|\s)tboard-frame(\s|$)/.test(className) && !/(^|\s)hwin-frame(\s|$)/.test(className);
}

const toNode = (e: Element): PressNode => ({
  tag: e.tagName.toLowerCase(),
  role: e.getAttribute("role"),
  className: typeof e.className === "string" ? e.className : "",
  disabled: (e as HTMLButtonElement).disabled === true || e.getAttribute("aria-disabled") === "true",
  quiet: e.getAttribute("data-sfx") === "none",
});

/**
 * (G18.82 แชมป์) ช่วงเงียบของเสียงเปิด/ปิดหน้าต่าง: ตัวเตรียมเปิดกระเป๋าและหน้าต่างสกิลใต้จอโหลดแรก ผู้เล่นไม่ได้กด จึงไม่มีเสียง
 * นับเป็นเวลา (ไม่ค้างถ้าลืมปิด) · ระหว่างนี้ยังจำว่าหน้าต่างไหนเปิดอยู่ เปิดจริงครั้งแรกของผู้เล่นจึงยังมีเสียง
 */
let hushUntil = Number.NEGATIVE_INFINITY;
const nowMs = (): number => (typeof performance === "undefined" ? Date.now() : performance.now());
export function hushWindowSounds(ms: number): void {
  hushUntil = Math.max(hushUntil, nowMs() + ms);
}
export function windowSoundsHushed(): boolean {
  return nowMs() < hushUntil;
}

/**
 * (G18.85) คุณสมบัติที่ทำให้หน้าต่างโผล่หรือหาย · ไม่มี style แล้ว: ไม่มีหน้าต่างไหนซ่อนด้วย style
 * (มีแต่ชิ้นในหน้าต่าง และกล่องคุยที่เงียบอยู่แล้ว) ส่วน transform / left / top ที่เขียนทุกเฟรมไม่ต้องปลุกตัวฟังอีก
 */
const WINDOW_ATTRS = ["hidden", "class", "open"];

/** โหนดนี้เป็นหน้าต่าง หรือห่อหน้าต่างไว้ (ใช้กับโหนดที่เพิ่งเพิ่มหรือเพิ่งเอาออกเท่านั้น) */
const holdsDialog = (n: Node): boolean =>
  typeof (n as Element).getAttribute === "function" && ((n as Element).getAttribute("role") === "dialog" || (n as Element).querySelector('[role="dialog"]') !== null);

const visible = (e: Element): boolean =>
  e.isConnected && (typeof e.checkVisibility === "function" ? e.checkVisibility() : (e as HTMLElement).offsetParent !== null);

export class UiSounds {
  private pending: "click" | "uiTab" | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private open = new Set<Element>();
  private readonly observer: MutationObserver;
  /** (G18.85) หน้าต่าง role=dialog ทุกบาน (รวมที่เงียบ) กับกล่องที่ห่อไว้จนถึง body · ฟังคุณสมบัติเฉพาะตัวเหล่านี้ */
  private watched = new Set<Element>();
  private known = new Set<Element>();
  /** นับไว้ให้เทสต์และ e2e: records = การเปลี่ยนที่ได้รับ · flushes = รอบที่ตรวจหน้าต่าง · rewatch = รอบที่จัดรายการฟังใหม่ */
  readonly stats = { records: 0, flushes: 0, rewatch: 0 };
  private readonly onClick = (e: MouseEvent) => {
    const chain: PressNode[] = [];
    for (let n = e.target as Element | null; n && n !== document.body; n = n.parentElement) chain.push(toNode(n));
    const kind = pressSound(chain);
    if (!kind) return;
    this.pending = kind;
    this.schedule();
  };

  constructor(private readonly play: (kind: UiSoundKind) => void, private readonly doc: Document = document) {
    for (const d of this.dialogs()) this.open.add(d);
    doc.addEventListener("click", this.onClick, true);
    this.observer = new MutationObserver((records) => this.onRecords(records));
    this.watch();
  }

  destroy(): void {
    this.doc.removeEventListener("click", this.onClick, true);
    this.observer.disconnect();
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }

  private dialogs(list: Iterable<Element> = this.doc.querySelectorAll('[role="dialog"]')): Element[] {
    return [...list].filter((d) => !quietDialog(typeof d.className === "string" ? d.className : "", d.getAttribute("data-sfx") === "none") && visible(d));
  }

  /**
   * (G18.85) การเปลี่ยนที่อาจทำให้หน้าต่างโผล่หรือหาย: คุณสมบัติของหน้าต่างหรือกล่องที่ห่อ (ฟังเฉพาะโหนดเหล่านี้ ไม่ค้นทั้งหน้า)
   * หรือหน้าต่างถูกเพิ่ม / เอาออก / ย้ายที่ (จัดรายการฟังใหม่)
   */
  private onRecords(records: readonly MutationRecord[]): void {
    let touched = false, moved = false;
    for (const r of records) {
      this.stats.records++;
      if (r.type === "attributes") {
        if (this.watched.has(r.target as Element)) touched = true;
        continue;
      }
      if (moved) continue;
      for (const n of r.addedNodes) if (holdsDialog(n)) moved = true;
      for (const n of r.removedNodes) if (holdsDialog(n)) moved = true;
    }
    if (moved) this.watch();
    if (touched || moved) this.schedule();
  }

  /** ฟังโครงทั้งหน้า (หน้าต่างใหม่หรือหายไป) + คุณสมบัติเฉพาะหน้าต่างกับกล่องที่ห่อไว้ */
  private watch(): void {
    this.stats.rewatch++;
    this.observer.disconnect();
    const body = this.doc.body;
    this.observer.observe(body, { subtree: true, childList: true });
    const known = new Set(this.doc.querySelectorAll('[role="dialog"]'));
    const watched = new Set<Element>();
    for (const d of known) for (let n: Element | null = d; n && n !== body && !watched.has(n); n = n.parentElement) watched.add(n);
    for (const n of watched) this.observer.observe(n, { attributes: true, attributeFilter: WINDOW_ATTRS });
    this.watched = watched;
    this.known = known;
  }

  /** รอให้งานของคลิกนี้จบก่อน (หน้าต่างเปิดปิดในตัวจัดการคลิกเดียวกัน) · ไม่ใช้ requestAnimationFrame เพราะเฟรมช้าแล้วเสียงจะช้าตาม */
  private schedule(): void {
    if (this.timer === undefined) this.timer = setTimeout(() => this.flush(), 0);
  }

  /** ตรวจหน้าต่างก่อน แล้วค่อยเล่นเสียงคลิกที่รอไว้ (ถ้าหน้าต่างเปิดหรือปิด เสียงคลิกถูกแทน) */
  private flush(): void {
    this.timer = undefined;
    this.stats.flushes++;
    // หน้าต่างที่ได้ role=dialog หลังเข้าหน้าแล้ว (ไม่มีการเพิ่มโหนดให้เห็น) เจอตอนตรวจ · จัดรายการฟังใหม่ให้รอบหน้า
    const all = this.doc.querySelectorAll('[role="dialog"]');
    if (all.length !== this.known.size || [...all].some((d) => !this.known.has(d))) this.watch();
    const now = new Set(this.dialogs(all));
    let opened = false, closed = false;
    for (const d of now) if (!this.open.has(d)) opened = true;
    for (const d of this.open) if (!now.has(d)) closed = true;
    this.open = now;
    const press = this.pending;
    this.pending = undefined;
    if (windowSoundsHushed()) {
      if (press && !opened && !closed) this.play(press);
      return;
    }
    if (opened) this.play("uiOpen");
    else if (closed) this.play("uiClose");
    else if (press) this.play(press);
  }
}
