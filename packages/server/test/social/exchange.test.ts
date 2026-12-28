import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { createDurableServices, SCHEMA_VERSION, type DurableOptions } from "../../src/persistence/index.ts";
import { setServices } from "../../src/services.ts";
import { exchange, tradable, validOffer } from "../../src/social/exchange.ts";

const jelly = ITEM.slimeJelly, herb = ITEM.hibiscus;
const line = (itemTypeId: string, qty = 1) => ({ itemTypeId, qty });

async function fixture(t: TestContext, loot: DurableOptions["loot"] = {}, levels: [number, number] = [30, 30]) {
  const dir = mkdtempSync(join(tmpdir(), "upclass-exchange-"));
  const file = join(dir, "qa.sqlite");
  const open = (rules = loot) => createDurableServices(file, { loot: rules, sqlite: { checkpointWorker: false } });
  let s = open();
  setServices(s);
  t.after(async () => {
    await s.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  const a = (await s.save.loadOrCreatePlayer("a", "Aster")).playerId;
  const b = (await s.save.loadOrCreatePlayer("b", "Mira")).playerId;
  const level = (playerId: string, newLevel: number) => s.save.applyKillReward({
    playerId, rewardId: `xp-${playerId}-${newLevel}`, newLevel, newExp: 0, expGained: 1,
  });
  await level(a, levels[0]);
  await level(b, levels[1]);
  const bag = (id: string) => s.save.getInventory(id);
  let seq = 0;
  return {
    a, b, file, save: s.save, bag, level,
    both: () => Promise.all([bag(a), bag(b)]),
    async reopen(rules = loot) {
      await s.save.close();
      s = open(rules);
      setServices(s);
    },
    async give(playerId: string, itemTypeId: string, qty = 1) {
      const result = await s.save.commitBuy({
        requestId: `seed-${++seq}`, npcId: "smith", playerId, itemTypeId, qty, unitPrice: 0,
        bagRules: { stackable: false, maxStackQty: 99, maxBagStacks: 200 },
      });
      assert.equal(typeof result, "object");
      return (await bag(playerId)).at(-1)!.stackId;
    },
  };
}

test("trade allowlist excludes wallet stacks, starter gear, free potions and special items", () => {
  for (const id of [ITEM.coin, ITEM.starterShield, ITEM.starterSword, ITEM.noviceShirt, ITEM.skillResetTicket,
    ITEM.dawnDrop, ITEM.hpPotionS, ITEM.mpPotionS, "unregistered", "__proto__"]) assert.equal(tradable(id), false, id);
  for (const id of [jelly, herb, ITEM.travelerSword, ITEM.amberRing, ITEM.hpPotionM, ITEM.mpPotionL, "hw-thorn-chestnut-trade"]) assert.ok(tradable(id), id);
  for (const qty of [0, -1, 1.2, 100, NaN, Infinity]) assert.equal(validOffer([line(jelly, qty)]), false);
  assert.equal(validOffer([line(jelly), line(jelly)]), false);
  assert.equal(validOffer([jelly, herb, ITEM.hpPotionM, ITEM.mpPotionM, ITEM.bluebell, ITEM.hpPotionL].map(id => line(id))), false);
  assert.equal(validOffer([line(jelly, 99)]), true);
});

test("two full bags swap items using outgoing slots and weight, persisted after reopening", async t => {
  const { a, b, give, both, reopen } = await fixture(t, { maxBagStacks: 1, maxBagWeight: 3 });
  await give(a, jelly, 3);
  await give(b, herb, 3);
  assert.equal(await exchange(a, b, [line(jelly, 3)], [line(herb, 3)], "full-bags"), true);
  const after = await both();
  assert.deepEqual(after.map(bag => bag.map(({ itemTypeId, qty }) => ({ itemTypeId, qty }))), [[line(herb, 3)], [line(jelly, 3)]]);
  await reopen();
  assert.deepEqual(await both(), after);
});

test("locked, missing or already spent goods never debit the other player", async t => {
  const { a, b, give, both, save } = await fixture(t);
  await give(a, jelly, 2);
  const id = await give(b, herb, 3);
  await save.setLocked(b, id, true);
  const before = await both();
  assert.equal(await exchange(a, b, [line(jelly)], [line(herb)], "locked"), false);
  assert.equal(await exchange(a, b, [line(jelly)], [line(jelly)], "borrow"), false);
  assert.equal(await exchange(a, b, [], [], "empty"), false);
  assert.equal(await exchange(a, a, [line(jelly)], [], "self"), false);
  assert.equal(await exchange(a, "missing", [line(jelly)], [], "missing"), false);
  assert.equal(await exchange(a, b, [line(jelly)], [], ""), false);
  assert.deepEqual(await both(), before);
  await save.setLocked(b, id, false);
  const swap = (id: string) => exchange(a, b, [line(jelly, 2)], [line(herb, 3)], id);
  assert.deepEqual(await Promise.all([swap("first"), swap("spent")]), [true, false]);
});

test("a gift fills partial stacks, leaving locked stacks untouched", async t => {
  const { a, b, give, bag, save } = await fixture(t, { maxBagStacks: 3 });
  await give(a, jelly, 10);
  await give(a, jelly, 5);
  await give(b, jelly, 90);
  await give(b, jelly, 93);
  const id = await give(b, jelly, 2);
  await save.setLocked(b, id, true);
  assert.equal(await exchange(a, b, [line(jelly, 15)], [], "gift"), true);
  assert.deepEqual(await bag(a), []);
  const result = await bag(b);
  assert.deepEqual(result.map(s => s.qty), [99, 99, 2]);
  assert.equal(result[2]?.locked, true);
});

for (const limit of [{ maxBagStacks: 1 }, { maxBagWeight: 2 }]) {
  test(`second recipient exceeding ${Object.keys(limit)[0]} rolls back both bags`, async t => {
    const { a, b, give, both } = await fixture(t, limit);
    await give(a, jelly, 2);
    await give(b, herb, 2);
    const before = await both();
    assert.equal(await exchange(a, b, [line(jelly, 2)], [line(herb)], "full"), false);
    assert.deepEqual(await both(), before);
  });
}

test("a deleted character cannot receive or send a gift", async t => {
  const { a, b, give, both, save } = await fixture(t);
  await give(a, jelly);
  await give(b, herb);
  const before = await both();
  assert.ok(await save.deleteCharacter({ playerId: b, playerKey: "b", now: Date.now() }));
  assert.equal(await exchange(a, b, [line(jelly)], [], "deleted-a"), false);
  assert.equal(await exchange(a, b, [], [line(herb)], "deleted-b"), false);
  assert.deepEqual(await both(), before);
});

test("SQLite failure on final credit restores original stack IDs, including after restart", async t => {
  const { a, b, file, give, both, reopen } = await fixture(t);
  await give(a, jelly, 3);
  await give(b, herb, 1);
  const before = await both();
  const db = new DatabaseSync(file);
  try {
    db.exec(`CREATE TRIGGER fail_credit BEFORE INSERT ON item_stacks WHEN NEW.item_type_id = '${jelly}'
      BEGIN SELECT RAISE(ABORT, 'trade test interruption'); END;`);
  } finally {
    db.close();
  }
  await assert.rejects(exchange(a, b, [line(jelly, 2)], [line(herb)], "failed"), /trade test interruption/);
  await reopen();
  assert.deepEqual(await both(), before);
});

test("both characters must have reached Lv.30, even for gifts", async t => {
  const { a, b, give, both, level } = await fixture(t, {}, [29, 30]);
  await give(a, jelly);
  await give(b, herb);
  const before = await both();
  assert.equal(await exchange(a, b, [line(jelly)], [], "sender29"), false);
  assert.equal(await exchange(b, a, [line(herb)], [], "receiver29"), false);
  assert.deepEqual(await both(), before);
  await level(a, 30);
  assert.equal(await exchange(a, b, [line(jelly)], [], "both30"), true);
});

test("one receipt per request, replay after restart cannot change either side or trade twice", async t => {
  const { a, b, give, both, reopen, file } = await fixture(t);
  await give(a, jelly, 10);
  await give(b, herb, 10);
  const send = () => exchange(a, b, [line(jelly, 2)], [line(herb)], "receipt");
  assert.deepEqual(await Promise.all([send(), send()]), [true, true]);
  const after = await both();
  assert.deepEqual(after.map(bag => bag.map(stack => stack.qty)), [[8, 1], [9, 2]]);
  await reopen();
  assert.equal(await send(), true);
  assert.equal(await exchange(b, a, [line(herb)], [line(jelly, 2)], "receipt"), false);
  assert.equal(await exchange(a, b, [line(jelly)], [line(herb)], "receipt"), false);
  assert.equal(await exchange(a, b, [line(jelly, 2)], [], "receipt"), false);
  assert.deepEqual(await both(), after);
  const db = new DatabaseSync(file);
  try {
    assert.equal(db.prepare("PRAGMA user_version").get()?.user_version, SCHEMA_VERSION);
    const rows = db.prepare("SELECT * FROM player_exchanges").all();
    assert.equal(rows.length, 1);
    const r = rows[0]!;
    assert.deepEqual([r.request_id, r.player_a, r.player_b], ["receipt", a, b]);
    assert.deepEqual(JSON.parse(String(r.offer_a)), [line(jelly, 2)]);
    assert.deepEqual(JSON.parse(String(r.offer_b)), [line(herb)]);
    assert.ok(Number(r.committed_at) > 0);
    db.exec("CREATE TRIGGER fail_receipt BEFORE INSERT ON player_exchanges BEGIN SELECT RAISE(ABORT, 'receipt interrupted'); END;");
  } finally {
    db.close();
  }
  await assert.rejects(exchange(a, b, [line(jelly)], [], "new"), /receipt interrupted/);
  await reopen();
  assert.deepEqual(await both(), after);
});

test("equipment and coins: preserve exact individual rolls and forge after reopening, reject swapped or spent assets", async t => {
  const { a, b, give, both, file, reopen, save } = await fixture(t);
  const first = await give(a, ITEM.travelerSword);
  const second = await give(a, ITEM.travelerSword);
  const coat = await give(b, "pb-meadow-coat");
  const db = new DatabaseSync(file);
  const quality = { version: 1, instanceId: second, grade: "uncommon", options: [{id: "hp", value: 6}] };
  try {
    db.prepare("UPDATE players SET coins=8400 WHERE player_id=?").run(b);
    db.prepare("UPDATE item_stacks SET quality_json=? WHERE stack_id=?").run(JSON.stringify(quality),second);
    db.prepare("INSERT INTO forge_levels(stack_id, level) VALUES (?,7)").run(second);
  } finally { db.close(); }
  const [aa,bb] = await both();
  const sword = aa.find(i=>i.stackId===second)!;
  const armor = bb.find(i=>i.stackId===coat)!;
  assert.equal(sword.forgeLevel,7);
  assert.deepEqual(sword.quality,quality);
  for (const bad of [{...sword, stackId:first}, {...sword, forgeLevel:6}, {...sword, qty:2}, {...sword, quality:undefined}]) {
    assert.equal(await exchange(a,b,[bad],[armor],"changed",[0,1200]),false);
  }
  assert.equal(await exchange(a,b,[sword,sword],[armor],"twice",[0,1200]),false);
  assert.equal(await exchange(a,b,[armor],[],"other-bag"),false);
  await save.setLocked(a,second,true);
  assert.equal(await exchange(a,b,[sword],[armor],"locked",[0,1200]),false);
  await save.setLocked(a,second,false);
  for(const n of [-1, 1.2, 8401, Infinity, Number.MAX_SAFE_INTEGER+1]) {
    assert.equal(await exchange(a,b,[sword],[armor],"insufficient",[0,n]),false);
  }
  assert.equal(await exchange(a,b,[],[],"cannot-borrow",[1,1200]),false);
  assert.deepEqual(await both(),[aa,bb]);
  const swap = (n: number) => exchange(a,b,[sword],[armor],"gear",[0,n]);
  assert.ok(await swap(1200));
  await reopen();
  assert.ok(await swap(1200));
  assert.equal(await swap(1199),false);
  const [afterA,afterB] = await both();
  assert.equal(afterA[0]!.qty,1200);
  assert.equal(afterB[0]!.qty,7200);
  assert.deepEqual(afterA.slice(1),[aa[0],armor]);
  assert.deepEqual(afterB.slice(1),[sword]);
  assert.ok(await exchange(a,b,[],[],"money",[700,200]));
  assert.deepEqual((await both()).map(x=>x[0]?.qty),[700,7700]);
});

test("no partial payment if second recipient lacks a gear slot", async t => {
  const {a,b,file,give,both} = await fixture(t,{maxBagStacks:1});
  await give(a, ITEM.travelerSword);
  await give(b, ITEM.amberRing);
  const db = new DatabaseSync(file);
  try { db.prepare("UPDATE players SET coins=1200 WHERE player_id=?").run(b); }
  finally { db.close(); }
  const before = await both();
  assert.equal(await exchange(a,b,before[0],[],"full-gear",[0,1200]),false);
  assert.deepEqual(await both(),before);
});

test("G11.59 a bag that is already too heavy may trade down in weight, never up", async t => {
  const { a, b, give, both, reopen } = await fixture(t);
  await give(a, jelly, 9);
  await give(b, herb, 3);
  const count = async (i: 0 | 1, id: string) => (await both())[i]!.filter(s => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0);
  const now = async () => [await count(0, jelly), await count(0, herb), await count(1, jelly), await count(1, herb)];
  await reopen({ maxBagWeight: 3 });
  assert.equal(await exchange(a, b, [line(jelly, 1)], [line(herb, 2)], "up"), false);
  assert.equal(await exchange(a, b, [line(jelly, 4)], [line(herb, 3)], "partner-over"), false, "the light partner keeps the normal limit");
  assert.deepEqual(await now(), [9, 0, 0, 3]);
  assert.equal(await exchange(a, b, [line(jelly, 2)], [line(herb, 2)], "same"), true);
  assert.equal(await exchange(a, b, [line(jelly, 1), line(herb, 1)], [line(jelly, 1)], "down"), false, "partner over the limit again");
  assert.deepEqual(await now(), [7, 2, 2, 1]);
});
