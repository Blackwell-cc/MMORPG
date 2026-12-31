// ร้าน D2 ระดับบริการ + SQLite จริง (ไม่ผ่านห้อง) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 10)
// ล็อกกอง · ตะกร้าขาย (ทั้งหมดหรือไม่ขายเลย ระบุกอง) · ซื้อคืน (หมดอายุ 10 รายการ เงินไม่พอ กระเป๋าเต็ม) · คำขอซ้ำ/ปิดเปิด
// ล็อกกับขายชนกัน · ไฟล์รุ่น 3 → 4 · เส้นทางผ่านห้องเมืองจริงอยู่ใน d2-room.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ItemStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BUYBACK_MAX_LINES, BUYBACK_RULES, SELL_CART_MAX_LINES, SELL_PRICES, SHOP_STOCK, shopStockOf } from "@upclass/shared/data/shop.ts";
import { itemStackCap } from "../../src/loot/loot-service.ts";
import type { DurableOptions, DurableServices } from "../../src/persistence/index.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const JELLY = ITEM.slimeJelly;
const COIN = ITEM.coin;
const ORE = "mat.test-ore";
const PRICE = SELL_PRICES[JELLY]!;
const BUYER = "town-buyer";
const MIN = 60_000;

const playerOf = async (s: DurableServices, key = "d2-key") => (await s.save.loadOrCreatePlayer(key, "Seller")).playerId;
const coinsOf = (bag: ItemStack[]) => bag.filter((st) => st.itemTypeId === COIN).reduce((sum, st) => sum + st.qty, 0);
const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const stacksOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type);

/** นาฬิกาเดินเองของร้าน (เวลาซื้อคืน) */
function shopWithClock(t: Parameters<typeof memorySaves>[0], options: DurableOptions = {}) {
  const clock = { t: 1_000_000 };
  const s = memorySaves(t, { ...options, shop: { clock: () => clock.t } });
  return { s, clock };
}

