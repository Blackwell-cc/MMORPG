// (G2.21) จัดช่องลัดด้วยนิ้ว: แตะสกิลหรือยา แล้วแตะช่อง (G2.27 เลือกหน้า 1 / 2 ได้) · แตะช่องเดิมซ้ำหรือปุ่มเอาออก = เอาออก · เจ้าของไฟล์: แชมป์
// แทนการลากบนจอเล็ก · ผลการวางไปทางเดียวกับการลาก (host.drop) ฉากตัดสินว่าวางได้ไหมและบอกผู้เล่นเอง
import { BAR_KEYS, BAR_PAGES, barKeyOf, barPageOf, barSlot, type BarPage } from "@upclass/shared/hotbar.ts";
import { HOTBAR_KEYS, slotText, type ItemSlotFace, type SkillSlotFace } from "../logic/hotbar-items.ts";
import { TH } from "../logic/text-th.ts";
import { slotTap } from "../logic/touch-slots.ts";
import { itemIconImage, type DragSource } from "./hotbar-drag.ts";

export interface TouchPickHost {
  faces(): { skills: ReadonlyMap<string, SkillSlotFace>; items: ReadonlyMap<string, ItemSlotFace> };
  icon(skillId: string, px: number): HTMLElement | undefined;
  name(source: DragSource): string;
  drop(source: DragSource, to: string | undefined): void;
  /** หน้าต่างที่เปิดแถบนี้ยังเปิดอยู่ไหม */
  open(): boolean;
}

const STYLE_ID = "upclass-touch-slots-style";
const CSS = `
.tslots{position:fixed;left:calc(env(safe-area-inset-left,0px) + 6px);bottom:calc(env(safe-area-inset-bottom,0px) + 6px);z-index:2147483600;box-sizing:border-box;max-width:calc(100vw - 12px);padding:8px 10px 10px;border:2px solid #dfb463;border-radius:14px;background:#102b2df5;box-shadow:0 0 0 2px #152923,0 6px 18px #000a;color:#fff1ce;font:500 14px Prompt,"Leelawadee UI",Tahoma,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.tslots[hidden]{display:none}
.tslots-top{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.tslots-top span{flex:1;min-width:0;line-height:1.3}
.tslots button{box-sizing:border-box;min-width:44px;height:44px;padding:0;border:2px solid #dfb46399;border-radius:10px;background:#24504a;color:inherit;font:inherit;position:relative}
.tslots-top button{padding:0 12px}
.tslots-pages{display:flex;gap:6px}
.tslots-pages button[aria-pressed=true]{background:#e2b04c;border-color:#fff1ce;color:#2b2118;font-weight:700}
.tslots button:focus-visible{outline:3px solid #fff2ad;outline-offset:2px}
.tslots-row{display:grid;grid-template-columns:repeat(10,46px);gap:6px;justify-content:center}
@media (max-width:840px){.tslots-row{grid-template-columns:repeat(5,56px)}}
/* แนวนอนอยู่ซ้ายบนผังสกิล แนวตั้งอยู่เหนือปุ่มวางแต้มและยืนยัน: ไม่บังปุ่มอัปสกิล */
@media (orientation:portrait){.tslots{left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 114px)}}
.tslots-row button{height:46px;overflow:hidden}
.tslots-row button.on{border-color:#b8ff9c;box-shadow:0 0 10px 2px #8fe36c}
.tslots-row img,.tslots-row canvas{position:absolute;inset:2px;width:calc(100% - 4px)!important;height:calc(100% - 4px)!important;object-fit:contain}
.tslots-row b{position:absolute;left:2px;top:0;min-width:15px;border-radius:5px;background:#fff1ce;color:#2b2118;font-size:12px;line-height:15px;text-align:center}
`;

export class TouchSlotPicker {
  private readonly root = document.createElement("div");
  private readonly label = document.createElement("span");
  private readonly removeBtn = document.createElement("button");
  /** ปุ่มเลขของแถว (ช่องจริงตามหน้าที่เลือก) */
  private readonly slots = new Map<(typeof BAR_KEYS)[number], HTMLButtonElement>();
  private readonly tabs: HTMLButtonElement[] = [];
  private page: BarPage = 0;
  private source: DragSource | undefined;
  private faceKey = "";

