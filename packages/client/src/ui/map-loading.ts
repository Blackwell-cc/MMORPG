// (G9.77 แชมป์ ทีม G · เจ้าของสั่ง 23 ธ.ค.) จอโหลดเปลี่ยนแมพ: หน้าตาเดียวกับจอโหลดแรก (Loading A: ภาพหมู่บ้าน โลโก้ หลอดโหลด)
// ขึ้นเต็มจอทุกครั้งที่ย้ายแมพ (เดินผ่านประตู วาร์ปจากแผนที่ใหญ่ ชุบที่แมพอื่น ห้องพาไปห้องอื่น)
// ปิดเมื่อของในจอที่จุดมาถึงโหลด ถอดรหัส และวาดลงจอแล้วเท่านั้น (กติกาใน logic/map-loading.ts)
// แทนการ์ดย้ายพื้นที่ v71 เดิม (TransferScreen ใน town-panels.ts) ที่จางออกตามเวลา ไม่รอภาพแมพ
//
// ระหว่างจอขึ้น: ไม่รับปุ่ม (เดิน ตี หน้าต่าง) ยกเว้น Ctrl/Alt/⌘ F5 F12 และปุ่มลองใหม่ · ปล่อยปุ่ม (keyup) ผ่านได้ ไม่มีปุ่มค้าง
// สถานะเชื่อมต่อหลุดถาวร (offline/stopped/moved): ซ่อนจอทันที ให้ข้อความเชื่อมต่อของเกมขึ้นแทน (เหมือนจอแรก)
import { MAP_BADGES, mapUiArt } from "../art/ui/v71-art.ts";
import { itemsCoverage, MAP_COVER_RELOAD_GAP_MS, MapCoverGate, type ArrivalItems, type MapCoverOpen } from "../logic/map-loading.ts";
import type { LinkStatus } from "../logic/text-th.ts";
import { clientErrors } from "../logic/client-errors.ts";
import { isOptionalLoadingResource, LOADING_PICTURE, LoadingPicture } from "./loading-picture.ts";

const SCENE = LOADING_PICTURE;
/** โลโก้ไฟล์เดียวกับจอแรก (index.html) · new URL ให้ Vite ใส่ไฟล์ใน build และเทสต์ใน node อ่านได้ */
const LOGO = new URL("../art/brand/upclass-online.webp", import.meta.url).href;

/** (G9.123) เวลาที่โหลดหน้าใหม่ให้เองครั้งล่าสุด (sessionStorage ของแท็บนี้) */
const RELOAD_KEY = "upclass.cover.reload";

export const MAP_COVER_TEXT = {
  going: "กำลังเดินทาง",
  loading: "กำลังโหลดแผนที่",
  slow: "โหลดแผนที่นานกว่าปกติ",
  /** (G9.77) ใกล้หมดช่วงกันโดน เน็ตช้าแต่ยังมา (ไม่มีปุ่ม) */
  slowNet: "เน็ตช้า กำลังโหลดแผนที่ต่อ อีกสักครู่",
  ready: "พร้อมแล้ว",
  retry: "ลองใหม่",
} as const;

/** สิ่งที่ฉากส่งให้จอโหลดทุกเฟรม */
export interface MapCoverFrame {
  /** เข้าห้องใหม่แล้ว */
  joined: boolean;
  /** แมพที่ตัวเราอยู่จริงในห้องใหม่ (ห้องอาจพาไปแมพอื่นจากตั๋ว) · ยังไม่มีตัวเรา = undefined */
  mapId?: string;
  mapName?: string;
  /** ของในจอของแมพนั้น · undefined = ฉากยังไม่ได้สร้างแมพนั้น */
  items?: ArrivalItems;
  /** (G9.87) ของที่เหลือหลังของในจอครบ 0–1 */
  rest?: number;
  /** (G9.82) เวลาที่ได้ห้องใหม่ (performance.now) และเพดานนับจากตอนนั้น (logic mapCoverLimit) */
  joinedAt?: number;
  maxMs?: number;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (className) n.className = className;
  parent?.append(n);
  return n;
}

