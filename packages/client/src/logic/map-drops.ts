// (G9.129 เจ้าของสั่ง 2 ม.ค. 2027) ของที่ดรอปทั้งแมพ: มอนทุกชนิดของแมพและบอส รวมเป็นรายการเดียวไม่ซ้ำ · ตรรกะล้วน ไม่มี DOM
// โอกาสทุกตัวมาจากฟังก์ชันเดียวกับที่เซิร์ฟเวอร์สุ่ม (fieldDrops, dropOdds ผ่าน chanceByLevel) และตารางบอส (FIELD_BOSSES)
// test/map-drops.test.ts เทียบกับมอนที่เซิร์ฟเวอร์วางจริงทุกแมพ: แมพใหม่ที่ข้อมูลไม่ครบ เทสต์แดงทันที
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { MEADOW_LEVEL_PROFILES } from "@upclass/shared/data/meadow-levels.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES, type DropChance, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { dropOdds } from "@upclass/shared/rules/combat.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { chanceByLevel, chanceText, homeMapOf, v88CategoryOf } from "./bag-v88.ts";

/** ชนิดมอนของแมพ 1 ชนิด (ทุกเลเวลรวมกัน) */
export interface MapMonster {
  def: MonsterTypeDef;
  levels: readonly number[];
  /** ตารางดรอปของแมพนี้ตามเลเวล (อินพุตของ chanceByLevel) */
  profiles: readonly { level: number; drops: readonly DropChance[] }[];
}

/**
 * (G7.214) Every monster whose home is this map, the same rule as the "ได้จาก" line of an item.
 * The accessory register was used before, but it only holds monsters that drop an accessory (Sun Ruins Lv 42–44 were missing).
 */
const typesOf = (mapId: string): MonsterTypeDef[] => Object.values(MONSTER_TYPES).filter((m) => !m.boss && homeMapOf(m.typeId) === mapId);

/** มอนประจำแมพ เรียงตามสมุดมอน · [] = เมือง หรือแมพที่ยังไม่มีมอนของตัวเอง (ยังไม่เปิดออนไลน์ G9.122) */
export function mapMonsters(mapId: string): MapMonster[] {
  if (mapId === "meadow-01") return FIELD_MONSTER_TYPE_IDS.map((id) => {
    // (G9.113) มอนทุ่งใบอ่อนชนิดเดียวมีหลายเลเวล · (G7.214) ห้องสุ่มจากตารางของเลเวลตัวนั้น การ์ดจึงคิดทีละเลเวลเหมือนกัน
    const def = MONSTER_TYPES[id]!;
    const rows = (MEADOW_LEVEL_PROFILES as Record<string, readonly { level: number }[]>)[def.codexKey ?? ""] ?? [{ level: def.level ?? 1 }];
    return { def, levels: rows.map((r) => r.level), profiles: rows.map(({ level }) => { const at = { ...def, level }; return { level, drops: fieldDrops(mapId, at) }; }) };
  });
  const byKey = new Map<string, MonsterTypeDef[]>();
  for (const m of typesOf(mapId)) {
    const key = m.codexKey ?? m.typeId;
    byKey.set(key, [...(byKey.get(key) ?? []), m]);
  }
  return [...byKey.values()].map((defs) => ({
    def: defs[0]!,
    levels: defs.map((m) => m.level ?? 1),
    profiles: defs.map((m) => ({ level: m.level ?? 1, drops: fieldDrops(mapId, m) })),
  }));
}

/** ของที่มอนชนิดนี้ดรอป ไม่ซ้ำ เรียงตามตาราง */
export const monsterDrops = (m: MapMonster): DropChance[] => {
  const seen = new Map<string, DropChance>();
  for (const d of m.profiles.flatMap((p) => p.drops)) if (!seen.has(d.itemTypeId)) seen.set(d.itemTypeId, d);
  return [...seen.values()];
};
export const monsterChance = (m: MapMonster, itemTypeId: string): string => chanceByLevel(m.profiles, itemTypeId);

