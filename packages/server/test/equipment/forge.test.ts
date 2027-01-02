import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { forgeStep, forgeStat } from "@upclass/shared/data/forge.ts";
import {FORGE_L10_ORES,FORGE_L10_COMMON} from "@upclass/shared/data/forge-materials.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { syncGear, syncGearBonus } from "../../src/rooms/gear.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { PlayerState } from "../../src/rooms/state.ts";

test("G8.10 risks, cap and stats", () => {
  for (let i = 0; i < 10; i++) {
    const step = forgeStep(i)!;
    assert.equal(step.failure, i <= 5 ? i : i - 1);
    assert.equal(step.target, i + 1);
    if (i > 0) assert.ok(step.coins > forgeStep(i - 1)!.coins);
    if (i >= 5) assert.ok(step.chance < 50 && step.chance < forgeStep(i - 1)!.chance);
    assert.ok(step.chance > 0 && step.chance <= 100 && step.coins > 0);
  }
  assert.deepEqual([5, 6, 7, 8, 9].map(i => {
    const s = forgeStep(i)!;
    return [s.chance, s.coins];
  }), [[45, 550], [40, 900], [35, 1500], [30, 2400], [15, 4000]]);
  assert.equal(forgeStep(10), undefined);
  assert.equal(forgeStat("weapon.training-staff")?.stat, "matk");
  assert.equal(forgeStat("weapon.training-bow")?.stat, "atk");
  // (G7.214) Soul Binder fights with MATK: forging the scythe used to add DEF
  for (const hand of ["scythe", "lantern"]) assert.equal(forgeStat("sb-gear-hart-" + hand)?.stat, "matk", hand);
  assert.equal(forgeStat("sb-gear-hart-body")?.stat, "def");
  assert.equal(forgeStat("top.training-shirt")?.stat, "def");
});