let seq = 0;
/** ให้ของผ่านทางเก็บของจริง (ดรอปทีละไม่เกินเพดานกอง · ชนิดไหนก็ได้) คืนรหัสกองที่ได้รับครั้งสุดท้าย */
async function give(s: DurableServices, playerId: string, itemTypeId: string, qty: number): Promise<string> {
  const cap = itemStackCap(itemTypeId);
  let stackId = "";
  while (qty > 0) {
    const n = Math.min(qty, cap);
    const [drop] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: n }] });
    const got = await s.loot.pickup({ requestId: `d2-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
    assert.equal(got.ok, true, `ให้ ${itemTypeId} ×${n}`);
    stackId = got.stack?.stackId ?? stackId;
    qty -= n;
  }
  return stackId;
}

const cart = (s: DurableServices, playerId: string, requestId: string, lines: unknown) =>
  s.shop.sellCart({ requestId, playerId, npcId: BUYER, lines });
const buyback = (s: DurableServices, playerId: string, requestId: string, lines: unknown) =>
  s.shop.buyback({ requestId, playerId, npcId: BUYER, lines });
const lock = (s: DurableServices, playerId: string, requestId: string, stackId: unknown, locked: unknown) =>
  s.shop.lock({ requestId, playerId, stackId, locked });

/** ตั้งเงินตรง ๆ ในไฟล์ (ทดสอบเงินไม่พอ: ในเกมขายแล้วได้เงินเท่าราคาซื้อคืนเสมอ) */
function setCoins(file: string, playerId: string, coins: number) {
  const raw = new DatabaseSync(file);
  try {
    raw.prepare("UPDATE players SET coins = ? WHERE player_id = ?").run(coins, playerId);
  } finally {
    raw.close();
  }
}

test("ข้อมูลร้าน (ข้อเสนอ): ตะกร้า 50 บรรทัด · ซื้อคืน 10 รายการ 30 นาที ราคาเดิม · สินค้าว่างทุกร้าน", () => {
  assert.equal(SELL_CART_MAX_LINES, 50);
  assert.deepEqual(BUYBACK_RULES, { status: "proposal", maxEntries: 10, windowMs: 30 * MIN, price: "same-as-sale" });
  assert.equal(BUYBACK_MAX_LINES, 10);
  // (ร้านยารอบ 2 14 ธ.ค.) แม่ค้าน้ำยาขายยา HP/MP อย่างละ 3 ขนาด (ราคาทดลอง) · ร้านรับซื้อรับซื้ออย่างเดียว · ร้านอื่นยังว่าง
  // (อุปกรณ์ ขั้น B 14 ธ.ค.) ช่างตีเหล็กขายอุปกรณ์ฝึกหัด 6 ชิ้น (ราคาทดลอง)
  assert.deepEqual(Object.keys(SHOP_STOCK), ["potion-seller", "smith"]);
  assert.equal(shopStockOf("smith").length, 6);
  // (ยา MP · ลูกทีม ข 14 ธ.ค.) + ยา MP กลาง/ใหญ่ (ค่าทดลอง)
  assert.deepEqual(shopStockOf("potion-seller").map((s) => s.itemTypeId), [ITEM.hpPotionS, ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionS, ITEM.mpPotionM, ITEM.mpPotionL, ITEM.dawnDrop, ITEM.skillResetTicket, ITEM.statResetCard]); // (G7.117) + หยาดรุ่งอรุณ (G7.125) + ตั๋วคืนวิชา
  assert.deepEqual(shopStockOf(BUYER), []);
  for (const id of ["guild-clerk", "__proto__", "toString", ""]) assert.deepEqual(shopStockOf(id), [], id);
});

// ---------- ล็อก ----------

test("ล็อก: ตั้ง/ปลด/ตั้งซ้ำได้ · กระเป๋ามี locked: true เฉพาะกองที่ล็อก · ไม่มีกอง/ของคนอื่น not-found · เงิน not-lockable · รูปผิด bad-request", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  const other = await playerOf(s, "d2-other");
  const a = await give(s, me, JELLY, 99);
  const b = await give(s, me, JELLY, 5);
  const theirs = await give(s, other, JELLY, 3);
  await give(s, me, COIN, 7);

  assert.equal(await lock(s, me, "l1", a, true), "ok");
  assert.equal(await lock(s, me, "l2", a, true), "ok", "ตั้งซ้ำค่าเดิมไม่ผิด");
  let bag = await s.save.getInventory(me);
  assert.deepEqual(bag.find((st) => st.stackId === a), { stackId: a, itemTypeId: JELLY, qty: 99, locked: true });
  assert.deepEqual(bag.find((st) => st.stackId === b), { stackId: b, itemTypeId: JELLY, qty: 5 }, "กองปกติไม่มีช่อง locked");
  assert.deepEqual(bag[0], { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 7 });

  assert.equal(await lock(s, me, "l3", theirs, true), "not-found", "ล็อกของคนอื่นไม่ได้");
  assert.equal((await s.save.getInventory(other))[0]!.locked, undefined);
  assert.equal(await lock(s, me, "l4", "no-such-stack", true), "not-found");
  assert.equal(await lock(s, me, "l5", WALLET_STACK_ID, true), "not-lockable");
  for (const [stackId, locked] of [[a, "yes"], [a, 1], [a, undefined], [42, true], ["", true], ["x".repeat(129), true], [null, false]] as const) {
    assert.equal(await lock(s, me, "bad", stackId, locked), "bad-request", `${String(stackId)} ${String(locked)}`);
  }
  assert.equal(await lock(s, me, "l6", a, false), "ok");
  bag = await s.save.getInventory(me);
  assert.equal(bag.find((st) => st.stackId === a)!.locked, undefined, "ปลดล็อกแล้วหน้าตาเหมือนเดิม");
});

test("ล็อกถาวร: ปิดเปิดเซิร์ฟเวอร์แล้วยังล็อก · ของใหม่ไม่รวมเข้ากองที่ล็อก (เปิดกองใหม่) · ขายทีละชนิดข้ามกองที่ล็อก", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = await playerOf(s);
  const kept = await give(s, me, JELLY, 10);
  assert.equal(await lock(s, me, "keep", kept, true), "ok");
  await s.save.close();

  s = saves.open();
  let bag = await s.save.getInventory(me);
  assert.deepEqual(bag, [{ stackId: kept, itemTypeId: JELLY, qty: 10, locked: true }]);
  const fresh = await give(s, me, JELLY, 4);
  assert.notEqual(fresh, kept, "ไม่รวมเข้ากองที่ล็อก");
  bag = await s.save.getInventory(me);
  assert.deepEqual(stacksOf(bag, JELLY), [
    { stackId: kept, itemTypeId: JELLY, qty: 10, locked: true },
    { stackId: fresh, itemTypeId: JELLY, qty: 4 },
  ]);
  // ขายแบบเดิม (ตามชนิด): มีแค่ 4 ที่ไม่ล็อก
  assert.equal(await s.shop.sell({ requestId: "old-5", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 5 }), "not-enough");
  assert.equal((await s.shop.sell({ requestId: "old-4", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 4 }) as { qty: number }).qty, 4);
  bag = await s.save.getInventory(me);
  assert.deepEqual(stacksOf(bag, JELLY), [{ stackId: kept, itemTypeId: JELLY, qty: 10, locked: true }], "กองที่ล็อกไม่ถูกแตะ");
  assert.equal(coinsOf(bag), 4 * PRICE);
});

// ---------- ตะกร้าขาย ----------

test("ตะกร้า: ขายตรงกองที่ระบุ (ไม่เลือกกองเล็กก่อน) · หลายกองครั้งเดียว · เงินรวมตรง · บรรทัดที่ขายบอกกอง ชนิด จำนวน ราคา", async (t) => {
  const { s, clock } = shopWithClock(t);
  const me = await playerOf(s);
  const big = await give(s, me, JELLY, 99);
  const small = await give(s, me, JELLY, 30);
  await give(s, me, COIN, 5);

  const r = await cart(s, me, "cart-1", [{ stackId: big, qty: 10 }, { stackId: small, qty: 30 }]);
  assert.deepEqual(r, {
    requestId: "cart-1",
    npcId: BUYER,
    sold: [
      { stackId: big, itemTypeId: JELLY, qty: 10, price: PRICE },
      { stackId: small, itemTypeId: JELLY, qty: 30, price: PRICE },
    ],
    coinsGained: 40 * PRICE,
  });
  const bag = await s.save.getInventory(me);
  assert.deepEqual(stacksOf(bag, JELLY), [{ stackId: big, itemTypeId: JELLY, qty: 89 }], "กองใหญ่เหลือ 89 · กองเล็กขายหมดหายไป");
  assert.equal(coinsOf(bag), 5 + 40 * PRICE);
  assert.deepEqual(await s.shop.findCartSale(me, "cart-1"), r);
  // ซื้อคืน: 1 รายการต่อ 1 บรรทัด ใหม่สุดก่อน ราคาเท่าที่ขาย อายุ 30 นาที
  const list = await s.shop.listBuyback(me);
  assert.deepEqual(list.map(({ itemTypeId, qty, price, soldAt, expiresAt }) => ({ itemTypeId, qty, price, soldAt, expiresAt })), [
    { itemTypeId: JELLY, qty: 30, price: PRICE, soldAt: clock.t, expiresAt: clock.t + 30 * MIN },
    { itemTypeId: JELLY, qty: 10, price: PRICE, soldAt: clock.t, expiresAt: clock.t + 30 * MIN },
  ]);
  assert.equal(new Set(list.map((e) => e.entryId)).size, 2);
});

test("ตะกร้าหลายชนิด (ระดับฐานข้อมูล ราคาจากตารางที่ส่งเข้าไป): ทุกบรรทัดในรายการเดียว · ราคาต่อชนิดถูก", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  const j = await give(s, me, JELLY, 20);
  const o = await give(s, me, ORE, 6);
  const prices: Record<string, number> = { [JELLY]: 2, [ORE]: 7 };
  const r = await s.save.commitSellCart({
    requestId: "multi",
    playerId: me,
    npcId: BUYER,
    lines: [{ stackId: o, qty: 6 }, { stackId: j, qty: 5 }],
    priceOf: (id) => prices[id],
    buyback: { now: 10, maxEntries: 10, windowMs: 100 },
  });
  assert.deepEqual(r, {
    requestId: "multi",
    npcId: BUYER,
    sold: [{ stackId: o, itemTypeId: ORE, qty: 6, price: 7 }, { stackId: j, itemTypeId: JELLY, qty: 5, price: 2 }],
    coinsGained: 52,
  });
  const bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY), qtyOf(bag, ORE)], [52, 15, 0]);
  assert.deepEqual((await s.save.listBuyback(me, 10, 10)).map((e) => [e.itemTypeId, e.qty, e.price]), [[JELLY, 5, 2], [ORE, 6, 7]]);
});

test("ตะกร้าผิดบรรทัดเดียว = ไม่ขายเลย: ทุกเหตุ · บอกกองที่ติด · กระเป๋า เงิน รายการซื้อคืนไม่เปลี่ยน ไม่บันทึก", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  const other = await playerOf(s, "d2-other");
  const ok = await give(s, me, JELLY, 10);
  const locked = await give(s, me, ORE, 3);
  const ore2 = await give(s, me, "mat.unpriced", 2);
  const theirs = await give(s, other, JELLY, 4);
  await give(s, me, COIN, 9);
  assert.equal(await lock(s, me, "lock-ore", locked, true), "ok");
  // กองที่สองของเยลลี่ (ล็อก) สำหรับกรณีล็อกของชนิดที่ขายได้ · ดรอป 94 ใส่กองแรก (10) ไม่พอดีจึงเปิดกองใหม่
  const lockedJelly = await give(s, me, JELLY, 94);
  assert.notEqual(lockedJelly, ok);
  assert.equal(await lock(s, me, "lock-j", lockedJelly, true), "ok");
  const before = await s.save.getInventory(me);
  const good = { stackId: ok, qty: 1 };
  const many = Array.from({ length: SELL_CART_MAX_LINES + 1 }, (_, i) => ({ stackId: `s${i}`, qty: 1 }));

  const cases: [string, unknown, object][] = [
    ["not-array", { stackId: ok, qty: 1 }, { reason: "bad-cart" }],
    ["null", null, { reason: "bad-cart" }],
    ["empty", [], { reason: "empty-cart" }],
    ["too-many", many, { reason: "too-many-lines" }],
    ["line-not-object", [good, 5], { reason: "bad-cart" }],
    ["line-array", [good, [ok, 1]], { reason: "bad-cart" }],
    ["no-stack-id", [good, { qty: 1 }], { reason: "bad-cart" }],
    ["long-stack-id", [good, { stackId: "x".repeat(129), qty: 1 }], { reason: "bad-cart" }],
    ["zero", [good, { stackId: lockedJelly, qty: 0 }], { reason: "bad-qty", stackId: lockedJelly }],
    ["fraction", [{ stackId: ok, qty: 1.5 }], { reason: "bad-qty", stackId: ok }],
    ["string-qty", [{ stackId: ok, qty: "2" }], { reason: "bad-qty", stackId: ok }],
    ["nan", [{ stackId: ok, qty: Number.NaN }], { reason: "bad-qty", stackId: ok }],
    ["duplicate", [good, { stackId: ok, qty: 2 }], { reason: "duplicate-stack", stackId: ok }],
    ["unknown-stack", [good, { stackId: "nope", qty: 1 }], { reason: "stack-not-found", stackId: "nope" }],
    ["their-stack", [good, { stackId: theirs, qty: 1 }], { reason: "stack-not-found", stackId: theirs }],
    ["wallet", [good, { stackId: WALLET_STACK_ID, qty: 1 }], { reason: "stack-not-found", stackId: WALLET_STACK_ID }],
    ["locked-sellable", [good, { stackId: lockedJelly, qty: 1 }], { reason: "locked", stackId: lockedJelly }],
    ["locked-other", [good, { stackId: locked, qty: 1 }], { reason: "locked", stackId: locked }],
    ["not-sellable", [good, { stackId: ore2, qty: 1 }], { reason: "not-sellable", stackId: ore2 }],
    ["not-enough", [{ stackId: ok, qty: 11 }], { reason: "not-enough", stackId: ok }],
  ];
  for (const [id, lines, expected] of cases) {
    assert.deepEqual(await cart(s, me, `bad-${id}`, lines), expected, id);
    assert.equal(await s.shop.findCartSale(me, `bad-${id}`), undefined, `${id} ไม่บันทึก`);
  }
  assert.deepEqual(await s.save.getInventory(me), before, "ไม่มีอะไรเปลี่ยน");
  assert.deepEqual(await s.shop.listBuyback(me), []);
  // แก้แล้วส่ง requestId เดิมได้ (ไม่สำเร็จไม่บันทึก)
  assert.equal((await cart(s, me, "bad-not-enough", [{ stackId: ok, qty: 10 }]) as { coinsGained: number }).coinsGained, 10 * PRICE);
});

test("ตะกร้าซ้ำ: requestId เดิม (พร้อมกัน/ทีหลัง/หลังปิดเปิด) ได้ผลเดิม ขายครั้งเดียว · ใช้ requestId ของ sell เดิมได้ผลเดิม", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = await playerOf(s);
  const a = await give(s, me, JELLY, 50);
  const lines = [{ stackId: a, qty: 20 }];
  const answers = await Promise.all(Array.from({ length: 6 }, () => cart(s, me, "dup", lines)));
  for (const r of answers) assert.deepEqual(r, answers[0]);
  assert.equal((answers[0] as { coinsGained: number }).coinsGained, 20 * PRICE);
  assert.deepEqual(await cart(s, me, "dup", [{ stackId: a, qty: 1 }]), answers[0], "เปลี่ยนบรรทัดก็ได้ผลเดิม");
  let bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [20 * PRICE, 30]);
  // C2S.sell เดิมที่ใช้ requestId เดียวกัน: ได้ผลเดิม (ชนิดของบรรทัดแรก จำนวนรวม)
  assert.deepEqual(await s.shop.sell({ requestId: "dup", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 1 }), {
    requestId: "dup", npcId: BUYER, itemTypeId: JELLY, qty: 20, coinsGained: 20 * PRICE,
  });
  // ขายแบบเดิมแล้วถามในรูปตะกร้า: บรรทัดบอกกองที่ถูกหักจริง
  assert.equal((await s.shop.sell({ requestId: "old", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 5 }) as { qty: number }).qty, 5);
  assert.deepEqual(await cart(s, me, "old", [{ stackId: a, qty: 1 }]), {
    requestId: "old", npcId: BUYER, sold: [{ stackId: a, itemTypeId: JELLY, qty: 5, price: PRICE }], coinsGained: 5 * PRICE,
  });
  await s.save.close();

  s = saves.open();
  assert.deepEqual(await cart(s, me, "dup", lines), answers[0], "หลังปิดเปิดได้ผลเดิม");
  bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [25 * PRICE, 25], "ไม่ขายซ้ำ");
  assert.equal((await s.shop.listBuyback(me)).length, 2, "รายการซื้อคืนอยู่รอดหลังปิดเปิด");
});

test("ล็อกชนกับตะกร้า: ส่งพร้อมกันทั้งสองลำดับ ได้ผลที่สอดคล้องกันเสมอ · กองที่ล็อกไม่เคยถูกขาย · ของ+เงินไม่หายไม่งอก", async (t) => {
  const s = memorySaves(t);
  for (const order of ["lock-first", "cart-first"] as const) {
    const me = await playerOf(s, `race-${order}`);
    const a = await give(s, me, JELLY, 10);
    const lockJob = () => lock(s, me, `lk-${order}`, a, true);
    const cartJob = () => cart(s, me, `ct-${order}`, [{ stackId: a, qty: 10 }]);
    const [first, second] = order === "lock-first" ? await Promise.all([lockJob(), cartJob()]) : await Promise.all([cartJob(), lockJob()]);
    const lockOut = order === "lock-first" ? first : second;
    const cartOut = order === "lock-first" ? second : first;
    const bag = await s.save.getInventory(me);
    if (order === "lock-first") {
      assert.equal(lockOut, "ok");
      assert.deepEqual(cartOut, { reason: "locked", stackId: a });
      assert.deepEqual(bag, [{ stackId: a, itemTypeId: JELLY, qty: 10, locked: true }]);
    } else {
      assert.equal((cartOut as { coinsGained: number }).coinsGained, 10 * PRICE);
      assert.equal(lockOut, "not-found", "ขายหมดกองแล้ว ล็อกไม่มีกองให้ล็อก");
      assert.deepEqual(bag, [{ stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 10 * PRICE }]);
    }
    assert.equal(coinsOf(bag) + qtyOf(bag, JELLY) * PRICE, 10 * PRICE, "มูลค่ารวมคงที่");
  }
  // ขายบางส่วนก่อนแล้วล็อกส่วนที่เหลือ: ส่วนที่เหลือล็อกอยู่ ตะกร้าถัดไปติด locked
  const me = await playerOf(s, "race-partial");
  const a = await give(s, me, JELLY, 10);
  const [c1, l1] = await Promise.all([cart(s, me, "p1", [{ stackId: a, qty: 4 }]), lock(s, me, "pl", a, true)]);
  assert.equal((c1 as { coinsGained: number }).coinsGained, 4 * PRICE);
  assert.equal(l1, "ok");
  assert.deepEqual(await cart(s, me, "p2", [{ stackId: a, qty: 1 }]), { reason: "locked", stackId: a });
  assert.deepEqual(stacksOf(await s.save.getInventory(me), JELLY), [{ stackId: a, itemTypeId: JELLY, qty: 6, locked: true }]);
});

// ---------- ซื้อคืน ----------

test("ซื้อคืน: บางส่วนแล้วที่เหลือ · เงินหักตามราคาที่ขาย · ของกลับเข้ากระเป๋า · รายการหมดแล้วหายไป · ซื้อหลายรายการครั้งเดียว", async (t) => {
  const { s, clock } = shopWithClock(t);
  const me = await playerOf(s);
  const a = await give(s, me, JELLY, 10);
  const b = await give(s, me, ORE, 4);
  await cart(s, me, "sell-a", [{ stackId: a, qty: 10 }]);
  const [entry] = await s.shop.listBuyback(me);
  assert.deepEqual([entry!.itemTypeId, entry!.qty, entry!.price], [JELLY, 10, PRICE]);
  clock.t += 5 * MIN;

  const r1 = await buyback(s, me, "bb-1", [{ entryId: entry!.entryId, qty: 3 }]);
  assert.deepEqual(r1, { requestId: "bb-1", npcId: BUYER, bought: [{ entryId: entry!.entryId, itemTypeId: JELLY, qty: 3, price: PRICE }], coinsSpent: 3 * PRICE });
  let bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY), qtyOf(bag, ORE)], [7 * PRICE, 3, 4]);
  assert.deepEqual((await s.shop.listBuyback(me)).map((e) => [e.entryId, e.qty]), [[entry!.entryId, 7]]);
  assert.deepEqual(await s.shop.findBuyback(me, "bb-1"), r1);

  // ขายอีกรายการ แล้วซื้อคืนสองรายการในตะกร้าเดียว
  const prices: Record<string, number> = { [ORE]: 1 };
  await s.save.commitSellCart({
    requestId: "sell-b", playerId: me, npcId: BUYER, lines: [{ stackId: b, qty: 4 }], priceOf: (id) => prices[id],
    buyback: { now: clock.t, maxEntries: 10, windowMs: 30 * MIN },
  });
  const list = await s.shop.listBuyback(me);
  assert.deepEqual(list.map((e) => e.itemTypeId), [ORE, JELLY], "ใหม่สุดก่อน");
  const r2 = await buyback(s, me, "bb-2", list.map((e) => ({ entryId: e.entryId, qty: e.qty })));
  assert.equal((r2 as { coinsSpent: number }).coinsSpent, 4 * 1 + 7 * PRICE);
  bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY), qtyOf(bag, ORE)], [0, 10, 4], "ได้ของคืนครบ เงินกลับเป็นเท่าก่อนขาย");
  assert.deepEqual(await s.shop.listBuyback(me), []);
});

test("ซื้อคืนไม่ได้ = ไม่มีอะไรเปลี่ยน: ยอดไม่พอ (ทั้งตะกร้า) · เกินจำนวน · ไม่มีรายการ/ของคนอื่น · ซ้ำ · รูปผิด · เกินเพดาน", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await playerOf(s);
  const other = await playerOf(s, "d2-other");
  const a = await give(s, me, JELLY, 30);
  await give(s, other, JELLY, 2);
  await cart(s, me, "s1", [{ stackId: a, qty: 10 }]);
  await cart(s, me, "s2", [{ stackId: a, qty: 10 }]);
  await s.shop.sell({ requestId: "o1", playerId: other, npcId: BUYER, itemTypeId: JELLY, qty: 2 });
  const [e2, e1] = await s.shop.listBuyback(me);
  const [theirs] = await s.shop.listBuyback(other);
  // เงิน 30: ซื้อคืนรายการเดียว (20) ได้ แต่สองรายการพร้อมกัน (40) ไม่พอ
  setCoins(saves.file, me, 30);
  const before = await s.save.getInventory(me);
  const both = [{ entryId: e1!.entryId, qty: 10 }, { entryId: e2!.entryId, qty: 10 }];
  const many = Array.from({ length: BUYBACK_MAX_LINES + 1 }, (_, i) => ({ entryId: `e${i}`, qty: 1 }));
  const cases: [string, unknown, object][] = [
    ["coins", both, { reason: "not-enough-coins" }],
    ["qty", [{ entryId: e1!.entryId, qty: 11 }], { reason: "not-enough-qty", entryId: e1!.entryId }],
    ["unknown", [{ entryId: e1!.entryId, qty: 1 }, { entryId: "nope", qty: 1 }], { reason: "entry-not-found", entryId: "nope" }],
    ["theirs", [{ entryId: theirs!.entryId, qty: 1 }], { reason: "entry-not-found", entryId: theirs!.entryId }],
    ["duplicate", [{ entryId: e1!.entryId, qty: 1 }, { entryId: e1!.entryId, qty: 1 }], { reason: "duplicate-entry", entryId: e1!.entryId }],
    ["bad-qty", [{ entryId: e1!.entryId, qty: 0 }], { reason: "bad-qty", entryId: e1!.entryId }],
    ["bad-cart", "x", { reason: "bad-cart" }],
    ["bad-line", [{ qty: 1 }], { reason: "bad-cart" }],
    ["empty", [], { reason: "empty-cart" }],
    ["too-many", many, { reason: "too-many-lines" }],
  ];
  for (const [id, lines, expected] of cases) {
    assert.deepEqual(await buyback(s, me, `bad-${id}`, lines), expected, id);
    assert.equal(await s.shop.findBuyback(me, `bad-${id}`), undefined, `${id} ไม่บันทึก`);
  }
  assert.deepEqual(await s.save.getInventory(me), before);
  assert.deepEqual((await s.shop.listBuyback(me)).map((e) => e.qty), [10, 10]);
  assert.equal((await s.shop.listBuyback(other)).length, 1, "รายการของคนอื่นไม่ถูกแตะ");
  // ซื้อทีละรายการได้ (เงินพอ) · requestId ที่เคยไม่สำเร็จส่งใหม่ได้
  assert.equal((await buyback(s, me, "bad-coins", [{ entryId: e1!.entryId, qty: 10 }]) as { coinsSpent: number }).coinsSpent, 20);
  assert.equal(coinsOf(await s.save.getInventory(me)), 10);
});

test("ซื้อคืนหมดอายุ: ก่อน 30 นาทีซื้อได้ · ครบ 30 นาทีหายจากรายการและซื้อไม่ได้ (entry-not-found)", async (t) => {
  const { s, clock } = shopWithClock(t);
  const me = await playerOf(s);
  const a = await give(s, me, JELLY, 10);
  await cart(s, me, "s", [{ stackId: a, qty: 10 }]);
  const [entry] = await s.shop.listBuyback(me);
  clock.t += 30 * MIN - 1;
  assert.equal((await s.shop.listBuyback(me)).length, 1, "เหลือ 1 ms ยังอยู่");
  assert.equal((await buyback(s, me, "early", [{ entryId: entry!.entryId, qty: 1 }]) as { coinsSpent: number }).coinsSpent, PRICE);
  clock.t += 1;
  assert.deepEqual(await s.shop.listBuyback(me), []);
  assert.deepEqual(await buyback(s, me, "late", [{ entryId: entry!.entryId, qty: 1 }]), { reason: "entry-not-found", entryId: entry!.entryId });
  const bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [9 * PRICE, 1]);
});

test("ซื้อคืนเก็บ 10 รายการล่าสุด: ขาย 12 บรรทัด → เหลือ 10 ใหม่สุด สองรายการแรกซื้อไม่ได้", async (t) => {
  const { s, clock } = shopWithClock(t);
  const me = await playerOf(s);
  const a = await give(s, me, JELLY, 50);
  const firstIds: string[] = [];
  for (let i = 0; i < 12; i++) {
    clock.t += 1000;
    await cart(s, me, `s${i}`, [{ stackId: a, qty: i + 1 > 3 ? 1 : 2 }]);
    firstIds.push((await s.shop.listBuyback(me))[0]!.entryId);
  }
  const list = await s.shop.listBuyback(me);
  assert.equal(list.length, 10);
  assert.deepEqual(list.map((e) => e.soldAt), Array.from({ length: 10 }, (_, i) => 1_000_000 + (12 - i) * 1000));
  // รายการที่ถูกดันออกซื้อคืนไม่ได้จริง (ไม่ใช่แค่ซ่อนจากรายการ) แม้รู้รหัส
  for (const old of firstIds.slice(0, 2)) {
    assert.deepEqual(await buyback(s, me, `old-${old}`, [{ entryId: old, qty: 1 }]), { reason: "entry-not-found", entryId: old });
  }
  // ตะกร้าเดียวหลายบรรทัดก็นับทีละบรรทัด: ดันออกอีก 2 รายการ (ขายครั้งที่ 3 และ 4)
  const b = await give(s, me, JELLY, 99);
  await cart(s, me, "one-more", [{ stackId: b, qty: 5 }, { stackId: a, qty: 1 }]);
  const after = await s.shop.listBuyback(me);
  assert.equal(after.length, 10);
  assert.deepEqual(after.slice(0, 2).map((e) => e.qty), [1, 5], "สองบรรทัดของตะกร้าล่าสุดอยู่บนสุด");
  assert.deepEqual(await buyback(s, me, "old-3rd", [{ entryId: firstIds[2]!, qty: 1 }]), { reason: "entry-not-found", entryId: firstIds[2] });
  assert.equal((await buyback(s, me, "kept-5th", [{ entryId: firstIds[4]!, qty: 1 }]) as { coinsSpent: number }).coinsSpent, PRICE, "รายการที่ 5 ยังอยู่");
});

test("ซื้อคืนซ้ำ: requestId เดิม (พร้อมกัน/ทีหลัง/หลังปิดเปิด) ได้ผลเดิม หักเงินครั้งเดียว ได้ของครั้งเดียว", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = await playerOf(s);
  const a = await give(s, me, JELLY, 20);
  await cart(s, me, "s", [{ stackId: a, qty: 20 }]);
  const [entry] = await s.shop.listBuyback(me);
  const lines = [{ entryId: entry!.entryId, qty: 8 }];
  const answers = await Promise.all(Array.from({ length: 5 }, () => buyback(s, me, "bb", lines)));
  for (const r of answers) assert.deepEqual(r, answers[0]);
  assert.deepEqual(await buyback(s, me, "bb", [{ entryId: entry!.entryId, qty: 1 }]), answers[0], "เปลี่ยนบรรทัดก็ได้ผลเดิม");
  await s.save.close();
  s = saves.open();
  assert.deepEqual(await buyback(s, me, "bb", lines), answers[0], "หลังปิดเปิดได้ผลเดิม");
  const bag = await s.save.getInventory(me);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, JELLY)], [12 * PRICE, 8]);
  assert.deepEqual((await s.shop.listBuyback(me)).map((e) => e.qty), [12]);
});

test("ซื้อคืนกระเป๋าเต็ม: ไม่หักเงิน ไม่คืนของ รายการคงเดิม (bag-full) · ซื้อคืนเกินเพดานกองแบ่งเป็นหลายกอง", async (t) => {
  const clock = { t: 5_000 };
  const s = memorySaves(t, { loot: { maxBagStacks: 3 }, shop: { clock: () => clock.t } });
  const me = await playerOf(s);
  const a = await give(s, me, JELLY, 99);
  const b = await give(s, me, JELLY, 51);
  // ขายแบบเดิมทั้ง 150 = รายการเดียว 150 ชิ้น
  assert.equal((await s.shop.sell({ requestId: "all", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 150 }) as { qty: number }).qty, 150);
  assert.notEqual(a, b);
  const [entry] = await s.shop.listBuyback(me);
  assert.equal(entry!.qty, 150);
  await give(s, me, ORE, 1);
  await give(s, me, "mat.other", 1);
  const before = await s.save.getInventory(me);
  // ช่องว่างเหลือ 1 แต่ต้องใช้ 2 กอง (99 + 51)
  assert.deepEqual(await buyback(s, me, "full", [{ entryId: entry!.entryId, qty: 150 }]), { reason: "bag-full", entryId: entry!.entryId });
  assert.deepEqual(await s.save.getInventory(me), before);
  assert.deepEqual((await s.shop.listBuyback(me)).map((e) => e.qty), [150]);
  assert.equal(await s.shop.findBuyback(me, "full"), undefined);
  // 99 ชิ้นพอดีช่องเดียว
  assert.equal((await buyback(s, me, "fit", [{ entryId: entry!.entryId, qty: 99 }]) as { coinsSpent: number }).coinsSpent, 99 * PRICE);
  const bag = await s.save.getInventory(me);
  assert.deepEqual(stacksOf(bag, JELLY).map((st) => st.qty), [99]);
  for (const st of bag) if (st.stackId !== WALLET_STACK_ID) assert.ok(st.qty <= itemStackCap(st.itemTypeId), "ไม่มีกองเกินเพดาน");
});

// ---------- ไฟล์รุ่น 3 → 4 ----------

test("ไฟล์บันทึกรุ่น 3 → 4: ของ เงิน การขายเดิมอยู่ครบ · ทุกกองไม่ล็อก · คำขอขายเดิมตอบซ้ำได้ทั้งสองแบบ · ขาย/ล็อก/ซื้อคืนต่อได้", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v3 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v3, 3);
  v3.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins) VALUES ('p', 'p-key', 'Old', 3, 40, 1, 1, 77)").run();
  v3.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('j1', 'p', ?, 12, 1)").run(JELLY);
  v3.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('o1', 'p', ?, 3, 2)").run(ORE);
  v3.prepare(
    "INSERT INTO sell_requests (player_id, request_id, npc_id, item_type_id, qty, coins_gained, created_at) VALUES ('p', 'old-sale', ?, ?, 5, 10, 1)",
  ).run(BUYER, JELLY);
  assert.equal((v3.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 3);
  v3.close();

  const s = saves.open();
  assert.deepEqual(await s.save.getInventory("p"), [
    { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 77 },
    { stackId: "j1", itemTypeId: JELLY, qty: 12 },
    { stackId: "o1", itemTypeId: ORE, qty: 3 },
  ]);
  assert.deepEqual(await s.save.loadOrCreatePlayer("p-key", "Old"), { playerId: "p", name: "Old", level: 3, exp: 40 });
  assert.deepEqual(await s.shop.findSale("p", "old-sale"), { requestId: "old-sale", npcId: BUYER, itemTypeId: JELLY, qty: 5, coinsGained: 10 });
  assert.deepEqual(await s.shop.findCartSale("p", "old-sale"), {
    requestId: "old-sale", npcId: BUYER, sold: [{ stackId: "", itemTypeId: JELLY, qty: 5, price: 2 }], coinsGained: 10,
  });
  assert.deepEqual(await s.shop.listBuyback("p"), [], "การขายรุ่นเก่าไม่มีรายการซื้อคืน");
  assert.equal(await lock(s, "p", "l", "o1", true), "ok");
  assert.equal((await cart(s, "p", "new", [{ stackId: "j1", qty: 2 }]) as { coinsGained: number }).coinsGained, 2 * PRICE);
  assert.equal((await s.shop.listBuyback("p")).length, 1);
  await s.save.close();

  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.ok(SCHEMA_VERSION >= 4, "อัปเดตถึงรุ่นล่าสุด (รุ่น 5 เพิ่มระบบเติบโต 14 ธ.ค.)");
    assert.deepEqual(raw.prepare("SELECT stack_id, locked FROM item_stacks ORDER BY rowid").all().map((r) => ({ ...r })), [
      { stack_id: "j1", locked: 0 },
      { stack_id: "o1", locked: 1 },
    ]);
    assert.deepEqual(raw.prepare("SELECT request_id, kind FROM sell_requests ORDER BY rowid").all().map((r) => ({ ...r })), [
      { request_id: "old-sale", kind: "single" },
      { request_id: "new", kind: "cart" },
    ]);
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(raw.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    raw.close();
  }
  const rw = new DatabaseSync(saves.file);
  try {
    assert.throws(() => rw.prepare("UPDATE item_stacks SET locked = 2 WHERE stack_id = 'j1'").run(), /CHECK/, "locked เป็น 0/1 เท่านั้น");
    assert.throws(() => rw.prepare("UPDATE buyback_entries SET qty = 0").run(), /CHECK/, "รายการซื้อคืนจำนวน 0 ไม่ได้ (ต้องลบแถว)");
  } finally {
    rw.close();
  }
});
