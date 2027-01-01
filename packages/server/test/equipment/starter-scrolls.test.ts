// (G7.175 แชมป์ 1 ม.ค. 2027 เจ้าของเสนอ) ใบวาปกลับเมือง 10 ใบต่อตัวละคร ครั้งเดียว ตัวใหม่และตัวเดิม
// และสมุดบัญชีของการใช้: requestId เดิมไม่หักซ้ำ คืนครั้งเดียวต่อตั๋ว
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { CHARACTER_BOUND_IDS, ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { itemOrigins } from "@upclass/shared/data/item-origins.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { STARTER_SCROLLS_REWARD } from "../../src/persistence/sqlite-backend.ts";
import { tempSaves } from "../persistence/temp-save.ts";

afterEach(() => setNoviceMode(false));

const SCROLL = ITEM.townScroll;
const scrolls = async (s: DurableServices, id: string) => (await s.save.getInventory(id)).filter((x) => x.itemTypeId === SCROLL).map((x) => x.qty).sort((a, b) => a - b);
function sql<T>(file: string, fn: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(file);
  try { return fn(db); } finally { db.close(); }
}
const receipts = (file: string, id: string) =>
  sql(file, (db) => Number(db.prepare("SELECT COUNT(*) AS n FROM applied_rewards WHERE player_id=? AND reward_id=?").get(id, STARTER_SCROLLS_REWARD)!.n));
let serial = 0;
const put = (s: DurableServices, playerId: string, itemTypeId: string, qty: number, maxStackQty = 99) =>
  s.save.commitBuy({ requestId: `put-${++serial}`, playerId, npcId: "qa", itemTypeId, qty, unitPrice: 0,
    bagRules: { maxBagStacks: BAG_MAX_STACKS, maxStackQty, stackable: maxStackQty > 1, maxWeight: Infinity } });

test("G7.175 ข้อมูลไอเทม: ติดตัว น้ำหนักเบาตามกติกาเนื้อของ มาจากของเริ่มต้นทางเดียว ไม่มีมอนดรอป", () => {
  assert.equal(ITEM_TYPES[SCROLL]!.name, "ใบวาปกลับเมือง");
  assert.ok(CHARACTER_BOUND_IDS.includes(SCROLL), "เทสต์ character-bound ไล่ชนิดนี้ให้ทุกทาง");
  assert.equal(itemWeight(SCROLL), 2);
  assert.deepEqual(itemOrigins(SCROLL), [{ kind: "starter" }]);
  assert.ok(!Object.values(MONSTER_TYPES).some((m) => m.drops.some((d) => d.itemTypeId === SCROLL)));
});

test("G7.175 ตัวใหม่: ได้ 10 ใบครั้งเดียว แม้เข้าพร้อมกันสองครั้ง ใช้หมด และเปิดเซิร์ฟเวอร์ใหม่ · รุ่นเซฟ 14 เท่าเดิม", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  let s = saves.open();
  const [{ playerId }] = await Promise.all([s.save.loadOrCreatePlayer("new", "Newbie"), s.save.loadOrCreatePlayer("new", "Newbie")]);
  assert.deepEqual([await scrolls(s, playerId), receipts(saves.file, playerId)], [[10], 1]);
  for (let i = 0; i < 10; i++) assert.equal(await s.townScroll!.takeTownScroll(playerId, `go-${i}`), "taken");
  assert.equal(await s.townScroll!.takeTownScroll(playerId, "go-10"), "none-left");
  await s.save.close();
  s = saves.open();
  await s.save.loadOrCreatePlayer("new", "Newbie");
  assert.deepEqual([await scrolls(s, playerId), receipts(saves.file, playerId)], [[], 1], "ใช้หมดแล้วไม่ได้ใหม่");
  assert.equal(SCHEMA_VERSION, 14);
  assert.equal(sql(saves.file, (db) => Number(db.prepare("PRAGMA user_version").get()!.user_version)), 14);
});

test("G7.175 ตัวเดิมที่ได้ยาเริ่มเกมไปแล้ว: ได้ใบวาปตอนเข้าเกมครั้งต่อไป รวมเข้ากองที่มีที่ว่าง", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("old", "Old");
  await put(s, playerId, SCROLL, 3);
  setNoviceMode(true);
  await s.save.loadOrCreatePlayer("old", "Old");
  await s.save.loadOrCreatePlayer("old", "Old");
  assert.deepEqual([await scrolls(s, playerId), receipts(saves.file, playerId)], [[13], 1]);
});

test("G7.175 กระเป๋าเต็ม: ไม่ให้และไม่เขียนใบรับ · มีที่ว่างแล้วเข้าเกมใหม่ได้ครบ 10", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("full", "Full");
  sql(saves.file, (db) => {
    db.prepare("DELETE FROM item_stacks WHERE player_id=? AND item_type_id=?").run(playerId, SCROLL);
    db.prepare("DELETE FROM applied_rewards WHERE player_id=? AND reward_id=?").run(playerId, STARTER_SCROLLS_REWARD);
  });
  const used = (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId !== ITEM.coin).length;
  await put(s, playerId, ITEM.leafStaff, BAG_MAX_STACKS - used, 1);
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual([await scrolls(s, playerId), receipts(saves.file, playerId)], [[], 0]);
  sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id IN (SELECT stack_id FROM item_stacks WHERE player_id=? AND item_type_id=? LIMIT 1)").run(playerId, ITEM.leafStaff));
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual([await scrolls(s, playerId), receipts(saves.file, playerId)], [[10], 1]);
});

test("G7.175 ใช้: รหัสเดิมหักครั้งเดียวแม้ส่งพร้อมกันหรือหลังเปิดเซิร์ฟเวอร์ใหม่ · สองกองหยิบกองเล็กที่ไม่ล็อกก่อน · คืนครั้งเดียวต่อตั๋วแม้ช่องเต็ม", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("user", "User");
  await put(s, playerId, SCROLL, 99);
  await put(s, playerId, SCROLL, 2);
  assert.deepEqual(await scrolls(s, playerId), [2, 99]);
  assert.deepEqual((await Promise.all([1, 2, 3].map(() => s.townScroll!.takeTownScroll(playerId, "same")))).sort(), ["taken", "used", "used"]);
  assert.deepEqual(await scrolls(s, playerId), [1, 99]);
  await s.save.close();
  s = saves.open();
  assert.equal(await s.townScroll!.takeTownScroll(playerId, "same"), "used");
  assert.equal(await s.townScroll!.takeTownScroll(playerId, "next"), "taken");
  assert.deepEqual(await scrolls(s, playerId), [99], "กองเล็กหมดก่อน");
  const used = (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId !== ITEM.coin).length;
  await put(s, playerId, ITEM.leafStaff, BAG_MAX_STACKS - used, 1);
  assert.deepEqual((await Promise.all([1, 2].map(() => s.townScroll!.returnTownScroll(playerId, "ticket-1")))).sort(), [false, true]);
  assert.deepEqual(await scrolls(s, playerId), [1, 99], "ใบที่คืนไม่หายแม้ช่องเต็ม");
});