export type DropGroup = "equipment" | "mapRare" | "material" | "use" | "other";
export const DROP_GROUPS: readonly (readonly [DropGroup, string])[] = [
  ["equipment", "อุปกรณ์"], ["mapRare", "ของหายากประจำแมพ"], ["material", "วัตถุดิบ"], ["use", "สมุนไพรและยา"], ["other", "อื่น ๆ"],
];
/** บอสใหญ่ และบอสรายชั่วโมง: ไม่บอกชื่อหรือจุดเกิด */
export const BOSS_SOURCE = { big: "บอสของแมพ", hourly: "บอสลับ" } as const;

export interface DropSource {
  /** ลำดับใน mapMonsters · ไม่มี = บอส */
  monster?: number;
  name: string;
  chance: string;
  /** โอกาสสูงสุดทุกเลเวล 0–1 ใช้เรียงเท่านั้น */
  best: number;
  qty: number;
}
export interface MapDrop {
  itemTypeId: string;
  pool?: string;
  group: DropGroup;
  /** ทุกตัวที่ดรอปชิ้นนี้ ง่ายสุดอยู่บน · บอสอยู่ท้าย เพราะนาน ๆ เกิดครั้ง เทียบโอกาสต่อตัวกับมอนทั่วไปไม่ได้ */
  sources: DropSource[];
}

function groupOf(itemTypeId: string, pool: string | undefined): DropGroup {
  if (pool === "mapRare" || pool === "equipment" || pool === "material") return pool;
  if (pool === "herb" || v88CategoryOf(itemTypeId) === "use") return "use";
  return equipmentOf(itemTypeId) ? "equipment" : "other";
}
const easiestFirst = (a: DropSource, b: DropSource) => Number(a.monster === undefined) - Number(b.monster === undefined) || b.best - a.best;

/** ของทุกชนิดที่แมพนี้ให้ได้ ไม่ซ้ำ · เรียงตามกลุ่ม ในกลุ่มได้ง่ายสุดก่อน ของที่มีแต่บอสให้อยู่ท้ายกลุ่ม */
export function mapDrops(mapId: string, monsters = mapMonsters(mapId)): MapDrop[] {
  const found = new Map<string, { pool?: string; sources: DropSource[] }>();
  const add = (itemTypeId: string, pool: string | undefined, source: DropSource) => {
    const item = found.get(itemTypeId) ?? { sources: [] };
    // ชิ้นเดียวกันอยู่คนละกลุ่มในมอนคนละตัวได้ · ของหายากประจำแมพนับเป็นของหายากเสมอ
    if (pool && (item.pool === undefined || pool === "mapRare")) item.pool = pool;
    item.sources.push(source);
    found.set(itemTypeId, item);
  };
  monsters.forEach((m, monster) => {
    const odds = m.profiles.map((p) => dropOdds(p.drops, p.level));
    for (const { itemTypeId, pool } of monsterDrops(m))
      add(itemTypeId, pool, { monster, name: m.def.name, chance: monsterChance(m, itemTypeId), best: Math.max(...odds.map((o) => o.get(itemTypeId) ?? 0)), qty: 1 });
  });
  for (const boss of FIELD_BOSSES) {
    if (!boss.open || boss.mapId !== mapId) continue;
    const name = boss.everyMs ? BOSS_SOURCE.hourly : BOSS_SOURCE.big;
    for (const { id, qty, chancePct } of boss.loot) add(id, undefined, { name, chance: chanceText(chancePct / 100), best: chancePct / 100, qty });
  }
  const order = DROP_GROUPS.map(([g]) => g);
  return [...found]
    .map(([itemTypeId, { pool, sources }]): MapDrop => ({ itemTypeId, ...(pool ? { pool } : {}), group: groupOf(itemTypeId, pool), sources: sources.sort(easiestFirst) }))
    .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || easiestFirst(a.sources[0]!, b.sources[0]!));
}
