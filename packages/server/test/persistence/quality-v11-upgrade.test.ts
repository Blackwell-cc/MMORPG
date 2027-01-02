// (แชมป์ G7.87 · 19 ธ.ค. 2026) ตรวจรวม G7.86 เกรดรายชิ้น: ไฟล์บันทึกรุ่น 11 แบบที่ใช้จริง → รุ่น 12 (quality_json ของ Codex)
// รุ่น 11 = main ก่อนเกรด (ผู้เล่น ของในกระเป๋า ของที่สวม คลัง รายการซื้อคืน) · ทำบนไฟล์ชั่วคราว ไม่แตะเซฟจริงหรือเบต้า 8096
// ของเก่าและของร้าน = NULL ใช้กติกาเดิม · ของมีเกรดย้ายครบทุกทางได้ชิ้นเดียว ค่าเดิม แม้ส่ง requestId ซ้ำ
// ฐานรุ่น 13 (ตีบวก G8.10 ต่อท้ายเกรด G7.85 · 22 ธ.ค. 2026): เปิดแล้วได้รุ่นล่าสุด · ถอยบนสำเนา 13 → 12 (แบบ forge-v11-upgrade) แล้ว 12 → 11
// ถอยกลับ: ลบ 4 คอลัมน์บนสำเนา ของที่มีเกรดกลายเป็นของธรรมดา (เกรดและออปชันหาย ตัวของยังอยู่)
import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { meadowLevel, rollMeadowQuality, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { tempSaves } from "./temp-save.ts";

// เหมือน DOWNGRADE_13_TO_12 ใน forge-v11-upgrade.test.ts (คัดลอกไว้ เพราะ import ไฟล์เทสต์จะรันเทสต์นั้นซ้ำ)
// (G1.30) รุ่น 14 = จุดยืนล่าสุด (ตารางเดียว) ดู spots-v13-upgrade.test.ts
const DOWNGRADE_14_TO_13 = "DROP TABLE player_spots; PRAGMA user_version = 13;";

const DOWNGRADE_13_TO_12 = `
  DROP TABLE forge_requests;
  DROP TABLE forge_levels;
  ALTER TABLE storage_stacks DROP COLUMN forge_level;
  ALTER TABLE buyback_entries DROP COLUMN forge_level;
  PRAGMA user_version = 12;
`;

export const DOWNGRADE_12_TO_11 = `
  ALTER TABLE item_stacks DROP COLUMN quality_json;
  ALTER TABLE equipped_items DROP COLUMN quality_json;
  ALTER TABLE storage_stacks DROP COLUMN quality_json;
  ALTER TABLE buyback_entries DROP COLUMN quality_json;
  PRAGMA user_version = 11;
`;

const P = "vet", Q = "other";
const SWORD = ITEM.trackerSword, SHIELD = ITEM.travelerShield, CAP = ITEM.leatherCap;
const DAY = 86_400_000;
const NPC = "town-buyer";

type Db = DatabaseSync;
const one = (db: Db, sql: string, ...a: (string | number)[]) => db.prepare(sql).get(...a) as Record<string, unknown> | undefined;
const version = (db: Db) => Number(one(db, "PRAGMA user_version")!.user_version);
// ตารางเสริมที่สร้างนอกเลขรุ่นทุกครั้งที่เปิดถึงรุ่นล่าสุด (G1.12 รูปลักษณ์ · ล้างสกิล) ถอยตามเลขรุ่นแล้วยังอยู่ โค้ดรุ่นเก่าไม่อ่าน (แบบ forge-v11-upgrade)
// (G7.98) novice_outfit_archive is created outside the version list, like the other side tables.
const SIDE_TABLES = ["account_storage_access", "account_storage_stacks", "bag_layouts", "battle_pass_kills", "battle_pass_progress", "daily_reward_progress", "discard_requests", "guild_applications", "guild_card_members", "guild_cards", "guild_help", "guild_invites", "guild_level_gifts", "guild_members", "guild_offers", "guild_points", "guild_profile", "guild_recruitment", "guilds", "mail_messages", "market_listings", "market_receipts", "name_tries", "name_words", "novice_outfit_archive", "oakheart_world", "player_appearance", "player_capacity", "player_fashion", "player_hotbars", "player_maps", "player_vitals", "remake_requests", "skill_reset_requests", "stat_reset_requests"];
const schemaOf = (db: Db) => (db.prepare(`SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND tbl_name NOT IN (${SIDE_TABLES.map((n) => `'${n}'`).join(",")}) ORDER BY name`).all() as { sql: string }[])
  .map((r) => JSON.stringify({ ...r, sql: r.sql?.replace(/\s+/g, " ") }));
const tables = (db: Db) => (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
const dump = (db: Db, names: string[]) => Object.fromEntries(names.map((n) => {
  const cols = (db.prepare(`PRAGMA table_info("${n}")`).all() as { name: string }[]).map((c) => `"${c.name}"`).filter((c) => c !== '"quality_json"' && c !== '"forge_level"');
  return [n, db.prepare(`SELECT ${cols.join(",")} FROM "${n}"`).all().map((r) => JSON.stringify(r)).sort()];
}));
const healthy = (db: Db) => {
  assert.equal(one(db, "PRAGMA integrity_check")!.integrity_check, "ok");
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
};
const QUALITY_TABLES = ["item_stacks", "equipped_items", "storage_stacks", "buyback_entries"];

/** ไฟล์รุ่น 11 แบบผู้เล่นจริง: ดาบ ผ้าคาดหัวในกระเป๋า วุ้น โล่ที่สวม คลัง และรายการซื้อคืนเก่า */
function seedV11(file: string, now: number): void {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file, { enableForeignKeyConstraints: true });
  migrate(db, 11);
  const player = db.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  player.run(P, "vet-key", "Vet", 14, 80, 1, 1, 5000, "meadow-01");
  player.run(Q, "other-key", "Other", 3, 5, 1, 1, 10, "meadow-01");
  const stack = db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked) VALUES (?, ?, ?, ?, ?, ?)");
  stack.run("old-sword", P, SWORD, 1, 2, 0);
  stack.run("old-cap", P, CAP, 1, 2, 0);
  stack.run("jelly", P, ITEM.slimeJelly, 40, 2, 0);
  stack.run("q-sword", Q, SWORD, 1, 2, 0);
  db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, locked, created_at, equipped_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(P, "left-hand", "worn-shield", SHIELD, 1, 2, 3);
  db.prepare("INSERT INTO storage_stacks (player_id, slot, item_type_id, qty, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)").run(P, 0, ITEM.slimeJelly, 30, 2, 2);
  db.prepare("INSERT INTO buyback_entries (entry_id, player_id, request_id, item_type_id, qty, price, sold_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("old-entry", P, "old-sale", ITEM.slimeJelly, 5, 2, now - 1000, now + DAY);
  db.close();
}

/** ทุกที่ที่ของหนึ่งชิ้นอยู่ได้: กระเป๋า ที่สวม คลัง รายการซื้อคืน */
async function whereIs(s: DurableServices, instanceId: string) {
  const has = (x: { quality?: Quality }) => x.quality?.instanceId === instanceId;
  return {
    bag: (await s.save.getInventory(P)).filter(has),
    worn: (await s.save.getEquipped(P)).filter(has),
    stored: (await s.save.getStorage(P)).filter(has),
    buyback: (await s.shop.listBuyback(P)).filter(has),
  };
}
/** ชิ้นนี้อยู่ที่เดียว 1 ชิ้น และเกรดกับออปชันตรงกับตอนสุ่มทุกค่า */
async function exactlyOnce(s: DurableServices, q: Quality, at: "bag" | "worn" | "stored" | "buyback", label: string) {
  const w = await whereIs(s, q.instanceId);
  const counts = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v.length]));
  assert.deepEqual(counts, { bag: 0, worn: 0, stored: 0, buyback: 0, [at]: 1 }, label);
  assert.deepEqual(w[at][0]!.quality, q, label + " ค่าเดิม");
  return w[at][0]!;
}

