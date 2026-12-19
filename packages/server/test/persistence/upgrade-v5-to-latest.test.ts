// เส้นทางอัปเดตไฟล์บันทึกของเจ้าของ: รุ่น 5 (ระบบเติบโต มีข้อมูลแล้ว) → รุ่นล่าสุด (6 ยา · 7 ตะกร้า · 8 สวมและถอด · 9 คลัง)
// และรุ่น 8 (ไฟล์จริงของเจ้าของจนถึง 14 ธ.ค. ค่ำ) → รุ่นล่าสุด: ทุกแถวเดิมทุกตารางเหมือนเดิมทุกช่อง (ลูกทีม ข เพิ่ม 14 ธ.ค.)
// เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 รวมร้านยาและอุปกรณ์ของทีม จ เข้า main)
// ไฟล์จริงของเจ้าของอยู่รุ่น 5 แล้ว: รุ่น 1–5 ห้ามเปลี่ยน รุ่นใหม่ต่อท้ายเท่านั้น ถ้าใครย้ายลำดับ ไฟล์รุ่น 5 จะข้ามตารางใหม่ไป เทสต์นี้ต้องพัง
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { decideAllocate } from "@upclass/shared/rules/growth.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tempSaves } from "./temp-save.ts";

/** ชื่อคอลัมน์ของทุกตาราง (ตามลำดับในตาราง) */
function columnsOf(db: DatabaseSync): Record<string, string[]> {
  const names = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
  return Object.fromEntries(names.map((n) => [n, (db.prepare(`PRAGMA table_info("${n}")`).all() as { name: string }[]).map((c) => c.name)]));
}
/**
 * ทุกแถวของตารางที่ให้ เฉพาะคอลัมน์ที่ให้ (เรียงแบบคงที่) · ใช้เทียบก่อน/หลังอัปเดตว่าข้อมูลเดิมไม่เปลี่ยนแม้แต่ช่องเดียว
 * เทียบเฉพาะคอลัมน์เดิม: รุ่นใหม่ที่เพิ่มคอลัมน์ (แบบรุ่น 5) ไม่ทำให้เทสต์นี้พังเอง
 */
function dumpTables(db: DatabaseSync, columns: Record<string, string[]>): Record<string, string[]> {
  return Object.fromEntries(Object.entries(columns).map(([n, cols]) =>
    [n, db.prepare(`SELECT ${cols.map((c) => `"${c}"`).join(", ")} FROM "${n}"`).all().map((r) => JSON.stringify(r)).sort()]));
}
const deposit = (requestId: string, playerId: string, stackId: string, qty: number) =>
  ({ requestId, playerId, stackId, qty, maxSlots: STORAGE_SLOTS, stackCap: () => 9999 });

const BAG = { maxBagStacks: 200, maxStackQty: 9999, stackable: true };

