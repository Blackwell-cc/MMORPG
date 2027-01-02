import { FOREST_ITEMS } from "@upclass/shared/data/field-catalog.ts";
// ร้านรับซื้อระดับบริการ + ระบบบันทึก SQLite จริง (ไม่ผ่านห้อง) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 8)
// ราคา เงินตรง ขายไม่ได้ไม่เปลี่ยนอะไร คำขอซ้ำ ขายพร้อมเก็บของ กระเป๋าเต็ม ปิดเปิด ไฟล์รุ่น 2 → กระเป๋าเงิน และรายการเดียว (ล้มกลางทางไม่เหลือครึ่ง)
// เส้นทางผ่านห้องเมืองจริงอยู่ใน sell-room.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ItemStack } from "@upclass/shared";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { accessoryOf } from "@upclass/shared/data/accessories.ts";
import { ITEM, ITEM_TYPES, MEADOW_LOOT_ITEM_IDS } from "@upclass/shared/data/items.ts";
import { SELL_PRICES, lootPrice, sellPriceOf } from "@upclass/shared/data/shop.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const JELLY = ITEM.slimeJelly;
const COIN = ITEM.coin;
const PRICE = SELL_PRICES[JELLY]!;
const BUYER = "town-buyer";

const playerOf = async (s: DurableServices, key = "shop-key") => (await s.save.loadOrCreatePlayer(key, "Seller")).playerId;
const coinsOf = (bag: ItemStack[]) => bag.filter((st) => st.itemTypeId === COIN).reduce((sum, st) => sum + st.qty, 0);
const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const slotsOf = (bag: ItemStack[]) => bag.filter((st) => st.stackId !== WALLET_STACK_ID).length;

