// (G15.36 แชมป์ 25 ธ.ค. 2026) ข้อความเก็บของซ้ายล่างเหนือแชต: ระดับ เวลาแสดง การรวมแถว และที่วาง · ไม่แตะหน้าเว็บ จึงทดสอบได้
// เจ้าของสั่ง: เล็กลง ของธรรมดาสีขาว ยิ่งหายากยิ่งเด่น ระดับสูงสุดส้มทองเรืองแสง
// ระดับและสีใช้มาตรฐานเดิม G7.23 (data/Item/gear-quality-v1/rules.json) · ชนิดของอ่าน itemGrade() · อุปกรณ์อ่านเกรดของชิ้นนั้น
import { itemGrade, type ItemGrade } from "@upclass/shared/data/items.ts";
import { MEADOW_GRADES } from "@upclass/shared/data/meadow-quality.ts";

/** legendary (ส้มทอง) มีใน G7.23 แต่ยังไม่มีของระดับนี้ในเกม · เพิ่มของเมื่อไรแถวนี้ใช้ได้ทันที */
export type LootTier = ItemGrade | "legendary";
export const LOOT_TIERS: readonly LootTier[] = ["common", "uncommon", "rare", "epic", "legendary"];

/** ธรรมดา = ขาวล้วนตามที่เจ้าของสั่ง · ที่เหลือ = สีของ G7.23 */
export const LOOT_COLOR: Readonly<Record<LootTier, string>> = {
  common: "#ffffff",
  uncommon: MEADOW_GRADES.uncommon.color,
  rare: MEADOW_GRADES.rare.color,
  epic: "#c18cff",
  legendary: "#ffb748",
};

export const LOOT_MAX = 5;
export const LOOT_FADE_MS = 400;
/** แสดงกี่ ms ก่อนเริ่มจาง · สองระดับบนอยู่นานกว่า */
export const LOOT_STAY_MS: Readonly<Record<LootTier, number>> = { common: 4000, uncommon: 4000, rare: 4000, epic: 6000, legendary: 8000 };

/** เกรดของชิ้น (อุปกรณ์ที่สุ่มแล้ว) มาก่อนเกรดของชนิด · ไม่รู้จัก = ธรรมดา */
export function lootTier(itemTypeId: string, pieceGrade?: string): LootTier {
  return LOOT_TIERS.find((t) => t === pieceGrade) ?? itemGrade(itemTypeId);
}

export interface LootPick {
  itemTypeId: string;
  name: string;
  qty: number;
  /** เกรดของชิ้นนั้น (อุปกรณ์) */
  grade?: string;
}

export interface LootRow {
  readonly id: number;
  readonly itemTypeId: string;
  readonly name: string;
  readonly tier: LootTier;
  /** (G7.202) เกรดของชิ้นนั้น ใช้สีกรอบของภาพ */
  readonly grade?: ItemGrade | undefined;
  qty: number;
  /** เริ่มจางเมื่อไร (นาฬิกาเดียวกับ now) */
  until: number;
}

/** แถวบนจอ เรียงเก่า → ใหม่ (ใหม่อยู่ล่างสุด) */
export class LootLog {
  readonly rows: LootRow[] = [];
  private nextId = 1;

  /** ของชนิดและระดับเดียวกันยังอยู่บนจอและยังไม่เริ่มจาง = บวกจำนวนในแถวนั้น เริ่มนับเวลาใหม่ แถวอยู่ที่เดิม (AUTO เก็บเหรียญสลับของ) */
  add(p: LootPick, now: number, max = LOOT_MAX): LootRow {
    this.expire(now);
    const tier = lootTier(p.itemTypeId, p.grade);
    const until = now + LOOT_STAY_MS[tier];
    const same = this.rows.find((r) => r.itemTypeId === p.itemTypeId && r.tier === tier && now < r.until);
    if (same) {
      same.qty += p.qty;
      same.until = until;
      this.trim(max, same);
      return same;
    }
    const row: LootRow = { id: this.nextId++, itemTypeId: p.itemTypeId, name: p.name, tier, grade: LOOT_TIERS.find((t) => t === p.grade), qty: p.qty, until };
    this.rows.push(row);
    this.trim(max, row);
    return row;
  }

  /** เอาแถวที่จางหมดแล้วออก */
  expire(now: number): void {
    for (let i = this.rows.length - 1; i >= 0; i--) if (now >= this.rows[i]!.until + LOOT_FADE_MS) this.rows.splice(i, 1);
  }

  /** เกินจำนวน: ตัดแถวเก่าสุดของระดับต่ำสุดก่อน ของหายากจึงไม่ถูกของธรรมดาดันออก · แถวที่เพิ่งเก็บ (keep) ไม่ถูกตัด */
  private trim(max: number, keep: LootRow): void {
    while (this.rows.length > Math.max(1, max)) {
      const others = this.rows.filter((r) => r !== keep);
      const lowest = Math.min(...others.map((r) => LOOT_TIERS.indexOf(r.tier)));
      this.rows.splice(this.rows.indexOf(others.find((r) => LOOT_TIERS.indexOf(r.tier) === lowest)!), 1);
    }
  }
}

/** ความสูงหนึ่งแถวรวมช่องห่าง ที่ --t = 1 (CSS ใน ui/loot-feed.ts) และขั้นต่ำเมื่อจอเล็ก */
export const LOOT_ROW_PX = 30;
export const LOOT_ROW_MIN_PX = 23;

export interface LootPlace {
  /** ขอบซ้าย และขอบล่างของแถวล่างสุด (px บนจอ) */
  left: number;
  bottom: number;
  width: number;
  max: number;
}

/**
 * ที่วางเหนือกล่องแชต ชิดซ้าย กว้างไม่เกินแชต · t = --t ของ HUD
 * party = กรอบปาร์ตี้ (อยู่เหนือแชตพอดีและทับ HUD): เหลือที่ตั้งแต่ 2 แถวขึ้นไป = แสดงเท่าที่พอ · ไม่พอ = ขยับไปข้างขวาของกรอบ
 */
export function lootPlace(chat: { x: number; y: number; w: number }, t: number, party?: { x: number; y: number; w: number; h: number }): LootPlace {
  const gap = Math.max(4, Math.round(6 * t));
  const place: LootPlace = { left: chat.x, bottom: Math.round(chat.y - gap), width: Math.round(chat.w), max: LOOT_MAX };
  if (!party || !(party.w > 0 && party.h > 0)) return place;
  const rows = Math.floor((place.bottom - (party.y + party.h)) / Math.max(LOOT_ROW_MIN_PX, LOOT_ROW_PX * t));
  if (rows >= 2) place.max = Math.min(LOOT_MAX, rows);
  else place.left = Math.round(party.x + party.w + gap);
  return place;
}
