// (G7.113 · แชมป์ 23 ธ.ค.) ชี้ของค้างไว้ ~100 ms แล้วกล่องรายละเอียดขึ้นเอง ไม่ต้องคลิก · เมาส์ออก = ปิด
// ตรรกะล้วน (ไม่มี DOM): ui/item-hover.ts ต่อเข้ากับ pointer events ของช่องในกระเป๋า ช่องสวมใส่ ร้าน และคลัง
// - กวาดเมาส์ผ่านเร็ว ๆ ไม่ขึ้น (ต้องค้างครบ delay) จึงไม่กะพริบ
// - นิ้ว (touch) ไม่ใช้ทางนี้ แตะยังทำงานแบบเดิม
// - กดปุ่มค้างแล้วลาก (ลากยาไปแถบลัด) = ปิดกล่องและไม่ขึ้นจนปล่อยปุ่ม · เข้าช่องขณะกดปุ่มค้าง (ลากของผ่าน) ไม่ขึ้น

export const HOVER_DELAY_MS = 100;
/**
 * (G7.113 หัวหน้าตรวจ 23 ธ.ค.) มีกล่องที่คลิกปักหมุดอยู่: ชี้ของชิ้นอื่นค้างนานกว่านี้ กล่องใหม่ถึงแทนที่
 * เมาส์ผ่านช่องข้าง ๆ ระหว่างทางไปกดปุ่มในกล่อง (สวมใส่ ล็อก) จึงไม่ทำให้กล่องที่ปักหมุดหาย
 */
export const HOVER_PINNED_DELAY_MS = 350;

/** เวลาค้างก่อนกล่องขึ้น: มีกล่องปักหมุดอยู่ = 350 ms · ไม่มี = 100 ms */
export function hoverDelay(pinned: boolean): number {
  return pinned ? HOVER_PINNED_DELAY_MS : HOVER_DELAY_MS;
}
/** ระยะเดียวกับการเริ่มลากของแถบลัด (ui/hotbar-drag.ts DRAG_START_PX) */
export const HOVER_DRAG_PX = 6;

/**
 * (G7.113 · แชมป์ 23 ธ.ค. ดูภาพจริง) ขนาดกล่องลอยตามความสูงจอ: 1080 ขึ้นไป = 1 · ต่ำสุด 0.85
 * เดิมต่ำสุด 0.7 ตัวหนังสือที่ 1366 × 768 เล็กกว่ากล่องในกระเป๋า อ่านยาก
 */
export function tipScale(viewHeight: number): number {
  return Math.max(0.85, Math.min(1, viewHeight / 1080));
}

export interface HoverTimers {
  set(fn: () => void, ms: number): unknown;
  clear(id: unknown): void;
}

const realTimers: HoverTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

export interface HoverPointer {
  pointerType: string;
  buttons: number;
  clientX?: number;
  clientY?: number;
}

export class HoverGate {
  private timer: unknown;
  private inside = false;
  private shown = false;
  /** กดปุ่มค้างอยู่บนช่องนี้ (จุดเริ่ม) */
  private press: { x: number; y: number } | undefined;
  private dragged = false;

  constructor(
    private readonly show: () => void,
    private readonly hide: () => void,
    /** ตัวเลข หรือฟังก์ชันที่อ่านตอนเมาส์เข้าช่อง (เช่น hoverDelay(มีกล่องปักหมุด)) */
    private readonly delayMs: number | (() => number) = HOVER_DELAY_MS,
    private readonly timers: HoverTimers = realTimers,
  ) {}

  /** กล่องขึ้นจากการชี้อยู่ไหม (ทดสอบ) */
  get open(): boolean {
    return this.shown;
  }

  enter(e: HoverPointer): void {
    this.inside = true;
    if (e.pointerType === "touch" || e.buttons !== 0) return;
    this.dragged = false;
    this.schedule();
  }

  leave(): void {
    this.inside = false;
    this.press = undefined;
    this.close();
  }

  down(e: HoverPointer): void {
    this.cancelTimer();
    if (e.pointerType === "touch") return;
    this.press = { x: e.clientX ?? 0, y: e.clientY ?? 0 };
  }

  move(e: HoverPointer): void {
    if (!this.press) return;
    if (e.buttons === 0) {
      this.press = undefined;
      return;
    }
    const dx = (e.clientX ?? 0) - this.press.x;
    const dy = (e.clientY ?? 0) - this.press.y;
    if (dx * dx + dy * dy < HOVER_DRAG_PX * HOVER_DRAG_PX) return;
    this.press = undefined;
    this.dragged = true;
    this.close();
  }

  up(): void {
    this.press = undefined;
  }

  /** หน้าต่างปิดหรือของในช่องเปลี่ยน: เลิกรอ ไม่ต้องปิดกล่อง (เจ้าของกล่องปิดเอง) */
  reset(): void {
    this.cancelTimer();
    this.inside = false;
    this.shown = false;
    this.press = undefined;
    this.dragged = false;
  }

  private schedule(): void {
    this.cancelTimer();
    this.timer = this.timers.set(() => {
      this.timer = undefined;
      if (!this.inside || this.press || this.dragged) return;
      this.shown = true;
      this.show();
    }, typeof this.delayMs === "function" ? this.delayMs() : this.delayMs);
  }

  private close(): void {
    this.cancelTimer();
    if (!this.shown) return;
    this.shown = false;
    this.hide();
  }

  private cancelTimer(): void {
    if (this.timer === undefined) return;
    this.timers.clear(this.timer);
    this.timer = undefined;
  }
}

/**
 * (G7.114) ดับเบิลคลิก = คลิกที่ MouseEvent.detail เป็น 2 พอดี · คลิกที่สาม (detail 3) ไม่ส่งซ้ำ
 * จึงได้คำขอเดียวต่อการดับเบิลคลิกหนึ่งครั้ง
 */
export function isDoubleClick(e: { detail: number }): boolean {
  return e.detail === 2;
}