let seq = 0;
/** ให้ของผ่านทางเก็บของจริง (ดรอปทีละไม่เกินเพดานกอง) */
async function give(s: DurableServices, playerId: string, itemTypeId: string, qty: number) {
  const cap = ITEM_TYPES[itemTypeId]!.maxStack;
  while (qty > 0) {
    const n = Math.min(qty, cap);
    const [drop] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: n }] });
    const got = await s.loot.pickup({ requestId: `give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
    assert.equal(got.ok, true, `ให้ ${itemTypeId} ×${n}`);
    qty -= n;
  }
}

/** (G7.193) เครื่องประดับ Lv. 50 ขึ้นไปของแมพที่ยังไม่มีมอน ยังไม่มีราคา จึงขายไม่ได้ */
const unpriced = (id: string) => id !== "acc-shadow-veil" && id !== "acc-ember-core" && id !== "acc-whitecrown" && id !== "acc-cloudwing" && (accessoryOf(id)?.level ?? 0) >= 50;

const sell = (s: DurableServices, playerId: string, requestId: string, itemTypeId: unknown, qty: unknown) =>
  s.shop.sell({ requestId, playerId, npcId: BUYER, itemTypeId, qty });

test("ราคาที่เสนอ: เยลลี่ชิ้นละ 2 (ยา HP 4/9/21 · ยา MP 2/9/21 ค่าทดลอง) · เหรียญและชื่อแปลก ๆ ขายไม่ได้", () => {
  // (อุปกรณ์ ขั้น B 14 ธ.ค.) อุปกรณ์ฝึกหัดรับซื้อครึ่งราคาซื้อปัดลง ของเก่าคงราคารับซื้อ (ราคาทดลอง · ตรวจรายตัวใน shared/test/rules/equipment-data.test.ts)
  assert.deepEqual(
    // (G7.21 แชมป์ 15 ธ.ค. แก้ตั้งใจ) ของดรอปทุ่งใบอ่อน 26 ชิ้นตรวจราคาเทียบ JSON ของ Codex ใน test/youngleaf/youngleaf-data.test.ts
    Object.fromEntries(Object.entries(SELL_PRICES).filter(([id]) => !EQUIPMENT_ITEM_IDS.includes(id) && !MEADOW_LOOT_ITEM_IDS.includes(id))),
    // (G6.109) ของทั่วไปของแมพนอกทุ่งรับซื้อแพงขึ้นตาม lootPrice
    // (รวมราคาของป่า G6.39) (ยา MP · ลูกทีม ข 14 ธ.ค.) ยา MP ขายคืน 2/9/21 ยา HP 4/9/21 (G4.26 ครึ่งราคาซื้อปัดลง)
    { ...Object.fromEntries(FOREST_ITEMS.filter(i => !EQUIPMENT_ITEM_IDS.includes(i.id)).map(i => [i.id, lootPrice(i.id, i.pool, i.sell)])), [JELLY]: 2, [ITEM.hpPotionS]: 4, [ITEM.hpPotionM]: 9, [ITEM.hpPotionL]: 21, [ITEM.mpPotionS]: 2, [ITEM.mpPotionM]: 9, [ITEM.mpPotionL]: 21, [ITEM.dawnDrop]: 50, [ITEM.skillResetTicket]: 750, [ITEM.statResetCard]: 75_000 }, // (G7.117) หยาดรุ่งอรุณ (G7.125) ตั๋วคืนวิชา ครึ่งราคาซื้อ
  );
  assert.equal(Object.keys(SELL_PRICES).length, 10 + new Set([...EQUIPMENT_ITEM_IDS.filter(id=>!unpriced(id)&&id!==ITEM.shadeDagger&&id!==ITEM.shadeOffhand&&id!==ITEM.noviceShirt&&id!==ITEM.novicePants&&id!==ITEM.starterSword&&id!==ITEM.starterShield), ...MEADOW_LOOT_ITEM_IDS, ...FOREST_ITEMS.filter(i => !unpriced(i.id)).map(i => i.id)]).size);

  assert.equal(SELL_PRICES[ITEM.noviceShirt],undefined);
  assert.equal(SELL_PRICES[ITEM.novicePants],undefined);

  assert.equal(sellPriceOf(JELLY), 2);
  for (const id of [COIN, "toString", "__proto__", "constructor", "mat.unknown", ""]) assert.equal(sellPriceOf(id), undefined, id);
});

test("ขายสำเร็จ: เงินตรงราคา×จำนวน ของหายตรงจำนวน · เงินเป็นบรรทัดเดียว (wallet) อยู่บรรทัดแรก", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  await give(s, me, JELLY, 10);
  assert.deepEqual(await sell(s, me, "sell-1", JELLY, 7), { requestId: "sell-1", npcId: BUYER, itemTypeId: JELLY, qty: 7, coinsGained: 7 * PRICE });
  const bag = await s.save.getInventory(me);
  assert.deepEqual(bag[0], { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 14 });
  assert.equal(qtyOf(bag, JELLY), 3);
  assert.deepEqual(await sell(s, me, "sell-2", JELLY, 3), { requestId: "sell-2", npcId: BUYER, itemTypeId: JELLY, qty: 3, coinsGained: 6 });
  assert.deepEqual(await s.save.getInventory(me), [{ stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 20 }], "ขายหมดแล้วกองเยลลี่หายไป");
  assert.deepEqual(await s.shop.findSale(me, "sell-1"), { requestId: "sell-1", npcId: BUYER, itemTypeId: JELLY, qty: 7, coinsGained: 14 });
});

test("ขายไม่ได้: ไม่รับซื้อ (เหรียญ/ไม่รู้จัก) · จำนวนผิด · ของไม่พอ → ไม่มีอะไรเปลี่ยน ไม่บันทึก", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  await give(s, me, JELLY, 5);
  await give(s, me, COIN, 4);
  const before = await s.save.getInventory(me);
  const cases: [string, unknown, unknown, string][] = [
    ["coin", COIN, 1, "not-sellable"],
    ["unknown", "mat.unknown", 1, "not-sellable"],
    ["proto", "__proto__", 1, "not-sellable"],
    ["not-string", 42, 1, "not-sellable"],
    ["zero", JELLY, 0, "bad-qty"],
    ["negative", JELLY, -1, "bad-qty"],
    ["fraction", JELLY, 1.5, "bad-qty"],
    ["nan", JELLY, Number.NaN, "bad-qty"],
    ["infinity", JELLY, Number.POSITIVE_INFINITY, "bad-qty"],
    ["string-qty", JELLY, "2", "bad-qty"],
    ["unsafe", JELLY, 2 ** 53, "bad-qty"],
    ["too-many", JELLY, 6, "not-enough"],
  ];
  for (const [id, item, qty, reason] of cases) assert.equal(await sell(s, me, id, item, qty), reason, id);
  assert.deepEqual(await s.save.getInventory(me), before, "ไม่มีอะไรเปลี่ยน");
  for (const [id] of cases) assert.equal(await s.shop.findSale(me, id), undefined, `${id} ไม่ถูกบันทึก`);
  // ไม่สำเร็จไม่บันทึก: ระดับบริการตรวจใหม่ (ห้องเมืองจำคำตอบเดิมต่อ requestId · sell-room.test.ts)
  assert.deepEqual(await sell(s, me, "too-many", JELLY, 5), { requestId: "too-many", npcId: BUYER, itemTypeId: JELLY, qty: 5, coinsGained: 10 });
  assert.equal(coinsOf(await s.save.getInventory(me)), 4 + 5 * PRICE);

  // ฐานข้อมูลกันเองด้วย แม้เรียกตรงโดยไม่ผ่านบริการ
  const direct = { requestId: "direct", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 1, unitPrice: PRICE };
  await assert.rejects(() => s.save.commitSale({ ...direct, itemTypeId: COIN }));
  await assert.rejects(() => s.save.commitSale({ ...direct, qty: 0 }));
  await assert.rejects(() => s.save.commitSale({ ...direct, unitPrice: -1 }));
  await assert.rejects(() => s.save.commitSale({ ...direct, playerId: "nobody" }));
  await assert.rejects(() => s.shop.sell({ requestId: "", playerId: me, npcId: BUYER, itemTypeId: JELLY, qty: 1 }), TypeError);
});

test("ส่ง requestId เดิมซ้ำ (พร้อมกันและทีละครั้ง แม้เปลี่ยนจำนวน): ขายครั้งเดียว · ผู้เล่นคนละคนใช้ requestId ซ้ำกันได้", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  const other = await playerOf(s, "shop-other");
  await give(s, me, JELLY, 10);
  await give(s, other, JELLY, 10);
  const first = { requestId: "dup", npcId: BUYER, itemTypeId: JELLY, qty: 4, coinsGained: 8 };
  const burst = await Promise.all([1, 2, 3, 4, 5].map(() => sell(s, me, "dup", JELLY, 4)));
  for (const r of burst) assert.deepEqual(r, first);
  assert.deepEqual(await sell(s, me, "dup", JELLY, 9), first, "คำขอเดิมเปลี่ยนจำนวนก็ได้ผลเดิม");
  const bag = await s.save.getInventory(me);
  assert.equal(coinsOf(bag), 8);
  assert.equal(qtyOf(bag, JELLY), 6);
  assert.deepEqual(await sell(s, other, "dup", JELLY, 2), { ...first, qty: 2, coinsGained: 4 }, "อีกคนขายได้ของตัวเอง");
  assert.equal(coinsOf(await s.save.getInventory(me)), 8);
});

// node:sqlite ทำงานทีละรายการ "พร้อมกัน" ในที่นี้คือคำขอที่ยังไม่เสร็จทับกันในชั้น async (in-flight และการรอผลบันทึก)
test("ขายพร้อมกันหลายคำขอขณะเก็บของพร้อมกัน: เงิน = 2 × ที่ขายได้จริง · ของ = ที่มี − ที่ขาย · ไม่มีกองติดลบ", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  await give(s, me, JELLY, 20);
  const drops = [1, 2, 3, 4, 5].map(
    () => s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: me, now: 0, drops: [{ itemTypeId: JELLY, qty: 2 }] })[0]!,
  );
  const pick = (i: number) => s.loot.pickup({ requestId: `race-pick-${i}`, playerId: me, playerX: 0, playerY: 0, dropId: drops[i]!.dropId, now: 1 });
  const sellAt = (i: number) => sell(s, me, `race-${i}`, JELLY, 3);
  // สลับขาย/เก็บ แล้วส่งคำขอขายเดิมซ้ำทั้งชุด ขณะที่ชุดแรกยังไม่เสร็จ
  const first = Array.from({ length: 12 }, (_, i) => (i < 5 ? [sellAt(i), pick(i)] : [sellAt(i)])).flat();
  const again = Array.from({ length: 12 }, (_, i) => sellAt(i));
  const results = await Promise.all(first);
  const sales = results.filter((_, k) => k % 2 === 0 || k >= 10).slice(0, 12) as Awaited<ReturnType<typeof sellAt>>[];
  const picks = results.filter((_, k) => k % 2 === 1 && k < 10);
  assert.equal(picks.length, 5);
  for (const r of picks) assert.equal((r as { ok: boolean }).ok, true, "เก็บของได้ทุกชิ้น");
  assert.deepEqual(await Promise.all(again), sales, "คำขอเดิมที่ส่งซ้ำพร้อมกันได้ผลเดียวกัน");
  assert.ok(sales.every((r) => r === "not-enough" || typeof r !== "string"), "ไม่สำเร็จได้แค่ของไม่พอ");
  const sold = sales.reduce((sum, r) => sum + (typeof r === "string" ? 0 : r.qty), 0);
  assert.ok(sold >= 18 && sold <= 30, `ขายได้ ${sold}`);
  const bag = await s.save.getInventory(me);
  assert.equal(coinsOf(bag), sold * PRICE);
  assert.equal(qtyOf(bag, JELLY), 30 - sold);
  assert.ok(bag.every((st) => st.qty > 0));
  for (const [i, r] of sales.entries()) {
    assert.deepEqual(await s.shop.findSale(me, `race-${i}`), typeof r === "string" ? undefined : r);
  }
});

test("หักกองเล็กก่อน กองที่หมดถูกลบ · ขายข้ามหลายกองในครั้งเดียวได้", async (t) => {
  const s = memorySaves(t);
  const me = await playerOf(s);
  await give(s, me, JELLY, 99 + 99 + 5);
  assert.deepEqual((await s.save.getInventory(me)).map((st) => st.qty).sort((a, b) => a - b), [5, 99, 99]);
  await sell(s, me, "small-first", JELLY, 10);
  const left = (await s.save.getInventory(me)).filter((st) => st.itemTypeId === JELLY);
  assert.deepEqual(left.map((st) => st.qty).sort((a, b) => a - b), [94, 99], "กอง 5 หมดก่อนแล้วจึงหักกองถัดไป");
  await sell(s, me, "across", JELLY, 150);
  assert.deepEqual((await s.save.getInventory(me)).filter((st) => st.itemTypeId === JELLY).map((st) => st.qty), [43]);
  assert.equal(coinsOf(await s.save.getInventory(me)), 160 * PRICE);
});

test("กระเป๋าของเต็มทุกช่อง: ขายแล้วยังได้เงินครบ (เงินไม่ใช้ช่อง) แม้ขายแล้วไม่มีช่องว่างเพิ่ม", async (t) => {
  const s = memorySaves(t, { loot: { maxBagStacks: 2 } });
  const me = await playerOf(s);
  await give(s, me, JELLY, 99 + 99);
  const [extra] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: me, now: 0, drops: [{ itemTypeId: JELLY, qty: 1 }] });
  const blocked = await s.loot.pickup({ requestId: "full-check", playerId: me, playerX: 0, playerY: 0, dropId: extra!.dropId, now: 1 });
  assert.equal(blocked.ok ? "ok" : blocked.reason, "bag-full", "กระเป๋าเต็มจริง");
  assert.deepEqual(await sell(s, me, "full-1", JELLY, 1), { requestId: "full-1", npcId: BUYER, itemTypeId: JELLY, qty: 1, coinsGained: 2 });
  const bag = await s.save.getInventory(me);
  assert.equal(slotsOf(bag), 2, "ยังเต็ม 2 ช่อง");
  assert.equal(coinsOf(bag), 2);
  await give(s, me, COIN, 5);
  assert.equal(coinsOf(await s.save.getInventory(me)), 7, "เก็บเหรียญได้ทั้งที่กระเป๋าของเต็ม");
});

test("ปิดเปิดเซิร์ฟเวอร์: เงินและของที่เหลืออยู่ครบ · ส่งคำขอเดิมหลังเปิดใหม่ได้ผลเดิม ไม่ขายซ้ำ", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = await playerOf(s);
  await give(s, me, JELLY, 10);
  const sold = await sell(s, me, "restart-1", JELLY, 4);
  await s.save.close();

  s = saves.open();
  assert.deepEqual(await s.save.getInventory(me).then((bag) => [coinsOf(bag), qtyOf(bag, JELLY)]), [8, 6]);
  assert.deepEqual(await sell(s, me, "restart-1", JELLY, 4), sold);
  assert.deepEqual(await s.save.getInventory(me).then((bag) => [coinsOf(bag), qtyOf(bag, JELLY)]), [8, 6], "ไม่ขายซ้ำ");
  await sell(s, me, "restart-2", JELLY, 2);
  await s.save.close();

  s = saves.open();
  assert.deepEqual(await s.save.getInventory(me).then((bag) => [coinsOf(bag), qtyOf(bag, JELLY)]), [12, 4]);
});

test("ขายล้มกลางรายการ (เงินเกินที่นับได้): ไม่เหลือครึ่งทาง ของยังอยู่ ไม่บันทึกการขาย", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await playerOf(s);
  await give(s, me, JELLY, 5);
  const raw = new DatabaseSync(saves.file);
  try {
    raw.prepare("UPDATE players SET coins = ? WHERE player_id = ?").run(Number.MAX_SAFE_INTEGER - 3, me);
  } finally {
    raw.close();
  }
  await assert.rejects(() => sell(s, me, "overflow", JELLY, 5), /เกินที่นับได้/);
  const bag = await s.save.getInventory(me);
  assert.equal(qtyOf(bag, JELLY), 5, "ของไม่ถูกหัก");
  assert.equal(coinsOf(bag), Number.MAX_SAFE_INTEGER - 3, "เงินไม่เปลี่ยน");
  assert.equal(await s.shop.findSale(me, "overflow"), undefined);
  assert.equal((await sell(s, me, "after-overflow", JELLY, 1) as { coinsGained: number }).coinsGained, 2, "ยังขายต่อได้เมื่อไม่ล้น");
});

test("ไฟล์บันทึกรุ่น 2: เหรียญทุกกองของทุกคนย้ายเข้ากระเป๋าเงิน ยอดเท่าเดิม ช่องว่างคืน · ของอื่นไม่เปลี่ยน", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v2 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v2, 2);
  const addPlayer = v2.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES (?, ?, ?, 1, 0, 1, 1)");
  const addStack = v2.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, 1)");
  addPlayer.run("rich", "rich-key", "Rich");
  addPlayer.run("poor", "poor-key", "Poor");
  addPlayer.run("coins-only", "coins-only-key", "Coins");
  addStack.run("rich-c1", "rich", COIN, 999_999);
  addStack.run("rich-j", "rich", JELLY, 12);
  addStack.run("rich-c2", "rich", COIN, 7);
  addStack.run("poor-j", "poor", JELLY, 3);
  addStack.run("only-c", "coins-only", COIN, 5);
  v2.close();

  const s = saves.open();
  assert.deepEqual(await s.save.getInventory("rich"), [
    { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 1_000_006 },
    { stackId: "rich-j", itemTypeId: JELLY, qty: 12 },
  ]);
  assert.deepEqual(await s.save.getInventory("poor"), [{ stackId: "poor-j", itemTypeId: JELLY, qty: 3 }]);
  assert.deepEqual(await s.save.getInventory("coins-only"), [{ stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: 5 }]);
  await s.save.close();

  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.ok(SCHEMA_VERSION >= 4, "อัปเดตถึงรุ่นล่าสุด (รุ่น 5 เพิ่มระบบเติบโต 14 ธ.ค.)");
    assert.equal((raw.prepare("SELECT COUNT(*) AS n FROM item_stacks WHERE item_type_id = ?").get(COIN) as { n: number }).n, 0);
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
  } finally {
    raw.close();
  }
  const rw = new DatabaseSync(saves.file);
  try {
    assert.throws(() => rw.prepare("UPDATE players SET coins = -1 WHERE player_id = 'rich'").run(), /CHECK/, "เงินติดลบไม่ได้");
  } finally {
    rw.close();
  }
});
