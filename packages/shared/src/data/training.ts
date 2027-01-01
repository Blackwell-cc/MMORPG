import { FIELD_GEAR } from "./field-catalog.ts";
// G8.33 · ค่าทดลองของบรอน ใช้ทั้งร้าน กระเป๋า และคำนวณจากของที่สวมบนเซิร์ฟเวอร์
// (G7.75 แชมป์ ทีม H 19 ธ.ค. 2026) ตารางค่าจากอุปกรณ์มีที่เดียวคือไฟล์นี้: ของฝึกหัด (TRAINING) + ของเดิม (LEGACY_GEAR_BONUS)
// เซิร์ฟเวอร์ (rooms/gear.ts syncGearBonus) กระเป๋า และหน้าตัวละครอ่าน gearBonusOf / gearBonusTotals เท่านั้น
export const TRAINING = [
  { id: "weapon.training-sword", hand: "sword", name: "ดาบเหล็กฝึกหัด", price: 60, level: 10, role: "Warrior", atk: 4, lore: "บรอนตีดาบเล่มนี้ให้ทหารยามฝึกใหม่ ด้ามพันผ้าจับกระชับ เหมาะกับการฝึกฟัน" },
  { id: "weapon.training-staff", hand: "staff", name: "คทาไม้ฝึกหัด", price: 60, level: 10, role: "Mage", matk: 4, lore: "คทาไม้เนื้อเบาจากทุ่งใบอ่อน ช่างดัดปลายไม้เป็นก้นหอยไว้ให้ศิษย์ใหม่ฝึกควบคุมเวท" },
  { id: "weapon.training-bow", hand: "bow", name: "ธนูไม้ฝึกหัด", price: 60, level: 10, role: "Archer", atk: 4, lore: "ธนูไม้ยืดหยุ่นที่พรานในหมู่บ้านใช้สอนลูกศิษย์ แรงดึงน้อย เล็งได้นานโดยไม่ล้า" },
  { id: "hat.training-cap", slot: "head", name: "หมวกผ้าฝึกหัด", price: 35, level: 5, role: "ทุกอาชีพ", hp: 5, lore: "หมวกผ้าฝ้ายบุนวมจากร้านตัดเย็บในหมู่บ้าน ช่วยลดแรงกระแทกระหว่างฝึก" },
  { id: "top.training-shirt", slot: "body", name: "เสื้อฝึกหัด", price: 55, level: 5, role: "ทุกอาชีพ", def: 2, hp: 5, lore: "เสื้อผ้าฝ้ายทอแน่นของนักผจญภัยรุ่นแรก บรอนเสริมตะเข็บไหล่ให้ทนต่อการฝึกทุกวัน" },
  { id: "bottom.training-pants", slot: "legs", name: "กางเกงฝึกหัด", price: 40, level: 5, role: "ทุกอาชีพ", def: 1, lore: "กางเกงผ้าหนาเสริมเข่าแบบที่พลเดินสารใช้ เดินทางไกลได้คล่องตัว" },
] as const;

export type Bonus = Partial<Record<"atk" | "matk" | "def" | "hp" | "mp", number>>;
export type Training = typeof TRAINING[number] & Bonus;
export const trainingOf = (id: string): Training | undefined => TRAINING.find(row => row.id === id);

/**
 * (G7.75 แชมป์ ทีม H 19 ธ.ค. 2026) ค่าทดลองของอุปกรณ์เดิม จาก G7.66 ที่เจ้าของรับ ("ใช้ค่าที่เสนอ") · รวมทีละชิ้น ไม่มีโบนัสชุด
 * รหัสเขียนเป็นข้อความตรง เพราะ items.ts import ไฟล์นี้ (import กลับจะวนกัน) · เทสต์ตรวจว่าตรงกับ ITEM และ EQUIPMENT ทุกตัว
 */
export const LEGACY_GEAR_BONUS: Readonly<Record<string, Bonus>> = {
  "offhand.oakwing-quiver": {"hp":6},
  "hat.oak-guard": {"def":2},
  "hat.spore-sage": {"mp":8},
  "hat.ranger-leaf": {"hp":6},
  "hat.leather-cap": { hp: 10 },
  "bottom.traveler-pants": { def: 2 },
  "top.traveler-outfit": { def: 3, hp: 5 },
  "offhand.traveler-shield": { def: 3, hp: 15 },
  "offhand.tracker-shield": { def: 5 },
  // (G7.120 · ค่าทดลอง) เสื้อกางเกงของชุดอาชีพ: เท่าชุดฝึกหัดที่ Lv 5 เท่ากัน เดิมไม่มีค่า
  "top.tracker-outfit": { def: 2, hp: 5 },
  "bottom.tracker-pants": { def: 1 },
  "top.azure-wolf-outfit": { def: 4, hp: 8 },
  "bottom.azure-wolf-pants": { def: 3 },
  "top.moon-alpha-outfit": { def: 6, hp: 12 },
  "bottom.moon-alpha-pants": { def: 4 },
  "weapon.tracker-sword": { atk: 7 },
  "weapon.shade-dagger": { atk: 7 },
  "offhand.shade-dagger-red": { def: 3, hp: 4 },
  "weapon.acorn-bow": { atk: 7 },
  "weapon.leaf-staff": { matk: 6 },
  "offhand.puffcap-book": { mp: 12 },
  "ring.amber": { hp: 25, mp: 15 }, // (G7.14) ราวครึ่งหนึ่งของแหวนบอส Lv.20 (VIT 4 LUK 3 HP 60 MP 35)
};

