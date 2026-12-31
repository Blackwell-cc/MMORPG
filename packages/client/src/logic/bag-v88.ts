import { QUEEN_OPEN } from "@upclass/shared/data/west-access.ts";
import {BOAR_ID,BOAR_NAME} from "@upclass/shared/data/furnace-boar.ts";
import {FURNACE_LOOT} from "@upclass/shared/data/furnace-gear.ts";
import {QUEEN_ID,QUEEN_NAME,QUEEN_LOOT} from "@upclass/shared/data/queen.ts";
import { GUARDIAN_ID, GUARDIAN_NAME, GUARDIAN_LOOT } from "@upclass/shared/data/guardian.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { OAK_ID, OAK_LOOT, OAK_NAME } from "@upclass/shared/data/oakheart.ts";
import { FIELD_GEAR } from "@upclass/shared/data/field-catalog.ts";
// กระเป๋าและหน้าต่างตัวละคร V88 (ลูกทีม ค รอบ 12) · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้)
// ข้อมูลจริงเท่านั้น: ชื่อ หมวด ราคาขาย ที่มา (ตารางดรอปของมอน + แมพที่มอนเกิด) มาจาก packages/shared
// ภาพอ้างอิง coord/screens-v93/V88-shield.png (ผังเท่านั้น) · หน่วยผัง 1440 × 810 เหมือนร้าน D2

import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared/constants.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SELL_PRICES } from "@upclass/shared/data/shop.ts";
import { FIELD_MONSTER_TYPE_IDS, FIELD_SLIME_COUNT, MONSTER_TYPES, SLIME_LEAF, type DropChance } from "@upclass/shared/data/slime.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import { dropOdds } from "@upclass/shared/rules/combat.ts";
import { itemOrigins } from "@upclass/shared/data/item-origins.ts";
import { SERVICE_NPC_NAMES, npcInSentence, npcLabel, type ServiceNpcId } from "@upclass/shared/data/npc-names.ts";
import { TH } from "./text-th.ts";

/** หมวดในคอลัมน์ซ้ายของกระเป๋า V88 (เรียงตามภาพ) */
export type V88Category = "all" | "weapon" | "gear" | "use" | "refine" | "drop" | "quest";
export const V88_CATEGORIES: readonly V88Category[] = ["all", "weapon", "gear", "use", "refine", "drop", "quest"];

/**
 * หมวดของไอเทมจากคำนำหน้ารหัส (ITEM_TYPES ยังไม่มีหมวด · ขอหัวหน้า/ลูกทีม ข เพิ่มในภาษากลางเมื่อมีไอเทมมากขึ้น)
 * weapon. = อาวุธ · gear./armor./equip. = อุปกรณ์ · use./potion./food./revive./ticket. = ยา/ของใช้ · refine. = วัสดุตีบวก · quest. = ของเควส
 * mat. (ของที่มอนดรอป เช่นเยลลี่สไลม์) และรหัสที่ไม่รู้จัก = ของดรอป
 */
export function v88CategoryOf(itemTypeId: string): Exclude<V88Category, "all"> {
  const forest=FIELD_GEAR.find(i=>i.id===itemTypeId);
  if(forest)return forest.kind&&["sword","bow","staff","dagger"].includes(forest.kind)?"weapon":"gear";
  const prefix = itemTypeId.split(".")[0] ?? "";
  if (prefix === "weapon") return "weapon";
  // (อุปกรณ์ขั้น B) ดาบ = weapon · โล่ เสื้อ กางเกง หมวก (offhand. top. bottom. hat.) = อุปกรณ์
  if (prefix === "gear" || prefix === "armor" || prefix === "equip" || prefix === "offhand" || prefix === "top" || prefix === "bottom" || prefix === "hat") return "gear";
  // (G6.23 ทดลองเล่น) แหวนอำพันของทุ่งใบอ่อน: เครื่องประดับ = อุปกรณ์ · ของขาย สมุนไพร วัตถุดิบใหม่ = ของดรอป (ค่าเริ่ม)
  if (prefix === "ring" || prefix === "accessory" || prefix === "acc") return "gear";
  // (G7.119) ตั๋ว (ticket.skill-reset ตั๋วคืนวิชา) ใช้ได้ = ของใช้ ไม่ใช่ของดรอป
  if (prefix === "use" || prefix === "potion" || prefix === "food" || prefix === "revive" || prefix === "ticket" || prefix === "service") return "use";
  if (prefix === "refine") return "refine";
  if (prefix === "quest") return "quest";
  return "drop";
}

