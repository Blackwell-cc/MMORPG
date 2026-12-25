// ร้านยารอบ 2: ซื้อทั้งตะกร้าที่ชั้นบริการ + SQLite จริง · เพิ่มโดยหัวหน้า 14 ธันวาคม 2026
// สำเร็จ · เงินไม่พอ · กระเป๋าเต็ม (ย้อนทุกบรรทัด) · บรรทัดผิดรูป · ร้านผิด · ส่งซ้ำ (ทีละครั้งและพร้อมกัน) · ปิดเปิดไฟล์บันทึก
// ฐานข้อมูลรุ่น 6 ต่อท้ายรุ่น 5 ได้โดยข้อมูลเดิมอยู่ครบ
// ตัวเลข (ราคา HP 8/18/42 เพดาน 9,999 ต่อบรรทัด) เป็นค่าทดลอง ยังไม่อนุมัติ เทสต์อ่านจากตาราง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ItemStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BUY_MAX_QTY, buyPriceOf, shopStockOf } from "@upclass/shared/data/shop.ts";
import { POTION_RECIPES } from "@upclass/shared/data/recipes.ts";
import { MAX_REQUEST_ID_LENGTH } from "../../src/loot/rules.ts";
import { createDurableServices, type DurableOptions, type DurableServices } from "../../src/persistence/index.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-potion-cart-"));
const open: DurableServices[] = [];
after(async () => {
  for (const s of open) await s.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const S = ITEM.hpPotionS;
const M = ITEM.hpPotionM;
const L = ITEM.hpPotionL;
const COIN = ITEM.coin;
const JELLY = ITEM.slimeJelly;
const SHOP = "potion-seller";
const price = (t: string) => buyPriceOf(SHOP, t)!;
const CART = [
  { itemTypeId: S, qty: 3 },
  { itemTypeId: M, qty: 2 },
  { itemTypeId: L, qty: 1 },
];
const COST = 3 * price(S) + 2 * price(M) + price(L);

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
  const got = await s.loot.pickup({ requestId: `cart-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true, `ให้ ${itemTypeId} ${qty}`);
}

const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const cart = (s: DurableServices, playerId: string, requestId: string, lines: unknown, npcId = SHOP) =>
  s.items.buyCart({ requestId, playerId, npcId, lines });

test("ค่าทดลอง (G4.26): ราคา 8 / 18 / 42 · เพดาน 9,999 ต่อบรรทัด · ฐานข้อมูลรุ่น 6", () => {
  assert.deepEqual([S, M, L].map(price), [8, 18, 42]);
  assert.equal(BUY_MAX_QTY, 9999);
  assert.equal(SCHEMA_VERSION >= 6, true); // (อุปกรณ์ขั้น B 14 ธ.ค.) รุ่นล่าสุดเป็น 7 แล้ว ตรวจใน equip-ledger.test.ts
});

test("ซื้อทั้งตะกร้าสำเร็จ: หักเงินรวม ได้ทุกบรรทัด ในรายการเดียว · บันทึกผลไว้ตอบซ้ำ", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("cart-ok", "C");
  await give(s, playerId, COIN, 500);
  const r = await cart(s, playerId, "c1", CART);
  assert.deepEqual(r, { requestId: "c1", npcId: SHOP, bought: CART.map((l) => ({ ...l, price: price(l.itemTypeId) })), coinsSpent: COST });
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 500 - COST);
  assert.deepEqual([S, M, L].map((t) => qtyOf(bag, t)), [3, 2, 1]);
  assert.deepEqual(await s.items.findBuyCart(playerId, "c1"), r);
});

test("เงินไม่พอทั้งตะกร้า (ขาด 1 เหรียญ): not-enough-coins ไม่ได้อะไรเลย ไม่บันทึก · เติมแล้ว requestId เดิมซื้อได้", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("cart-poor", "P");
  await give(s, playerId, COIN, COST - 1);
  assert.deepEqual(await cart(s, playerId, "poor", CART), { reason: "not-enough-coins" });
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), COST - 1);
  assert.equal(qtyOf(bag, S) + qtyOf(bag, M) + qtyOf(bag, L), 0);
  assert.equal(await s.items.findBuyCart(playerId, "poor"), undefined);
  await give(s, playerId, COIN, 1);
  assert.equal((await cart(s, playerId, "poor", CART) as { coinsSpent: number }).coinsSpent, COST);
  assert.equal(qtyOf(await s.save.getInventory(playerId), COIN), 0);
});

test("กระเป๋าเต็มที่บรรทัดหลัง: bag-full บอกชนิดที่ติด · ย้อนทุกบรรทัด (บรรทัดแรกที่ใส่ได้ก็ไม่ได้) ไม่หักเงิน", async () => {
  // ช่อง 3 ช่อง: เงินไม่กินช่อง · เยลลี่ 1 + ยาเล็กเดิม 1 = เหลือ 1 ช่อง → ยาเล็ก (รวมกองเดิม) ยากลาง (ช่องสุดท้าย) ยาใหญ่ ไม่มีที่
  const { s } = fresh({ loot: { maxBagStacks: 3 } });
  const { playerId } = await s.save.loadOrCreatePlayer("cart-full", "F");
  await give(s, playerId, COIN, 500);
  await give(s, playerId, JELLY, 1);
  await give(s, playerId, S, 1);
  assert.deepEqual(await cart(s, playerId, "full", CART), { reason: "bag-full", itemTypeId: L });
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 500);
  assert.deepEqual([S, M, L].map((t) => qtyOf(bag, t)), [1, 0, 0]);
  assert.equal(await s.items.findBuyCart(playerId, "full"), undefined);
});

test("ตะกร้าผิดรูป: ไม่ใช่รายการ · ว่าง · เกินจำนวนสินค้า · ไม่ใช่ object · จำนวน 0/10,000/1.5 · ชนิดซ้ำ · ไม่ขาย · ร้านผิด", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("cart-bad", "X");
  await give(s, playerId, COIN, 1000);
  assert.deepEqual(await cart(s, playerId, "b1", "nope"), { reason: "bad-cart" });
  assert.deepEqual(await cart(s, playerId, "b2", []), { reason: "empty-cart" });
  // (ยา MP · ลูกทีม ข 14 ธ.ค.) แม่ค้ามีสินค้า 5 ชนิดแล้ว: เกิน = จำนวนสินค้า + 1 บรรทัด
  const tooMany = Array.from({ length: shopStockOf("potion-seller").length + 1 }, () => ({ itemTypeId: S, qty: 1 }));
  assert.deepEqual(await cart(s, playerId, "b3", tooMany), { reason: "too-many-lines" });
  assert.deepEqual(await cart(s, playerId, "b4", [null]), { reason: "bad-cart" });
  assert.deepEqual(await cart(s, playerId, "b5", [{ qty: 1 }]), { reason: "bad-cart" });
  for (const qty of [0, BUY_MAX_QTY + 1, 1.5, -1, "2"]) {
    assert.deepEqual(await cart(s, playerId, `q-${String(qty)}`, [{ itemTypeId: M, qty }]), { reason: "bad-qty", itemTypeId: M });
  }
  assert.deepEqual(await cart(s, playerId, "b6", [{ itemTypeId: S, qty: 1 }, { itemTypeId: S, qty: 2 }]), { reason: "duplicate-item", itemTypeId: S });
  assert.deepEqual(await cart(s, playerId, "b7", [{ itemTypeId: JELLY, qty: 1 }]), { reason: "not-for-sale", itemTypeId: JELLY });
  assert.deepEqual(await cart(s, playerId, "b8", [{ itemTypeId: COIN, qty: 1 }]), { reason: "not-for-sale", itemTypeId: COIN });
  assert.deepEqual(await cart(s, playerId, "b9", CART, "town-buyer"), { reason: "not-for-sale", itemTypeId: S }, "ร้านรับซื้อเลิกขายยา");
  assert.deepEqual(await cart(s, playerId, "b10", CART, "guild-clerk"), { reason: "not-for-sale", itemTypeId: S });
  assert.equal(qtyOf(await s.save.getInventory(playerId), COIN), 1000);
});

test("ซื้อเต็มเพดาน 9,999 ในบรรทัดเดียว: ได้ครบ กองไม่เกิน 9,999", async () => {
  const { s } = fresh({ loot: { maxBagWeight: Infinity } });
  const { playerId } = await s.save.loadOrCreatePlayer("cart-max", "Z");
  await give(s, playerId, COIN, BUY_MAX_QTY * price(S) + 5);
  assert.equal(typeof (await cart(s, playerId, "max", [{ itemTypeId: S, qty: BUY_MAX_QTY }])), "object");
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, S), BUY_MAX_QTY);
  assert.equal(qtyOf(bag, COIN), 5);
});

test("ส่งซ้ำ: requestId เดิม (ทีละครั้ง ด้วยตะกร้าอื่น และ 5 ครั้งพร้อมกัน) หักเงินครั้งเดียว ได้ของครั้งเดียว", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("cart-dup", "D");
  await give(s, playerId, COIN, 1000);
  const first = await cart(s, playerId, "dup", CART);
  assert.deepEqual(await cart(s, playerId, "dup", CART), first);
  assert.deepEqual(await cart(s, playerId, "dup", [{ itemTypeId: L, qty: 5 }]), first, "ตะกร้าอื่นแต่ requestId เดิม = ผลเดิม");
  const burst = await Promise.all([1, 2, 3, 4, 5].map(() => cart(s, playerId, "burst", [{ itemTypeId: M, qty: 1 }])));
  for (const r of burst) assert.deepEqual(r, burst[0]);
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 1000 - COST - price(M));
  assert.deepEqual([S, M, L].map((t) => qtyOf(bag, t)), [3, 3, 1]);
});

test("ปิดเปิดไฟล์บันทึก: เงินและยายังอยู่ · requestId เดิมหลังเปิดใหม่ได้ผลเดิม ไม่หักซ้ำ", async () => {
  let { s, file } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("cart-restart", "R");
  await give(s, playerId, COIN, 500);
  const bought = await cart(s, playerId, "r-cart", CART);
  await s.save.close();

  s = createDurableServices(file);
  open.push(s);
  assert.deepEqual(await s.items.findBuyCart(playerId, "r-cart"), bought);
  assert.deepEqual(await cart(s, playerId, "r-cart", CART), bought);
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, COIN), 500 - COST);
  assert.deepEqual([S, M, L].map((t) => qtyOf(bag, t)), [3, 2, 1]);
});

test("อัปเดตไฟล์รุ่น 6 → 7: ข้อมูลเดิมอยู่ครบ ตาราง buy_cart_requests ถูกเพิ่ม", () => {
  const file = joinPath(dir, "v6.sqlite");
  const db = new DatabaseSync(file);
  migrate(db, 6);
  db.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES ('p', 'k', 'n', 1, 0, 0, 0)").run();
  migrate(db, 7);
  assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 7);
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM players").get() as { n: number }).n, 1);
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name = 'buy_cart_requests'").get());
  db.close();
});

test("N5: ตะกร้าช่างตีเหล็กซื้ออุปกรณ์ชนิดเดียวกันหลายชิ้นได้ ชิ้นละกอง · กระเป๋าไม่พอย้อนทั้งตะกร้า", async () => {
  const smithStock = shopStockOf("smith");
  const [first, second] = smithStock;
  assert.ok(first && second, "ช่างตีเหล็กมีสินค้าอย่างน้อย 2 ชนิด");
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("cart-gear-many", "G");
  await give(s, playerId, COIN, 99_999);
  const lines = [{ itemTypeId: first.itemTypeId, qty: 3 }, { itemTypeId: second.itemTypeId, qty: 2 }];
  const r = await s.items.buyCart({ requestId: "g1", playerId, npcId: "smith", lines });
  assert.equal("bought" in r, true, JSON.stringify(r));
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, first.itemTypeId), 3);
  assert.equal(qtyOf(bag, second.itemTypeId), 2);
  assert.equal(bag.filter((st) => st.itemTypeId === first.itemTypeId).length, 3, "อุปกรณ์ซ้อนกองไม่ได้ ซื้อ 3 ชิ้น = 3 กอง");
  assert.equal(qtyOf(bag, COIN), 99_999 - 3 * first.price - 2 * second.price);

  const tiny = fresh({ loot: { maxBagStacks: 3 } });
  const p2 = (await tiny.s.save.loadOrCreatePlayer("cart-gear-full", "F")).playerId;
  await give(tiny.s, p2, COIN, 99_999);
  const full = await tiny.s.items.buyCart({ requestId: "g2", playerId: p2, npcId: "smith", lines: [{ itemTypeId: first.itemTypeId, qty: 4 }] });
  assert.deepEqual(full, { reason: "bag-full", itemTypeId: first.itemTypeId }, "กระเป๋าจุ 3 กอง (เงินอยู่ในกระเป๋าเงินแยก) ซื้อ 4 ชิ้นไม่ได้");
  assert.equal(qtyOf(await tiny.s.save.getInventory(p2), first.itemTypeId), 0, "ย้อนทั้งหมด ไม่ได้ของสักชิ้น");
});

test("ปรุงยา · ตรวจชนิด จำนวน ร้าน และกองล็อก · ย้อนวัตถุดิบกองแรกเมื่อขาดกองถัดไป", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("brew-check", "P");
  await give(s, playerId, ITEM.hibiscus, 3);
  await give(s, playerId, JELLY, 1);
  const input = { requestId: "craft", playerId, npcId: SHOP, itemTypeId: S, qty: 1 };
  for (const qty of [0, -1, 1.5, 1000, Number.NaN, "2"]) {
    assert.equal(await s.items.brew({ ...input, qty }), "bad-qty");
  }
  assert.equal(await s.items.brew({ ...input, npcId: "town-buyer" }), "not-shop");
  assert.equal(await s.items.brew({ ...input, itemTypeId: COIN }), "unknown-recipe");
  const locked = (await s.save.getInventory(playerId)).find((st) => st.itemTypeId === JELLY)!;
  await s.shop.lock({ playerId, requestId: "lock", stackId: locked.stackId, locked: true });
  const before = await s.save.getInventory(playerId);
  assert.equal(await s.items.brew(input), "not-enough");
  assert.deepEqual(await s.save.getInventory(playerId), before);
  assert.equal(await s.items.findBrew(playerId, input.requestId), undefined);
  await give(s, playerId, JELLY, 1);
  assert.deepEqual(await s.items.brew(input), { itemTypeId: S, qty: 1 });
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, JELLY), 1);
  assert.equal(bag.find((st) => st.stackId === locked.stackId)?.locked, true);
});

test("ปรุงยา · กระเป๋าเต็มย้อนคืนครบ · ใช้ช่องที่เพิ่งว่างได้ · คำขอซ้ำพร้อมกันและข้ามการเปิดไฟล์", async () => {
  const { s, file } = fresh({ loot: { maxBagStacks: 2 } });
  const { playerId } = await s.save.loadOrCreatePlayer("brew-full", "P");
  await give(s, playerId, ITEM.bluebell, 10);
  await give(s, playerId, ITEM.purpleMushroom, 7);
  const input = { requestId: "blue", playerId, npcId: SHOP, itemTypeId: ITEM.mpPotionM, qty: 1 };
  const before = await s.save.getInventory(playerId);
  assert.equal(await s.items.brew(input), "bag-full");
  assert.deepEqual(await s.save.getInventory(playerId), before);
  const expected = { itemTypeId: ITEM.mpPotionM, qty: 2 };
  const run = () => s.items.brew({ ...input, qty: 2 });
  assert.deepEqual(await Promise.all([run(), run()]), [expected, expected]);
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, ITEM.mpPotionM), 2);
  assert.equal(qtyOf(bag, ITEM.purpleMushroom), 1);
  assert.equal(qtyOf(bag, ITEM.bluebell), 0);
  await s.save.close();
  const next = createDurableServices(file);
  open.push(next);
  assert.deepEqual(await next.items.findBrew(playerId, input.requestId), expected);
  assert.equal(await next.items.findBuyCart(playerId, input.requestId), undefined);
  await give(next, playerId, COIN, 100);
  const bought = await cart(next, playerId, input.requestId, [{ itemTypeId: S, qty: 1 }]);
  assert.ok("bought" in bought);
  assert.deepEqual(await next.items.findBrew(playerId, input.requestId), expected);
  const beforeRetry = await next.save.getInventory(playerId);
  assert.deepEqual(await next.items.brew(input), expected);
  assert.deepEqual(await next.save.getInventory(playerId), beforeRetry);
});

test("(G8.32) ฐานข้อมูลปฏิเสธรหัสคำขอปรุงยาที่ยาวเกิน 128 เอง ไม่เปลี่ยนกระเป๋า · ยาว 128 พอดีปรุงได้", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("brew-long-id", "P");
  await give(s, playerId, ITEM.hibiscus, 2);
  await give(s, playerId, JELLY, 1);
  const recipe = POTION_RECIPES.find((r) => r.itemTypeId === S)!;
  const commit = (requestId: string) =>
    s.save.commitBrew({ requestId, playerId, itemTypeId: S, qty: 1, ingredients: recipe.ingredients, bagRules: { maxBagStacks: 10, maxStackQty: 9999, stackable: true } });
  const before = await s.save.getInventory(playerId);
  await assert.rejects(commit("x".repeat(MAX_REQUEST_ID_LENGTH + 1)), /requestId/);
  assert.deepEqual(await s.save.getInventory(playerId), before, "ไม่หักวัตถุดิบ");
  assert.deepEqual(await commit("y".repeat(MAX_REQUEST_ID_LENGTH)), { itemTypeId: S, qty: 1 });
  assert.equal(qtyOf(await s.save.getInventory(playerId), S), 1);
});

test("G8.33 บรอนปฏิเสธตะกร้าปนของดรอปโดยไม่หักเงินหรือส่งของบางส่วน", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("bron-mixed", "Bron");
  await give(s, playerId, COIN, 5000);
  const before = await s.save.getInventory(playerId);
  for (const id of ["weapon.traveler-sword", "weapon.leaf-staff", "weapon.acorn-bow", "hat.leather-cap"]) {
    const result = await s.items.buyCart({ requestId: "mixed-" + id, playerId, npcId: "smith",
      lines: [{ itemTypeId: "weapon.training-sword", qty: 1 }, { itemTypeId: id, qty: 1 }] });
    assert.equal("bought" in result, false);
    assert.deepEqual(await s.save.getInventory(playerId), before);
  }
});
