import { fashionItem, FASHION_SLOT_LABELS } from "@upclass/shared/fashion.ts";
import { isCharacterBound } from "@upclass/shared/data/items.ts";
import { boostOf, BOOST_DURATION } from "@upclass/shared/boosts.ts";
// (G7.113 · แชมป์ 23 ธ.ค.) ข้อมูลกล่องรายละเอียดไอเทมชุดเดียว
// ให้กล่องในกระเป๋า/ช่องสวมใส่ (bag-v88) และกล่องลอยตอนชี้ของในร้าน คลัง แถบลัด รางวัลเควส (ui/item-hover.ts) ใช้ข้อมูลเดียวกัน
// (G7.126 · แชมป์ 27 ธ.ค. เจ้าของสั่ง) แบ่งเป็นช่อง: ค่าพลัง (รวมตีบวก) · สเตตัส · ออปชั่นเสริม · ไอเทมเซต · น้ำหนักกับราคา
//   เลิกบอกว่าได้จากไหน · น้ำหนักย้ายจากมุมไอคอนมาอยู่ในนี้ · วาดที่ ui/item-card-view.ts ที่เดียว
//   โบนัสเซตอ่านจาก SETS ตัวเดียวกับที่เซิร์ฟเวอร์คิด (rules/gear-sets.ts) ไม่พิมพ์ตัวเลขซ้ำที่นี่
// ตรรกะล้วน (ไม่มี DOM)
import { orangePowerOf } from "@upclass/shared/data/accessories.ts";
import { allowsEquipment, equipmentOf, fitsSlot, type EquipmentClass, type EquipmentDef } from "@upclass/shared/data/equipment.ts";
import { ASSASSIN_SET_BY_ID, SETS, SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { forgeBonusOf } from "@upclass/shared/data/forge.ts";
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { MEADOW_GRADES, OPTIONS, meadowLevel, optionText, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { FIELD_ATTRIBUTES, FIXED_ATTRIBUTES, bonusLines, gearBonusOf, type Bonus } from "@upclass/shared/data/training.ts";
import { gearSets, handsApart, type SetKey } from "@upclass/shared/rules/gear-sets.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { itemInfo } from "./bag-v88.ts";
import { itemLore } from "./item-lore.ts";
import { TH } from "./text-th.ts";

/** (G7.203) สีตัวหนังสือของเกรดบนกล่องพื้นครีม: โทนเดียวกับกรอบแต่เข้มพอให้อ่านออก (สีกรอบ MEADOW_GRADES ทำไว้ให้พื้นมืด) */
export const GRADE_INK: Readonly<Record<Quality["grade"], string>> = { common: "#6b5d4d", uncommon: "#1f7a43", rare: "#1f63ad", epic: "#7a3fb5", legendary: "#a35a00" };

export interface ItemCardLine {
  itemTypeId?: string;
  name: string;
  /** ไม่ใส่ = ไม่บอกจำนวน (ของในร้านที่ยังไม่ได้ซื้อ) */
  qty?: number;
  forgeLevel?: number;
  quality?: Quality;
}

export interface ItemCardContext {
  /** ของที่สวมอยู่ (นับชิ้นเซ็ต) */
  equipped: readonly { slot: string; itemTypeId: string }[];
  equipmentClass?: EquipmentClass;
  level?: number;
}

/** ส่วนหนึ่งของเซต: มือ (อาวุธหรือมือรอง นับรวม 1) · หมวก · เสื้อ · กางเกง · เครื่องประดับ (G7.193) */
export interface ItemCardPart {
  label: string;
  name: string;
  /** ของเซตเดียวกันในส่วนนี้ที่อาชีพนี้ใช้ได้อีกกี่แบบ (ไม่บอกเมื่อสวมอยู่แล้ว) */
  more: number;
  worn: boolean;
}

export interface ItemCardSet {
  name: string;
  /** ใส่แล้วกี่ส่วน (ไม่เกิน need) */
  have: number;
  need: number;
  parts: ItemCardPart[];
  tiers: { count: number; text: string; on: boolean }[];
  /** เซตอื่นกำลังให้โบนัสอยู่ (ได้ทีละเซต) */
  note?: string;
}

export interface ItemCardData {
  itemTypeId: string;
  /** (G7.202) ระดับของชิ้นนี้ ใช้วาดกรอบเดียวกับช่องกระเป๋า (ui/gear-quality.ts) */
  quality?: Quality;
  name: string;
  /** อุปกรณ์ = ระดับคุณภาพ · ชนิด · อื่น ๆ = หมวด · จำนวน */
  sub: string;
  /** สีของระดับคุณภาพ · ไม่มี = สีปกติ */
  subColor?: string;
  lore: string;
  /** อุปกรณ์เท่านั้น: เลเวลและอาชีพที่ใส่ได้ · bad = ตัวเราใส่ไม่ได้ */
  tags: { text: string; bad: boolean }[];
  /** ค่าพลังรวมตีบวกแล้ว · forged = ส่วนที่มาจากตีบวก */
  power: { label: string; value: number; forged: number }[];
  attrs: { key: string; value: number }[];
  /** ออปชั่นเสริม · ไม่ใช่อุปกรณ์ = undefined · ว่าง = ไม่มี (optionNote บอกเหตุผล) */
  options?: { label: string; value: string }[];
  optionNote?: string;
  /** (G7.195) พลังเฉพาะของเครื่องประดับสีส้ม แยกจากออปชั่นที่สุ่มได้ · สีอื่นไม่มี · อ่านจากเกรด ไม่ได้เก็บในเซฟ */
  unique?: { name: string; lines: { label: string; value: string }[] };
  set?: ItemCardSet;
  /** อุปกรณ์ที่ไม่อยู่ในเซตไหน */
  setNote?: string;
  weight: string;
  /** ราคาขายต่อชิ้น · ไม่มี = ขายไม่ได้ */
  sellPrice: number | undefined;
}

const POWER = ["atk", "matk", "def", "hp", "mp"] as const;
const PARTS = ["hand", "right-hand", "left-hand", "head", "body", "legs", "accessory-1"] as const;
type Part = (typeof PARTS)[number];
const CLASSES = ["novice", "warrior", "mage", "archer", "assassin", "cleric"] as const;
/** เซตส่วนใหญ่นับสองมือเป็นชิ้นเดียว · apart = เซตที่นับดาบกับโล่แยกชิ้น */
const partOf = (slot: string, apart = false): Part => (slot.endsWith("-hand") && !apart ? "hand" : (slot as Part));
const T = TH.itemCard;

/** ชื่อกับค่าของออปชั่นแยกกัน (ข้อความเดียวกับ optionText) */
function optionLine(o: Quality["options"][number]): { label: string; value: string } {
  const label = OPTIONS[o.id].name;
  return { label, value: optionText(o).slice(label.length + 1) };
}

const setLevel = Math.min(...Object.keys(SET_BY_ID).map((id) => equipmentOf(id)?.minLevel ?? Infinity));

/** อาชีพที่ใช้รายการของเซต: อาชีพเราถ้าใส่ชิ้นนี้ได้ ไม่งั้นอาชีพของชิ้นนี้ */
function setRole(def: EquipmentDef, mine: EquipmentClass | undefined): EquipmentClass {
  if (mine && mine !== "novice" && mine !== "hunter-trainee" && allowsEquipment(def, mine)) return mine;
  return CLASSES.find((c) => c !== "novice" && allowsEquipment(def, c)) ?? "warrior";
}

export function setCard(id: string, ctx: ItemCardContext): ItemCardSet | undefined {
  const def = equipmentOf(id);
  if (!def) return undefined;
  const role = setRole(def, ctx.equipmentClass);
  const catalog=role==="assassin"?ASSASSIN_SET_BY_ID:SET_BY_ID;
  const family=Object.hasOwn(catalog,id)?catalog[id]:undefined;
  if(!family)return undefined;
  // เซตเดียวกันที่อาชีพนี้ใช้ได้ เรียงเลเวลใกล้ชิ้นนี้ก่อน (เมเปิลชาดและเกล็ดศิลามีทั้ง Lv. 15 และ 20)
  const pool = Object.keys(catalog)
    .filter((i) => catalog[i] === family)
    .map((i) => equipmentOf(i)!)
    .filter((d) => allowsEquipment(d, family==="whitecrownlion"?"lion-knight":family==="whitecrowndrake"?"drake-ranger":family==="moltenfury"?"berserker":family==="mirrorfang"?"shadow-fang":role))
    .sort((a, b) => Math.abs(a.minLevel - def.minLevel) - Math.abs(b.minLevel - def.minLevel));
  // นับแบบเดียวกับเซิร์ฟเวอร์
  const now = gearSets(ctx.equipped, "maple", ctx.equipmentClass ?? "warrior");
  const wornIds = ctx.equipped.filter((e) => catalog[e.itemTypeId] === family && fitsSlot(equipmentOf(e.itemTypeId), e.slot) && allowsEquipment(equipmentOf(e.itemTypeId)!, ctx.equipmentClass ?? "warrior")).map((e) => e.itemTypeId);
  const parts: ItemCardPart[] = [], apart = handsApart(family as SetKey);
  for (const p of PARTS) {
    const all = pool.filter((d) => partOf(d.slot, apart) === p);
    if (!all.length) continue;
    const worn = wornIds.filter((i) => partOf(equipmentOf(i)!.slot, apart) === p);
    const shown = worn.includes(id) || (!worn.length && partOf(def.slot, apart) === p) ? id : worn[0] ?? all[0]!.itemTypeId;
    parts.push({ label: T.parts[p], name: itemInfo(shown, shown).name, more: worn.length ? 0 : all.length - 1, worn: worn.length > 0 });
  }
  const tiers = SETS[family].tiers.map((t) => ({
    count: t.count,
    text: (Object.entries(t.bonus) as [keyof typeof OPTIONS, number][]).map(([k, value]) => optionText({ id: k, value })).join(" · "),
    on: now.active === family && now.counts[family] >= t.count,
  }));
  const need = Math.max(...tiers.map((t) => t.count));
  const other: SetKey | null = now.active !== family && now.counts[family] >= SETS[family].tiers[0]!.count ? now.active : null;
  return {
    name: SETS[family].name,
    have: Math.min(now.counts[family], need),
    need,
    parts,
    tiers,
    ...(other ? { note: T.setOther(SETS[other].name) } : {}),
  };
}

export function itemCardData(line: ItemCardLine, ctx: ItemCardContext): ItemCardData {
  const info = itemInfo(line.itemTypeId ?? "", line.name);
  const id = info.itemTypeId;
  const boost = boostOf(id);
  const def = equipmentOf(id);
  const q = line.quality;
  const grade = q && MEADOW_GRADES[q.grade];
  const each = itemWeight(id);
  const qty = line.qty ?? 1;
  const card: ItemCardData = {
    itemTypeId: id,
    ...(q && { quality: q }),
    name: line.forgeLevel ? line.name : info.name,
    sub: (boost ? (boost.bound ? "ติดตัวละคร · " : "เทรดได้ · ") : isCharacterBound(id) ? "ติดตัวละคร · " : "") + `${TH.v88.categories[info.category] ?? ""}${line.qty === undefined ? "" : ` · ${TH.v88.qty(formatCount(line.qty))}`}`,
    // (G7.115) ยาจาก CONSUMABLES · ของดรอปที่ยังไม่มีคำอธิบายสร้างจากตารางดรอป (logic/item-lore.ts)
    lore: boost ? boost.effect + " · " + BOOST_DURATION + " เฉพาะเวลาออนไลน์ ใช้ซ้ำเพื่อต่อเวลา" : itemLore(id) ?? TH.v88.describeNone,
    tags: [],
    power: [],
    attrs: [],
    weight: qty > 1 ? T.weightAll(formatCount(each), formatCount(each * qty)) : T.weight(formatCount(each)),
    sellPrice: info.sellPrice,
  };
  const fashion=fashionItem(id);
  if(fashion){
    card.sub=(isCharacterBound(id)?"ติดตัวละคร · ":"")+"แฟชั่น · "+FASHION_SLOT_LABELS[fashion.slot];
    card.subColor="#755297";
    card.lore="แต่งรูปลักษณ์โดยไม่เปลี่ยนอุปกรณ์ต่อสู้";
    card.attrs=Object.entries(fashion.stats??{}).map(([key,value])=>({key:key.toUpperCase(),value}));
    if(!card.attrs.length)card.lore="แฟชั่นเพื่อความสวยงาม ไม่มีโบนัสสเตตัส";
    if(fashion.slot==="fashion-cape")card.lore="เสื้อคลุมแสดงทับเสื้อชุดแฟชั่นที่สวมอยู่";
    return card;
  }
  if (!def) return card;
  card.sub = `${grade ? grade.name + " · " : ""}${def.slot==="accessory-1"?"เครื่องประดับ":def.hand ? T.hands[def.hand] : T.parts[partOf(def.slot)] ?? card.sub}`;
  if (grade) card.subColor = GRADE_INK[q.grade];
  // เลเวลและอาชีพ: กติกาเดียวกับปุ่มสวมใส่ (logic/equip.ts equipStateOf)
  const level = q ? meadowLevel(id) : def.minLevel;
  const roles = CLASSES.filter((c) => allowsEquipment(def, c));
  const mine = ctx.equipmentClass;
  card.tags = [
    { text: T.level(level), bad: ctx.level !== undefined && ctx.level < level },
    { text: def.itemTypeId.startsWith("cw-gale-")?"Gale Dancer":def.itemTypeId.startsWith("cw-thunder-")?"Thunderstone Mage":def.itemTypeId.startsWith("wc-lion-")?"Lion Knight":def.itemTypeId.startsWith("wc-drake-")?"Drake Ranger":def.itemTypeId.startsWith("ec-berserker-")?"Berserker":def.itemTypeId.startsWith("sv-assassin-")?"Shadow Fang · สายพิษ":roles.length === CLASSES.length ? T.anyClass : roles.map((c) => T.classes[c]).join(" · "), bad: mine !== undefined && mine !== "hunter-trainee" && !allowsEquipment(def, mine) },
  ];
  const base: Bonus = gearBonusOf(id) ?? {};
  const forge: Bonus = forgeBonusOf(id, line.forgeLevel) ?? {};
  for (const k of POWER) {
    const value = (base[k] ?? 0) + (forge[k] ?? 0);
    if (value) card.power.push({ label: bonusLines({ [k]: value })[0]![0], value, forged: forge[k] ?? 0 });
  }
  // สเตตัสให้เฉพาะของที่มีระดับคุณภาพ (rules/gear-stats.ts)
  // (G7.14) ชิ้นที่สเตตัสคงที่แสดงเสมอ
  card.attrs = Object.entries(FIXED_ATTRIBUTES[id] ?? (q && FIELD_ATTRIBUTES[id]) ?? {}).filter(([, v]) => v).map(([k, v]) => ({ key: k.toUpperCase(), value: v! }));
  card.options = (q?.options ?? []).map(optionLine);
  if (!card.options.length) card.optionNote = q ? T.noOptionGrade(MEADOW_GRADES.uncommon.name, MEADOW_GRADES.uncommon.count, MEADOW_GRADES.rare.name, MEADOW_GRADES.rare.count) : T.noOption;
  const orange = orangePowerOf(id, q?.grade);
  if (orange) card.unique = { name: orange.name, lines: (Object.entries(orange.power) as [keyof typeof OPTIONS, number][]).map(([k, value]) => optionLine({ id: k, value })) };
  const set = setCard(id, ctx);
  if (set) card.set = set;
  else card.setNote = T.noSet(setLevel);
  return card;
}