  constructor(private readonly host: TouchPickHost) {
    if (!document.getElementById(STYLE_ID)) {
      const s = document.createElement("style");
      s.id = STYLE_ID;
      s.textContent = CSS;
      document.head.append(s);
    }
    this.root.className = "tslots";
    this.root.hidden = true;
    this.root.setAttribute("role", "group");
    this.root.setAttribute("aria-label", TH.touch.slots.title);
    const top = document.createElement("div");
    top.className = "tslots-top";
    this.label.setAttribute("aria-live", "polite");
    this.removeBtn.type = "button";
    this.removeBtn.textContent = TH.touch.slots.remove;
    this.removeBtn.addEventListener("click", () => {
      const s = this.source;
      if (s && "key" in s) this.host.drop(s, undefined);
      this.source = undefined;
      this.paint();
    });
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "✕";
    close.setAttribute("aria-label", TH.touch.slots.close);
    close.addEventListener("click", () => this.close());
    const pages = document.createElement("div");
    pages.className = "tslots-pages";
    for (const page of BAR_PAGES) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = String(page + 1);
      b.dataset.touchPage = String(page);
      b.setAttribute("aria-label", TH.touch.slots.page(page + 1));
      b.addEventListener("click", () => {
        this.page = page;
        this.faceKey = "";
        this.paint();
      });
      pages.append(b);
      this.tabs.push(b);
    }
    top.append(pages, this.label, this.removeBtn, close);
    const row = document.createElement("div");
    row.className = "tslots-row";
    for (const key of BAR_KEYS) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.touchSlot = key;
      b.addEventListener("click", () => this.tap(barSlot(this.page, key)));
      row.append(b);
      this.slots.set(key, b);
    }
    this.root.append(top, row);
    // ไม่ให้เกมและหน้าต่างข้างหลังนับเป็นคลิกนอกกรอบ
    for (const type of ["pointerdown", "mousedown", "touchstart"]) this.root.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    document.body.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** แตะสกิลในผังหรือยาในกระเป๋า */
  pick(source: DragSource): void {
    this.source = source;
    if ("key" in source) this.page = barPageOf(source.key);
    // หน้าต่างแบบ dialog อยู่ชั้นบนสุดของเบราว์เซอร์ แถบต้องอยู่ข้างในถึงจะเห็น
    (document.querySelector("dialog[open]") ?? document.body).append(this.root);
    this.root.hidden = false;
    this.faceKey = "";
    this.paint();
  }

  close(): void {
    this.root.hidden = true;
    this.source = undefined;
  }

  /** เรียกทุกเฟรม */
  update(): void {
    if (this.root.hidden) return;
    if (!this.host.open()) this.close();
    else this.paint();
  }

  destroy(): void {
    this.root.remove();
  }

  private tap(key: string): void {
    const act = slotTap(this.source, key, this.sourceAt(key));
    if (act.drop) this.host.drop(act.drop.source, act.drop.to);
    this.source = act.next;
    this.faceKey = "";
    this.paint();
  }

  private sourceAt(key: string): DragSource | undefined {
    const { skills, items } = this.host.faces();
    const skill = skills.get(key);
    if (skill) return { from: "skillSlot", key, skillId: skill.skillId };
    const item = items.get(key);
    return item ? { from: "slot", key, itemTypeId: item.itemTypeId } : undefined;
  }

  private paint(): void {
    const s = this.source;
    const picked = s && "key" in s ? s.key : undefined;
    const now = JSON.stringify([s, HOTBAR_KEYS.map((k) => this.sourceAt(k))]);
    if (now === this.faceKey) return;
    this.faceKey = now;
    this.tabs.forEach((b, page) => b.setAttribute("aria-pressed", String(page === this.page)));
    this.label.textContent = !s ? TH.touch.slots.idle : picked ? TH.touch.slots.move(this.host.name(s)) : TH.touch.slots.put(this.host.name(s));
    this.removeBtn.hidden = !picked;
    for (const [barKey, b] of this.slots) {
      const key = barSlot(this.page, barKey);
      const at = this.sourceAt(key);
      b.classList.toggle("on", key === picked);
      b.setAttribute("aria-label", TH.touch.slots.slot(slotText(key), at ? this.host.name(at) : undefined));
      const num = document.createElement("b");
      num.textContent = barKeyOf(key);
      b.replaceChildren(...this.art(at), num);
    }
  }

  private art(at: DragSource | undefined): Node[] {
    if (!at) return [];
    const icon = "skillId" in at ? this.host.icon(at.skillId, 46) : itemIconImage(at.itemTypeId, () => { this.faceKey = ""; })?.cloneNode();
    return icon ? [icon] : [];
  }
}
