// (G7.116 เจ้าของสั่ง 25 ธ.ค. 2026 · G7.123 26 ธ.ค. อย่างละ 20) ยาเริ่มเกม: HP เล็ก 20 มานาเล็ก 20 ลงกระเป๋าครั้งเดียวต่อตัวละคร
// ตัวใหม่และตัวเดิมได้ · กระเป๋าไม่พอ = รอเข้าเกมครั้งหน้าทั้งชุด ไม่เขียนใบรับ · ฐานข้อมูลยังรุ่นเดิม
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { STARTER_POTIONS_REWARD } from "../../src/persistence/sqlite-backend.ts";
import { tempSaves } from "../persistence/temp-save.ts";

afterEach(() => setNoviceMode(false));

const HP = ITEM.hpPotionS, MP = ITEM.mpPotionS;
const potions = async (s: DurableServices, id: string) =>
  (await s.save.getInventory(id)).filter((x) => x.itemTypeId === HP || x.itemTypeId === MP).map((x) => [x.itemTypeId, x.qty]).sort();
const BOTH = [[HP, 20], [MP, 20]].sort();
function sql<T>(file: string, fn: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(file);
  try { return fn(db); } finally { db.close(); }
}
const receipts = (file: string, id: string) =>
  sql(file, (db) => Number(db.prepare("SELECT COUNT(*) AS n FROM applied_rewards WHERE player_id=? AND reward_id=?").get(id, STARTER_POTIONS_REWARD)!.n));
/** ใส่ของลงกระเป๋าทีละกอง · stackable = false เปิดกองใหม่ทุกครั้ง */
let bought = 0;
const put = (s: DurableServices, playerId: string, itemTypeId: string, qty: number, maxStackQty = 99) =>
  s.save.commitBuy({ requestId: `put-${++bought}`, playerId, npcId: "qa", itemTypeId, qty, unitPrice: 0,
    bagRules: { maxBagStacks: BAG_MAX_STACKS, maxStackQty, stackable: maxStackQty > 1, maxWeight: Infinity } });

test("G7.116 ตัวใหม่: ได้ HP เล็ก 20 มานาเล็ก 20 ครั้งเดียว แม้เข้าพร้อมกันสองครั้ง ใช้หมดแล้วเข้าใหม่ และเปิดไฟล์ใหม่", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  let s = saves.open();
  const [{ playerId }] = await Promise.all([s.save.loadOrCreatePlayer("new", "Newbie"), s.save.loadOrCreatePlayer("new", "Newbie")]);
  assert.deepEqual(await potions(s, playerId), BOTH);
  assert.equal(receipts(saves.file, playerId), 1);

  for (let i = 0; i < 20; i++) {
    assert.notEqual(await s.items.use({ requestId: `drink-${i}`, playerId, itemTypeId: HP, healed: 1, hpAfter: 1, readyAt: 1 }), "none-left");
  }
  await s.save.loadOrCreatePlayer("new", "Newbie");
  await s.save.close();
  s = saves.open();
  await s.save.loadOrCreatePlayer("new", "Newbie");
  assert.deepEqual(await potions(s, playerId), [[MP, 20]], "ดื่มหมดแล้วไม่ได้ใหม่");
  assert.equal(receipts(saves.file, playerId), 1);
  assert.equal(sql(saves.file, (db) => Number(db.prepare("PRAGMA user_version").get()!.user_version)), SCHEMA_VERSION);
  assert.equal(SCHEMA_VERSION, 14, "ยาเริ่มต้นไม่เพิ่มรุ่นฐานข้อมูล (รุ่น 14 = จุดยืนล่าสุด G1.30)");
});

test("G7.116 ตัวเดิม: ได้ครั้งเดียวตอนเข้าเกม รวมเข้ากองที่มีอยู่ · ปิดโหมด Novice = ไม่แจก", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("old", "Old");
  await put(s, playerId, HP, 3);
  assert.deepEqual([await potions(s, playerId), receipts(saves.file, playerId)], [[[HP, 3]], 0]);
  setNoviceMode(true);
  await s.save.loadOrCreatePlayer("old", "Old");
  await s.save.loadOrCreatePlayer("old", "Old");
  assert.deepEqual(await potions(s, playerId), [[HP, 23], [MP, 20]].sort());
  assert.equal(receipts(saves.file, playerId), 1);
});

test("G7.116 กระเป๋าไม่พอ: ไม่ให้เลยสักขวด ไม่เขียนใบรับ · มีที่แล้วเข้าเกมใหม่ได้ครบ", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("full", "Full");
  // เหลือ 1 ช่อง แต่ต้องใช้ 2 (ดาบกับโล่เริ่มต้นสวมที่มือ ไม่ใช้ช่อง)
  // (G7.175) ใบวาปรวมเข้ากองที่มีอยู่ จึงไม่แย่งช่องสุดท้าย
  await put(s, playerId, ITEM.townScroll, 1);
  await put(s, playerId, ITEM.leafStaff, BAG_MAX_STACKS - 2, 1);
  setNoviceMode(true);
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual([await potions(s, playerId), receipts(saves.file, playerId)], [[], 0]);

  // มีกองยา HP ที่ยังเติมได้: ต้องการช่องใหม่แค่ช่องเดียว
  sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id IN (SELECT stack_id FROM item_stacks WHERE player_id=? AND item_type_id=? LIMIT 1)").run(playerId, ITEM.leafStaff));
  await put(s, playerId, HP, 1);
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual(await potions(s, playerId), [[HP, 21], [MP, 20]].sort());
  assert.deepEqual([(await s.save.getInventory(playerId)).filter((x) => x.itemTypeId !== ITEM.coin).length, receipts(saves.file, playerId)], [BAG_MAX_STACKS, 1]);
});

test("G7.123 ตัวที่รับชุดเดิม 5 ขวดไปแล้ว: เข้าเกมหลังเพิ่มเป็น 20 ไม่ได้อะไรเพิ่ม", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("early", "Early");
  // เซฟก่อน 26 ธ.ค.: ใบรับเดิม ยาอย่างละ 5
  sql(saves.file, (db) => db.prepare("UPDATE item_stacks SET qty=5 WHERE player_id=? AND item_type_id IN (?,?)").run(playerId, HP, MP));
  await s.save.loadOrCreatePlayer("early", "Early");
  assert.deepEqual(await potions(s, playerId), [[HP, 5], [MP, 5]].sort());
  assert.equal(receipts(saves.file, playerId), 1);
});
