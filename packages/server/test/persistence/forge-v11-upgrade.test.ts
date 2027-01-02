// (แชมป์ G8.34 · 19 ธ.ค. 2026) ตรวจรวม G8.10 ตีบวก: ไฟล์บันทึกรุ่น 12 แบบที่ใช้จริง → รุ่น 13 → ใช้งาน → ถอยกลับรุ่น 12
// รุ่น 12 = main ก่อนตีบวก (ผู้เล่น ของในกระเป๋า ของที่สวม คลัง รายการซื้อคืน) · ทำบนไฟล์ชั่วคราวเท่านั้น
// ถอยกลับ: ไฟล์รุ่น 13 เปิดด้วยโค้ดรุ่น 12 ไม่ได้ (migrate โยน) ต้องคืนไฟล์สำรอง หรือรัน DOWNGRADE_13_TO_12 ด้านล่างบนสำเนา
// ผลของการถอย: ระดับตีบวกและประวัติคำขอตีบวกหายทั้งหมด ของ เงิน วัตถุดิบที่ใช้ไปแล้วไม่คืน ข้อมูลอื่นอยู่ครบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { forgeStep } from "@upclass/shared/data/forge.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tempSaves } from "./temp-save.ts";

// (G1.30) รุ่น 14 = จุดยืนล่าสุด (ตารางเดียว) ดู spots-v13-upgrade.test.ts
const DOWNGRADE_14_TO_13 = "DROP TABLE player_spots; PRAGMA user_version = 13;";

export const DOWNGRADE_13_TO_12 = `
  DROP TABLE forge_requests;
  DROP TABLE forge_levels;
  ALTER TABLE storage_stacks DROP COLUMN forge_level;
  ALTER TABLE buyback_entries DROP COLUMN forge_level;
  PRAGMA user_version = 12;
`;

const P = "vet", Q = "other";
const SWORD = ITEM.trackerSword, SHIELD = ITEM.travelerShield, CAP = ITEM.leatherCap;
const BAG = { maxBagStacks: 200, maxStackQty: 1, stackable: false };
const MAT = { maxBagStacks: 200, maxStackQty: 9999, stackable: true };
const rules = (id: string) => (id === ITEM.shellShard || id === ITEM.spores ? MAT : BAG);
const DAY = 86_400_000;