/** เรียงของในกระเป๋า · bag = ลำดับเดิมตามที่เซิร์ฟเวอร์ส่งมา */
export type V88Sort = "bag" | "name" | "qty" | "category";
export const V88_SORTS: readonly V88Sort[] = ["bag", "name", "qty", "category"];

export interface V88Line {
  stackId: string;
  name: string;
  qty: number;
  itemTypeId?: string;
  locked?: boolean;
}

/** ของที่แสดงในช่อง: ไม่รวมเหรียญ (เหรียญอยู่ที่ป้ายเงินบนหัวหน้าต่าง) · กรองหมวดและคำค้น แล้วเรียง */
export function v88View<T extends V88Line>(lines: readonly T[], category: V88Category, query: string, sort: V88Sort): T[] {
  const q = query.trim().toLocaleLowerCase("th");
  const shown = lines.filter(
    (l) =>
      l.itemTypeId !== ITEM.coin &&
      (category === "all" || v88CategoryOf(l.itemTypeId ?? "") === category) &&
      (!q || l.name.toLocaleLowerCase("th").includes(q)),
  );
  if (sort === "bag") return shown;
  // filter สร้างอาร์เรย์ใหม่แล้ว ใช้ stable sort คงลำดับกองชื่อเดียวกันตามเซิร์ฟเวอร์
  const rank = (line: T) => V88_CATEGORIES.indexOf(v88CategoryOf(line.itemTypeId ?? ""));
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "th");
  const cmp: Record<Exclude<V88Sort, "bag">, (a: T, b: T) => number> = {
    name: byName,
    qty: (a, b) => b.qty - a.qty,
    category: (a, b) => rank(a) - rank(b) || byName(a, b),
  };
  return shown.sort(cmp[sort]);
}

/** จำนวนกองที่ใช้ช่อง (ไม่รวมเหรียญ) */
export function v88UsedSlots(lines: readonly V88Line[]): number {
  return lines.filter((l) => l.itemTypeId !== ITEM.coin).length;
}

// ---------- ที่มาของไอเทม (ข้อมูลจริง) ----------

/**
 * มอนที่เกิดในห้องแต่ละชนิด: ห้องทุ่ง (FieldRoom ของลูกทีม ข) สร้าง SLIME_LEAF จำนวน FIELD_SLIME_COUNT ตัว
 * ภาษากลางยังไม่มีตาราง "มอนต่อแมพ" จึงอ่านจากค่าที่ห้องใช้ · เทสต์ bag-v88.test.ts ตรวจไฟล์ห้องของเซิร์ฟเวอร์ทุกครั้ง
 * ขอลูกทีม ข ย้ายตารางนี้ไป packages/shared เมื่อมีมอนมากกว่า 1 ชนิด
 */
export const ROOM_MONSTERS: Readonly<Record<string, readonly string[]>> = {
  // (G6.3 แชมป์ 15 ธ.ค.) + มอนทุ่งใบอ่อน 5 ชนิด (ตารางกลาง FIELD_MONSTER_TYPE_IDS ใน shared)
  [ROOM_FIELD]: FIELD_MONSTER_TYPE_IDS.filter((id) => id !== SLIME_LEAF.typeId || FIELD_SLIME_COUNT > 0),
};

export interface ItemSource {
  monsterTypeId: string;
  monsterName: string;
  /** แมพที่มอนชนิดนี้เกิด (ตาม MAP_ROOMS) */
  mapIds: string[];
  /** โอกาสจริงต่อการล้ม 0–1 (rules/combat.ts dropOdds) และจำนวนต่อครั้ง */
  chance: number;
  min: number;
  max: number;
}