test("ไฟล์รุ่น 5 ที่มีข้อมูลระบบเติบโต อัปเดตถึงรุ่นล่าสุด: ข้อมูลเดิมครบ ยา ตะกร้า สวมใส่ ใช้ได้ ปิดเปิดแล้วอยู่ครบ ส่งซ้ำไม่ทำซ้ำ", async (t) => {
  // (แชมป์ ทีม E 16 ธ.ค.) รุ่น 11 เพื่อนและคำขอ G11.17 ต่อท้ายแล้ว
  assert.equal(SCHEMA_VERSION, 12, "รุ่นใหม่ต้องต่อท้าย: ถ้าเพิ่มรุ่น 13 แก้เลขนี้ได้ แต่ห้ามแทรกก่อนรุ่น 5");
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });

  // ไฟล์รุ่น 5 แบบที่เครื่องเจ้าของมี: ผู้เล่นเก่า เงิน ของ และข้อมูลระบบเติบโตที่ลงไว้แล้ว
  const v5 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v5, 5);
  v5.prepare(
    "INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id, job_level, job_exp, str_added, dex_added) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run("vet", "vet-key", "Vet", 9, 40, 1, 1, 300, "town-01", 4, 77, 3, 2);
  v5.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run("j1", "vet", ITEM.slimeJelly, 12, 1);
  v5.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES ('vet', 'warrior.skill1', 2, 1)").run();
  v5.prepare("INSERT INTO growth_requests (player_id, kind, request_id, applied_json, points_spent, created_at) VALUES ('vet', 'stats', 'old-stats', '{\"str\":3,\"dex\":2}', 5, 1)").run();
  v5.close();

  let s = saves.open();
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(raw.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    raw.close();
  }

  // ข้อมูลเดิมครบ
  const me = await s.save.loadOrCreatePlayer("vet-key", "Vet");
  assert.deepEqual([me.playerId, me.level, me.exp], ["vet", 9, 40]);
  assert.equal(await s.world.getLastMap("vet"), "town-01");
  const growth = await s.growth.loadGrowth("vet");
  assert.deepEqual([growth.jobLevel, growth.jobExp, growth.record.statsAdded.str, growth.record.statsAdded.dex, growth.record.skillsLearned["warrior.skill1"]], [4, 77, 3, 2, 2]);
  const bag0 = await s.save.getInventory("vet");
  assert.deepEqual(bag0.map((x) => [x.itemTypeId, x.qty]), [[ITEM.coin, 300], [ITEM.slimeJelly, 12]]);
  assert.deepEqual(await s.equipment.getEquipped("vet"), [], "ทุกคนเริ่มไม่สวมอะไร");

  // ระบบใหม่ใช้ได้บนไฟล์ที่อัปเดต
  const cart = await s.items.buyCart({ requestId: "c-1", playerId: "vet", npcId: "potion-seller", lines: [{ itemTypeId: ITEM.hpPotionS, qty: 2 }, { itemTypeId: ITEM.hpPotionL, qty: 1 }] });
  assert.ok(!("reason" in cart), JSON.stringify(cart));
  const used = await s.items.use({ requestId: "u-1", playerId: "vet", itemTypeId: ITEM.hpPotionS, healed: 40, hpAfter: 100, readyAt: 5 });
  assert.equal(typeof used, "object");
  const pick = await s.save.commitPickup({ requestId: "g-1", playerId: "vet", dropId: "d-1", itemTypeId: ITEM.travelerSword, qty: 1 }, BAG);
  const eq = await s.equipment.answer({ requestId: "e-1", playerId: "vet", kind: "equip", role: "warrior", stackId: pick.stack!.stackId, level: 9, dead: false });
  assert.equal(eq.ok, true, JSON.stringify(eq));
  const st = await s.growth.commitStats({ playerId: "vet", requestId: "s-1", decide: (cur) => decideAllocate(9, cur.statsAdded, { vit: 1 }) });
  assert.equal(st.repeated, false);
  // (รุ่น 9) คลังเริ่มว่าง ฝากของเก่าจากรุ่น 5 ได้
  assert.deepEqual(await s.save.getStorage("vet"), []);
  const dep = await s.save.commitDeposit(deposit("m-1", "vet", "j1", 5));
  assert.ok(!("reason" in dep), JSON.stringify(dep));
  const snapshot = async () => ({
    bag: (await s.save.getInventory("vet")).map((x) => [x.itemTypeId, x.qty]),
    equipped: (await s.equipment.getEquipped("vet")).map((e) => [e.slot, e.itemTypeId]),
    growth: await s.growth.loadGrowth("vet"),
    storage: (await s.save.getStorage("vet")).map((x) => [x.slot, x.itemTypeId, x.qty]),
  });
  const before = await snapshot();
  assert.deepEqual(before.equipped, [["right-hand", ITEM.travelerSword]]);
  assert.equal(before.growth.record.statsAdded.vit, 1);
  assert.deepEqual(before.storage, [[0, ITEM.slimeJelly, 5]]);

  // ปิดเปิดเซิร์ฟเวอร์: อยู่ครบ · ส่ง requestId เดิมซ้ำไม่ทำซ้ำ
  await s.save.close();
  s = saves.open();
  assert.deepEqual(await s.items.buyCart({ requestId: "c-1", playerId: "vet", npcId: "potion-seller", lines: [{ itemTypeId: ITEM.hpPotionL, qty: 3 }] }), cart);
  assert.deepEqual(await s.items.findUse("vet", "u-1"), used);
  assert.equal((await s.equipment.answer({ requestId: "e-1", playerId: "vet", kind: "equip", role: "warrior", stackId: pick.stack!.stackId, level: 9, dead: false })).ok, true);
  assert.equal((await s.growth.commitStats({ playerId: "vet", requestId: "s-1", decide: (cur) => decideAllocate(9, cur.statsAdded, { vit: 1 }) })).repeated, true);
  assert.deepEqual(await s.save.commitDeposit(deposit("m-1", "vet", "j1", 5)), dep);
  assert.deepEqual(await snapshot(), before);
});

