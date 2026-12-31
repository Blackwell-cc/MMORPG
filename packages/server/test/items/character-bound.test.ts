// (แชมป์ G7.158 · 31 ธ.ค. 2026) ของติดตัวละครออกจากตัวละครไม่ได้สักทาง · ไล่จาก CHARACTER_BOUND_IDS
// ชนิดที่เพิ่มเข้ารายการภายหลังถูกตรวจครบเองโดยไม่ต้องแก้ไฟล์นี้
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { CHARACTER_BOUND_IDS, ITEM, ITEM_TYPES, SKILL_RESET_CARDS, STAT_RESET_CARDS, isCharacterBound } from "@upclass/shared/data/items.ts";
import { LEVEL30_GIFT } from "@upclass/shared/data/level30-gift.ts";
import { NPCS } from "@upclass/shared/data/npcs.ts";
import { SELL_PRICES, SHOP_BUYS, SHOP_STOCK, sellOffersAt, sellPriceAt, sellPriceOf } from "@upclass/shared/data/shop.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setServices } from "../../src/services.ts";
import { exchange, tradable, validOffer } from "../../src/social/exchange.ts";

const SHOPS = [...new Set([...NPCS.map((n) => n.id), ...Object.keys(SHOP_BUYS), ...Object.keys(SHOP_STOCK)])];

async function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "upclass-bound-"));
  const file = join(dir, "qa.sqlite");
  const s = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  setServices(s);
  const db = new DatabaseSync(file);
  t.after(async () => {
    db.close();
    await s.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  const a = (await s.save.loadOrCreatePlayer("a", "Aster")).playerId;
  const b = (await s.save.loadOrCreatePlayer("b", "Mira")).playerId;
  for (const playerId of [a, b]) await s.save.applyKillReward({ playerId, rewardId: "xp-" + playerId, newLevel: 40, newExp: 0, expGained: 1 });
  let n = 0;
  const give = (playerId: string, itemTypeId: string, qty = 2) => {
    const stackId = `bound-${++n}`;
    db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run(stackId, playerId, itemTypeId, qty, n);
    return stackId;
  };
  const count = async (playerId: string, itemTypeId: string) => (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId === itemTypeId).reduce((sum, x) => sum + x.qty, 0);
  return { s, a, b, give, count };
}

test("G7.158 the free cards are bound, the bought cards are not", () => {
  for (const { itemTypeId } of LEVEL30_GIFT.items) assert.ok(isCharacterBound(itemTypeId), itemTypeId);
  for (const id of [ITEM.statResetCard, ITEM.skillResetTicket]) assert.equal(isCharacterBound(id), false, id);
  assert.deepEqual([STAT_RESET_CARDS.map(isCharacterBound), SKILL_RESET_CARDS.map(isCharacterBound)], [[true, false], [true, false]], "ใบติดตัวถูกหักก่อน");
  for (const id of CHARACTER_BOUND_IDS) assert.ok(ITEM_TYPES[id], `${id} ไม่มีในตารางไอเทม`);
});

test("G7.158 no bound item can be sold in any shop, traded with a player or put in storage", async (t) => {
  const { s, a, b, give, count } = await fixture(t);
  assert.equal(SHOP_BUYS["town-buyer"], "all", "ร้านที่รับซื้อทุกอย่างต้องอยู่ในรายการที่ตรวจ");
  assert.ok(SHOPS.includes("town-buyer"));
  give(b, ITEM.slimeJelly, 5);
  let i = 0;
  for (const id of CHARACTER_BOUND_IDS) {
    const stackId = give(a, id);
    assert.equal(Object.hasOwn(SELL_PRICES, id), false, `${id} มีราคารับซื้อ`);
    assert.equal(sellPriceOf(id), undefined);
    for (const npcId of SHOPS) {
      assert.equal(sellPriceAt(npcId, id), undefined, `${npcId} ${id}`);
      assert.ok(!sellOffersAt(npcId).some((o) => o.itemTypeId === id));
      const one = await s.shop.sell({ requestId: `one-${++i}`, playerId: a, npcId, itemTypeId: id, qty: 1 });
      assert.equal(one, "not-sellable", `${npcId} ${id}`);
      const cart = await s.shop.sellCart({ requestId: `cart-${i}`, playerId: a, npcId, lines: [{ stackId, qty: 1 }] });
      assert.equal((cart as { reason?: string }).reason, "not-sellable", `${npcId} ${id} ${JSON.stringify(cart)}`);
    }
    assert.equal(tradable(id), false, id);
    assert.equal(validOffer([{ itemTypeId: id, qty: 1 }]), false);
    assert.equal(await exchange(a, b, [{ itemTypeId: id, qty: 1 }], [], `gift-${i}`), false);
    assert.equal(await exchange(a, b, [{ itemTypeId: id, qty: 1 }], [{ itemTypeId: ITEM.slimeJelly, qty: 1 }], `swap-${i}`), false);
    const stored = await s.storage.answer({ requestId: `store-${i}`, playerId: a, kind: "deposit", stackId, qty: 1, place: null });
    assert.deepEqual([stored.ok, stored.reason], [false, "bound"], id);
    assert.deepEqual([await count(a, id), await count(b, id)], [2, 0], id);
  }
  assert.deepEqual((await s.storage.snapshot(a)).stacks, []);
});

test("G7.158 a reset spends the bound card first, whichever stack was pressed, then the bought one", async (t) => {
  const { s, a, give, count } = await fixture(t);
  const [boundStat, stat] = STAT_RESET_CARDS as [string, string], [boundSkill, skill] = SKILL_RESET_CARDS as [string, string];
  const pressed = give(a, stat, 1);
  give(a, boundStat, 1); give(a, skill, 1); give(a, boundSkill, 1);
  const left = async () => Promise.all([boundStat, stat, boundSkill, skill].map((id) => count(a, id)));
  const reset = (requestId: string, tickets: readonly string[], statStackId?: string) =>
    s.growth.resetSkills!({ playerId: a, requestId, ...(statStackId ? { statStackId } : {}), decide: () => ({ ok: true, refunded: 1, tickets }) });
  assert.equal((await reset("stat-1", STAT_RESET_CARDS, pressed)).ticketUsed, true);
  assert.deepEqual(await left(), [0, 1, 1, 1]);
  assert.equal((await reset("stat-1", STAT_RESET_CARDS, pressed)).repeated, true);
  assert.deepEqual(await left(), [0, 1, 1, 1], "ส่งซ้ำไม่หักเพิ่ม");
  await reset("stat-2", STAT_RESET_CARDS, pressed);
  await reset("skill-1", SKILL_RESET_CARDS);
  assert.deepEqual(await left(), [0, 0, 0, 1]);
  await reset("skill-2", SKILL_RESET_CARDS);
  assert.deepEqual(await left(), [0, 0, 0, 0]);
  const none = await reset("skill-3", SKILL_RESET_CARDS);
  assert.ok(!none.repeated && !none.decision.ok && none.decision.reason === "no-ticket");
});