export function itemSources(itemTypeId: string): ItemSource[] {
  const out: ItemSource[] = [];
  const boar=FURNACE_LOOT.find(i=>i.id===itemTypeId);
  if(boar)out.push({monsterTypeId:BOAR_ID,monsterName:BOAR_NAME,mapIds:["watchtower-01"],chance:boar.chancePct/100,min:boar.qty,max:boar.qty});
  const q=QUEEN_LOOT.find(i=>i.id===itemTypeId);
  if(QUEEN_OPEN && q)out.push({monsterTypeId:QUEEN_ID,monsterName:QUEEN_NAME,mapIds:["forest-stairs-01"],chance:q.chancePct/100,min:q.qty,max:q.qty});
  const g=GUARDIAN_LOOT.find(i=>i.id===itemTypeId);
  if(g)out.push({monsterTypeId:GUARDIAN_ID,monsterName:GUARDIAN_NAME,mapIds:["hollowwood-01"],chance:g.chancePct/100,min:g.qty,max:g.qty});
  const oak=OAK_LOOT.find(i=>i.id===itemTypeId);
  if(oak)out.push({monsterTypeId:OAK_ID,monsterName:OAK_NAME,mapIds:["meadow-01"],chance:oak.chancePct/100,min:oak.qty,max:oak.qty});
  for (const m of Object.values(MONSTER_TYPES)) {
    const mapIds = m.typeId.startsWith("hollow.") ? [m.typeId.startsWith("hollow.bp-")?"bell-pines-01":m.typeId.startsWith("hollow.wr-")?"wind-rise-01":m.typeId.startsWith("hollow.pb-")?"pollen-bells-01":m.typeId.startsWith("hollow.cave-")?"crystal-cavern-01":m.typeId.startsWith("hollow.grove-")?"amber-root-01":m.typeId.startsWith("hollow.mill-")?"windmill-bluff-01":m.typeId.startsWith("hollow.camp-")?"caravan-camp-01":m.typeId.startsWith("hollow.tower-")?"watchtower-01":m.typeId.startsWith("hollow.stairs-")?"forest-stairs-01":"hollowwood-01"] : Object.keys(MAP_ROOMS).filter((mapId) => ROOM_MONSTERS[MAP_ROOMS[mapId]!]?.includes(m.typeId));
    const wind=itemTypeId==="wind-compass-dagger"||itemTypeId==="wind-compass-dagger-off";
    const map=wind?"wind-rise-01":mapIds[0]??"meadow-01";
    const drops=fieldDrops(map,m);
    if(!drops.some(d=>d.itemTypeId===itemTypeId))continue;
    if(!m.typeId.startsWith("hollow.bp-") && !m.typeId.startsWith("hollow.wr-") && !m.typeId.startsWith("hollow.pb-") && m.typeId.startsWith("hollow.") && out.some(x=>x.monsterName===m.name))continue;
    out.push({monsterTypeId:m.typeId,monsterName:m.name,mapIds:wind?[map]:mapIds,
      chance:dropOdds(drops,m.level).get(itemTypeId)??0,min:1,max:1});
  }
  return out;
}

const npcText = (id: string) => (Object.hasOwn(SERVICE_NPC_NAMES, id) ? npcLabel(id as ServiceNpcId) : id);

/**
 * (G7.30 แชมป์) บรรทัด "ได้จาก" ของแผงไอเทม: ทางที่ไม่ใช่มอน (data/item-origins.ts ตารางเดียวกับที่เซิร์ฟเวอร์ให้ของ)
 * แล้วตามด้วยชื่อมอนที่ดรอป (itemSources) · [] = ตอนนี้ไม่มีทางได้ แผงขึ้น noSource
 */
export function itemFromLines(itemTypeId: string): string[] {
  const { lines, monsters } = itemFromParts(itemTypeId);
  return [...lines, ...monsters];
}

