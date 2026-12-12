// แผนที่ใหญ่ (ปุ่ม M เปิด/ปิด, Esc ปิด) · เจ้าของไฟล์: ลูกทีม ค
// หน้าตาชั่วคราว: ใช้สี กรอบ และฟอนต์ Prompt จาก HUD V34 ที่อนุมัติแล้ว (กรอบมินิแมป A) ยังต้องขอกรอบแผนที่ใหญ่จริงจาก Codex
// ภาพแผนที่คือ minimap.png ของแมพ (ทั้งแมพ อัตราส่วนเดียวกับโลก) ป้ายและจุดวางเป็นร้อยละของแมพ ภาพไม่ยืด
import { ensureHudStyle } from "../art/hud/assets.ts";
import { TH } from "../logic/text-th.ts";
import { fitWorldMap, labelsUnderMarks, mapPercent, type WorldMapMarker } from "../logic/world-map.ts";

export interface WorldMapView {
  mapId: string;
  mapName: string;
  width: number;
  height: number;
  imageUrl: string;
  markers: readonly WorldMapMarker[];
}

export interface WorldMapDot {
  id: string;
  x: number;
  y: number;
}

const STYLE_ID = "upclass-world-map-style";
/** ทิศลูกศรตัวเรา (หันขวา) เหมือนลูกศรในมินิแมป A */
const ARROW = `<svg viewBox="-14 -14 28 28" width="30" height="30" aria-hidden="true"><path d="M13 0L-10 -10L-6 0L-10 10Z" fill="#ffe066" stroke="#18231e" stroke-width="2.7" stroke-linejoin="round"/><path d="M9 0L-7 -7L-4 0Z" fill="#fff8c2"/></svg>`;

