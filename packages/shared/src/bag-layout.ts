// (G7.159 G7.160 G7.161 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) ตำแหน่งช่องในกระเป๋า การจัดอัตโนมัติ และกติกาทิ้งของ
// ฟังก์ชันล้วน เซิร์ฟเวอร์กับหน้าเกมใช้ชุดเดียวกัน · ตำแหน่งช่องมีไว้แสดงเท่านั้น ไม่ใช้ตัดสินว่าใครมีของอะไร
import type { InventorySnapshot } from "./protocol.ts";
import type { ItemStack } from "./services.ts";
import { equipmentOf } from "./data/equipment.ts";
import { FIELD_GEAR, FOREST_ITEMS } from "./data/field-catalog.ts";
import { ITEM, ITEM_TYPES, itemGrade } from "./data/items.ts";

/** รหัสกอง → ช่อง (ช่องแรก = 0) */
export type BagCells = Map<string, number>;
/** เพดานตำแหน่งข้อมูลเก่า · เซิร์ฟเวอร์จำกัดการวางตามจำนวนช่องของตัวละคร */
export const BAG_LAST_CELL = 1199;

export const isBagCell = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= BAG_LAST_CELL;

/** C2S.bagArrange · ย้ายกองไปช่อง to (ช่องมีของ = สลับกัน) หรือจัดทั้งใบ · seq เพิ่มขึ้นเรื่อย ๆ ต่อหน้าเกม */
export type BagArrangeMessage = { seq: number; stackId: string; to: number } | { seq: number; auto: true };
/** S2C.bagCells · ตำแหน่งทั้งใบหลังทำคำขอ seq */
export interface BagCellsEvent {
  seq: number;
  cells: Record<string, number>;
}

/** C2S.discardItem · sure = กดยืนยันครั้งที่สองแล้ว (discardNeedsSure) · ส่งซ้ำด้วยรหัสเดิม = ผลเดิม ไม่ทิ้งซ้ำ */
export interface DiscardMessage {
  requestId: string;
  stackId: string;
  qty: number;
  sure?: boolean;
}
export type DiscardFail =
  | "not-found" | "worn" | "locked" | "quest-item" | "bad-qty" | "not-enough" | "need-sure"
  | "dead" | "loading" | "transferring" | "trading" | "duel" | "unavailable";
/** S2C.discardResult · inventory มีเมื่อสำเร็จ */
export interface DiscardResult {
  requestId: string;
  ok: boolean;
  reason?: DiscardFail;
  itemTypeId?: string;
  qty?: number;
  inventory?: InventorySnapshot;
}

export function cleanBagArrange(raw: unknown): BagArrangeMessage | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { seq, stackId, to, auto } = raw as Record<string, unknown>;
  if (typeof seq !== "number" || !Number.isSafeInteger(seq) || seq < 0) return undefined;
  if (auto === true) return { seq, auto };
  return typeof stackId === "string" && stackId.length > 0 && stackId.length <= 128 && isBagCell(to) ? { seq, stackId, to } : undefined;
}

export type BagKind = "weapon" | "gear" | "fashion" | "use" | "refine" | "drop" | "quest";
const GEAR = new Map(FIELD_GEAR.map((i) => [i.id, i.kind]));
const WEAPON_KINDS: readonly unknown[] = ["sword", "bow", "staff", "dagger", "scythe"]; // (G7.214) scythe
const KIND_OF_PREFIX: Readonly<Record<string, BagKind>> = {
  weapon: "weapon", fashion: "fashion",
  // (อุปกรณ์ขั้น B) โล่ เสื้อ กางเกง หมวก · (G6.23) เครื่องประดับ
  gear: "gear", armor: "gear", equip: "gear", offhand: "gear", top: "gear", bottom: "gear", hat: "gear", ring: "gear", accessory: "gear", acc: "gear",
  // (G7.119) ตั๋วและการ์ดใช้ได้ = ของใช้
  use: "use", potion: "use", food: "use", revive: "use", ticket: "use", service: "use",
  refine: "refine",
  quest: "quest",
};
/** หมวดของไอเทม (แท็บซ้ายของกระเป๋า) จากคำนำหน้ารหัส · ไม่รู้จัก = ของดรอป */
export function bagKindOf(itemTypeId: string): BagKind {
  if (GEAR.has(itemTypeId)) return WEAPON_KINDS.includes(GEAR.get(itemTypeId)) ? "weapon" : "gear";
  const prefix = itemTypeId.split(".")[0] ?? "";
  return Object.hasOwn(KIND_OF_PREFIX, prefix) ? KIND_OF_PREFIX[prefix]! : "drop";
}
const isGear = (itemTypeId: string): boolean => bagKindOf(itemTypeId) === "weapon" || bagKindOf(itemTypeId) === "gear";