type Db = DatabaseSync;
const one = (db: Db, sql: string, ...a: (string | number)[]) => db.prepare(sql).get(...a) as Record<string, unknown> | undefined;
const version = (db: Db) => Number(one(db, "PRAGMA user_version")!.user_version);
const schemaOf = (db: Db) => (db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND tbl_name NOT IN ('account_storage_access', 'account_storage_stacks', 'bag_layouts', 'battle_pass_kills', 'battle_pass_progress', 'daily_reward_progress', 'discard_requests', 'guild_applications', 'guild_profile', 'guild_recruitment', 'player_capacity', 'guild_cards', 'guild_card_members', 'guild_offers', 'guild_help', 'guild_points', 'guild_level_gifts', 'guild_invites', 'guild_members', 'guilds', 'oakheart_world', 'player_appearance', 'player_fashion', 'player_hotbars', 'player_maps', 'player_vitals', 'remake_requests', 'skill_reset_requests', 'stat_reset_requests', 'mail_messages', 'market_listings', 'market_receipts', 'name_tries', 'name_words', 'novice_outfit_archive') ORDER BY name").all() as { sql: string }[]) // player_appearance: main สร้างตอนเปิดใช้ ไม่อยู่ในรายการอัปเกรด
  .map((r) => JSON.stringify({ ...r, sql: r.sql?.replace(/\s+/g, " ") }));
const tables = (db: Db) => (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
const dump = (db: Db, names: string[]) => Object.fromEntries(names.map((n) => {
  const cols = (db.prepare(`PRAGMA table_info("${n}")`).all() as { name: string }[]).map((c) => `"${c.name}"`).filter((c) => c !== '"forge_level"');
  return [n, db.prepare(`SELECT ${cols.join(",")} FROM "${n}"`).all().map((r) => JSON.stringify(r)).sort()];
}));
const healthy = (db: Db) => {
  assert.equal(one(db, "PRAGMA integrity_check")!.integrity_check, "ok");
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
};

/** ไฟล์รุ่น 12 แบบผู้เล่นจริง: เงิน ของสวม 2 ชิ้น (1 ชิ้นล็อก) ดาบในกระเป๋า วัตถุดิบ คลัง ซื้อคืน และผู้เล่นอีกคน */
function seedV11(file: string, now: number): void {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file, { enableForeignKeyConstraints: true });
  migrate(db, 12);
  const player = db.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  player.run(P, "vet-key", "Vet", 14, 80, 1, 1, 5000, "town-01");
  player.run(Q, "other-key", "Other", 3, 5, 1, 1, 10, "meadow-01");
  const stack = db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked) VALUES (?, ?, ?, ?, ?, ?)");
  stack.run("bag-sword", P, SWORD, 1, 2, 0);
  stack.run("bag-cap", P, CAP, 1, 2, 0);
  stack.run("rock", P, ITEM.shellShard, 40, 2, 0);
  stack.run("dust", P, ITEM.spores, 10, 2, 0);
  stack.run("q-sword", Q, SWORD, 1, 2, 0);
  const worn = db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, locked, created_at, equipped_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  worn.run(P, "left-hand", "worn-shield", SHIELD, 0, 2, 3);
  worn.run(P, "right-hand", "worn-sword", SWORD, 1, 2, 3);
  db.prepare("INSERT INTO storage_stacks (player_id, slot, item_type_id, qty, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)").run(P, 0, ITEM.slimeJelly, 30, 2, 2);
  db.prepare("INSERT INTO buyback_entries (entry_id, player_id, request_id, item_type_id, qty, price, sold_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("old-entry", P, "old-sale", ITEM.slimeJelly, 5, 2, now - 1000, now + DAY);
  db.close();
}

test("G8.10 รุ่น 12 → 13: ข้อมูลเดิมครบ · ตีบวกไม่ซ้ำเมื่อส่งซ้ำ · ระดับตามของไปทุกที่ · ถอยกลับรุ่น 12 ได้บนสำเนา", async (t) => {
  assert.equal(SCHEMA_VERSION, 14, "รุ่น 13 ตีบวก · รุ่น 14 จุดยืนล่าสุด");
  const now = Date.now();
  const saves = tempSaves(t);
  seedV11(saves.file, now);

  const v11 = new DatabaseSync(saves.file, { readOnly: true });
  const v11Tables = tables(v11), v11Schema = schemaOf(v11), v11Rows = dump(v11, v11Tables);
  v11.close();

  // ---------- อัปเดตรุ่น 13 (เปิดด้วยระบบบันทึกจริง) ----------
  let s = saves.open();
  {
    const raw = new DatabaseSync(saves.file, { readOnly: true });
    assert.equal(version(raw), SCHEMA_VERSION);
    healthy(raw);
    assert.deepEqual(dump(raw, v11Tables), v11Rows, "ทุกแถวเดิมอยู่ครบ");
    assert.equal(one(raw, "SELECT forge_level FROM storage_stacks")!.forge_level, 0);
    assert.equal(one(raw, "SELECT forge_level FROM buyback_entries")!.forge_level, 0);
    raw.close();
  }
  assert.ok((await s.save.getInventory(P)).every((x) => x.forgeLevel === undefined));
  assert.equal((await s.save.getEquipped(P)).find((e) => e.slot === "right-hand")!.locked, true);

  const forge = (requestId: string, stackId: string, level: number, player = P) => s.save.commitForge(player, { requestId, stackId, level, npcId: "smith" });
  const coinsNow = () => { const d = new DatabaseSync(saves.file, { readOnly: true }); try { return Number(one(d, "SELECT coins FROM players WHERE player_id=?", P)!.coins); } finally { d.close(); } };
  const qtyOf = async (id: string) => (await s.save.getInventory(P)).filter((x) => x.itemTypeId === id).reduce((n, x) => n + x.qty, 0);

  // ---------- ตีบวก: ระดับ 0→1 และ 1→2 สำเร็จเสมอ (100%) ----------
  const s0 = forgeStep(0)!, s1 = forgeStep(1)!;
  assert.equal(s0.chance, 100); assert.equal(s1.chance, 100);
  const first = await forge("f1", "worn-shield", 0);
  assert.deepEqual(first, { requestId: "f1", stackId: "worn-shield", ok: true, success: true, itemTypeId: SHIELD, before: 0, after: 1 });
  assert.equal(coinsNow(), 5000 - s0.coins);
  assert.equal(await qtyOf(ITEM.shellShard), 40 - 1);
  // ส่งซ้ำ requestId เดิม (รีโหลด/ต่อใหม่): ได้ผลเดิม ไม่หักเงินซ้ำ ไม่บวกซ้ำ
  assert.deepEqual(await forge("f1", "worn-shield", 0), first);
  assert.deepEqual(await forge("f1", "worn-shield", 1), first);
  assert.equal(coinsNow(), 5000 - s0.coins);
  assert.equal(await qtyOf(ITEM.shellShard), 39);
  // requestId ใหม่แต่ระดับเก่า (หน้าจอค้าง): ไม่ตี
  assert.deepEqual(await forge("f1b", "worn-shield", 0), { requestId: "f1b", ok: false, reason: "changed" });
  assert.equal(coinsNow(), 5000 - s0.coins);
  // ของล็อก ของคนอื่น ของที่ไม่ใช่อุปกรณ์: ไม่ตี ไม่หัก
  assert.deepEqual(await forge("f-lock", "worn-sword", 0), { requestId: "f-lock", ok: false, reason: "locked" });
  assert.deepEqual(await forge("f-other", "q-sword", 0), { requestId: "f-other", ok: false, reason: "invalid" });
  assert.deepEqual(await forge("f-rock", "rock", 0), { requestId: "f-rock", ok: false, reason: "invalid" });
  assert.equal(coinsNow(), 5000 - s0.coins);

  assert.deepEqual(await forge("f2", "worn-shield", 1), { requestId: "f2", stackId: "worn-shield", ok: true, success: true, itemTypeId: SHIELD, before: 1, after: 2 });
  assert.equal((await forge("f3", "bag-sword", 0)).ok, true);
  assert.equal(coinsNow(), 5000 - s0.coins - s1.coins - s0.coins);

  // ---------- ระดับตามของ: ถอด สวม คลัง ขาย ซื้อคืน ปิดเปิดเซิร์ฟเวอร์ ----------
  const levelOf = async (id: string) => (await s.save.getInventory(P)).find((x) => x.stackId === id)?.forgeLevel;
  assert.equal((await s.save.getEquipped(P)).find((e) => e.slot === "left-hand")!.forgeLevel, 2);
  assert.ok(!("reason" in await s.save.commitUnequip({ requestId: "u1", playerId: P, slot: "left-hand", maxBagStacks: 200 })));
  assert.equal(await levelOf("worn-shield"), 2, "ถอดแล้วยัง +2");
  assert.ok(!("reason" in await s.save.commitEquip({ requestId: "e1", playerId: P, stackId: "worn-shield", judge: () => "left-hand", maxBagStacks: 200 })));
  assert.equal((await s.save.getEquipped(P)).find((e) => e.slot === "left-hand")!.forgeLevel, 2, "สวมกลับยัง +2");

  await s.save.close();
  s = saves.open();
  assert.equal((await s.save.getEquipped(P)).find((e) => e.slot === "left-hand")!.forgeLevel, 2, "ปิดเปิดเซิร์ฟเวอร์ (ย้ายแมพ) ยัง +2");
  assert.equal(await levelOf("bag-sword"), 1);

  // คลัง: ฝาก → ช่องคลังจำ +1 · ถอน → กองใหม่ +1
  const dep = await s.save.commitDeposit({ requestId: "d1", playerId: P, stackId: "bag-sword", qty: 1, maxSlots: STORAGE_SLOTS, stackCap: () => 1 });
  assert.ok(!("reason" in dep), JSON.stringify(dep));
  const stored = (await s.save.getStorage(P)).find((x) => x.itemTypeId === SWORD)!;
  assert.equal(stored.forgeLevel, 1);
  assert.equal(await levelOf("bag-sword"), undefined);
  assert.ok(!("reason" in await s.save.commitWithdraw({ requestId: "w1", playerId: P, slot: stored.slot, qty: 1, bagRules: rules })));
  const back = (await s.save.getInventory(P)).find((x) => x.itemTypeId === SWORD)!;
  assert.equal(back.forgeLevel, 1, "ถอนจากคลังยัง +1");
  // ส่ง deposit/withdraw ซ้ำ: ไม่ทำซ้ำ
  assert.ok(!("reason" in await s.save.commitWithdraw({ requestId: "w1", playerId: P, slot: stored.slot, qty: 1, bagRules: rules })));
  assert.equal((await s.save.getInventory(P)).filter((x) => x.itemTypeId === SWORD).length, 1);

  // ขายพร้อมซื้อคืน → รายการซื้อคืนจำ +1 → ซื้อคืนได้ +1
  const window = { now, maxEntries: 10, windowMs: DAY };
  const sold = await s.save.commitSale({ requestId: "s1", playerId: P, npcId: "smith", itemTypeId: SWORD, qty: 1, unitPrice: 10, buyback: window });
  assert.notEqual(sold, "not-enough");
  const entry = (await s.save.listBuyback(P, now, 10)).find((e) => e.itemTypeId === SWORD)!;
  assert.equal(entry.forgeLevel, 1);
  const bb = await s.save.commitBuyback({ requestId: "b1", playerId: P, npcId: "smith", lines: [{ entryId: entry.entryId, qty: 1 }], now, bagRules: rules });
  assert.ok(!("reason" in bb), JSON.stringify(bb));
  assert.equal((await s.save.getInventory(P)).find((x) => x.itemTypeId === SWORD)!.forgeLevel, 1, "ซื้อคืนยัง +1");
  await s.save.close();

  // ---------- ถอยกลับรุ่น 12 บนสำเนา ----------
  const upgraded = saves.file, copy = saves.file.replace(/save\.sqlite$/, "rollback.sqlite");
  copyFileSync(upgraded, copy);
  {
    // โค้ดรุ่น 12 เปิดไฟล์รุ่น 13 ไม่ได้ (migrate ของ main โยนเมื่อไฟล์ใหม่กว่าโค้ด) จึงต้องถอยไฟล์ก่อน
    const db = new DatabaseSync(copy, { enableForeignKeyConstraints: true });
    const before = dump(db, v11Tables);
    db.exec("BEGIN IMMEDIATE"); db.exec(DOWNGRADE_14_TO_13); db.exec(DOWNGRADE_13_TO_12); db.exec("COMMIT");
    assert.equal(version(db), 12);
    healthy(db);
    assert.deepEqual(schemaOf(db), v11Schema, "โครงสร้างเหมือนไฟล์รุ่น 12 ทุกตาราง");
    assert.deepEqual(dump(db, v11Tables), before, "ข้อมูลรุ่น 12 ทุกแถวอยู่ครบ (ขาดแค่ระดับตีบวก)");
    assert.equal(tables(db).includes("forge_levels"), false);
    // รันเทียบกับไฟล์ใหม่รุ่น 12: migrate ถึงรุ่น 12 ไม่มีอะไรต้องทำ
    migrate(db, 12);
    assert.equal(version(db), 12);
    db.close();
  }
  // อัปเดตสำเนาที่ถอยแล้วกลับขึ้นรุ่น 13 ได้อีก (ระดับเป็น 0 ทุกชิ้น)
  const again = new DatabaseSync(copy, { enableForeignKeyConstraints: true });
  migrate(again);
  assert.equal(version(again), SCHEMA_VERSION);
  healthy(again);
  assert.equal(Number(one(again, "SELECT COUNT(*) AS n FROM forge_levels")!.n), 0);
  again.close();
});
