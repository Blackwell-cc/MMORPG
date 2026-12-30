// หน้าต่างคลังแบบ A (G8.19 · แชมป์ 16 ธันวาคม 2026) · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้)
// ภาพที่เจ้าของเลือก: previews/storage-ui/A.jpg (coord/visual-handoff-storage.md) คลังซ้าย กระเป๋าขวา แต่ละฝั่งมีช่องค้นหาและหมวดของตัวเอง
// ค้นหาและกรองแล้วทุกช่องยังอ้างเลขช่องคลังจริง (StoredStack.slot) หรือรหัสกองจริง (stackId) ไม่ใช่ลำดับที่แสดง
// "ทั้งหมด" ย้ายเฉพาะของที่ตรงกับคำค้นและหมวดที่เลือกอยู่ · ของที่ล็อกข้ามเสมอ · เซิร์ฟเวอร์ตัดสินผลจริงทุกคำขอ
import type { StorageSnapshot, StoredStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { v88CategoryOf, type V88Category } from "./bag-v88.ts";
import type { BulkKind } from "./storage-bulk.ts";
import { depositCheck } from "./storage.ts";

/** คำค้นและหมวดของฝั่งหนึ่ง (คลังหรือกระเป๋า แยกกัน) */
export interface StorageFilter {
  query: string;
  category: V88Category;
}

export const NO_FILTER: StorageFilter = { query: "", category: "all" };

/** ช่องในกริดตามภาพ A: 8 คอลัมน์ เห็น 5 แถว (40 ช่อง) ที่เหลือเลื่อนดู */
export const STORAGE_GRID_COLUMNS = 8;
export const STORAGE_GRID_ROWS = 5;

export function isFiltering(f: StorageFilter): boolean {
  return f.category !== "all" || f.query.trim() !== "";
}

/** ของชนิดนี้ (ชื่อนี้) ตรงกับคำค้นและหมวดไหม · ค้นแบบมีคำนี้อยู่ในชื่อ ไม่สนตัวพิมพ์ */
export function matchesFilter(itemTypeId: string, name: string, f: StorageFilter): boolean {
  if (f.category !== "all" && v88CategoryOf(itemTypeId) !== f.category) return false;
  const q = f.query.trim().toLocaleLowerCase("th");
  return !q || name.toLocaleLowerCase("th").includes(q);
}

/** ช่องคลัง 1 ช่องที่วาด · stack ว่าง = ช่องว่าง */
export interface StorageCell {
  stack?: StoredStack;
}

/**
 * ช่องคลังที่วาด: ไม่กรอง = ทุกช่องตามเลขช่องจริง 0..maxSlots-1 (ช่องว่างคงตำแหน่ง)
 * กรอง = เฉพาะช่องที่ตรง เรียงตามเลขช่อง แล้วเติมช่องว่างให้ครบอย่างน้อย 5 แถว
 */
export function storageGridCells(s: StorageSnapshot, f: StorageFilter, nameOf: (itemTypeId: string) => string): StorageCell[] {
  const sorted = [...s.stacks].filter((st) => st.slot >= 0 && st.slot < s.maxSlots).sort((a, b) => a.slot - b.slot);
  if (!isFiltering(f)) {
    const cells: StorageCell[] = Array.from({ length: Math.max(0, s.maxSlots) }, () => ({}));
    for (const st of sorted) cells[st.slot] = { stack: st };
    return padCells(cells);
  }
  return padCells(sorted.filter((st) => matchesFilter(st.itemTypeId, nameOf(st.itemTypeId), f)).map((stack) => ({ stack })));
}

/** กองในกระเป๋าที่แสดงในหน้าต่างคลัง (ไม่รวมเงิน) ตามลำดับเดิมของกระเป๋า แล้วกรอง */
export function bagGridLines<T extends { stackId: string; itemTypeId?: string; name: string }>(lines: readonly T[], f: StorageFilter): T[] {
  return lines.filter((l) => (l.itemTypeId ?? "") !== ITEM.coin && matchesFilter(l.itemTypeId ?? "", l.name, f));
}

/** จำนวนช่องที่วาด: อย่างน้อย 5 แถว และเต็มแถวเสมอ */
export function gridCellCount(filled: number): number {
  const min = STORAGE_GRID_COLUMNS * STORAGE_GRID_ROWS;
  return Math.max(min, Math.ceil(filled / STORAGE_GRID_COLUMNS) * STORAGE_GRID_COLUMNS);
}

function padCells(cells: StorageCell[]): StorageCell[] {
  const want = gridCellCount(cells.length);
  while (cells.length < want) cells.push({});
  return cells;
}

/** ของที่ "ทั้งหมด" จะย้าย: move = จำนวนกองที่จะส่ง · locked = กองที่ข้ามเพราะล็อก (ฝากเท่านั้น) · hidden = กองที่ไม่ตรงคำค้น/หมวด */
export interface BulkPreview {
  kind: BulkKind;
  move: number;
  locked: number;
  hidden: number;
}

type BagLike = { stackId: string; itemTypeId?: string; name: string; locked?: boolean };

export function bulkPreview(kind: BulkKind, bag: readonly BagLike[], storage: StorageSnapshot, f: StorageFilter, nameOf: (itemTypeId: string) => string): BulkPreview {
  if (kind === "withdraw") {
    const shown = storage.stacks.filter((st) => matchesFilter(st.itemTypeId, nameOf(st.itemTypeId), f)).length;
    return { kind, move: shown, locked: 0, hidden: storage.stacks.length - shown };
  }
  const items = bag.filter((l) => (l.itemTypeId ?? "") !== ITEM.coin);
  const shown = bagGridLines(items, f);
  const checks = shown.map((l) => depositCheck({ stackId: l.stackId, itemTypeId: l.itemTypeId ?? "", locked: l.locked }));
  const locked = checks.filter((c) => c === "locked").length;
  return { kind, move: checks.filter((c) => c === "ok").length, locked, hidden: items.length - shown.length };
}

/** ตัวกรองสำหรับคิวฝาก/ถอนทั้งหมด (planBulkStep) · คิดชื่อจากรหัสของ เพื่อให้ตรงกับที่หน้าต่างแสดง */
export function bulkKeep(f: StorageFilter, nameOf: (itemTypeId: string) => string): ((itemTypeId: string) => boolean) | undefined {
  if (!isFiltering(f)) return undefined;
  const snapshot: StorageFilter = { query: f.query, category: f.category };
  return (itemTypeId) => matchesFilter(itemTypeId, nameOf(itemTypeId), snapshot);
}
