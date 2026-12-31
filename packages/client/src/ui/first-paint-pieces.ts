// (G18.119 G18.120 แชมป์ 31 ธ.ค. 2026) ชิ้นตัวอย่างเล็ก ๆ วางใต้จอโหลดแรกไม่กี่เฟรมแล้วเอาออก (พร้อมขั้นแถบลัดของ logic/window-warm.ts)
// ทำไม: Chrome สร้างตัววาดของการ์ดจอตอนเห็นการวาดแบบนั้นครั้งแรก และทั้งจอค้างรอ · แบบที่ยังไม่มีใครวาดตอนจอโหลด (จาก trace):
//   1. วงคูลดาวน์ของปุ่มสัมผัส (.tctl-cd) และเงาบนไอคอนบัฟ (.ahud-buff) ไล่สีรอบวง: กดสกิลแรกบนมือถือค้าง 0.23 วินาที ทุกอาชีพ
//   2. ช่องไอคอนเป้าหมายในหน้ารายละเอียดเควส (.qo-icon ไล่สีวงกลมในกรอบมุมโค้งที่มีขอบ): เปิดเควสแรกบนคอมค้าง 0.15–0.35 วินาที
//   3. ป้าย EXP ในหน้าเดียวกัน (.qo-exp เงาด้านใน): 15–25 ms
// ไม่มีปุ่ม ภาพ หรือข้อความ: ไม่จับโฟกัส ไม่มีเสียง ไม่โหลดไฟล์ ไม่ส่งอะไรไปเซิร์ฟเวอร์
// เจอการวาดแบบใหม่ที่ค้าง: หาชิ้นด้วย tools/e2e/first-use.mjs --trace และ tools/e2e/pipeline-probe.mjs แล้วเพิ่มที่นี่
import type { SceneWindow } from "../logic/window-warm.ts";
import "./quest-offer.css";

function piece(parent: HTMLElement, cls: string, style = ""): HTMLElement {
  const el = document.createElement("div");
  el.className = cls;
  el.style.cssText = style;
  parent.append(el);
  return el;
}

export class FirstPaintPieces {
  private root: HTMLElement | undefined;

  constructor(private readonly host: HTMLElement) {}

  get isOpen(): boolean {
    return this.root !== undefined;
  }

  /** วางชิ้นตัวอย่างไว้ตลอดช่วงที่หน้าต่างนี้เปิดเตรียมอยู่ (ไม่เพิ่มขั้นและเฟรมให้จอโหลด) */
  alongside(win: SceneWindow): SceneWindow {
    return {
      open: () => { this.open(); win.open(); },
      close: () => { this.close(); win.close(); },
      isOpen: () => win.isOpen(),
    };
  }

  open(): void {
    if (this.root) return;
    const root = piece(this.host, "first-paint-pieces", "position:absolute;left:40px;top:40px;pointer-events:none");
    root.setAttribute("aria-hidden", "true");
    piece(root, "", "width:60px;height:60px;border-radius:50%;background:conic-gradient(#030812b8 .4turn,transparent 0)");
    const page = piece(root, "quest-offer", "width:240px");
    piece(page, "qo-icon");
    piece(page, "qo-badge qo-exp");
    this.root = root;
  }

  close(): void {
    this.root?.remove();
    this.root = undefined;
  }
}
