// ร้านยา: ซื้อและใช้ยา HP ที่ชั้นบริการ + SQLite จริง · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// ซื้อ: สำเร็จ เงินไม่พอ กระเป๋าเต็ม ไม่ขาย จำนวนผิด ส่งซ้ำ (ทีละครั้งและพร้อมกัน) · ใช้: หัก 1 ขวด ไม่มีของ ส่งซ้ำ
// ปิดเปิดไฟล์บันทึก: เงินและยายังอยู่ คำขอเดิมยังได้ผลเดิมไม่หักซ้ำ
// ตัวเลข (ราคา 12 ฟื้น 40 คูลดาวน์ 2500 ms (G7.124) · รอบ 2: เพดาน 9,999 กองละ 9,999) เป็นค่าทดลอง เทสต์อ่านจากตาราง ไม่พิมพ์ซ้ำ
// รอบ 2 (14 ธ.ค.): ร้านยาย้ายไปแม่ค้าน้ำยา (potion-seller) · ร้านรับซื้อเลิกขายยา
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ItemStack } from "@upclass/shared";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { BUY_MAX_QTY, buyPriceOf } from "@upclass/shared/data/shop.ts";
import { createDurableServices, type DurableOptions, type DurableServices } from "../../src/persistence/index.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-potion-"));
const open: DurableServices[] = [];
after(async () => {
  for (const s of open) await s.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const POTION = ITEM.hpPotionS;
const JELLY = ITEM.slimeJelly;
const COIN = ITEM.coin;
const SHOP = "potion-seller";
const PRICE = buyPriceOf(SHOP, POTION)!;

let fileSeq = 0;
function fresh(options: DurableOptions = {}): { s: DurableServices; file: string } {
  const file = joinPath(dir, `save-${++fileSeq}.sqlite`);
  const s = createDurableServices(file, options);
  open.push(s);
  return { s, file };
}

let seq = 0;
async function give(s: DurableServices, playerId: string, itemTypeId: string, qty: number): Promise<void> {
  const [drop] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty }] });
  const got = await s.loot.pickup({ requestId: `potion-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true, `ให้ ${itemTypeId} ${qty}`);
}

const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const buy = (s: DurableServices, playerId: string, requestId: string, qty: unknown, itemTypeId: unknown = POTION) =>
  s.items.buy({ requestId, playerId, npcId: SHOP, itemTypeId, qty });
const use = (s: DurableServices, playerId: string, requestId: string, itemTypeId: string = POTION) =>
  s.items.use({ requestId, playerId, itemTypeId, healed: 40, hpAfter: 90, readyAt: 5000 });

test("ค่าทดลองตามที่เจ้าของรับทราบ (G4.26): 8 เหรียญ ฟื้น 40 คูลดาวน์ 2500 ms (รอบ 2: ซื้อได้ 9,999 ต่อบรรทัด กองละ 9,999)", () => {
  assert.equal(PRICE, 8);
  assert.deepEqual(CONSUMABLES[POTION], { itemTypeId: POTION, heal: 40, cooldownMs: 2500, cooldownGroup: "hp", status: "experimental" });
  assert.equal(BUY_MAX_QTY, 9999);
  assert.equal(ITEM_TYPES[POTION]!.maxStack, 9999);
  assert.equal(buyPriceOf("town-buyer", POTION), undefined, "ร้านรับซื้อเลิกขายยา");
});

test("ซื้อสำเร็จ: หักเงินเท่าราคา × จำนวน และได้ยาเข้ากระเป๋า ในรายการเดียว", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("buy-ok", "B");
  await give(s, playerId, COIN, 100);
  const r = await buy(s, playerId, "b1", 3);
  assert.deepEqual(r, { requestId: "b1", npcId: SHOP, itemTypeId: POTION, qty: 3, coinsSpent: 3 * PRICE });
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 100 - 3 * PRICE);
  assert.equal(qtyOf(bag, POTION), 3);
  assert.deepEqual(await s.items.findBuy(playerId, "b1"), r);
});

test("เงินไม่พอ: not-enough-coins ไม่มีอะไรเปลี่ยน ไม่บันทึกคำขอ · เติมเงินแล้วส่ง requestId เดิมซื้อได้", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("buy-poor", "P");
  await give(s, playerId, COIN, PRICE * 2 - 1);
  assert.equal(await buy(s, playerId, "poor", 2), "not-enough-coins");
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), PRICE * 2 - 1);
  assert.equal(qtyOf(bag, POTION), 0);
  assert.equal(await s.items.findBuy(playerId, "poor"), undefined);
  await give(s, playerId, COIN, 1);
  assert.equal((await buy(s, playerId, "poor", 2) as { qty: number }).qty, 2);
  assert.equal(qtyOf(await s.save.getInventory(playerId), COIN), 0);
});

test("กระเป๋าเต็ม: bag-full ไม่หักเงิน ไม่ได้ยา (ย้อนรายการทั้งหมด) · มีกองยาเดิมที่ยังรวมได้ = ซื้อได้แม้ช่องเต็ม", async () => {
  const { s } = fresh({ loot: { maxBagStacks: 1 } });
  const { playerId } = await s.save.loadOrCreatePlayer("buy-full", "F");
  await give(s, playerId, COIN, 500);
  await give(s, playerId, JELLY, 1);
  assert.equal(await buy(s, playerId, "full", 1), "bag-full");
  let bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 500);
  assert.equal(qtyOf(bag, POTION), 0);
  assert.equal(await s.items.findBuy(playerId, "full"), undefined);

  const { s: s2 } = fresh({ loot: { maxBagStacks: 1, maxBagWeight: Infinity } });
  const other = (await s2.save.loadOrCreatePlayer("buy-merge", "M")).playerId;
  await give(s2, other, COIN, 500);
  await give(s2, other, POTION, 9980);
  assert.equal((await buy(s2, other, "merge", 10) as { qty: number }).qty, 10, "รวมเข้ากองเดิม 9,980 → 9,990");
  // 9,990 + 10 เกิน 9,999 ต้องเปิดกองใหม่ แต่ช่องเต็ม
  assert.equal(await buy(s2, other, "over", 10), "bag-full");
  bag = await s2.save.getInventory(other);
  assert.equal(qtyOf(bag, POTION), 9990);
  assert.equal(qtyOf(bag, COIN), 500 - 10 * PRICE);
});

test("กองละไม่เกิน 9,999: ซื้อเต็มเพดานแล้วซื้อเพิ่ม เปิดกองใหม่", async () => {
  const { s } = fresh({ loot: { maxBagWeight: Infinity } });
  const { playerId } = await s.save.loadOrCreatePlayer("buy-stack", "S");
  await give(s, playerId, COIN, 200_000);
  assert.equal(typeof (await buy(s, playerId, "stack-1", BUY_MAX_QTY)), "object");
  assert.equal(typeof (await buy(s, playerId, "stack-2", 5)), "object");
  const potions = (await s.save.getInventory(playerId)).filter((st) => st.itemTypeId === POTION);
  assert.deepEqual(potions.map((st) => st.qty).sort((a, b) => b - a), [9999, 5]);
});

test("ซื้อไม่ได้: ไม่ใช่สินค้า (เยลลี่ เหรียญ ชนิดแปลก) · จำนวน 0, 11, 1.5, ติดลบ, ข้อความ = bad-qty", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("buy-bad", "X");
  await give(s, playerId, COIN, 1000);
  for (const type of [JELLY, COIN, "nope", 42, null]) assert.equal(await buy(s, playerId, `t-${String(type)}`, 1, type), "not-for-sale");
  for (const qty of [0, BUY_MAX_QTY + 1, 1.5, -1, "2", null]) assert.equal(await buy(s, playerId, `q-${String(qty)}`, qty), "bad-qty");
  assert.equal(await s.items.buy({ requestId: "other-shop", playerId, npcId: "guild-clerk", itemTypeId: POTION, qty: 1 }), "not-for-sale");
  assert.equal(qtyOf(await s.save.getInventory(playerId), COIN), 1000);
});

test("ส่งซ้ำ: requestId เดิม (ทีละครั้ง และ 5 ครั้งพร้อมกัน) หักเงินครั้งเดียว ได้ยาครั้งเดียว ได้ผลเดิม", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("buy-dup", "D");
  await give(s, playerId, COIN, 1000);
  const first = await buy(s, playerId, "dup", 2);
  assert.deepEqual(await buy(s, playerId, "dup", 2), first);
  assert.deepEqual(await buy(s, playerId, "dup", 9), first, "ส่ง requestId เดิมด้วยจำนวนอื่น = ผลเดิม");
  const burst = await Promise.all([1, 2, 3, 4, 5].map(() => buy(s, playerId, "burst", 1)));
  for (const r of burst) assert.deepEqual(r, burst[0]);
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, POTION), 3);
  assert.equal(qtyOf(bag, COIN), 1000 - 3 * PRICE);
});

test("ใช้ยา: หัก 1 ขวด จดผลที่ห้องคำนวณ · หมด = none-left · ไม่ใช่ของใช้ = not-usable · ส่งซ้ำไม่หักซ้ำ", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("use", "U");
  await give(s, playerId, POTION, 2);
  const r = await use(s, playerId, "u1");
  assert.deepEqual(r, { requestId: "u1", itemTypeId: POTION, healed: 40, hpAfter: 90, readyAt: 5000 });
  assert.equal(qtyOf(await s.save.getInventory(playerId), POTION), 1);
  const burst = await Promise.all([1, 2, 3].map(() => use(s, playerId, "u1")));
  for (const b of burst) assert.deepEqual(b, r);
  assert.equal(qtyOf(await s.save.getInventory(playerId), POTION), 1, "ส่งซ้ำไม่หักซ้ำ");
  assert.equal((await use(s, playerId, "u2") as { requestId: string }).requestId, "u2");
  assert.equal(qtyOf(await s.save.getInventory(playerId), POTION), 0);
  assert.equal(await use(s, playerId, "u3"), "none-left");
  assert.equal(await s.items.findUse(playerId, "u3"), undefined, "ไม่สำเร็จไม่บันทึก");
  await give(s, playerId, JELLY, 1);
  assert.equal(await use(s, playerId, "u4", JELLY), "not-usable");
  assert.equal(qtyOf(await s.save.getInventory(playerId), JELLY), 1);
});

test("ปิดเปิดไฟล์บันทึก: เงินและยายังอยู่ · ซื้อ/ใช้ requestId เดิมหลังเปิดใหม่ได้ผลเดิม ไม่หักซ้ำ", async () => {
  let { s, file } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("restart", "R");
  await give(s, playerId, COIN, 100);
  const bought = await buy(s, playerId, "r-buy", 5);
  const used = await use(s, playerId, "r-use");
  await s.save.close();

  s = createDurableServices(file);
  open.push(s);
  assert.equal((await s.save.loadOrCreatePlayer("restart", "R")).playerId, playerId);
  let bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 100 - 5 * PRICE);
  assert.equal(qtyOf(bag, POTION), 4);
  assert.deepEqual(await buy(s, playerId, "r-buy", 5), bought);
  assert.deepEqual(await use(s, playerId, "r-use"), used);
  bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 100 - 5 * PRICE, "ไม่หักเงินซ้ำ");
  assert.equal(qtyOf(bag, POTION), 4, "ไม่ได้ยาซ้ำ ไม่หักยาซ้ำ");
});
