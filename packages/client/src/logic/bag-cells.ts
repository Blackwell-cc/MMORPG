// (G7.159 G7.160 แชมป์ 31 ธ.ค. 2026) ช่องในกระเป๋าฝั่งหน้าเกม: ขยับทันทีที่ปล่อยมือ แล้วใช้ตำแหน่งที่เซิร์ฟเวอร์ตอบ
// คำสั่งที่ยังไม่ได้คำตอบถูกทำซ้ำบนตำแหน่งจากเซิร์ฟเวอร์ (ทำซ้ำแล้วผลเดิม) กระเป๋าที่ส่งมาระหว่างรอจึงไม่ดีดของกลับ · ไม่มี DOM
import { arrangeCells, moveStack, reconcileCells, type BagArrangeMessage, type BagCells, type BagCellsEvent } from "@upclass/shared/bag-layout.ts";
import type { InventorySnapshot, ItemStack } from "@upclass/shared";

/** ไม่มีคำตอบนานเท่านี้ = เลิกถือคำสั่งนั้น กลับไปใช้ตำแหน่งของเซิร์ฟเวอร์ */
export const ARRANGE_WAIT_MS = 5000;

type Op = { stackId: string; to: number } | { auto: true };

export class BagCellState {
  private base: BagCells | undefined;
  private waiting: Array<{ msg: BagArrangeMessage; at: number }> = [];
  private seq = 0;
  /** เซิร์ฟเวอร์นี้จำตำแหน่งและทิ้งของได้ (ส่ง cells มากับกระเป๋า) */
  remembered = false;

  fromInventory(s: InventorySnapshot): void {
    if (!Array.isArray(s.cells)) return;
    this.remembered = true;
    this.base = new Map(s.stacks.flatMap((stack, i) => ((s.cells![i] ?? -1) >= 0 ? [[stack.stackId, s.cells![i]!] as const] : [])));
  }

  /** คำตอบของคำสั่ง seq: คำสั่งก่อนหน้านั้นรวมอยู่ในตำแหน่งนี้แล้ว */
  fromServer(e: BagCellsEvent): void {
    this.base = new Map(Object.entries(e.cells));
    this.waiting = this.waiting.filter((w) => w.msg.seq > e.seq);
  }

  /** ห้องใหม่: คำสั่งของห้องเดิมทำไปแล้วหรือหายไปแล้ว ตำแหน่งจริงมากับกระเป๋าตอนเข้าห้อง */
  forget(): void {
    this.waiting = [];
  }

  /** true = มีคำสั่งที่เลิกรอ ต้องวาดใหม่ */
  expire(now: number): boolean {
    const before = this.waiting.length;
    this.waiting = this.waiting.filter((w) => now - w.at <= ARRANGE_WAIT_MS);
    return this.waiting.length < before;
  }

  /** ช่องที่แสดงของทุกกอง (ไม่รวมเงิน) · ของที่เพิ่งเก็บได้ช่องว่างแรก */
  cells(stacks: readonly ItemStack[]): BagCells {
    this.base = this.base ? reconcileCells(this.base, stacks.map((s) => s.stackId)) : arrangeCells(stacks);
    let shown: BagCells = new Map(this.base);
    for (const { msg } of this.waiting) shown = apply(shown, msg, stacks);
    return shown;
  }

  /** ทำคำสั่งในเครื่องและคืนข้อความที่ต้องส่ง · เซิร์ฟเวอร์ไม่จำตำแหน่ง = จัดในเครื่องอย่างเดียว ไม่มีข้อความ */
  run(op: Op, stacks: readonly ItemStack[], now: number): BagArrangeMessage | undefined {
    const msg: BagArrangeMessage = { seq: ++this.seq, ...op };
    if (this.remembered) {
      this.waiting.push({ msg, at: now });
      return msg;
    }
    this.base = apply(this.cells(stacks), msg, stacks);
    return undefined;
  }

  /** ส่งไม่ออก: ถอนคำสั่งนั้น */
  undo(seq: number): void {
    this.waiting = this.waiting.filter((w) => w.msg.seq !== seq);
  }
}

function apply(cells: BagCells, op: Op, stacks: readonly ItemStack[]): BagCells {
  if ("auto" in op) return arrangeCells(stacks);
  moveStack(cells, op.stackId, op.to);
  return cells;
}

/** (G7.161) จำนวนที่จะทิ้ง: 1 ถึงที่มี · ไม่ใช่ตัวเลข = 1 */
export function clampQty(text: string, have: number): number {
  const n = Math.floor(Number(text));
  return Number.isFinite(n) ? Math.min(Math.max(1, n), Math.max(1, have)) : 1;
}