test("G7.87 รุ่น 11 → 12: ข้อมูลเดิมครบ NULL ใช้กติกาเดิม · ของมีเกรดย้ายทุกทางได้ชิ้นเดียวแม้ส่งซ้ำ · ถอยกลับบนสำเนา", async (t) => {
  assert.equal(SCHEMA_VERSION, 14, "รุ่น 12 เกรดรายชิ้น · รุ่น 13 ตีบวก · รุ่น 14 จุดยืนล่าสุด");
  const now = Date.now();
  const saves = tempSaves(t);
  seedV11(saves.file, now);
  const v11 = new DatabaseSync(saves.file, { readOnly: true });
  const v11Tables = tables(v11), v11Schema = schemaOf(v11), v11Rows = dump(v11, v11Tables);
  v11.close();

  // ---------- อัปเดตรุ่น 11 → ล่าสุด (เปิดด้วยระบบบันทึกจริง) ----------
  let s = saves.open();
  {
    const raw = new DatabaseSync(saves.file, { readOnly: true });
    assert.equal(version(raw), SCHEMA_VERSION);
    healthy(raw);
    assert.deepEqual(dump(raw, v11Tables), v11Rows, "ทุกแถวเดิมอยู่ครบ");
    for (const tb of QUALITY_TABLES) assert.equal(Number(one(raw, `SELECT COUNT(*) AS n FROM ${tb} WHERE quality_json IS NOT NULL`)!.n), 0, tb);
    raw.close();
  }
  assert.ok((await s.save.getInventory(P)).every((x) => x.quality === undefined));
  assert.ok((await s.save.getEquipped(P)).every((x) => x.quality === undefined));
  assert.ok((await s.save.getStorage(P)).every((x) => x.quality === undefined));
  assert.ok((await s.shop.listBuyback(P)).every((x) => x.quality === undefined));

  const equip = (requestId: string, stackId: string, level: number) =>
    s.equipment.answer({ playerId: P, requestId, kind: "equip", level, role: "warrior", dead: false, stackId });
  const unequip = (requestId: string, slot: string) =>
    s.equipment.answer({ playerId: P, requestId, kind: "unequip", level: 10, role: "warrior", dead: false, slot });

  // ---------- ของเก่า (NULL) ใช้เลเวลเดิมของชนิด · ไม่ใช้เลเวลของทุ่ง ----------
  const oldLevel = equipmentOf(SWORD)!.minLevel;
  assert.ok(oldLevel < meadowLevel(SWORD), "ดาบเก่าเลเวลต่ำกว่าดาบมีเกรด จึงเห็นความต่าง");
  assert.equal((await equip("old-low", "old-sword", oldLevel - 1)).ok, false);
  assert.ok((await equip("old-ok", "old-sword", oldLevel)).ok, "ดาบเก่า NULL สวมได้ที่เลเวลเดิม");
  assert.ok((await unequip("old-off", "right-hand")).ok);
  assert.equal((await s.save.getInventory(P)).find((x) => x.stackId === "old-sword")?.quality, undefined);

  // ---------- เก็บของมีเกรดจากพื้น (หายาก 2 ออปชัน) · ส่งซ้ำได้ผลเดิม ----------
  const draws = [0.99, 0, 0.99, 0, 0.99];
  const q = rollMeadowQuality(SWORD, "inst-sword", () => draws.shift()!)!;
  assert.equal(q.grade, "rare");
  assert.equal(q.options.length, 2);
  const [ground] = s.loot.spawnDrops({ monsterId: "m1", x: 12, y: 12, topDamagePlayerId: P, now: 0, drops: [{ itemTypeId: SWORD, qty: 1, x: 12, y: 12, quality: q }] });
  const pick = { requestId: "pick-1", playerId: P, playerX: 12, playerY: 12, dropId: ground!.dropId, now: 1 };
  const got = await s.loot.pickup(pick);
  assert.ok(got.ok && got.stack);
  assert.deepEqual(await s.loot.pickup(pick), got, "เก็บซ้ำ requestId เดิม ได้ผลเดิม");
  let piece = await exactlyOnce(s, q, "bag", "หลังเก็บ");
  const stackId = (piece as { stackId: string }).stackId;

  // ---------- สวม: ต้องเลเวลของทุ่ง · ส่งซ้ำไม่ซ้ำชิ้น ----------
  assert.equal((await equip("eq-low", stackId, meadowLevel(SWORD) - 1)).ok, false, "ดาบมีเกรดต้องเลเวลทุ่ง");
  const eq = await equip("eq-1", stackId, meadowLevel(SWORD));
  assert.ok(eq.ok);
  assert.deepEqual(await equip("eq-1", stackId, meadowLevel(SWORD)), eq);
  await exactlyOnce(s, q, "worn", "หลังสวม");
  const un = await unequip("un-1", "right-hand");
  assert.ok(un.ok);
  assert.deepEqual(await unequip("un-1", "right-hand"), un);
  await exactlyOnce(s, q, "bag", "หลังถอด");

  // ---------- ปิดเปิดเซิร์ฟเวอร์ ----------
  await s.save.close();
  s = saves.open();
  await exactlyOnce(s, q, "bag", "หลังเปิดใหม่");

  // ---------- คลัง: ฝาก ถอน ส่งซ้ำ ----------
  const dep = { playerId: P, requestId: "dep-1", kind: "deposit" as const, stackId, qty: 1, place: null };
  const d1 = await s.storage.answer(dep);
  assert.ok(d1.ok, JSON.stringify(d1));
  assert.deepEqual(await s.storage.answer(dep), d1);
  const stored = await exactlyOnce(s, q, "stored", "หลังฝาก");
  const wd = { playerId: P, requestId: "wd-1", kind: "withdraw" as const, slot: (stored as { slot: number }).slot, qty: 1, place: null };
  const w1 = await s.storage.answer(wd);
  assert.ok(w1.ok, JSON.stringify(w1));
  assert.deepEqual(await s.storage.answer(wd), w1);
  piece = await exactlyOnce(s, q, "bag", "หลังถอน");

  // ---------- ขายตะกร้า → ซื้อคืน ส่งซ้ำ ----------
  const cart = { requestId: "cart-1", playerId: P, npcId: NPC, lines: [{ stackId: (piece as { stackId: string }).stackId, qty: 1 }] };
  const c1 = await s.shop.sellCart(cart);
  assert.ok(!("reason" in c1), JSON.stringify(c1));
  assert.deepEqual(await s.shop.sellCart(cart), c1);
  const entry = await exactlyOnce(s, q, "buyback", "หลังขายตะกร้า");
  const bb = { requestId: "bb-1", playerId: P, npcId: NPC, lines: [{ entryId: (entry as { entryId: string }).entryId, qty: 1 }] };
  const b1 = await s.shop.buyback(bb);
  assert.ok(!("reason" in b1), JSON.stringify(b1));
  assert.deepEqual(await s.shop.buyback(bb), b1);
  await exactlyOnce(s, q, "bag", "หลังซื้อคืน");

  // ---------- ขายรายชนิด (ทางเก่า C2S.sell): ขายกองเก่าสุดก่อน ----------
  // ดาบเก่า NULL อยู่ก่อนในกระเป๋า จึงถูกขายก่อน ของมีเกรดยังอยู่ · ส่งซ้ำไม่ขายเพิ่ม
  const sell = { requestId: "sell-1", playerId: P, npcId: NPC, itemTypeId: SWORD, qty: 1 };
  const s1 = await s.shop.sell(sell);
  assert.equal(typeof s1, "object", String(s1));
  assert.deepEqual(await s.shop.sell(sell), s1);
  assert.equal((await s.save.getInventory(P)).some((x) => x.stackId === "old-sword"), false, "ดาบเก่าถูกขาย");
  await exactlyOnce(s, q, "bag", "ขายรายชนิดไม่แตะของมีเกรดเมื่อยังมีกองเก่า");
  // ถ้าเหลือแต่ของมีเกรด ทางนี้ขายของมีเกรด และรายการซื้อคืนพาเกรดไปด้วย
  const s2 = await s.shop.sell({ requestId: "sell-2", playerId: P, npcId: NPC, itemTypeId: SWORD, qty: 1 });
  assert.equal(typeof s2, "object", String(s2));
  await exactlyOnce(s, q, "buyback", "ขายรายชนิดพาเกรดไปรายการซื้อคืน");
  // ของคนอื่นไม่ถูกแตะ
  assert.equal((await s.save.getInventory(Q)).filter((x) => x.itemTypeId === SWORD).length, 1);
  await s.save.close();

  // ---------- ถอยกลับรุ่น 11 บนสำเนา ----------
  const copy = saves.file.replace(/save\.sqlite$/, "rollback.sqlite");
  copyFileSync(saves.file, copy);
  {
    const db = new DatabaseSync(copy, { enableForeignKeyConstraints: true });
    const before = dump(db, v11Tables);
    assert.equal(Number(one(db, "SELECT COUNT(*) AS n FROM buyback_entries WHERE quality_json IS NOT NULL")!.n), 1);
    db.exec("BEGIN IMMEDIATE"); db.exec(DOWNGRADE_14_TO_13); db.exec(DOWNGRADE_13_TO_12); db.exec("COMMIT");
    assert.equal(version(db), 12);
    db.exec("BEGIN IMMEDIATE"); db.exec(DOWNGRADE_12_TO_11); db.exec("COMMIT");
    assert.equal(version(db), 11);
    healthy(db);
    assert.deepEqual(schemaOf(db), v11Schema, "โครงสร้างเหมือนไฟล์รุ่น 11 ทุกตาราง");
    assert.deepEqual(tables(db).filter((n) => !v11Tables.includes(n)), SIDE_TABLES, "เหลือแค่ตารางเสริมนอกเลขรุ่น");
    assert.deepEqual(dump(db, v11Tables), before, "ข้อมูลทุกแถวอยู่ครบ (ขาดแค่เกรด)");
    migrate(db, 11);
    assert.equal(version(db), 11);
    db.close();
  }
  // สำเนาที่ถอยแล้วอัปเดตขึ้นรุ่นล่าสุดได้อีก ทุกชิ้นเป็น NULL (ของธรรมดา)
  const again = new DatabaseSync(copy, { enableForeignKeyConstraints: true });
  migrate(again);
  assert.equal(version(again), SCHEMA_VERSION);
  healthy(again);
  for (const tb of QUALITY_TABLES) assert.equal(Number(one(again, `SELECT COUNT(*) AS n FROM ${tb} WHERE quality_json IS NOT NULL`)!.n), 0, tb);
  again.close();
});
