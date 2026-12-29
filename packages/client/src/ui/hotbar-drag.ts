// ร้านยารอบ 2: ลากยาจากกระเป๋าไปวางช่องลัด 1–8 (G2.12) และลากออกจากช่อง · เพิ่มโดยหัวหน้า 14 ธันวาคม 2026 (เจ้าของเลือก)
// แยกจาก art-hud (ทีม ค) ให้ HUD แก้แค่จุดเชื่อม: HUD บอกว่าช่องไหนอยู่ใต้เมาส์ ที่นี่ทำภาพที่ลากตามเมาส์และตัดสินว่าวางหรือยกเลิก
// เริ่มลากเมื่อขยับเกิน DRAG_START_PX (คลิกเฉย ๆ ยังเปิดรายละเอียดของ/คำอธิบายช่องเหมือนเดิม) · ภาพไอคอนเดิม (V93) ไม่มีภาพใหม่
// (ลูกทีม ง เฟส 2) ลากสกิลได้ด้วย: จากหน้าต่างสกิล (ทีม ค ทำ เรียก beginSkillDrag) หรือจากช่องลัดที่มีสกิล
// ภาพที่ลากของสกิล = ไอคอนเดิมบนแผ่นไอคอน HUD ที่ HUD วาดให้ (host.ghostFor) ไม่มีภาพใหม่
import { pickItemIcon } from "../art/ui/item-art.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { TAP } from "../logic/touch-tap.ts";

const DRAG_START_PX = 6;
const GHOST_PX = 52;
const NATIVE_DRAG = ["dragstart", "selectstart", "contextmenu"] as const;

/**
 * ลากมาจากไหน: กระเป๋า หรือช่องลัดที่มียาอยู่
 * (เฟส 2) "skill" = หน้าต่างสกิล · "skillSlot" = ช่องลัดที่มีสกิลอยู่
 */
export type DragSource =
  | { from: "bag"; itemTypeId: string }
  | { from: "slot"; key: string; itemTypeId: string }
  | { from: "skill"; skillId: string }
  | { from: "skillSlot"; key: string; skillId: string };

/** ลากยาอยู่ไหม (ทางเดิมของร้านยารอบ 2) */
export function isItemSource(s: DragSource): s is Extract<DragSource, { itemTypeId: string }> {
  return s.from === "bag" || s.from === "slot";
}

export interface HotbarDragHost {
  /** ช่องลัดใต้จุดนี้บนจอ (ช่องของหน้าที่เปิดอยู่) · ไม่มี = undefined */
  slotAt(clientX: number, clientY: number): string | undefined;
  /** (G2.27) กำลังลากผ่านจุดนี้: ผ่านปุ่มหน้า = เปิดหน้านั้น คืน true (ปล่อยตรงนั้น = ยกเลิก ไม่เอาของออก) */
  over?(clientX: number, clientY: number): boolean;
  /** ปล่อยแล้ว: to = ช่องที่วาง (undefined = ปล่อยนอกช่อง) */
  drop(source: DragSource, to: string | undefined): void;
  /** (เฟส 2) ภาพที่ลากของสกิล (ไอคอนจากแผ่นไอคอน HUD) · ไม่มี = กล่องว่าง */
  ghostFor?(source: DragSource, px: number): HTMLElement | undefined;
  /** (G2.21) จอสัมผัส: แตะแทนการลาก (เลือกช่องต่อใน ui/touch-slots.ts) */
  tapped?(source: DragSource): void;
}

/** D2 owns pointer capture and the single item ghost. Share hit testing and the drop callback with V88. */
export interface ShopHotbar {
  drop(x: number, y: number): boolean;
  close(): void;
}

export class HotbarDrag {
  private live: { source: DragSource; pointerId: number; x0: number; y0: number; ghost?: HTMLElement } | undefined;

  constructor(
    private readonly parent: HTMLElement,
    private readonly host: HotbarDragHost,
  ) {}

  /** Temporarily float the live HUD above the full-screen shop without copying any shortcuts. */
  showForShop(itemTypeId: string, bar: HTMLElement, overlay: HTMLElement): ShopHotbar {
    const next = bar.nextSibling;
    overlay.append(bar);
    overlay.ownerDocument.addEventListener("mousemove", this.hideMoveFromGame, true);
    let active = true;
    return {
      drop: (x, y) => {
        if (!active) return false;
        const key = this.host.slotAt(x, y);
        if (!key) return false;
        this.host.drop({ from: "bag", itemTypeId }, key);
        return true;
      },
      close: () => {
        if (!active) return;
        active = false;
        overlay.ownerDocument.removeEventListener("mousemove", this.hideMoveFromGame, true);
        this.parent.insertBefore(bar, next?.parentNode === this.parent ? next : null);
      },
    };
  }