/** (G7.110) itemFromLines แยกสองส่วน: บรรทัดยาว (ร้าน โต๊ะทำของ ของเริ่มต้น กิลด์ เควส) กับชื่อมอนสั้น ๆ */
export function itemFromParts(itemTypeId: string): { lines: string[]; monsters: string[] } {
  const origins = itemOrigins(itemTypeId), T = TH.v88.origin, lines: string[] = [];
  for (const o of origins) {
    if (o.kind === "starter") lines.push(T.starter);
    else if (o.kind === "class-change") lines.push(T.classChange);
    else if (o.kind === "shop") lines.push(T.shop(npcText(o.npcId)));
    else if (o.kind === "workshop") lines.push(T.workshop(npcText(o.npcId)));
    else if (o.kind === "guild-report") lines.push(T.guildReport(npcInSentence("guild-clerk")));
  }
  const quests = origins.flatMap((o) => (o.kind === "main-quest" ? [o.title] : []));
  if (quests.length === 1) lines.push(T.mainQuest(quests[0]!));
  else if (quests.length > 1) lines.push(T.mainQuests(quests.length));
  return { lines, monsters: [...new Set(itemSources(itemTypeId).map((s) => s.monsterName))] };
}

export interface ItemInfo {
  itemTypeId: string;
  name: string;
  category: Exclude<V88Category, "all">;
  maxStack: number;
  /** ราคาที่ร้านรับซื้อต่อชิ้น (SELL_PRICES) · ไม่มี = ร้านไม่รับซื้อ */
  sellPrice?: number;
  sources: ItemSource[];
}

export function itemInfo(itemTypeId: string, fallbackName = itemTypeId): ItemInfo {
  const t = ITEM_TYPES[itemTypeId];
  const price = Object.hasOwn(SELL_PRICES, itemTypeId) ? SELL_PRICES[itemTypeId] : undefined;
  return {
    itemTypeId,
    name: t?.name ?? fallbackName,
    category: v88CategoryOf(itemTypeId),
    maxStack: t?.maxStack ?? 1,
    ...(price !== undefined ? { sellPrice: price } : {}),
    sources: itemSources(itemTypeId),
  };
}

/** "80%" "1.3%" · ต่ำกว่า 1% ใช้สองตำแหน่ง "0.05%" · ต่ำกว่า 0.1% ใช้สามตำแหน่ง "0.018%" (G6.109 เดิมยาวถึงห้าตำแหน่ง อ่านยาก) */
export function chanceText(chance: number): string {
  return `${+(chance * 100).toFixed(chance < .001 ? 3 : chance < .01 ? 2 : 1)}%`;
}
/** โอกาสของชิ้นนี้ตามเลเวลมอน: เท่ากันทุกเลเวล = ตัวเลขเดียว · ต่างกัน "Lv.6–7 0.1% · Lv.8–10 0.05%" (G6.109 เพดานอุปกรณ์เปลี่ยนที่ Lv 8) */
export function chanceByLevel(profiles: readonly { level?: number; drops: readonly DropChance[] }[], itemTypeId: string): string {
  const parts: { from: number; to: number; text: string }[] = [];
  let missing = false;
  for (const p of [...profiles].sort((a, b) => (a.level ?? 1) - (b.level ?? 1))) {
    const odds = dropOdds(p.drops, p.level).get(itemTypeId);
    if (odds === undefined) { missing = true; continue; }
    const text = chanceText(odds), last = parts.at(-1), level = p.level ?? 1;
    if (last && last.text === text && level <= last.to + 1) last.to = level;
    else parts.push({ from: level, to: level, text });
  }
  if (parts.length === 1 && !missing) return parts[0]!.text;
  return parts.map((s) => `Lv.${s.from}${s.to > s.from ? "–" + s.to : ""} ${s.text}`).join(" · ");
}
export function rangeText(min: number, max: number): string {
  return min === max ? `${min}` : `${min}–${max}`;
}

/** แมพแรกของเกม (ใช้ในเทสต์ให้รู้ว่าที่มาชี้แมพจริง) */
export const V88_FIRST_MAP = FIRST_MAP.id;

// ---------- ผัง (หน่วยผัง 1440 × 810 · วัดจาก V88-shield.png ที่ 1920 × 1080 หาร 4/3) ----------

