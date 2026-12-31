import { bagWeight, itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { BOOST_KINDS, BOOST_MS, boostId } from "@upclass/shared/boosts.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { dropOdds, rollDrops } from "@upclass/shared/rules/combat.ts";
import { tradable } from "../../src/social/exchange.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { tempSaves, memorySaves } from "../persistence/temp-save.ts";

test("G7.132 gift is atomic, one per character and bound; locked, foreign and duplicate uses cannot spend twice", async (t) => {
  const { save } = memorySaves(t);
  assert.equal(BOOST_MS, 3_600_000);
  const ledger = save.boosts;
  const { playerId: id } = await save.loadOrCreatePlayer("giftA", "A");
  const { playerId: b } = await save.loadOrCreatePlayer("giftB", "B");
  ledger.join(id, "A");
  ledger.join(b, "B");
  const claim = { action: "claim" };
  assert.equal(ledger.act(id, "A", claim)?.claimed, true);
  ledger.act(id, "A", claim);
  const bag = await save.getInventory(id);
  for (const k of BOOST_KINDS) {
    const type = boostId(k, true);
    assert.equal(bag.find((i) => i.itemTypeId === type)?.qty, 1);
    assert.equal(tradable(type), false);
    assert.ok(!sellPriceOf(type));
    assert.equal(tradable(boostId(k, false)), true);
  }
  const stackId = bag.find((i) => i.itemTypeId === boostId("base", true))!.stackId;
  const action = { action: "use", requestId: "one", stackId };
  assert.equal(ledger.act(b, "B", action)?.remaining.base, undefined);
  assert.equal(ledger.act(id, "wrong", action), undefined);
  const type = boostId("base", false);
  await save.commitBuy({
    requestId: "add",
    playerId: id,
    npcId: "qa",
    itemTypeId: type,
    qty: 3,
    unitPrice: 0,
    bagRules: bagRulesOf()(type),
  });
  const extra = async () => (await save.getInventory(id)).find((i) => i.itemTypeId === type)!;
  const use = { ...action, stackId: (await extra()).stackId };
  await save.setLocked(id, use.stackId, true);
  assert.equal(ledger.act(id, "A", use)?.remaining.base, undefined);
  await save.setLocked(id, use.stackId, false);
  ledger.act(id, "A", use);
  ledger.act(id, "A", use);
  assert.equal((await extra()).qty, 2);
  const extended = ledger.act(id, "A", { ...use, requestId: "two" })!;
  assert.ok(extended.remaining.base! > BOOST_MS * 2 - 3000);
  assert.equal((await extra()).qty, 1);
});
test("full bag rolls back the four gifts and receipt", async (t) => {
  const { save } = memorySaves(t, { loot: { maxBagStacks: 2 } });
  const { playerId: id } = await save.loadOrCreatePlayer("full", "Full");
  save.boosts.join(id, "a");
  const before = await save.getInventory(id);
  assert.equal(save.boosts.act(id, "a", { action: "claim" })?.claimed, false);
  assert.deepEqual(await save.getInventory(id), before);
});
test("pack grants exactly 20%, pauses offline, survives restart, expires safely even if overweight", async (t) => {
  setNoviceMode(true);
  t.after(() => setNoviceMode(false));
  t.mock.timers.enable({ apis: ["Date"], now: 100000 });
  const db = tempSaves(t);
  let { save } = db.open();
  const { playerId: id } = await save.loadOrCreatePlayer("capacity", "WT");
  save.boosts.join(id, "A");
  save.boosts.act(id, "A", { action: "claim" });
  const { stackId } = (await save.getInventory(id)).find((i) => i.itemTypeId === boostId("pack", true))!;
  save.boosts.act(id, "A", { action: "use", stackId, requestId: "pack" });
  t.mock.timers.tick(1000);
  save.boosts.join(id, "B");
  save.boosts.pause(id, "A");
  t.mock.timers.tick(2000);
  save.boosts.pause(id, "B");
  await save.close();
  t.mock.timers.tick(3 * BOOST_MS);
  save = db.open().save;
  const state = save.boosts.join(id, "C");
  assert.equal(state.claimed, true);
  assert.equal(state.remaining.pack, BOOST_MS - 3000);
  const pick = (n: number, key: string) =>
    save.commitPickup(
      { requestId: key, playerId: id, dropId: key, itemTypeId: ITEM.slimeJelly, qty: n },
      bagRulesOf()(ITEM.slimeJelly),
    );
  // เยลลี่หนัก 2 WT จึงอาจเหลือเศษ 1 WT ที่ใส่เยลลี่ไม่ได้
  const room = 6300 - bagWeight(await save.getInventory(id));
  const each = itemWeight(ITEM.slimeJelly);
  const qty = Math.floor(room / each) - 1;
  assert.equal(
    typeof (await save.commitBuy({
      requestId: "fill",
      playerId: id,
      npcId: "qa",
      itemTypeId: ITEM.slimeJelly,
      qty,
      unitPrice: 0,
      bagRules: bagRulesOf()(ITEM.slimeJelly),
    })),
    "object",
  );
  assert.ok((await pick(1, "fits")).ok);
  assert.equal((await pick(1, "full")).ok, false);
  t.mock.timers.tick(BOOST_MS);
  assert.equal(save.boosts.active(id, "pack"), false);
  assert.equal((await pick(1, "expired")).ok, false);
  assert.equal(bagWeight(await save.getInventory(id)), 6300 - (room % each));
});
test("clover multiplies final slime odds, at most one item per roll", () => {
  const table = SLIME_LEAF.drops,
    n = 20000;
  const odds = dropOdds(table, 1);
  const counts = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const result = rollDrops(table, () => (i + 0.5) / n, 1, table, true);
    assert.ok(result.length <= 1);
    for (const row of result) counts.set(row.itemTypeId, (counts.get(row.itemTypeId) ?? 0) + 1);
  }
  const scale = Math.min(1.5, 1 / [...odds.values()].reduce((a, b) => a + b, 0));
  assert.equal(scale, 1.5);
  for (const [k, v] of odds) assert.ok(Math.abs((counts.get(k) ?? 0) / n - v * scale) < 2 / n);
});