export class MapLoadingScreen {
  private readonly root: HTMLElement;
  private readonly picture: LoadingPicture;
  private readonly title: HTMLElement;
  private readonly badge: HTMLImageElement;
  private readonly name: HTMLSpanElement;
  private readonly label: HTMLSpanElement;
  private readonly number: HTMLElement;
  private readonly meter: HTMLElement;
  private readonly retryButton: HTMLButtonElement;
  private readonly reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  private gate: MapCoverGate | undefined;
  private percent = 0;
  private leaving = false;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private blocking = false;
  private joined = false;
  /** (G9.123) ปุ่มลองใหม่ต้องโหลดหน้าใหม่ (ไม่มีตัวเรา หรือเกมวาดไม่ได้) */
  private needsReload = false;
  private broken = false;
  private helpShown = false;
  /** (G9.77) ข้อความสงบ (เน็ตช้าแต่ยังมา) แสดงอยู่ */
  private calmShown = false;
  private files: PerformanceObserver | undefined;
  private onRetry: (() => void) | undefined;
  shownAt = 0;
  /** ครั้งล่าสุดแสดงนานเท่าไรก่อนเริ่มจาง (ms) */
  lastShownMs = 0;
  /** ครั้งล่าสุดเปิดเพราะอะไร (full = ของในจอครบ · stalled = ไฟล์เสียถาวร) และของในจอตอนเปิด */
  lastOpen: { why: MapCoverOpen; items?: ArrivalItems; mapId?: string; rest?: number } | undefined;

  constructor(parent: HTMLElement = document.body) {
    this.root = node("section", "map-cover", parent);
    this.root.hidden = true;
    this.root.setAttribute("aria-label", MAP_COVER_TEXT.loading);
    // จอนี้คลุมทั้งหน้า: คลิกไม่ทะลุลงฉากเกม
    this.root.addEventListener("mousedown", (e) => e.stopPropagation());
    this.root.addEventListener("pointerdown", (e) => e.stopPropagation());
    const land = node("div", "arrival-landscape", this.root);
    const scene = node("img", "arrival-scene", land);
    scene.alt = "";
    scene.draggable = false;
    scene.width = 1672;
    scene.height = 941;
    scene.src = SCENE;
    this.picture = new LoadingPicture(this.root, scene);
    const brand = node("img", "arrival-logo", this.root);
    brand.alt = "UPCLASS ONLINE";
    brand.draggable = false;
    brand.width = 1837;
    brand.height = 856;
    brand.src = LOGO;
    const caption = node("div", "arrival-caption", this.root);
    this.title = node("h1", "", caption);
    this.badge = node("img", "map-cover-badge", this.title);
    this.badge.alt = "";
    this.badge.hidden = true;
    this.name = node("span", "", this.title);
    this.meter = node("div", "arrival-track", caption);
    this.meter.setAttribute("role", "progressbar");
    this.meter.setAttribute("aria-label", MAP_COVER_TEXT.loading);
    this.meter.setAttribute("aria-valuemin", "0");
    this.meter.setAttribute("aria-valuemax", "100");
    node("i", "", this.meter).setAttribute("aria-hidden", "true");
    node("div", "arrival-fill", this.meter);
    node("i", "", this.meter).setAttribute("aria-hidden", "true");
    const readout = node("div", "arrival-readout", caption);
    this.label = node("span", "", readout);
    this.number = node("strong", "", readout);
    this.retryButton = node("button", "", caption);
    this.retryButton.type = "button";
    this.retryButton.textContent = MAP_COVER_TEXT.retry;
    this.retryButton.hidden = true;
    this.retryButton.addEventListener("click", () => this.retryNow());
  }

  /** จอขึ้นอยู่และยังไม่เริ่มจาง */
  get isShown(): boolean {
    return !this.root.hidden && !this.leaving;
  }