  get dragging(): boolean {
    return this.live?.ghost !== undefined;
  }

  /**
   * (เฟส 2) API ให้หน้าต่างสกิลของทีม ค: เรียกจาก pointerdown บนสกิลในหน้าต่าง (ปุ่มซ้าย)
   * ลากเกิน 6 px แล้วมีภาพตามเมาส์ · ปล่อยบนช่อง 1–8 = วาง (ฉากตัดสินว่าวางได้ไหม) · ปล่อยนอกช่อง = ไม่มีอะไรเปลี่ยน
   * คลิกเฉย ๆ (ไม่ลาก) ไม่กินคลิก หน้าต่างยังเปิดรายละเอียดได้ตามปกติ
   */
  beginSkillDrag(skillId: string, e: PointerEvent): void {
    this.begin(e, { from: "skill", skillId });
  }

  /** เรียกจาก pointerdown ของช่องกระเป๋าหรือช่องลัด (ปุ่มซ้ายเท่านั้น) */
  begin(e: PointerEvent, source: DragSource): void {
    // (G2.20) นิ้วที่สองไม่แทรกลากของนิ้วแรก · กดหลักใหม่ = ลากเก่าจบแล้วแน่ (ปล่อยนอกหน้าต่างหรือ pointerup หาย) ทิ้งแล้วเริ่มใหม่
    if (e.button !== 0 || (this.live && e.isPrimary === false)) return;
    this.cancel();
    if (e.pointerType === "touch" && this.host.tapped && touchMode()) return this.watchTap(e, source);
    this.live = { source, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY };
    document.addEventListener("mousemove", this.hideMoveFromGame, true);
    document.addEventListener("pointermove", this.onMove, true);
    document.addEventListener("pointerup", this.onUp, true);
    document.addEventListener("pointercancel", this.onUp, true);
    for (const type of NATIVE_DRAG) document.addEventListener(type, this.stopNative, true);
    document.addEventListener("visibilitychange", this.onLost);
    window.addEventListener("blur", this.onLost);
  }

  /** (G2.21) นิ้วแตะแล้วปล่อยที่เดิมไม่นาน = เลือก · เลื่อนหน้าหรือกดค้างดูรายละเอียด = ไม่ใช่ */
  private watchTap(e: PointerEvent, source: DragSource): void {
    const at = performance.now();
    const done = (u: PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      document.removeEventListener("pointerup", done, true);
      document.removeEventListener("pointercancel", done, true);
      if (u.type !== "pointerup" || performance.now() - at >= TAP.holdMs || Math.hypot(u.clientX - e.clientX, u.clientY - e.clientY) > TAP.slop) return;
      // หลังคลิกของหน้าต่าง: รายละเอียดเปิดก่อน แล้วแถบช่องขึ้นทับด้านล่าง
      setTimeout(() => this.host.tapped?.(source), 0);
    };
    document.addEventListener("pointerup", done, true);
    document.addEventListener("pointercancel", done, true);
  }

  cancel(): void {
    const d = this.live;
    this.live = undefined;
    d?.ghost?.remove();
    document.removeEventListener("mousemove", this.hideMoveFromGame, true);
    document.removeEventListener("pointermove", this.onMove, true);
    document.removeEventListener("pointerup", this.onUp, true);
    document.removeEventListener("pointercancel", this.onUp, true);
    for (const type of NATIVE_DRAG) document.removeEventListener(type, this.stopNative, true);
    document.removeEventListener("visibilitychange", this.onLost);
    window.removeEventListener("blur", this.onLost);
  }

  /**
   * (ลูกทีม ง เฟส 2) ระหว่างลาก เมาส์ขยับพร้อมปุ่มซ้ายค้าง: Phaser อ่านปุ่มจาก mousemove แล้วนับเป็น "กดค้างตี" (ลากผ่านทุ่ง = ฟันรัว)
   * ทำเครื่องหมายว่าจัดการแล้ว Phaser จะข้าม event นั้น (MouseManager เช็ก defaultPrevented) · ผู้ฟังอื่นยังได้ event ตามปกติ
   */
  private readonly hideMoveFromGame = (e: MouseEvent): void => {
    e.preventDefault();
  };

  /** (G2.20) เบราว์เซอร์ลากรูปเอง เลือกตัวหนังสือ หรือเปิดเมนูกดค้าง = แย่งนิ้ว/เมาส์ไปกลางทาง */
  private readonly stopNative = (e: Event): void => {
    e.preventDefault();
  };