/**
 * ตำแหน่งที่ใช้จริงของกองที่มีอยู่: กองที่หายไปถูกตัด กองใหม่ลงช่องว่างแรกตามลำดับที่ส่งมา ช่องว่างที่เว้นไว้คงอยู่
 * ตำแหน่งผิดรูปหรือซ้ำช่อง = ถือเป็นกองใหม่
 */
export function reconcileCells(saved: ReadonlyMap<string, number>, stackIds: readonly string[]): BagCells {
  const out: BagCells = new Map();
  const taken = new Set<number>();
  for (const id of stackIds) {
    const cell = saved.get(id);
    if (!isBagCell(cell) || taken.has(cell)) continue;
    taken.add(cell);
    out.set(id, cell);
  }
  let next = 0;
  for (const id of stackIds) {
    if (out.has(id)) continue;
    while (taken.has(next)) next++;
    taken.add(next);
    out.set(id, next);
  }
  return out;
}

/** ย้ายกองไปช่อง to · มีของอยู่ = สลับกัน ไม่รวมกอง · ทำซ้ำได้ผลเดิม · ไม่มีกองนี้หรือช่องผิด = false */
export function moveStack(cells: BagCells, stackId: string, to: number): boolean {
  const from = cells.get(stackId);
  if (from === undefined || !isBagCell(to) || from === to) return false;
  for (const [id, cell] of cells) if (cell === to) cells.set(id, from);
  cells.set(stackId, to);
  return true;
}

type Sortable = Pick<ItemStack, "stackId" | "itemTypeId" | "qty" | "quality" | "forgeLevel">;
const GROUP: Readonly<Record<BagKind, number>> = { weapon: 0, gear: 0, fashion: 0, use: 1, refine: 2, drop: 2, quest: 3 };
const GRADES: readonly string[] = ["common", "uncommon", "rare", "epic", "legendary"];
const LEVELS = new Map(FOREST_ITEMS.map((i): [string, number] => [i.id, Number((i as { level?: number }).level ?? 0)]));
const gradeOf = (s: Pick<ItemStack, "itemTypeId" | "quality">): number => Math.max(0, GRADES.indexOf(s.quality?.grade ?? itemGrade(s.itemTypeId)));

/** จัดอัตโนมัติ: อุปกรณ์ ของใช้ วัสดุ อื่น ๆ → หายากก่อน → เลเวลสูงก่อน → ชื่อ · ไม่มีช่องว่าง · ลำดับแน่นอน กดซ้ำได้ผลเดิม */
export function arrangeCells(stacks: readonly Sortable[]): BagCells {
  const keyed = stacks.map((s) => ({
    s, group: GROUP[bagKindOf(s.itemTypeId)], grade: gradeOf(s),
    level: LEVELS.get(s.itemTypeId) ?? equipmentOf(s.itemTypeId)?.minLevel ?? 0,
    name: ITEM_TYPES[s.itemTypeId]?.name ?? s.itemTypeId,
  }));
  const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  keyed.sort((a, b) =>
    a.group - b.group || b.grade - a.grade || b.level - a.level || a.name.localeCompare(b.name, "th") || text(a.s.itemTypeId, b.s.itemTypeId) ||
    (b.s.forgeLevel ?? 0) - (a.s.forgeLevel ?? 0) || b.s.qty - a.s.qty || text(a.s.stackId, b.s.stackId));
  return new Map(keyed.map(({ s }, i) => [s.stackId, i]));
}

/** ทิ้งได้ไหม (ของเควสและเหรียญทิ้งไม่ได้) */
export const canDiscardType = (itemTypeId: string): boolean => itemTypeId !== ITEM.coin && bagKindOf(itemTypeId) !== "quest";
/** ต้องยืนยันครั้งที่สอง: อุปกรณ์ระดับหายากขึ้นไป หรือที่ตีบวกแล้ว */
export const discardNeedsSure = (s: Pick<ItemStack, "itemTypeId" | "quality" | "forgeLevel">): boolean =>
  (s.forgeLevel ?? 0) > 0 || (isGear(s.itemTypeId) && gradeOf(s) >= GRADES.indexOf("rare"));
/** จำนวนเริ่มต้นในกล่องยืนยัน: วัสดุทั้งกอง อย่างอื่น 1 */
export const discardDefaultQty = (s: Pick<ItemStack, "itemTypeId" | "qty">): number => (GROUP[bagKindOf(s.itemTypeId)] === GROUP.drop ? s.qty : 1);