test("ไฟล์รุ่น 8 (ไฟล์จริงของเจ้าของก่อนรุ่น 9) อัปเดตถึงรุ่นล่าสุด: ทุกแถวเดิมทุกตารางเหมือนเดิม ตารางคลังว่าง ฝากของเก่าได้ ปิดเปิดแล้วส่งซ้ำไม่ทำซ้ำ", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });

  // ไฟล์รุ่น 8 ที่มีแถวในตารางของทุกรุ่น 1–8: ผู้เล่น เงิน ของ แมพล่าสุด เติบโต ซื้อ ใช้ยา ซื้อทั้งตะกร้า สวมใส่
  const v8 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v8, 8);
  v8.exec(`
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id, job_level, job_exp, str_added, vit_added)
      VALUES ('p8', 'p8-key', 'Eight', 10, 0, 1, 2, 137, 'meadow-01', 6, 33, 4, 1);
    INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('jelly', 'p8', '${ITEM.slimeJelly}', 28, 3);
    INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('hp-s', 'p8', '${ITEM.hpPotionS}', 4, 4);
    INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES ('p8', 'warrior.skill1', 3, 5);
    INSERT INTO growth_requests (player_id, kind, request_id, applied_json, points_spent, created_at) VALUES ('p8', 'skills', 'old-skill', '{"warrior.skill1":5}', 3, 5);
    INSERT INTO buy_requests (player_id, request_id, npc_id, item_type_id, qty, coins_spent, created_at) VALUES ('p8', 'old-buy', 'potion-seller', '${ITEM.hpPotionS}', 4, 40, 6);
    INSERT INTO item_use_requests (player_id, request_id, item_type_id, stack_id, healed, hp_after, ready_at, created_at) VALUES ('p8', 'old-use', '${ITEM.hpPotionS}', 'hp-s', 30, 90, 7000, 7);
    INSERT INTO buy_cart_requests (player_id, request_id, npc_id, coins_spent, result_json, created_at) VALUES ('p8', 'old-cart', 'potion-seller', 30, '{}', 8);
    INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, locked, created_at, equipped_at) VALUES ('p8', 'head', 'cap', '${ITEM.leatherCap}', 1, 9, 10);
    INSERT INTO equip_requests (player_id, request_id, kind, slot, stack_id, result_json, created_at) VALUES ('p8', 'old-equip', 'equip', 'head', 'cap', '{}', 10);
    INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES ('p8', 'kill-1', 12, 11);
    INSERT INTO pickup_requests (player_id, request_id, drop_id, claimed_drop_id, ok, result_json, created_at) VALUES ('p8', 'old-pick', 'drop-1', 'drop-1', 1, '{}', 12);
    INSERT INTO quest_progress (player_id, quest_id, progress, goal, completed_at, updated_at) VALUES ('p8', 'q-first', 1, 1, 13, 13);
    INSERT INTO quest_events (player_id, quest_id, event_id, created_at) VALUES ('p8', 'q-first', 'ev-1', 13);
    INSERT INTO sell_requests (player_id, request_id, npc_id, item_type_id, qty, coins_gained, created_at, kind) VALUES ('p8', 'old-sell', 'town-buyer', '${ITEM.slimeJelly}', 2, 6, 14, 'cart');
    INSERT INTO sell_lines (player_id, request_id, line_no, stack_id, item_type_id, qty, price) VALUES ('p8', 'old-sell', 0, 'jelly-old', '${ITEM.slimeJelly}', 2, 3);
    INSERT INTO buyback_entries (entry_id, player_id, request_id, item_type_id, qty, price, sold_at, expires_at) VALUES ('bb-1', 'p8', 'old-sell', '${ITEM.slimeJelly}', 2, 3, 14, 99);
    INSERT INTO buyback_requests (player_id, request_id, npc_id, coins_spent, result_json, created_at) VALUES ('p8', 'old-bb', 'town-buyer', 0, '{}', 15);
  `);
  const oldColumns = columnsOf(v8);
  const old = dumpTables(v8, oldColumns);
  v8.close();
  assert.deepEqual(Object.entries(old).filter(([, rows]) => rows.length === 0).map(([n]) => n), [], "ไฟล์ทดสอบต้องมีข้อมูลในทุกตารางของรุ่น 1–8");

  let s = saves.open();
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(raw.prepare("PRAGMA foreign_key_check").all(), []);
    const now = dumpTables(raw, oldColumns);
    for (const [table, rows] of Object.entries(old)) assert.deepEqual(now[table], rows, `ตาราง ${table} ต้องเหมือนเดิมทุกแถว`);
    const added = columnsOf(raw);
    assert.deepEqual(Object.values(dumpTables(raw, { storage_stacks: added.storage_stacks!, storage_requests: added.storage_requests! })), [[], []], "รุ่น 9: ทุกคนเริ่มคลังว่าง");
  } finally {
    raw.close();
  }

  // อ่านผ่านระบบจริงได้ครบ · คำขอเก่าส่งซ้ำได้ผลเดิม
  const me = await s.save.loadOrCreatePlayer("p8-key", "Eight");
  assert.deepEqual([me.playerId, me.level], ["p8", 10]);
  assert.equal(await s.world.getLastMap("p8"), "meadow-01");
  const g = await s.growth.loadGrowth("p8");
  assert.deepEqual([g.jobLevel, g.jobExp, g.record.statsAdded.str, g.record.statsAdded.vit, g.record.skillsLearned["warrior.skill1"]], [6, 33, 4, 1, 3]);
  assert.deepEqual((await s.equipment.getEquipped("p8")).map((e) => [e.slot, e.itemTypeId]), [["head", ITEM.leatherCap]]);
  assert.deepEqual(await s.items.findUse("p8", "old-use"), { requestId: "old-use", itemTypeId: ITEM.hpPotionS, healed: 30, hpAfter: 90, readyAt: 7000 });

  // คลังใช้ได้บนไฟล์ที่อัปเดต: ฝากของเก่า · ปิดเปิดแล้วส่งรหัสเดิมซ้ำได้ผลเดิม ไม่ย้ายซ้ำ
  const dep = await s.save.commitDeposit(deposit("m-8", "p8", "jelly", 28));
  assert.ok(!("reason" in dep), JSON.stringify(dep));
  const snapshot = async () => ({
    bag: (await s.save.getInventory("p8")).map((x) => [x.itemTypeId, x.qty]),
    storage: (await s.save.getStorage("p8")).map((x) => [x.slot, x.itemTypeId, x.qty]),
  });
  const before = await snapshot();
  assert.deepEqual(before, { bag: [[ITEM.coin, 137], [ITEM.hpPotionS, 4]], storage: [[0, ITEM.slimeJelly, 28]] });
  await s.save.close();
  s = saves.open();
  assert.deepEqual(await s.save.commitDeposit(deposit("m-8", "p8", "jelly", 28)), dep);
  assert.deepEqual(await snapshot(), before);
});