  /** ได้ตั๋วย้ายแมพ: ขึ้นจอทันที เริ่มนับใหม่ */
  show(mapName: string, mapId?: string): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = undefined;
    const now = performance.now();
    this.gate = new MapCoverGate(now);
    this.shownAt = now;
    this.leaving = false;
    this.joined = false;
    this.broken = this.needsReload = false;
    this.helpShown = false;
    this.calmShown = false;
    this.percent = -1;
    this.setPercent(0);
    this.picture.reset();
    this.picture.setMap(mapId);
    this.setDest(mapName, mapId);
    this.label.textContent = MAP_COVER_TEXT.going;
    this.retryButton.hidden = true;
    this.root.classList.remove("leaving");
    this.root.hidden = false;
    this.block(true);
    this.watchFiles(true);
  }

  /**
   * ทุกเฟรมระหว่างจอขึ้น · คืน true เมื่อให้ผู้เล่นเข้าได้ (จอเริ่มจางออก)
   * retry = ขอไฟล์ภาพที่พลาดใหม่ (ฉากส่งมา) · คืนจำนวนที่ขอใหม่
   */
  tick(status: LinkStatus, frame: MapCoverFrame, retry: () => number): boolean {
    if (this.root.hidden || this.leaving || !this.gate) return false;
    if (status === "offline" || status === "stopped" || status === "moved") {
      this.hideNow();
      return false;
    }
    this.onRetry = () => {
      retry();
    };
    if (frame.mapId) this.picture.setMap(frame.mapId);
    if (frame.mapName) this.setDest(frame.mapName, frame.mapId);
    if (frame.joined && !this.joined) {
      this.joined = true;
      if (!this.helpShown && !this.calmShown) this.label.textContent = MAP_COVER_TEXT.loading;
    }
    const now = performance.now();
    const items = frame.mapId ? frame.items : undefined;
    const step = this.gate.step(now, {
      joined: frame.joined,
      coverage: items ? itemsCoverage(items) : undefined,
      failures: items?.failures ?? 0,
      ...(frame.rest !== undefined ? { rest: frame.rest } : {}),
      ...(items?.bytesAt !== undefined ? { bytesAt: items.bytesAt } : {}),
      ...(frame.joinedAt !== undefined ? { joinedAt: frame.joinedAt } : {}),
      ...(frame.maxMs !== undefined ? { maxMs: frame.maxMs } : {}),
    });
    if (step.retry) retry();
    this.setPercent(step.percent);
    if (step.open) {
      this.lastOpen = { why: step.open, ...(items ? { items: { ...items } } : {}), ...(frame.mapId ? { mapId: frame.mapId } : {}), ...(frame.rest !== undefined ? { rest: frame.rest } : {}) };
      if (step.open !== "full") console.warn(`[map-loading] เปิดแมพก่อนภาพในจอครบ (ไฟล์เสีย ${items?.failures ?? 0} · ${items?.done}/${items?.total})`);
      this.leave();
      return true;
    }
    this.needsReload = this.broken || step.lost === true;
    this.help(step.help || this.broken, step.calm);
    if (step.reload) this.reloadOnce();
    return false;
  }

  /** (G9.123) เกมวาดไม่ได้ติดกันนานใต้จอนี้: ข้อความโหลดนานกับปุ่มที่โหลดหน้าใหม่ */
  stuck(): void {
    if (!this.isShown) return;
    this.broken = this.needsReload = true;
    this.help(true);
  }

  /** (G9.123) โหลดหน้าใหม่ให้เอง (กลับที่นั่งเดิมภายใน 30 วินาที ที่เดิม HP เดิม) · เพิ่งทำไปแล้ว = เหลือปุ่มให้กดเอง */
  private reloadOnce(): void {
    const now = Date.now();
    try {
      if (now - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < MAP_COVER_RELOAD_GAP_MS) return;
      sessionStorage.setItem(RELOAD_KEY, String(now));
    } catch {
      return; // จำไม่ได้ว่าทำไปแล้ว = ไม่ทำเอง กันวนไม่จบ
    }
    console.warn("[map-loading] joined the room but our own character never came, reloading the page");
    this.reportStuck("reloaded by itself");
    location.reload();
  }

  /** (G9.124) จอโหลดค้างจนต้องโหลดหน้าใหม่: เก็บไว้ให้หน้าถัดไปส่งเข้าบันทึกเซิร์ฟเวอร์ */
  private reportStuck(how: string): void {
    const why = this.broken ? "game cannot draw" : this.joined ? "own character missing" : "no room yet";
    clientErrors.report("loading", `loading stuck: ${why}, ${how}`, { later: true });
  }

  private setDest(mapName: string, mapId?: string): void {
    if (this.name.textContent !== mapName) this.name.textContent = mapName;
    const file = mapId ? MAP_BADGES[mapId] : undefined;
    this.badge.hidden = !file;
    if (file && this.badge.getAttribute("src") !== mapUiArt({ file })) this.badge.src = mapUiArt({ file });
  }

  private setPercent(value: number): void {
    const v = Math.max(0, Math.min(100, Math.floor(value)));
    if (v <= this.percent) return;
    this.percent = v;
    this.number.textContent = `${v}%`;
    this.meter.setAttribute("aria-valuenow", String(v));
    this.root.style.setProperty("--progress", `${v}%`);
  }

  /** on = ข้อความโหลดนาน + ปุ่มลองใหม่ · calm = ข้อความเน็ตช้าไม่มีปุ่ม (on ชนะ) */
  private help(on: boolean, calm = false): void {
    const quiet = calm && !on;
    if (on === this.helpShown && quiet === this.calmShown) return;
    this.helpShown = on;
    this.calmShown = quiet;
    this.retryButton.hidden = !on;
    this.label.textContent = on ? MAP_COVER_TEXT.slow : quiet ? MAP_COVER_TEXT.slowNet : this.joined ? MAP_COVER_TEXT.loading : MAP_COVER_TEXT.going;
  }

  /** ปุ่มลองใหม่: เข้าห้องแล้ว = ขอภาพที่พลาดใหม่ · ยังเข้าห้องไม่ได้ = โหลดหน้าใหม่ (ตั๋วจำไว้ในแท็บ 30 วินาที) */
  private retryNow(): void {
    if (!this.gate) return;
    if (!this.joined || this.needsReload) {
      this.reportStuck("player pressed retry");
      location.reload();
      return;
    }
    this.gate.manualRetry(performance.now());
    this.onRetry?.();
    this.help(false);
  }

  private leave(): void {
    this.picture.cancel();
    this.leaving = true;
    this.lastShownMs = performance.now() - this.shownAt;
    this.help(false);
    this.label.textContent = MAP_COVER_TEXT.ready;
    this.setPercent(100);
    this.block(false);
    this.watchFiles(false);
    this.root.classList.add("leaving");
    this.hideTimer = setTimeout(() => {
      this.hideTimer = undefined;
      this.root.hidden = true;
      this.root.classList.remove("leaving");
      this.leaving = false;
    }, this.reduced ? 0 : 420);
  }

  private hideNow(): void {
    this.picture.cancel();
    this.lastShownMs = performance.now() - this.shownAt;
    this.block(false);
    this.watchFiles(false);
    this.root.hidden = true;
    this.root.classList.remove("leaving");
    this.leaving = false;
    this.gate = undefined;
  }

  // ไม่รับปุ่มระหว่างจอขึ้น (เหมือนจอแรก): ไม่ส่งเดิน ตี เปิดหน้าต่าง · keyup ผ่านได้ ปุ่มที่ปล่อยระหว่างนี้ไม่ค้าง
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === "F5" || e.key === "F12" || e.target === this.retryButton) return;
    if (e.key === "Tab" && !this.retryButton.hidden) this.retryButton.focus();
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  private block(on: boolean): void {
    if (on === this.blocking) return;
    this.blocking = on;
    if (on) window.addEventListener("keydown", this.onKey, true);
    else window.removeEventListener("keydown", this.onKey, true);
  }

  // ไฟล์ใด ๆ ของหน้าโหลดเสร็จ (แผ่นภาพมอน ฟอนต์ JSON) = เน็ตยังมา ไม่ขึ้นข้อความโหลดนาน
  private watchFiles(on: boolean): void {
    this.files?.disconnect();
    this.files = undefined;
    if (!on || typeof PerformanceObserver === "undefined") return;
    try {
      this.files = new PerformanceObserver(list => {
        if (list.getEntries().some(entry => !isOptionalLoadingResource(entry.name))) this.gate?.touch(performance.now());
      });
      this.files.observe({ type: "resource" });
    } catch {
      this.files = undefined;
    }
  }

  read(): {
    shown: boolean;
    text: string;
    lastShownMs: number;
    badge: string;
    percent: number;
    help: boolean;
    calm: boolean;
    open?: MapCoverOpen;
    openItems?: ArrivalItems;
    openMap?: string;
    /** (G9.95) ของที่เหลือ 0–1 ตอนจอเปิด (1 = ไฟล์ของแมพและภาพหน้าต่างครบ) */
    openRest?: number;
  } {
    return {
      shown: this.isShown,
      text: `${this.label.textContent ?? ""} ${this.name.textContent ?? ""}`.trim(),
      lastShownMs: Math.round(this.lastShownMs),
      badge: this.badge.hidden ? "" : (this.badge.getAttribute("src") ?? ""),
      percent: Math.max(0, this.percent),
      help: this.helpShown,
      calm: this.calmShown,
      ...(this.lastOpen ? { open: this.lastOpen.why, ...(this.lastOpen.items ? { openItems: this.lastOpen.items } : {}), ...(this.lastOpen.mapId ? { openMap: this.lastOpen.mapId } : {}), ...(this.lastOpen.rest !== undefined ? { openRest: Math.round(this.lastOpen.rest * 1000) / 1000 } : {}) } : {}),
    };
  }

  destroy(): void {
    this.picture.cancel();
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.block(false);
    this.watchFiles(false);
    this.root.remove();
  }
}
