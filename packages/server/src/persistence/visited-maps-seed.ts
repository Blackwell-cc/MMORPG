// (G9.107 เจ้าของสั่ง 27 ธ.ค. 2026) ตารางแมพที่เคยไป: แมพที่ยังไม่เคยไปเป็นขาวดำในแผนที่โลก วาร์ปและเดินอัตโนมัติไปไม่ได้
// ตารางเพิ่มเติมนอกเลขรุ่น (แบบเดียวกับ player_appearance) เซิร์ฟเวอร์รุ่นก่อนเปิดไฟล์เดียวกันได้ ย้อนรุ่นได้
// ตัวละครที่เล่นมาก่อนมีตารางนี้: เติมครั้งเดียวจากหลักฐานในไฟล์ ไม่เดา
//   แมพล่าสุด · จุดยืนที่จดไว้ · ของที่เคยเก็บซึ่งดรอปจากมอนของแมพเดียว (ไม่มีทางอื่นได้)
import type { DatabaseSync } from "node:sqlite";
import { itemOrigins } from "@upclass/shared/data/item-origins.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { FIRST_MAP } from "@upclass/shared";

/** มอนของแมพรอบเมืองใช้รหัส hollow.<แมพ>- · ที่เหลือคือมอนทุ่งใบอ่อน (ตารางเดียวกับที่ห้องวางมอน) */
const HOMES: readonly (readonly [string, string])[] = [
  ["hollow.grove-", "amber-root-01"], ["hollow.mill-", "windmill-bluff-01"], ["hollow.camp-", "caravan-camp-01"],
  ["hollow.tower-", "watchtower-01"], ["hollow.stairs-", "forest-stairs-01"], ["hollow.", "hollowwood-01"],
];
const homeOf = (typeId: string): string => HOMES.find(([prefix]) => typeId.startsWith(prefix))?.[1] ?? FIRST_MAP.id;

/** ไอเทมที่ดรอปจากมอนของแมพเดียว และไม่มีร้าน เควส หรือโต๊ะทำของให้ → แมพนั้น */
export function dropHomes(): Map<string, string> {
  const maps = new Map<string, Set<string>>();
  for (const m of Object.values(MONSTER_TYPES)) for (const d of m.drops ?? []) {
    const at = maps.get(d.itemTypeId) ?? new Set<string>();
    maps.set(d.itemTypeId, at.add(homeOf(m.typeId)));
  }
  return new Map([...maps].filter(([id, at]) => at.size === 1 && itemOrigins(id).length === 0).map(([id, at]) => [id, [...at][0]!]));
}

export function ensureVisitedMaps(db: DatabaseSync, now: number = Date.now()): void {
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'player_maps'").get()) return;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`CREATE TABLE player_maps (
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      map_id TEXT NOT NULL,
      first_at INTEGER NOT NULL,
      PRIMARY KEY (player_id, map_id)
    ) STRICT`);
    db.prepare("INSERT OR IGNORE INTO player_maps SELECT player_id, last_map_id, ? FROM players WHERE last_map_id IS NOT NULL").run(now);
    db.prepare("INSERT OR IGNORE INTO player_maps SELECT player_id, map_id, ? FROM player_spots").run(now);
    const homes = dropHomes();
    const add = db.prepare("INSERT OR IGNORE INTO player_maps (player_id, map_id, first_at) VALUES (?, ?, ?)");
    const picked = db.prepare("SELECT player_id AS p, json_extract(result_json, '$.stack.itemTypeId') AS i FROM pickup_requests WHERE ok = 1 GROUP BY 1, 2").all() as { p: string; i: string | null }[];
    for (const { p, i } of picked) {
      const home = i === null ? undefined : homes.get(i);
      if (home) add.run(p, home, now);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