/**
 * (G7.14 เจ้าของสั่ง 1 ม.ค. 2027) สเตตัสคงที่ของชิ้นที่ไม่สุ่มระดับคุณภาพ: ทุกวงเท่ากัน วงที่ผู้เล่นมีอยู่ก่อนก็ได้ค่านี้
 * VIT กับ LUK ใช้ได้ทุกอาชีพ ไม่เพิ่มสเตตัสดาเมจของอาชีพใดโดยตรง
 */
export const FIXED_ATTRIBUTES: Readonly<Record<string, Partial<import("../services.ts").StatBlock>>> = {
  "ring.amber": { vit: 2, luk: 2 },
};

export const BONUS_KEYS = ["atk", "matk", "def", "hp"] as const;
export type BonusTotals = Record<(typeof BONUS_KEYS)[number], number>;
export const noBonus = (): BonusTotals => ({ atk: 0, matk: 0, def: 0, hp: 0 });

/** ค่าจากอุปกรณ์หนึ่งชิ้น (ของฝึกหัดหรือของเดิม) · ไม่มีค่า = undefined */
const forestBonuses = new Map<string,Bonus>(FIELD_GEAR.map(i=>[i.id,i.bonus]));
export function gearBonusOf(id: string): Bonus | undefined {
  const row = forestBonuses.get(id) ?? trainingOf(id) ?? (Object.hasOwn(LEGACY_GEAR_BONUS, id) ? LEGACY_GEAR_BONUS[id] : undefined);
  if (!row) return undefined;
  const out: Bonus = {};
  for (const k of BONUS_KEYS) if (row[k]) out[k] = row[k];
  if (row.mp) out.mp = row.mp;
  return out;
}

/** รวมค่าของที่สวมทีละชิ้น (ส่งเฉพาะของที่ใช้ได้จริง เช่น PlayerState.gear ที่ syncGear กรองแล้ว) */
export function gearBonusTotals(ids: Iterable<string>): BonusTotals {
  const t = noBonus();
  for (const id of ids) {
    const b = gearBonusOf(id);
    if (b) for (const k of BONUS_KEYS) t[k] += b[k] ?? 0;
  }
  return t;
}

export function bonusLines(item: Bonus): [string, number][] {
  const lines: [string, number][] = [];
  if (item.atk) lines.push(["พลังโจมตีกายภาพ", item.atk]);
  if (item.matk) lines.push(["พลังโจมตีเวท", item.matk]);
  if (item.def) lines.push(["พลังป้องกัน", item.def]);
  if (item.hp) lines.push(["พลังชีวิตสูงสุด", item.hp]);
  if (item.mp) lines.push(["มานาสูงสุด",item.mp]);
  return lines;
}


// G7.86 • Attribute budget applies only to identified meadow drops, never shop/tutorial copies.
export const MEADOW_ATTRIBUTES: Record<string, Partial<import("../services.ts").StatBlock>> = {
  "offhand.oakwing-quiver": {"agi":1},
  "hat.oak-guard": {"vit":2},
  "hat.spore-sage": {"int":2},
  "hat.ranger-leaf": {"dex":1,"agi":1},
  "hat.leather-cap": { luk: 1 },
  "top.traveler-outfit": { vit: 1 },
  "bottom.traveler-pants": { agi: 1 },
  "offhand.traveler-shield": { vit: 1 },
  "offhand.tracker-shield": { vit: 1 },
  "weapon.tracker-sword": { str: 2, vit: 1 },
  "weapon.acorn-bow": { dex: 2, agi: 1 },
  "weapon.leaf-staff": { int: 1, dex: 1 },
  "offhand.puffcap-book": { luk: 1 },
};

export const FIELD_ATTRIBUTES: typeof MEADOW_ATTRIBUTES = { ...MEADOW_ATTRIBUTES, ...Object.fromEntries(FIELD_GEAR.map(i=>[i.id,i.stats])) };
