// (G15.25 G15.26 · แชมป์ 19 ธ.ค. ทีม G) รูปโปรไฟล์ซ้ายบนกดได้ + ป้ายตัวเลขแต้มที่ยังไม่ใช้
// ป้ายใช้สี ขอบ และมุมโค้งเดียวกับป้ายคำขอเพื่อน (.frd-badge ใน social-ui.ts) ไม่มีภาพใหม่
// ป้ายเป็น DOM ในกลุ่ม HUD ที่ขยายด้วย transform จึงย่อขยายตามขนาด HUD · ไม่รับคลิก (ปุ่มใต้ป้ายกดได้ตามเดิม)
// ขนาดเป็นพิกัดภาพ 1920 ของ HUD (สเกลราว 0.85 ที่ HUD 85%) ตัวเลขบนจอจึงราว 14 px เท่าป้ายคำขอเพื่อน

import type { Box } from "../art/hud/v34-layout.ts";
import { HUD_POINTS_TH, type PointBadges } from "../logic/hud-points.ts";
import { MENU_KEYS } from "../logic/menu-shortcuts.ts";

const STYLE_ID = "upclass-hud-badge-style";

export interface HudBadgeDeps {
  /** ปุ่มโปร่งใสทับกล่องในพิกัดภาพของกลุ่มข้อมูลตัวละคร (CanvasPanel.hit: กันคลิกไม่ให้ถึงเกม) */
  portraitHit(box: Box, label: string): HTMLButtonElement;
  /** ชั้นของกลุ่มข้อมูลตัวละครและจุดยึด (พิกัดภาพ) */
  statusLayer: HTMLElement;
  statusAnchor: { x: number; y: number };
  /** ชั้นของเมนู 4 × 2 จุดยึด และช่องปุ่มสกิล (พิกัดภาพ) */
  menuLayer: HTMLElement;
  menuAnchor: { x: number; y: number };
  skillCell: Box;
  onPortrait(): void;
}

/** วงรูปโปรไฟล์ (art-hud drawStatus: กึ่งกลาง 76, 78 รัศมี 56) */
export const PORTRAIT_BOX: Box = { x: 20, y: 22, w: 112, h: 112 };

export class HudBadges {
  readonly portrait: HTMLButtonElement;
  private readonly stat: HTMLElement;
  private readonly skill: HTMLElement;
  private now: PointBadges = { stat: "", skill: "" };

  constructor(private readonly deps: HudBadgeDeps) {
    ensureStyle();
    this.portrait = deps.portraitHit(PORTRAIT_BOX, HUD_POINTS_TH.portrait);
    this.portrait.classList.add("ahud-portrait");
    this.portrait.dataset.hud = "portrait";
    // (G15.30) C opens the same page: shown in the hint like the menu buttons
    this.portrait.setAttribute("aria-keyshortcuts", MENU_KEYS.character);
    this.portrait.addEventListener("click", () => deps.onPortrait());
    // คลิกขวาที่รูป: ไม่เปิดเมนูเบราว์เซอร์ ไม่ส่งให้เกม (คลิกขวาที่พื้น = เดิน)
    this.portrait.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    // มุมขวาบนของวงรูป
    this.stat = badge(deps.statusLayer, PORTRAIT_BOX.x + PORTRAIT_BOX.w - 14 - deps.statusAnchor.x, PORTRAIT_BOX.y + 12 - deps.statusAnchor.y, "stat");
    // มุมขวาบนของช่องสกิล (ตำแหน่งเดียวกับกุญแจของเมนูที่ยังไม่เปิด)
    const c = deps.skillCell;
    this.skill = badge(deps.menuLayer, c.x + 74 - deps.menuAnchor.x, c.y + 6 - deps.menuAnchor.y, "skill");
    this.set(this.now);
  }

  /** อัปเดตทั้งสองป้าย ("" = ซ่อน) · ชื่อปุ่ม (aria-label) คงเดิม ตัวเลขอยู่ในคำแนะนำเมื่อชี้ (title) */
  set(p: PointBadges): void {
    if (p.stat === this.now.stat && p.skill === this.now.skill && this.portrait.title) return;
    this.now = { ...p };
    show(this.stat, p.stat);
    show(this.skill, p.skill);
    const name = `${HUD_POINTS_TH.portrait} (${MENU_KEYS.character})`;
    this.portrait.title = p.stat ? `${name} · ${HUD_POINTS_TH.statLeft(p.stat)}` : name;
  }

  /** สำหรับสคริปต์ทดสอบ: ตัวเลขที่แสดงและกล่องบนจอ */
  read() {
    const box = (n: HTMLElement) => {
      if (n.hidden || n.offsetParent === null) return null;
      const r = n.getBoundingClientRect();
      return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
    };
    const one = (n: HTMLElement) => ({ text: n.hidden ? "" : (n.textContent ?? ""), shown: !n.hidden, box: box(n) });
    return { stat: one(this.stat), skill: one(this.skill), portrait: { box: box(this.portrait), label: this.portrait.getAttribute("aria-label") ?? "", title: this.portrait.title } };
  }
}

function badge(layer: HTMLElement, cx: number, cy: number, kind: "stat" | "skill"): HTMLElement {
  const b = document.createElement("b");
  b.className = `ahud-badge ahud-badge-${kind}`;
  b.dataset.badge = kind;
  b.setAttribute("aria-hidden", "true");
  b.style.left = `${cx}px`;
  b.style.top = `${cy}px`;
  b.hidden = true;
  layer.append(b);
  return b;
}

function show(b: HTMLElement, text: string): void {
  if (b.textContent !== text) b.textContent = text;
  b.hidden = text === "";
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  // สีและขอบเดียวกับ .frd-badge (ป้ายคำขอเพื่อน) · ขนาดคูณ 1.2 เพราะกลุ่ม HUD ย่อราว 0.85
  style.textContent = `
.ahud-badge{position:absolute;transform:translate(-50%,-50%);box-sizing:border-box;padding:0 6px;border-radius:20px;background:#bd432d;color:#fff;font:600 17px/24px Prompt,Tahoma,sans-serif;min-width:26px;text-align:center;border:1px solid #8c321b;pointer-events:none;white-space:nowrap;font-variant-numeric:tabular-nums}
.ahud-badge[hidden]{display:none}
.ahud-hit.ahud-portrait{border-radius:50%}
`;
  document.head.appendChild(style);
}