/**
 * หน้าต่าง [x, y, กว้าง, สูง]
 * (V97 · 14 ธ.ค.) ตอนซ่อนครึ่งขวา ตัวละครแคบ 420 เลื่อนทั้งคู่เข้าหากึ่งกลาง (ตัวละคร x 196 · กระเป๋า x 648) มุมเมนูขวาว่าง
 * (G4.4 · แชมป์ 15 ธ.ค.) มีค่าสเตตัสแล้ว: ตัวละครกว้างเต็มตามภาพ V88-shield (ขอบขวา 1055 px → 791) กระเป๋ากลับไป x 822
 * ทั้งคู่กว้างรวม 1389 จึงเว้นมุมเมนูขวา 190 ไม่ได้อีก (กระเป๋าทับเมนูด้านขวาตามภาพ V88 เดิม) · ส่วนพลังต่อสู้ยังซ่อน
 */
export const V88_PANELS = {
  character: [25.5, 21, 765.5, 766.5],
  bag: [822, 28.5, 592.5, 755],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/**
 * (G15.27 · แชมป์ 19 ธ.ค. ทีม G) ย่อหน้าต่างตัวละครและกระเป๋าลง 20% ทั้งชุด (สเกลเดียว ไม่ยืดภาพ) จากขนาดเต็มจอแบบ D2
 * เดิมสองหน้าต่างสูงเกือบเต็มจอ ทับแถบลัด 1–8 · ย่อแล้วขอบบนเท่าเดิม ขอบล่างจึงอยู่เหนือแถบลัด
 * ถ้ายังทับ (HUD ใหญ่ จอเตี้ย) ย่อเพิ่มจนอยู่เหนือแถบลัด ไม่ต่ำกว่า V88_MIN_SHRINK
 */
export const V88_SHRINK = 0.8;
export const V88_MIN_SHRINK = 0.6;
/** ระยะเว้นเหนือแถบลัด (พิกเซลจอ) */
export const V88_HOTBAR_GAP = 10;
const V88_CANVAS = { w: 1440, h: 810 } as const;
/** ขอบล่างสุดของสองหน้าต่าง (หน่วยผัง) */
export const V88_BOTTOM = Math.max(V88_PANELS.character[1] + V88_PANELS.character[3], V88_PANELS.bag[1] + V88_PANELS.bag[3]);

export interface V88Fit {
  /** สเกลจากหน่วยผังเป็นพิกเซลจอ */
  scale: number;
  /** มุมซ้ายบนของผังบนจอ (พิกเซล) */
  x: number;
  y: number;
  /** กระเป๋าเลื่อนขวาจากตำแหน่งผังเดิม (หน่วยผัง) ให้ขอบขวาห่างขอบจอเท่าตัวละครห่างขอบซ้าย */
  bagShift: number;
}

/**
 * (G15.26 G15.27) จัดหน้าต่างบนจอ width × height: ตัวละครชิดซ้าย (ใต้รูปโปรไฟล์ที่เปิดมัน) กระเป๋าชิดขวา (ฝั่งปุ่มกระเป๋า)
 * ตรงกลางเห็นตัวละครในเกม · hotbarTop = ขอบบนของกลุ่มแถบลัดบนจอ ไม่มี = ย่อ 20% อย่างเดียว
 */
export function v88Fit(width: number, height: number, hotbarTop?: number): V88Fit {
  const base = Math.max(0.1, Math.min(width / V88_CANVAS.w, height / V88_CANVAS.h));
  const y = Math.round((height - V88_CANVAS.h * base) / 2);
  let scale = base * V88_SHRINK;
  if (hotbarTop !== undefined && Number.isFinite(hotbarTop)) {
    const room = (hotbarTop - V88_HOTBAR_GAP - y) / V88_BOTTOM;
    scale = Math.max(base * V88_MIN_SHRINK, Math.min(scale, room));
  }
  return { scale, x: 0, y, bagShift: width / scale - V88_CANVAS.w };
}

/**
 * (G7.112 แชมป์ 23 ธ.ค. เจ้าของขอ) ปุ่ม I และปุ่มกระเป๋า: เปิดกระเป๋าคู่หน้าตัวละคร
 * เปิดครบสองบานอยู่ = ปิดทั้งคู่ · เปิดบานเดียวหรือไม่มีเลย = เปิดบานที่ขาด (ได้ครบสองบาน) · C และรูปโปรไฟล์ยังเปิด/ปิดแค่หน้าตัวละคร
 */
export function v88BagKey(shown: { character: boolean; bag: boolean }): { character: boolean; bag: boolean } {
  const both = shown.character && shown.bag;
  return { character: !both, bag: !both };
}

/** กล่องหน้าต่างบนจอ (พิกเซล) ก่อนผู้เล่นลากย้าย */
export function v88PanelRect(key: keyof typeof V88_PANELS, fit: V88Fit): Rect {
  const [x, y, w, h] = V88_PANELS[key];
  const left = x + (key === "bag" ? fit.bagShift : 0);
  return { x: fit.x + left * fit.scale, y: fit.y + y * fit.scale, w: w * fit.scale, h: h * fit.scale };
}

/** ตำแหน่งแบบ V97 (ตัวละครแคบ) เก็บไว้เทียบ · ไม่ได้ใช้วาด */
export const V97_PANELS_NARROW = {
  character: [196, 21, 420, 766.5],
  bag: [648, 28.5, 592.5, 755],
} as const;

/**
 * ครึ่งขวา "ค่าสเตตัส" (หน่วยผัง เทียบมุมซ้ายบนของหน้าต่างตัวละคร · วัดจาก V88-shield.png × 0.75 ลบมุมหน้าต่าง 25.5, 21)
 * แถว STR–LUK กึ่งกลาง y 170 ห่างแถวละ 40 · ปุ่ม − + 35 × 34 · คืนแต้ม 115 × 38 · ยืนยันการปรับ 175 × 38
 */
export const V88_STAT = {
  divider: 417,
  head: { x: 435.5, y: 100, w: 300, h: 32 },
  rule: { x: 435.5, y: 140, w: 300 },
  rows: { y: 170, gap: 40, h: 34, key: 435.5, name: 497, valueRight: 636, minus: 655.5, plus: 700.5, button: 35 },
  reset: [435.5, 408, 115, 38],
  confirm: [560.5, 408, 175, 38],
} as const;

/** ตารางช่องกระเป๋า: 5 คอลัมน์ × 6 แถวที่เห็น (เลื่อนดูแถวถัดไป) · ช่อง 68 ห่าง 8 (V88: 93 / 104.5 px ย่อเล็กน้อยให้แถบเลื่อนอยู่ในกรอบ) */
export const V88_GRID = { cols: 5, rows: 6, slot: 68, gap: 8 } as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PopupPlace {
  x: number;
  y: number;
  /** below = กล่องอยู่ใต้ช่อง ลูกศรชี้ขึ้น · above = กล่องอยู่เหนือช่อง ลูกศรชี้ลง */
  side: "below" | "above";
  /** ตำแหน่งลูกศรจากขอบซ้ายของกล่อง */
  arrowX: number;
  /** (G7.110) สูงเกินทั้งบนและล่าง: เลื่อนกล่องเข้าจอแล้ว ไม่ชิดช่อง ซ่อนลูกศร */
  shifted?: boolean;
}

/** ขนาดกล่องรายละเอียดและลูกศร (หน่วยผัง · V88: 480 × 331 px) · arrow = ระยะช่องถึงกล่อง = ลูกศร V97 (สูง 12 ซ้อนกรอบ 2) */
/** (G7.126) ความสูงวัดจากเนื้อหาที่วาดจริง (ui/bag-v88.ts fitDetail) ที่นี่มีแค่ความกว้างและระยะลูกศร */
export const V88_POPUP = { w: 360, arrow: 10, margin: 8, arrowPad: 28 } as const;

/**
 * วางกล่องรายละเอียดชี้ที่ช่อง: ใต้ช่องถ้าพอ (แถวบน) ไม่พอ = เหนือช่อง (แถวล่าง)
 * แนวนอนกึ่งกลางช่องแล้วดันเข้าในจอ ลูกศรยังชี้กลางช่องเสมอ (ไม่ชิดมุมกล่องเกิน arrowPad)
 */
export function placePopup(slot: Rect, size: { w: number; h: number }, bounds: Rect, p = V88_POPUP, within?: { x: number; w: number }): PopupPlace {
  const below = slot.y + slot.h + p.arrow;
  const above = slot.y - p.arrow - size.h;
  const fitsBelow = below + size.h <= bounds.y + bounds.h - p.margin;
  const fitsAbove = above >= bounds.y + p.margin;
  // (G7.110) ไม่พอทั้งสองด้าน (กล่องของชุดเซ็ตมีคุณภาพ ตีบวก ออปชันสูง ~600 หน่วย จากแถวกลางของกระเป๋าที่ 1366):
  // ใช้ด้านที่เหลือที่มากกว่า แล้วเลื่อนกล่องเข้าจอทั้งกล่อง (ทับช่องได้ ดีกว่าตกขอบจอ)
  const roomBelow = bounds.y + bounds.h - p.margin - below;
  const roomAbove = slot.y - p.arrow - (bounds.y + p.margin);
  const side = fitsBelow || (!fitsAbove && roomBelow >= roomAbove) ? "below" : "above";
  const placed = side === "below" ? below : above;
  const y = fitsBelow || fitsAbove ? placed : Math.max(bounds.y + p.margin, Math.min(placed, bounds.y + bounds.h - p.margin - size.h));
  const cx = slot.x + slot.w / 2;
  // แนวนอน: อยู่ในหน้าต่างกระเป๋า (within) ถ้ากว้างพอ เหมือน V88 · ไม่พอ = อยู่ในจอ
  const lo = Math.max(bounds.x + p.margin, within ? within.x : -Infinity);
  const hi = Math.min(bounds.x + bounds.w - p.margin, within ? within.x + within.w : Infinity);
  const [left, right] = hi - lo >= size.w ? [lo, hi] : [bounds.x + p.margin, bounds.x + bounds.w - p.margin];
  let x = Math.min(right - size.w, Math.max(left, cx - size.w / 2));
  // (G7.113 G7.114 แชมป์ 23 ธ.ค.) เลื่อนเข้าจอแล้วทับช่อง: ย้ายไปข้างช่อง (ขวาก่อน ไม่พอ = ซ้าย) ในจอ
  // ให้ของใต้เมาส์ไม่ถูกบัง และคลิกที่สองของดับเบิลคลิกยังถึงช่อง
  if (y !== placed && x < slot.x + slot.w && x + size.w > slot.x) {
    const toRight = slot.x + slot.w + p.arrow, toLeft = slot.x - p.arrow - size.w;
    if (toRight + size.w <= bounds.x + bounds.w - p.margin) x = toRight;
    else if (toLeft >= bounds.x + p.margin) x = toLeft;
  }
  const arrowX = Math.min(size.w - p.arrowPad, Math.max(p.arrowPad, cx - x));
  return { x, y, side, arrowX, ...(y !== placed ? { shifted: true } : {}) };
}

/** หลอด 0–1 จากค่าและค่าสูงสุด (กันหารศูนย์และค่าเกิน) */
export function barFraction(value: number, max: number): number {
  if (!(max > 0) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value / max));
}

/** ช่องอุปกรณ์ตามภาพ V88 (ซ้าย: หมวก มือขวา มือซ้าย ประดับ 1 · ขวา: เสื้อ กางเกง ประดับ 2) · ยังไม่มีระบบสวมใส่ = ว่างทุกช่อง */
export const V88_EQUIP_SLOTS = [
  { id: "head", side: "left", row: 0 },
  { id: "right-hand", side: "left", row: 1 },
  { id: "left-hand", side: "left", row: 2 },
  { id: "accessory-1", side: "left", row: 3 },
  { id: "body", side: "right", row: 0 },
  { id: "legs", side: "right", row: 1 },
  { id: "accessory-2", side: "right", row: 3 },
] as const;
export type V88EquipSlot = (typeof V88_EQUIP_SLOTS)[number]["id"];
