// (G1.30 25 ธ.ค. 2026) รุ่น 13 → 14 จุดยืนล่าสุด: เพิ่มตาราง player_spots อย่างเดียว ข้อมูลเดิมทุกตารางทุกช่องเหมือนเดิม
// ถอยกลับ: โค้ดรุ่น 13 เปิดไฟล์รุ่น 14 ไม่ได้ (migrate โยน) ต้องคืนไฟล์สำรอง หรือรัน DOWNGRADE_14_TO_13 บนไฟล์ตอนเซิร์ฟเวอร์ปิด (เสียแค่จุดยืน)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tempSaves } from "./temp-save.ts";

export const DOWNGRADE_14_TO_13 = "DROP TABLE player_spots; PRAGMA user_version = 13;";

const version = (db: DatabaseSync) => Number((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version);
const tables = (db: DatabaseSync) =>
  (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
const schemaOf = (db: DatabaseSync, names: string[]) =>
  (db.prepare("SELECT name, tbl_name, sql FROM sqlite_master ORDER BY name").all() as { tbl_name: string }[]).filter((r) => names.includes(r.tbl_name)).map((r) => JSON.stringify(r));
const dump = (db: DatabaseSync, names: string[]) =>
  Object.fromEntries(names.map((n) => [n, db.prepare(`SELECT rowid AS _r, * FROM "${n}" ORDER BY rowid`).all().map((r) => JSON.stringify(r))]));

test("G1.30 รุ่น 13 → 14: ทุกตารางเดิมเหมือนเดิมทุกช่อง ผู้เล่นเก่ายังไม่มีจุดยืน · ถอยเป็นรุ่น 13 ได้โดยเสียแค่จุดยืน แล้วขึ้นใหม่ได้", async (t) => {
  assert.equal(SCHEMA_VERSION, 14);
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const old = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(old, 13);
  const put = old.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id) VALUES (?, ?, ?, ?, ?, 1, 2, ?, ?)");
  put.run("vet", "vet-key", "Vet", 9, 40, 300, "hollowwood-01");
  put.run("new", "new-key", "New", 1, 0, 0, null);
  old.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('j1', 'vet', ?, 12, 1)").run(ITEM.slimeJelly);
  old.exec("INSERT INTO forge_levels (stack_id, level) VALUES ('j1', 3)");
  old.exec("INSERT INTO quest_progress (player_id, quest_id, progress, goal, completed_at, updated_at) VALUES ('vet', 'q', 1, 1, 5, 5)");
  const names = tables(old), rows = dump(old, names), schema = schemaOf(old, names);
  old.close();

  const s = saves.open();
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal(version(raw), 14);
    assert.deepEqual(dump(raw, names), rows, "ข้อมูลเดิมทุกแถวทุกช่อง (รวม updated_at)");
    assert.deepEqual(schemaOf(raw, names), schema, "โครงสร้างตารางเดิมไม่เปลี่ยน");
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(raw.prepare("PRAGMA foreign_key_check").all(), []);
    assert.deepEqual(raw.prepare("SELECT * FROM player_spots").all(), []);
  } finally {
    raw.close();
  }
  assert.equal(await s.world.getLastMap("vet"), "hollowwood-01");
  assert.equal(await s.world.getLastSpot("vet"), null, "ผู้เล่นเก่าครั้งแรกหลังอัปเดต = จุดเกิดของแมพเดิม");

  // จดจุดยืนระหว่างเล่นไม่แตะแถวผู้เล่น
  await s.world.saveSpots("hollowwood-01", [{ playerId: "vet", x: 10, y: 20 }]);
  assert.deepEqual(await s.world.getLastSpot("vet"), { mapId: "hollowwood-01", x: 10, y: 20 });
  await s.save.close();

  const back = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  try {
    assert.deepEqual(dump(back, names), rows);
    back.exec("BEGIN IMMEDIATE");
    back.exec(DOWNGRADE_14_TO_13);
    back.exec("COMMIT");
    assert.equal(version(back), 13);
    assert.deepEqual(dump(back, names), rows, "ถอยแล้วข้อมูลอื่นครบ");
    assert.deepEqual(schemaOf(back, names), schema);
    migrate(back);
    assert.equal(version(back), 14);
    assert.deepEqual(back.prepare("SELECT * FROM player_spots").all(), []);
    // ถอยแบบตั้งเลขรุ่นอย่างเดียว (ลืมลบตาราง) ก็ขึ้นใหม่ได้ และจุดเก่าไม่กลับมา
    back.exec("INSERT INTO player_spots VALUES ('vet', 'hollowwood-01', 1, 2, 3); PRAGMA user_version = 13;");
    migrate(back);
    assert.deepEqual(back.prepare("SELECT * FROM player_spots").all(), []);
  } finally {
    back.close();
  }
});