test("G8.10 v11 upgrade, ownership, materials, durable replay, wear, storage and buyback", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bron-forge-"));
  const file = join(dir, "game.sqlite");
  const old = new DatabaseSync(file);
  migrate(old, 11);
  old.close();
  let s = createDurableServices(file);
  const db = new DatabaseSync(file);
  try {
    const { playerId } = await s.save.loadOrCreatePlayer("tester", "Tester");
    const other = (await s.save.loadOrCreatePlayer("other", "Other")).playerId;
    const sword = "weapon.training-sword", stackId = "bron-one";
    const put = db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,1)");
    put.run(stackId, playerId, sword, 1);
    put.run("bron-two", playerId, sword, 1);
    put.run("rock", playerId, FORGE_L10_ORES[0], 18);
    put.run("common",playerId,FORGE_L10_COMMON[0],99);
    put.run("common-more",playerId,FORGE_L10_COMMON[0],99);
    const msg = { requestId: "first", npcId: "smith", stackId, level: 0 } as const;
    const attempt = (requestId: string, level: number, id = playerId) => s.save.commitForge(id, { ...msg, requestId, level });
    const bag = () => s.save.getInventory(playerId);
    const rules = () => ({ maxStackQty: 1, stackable: false, maxBagStacks: 99 });
    const refuse = async (id: string, level: number, reason: string, owner = playerId) => {
      const b = await bag();
      assert.deepEqual(await attempt(id, level, owner), { requestId: id, ok: false, reason });
      assert.deepEqual(await bag(), b);
    };
    db.prepare("UPDATE players SET coins=0 WHERE player_id=?").run(playerId);
    await refuse("poor", 0, "coins");
    db.prepare("UPDATE players SET coins=9000 WHERE player_id=?").run(playerId);
    await refuse("other", 0, "invalid", other);
    await refuse("wrong", 3, "changed");
    await s.save.setLocked(playerId, stackId, true);
    await refuse("locked", 0, "locked");
    await s.save.setLocked(playerId, stackId, false);
    await s.save.setLocked(playerId, "rock", true);
    await refuse("locked-mat", 0, "materials");
    await s.save.setLocked(playerId, "rock", false);
    // A failure after charging must roll back both resources and level.
    const unchanged = await bag();
    db.exec("CREATE TRIGGER fail_receipt BEFORE INSERT ON forge_requests BEGIN SELECT RAISE(ABORT,'test failure'); END");
    await assert.rejects(attempt("rollback",0), /test failure/);
    db.exec("DROP TRIGGER fail_receipt");
    assert.deepEqual(await bag(), unchanged);
    const [a, b] = await Promise.all([attempt("first", 0), attempt("first", 0)]);
    assert.deepEqual(a,b);
    assert.ok(a.ok && a.success && a.after === 1);
    const snapshot = await bag();
    assert.equal(snapshot.find(x => x.itemTypeId === ITEM.coin)?.qty, 9000 - forgeStep(0)!.coins);
    assert.equal(snapshot.find(x => x.stackId === "rock")?.qty, 17);
    assert.equal(snapshot.find(x => x.stackId === "bron-two")?.forgeLevel, undefined);
    await s.save.close();
    s = createDurableServices(file);
    assert.deepEqual(await attempt("first", 0), a);
    assert.deepEqual(await bag(), snapshot);
    await s.save.commitEquip({ playerId, requestId: "eq", stackId, maxBagStacks: 20, judge: () => "right-hand" });
    const done = await attempt("second", 1);
    assert.ok(done.ok && done.after === 2);
    const worn = await s.save.getEquipped(playerId);
    assert.equal(worn[0]?.forgeLevel, 2);
    const p = new PlayerState(), seat = new GrowthSeat(await s.save.loadGrowth(playerId), 10);
    syncGear(p.gear, worn, "warrior", p.forgeLevels);
    syncGearBonus(p, seat);
    assert.equal(seat.gearBonus.atk, 6); // (G8.35) ดาบฝึกหัด ATK 4 + ตีบวก +2 ทางเดียว
    await s.save.commitUnequip({ playerId, requestId: "ue", slot: "right-hand", maxBagStacks: 20 });
    await s.save.commitDeposit({ playerId, requestId: "in", stackId, qty: 1, maxSlots: 4, stackCap: () => 1 });
    const stored = (await s.save.getStorage(playerId))[0]!;
    assert.equal(stored.forgeLevel, 2);
    await s.save.commitWithdraw({ playerId, requestId: "out", slot: stored.slot, qty: 1, bagRules: rules });
    const ret = (await bag()).find(x => x.forgeLevel === 2)!;
    await s.save.commitSellCart({ playerId, requestId: "sale", npcId: "smith", lines: [{ stackId: ret.stackId, qty: 1 }], priceOf: () => 30, buyback: { now: 1000, windowMs: 500, maxEntries: 4 } });
    const entry = (await s.save.listBuyback(playerId, 1100, 4))[0]!;
    assert.equal(entry.forgeLevel, 2);
    await s.save.commitBuyback({ playerId, requestId: "restore", npcId: "smith", lines: [{ entryId: entry.entryId, qty: 1 }], now: 1200, bagRules: rules });
    assert.equal((await bag()).filter(x => x.forgeLevel === 2).length, 1);
    db.prepare("INSERT INTO forge_levels VALUES('bron-two',10)").run();
    assert.deepEqual(await s.save.commitForge(playerId, { ...msg, stackId: "bron-two",level:10,requestId:"cap" }), { ok:false,reason:"max",requestId:"cap" });
    // A real high-tier roll must debit exactly once even on replay, regardless of outcome.
    const top = forgeStep(9,sword)!;
    put.run("bron-nine", playerId, sword, 1);
    db.prepare("INSERT INTO forge_levels VALUES('bron-nine',9)").run();
    put.run("spores", playerId, ITEM.spores, 3);
    const high = { ...msg, requestId: "high", stackId: "bron-nine", level: 9 };
    const setCoins = db.prepare("UPDATE players SET coins=? WHERE player_id=?");
    setCoins.run(top.coins - 1, playerId);
    const before = await bag();
    assert.deepEqual(await s.save.commitForge(playerId, { ...high, requestId: "short" }),
      { requestId: "short", ok: false, reason: "coins" });
    assert.deepEqual(await bag(), before);
    setCoins.run(top.coins + 1, playerId);
    const receipt = await s.save.commitForge(playerId, high);
    assert.ok(receipt.ok);
    assert.equal(receipt.after, receipt.success ? 10 : 8);
    assert.deepEqual(await s.save.commitForge(playerId, high), receipt);
    const after = await bag();
    assert.equal(after.find(x => x.itemTypeId === ITEM.coin)?.qty, 1);
    assert.equal(after.find(x => x.stackId === "bron-nine")?.forgeLevel, receipt.after);
    for (const mat of top.materials) {
      const sum = (rows: typeof after) => rows.reduce((n, row) => n + (row.itemTypeId === mat.id ? row.qty : 0), 0);
      assert.equal(sum(before) - sum(after), mat.qty);
    }
  } finally {
    db.close();
    await s.save.close();
    rmSync(dir, { recursive:true, force:true });
  }
});
