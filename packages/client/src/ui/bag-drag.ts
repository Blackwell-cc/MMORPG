// (G7.159 แชมป์ 31 ธ.ค. 2026) ปลายทางของการลากของในกระเป๋า: ช่องใต้นิ้วหรือเมาส์ เน้นช่อง และเลื่อนรายการเมื่อลากไปชิดขอบ
// ตัวลากและภาพที่ตามเมาส์คือ ui/hotbar-drag.ts ตัวเดียวกับลากยาไปแถบลัด

const EDGE_PX = 28;
const SCROLL_STEP_PX = 7;

/** ชิ้นบนสุดของหน้าจอตรงจุดนี้ (ภาพที่ลากอยู่ไม่รับเมาส์ จึงไม่บัง) */
export const topAt = (x: number, y: number): Element | null => document.elementFromPoint(x, y);

export class BagGridDrag {
  private lit: HTMLElement | undefined;
  private scroller: HTMLElement | undefined;
  private step = 0;
  private relight: () => void = () => {};
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly grid: HTMLElement) {}

  private slotAt(x: number, y: number): HTMLElement | undefined {
    const slot = topAt(x, y)?.closest<HTMLElement>(".v88-slot");
    return slot && slot.parentElement === this.grid ? slot : undefined;
  }

  cellAt(x: number, y: number): number | undefined {
    const slot = this.slotAt(x, y);
    return slot ? [...this.grid.children].indexOf(slot) : undefined;
  }

  private light(x: number, y: number, canPlace: boolean): void {
    const slot = canPlace ? this.slotAt(x, y) : undefined;
    if (slot === this.lit) return;
    this.lit?.classList.remove("drop-to");
    slot?.classList.add("drop-to");
    this.lit = slot;
  }

  over(x: number, y: number, canPlace: boolean): void {
    this.light(x, y, canPlace);
    // นิ้วนิ่งขณะรายการเลื่อน: ช่องที่เน้นต้องเป็นช่องที่จะวางจริง
    this.relight = () => this.light(x, y, canPlace);
    this.scroller ??= scrollerOf(this.grid);
    const r = this.scroller?.getBoundingClientRect();
    const near = r && x >= r.left && x <= r.right && y >= r.top - EDGE_PX && y <= r.bottom + EDGE_PX;
    this.step = !near ? 0 : y < r.top + EDGE_PX ? -SCROLL_STEP_PX : y > r.bottom - EDGE_PX ? SCROLL_STEP_PX : 0;
    if (this.step && !this.timer) this.timer = setInterval(() => {
      if (!this.scroller) return;
      this.scroller.scrollTop += this.step;
      this.relight();
    }, 16);
    else if (!this.step) this.stop();
  }

  end(): void {
    this.lit?.classList.remove("drop-to");
    this.lit = this.scroller = undefined;
    this.stop();
  }

  private stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }
}

/** กล่องที่เลื่อนได้จริงรอบรายการ (คอม = ตัวรายการ · มือถือ = เนื้อหน้าต่าง) */
function scrollerOf(node: HTMLElement): HTMLElement | undefined {
  for (let n: HTMLElement | null = node; n; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n;
  }
  return undefined;
}