  /** (G2.20) สลับหน้าต่างหรือแท็บกลางทาง: ไม่มี pointerup ตามมา ยกเลิก ไม่มีอะไรเปลี่ยน */
  private readonly onLost = (): void => this.cancel();

  private readonly onMove = (e: PointerEvent): void => {
    const d = this.live;
    if (!d || e.pointerId !== d.pointerId) return;
    // (G2.20) ปุ่มไม่ได้กดอยู่แล้ว = ปล่อยไปตอนอยู่นอกหน้าต่าง
    if (e.buttons === 0) return this.cancel();
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < DRAG_START_PX) return;
      d.ghost = this.makeGhost(d.source);
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX - GHOST_PX / 2}px,${e.clientY - GHOST_PX / 2}px)`;
    this.host.over?.(e.clientX, e.clientY);
    d.ghost.dataset.over = this.host.slotAt(e.clientX, e.clientY) ? "1" : "";
  };

  private readonly onUp = (e: PointerEvent): void => {
    const d = this.live;
    if (!d || e.pointerId !== d.pointerId) return;
    const dragged = d.ghost !== undefined;
    this.cancel();
    if (!dragged || e.type !== "pointerup") return;
    // ลากแล้วปล่อย: คลิกที่ตามมา (ถ้ามี) ไม่ต้องเปิดรายละเอียดของหรือคำอธิบายช่อง
    swallowNextClick();
    if (this.host.over?.(e.clientX, e.clientY)) return;
    this.host.drop(d.source, this.host.slotAt(e.clientX, e.clientY));
  };

  private makeGhost(source: DragSource): HTMLElement {
    const g = document.createElement("div");
    g.className = "hotbar-drag-ghost";
    if (isItemSource(source)) g.dataset.item = source.itemTypeId;
    else g.dataset.skill = source.skillId;
    Object.assign(g.style, {
      position: "fixed",
      left: "0",
      top: "0",
      width: `${GHOST_PX}px`,
      height: `${GHOST_PX}px`,
      pointerEvents: "none",
      zIndex: "2147483647",
      opacity: "0.85",
      filter: "drop-shadow(0 3px 4px rgba(0,0,0,.5))",
    });
    const art = isItemSource(source) ? undefined : this.host.ghostFor?.(source, GHOST_PX);
    if (art) g.append(art);
    const pick = isItemSource(source) ? pickItemIcon(source.itemTypeId, GHOST_PX, 64) : undefined;
    if (pick?.kind === "art") {
      const img = document.createElement("img");
      img.src = pick.url;
      img.alt = "";
      Object.assign(img.style, { width: "100%", height: "100%", objectFit: "contain" });
      g.append(img);
    }
    // (G4.19 แชมป์ 19 ธ.ค.) ภาพที่ลากอยู่บนสุดเหนือทุกหน้าต่าง: วางที่ body ไม่ใช่ใน HUD
    // HUD (.ahud z-index 1) เป็นชั้นของตัวเอง z-index ของภาพที่อยู่ข้างในจึงสูงได้แค่ในชั้น HUD หน้าต่างสกิล/กระเป๋าที่อยู่นอก HUD ทับภาพตอนลาก
    (this.parent.ownerDocument.body ?? this.parent).append(g);
    return g;
  }
}

function swallowNextClick(): void {
  const stop = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener("click", stop, { capture: true, once: true });
  // ไม่มีคลิกตามมา (ปล่อยคนละที่กับที่กด): เลิกดักหลังเฟรมนี้
  setTimeout(() => document.removeEventListener("click", stop, { capture: true }), 0);
}

/** ภาพไอคอนสำหรับวาดลง canvas ของแถบลัด (โหลดครั้งเดียวต่อชนิด) · onLoad เรียกเมื่อโหลดเสร็จ ให้ HUD วาดใหม่ */
const iconCache = new Map<string, HTMLImageElement>();
export function itemIconImage(itemTypeId: string, onLoad: () => void): HTMLImageElement | undefined {
  const found = iconCache.get(itemTypeId);
  if (found) return found.complete && found.naturalWidth > 0 ? found : undefined;
  const pick = pickItemIcon(itemTypeId, 64, 64);
  if (pick.kind !== "art") return undefined;
  const img = new Image();
  img.decoding = "async";
  img.addEventListener("load", onLoad, { once: true });
  img.src = pick.url;
  iconCache.set(itemTypeId, img);
  return undefined;
}
