// (G7.113 · แชมป์ 23 ธ.ค.) ข้อมูลกล่องรายละเอียดไอเทม ย้ายออกจาก ui/bag-v88.ts renderDetail (ข้อความทุกบรรทัดเหมือนเดิม)
// ให้กล่องในกระเป๋า/ช่องสวมใส่ (bag-v88) และกล่องลอยตอนชี้ของในร้านและคลัง (ui/item-hover.ts) ใช้ข้อมูลชุดเดียวกัน
// ตรรกะล้วน (ไม่มี DOM)
import { classHatRole, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { FOREST_GEAR, SETS, SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { forgeBonusLine } from "@upclass/shared/data/forge.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { MEADOW_GRADES, meadowLevel, optionText, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { FIELD_ATTRIBUTES, gearBonusOf, trainingOf } from "@upclass/shared/data/training.ts";
import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { detailPlan, fromPlan, itemFromParts, itemInfo, type DetailPlan } from "./bag-v88.ts";
import { itemLore } from "./item-lore.ts";
import { TH } from "./text-th.ts";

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
}

export interface ItemCardData {
  itemTypeId: string;
  name: string;
  /** หมวด · จำนวน (หรือ ระดับคุณภาพ · Lv. · อาชีพ) */
  sub: string;
  /** สีของระดับคุณภาพ · ไม่มี = สีปกติ */
  subColor?: string;
  lore: string;
  /** แถวใต้คำอธิบาย [ชื่อ ค่า] ตาม detailPlan */
  rows: Array<[string, string]>;
  plan: DetailPlan;
  /** ออปชันสุ่ม (ว่าง = ไม่มีกล่องออปชัน) */
  options: string[];
  /** "ได้จาก": บรรทัดยาวเต็มกว้าง ชื่อมอนสองคอลัมน์ เกินกี่ชนิด และรายชื่อเต็ม */
  from: { wide: string[]; names: string[]; more: number; all: string[] };
  /** ราคาขายต่อชิ้น · ไม่มี = ขายไม่ได้ */
  sellPrice: number | undefined;
}

const setRow = (family: string, n: 2 | 3): string =>
  n === 2
    ? family === "amber" ? "HP +26 · MP +15" : family === "windmill" ? "HP +20 · ตีโล่ +2%" : family === "caravan" ? "HP +15 · MP +10" : family === "pennant" ? "ตีโล่ +2%" : family === "maple" ? "ดาเมจ +1%" : "HP +18"
    : family === "amber" ? "ดาเมจ +2% · ตีโล่ +1.5%" : family === "windmill" ? "ดาเมจ +1.75% · ลดที่รับ 0.75%" : family === "caravan" ? "ดาเมจ +1.5% · ตีโล่ +1.5%" : family === "pennant" ? "ดาเมจ +1.25% · ลดที่รับ 0.75%" : family === "maple" ? "คริ +0.75% · ตีโล่ +1.5%" : "ลดที่รับ 1.25% · ตีโล่ +1.5%";

const format = (data: object) => Object.entries(data).filter(([, v]) => v !== 0).map(([k, v]) => k.toUpperCase() + " +" + v).join("   ·   ");

export function itemCardData(line: ItemCardLine, ctx: ItemCardContext): ItemCardData {
  const info = itemInfo(line.itemTypeId ?? "", line.name);
  const id = info.itemTypeId;
  const training = trainingOf(id);
  const q = line.quality;
  const forest = FOREST_GEAR.find((i) => i.id === id);
  const role = classHatRole(id);
  const owner = role ? { warrior: "Warrior", mage: "Mage", archer: "Archer" }[role] :
    forest ? (!forest.kind ? "ทุกอาชีพ" : ["bow", "quiver"].includes(forest.kind) ? "Archer" :
      ["staff", "spellbook"].includes(forest.kind) ? "Mage" : "Warrior") : undefined;
  const grade = q && MEADOW_GRADES[q.grade];
  let sub = `${TH.v88.categories[info.category] ?? ""}${line.qty === undefined ? "" : ` · ${TH.v88.qty(formatCount(line.qty))}`} · ${itemWeight(id)} WT`;
  if (q && grade) sub = grade.name + "  ·  Lv." + meadowLevel(id) + "  ·  " + (owner ?? training?.role ?? (id === ITEM.acornBow || id === ITEM.oakQuiver || id === ITEM.rangerLeaf ? "Archer" : id === ITEM.sporeSage || id === ITEM.leafStaff || id === ITEM.puffcapBook ? "Mage" : meadowLevel(id) === 10 ? "Warrior" : "ทุกอาชีพ"));
  // (G7.115) ยาจาก CONSUMABLES · ของดรอปที่ยังไม่มีคำอธิบายสร้างจากตารางดรอป (logic/item-lore.ts)
  const lore = itemLore(id) ?? TH.v88.describeNone;
  // (G7.110) แถวตาม detailPlan ตัวเดียวกับที่ bag-v88 ใช้จองความสูง
  const plan = detailPlan(id, q, line.forgeLevel);
  const family = SET_BY_ID[id];
  const set = family ? gearSets(ctx.equipped, "maple", ctx.equipmentClass ?? "warrior") : undefined;
  const rows: Array<[string, string]> = [];
  for (const r of plan.rows) {
    if (r === "stats") rows.push(["ค่าสเตตัส", format(FIELD_ATTRIBUTES[id] ?? {})]);
    else if (r === "power") rows.push(["พลังต่อสู้", format(gearBonusOf(id) ?? {})]);
    // (G8.35) ตีบวก: ค่า +ระดับจาก forge.ts ตัวเดียวกับที่ syncGearBonus และหน้าตัวละครใช้
    else if (r === "forge") rows.push(["ตีบวก", forgeBonusLine(id, line.forgeLevel) ?? ""]);
    else if (!family || !set) continue;
    else if (r === "set") rows.push([SETS[family].name, Math.min(set.counts[family], 3) + "/3" + (set.active === family ? " · ใช้งาน" : "")]);
    else if (r === "set-count") rows.push(["นับส่วน", "สองมือเซ็ตเดียวกันนับ 1 ส่วน"]);
    else if (r === "set-2") rows.push(["2 ส่วน", setRow(family, 2)]);
    else rows.push(["3 ส่วน", setRow(family, 3)]);
  }
  // (G7.30 G7.110) ร้าน โต๊ะทำของ ของเริ่มต้น รางวัล แล้วตามด้วยมอนที่ดรอป
  const parts = itemFromParts(id);
  const src = fromPlan(parts);
  return {
    itemTypeId: id,
    name: line.forgeLevel ? line.name : info.name,
    sub,
    ...(grade ? { subColor: grade.color } : {}),
    lore,
    rows,
    plan,
    options: q?.options.length ? q.options.map(optionText) : [],
    from: { wide: [...src.wide], names: [...src.names], more: src.more, all: [...parts.lines, ...parts.monsters] },
    sellPrice: info.sellPrice,
  };
}