export class WorldMap {
  private readonly root: HTMLDivElement;
  private readonly frame: HTMLDivElement;
  private readonly title: HTMLSpanElement;
  private readonly port: HTMLDivElement;
  private readonly img: HTMLImageElement;
  private readonly labels: HTMLDivElement;
  private readonly dots: HTMLDivElement;
  private readonly selfMark: HTMLDivElement;
  private readonly otherMarks = new Map<string, HTMLDivElement>();
  /** ตำแหน่งป้ายแต่ละอัน (ร้อยละ) ไว้หาว่าจุดผู้เล่นทับป้ายไหน */
  private labelSpots: Array<{ node: HTMLDivElement; left: number; top: number; below: boolean }> = [];
  private view?: WorldMapView;
  private viewKey = "";
  private facing: 1 | -1 = 1;
  private lastSelfX?: number;
  private lastHost = "";
  private readonly onBackdrop = (e: PointerEvent) => {
    if (e.target === this.root) this.close();
  };
  /**
   * Esc ปิดแผนที่เองด้วย (13 ธ.ค.) ไม่พึ่งปุ่ม ESC ของ Phaser อย่างเดียว:
   * Phaser ไม่นับ Esc ถ้าปุ่มค้างสถานะ "กดอยู่" จากครั้งก่อนที่ keyup หายไป หรือมีตัวอื่นเรียก preventDefault ไปแล้ว
   */
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && !this.root.hidden) this.close();
  };

  constructor(private readonly host: HTMLElement) {
    ensureHudStyle();
    ensureStyle();
    this.root = el("div", "wmap", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-modal", "false");
    this.root.addEventListener("pointerdown", this.onBackdrop);
    window.addEventListener("keydown", this.onKey, true);
    // คลิกบนแผนที่ไม่ส่งต่อไปเป็นการตีในเกม
    this.root.addEventListener("mousedown", (e) => e.stopPropagation());
    this.frame = el("div", "wmap-frame", this.root);
    const head = el("div", "wmap-head", this.frame);
    this.title = el("span", "wmap-title", head);
    const hint = el("span", "wmap-hint", head);
    hint.textContent = TH.worldMap.closeHint;
    const close = el("button", "wmap-close", head);
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", TH.worldMap.closeLabel);
    close.addEventListener("click", () => this.close());
    this.port = el("div", "wmap-port", this.frame);
    this.img = el("img", "wmap-img", this.port);
    this.img.alt = "";
    this.img.decoding = "async";
    el("div", "wmap-dim", this.port);
    this.labels = el("div", "wmap-layer", this.port);
    this.dots = el("div", "wmap-layer", this.port);
    this.selfMark = el("div", "wmap-self", this.dots);
    this.selfMark.innerHTML = ARROW;
    this.selfMark.hidden = true;
    const legend = el("div", "wmap-legend", this.frame);
    legendItem(legend, "wmap-key-self", TH.worldMap.you);
    legendItem(legend, "wmap-key-other", TH.worldMap.others);
    legendItem(legend, "wmap-key-mark", TH.worldMap.landmark);
    legendItem(legend, "wmap-key-exit", TH.worldMap.exit);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** เปิดแผนที่ของแมพนี้ (เปิดอยู่แล้วแต่แมพเปลี่ยน วาดป้ายใหม่) */
  open(view: WorldMapView): void {
    this.setView(view);
    this.root.hidden = false;
    this.lastHost = "";
    this.layout();
  }

  close(): void {
    this.root.hidden = true;
  }

  toggle(view: WorldMapView): void {
    if (this.isOpen) this.close();
    else this.open(view);
  }

  /** ตำแหน่งตัวเราและผู้เล่นอื่น เรียกได้ทุกเฟรม ไม่เปิดอยู่ก็ไม่ทำอะไร */
  update(self: { x: number; y: number } | undefined, others: readonly WorldMapDot[]): void {
    if (!this.isOpen || !this.view) return;
    this.layout();
    const world = this.view;
    if (self) {
      if (this.lastSelfX !== undefined && Math.abs(self.x - this.lastSelfX) >= 0.5) this.facing = self.x > this.lastSelfX ? 1 : -1;
      this.lastSelfX = self.x;
      const p = mapPercent(self, world);
      place(this.selfMark, p.left, p.top);
      this.selfMark.style.setProperty("--flip", String(this.facing));
      this.selfMark.hidden = false;
    } else {
      this.selfMark.hidden = true;
    }
    const seen = new Set<string>();
    for (const o of others) {
      seen.add(o.id);
      let m = this.otherMarks.get(o.id);
      if (!m) {
        m = el("div", "wmap-other", this.dots);
        this.otherMarks.set(o.id, m);
      }
      const p = mapPercent(o, world);
      place(m, p.left, p.top);
    }
    for (const [id, m] of this.otherMarks) {
      if (!seen.has(id)) {
        m.remove();
        this.otherMarks.delete(id);
      }
    }
    // จุดผู้เล่นทับป้าย (เช่นยืนที่จุดเกิด "ลานใบอ่อน"): ยกป้ายขึ้นพร้อมพื้นเข้ม ลูกศรยังอยู่ที่หมุด
    const marks = [...(self ? [mapPercent(self, world)] : []), ...others.map((o) => mapPercent(o, world))];
    const size = { width: this.port.clientWidth, height: this.port.clientHeight };
    const under = labelsUnderMarks(this.labelSpots, marks, size);
    this.labelSpots.forEach((s, i) => s.node.classList.toggle("dodge", under[i] === true));
  }

  /** ข้อมูลไว้ให้สคริปต์ทดสอบอ่าน (ตอนพัฒนา) */
  debug(): { open: boolean; labels: string[]; dodged: string[]; exits: string[]; closedExits: string[]; others: number; self?: { left: number; top: number }; size: { width: number; height: number } } {
    const box = this.port.getBoundingClientRect();
    const left = parseFloat(this.selfMark.style.left);
    const top = parseFloat(this.selfMark.style.top);
    return {
      open: this.isOpen,
      labels: [...this.labels.querySelectorAll(".wmap-name")].map((n) => n.textContent ?? ""),
      dodged: [...this.labels.querySelectorAll(".wmap-label.dodge .wmap-name")].map((n) => n.textContent ?? ""),
      exits: [...this.labels.querySelectorAll(".wmap-label.exit .wmap-name")].map((n) => n.textContent ?? ""),
      // ทางออกที่ติดป้าย "ยังไม่เปิด"
      closedExits: [...this.labels.querySelectorAll(".wmap-label.exit")]
        .filter((n) => n.querySelector(".wmap-closed"))
        .map((n) => n.querySelector(".wmap-name")?.textContent ?? ""),
      others: this.otherMarks.size,
      ...(this.selfMark.hidden ? {} : { self: { left, top } }),
      size: { width: Math.round(box.width), height: Math.round(box.height) },
    };
  }

  destroy(): void {
    this.root.removeEventListener("pointerdown", this.onBackdrop);
    window.removeEventListener("keydown", this.onKey, true);
    this.root.remove();
    this.otherMarks.clear();
  }

  private setView(view: WorldMapView): void {
    const key = `${view.mapId}|${view.imageUrl}|${view.width}|${view.height}|${view.markers.length}`;
    this.view = view;
    if (key === this.viewKey) return;
    this.viewKey = key;
    this.title.textContent = TH.worldMap.title(view.mapName);
    this.img.src = view.imageUrl;
    const nodes = view.markers.map((m) => this.makeLabel(m, view));
    this.labels.replaceChildren(...nodes);
    this.labelSpots = nodes.map((node, i) => ({ node, ...mapPercent(view.markers[i]!, view), below: node.classList.contains("below") }));
    this.lastSelfX = undefined;
  }

  private makeLabel(m: WorldMapMarker, world: { width: number; height: number }): HTMLDivElement {
    const p = mapPercent(m, world);
    const node = el("div", m.exit ? "wmap-label exit" : "wmap-label");
    place(node, p.left, p.top);
    // ป้ายใกล้ขอบแมพหันเข้าด้านใน ไม่ให้ตกขอบ
    if (p.left < 10) node.classList.add("from-left");
    else if (p.left > 90) node.classList.add("from-right");
    if (p.top < 12) node.classList.add("below");
    el("i", "wmap-pin", node);
    const tag = el("span", "wmap-tag", node);
    const name = el("b", "wmap-name", tag);
    name.textContent = m.name;
    if (m.exit && !m.exit.open) {
      const closed = el("small", "wmap-closed", tag);
      closed.textContent = TH.worldMap.notOpen;
    }
    return node;
  }

  /** ขนาดช่องแผนที่ตามพื้นที่จอ คงอัตราส่วนของแมพ */
  private layout(): void {
    const v = this.view;
    if (!v) return;
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    const key = `${w}x${h}|${v.width}x${v.height}`;
    if (key === this.lastHost) return;
    this.lastHost = key;
    const size = fitWorldMap(w, h, v.width / v.height, { chrome: 104, maxWidth: 1_600 });
    this.port.style.width = `${size.width}px`;
    this.port.style.height = `${size.height}px`;
  }
}

function place(node: HTMLElement, left: number, top: number): void {
  node.style.left = `${left}%`;
  node.style.top = `${top}%`;
}

function legendItem(parent: HTMLElement, keyClass: string, text: string): void {
  const item = el("span", "wmap-legend-item", parent);
  el("i", keyClass, item);
  item.append(text);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent?.append(node);
  return node;
}

/** สีจาก HUD V34 (กรอบมินิแมป A, กล่องข้อความ, จุดผู้เล่นในมินิแมป) */
function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.wmap{position:absolute;inset:0;z-index:50;display:grid;place-items:center;background:#06151fa6;font:500 16px Prompt,Tahoma,sans-serif;color:#fff1ce;user-select:none;-webkit-user-select:none}
.wmap[hidden]{display:none!important}
.wmap *{box-sizing:border-box}
.wmap-frame{border:2px solid #dfb463;outline:2px solid #152923;border-radius:16px 7px;box-shadow:0 8px 24px #000a;background:linear-gradient(#255649,#12332e);padding:0 8px 8px}
.wmap-head{display:flex;align-items:center;gap:14px;padding:6px 4px 7px 8px}
.wmap-title{flex:1;min-width:0;font-weight:600;font-size:21px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff1c9}
.wmap-hint{font-size:15px;color:#9bf5c9;white-space:nowrap}
.wmap-close{cursor:pointer;padding:0;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:2px solid #302719;background:#fff1cd;color:#2b352b;font:bold 22px Arial,sans-serif;line-height:1;box-shadow:0 2px #604a2b}
.wmap-close:focus-visible{outline:3px solid #fff2ad}
.wmap-port{position:relative;overflow:hidden;border-radius:9px;border:1px solid #102925;background:#5d7a45}
.wmap-img{position:absolute;inset:0;width:100%;height:100%;display:block}
.wmap-dim{position:absolute;inset:0;background:#0b221824}
.wmap-layer{position:absolute;inset:0;pointer-events:none}
.wmap-label{position:absolute;width:0;height:0}
.wmap-pin{position:absolute;left:-6px;top:-6px;width:12px;height:12px;transform:rotate(45deg);background:#ffe1a0;border:2px solid #36251e;box-shadow:0 1px 3px #000a}
.wmap-label.exit .wmap-pin{left:-8px;top:-8px;width:16px;height:16px;background:#ffae63;border-radius:3px}
.wmap-tag{position:absolute;left:0;bottom:10px;transform:translateX(-50%);display:grid;justify-items:center;width:max-content;max-width:220px;text-align:center;line-height:1.3}
.wmap-label.below .wmap-tag{bottom:auto;top:12px}
.wmap-label.dodge .wmap-tag{bottom:26px}
.wmap-label.below.dodge .wmap-tag{top:28px}
.wmap-label.dodge .wmap-name{padding:0 7px;border-radius:8px;background:#102b2de6;box-shadow:0 1px 3px #0009}
.wmap-label.from-left .wmap-tag{transform:translateX(-12px);justify-items:start;text-align:left}
.wmap-label.from-right .wmap-tag{transform:translateX(calc(-100% + 12px));justify-items:end;text-align:right}
.wmap-name{font-weight:600;font-size:15px;color:#fff6dc;text-shadow:0 1px 2px #102b2d,0 0 4px #102b2d,0 0 8px #102b2d}
.wmap-closed{margin-top:2px;padding:0 8px;border:1.5px solid #ffab58;border-radius:9px;background:#102b2df0;color:#ffae63;font-weight:600;font-size:12px;line-height:1.5}
.wmap-other{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#96f5ed;border:2px solid #0e2b2a;box-shadow:0 0 0 1px #e8fff4}
.wmap-self{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;transform:scaleX(var(--flip,1));filter:drop-shadow(0 1px 2px #000c);z-index:1}
.wmap-self svg{display:block}
.wmap-legend{display:flex;flex-wrap:wrap;gap:6px 18px;padding:7px 6px 0;font-size:14px;color:#cde0d6}
.wmap-legend-item{display:flex;align-items:center;gap:7px}
.wmap-legend i{display:inline-block;flex:none}
.wmap-key-self{width:0;height:0;border-top:7px solid transparent;border-bottom:7px solid transparent;border-left:15px solid #ffe066}
.wmap-key-other{width:12px;height:12px;border-radius:50%;background:#96f5ed;border:2px solid #0e2b2a}
.wmap-key-mark{width:11px;height:11px;transform:rotate(45deg);background:#ffe1a0;border:2px solid #36251e}
.wmap-key-exit{width:13px;height:13px;transform:rotate(45deg);background:#ffae63;border:2px solid #36251e;border-radius:3px}
`;
  document.head.append(style);
}
