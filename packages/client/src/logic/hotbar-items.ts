// ร้านยารอบ 2: ช่องลัด 3–7 ใส่ยาที่ผู้เล่นลากมาเอง · เพิ่มโดยหัวหน้า 14 ธันวาคม 2026 (เจ้าของเลือก)
// ตรรกะล้วน (ไม่แตะ DOM) ทดสอบได้ใน node: ช่องไหนรับอะไร หน้าช่อง (จำนวน จาง คูลดาวน์) และจำไว้ในเครื่องนี้ (localStorage)
// ช่อง Shift / คลิก / Q เป็นท่าต่อสู้ ใส่ยาไม่ได้ · ยาหมดแล้วช่องยังจำไว้แต่จาง · จำตามตัวละครบนเซิร์ฟเวอร์เป็นงานทีหลัง
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { cooldownFace, type CooldownFace } from "../art/hud/hud-math.ts";
import { countOf } from "./potion.ts";

/** ปุ่มของช่องที่ใส่ยาได้ (ตรงกับตัวเลขบนแถบลัด V34) */
export const ITEM_SLOT_KEYS = ["3", "4", "5", "6", "7"] as const;
export type ItemSlotKey = (typeof ITEM_SLOT_KEYS)[number];

/** จำช่องไว้ในเครื่องนี้ (แบบเดียวกับขนาด HUD) */
export const HOTBAR_ITEMS_KEY = "upclass.hotbarItems";

export function isItemSlotKey(key: string): key is ItemSlotKey {
  return (ITEM_SLOT_KEYS as readonly string[]).includes(key);
}

/** วางของชนิดนี้ที่ช่องนี้ได้ไหม: เฉพาะช่อง 3–7 และของที่กดใช้ได้ (ยา) */
export function canAssign(key: string, itemTypeId: string | undefined): key is ItemSlotKey {
  return isItemSlotKey(key) && typeof itemTypeId === "string" && consumableOf(itemTypeId) !== undefined;
}

export type ItemSlots = Partial<Record<ItemSlotKey, string>>;

/** หน้าช่องที่ HUD วาด */
export interface ItemSlotFace {
  key: ItemSlotKey;
  itemTypeId: string;
  /** จำนวนในกระเป๋าทั้งหมด (ทุกกอง) */
  count: number;
  /** ยาหมด: ช่องยังจำไว้แต่จาง */
  dim: boolean;
  cooldown: CooldownFace;
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/** ช่องยาของแถบลัด · ทุกการเปลี่ยนบันทึกทันที (อ่าน/เขียนไม่ได้ = ใช้ได้ในหน้านี้ แต่ไม่จำ) */
export class HotbarItems {
  private slots: ItemSlots;

  constructor(private readonly storage: Storage | undefined = defaultStorage()) {
    this.slots = this.load();
  }

  get(key: string): string | undefined {
    return isItemSlotKey(key) ? this.slots[key] : undefined;
  }

  all(): ItemSlots {
    return { ...this.slots };
  }

  /** วางของที่ช่อง · ไม่ผ่าน canAssign = false ไม่เปลี่ยนอะไร · ชนิดเดียวกันอยู่ช่องอื่นอยู่แล้ว = ย้ายมาช่องนี้ */
  assign(key: string, itemTypeId: string): boolean {
    if (!canAssign(key, itemTypeId)) return false;
    for (const k of ITEM_SLOT_KEYS) if (this.slots[k] === itemTypeId) delete this.slots[k];
    this.slots[key] = itemTypeId;
    this.save();
    return true;
  }

  /** ย้ายของจากช่อง from ไปช่อง to · ช่อง to มีของอยู่ = สลับกัน */
  move(from: string, to: string): boolean {
    if (!isItemSlotKey(from) || !isItemSlotKey(to) || from === to) return false;
    const moving = this.slots[from];
    if (!moving) return false;
    const other = this.slots[to];
    this.slots[to] = moving;
    if (other) this.slots[from] = other;
    else delete this.slots[from];
    this.save();
    return true;
  }

  clear(key: string): boolean {
    if (!isItemSlotKey(key) || !this.slots[key]) return false;
    delete this.slots[key];
    this.save();
    return true;
  }

  /**
   * หน้าช่องทุกช่องที่มีของ · คูลดาวน์ตามกลุ่ม (ยา HP ทุกขนาดใช้ร่วมกัน)
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) readyAt ส่งเป็นฟังก์ชันต่อชนิดได้ (ยา MP กลุ่ม "mp" แยกจากยา HP) · ตัวเลขเดียว = ทุกช่องเท่ากัน (แบบเดิม)
   */
  faces(bag: readonly { itemTypeId?: string; qty: number }[], serverNow: number, readyAt: number | ((itemTypeId: string) => number)): ItemSlotFace[] {
    return ITEM_SLOT_KEYS.flatMap((key) => {
      const itemTypeId = this.slots[key];
      if (!itemTypeId) return [];
      const count = countOf(bag, itemTypeId);
      const total = consumableOf(itemTypeId)?.cooldownMs ?? 0;
      const ready = typeof readyAt === "function" ? readyAt(itemTypeId) : readyAt;
      return [{ key, itemTypeId, count, dim: count <= 0, cooldown: cooldownFace(ready - serverNow, total) }];
    });
  }

  private load(): ItemSlots {
    let raw: string | null | undefined;
    try {
      raw = this.storage?.getItem(HOTBAR_ITEMS_KEY);
    } catch {
      return {};
    }
    return parseItemSlots(raw);
  }

  private save(): void {
    try {
      this.storage?.setItem(HOTBAR_ITEMS_KEY, JSON.stringify(this.slots));
    } catch {
      // เขียนไม่ได้ (โหมดส่วนตัว พื้นที่เต็ม) = ใช้ได้ในหน้านี้ แต่ไม่จำ
    }
  }
}

/** อ่านค่าที่บันทึกไว้ · ช่องหรือของที่ใส่ไม่ได้ (เช่นรหัสเก่า) ทิ้งไป */
export function parseItemSlots(raw: string | null | undefined): ItemSlots {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
  const out: ItemSlots = {};
  for (const key of ITEM_SLOT_KEYS) {
    const v = (data as Record<string, unknown>)[key];
    if (typeof v === "string" && canAssign(key, v)) out[key] = v;
  }
  return out;
}
